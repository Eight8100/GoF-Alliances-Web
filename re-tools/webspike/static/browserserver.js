/* GoFAServer: play without the local relay (e.g. on GitHub Pages). If relay/info does not answer, the page's /action, /debug/quote and /relay/*
   requests go to server-worker.js (server/server.py in Pyodide, saves in this browser's IndexedDB) instead of the network. With the relay
   (python3 -I re-tools/webspike/relay.py) nothing here changes anything. Load before wire.js / app.js. */
(function () {
  "use strict";
  const nativeFetch = window.fetch.bind(window);
  const S = window.GoFAServer = { browser: false };
  let worker = null, seq = 0;
  const wait = new Map();
  function ask(m) {
    if (!worker) {
      worker = new Worker("server-worker.js", { type: "module" });
      worker.onmessage = (e) => { const r = e.data, p = wait.get(r.id); if (!p) return; wait.delete(r.id); r.error ? p.rej(new Error(r.error)) : p.res(r); };
      worker.onerror = (e) => { for (const p of wait.values()) p.rej(new Error(e.message || "the game server did not start")); wait.clear(); };
    }
    return new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej }); worker.postMessage({ ...m, id }); });
  }
  // relay or browser: the relay answers relay/info next to the page (the relay serves the page at /)
  S.mode = (async () => {
    if (location.protocol === "file:") return "none";
    try { const r = await nativeFetch("relay/info", { cache: "no-store" }); if (r.ok && "upstream" in (await r.json())) return "relay"; } catch (e) { /* no relay */ }
    S.browser = true;
    return "browser";
  })();
  const OURS = /^\/(action|debug\/|relay\/|art\/)/;
  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const u = new URL(url, location.href);
    if (u.origin !== location.origin || !OURS.test(u.pathname) || (await S.mode) !== "browser") return nativeFetch(input, init);
    if (u.pathname === "/relay/info") return new Response(JSON.stringify({ upstream: "", sandbox: false, mode: "browser" }), { headers: { "Content-Type": "application/json" } });
    if (u.pathname.startsWith("/art/")) return new Response("the art comes from your imported IPA in the browser version", { status: 404 });
    const method = ((init && init.method) || (input instanceof Request ? input.method : "GET")).toUpperCase();
    let body = init && init.body != null ? init.body : input instanceof Request && method === "POST" ? await input.arrayBuffer() : null;
    if (body != null) body = typeof body === "string" ? new TextEncoder().encode(body) : new Uint8Array(body instanceof ArrayBuffer ? body.slice(0) : body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength));
    const r = await ask({ op: "call", method, url: u.pathname + u.search, body });
    return new Response(r.body, { status: r.status, headers: { "Content-Type": r.type } });
  };
  S.status = () => ask({ op: "status" });
  S.importData = (map, loca) => ask({ op: "import", map: new Uint8Array(map), loca: new Uint8Array(loca) });
  S.exportSave = async () => {
    const r = await ask({ op: "export" }), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([r.bytes], { type: "application/zip" }));
    a.download = "gofa-save-" + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "") + ".zip";
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  S.forgetData = () => ask({ op: "forgetData" });
  S.resetSave = () => ask({ op: "reset" });   // testing only: every saved commander goes
  S.importSave = async (file) => ask({ op: "importSave", bytes: new Uint8Array(await file.arrayBuffer()) });

  // the page part: shown only in the browser version (index.html #browserBox, #saveBtns)
  document.addEventListener("DOMContentLoaded", async () => {
    if ((await S.mode) !== "browser") return;
    const $ = (id) => document.getElementById(id), box = $("browserBox"), btn = $("loginbtn");
    const stEl = $("ipaState"), st = {   // status line: a new message fades in; only the percentage changing does not
      set textContent(t) { const same = stEl.textContent.replace(/\d+ %/, "") === t.replace(/\d+ %/, ""); stEl.textContent = t;
        if (!same && stEl.animate) stEl.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out" }); },
      get textContent() { return stEl.textContent; } };
    if (box) box.hidden = false;
    document.body.classList.add("needs-ipa");   // first visit: only the game-file step shows until the IPA is loaded (index.html CSS)
    document.body.classList.add("browser-mode");
    for (const id of ["saveBtns", "loginSaves"]) { const e = $(id); if (e) e.hidden = false; }
    const refresh = async () => {
      st.textContent = "Loading ...";
      const slow = setTimeout(() => { if (/^Loading/.test(stEl.textContent)) st.textContent = "Still loading ... If this does not finish, close any other tabs of this game and reload the page."; }, 30000);
      try {
        const s = await S.status(); clearTimeout(slow);
        st.textContent = s.imported ? "Game files loaded. You\u2019re ready to play." : "To play, load the game file (.ipa) from your own copy of Galaxy on Fire: Alliances 1.16.1. It stays on your device: nothing is uploaded.";
        if (s.imported && window.GoFAArt) { await GoFAArt.ready; if (!GoFAArt.url("background_race_terran.jpg")) st.textContent = "Game files loaded. Load the game file again to add the background pictures."; else if (!GoFAArt.url("intro_movie.mp4")) st.textContent = "Game files loaded. Load the game file again to add the intro video."; }   // imported before the backgrounds were taken from the IPA
        $("ipaPick").hidden = false; if ($("ipaRemove")) $("ipaRemove").hidden = !s.imported;
        $("ipaPickText").textContent = s.imported ? "Load again" : "Choose game file (.ipa)";
        document.body.classList.toggle("needs-ipa", !s.imported); $("ipaLabel").textContent = s.imported ? "Game file" : "Get started";
        if (btn) { btn.disabled = !s.imported; if (!s.imported) btn.title = "import your IPA first"; }
        return s;
      } catch (e) { st.textContent = "Something went wrong while loading: " + e.message; if (btn) btn.disabled = true; return null; }
    };
    await refresh();
    $("ipaFile").onchange = async () => {
      const f = $("ipaFile").files[0]; $("ipaFile").value = ""; if (!f || !window.GoFAArt) return;
      if (btn) btn.disabled = true;
      try {
        // one bar for the whole import: images 4-72 %, 3D scene 72-82 %, galaxy map 82-99 % (no count from that step: it creeps), reload 100 %
        const bar = $("ipaBar"), fill = bar.firstElementChild; let pct = 0, creep = null;
        const to = (p) => { pct = Math.max(pct, Math.min(100, p)); fill.style.width = pct.toFixed(1) + "%"; };
        bar.hidden = false; $("ipaPick").hidden = true; to(1); st.textContent = "Reading the game file ...";
        const r = await GoFAArt.fromIpa(f, (d, t, s) => {
          if (s && /3D/.test(s)) { to(72); st.textContent = "Loading the 3D models ..."; }
          else if (s && /galaxy/.test(s)) { to(82); st.textContent = "Building the galaxy map ..."; creep = setInterval(() => to(pct + (99 - pct) * 0.06), 500); }
          else if (s) to(pct < 4 ? 4 : pct);
          else if (t) { to(4 + 68 * d / t); if (!/images/.test(st.textContent)) st.textContent = "Loading the images ..."; }
        });
        clearInterval(creep);
        if (!r.game) throw new Error("no galaxy map or texts inside: this is not the Galaxy on Fire: Alliances 1.16.1 IPA");
        to(100); st.textContent = "Done: starting the game ..."; setTimeout(() => location.reload(), 700);
      } catch (e) { $("ipaBar").hidden = true; st.textContent = "Import failed: " + e.message; await refresh(); }
    };
    if ($("ipaRemove")) $("ipaRemove").onclick = async () => {
      if (!confirm("Remove the game file (.ipa data) from this browser? Your saved progress stays. To play again, load the game file again.")) return;
      try { await S.forgetData(); if (window.GoFAArt) await GoFAArt.forget(); location.reload(); }
      catch (e) { alert("Removing failed: " + e.message); }
    };
    const exp = () => S.exportSave().catch((e) => alert("Export failed: " + e.message));
    $("saveExport").onclick = exp; if ($("saveExport2")) $("saveExport2").onclick = exp;
    const imp = async (inp) => {
      const f = inp.files[0]; inp.value = ""; if (!f) return;
      if (!confirm("Replace the game saved in this browser with " + f.name + "? (Export your current save first if you want to keep it.)")) return;
      try { const r = await S.importSave(f); alert("Save imported (" + r.files + " files): the page reloads."); location.reload(); }
      catch (e) { alert("Import failed: " + e.message); }
    };
    $("saveImport").onchange = () => imp($("saveImport"));
    if ($("saveImport2")) $("saveImport2").onchange = () => imp($("saveImport2"));
  });
})();
