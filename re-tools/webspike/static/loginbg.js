/* Login screen backgrounds: the game's three species backgrounds (rgba_high/background_race_*.jpg) from the imported IPA (art.js), or from the
   local relay's /art/ui/ (re-tools/import_app.py copies them there). They fade in turn every 10 s and slowly zoom in each time. Without them
   the plain gradient of #loginbg stays (index.html). */
(function () {
  "use strict";
  const NAMES = ["background_race_terran.jpg", "background_race_vossk.jpg", "background_race_nivelian.jpg"];
  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(src); i.onerror = () => res(null); i.src = src; });
  document.addEventListener("DOMContentLoaded", async () => {
    const box = document.getElementById("loginbg"); if (!box) return;
    if (window.GoFAArt) await GoFAArt.ready;
    const srcs = [];
    for (const n of NAMES) {
      const u = (window.GoFAArt && GoFAArt.url(n)) || (window.GoFAServer && GoFAServer.browser ? null : "/art/ui/" + n);
      const ok = u && await load(u); if (ok) srcs.push(ok);
    }
    if (!srcs.length) return;
    const slides = srcs.map((s) => { const d = document.createElement("div"); d.className = "slide"; d.style.backgroundImage = "url(\"" + s + "\")"; box.append(d); return d; });
    let i = Math.floor(Math.random() * slides.length);
    const show = () => {
      if (!document.body.classList.contains("at-login")) return;   // in the game: stop
      slides.forEach((d, k) => { if (k !== i) d.classList.remove("on"); });
      const d = slides[i]; d.classList.remove("on"); void d.offsetWidth; d.classList.add("on");   // restart the zoom
      i = (i + 1) % slides.length;
    };
    show();
    if (slides.length > 1) { const t = setInterval(() => { if (!document.body.classList.contains("at-login")) clearInterval(t); else show(); }, 10000); }
  });
})();
