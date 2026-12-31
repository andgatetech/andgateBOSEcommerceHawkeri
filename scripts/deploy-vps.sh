#!/usr/bin/env bash
# Build a committed revision before switching this app's Nginx upstream.
set -Eeuo pipefail
export PATH="/root/.nvm/versions/node/v20.20.2/bin:$PATH"
app=hawkeri
repo=git@github.com:andgatetech/andgateBOSEcommerceHawkeri.git
branch=main
pointer=/var/www/hawkeri-current
nginx_conf=/etc/nginx/sites-available/hawkeri.com
first_port=3110
second_port=3111
public_url=https://hawkeri.com/
sha="${1:-}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo 'Pass a full committed SHA.' >&2; exit 2; }
[[ $(id -u) == 0 ]] || { echo 'Run on the VPS as root.' >&2; exit 2; }
exec 9>/var/lock/andgate-frontend-deploy.lock
flock 9
current=$(readlink -f "$pointer")
[[ -L "$pointer" && -f "$current/.env" && -f "$nginx_conf" ]] || { echo 'Missing live release/configuration.' >&2; exit 2; }
mirror="/var/www/repositories/$app.git"
mkdir -p /var/www/repositories
if [[ ! -d "$mirror" ]]; then git clone --mirror "$repo" "$mirror"; fi
git --git-dir="$mirror" fetch origin "$branch"
[[ $(git --git-dir="$mirror" rev-parse FETCH_HEAD) == "$sha" ]] || { echo 'SHA must be the remote deployment branch tip.' >&2; exit 2; }
previous_sha=$(git -C "$current" rev-parse --verify HEAD)
if ! git --git-dir="$mirror" merge-base --is-ancestor "$previous_sha" "$sha"; then
  echo "Release refused: candidate $sha does not include running revision $previous_sha. Reconcile the deployment branch first." >&2
  exit 2
fi
if [[ $(git -C "$current" rev-parse HEAD 2>/dev/null || true) == "$sha" ]] && git -C "$current" diff --quiet HEAD; then
  echo "$app already runs $sha"; exit 0
