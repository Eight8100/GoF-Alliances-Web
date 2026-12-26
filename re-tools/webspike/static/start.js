/* The new player's start: the intro movie, the species choice (SELECT YOUR COMMANDER AND SPECIES), the four welcome
   slides and the tutorial's in-world hints. Words come from the player's own copy (help.js), videos and art from the
   imported game file. The species screen's layout is a placeholder of ours until it is read off the final client (the
   player guide's picture is the beta screen). The slides use the client's frame art and captions; their layout and
   paging are our reconstruction. The hints follow Random.MP4 69-81 s (a cyan arrow, rings pulsing round it). */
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
      @keyframes th-bob{from{transform:translateY(0)}to{transform:translateY(22px)}}
      .in-screen{position:fixed;inset:0;z-index:1100;background:#000;display:flex;align-items:center;justify-content:center;
        font-family:"Klavika","DIN Alternate",Bahnschrift,"Arial Narrow",sans-serif;letter-spacing:.03em}
      .in-box{position:relative;width:min(100vw,177.78vh);aspect-ratio:16/9}
      .in-box video{width:100%;height:100%;display:block}
      .in-sub{position:absolute;left:6%;right:6%;bottom:6%;text-align:center;color:#fff;font-size:calc(var(--w,800px) * .026);line-height:1.3;text-shadow:0 0 6px #000,0 2px 3px #000}
      .in-screen button{position:absolute;margin:0;border:2px solid rgba(238,243,246,.75);background:rgba(10,24,36,.65);color:#fff;font:inherit;cursor:pointer;opacity:1}
      .in-screen button.in-skip{right:18px;top:18px;padding:9px 22px;border-radius:22px;font-size:16px}
      .in-screen button.in-tap{width:86px;height:86px;border-radius:50%;font-size:30px}
      .in-screen button[hidden]{display:none}
      .ws-root{position:absolute;left:0;top:0;width:2048px;height:1536px;z-index:70;color:#fff}
      .ws-bar{position:absolute;left:0;top:1176px;width:2048px;height:360px}
      .ws-bar div{position:absolute}
      .ws-left{left:0;top:0;width:120px;height:120px}.ws-top{left:120px;top:0;width:1624px;height:120px;background-size:4px 120px}
      .ws-right{left:1744px;top:0;width:304px;height:120px}
      .ws-fill{left:0;top:120px;width:2048px;height:240px;background:#000}
      .ws-text{left:90px;top:56px;width:1640px;font-size:50px;line-height:1.25}
      .ws-text p{margin:0 0 22px}
      .ws-root img.ws-next{position:absolute;left:1856px;top:1306px;width:156px;height:156px;cursor:pointer}`).id = "startCss";
  }

  /* ---- intro: the logo sting, then the 73 s movie (1280 x 720) with the game's own timed subtitles and SKIP. The client
     plays it on its first start (flag intro_played) and again from GAME SETTINGS, REPLAY INTRO. ---- */
  const cues = (raw) => String(raw || "").split(/[|\n]/).map((part) => {   // "hh:mm:ss:ff fade hh:mm:ss:ff fade text", 30 frames a second (help.js turns the | into line breaks)
    const m = /^\s*(\d+):(\d+):(\d+):(\d+)\s+(\d+)\s+(\d+):(\d+):(\d+):(\d+)\s+(\d+)\s+([\s\S]*?)\s*$/.exec(part);
    if (!m) return null;
    const at = (i) => +m[i] * 3600 + +m[i + 1] * 60 + +m[i + 2] + +m[i + 3] / 30;
    return { from: at(1), fadeIn: +m[5] / 30, to: at(6), fadeOut: +m[10] / 30, text: m[11] };
  }).filter(Boolean);
  const hasIntro = () => !!(window.GoFAArt && window.GoFAArt.url("intro_movie.mp4"));
  async function playIntro() {
    if (window.GoFAArt) await window.GoFAArt.ready;
    if (!hasIntro()) return;
    if (window.GoFAHelp) await Promise.resolve(window.GoFAHelp.load()).catch(() => {});
    style();
    await new Promise((done) => {
      const parts = [window.GoFAArt.url("intro_logo.mp4"), window.GoFAArt.url("intro_movie.mp4")].filter(Boolean);
      const root = el("div", "in-screen", document.body); root.id = "introbox";
      const box = el("div", "in-box", root), video = el("video", null, box), sub = el("div", "in-sub", box);
      video.playsInline = true; video.preload = "auto";
      const skip = el("button", "in-skip", root, say("CAPTION_UPPER_SKIP", "SKIP")); skip.type = "button";
      const tap = el("button", "in-tap", root, "\u25B6"); tap.type = "button"; tap.title = "Play"; tap.hidden = true;
      const list = cues(say("DESC_INTRO_SUBTITLES", ""));
      let i = -1, over = false, frame = 0;
      const finish = () => { if (over) return; over = true; cancelAnimationFrame(frame); video.pause(); video.removeAttribute("src"); root.remove(); removeEventListener("keydown", key); done(); };
      const play = () => { tap.hidden = true; video.play().catch(() => { tap.hidden = false; }); };   // a browser may want a tap before it plays sound
      const next = () => { if (++i >= parts.length) return finish(); video.src = parts[i]; play(); };
      const key = (e) => { if (e.key === "Escape") finish(); };
      const draw = () => {
        const t = video.currentTime, c = i === parts.length - 1 && list.find((q) => t >= q.from && t < q.to);
        sub.textContent = c ? c.text : "";
        if (c) sub.style.opacity = Math.max(0, Math.min(1, (t - c.from) / (c.fadeIn || 0.01), (c.to - t) / (c.fadeOut || 0.01)));
        box.style.setProperty("--w", box.clientWidth + "px");
        frame = requestAnimationFrame(draw);
      };
      video.onended = next; video.onerror = next; skip.onclick = finish; tap.onclick = play; addEventListener("keydown", key);
      next(); draw();
    });
  }
  async function firstIntro() {   // once per browser; Reset progress (testing) brings it back
    if (window.GoFAArt) await window.GoFAArt.ready;
    if (!hasIntro() || localStorage.getItem("gofa.intro")) return;
    await playIntro(); localStorage.setItem("gofa.intro", "1");
  }

  /* ---- welcome slides: four captions in the game's bottom frame (welcome_frame_*) over the running game, in the order the
     client keeps them (1, 3, 2, 4). Drawn in the 2048 x 1536 stage. ---- */
  const SLIDES = [1, 3, 2, 4].map((n) => "CAPTION_WELCOME_SLIDE_" + n);
  async function welcome(stage) {
    if (window.GoFAHelp) await Promise.resolve(window.GoFAHelp.load()).catch(() => {});
    const texts = SLIDES.map((k) => say(k, "")).filter(Boolean);
    if (!texts.length || !art("welcome_frame_left_corner")) return;
    style();
    await new Promise((done) => {
      const root = el("div", "ws-root", stage); root.id = "welcomebox";
      const bar = el("div", "ws-bar", root);
      const piece = (cls, name) => { const d = el("div", cls, bar); d.style.backgroundImage = `url("${art(name)}")`; };
      piece("ws-left", "welcome_frame_left_corner"); piece("ws-top", "welcome_frame_mid_top"); piece("ws-right", "welcome_frame_right_corner");
      el("div", "ws-fill", bar);
      const words = el("div", "ws-text", bar);
      const nb = el("img", "ws-next", root); nb.alt = "Next"; nb.src = art("button_next-round_0");
      nb.onpointerenter = () => (nb.src = art("button_next-round_1")); nb.onpointerleave = () => (nb.src = art("button_next-round_0"));
      let i = 0;
      const show = () => {
        words.textContent = "";
        texts[i].split(/[|\n]/).filter((line) => line.trim()).forEach((line) => el("p", null, words, line.trim()));
        words.animate([{ opacity: 0, transform: "translateX(60px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "ease-out" });
      };
      nb.onclick = () => { if (++i < texts.length) return show(); root.remove(); done(); };
      show();
    });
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

  /* ---- tutorial hints: per mission the things to tap, outermost first; the arrow sits on the deepest one that is on screen (and not greyed out).
     port.js marks its controls with data-hint. A chain may be a function of info() (facts from port.js: a loaded carrier, fighters, ...), for missions
     that need several trips through the menus. Mission 0 = "next up": the advisor (green !), then GET REWARD / START inside the TUTORIAL MISSIONS panel. ---- */
  const HOME = ["planet:own", "row:view"];   // from the system view back to the planet screen (tap the own planet, VIEW PLANET)
  const build = (t) => [...HOME, "structures", "new", "build:" + t];
  const inside = (t, ...more) => [...HOME, "structures", "struct:" + t, ...more];
  const LOAD = (ok, ...pick) => ["menu_fleets", "fleet:open", "loadships", ...pick, ok];   // fleets -> the carrier -> LOAD SHIPS -> what to put aboard -> the check (ok: loadok = anything changed, loadok:c = cargo chosen)
  const FREIGHTER = (i) => (i.yard < 2 ? [...HOME, "structures", "up:2"] : inside(2, "tab:SHIPS", "unit:s:8", "confirm"));   // the freighter needs shipyard level 2
  const RETURN = ["system", "planet:home", "row:relocate", "confirm"];   // the colonise order leaves the carrier at the new planet: first bring it home (the shipyard, the troops and the freighters are there)
  const HOMEFIRST = (i, chain) => (i.away ? RETURN : chain);
  const SEND = (...more) => ["system", ...more, "confirm"];   // system view -> a planet -> its row -> the carrier row's button
  const BACKHOME = ["planet:own", "row:view", "menu_planetlist", "list:home"];   // from a planet beyond the jumpgate: the planet list, the home planet
  const ANYWHERE = [0, 37, 51];   // these work from any planet; the others need the home system
  const CHAIN = {
    0: ["advisor"],
    2: build(3), 3: [...HOME, "structures", "up:1"], 4: [...HOME, "structures", "up:3"], 5: build(2),
    6: inside(2, "tab:CARRIERS", "unit:c:1", "confirm"), 8: inside(2, "tab:SHIPS", "unit:s:1", "confirm"),
    10: (i) => (i.carrier ? SEND("planet:free", "row:colonize") : LOAD("loadok", "load:s1")),
    11: (i) => HOMEFIRST(i, i.freighter ? LOAD("loadok:c", "load:s8", "load:r1") : FREIGHTER(i)),
    12: (i) => (i.cargo ? ["system", "planet:colony", "row:deliver", "deliver"] : HOMEFIRST(i, i.freighter ? LOAD("loadok:c", "load:s8", "load:r1") : FREIGHTER(i))),
    14: (i) => (i.fighters < 30 ? inside(2, "tab:SHIPS", "unit:s:1", "confirm", "qty") : HOMEFIRST(i, i.armed < 30 ? LOAD("loadok", "loadall:s1") : SEND("planet:pirate", "row:attack"))),
    16: build(8), 17: inside(8, "tab:SCAN", "drones"),
    18: (i) => (i.drones < 1 ? inside(8, "tab:SCAN", "drones") : ["system", "planet:pirate", "row:spy", "spy"]), 19: build(6), 20: inside(6, "tab:TROOPS", "confirm"),
    21: (i) => HOMEFIRST(i, i.freighter ? LOAD("loadok:c", "load:s8", "loadall:r4") : FREIGHTER(i)),
    23: inside(8, "tab:SCAN", "scan", "job-ready"),
    24: (i) => (i.carrier ? inside(8, "tab:MISSIONS", "mission", "confirm") : LOAD("loadok", "load:s1")),
    26: build(7), 28: inside(7, "tab:RESEARCH", "research"), 29: build(10),
    30: inside(10, "tab:TRADE", "confirm"), 37: ["commander", "tab:SKILLS", "skill"], 42: ["system", "jumpgate"],
    // the jump: the gate leads to the start planet's screen; from there its system view, the start planet, RELOCATE FLEET and a carrier's button (no carrier left: a new one first)
    51: (i) => (i.carriers ? ["system", "jumpgate", "planet:start", "row:relocate", "confirm"] : i.outer ? BACKHOME : inside(2, "tab:CARRIERS", "unit:c:1", "confirm")),
  };
  const OUT = ["small_close", "close"];   // the X / back button of a panel or screen that covers what the chain needs (the back button is preferred)
  const PANEL = ["start", "reward"];   // inside the TUTORIAL MISSIONS panel (it covers the screen, so only its own buttons count)
  let cur = null, layer = null, timers = [];
  function onScreen(e) {   // its box, if nothing covers its middle and it is not greyed out
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || +getComputedStyle(e).opacity < 0.7) return null;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && (top === e || e.contains(top)) ? r : null;
  }
  const chainOf = (id) => { const c = CHAIN[id]; const i = cur.info ? cur.info() : {}; return i.outer && !ANYWHERE.includes(id) ? BACKHOME : typeof c === "function" ? c(i) : c; };
  const clippedIn = (e) => {   // inside a scrolling list but outside what it shows: its list and how far to scroll to centre it
    const v = e.closest(".pscroll"); if (!v) return null;
    const r = e.getBoundingClientRect(), vr = v.getBoundingClientRect(); if (!r.width || !vr.width) return null;
    const cy = r.top + r.height / 2; return cy < vr.top || cy > vr.bottom ? { v, vr, by: cy - (vr.top + vr.height / 2) } : null;
  };
  const WAIT = {};
  function target() {
    const chain = cur.paused() ? PANEL : chainOf(cur.id);
    const find = (list) => {
      for (let i = list.length - 1; i >= 0; i--) {
        let clip = null;
        for (const e of cur.stage.querySelectorAll('[data-hint~="' + list[i] + '"]')) { const r = onScreen(e); if (r) return r; if (!clip) { const c = clippedIn(e); if (c) clip = { e, ...c }; } }
        if (clip) {   // it is further down (or up) the list: the list scrolls to it once; if the player scrolls away, the arrow waits at the list's edge
          if (!cur.scrolled.has(clip.e)) { cur.scrolled.add(clip.e); clip.v.scrollTo({ top: clip.v.scrollTop + clip.by, behavior: "smooth" }); return WAIT; }
          const r = clip.e.getBoundingClientRect(); return { left: r.left, width: r.width, top: clip.by > 0 ? clip.vr.bottom - 40 : clip.vr.top + 40, height: 0 };
        }
      }
      return null;
    };
    const r = find(chain); if (r === WAIT) return null;
    return r || (!cur.paused() || cur.stage.querySelector('[data-hint="start"],[data-hint="reward"]') ? find(OUT) : null);   // (the missions panel: only when another panel is in front of its buttons)   // nothing of the chain to tap here (a screen is in the way): the way out of it
  }
  function tick() {
    if (!cur) return;
    if (cur.enabled && !cur.enabled()) return stop();   // HINTS was switched off in the missions panel
    const w = cur.paused() ? false : !!cur.waiting(cur.id);
    if (cur.wasWaiting && !w) check(true);   // a running order just ended: ask the server at once whether the mission is done
    cur.wasWaiting = w;
    const r = w || cur.settle ? null : target();
    layer.style.display = r ? "block" : "none";
    if (!r) return;
    const s = cur.stage.getBoundingClientRect(), k = s.width / cur.stage.offsetWidth || 1;
    layer.style.left = (r.left + r.width / 2 - s.left) / k + "px"; layer.style.top = (r.top + r.height / 2 - s.top) / k + "px";
  }
  function check(settle) {   // is the mission done? (-> next up: the advisor) / is mission 0 still needed? settle: hide the arrow until the answer is in
    const mine = cur; if (!mine || mine.checking) return; mine.checking = true; mine.settle = settle === true;
    mine.done(mine.id).then((d) => {
      mine.checking = false; mine.settle = false; if (cur !== mine) return;
      if (d && mine.id) start(0, mine.ctx); else if (d) stop();
    }).catch(() => { mine.checking = false; mine.settle = false; });
  }
  function stop() { timers.forEach(clearInterval); timers = []; if (layer) layer.remove(); layer = cur = null; }
  // ctx: stage, enabled() (HINTS is on), paused() (the TUTORIAL MISSIONS panel is open), waiting(id) (the order is running), info(), done(id) -> Promise<bool>
  function start(id, ctx) {
    stop(); if (!CHAIN[id]) return;
    style(); cur = { id, ctx, ...ctx, scrolled: new WeakSet() };
    layer = el("div", "th-hint", cur.stage);
    for (let i = 0; i < 3; i++) el("div", "th-ring", layer);
    el("div", "th-arrow", layer).innerHTML = '<svg viewBox="0 0 60 66" width="60" height="66"><path d="M19 2h22v32h16L30 64 3 34h16z" fill="#2fd8ff" stroke="#e8fbff" stroke-width="3" stroke-linejoin="round"/></svg>';
    timers = [setInterval(tick, 250), setInterval(() => check(), 2000)];
    tick();
  }

  window.GoFAStart = { chooseSpecies, playIntro, firstIntro, hasIntro, welcome, hints: { start, stop, has: (id) => !!CHAIN[id], get mission() { return cur && cur.id; } } };
})();
