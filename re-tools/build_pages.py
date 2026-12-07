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
import re
import shutil
import sys
import time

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
    # cache busting: GitHub Pages lets browsers keep files for 10 minutes, so right after a deploy a new page could run old scripts
    # (e.g. an old import worker). Every local script URL gets ?v=<hash of the site>, so one deploy always loads one matching set.
    js = sorted(n for n in os.listdir(out) if n.endswith(".js"))
    sh = hashlib.sha256(h.digest())
    for n in js + ["index.html", "setup.html"]:
        if os.path.isfile(os.path.join(out, n)):
            sh.update(open(os.path.join(out, n), "rb").read())
    v = sh.hexdigest()[:10]
    pat = re.compile(r'(["\'])(' + "|".join(re.escape(n) for n in js) + r')\1')
    for n in js + ["index.html"]:
        p = os.path.join(out, n)
        t = open(p, encoding="utf-8").read()
        t2 = pat.sub(lambda m: m.group(1) + m.group(2) + "?v=" + v + m.group(1), t)
        if t2 != t:
            open(p, "w", encoding="utf-8").write(t2)
    # release label: the build date (vYY.MM.DD, UTC; GOFA_VERSION overrides it, e.g. v26.12.07b for a second release that day)
    rel = os.environ.get("GOFA_VERSION") or time.strftime("v%y.%m.%d", time.gmtime())
    p = os.path.join(out, "index.html")
    t = open(p, encoding="utf-8").read()
    open(p, "w", encoding="utf-8").write(t.replace('<div class="lp-ver" id="lpVer"></div>', f'<div class="lp-ver" id="lpVer">Beta \u00b7 {rel}</div>'))
    open(os.path.join(out, ".nojekyll"), "w").close()   # serve every file as it is
    print(f"built {out} ({rel}): page + {len(files)} server files (version {h.hexdigest()[:12]}, scripts ?v={v})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
