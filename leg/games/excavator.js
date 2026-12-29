// Gravemaskinen — "I Dig It" style procedural dig-down adventure for Legekassen.
// Requires games/excavator-sim.js (window.ExcavatorSim).
(function () {
  "use strict";

  Game.css("css-excavator", `
    .ex-wrap{position:fixed;inset:0;overflow:hidden;background:#7ec8f2;touch-action:none;
      font-family:var(--display);-webkit-user-select:none;user-select:none}
    .ex-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}

    /* Top bar aligned with #home (top-left kept clear) */
    .ex-top{position:fixed;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));
      right:max(14px,env(safe-area-inset-right,0px));
      left:calc(max(14px,env(safe-area-inset-left,0px)) + clamp(64px,9.5vh,92px));
      display:flex;align-items:center;justify-content:flex-end;gap:10px;pointer-events:none}

    .ex-pill{pointer-events:auto;display:flex;align-items:center;gap:8px;box-sizing:border-box;
      height:clamp(50px,7.6vh,68px);padding:0 14px;border-radius:999px;white-space:nowrap;
      background:rgba(255,253,247,.94);color:var(--ink);font-weight:800;
      font-size:clamp(16px,2.5vh,22px);box-shadow:0 5px 0 rgba(31,58,95,.22)}

    .ex-depth-dot{width:14px;height:14px;border-radius:50%;background:#6cb24e;
      box-shadow:inset 0 -2px 0 rgba(0,0,0,.22);flex:0 0 auto}

    .ex-cargo{display:flex;align-items:center;gap:5px}
    .ex-cargo-dots{display:flex;align-items:center;gap:4px}
    .ex-dot{width:clamp(12px,1.9vh,16px);height:clamp(12px,1.9vh,16px);border-radius:50%;
      background:#dbe6f0;transition:transform .2s,background .2s}
    .ex-dot.ex-filled{background:#f59e0b;box-shadow:inset 0 -2px 0 rgba(180,83,9,.35);transform:scale(1.1)}
    .ex-stars{display:flex;align-items:center;gap:2px;margin-left:4px;font-size:clamp(15px,2.2vh,20px)}

    .ex-tbtn{pointer-events:auto;width:clamp(54px,8.2vh,74px);height:clamp(54px,8.2vh,74px);
      border-radius:50%;background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.25);
      display:flex;align-items:center;justify-content:center;padding:0;flex:0 0 auto;
      transition:transform .1s,box-shadow .1s,background .2s}
    .ex-tbtn svg{width:68%;height:68%;display:block;pointer-events:none}
    .ex-tbtn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .ex-tbtn.ex-winch{background:#ffd166}
    .ex-tbtn.ex-winch.ex-ready{background:#ff7b6b;animation:ex-pulse 1s ease-in-out infinite}
    .ex-tbtn.ex-winch.ex-surface{opacity:.45}

    .ex-banner{position:fixed;z-index:14;left:50%;top:calc(11.5vh + env(safe-area-inset-top,0px));
      transform:translate(-50%,-10px) scale(.85);opacity:0;pointer-events:none;
      display:flex;align-items:center;gap:10px;
      background:rgba(255,253,247,.96);color:var(--ink);font-weight:800;
      font-size:clamp(20px,3.3vh,30px);padding:8px 20px;border-radius:999px;
      box-shadow:0 6px 0 rgba(31,58,95,.2);transition:transform .25s,opacity .25s;white-space:nowrap}
    .ex-banner img{width:1.35em;height:1.35em;object-fit:contain;display:block;flex:0 0 auto}
    .ex-banner.ex-show{transform:translate(-50%,0) scale(1);opacity:1}

    @keyframes ex-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
    @keyframes ex-wobble{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-8deg) scale(1.06)}75%{transform:rotate(8deg) scale(1.06)}}
    @keyframes ex-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}

    /* Rare find Crack / Brush reveal overlay */
    .ex-reveal{position:fixed;inset:0;z-index:22;display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:18px;background:rgba(20,30,48,.66);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);
      opacity:0;pointer-events:none;transition:opacity .25s;touch-action:none}
    .ex-reveal.ex-open{opacity:1;pointer-events:auto}
    .ex-rev-card{position:relative;width:min(300px,74vw);height:min(300px,74vw);border-radius:36px;
      background:radial-gradient(circle at 50% 45%,#fff8dc 0%,#fde68a 52%,#f59e0b 100%);
      box-shadow:0 16px 40px rgba(0,0,0,.38),inset 0 0 0 8px rgba(255,255,255,.65);
      display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;
      transition:transform .16s cubic-bezier(.3,1.5,.5,1)}
    .ex-rev-card.ex-bump{animation:ex-wobble .32s ease-out}
    .ex-rev-card.ex-done{transform:scale(1.08);
      background:radial-gradient(circle at 50% 45%,#ffffff 0%,#fef08a 45%,#38bdf8 100%)}
    .ex-rev-img{width:70%;height:70%;object-fit:contain;pointer-events:none;
      transition:transform .35s cubic-bezier(.3,1.5,.5,1),filter .3s;filter:drop-shadow(0 8px 14px rgba(31,58,95,.28))}
    .ex-rev-card.ex-crack-mode:not(.ex-done) .ex-rev-img{opacity:.0;transform:scale(.75)}
    .ex-rev-card.ex-done .ex-rev-img{opacity:1;transform:scale(1.08);animation:ex-float 1.8s ease-in-out infinite}
    .ex-rev-shell{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;
      transition:opacity .25s,transform .35s}
    .ex-rev-card.ex-done .ex-rev-shell{opacity:0;transform:scale(1.35)}
    .ex-rev-shell svg{width:78%;height:78%;filter:drop-shadow(0 8px 14px rgba(0,0,0,.28))}
    .ex-rev-dirt{position:absolute;inset:0;pointer-events:none}
    .ex-dirt-blob{position:absolute;border-radius:50%;
      background:radial-gradient(circle at 35% 30%,#a97142 0%,#7c4a21 68%,#5c361b 100%);
      box-shadow:inset 0 -3px 0 rgba(0,0,0,.22);
      transition:transform .22s ease-out,opacity .22s ease-out;transform:translate(-50%,-50%) scale(1)}
    .ex-dirt-blob.ex-gone{transform:translate(-50%,-50%) scale(0);opacity:0}
    .ex-rev-pips{display:flex;gap:12px;align-items:center}
    .ex-rev-pip{width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.35);
      border:3px solid rgba(255,255,255,.75);transition:background .2s,transform .2s}
    .ex-rev-pip.ex-on{background:#ffd166;transform:scale(1.18)}
    .ex-rev-label{color:#fff;font-weight:800;font-size:clamp(24px,4vh,34px);text-shadow:0 3px 10px rgba(0,0,0,.4);
      min-height:1.3em;text-align:center}
    .ex-rev-hint{color:#fef08a;font-weight:700;font-size:clamp(16px,2.6vh,22px);text-shadow:0 2px 6px rgba(0,0,0,.35)}

    @media (max-width:560px){
      .ex-top{gap:5px;left:calc(max(10px,env(safe-area-inset-left,0px)) + 68px);
        right:max(8px,env(safe-area-inset-right,0px))}
      .ex-pill{height:44px;padding:0 8px;font-size:13px;gap:4px}
      .ex-depth-dot{width:10px;height:10px}
      .ex-cargo-dots{gap:3px}
      .ex-dot{width:8px;height:8px}
      .ex-stars{font-size:13px;margin-left:2px}
      .ex-tbtn{width:44px;height:44px}
      .ex-banner{top:calc(10.5vh + env(safe-area-inset-top,0px));font-size:18px;padding:6px 14px}
    }
    @media (prefers-reduced-motion:reduce){
      .ex-tbtn.ex-winch.ex-ready{animation:none}
      .ex-dot,.ex-rev-card,.ex-rev-img,.ex-dirt-blob{transition:none}
      .ex-rev-card.ex-bump,.ex-rev-card.ex-done .ex-rev-img{animation:none}
    }
  `);

  const MUSEUM_ITEMS = [
    "carrot", "acorn", "marble", "horseshoe", "truffle", "coin",
    "pot", "key", "pocketwatch", "ring", "amber", "dinotooth",
    "trilobite", "ammonite", "egg", "skull", "geode", "emerald",
    "ruby", "diamond", "goldnugget", "chalice", "crown", "chest"
  ];
  const CHAR_SPRITES = [
    "mom-mole", "dad-mole", "badger", "fish",
    "mouse", "hedgehog", "worm", "train", "parcel"
  ];
  const SPRITE_NAMES = [...MUSEUM_ITEMS, ...CHAR_SPRITES];

  const SVG_ICONS = {
    winch: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 10 L50 30 L39 30 L39 52 L25 52 L25 30 L14 30 Z" fill="#1f3a5f" stroke="#1f3a5f" stroke-width="3" stroke-linejoin="round"/>
      <rect x="16" y="54" width="32" height="4" rx="2" fill="#1f3a5f"/>
    </svg>`,
    newMap: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M49 27 A18 18 0 1 0 47 41" stroke="#1f3a5f" stroke-width="6" stroke-linecap="round"/>
      <path d="M40 27 L52 29 L52 17 Z" fill="#1f3a5f" stroke="#1f3a5f" stroke-width="2" stroke-linejoin="round"/>
    </svg>`
  };

  const AUDIO_KEYS = [
    "exc-intro", "exc-cargo-full", "exc-winch", "exc-unload", "exc-progress",
    "exc-upgrade-clay", "exc-upgrade-2", "exc-upgrade-3", "exc-upgrade-4",
    "exc-locked-deliver", "exc-locked-find",
    "exc-worm", "exc-mouse", "exc-hedgehog",
    "exc-q-mole-start", "exc-q-mole-dad-wait", "exc-q-mole-done",
    "exc-q-fish-start", "exc-q-fish-found", "exc-q-fish-done",
    "exc-q-badger-start", "exc-q-badger-done",
    "exc-biome-clay", "exc-biome-fossil", "exc-biome-crystal", "exc-biome-chamber",
    "exc-cavern", "exc-water", "exc-subway", "exc-vault", "exc-boulder-smash", "exc-new-world",
    "exc-found-carrot", "exc-found-acorn", "exc-found-marble", "exc-found-horseshoe", "exc-found-truffle",
    "exc-found-coin", "exc-found-pot", "exc-found-key", "exc-found-pocketwatch", "exc-found-ring",
    "exc-found-amber", "exc-found-dinotooth", "exc-found-trilobite", "exc-found-ammonite", "exc-found-egg", "exc-found-skull",
    "exc-found-geode", "exc-found-emerald", "exc-found-ruby", "exc-found-diamond",
    "exc-found-goldnugget", "exc-found-chalice", "exc-found-crown", "exc-found-chest", "exc-found-mole",
    "praise-0", "praise-1", "praise-2", "praise-3", "praise-4"
  ];

  const STORAGE_KEY = "lk-excavator";

  let alive = false;
  let timers = [];
  let rafId = 0;
  let sim = null;
  let canvas = null;
  let ctx = null;
  let lightCanvas = null;
  let lightCtx = null;

  let sprites = {};
  let depthEl = null;
  let depthDotEl = null;
  let cargoDotsEl = null;
  let starsEl = null;
  let winchBtn = null;
  let newMapBtn = null;
  let bannerEl = null;

  let vw = 1180, vh = 820, dpr = 1;
  let viewScale = 1.0;
  let camX = 800, camY = 0;
  let reducedMotion = false;
  let activePointerId = null;
  let pointerScreenX = 0, pointerScreenY = 0;
  let keysHeld = { left: false, right: false, up: false, down: false };
  let animTime = 0;
  let lastFrameTs = 0;
  let accumDt = 0;
  let lastVoiceAt = 0;
  let seenCounts = new Map();
  let explainedThisSession = new Set();
  let discoveredCollection = new Set();
  let upgradeSparks = [];
  let shedPulse = 0;
  let clouds = [];

  // Surface cozy dino egg nest state: 0=none, 1=egg, 2=crack1, 3=crack2, 4=hatched baby dino!
  let eggState = 0;
  let eggWobble = 0;
  let dinoHop = 0;
  let eggAdvanceCool = 0;

  // Rare find Brush / Crack reveal state
  const CRACK_TYPES = new Set(["geode", "chest"]);
  const BRUSH_TYPES = new Set(["skull", "dinotooth", "trilobite", "ammonite", "egg"]);
  let revealEl = null;
  let reveal = null; // { item, mode: "crack"|"brush", hits, maxHits, blobs: [], done, fallback, pointerDown }
  let revealCloseTimer = 0;

  function shouldAnnounce(key, everyN) {
    const n = (seenCounts.get(key) || 0) + 1;
    seenCounts.set(key, n);
    return n === 1 || (everyN > 0 && n % everyN === 0);
  }
  let snd = null;

  const later = (fn, ms) => {
    const id = setTimeout(() => { if (alive) fn(); }, ms);
    timers.push(id);
    return id;
  };

  function loadSprites() {
    sprites = {};
    SPRITE_NAMES.forEach(name => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { sprites[name] = img; };
      img.src = "images/excavator/" + name + ".webp";
    });
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && typeof obj === "object" ? obj : null;
    } catch (e) { return null; }
  }

  function saveProgress() {
    if (!sim || Game.deep) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        maxDepthMeters: sim.digger.maxDepthMeters,
        discovered: [...discoveredCollection],
        eggState
      }));
    } catch (e) {}
  }

  function getEggNestX() {
    return sim ? sim.SURFACE_TRUCK_X + 106 : 1370;
  }

  function playHatchChime() {
    if (!snd) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const ac = snd.ac, t = ac.currentTime;
    notes.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "triangle";
      const s = t + i * 0.08;
      o.frequency.setValueAtTime(f, s);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.18, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.28);
      o.connect(g); g.connect(snd.master);
      o.start(s); o.stop(s + 0.3);
    });
  }

  function advanceEgg(fromTap) {
    if (eggState <= 0) return;
    if (eggState === 4) {
      dinoHop = 1.0;
      playMushroomNote(3);
      if (sim) {
        const sp = worldToScreen(getEggNestX(), -42);
        Game.burst(sp.x, sp.y, ["💚", "✨", "⭐"]);
      }
      return;
    }
    eggState = Math.min(4, eggState + 1);
    eggWobble = 1.0;
    const sp = sim ? worldToScreen(getEggNestX(), -32) : { x: vw * 0.5, y: vh * 0.5 };
    if (eggState < 4) {
      playClink(eggState);
      Game.burst(sp.x, sp.y, ["✨"]);
      if (fromTap) showBanner(eggState === 2 ? "Krak!" : "Næsten!", "egg");
    } else {
      dinoHop = 1.0;
      Game.sfx.fanfare();
      playHatchChime();
      Game.burst(sp.x, sp.y, ["🎉", "🦕", "✨", "⭐"]);
      showBanner("En lille dino!", "egg");
    }
    saveProgress();
  }

  function buildCrackShellSvg(kind, hits) {
    const isChest = kind === "chest";
    const crack1 = hits >= 1 ? `<path d="M50 18 L44 38 L55 50 L47 68" stroke="#fff8dc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` : "";
    const crack2 = hits >= 2 ? `<path d="M26 42 L44 38 M55 50 L74 44 M47 68 L36 82 M55 50 L64 74" stroke="#fef08a" stroke-width="4" stroke-linecap="round" fill="none"/>` : "";
    if (isChest) {
      return `<svg viewBox="0 0 100 100" aria-hidden="true">
        <rect x="14" y="34" width="72" height="50" rx="10" fill="#92400e" stroke="#451a03" stroke-width="5"/>
        <path d="M14 48 H86" stroke="#f59e0b" stroke-width="6"/>
        <rect x="14" y="24" width="72" height="22" rx="10" fill="#b45309" stroke="#451a03" stroke-width="5"/>
        <rect x="42" y="40" width="16" height="18" rx="4" fill="#fde047" stroke="#78350f" stroke-width="4"/>
        ${crack1}${crack2}
      </svg>`;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 10 L76 22 L88 48 L78 78 L52 90 L24 80 L12 52 L24 22 Z" fill="#64748b" stroke="#334155" stroke-width="5" stroke-linejoin="round"/>
      <path d="M30 28 L46 22 L62 30" stroke="#94a3b8" stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="38" cy="60" r="5" fill="#475569"/>
      <circle cx="64" cy="40" r="4" fill="#475569"/>
      ${crack1}${crack2}
    </svg>`;
  }

  function closeReveal() {
    if (revealCloseTimer) { clearTimeout(revealCloseTimer); revealCloseTimer = 0; }
    reveal = null;
    if (revealEl) {
      revealEl.classList.remove("ex-open");
      revealEl.innerHTML = "";
    }
  }

  function finishReveal() {
    if (!reveal || reveal.done) return;
    reveal.done = true;
    const card = revealEl.querySelector(".ex-rev-card");
    const label = revealEl.querySelector(".ex-rev-label");
    const hint = revealEl.querySelector(".ex-rev-hint");
    const pips = revealEl.querySelector(".ex-rev-pips");
    if (card) {
      card.classList.remove("ex-bump");
      card.classList.add("ex-done");
    }
    if (label) label.textContent = reveal.item.name + "!";
    if (hint) hint.textContent = "Tryk for at grave videre!";
    if (pips) pips.querySelectorAll(".ex-rev-pip").forEach(p => p.classList.add("ex-on"));
    revealEl.querySelectorAll(".ex-dirt-blob").forEach(b => b.classList.add("ex-gone"));
    playHatchChime();
    Game.sfx.right();
    Game.burst(vw * 0.5, vh * 0.45, reveal.mode === "crack" ? ["💎", "✨", "⭐", "🎉"] : ["✨", "⭐", "🦴", "🎉"]);
    speak(reveal.fallback, reveal.item.voiceKey, true);
    if (reveal.item.type === "egg" && eggState === 0) {
      eggState = 1;
      saveProgress();
    }
    revealCloseTimer = setTimeout(() => {
      revealCloseTimer = 0;
      if (alive) closeReveal();
    }, 3600);
  }

  function bumpRevealCard() {
    if (!revealEl) return;
    const card = revealEl.querySelector(".ex-rev-card");
    if (!card) return;
    card.classList.remove("ex-bump");
    void card.offsetWidth;
    card.classList.add("ex-bump");
  }

  function tapCrackReveal() {
    if (!reveal || reveal.mode !== "crack" || reveal.done) return;
    reveal.hits = Math.min(reveal.maxHits, reveal.hits + 1);
    playClank();
    playClink(reveal.hits + 1);
    bumpRevealCard();
    const shell = revealEl.querySelector(".ex-rev-shell");
    if (shell) shell.innerHTML = buildCrackShellSvg(reveal.item.type, reveal.hits);
    const pips = revealEl.querySelectorAll(".ex-rev-pip");
    pips.forEach((p, idx) => p.classList.toggle("ex-on", idx < reveal.hits));
    Game.burst(vw * 0.5, vh * 0.46, ["✨"]);
    if (reveal.hits >= reveal.maxHits) finishReveal();
  }

  function brushAt(clientX, clientY, isTap) {
    if (!reveal || reveal.mode !== "brush" || reveal.done) return;
    const card = revealEl.querySelector(".ex-rev-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    let clearedNow = 0;
    const radius = isTap ? rect.width * 0.15 : rect.width * 0.115;
    for (let i = 0; i < reveal.blobs.length; i++) {
      const b = reveal.blobs[i];
      if (b.gone) continue;
      const bx = (b.x / 100) * rect.width;
      const by = (b.y / 100) * rect.height;
      if (Math.hypot(px - bx, py - by) < radius) {
        b.gone = true;
        b.el.classList.add("ex-gone");
        clearedNow++;
      }
    }
    // Even if a toddler taps near the edge, always knock off at least one blob on tap
    if (isTap && clearedNow === 0) {
      const rem = reveal.blobs.filter(b => !b.gone);
      if (rem.length) {
        const pick = rem[(Math.random() * rem.length) | 0];
        pick.gone = true;
        pick.el.classList.add("ex-gone");
        clearedNow = 1;
      }
    }
    if (clearedNow > 0) {
      playClink(1);
      bumpRevealCard();
      const left = reveal.blobs.filter(b => !b.gone).length;
      const pctDone = 1 - left / reveal.blobs.length;
      const pips = revealEl.querySelectorAll(".ex-rev-pip");
      pips.forEach((p, idx) => p.classList.toggle("ex-on", pctDone >= (idx + 1) / 3 * 0.92));
      if (pctDone >= 0.92 || left <= 1) finishReveal();
    }
  }

  function openReveal(it, fallback) {
    if (!revealEl || reveal) return;
    if (sim) sim.input.active = false;
    activePointerId = null;
    const mode = CRACK_TYPES.has(it.type) ? "crack" : "brush";
    reveal = { item: it, mode, hits: 0, maxHits: 3, blobs: [], done: false, fallback, pointerDown: false };

    const hintText = mode === "crack" ? "Tryk 3 gange!" : "Børst støvet væk!";
    revealEl.innerHTML = `
      <div class="ex-rev-label">${mode === "crack" ? "Hvad gemmer sig her?" : "En sjælden skat!"}</div>
      <div class="ex-rev-card ${mode === "crack" ? "ex-crack-mode" : ""}">
        <img class="ex-rev-img" src="images/excavator/${it.type}.webp" alt="${it.name}">
        ${mode === "crack" ? `<div class="ex-rev-shell">${buildCrackShellSvg(it.type, 0)}</div>` : `<div class="ex-rev-dirt"></div>`}
      </div>
      <div class="ex-rev-pips"><span class="ex-rev-pip"></span><span class="ex-rev-pip"></span><span class="ex-rev-pip"></span></div>
      <div class="ex-rev-hint">${hintText}</div>
    `;

    if (mode === "brush") {
      const dirtLayer = revealEl.querySelector(".ex-rev-dirt");
      const pts = [
        // Full blanket of dirt blobs so it takes several real swipes to uncover
        [24, 24, 26], [42, 22, 28], [60, 22, 28], [76, 26, 26],
        [22, 40, 28], [38, 38, 30], [54, 38, 30], [72, 40, 28],
        [22, 56, 28], [38, 54, 30], [54, 54, 30], [72, 56, 28],
        [26, 72, 26], [44, 72, 28], [60, 72, 28], [76, 70, 24],
        // Second layer of stubborn smaller clumps right over the fossil
        [32, 32, 22], [50, 30, 22], [66, 32, 22],
        [30, 48, 22], [48, 46, 24], [64, 48, 22],
        [34, 64, 22], [52, 64, 22], [68, 62, 20]
      ];
      pts.forEach(([x, y, s]) => {
        const el = document.createElement("div");
        el.className = "ex-dirt-blob";
        el.style.left = x + "%";
        el.style.top = y + "%";
        el.style.width = s + "%";
        el.style.height = s + "%";
        dirtLayer.appendChild(el);
        reveal.blobs.push({ x, y, gone: false, el });
      });
    }

    revealEl.classList.add("ex-open");
    playCrystalChime();
  }

  function speak(text, key, force) {
    const now = performance.now();
    if (!force && (Game.isTalking() || now - lastVoiceAt < 5500)) return;
    lastVoiceAt = now;
    Game.say(text, null, key);
  }

  function showBanner(text, spriteKey) {
    if (!bannerEl) return;
    const iconHtml = spriteKey && SPRITE_NAMES.includes(spriteKey)
      ? `<img src="images/excavator/${spriteKey}.webp" alt="">` : "";
    bannerEl.innerHTML = `${iconHtml}<span>${text}</span>`;
    bannerEl.dataset.label = text;
    bannerEl.classList.add("ex-show");
    later(() => {
      if (bannerEl && bannerEl.dataset.label === text) bannerEl.classList.remove("ex-show");
    }, 2200);
  }

  /* ---------- Procedural Web Audio Synth ---------- */
  function initAudio() {
    if (snd || !alive) return;
    let ac;
    try { ac = Game.audio(); } catch (e) { return; }
    if (!ac) return;

    const master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);

    // Engine hum
    const engOsc = ac.createOscillator();
    engOsc.type = "sawtooth";
    engOsc.frequency.value = 56;
    const engSub = ac.createOscillator();
    engSub.type = "triangle";
    engSub.frequency.value = 28;
    const engFilt = ac.createBiquadFilter();
    engFilt.type = "lowpass";
    engFilt.frequency.value = 160;
    const engGain = ac.createGain();
    engGain.gain.value = 0.03;
    engOsc.connect(engFilt);
    engSub.connect(engFilt);
    engFilt.connect(engGain);
    engGain.connect(master);
    engOsc.start();
    engSub.start();

    // Crunchy drill/soil noise
    const bufLen = ac.sampleRate * 2;
    const noiseBuf = ac.createBuffer(1, bufLen, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const drillSrc = ac.createBufferSource();
    drillSrc.buffer = noiseBuf;
    drillSrc.loop = true;
    const drillFilt = ac.createBiquadFilter();
    drillFilt.type = "bandpass";
    drillFilt.frequency.value = 620;
    drillFilt.Q.value = 1.4;
    const drillGain = ac.createGain();
    drillGain.gain.value = 0;
    drillSrc.connect(drillFilt);
    drillFilt.connect(drillGain);
    drillGain.connect(master);
    drillSrc.start();

    snd = { ac, master, engOsc, engSub, engFilt, engGain, drillSrc, drillFilt, drillGain };
  }

  function stopAudio() {
    if (!snd) return;
    const s = snd;
    snd = null;
    try { s.engGain.gain.setTargetAtTime(0, s.ac.currentTime, 0.02); } catch (e) {}
    try { s.engOsc.stop(); } catch (e) {}
    try { s.engSub.stop(); } catch (e) {}
    try { s.drillSrc.stop(); } catch (e) {}
    try { s.master.disconnect(); } catch (e) {}
  }

  function updateAudio() {
    if (!snd || !sim) return;
    const t = snd.ac.currentTime;
    const d = sim.digger;
    const duck = Game.isTalking() ? 0.35 : 1;
    const spd = Math.min(1, Math.hypot(d.vx, d.vy) / 220);
    const dig = d.digging ? 1 : 0;

    const rpm = Math.min(1.4, spd * 0.65 + dig * 0.6 + (d.winching ? 0.8 : 0));
    const freq = 52 + rpm * 54 + (d.level - 1) * 4;
    snd.engOsc.frequency.setTargetAtTime(freq, t, 0.07);
    snd.engSub.frequency.setTargetAtTime(freq * 0.5, t, 0.07);
    snd.engFilt.frequency.setTargetAtTime(140 + rpm * 180, t, 0.07);
    snd.engGain.gain.setTargetAtTime((0.025 + rpm * 0.065) * duck, t, 0.07);

    const drillVol = sim.getParticleSoundLevel() * (d.hittingRock ? 0.14 : 0.1) * duck;
    const drillFreq = d.hittingRock ? 1450 : (450 + d.hardnessUnder * 220);
    snd.drillGain.gain.setTargetAtTime(drillVol, t, 0.05);
    snd.drillFilt.frequency.setTargetAtTime(drillFreq, t, 0.06);
  }

  function playClank() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(340, t);
    o.frequency.exponentialRampToValueAtTime(110, t + 0.12);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.14);
  }

  function playCrystalChime() {
    if (!snd) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66];
    const f = notes[(Math.random() * notes.length) | 0];
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.56);
  }

  function playClink(pitchShift) {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    const base = 740 + (pitchShift || 0) * 55;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.09);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.19);
  }

  function playSplash() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.22), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filt = ac.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(750, t);
    filt.frequency.exponentialRampToValueAtTime(2200, t + 0.18);
    filt.Q.value = 2.2;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    src.connect(filt); filt.connect(g); g.connect(snd.master);
    src.start(t);
  }

  function playTrainToot() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    [440, 554.37].forEach(f => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.03);
      g.gain.setValueAtTime(0.12, t + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g); g.connect(snd.master);
      o.start(t); o.stop(t + 0.3);
    });
  }

  function playSonarPing() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(1180, t);
    o.frequency.exponentialRampToValueAtTime(920, t + 0.42);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.46);
  }

  function playMushroomNote(noteIdx) {
    if (!snd) return;
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25];
    const f = scale[(noteIdx || 0) % scale.length];
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f * 0.96, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.38);
  }

  function playTruckHorn() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    [330, 415.3].forEach(f => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sawtooth";
      const filt = ac.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 1050;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.03);
      g.gain.setValueAtTime(0.1, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(filt); filt.connect(g); g.connect(snd.master);
      o.start(t); o.stop(t + 0.36);
    });
  }

  /* ---------- Camera & Coordinate Mapping ---------- */
  function resizeCanvas() {
    if (!canvas) return;
    vw = window.innerWidth || 1180;
    vh = window.innerHeight || 820;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);

    // Offscreen low-res lighting canvas for ultra-smooth headlamp & cave glow
    if (!lightCanvas) {
      lightCanvas = document.createElement("canvas");
      lightCtx = lightCanvas.getContext("2d");
    }
    lightCanvas.width = Math.max(120, Math.round(vw * 0.25));
    lightCanvas.height = Math.max(90, Math.round(vh * 0.25));

    // Comfortable framing on both iPad landscape & phone portrait
    const minDim = Math.min(vw, vh);
    viewScale = Math.max(0.78, Math.min(1.38, minDim / 560));
    updateCamera(true);
  }

  function updateCamera(snap) {
    if (!sim) return;
    const visW = vw / viewScale;
    const visH = vh / viewScale;
    const d = sim.digger;

    // Look slightly ahead of movement so digging feels spacious
    const lookX = d.x + d.vx * 0.22;
    const lookY = d.y < 10 ? 55 : d.y + d.vy * 0.22 + 20;

    const minCamX = Math.min(0, (sim.WORLD_W - visW) * 0.5);
    const maxCamX = Math.max(minCamX, sim.WORLD_W - visW);
    const targetX = Math.max(minCamX, Math.min(maxCamX, lookX - visW * 0.5));
    const targetY = Math.max(-210, Math.min(sim.WORLD_H - visH + 30, lookY - visH * 0.48));

    if (snap) {
      camX = targetX;
      camY = targetY;
    } else {
      camX += (targetX - camX) * 0.1;
      camY += (targetY - camY) * 0.1;
    }
  }

  function screenToWorld(sx, sy) {
    return { x: camX + sx / viewScale, y: camY + sy / viewScale };
  }

  function worldToScreen(wx, wy) {
    return { x: (wx - camX) * viewScale, y: (wy - camY) * viewScale };
  }

  /* ---------- Crisp Procedural Terrain Chunk Builder ---------- */
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function sampleWorldSoilColor(y) {
    const biomes = sim.BIOMES;
    const idx = sim.getBiomeIndexAtY(y);
    const b = biomes[idx];
    const t = Math.max(0, Math.min(1, (y - b.minY) / Math.max(1, b.maxY - b.minY)));
    const next = biomes[Math.min(biomes.length - 1, idx + 1)];
    const a = hexToRgb(b.soilA);
    const c = hexToRgb(t > 0.72 ? next.soilA : b.soilB);
    const blend = t > 0.72 ? (t - 0.72) / 0.28 : t / 0.72;
    const r = Math.round(a[0] + (c[0] - a[0]) * blend);
    const g = Math.round(a[1] + (c[1] - a[1]) * blend);
    const bl = Math.round(a[2] + (c[2] - a[2]) * blend);
    return `rgb(${r},${g},${bl})`;
  }

  function buildChunkCanvas(ch) {
    const S = sim.CHUNK_SIZE;
    if (!ch.canvas) {
      ch.canvas = document.createElement("canvas");
      ch.canvas.width = S;
      ch.canvas.height = S;
    }
    const c = ch.canvas.getContext("2d");
    const seed = sim.getSeed();
    const wx0 = ch.wx, wy0 = ch.wy;

    c.clearRect(0, 0, S, S);

    // 1. Seamless continuous vertical soil gradient across world Y (zero chunk seams!)
    const grad = c.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, sampleWorldSoilColor(wy0));
    grad.addColorStop(0.5, sampleWorldSoilColor(wy0 + S * 0.5));
    grad.addColorStop(1, sampleWorldSoilColor(wy0 + S));
    c.fillStyle = grad;
    c.fillRect(0, 0, S, S);

    // 2. Undulating sedimentary strata bands (aligned in world Y so they flow seamlessly across chunks!)
    c.save();
    const firstBand = Math.floor((wy0 - 24) / 38);
    const lastBand = Math.ceil((wy0 + S + 24) / 38);
    for (let band = firstBand; band <= lastBand; band++) {
      const worldBy = band * 38 + 12;
      const by = worldBy - wy0;
      const biome = sim.getBiomeAtY(worldBy);
      c.fillStyle = biome.strata;
      c.globalAlpha = biome.id === "chamber" ? 0.28 : 0.22;
      c.beginPath();
      c.moveTo(0, by);
      for (let x = 0; x <= S; x += 16) {
        const wave = Math.sin((wx0 + x) * 0.018 + band * 1.4 + seed * 0.01) * 9
                   + Math.cos((wx0 + x) * 0.045 - band) * 4;
        c.lineTo(x, by + wave);
      }
      c.lineTo(S, by + 20);
      c.lineTo(0, by + 20);
      c.closePath();
      c.fill();
    }
    c.restore();

    // 3. Procedural geological details: pebbles, flecks, roots, crystal/gold veins
    for (let i = 0; i < 42; i++) {
      const rx = sim.hash2(ch.cx * 53 + i, ch.cy * 37, seed) * S;
      const ry = sim.hash2(ch.cx * 19, ch.cy * 71 + i, seed + 7) * S;
      const sz = 2 + sim.hash2(i, ch.cx + ch.cy * 13, seed + 13) * 5.5;
      const biome = sim.getBiomeAtY(wy0 + ry);

      if (biome.id === "crystal" && i % 4 === 0) {
        c.fillStyle = i % 8 === 0 ? "rgba(100,223,223,0.45)" : "rgba(255,112,166,0.4)";
        c.beginPath();
        c.moveTo(rx, ry - sz); c.lineTo(rx + sz * 0.7, ry); c.lineTo(rx, ry + sz); c.lineTo(rx - sz * 0.7, ry);
        c.closePath(); c.fill();
      } else if (biome.id === "chamber" && i % 3 === 0) {
        c.fillStyle = "rgba(255, 212, 59, 0.45)";
        c.beginPath(); c.arc(rx, ry, sz * 0.65, 0, Math.PI * 2); c.fill();
      } else if (biome.id === "fossil" && i % 9 === 0) {
        // Subtle embedded ancient bone/rib silhouette in sandstone
        c.save();
        c.translate(rx, ry);
        c.rotate(sim.hash2(i, 9, seed) * Math.PI);
        c.strokeStyle = "rgba(235, 222, 195, 0.22)";
        c.lineWidth = 3;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-10, 0); c.lineTo(10, 0);
        c.moveTo(-5, -5); c.lineTo(-5, 5);
        c.moveTo(4, -4); c.lineTo(4, 4);
        c.stroke();
        c.restore();
      } else {
        c.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.13)" : "rgba(255,255,255,0.1)";
        c.beginPath();
        c.ellipse(rx, ry, sz, sz * 0.65, sim.hash2(i, 3, seed) * Math.PI, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 4. Tree roots in top chunk (Haven) + lush green grass cap at y = 0!
    if (ch.cy === 0) {
      // Twisty roots
      c.strokeStyle = "#5c3b1e";
      c.lineCap = "round";
      for (let r = 0; r < 5; r++) {
        const rx = 24 + sim.hash2(ch.cx * 11 + r, 5, seed) * (S - 48);
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(rx, 8);
        c.quadraticCurveTo(rx + (r % 2 ? 18 : -18), 42, rx + (r % 2 ? -10 : 14), 78 + r * 8);
        c.stroke();
      }

      // Lush wavy grass turf along surface
      c.fillStyle = "#5ba842";
      c.fillRect(0, 0, S, 16);
      c.fillStyle = "#76c957";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(S, 0);
      c.lineTo(S, 10);
      for (let x = S; x >= 0; x -= 12) {
        c.lineTo(x, 9 + Math.sin((wx0 + x) * 0.08) * 3.5);
      }
      c.closePath();
      c.fill();
    }

    // 5. Buried decorative pipes in Ler & Rør
    const pipes = sim.getPipes();
    for (let i = 0; i < pipes.length; i++) {
      const p = pipes[i];
      if (p.x + p.len < wx0 - 20 || p.x - p.len > wx0 + S + 20 || p.y + p.len < wy0 - 20 || p.y - p.len > wy0 + S + 20) continue;
      c.save();
      c.translate(p.x - wx0, p.y - wy0);
      if (p.vert) c.rotate(Math.PI * 0.5);
      c.fillStyle = "#6c7a89";
      c.strokeStyle = "#3b444f";
      c.lineWidth = 2;
      c.fillRect(-p.len * 0.5, -8, p.len, 16);
      c.strokeRect(-p.len * 0.5, -8, p.len, 16);
      c.fillStyle = "rgba(255,255,255,0.22)";
      c.fillRect(-p.len * 0.5 + 2, -5, p.len - 4, 4);
      // Pipe flange rings
      c.fillStyle = "#525e6b";
      c.fillRect(-p.len * 0.5 - 3, -11, 7, 22);
      c.fillRect(p.len * 0.5 - 4, -11, 7, 22);
      c.restore();
    }

    // 6. Hard crust seam bands at each layer boundary (Ler, Fossil, Crystal, Chamber)
    const crustColors = [
      "rgba(207, 133, 88, 0.25)",
      "rgba(210, 190, 150, 0.26)",
      "rgba(103, 232, 249, 0.25)",
      "rgba(255, 212, 59, 0.28)"
    ];
    for (let idx = 1; idx < sim.BIOMES.length; idx++) {
      const ly = sim.BIOMES[idx].minY - wy0;
      if (ly > -20 && ly < S + 20) {
        c.fillStyle = crustColors[idx - 1];
        c.fillRect(0, ly - 5, S, 10);
        c.strokeStyle = "rgba(15, 23, 42, 0.42)";
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(0, ly);
        for (let x = 0; x <= S; x += 24) c.lineTo(x, ly + (x % 48 === 0 ? -3 : 3));
        c.stroke();
      }
    }

    // 7. Bedrock borders & floor
    if (ch.cx === 0) {
      c.fillStyle = "#3f4654";
      c.fillRect(0, 0, 22, S);
    }
    if (wx0 + S >= sim.WORLD_W) {
      c.fillStyle = "#3f4654";
      c.fillRect(sim.WORLD_W - wx0 - 22, 0, 40, S);
    }
    if (wy0 + S >= sim.WORLD_H - 36) {
      const by = Math.max(0, sim.WORLD_H - 36 - wy0);
      c.fillStyle = "#2b2f3a";
      c.fillRect(0, by, S, S - by);
    }

    // 7. Cut out pre-existing open caverns & starting entrance shaft cleanly!
    c.save();
    c.globalCompositeOperation = "destination-out";

    // Entrance shaft dip at surface
    if (ch.cy === 0 && Math.abs(sim.SURFACE_SHAFT_X - (wx0 + S * 0.5)) < S) {
      c.beginPath();
      c.ellipse(sim.SURFACE_SHAFT_X - wx0, 4, 38, 36, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Pre-generated caverns (with sculpted dark rim + crisp cutout!)
    const caverns = sim.getCaverns();
    for (let i = 0; i < caverns.length; i++) {
      const cv = caverns[i];
      if (cv.x + cv.rx + 28 < wx0 || cv.x - cv.rx - 28 > wx0 + S ||
          cv.y + cv.ry + 28 < wy0 || cv.y - cv.ry - 28 > wy0 + S) continue;

      const traceCavern = (scale) => {
        c.beginPath();
        const steps = 36;
        for (let s = 0; s <= steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const px = cv.x + Math.cos(a) * cv.rx;
          const py = cv.y + Math.sin(a) * cv.ry;
          const n = (sim.noise2D(px * 0.025, py * 0.025, seed + cv.id * 17) - 0.5) * 0.24;
          const fx = cv.x + Math.cos(a) * cv.rx * (1 + n) * scale - wx0;
          const fy = cv.y + Math.sin(a) * cv.ry * (1 + n) * scale - wy0;
          if (s === 0) c.moveTo(fx, fy);
          else c.lineTo(fx, fy);
        }
        c.closePath();
      };

      c.globalCompositeOperation = "source-atop";
      c.fillStyle = "rgba(12, 8, 18, 0.38)";
      traceCavern(1.07);
      c.fill();

      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "#000";
      traceCavern(1.0);
      c.fill();
    }
    c.restore();

    ch.needsBuild = false;
  }

  function applyChunkCarves(ch) {
    if (!ch.canvas || ch.carves.length === 0) return;
    const c = ch.canvas.getContext("2d");

    // 1. Subtle dark sculpted rim on remaining earth around freshly carved tunnel
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(20, 12, 8, 0.28)";
    for (let i = 0; i < ch.carves.length; i++) {
      const st = ch.carves[i];
      c.beginPath();
      c.arc(st.x, st.y, st.r + 5, 0, Math.PI * 2);
      c.fill();
    }

    // 2. Smoothly cut out the carved tunnel!
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#000";
    for (let i = 0; i < ch.carves.length; i++) {
      const st = ch.carves[i];
      c.beginPath();
      c.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    ch.carves.length = 0;
  }

  /* ---------- Surface Basecamp & Underground Drawing ---------- */
  function drawSkyAndBasecamp(c) {
    const visW = vw / viewScale;
    const worldLeft = camX - 40;
    const worldRight = camX + visW + 40;

    // Sky only visible near surface (strictly above y = 0 so it never overlaps grass!)
    if (camY < 60) {
      const skyBottom = Math.min(vh, Math.ceil((1 - camY) * viewScale));
      if (skyBottom > 0) {
        const grad = c.createLinearGradient(0, 0, 0, Math.max(80, skyBottom));
        grad.addColorStop(0, "#6ec3f4");
        grad.addColorStop(1, "#dff4ff");
        c.fillStyle = grad;
        c.fillRect(0, 0, vw, skyBottom);
      }

      // Warm sun (clipped strictly to sky so it never overlays underground terrain)
      const sunX = vw * 0.2;
      const sunY = (-130 - camY) * viewScale;
      if (skyBottom > 0 && sunY + 56 > 0 && sunY - 56 < skyBottom) {
        c.save();
        c.beginPath();
        c.rect(0, 0, vw, skyBottom);
        c.clip();
        c.fillStyle = "rgba(255, 224, 102, 0.3)";
        c.beginPath(); c.arc(sunX, sunY, 54, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ffe066";
        c.beginPath(); c.arc(sunX, sunY, 34, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // Drifting clouds
      c.fillStyle = "rgba(255,255,255,0.88)";
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        const cx = ((cl.x + animTime * cl.spd) % (vw + 240)) - 120;
        const cy = (-145 + cl.y * 75 - camY) * viewScale;
        if (cy < -60 || cy > skyBottom) continue;
        const s = cl.s * viewScale;
        c.beginPath();
        c.arc(cx, cy, 18 * s, 0, Math.PI * 2);
        c.arc(cx + 18 * s, cy - 7 * s, 23 * s, 0, Math.PI * 2);
        c.arc(cx + 38 * s, cy, 17 * s, 0, Math.PI * 2);
        c.fill();
      }
    }

    // World-space surface hills, workshop shed, dump truck
    if (camY < 120) {
      c.save();
      c.scale(viewScale, viewScale);
      c.translate(-camX, -camY);

      // Far rolling hills
      c.fillStyle = "#b5e0a2";
      c.beginPath();
      c.moveTo(worldLeft, 10);
      for (let x = worldLeft; x <= worldRight; x += 36) {
        c.lineTo(x, -26 - Math.sin(x * 0.008) * 22 - Math.cos(x * 0.019) * 10);
      }
      c.lineTo(worldRight, 10);
      c.closePath();
      c.fill();

      // Near hills
      c.fillStyle = "#8fd077";
      c.beginPath();
      c.moveTo(worldLeft, 10);
      for (let x = worldLeft; x <= worldRight; x += 28) {
        c.lineTo(x, -10 - Math.sin(x * 0.013 + 1.8) * 12);
      }
      c.lineTo(worldRight, 10);
      c.closePath();
      c.fill();

      // Surface Museum Trophy Display Board (left of workshop shed — 8x3 grid of all 24 underground treasures!)
      const mx = sim.SURFACE_MUSEUM_X;
      c.fillStyle = "#8a5a32";
      c.fillRect(mx - 78, -16, 9, 18);
      c.fillRect(mx + 69, -16, 9, 18);
      c.fillStyle = "#fff8e7";
      c.strokeStyle = "#7c4a21";
      c.lineWidth = 5;
      c.beginPath(); c.roundRect(mx - 98, -106, 196, 94, 12); c.fill(); c.stroke();
      for (let i = 0; i < MUSEUM_ITEMS.length; i++) {
        const col = i % 8;
        const row = Math.floor(i / 8);
        const ix = mx - 77 + col * 22;
        const iy = -86 + row * 27;
        const name = MUSEUM_ITEMS[i];
        const has = discoveredCollection.has(name);
        c.fillStyle = has ? "#fef08a" : "#e5dfd3";
        c.beginPath(); c.arc(ix, iy, 9.5, 0, Math.PI * 2); c.fill();
        const spr = sprites[name];
        if (spr && has) {
          c.drawImage(spr, ix - 10, iy - 10, 20, 20);
        }
      }

      // Professor Grævling appears on the surface once Lv.3 (Fossil-laget) is unlocked!
      if (sim.digger.level >= 3) {
        const bx = sim.SURFACE_BADGER_X;
        const bBob = reducedMotion ? 0 : Math.sin(animTime * 3.2) * 2.5;
        const bSpr = sprites.badger;
        if (bSpr) {
          c.drawImage(bSpr, bx - 30, -58 + bBob, 60, 60);
        }
        // Speech bubble above Professor Badger
        if (sim.quests.badger.state !== "done") {
          drawSpeechBubble(c, bx, -76 + bBob, "dinotooth", sim.quests.badger.state === "seeking");
        } else {
          c.font = "20px sans-serif"; c.textAlign = "center";
          c.fillText("⭐", bx, -64 + bBob);
        }
      }

      // Wooden Upgrade Workshop Shed (left of entrance)
      const sx = sim.SURFACE_SHED_X;
      c.fillStyle = "#d99b52";
      c.strokeStyle = "#6e441c";
      c.lineWidth = 3;
      c.fillRect(sx - 44, -62, 88, 62);
      c.strokeRect(sx - 44, -62, 88, 62);
      // Pitched red roof
      c.fillStyle = "#e63946";
      c.beginPath();
      c.moveTo(sx - 54, -60); c.lineTo(sx, -94); c.lineTo(sx + 54, -60);
      c.closePath(); c.fill(); c.stroke();
      // Workshop door & star sign
      c.fillStyle = "#4a3321";
      c.beginPath();
      c.roundRect(sx - 18, -42, 36, 42, [14, 14, 0, 0]);
      c.fill();
      // Level stars on roof sign + visual upgrade progress bar + next-drill icon & arrow on workshop shed!
      c.fillStyle = "#ffd166";
      for (let st = 0; st < sim.digger.level; st++) {
        const ox = sx - (sim.digger.level - 1) * 10 + st * 20;
        c.beginPath(); c.arc(ox, -72, 6, 0, Math.PI * 2); c.fill();
      }
      const nextUpg = sim.getNextUpgrade();
      if (nextUpg) {
        const curNeed = sim.getUpgrade().need;
        const pct = Math.max(0, Math.min(1, (sim.digger.totalDelivered - curNeed) / Math.max(1, nextUpg.need - curNeed)));
        const pulseScale = shedPulse > 0 ? (1 + Math.sin(shedPulse * Math.PI) * 0.16) : 1;

        c.save();
        c.translate(sx, -50);
        c.scale(pulseScale, pulseScale);
        // Progress bar pill
        c.fillStyle = "rgba(31, 58, 95, 0.55)";
        c.beginPath(); c.roundRect(-34, -6, 68, 12, 6); c.fill();
        c.fillStyle = shedPulse > 0 ? "#86efac" : "#4ade80";
        c.beginPath(); c.roundRect(-34, -6, Math.max(8, 68 * pct), 12, 6); c.fill();
        // Mini spinning drill icon on the right end of the bar so kids see "bar = bigger drill!"
        c.fillStyle = "#fde047";
        c.strokeStyle = "#1e293b";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(31, -6); c.lineTo(44, 0); c.lineTo(31, 6); c.closePath();
        c.fill(); c.stroke();
        c.restore();

        // Friendly animated golden arrow pointing at the upgrade bar while unloading or when almost ready!
        if (shedPulse > 0 || sim.getFlyingItems().length > 0 || (sim.digger.y < 0 && pct > 0 && pct < 1)) {
          const abob = reducedMotion ? 0 : Math.sin(animTime * 7) * 4;
          c.save();
          c.translate(sx + 56 + abob, -50);
          c.fillStyle = "#ffd166";
          c.strokeStyle = "#7c4a21";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(-10, 0); c.lineTo(4, -9); c.lineTo(4, -4);
          c.lineTo(14, -4); c.lineTo(14, 4); c.lineTo(4, 4); c.lineTo(4, 9);
          c.closePath();
          c.fill(); c.stroke();
          c.restore();
        }
      }

      // Golden energy sparks arcing from truck -> workshop upgrade bar!
      for (let i = 0; i < upgradeSparks.length; i++) {
        const sp = upgradeSparks[i];
        c.fillStyle = "#fde047";
        c.beginPath(); c.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff";
        c.beginPath(); c.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2); c.fill();
      }
      // Swaying flagpole on workshop roof
      const wave = reducedMotion ? 0 : Math.sin(animTime * 4.5) * 3;
      c.strokeStyle = "#6e441c";
      c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(sx, -94); c.lineTo(sx, -118); c.stroke();
      c.fillStyle = "#ffd166";
      c.beginPath();
      c.moveTo(sx, -118); c.quadraticCurveTo(sx + 10, -116 + wave, sx + 22, -112 + wave * 0.6);
      c.lineTo(sx, -104); c.closePath(); c.fill();

      // Friendly entrance signpost arrow pointing down into the shaft
      const ax = sim.SURFACE_SHAFT_X;
      const bob = reducedMotion ? 0 : Math.sin(animTime * 4) * 4;
      if (sim.digger.y < 15) {
        c.fillStyle = "rgba(255,253,247,0.9)";
        c.beginPath(); c.arc(ax, 38 + bob, 16, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#f59e0b";
        c.beginPath();
        c.moveTo(ax, 48 + bob); c.lineTo(ax - 9, 34 + bob); c.lineTo(ax - 3.5, 34 + bob);
        c.lineTo(ax - 3.5, 27 + bob); c.lineTo(ax + 3.5, 27 + bob); c.lineTo(ax + 3.5, 34 + bob); c.lineTo(ax + 9, 34 + bob);
        c.closePath(); c.fill();
      }

      // Surface Dump Truck chassis & wheels (below) + Cozy Dino Egg Nest right beside the truck!
      if (eggState > 0) {
        const nx = getEggNestX();
        const wobbleAng = (eggWobble > 0 && !reducedMotion) ? Math.sin(eggWobble * Math.PI * 6) * 0.24 * eggWobble : 0;
        const hopY = (dinoHop > 0 && !reducedMotion) ? -Math.sin(dinoHop * Math.PI) * 28 : 0;
        c.save();
        c.translate(nx, 0);
        // Shadow
        c.fillStyle = "rgba(31,58,95,0.22)";
        c.beginPath(); c.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2); c.fill();
        // Woven straw nest back
        c.fillStyle = "#b45309";
        c.strokeStyle = "#78350f";
        c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, -8, 30, 12, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        if (eggState < 4) {
          c.save();
          c.translate(0, -14);
          c.rotate(wobbleAng);
          // Speckled dino egg
          c.fillStyle = "#fefce8";
          c.strokeStyle = "#4d7c0f";
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(0, -14, 18, 23, 0, 0, Math.PI * 2);
          c.fill(); c.stroke();
          // Green spots
          c.fillStyle = "#86efac";
          c.beginPath(); c.arc(-7, -20, 4.5, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(8, -10, 5, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(-4, -5, 3.5, 0, Math.PI * 2); c.fill();
          // Progressive cracks
          if (eggState >= 2) {
            c.strokeStyle = "#365314";
            c.lineWidth = 2.6;
            c.lineCap = "round";
            c.beginPath(); c.moveTo(-6, -34); c.lineTo(-2, -24); c.lineTo(6, -18); c.stroke();
          }
          if (eggState >= 3) {
            c.strokeStyle = "#365314";
            c.lineWidth = 2.8;
            c.beginPath(); c.moveTo(10, -29); c.lineTo(6, -18); c.lineTo(-10, -14); c.stroke();
            // Cute peeking glow
            c.fillStyle = "rgba(253,224,71,0.55)";
            c.beginPath(); c.arc(2, -19, 5, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        } else {
          // Hatched waving baby dino!
          const idleBob = reducedMotion ? 0 : Math.sin(animTime * 4) * 2.2;
          const wave = reducedMotion ? 0 : Math.sin(animTime * 6) * 0.35;
          c.save();
          c.translate(0, -16 + hopY + idleBob);
          // Tail
          c.fillStyle = "#4ade80";
          c.strokeStyle = "#166534";
          c.lineWidth = 2.6;
          c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(-28, -4, -30, -14); c.quadraticCurveTo(-18, -12, -12, -10); c.closePath(); c.fill(); c.stroke();
          // Body
          c.beginPath(); c.ellipse(0, -10, 17, 19, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          // Belly
          c.fillStyle = "#fef9c3";
          c.beginPath(); c.ellipse(3, -7, 10, 12, 0, 0, Math.PI * 2); c.fill();
          // Head
          c.fillStyle = "#4ade80";
          c.beginPath(); c.ellipse(4, -32, 16, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          // Head crest
          c.fillStyle = "#facc15";
          c.beginPath(); c.arc(-6, -42, 4.5, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(2, -45, 5, 0, Math.PI * 2); c.fill();
          // Cute waving arm
          c.save();
          c.translate(15, -18);
          c.rotate(-0.5 + wave);
          c.fillStyle = "#4ade80";
          c.beginPath(); c.ellipse(6, 0, 7, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.restore();
          // Blinking eyes + rosy cheek + smile
          const blink = !reducedMotion && Math.sin(animTime * 0.9) > 0.96;
          c.fillStyle = "#1f2937";
          if (blink) {
            c.fillRect(2, -35, 5, 2);
            c.fillRect(10, -35, 5, 2);
          } else {
            c.beginPath(); c.arc(5, -34, 2.8, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(13, -34, 2.8, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = "#fda4af";
          c.beginPath(); c.arc(1, -28, 3.2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#166534";
          c.lineWidth = 2;
          c.beginPath(); c.arc(9, -29, 4.5, 0.1, Math.PI - 0.1); c.stroke();
          c.restore();
        }
        // Nest front rim
        c.fillStyle = "#d97706";
        c.strokeStyle = "#78350f";
        c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, -4, 30, 9, 0, 0, Math.PI); c.fill(); c.stroke();
        c.restore();
      }

      // Surface Red Dump Truck (right of entrance) catching treasures — tap to honk & tip!
      const tx = sim.truck.x;
      const ty = sim.truck.bounceY;
      c.save();
      c.translate(tx, ty);
      // Rotating tipper bed + treasure pile
      c.save();
      c.translate(36, -16);
      c.rotate(sim.truck.tipAngle || 0);
      const pileH = Math.min(26, sim.truck.pileCount * 2.2);
      if (pileH > 1) {
        c.fillStyle = "#ffd166";
        c.strokeStyle = "#b45309";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-62, -14);
        c.quadraticCurveTo(-30, -18 - pileH, 2, -14);
        c.closePath();
        c.fill(); c.stroke();
      }
      c.fillStyle = "#e63946";
      c.strokeStyle = "#7f1d1d";
      c.lineWidth = 2.8;
      c.beginPath();
      c.roundRect(-64, -20, 70, 22, 4);
      c.fill(); c.stroke();
      c.restore();
      // Cab (facing left)
      c.fillStyle = "#e63946";
      c.strokeStyle = "#7f1d1d";
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-28, -14); c.lineTo(-28, -46); c.lineTo(-52, -46);
      c.lineTo(-60, -32); c.lineTo(-68, -28); c.lineTo(-68, -14);
      c.closePath(); c.fill(); c.stroke();
      // Windshield
      c.fillStyle = "#cfefff";
      c.beginPath();
      c.moveTo(-33, -32); c.lineTo(-33, -42); c.lineTo(-49, -42); c.lineTo(-54, -32);
      c.closePath(); c.fill(); c.stroke();
      // Chassis & wheels
      c.fillStyle = "#334155";
      c.fillRect(-66, -15, 106, 7);
      [-50, -10, 24].forEach(wx => {
        c.fillStyle = "#1f2937";
        c.beginPath(); c.arc(wx, -9, 10.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#cbd5e1";
        c.beginPath(); c.arc(wx, -9, 4.5, 0, Math.PI * 2); c.fill();
      });
      c.restore();

      c.restore();
    }
  }

  function drawUndergroundBackdrop(c) {
    const visW = vw / viewScale;
    const visH = vh / viewScale;
    const topY = Math.max(0, camY);
    const botY = Math.min(sim.WORLD_H + 60, camY + visH);
    if (botY <= 0) return;

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    // Draw dark recessed cave-wall backdrop per visible biome slice
    for (let i = 0; i < sim.BIOMES.length; i++) {
      const b = sim.BIOMES[i];
      const y0 = Math.max(topY, b.minY);
      const y1 = Math.min(botY, b.maxY);
      if (y1 <= y0) continue;
      const g = c.createLinearGradient(0, b.minY, 0, b.maxY);
      g.addColorStop(0, b.backA);
      g.addColorStop(1, b.backB);
      c.fillStyle = g;
      c.fillRect(camX - 20, y0, visW + 40, y1 - y0 + 2);
    }

    // Subtle cavern glow & secret room architecture inside visible open caverns!
    const caverns = sim.getCaverns();
    for (let i = 0; i < caverns.length; i++) {
      const cv = caverns[i];
      if (cv.y + cv.ry < camY - 60 || cv.y - cv.ry > camY + visH + 60) continue;

      if (cv.kind === "water") {
        // Shimmering underground water pocket!
        c.save();
        c.beginPath();
        c.ellipse(cv.x, cv.y, cv.rx * 1.04, cv.ry * 1.04, 0, 0, Math.PI * 2);
        c.clip();
        const wg = c.createLinearGradient(0, cv.y - cv.ry, 0, cv.y + cv.ry);
        wg.addColorStop(0, "rgba(56, 189, 248, 0.55)");
        wg.addColorStop(1, "rgba(14, 116, 144, 0.78)");
        c.fillStyle = wg;
        c.fillRect(cv.x - cv.rx - 10, cv.y - cv.ry * 0.68, cv.rx * 2 + 20, cv.ry * 1.8);
        // Gentle animated surface shimmer waves
        c.strokeStyle = "rgba(224, 242, 254, 0.55)";
        c.lineWidth = 3;
        c.beginPath();
        const sy = cv.y - cv.ry * 0.65;
        for (let x = cv.x - cv.rx; x <= cv.x + cv.rx; x += 14) {
          const wy = sy + Math.sin(x * 0.08 + animTime * 3.2) * 3;
          if (x === cv.x - cv.rx) c.moveTo(x, wy);
          else c.lineTo(x, wy);
        }
        c.stroke();
        c.restore();
      } else if (cv.kind === "vault") {
        // Ancient stone-brick treasure vault with stone pillars & flickering torches!
        c.save();
        c.fillStyle = "#2d2638";
        c.beginPath(); c.ellipse(cv.x, cv.y, cv.rx * 1.06, cv.ry * 1.06, 0, 0, Math.PI * 2); c.fill();
        // Stone brick lines
        c.strokeStyle = "rgba(148, 130, 175, 0.25)";
        c.lineWidth = 2;
        for (let row = -2; row <= 2; row++) {
          const ry = cv.y + row * 18;
          c.beginPath(); c.moveTo(cv.x - cv.rx, ry); c.lineTo(cv.x + cv.rx, ry); c.stroke();
        }
        // Columns
        c.fillStyle = "#645a73";
        c.fillRect(cv.x - 74, cv.y - 36, 14, 78);
        c.fillRect(cv.x + 60, cv.y - 36, 14, 78);
        // Flickering wall torches
        [-67, 67].forEach((ox, idx) => {
          const fl = reducedMotion ? 0 : Math.sin(animTime * 11 + idx * 3) * 2.5;
          c.fillStyle = "rgba(255, 190, 60, 0.28)";
          c.beginPath(); c.arc(cv.x + ox, cv.y - 26, 26 + fl, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#ff9f1c";
          c.beginPath(); c.arc(cv.x + ox, cv.y - 26, 7 + fl * 0.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#fef08a";
          c.beginPath(); c.arc(cv.x + ox, cv.y - 26, 3.5, 0, Math.PI * 2); c.fill();
        });
        c.restore();
      } else if (cv.kind === "subway") {
        // Secret brick mini-train tunnel with rails & warm ceiling lamps!
        c.save();
        c.fillStyle = "#262330";
        c.beginPath(); c.ellipse(cv.x, cv.y, cv.rx * 1.04, cv.ry * 1.04, 0, 0, Math.PI * 2); c.fill();
        // Wooden rail ties & steel rail
        const floorY = cv.y + cv.ry * 0.65;
        c.fillStyle = "#7c4d2b";
        for (let tx = cv.x - cv.rx * 0.85; tx <= cv.x + cv.rx * 0.85; tx += 18) {
          c.fillRect(tx, floorY, 8, 5);
        }
        c.fillStyle = "#94a3b8";
        c.fillRect(cv.x - cv.rx * 0.88, floorY - 2, cv.rx * 1.76, 3.5);
        // Warm tunnel ceiling lamps
        [-110, 0, 110].forEach(ox => {
          const lx = cv.x + ox, ly = cv.y - cv.ry * 0.65;
          c.fillStyle = "rgba(254, 240, 138, 0.24)";
          c.beginPath(); c.arc(lx, ly + 8, 30, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#fde047";
          c.beginPath(); c.arc(lx, ly + 4, 5, 0, Math.PI * 2); c.fill();
        });
        c.restore();
      } else if (cv.kind === "mushroom") {
        // Cozy glowing mossy mushroom grotto!
        c.save();
        const mg = c.createRadialGradient(cv.x, cv.y, 10, cv.x, cv.y, cv.rx * 1.15);
        mg.addColorStop(0, "rgba(244, 114, 182, 0.24)");
        mg.addColorStop(0.6, "rgba(52, 211, 153, 0.14)");
        mg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = mg;
        c.beginPath(); c.ellipse(cv.x, cv.y, cv.rx * 1.15, cv.ry * 1.15, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      } else {
        const g = c.createRadialGradient(cv.x, cv.y, 10, cv.x, cv.y, Math.max(cv.rx, cv.ry) * 1.15);
        g.addColorStop(0, cv.kind === "chamber" ? "rgba(255, 212, 59, 0.25)" : "rgba(100, 223, 223, 0.16)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(cv.x, cv.y, cv.rx * 1.15, cv.ry * 1.15, 0, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  function drawTerrainChunks(c) {
    const visW = vw / viewScale;
    const visH = vh / viewScale;
    const S = sim.CHUNK_SIZE;

    const minCx = Math.max(0, Math.floor(camX / S));
    const maxCx = Math.min(sim.CHUNKS_X - 1, Math.floor((camX + visW) / S));
    const minCy = Math.max(0, Math.floor(Math.max(0, camY) / S));
    const maxCy = Math.min(sim.CHUNKS_Y - 1, Math.floor((camY + visH) / S));

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const ch = sim.getChunk(cx, cy);
        if (!ch) continue;
        if (ch.needsBuild) buildChunkCanvas(ch);
        if (ch.carves.length > 0) applyChunkCarves(ch);
        // Tiny 0.8px overlap prevents subpixel hairline seams on fractional scales
        c.drawImage(ch.canvas, ch.wx, ch.wy, S + 0.8, S + 0.8);
      }
    }

    // Draw hard boulders on top of earth so they look crisp & faceted
    const boulders = sim.getBoulders();
    for (let i = 0; i < boulders.length; i++) {
      const b = boulders[i];
      if (b.broken) continue;
      if (b.x + b.r < camX - 20 || b.x - b.r > camX + visW + 20 ||
          b.y + b.r < camY - 20 || b.y - b.r > camY + visH + 20) continue;

      c.save();
      c.translate(b.x, b.y);
      c.fillStyle = "#7a8391";
      c.strokeStyle = "#3c434f";
      c.lineWidth = 2.5;
      c.beginPath();
      for (let k = 0; k < b.verts.length; k++) {
        const v = b.verts[k];
        const vx = Math.cos(v.a) * v.d;
        const vy = Math.sin(v.a) * v.d;
        if (k === 0) c.moveTo(vx, vy);
        else c.lineTo(vx, vy);
      }
      c.closePath();
      c.fill();
      c.stroke();

      // Highlight facet
      c.fillStyle = "rgba(255,255,255,0.2)";
      c.beginPath();
      c.ellipse(-b.r * 0.25, -b.r * 0.28, b.r * 0.35, b.r * 0.2, -0.4, 0, Math.PI * 2);
      c.fill();

      // Cracks when being drilled by Lv.3+ diamond drill!
      if (b.hp < 0.95) {
        c.strokeStyle = "#ffd166";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-b.r * 0.4, -b.r * 0.2);
        c.lineTo(0, 0);
        c.lineTo(b.r * 0.35, b.r * 0.35);
        c.moveTo(0, 0);
        c.lineTo(b.r * 0.25, -b.r * 0.4);
        c.stroke();
      }
      c.restore();
    }

    c.restore();
  }

  function drawWorldEntities(c) {
    const visW = vw / viewScale;
    const visH = vh / viewScale;
    const upg = sim.getUpgrade();

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    // 1. Glowing cavern crystal clusters
    const crystals = sim.getCrystals();
    for (let i = 0; i < crystals.length; i++) {
      const cr = crystals[i];
      if (cr.x < camX - 40 || cr.x > camX + visW + 40 || cr.y < camY - 40 || cr.y > camY + visH + 40) continue;
      c.save();
      c.translate(cr.x, cr.y);
      c.rotate(cr.ang);
      const pulse = 0.78 + Math.sin(animTime * 3 + i) * 0.22;
      c.fillStyle = cr.color;
      c.globalAlpha = 0.25 * pulse;
      c.beginPath(); c.arc(cr.size * 0.5, 0, cr.size * 1.1, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.95;
      // 3 crystal shards
      [-0.28, 0, 0.28].forEach((off, idx) => {
        const len = cr.size * (idx === 1 ? 1.15 : 0.78);
        c.save();
        c.rotate(off);
        c.beginPath();
        c.moveTo(0, -4.5); c.lineTo(len, 0); c.lineTo(0, 4.5);
        c.closePath();
        c.fill();
        c.strokeStyle = "rgba(255,255,255,0.6)";
        c.lineWidth = 1.2;
        c.stroke();
        c.restore();
      });
      c.restore();
    }

    // 2. Living critters (worms, moles, fireflies, bubble geysers)
    const critters = sim.getCritters();
    for (let i = 0; i < critters.length; i++) {
      const cr = critters[i];
      if (cr.x < camX - 50 || cr.x > camX + visW + 50 || cr.y < camY - 50 || cr.y > camY + visH + 50) continue;

      if (cr.kind === "worm") {
        c.save();
        c.translate(cr.x, cr.y);
        const fx = cr.facing !== undefined ? cr.facing : (cr.vx >= 0 ? 1 : -1);
        c.scale(Math.abs(fx) < 0.08 ? (fx < 0 ? -0.08 : 0.08) : fx, 1);
        const wBob = reducedMotion ? 0 : Math.sin(cr.phase * 1.8) * 2.5;
        const spr = sprites.worm;
        if (spr) c.drawImage(spr, -22, -22 + wBob, 44, 44);
        c.restore();
      } else if (cr.kind === "mom-mole") {
        if (cr.hidden) continue;
        c.save();
        c.translate(cr.x, cr.y);
        const bob = cr.awake && !reducedMotion ? Math.sin(animTime * 6 + cr.phase) * 3.5 : 0;
        const spr = sprites["mom-mole"];
        if (spr) c.drawImage(spr, -30, -32 + bob, 60, 60);
        if (sim.quests.mole.state === "idle") {
          drawSpeechBubble(c, 0, -48 + bob, "parcel", false);
        } else if (sim.quests.mole.state === "done") {
          c.font = "20px sans-serif"; c.textAlign = "center";
          c.fillText("❤️", 18, -36 + bob);
        }
        c.restore();
      } else if (cr.kind === "dad-mole") {
        c.save();
        c.translate(cr.x, cr.y);
        const bob = cr.awake && !reducedMotion ? Math.sin(animTime * 6 + cr.phase) * 3.5 : 0;
        const spr = sprites["dad-mole"];
        if (spr) c.drawImage(spr, -30, -32 + bob, 60, 60);
        if (sim.quests.mole.state === "carrying") {
          drawSpeechBubble(c, 0, -48 + bob, "parcel", true);
        }
        c.restore();
      } else if (cr.kind === "mouse") {
        c.save();
        c.translate(cr.x, cr.y);
        const hop = cr.awake && !reducedMotion ? Math.abs(Math.sin(animTime * 5.5 + cr.phase)) * -5 : 0;
        const spr = sprites.mouse;
        if (spr) c.drawImage(spr, -27, -29 + hop, 54, 54);
        c.restore();
      } else if (cr.kind === "hedgehog") {
        c.save();
        c.translate(cr.x, cr.y);
        const bob = cr.awake && !reducedMotion ? Math.sin(animTime * 4.5 + cr.phase) * 2.5 : 0;
        const spr = sprites.hedgehog;
        if (spr) c.drawImage(spr, -28, -28 + bob, 56, 56);
        c.restore();
      } else if (cr.kind === "firefly") {
        const pulse = 0.55 + Math.sin(animTime * 5 + cr.phase) * 0.45;
        c.fillStyle = cr.color;
        c.globalAlpha = 0.35 * pulse;
        c.beginPath(); c.arc(cr.x, cr.y, 11, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 0.95;
        c.fillStyle = "#fff";
        c.beginPath(); c.arc(cr.x, cr.y, 3, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
      } else if (cr.kind === "geyser") {
        c.fillStyle = "rgba(114, 239, 221, 0.35)";
        c.beginPath();
        c.ellipse(cr.x, cr.y, 24, 8, 0, 0, Math.PI * 2);
        c.fill();
      } else if (cr.kind === "fish") {
        c.save();
        c.translate(cr.x, cr.y);
        if (cr.isQuestFish && sim.quests.fish.state === "done") {
          c.fillStyle = "rgba(255, 212, 59, 0.32)";
          c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
        }
        if (cr.isQuestFish && sim.quests.fish.state !== "done") {
          drawSpeechBubble(c, 0, -34, "ring", sim.quests.fish.state === "returning");
        }
        const fx = cr.facing !== undefined ? cr.facing : (cr.vx >= 0 ? 1 : -1);
        c.scale(Math.abs(fx) < 0.08 ? (fx < 0 ? -0.08 : 0.08) : fx, 1);
        const spr = sprites.fish;
        if (spr) c.drawImage(spr, -24, -22, 48, 44);
        c.restore();
      } else if (cr.kind === "train") {
        c.save();
        c.translate(cr.x, cr.y - 8);
        if (cr.vx < 0) c.scale(-1, 1);
        const spr = sprites.train;
        if (spr) c.drawImage(spr, -34, -24, 68, 48);
        c.restore();
      } else if (cr.kind === "mushroom") {
        c.save();
        c.translate(cr.x, cr.y);
        const sq = cr.boing > 0 ? Math.sin(cr.boing * Math.PI * 3) * 0.28 * cr.boing : 0;
        c.scale(1 + sq, 1 - sq);
        c.fillStyle = cr.color;
        c.globalAlpha = 0.24 + (cr.boing * 0.35);
        c.beginPath(); c.arc(0, -14, cr.r * 1.35, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
        c.fillStyle = "#fef3c7";
        c.strokeStyle = "#5c4332";
        c.lineWidth = 2;
        c.beginPath(); c.roundRect(-5, -14, 10, 16, 4); c.fill(); c.stroke();
        c.fillStyle = cr.color;
        c.beginPath();
        c.ellipse(0, -14, cr.r, cr.r * 0.62, 0, Math.PI, 0);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.75)";
        c.beginPath(); c.arc(-cr.r * 0.4, -18, 2.5, 0, Math.PI * 2); c.arc(cr.r * 0.3, -20, 2.2, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }

    // 3. Buried & exposed treasures (mysterious glint from afar, clearly visible as you dig up to it!)
    const items = sim.getItems();
    const d = sim.digger;
    const senseR = upg.lightR * 0.72;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.collected) continue;
      if (it.x < camX - 50 || it.x > camX + visW + 50 || it.y < camY - 50 || it.y > camY + visH + 50) continue;

      const dist = Math.hypot(d.x - it.x, d.y - it.y);
      const cellMat = sim.getCellMat(it.x, it.y);
      const isCarvedOpen = cellMat === sim.MAT.EMPTY;
      // Smoothly fade the item sprite in as you approach (0 at 128px -> 1 at 52px, or 1 if dug open)
      const revealAlpha = isCarvedOpen ? 1 : Math.max(0, Math.min(1, (128 - dist) / 76));

      if (revealAlpha > 0.02) {
        c.save();
        const bob = reducedMotion ? 0 : Math.sin(animTime * 3.5 + it.bobPhase) * 3 * revealAlpha;
        c.translate(it.x, it.y + bob);

        // Warm halo fades in with the item
        c.fillStyle = it.glow;
        c.globalAlpha = (it.mega ? 0.42 : 0.28) * revealAlpha;
        c.beginPath(); c.arc(0, 0, it.r * 1.45, 0, Math.PI * 2); c.fill();

        // Item sprite smoothly fades in so it never suddenly pops!
        c.globalAlpha = revealAlpha;
        const spr = sprites[it.type];
        if (spr) {
          const sz = it.r * 2.35;
          c.drawImage(spr, -sz * 0.5, -sz * 0.5, sz, sz);
        } else {
          c.fillStyle = it.glow;
          c.beginPath(); c.arc(0, 0, it.r * 0.8, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }

      if (revealAlpha < 0.85 && (dist < senseR || it.pingTimer > 0)) {
        // Sparkle-sense or sonar-ping glint fades out as the sprite itself emerges!
        const pingBoost = it.pingTimer > 0 ? Math.min(1, it.pingTimer / 0.8) : 0;
        const proximity = Math.max(pingBoost, Math.max(0, 1 - dist / senseR));
        const pulse = 0.45 + Math.sin(animTime * 6 + it.bobPhase) * 0.55;
        c.save();
        c.translate(it.x, it.y);
        c.globalAlpha = proximity * pulse * 0.9 * (1 - revealAlpha * 0.85);
        c.fillStyle = pingBoost > 0.1 ? "#67e8f9" : it.glow;
        const sr = 7 + proximity * 10;
        c.beginPath();
        c.moveTo(0, -sr); c.quadraticCurveTo(0, 0, sr, 0);
        c.quadraticCurveTo(0, 0, 0, sr); c.quadraticCurveTo(0, 0, -sr, 0);
        c.quadraticCurveTo(0, 0, 0, -sr);
        c.fill();
        if (pingBoost > 0.1) {
          c.strokeStyle = "#67e8f9";
          c.lineWidth = 2;
          c.beginPath(); c.arc(0, 0, 14 + (1 - pulse) * 6, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
      }
    }

    // 4. Juicy item-collection popups (always clearly visible when you dig something up!)
    const pops = sim.getCollectPops();
    for (let i = 0; i < pops.length; i++) {
      const cp = pops[i];
      const t = cp.age / cp.dur;
      const scale = t < 0.22 ? (0.8 + (t / 0.22) * 0.55) : (t < 0.65 ? 1.35 : 1.35 * (1 - (t - 0.65) / 0.35 * 0.6));
      c.save();
      c.translate(cp.x, cp.y);
      c.scale(scale, scale);
      c.fillStyle = cp.glow;
      c.globalAlpha = Math.max(0, (1 - t) * 0.55);
      c.beginPath(); c.arc(0, 0, cp.r * 1.45, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
      const spr = sprites[cp.type];
      if (spr) {
        const sz = cp.r * 2.4;
        c.drawImage(spr, -sz * 0.5, -sz * 0.5, sz, sz);
      }
      c.restore();
    }

    // 5. Flying cargo items arcing into surface dump truck
    const flying = sim.getFlyingItems();
    for (let i = 0; i < flying.length; i++) {
      const fi = flying[i];
      const spr = sprites[fi.type];
      if (spr) {
        c.drawImage(spr, fi.x - 16, fi.y - 16, 32, 32);
      } else {
        c.fillStyle = "#ffd166";
        c.beginPath(); c.arc(fi.x, fi.y, 10, 0, Math.PI * 2); c.fill();
      }
    }

    // 6. Particles (dirt clods, sparks, bubbles, puffs)
    const parts = sim.getParticles();
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      c.globalAlpha = Math.max(0, p.life / p.maxLife);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // 7. Sonar waves & pinged cavern echo outlines!
    const waves = sim.getSonarWaves();
    for (let i = 0; i < waves.length; i++) {
      const sw = waves[i];
      const alpha = Math.max(0, 1 - sw.age / sw.dur);
      c.save();
      c.strokeStyle = `rgba(103, 232, 249, ${(alpha * 0.85).toFixed(3)})`;
      c.lineWidth = 4;
      c.beginPath(); c.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = `rgba(103, 232, 249, ${(alpha * 0.3).toFixed(3)})`;
      c.lineWidth = 10;
      c.beginPath(); c.arc(sw.x, sw.y, Math.max(4, sw.r - 8), 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    const caverns = sim.getCaverns();
    for (let i = 0; i < caverns.length; i++) {
      const cv = caverns[i];
      if (!(cv.pingTimer > 0) || cv.discovered) continue;
      const a = Math.min(1, cv.pingTimer / 0.8) * (0.5 + Math.sin(animTime * 7) * 0.3);
      c.save();
      c.strokeStyle = cv.color || "#67e8f9";
      c.globalAlpha = a;
      c.lineWidth = 3.5;
      c.setLineDash([8, 8]);
      c.beginPath(); c.ellipse(cv.x, cv.y, cv.rx, cv.ry, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }

    c.restore();
  }

  /* ---------- Expressive Animated Digger ---------- */
  function drawDigger(c) {
    const d = sim.digger;
    const rx = reducedMotion ? 0 : d.rumbleX;
    const ry = reducedMotion ? 0 : d.rumbleY;

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    // Winch cable stretching up to the sky when winching!
    if (d.winching) {
      c.strokeStyle = "#cbd5e1";
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(d.x, d.y - 16);
      c.lineTo(sim.SURFACE_SHAFT_X, -200);
      c.stroke();
    }

    c.translate(d.x + rx, d.y + ry);
    c.rotate(d.angle);

    // Subtle warm volumetric headlamp beam cone when underground!
    if (d.y > 40) {
      const beamAlpha = Math.min(0.22, ((d.y - 40) / 900) * 0.22);
      const beamLen = sim.getUpgrade().lightR * 0.72;
      const beamGrad = c.createRadialGradient(14, 0, 6, 14, 0, beamLen);
      beamGrad.addColorStop(0, `rgba(255, 245, 180, ${beamAlpha.toFixed(3)})`);
      beamGrad.addColorStop(1, "rgba(255, 245, 180, 0)");
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(12, -8);
      c.lineTo(12 + beamLen, -beamLen * 0.42);
      c.lineTo(12 + beamLen, beamLen * 0.42);
      c.lineTo(12, 8);
      c.closePath();
      c.fill();
    }

    // Upgrade visual palette (5 tiers)
    const isGold = d.level >= 5;
    const isDiamond = d.level >= 4;
    const isTurbo = d.level >= 3;
    const isClay = d.level >= 2;
    const bodyFill = isGold ? "#fbbf24" : "#facc15";
    const bodyStroke = isGold ? "#92400e" : "#854d0e";

    // 1. Spinning Conical Drill Nose (front = +x)
    const drillLen = isDiamond ? 31 : (isTurbo ? 27 : (isClay ? 24 : 21));
    const drillW = isDiamond ? 15 : (isTurbo ? 14 : 13);
    c.save();
    c.translate(16, 0);
    c.fillStyle = isGold ? "#fde047" : (isDiamond ? "#67e8f9" : (isTurbo ? "#e2e8f0" : (isClay ? "#cbd5e1" : "#94a3b8")));
    c.strokeStyle = "#1e293b";
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, -drillW);
    c.lineTo(drillLen, 0);
    c.lineTo(0, drillW);
    c.closePath();
    c.fill();
    c.stroke();

    // Animated spiral flutes moving along drill cone
    c.strokeStyle = isDiamond ? "#0e7490" : "#475569";
    c.lineWidth = 2.4;
    const phase = (d.drillSpin % 1 + 1) % 1;
    for (let k = 0; k < 3; k++) {
      const t = (k + phase) / 3;
      const sx = t * (drillLen - 3);
      const hw = drillW * (1 - t) * 0.92;
      c.beginPath();
      c.moveTo(sx, -hw);
      c.lineTo(sx + 4, hw);
      c.stroke();
    }
    // Red/gold collar ring
    c.fillStyle = isTurbo ? "#ef4444" : "#475569";
    c.fillRect(-3, -drillW - 1, 5, (drillW + 1) * 2);
    c.restore();

    // 2. Chunky Caterpillar Treads (top & bottom sides)
    [-16, 16].forEach(ty => {
      c.fillStyle = "#1f2937";
      c.strokeStyle = "#0f172a";
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-20, ty - 4.5, 34, 9, 4.5);
      c.fill(); c.stroke();
      // Animated cleats
      c.fillStyle = isGold ? "#f59e0b" : "#64748b";
      const off = ((d.treadPhase % 8) + 8) % 8;
      for (let cx = -16 + off; cx < 12; cx += 8) {
        c.fillRect(cx, ty - 3.5, 3, 7);
      }
    });

    // 3. Main Chassis & Rounded Cab
    c.fillStyle = bodyFill;
    c.strokeStyle = bodyStroke;
    c.lineWidth = 2.6;
    c.beginPath();
    c.roundRect(-22, -14, 38, 28, 10);
    c.fill(); c.stroke();

    // Cargo basket on rear (-x) showing collected treasures!
    c.fillStyle = "#475569";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-29, -11, 10, 22, 4);
    c.fill(); c.stroke();
    const showCount = Math.min(4, d.cargo.length);
    for (let k = 0; k < showCount; k++) {
      c.fillStyle = "#ffd166";
      c.beginPath();
      c.arc(-24, -6 + k * 4.2, 2.6, 0, Math.PI * 2);
      c.fill();
    }

    // Cab window + cheerful helmeted driver
    c.fillStyle = "#cfefff";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-9, -9, 18, 18, 6);
    c.fill(); c.stroke();

    // Driver helmet
    c.fillStyle = "#ffdbb5";
    c.beginPath(); c.arc(0, 0, 5.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ef4444";
    c.beginPath(); c.arc(-1.5, 0, 5.5, Math.PI * 0.5, Math.PI * 1.5); c.fill();
    c.fillStyle = "#1e293b";
    c.beginPath(); c.arc(2.5, -1.8, 1.1, 0, Math.PI * 2); c.arc(2.5, 1.8, 1.1, 0, Math.PI * 2); c.fill();

    // Glowing Headlamp lens on front
    c.fillStyle = "#fffbeb";
    c.beginPath(); c.arc(13, -8, 3.2, 0, Math.PI * 2); c.fill();
    if (isDiamond) {
      c.beginPath(); c.arc(13, 8, 3.2, 0, Math.PI * 2); c.fill();
    }

    c.restore();

    // Floating carried quest badges right beside the digger so a 4yo always sees what they're carrying!
    if (sim.quests.mole.state === "carrying" && sprites.parcel) {
      c.save();
      c.scale(viewScale, viewScale);
      c.translate(-camX, -camY);
      c.drawImage(sprites.parcel, d.x - 34, d.y - 44, 28, 28);
      c.restore();
    }
    if (sim.quests.fish.state === "returning" && sprites.ring) {
      c.save();
      c.scale(viewScale, viewScale);
      c.translate(-camX, -camY);
      c.drawImage(sprites.ring, d.x + 10, d.y - 44, 28, 28);
      c.restore();
    }
  }

  function drawSpeechBubble(c, x, y, spriteKey, highlight) {
    c.save();
    c.translate(x, y);
    c.fillStyle = highlight ? "#fef08a" : "rgba(255, 253, 247, 0.95)";
    c.strokeStyle = highlight ? "#d97706" : "#64748b";
    c.lineWidth = 2.2;
    c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-4, 16); c.lineTo(0, 22); c.lineTo(5, 16); c.closePath(); c.fill();
    const spr = sprites[spriteKey];
    if (spr) c.drawImage(spr, -12, -12, 24, 24);
    c.restore();
  }

  /* ---------- Atmospheric Headlamp & Cave Lighting ---------- */
  function drawLighting(c) {
    if (!lightCtx || !sim) return;
    const d = sim.digger;
    // Smoothly ramp darkness from 0 at surface to cozy atmospheric 0.56 deep underground
    const depthFactor = Math.max(0, Math.min(1, (d.y - 80) / 1400));
    const darkness = depthFactor * 0.56;
    if (darkness < 0.02) return;

    const lw = lightCanvas.width;
    const lh = lightCanvas.height;
    const sx = lw / vw;
    const sy = lh / vh;
    const upg = sim.getUpgrade();

    lightCtx.save();
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.clearRect(0, 0, lw, lh);
    lightCtx.fillStyle = `rgba(12, 14, 28, ${darkness.toFixed(3)})`;
    lightCtx.fillRect(0, 0, lw, lh);

    // Punch warm light holes!
    lightCtx.globalCompositeOperation = "destination-out";

    // 1. Digger ambient halo + directional headlamp beam
    const dp = worldToScreen(d.x, d.y);
    const beamR = upg.lightR * viewScale * sx;
    const g1 = lightCtx.createRadialGradient(dp.x * sx, dp.y * sy, beamR * 0.1, dp.x * sx, dp.y * sy, beamR);
    g1.addColorStop(0, "rgba(0,0,0,1)");
    g1.addColorStop(0.65, "rgba(0,0,0,0.72)");
    g1.addColorStop(1, "rgba(0,0,0,0)");
    lightCtx.fillStyle = g1;
    lightCtx.beginPath();
    lightCtx.arc(dp.x * sx, dp.y * sy, beamR, 0, Math.PI * 2);
    lightCtx.fill();

    // Forward headlamp cone
    const ahead = worldToScreen(d.x + Math.cos(d.angle) * 115, d.y + Math.sin(d.angle) * 115);
    const coneR = beamR * 0.85;
    const g2 = lightCtx.createRadialGradient(ahead.x * sx, ahead.y * sy, 2, ahead.x * sx, ahead.y * sy, coneR);
    g2.addColorStop(0, "rgba(0,0,0,0.95)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    lightCtx.fillStyle = g2;
    lightCtx.beginPath();
    lightCtx.arc(ahead.x * sx, ahead.y * sy, coneR, 0, Math.PI * 2);
    lightCtx.fill();

    // 2. Discovered caverns glow gently
    const caverns = sim.getCaverns();
    for (let i = 0; i < caverns.length; i++) {
      const cv = caverns[i];
      if (!cv.discovered && cv.kind !== "chamber") continue;
      const cp = worldToScreen(cv.x, cv.y);
      if (cp.x < -250 || cp.x > vw + 250 || cp.y < -250 || cp.y > vh + 250) continue;
      const cr = Math.max(cv.rx, cv.ry) * 1.25 * viewScale * sx;
      const gc = lightCtx.createRadialGradient(cp.x * sx, cp.y * sy, 2, cp.x * sx, cp.y * sy, cr);
      gc.addColorStop(0, "rgba(0,0,0,0.92)");
      gc.addColorStop(1, "rgba(0,0,0,0)");
      lightCtx.fillStyle = gc;
      lightCtx.beginPath();
      lightCtx.arc(cp.x * sx, cp.y * sy, cr, 0, Math.PI * 2);
      lightCtx.fill();
    }

    lightCtx.restore();

    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(lightCanvas, 0, 0, vw, vh);
    c.restore();
  }

  function drawTouchIndicator(c) {
    if (!sim || !sim.input.active) return;
    c.save();
    c.strokeStyle = "rgba(255, 253, 247, 0.72)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(pointerScreenX, pointerScreenY, 20 + Math.sin(animTime * 8) * 3, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "rgba(255, 209, 102, 0.35)";
    c.beginPath();
    c.arc(pointerScreenX, pointerScreenY, 9, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* ---------- HUD Sync ---------- */
  function updateHud() {
    if (!sim || !depthEl) return;
    const d = sim.digger;
    const upg = sim.getUpgrade();
    const depthM = Math.max(0, Math.floor(d.y / sim.PX_PER_METER));
    depthEl.textContent = depthM + " m";
    const biome = sim.getBiomeAtY(Math.max(0, d.y));
    if (depthDotEl) depthDotEl.style.background = biome.soilA;

    // Cargo dots
    const cap = upg.cargoCap;
    const filled = Math.min(cap, d.cargo.length);
    if (cargoDotsEl) {
      if (cargoDotsEl.childElementCount !== cap) {
        cargoDotsEl.innerHTML = Array.from({ length: cap }, () => `<span class="ex-dot"></span>`).join("");
      }
      for (let i = 0; i < cap; i++) {
        cargoDotsEl.children[i].classList.toggle("ex-filled", i < filled);
      }
    }
    if (starsEl) {
      const txt = "⭐".repeat(d.level);
      if (starsEl.textContent !== txt) starsEl.textContent = txt;
    }
    if (winchBtn) {
      const onSurf = d.y <= 8;
      winchBtn.classList.toggle("ex-surface", onSurf);
      winchBtn.classList.toggle("ex-ready", !onSurf && d.cargo.length >= cap);
    }
  }

  function drawDepthMinimap(c) {
    if (!sim) return;
    const barW = 12;
    const barH = Math.min(280, vh * 0.38);
    const bx = vw - 22 - barW;
    const by = (vh - barH) * 0.52;

    c.save();
    c.fillStyle = "rgba(255, 253, 247, 0.25)";
    c.beginPath(); c.roundRect(bx - 3, by - 3, barW + 6, barH + 6, 99); c.fill();

    c.save();
    c.beginPath(); c.roundRect(bx, by, barW, barH, 99); c.clip();
    for (let i = 0; i < sim.BIOMES.length; i++) {
      const b = sim.BIOMES[i];
      const y0 = by + (b.minY / sim.WORLD_H) * barH;
      const y1 = by + (b.maxY / sim.WORLD_H) * barH;
      c.fillStyle = b.soilA;
      c.fillRect(bx, y0, barW, y1 - y0 + 1);
    }
    c.restore();

    const caverns = sim.getCaverns();
    for (let i = 0; i < caverns.length; i++) {
      const cv = caverns[i];
      if (!cv.discovered || cv.kind === "mole") continue;
      const py = by + Math.max(0, Math.min(1, cv.y / sim.WORLD_H)) * barH;
      c.fillStyle = cv.color || "#fff";
      c.beginPath(); c.arc(bx + barW * 0.5, py, 3.2, 0, Math.PI * 2); c.fill();
    }

    // Lock bars on every biome layer still locked above current drill tier!
    for (let lv = sim.digger.level; lv < sim.BIOMES.length; lv++) {
      const ly = by + (sim.BIOMES[lv].minY / sim.WORLD_H) * barH;
      c.fillStyle = lv === sim.digger.level ? "#fde047" : "rgba(255, 255, 255, 0.72)";
      c.fillRect(bx - 2, ly - 1.5, barW + 4, 3);
    }

    const dy = by + Math.max(0, Math.min(1, sim.digger.y / sim.WORLD_H)) * barH;
    c.fillStyle = "#fff";
    c.beginPath(); c.arc(bx + barW * 0.5, dy, 6.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#facc15";
    c.strokeStyle = "#1f3a5f";
    c.lineWidth = 2;
    c.beginPath(); c.arc(bx + barW * 0.5, dy, 5.2, 0, Math.PI * 2); c.fill(); c.stroke();

    c.restore();
  }

  function render() {
    if (!ctx || !sim) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawUndergroundBackdrop(ctx);
    drawTerrainChunks(ctx);
    drawSkyAndBasecamp(ctx);
    drawWorldEntities(ctx);
    drawDigger(ctx);
    drawLighting(ctx);
    drawTouchIndicator(ctx);
    drawDepthMinimap(ctx);

    ctx.restore();
    updateHud();
  }

  /* ---------- Main Loop ---------- */
  function loop(ts) {
    if (!alive) return;
    if (!lastFrameTs) lastFrameTs = ts;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    animTime += rawDt;

    // Keep pointer target tracking in world coordinates as camera moves!
    if (sim.input.active) {
      const w = screenToWorld(pointerScreenX, pointerScreenY);
      sim.input.targetX = w.x;
      sim.input.targetY = w.y;
    }
    sim.input.keyX = (keysHeld.right ? 1 : 0) - (keysHeld.left ? 1 : 0);
    sim.input.keyY = (keysHeld.down ? 1 : 0) - (keysHeld.up ? 1 : 0);

    const FIXED = 1 / 60;
    if (!reveal) {
      accumDt = Math.min(accumDt + rawDt, FIXED * 3);
      while (accumDt >= FIXED) {
        sim.step(FIXED);
        accumDt -= FIXED;
      }
    }
    if (eggWobble > 0) eggWobble = Math.max(0, eggWobble - rawDt * 1.4);
    if (dinoHop > 0) dinoHop = Math.max(0, dinoHop - rawDt * 2.0);
    if (eggAdvanceCool > 0) eggAdvanceCool = Math.max(0, eggAdvanceCool - rawDt);

    if (shedPulse > 0) shedPulse = Math.max(0, shedPulse - rawDt * 2.2);
    for (let i = upgradeSparks.length - 1; i >= 0; i--) {
      const sp = upgradeSparks[i];
      sp.t += rawDt / sp.dur;
      if (sp.t >= 1) {
        upgradeSparks.splice(i, 1);
        shedPulse = 1.0;
      } else {
        const u = sp.t;
        sp.x = sp.sx + (sp.tx - sp.sx) * u;
        sp.y = sp.sy + (sp.ty - sp.sy) * u - Math.sin(u * Math.PI) * 58;
      }
    }

    updateCamera(false);
    updateAudio();
    render();

    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Input Handlers ---------- */
  function onPointerDown(e) {
    if (!alive || !sim || reveal) return;
    initAudio();
    if (activePointerId !== null) return;
    const w = screenToWorld(e.clientX, e.clientY);

    // Tap directly on surface Dino Egg Nest -> wobble, crack, hatch, or make baby dino hop!
    if (eggState > 0 && w.y < 14 && w.y > -78 && Math.abs(w.x - getEggNestX()) < 48) {
      advanceEgg(true);
      return;
    }

    // Tap directly on surface dump truck -> playful honk & tip!
    if (w.y < 10 && w.y > -65 && Math.abs(w.x - sim.truck.x) < 62) {
      sim.triggerTruckTip();
      return;
    }

    // Tap directly on Professor Grævling (visible from Lv.3+) -> start/remind fossil quest!
    if (sim.digger.level >= 3 && w.y < 10 && w.y > -75 && Math.abs(w.x - sim.SURFACE_BADGER_X) < 42) {
      sim.talkToBadger();
      return;
    }

    // Tap directly on the digger -> emit sonar ping!
    if (Math.hypot(w.x - sim.digger.x, w.y - sim.digger.y) < 42) {
      sim.triggerSonar();
    }

    activePointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    pointerScreenX = e.clientX;
    pointerScreenY = e.clientY;
    sim.input.active = true;
    sim.input.targetX = w.x;
    sim.input.targetY = w.y;
  }

  function onPointerMove(e) {
    if (!alive || !sim || e.pointerId !== activePointerId) return;
    pointerScreenX = e.clientX;
    pointerScreenY = e.clientY;
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    if (sim) sim.input.active = false;
  }

  function onKeyDown(e) {
    if (!alive || !sim) return;
    initAudio();
    if (reveal) {
      if (e.key === " " || e.key === "Enter") {
        if (reveal.done) closeReveal();
        else if (reveal.mode === "crack") tapCrackReveal();
        else brushAt(vw * 0.5, vh * 0.45, true);
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysHeld.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysHeld.right = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keysHeld.up = true;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keysHeld.down = true;
    if (e.key === " " || e.key === "Enter") sim.triggerWinch();
    if (e.key === "R" && e.shiftKey) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
      discoveredCollection.clear();
      seenCounts.clear();
      explainedThisSession.clear();
      sim.generateWorld(null, false);
      updateCamera(true);
      showBanner("Nulstillet!", null);
    }
  }

  function onKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysHeld.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysHeld.right = false;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keysHeld.up = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keysHeld.down = false;
  }

  /* ---------- Game Registration ---------- */
  Game.register({
    id: "excavator",
    name: "Gravemaskinen",
    icon: "🚜",
    color: "#ffe08a",

    start(root) {
      Game.preload(AUDIO_KEYS);
      loadSprites();
      alive = true;
      timers = [];
      activePointerId = null;
      keysHeld = { left: false, right: false, up: false, down: false };
      lastFrameTs = 0;
      accumDt = 0;
      animTime = 0;
      lastVoiceAt = 0;
      seenCounts = new Map();
      explainedThisSession = new Set();
      reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      clouds = [
        { x: 80,  y: 0.2, s: 1.0, spd: 8 },
        { x: 460, y: 0.5, s: 0.85, spd: 6 },
        { x: 920, y: 0.15, s: 1.15, spd: 9.5 }
      ];

      sim = window.ExcavatorSim.create({
        onRockClank() { playClank(); },
        onLayerLocked(needLv) {
          playClank();
          const upg = sim.UPGRADES[needLv - 1];
          const label = upg ? `Brug ${upg.name}! ${"⭐".repeat(needLv)}` : "Opgrader boret!";
          showBanner(label, "diamond");
          if (sim.digger.cargo.length > 0) {
            speak("Hov, her er jorden for hård! Kør op til lastbilen med dine skatte, så får du et stærkere bor!", "exc-locked-deliver", false);
          } else {
            speak("Her er for hårdt endnu! Find flere skatte her, og aflever dem oppe ved lastbilen!", "exc-locked-find", false);
          }
        },
        onCrystalChime() { playCrystalChime(); },
        onSonarPing() { playSonarPing(); },
        onMushroomBoing(cr) { playMushroomNote(cr.noteIdx); },
        onTruckHonk() {
          playTruckHorn();
          const sp = worldToScreen(sim.truck.x, -30);
          Game.burst(sp.x, sp.y, ["✨", "⭐"]);
        },
        onBoulderSmash(b) {
          Game.sfx.pop();
          const sp = worldToScreen(b.x, b.y);
          Game.burst(sp.x, sp.y, ["💥", "✨"]);
          if (shouldAnnounce("_smash", 4)) {
            speak("Bang! Stenen gik i stykker!", "exc-boulder-smash", false);
          }
        },
        onItemCollect(it) {
          discoveredCollection.add(it.type);
          const alreadyExplained = explainedThisSession.has(it.type);
          const now = performance.now();
          const voiceFree = !Game.isTalking() && (now - lastVoiceAt >= 1200);

          // Explain each item ONCE per session when the voice is free!
          // Rare finds pause for a cozy Crack (geode/chest) or Brush (fossil/egg) moment!
          const fallback = {
            carrot: "Se, en stor gulerod! Gulerødder vokser nede i jorden og smager dejligt knasende!",
            acorn: "Et lille agern! Det falder ned fra store egetræer, og egern elsker at spise dem!",
            marble: "Ej, en glaskugle! Det er en lille skinnende kugle af glas, man kan trille og lege med!",
            horseshoe: "En hestesko! Heste har sko af jern under hovene, så de ikke får ondt i fødderne!",
            truffle: "En trøffel! Det er en helt særlig svamp, der vokser nede under jorden!",
            coin: "Ej, en guldmønt! En skinnende mønt fra en rigtig skat!",
            pot: "En gammel lerkrukke! For lang tid siden brugte man krukker af ler til vand og mad!",
            key: "En gammel nøgle! Nøgler bruger man til at låse hemmelige døre og skattekister op!",
            pocketwatch: "Tik tak, et lommeur! Det er et lille ur, man havde i lommen for at se hvad klokken var!",
            ring: "Ej, en guldring med en rød sten! Den kan man have på fingeren, så den glimter!",
            amber: "En ravsten! Rav er gammel størknet harpiks fra træer, som lyser gyldent!",
            dinotooth: "Hold da op, en dinotand! En kæmpe tand fra en dinosaur, der levede for millioner af år siden!",
            trilobite: "En trilobit! Det var et lille havdyr med skjold, der levede længe før dinosaurerne!",
            ammonite: "Et fossil! En snegleskal af sten, der har ligget gemt i jorden i millioner af år!",
            egg: "Se, et dino-æg! Små dinosaur-unger kom ud af æg, ligesom fugle og skildpadder!",
            skull: "Hold da op, et dinosaurkranium! Det er knoglerne fra en stor dinosaurs hoved!",
            geode: "En krystalsten! Udenpå ligner den en almindelig sten, men indeni gemmer den lilla krystaller!",
            emerald: "En smaragd! Det er en sjælden, funklende grøn ædelsten dybt nede i jorden!",
            ruby: "En rubin! Det er en dybrød og meget sjælden ædelsten!",
            diamond: "Hurra, en diamant! Det er den hårdeste og mest skinnende ædelsten i hele verden!",
            goldnugget: "Ej, en guldklump! Et tungt stykke ægte guld direkte fra fjeldet!",
            chalice: "Et guldbæger! En fin gylden kop, som konger og dronninger drak af i gamle dage!",
            crown: "Hurra, en kongekrone! En gylden krone med ædelsten til en rigtig konge eller dronning!",
            chest: "Hurra, en skattekiste! En hel kiste fyldt med hemmelige guldskatte!"
          }[it.type] || "Ej! Du fandt en skat!";

          if (!alreadyExplained && (CRACK_TYPES.has(it.type) || BRUSH_TYPES.has(it.type))) {
            explainedThisSession.add(it.type);
            openReveal(it, fallback);
          } else if (!alreadyExplained && (voiceFree || it.mega)) {
            explainedThisSession.add(it.type);
            Game.sfx.right();
            const sp = worldToScreen(it.x, it.y);
            Game.burst(sp.x, sp.y, it.mega ? ["🎉", "👑", "✨", "⭐"] : ["✨", "⭐"]);
            showBanner(it.name + "!", it.type);
            speak(fallback, it.voiceKey, true);
          } else {
            // Already explained this session (or another voice is currently speaking) -> crisp clink!
            playClink(2);
          }
          if (it.type === "egg" && eggState === 0) eggState = 1;
          saveProgress();
        },
        onCargoFull() {
          Game.sfx.fanfare();
          showBanner("Kurven er fuld!", "chest");
          speak("Kurven er fuld! Tryk på pilen for at komme op!", "exc-cargo-full", true);
        },
        onWinchStart() {
          Game.sfx.pop();
        },
        onUnloadItem(it) {
          playClink(sim.digger.cargo.length);
        },
        onTruckCatch() {
          Game.sfx.click();
          if (eggState >= 1 && eggState < 4 && eggAdvanceCool <= 0) {
            eggAdvanceCool = 6.0;
            later(() => { if (alive && eggState >= 1 && eggState < 4) advanceEgg(false); }, 700);
          }
          // Launch a golden spark arcing from the truck to the workshop upgrade bar!
          if (sim.getNextUpgrade()) {
            upgradeSparks.push({
              sx: sim.truck.x - 10, sy: -36,
              tx: sim.SURFACE_SHED_X, ty: -50,
              x: sim.truck.x - 10, y: -36,
              t: 0, dur: 0.48
            });
            if (sim.digger.cargo.length === 0 && sim.getFlyingItems().length === 0 && shouldAnnounce("_progress", 3)) {
              later(() => {
                if (sim && sim.getNextUpgrade() && sim.digger.celebrateTimer <= 0) {
                  speak("Flot! Lidt flere skatte til lastbilen, så får du et større bor!", "exc-progress", false);
                }
              }, 550);
            }
          }
          saveProgress();
        },
        onUpgrade(upg) {
          Game.sfx.fanfare();
          const sp = worldToScreen(sim.digger.x, sim.digger.y);
          Game.burst(sp.x, sp.y, ["⭐", "🎉", "✨", "🔧"]);
          showBanner(upg.name + "!", "diamond");
          const lines = {
            2: ["Ej! Du fik et ler-bor! Nu kan du grave dybere!", "exc-upgrade-clay"],
            3: ["Ej! Du fik et turbo-bor!", "exc-upgrade-2"],
            4: ["Sejt! Diamant-bor! Nu kan du knuse sten!", "exc-upgrade-3"],
            5: ["Hurra! Guld-graveren er klar!", "exc-upgrade-4"]
          }[upg.level];
          if (lines) speak(lines[0], lines[1], true);
          saveProgress();
        },
        onBiomeEnter(biome) {
          showBanner(biome.name, null);
          const lines = {
            clay: "Nu graver du i ler og rør!",
            fossil: "Se! Fossil-laget! Måske er der dinosaurer!",
            crystal: "Se! De glimtende krystal-huler!",
            chamber: "Hurra! Du fandt det dybe skattekammer!"
          }[biome.id];
          if (lines) speak(lines, biome.voiceKey, true);
        },
        onCavernFound(cv) {
          playCrystalChime();
          const sp = worldToScreen(cv.x, cv.y);
          Game.burst(sp.x, sp.y, ["💎", "✨"]);
          speak("En hemmelig hule!", "exc-cavern", false);
        },
        onWaterSplash(cv) {
          playSplash();
          const sp = worldToScreen(sim.digger.x, sim.digger.y);
          Game.burst(sp.x, sp.y, ["💧", "🫧", "✨"]);
          if (shouldAnnounce("_water", 2)) {
            showBanner("Vandhule!", null);
            speak("Plask! En hemmelig vandhule med fisk!", "exc-water", false);
          }
        },
        onSecretRoomFound(cv) {
          const sp = worldToScreen(cv.x, cv.y);
          Game.burst(sp.x, sp.y, ["✨", "⭐", "🎉"]);
          if (cv.kind === "subway") {
            playTrainToot();
            showBanner("Hemmeligt tog!", null);
            speak("Hør! Et hemmeligt tog nede under jorden!", "exc-subway", true);
          } else if (cv.kind === "mushroom") {
            playMushroomNote(2);
            showBanner("Svampe-hule!", null);
            speak("En hemmelig hule!", "exc-cavern", true);
          } else {
            Game.sfx.fanfare();
            showBanner("Hemmeligt skatterum!", "chest");
            speak("Ej! Du fandt et hemmeligt skatterum!", "exc-vault", true);
          }
        },
        onChamberFound(cv) {
          Game.sfx.fanfare();
          const sp = worldToScreen(cv.x, cv.y);
          Game.burst(sp.x, sp.y, ["👑", "🎉", "✨", "⭐"]);
          showBanner("Skattekammeret!", "chest");
          speak("Hurra! Du fandt det dybe skattekammer!", "exc-biome-chamber", true);
        },
        onWormGreet(cr) {
          if (!shouldAnnounce("_worm", 3)) return;
          Game.sfx.pop();
          const sp = worldToScreen(cr.x, cr.y);
          Game.burst(sp.x, sp.y, ["✨"]);
          showBanner("Regnorm!", "worm");
          speak("Se! En lille regnorm der vrikker i jorden!", "exc-worm", false);
        },
        onMouseGreet(cr) {
          Game.sfx.pop();
          const sp = worldToScreen(cr.x, cr.y);
          Game.burst(sp.x, sp.y, ["✨", "🧀"]);
          showBanner("Hej mus!", "mouse");
          speak("Se! En lille mus i sit hyggelige musehul!", "exc-mouse", false);
        },
        onQuestEvent(ev, obj) {
          const sp = obj ? worldToScreen(obj.x, obj.y) : worldToScreen(sim.digger.x, sim.digger.y);
          if (ev === "mole-start") {
            Game.sfx.pop();
            Game.burst(sp.x, sp.y, ["💌", "❤️", "✨"]);
            showBanner("Pakke til Far Muldvarp!", "parcel");
            speak("Hej! Kan du give denne pakke til Far Muldvarp længere nede, så vi kan finde hinanden?", "exc-q-mole-start", true);
          } else if (ev === "mole-dad-wait") {
            Game.sfx.pop();
            showBanner("Far Muldvarp!", "dad-mole");
            speak("Hej! Har du set Mor Muldvarp oppe i haven?", "exc-q-mole-dad-wait", false);
          } else if (ev === "mole-done") {
            Game.sfx.fanfare();
            Game.burst(sp.x, sp.y, ["❤️", "🎉", "⭐", "✨"]);
            showBanner("Mor & Far Muldvarp!", "mom-mole");
            speak("Hurra! Nu fandt Mor og Far Muldvarp hinanden! Tusind tak!", "exc-q-mole-done", true);
          } else if (ev === "fish-start") {
            Game.sfx.pop();
            Game.burst(sp.x, sp.y, ["🫧", "💧", "💍"]);
            showBanner("Find fiskens guldring!", "ring");
            speak("Blub blub! Jeg har tabt min skinnende guldring her i nærheden! Kan du finde den?", "exc-q-fish-start", true);
          } else if (ev === "fish-found-ring") {
            Game.sfx.right();
            Game.burst(sp.x, sp.y, ["✨", "⭐", "💍"]);
            showBanner("Tilbage til fisken!", "ring");
            speak("Ej! Du fandt fiskens guldring! Svøm tilbage til vandhulen med den!", "exc-q-fish-found", true);
          } else if (ev === "fish-done") {
            Game.sfx.fanfare();
            Game.burst(sp.x, sp.y, ["🫧", "🎉", "⭐", "✨"]);
            showBanner("Fisken fik sin ring!", "fish");
            speak("Jubii! Min guldring! Tusind tak for hjælpen!", "exc-q-fish-done", true);
          } else if (ev === "badger-start" || ev === "badger-remind") {
            Game.sfx.pop();
            const bp = worldToScreen(sim.SURFACE_BADGER_X, -35);
            Game.burst(bp.x, bp.y, ["🦴", "✨"]);
            showBanner("Find et dinosaur-fossil!", "dinotooth");
            speak("Hej ven! Jeg elsker dinosaurer! Kan du grave et dinosaur-fossil op til museet?", "exc-q-badger-start", true);
          } else if (ev === "badger-done") {
            Game.sfx.fanfare();
            const bp = worldToScreen(sim.SURFACE_BADGER_X, -35);
            Game.burst(bp.x, bp.y, ["🦖", "🎉", "⭐", "✨"]);
            showBanner("Fossil til museet!", "badger");
            speak("Hold da op! Et ægte dinosaur-fossil til museet! Hvor er du dygtig!", "exc-q-badger-done", true);
          } else if (ev === "badger-happy") {
            Game.sfx.pop();
            const bp = worldToScreen(sim.SURFACE_BADGER_X, -35);
            Game.burst(bp.x, bp.y, ["⭐", "✨"]);
          }
        },
        onHedgehogGreet(cr) {
          Game.sfx.pop();
          const sp = worldToScreen(cr.x, cr.y);
          Game.burst(sp.x, sp.y, ["✨", "🦔"]);
          showBanner("Hej pindsvin!", "hedgehog");
          speak("Hej pindsvin! Det ligger og hygger sig nede i hulen!", "exc-hedgehog", false);
        },
      });

      // Debug hard reset via #excavator/reset — wipes all saved progress & museum board
      if (Game.deep === "reset") {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      }

      // Restore saved museum trophy collection (each expedition starts fresh at Lv.1 so layer progression always works!)
      discoveredCollection = new Set();
      eggState = 0;
      eggWobble = 0;
      dinoHop = 0;
      eggAdvanceCool = 0;
      const saved = loadProgress();
      if (saved) {
        sim.digger.maxDepthMeters = Math.max(0, saved.maxDepthMeters || 0);
        if (Array.isArray(saved.discovered)) saved.discovered.forEach(k => discoveredCollection.add(k));
        if (typeof saved.eggState === "number") eggState = saved.eggState;
        else if (discoveredCollection.has("egg")) eggState = 1;
      }

      // Optional deep-link jump for testing deep biomes & secret rooms
      if (Game.deep === "crystal") {
        sim.digger.level = 4;
        sim.digger.y = 2280;
        sim.digger.x = sim.WORLD_W * 0.5;
      } else if (Game.deep === "egg") {
        eggState = 1;
        sim.digger.y = -20;
        sim.digger.x = sim.SURFACE_TRUCK_X + 60;
      } else if (Game.deep === "chamber" || Game.deep === "water" || Game.deep === "vault" || Game.deep === "subway" || Game.deep === "mushroom") {
        sim.digger.level = Game.deep === "chamber" ? 5 : 4;
        const target = sim.getCaverns().find(c => c.kind === Game.deep);
        if (target) {
          target.discovered = true;
          sim.digger.x = target.x;
          sim.digger.y = target.y;
        }
      }

      root.innerHTML = `
        <div class="ex-wrap">
          <canvas class="ex-cv"></canvas>
          <div class="ex-top">
            <div class="ex-pill" aria-label="Dybde">
              <span class="ex-depth-dot"></span>
              <span class="ex-depth">0 m</span>
            </div>
            <div class="ex-pill ex-cargo" aria-label="Skatte i kurven">
              <span class="ex-cargo-dots"></span>
              <span class="ex-stars">⭐</span>
            </div>
            <button class="ex-tbtn ex-winch" aria-label="Op til toppen">${SVG_ICONS.winch}</button>
            <button class="ex-tbtn ex-newmap" aria-label="Ny verden">${SVG_ICONS.newMap}</button>
          </div>
          <div class="ex-banner" aria-live="polite"></div>
          <div class="ex-reveal" role="dialog" aria-live="polite"></div>
        </div>
      `;

      canvas = root.querySelector(".ex-cv");
      ctx = canvas.getContext("2d");
      depthEl = root.querySelector(".ex-depth");
      depthDotEl = root.querySelector(".ex-depth-dot");
      cargoDotsEl = root.querySelector(".ex-cargo-dots");
      starsEl = root.querySelector(".ex-stars");
      winchBtn = root.querySelector(".ex-winch");
      newMapBtn = root.querySelector(".ex-newmap");
      bannerEl = root.querySelector(".ex-banner");
      revealEl = root.querySelector(".ex-reveal");

      revealEl.addEventListener("pointerdown", e => {
        if (!reveal) return;
        initAudio();
        e.stopPropagation();
        if (reveal.done) { closeReveal(); return; }
        reveal.pointerDown = true;
        if (reveal.mode === "crack") tapCrackReveal();
        else brushAt(e.clientX, e.clientY, true);
      });
      revealEl.addEventListener("pointermove", e => {
        if (!reveal || reveal.done || !reveal.pointerDown || reveal.mode !== "brush") return;
        brushAt(e.clientX, e.clientY, false);
      });
      revealEl.addEventListener("pointerup", () => { if (reveal) reveal.pointerDown = false; });
      revealEl.addEventListener("pointercancel", () => { if (reveal) reveal.pointerDown = false; });

      // Deep-link preview of rare find Crack/Brush reveal for quick testing
      if (Game.deep === "geode") {
        later(() => openReveal({ type: "geode", name: "Krystalsten", voiceKey: "exc-found-geode" },
          "En krystalsten! Udenpå ligner den en almindelig sten, men indeni gemmer den lilla krystaller!"), 200);
      } else if (Game.deep === "fossil") {
        later(() => openReveal({ type: "skull", name: "Dinokranium", voiceKey: "exc-found-skull" },
          "Hold da op, et dinosaurkranium! Det er knoglerne fra en stor dinosaurs hoved!"), 200);
      }

      resizeCanvas();

      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerUp);

      winchBtn.addEventListener("click", () => {
        initAudio();
        sim.triggerWinch();
      });

      newMapBtn.addEventListener("click", () => {
        initAudio();
        Game.sfx.click();
        sim.generateWorld(null, false);
        updateCamera(true);
        showBanner("Ny verden!", null);
        speak("En helt ny verden at grave i!", "exc-new-world", true);
      });

      window.addEventListener("resize", resizeCanvas);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      later(() => speak("Klar til at grave ned i jorden? Hold fingeren hvor du vil grave!", "exc-intro", true), 450);

      rafId = requestAnimationFrame(loop);
    },

      stop() {
      alive = false;
      closeReveal();
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      timers.forEach(clearTimeout);
      timers = [];
      stopAudio();
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (canvas) {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerUp);
      }
      sim = null;
      canvas = null; ctx = null;
      lightCanvas = null; lightCtx = null;
      depthEl = null; depthDotEl = null; cargoDotsEl = null; starsEl = null;
      winchBtn = null; newMapBtn = null; bannerEl = null; revealEl = null;
      activePointerId = null;
    }
  });
})();
