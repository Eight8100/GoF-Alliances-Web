/* Login screen backgrounds: the game's three species backgrounds (rgba_high/background_race_*.jpg) from the imported IPA (art.js), or from the
   local relay's /art/ui/ (re-tools/import_app.py copies them there). Each fades in from black, slowly zooms while shown (about 12 s), fades back to black, then the next one. Without them
   the plain gradient of #loginbg stays (index.html). */
(function () {
  "use strict";
  const NAMES = ["background_race_terran.jpg", "background_race_vossk.jpg", "background_race_nivelian.jpg"];
  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(src); i.onerror = () => res(null); i.src = src; });
  document.addEventListener("DOMContentLoaded", async () => {
    const box = document.getElementById("loginbg"); if (!box) return;
    if (window.GoFAArt) await GoFAArt.ready;
    if (window.GoFAServer) await GoFAServer.mode;   // browser version: no /art/ui/ fallback (that is the local relay's)
    {   // the game's UI face (Klavika) for the start screen too: from the imported IPA, or the local relay's copy
      const src = window.GoFAArt && GoFAArt.font ? GoFAArt.font : window.GoFAServer && GoFAServer.browser ? null : "url(/art/font/klavika.ttf)";
      if (src) new FontFace("Klavika", src).load().then((f) => document.fonts.add(f)).catch(() => {});
    }
    const srcs = [];
    for (const n of NAMES) {
      const u = (window.GoFAArt && GoFAArt.url(n)) || (window.GoFAServer && GoFAServer.browser ? null : "/art/ui/" + n);
      const ok = u && await load(u); if (ok) srcs.push(ok);
    }
    if (!srcs.length) return;
    box.classList.add("art");   // pure black between the images: the placeholder grid is only for before the import
    const slides = srcs.map((s) => { const d = document.createElement("div"); d.className = "slide"; d.style.backgroundImage = "url(\"" + s + "\")"; box.append(d); return d; });
    // one image at a time: fade in from black, zoom slowly the whole time it is visible, fade back to black, then the next one starts
    // (the zoom only restarts while the image is invisible). Web Animations on transform / opacity: run on the compositor, smooth.
    const FADE = 1800, HOLD = 8400, GAP = 400, ZOOM = 1.08;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let i = Math.floor(Math.random() * slides.length);
    while (document.body.classList.contains("at-login")) {
      const d = slides[i]; i = (i + 1) % slides.length;
      d.getAnimations().forEach((a) => a.cancel());
      if (!still) d.animate([{ transform: "scale(1) translateZ(0)" }, { transform: "scale(" + ZOOM + ") translateZ(0)" }], { duration: 2 * FADE + HOLD + 200, easing: "linear", fill: "forwards" });
      await d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: "ease-out", fill: "forwards" }).finished;
      await wait(HOLD);
      if (slides.length === 1 && !document.body.classList.contains("at-login")) break;
      await d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: "ease-in", fill: "forwards" }).finished;
      await wait(GAP);
    }
  });
})();
