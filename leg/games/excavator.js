// Gravemaskinen (Excavator) — 2D sand physics, articulated hydraulics, weight & momentum.
// Requires games/excavator-sim.js (window.ExcavatorSim).
(function () {
  "use strict";

  Game.css("css-excavator", `
    .ex-wrap{position:fixed;inset:0;overflow:hidden;background:#7ec8f2;touch-action:none;
      font-family:var(--display);-webkit-user-select:none;user-select:none}
    .ex-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}

    /* Top bar: aligned horizontally with #home (top: 2vh, height: clamp(52px,8vh,76px)) */
    .ex-top{position:fixed;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));
      right:max(16px,env(safe-area-inset-right,0px));
      left:calc(max(16px,env(safe-area-inset-left,0px)) + clamp(64px,9.5vh,92px));
      display:flex;align-items:center;justify-content:flex-end;gap:10px;pointer-events:none}
    .ex-shelf{display:flex;align-items:center;gap:6px;box-sizing:border-box;
      height:clamp(52px,8vh,72px);padding:0 10px;border-radius:999px;
      background:rgba(255,253,247,.92);box-shadow:0 5px 0 rgba(31,58,95,.22);pointer-events:auto}
    .ex-slot{width:clamp(36px,5.4vh,50px);height:clamp(36px,5.4vh,50px);border-radius:50%;
      background:#e8eff5;display:flex;align-items:center;justify-content:center;
      overflow:hidden;transition:transform .25s,background .25s}
    .ex-slot img{width:80%;height:80%;object-fit:contain;display:block;pointer-events:none}
    .ex-slot.ex-found{background:#fff3b0;box-shadow:inset 0 -2px 0 rgba(200,140,20,.28);transform:scale(1.05)}
    .ex-slot.ex-missing img{filter:grayscale(1) brightness(.35);opacity:.26}

    .ex-tbtn{pointer-events:auto;width:clamp(52px,8vh,72px);height:clamp(52px,8vh,72px);
      border-radius:50%;background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.25);
      display:flex;align-items:center;justify-content:center;padding:0;flex:0 0 auto;
      transition:transform .1s,box-shadow .1s,background .2s}
    .ex-tbtn img,.ex-tbtn svg{width:70%;height:70%;object-fit:contain;display:block;pointer-events:none}
    .ex-tbtn:active,.ex-tbtn.ex-on{transform:translateY(3px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .ex-tbtn.ex-on{background:#bde8ff}

    /* Bottom controls: all 4 buttons identical size & radius, geometrically centered SVG icons */
    .ex-hud{position:fixed;z-index:12;left:max(16px,env(safe-area-inset-left,0px));
      right:max(16px,env(safe-area-inset-right,0px));
      bottom:calc(max(14px,2vh) + env(safe-area-inset-bottom,0px));
      display:flex;align-items:center;justify-content:space-between;pointer-events:none}
    .ex-drive,.ex-actions{display:flex;align-items:center;gap:12px;pointer-events:auto}
    .ex-btn{width:clamp(68px,10.5vh,86px);height:clamp(68px,10.5vh,86px);border-radius:24px;
      background:var(--card);color:var(--ink);box-shadow:0 6px 0 rgba(31,58,95,.26);
      display:flex;align-items:center;justify-content:center;padding:0;touch-action:none;
      transition:transform .08s,box-shadow .08s,background .15s}
    .ex-btn:active,.ex-btn.ex-pressed{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.26);background:#fff1b8}
    .ex-btn-dump{background:#ffd166}
    .ex-btn-dump.ex-pressed{background:#ffb703}
    .ex-btn-truck{background:#ff9f87}
    .ex-btn-truck.ex-ready{background:#ff6b6b;animation:ex-pulse 1.1s ease-in-out infinite}
    .ex-btn svg{width:66%;height:66%;display:block;pointer-events:none}

    .ex-banner{position:fixed;z-index:14;left:50%;top:calc(11.5vh + env(safe-area-inset-top,0px));
      transform:translate(-50%,-10px) scale(.85);opacity:0;pointer-events:none;
      display:flex;align-items:center;gap:10px;
      background:rgba(255,253,247,.95);color:var(--ink);font-weight:800;
      font-size:clamp(20px,3.4vh,30px);padding:8px 20px;border-radius:999px;
      box-shadow:0 6px 0 rgba(31,58,95,.2);transition:transform .25s,opacity .25s;white-space:nowrap}
    .ex-banner img,.ex-banner svg{width:1.35em;height:1.35em;object-fit:contain;display:block;flex:0 0 auto}
    .ex-banner.ex-show{transform:translate(-50%,0) scale(1);opacity:1}

    @keyframes ex-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
    @media (max-width:560px){
      .ex-top{gap:6px;left:calc(max(12px,env(safe-area-inset-left,0px)) + 64px);
        right:max(10px,env(safe-area-inset-right,0px))}
      .ex-shelf{height:48px;padding:0 6px;gap:3px}
      .ex-slot{width:28px;height:28px}
      .ex-tbtn{width:46px;height:46px}
      .ex-hud{left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px))}
      .ex-btn{width:66px;height:66px;border-radius:20px}
      .ex-drive,.ex-actions{gap:8px}
      .ex-banner{top:calc(10.5vh + env(safe-area-inset-top,0px));font-size:18px;padding:6px 14px}
    }
    @media (prefers-reduced-motion:reduce){
      .ex-btn-truck.ex-ready{animation:none}
      .ex-slot{transition:none}
    }
  `);

  const SPRITE_NAMES = [
    "duck", "coin", "mole", "gear",
    "chest", "shell", "starfish", "bottle",
    "skull", "ammonite", "egg", "amber"
  ];

  const SITE_SPRITE_KEYS = ["site-construction", "site-beach", "site-dino"];

  // Crisp inline SVGs — geometrically & optically centered on (32, 32)
  const SVG_ICONS = {
    left: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M12 32 L32 14 L32 24 L52 24 L52 40 L32 40 L32 50 Z" fill="#1f3a5f" stroke="#1f3a5f" stroke-width="4" stroke-linejoin="round"/>
    </svg>`,
    right: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M52 32 L32 14 L32 24 L12 24 L12 40 L32 40 L32 50 Z" fill="#1f3a5f" stroke="#1f3a5f" stroke-width="4" stroke-linejoin="round"/>
    </svg>`,
    dump: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(-1,-4.5)">
        <path d="M15 14 L23 20 L46 25 C45 38 33 45 19 39 L12 34 Z" fill="#475569" stroke="#1e293b" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M45 25 L54 27 L44 32 Z" fill="#f59e0b" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="33" cy="48" r="3.4" fill="#b45309"/>
        <circle cx="43" cy="50" r="3.6" fill="#d97706"/>
        <circle cx="26" cy="55" r="3.0" fill="#92400e"/>
        <circle cx="38" cy="57" r="2.8" fill="#b45309"/>
      </g>
    </svg>`,
    truck: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(-1.85,-1.1)">
        <path d="M8 42 L8 31 L14 25 L24 25 L24 42 Z" fill="#e63946" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M12 31 L16 27 L22 27 L22 33 L12 33 Z" fill="#cfefff" stroke="#1e293b" stroke-width="2"/>
        <g transform="rotate(26 48 40)">
          <rect x="24" y="20" width="28" height="19" rx="2" fill="#e63946" stroke="#1e293b" stroke-width="2.8"/>
          <path d="M27 20 Q38 11 49 20 Z" fill="#eab308" stroke="#1e293b" stroke-width="2.2"/>
        </g>
        <rect x="10" y="40" width="42" height="5" rx="2" fill="#334155"/>
        <circle cx="17" cy="48" r="6" fill="#1f2937" stroke="#1e293b" stroke-width="2"/>
        <circle cx="17" cy="48" r="2.5" fill="#cbd5e1"/>
        <circle cx="43" cy="48" r="6" fill="#1f2937" stroke="#1e293b" stroke-width="2"/>
        <circle cx="43" cy="48" r="2.5" fill="#cbd5e1"/>
      </g>
    </svg>`,
    rain: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(0,0.5)">
        <path d="M18 36 C12 36 8 32 8 27 C8 22 12 18 17 18 C19 12 25 9 32 9 C40 9 46 14 47 21 C52 21 56 25 56 30 C56 34 52 36 47 36 Z" fill="#64b5f6" stroke="#1e3a5f" stroke-width="3" stroke-linejoin="round"/>
        <path d="M22 43 L19 52 M33 43 L30 53 M44 43 L41 52" stroke="#2196f3" stroke-width="4" stroke-linecap="round"/>
      </g>
    </svg>`,
    sand: `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(0,-2)">
        <path d="M8 48 Q22 20 32 20 Q42 20 56 48 Z" fill="#f4b942" stroke="#854d0e" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="27" cy="36" r="2.2" fill="#b45309"/>
        <circle cx="38" cy="40" r="2.5" fill="#b45309"/>
        <circle cx="32" cy="29" r="2" fill="#fde68a"/>
      </g>
    </svg>`,
    "site-construction": `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(0,0.5)">
        <path d="M14 40 C14 24 22 16 32 16 C42 16 50 24 50 40 Z" fill="#facc15" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
        <rect x="8" y="39" width="48" height="8" rx="4" fill="#eab308" stroke="#1e293b" stroke-width="3"/>
        <path d="M28 16 L28 39 M36 16 L36 39" stroke="#1e293b" stroke-width="2.5"/>
      </g>
    </svg>`,
    "site-beach": `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <g transform="translate(0,1)">
        <path d="M32 26 L32 52" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>
        <path d="M10 30 C12 15 22 10 32 10 C42 10 52 15 54 30 Z" fill="#ef4444" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
        <path d="M22 30 C24 16 28 10 32 10 C36 10 40 16 42 30 Z" fill="#fffdf7" stroke="#1e293b" stroke-width="2.5"/>
        <path d="M12 52 Q32 45 52 52 Z" fill="#f4b942"/>
      </g>
    </svg>`,
    "site-dino": `<svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <ellipse cx="32" cy="32" rx="16" ry="20" fill="#d8f3dc" stroke="#1e293b" stroke-width="3"/>
      <circle cx="26" cy="24" r="4" fill="#52b788"/>
      <circle cx="38" cy="33" r="5" fill="#52b788"/>
      <circle cx="27" cy="42" r="3.5" fill="#52b788"/>
    </svg>`
  };

  const AUDIO_KEYS = [
    "exc-intro", "exc-big-scoop", "exc-heavy", "exc-truck-full", "exc-truck-tip",
    "exc-rain", "exc-more-sand",
    "exc-site-construction", "exc-site-beach", "exc-site-dino",
    "exc-found-duck", "exc-found-coin", "exc-found-mole", "exc-found-gear",
    "exc-found-chest", "exc-found-shell", "exc-found-starfish", "exc-found-bottle",
    "exc-found-skull", "exc-found-ammonite", "exc-found-egg", "exc-found-amber",
    "praise-0", "praise-1", "praise-2", "praise-3", "praise-4"
  ];

  const STORAGE_KEY = "lk-excavator";

  let alive = false;
  let timers = [];
  let rafId = 0;
  let sim = null;
  let canvas = null;
  let ctx = null;
  let sandCanvas = null;
  let sandCtx = null;
  let sandImg = null;
  let sandBuf32 = null;
  let truckCanvas = null;
  let truckCtx = null;
  let truckImg = null;
  let truckBuf32 = null;

  let sprites = {};
  let shelfEl = null;
  let siteBtn = null;
  let rainBtn = null;
  let sandBtn = null;
  let truckBtn = null;
  let dumpBtn = null;
  let leftBtn = null;
  let rightBtn = null;
  let bannerEl = null;

  let vw = 1180, vh = 820, dpr = 1;
  let viewScale = 3.5, camX = 0, camY = 0;
  let reducedMotion = false;
  let dragPointerId = null;
  let driveLeftHeld = false, driveRightHeld = false;
  let keysHeld = { left: false, right: false, dump: false };
  let foundSet = new Set();
  let lastVoiceAt = 0;
  let clouds = [];
  let animTime = 0;
  let lastFrameTs = 0;
  let accumDt = 0;
  let tipBeepTimer = 0;
  let splashCooldown = 0;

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
      img.onload = () => {
        sprites[name] = img;
        if (alive && (name === "raincloud" || name === "sand-pile" || name.startsWith("site-"))) {
          refreshTopIcons();
        }
      };
      img.src = "images/excavator/" + name + ".webp";
    });
  }

  function setButtonIcon(btn, spriteKey, fallbackSvgKey) {
    if (!btn) return;
    if (sprites[spriteKey]) {
      btn.innerHTML = `<img src="images/excavator/${spriteKey}.webp" alt="" draggable="false">`;
    } else {
      btn.innerHTML = SVG_ICONS[fallbackSvgKey] || "";
    }
  }

  function refreshTopIcons() {
    if (!sim) return;
    setButtonIcon(rainBtn, "raincloud", "rain");
    setButtonIcon(sandBtn, "sand-pile", "sand");
    const siteKey = SITE_SPRITE_KEYS[sim.getSiteIndex()] || "site-construction";
    setButtonIcon(siteBtn, siteKey, siteKey);
  }

  function loadSavedFound() {
    foundSet = new Set();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach(k => foundSet.add(k));
      }
    } catch (e) {}
  }

  function saveFound() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...foundSet])); } catch (e) {}
  }

  function speak(text, key, force) {
    const now = performance.now();
    if (!force && (Game.isTalking() || now - lastVoiceAt < 1800)) return;
    lastVoiceAt = now;
    Game.say(text, null, key);
  }

  function showBanner(text, iconKey) {
    if (!bannerEl) return;
    let iconHtml = "";
    if (iconKey && SPRITE_NAMES.includes(iconKey)) {
      iconHtml = `<img src="images/excavator/${iconKey}.webp" alt="">`;
    } else if (iconKey && SVG_ICONS[iconKey]) {
      iconHtml = SVG_ICONS[iconKey];
    }
    bannerEl.innerHTML = `${iconHtml}<span>${text}</span>`;
    bannerEl.dataset.label = text;
    bannerEl.classList.add("ex-show");
    later(() => {
      if (bannerEl && bannerEl.dataset.label === text) bannerEl.classList.remove("ex-show");
    }, 2100);
  }

  /* ---------- Procedural Web Audio Synth ---------- */
  function initAudio() {
    if (snd || !alive) return;
    let ac;
    try { ac = Game.audio(); } catch (e) { return; }
    if (!ac) return;

    const master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);

    const engOsc = ac.createOscillator();
    engOsc.type = "sawtooth";
    engOsc.frequency.value = 54;
    const engSub = ac.createOscillator();
    engSub.type = "triangle";
    engSub.frequency.value = 27;
    const engFilt = ac.createBiquadFilter();
    engFilt.type = "lowpass";
    engFilt.frequency.value = 145;
    const engGain = ac.createGain();
    engGain.gain.value = 0.04;
    engOsc.connect(engFilt);
    engSub.connect(engFilt);
    engFilt.connect(engGain);
    engGain.connect(master);
    engOsc.start();
    engSub.start();

    const bufLen = ac.sampleRate * 2;
    const noiseBuf = ac.createBuffer(1, bufLen, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const hydSrc = ac.createBufferSource();
    hydSrc.buffer = noiseBuf;
    hydSrc.loop = true;
    const hydFilt = ac.createBiquadFilter();
    hydFilt.type = "bandpass";
    hydFilt.frequency.value = 820;
    hydFilt.Q.value = 2.6;
    const hydGain = ac.createGain();
    hydGain.gain.value = 0;
    hydSrc.connect(hydFilt);
    hydFilt.connect(hydGain);
    hydGain.connect(master);
    hydSrc.start();

    const sandSrc = ac.createBufferSource();
    sandSrc.buffer = noiseBuf;
    sandSrc.loop = true;
    const sandFilt = ac.createBiquadFilter();
    sandFilt.type = "bandpass";
    sandFilt.frequency.value = 1700;
    sandFilt.Q.value = 1.1;
    const sandGain = ac.createGain();
    sandGain.gain.value = 0;
    sandSrc.connect(sandFilt);
    sandFilt.connect(sandGain);
    sandGain.connect(master);
    sandSrc.start();

    snd = { ac, master, engOsc, engSub, engFilt, engGain, hydSrc, hydFilt, hydGain, sandSrc, sandFilt, sandGain, noiseBuf };
  }

  function stopAudio() {
    if (!snd) return;
    const s = snd;
    snd = null;
    try { s.engGain.gain.setTargetAtTime(0, s.ac.currentTime, 0.02); } catch (e) {}
    try { s.engOsc.stop(); } catch (e) {}
    try { s.engSub.stop(); } catch (e) {}
    try { s.hydSrc.stop(); } catch (e) {}
    try { s.sandSrc.stop(); } catch (e) {}
    try { s.master.disconnect(); } catch (e) {}
  }

  function updateAudio(dt) {
    if (!snd || !sim) return;
    const t = snd.ac.currentTime;
    const exc = sim.exc;
    const stats = sim.getStats();
    const duck = Game.isTalking() ? 0.35 : 1;

    const driveEffort = Math.abs(exc.vx) / 38;
    const hydEffort = Math.min(1, exc.hydraulicSpeed / 3.2);
    const loadEffort = exc.loadMass * 0.45 + exc.digResistance * 0.55;
    const rpm = Math.min(1.4, driveEffort * 0.75 + hydEffort * 0.55 + loadEffort * 0.35);

    const freq = 52 + rpm * 46;
    snd.engOsc.frequency.setTargetAtTime(freq, t, 0.08);
    snd.engSub.frequency.setTargetAtTime(freq * 0.5, t, 0.08);
    snd.engFilt.frequency.setTargetAtTime(135 + rpm * 150, t, 0.08);
    snd.engGain.gain.setTargetAtTime((0.035 + rpm * 0.065) * duck, t, 0.08);

    const hVol = Math.min(0.11, (hydEffort * 0.08 + (sim.truck.tipping ? 0.07 : 0))) * duck;
    snd.hydGain.gain.setTargetAtTime(hVol, t, 0.06);
    snd.hydFilt.frequency.setTargetAtTime(680 + hydEffort * 520, t, 0.08);

    const sandActivity = Math.min(1, exc.scrapeIntensity * 0.75 + stats.activeParticles / 180 + stats.fallingGrains / 260);
    snd.sandGain.gain.setTargetAtTime(sandActivity * 0.14 * duck, t, 0.06);
    snd.sandFilt.frequency.setTargetAtTime(1250 + (exc.scrapeIntensity > 0.2 ? -350 : 650) + sandActivity * 400, t, 0.08);

    if (sim.truck.tipping && sim.truck.tipPhase === "raising") {
      tipBeepTimer -= dt;
      if (tipBeepTimer <= 0) {
        tipBeepTimer = 0.42;
        playTipBeep();
      }
    } else {
      tipBeepTimer = 0;
    }

    if (splashCooldown > 0) splashCooldown -= dt;
    if (stats.waterSplash > 2 && splashCooldown <= 0) {
      splashCooldown = 0.18;
      playSplash();
    }
  }

  function playClunk(strength) {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const v = Math.min(1, Math.max(0.2, strength || 0.6));
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(155 + v * 45, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    g.gain.setValueAtTime(0.24 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g); g.connect(snd.master);
    osc.start(t); osc.stop(t + 0.16);
  }

  function playSplash() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = snd.noiseBuf;
    const filt = ac.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(900, t);
    filt.frequency.exponentialRampToValueAtTime(2400, t + 0.12);
    filt.Q.value = 3;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filt); filt.connect(g); g.connect(snd.master);
    src.start(t, Math.random(), 0.16);
  }

  function playHorn() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    [330, 415].forEach(f => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sawtooth";
      const filt = ac.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 1100;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.setValueAtTime(0.11, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(filt); filt.connect(g); g.connect(snd.master);
      o.start(t); o.stop(t + 0.36);
    });
  }

  function playTipBeep() {
    if (!snd) return;
    const ac = snd.ac, t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(980, t);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g); g.connect(snd.master);
    o.start(t); o.stop(t + 0.14);
  }

  /* ---------- Camera & Full-Width Mapping ---------- */
  function resizeCanvas() {
    if (!canvas) return;
    vw = window.innerWidth || 1180;
    vh = window.innerHeight || 820;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    updateCamera(1);
  }

  function updateCamera(snap) {
    if (!sim) return;
    const aspect = vw / Math.max(1, vh);
    if (aspect >= 1.15) {
      // Landscape (iPad, 16:9 & wide desktop):
      // Fill 100% of page width up to ~2.1:1 aspect ratio (162 world units covers sky+excavator+full pit);
      // on extreme ultrawides (>2.1:1), cap vertical zoom and let extended ground fill both sides.
      const sx = vw / sim.W;
      const sy = vh / 162;
      viewScale = Math.min(sx, sy);
      camX = (sim.W - vw / viewScale) * 0.5;
      camY = sim.H - vh / viewScale;
    } else {
      // Portrait (phone): chunky zoom (~182 world units wide) with smooth horizontal tracking
      const desiredVisibleW = 182;
      viewScale = Math.max(vw / desiredVisibleW, vh / (sim.H + 74));
      const visW = vw / viewScale;
      const focusX = sim.exc.dragging
        ? sim.exc.x * 0.38 + sim.exc.targetX * 0.62
        : sim.exc.x * 0.55 + sim.exc.tipX * 0.45;
      const targetCamX = Math.max(0, Math.min(sim.W - visW, focusX - visW * 0.48));
      camX = snap ? targetCamX : camX + (targetCamX - camX) * 0.1;
      camY = sim.H - vh / viewScale;
    }
  }

  function screenToWorld(clientX, clientY) {
    return {
      x: camX + clientX / viewScale,
      y: camY + clientY / viewScale
    };
  }

  function worldToScreen(wx, wy) {
    return {
      x: (wx - camX) * viewScale,
      y: (wy - camY) * viewScale
    };
  }

  /* ---------- Discovery Shelf UI ---------- */
  function rebuildShelf() {
    if (!shelfEl || !sim) return;
    const site = sim.getSite();
    shelfEl.innerHTML = site.treasures.map(t => {
      const has = foundSet.has(t.type);
      return `<span class="ex-slot ${has ? "ex-found" : "ex-missing"}" data-type="${t.type}" title="${t.name}"><img src="images/excavator/${t.type}.webp" alt="" draggable="false"></span>`;
    }).join("");
    refreshTopIcons();
  }

  /* ---------- Canvas Rendering ---------- */
  function drawSkyAndBackdrop(c, site) {
    const visW = vw / viewScale;
    const worldLeft = Math.min(-40, camX - 24);
    const worldRight = Math.max(sim.W + 40, camX + visW + 24);

    // Sky gradient filling entire viewport
    const grad = c.createLinearGradient(0, 0, 0, vh * 0.68);
    grad.addColorStop(0, site.skyTop);
    grad.addColorStop(1, site.skyBot);
    c.fillStyle = grad;
    c.fillRect(0, 0, vw, vh);

    // Warm playful sun
    const sunX = vw * 0.22;
    const sunY = vh * 0.15;
    const sunR = Math.min(vw, vh) * 0.052;
    c.save();
    c.fillStyle = "rgba(255, 226, 120, 0.28)";
    c.beginPath(); c.arc(sunX, sunY, sunR * 1.65, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffe066";
    c.beginPath(); c.arc(sunX, sunY, sunR, 0, Math.PI * 2); c.fill();
    c.restore();

    // Drifting fluffy clouds
    c.fillStyle = "rgba(255,255,255,0.84)";
    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      const cx = ((cl.x + animTime * cl.spd) % (vw + 220)) - 110;
      const cy = cl.y * vh;
      const s = cl.s * Math.min(vw, vh) * 0.0012;
      c.beginPath();
      c.arc(cx, cy, 22 * s, 0, Math.PI * 2);
      c.arc(cx + 20 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
      c.arc(cx + 44 * s, cy, 20 * s, 0, Math.PI * 2);
      c.fill();
    }

    // World-space hills, themed distant scenery & seamless full-width ground extensions
    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    // Far hills extending across full viewport width
    c.fillStyle = site.hillFar;
    c.beginPath();
    c.moveTo(worldLeft, sim.SURFACE_Y + 35);
    for (let x = worldLeft; x <= worldRight; x += 18) {
      const hy = sim.SURFACE_Y - 14 - Math.sin(x * 0.02 + 0.5) * 14 - Math.cos(x * 0.042) * 6;
      c.lineTo(x, hy);
    }
    c.lineTo(worldRight, sim.SURFACE_Y + 40);
    c.closePath();
    c.fill();

    // Clean, cohesive themed backdrop details (no awkward stick crane!)
    if (site.id === "construction") {
      // Soft distant park trees along the rolling hill
      [[30, -14, 7], [46, -12, 5.5], [140, -18, 6.5], [154, -16, 5]].forEach(([tx, ty, tr]) => {
        c.fillStyle = "#8a6240";
        c.fillRect(tx - 1, sim.SURFACE_Y + ty, 2, 14);
        c.fillStyle = "#76b865";
        c.beginPath(); c.arc(tx, sim.SURFACE_Y + ty - 2, tr, 0, Math.PI * 2); c.fill();
      });
    } else if (site.id === "beach") {
      // Full-width calm turquoise horizon sea + crisp sailboat
      c.fillStyle = "rgba(66, 174, 224, 0.52)";
      c.fillRect(worldLeft, sim.SURFACE_Y - 15, worldRight - worldLeft, 24);
      c.fillStyle = "#fffdf7";
      c.beginPath();
      c.moveTo(138, sim.SURFACE_Y - 15); c.lineTo(138, sim.SURFACE_Y - 30); c.lineTo(150, sim.SURFACE_Y - 16);
      c.closePath(); c.fill();
      c.fillStyle = "#ef4444";
      c.beginPath();
      c.moveTo(134, sim.SURFACE_Y - 15); c.lineTo(152, sim.SURFACE_Y - 15); c.lineTo(148, sim.SURFACE_Y - 12); c.lineTo(137, sim.SURFACE_Y - 12);
      c.closePath(); c.fill();
    } else {
      // Warm desert mesa silhouettes
      c.fillStyle = "rgba(182, 124, 86, 0.45)";
      c.beginPath();
      c.moveTo(130, sim.SURFACE_Y - 10); c.lineTo(156, sim.SURFACE_Y - 46);
      c.lineTo(176, sim.SURFACE_Y - 46); c.lineTo(206, sim.SURFACE_Y - 10);
      c.closePath(); c.fill();
    }

    // Near hills extending across full viewport width
    c.fillStyle = site.hillNear;
    c.beginPath();
    c.moveTo(worldLeft, sim.SURFACE_Y + 35);
    for (let x = worldLeft; x <= worldRight; x += 16) {
      const hy = sim.SURFACE_Y - 4 - Math.sin(x * 0.032 + 2.1) * 7;
      c.lineTo(x, hy);
    }
    c.lineTo(worldRight, sim.SURFACE_Y + 40);
    c.closePath();
    c.fill();

    // Seamless full-width extensions beyond 0..sim.W for ultrawide desktop monitors!
    if (worldLeft < 2) {
      const extW = 2 - worldLeft;
      // Topsoil / sand strip
      c.fillStyle = site.id === "construction" ? "#6cb24e" : "#eec672";
      c.fillRect(worldLeft, sim.SURFACE_Y, extW + 1, 3);
      c.fillStyle = site.id === "construction" ? "#94613a" : "#e2b562";
      c.fillRect(worldLeft, sim.SURFACE_Y + 3, extW + 1, 5);
      // Matching solid bedrock/concrete apron below
      c.fillStyle = "#69707d";
      c.fillRect(worldLeft, sim.SURFACE_Y + 6, extW + 1, sim.H - sim.SURFACE_Y + 30);
    }
    if (worldRight > sim.W - 2) {
      const extX = sim.W - 2;
      const extW = worldRight - extX;
      c.fillStyle = "#8a94a4";
      c.fillRect(extX, sim.SURFACE_Y - 1, extW, 5);
      c.fillStyle = "#69707d";
      c.fillRect(extX, sim.SURFACE_Y + 4, extW, sim.H - sim.SURFACE_Y + 30);
    }

    // Right dump truck concrete apron & hazard curb
    c.fillStyle = "#8a94a4";
    c.fillRect(sim.TRUCK_LEDGE_X, sim.SURFACE_Y - 1, sim.W - sim.TRUCK_LEDGE_X + 2, 5);
    c.fillStyle = "#f4b942";
    c.fillRect(sim.TRUCK_LEDGE_X, sim.SURFACE_Y - 1, 14, 3);
    c.fillStyle = "#2b303a";
    for (let sx = sim.TRUCK_LEDGE_X + 1; sx < sim.TRUCK_LEDGE_X + 13; sx += 4) c.fillRect(sx, sim.SURFACE_Y - 1, 2, 3);

    // Steel dump chute off right side of truck bed
    c.fillStyle = "#6c7685";
    c.beginPath();
    c.moveTo(sim.truck.x + 18, sim.SURFACE_Y - 12);
    c.lineTo(sim.W + 10, sim.SURFACE_Y - 1);
    c.lineTo(sim.W + 10, sim.SURFACE_Y + 5);
    c.lineTo(sim.truck.x + 18, sim.SURFACE_Y - 6);
    c.closePath();
    c.fill();

    // Underground pit back-wall clipped strictly to the initial surface contour
    c.save();
    c.beginPath();
    c.moveTo(0, sim.initialSurfY[0]);
    for (let x = 2; x < sim.W; x += 2) {
      c.lineTo(x, sim.initialSurfY[x]);
    }
    c.lineTo(sim.W, sim.initialSurfY[sim.W - 1]);
    c.lineTo(sim.W, sim.H + 20);
    c.lineTo(0, sim.H + 20);
    c.closePath();
    c.clip();
    c.fillStyle = "#5c4332";
    c.fillRect(0, sim.SURFACE_Y - 14, sim.W, sim.H - sim.SURFACE_Y + 34);
    c.fillStyle = "rgba(42, 28, 18, 0.25)";
    c.fillRect(0, sim.SURFACE_Y + 26, sim.W, 24);
    c.fillRect(0, sim.SURFACE_Y + 64, sim.W, 26);
    c.restore();

    c.restore();
  }

  function drawSandAndParticles(c) {
    sim.renderSandToBuffer(sandBuf32);
    sandCtx.putImageData(sandImg, 0, 0);

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    c.imageSmoothingEnabled = false;
    c.drawImage(sandCanvas, 0, 0);
    c.imageSmoothingEnabled = true;

    const P = sim.particles;
    for (let i = 0; i < P.max; i++) {
      if (!P.active[i]) continue;
      const rgb = sim.MAT_RGB[P.mat[i]] || [230, 190, 110];
      const d = (P.shade[i] - 128) * 0.22;
      const r = Math.max(0, Math.min(255, (rgb[0] + d) | 0));
      const g = Math.max(0, Math.min(255, (rgb[1] + d) | 0));
      const b = Math.max(0, Math.min(255, (rgb[2] + d) | 0));
      c.fillStyle = P.mat[i] === sim.MAT.WATER ? `rgba(${r},${g},${b},0.85)` : `rgb(${r},${g},${b})`;
      const sz = P.mat[i] === sim.MAT.GRAVEL ? 1.7 : 1.35;
      c.fillRect(P.x[i] - sz * 0.5, P.y[i] - sz * 0.5, sz, sz);
    }

    c.restore();
  }

  function drawBoulderShape(c, b) {
    c.fillStyle = "#848b96";
    c.strokeStyle = "#3f4652";
    c.lineWidth = 0.95;
    c.beginPath();
    for (let i = 0; i < b.verts.length; i++) {
      const v = b.verts[i];
      const vx = Math.cos(v.a) * v.d;
      const vy = Math.sin(v.a) * v.d;
      if (i === 0) c.moveTo(vx, vy);
      else c.lineTo(vx, vy);
    }
    c.closePath();
    c.fill();
    c.stroke();
    // Bottom-right shadow facet + top-left warm highlight for rich 3D stone depth
    c.fillStyle = "rgba(40,46,56,0.22)";
    c.beginPath();
    c.arc(b.r * 0.18, b.r * 0.22, b.r * 0.55, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.26)";
    c.beginPath();
    c.ellipse(-b.r * 0.22, -b.r * 0.28, b.r * 0.34, b.r * 0.22, -0.4, 0, Math.PI * 2);
    c.fill();
  }

  function drawBody(c, b) {
    if (b.x < -20 || b.x > sim.W + 20) return;

    if (b.buried) {
      if (b.kind === "treasure") {
        c.save();
        c.translate(b.x, b.y);
        c.globalAlpha = 0.26 + Math.sin(animTime * 3.5 + b.id) * 0.13;
        c.fillStyle = "#ffe680";
        c.beginPath();
        c.arc(0, 0, b.r * 0.52, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (b.kind === "boulder") {
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.angle);
        c.globalAlpha = 0.36;
        drawBoulderShape(c, b);
        c.restore();
      }
      return;
    }

    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.angle);

    if (b.kind === "boulder") {
      drawBoulderShape(c, b);
    } else {
      // Soft golden halo behind uncovered treasure
      c.fillStyle = "rgba(255, 232, 120, 0.36)";
      c.beginPath(); c.arc(0, 0, b.r * 1.38, 0, Math.PI * 2); c.fill();

      const spr = sprites[b.type];
      if (spr) {
        const wobble = (b.type === "mole" && !reducedMotion) ? Math.sin(b.waveTimer * 8) * 0.08 : 0;
        if (wobble) c.rotate(wobble);
        const sz = b.r * 2.55;
        c.drawImage(spr, -sz * 0.5, -sz * 0.5, sz, sz);
      } else {
        c.fillStyle = "#ffd43b";
        c.beginPath(); c.arc(0, 0, b.r, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }

  function drawPiston(c, x1, y1, x2, y2, thickness, fixedBarrel) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const barrelLen = fixedBarrel ? Math.min(fixedBarrel, len * 0.84) : len * 0.54;
    c.save();
    c.translate(x1, y1);
    c.rotate(ang);
    // Chrome telescoping inner rod
    c.fillStyle = "#e2e8f0";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 0.65;
    c.fillRect(0, -thickness * 0.28, len, thickness * 0.56);
    c.strokeRect(0, -thickness * 0.28, len, thickness * 0.56);
    // Fixed-length dark steel hydraulic barrel
    c.fillStyle = "#334155";
    c.fillRect(0, -thickness * 0.54, barrelLen, thickness * 1.08);
    c.strokeRect(0, -thickness * 0.54, barrelLen, thickness * 1.08);
    // Yellow seal collar at mouth of barrel
    c.fillStyle = "#f59e0b";
    c.fillRect(Math.max(0, barrelLen - 1.6), -thickness * 0.58, 1.8, thickness * 1.16);
    // Steel clevis end-pins at both anchor points
    c.fillStyle = "#475569";
    c.beginPath(); c.arc(0, 0, thickness * 0.52, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(len, 0, thickness * 0.42, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }

  // Draw a realistic spoked steel sprocket / idler wheel (NO eye-like pupil dot!)
  function drawSpokedSprocket(c, cx, cy, r, rot) {
    c.save();
    c.translate(cx, cy);
    // Steel rim
    c.fillStyle = "#94a3b8";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 0.85;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
    // Recessed dark drum
    c.fillStyle = "#334155";
    c.beginPath(); c.arc(0, 0, r * 0.72, 0, Math.PI * 2); c.fill();
    // 6 rotating mechanical spokes
    c.rotate(rot);
    c.strokeStyle = "#cbd5e1";
    c.lineWidth = 0.85;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      c.beginPath();
      c.moveTo(Math.cos(a) * -r * 0.7, Math.sin(a) * -r * 0.7);
      c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      c.stroke();
    }
    // Center steel axle cap with tiny bolt ring
    c.fillStyle = "#64748b";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 0.6;
    c.beginPath(); c.arc(0, 0, r * 0.34, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }

  // Draw a chunky lug-nut truck wheel (NO eye-like pupil dot!)
  function drawTruckWheel(c, cx, cy, r) {
    c.save();
    c.translate(cx, cy);
    // Outer chunky rubber tire
    c.fillStyle = "#1f2937";
    c.strokeStyle = "#111827";
    c.lineWidth = 0.9;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
    // Subtle sidewall groove
    c.strokeStyle = "#374151";
    c.lineWidth = 0.7;
    c.beginPath(); c.arc(0, 0, r * 0.8, 0, Math.PI * 2); c.stroke();
    // Steel wheel rim
    c.fillStyle = "#cbd5e1";
    c.strokeStyle = "#334155";
    c.lineWidth = 0.7;
    c.beginPath(); c.arc(0, 0, r * 0.56, 0, Math.PI * 2); c.fill(); c.stroke();
    // 5 lug nuts in a ring
    c.fillStyle = "#334155";
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      c.beginPath();
      c.arc(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, 0.65, 0, Math.PI * 2);
      c.fill();
    }
    // Raised steel center axle cap
    c.fillStyle = "#94a3b8";
    c.beginPath(); c.arc(0, 0, r * 0.19, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawExcavator(c) {
    const exc = sim.exc;
    const vx = reducedMotion ? 0 : exc.vibeX;
    const vy = reducedMotion ? 0 : exc.vibeY;

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX + vx, -camY + vy);

    // 1. Articulated hydraulic arm + snugly anchored telescoping pistons
    const px = exc.pivotX, py = exc.pivotY;
    const ex = exc.elbowX, ey = exc.elbowY;
    const wx = exc.wristX, wy = exc.wristY;
    const boomAng = Math.atan2(ey - py, ex - px);
    const stickAng = Math.atan2(wy - ey, wx - ex);

    // Boom hydraulic cylinder: bolted to yellow chassis front nose -> underside steel edge of boom
    const cp = Math.cos(exc.pitch), sp = Math.sin(exc.pitch);
    const cylBaseX = exc.x + 13.5 * cp - (-11.2) * sp;
    const cylBaseY = exc.y + exc.suspY + 13.5 * sp + (-11.2) * cp;
    const midBoomX = px + Math.cos(boomAng) * exc.L1 * 0.44 - Math.sin(boomAng) * 3.0;
    const midBoomY = py + Math.sin(boomAng) * exc.L1 * 0.44 + Math.cos(boomAng) * 3.0;
    drawPiston(c, cylBaseX, cylBaseY, midBoomX, midBoomY, 2.5, 14);

    // Stick hydraulic cylinder: bolted to boom top lug -> inside stick rear steel tail
    const bTopX = px + Math.cos(boomAng) * exc.L1 * 0.44 + Math.sin(boomAng) * 4.4;
    const bTopY = py + Math.sin(boomAng) * exc.L1 * 0.44 - Math.cos(boomAng) * 4.4;
    const sTopX = ex - Math.cos(stickAng) * 4.2;
    const sTopY = ey - Math.sin(stickAng) * 4.2;
    drawPiston(c, bTopX, bTopY, sTopX, sTopY, 2.2, 15);

    // Boom beam
    c.save();
    c.translate(px, py);
    c.rotate(boomAng);
    c.fillStyle = "#f4b41a";
    c.strokeStyle = "#925e04";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-2, -4.4);
    c.lineTo(exc.L1 * 0.55, -5.0);
    c.lineTo(exc.L1 + 2, -3.2);
    c.lineTo(exc.L1 + 2, 3.2);
    c.lineTo(-2, 4.4);
    c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = "#2b303a";
    c.fillRect(8, -1.3, exc.L1 * 0.45, 2.6);
    c.restore();

    // Stick beam
    c.save();
    c.translate(ex, ey);
    c.rotate(stickAng);
    c.fillStyle = "#f8c537";
    c.strokeStyle = "#925e04";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-5.5, -3.4);
    c.lineTo(exc.L2 + 1, -2.2);
    c.lineTo(exc.L2 + 1, 2.2);
    c.lineTo(-5.5, 3.4);
    c.closePath();
    c.fill(); c.stroke();
    c.restore();

    // Bucket cylinder: tucked snugly along the front steel spine of the stick -> bucket top steel ear
    const bCylX = ex + Math.cos(stickAng) * exc.L2 * 0.28 + Math.sin(stickAng) * 2.7;
    const bCylY = ey + Math.sin(stickAng) * exc.L2 * 0.28 - Math.cos(stickAng) * 2.7;
    const cbk = Math.cos(exc.bucketAngle), sbk = Math.sin(exc.bucketAngle);
    const bLinkX = wx + (0.6) * cbk - (-2.3) * sbk;
    const bLinkY = wy + (0.6) * sbk + (-2.3) * cbk;
    drawPiston(c, bCylX, bCylY, bLinkX, bLinkY, 1.85, 16);

    // Joint pins
    [[px, py, 3.0], [ex, ey, 2.8], [wx, wy, 2.4]].forEach(([jx, jy, jr]) => {
      c.fillStyle = "#334155";
      c.beginPath(); c.arc(jx, jy, jr, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#cbd5e1";
      c.beginPath(); c.arc(jx, jy, jr * 0.48, 0, Math.PI * 2); c.fill();
    });

    // 2. Bucket + live sloshing sand heap
    c.save();
    c.translate(wx, wy);
    c.rotate(exc.bucketAngle);

    if (exc.grains.length > 0) {
      const fillFrac = Math.min(1, exc.grains.length / exc.maxGrains);
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      const step = Math.max(1, Math.floor(exc.grains.length / 18));
      for (let i = 0; i < exc.grains.length; i += step) {
        const rgb = sim.MAT_RGB[exc.grains[i].mat] || [230, 190, 110];
        sr += rgb[0]; sg += rgb[1]; sb += rgb[2]; cnt++;
      }
      c.fillStyle = `rgb(${(sr / cnt) | 0},${(sg / cnt) | 0},${(sb / cnt) | 0})`;
      c.beginPath();
      c.ellipse(5.5, 4.2 - fillFrac * 2.2, 6.2 + fillFrac * 2.2, 3.0 + fillFrac * 3.8, 0.15, 0, Math.PI * 2);
      c.fill();
      const dotCount = Math.min(26, Math.ceil(exc.grains.length / 5));
      for (let i = 0; i < dotCount; i++) {
        const g = exc.grains[(i * 5) % exc.grains.length];
        const rgb = sim.MAT_RGB[g.mat] || [220, 180, 100];
        const d = (g.shade - 128) * 0.25;
        c.fillStyle = `rgb(${Math.max(0, Math.min(255, (rgb[0] + d) | 0))},${Math.max(0, Math.min(255, (rgb[1] + d) | 0))},${Math.max(0, Math.min(255, (rgb[2] + d) | 0))})`;
        const a = (i * 2.399);
        const rr = Math.sqrt((i + 1) / dotCount) * (4.5 + fillFrac * 2.5);
        c.fillRect(5.5 + Math.cos(a) * rr, 3.8 - fillFrac * 2 + Math.sin(a) * rr * 0.65, 1.3, 1.3);
      }
    }

    c.fillStyle = "#475569";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-3.5, -2.5);
    c.quadraticCurveTo(-5.5, 8.5, 4.5, 10.5);
    c.lineTo(13.5, 7.5);
    c.lineTo(12.2, 4.8);
    c.lineTo(4.2, 6.8);
    c.quadraticCurveTo(-1.0, 5.5, 1.5, -1.5);
    c.closePath();
    c.fill(); c.stroke();

    c.fillStyle = "#f59e0b";
    for (let t = 0; t < 3; t++) {
      c.beginPath();
      c.moveTo(12.5 - t * 0.6, 5.0 + t * 1.1);
      c.lineTo(16.0 - t * 0.5, 5.8 + t * 1.1);
      c.lineTo(12.5 - t * 0.6, 6.7 + t * 1.1);
      c.closePath();
      c.fill();
    }
    c.restore();

    // 3. Excavator Tracks (realistic steel undercarriage + spoked sprockets, NO eyes!) & Cab
    c.save();
    c.translate(exc.x, exc.y + exc.suspY);
    c.rotate(exc.pitch);

    // Outer rubber track belt
    c.fillStyle = "#262b33";
    c.strokeStyle = "#111827";
    c.lineWidth = 1.1;
    c.beginPath();
    c.roundRect(-21, -9.5, 42, 11.2, 5.6);
    c.fill(); c.stroke();

    // Moving rubber cleats around track belt
    c.fillStyle = "#475569";
    const ph = ((exc.trackPhase % 4) + 4) % 4;
    for (let tx = -17 + ph; tx <= 17; tx += 4) {
      c.fillRect(tx - 0.8, 1.0, 1.8, 1.4);
      c.fillRect(tx - 0.8, -10.2, 1.8, 1.3);
    }

    // Recessed inner track channel
    c.fillStyle = "#1e293b";
    c.beginPath();
    c.roundRect(-18.5, -7.8, 37, 7.8, 3.9);
    c.fill();

    // Front & rear spoked steel drive sprockets
    drawSpokedSprocket(c, -14.2, -3.9, 3.9, exc.trackPhase * 0.55);
    drawSpokedSprocket(c, 14.2, -3.9, 3.9, exc.trackPhase * 0.55);

    // Heavy horizontal steel track frame beam connecting axles
    c.fillStyle = "#475569";
    c.strokeStyle = "#1e293b";
    c.lineWidth = 0.8;
    c.beginPath();
    c.roundRect(-10.5, -6.2, 21, 4.4, 1.2);
    c.fill(); c.stroke();
    // Subtle bevel & bolts on beam
    c.fillStyle = "#64748b";
    c.fillRect(-9.2, -5.5, 18.4, 1.1);
    // 4 small dark-steel lower track rollers tucked underneath
    [-7.5, -2.5, 2.5, 7.5].forEach(rx => {
      c.fillStyle = "#64748b";
      c.strokeStyle = "#111827";
      c.lineWidth = 0.6;
      c.beginPath(); c.arc(rx, -1.1, 1.4, 0, Math.PI * 2); c.fill(); c.stroke();
    });

    // Turret swivel collar
    c.fillStyle = "#334155";
    c.fillRect(-10, -12.5, 20, 3.5);

    // Exhaust stack
    c.fillStyle = "#334155";
    c.fillRect(-17.5, -26.5, 2.8, 10);
    c.fillRect(-19, -27.5, 4.5, 1.8);

    // Main yellow counterweight body & engine hood
    c.fillStyle = "#f7c22e";
    c.strokeStyle = "#925e04";
    c.lineWidth = 1.1;
    c.beginPath();
    c.roundRect(-21, -22.5, 34, 11.5, [6, 4, 2, 3]);
    c.fill(); c.stroke();

    // Rear engine vent & hazard counterweight bumper
    c.fillStyle = "#262b33";
    c.beginPath(); c.roundRect(-21, -18.5, 6, 7.5, [3, 0, 0, 3]); c.fill();
    c.fillStyle = "#f7c22e";
    c.fillRect(-20, -17, 4, 1.4);
    c.fillRect(-20, -14, 4, 1.4);

    // Cab greenhouse
    c.fillStyle = "#f7c22e";
    c.beginPath();
    c.moveTo(-10, -21.5);
    c.lineTo(-8, -34.5);
    c.lineTo(8, -34.5);
    c.lineTo(13, -21.5);
    c.closePath();
    c.fill(); c.stroke();

    // Cab window
    c.fillStyle = "#cfefff";
    c.strokeStyle = "#334155";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-7, -23);
    c.lineTo(-5.8, -32.2);
    c.lineTo(6.4, -32.2);
    c.lineTo(10.5, -23);
    c.closePath();
    c.fill(); c.stroke();

    // Friendly hard-hat driver inside cab
    c.fillStyle = "#ffdbb5";
    c.beginPath(); c.arc(1.5, -26.2, 3.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ff6b35";
    c.beginPath(); c.arc(1.5, -27.2, 3.4, Math.PI, 0); c.fill();
    c.fillRect(-2.4, -27.6, 8.4, 1.3);
    c.fillStyle = "#1e293b";
    c.beginPath(); c.arc(3.0, -25.9, 0.75, 0, Math.PI * 2); c.fill();

    // Roof warning beacon
    c.fillStyle = (Math.floor(animTime * 4) % 2 === 0 && (Math.abs(exc.vx) > 2 || exc.dragging)) ? "#ff922b" : "#d97706";
    c.beginPath(); c.arc(0, -35.8, 1.9, 0, Math.PI * 2); c.fill();

    c.restore();

    if (exc.dragging) {
      c.save();
      c.strokeStyle = "rgba(255, 253, 247, 0.72)";
      c.lineWidth = 1.2;
      c.setLineDash([3, 3]);
      c.beginPath();
      c.arc(exc.targetX, exc.targetY, 7.5, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    c.restore();
  }

  function drawDumpTruck(c) {
    const tr = sim.truck;
    const baseY = tr.y + tr.suspY;
    const pivX = tr.x + tr.bedPivotOx;
    const pivY = baseY + tr.bedPivotOy;

    const bg = tr.bedGrid, bs = tr.bedShade;
    for (let i = 0; i < bg.length; i++) {
      const m = bg[i];
      truckBuf32[i] = m === 0 ? 0 : sim.COLOR_LUT[m][bs[i]];
    }
    truckCtx.putImageData(truckImg, 0, 0);

    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    // 1. Hydraulic tipper piston under the bed
    const bedAng = tr.tipAngle + tr.tilt;
    const cb = Math.cos(bedAng), sb = Math.sin(bedAng);
    const bedAttachX = pivX + (-20) * cb - (-2) * sb;
    const bedAttachY = pivY + (-20) * sb + (-2) * cb;
    drawPiston(c, tr.x - 10, baseY - 8, bedAttachX, bedAttachY, 2.5, 13);

    // 2. Articulated tipper bed
    c.save();
    c.translate(pivX, pivY);
    c.rotate(bedAng);

    c.fillStyle = "#991b1b";
    c.fillRect(-tr.bedW + 4, -tr.bedH, tr.bedW, tr.bedH);

    c.imageSmoothingEnabled = false;
    c.drawImage(truckCanvas, -tr.bedW + 4, -tr.bedH);
    c.imageSmoothingEnabled = true;

    c.fillStyle = "#e63946";
    c.strokeStyle = "#991b1b";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-tr.bedW + 2, -tr.bedH - 1);
    c.lineTo(-tr.bedW - 2, -tr.bedH - 4);
    c.lineTo(-tr.bedW - 2, -tr.bedH + 1);
    c.lineTo(-tr.bedW + 4, 2);
    c.lineTo(4, 2);
    c.lineTo(4, -5);
    c.lineTo(-tr.bedW + 4, -5);
    c.closePath();
    c.fill(); c.stroke();

    c.fillStyle = "rgba(230, 57, 70, 0.85)";
    c.fillRect(-tr.bedW + 4, -8.5, tr.bedW, 10);
    c.strokeStyle = "#b91c1c";
    c.lineWidth = 1.0;
    c.strokeRect(-tr.bedW + 4, -tr.bedH, tr.bedW, tr.bedH + 1.5);
    for (let rx = -tr.bedW + 12; rx < 2; rx += 9) {
      c.beginPath(); c.moveTo(rx, -8.5); c.lineTo(rx, 1.5); c.stroke();
    }

    // Swinging tailgate
    c.save();
    c.translate(4, -tr.bedH + 2);
    c.rotate(-tr.gateAngle);
    c.fillStyle = "#c1121f";
    c.strokeStyle = "#780000";
    c.fillRect(-1.5, 0, 3, tr.bedH - 2);
    c.strokeRect(-1.5, 0, 3, tr.bedH - 2);
    c.restore();

    c.restore();

    // 3. Truck chassis & left-facing cab
    c.save();
    c.translate(tr.x, baseY);
    c.rotate(tr.tilt);

    c.fillStyle = "#334155";
    c.fillRect(-48, -11, 64, 5.5);

    // Load gauge LED bar
    c.fillStyle = "#1e293b";
    c.fillRect(-20, -10, 28, 3.2);
    const loadW = Math.round(tr.loadRatio * 26);
    c.fillStyle = tr.loadRatio >= 0.85 ? "#22c55e" : (tr.loadRatio >= 0.45 ? "#facc15" : "#38bdf8");
    c.fillRect(-19, -9.4, loadW, 2.0);

    // Cab body
    c.fillStyle = "#e63946";
    c.strokeStyle = "#991b1b";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-24, -10);
    c.lineTo(-24, -30);
    c.lineTo(-39, -30);
    c.lineTo(-43, -21);
    c.lineTo(-49, -19);
    c.lineTo(-49, -10);
    c.closePath();
    c.fill(); c.stroke();

    // Cab windshield + subtle reflection (clean look, no awkward lone eye!)
    c.fillStyle = "#cfefff";
    c.strokeStyle = "#334155";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-27, -21.5);
    c.lineTo(-27, -28);
    c.lineTo(-37.5, -28);
    c.lineTo(-40.5, -21.5);
    c.closePath();
    c.fill(); c.stroke();

    // Friendly truck driver silhouette in cab
    c.fillStyle = "#ffdbb5";
    c.beginPath(); c.arc(-33, -24.2, 2.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#2563eb";
    c.beginPath(); c.arc(-33, -25.1, 2.6, Math.PI, 0); c.fill();
    c.fillRect(-36.2, -25.4, 5.8, 1.0);
    c.fillStyle = "#1e293b";
    c.beginPath(); c.arc(-34.2, -24.0, 0.65, 0, Math.PI * 2); c.fill();

    // Headlight & bumper
    c.fillStyle = "#fde047";
    c.fillRect(-49.5, -15, 2.2, 3);
    c.fillStyle = "#cbd5e1";
    c.fillRect(-50.5, -11.5, 4, 3);

    // Roof beacon
    const beaconOn = (tr.tipping || tr.loadRatio >= 0.85) && Math.floor(animTime * 6) % 2 === 0;
    c.fillStyle = beaconOn ? "#fbbf24" : "#b45309";
    c.beginPath(); c.arc(-31, -31.5, 2.1, 0, Math.PI * 2); c.fill();
    if (beaconOn) {
      c.fillStyle = "rgba(251, 191, 36, 0.35)";
      c.beginPath(); c.arc(-31, -31.5, 5.5, 0, Math.PI * 2); c.fill();
    }

    // Floating tip prompt arrow when truck is ready
    if (tr.loadRatio >= 0.65 && !tr.tipping) {
      const bob = reducedMotion ? 0 : Math.sin(animTime * 5) * 2.5;
      c.fillStyle = "rgba(255, 253, 247, 0.92)";
      c.beginPath(); c.arc(-4, -44 + bob, 7.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#e63946";
      c.beginPath();
      c.moveTo(-4, -48.5 + bob); c.lineTo(0.5, -42 + bob); c.lineTo(-2, -42 + bob);
      c.lineTo(-2, -39.5 + bob); c.lineTo(-6, -39.5 + bob); c.lineTo(-6, -42 + bob); c.lineTo(-8.5, -42 + bob);
      c.closePath(); c.fill();
    }

    c.restore();

    // 4. Chunky lug-nut rubber tires (NO eye look!)
    [-38, -14, 4].forEach(wx => {
      drawTruckWheel(c, tr.x + wx, tr.y - 5.5, 6.2);
    });

    c.restore();
  }

  function drawRaincloudAndPuffs(c) {
    c.save();
    c.scale(viewScale, viewScale);
    c.translate(-camX, -camY);

    for (let i = 0; i < sim.puffs.length; i++) {
      const p = sim.puffs[i];
      c.globalAlpha = Math.max(0, p.life / p.maxLife);
      c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;

    const rain = sim.getRain();
    if (rain.active) {
      const rx = rain.x;
      const ry = 18;
      if (sprites.raincloud) {
        c.drawImage(sprites.raincloud, rx - 20, ry - 15, 40, 32);
      } else {
        c.fillStyle = "#64a8d9";
        c.beginPath();
        c.arc(rx - 14, ry, 9, 0, Math.PI * 2);
        c.arc(rx, ry - 4, 12, 0, Math.PI * 2);
        c.arc(rx + 14, ry, 9, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  function render() {
    if (!ctx || !sim) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawSkyAndBackdrop(ctx, sim.getSite());
    drawSandAndParticles(ctx);

    ctx.save();
    ctx.scale(viewScale, viewScale);
    ctx.translate(-camX, -camY);
    const bodies = sim.getBodies();
    for (let i = 0; i < bodies.length; i++) {
      drawBody(ctx, bodies[i]);
    }
    ctx.restore();

    drawDumpTruck(ctx);
    drawExcavator(ctx);
    drawRaincloudAndPuffs(ctx);

    ctx.restore();

    if (truckBtn) {
      truckBtn.classList.toggle("ex-ready", sim.truck.loadRatio >= 0.65 && !sim.truck.tipping);
    }
    if (rainBtn) {
      rainBtn.classList.toggle("ex-on", sim.getRain().active);
    }
  }

  /* ---------- Main Loop ---------- */
  function loop(ts) {
    if (!alive) return;
    if (!lastFrameTs) lastFrameTs = ts;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    animTime += rawDt;

    const left = driveLeftHeld || keysHeld.left;
    const right = driveRightHeld || keysHeld.right;
    sim.exc.driveInput = (right ? 1 : 0) - (left ? 1 : 0);
    sim.exc.dumpHeld = (dumpBtn && dumpBtn.classList.contains("ex-pressed")) || keysHeld.dump;

    const FIXED = 1 / 60;
    accumDt = Math.min(accumDt + rawDt, FIXED * 3);
    while (accumDt >= FIXED) {
      sim.step(FIXED);
      accumDt -= FIXED;
    }

    updateCamera(false);
    updateAudio(rawDt);
    render();

    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Input Handlers ---------- */
  function onCanvasPointerDown(e) {
    if (!alive || !sim) return;
    initAudio();
    if (dragPointerId !== null) return;
    dragPointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

    const w = screenToWorld(e.clientX, e.clientY);
    const hit = sim.tapWorld(w.x, w.y);
    if (hit.hit === "truck") {
      playHorn();
      dragPointerId = null;
      return;
    }
    if (hit.hit === "treasure") {
      dragPointerId = null;
      return;
    }

    sim.exc.dragging = true;
    sim.exc.targetX = w.x;
    sim.exc.targetY = w.y;
  }

  function onCanvasPointerMove(e) {
    if (!alive || !sim || e.pointerId !== dragPointerId) return;
    const w = screenToWorld(e.clientX, e.clientY);
    sim.exc.targetX = w.x;
    sim.exc.targetY = w.y;
  }

  function onCanvasPointerUp(e) {
    if (e.pointerId !== dragPointerId) return;
    dragPointerId = null;
    if (sim) sim.exc.dragging = false;
  }

  function bindHoldButton(btn, onChange) {
    let activePid = null;
    const down = e => {
      e.preventDefault();
      initAudio();
      activePid = e.pointerId;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      btn.classList.add("ex-pressed");
      onChange(true);
    };
    const up = e => {
      if (activePid !== null && e.pointerId !== activePid) return;
      activePid = null;
      btn.classList.remove("ex-pressed");
      onChange(false);
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("lostpointercapture", up);
  }

  function onKeyDown(e) {
    if (!alive || !sim) return;
    initAudio();
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { keysHeld.left = true; leftBtn && leftBtn.classList.add("ex-pressed"); }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { keysHeld.right = true; rightBtn && rightBtn.classList.add("ex-pressed"); }
    if (e.key === " " || e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      keysHeld.dump = true; dumpBtn && dumpBtn.classList.add("ex-pressed");
    }
    if (e.key === "Enter") {
      if (sim.triggerTruckTip()) playHorn();
    }
  }

  function onKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { keysHeld.left = false; leftBtn && leftBtn.classList.remove("ex-pressed"); }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { keysHeld.right = false; rightBtn && rightBtn.classList.remove("ex-pressed"); }
    if (e.key === " " || e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      keysHeld.dump = false; dumpBtn && dumpBtn.classList.remove("ex-pressed");
    }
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
      dragPointerId = null;
      driveLeftHeld = false;
      driveRightHeld = false;
      keysHeld = { left: false, right: false, dump: false };
      lastFrameTs = 0;
      accumDt = 0;
      animTime = 0;
      lastVoiceAt = 0;
      reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      loadSavedFound();

      clouds = [
        { x: 90,  y: 0.12, s: 1.0, spd: 8 },
        { x: 480, y: 0.18, s: 0.8, spd: 6 },
        { x: 920, y: 0.11, s: 1.15, spd: 9.5 }
      ];

      sim = window.ExcavatorSim.create({
        onClunk(str) { playClunk(str); },
        onBigScoop() {
          speak("Sikke en stor skovlfuld!", Math.random() < 0.5 ? "exc-big-scoop" : "exc-heavy", false);
        },
        onTruckFull() {
          Game.sfx.right();
          showBanner("Lastbilen er fuld!", null);
          speak("Lastbilen er fuld! Tryk for at tippe!", "exc-truck-full", true);
        },
        onTruckTip(hadBigLoad) {
          if (hadBigLoad) {
            Game.sfx.fanfare();
            const sp = worldToScreen(sim.truck.x, sim.truck.y - 26);
            Game.burst(sp.x, sp.y, ["✨", "⭐", "🎉"]);
            const pIdx = Math.floor(Math.random() * 5);
            speak("Sådan! Læsset bliver tippet!", ["exc-truck-tip", "praise-" + pIdx], true);
          } else {
            Game.sfx.click();
          }
        },
        onTreasureFound(b) {
          foundSet.add(b.type);
          saveFound();
          rebuildShelf();
          Game.sfx.fanfare();
          const sp = worldToScreen(b.x, b.y);
          Game.burst(sp.x, sp.y, ["✨", "⭐", "🎉"]);
          showBanner(`${b.name}!`, b.type);
          const fallback = {
            duck: "Se! En gummiand i sandet!",
            coin: "Wauw! En skinnende guldmønt!",
            mole: "Hej muldvarp! Du gravede helt ned til den!",
            gear: "Et gyldent tandhjul!",
            chest: "Hurra! En rigtig skattekiste!",
            shell: "En flot kæmpe musling!",
            starfish: "Se en søstjerne i sandet!",
            bottle: "En hemmelig flaskepost!",
            skull: "Wauw! Et stort dinosaurkranium!",
            ammonite: "Et gammelt fossil!",
            egg: "Se! Et hemmeligt dino-æg!",
            amber: "En glimtende ravsten!"
          }[b.type] || "Wauw! Du fandt en skat!";
          speak(fallback, b.voiceKey, true);
        },
        onTreasureTap(b) {
          Game.sfx.pop();
          const sp = worldToScreen(b.x, b.y);
          Game.burst(sp.x, sp.y, ["✨", "⭐"]);
          speak(b.name + "!", b.voiceKey, false);
        },
        onSiteChange(site) {
          rebuildShelf();
          showBanner(site.name, SITE_SPRITE_KEYS[sim.getSiteIndex()]);
          const fallback = {
            construction: "Ny byggeplads!",
            beach: "Tid til at grave på stranden!",
            dino: "Dinosaur-udgravning! Find fossilerne!"
          }[site.id] || site.name;
          speak(fallback, site.voiceKey, true);
        }
      });

      sandCanvas = document.createElement("canvas");
      sandCanvas.width = sim.W;
      sandCanvas.height = sim.H;
      sandCtx = sandCanvas.getContext("2d");
      sandImg = sandCtx.createImageData(sim.W, sim.H);
      sandBuf32 = new Uint32Array(sandImg.data.buffer);

      truckCanvas = document.createElement("canvas");
      truckCanvas.width = sim.BED_W;
      truckCanvas.height = sim.BED_H;
      truckCtx = truckCanvas.getContext("2d");
      truckImg = truckCtx.createImageData(sim.BED_W, sim.BED_H);
      truckBuf32 = new Uint32Array(truckImg.data.buffer);

      root.innerHTML = `
        <div class="ex-wrap">
          <canvas class="ex-cv"></canvas>
          <div class="ex-top">
            <div class="ex-shelf" aria-label="Fundne skatte"></div>
            <button class="ex-tbtn ex-rain" aria-label="Regnsky"></button>
            <button class="ex-tbtn ex-sand" aria-label="Mere sand"></button>
            <button class="ex-tbtn ex-site" aria-label="Skift byggeplads"></button>
          </div>
          <div class="ex-banner" aria-live="polite"></div>
          <div class="ex-hud">
            <div class="ex-drive">
              <button class="ex-btn ex-left" aria-label="Kør til venstre">${SVG_ICONS.left}</button>
              <button class="ex-btn ex-right" aria-label="Kør til højre">${SVG_ICONS.right}</button>
            </div>
            <div class="ex-actions">
              <button class="ex-btn ex-btn-dump" aria-label="Tip skovlen">${SVG_ICONS.dump}</button>
              <button class="ex-btn ex-btn-truck" aria-label="Tip lastbilen">${SVG_ICONS.truck}</button>
            </div>
          </div>
        </div>
      `;

      canvas = root.querySelector(".ex-cv");
      ctx = canvas.getContext("2d");
      shelfEl = root.querySelector(".ex-shelf");
      rainBtn = root.querySelector(".ex-rain");
      sandBtn = root.querySelector(".ex-sand");
      siteBtn = root.querySelector(".ex-site");
      leftBtn = root.querySelector(".ex-left");
      rightBtn = root.querySelector(".ex-right");
      dumpBtn = root.querySelector(".ex-btn-dump");
      truckBtn = root.querySelector(".ex-btn-truck");
      bannerEl = root.querySelector(".ex-banner");

      if (Game.deep === "beach") sim.buildSite(1, false);
      else if (Game.deep === "dino") sim.buildSite(2, false);

      rebuildShelf();
      refreshTopIcons();
      resizeCanvas();

      canvas.addEventListener("pointerdown", onCanvasPointerDown);
      canvas.addEventListener("pointermove", onCanvasPointerMove);
      canvas.addEventListener("pointerup", onCanvasPointerUp);
      canvas.addEventListener("pointercancel", onCanvasPointerUp);

      bindHoldButton(leftBtn, v => { driveLeftHeld = v; });
      bindHoldButton(rightBtn, v => { driveRightHeld = v; });
      bindHoldButton(dumpBtn, v => { if (v) Game.sfx.click(); });

      truckBtn.addEventListener("click", () => {
        initAudio();
        if (sim.triggerTruckTip()) playHorn();
      });

      rainBtn.addEventListener("click", () => {
        initAudio();
        const on = sim.toggleRain();
        Game.sfx.pop();
        if (on) speak("Så kommer der regn i sandkassen!", "exc-rain", false);
      });

      sandBtn.addEventListener("click", () => {
        initAudio();
        sim.dropFreshSand();
        Game.sfx.pop();
        speak("Her kommer mere sand!", "exc-more-sand", false);
      });

      siteBtn.addEventListener("click", () => {
        initAudio();
        Game.sfx.click();
        sim.buildSite(sim.getSiteIndex() + 1, true);
      });

      window.addEventListener("resize", resizeCanvas);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      later(() => speak("Klar til at grave? Træk i skovlen!", "exc-intro", true), 450);

      rafId = requestAnimationFrame(loop);
    },

    stop() {
      alive = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      timers.forEach(clearTimeout);
      timers = [];
      stopAudio();
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (canvas) {
        canvas.removeEventListener("pointerdown", onCanvasPointerDown);
        canvas.removeEventListener("pointermove", onCanvasPointerMove);
        canvas.removeEventListener("pointerup", onCanvasPointerUp);
        canvas.removeEventListener("pointercancel", onCanvasPointerUp);
      }
      sim = null;
      canvas = null; ctx = null;
      sandCanvas = null; sandCtx = null; sandImg = null; sandBuf32 = null;
      truckCanvas = null; truckCtx = null; truckImg = null; truckBuf32 = null;
      shelfEl = null; siteBtn = null; rainBtn = null; sandBtn = null;
      truckBtn = null; dumpBtn = null; leftBtn = null; rightBtn = null; bannerEl = null;
      dragPointerId = null;
    }
  });
})();
