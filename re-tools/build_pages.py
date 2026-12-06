#!/usr/bin/env python3
"""Build the static web site of the browser version (GitHub Pages): the play page + the game server's Python files for Pyodide.

    python3 -I re-tools/build_pages.py OUT_DIR

OUT_DIR/            re-tools/webspike/static/* (index.html, app.js, browserserver.js, server-worker.js, ...)
OUT_DIR/py/         server/*.py + gofa_core, the two protocol tables, the map / text import helpers, manifest.json
Works from this repository and from the public copy (re-tools/make_public.py), which the GitHub Actions workflow runs it in.
No game files: players import their own .ipa in the browser (server-worker.js builds data/ from it).
"""
import hashlib
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC = os.path.join(ROOT, "re-tools", "webspike", "static")
PY = ["server/server.py", "server/schema.py", "server/pb.py", "server/netconf.py", "server/auto_skip.txt",
      "protos/messages.json", "protos/enum_fields.json", "protos/statics_key_enums.json",
      "re-tools/map_shift.py", "re-tools/loca_dump.py", "re-tools/loca_en_only.py"]


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    out = os.path.abspath(sys.argv[1])
    if os.path.exists(out):
        shutil.rmtree(out)
    shutil.copytree(STATIC, out, ignore=shutil.ignore_patterns(".DS_Store"))
    files = list(PY)
    for base, dirs, names in os.walk(os.path.join(ROOT, "server", "gofa_core")):
        dirs[:] = [d for d in dirs if d != "__pycache__"]
        files += [os.path.relpath(os.path.join(base, n), ROOT) for n in names if n.endswith(".py")]
    h = hashlib.sha256()
    for rel in sorted(files):
        dest = os.path.join(out, "py", rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, rel), dest)
        h.update(rel.encode() + open(dest, "rb").read())
    json.dump({"version": h.hexdigest()[:12], "files": sorted(files)}, open(os.path.join(out, "py", "manifest.json"), "w"), indent=1)
    open(os.path.join(out, ".nojekyll"), "w").close()   # serve every file as it is
    print(f"built {out}: page + {len(files)} server files (version {h.hexdigest()[:12]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
