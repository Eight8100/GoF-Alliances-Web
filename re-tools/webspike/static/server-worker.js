/* The game server inside the browser (no relay, e.g. GitHub Pages): server/server.py running in Pyodide in this Web Worker.
   browserserver.js sends it the page's /action, /debug/quote and /relay/* requests; server.call() answers them without HTTP.

   Files: the server code comes from py/ next to this page (py/manifest.json, built by re-tools/build_pages.py). The game data is built here once
   from the player's own IPA (galaxy map + texts, as re-tools/import_app.py does on disk) and, with the saves, kept in this browser's IndexedDB
   (IDBFS mounted at /gofa/save, synced after every action). Nothing is uploaded. Fishlabs files never come from the web site. */
// a module worker (new Worker(..., { type: "module" })): Pyodide 314 has no classic-worker build
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";   // pinned: the server is tested on this Pyodide (Python 3.14)

const G = "/gofa", SAVE = G + "/save";
let py = null, FS = null, serverLoaded = false, frozen = false;   // frozen: a save / the data was replaced, the page reloads

const sync = (populate) => new Promise((res, rej) => FS.syncfs(populate, (e) => (e ? rej(e) : res())));
const exists = (p) => { try { FS.stat(p); return true; } catch (e) { return false; } };
const hasData = () => ["1931642559.map", "1931642560.map", "base_loc", "loca_en.tsv"].every((n) => exists(SAVE + "/data/" + n));

const PY_SETUP = `
import io, json, os, runpy, shutil, sys, zipfile
os.environ["GOFA_NO_CAPTURES"] = "1"
os.environ["GOFA_SPECIES_SELECT"] = "1"   # a new commander picks a species, as in the game
G, SAVE = "/gofa", "/gofa/save"
for d in ("state", "backups", "data"):
    os.makedirs(f"{SAVE}/{d}", exist_ok=True)
for n, t in (("state", "server/state"), ("backups", "server/backups")):
    if not os.path.islink(f"{G}/{t}"):
        os.symlink(f"{SAVE}/{n}", f"{G}/{t}")
sys.path.insert(0, f"{G}/server")

def gofa_build(orig, loca):
    """re-tools/import_app.py steps 2-3 in the browser: built in memory (/gofa/data), the results kept in /gofa/save/data."""
    D = f"{G}/data"
    shutil.rmtree(D, ignore_errors=True)
    os.makedirs(D)
    open(f"{D}/1931642559.map", "wb").write(orig.to_bytes())
    open(f"{D}/base_loc", "wb").write(loca.to_bytes())
    zipfile.ZipFile(f"{D}/base_loc").extractall(f"{D}/base_loc_x")
    os.chdir(G)
    for argv in (["loca_dump.py"], ["loca_en_only.py"],
                 ["map_shift.py", f"{D}/1931642559.map", f"{D}/1931642560.map", "32", f"{G}/server"]):
        sys.argv = argv
        runpy.run_path(f"{G}/re-tools/{argv[0]}", run_name="__main__")
    shutil.rmtree(f"{D}/base_loc_x")
    for n in ("1931642559.map", "1931642560.map", "base_loc", "base_loc_en", "loca_en.tsv"):
        shutil.copyfile(f"{D}/{n}", f"{SAVE}/data/{n}")
    gofa_link()

def gofa_link():
    """/gofa/data = links to the kept files + the map sectors unpacked in memory (data/map_x, as import_app.py)."""
    os.makedirs(f"{G}/data", exist_ok=True)
    for n in ("1931642559.map", "1931642560.map", "base_loc", "base_loc_en", "loca_en.tsv"):
        p = f"{G}/data/{n}"
        if not os.path.lexists(p):
            os.symlink(f"{SAVE}/data/{n}", p)
    if os.path.isfile(f"{G}/data/1931642559.map") and not os.path.isdir(f"{G}/data/map_x"):
        zipfile.ZipFile(f"{G}/data/1931642559.map").extractall(f"{G}/data/map_x")

def gofa_call(method, path, body):
    import server
    st, h, b = server.call(method, path, body.to_bytes() if body is not None else b"")
    return st, json.dumps(h), b

def gofa_reset():
    """Testing only (menu): every commander and backup goes; the data built from the game file stays."""
    for d in ("state", "backups"):
        shutil.rmtree(f"{SAVE}/{d}", ignore_errors=True)
        os.makedirs(f"{SAVE}/{d}")

def gofa_export():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("GOFA_SAVE.txt", "Galaxy on Fire: Alliances web version save (server/state). Import it on the play page.\\n")
        for base, dirs, names in os.walk(f"{SAVE}/state"):
            for n in names:
                full = os.path.join(base, n)
                z.write(full, "state/" + os.path.relpath(full, f"{SAVE}/state"))
    return buf.getvalue()

def gofa_import_save(data):
    z = zipfile.ZipFile(io.BytesIO(data.to_bytes()))
    names = [n for n in z.namelist() if n.startswith("state/") and not n.endswith("/")]
    if not names or any(".." in n or n.startswith("/") for n in names):
        raise ValueError("not a GoFA save file")
    shutil.rmtree(f"{SAVE}/state")
    os.makedirs(f"{SAVE}/state")
    for n in names:
        dest = os.path.join(f"{SAVE}/state", n[len("state/"):])
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, "wb").write(z.read(n))
    return len(names)
`;

