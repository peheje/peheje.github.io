// Game: Pottery Wheel (Drejeskiven) — a lump of clay spins on a potter's wheel (real 3D with three.js).
// 1) Shape: touch the clay. Your finger pushes clay in or pulls it out; clay conserves volume,
//    so a narrow pot grows tall and a wide one becomes short. Press the center of the top to make a hole;
//    drag your finger outward inside the hole to open the pot into a bowl. Press from above to flatten.
// 2) Glaze: choose a color (the first color dips the whole pot), and touch the pot while it spins
//    to paint stripes (move your finger up and down for waves).
// 3) The kiln lowers over the pot, glows, and lifts again: now the glaze shines.
// 3b) Optional: if the pot has a hole, add flowers (narrow opening) or fruit (wide bowl). ✅ skips.
// 4) The pot is placed on the shelf (saved in localStorage "lk-pots", max 8). Tap a pot to inspect/spin it.
// No right or wrong answers: every shape is a pot.
(function () {
  const COLORS = [
    ["red", "#e5483f", "rød"], ["orange", "#f4962c", "orange"], ["yellow", "#f5cd34", "gul"], ["green", "#4caf50", "grøn"],
    ["blue", "#3b7dd8", "blå"], ["purple", "#8e5ccc", "lilla"], ["pink", "#f290bb", "lyserød"],
    ["white", "#f1eadb", "hvid"], ["black", "#2f2b2b", "sort"],
    null, // new row: muted "grown-up" glaze colors
    ["gray", "#8d9199", "grå"], ["brown", "#8a5233", "brun"], ["turquoise", "#3aa79e", "turkis"], ["navy", "#26407a", "mørkeblå"],
    ["moss-green", "#76885a", "mosgrøn"], ["mustard", "#c99a2e", "sennepsgul"], ["burgundy", "#7a2633", "vinrød"], ["dusty-rose", "#c58c8a", "gammelrosa"]
  ];
  const K = 40;            // points in the pot's outer profile (bottom to top)
  const KI = 22;           // points along the hole's inner wall
  const SEG = 72;          // radial segments
  const WALL = .14;        // wall thickness
  const MAXR = 1.38, MINR = .26;
  const MINH = .5, MAXH = 3.3;
  const TEX = 512;
  const STORAGE_KEY = "lk-pots", MAX_SAVED = 8;
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  Game.css("css-pottery-wheel", `
    .pw{position:absolute;inset:0;overflow:hidden;
      background:radial-gradient(130% 90% at 50% 0%,#fff3df 0%,#f7dfc0 55%,#e9c49c 100%)}
    .pw-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
    .pw-wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(60px,14vh,140px);
      animation:pw-spin 1.6s linear infinite}
    @keyframes pw-spin{to{transform:rotate(360deg)}}
    .pw button{position:absolute;border-radius:50%;background:var(--card);box-shadow:0 6px 0 rgba(31,58,95,.25);
      display:flex;align-items:center;justify-content:center;line-height:1;transition:transform .15s,opacity .3s;
      padding:0;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif}
    .pw-img{display:block;width:1em;height:1em;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .pw button:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .pw button[hidden]{display:none}
    .pw-next{right:max(18px,env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));
      width:clamp(76px,13vh,120px);aspect-ratio:1;font-size:clamp(40px,7vh,66px)}
    .pw-more{left:max(18px,env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));
      width:clamp(76px,13vh,120px);aspect-ratio:1}
    .pw-more i{width:62%;height:52%;border-radius:50% 50% 46% 46%;pointer-events:none;
      background:radial-gradient(circle at 35% 30%,#ecb48c 0%,#c98760 45%,#9a5a38 100%);box-shadow:0 4px 0 rgba(90,45,25,.3)}
    .pw-next.show,.pw-more.show{animation:pw-hop 1.4s ease-in-out infinite}
    @keyframes pw-hop{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
    .pw-shelf-btn{top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      width:clamp(60px,9vh,84px);aspect-ratio:1;font-size:clamp(30px,5vh,46px)}
    .pw-colors{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));
      display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,1.6vw,18px);pointer-events:none;
      padding:0 calc(clamp(76px,13vh,120px) + 30px)}
    .pw-colors[hidden],.pw-decor[hidden]{display:none}
    .pw-decor{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));
      display:flex;justify-content:center;gap:clamp(12px,2.4vw,26px);pointer-events:none;
      padding:0 calc(clamp(76px,13vh,120px) + 30px)}
    .pw-decor button{position:relative;pointer-events:auto;width:clamp(72px,12vh,104px);aspect-ratio:1;
      font-size:clamp(40px,7vh,62px);border:5px solid #fff}
    .pw-decor button.selected{transform:translateY(-12px) scale(1.12)}
    .pw-colors button{position:relative;pointer-events:auto;width:clamp(60px,10vh,90px);aspect-ratio:1;
      border:6px solid #fff;box-shadow:0 6px 0 rgba(31,58,95,.25),inset 0 -8px 0 rgba(0,0,0,.15)}
    .pw-colors button.selected{transform:translateY(-12px) scale(1.12)}
    .pw-break{flex-basis:100%;height:0}
    @media (max-aspect-ratio:1/1){
      .pw-colors{padding:0 16px calc(clamp(76px,13vh,120px) + 14px);max-width:440px;margin:0 auto}
      .pw-colors button{width:clamp(60px,15vw,84px)}
      .pw-break{display:none}
      .pw-decor{padding:0 16px calc(clamp(76px,13vh,120px) + 14px)}
    }
    @media (prefers-reduced-motion:reduce){.pw-next.show,.pw-more.show{animation:none}.pw-wait{animation:none}}
  `);

  let T, root, alive, timers, raf, cv, renderer, scene, camera, ray, ndc;
  let floor, wheelGrp, head, pot, potMat, clayTex, kiln, kilnWindow, kilnLight, shelfGrp, envTex;
  let phase, r, H, V, hole, angle, omega, clayCanvas, rawCanvas, firedCanvas, rawTex, firedTex;
  let down = false, mode = null, modeD = 0, lastD = 0, saidOpen = false, lastUV = null, color = null, flood = null, painted = 0;
  let shapeTime = 0, lastTouched = 0, saidHole = false, saidPaint = false, lastTime = 0;
  let camPos, camTarget, camPosGoal, camTargetGoal, kilnAnim = null, shelfPots = [], dances = [];
  let inspected = null, spinDrag = null, veil = null, saidSpin = false; // pot inspected close-up from the shelf
  let fingers = new Map(), camGrip = null, camTilt = 0, camZoom = 1; // camera: two fingers / right-click / wheel
  let snd = null, V0 = 1, blob = null, merge = null, saidMore = false, saidHint = false;
  let decorGrp = null, decorAnim = null, chosenDecor = null, decorSeed = 1; // flowers/fruit in pot on wheel
  const MAXV = 2.2; // max lumps of clay (measured in starting lumps)
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="pw-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
  const bindImgFallback = el => {
    if (!el) return;
    el.querySelectorAll("img[data-fb]").forEach(im => {
      const fallback = () => {
        if (!im.parentNode) return;
        im.onerror = null;
        im.replaceWith(document.createTextNode(im.dataset.fb || ""));
      };
      im.onerror = fallback;
      if (im.complete && im.naturalWidth === 0) fallback();
    });
  };
  const setIcon = (el, icon, cls = "") => {
    if (!el) return;
    el.innerHTML = imgTag(icon.src, icon.fb, cls);
    bindImgFallback(el);
  };

  /* ---------- Saved pots ---------- */
  function loadSaved() { try { const a = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function savePot(k) {
    const a = loadSaved(); a.push(k);
    while (a.length > MAX_SAVED) a.shift();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(a)); } catch (e) {
      try { a.shift(); localStorage.setItem(STORAGE_KEY, JSON.stringify(a)); } catch (e2) {}
    }
  }

  /* ---------- Pot shape ---------- */
  const baseR = k => { const t = k / (K - 1); return 1.05 * Math.sqrt(Math.max(.03, 1 - Math.pow(t, 2.6) * .93)); };
  function resetShape() {
    r = []; for (let k = 0; k < K; k++) r.push(baseR(k));
    H = 1.25; hole = 0; V = V0 = H * meanR2(r);
  }

  /* ---------- More clay ---------- */
  // A new lump drops onto the pot and melts into it: more clay is added and thin spots thicken again,
  // so a tall skinny stick can become a lump again.
  function addMoreClay() {
    if (phase !== "wheel" || blob || merge) return;
    Game.sfx.click();
    blob = new T.Mesh(new T.SphereGeometry(.5, 32, 20), potMat);
    blob.scale.set(1, .8, 1); blob.castShadow = true;
    blob.userData.v = 0; blob.position.set(0, H + 5, 0);
    wheelGrp.add(blob);
  }
  function removeBlob() {
    if (blob) { wheelGrp.remove(blob); blob.geometry.dispose(); blob = null; }
    merge = null;
  }
  function stepBlob(dt) {
    if (blob && !merge) {
      blob.userData.v += dt * 22;
      blob.position.y -= blob.userData.v * dt;
      if (blob.position.y <= H + .25) {
        blob.position.y = H + .25;
        Game.sfx.pop(); Game.tone([150, 110], .12, "triangle");
        Game.say("Mere ler!", null, "pot-more");
        const target = r.map((x, k) => Math.max(x, x * .3 + baseR(k) * .7));
        merge = { t: 0, target, V: Math.min(V0 * MAXV, V + V0 * .4), hole: hole * .3 };
        shapeTime = Math.max(shapeTime, .01);
      }
    }
    if (merge) {
      merge.t = Math.min(1, merge.t + dt / .5);
      const f = Math.min(1, dt * 10);
      for (let j = 0; j < K; j++) r[j] += (merge.target[j] - r[j]) * f;
      V += (merge.V - V) * f; hole += (merge.hole - hole) * f;
      H = Math.max(MINH, Math.min(MAXH, V / meanR2(r)));
      rebuildGeometry();
      blob.scale.setScalar(Math.max(.01, 1 - merge.t)); blob.position.y = H + .25 * (1 - merge.t);
      if (merge.t >= 1) {
        for (let j = 0; j < K; j++) r[j] = merge.target[j];
        V = merge.V; hole = merge.hole; H = Math.max(MINH, Math.min(MAXH, V / meanR2(r)));
        rebuildGeometry(); removeBlob(); lastTouched = performance.now();
      }
    }
  }
  function meanR2(rr) { let s = 0; for (let k = 0; k < K; k++) s += rr[k] * rr[k] * ((k === 0 || k === K - 1) ? .5 : 1); return s / (K - 1); }
  function radiusAt(rr, hh, y) {
    const f = Math.max(0, Math.min(K - 1, y / hh * (K - 1))), i = Math.min(K - 2, Math.floor(f)), t = f - i;
    return rr[i] * (1 - t) + rr[i + 1] * t;
  }
  // Profile points: bottom center -> outer wall up -> rim -> inner wall down -> hole bottom. Always same count
  // so texture v-coordinates stay fixed.
  function buildProfile(rr, hh, ho) {
    const P = [new T.Vector2(0, 0)];
    for (let k = 0; k < K; k++) P.push(new T.Vector2(rr[k] * (k === 0 ? .93 : 1), hh * k / (K - 1)));
    const open = Math.min(1, ho * 3), op = open * open * (3 - 2 * open);
    const bottom = Math.min(.3, hh * .22), D = ho * (hh - bottom);
    const top = rr[K - 1], innerTop = Math.max(.02, top - WALL) * op;
    P.push(new T.Vector2((top + innerTop) / 2, hh + .03 * op));
    for (let j = 0; j < KI; j++) {
      const s = j / (KI - 1), y = hh - D * s;
      P.push(new T.Vector2(Math.max(.02, radiusAt(rr, hh, y) - WALL) * op * (1 - .25 * s * s), y));
    }
    P.push(new T.Vector2(0, hh - D));
    return P;
  }
  function rebuildGeometry() {
    const g = new T.LatheGeometry(buildProfile(r, H, hole), SEG);
    if (pot.geometry) pot.geometry.dispose();
    pot.geometry = g;
  }

  /* ---------- Decor: flowers in a tall vase, fruit in an open bowl (optional, after kiln) ---------- */
  const DECOR = {
    tulip: { icon: "🌷", img: "images/caterpillar/tulip.svg", name: "Tulipaner!", audio: "pot-tulip", kind: "flower" },
    sunflower: { icon: "🌻", img: "images/caterpillar/sunflower.svg", name: "En solsikke!", audio: "pot-sunflower", kind: "flower" },
    daisy: { icon: "🌼", img: "images/caterpillar/blossom.svg", name: "Margeritter!", audio: "pot-daisy", kind: "flower" },
    apple: { icon: "🍎", img: "images/memory-game/apple.svg", name: "Æbler!", audio: "pot-apple", kind: "fruit" },
    orange: { icon: "🍊", img: "images/memory-game/orange.svg", name: "Appelsiner!", audio: "pot-orange", kind: "fruit" },
    lemon: { icon: "🍋", img: "images/memory-game/lemon.svg", name: "Citroner!", audio: "pot-lemon", kind: "fruit" }
  };
  const UI_ICONS = {
    check: { src: "images/pottery-wheel/check.svg", fb: "✅" },
    fire: { src: "images/pottery-wheel/fire.svg", fb: "🔥" },
    plus: { src: "images/pottery-wheel/plus.svg", fb: "➕" },
    amphora: { src: "images/pottery-wheel/amphora.svg", fb: "🏺" },
    confused: { src: "images/pottery-wheel/confused-face.svg", fb: "😕" }
  };
  const DECOR_AUDIO = ["pot-flowers", "pot-fruit", ...Object.values(DECOR).map(p => p.audio)];
  // If there is a hole, the pot can be decorated: wide opening becomes a fruit bowl, narrow becomes a vase
  function decorKind(rr, hh, ho) {
    if (ho < .3) return null;
    return Math.max(.02, rr[K - 1] - WALL) >= .6 ? "fruit" : "flower";
  }
  // Same seed gives the same bouquet so the pot looks identical on the shelf
  function seededRandom(s) {
    return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // Citrus peel: speckled bumpMap shared by all oranges and lemons; disposed in stop()
  let peelTex = null;
  function peelMat(hex, rough, bump) {
    if (!peelTex) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
      g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * 256, y = Math.random() * 256, rad = .8 + Math.random() * 1.8;
        g.fillStyle = `rgba(${Math.random() < .7 ? "40,40,40" : "220,220,220"},${.25 + Math.random() * .35})`;
        g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      }
      peelTex = new T.CanvasTexture(c); peelTex.wrapS = peelTex.wrapT = T.RepeatWrapping; peelTex.repeat.set(3, 2);
    }
    return new T.MeshStandardMaterial({ color: hex, roughness: rough, bumpMap: peelTex, bumpScale: bump });
  }
  // Apple skin: base color, lighter/yellowish cheek on one side, thin stripes stem-to-bottom, and pale lenticels.
  // In a LatheGeometry, x wraps around the apple and y goes bottom to top. One texture per color; disposed in stop().
  let appleTex = {};
  function appleMat(hex, cheek) {
    if (!appleTex[hex]) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
      g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
      const kg = g.createLinearGradient(0, 0, 256, 0); // cheek: soft transition around apple
      kg.addColorStop(0, cheek + "00"); kg.addColorStop(.3, cheek + "aa"); kg.addColorStop(.45, cheek + "cc"); kg.addColorStop(.62, cheek + "55"); kg.addColorStop(.8, cheek + "00"); kg.addColorStop(1, cheek + "00");
      g.fillStyle = kg; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) { // slightly wavy stripes
        const x = Math.random() * 256, w = .6 + Math.random() * 1.6;
        const isGreen = hex === "#9fcf4a";
        g.strokeStyle = Math.random() < .7 ? (isGreen ? `rgba(90,140,30,${.06 + Math.random() * .1})` : `rgba(120,10,20,${.06 + Math.random() * .12})`)
          : `rgba(255,225,130,${.05 + Math.random() * .08})`;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, 0);
        for (let y = 0; y <= 256; y += 16) g.lineTo(x + Math.sin(y * .05 + i) * 2.5, y);
        g.stroke();
      }
      for (let i = 0; i < 420; i++) { // small pale speckles (lenticels)
        g.fillStyle = `rgba(255,240,200,${.25 + Math.random() * .3})`;
        g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, .6 + Math.random() * .9, .5 + Math.random() * .7, 0, 0, 7); g.fill();
      }
      for (const [y0, y1] of [[0, 34], [256, 214]]) { // darker/greenish at stem and bottom
        const ig = g.createLinearGradient(0, y0, 0, y1); ig.addColorStop(0, "rgba(90,100,30,.55)"); ig.addColorStop(1, "rgba(90,100,30,0)");
        g.fillStyle = ig; g.fillRect(0, Math.min(y0, y1), 256, Math.abs(y1 - y0));
      }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; appleTex[hex] = t;
    }
    return new T.MeshPhysicalMaterial({ map: appleTex[hex], roughness: .38, clearcoat: .35, clearcoatRoughness: .3 });
  }
  function appleGeo() { // with dimples at stem and bottom
    const p = [[0, -.7], [.14, -.79], [.42, -.86], [.74, -.72], [.94, -.38], [1, 0], [.97, .3], [.86, .6], [.62, .82], [.32, .86], [.14, .76], [0, .66]];
    return new T.LatheGeometry(p.map(([rad, y]) => new T.Vector2(rad, y)), 28);
  }
  function lemonGeo() {
    const p = [[0, -1.38], [.07, -1.36], [.13, -1.28], [.2, -1.16], [.36, -1.06], [.58, -.9], [.76, -.66], [.87, -.36], [.91, 0]];
    const all = [...p, ...p.slice(0, -1).reverse().map(([rad, y]) => [rad, -y])];
    return new T.LatheGeometry(all.map(([rad, y]) => new T.Vector2(rad, y)), 24);
  }

  // A petal (or leaf) as a curved surface: length along +Y, width along X, curving out toward +Z.
  // L/W: length/width, cup: edge inward curve, arch: outward bulge, curl: tip bends out (+) or in (-),
  // top: where petal is widest (>1 = higher up), tip: <1 = rounder tip. Color blends from "from" at base to "to",
  // with lighter edges ("edge"), darker midrib, and subtle veins.
  function petalGeo(o) {
    const nu = 12, nv = 14, pos = [], col = [], idx = [];
    const ca = new T.Color(o.from), cb = new T.Color(o.to), ck = new T.Color(o.edge || o.to), c = new T.Color();
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, w = o.W * Math.pow(Math.sin(Math.PI * Math.min(.995, Math.pow(v, o.top || 1))), o.tip || .75) + .004;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, x = u * w;
        pos.push(x, v * o.L, -(o.cup || 0) * x * x + (o.arch || 0) * Math.sin(Math.PI * v) + (o.curl || 0) * v * v * v);
        c.copy(ca).lerp(cb, Math.min(1, v / (o.blend || .35)));
        c.lerp(ck, (o.edgeLight || 0) * Math.pow(Math.abs(u), 2.5) * Math.min(1, v * 1.5));
        c.multiplyScalar(1 - (o.rib ?? .14) * Math.pow(1 - Math.abs(u), 8) - .05 * (Math.cos(u * Math.PI * 6) * .5 + .5) * v);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // Sunflower seed disk: seeds in a golden-angle spiral, darkest in center with small orange florets outside. Disposed in stop().
  let seedTexCache = null;
  function seedTex() {
    if (!seedTexCache) {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
      const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      rg.addColorStop(0, "#5a3a12"); rg.addColorStop(.35, "#3a220c"); rg.addColorStop(.85, "#4a2c10"); rg.addColorStop(1, "#8a5a1a");
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      for (let i = 1; i < 900; i++) {
        const rad = 4.1 * Math.sqrt(i), a = i * 2.39996;
        if (rad > 126) break;
        const outer = rad > 104;
        g.fillStyle = outer ? (i % 3 ? "#c77a1f" : "#e0a030") : rad < 30 ? "#6b4a1a" : (i % 2 ? "#2a170a" : "#5c3a16");
        g.beginPath(); g.arc(128 + Math.cos(a) * rad, 128 + Math.sin(a) * rad, outer ? 2.6 : 1.9, 0, 7); g.fill();
      }
      seedTexCache = new T.CanvasTexture(c); seedTexCache.colorSpace = T.SRGBColorSpace; seedTexCache.anisotropy = 4;
    }
    return seedTexCache;
  }

  // Builds decor in the pot's local coordinate system. userData: top (highest point), width, parts (for animation)
  function buildDecor(id, seed, rr, hh, ho) {
    const rnd = seededRandom(seed), grp = new T.Group(), parts = [];
    const mat = (c, ru = .55) => new T.MeshStandardMaterial({ color: c, roughness: ru });
    const sphere = new T.SphereGeometry(1, 20, 14);
    const yb = hh - ho * (hh - Math.min(.3, hh * .22)); // hole bottom (same rule as buildProfile())
    const mouth = Math.max(.05, rr[K - 1] - WALL);
    let top = hh, width = Math.max(...rr);

    if (DECOR[id].kind === "flower") {
      const n = id === "sunflower" ? (mouth > .4 ? 2 : 1) : id === "tulip" ? 3 : 5;
      const extra = .55 + hh * .3; // tall pot = tall flowers
      const stem = mat("#4f9a3c");
      // Stems start just below the rim (rest is hidden by pot), so the bouquet can fan out
      const by = Math.max(yb + .02, hh - .45);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + rnd() * .6, rb = n > 1 ? mouth * .4 : 0;
        const base = new T.Vector3(Math.cos(a) * rb, by, Math.sin(a) * rb);
        const yT = hh + extra - (n > 1 ? rnd() * .35 : 0);
        // Stem must not poke through the rim: keep within opening at rim height
        const f = Math.max(.05, (hh - by) / (yT - by)), hrMax = rb + (mouth * .8 - rb) / f;
        const hr = n > 1 ? Math.min(hrMax, .35 + rnd() * .35) : Math.min(hrMax, .12);
        const headPos = new T.Vector3(Math.cos(a) * hr, yT, Math.sin(a) * hr);
        const dir = headPos.clone().sub(base), L = dir.length();
        const plant = new T.Group(); plant.position.copy(base);
        plant.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
        // Slightly curved stem; flower head sits perpendicular to stem tip
        const UP = new T.Vector3(0, 1, 0);
        const curve = new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3((rnd() - .5) * L * .16, L * .55, (rnd() - .5) * L * .16), new T.Vector3(0, L, 0));
        plant.add(new T.Mesh(new T.TubeGeometry(curve, 16, .03, 7, false), stem));
        const hd = new T.Group(); hd.position.y = L; hd.quaternion.setFromUnitVectors(UP, curve.getTangent(1)); plant.add(hd);
        const flowerHead = new T.Group(); hd.add(flowerHead);
        const leafMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .6 });
        const addLeaf = (o, y, yaw, tilt) => {
          const b = new T.Mesh(petalGeo({ from: "#3d7a32", to: "#6db35a", edge: "#8fcf74", edgeLight: .3, blend: 1, rib: .2, ...o }), leafMat);
          b.position.y = y; b.rotation.set(tilt, yaw, 0, "YXZ"); plant.add(b);
        };
        if (id === "tulip") {
          // Six cupped petals (three outer, three inner) closing around each other. Some tulips are two-toned.
          const [col, edge] = [["#e5483f", "#ffb0a0"], ["#f5cd34", "#fff3a8"], ["#f290bb", "#fff0f6"], ["#f4962c", "#ffe08a"],
            ["#c94fb0", "#f6d0ee"], ["#d8323a", "#f5cd34"], ["#6e2a86", "#c9a0e0"]][Math.floor(rnd() * 7)];
          const pm = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .42 });
          for (let k = 0; k < 6; k++) {
            const outer = k < 3, ang = (k % 3) / 3 * Math.PI * 2 + (outer ? 0 : Math.PI / 3) + rnd() * .15, rad = outer ? .035 : .018;
            const p = new T.Mesh(petalGeo({ L: outer ? .45 : .42, W: outer ? .17 : .15, cup: 2.4, arch: outer ? .08 : .055, curl: outer ? -.015 : -.04,
              top: 1.35, tip: .6, from: "#b9c766", to: col, edge, edgeLight: .55, blend: .32 }), pm);
            p.rotation.y = ang; p.position.set(Math.sin(ang) * rad, -.03, Math.cos(ang) * rad); flowerHead.add(p);
          }
          const bottom = new T.Mesh(sphere, stem); bottom.scale.set(.05, .04, .05); flowerHead.add(bottom);
          flowerHead.scale.setScalar(1.25);
          // Two long trough-shaped leaves arching over the rim
          const bv = rnd() * 6.3;
          addLeaf({ L: .8, W: .11, cup: 4, arch: .02, curl: .2, top: .9, tip: .55 }, .26, bv, .32);
          addLeaf({ L: .66, W: .1, cup: 4, arch: .02, curl: .17, top: .9, tip: .55 }, .32, bv + 2.6, .4);
        } else {
          const sun = id === "sunflower", R0 = sun ? .2 : .085;
          flowerHead.rotation.x = sun ? -.6 : -.45; // flower faces obliquely up and out (camera looks from above)
          if (sun) flowerHead.scale.setScalar(1.3);
          // White petals get slight self-illumination so they don't look gray in shadow
          const pm = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, emissive: sun ? "#000000" : "#4a4842" });
          if (sun) {
            // Seed disk with spiral pattern, brown rim, and two rings of pointed yellow petals
            const side = new T.Mesh(new T.CylinderGeometry(R0, R0 * .9, R0 * .35, 32, 1, true), mat("#4a2c12", .9)); flowerHead.add(side);
            const disk = new T.Mesh(new T.CircleGeometry(R0, 40), new T.MeshStandardMaterial({ map: seedTex(), roughness: .95 }));
            disk.rotation.x = -Math.PI / 2; disk.position.y = R0 * .175 + .002; flowerHead.add(disk);
            // Green back so the head isn't hollow from behind
            const back = new T.Mesh(new T.CircleGeometry(R0 * .9, 32), mat("#4f8a35", .8));
            back.rotation.x = Math.PI / 2; back.position.y = -R0 * .175 - .002; flowerHead.add(back);
          } else {
            const center = new T.Mesh(sphere, peelMat("#f4b81a", .7, 1.5)); center.scale.set(R0, R0 * .5, R0); center.position.y = .015; flowerHead.add(center);
          }
          const ring = (N, o, lift, rad, offset) => {
            for (let k = 0; k < N; k++) {
              const piv = new T.Group(); piv.rotation.y = (k + offset) / N * Math.PI * 2 + (rnd() - .5) * .08; flowerHead.add(piv);
              const p = new T.Mesh(petalGeo(o), pm); p.rotation.x = Math.PI / 2 - lift - (rnd() - .5) * .12; p.position.z = rad; piv.add(p);
            }
          };
          const pt = sun ? { L: .27, W: .065, cup: 4, arch: .012, curl: .03, tip: .5, top: 1.1, from: "#f0a018", to: "#ffd02a", edge: "#fff07a", edgeLight: .5, blend: .3 }
            : { L: .19, W: .042, cup: 3, arch: .008, curl: .015, tip: .4, top: 1, from: "#e9e4c8", to: "#ffffff", edge: "#ffffff", blend: .3, rib: .06 };
          ring(sun ? 18 : 14, pt, .1, R0 * .85, 0);
          ring(sun ? 16 : 13, { ...pt, L: pt.L * .88 }, sun ? .3 : .28, R0 * .78, .5);
          // Green sepals behind the head
          ring(sun ? 14 : 10, { L: sun ? .15 : .08, W: sun ? .05 : .025, cup: 3, arch: .005, curl: .02, tip: .5, from: "#3d7a32", to: "#5fa04a" }, -.4, R0 * .7, .25);
          const bv = rnd() * 6.3;
          if (sun) { addLeaf({ L: .46, W: .19, cup: 1.6, arch: .02, curl: .1, top: .7, tip: .7 }, .45, bv, .95); addLeaf({ L: .4, W: .17, cup: 1.6, arch: .02, curl: .09, top: .7, tip: .7 }, .7, bv + 3, .9); }
          else addLeaf({ L: .26, W: .04, cup: 4, arch: .01, curl: .06, top: .8, tip: .5 }, .42, bv, .6);
        }
        grp.add(plant);
        parts.push({ o: plant, kind: "flower", delay: i * .18 });
        top = Math.max(top, yT + .35); width = Math.max(width, hr + .35);
      }
    } else {
      // Fruit layered from the bottom up to fill the bowl, with a small mound above the rim
      const fr = Math.max(.14, Math.min(.3, mouth * .3)), pos = [];
      const halfW = fr * (id === "lemon" ? 1.48 : 1.12); // width incl. random scale (lemons are elongated)
      let y = yb + fr * .95, layer = 0;
      while (pos.length < 22) {
        const last = layer > 0 && y > hh - fr * .4;
        const inner = Math.max(.02, radiusAt(rr, hh, Math.min(y, hh)) - WALL);
        // Check narrowest outer radius over fruit height so fruit doesn't poke through a pointed bottom
        const rMin = Math.min(radiusAt(rr, hh, Math.min(y, hh)), radiusAt(rr, hh, Math.max(0, Math.min(y - fr, hh))));
        if (!last && y <= hh - fr * .4 && rMin - .04 < halfW) { y += fr * .5; continue; }
        const ring = last ? Math.min(inner * .4, fr * 1.2) : Math.min(inner - fr * 1.05, rMin - .04 - halfW);
        if (ring < fr * .6) pos.push([0, y, 0]);
        else {
          const n = Math.max(2, Math.floor(Math.PI * 2 * ring / (fr * 2.1))), shift = layer * .6 + rnd();
          for (let j = 0; j < (last ? Math.min(3, n) : n); j++) { const v = j / (last ? Math.min(3, n) : n) * Math.PI * 2 + shift; pos.push([Math.cos(v) * ring, y, Math.sin(v) * ring]); }
          if (!last && ring > fr * 2.2) pos.push([0, y, 0]);
        }
        if (last) break;
        y += fr * 1.5; layer++;
      }
      const stem = mat("#6b4a2b", .8), leaf = mat("#4f9a3c");
      pos.forEach(([x, py, z], i) => {
        const fruit = new T.Group(), s = fr * (.9 + rnd() * .2);
        fruit.position.set(x, py, z); fruit.rotation.set((rnd() - .5) * .5, rnd() * 6.3, (rnd() - .5) * .5);
        if (id === "apple") {
          const [c, cheek] = rnd() < .15 ? ["#9fcf4a", "#f2e26a"] : [["#d8322c", "#f4b63c"], ["#c62d2d", "#f08a3a"], ["#e5483f", "#ffd24a"]][Math.floor(rnd() * 3)];
          const m = new T.Mesh(appleGeo(), appleMat(c, cheek)); m.scale.setScalar(s); fruit.add(m);
          const st = new T.Mesh(new T.CylinderGeometry(.015, .022, s * .45, 5), stem); st.position.y = s * .82; st.rotation.z = .15; fruit.add(st);
          const b = new T.Mesh(sphere, leaf); b.scale.set(s * .3, .015, s * .14); b.position.set(s * .16, s * .9, 0); b.rotation.z = .3; fruit.add(b);
        } else if (id === "orange") {
          // Slightly oblate, dimpled peel, and a tiny green stem star on top
          const c = ["#f7931e", "#f28a1a", "#fa9d2a"][Math.floor(rnd() * 3)];
          const m = new T.Mesh(sphere, peelMat(c, .62, .9)); m.scale.set(s, s * .93, s); fruit.add(m);
          const nub = new T.Mesh(new T.CylinderGeometry(s * .07, s * .1, s * .08, 8), mat("#6f8a2e", .7)); nub.position.y = s * .93; fruit.add(nub);
          for (let b = 0; b < 5; b++) {
            const bl = new T.Mesh(sphere, leaf), v = b / 5 * Math.PI * 2;
            bl.scale.set(s * .1, s * .02, s * .045); bl.position.set(Math.cos(v) * s * .1, s * .925, Math.sin(v) * s * .1); bl.rotation.y = -v; fruit.add(bl);
          }
        } else {
          // Lemon shape: elongated with pointed tips on both ends
          const m = new T.Mesh(lemonGeo(), peelMat(["#f4d33a", "#f7dc4a", "#eecb2c"][Math.floor(rnd() * 3)], .45, .6));
          m.scale.setScalar(s); m.rotation.z = Math.PI / 2; fruit.add(m);
        }
        grp.add(fruit);
        parts.push({ o: fruit, kind: "fruit", targetY: py, delay: i * .09 });
        top = Math.max(top, py + s);
      });
    }
    grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
    grp.userData = { top, width, parts };
    return grp;
  }
  // Flowers grow upward with a little bounce; fruit drops into the bowl and hops
  function stepDecor(dt) {
    if (!decorAnim) return;
    decorAnim.t += dt;
    let done = true;
    for (const d of decorAnim.parts) {
      const k = Math.max(0, Math.min(1, (decorAnim.t - d.delay) / (d.kind === "flower" ? .7 : .45)));
      if (d.kind === "flower") {
        const s = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * .15;
        d.o.scale.setScalar(Math.max(.001, s));
        if (k > 0 && !d.played) { d.played = true; Game.tone([523 + Math.random() * 200, 784], .07, "sine"); }
      } else {
        d.o.visible = k > 0;
        const after = decorAnim.t - d.delay - .45;
        d.o.position.y = d.targetY + 3 * (1 - k * k) + (after > 0 && after < .25 ? Math.sin(after / .25 * Math.PI) * .12 : 0);
        if (k >= 1 && !d.played) { d.played = true; Game.tone([180 + Math.random() * 80], .06, "triangle"); }
      }
      if (k < 1 || (d.kind === "fruit" && decorAnim.t - d.delay < .7)) done = false;
    }
    if (done) decorAnim = null;
  }
  function removeDecor() {
    if (!decorGrp) return;
    decorGrp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (decorGrp.parent) decorGrp.parent.remove(decorGrp);
    decorGrp = null; decorAnim = null;
  }

  /* ---------- Textures ---------- */
  function paintClayTexture(g, w, h) {
    g.fillStyle = "#c98760"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${Math.random() < .5 ? "255,230,210" : "90,45,25"},${Math.random() * .07})`; g.fillRect(0, y, w, 2); }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = Math.random() < .6 ? "rgba(110,60,35,.35)" : "rgba(255,235,215,.35)";
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, .8 + Math.random() * 1.8, 0, 7); g.fill();
    }
  }
  function makeCanvas() { const c = document.createElement("canvas"); c.width = c.height = TEX; return c; }
  function canvasTex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  const pastel = hex => { const c = new T.Color(hex).lerp(new T.Color("#ffffff"), .18); return "#" + c.getHexString(); };

  /* ---------- Sound ---------- */
  function startSound() {
    try {
      const ac = Game.audio(), master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const hum = ac.createOscillator(); hum.type = "sawtooth"; hum.frequency.value = 52;
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 170;
      const humG = ac.createGain(); humG.gain.value = .07; hum.connect(lp).connect(humG).connect(master);
      const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const st = ac.createBufferSource(); st.buffer = buf; st.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = .8;
      const squishG = ac.createGain(); squishG.gain.value = 0; st.connect(bp).connect(squishG).connect(master);
      const st2 = ac.createBufferSource(); st2.buffer = buf; st2.loop = true;
      const lp2 = ac.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 140;
      const rumbleG = ac.createGain(); rumbleG.gain.value = 0; st2.connect(lp2).connect(rumbleG).connect(ac.destination);
      hum.start(); st.start(); st2.start();
      snd = { ac, master, humG, squishG, rumbleG, sources: [hum, st, st2], nodes: [master, rumbleG] };
    } catch (e) { snd = null; }
  }
  function setGain(node, v, time = .08) { if (!snd) return; try { node.gain.setTargetAtTime(v, snd.ac.currentTime, time); } catch (e) {} }
  function stopSound() {
    if (!snd) return;
    snd.sources.forEach(s => { try { s.stop(); } catch (e) {} });
    snd.nodes.forEach(n => { try { n.disconnect(); } catch (e) {} });
    snd = null;
  }

  /* ---------- Scene ---------- */
  function buildScene() {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(36, 1, .1, 100);
    ray = new T.Raycaster(); ndc = new T.Vector2();

    // Small "studio" environment map so the glaze has highlights to reflect
    const pm = new T.PMREMGenerator(renderer), env = new T.Scene();
    env.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: "#c9a27e", side: T.BackSide })));
    const panel = (c, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    panel(new T.Color(6, 5.6, 5), 0, 5.9, 0, 8, 8); panel(new T.Color(3, 3.2, 3.6), -9.9, 2, 2, 5, 5); panel(new T.Color(2.4, 2.1, 1.8), 6, 1, 9.9, 6, 4);
    envTex = pm.fromScene(env, .02).texture; scene.environment = envTex; scene.environmentIntensity = .45; pm.dispose();

    scene.add(new T.HemisphereLight("#fff4e6", "#8a5a3c", .55));
    const sun = new T.DirectionalLight("#fff1dc", 2.1); sun.position.set(3.5, 8, 5);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
    scene.add(sun);

    // Shadow-only floor
    floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .22 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.6; floor.receiveShadow = true; scene.add(floor);

    // Potter's wheel
    wheelGrp = new T.Group(); scene.add(wheelGrp);
    const body = new T.Mesh(new T.CylinderGeometry(1.75, 2.0, 1.25, 48), new T.MeshStandardMaterial({ color: "#3f9aa0", roughness: .55 }));
    body.position.y = -.98; body.castShadow = body.receiveShadow = true; wheelGrp.add(body);
    const pan = new T.Mesh(new T.CylinderGeometry(2.05, 1.9, .42, 56, 1, true), new T.MeshStandardMaterial({ color: "#f3ecdf", roughness: .6, side: T.DoubleSide }));
    pan.position.y = -.2; pan.receiveShadow = true; wheelGrp.add(pan);
    const rimRing = new T.Mesh(new T.TorusGeometry(2.05, .06, 10, 64), new T.MeshStandardMaterial({ color: "#f3ecdf", roughness: .5 }));
    rimRing.rotation.x = Math.PI / 2; rimRing.position.y = .01; wheelGrp.add(rimRing);
    const slip = new T.Mesh(new T.CircleGeometry(1.95, 48), new T.MeshStandardMaterial({ color: "#b98466", roughness: .4 }));
    slip.rotation.x = -Math.PI / 2; slip.position.y = -.38; slip.receiveShadow = true; wheelGrp.add(slip);
    head = new T.Group(); wheelGrp.add(head);
    const plate = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, .16, 56), new T.MeshStandardMaterial({ color: "#c7ccd2", metalness: .65, roughness: .3 }));
    plate.position.y = -.08; plate.receiveShadow = true; head.add(plate);
    for (let i = 0; i < 6; i++) { // dots on the rim so spinning is clearly visible
      const p = new T.Mesh(new T.SphereGeometry(.08, 12, 8), new T.MeshStandardMaterial({ color: i % 2 ? "#ffcf3f" : "#ff7a6b", roughness: .4 }));
      const a = i / 6 * Math.PI * 2; p.position.set(Math.cos(a) * 1.36, .0, Math.sin(a) * 1.36); head.add(p);
    }
    const pedal = new T.Mesh(new T.BoxGeometry(.9, .18, .6), new T.MeshStandardMaterial({ color: "#2f6f74", roughness: .6 }));
    pedal.position.set(1.6, -1.52, 1.6); pedal.rotation.y = -.6; pedal.castShadow = true; wheelGrp.add(pedal);

    // Clay
    clayCanvas = makeCanvas(); paintClayTexture(clayCanvas.getContext("2d"), TEX, TEX);
    clayTex = canvasTex(clayCanvas);
    potMat = new T.MeshStandardMaterial({ map: clayTex, roughness: .5, metalness: 0 });
    pot = new T.Mesh(undefined, potMat); pot.castShadow = true; pot.receiveShadow = true;
    wheelGrp.add(pot);

    buildKiln();
    shelfGrp = new T.Group(); shelfGrp.visible = false; scene.add(shelfGrp);

    camPos = new T.Vector3(0, 4, 8); camTarget = new T.Vector3(0, 1, 0);
    camPosGoal = camPos.clone(); camTargetGoal = camTarget.clone();
  }

  function buildKiln() {
    kiln = new T.Group();
    const brick = new T.MeshStandardMaterial({ color: "#c65a35", roughness: .85 });
    const body = new T.Mesh(new T.CylinderGeometry(1.95, 1.95, 3.7, 48, 1, true), new T.MeshStandardMaterial({ color: "#c65a35", roughness: .85, side: T.DoubleSide }));
    body.position.y = 1.85; body.castShadow = true; kiln.add(body);
    const dome = new T.Mesh(new T.SphereGeometry(1.95, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), brick);
    dome.position.y = 3.7; dome.castShadow = true; kiln.add(dome);
    for (const y of [.15, 1.3, 2.5, 3.6]) {
      const b = new T.Mesh(new T.TorusGeometry(1.98, .09, 10, 64), new T.MeshStandardMaterial({ color: "#7c3b25", roughness: .6, metalness: .2 }));
      b.rotation.x = Math.PI / 2; b.position.y = y; kiln.add(b);
    }
    const handle = new T.Mesh(new T.TorusGeometry(.35, .08, 10, 24, Math.PI), new T.MeshStandardMaterial({ color: "#333", metalness: .7, roughness: .3 }));
    handle.position.y = 5.6; kiln.add(handle);
    kilnWindow = new T.Mesh(new T.CircleGeometry(.5, 32), new T.MeshStandardMaterial({ color: "#3a1a10", emissive: "#ff7a1a", emissiveIntensity: 0 }));
    kilnWindow.position.set(0, 2.0, 1.96); kiln.add(kilnWindow);
    const wRing = new T.Mesh(new T.TorusGeometry(.52, .07, 10, 32), new T.MeshStandardMaterial({ color: "#7c3b25", metalness: .2, roughness: .6 }));
    wRing.position.copy(kilnWindow.position); kiln.add(wRing);
    kilnLight = new T.PointLight("#ff8a3c", 0, 6); kilnLight.position.set(0, 2, 2.6); kiln.add(kilnLight);
    kiln.position.y = 14; kiln.visible = false; scene.add(kiln);
  }

  /* ---------- Camera ---------- */
  function frameView(view) {
    const asp = cv.clientWidth / Math.max(1, cv.clientHeight), tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    if (view === "shelf") {
      const { w, h } = shelfSize();
      const d = Math.max((h / 2 + .6) / tv, (w / 2 + .5) / (tv * asp)) * 1.05;
      camTargetGoal.set(0, h / 2 - .25, 0); camPosGoal.set(0, h / 2 + .4, d);
      return;
    }
    // Wheel: pot (up to 3.3 tall) and wheel must fit, leaving room for buttons at bottom.
    // If the pot has flowers, keep them in frame too.
    const isKiln = view === "kiln", topY = Math.max(3.5, decorGrp ? decorGrp.userData.top + .5 : 0);
    // On a narrow phone, the color picker covers the lower half: zoom out slightly and raise the pot above the colors
    const glazePhone = !isKiln && phase === "glaze" && asp < 1;
    const halfH = isKiln ? 3.7 : glazePhone ? 4.2 : (topY + 2.5) / 2, halfW = 2.45;
    const d = (Math.max(halfH / tv, halfW / (tv * asp)) + 1.2) * camZoom;
    const lift = glazePhone ? 1.6 : asp < 1 ? .55 : .35; // push view up so bottom buttons don't overlap
    const my = isKiln ? 2.0 : (topY - 2.5) / 2 + .4 - lift;
    // If the pot opened into a bowl, look down more from above so the child can see inside
    const bowl = !isKiln && r ? hole * Math.max(0, Math.min(1, (r[K - 1] - .45) / .7)) : 0;
    const e = Math.max(.05, Math.min(.97, .4 + .22 * bowl + camTilt));
    camTargetGoal.set(0, my, 0);
    camPosGoal.set(0, my + d * e, d * Math.sqrt(1 - e * e));
  }
  function resize() {
    if (!renderer) return;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (phase === "shelf") buildShelf(false);
    frameView(phase === "shelf" ? "shelf" : phase === "kiln" ? "kiln" : "wheel");
  }

  /* ---------- Phases ---------- */
  const $ = s => root.querySelector(s);
  function showNextBtn(icon, visible) {
    const b = $(".pw-next"); setIcon(b, icon); b.hidden = !visible;
    b.classList.toggle("show", visible);
  }

  function newLump(speak = true) {
    removeBlob(); removeDecor(); chosenDecor = null; $(".pw-decor").hidden = true;
    phase = "wheel"; resetShape(); rebuildGeometry();
    saidMore = false; saidHint = false; saidOpen = false;
    $(".pw-more").hidden = false; $(".pw-more").classList.remove("show");
    paintClayTexture(clayCanvas.getContext("2d"), TEX, TEX); clayTex.needsUpdate = true;
    pot.material = potMat; pot.visible = true; pot.position.set(0, 0, 0); pot.rotation.set(0, 0, 0); pot.scale.setScalar(1);
    if (rawTex) { rawTex.dispose(); firedTex.dispose(); rawTex = firedTex = null; }
    wheelGrp.visible = true; shelfGrp.visible = false; kiln.visible = false; floor.visible = true;
    omega = 0; shapeTime = 0; saidHole = false; saidPaint = false; painted = 0; color = null; flood = null;
    lastTouched = performance.now();
    $(".pw-colors").hidden = true; $(".pw-colors").querySelectorAll("button").forEach(b => b.classList.remove("selected"));
    $(".pw-shelf-btn").hidden = !loadSaved().length;
    showNextBtn(UI_ICONS.check, false);
    frameView("wheel");
    if (speak) later(() => Game.say("Her er en klump ler. Rør ved leret, mens det drejer, og giv det form!", null, "pot-hi"), 500);
  }

  function toGlaze() {
    phase = "glaze"; Game.sfx.right();
    if (blob) { // a lump still falling doesn't make it in time
      if (merge) { for (let j = 0; j < K; j++) r[j] = merge.target[j]; V = merge.V; hole = merge.hole; H = Math.max(MINH, Math.min(MAXH, V / meanR2(r))); rebuildGeometry(); }
      removeBlob();
    }
    $(".pw-more").hidden = true;
    // Shape is now fixed; glaze is painted onto two canvases: a pale raw one (pre-kiln) and a vibrant fired one (post-kiln)
    rawCanvas = makeCanvas(); firedCanvas = makeCanvas();
    for (const c of [rawCanvas, firedCanvas]) c.getContext("2d").drawImage(clayCanvas, 0, 0);
    // Unglazed clay lightens after firing
    const bg = firedCanvas.getContext("2d"); bg.fillStyle = "rgba(255,225,200,.25)"; bg.fillRect(0, 0, TEX, TEX);
    rawTex = canvasTex(rawCanvas); firedTex = canvasTex(firedCanvas);
    pot.material = new T.MeshStandardMaterial({ map: rawTex, roughness: .88 });
    $(".pw-colors").hidden = false; $(".pw-shelf-btn").hidden = true;
    frameView("wheel");
    showNextBtn(UI_ICONS.fire, false);
    later(() => Game.say("Flot! Nu skal krukken have farve. Vælg en farve!", null, "pot-glaze"), 300);
  }

  function pickColor(i, btn) {
    if (phase !== "glaze") return;
    color = COLORS[i]; Game.sfx.click();
    $(".pw-colors").querySelectorAll("button").forEach(b => b.classList.toggle("selected", b === btn));
    if (painted === 0) { // first color dips the whole pot
      flood = { t: 0, color };
      painted = 1;
      Game.say(color[2], () => {
        if (!alive || phase !== "glaze" || saidPaint) return;
        saidPaint = true; Game.say("Rør ved krukken, mens den drejer, så laver du striber.", null, "pot-paint");
      }, "color-" + color[0]);
      later(() => phase === "glaze" && showNextBtn(UI_ICONS.fire, true), 1200);
    } else Game.say(color[2], null, "color-" + color[0]);
  }

  function toKiln() {
    phase = "kiln"; showNextBtn(UI_ICONS.fire, false); $(".pw-colors").hidden = true; Game.sfx.click();
    down = false;
    Game.say("Nu skal krukken i ovnen. Den bliver varm!", null, "pot-kiln");
    kiln.visible = true; kiln.position.y = 14; kilnWindow.material.emissiveIntensity = 0; kilnLight.intensity = 0;
    kilnAnim = { t: 0 }; frameView("kiln");
  }

  function firePot() {
    // Iron flecks in the glaze, then the glossy fired surface
    const g = firedCanvas.getContext("2d");
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(70,40,25,${.15 + Math.random() * .25})`;
      g.beginPath(); g.arc(Math.random() * TEX, Math.random() * TEX, .6 + Math.random() * 1.4, 0, 7); g.fill();
    }
    firedTex.needsUpdate = true;
    pot.material.dispose();
    pot.material = new T.MeshPhysicalMaterial({ map: firedTex, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
  }

  function afterKiln() {
    Game.sfx.fanfare();
    const p = screenPoint(new T.Vector3(0, H / 2, 0));
    if (!reducedMotion()) Game.burst(p.x, p.y, "✨⭐✨🌟✨⭐");
    Game.say("Se, hvor den skinner!", null, "pot-shines");
    const kind = decorKind(r, H, hole);
    if (kind) later(() => showDecor(kind), 2600);
    else later(placeOnShelf, 4200);
  }

  // Optional: choose flowers or fruit for the pot, or tap ✅ to place it on the shelf as-is
  function showDecor(kind) {
    if (phase !== "kiln") return;
    phase = "decor"; chosenDecor = null; decorSeed = 1 + Math.floor(Math.random() * 1e8);
    const box = $(".pw-decor");
    box.innerHTML = Object.entries(DECOR).filter(([, p]) => p.kind === kind)
      .map(([id, p]) => `<button data-p="${id}" aria-label="${p.name}">${imgTag(p.img, p.icon)}</button>`).join("");
    box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => pickDecor(b.dataset.p, b)));
    bindImgFallback(box);
    box.hidden = false;
    showNextBtn(UI_ICONS.check, true);
    Game.say(kind === "fruit" ? "Vil du lægge frugt i skålen?" : "Vil du sætte blomster i krukken?", null, kind === "fruit" ? "pot-fruit" : "pot-flowers");
  }
  function pickDecor(id, btn) {
    if (phase !== "decor") return;
    Game.sfx.pop();
    $(".pw-decor").querySelectorAll("button").forEach(b => b.classList.toggle("selected", b === btn));
    removeDecor();
    chosenDecor = id; decorSeed = decorSeed % 1e8 + 7919; // new tap = new bouquet
    decorGrp = buildDecor(id, decorSeed, r, H, hole);
    decorGrp.userData.parts.forEach(d => { if (d.kind === "flower") d.o.scale.setScalar(.001); else d.o.visible = false; });
    pot.add(decorGrp); decorAnim = { t: 0, parts: decorGrp.userData.parts };
    frameView("wheel");
    Game.say(DECOR[id].name, null, DECOR[id].audio);
  }

  function placeOnShelf() {
    // Save pot: shape + small glaze thumbnail (+ optional decor)
    const thumb = document.createElement("canvas"); thumb.width = thumb.height = 256;
    thumb.getContext("2d").drawImage(firedCanvas, 0, 0, 256, 256);
    let img = ""; try { img = thumb.toDataURL("image/jpeg", .8); } catch (e) {}
    const k = { r: r.map(x => Math.round(x * 1000) / 1000), H: Math.round(H * 1000) / 1000, hole: Math.round(hole * 100) / 100, img };
    if (chosenDecor) { k.decor = chosenDecor; k.seed = decorSeed; }
    savePot(k);
    removeDecor();
    showShelf(true);
  }

  function showShelf(isNew) {
    phase = "shelf"; down = false;
    wheelGrp.visible = false; kiln.visible = false; floor.visible = false;
    $(".pw-colors").hidden = true; $(".pw-shelf-btn").hidden = true; $(".pw-more").hidden = true; $(".pw-decor").hidden = true;
    buildShelf(isNew);
    frameView("shelf");
    showNextBtn(UI_ICONS.plus, false);
    later(() => showNextBtn(UI_ICONS.plus, true), isNew ? 1800 : 400);
    if (isNew) later(() => Game.say("Den står på hylden nu. Vil du lave en til?", null, "pot-shelf"), 900);
    else Game.say("Her er alle dine krukker.", null, "pot-all");
  }

  /* ---------- Shelf ---------- */
  function shelfLayout() {
    const asp = cv.clientWidth / Math.max(1, cv.clientHeight);
    const cols = asp < .8 ? 2 : 4; return { cols, rows: Math.ceil(MAX_SAVED / cols) };
  }
  const SLOT_W = 2.5, ROW_H = 3.0;
  function shelfSize() { const { cols, rows } = shelfLayout(); return { w: cols * SLOT_W + .6, h: rows * ROW_H }; }

  function buildShelf(isNew) {
    // Clear old shelf
    shelfGrp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    shelfGrp.clear(); shelfPots = []; dances = []; inspected = null; spinDrag = null;
    shelfGrp.visible = true;
    // Veil placed in front of the shelf when inspecting a pot close-up
    veil = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshBasicMaterial({ color: "#f7e6cf", transparent: true, opacity: 0, depthWrite: false }));
    veil.visible = false; shelfGrp.add(veil);
    const { cols, rows } = shelfLayout(), { w } = shelfSize();
    const wood = new T.MeshStandardMaterial({ color: "#b07a4f", roughness: .7 });
    const back = new T.Mesh(new T.PlaneGeometry(w + 1.2, rows * ROW_H + .8), new T.MeshStandardMaterial({ color: "#f0d8b8", roughness: .95 }));
    back.position.set(0, rows * ROW_H / 2 - .2, -1.2); back.receiveShadow = true; shelfGrp.add(back);
    for (let i = 0; i < rows; i++) {
      const sh = new T.Mesh(new T.BoxGeometry(w, .18, 2.2), wood);
      sh.position.set(0, i * ROW_H - .09, -.1); sh.castShadow = sh.receiveShadow = true; shelfGrp.add(sh);
    }
    for (const s of [-1, 1]) {
      const side = new T.Mesh(new T.BoxGeometry(.2, rows * ROW_H, 2.2), wood);
      side.position.set(s * (w / 2 + .1), rows * ROW_H / 2 - .2, -.1); side.castShadow = true; shelfGrp.add(side);
    }
    const saved = loadSaved(), loader = new T.TextureLoader();
    // Newest pot at top-left
    saved.slice().reverse().forEach((k, i) => {
      const row = rows - 1 - Math.floor(i / cols), slot = i % cols;
      const geo = new T.LatheGeometry(profileFromSaved(k), 48);
      const img = k.img || k.billede;
      const mat = new T.MeshPhysicalMaterial({ color: img ? "#ffffff" : "#c98760", roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
      if (img) { const t = loader.load(img); t.colorSpace = T.SRGBColorSpace; mat.map = t; }
      const m = new T.Mesh(geo, mat);
      let maxR = Math.max(...k.r), tall = k.H;
      const dec = k.decor;
      if (dec && DECOR[dec]) { // flowers/fruit follow the pot and count toward its bounding size
        const pg = buildDecor(dec, k.seed || 1, radiiFromSaved(k), k.H, k.hole || 0);
        m.add(pg); tall = pg.userData.top; maxR = Math.max(maxR, pg.userData.width);
      }
      const sc = Math.min(.8, 1.0 / maxR, 2.35 / tall);
      m.scale.setScalar(sc); m.castShadow = m.receiveShadow = true;
      m.position.set((slot - (cols - 1) / 2) * SLOT_W, row * ROW_H, 0);
      m.rotation.y = Math.random() * 6;
      m.userData = { baseY: m.position.y, sc, h: tall, maxR };
      shelfGrp.add(m); shelfPots.push(m);
      if (isNew && i === 0) dances.push({ m, t: 0, land: true });
    });
  }
  const ADMIRE = [
    ["pot-admire-1", "Sikke en flot krukke, du har lavet!"],
    ["pot-admire-2", "Den er lige til at stille på hylden!"],
    ["pot-admire-3", "Wow, en ægte kunstnerkrukke!"]
  ];
  /* ---------- Inspect a pot close-up: tap on shelf, drag to spin, tap outside to put back ---------- */
  function liftPot(m) {
    dances = dances.filter(d => d.m !== m); m.position.y = m.userData.baseY; m.rotation.z = 0;
    const { sc, h, maxR } = m.userData, pivot = new T.Group();
    pivot.position.set(m.position.x, m.position.y + h * sc / 2, m.position.z); // rotate around pot center
    shelfGrp.add(pivot); pivot.add(m); m.position.set(0, -h * sc / 2, 0);
    const dir = camPosGoal.clone().sub(camTargetGoal), Dk = dir.length(); dir.normalize();
    const target = camTargetGoal.clone().addScaledVector(dir, Dk * .45), Dc = Dk * .55;
    const vh = 2 * Dc * Math.tan(T.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    // Must allow tilting so a wide bowl can show its rim: keep within screen in all orientations
    const f = Math.min(.55 * vh / Math.max(h, 2 * maxR), .7 * vw / (2 * maxR));
    inspected = { m, pivot, from: pivot.position.clone(), target, scale: f / sc, t: 0, dir: 1, vel: 0, rx: .35 };
    veil.position.copy(target).addScaledVector(dir, -(maxR * f + .4)); veil.lookAt(camPosGoal);
    Game.tone([392, 523, 659], .1, "triangle");
    if (!reducedMotion()) {
      const p = pivot.position.clone().project(camera), b = cv.getBoundingClientRect();
      Game.burst(b.left + (p.x + 1) / 2 * b.width, b.top + (1 - p.y) / 2 * b.height, "✨⭐✨");
    }
    const [key, text] = ADMIRE[Math.floor(Math.random() * ADMIRE.length)];
    if (!saidSpin) {
      Game.say(text, () => {
        if (alive && inspected && inspected.dir > 0 && !saidSpin) {
          saidSpin = true;
          Game.say("Træk med fingeren, så drejer krukken rundt.", null, "pot-spin");
        }
      }, key);
    } else Game.say(text, null, key);
  }
  function putBack() {
    if (!inspected || inspected.dir < 0) return;
    inspected.dir = -1; Game.tone([523, 392], .08, "triangle");
  }
  function stepInspect(dt) {
    if (!inspected) return;
    const v = inspected; v.t = Math.max(0, Math.min(1, v.t + dt / .55 * v.dir));
    const e = v.t * v.t * (3 - 2 * v.t);
    v.pivot.position.lerpVectors(v.from, v.target, e);
    v.pivot.scale.setScalar(1 + (v.scale - 1) * e);
    v.pivot.rotation.x = v.rx * e;
    if (!spinDrag) { v.vel *= Math.pow(.3, dt); v.pivot.rotation.y += (v.vel + .5 * e) * dt; } // coasts after flick, otherwise gently turns
    veil.material.opacity = .65 * e; veil.visible = e > .001;
    if (v.dir < 0 && v.t <= 0) { // back on shelf, keeping the side the child turned forward
      const m = v.m; v.pivot.remove(m); shelfGrp.add(m);
      m.position.set(v.from.x, m.userData.baseY, v.from.z); m.rotation.y += v.pivot.rotation.y;
      shelfGrp.remove(v.pivot); inspected = null;
    }
  }
  function moveSpin(e) {
    const now = performance.now(), dx = e.clientX - spinDrag.lx, dy = e.clientY - spinDrag.ly;
    if (Math.hypot(e.clientX - spinDrag.x, e.clientY - spinDrag.y) > 10) spinDrag.moved = true;
    inspected.pivot.rotation.y += dx * .012;
    inspected.rx = Math.max(-.6, Math.min(1.3, inspected.rx + dy * .008));
    const dtE = Math.max(1, now - spinDrag.lt) / 1000;
    spinDrag.vel = spinDrag.vel * .5 + (dx * .012 / dtE) * .5;
    spinDrag.lx = e.clientX; spinDrag.ly = e.clientY; spinDrag.lt = now;
  }

  const radiiFromSaved = k => k.r.length === K ? k.r : Array.from({ length: K }, (_, i) => k.r[Math.round(i / (K - 1) * (k.r.length - 1))]);
  function profileFromSaved(k) { return buildProfile(radiiFromSaved(k), k.H, k.hole || 0); }

  /* ---------- Pointer input ---------- */
  function toNdc(e) {
    const b = cv.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  }
  /* ---------- Camera control: two fingers (drag up/down = tilt, pinch = zoom), right-click drag, and mouse wheel ---------- */
  const camView = () => phase === "kiln" ? "kiln" : "wheel";
  function gripInfo() {
    const p = [...fingers.values()], y = p.reduce((s, q) => s + q.y, 0) / p.length;
    return { y, dist: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  }
  function startGrip() {
    const g = gripInfo(); camGrip = { y0: g.y, dist0: g.dist, tilt0: camTilt, zoom0: camZoom };
    down = false; mode = null; lastUV = null;
  }
  function moveGrip() {
    const g = gripInfo(), h = Math.max(1, cv.clientHeight);
    camTilt = Math.max(-.4, Math.min(.6, camGrip.tilt0 + (g.y - camGrip.y0) / h * 1.6));
    if (camGrip.dist0 > 20 && g.dist > 20) camZoom = Math.max(.55, Math.min(1.6, camGrip.zoom0 * camGrip.dist0 / g.dist));
    frameView(camView());
  }
  function onWheel(e) {
    if (!alive || !renderer || phase === "shelf") return;
    e.preventDefault();
    camZoom = Math.max(.55, Math.min(1.6, camZoom * Math.exp(e.deltaY * .001)));
    frameView(camView());
  }

  function onDown(e) {
    if (!alive || !renderer) return;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (phase !== "shelf" && (fingers.size >= 2 || e.button === 2)) { startGrip(); return; }
    if (camGrip) return;
    down = true; mode = null; lastUV = null; toNdc(e);
    if (phase === "shelf") { down = false; tapShelf(e); }
    if (phase === "glaze" && !color) {
      ray.setFromCamera(ndc, camera);
      if (ray.intersectObject(pot).length) Game.say("Vælg en farve først.", null, "pot-choose");
    }
  }
  function onMove(e) {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (spinDrag && inspected) moveSpin(e);
    else if (camGrip) moveGrip(); else if (down) toNdc(e);
  }
  function onUp(e) {
    fingers.delete(e.pointerId);
    if (spinDrag && inspected) {
      if (spinDrag.moved) inspected.vel = Math.max(-14, Math.min(14, performance.now() - spinDrag.lt < 120 ? spinDrag.vel : 0));
      else if (spinDrag.onPot) { inspected.vel += 7; Game.tone([523, 659, 784].map(f => f * (.8 + Math.random() * .4)), .1, "triangle"); }
      else putBack();
    }
    spinDrag = null;
    if (camGrip) { if (fingers.size === 0) camGrip = null; else startGrip(); } // new anchor so camera doesn't jump
    down = false; mode = null; lastUV = null;
  }

  function tapShelf(e) {
    ray.setFromCamera(ndc, camera);
    const h0 = ray.intersectObjects(shelfPots)[0];
    // Tapping a flower or fruit counts as tapping its pot
    let obj = h0 && h0.object; while (obj && !shelfPots.includes(obj)) obj = obj.parent;
    const hit = obj ? { object: obj } : null;
    if (inspected) { // pot shown close-up: drag = spin it, tap outside = put back
      if (inspected.dir < 0) return;
      const now = performance.now();
      spinDrag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: now, vel: 0, moved: false, onPot: !!hit && hit.object === inspected.m };
    } else if (hit) liftPot(hit.object);
  }

  const dragPlane = () => { const n = new T.Vector3(camera.position.x, 0, camera.position.z).normalize(); return new T.Plane(n, 0); };

  // Hole depth (same rule as buildProfile())
  const holeDepth = () => hole * (H - Math.min(.3, H * .22));

  // Finger inside hole pushes wall outward: inner wall forms a bowl curve from hole bottom up to finger,
  // and wall above finger is pushed out to finger. Clay conserves volume, so a wide bowl becomes shorter.
  function openBowl(d, y, yb, dt) {
    const want = Math.min(MAXR, d + WALL), bottomR = .12 + WALL;
    const yf = Math.min(H, Math.max(yb + .1, y)), jf = yf / H * (K - 1), speed = Math.min(1, dt * 4);
    let moved = 0;
    for (let j = 0; j < K; j++) {
      const yj = H * j / (K - 1);
      if (yj < yb) continue;
      let target, w = 1;
      if (yj <= yf) target = bottomR + (want - bottomR) * Math.sin((yj - yb) / (yf - yb) * Math.PI / 2);
      else { target = want; w = Math.exp(-Math.pow((j - jf) / 4, 2)); }
      if (target > r[j]) { const ny = r[j] + (target - r[j]) * w * speed; moved += ny - r[j]; r[j] = ny; }
    }
    return moved;
  }

  // Finger inside hole slides inward toward center: wall at finger and above follows inward
  // (so a flared rim can be curved back in). Clay below hole bottom is untouched.
  function pullIn(dd, y, yb) {
    const jf = Math.min(K - 1, Math.max(0, y / H * (K - 1)));
    let moved = 0;
    for (let j = 0; j < K; j++) {
      if (H * j / (K - 1) < yb) continue;
      // wide falloff so the whole flared wall straightens up (not just a lip at the top)
      const w = j >= jf ? 1 : Math.exp(-Math.pow((j - jf) / 10, 2));
      const ny = Math.max(Math.min(r[j], WALL + .15), r[j] - dd * w);
      moved += r[j] - ny; r[j] = ny;
    }
    return moved;
  }

  // Press from above: lump gets shorter and wider, and top flattens
  function pressDown(y, dt) {
    const newH = Math.max(MINH, H + (Math.max(MINH, y) - H) * Math.min(1, dt * 2.5));
    const f = Math.sqrt(H / newH), maxR = Math.max(...r), fl = Math.min(1, dt * 1.5);
    let moved = 0;
    for (let j = 0; j < K; j++) {
      let ny = Math.min(MAXR, r[j] * f);
      ny += (Math.max(ny, Math.min(MAXR, maxR * f) * .85) - ny) * fl * (j / (K - 1));
      moved += Math.abs(ny - r[j]); r[j] = ny;
    }
    return moved;
  }

  function openHint() {
    if (saidOpen) return; saidOpen = true;
    later(() => phase === "wheel" && r[K - 1] < .7 && !Game.isTalking() &&
      Game.say("Tryk i hullet og træk ud til siden, så bliver det en skål!", null, "pot-open"), 700);
  }

  function shapeClay(dt) {
    let moved = 0;
    if (down) {
      ray.setFromCamera(ndc, camera);
      const p = new T.Vector3();
      if (ray.ray.intersectPlane(dragPlane(), p)) {
        const d = Math.hypot(p.x, p.z), y = p.y, top = r[K - 1];
        const yb = H - holeDepth(), innerTop = Math.max(.02, top - WALL);
        if (!mode) {
          // What the finger does is decided where it first touches the clay, and holds for the rest of the stroke
          const center = d < Math.max(.4, top * .7) && y > H - .35 && y < H + .9;
          if (center) mode = hole < 1 ? "hole" : "inside";
          else if (hole > .3 && y > yb && y < H + .9 && d < innerTop + .1) mode = "inside";
          // Rim of an open bowl can be gripped from outside slightly above or below the rim
          else if (hole > .3 && d < top + .3 && y > H - .4 && y < H + .4) mode = "outside";
          else if (y > H + .05 && y < H + 1.4 && d < Math.max(...r) + .2) mode = "press";
          else if (y > -.1 && y < H + .05 && d <= radiusAt(r, H, Math.max(0, y)) + .06) mode = "outside";
          modeD = lastD = d;
        }
        if (mode === "hole") {
          // Hole: press center of top
          hole = Math.min(1, hole + dt * .7); moved = .6;
          if (hole >= 1) { Game.sfx.pop(); openHint(); }
          // Once hole is deep enough, or finger slides outward, switch to opening the bowl
          if (hole >= 1 || (hole > .3 && d > modeD + .15)) mode = "inside";
        } else if (mode === "inside") {
          moved += openBowl(d, y, yb, dt);
          if (d < lastD) moved += pullIn(lastD - d, y, yb);
        } else if (mode === "press") {
          if (y < H) moved += pressDown(y, dt);
        } else if (mode === "outside") {
          const kf = Math.min(K - 1, y / H * (K - 1)); // above rim counts as the rim itself
          if (kf > -1 && y < H + .5) {
            const target = Math.max(hole > .05 ? WALL + .12 : MINR * .6, Math.min(MAXR, d));
            // Pushing in (thinning) is slower than pulling out so you have to hold there a moment
            const speedOut = Math.min(1, dt * 7), speedIn = Math.min(1, dt * 2.8);
            for (let j = 0; j < K; j++) {
              const w = Math.exp(-Math.pow((j - kf) / 2.8, 2));
              const low = j < 3 ? .45 : MINR, m = Math.max(low, target);
              const ny = r[j] + (m - r[j]) * w * (m < r[j] ? speedIn : speedOut);
              moved += Math.abs(ny - r[j]); r[j] = ny;
            }
          } else mode = null;
        }
        lastD = d;
      }
    }
    if (moved > 0) {
      // light smoothing, and conserve clay volume: narrow -> tall, wide -> short
      for (let j = 1; j < K - 1; j++) r[j] = r[j] * .94 + (r[j - 1] + r[j + 1]) * .03;
      H = Math.max(MINH, Math.min(MAXH, V / meanR2(r)));
      rebuildGeometry(); frameView("wheel");
      shapeTime += dt; lastTouched = performance.now();
      if (shapeTime > 2 && $(".pw-next").hidden) showNextBtn(UI_ICONS.check, true);
      if (shapeTime > 4 && hole < .3 && !saidHole) {
        saidHole = true; later(() => phase === "wheel" && hole < .3 && Game.say("Tryk midt på toppen, så laver du et hul.", null, "pot-hole"), 900);
      }
    } else if (!saidHint && shapeTime === 0 && !blob && performance.now() - lastTouched > 12000 && !Game.isTalking()) {
      // Once only, if the child hasn't touched the clay yet
      saidHint = true;
      Game.say("Rør ved leret med fingeren.", null, "pot-hint");
    }
    // Thin as a stick? Bounce the more-clay button and mention it once
    const thin = r.filter(x => x < .5).length > K * .4;
    $(".pw-more").classList.toggle("show", thin && !blob);
    if (thin && !saidMore && !blob && performance.now() - lastTouched > 1500 && !Game.isTalking()) {
      saidMore = true;
      Game.say("Tryk på klumpen, så får du mere ler.", null, "pot-more-hint");
    }
    setGain(snd && snd.squishG, Math.min(.12, moved * 2.5));
  }

  function paintGlaze() {
    if (flood) return;
    if (!down || !color) { lastUV = null; return; }
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(pot)[0];
    if (!hit || !hit.uv) { lastUV = null; return; }
    const u = hit.uv.x * TEX, v = (1 - hit.uv.y) * TEX;
    const stroke = (g, c) => {
      g.strokeStyle = c; g.lineCap = "round"; g.lineWidth = 15;
      const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      if (!lastUV) line(u, v, u + .1, v);
      else {
        let du = u - lastUV[0]; if (du > TEX / 2) du -= TEX; if (du < -TEX / 2) du += TEX;
        const x0 = lastUV[0], x1 = x0 + du;
        line(x0, lastUV[1], x1, v);
        if (x1 < 0 || x1 > TEX) { const s = x1 < 0 ? TEX : -TEX; line(x0 + s, lastUV[1], x1 + s, v); }
      }
    };
    stroke(rawCanvas.getContext("2d"), pastel(color[1]));
    stroke(firedCanvas.getContext("2d"), color[1]);
    rawTex.needsUpdate = firedTex.needsUpdate = true;
    lastUV = [u, v];
    if (painted === 1) painted = 2;
  }

  function stepFlood(dt) {
    if (!flood) return;
    const prev = flood.t; flood.t = Math.min(1, flood.t + dt * 1.4);
    // fill from bottom up (v=0 is pot bottom = bottom of canvas)
    const y0 = TEX * (1 - flood.t), y1 = TEX * (1 - prev);
    for (const [c, col] of [[rawCanvas, pastel(flood.color[1])], [firedCanvas, flood.color[1]]]) {
      const g = c.getContext("2d"); g.fillStyle = col; g.fillRect(0, Math.floor(y0), TEX, Math.ceil(y1 - y0) + 1);
    }
    rawTex.needsUpdate = firedTex.needsUpdate = true;
    if (flood.t >= 1) {
      // subtle organic glaze variation: darker and lighter mottling
      const g = firedCanvas.getContext("2d");
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},.06)`;
        g.beginPath(); g.ellipse(Math.random() * TEX, Math.random() * TEX, 20 + Math.random() * 40, 6 + Math.random() * 12, 0, 0, 7); g.fill();
      }
      flood = null;
    }
  }

  function stepKiln(dt) {
    if (!kilnAnim) return;
    const a = kilnAnim; a.t += dt;
    const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
    const bottom = -.25, top = 14;
    if (a.t < 1.3) kiln.position.y = top + (bottom - top) * ease(a.t / 1.3);
    else if (a.t < 5.3) {
      kiln.position.y = bottom;
      if (!a.closed) { a.closed = true; Game.tone([110, 98], .14, "triangle"); setGain(snd && snd.rumbleG, .25, .4); }
      const gl = Math.min(1, (a.t - 1.3) / 1.5) * (.85 + .15 * Math.sin(a.t * 9));
      kilnWindow.material.emissiveIntensity = gl * 3; kilnLight.intensity = gl * 14;
      if (!reducedMotion()) kiln.position.x = Math.sin(a.t * 50) * .012 * gl;
      if (a.t > 4.6 && !a.fired) { a.fired = true; firePot(); }
    } else if (a.t < 6.6) {
      if (!a.ding) { a.ding = true; setGain(snd && snd.rumbleG, 0, .2); Game.tone([1568, 2093], .25, "sine"); }
      kiln.position.x = 0;
      kilnWindow.material.emissiveIntensity *= .9; kilnLight.intensity *= .9;
      kiln.position.y = bottom + (top - bottom) * ease((a.t - 5.3) / 1.3);
    } else { kiln.visible = false; kilnAnim = null; frameView("wheel"); afterKiln(); }
  }

  function stepDances(dt) {
    for (let i = dances.length - 1; i >= 0; i--) {
      const d = dances[i], m = d.m; d.t += dt;
      if (d.land) { // new pot descends onto the shelf
        const k = Math.min(1, d.t / 1.1), e = 1 - Math.pow(1 - k, 3);
        m.position.y = m.userData.baseY + (1 - e) * 4; m.rotation.y += dt * 6 * (1 - k);
        if (k >= 1) { Game.sfx.pop(); d.land = false; d.t = 0; }
        continue;
      }
      const k = Math.min(1, d.t / 1.2);
      m.position.y = m.userData.baseY + Math.abs(Math.sin(k * Math.PI * 2)) * .5 * (1 - k);
      m.rotation.y += dt * 9 * (1 - k);
      m.rotation.z = Math.sin(k * Math.PI * 4) * .15 * (1 - k);
      if (k >= 1) { m.rotation.z = 0; m.position.y = m.userData.baseY; dances.splice(i, 1); }
    }
  }

  function screenPoint(v) {
    const p = v.clone(); pot.localToWorld(p); p.project(camera);
    const b = cv.getBoundingClientRect();
    return { x: b.left + (p.x + 1) / 2 * b.width, y: b.top + (1 - p.y) / 2 * b.height };
  }

  /* ---------- Loop ---------- */
  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - (lastTime || now)) / 1000); lastTime = now;
    // Wheel speed
    const targetO = phase === "wheel" ? 7 : phase === "glaze" ? 5 : phase === "kiln" ? 2.5 : phase === "decor" ? 1 : 0;
    omega += (targetO - omega) * Math.min(1, dt * 1.5);
    angle = (angle + omega * dt) % (Math.PI * 2);
    head.rotation.y = angle; pot.rotation.y = angle;
    setGain(snd && snd.master, phase === "shelf" || phase === "decor" ? 0 : Math.min(1, omega / 7) * .9, .3);
    stepDecor(dt);

    if (phase === "wheel") { shapeClay(dt); stepBlob(dt); }
    else setGain(snd && snd.squishG, 0);
    if (phase === "glaze") { stepFlood(dt); paintGlaze(); }
    stepKiln(dt);
    stepDances(dt);
    if (phase === "shelf") stepInspect(dt);

    camPos.lerp(camPosGoal, Math.min(1, dt * 3)); camTarget.lerp(camTargetGoal, Math.min(1, dt * 3));
    camera.position.copy(camPos); camera.lookAt(camTarget);
    renderer.render(scene, camera);
  }

  function advance() {
    if (phase === "wheel") toGlaze();
    else if (phase === "glaze" && painted) toKiln();
    else if (phase === "decor") { Game.sfx.click(); $(".pw-decor").hidden = true; showNextBtn(UI_ICONS.check, false); placeOnShelf(); }
    else if (phase === "shelf") { Game.sfx.click(); newLump(false); later(() => Game.say("Her er en ny klump ler.", null, "pot-new"), 300); }
  }

  Game.register({
    id: "pottery-wheel", name: "Drejeskiven", icon: "🏺", color: "#f7c9a3",
    start(rt) {
      alive = true; timers = []; phase = "start"; angle = 0; omega = 0; lastTime = 0; down = false; dances = []; kilnAnim = null;
      preloadUrls([...Object.values(DECOR).map(p => p.img), ...Object.values(UI_ICONS).map(ic => ic.src)]);
      Game.preload(["pot-hi", "pot-hole", "pot-glaze", "pot-paint", "pot-kiln", "pot-shines", "pot-shelf", "pot-new", "pot-all", "pot-choose", "pot-hint", "pot-more", "pot-more-hint", "pot-open", "pot-spin", ...ADMIRE.map(a => a[0]), ...DECOR_AUDIO]);
      rt.innerHTML = `<div class="pw"><canvas class="pw-cv"></canvas><div class="pw-wait">${imgTag(UI_ICONS.amphora.src, UI_ICONS.amphora.fb)}</div>
        <div class="pw-colors" hidden>${COLORS.map((f, i) => f ? `<button data-i="${i}" style="background:${f[1]}" aria-label="${f[2]}"></button>` : `<i class="pw-break"></i>`).join("")}</div>
        <div class="pw-decor" hidden></div>
        <button class="pw-next" hidden>${imgTag(UI_ICONS.check.src, UI_ICONS.check.fb)}</button>
        <button class="pw-more" hidden aria-label="Mere ler"><i></i></button>
        <button class="pw-shelf-btn" hidden aria-label="Se hylden">${imgTag(UI_ICONS.amphora.src, UI_ICONS.amphora.fb)}</button></div>`;
      root = rt.querySelector(".pw"); cv = $(".pw-cv");
      bindImgFallback(root);
      $(".pw-next").addEventListener("click", advance);
      $(".pw-more").addEventListener("click", addMoreClay);
      $(".pw-shelf-btn").addEventListener("click", () => { Game.sfx.click(); showShelf(false); });
      $(".pw-colors").querySelectorAll("button").forEach(b => b.addEventListener("click", () => pickColor(+b.dataset.i, b)));
      cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
      cv.addEventListener("pointerup", onUp); cv.addEventListener("pointercancel", onUp);
      cv.addEventListener("wheel", onWheel, { passive: false });
      fingers = new Map(); camGrip = null; camTilt = 0; camZoom = 1; inspected = spinDrag = veil = null; saidSpin = false;
      addEventListener("resize", resize);
      startSound();
      Game.three().then(mod => {
        if (!alive) return;
        T = mod; $(".pw-wait").remove();
        buildScene(); resize();
        const deep = Game.deep;
        newLump(!deep);
        if (deep === "glaze" || deep === "kiln" || deep === "decor" || deep === "bowl") {
          // test: "decor" = tall vase ready for flowers, "bowl" = wide bowl ready for fruit
          for (let j = 0; j < K; j++) { const t = j / (K - 1); r[j] = deep === "bowl" ? .55 + .75 * Math.pow(t, .7) : deep === "decor" ? .55 + .2 * Math.sin(t * Math.PI) - .12 * t : .75 + .35 * Math.sin(t * Math.PI * 1.3); }
          hole = 1; H = Math.max(MINH, Math.min(MAXH, V / meanR2(r))); rebuildGeometry(); toGlaze();
          if (deep === "kiln") { pickColor(4, $(".pw-colors button[data-i='4']")); later(toKiln, 1500); }
          if (deep === "decor" || deep === "bowl") {
            pickColor(deep === "decor" ? 4 : 2, $(`.pw-colors button[data-i='${deep === "decor" ? 4 : 2}']`));
            later(() => { phase = "kiln"; $(".pw-colors").hidden = true; firePot(); showDecor(decorKind(r, H, hole)); }, 1000);
          }
        } else if (deep === "shelf") showShelf(false);
        else if (deep === "hole") { hole = 1; saidOpen = true; rebuildGeometry(); } // test: lump with hole, ready to open into a bowl
        camPos.copy(camPosGoal); camTarget.copy(camTargetGoal);
        raf = requestAnimationFrame(loop);
      }, () => { if (alive) { const v = $(".pw-wait"); if (v) { v.style.animation = "none"; setIcon(v, UI_ICONS.confused); } } });
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      stopSound();
      if (renderer) {
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
        if (envTex) envTex.dispose();
        renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
      }
      if (peelTex) { peelTex.dispose(); peelTex = null; }
      Object.values(appleTex).forEach(t => t.dispose()); appleTex = {};
      if (seedTexCache) { seedTexCache.dispose(); seedTexCache = null; }
      renderer = scene = camera = pot = null; rawTex = firedTex = null; blob = merge = null;
    }
  });
})();
