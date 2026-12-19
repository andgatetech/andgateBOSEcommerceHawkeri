#!/usr/bin/env python3
"""Rehearse storefront asset continuity and bounded retention with disposable releases."""
import functools
import http.server
import json
from pathlib import Path
import subprocess
import tempfile
import threading
from urllib.request import urlopen

tool = Path(__file__).resolve().parents[1] / "release-storage.py"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with tempfile.TemporaryDirectory(prefix="hawkeri-retention-") as folder:
    root = Path(folder)
    releases, backups = root / "releases", root / "backups"
    releases.mkdir()
    backups.mkdir()
    live, previous = root / "current", root / "previous"
    shared = root / "shared"
    shared.mkdir()
    (shared / "persistent").write_text("keep")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(live)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        for i in range(1, 8):
            stamp = f"202612190000{i:02d}"
            candidate = releases / f"hawkeri-{i:012x}-{stamp}"
            log = backups / f"hawkeri-{stamp}"
            static = candidate / ".next/static"
            static.mkdir(parents=True)
            log.mkdir()
            for path in (candidate, log):
                (path / ".hawkeri-deployment").write_text("hawkeri\n")
            (static / f"native-{i}.js").write_text(f"asset {i}")
            (candidate / "persistent").symlink_to(shared)
            (log / "build.log").write_text("build OK\n")
            if live.is_symlink():
                subprocess.run(["python3", tool, "assets", live, candidate], check=True)
                previous.unlink(missing_ok=True)
                previous.symlink_to(live.resolve())
                live.unlink()
            live.symlink_to(candidate)
            opts = ["python3", tool, "retention", "--current", live, "--previous", previous, "--releases", releases,
                    "--backups", backups, "--min-free-mib", "1", "--budget-mib", "1"]
            plan = subprocess.check_output(opts, text=True)
            assert str(live.resolve()) not in plan
            if previous.exists():
                assert str(previous.resolve()) not in plan
            if i > 2:
                assert "would remove" in plan
            subprocess.run(opts + ["--apply"], check=True, stdout=subprocess.PIPE)
            assert len(list(releases.iterdir())) == min(i, 2)
            assert len(list(backups.iterdir())) == min(i, 2)
            assert (shared / "persistent").read_text() == "keep"
            with urlopen(f"http://127.0.0.1:{server.server_port}/.next/static/native-1.js") as resp:
                assert resp.read() == b"asset 1"
        expired = live / ".hawkeri-assets.json"
        contents = json.loads(expired.read_text())
        contents["native-1.js"] = 1
        expired.write_text(json.dumps(contents))
        future = root / "next"
        (future / ".next/static").mkdir(parents=True)
        subprocess.run(["python3", tool, "assets", live, future], check=True)
        assert not (future / ".next/static/native-1.js").exists()
        live.unlink()
        live.symlink_to(previous.resolve())
        with urlopen(f"http://127.0.0.1:{server.server_port}/.next/static/native-6.js") as resp:
            assert resp.read() == b"asset 6"
        legacy = releases / "hawkeri-aaaaaaaaaaaa-20261101000000"
        legacy.mkdir()
        (legacy / "bytes").write_bytes(b"x" * (2 * 1024**2))
        snapshot = root / "baseline.json"
        record = ["python3", tool, "inventory", "--releases", releases, "--backups", backups, "--inventory-file", snapshot]
        check = opts + ["--inventory-file", snapshot, "--apply"]
        assert subprocess.run(check, capture_output=True).returncode != 0
        subprocess.run(record, check=True)
        assert subprocess.run(record, capture_output=True).returncode != 0
        subprocess.run(check, check=True)
        with (legacy / "bytes").open("ab") as stream:
            stream.write(b"x" * 1024**2)
        assert subprocess.run(check, capture_output=True).returncode != 0
        assert legacy.exists()
        legacy.rename(root / "original")
        legacy.mkdir()
        (legacy / "bytes").write_bytes(b"z" * 2 * 1024**2)
        assert subprocess.run(check, capture_output=True).returncode != 0
        assert legacy.exists()
        print("PASS fixed legacy baseline, growth charged separately, replaced identity receives no allowance.")
        print("PASS seven releases under 1 MiB, two kept releases and log directories, protected shared path, HTTP chunk reads across switches and rollback, old asset expiry.")
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