async function boot() {
  const { loadPyodide } = await import(PYODIDE + "pyodide.mjs");
  py = await loadPyodide({ indexURL: PYODIDE });
  FS = py.FS;
  const man = await (await fetch("py/manifest.json", { cache: "no-cache" })).json();
  await Promise.all(man.files.map(async (rel) => {
    const r = await fetch("py/" + rel + "?v=" + man.version);
    if (!r.ok) throw new Error("server file missing: " + rel);
    const dest = G + "/" + rel; FS.mkdirTree(dest.slice(0, dest.lastIndexOf("/")));
    FS.writeFile(dest, new Uint8Array(await r.arrayBuffer()));
  }));
  FS.mkdirTree(SAVE); FS.mount(FS.filesystems.IDBFS, {}, SAVE);
  await sync(true);
  py.runPython(PY_SETUP);
  if (hasData()) { py.globals.get("gofa_link")(); }
  return { version: man.version };
}
const booted = boot();

async function loadServer() {
  if (serverLoaded) return;
  if (!hasData()) throw Object.assign(new Error("import your app first"), { status: 503 });
  py.runPython("import os; os.chdir('/gofa/server'); import server");
  serverLoaded = true;
}

const enc = new TextEncoder();
function local(path, query) {   // the relay's own read-only endpoints, answered from the imported files
  if (path === "/relay/info") return [200, "application/json", enc.encode(JSON.stringify({ upstream: "", sandbox: false, mode: "browser" }))];
  if (path === "/relay/sector") {
    const x = +query.get("x"), y = +query.get("y");
    if (!(x >= 0 && x < 100 && y >= 0 && y < 100) || !exists(G + "/data/map_x/" + x + "_" + y)) return [404, "text/plain", enc.encode("no such sector")];
    return [200, "application/octet-stream", FS.readFile(G + "/data/map_x/" + x + "_" + y)];
  }
  if (path === "/relay/loca") {
    if (!exists(G + "/data/loca_en.tsv")) return [404, "text/plain", enc.encode("import your app first")];
    const pre = (query.get("prefix") || "").split(",").filter((p) => /^[A-Z0-9_]{1,40}$/.test(p)), out = {};
    for (const line of FS.readFile(G + "/data/loca_en.tsv", { encoding: "utf8" }).split("\n")) {
      const i = line.indexOf("\t"), k = i < 0 ? line : line.slice(0, i);
      if (pre.length && pre.some((p) => k.startsWith(p))) out[k] = i < 0 ? "" : line.slice(i + 1);
    }
    return [200, "application/json; charset=utf-8", enc.encode(JSON.stringify(out))];
  }
  return null;
}

async function handle(m) {
  const info = await booted;
  if (m.op === "status") return { ready: true, imported: hasData(), version: info.version };
  if (m.op === "import") {
    frozen = true;
    py.globals.get("gofa_build")(new Uint8Array(m.map), new Uint8Array(m.loca));
    await sync(false);
    return { imported: true };
  }
  if (m.op === "forgetData") {   // "Remove game file": the data built from the IPA goes; the saves (state/, backups/) stay
    frozen = true;
    for (const n of FS.readdir(SAVE + "/data")) if (n !== "." && n !== "..") FS.unlink(SAVE + "/data/" + n);
    await sync(false);
    return { removed: true };
  }
  if (m.op === "reset") {
    frozen = true;   // the running server must not write the old state back
    py.globals.get("gofa_reset")(); await sync(false); return { reset: true };
  }
  if (m.op === "export") { const p = py.globals.get("gofa_export")(), b = p.toJs(); p.destroy(); return { bytes: b }; }
  if (m.op === "importSave") {
    frozen = true;   // the running server must not write its old state over the imported one
    const n = py.globals.get("gofa_import_save")(new Uint8Array(m.bytes)); await sync(false); return { files: n };
  }
  if (m.op === "call") {
    const u = new URL(m.url, "http://x"), loc = local(u.pathname, u.searchParams);
    if (loc) return { status: loc[0], type: loc[1], body: loc[2] };
    if (frozen) return { status: 503, type: "text/plain", body: enc.encode("reloading") };
    if (u.pathname.startsWith("/relay/")) return { status: 404, type: "text/plain", body: enc.encode("not found") };
    if (u.pathname.startsWith("/debug/") && u.pathname !== "/debug/quote") return { status: 403, type: "text/plain", body: enc.encode("only /debug/quote in the browser version") };
    try { await loadServer(); } catch (e) { return { status: e.status || 500, type: "text/plain", body: enc.encode(e.message) }; }
    const t = py.globals.get("gofa_call")(m.method, u.pathname + u.search, m.body ? new Uint8Array(m.body) : undefined);   // undefined -> None (null would be a JsNull)
    const st = t.get(0), hdr = JSON.parse(t.get(1)), bp = t.get(2), body = bp.toJs(); bp.destroy(); t.destroy();
    if (m.method === "POST") await sync(false);   // every action is saved at once (this browser's IndexedDB)
    return { status: st, type: hdr["Content-Type"] || "application/octet-stream", body };
  }
  throw new Error("unknown op " + m.op);
}

let queue = Promise.resolve();   // one request at a time, in order (the server is not re-entrant)
self.onmessage = (e) => {
  const m = e.data;
  queue = queue.then(() => handle(m)).then(
    (r) => postMessage({ id: m.id, ...r }),
    (err) => postMessage({ id: m.id, error: String((err && err.message) || err) }));
};
