// Shared utilities for all games: voice (speech), sound effects, confetti.
// Each game registers itself with Game.register({id, name, icon, color, start(root), stop()}).
(function () {
  const $ = id => document.getElementById(id);
  const loadedScripts = {};
  const loadScript = src => {
    if (!loadedScripts[src]) {
      loadedScripts[src] = new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = () => res();
        s.onerror = () => { s.remove(); delete loadedScripts[src]; rej(new Error("Could not load " + src)); };
        document.head.appendChild(s);
      });
    }
    return loadedScripts[src];
  };
  const hooks = { start: [], stop: [] };
  const Game = {
    games: [],
    catalog(list) {
      list.forEach(m => {
        const files = m.files || ["games/" + m.id + ".js"];
        const existing = this.games.find(x => x.id === m.id);
        if (existing) Object.assign(existing, m, { files });
        else this.games.push(Object.assign({}, m, { files }));
      });
    },
    register(g) {
      const existing = this.games.find(x => x.id === g.id);
      if (existing) { Object.assign(existing, g, { _loaded: true }); }
      else { this.games.push(Object.assign({}, g, { _loaded: true })); }
    },
    load(g) {
      const game = typeof g === "string" ? this.games.find(x => x.id === g) : g;
      if (!game) return Promise.reject(new Error("Unknown game"));
      if (game._loaded && typeof game.start === "function") return Promise.resolve(game);
      const ver = window.LK_VERSION ? "?v=" + encodeURIComponent(window.LK_VERSION) : "";
      const files = game.files || ["games/" + game.id + ".js"];
      return files.reduce((p, src) => p.then(() => loadScript(ver && !src.includes("?") ? src + ver : src)), Promise.resolve()).then(() => {
        if (typeof game.start !== "function") throw new Error("Game did not register itself: " + game.id);
        return game;
      });
    },
    onGame(ev, fn) { if (hooks[ev]) hooks[ev].push(fn); },
    _emit(ev, g) { (hooks[ev] || []).forEach(fn => { try { fn(g); } catch (e) {} }); }
  };

  /* ---------- Voice ---------- */
  let voice = null, saved = null, current = null;
  try { saved = localStorage.getItem("lk-voice"); } catch (e) {}
  const rank = x => { const s = x.voiceURI + " " + x.name;
    return /premium|natural/i.test(s) ? 3 : /espeak/i.test(s) ? -1 : /enhanced|forbedret/i.test(s) ? 2 : /compact|kompakt/i.test(s) ? 0 : 1; };
  const label = x => x.name + (/premium/i.test(x.voiceURI) ? " (Premium)" : /enhanced/i.test(x.voiceURI) ? " (Forbedret)" : /compact/i.test(x.voiceURI) ? " (Kompakt)" : "");
  function danishVoices() {
    if (!("speechSynthesis" in window)) return [];
    return speechSynthesis.getVoices().filter(x => /^da/i.test(x.lang)).sort((a, b) => rank(b) - rank(a));
  }
  function pickVoice() {
    const v = danishVoices(); if (!v.length) return v;
    voice = v.find(x => x.voiceURI === saved) || v[0];
    return v;
  }
  function setVoice(uri) { saved = uri; try { localStorage.setItem("lk-voice", uri); } catch (e) {} pickVoice(); }
  if ("speechSynthesis" in window) {
    pickVoice();
    speechSynthesis.addEventListener("voiceschanged", () => { pickVoice(); Game.onVoices && Game.onVoices(); });
    [300, 1000, 2500].forEach(t => setTimeout(() => { pickVoice(); Game.onVoices && Game.onVoices(); }, t));
  }

  // say(text, done, keys): speaks and calls done() only when speech is COMPLETELY finished.
  // Online voices (e.g. Edge "Natural") are slow to start, so we wait for onend and only use
  // a safety timer that checks whether speech is still active.
  //
  // If keys are given (e.g. ["is-mouse", "find-cat"]), plays pre-recorded files in audio/<key>.mp3
  // one after another. If any file is missing, falls back to the browser's Danish TTS using text.
  let token = 0, talking = false, src = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  function ctx() { actx = actx || new AC(); if (actx.state === "suspended") actx.resume(); return actx; }
  // Browsers start AudioContext suspended until a user gesture. If a game opens directly (deep link),
  // or the child only touches a canvas, ctx() might not be called during the tap. Wake on every gesture.
  const wakeAudio = () => { if (AC) { try { ctx(); } catch (e) {} } };
  ["pointerdown", "touchend", "keydown"].forEach(t => addEventListener(t, wakeAudio, { capture: true, passive: true }));
  const clips = {};
  // Audio packs: published artifacts may cap file count, so sounds can be bundled per prefix
  // (audio/pack-<prefix>.json with {key: base64-mp3}). Only used when window.AUDIO_PACKS is set;
  // otherwise fetches audio/<key>.mp3 directly (locally and in the repo).
  const packs = {};
  function getPack(key) {
    const p = key.split("-")[0];
    if (!(p in packs)) packs[p] = fetch("audio/pack-" + p + ".json").then(r => r.ok ? r.json() : null).catch(() => null);
    return packs[p];
  }
  function fromBase64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function fetchAudio(key) {
    const file = () => fetch("audio/" + key + ".mp3").then(r => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); });
    if (!window.AUDIO_PACKS) return file();
    return getPack(key).then(pk => pk && pk[key] ? fromBase64(pk[key]) : file());
  }
  function load(key) {
    if (!clips[key]) {
      clips[key] = fetchAudio(key)
        .then(b => new Promise((res, rej) => ctx().decodeAudioData(b, res, rej)));
      clips[key].catch(() => { delete clips[key]; });
    }
    return clips[key];
  }
  function preload(keys) { keys.forEach(k => load(k).catch(() => {})); }
  function stopSrc() { if (src) { try { src.onended = null; src.stop(); } catch (e) {} src = null; } }

  function say(text, done, keys) {
    const my = ++token;
    stopSrc();
    let finished = false; talking = true;
    duckMusic(true);
    const fin = () => { if (finished || my !== token) return; finished = true; talking = false; duckMusic(false); done && done(); };
    if (keys && AC) {
      try { speechSynthesis.cancel(); } catch (e) {}
      Promise.all([].concat(keys).map(load)).then(bufs => {
        if (my !== token) return;
        const c = ctx(); let i = 0;
        const total = bufs.reduce((s, b) => s + b.duration, 0);
        setTimeout(fin, total * 1000 + 2500); // safety timeout if audio fails to start
        const next = () => {
          if (my !== token) return;
          if (i >= bufs.length) return fin();
          const s = c.createBufferSource(); s.buffer = bufs[i++]; s.connect(c.destination);
          s.onended = () => { if (src === s) src = null; next(); };
          src = s; s.start();
        };
        next();
      }, () => { if (my === token) tts(text, fin, my); });
      return;
    }
    tts(text, fin, my);
  }

  function tts(text, fin, my) {
    if (!("speechSynthesis" in window)) { setTimeout(fin, 900); return; }
    try {
      if (!voice) pickVoice();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "da-DK"; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1;
      u.onend = fin; u.onerror = fin;
      current = u; // keep a reference so the browser doesn't drop onend
      speechSynthesis.speak(u);
    } catch (e) { setTimeout(fin, 900); return; }
    const started = Date.now();
    const check = () => {
      if (!talking || my !== token) return;
      const busy = speechSynthesis.speaking || speechSynthesis.pending;
      if (!busy && Date.now() - started > 1500) return fin();
      if (Date.now() - started > 15000) return fin();
      setTimeout(check, 300);
    };
    setTimeout(check, 1500);
  }
  function stopTalking() { token++; talking = false; duckMusic(false); stopSrc(); try { speechSynthesis.cancel(); } catch (e) {} }
  const isTalking = () => talking;
  // Animals with a real recorded animal sound in audio/animal-<animal>.mp3 (free CC0 recordings, see audio/ANIMAL-SOUNDS.md).
  // For these, yes-<animal> says "Ja! Hør, hvad koen siger!" followed by the real animal recording.
  // The same list lives in audio-tools/build_audio.py (ANIMAL_SOUNDS) — keep both in sync.
  const ANIMAL_SOUNDS = new Set(["cow", "cat", "dog", "pig", "duck", "sheep", "horse", "lion", "frog", "owl",
    "hen", "mouse", "elephant", "monkey", "fish", "bee", "snake"]);
  const yesAnimal = k => ANIMAL_SOUNDS.has(k) ? ["yes-" + k, "animal-" + k] : ["yes-" + k];
  // Normalize a string into an ASCII filename-safe key
  const key = s => s.toLowerCase().replace(/å/g, "aa").replace(/ø/g, "oe").replace(/æ/g, "ae");

  /* ---------- Sound effects ---------- */
  let actx = null;
  function tone(freqs, dur = .12, type = "sine") {
    try {
      ctx();
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * dur;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + dur * 1.6);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur * 1.8);
      });
    } catch (e) {}
  }
  const sfx = {
    right: () => tone([523, 659, 784, 1047]),
    wrong: () => tone([220, 180], .15, "triangle"),
    pop: () => tone([900 + Math.random() * 400, 300], .06, "square"),
    fanfare: () => tone([523, 659, 784, 659, 784, 1047], .14),
    click: () => tone([440, 660], .1),
  };

  /* ---------- Confetti ---------- */
  function burst(x, y, chars = "⭐✨🌟⭐✨🌟⭐✨") {
    [...chars].forEach((s, i, arr) => {
      const d = document.createElement("div"); d.className = "confetti"; d.textContent = s;
      const ang = i / arr.length * Math.PI * 2;
      d.style.left = x - 17 + "px"; d.style.top = y - 17 + "px";
      d.style.setProperty("--dx", Math.cos(ang) * 160 + "px");
      d.style.setProperty("--dy", Math.sin(ang) * 160 + "px");
      d.style.setProperty("--r", (Math.random() * 360 | 0) + "deg");
      document.body.appendChild(d); setTimeout(() => d.remove(), 1100);
    });
  }
  function burstAt(el, chars) { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, chars); }

  // Inject CSS from a game (kept inside the game's own file)
  function css(id, text) { if ($(id)) return; const s = document.createElement("style"); s.id = id; s.textContent = text; document.head.appendChild(s); }

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- 3D ----------
     three.js lives in vendor/ and is only loaded when a game requests it (Game.three().then(T => ...)). */
  let threeP = null;
  function three() {
    if (!threeP) {
      threeP = import(new URL("vendor/three-0.170.0.module.min.js", document.baseURI).href);
      threeP.catch(() => { threeP = null; });
    }
    return threeP;
  }

  /* ---------- Background music (Web Audio so volume and ducking work on iPad Safari) ---------- */
  const musicBufs = {};
  let mSrc = null, mGain = null, mVol = .26, mScale = 1, mTok = 0, mUrl = null, mMuted = false;
  try {
    mMuted = localStorage.getItem("lk-music") === "0";
    const sv = parseFloat(localStorage.getItem("lk-music-vol"));
    if (Number.isFinite(sv)) mScale = Math.max(0, Math.min(1, sv));
    if (mScale <= 0) mMuted = true;
  } catch (e) {}
  function musicTarget(on = talking) {
    if (mMuted || mScale <= 0) return .0001;
    const eff = mVol * mScale;
    return on ? eff * .26 : eff;
  }
  function duckMusic(on) {
    if (!mGain || !actx) return;
    try { mGain.gain.setTargetAtTime(musicTarget(on), actx.currentTime, .15); } catch (e) {}
  }
  function stopMusic() {
    mTok++; mUrl = null;
    if (mSrc) { try { mSrc.stop(); } catch (e) {} mSrc = null; }
    if (mGain) { try { mGain.disconnect(); } catch (e) {} mGain = null; }
  }
  function playMusic(url, vol = .26) {
    if (!AC) return;
    stopMusic();
    mUrl = url; mVol = vol;
    const my = mTok;
    if (!musicBufs[url]) {
      musicBufs[url] = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
        .then(b => new Promise((res, rej) => ctx().decodeAudioData(b, res, rej)));
      musicBufs[url].catch(() => { delete musicBufs[url]; });
    }
    musicBufs[url].then(buf => {
      if (my !== mTok) return;
      const c = ctx(), s = c.createBufferSource(), g = c.createGain();
      s.buffer = buf; s.loop = true;
      g.gain.setValueAtTime(.0001, c.currentTime);
      g.gain.setTargetAtTime(musicTarget(), c.currentTime, .35);
      s.connect(g).connect(c.destination);
      s.start();
      mSrc = s; mGain = g;
    }).catch(() => {});
  }
  function setMusicVolume(v) {
    const val = Math.max(0, Math.min(1, Number(v) || 0));
    mScale = val;
    mMuted = val <= 0.001;
    try {
      localStorage.setItem("lk-music", mMuted ? "0" : "1");
      localStorage.setItem("lk-music-vol", String(val));
    } catch (e) {}
    duckMusic(talking);
    return val;
  }
  function toggleMusic() {
    mMuted = !mMuted;
    if (!mMuted && mScale <= 0) mScale = 1;
    try {
      localStorage.setItem("lk-music", mMuted ? "0" : "1");
      localStorage.setItem("lk-music-vol", String(mMuted ? 0 : mScale));
    } catch (e) {}
    duckMusic(talking);
    return !mMuted;
  }
  const music = { play: playMusic, stop: stopMusic, toggle: toggleMusic, setVolume: setMusicVolume, getVolume: () => mMuted ? 0 : mScale, isMuted: () => mMuted };

  Object.assign(Game, { three, say, stopTalking, isTalking, preload, key, yesAnimal, audio: ctx, tone, sfx, music, burst, burstAt, css, shuffle, danishVoices, label, setVoice, getVoice: () => voice });
  window.Game = Game;
})();
