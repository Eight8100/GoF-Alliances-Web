/* The new player's start: the species choice (the game's SELECT YOUR COMMANDER AND SPECIES screen) and the tutorial's
   in-world hints. Words come from the player's own copy (help.js), art from the imported game file. No recording shows
   the species screen, so its layout is ours, built from the game's parts; the hints follow Random.MP4 69-81 s (a cyan
   arrow over the next thing to tap, rings pulsing round it). */
"use strict";
(() => {
  const art = (n) => (window.GoFAArt && window.GoFAArt.url(n)) ||
    (window.GoFAServer && window.GoFAServer.browser ? "" : "/art/ui/" + n + (/\.\w+$/.test(n) ? "" : ".png"));
  const say = (key, own) => (window.GoFAHelp && window.GoFAHelp.say(key)) || own;
  const el = (tag, cls, parent, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.append(e); return e; };

  function style() {
    if (document.getElementById("startCss")) return;
    el("style", null, document.head, `
      .sp-screen{position:fixed;inset:0;z-index:1000;overflow:auto;display:flex;background:#03121f center/cover no-repeat;color:#fff;
        font-family:"Klavika","DIN Alternate",Bahnschrift,"Arial Narrow",sans-serif;letter-spacing:.03em}
      .sp-box{margin:auto;box-sizing:border-box;width:min(880px,96vw);padding:20px 22px 18px;border-radius:14px;border:2.5px solid #6f7a84;
        background:linear-gradient(180deg,rgba(11,74,114,.92),rgba(3,34,58,.94));box-shadow:inset 0 0 0 4px #041a2a,inset 0 0 0 5.5px #01d4fd,0 14px 40px rgba(0,0,0,.7)}
      .sp-box h2{margin:2px 6px 14px;padding-bottom:10px;border-bottom:1.5px solid rgba(1,212,253,.6);font-weight:400;font-size:22px}
      .sp-cards{display:flex;gap:12px}
      .sp-screen button{text-transform:none;opacity:1}
      .sp-screen button.sp-card{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;margin:0;padding:10px 8px 12px;border:2px solid rgba(200,230,245,.25);
        border-radius:10px;background:rgba(3,24,40,.6);color:#fff;font:inherit;cursor:pointer;text-align:center}
      .sp-screen button.sp-card[aria-pressed="true"]{border:2px solid #01d4fd;box-shadow:0 0 0 2px #01d4fd,0 0 22px 6px rgba(1,212,253,.45);background:rgba(16,104,150,.85)}
      .sp-card img{width:100%;max-width:190px;aspect-ratio:1;object-fit:contain}
      .sp-card strong{font-weight:400;font-size:20px}
      .sp-label{font-size:13px;color:#38d6f2;text-transform:uppercase}
      .sp-bonus{font-size:14px;line-height:1.35}
      .sp-about{min-height:5.4em;max-height:8.1em;overflow:auto;margin:12px 6px;font-size:14px;line-height:1.35;white-space:pre-line;color:#d7ecf8}
      .sp-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
      .sp-screen .sp-row button{text-transform:uppercase;margin:0;padding:10px 18px;border-radius:22px;border:2px solid #eef3f6;background:#0a1824;color:#fff;font:inherit;font-size:16px;cursor:pointer}
      .sp-screen .sp-row button[aria-pressed="true"]{background:#f2a516!important;border-color:#f2a516!important;color:#1a1004!important}
      .sp-gender{display:flex;gap:8px;margin-right:auto}
      .sp-screen .sp-row button.sp-go{border-color:#01d4fd;box-shadow:0 0 12px 2px rgba(1,212,253,.35)}
      @media (max-width:620px){.sp-cards{flex-direction:column}.sp-card img{max-width:120px}}
      .th-hint{position:absolute;width:0;height:0;z-index:60;pointer-events:none}
      .th-ring{position:absolute;left:-90px;top:-90px;width:180px;height:180px;box-sizing:border-box;border-radius:50%;border:7px solid #01d4fd;opacity:0;animation:th-ring 1.8s ease-out infinite}
      .th-ring:nth-child(2){animation-delay:.6s}.th-ring:nth-child(3){animation-delay:1.2s}
      .th-arrow{position:absolute;left:-30px;top:-142px;width:60px;height:66px;animation:th-bob .7s ease-in-out infinite alternate;filter:drop-shadow(0 0 8px rgba(1,212,253,.9))}
      @keyframes th-ring{from{transform:scale(.3);opacity:.95}to{transform:scale(1.35);opacity:0}}
      @keyframes th-bob{from{transform:translateY(0)}to{transform:translateY(22px)}}`).id = "startCss";
  }

  /* ---- species: Terran / Vossk / Nivelian (the only three offered) with their specialty and a male or female commander ---- */
  const SPECIES = [
    { race: 1, own: "Terran", face: "terran", back: "terran", name: "CAPTION_RACE_TYPE_TERRAN", bonus: "INFO_SPECIES_SPECIALTY_TERRAN", about: "DESC_INFOSCEEN_PROFILE_SPECIES_TERRAN" },
    { race: 2, own: "Vossk", face: "vossk", back: "vossk", name: "CAPTION_RACE_TYPE_VOSSK", bonus: "INFO_SPECIES_SPECIALTY_VOSSK", about: "DESC_INFOSCREEN_PROFILE_SPECIES_VOSSK" },
    { race: 3, own: "Nivelian", face: "nivellian", back: "nivelian", name: "CAPTION_RACE_TYPE_NIVELIAN", bonus: "INFO_SPECIES_SPECIALTY_NIVELLIAN", about: "DESC_INFOSCREEN_PROFILE_SPECIES_NIVELIAN" },
  ];
  async function chooseSpecies() {   // -> { race: 1-3 (0 = back), female }
    if (window.GoFAArt) await window.GoFAArt.ready;
    if (window.GoFAHelp) await Promise.resolve(window.GoFAHelp.load()).catch(() => {});
    style();
    return new Promise((done) => {
      let pick = 0, female = false;
      const root = el("div", "sp-screen", document.body); root.id = "speciesbox";
      const box = el("div", "sp-box", root);
      el("h2", null, box, say("CAPTION_COMMANDER_SELECTION", "SELECT YOUR COMMANDER AND SPECIES"));
      const cards = el("div", "sp-cards", box);
      const list = SPECIES.map((s, i) => {
        const card = el("button", "sp-card", cards); card.type = "button";
        const img = el("img", null, card); img.alt = "";
        el("strong", null, card, say(s.name, s.own).toUpperCase());
        el("span", "sp-label", card, say("CAPTION_SPECIES_SPECIALTY", "Species specialty"));
        el("span", "sp-bonus", card, say(s.bonus, ""));
        card.onclick = () => { pick = i; draw(); };
        return { card, img };
      });
      const about = el("p", "sp-about", box), row = el("div", "sp-row", box), gender = el("div", "sp-gender", row);
      const gb = ["Male", "Female"].map((t, i) => { const b = el("button", null, gender, t); b.type = "button"; b.onclick = () => { female = !!i; draw(); }; return b; });
      const back = el("button", null, row, "Back"), go = el("button", "sp-go", row, say("CAPTION_START_GAME", "START GAME"));
      back.type = go.type = "button";
      const finish = (race) => { root.remove(); done({ race, female }); };
      back.onclick = () => finish(0); go.onclick = () => finish(SPECIES[pick].race);
      function draw() {
        list.forEach(({ card, img }, i) => {
          const base = "commander_" + SPECIES[i].face + "_lvl_1";
          card.setAttribute("aria-pressed", String(i === pick)); img.src = (female && art(base + "_alt")) || art(base);
        });
        gb.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === female)));
        about.textContent = say(SPECIES[pick].about, "");
        const bg = art("background_race_" + SPECIES[pick].back + ".jpg");
        root.style.backgroundImage = bg ? `linear-gradient(rgba(2,12,22,.45),rgba(2,12,22,.75)),url("${bg}")` : "";
      }
      draw();
    });
  }

  /* ---- tutorial hints: per mission the things to tap, outermost first; the arrow sits on the deepest one on screen.
     port.js marks its controls with data-hint. ---- */
  const build = (t) => ["structures", "new", "build:" + t];
  const inside = (t, ...more) => ["structures", "struct:" + t, ...more];
  const CHAIN = {
    2: build(3), 3: ["structures", "up:1"], 4: ["structures", "up:3"], 5: build(2),
    6: inside(2, "tab:CARRIERS", "unit:c", "confirm"), 8: inside(2, "tab:SHIPS", "unit:s", "confirm"),
    10: ["system"], 11: ["menu_fleets"], 12: ["menu_fleets"], 14: ["system"], 16: build(8), 17: inside(8, "tab:SCAN", "drones"),
    18: ["system"], 19: build(6), 20: inside(6, "tab:TROOPS", "confirm"), 21: ["menu_fleets"], 23: inside(8, "tab:SCAN", "scan"),
    24: inside(8, "tab:MISSIONS", "confirm"), 26: build(7), 28: inside(7, "tab:RESEARCH", "research"), 29: build(10),
    30: inside(10, "tab:TRADE", "confirm"), 37: ["commander", "tab:SKILLS"], 42: ["system"], 51: ["system"],
  };
  let cur = null, layer = null, timers = [];
  function onScreen(e) {   // its box, if nothing covers its middle
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && (top === e || e.contains(top)) ? r : null;
  }
  function target() {
    const chain = CHAIN[cur.id];
    for (let i = chain.length - 1; i >= 0; i--)
      for (const e of cur.stage.querySelectorAll('[data-hint="' + chain[i] + '"]')) { const r = onScreen(e); if (r) return r; }
    return null;
  }
  function tick() {
    if (!cur) return;
    const r = cur.paused() || cur.waiting(cur.id) ? null : target();
    layer.style.display = r ? "block" : "none";
    if (!r) return;
    const s = cur.stage.getBoundingClientRect(), k = s.width / cur.stage.offsetWidth || 1;
    layer.style.left = (r.left + r.width / 2 - s.left) / k + "px"; layer.style.top = (r.top + r.height / 2 - s.top) / k + "px";
  }
  function stop() { timers.forEach(clearInterval); timers = []; if (layer) layer.remove(); layer = cur = null; }
  // ctx: stage, paused() (a screen of the tutorial is open), waiting(id) (the order is running), done(id) -> Promise<bool>
  function start(id, ctx) {
    stop(); if (!CHAIN[id]) return;
    style(); cur = { id, ...ctx };
    layer = el("div", "th-hint", cur.stage);
    for (let i = 0; i < 3; i++) el("div", "th-ring", layer);
    el("div", "th-arrow", layer).innerHTML = '<svg viewBox="0 0 60 66" width="60" height="66"><path d="M19 2h22v32h16L30 64 3 34h16z" fill="#2fd8ff" stroke="#e8fbff" stroke-width="3" stroke-linejoin="round"/></svg>';
    const mine = cur;
    timers = [setInterval(tick, 250), setInterval(() => mine.done(id).then((d) => { if (d && cur === mine) stop(); }).catch(() => {}), 2500)];
    tick();
  }

  window.GoFAStart = { chooseSpecies, hints: { start, stop, get mission() { return cur && cur.id; } } };
})();