fi
# Running PM2 releases and the last rollback target are protected at preflight.
storage_tool=$(mktemp)
trap 'rm -f "$storage_tool"' EXIT
git --git-dir="$mirror" show "$sha:scripts/release-storage.py" > "$storage_tool"
rollback_pointer=/var/www/hawkeri-previous
add_running_releases() {
  local pm2_dirs cwd
  pm2_dirs=$(pm2 jlist | python3 -c 'import json,sys;print("\n".join(p["pm2_env"]["pm_cwd"] for p in json.load(sys.stdin) if p.get("pid") and p["pm2_env"].get("pm_cwd","").startswith("/var/www/releases/hawkeri-")))')
  while IFS= read -r cwd; do [[ -z "$cwd" ]] || keepers+=(--keep "$cwd"); done <<< "$pm2_dirs"
}
keepers=(--keep "$current")
if [[ -L "$rollback_pointer" ]]; then keepers+=(--keep "$(realpath -e "$rollback_pointer")"); fi
add_running_releases
# Reserve twice the active release size for checkout, npm and intermediate
# bundles during the build, in addition to the normal 2 GiB free-space floor.
active_mib=$(du -smx "$current" | cut -f1)
python3 "$storage_tool" retention "${keepers[@]}" --min-free-mib "$((2048 + 2 * active_mib))" --apply
stamp=$(date -u +%Y%m%d%H%M%S)
release="/var/www/releases/$app-${sha:0:12}-$stamp"
backup="/var/backups/$app-$stamp"
mkdir "$release" "$backup"
printf 'hawkeri\n' > "$release/.hawkeri-deployment"
printf 'hawkeri\n' > "$backup/.hawkeri-deployment"
chmod 700 "$backup"
git --git-dir="$mirror" archive "$sha" | tar -x -C "$release"
cp "$current/.env" "$release/.env"
chmod 600 "$release/.env"
if [[ -d "$current/.next/cache" ]]; then mkdir -p "$release/.next"; cp -a "$current/.next/cache" "$release/.next/"; fi
git clone --shared --no-checkout "$mirror" "$release/.git-source" >/dev/null 2>&1
mv "$release/.git-source/.git" "$release/.git"
rmdir "$release/.git-source"
git -C "$release" remote set-url origin "$repo"
git -C "$release" symbolic-ref HEAD "refs/heads/$branch"
git -C "$release" update-ref "refs/heads/$branch" "$sha"
git -C "$release" read-tree "$sha"
(cd "$release"; npm ci --no-audit --no-fund; npm run build) >"$backup/build.log" 2>&1
# Keep hashed assets available to browsers with an older document open.
python3 "$storage_tool" assets "$current" "$release"
python3 "$storage_tool" retention --keep "$current" --keep "$release"
current_port=$(python3 - "$nginx_conf" <<'PY'
import re,sys
ports=set(re.findall(r'proxy_pass http://127\.0\.0\.1:(\d+);',open(sys.argv[1]).read()))
assert len(ports)==1, 'Expected one frontend upstream'
print(next(iter(ports)))
PY
)
port="$first_port"; [[ "$current_port" != "$first_port" ]] || port="$second_port"
if ss -ltnH "sport = :$port" | read -r _; then
  # Previous releases are intentionally kept online for rollback. If one is
  # still bound to the inactive slot, remove only that stale PM2 process so a
  # new release can reuse the slot. Never touch the process serving Nginx.
  stale_pid=$(ss -ltnpH "sport = :$port" | sed -n 's/.*pid=\([0-9][0-9]*\).*/\1/p' | head -n1)
  stale_name=$(pm2 jlist | python3 -c 'import json,sys; pid=sys.argv[1]; procs=json.load(sys.stdin); print(next((p.get("name", "") for p in procs if str(p.get("pid")) == pid and p.get("pm2_env", {}).get("pm_cwd", "").startswith("/var/www/releases/hawkeri-")), ""))' "$stale_pid")
  if [[ -n "$stale_name" ]]; then
    pm2 delete "$stale_name" >/dev/null
  else
    echo "Port $port is occupied by an unknown process; no live configuration changed." >&2
    exit 2
  fi
fi
process="$app-${sha:0:12}-$stamp"
(cd "$release"; pm2 start node_modules/next/dist/bin/next --name "$process" -- start --hostname 127.0.0.1 -p "$port") >/dev/null
for attempt in {1..30}; do
  if curl -fsS --max-time 15 "http://127.0.0.1:$port/" > /dev/null; then break; fi
  if [[ "$attempt" == 30 ]]; then pm2 delete "$process" >/dev/null; exit 1; fi
  sleep 1
done
cp "$nginx_conf" "$backup/nginx-before.conf"
rollback() {
  cp "$backup/nginx-before.conf" "$nginx_conf"
  nginx -t && systemctl reload nginx
  ln -sfn "$current" "$pointer"
  pm2 stop "$process" >/dev/null
  echo "Rolled back; the previous release remains online. See $backup." >&2
}
trap rollback ERR
python3 - "$nginx_conf" "$current_port" "$port" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]);old=f'proxy_pass http://127.0.0.1:{sys.argv[2]};';assert old in p.read_text()
p.write_text(p.read_text().replace(old,f'proxy_pass http://127.0.0.1:{sys.argv[3]};'))
PY
nginx -t
systemctl reload nginx
curl --fail --silent --show-error --retry 5 --retry-delay 1 --max-time 30 "$public_url" >/dev/null
ln -sfn "$release" "$pointer"
printf '{"commit":"%s","application":"%s"}\n' "$sha" "$app" > "$release/.release.json"
pm2 save >/dev/null
trap - ERR
ln -sfn "$current" "$rollback_pointer"
# Re-read running directories to preserve any other resident worker.
keepers=(--keep "$release" --keep "$current")
add_running_releases
python3 "$storage_tool" retention "${keepers[@]}" --apply
echo "Deployed $app commit $sha to $release on port $port. Previous process retained for rollback."
