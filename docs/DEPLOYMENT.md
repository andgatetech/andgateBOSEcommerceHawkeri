# Production source and releases

The production branch is `main`. Commit and push reviewed source before deploying.
The active release is `/var/www/hawkeri-current`. Its Git HEAD and `.release.json`
record the deployed commit. Never run `git stash` or rebuild a running release.

Pushing reviewed source to `main` starts the GitHub Actions deployment. The
workflow fetches that SHA into the existing VPS mirror and executes its
deployment script. Manual recovery uses the same commands as the workflow's
SSH step. Confirm the requested SHA remains the remote branch tip first.

The first rollout recorded a fixed inventory of unmarked directories in
`/var/lib/hawkeri-release-inventory/baseline.json`. The 42 existing release
directories occupied 55,053 MiB at preflight. Each captured directory keeps
only its original byte allowance while its filesystem identity matches.
Additional bytes there, new unmarked directories and retained managed releases
and backups count against the 8 GiB budget. Unmarked directories are preserved.
The inventory command refuses to replace an existing snapshot. Before building,
the script reserves 2 GiB plus twice the active release's size on the volume.

The script accepts only the remote deployment branch tip, builds a new release
using `npm ci`, copies the current private `.env`, starts on a free loopback port,
checks HTTP, switches Nginx and updates the release pointer. Failure after the
switch restores the previous Nginx upstream and pointer. Previous releases and
processes are retained for rollback; stop obsolete processes after browser checks.
A shared server lock serializes frontend deployments.

Credentials, `.env`, generated bundles, caches and local graph outputs are private
or derived state and are not source parity targets. Do not commit them. Use the
committed dependency lockfile for repeatable installations. The website's live
API/database is not copied into GitHub.
