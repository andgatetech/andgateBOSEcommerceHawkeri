#!/usr/bin/env python3
"""Maintain Hawkeri release assets and explicitly marked deployment directories."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time

RELEASE = re.compile(r"hawkeri-[0-9a-f]{12}-(\d{14})")
BACKUP = re.compile(r"hawkeri-(\d{14})")
MARKER = ".hawkeri-deployment"
MANIFEST = ".hawkeri-assets.json"


def carry_assets(previous, release, seconds):
    old_root = previous / ".next/static"
    new_root = release / ".next/static"
    def assets(root):
        if root.is_symlink() or not root.is_dir():
            raise ValueError("static asset root must be a directory")
        return {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file() and not p.is_symlink()}
    now = int(time.time())
    # null denotes a native asset. Its availability window starts at cutover.
    manifest = dict.fromkeys(assets(new_root))
    old = json.loads((previous / MANIFEST).read_text()) if (previous / MANIFEST).is_file() else dict.fromkeys(assets(old_root))
    for name, expiry in old.items():
        rel = Path(name)
        if rel.is_absolute() or ".." in rel.parts:
            raise ValueError("invalid asset manifest")
        if expiry is None:
            expiry = now + seconds
        if name in manifest or expiry <= now:
            continue
        source, target = old_root / rel, new_root / rel
        if not source.resolve().is_relative_to(old_root.resolve()) or not target.resolve().is_relative_to(new_root.resolve()):
            raise ValueError("asset outside static directory")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        manifest[name] = expiry
    (release / MANIFEST).write_text(json.dumps(manifest, sort_keys=True))


def matching_dirs(args):
    for group, root, pattern in [("releases", args.releases, RELEASE), ("backups", args.backups, BACKUP)]:
        for path in sorted(root.resolve(strict=True).iterdir()):
            if not pattern.fullmatch(path.name) or path.is_symlink() or not path.is_dir():
                continue
            yield f"{group}/{path.name}", path


def managed_dir(path):
    marker = path / MARKER
    return marker.is_file() and not marker.is_symlink() and marker.read_text() == "hawkeri\n"


def disk_bytes(path):
    # Charge allocated bytes without following symlinks or crossing mount points.
    out = subprocess.check_output(["du", "-sx", "--block-size=1", "--count-links", "--", path], text=True)
    return int(out.split(maxsplit=1)[0])


def capture_inventory(args):
    entries = {}
    for key, path in matching_dirs(args):
        if not managed_dir(path):
            stat = path.stat()
            entries[key] = {"device": stat.st_dev, "inode": stat.st_ino, "bytes": disk_bytes(path)}
    # Explicit one-time operator action. Publish a complete file and refuse
    # to replace an existing inventory, even if another invocation raced us.
    with tempfile.NamedTemporaryFile(dir=args.inventory_file.parent, mode="w") as staged:
        json.dump({"version": 1, "entries": entries}, staged, sort_keys=True)
        staged.flush()
        os.fsync(staged.fileno())
        os.link(staged.name, args.inventory_file)
    print(f"Recorded {len(entries)} legacy directories, {sum(v['bytes'] for v in entries.values())} bytes")


def legacy_inventory(path):
    if path.is_symlink():
        raise ValueError("legacy inventory must be a regular file")
    if not path.exists():
        return {}
    stat = path.stat()
    if not path.is_file() or stat.st_uid != os.geteuid() or stat.st_mode & 0o022:
        raise ValueError("legacy inventory must be owned by the operator and read-only to others")
    data = json.loads(path.read_text())
    if data["version"] != 1:
        raise ValueError("unsupported legacy inventory")
    return data["entries"]


def maintain(args):
    if not args.current.is_symlink():
        raise SystemExit("Cannot identify current storefront symlink")
    protected = {p.resolve(strict=True) for p in [args.current, *args.keep]}
    if args.previous.is_symlink():
        protected.add(args.previous.resolve(strict=True))
    elif args.previous.exists():
        raise SystemExit("Invalid rollback pointer")
    # A kept release also protects its rollback configuration and build log.
    for path in list(protected):
        match = RELEASE.fullmatch(path.name)
        if match:
            protected.add(args.backups / ("hawkeri-" + match.group(1)))
    mounts = {Path(line.split()[4].replace("\\040", " ")) for line in Path("/proc/self/mountinfo").read_text().splitlines()}
    inventory = legacy_inventory(args.inventory_file)
    total = 0
    for key, path in matching_dirs(args):
        managed = managed_dir(path)
        if managed and not any(p.is_relative_to(path) for p in protected | mounts):
            print(f"{'remove' if args.apply else 'would remove'} {path}")
            if args.apply:
                shutil.rmtree(path)
            continue
        size = disk_bytes(path)
        entry = inventory.get(key)
        if not managed and entry:
            stat = path.stat()
            if (stat.st_dev, stat.st_ino) == (entry["device"], entry["inode"]):
                # Only a snapshotted directory gets its own original allowance.
                # Savings elsewhere cannot mask growth in this directory.
                size = max(0, size - entry["bytes"])
        total += size
    for root in (args.releases, args.backups):
        if shutil.disk_usage(root).free < args.min_free_mib * 1024**2:
            raise SystemExit(f"Insufficient free space under {root}")
    print(f"Hawkeri retained bytes charged against {args.budget_mib} MiB: {total}")
    if total > args.budget_mib * 1024**2:
        raise SystemExit(f"Retained Hawkeri files exceed {args.budget_mib} MiB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    asset = sub.add_parser("assets")
    asset.add_argument("previous", type=Path)
    asset.add_argument("release", type=Path)
    asset.add_argument("--seconds", type=int, default=86400)
    clean = sub.add_parser("retention")
    clean.add_argument("--current", type=Path, default=Path("/var/www/hawkeri-current"))
    clean.add_argument("--previous", type=Path, default=Path("/var/www/hawkeri-previous"))
    snapshot = sub.add_parser("inventory", help="Capture existing unmarked paths once, before first deployment")
    for command in (clean, snapshot):
        command.add_argument("--releases", type=Path, default=Path("/var/www/releases"))
        command.add_argument("--backups", type=Path, default=Path("/var/backups"))
        command.add_argument("--inventory-file", type=Path, default=Path("/var/lib/hawkeri-release-inventory/baseline.json"))
    clean.add_argument("--keep", type=Path, action="append", default=[])
    clean.add_argument("--min-free-mib", type=int, default=2048)
    clean.add_argument("--budget-mib", type=int, default=8192)
    clean.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    if args.command == "assets":
        carry_assets(args.previous, args.release, args.seconds)
    elif args.command == "inventory":
        capture_inventory(args)
    else:
        maintain(args)
