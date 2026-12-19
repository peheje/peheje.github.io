// Game: Glider — a little fox with a colorful paraglider glides over an archipelago (real 3D with three.js).
// Style: "storybook" — stepped toon shading, plum outlines, pastel colors, and lilac shadows.
// 1) The fox stands on top of the mountain. Tap to run, unfold the wing, and jump off.
// 2) Hold left or right on the screen to turn. High on the screen leans back for slow gliding;
//    low on the screen leans forward to dive and gain speed (descending faster).
//    Sparkling updrafts lift the fox high; you can fly through the clouds.
//    Stars in the air can be caught: one is always placed ahead of the fox, and nearby stars magnetize in.
//    Soft background music brightens with altitude, ducks under speech, and 🎵 toggles it off.
// 3) The fox gradually descends and lands (on grass, beach, or water).
//    Tap to summon a whirlwind that lifts the fox back into the air.
// No lose state: you can never crash, only land.
(function () {
  const ARCHIPELAGO_R = 1150, WORLD_SIZE = 2600; // archipelago radius and terrain size
  const BASE_SPEED = 10.5;                       // base forward speed
  const SINK_RATE = 1.15;                        // steady descent rate without speed/lift
  const UPDRAFT_LIFT = 9.5;                      // lift strength of thermal columns
  const TURN_RATE = 1.2;                         // turn speed (rad/s)
  const CEILING = 125;                           // max altitude where updrafts stop lifting
  const PEAK = { x: -18, z: -26 };               // mountain peak starting point
  const SUN_DIR = [-.25, .93, -.26];             // high sun direction so shadows stay compact on slopes
  const UPDRAFTS = [
    [34, -62], [-72, 18], [58, 38], [-22, 84], [104, -12], [-112, -64],
    [-310, 230], [-620, 480], [-510, 560], [-740, 390],
    [340, 90], [680, 180], [790, 290], [740, 40],
    [120, -340], [240, -680], [380, -760], [110, -740]
  ];
  const PIVOT_Y = 4.6;                           // fox hangs and swings around this point under the wing
  const CELLS = 7, SUBDIVS = 2, CHORD_SEGS = 6, SPAN = 1.0, ARC_R = 3.6, TOP_H = 4.9; // wing geometry
  const WING_COLORS = ["#ff8a7a", "#ffb877", "#ffe07a", "#9ee39a", "#7cc8f2", "#a99cf2", "#f59ac8"];
  const OUTLINE_COLOR = "#3d2b3d";               // plum outline color
  const HORIZON = "#ffe4c8";
  const SAVE_STARS = "lk-glider-stars";
  const SAVE_VISITED = "lk-glider-visited";
  const SAVE_MUSIC = "lk-glider-music";
  const WINDMILL_ICON = `<svg viewBox="0 0 24 24" width="1em" height="1em" style="display:block"><path d="M12 12 9 3.5a3 3 0 0 1 5.5 0Z" fill="#ffe07a" stroke="#3d2b3d" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 12 20.5 9a3 3 0 0 1 0 5.5Z" fill="#7cc8f2" stroke="#3d2b3d" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 12 15 20.5a3 3 0 0 1-5.5 0Z" fill="#ff8a7a" stroke="#3d2b3d" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 12 3.5 15a3 3 0 0 1 0-5.5Z" fill="#9ee39a" stroke="#3d2b3d" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#8b5e4a" stroke="#3d2b3d" stroke-width="1.2"/></svg>`;
  const LANDMARK_DEFS = [
    { id: "lighthouse", icon: { src: "images/glider/tokyo-tower.svg", fb: "🗼" }, color: "#ff8a7a", req: 10,  x: 52,   z: 118, radius: 28, newKey: "glide-new-lighthouse", newText: "Se! Der er kommet et fyrtårn på øen!",        landKey: "glide-at-lighthouse", landText: "Hej fyrtårn! Se hvordan lyset drejer rundt!", emoji: "✨⭐🌊✨⭐" },
    { id: "campfire",   icon: { src: "images/pottery-wheel/fire.svg", fb: "🔥" }, color: "#ffb877", req: 25,  x: -50,  z: 58,  radius: 28, newKey: "glide-new-campfire",   newText: "Se! Der er kommet et lejrbål på øen!",        landKey: "glide-at-campfire",   landText: "Hej lejrbål! Her er dejligt varmt!",          emoji: "🔥✨⭐🔥✨" },
    { id: "windmill",   icon: { html: WINDMILL_ICON }, color: "#9ee39a", req: 45,  x: 75,   z: 57,  radius: 28, newKey: "glide-new-windmill",   newText: "Se! Der er kommet en vindmølle på bakken!",   landKey: "glide-at-windmill",   landText: "Hej vindmølle! Se hvor hurtigt den drejer!",  emoji: "🌬️✨🌼⭐✨" },
    { id: "balloon",    icon: { src: "images/balloon-pop/balloon.svg", fb: "🎈" }, color: "#f59ac8", req: 70,  x: 76,   z: -80, radius: 28, newKey: "glide-new-balloon",    newText: "Se! Der er kommet en stor luftballon på øen!", landKey: "glide-at-balloon",    landText: "Hej luftballon! Den hopper af glæde!",        emoji: "🎈✨⭐🎈✨" },
    { id: "sailboat",   icon: { src: "images/memory-game/boat.svg", fb: "⛵" }, color: "#7cc8f2", req: 100, x: -128, z: 52,  radius: 30, newKey: "glide-new-sailboat",   newText: "Se! Der er kommet en sejlbåd ved stranden!",  landKey: "glide-at-sailboat",   landText: "Hej sejlbåd! God vind på vandet!",            emoji: "⛵💧✨⭐🌊" }
  ];
  // 10 locations across all 4 islands that the rainbow sky ring hops between
  const RING_SPOTS = [
    [48, 102], [-54, 62], [74, 48], [72, -74],
    [-620, 480], [-750, 390], [680, 180], [790, 290], [240, -680], [370, -760]
  ];
  const PRAISE = ["praise-0", "praise-1", "praise-2", "praise-3", "praise-4"];
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  const FOX_ICON = "🦊";
  const UI_ICONS = {
    fox: { src: "images/find-animal/fox.svg", fb: FOX_ICON },
    star: { src: "images/memory-game/star.svg", fb: "⭐" },
    rainbow: { src: "images/ice-cream-shop/rainbow.svg", fb: "🌈" },
    music: { src: "images/glider/musical-note.svg", fb: "🎵" },
    muted: { src: "images/glider/muted-speaker.svg", fb: "🔇" },
    whirlwind: { src: "images/soda-maker/cyclone.svg", fb: "🌀" },
    confused: { src: "images/pottery-wheel/confused-face.svg", fb: "😕" }
  };

  Game.css("css-glider", `
    .gl{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#7cb8ee,#ffe4c8)}
    .gl-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
    .gl-img{display:block;width:1em;height:1em;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .gl-wait{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;
      background:linear-gradient(#7cb8ee,#ffe4c8);transition:opacity .28s ease-out}
    .gl-wait.done{opacity:0;pointer-events:none}
    .gl-wait-icon{font-size:clamp(60px,14vh,128px);line-height:1;animation:gl-glide 2s ease-in-out infinite}
    .gl-bar{width:min(340px,74vw);height:26px;border-radius:999px;background:rgba(255,250,240,.92);
      border:3px solid #3d2b3d;box-shadow:0 5px 0 rgba(61,43,61,.24);padding:3px;box-sizing:border-box;overflow:hidden}
    .gl-bar-fill{height:100%;width:6%;border-radius:999px;
      background:linear-gradient(90deg,#ff8a7a,#ffb877,#ffe07a,#9ee39a,#7cc8f2);
      transition:width .2s ease-out;position:relative}
    .gl-bar-fill::after{content:"";position:absolute;left:6px;right:6px;top:2px;height:42%;border-radius:999px;background:rgba(255,255,255,.45)}
    @keyframes gl-glide{0%,100%{transform:translateY(-12px) rotate(-6deg)}50%{transform:translateY(12px) rotate(6deg)}}
    .gl-btn{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);
      width:clamp(84px,14vh,130px);aspect-ratio:1;border-radius:50%;background:var(--card);
      box-shadow:0 6px 0 rgba(61,43,61,.3);display:flex;align-items:center;justify-content:center;
      font-size:clamp(46px,8vh,74px);line-height:1;animation:gl-hop 1.4s ease-in-out infinite}
    .gl-btn[hidden]{display:none}
    .gl-btn,.gl-music,.gl-stamps,.gl-compass{padding:0;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif}
    .gl-btn:active{transform:translateX(-50%) translateY(4px)}
    @keyframes gl-hop{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.1)}}
    .gl-stars{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));display:flex;align-items:center;gap:.25em;
      padding:8px 18px;border-radius:40px;background:rgba(255,250,240,.84);box-shadow:0 4px 0 rgba(61,43,61,.2);
      font:700 clamp(24px,4.2vh,38px)/1.1 var(--display,system-ui);color:#7a5200;pointer-events:none}
    .gl-stars.pop{animation:gl-pop .5s ease-out}
    .gl-music{position:absolute;top:calc(2vh + clamp(50px,7.5vh,66px) + 10px + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      width:clamp(58px,8vh,74px);aspect-ratio:1;border-radius:50%;background:rgba(255,250,240,.84);box-shadow:0 4px 0 rgba(61,43,61,.2);
      display:flex;align-items:center;justify-content:center;font-size:clamp(26px,4.2vh,38px);line-height:1}
    .gl-music.off{opacity:.55;filter:grayscale(1)}
    .gl-music:active{transform:translateY(3px)}
    .gl-stamps{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);
      display:flex;align-items:center;gap:7px;padding:6px 11px;border-radius:40px;
      background:rgba(255,250,240,.82);box-shadow:0 4px 0 rgba(61,43,61,.2);pointer-events:none}
    .gl-stamp{position:relative;width:clamp(32px,5vh,44px);aspect-ratio:1;border-radius:50%;
      display:flex;align-items:center;justify-content:center;font-size:clamp(18px,3vh,26px);line-height:1;
      background:rgba(255,255,255,.55);opacity:.3;filter:grayscale(1);transition:transform .3s ease-out,opacity .3s,filter .3s}
    .gl-stamp.new{opacity:1;filter:none;background:#fff7d6;box-shadow:0 0 0 3px #ffd23f;animation:gl-pulse 1.5s ease-in-out infinite}
    .gl-stamp.found{opacity:1;filter:none;background:var(--gl-c,#ffe07a);box-shadow:0 2px 0 rgba(61,43,61,.2)}
    .gl-stamp-star{display:none;position:absolute;right:-4px;bottom:-4px;width:12px;height:12px;font-size:12px;line-height:1;
      filter:drop-shadow(0 1px 1px rgba(61,43,61,.4));pointer-events:none}
    .gl-stamp.found .gl-stamp-star{display:block}
    .gl-stamp.pop{animation:gl-pop .55s ease-out}
    .gl-compass{position:absolute;top:calc(2vh + clamp(46px,7vh,60px) + 10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);
      display:flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;
      background:rgba(255,250,240,.86);box-shadow:0 4px 0 rgba(61,43,61,.2);pointer-events:none;transition:opacity .25s,background .25s}
    .gl-compass[hidden]{display:none}
    .gl-compass.near{background:#fff3b8;box-shadow:0 0 0 3px #ffd23f,0 4px 0 rgba(61,43,61,.2);animation:gl-pulse-c 1.1s ease-in-out infinite}
    .gl-compass-icon{font-size:clamp(22px,3.6vh,30px);line-height:1}
    .gl-compass-arrow{width:clamp(22px,3.4vh,28px);height:clamp(22px,3.4vh,28px);display:flex;align-items:center;justify-content:center;
      color:#3d2b3d;transition:transform .08s linear}
    .gl-compass-arrow svg{width:100%;height:100%;display:block}
    @media (max-width:560px){
      .gl-stamps{gap:4px;padding:5px 7px}
      .gl-stamp{width:28px;font-size:16px}
      .gl-stars{padding:6px 12px;font-size:22px}
      .gl-compass{padding:5px 11px;gap:6px}
    }
    @keyframes gl-pop{40%{transform:scale(1.3)}}
    @keyframes gl-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
    @keyframes gl-pulse-c{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.08)}}
    @media (prefers-reduced-motion:reduce){.gl-wait-icon,.gl-btn,.gl-stars.pop,.gl-stamp.new,.gl-stamp.pop,.gl-compass.near{animation:none}}
  `);

  let T, root, alive, timers, raf, cv, renderer, scene, camera, envTex, sunLight, skyMesh, timeU, gradient, paintTex;
  let fox, rig, innerRig, foxPivot, body, head, foxEyes = [], ears = [], legs = [], tail, tailPivot, scarf;
  let wingGeo, wingMesh, lineGeo, trails, windLines, updraftPts, updraftData, whirlPts, skimPts, cloudGrp, birds, stars, landmarks = [], skyRing = null;
  let textures = [], matCache = {};
  let phase, pos, yaw, yawVel, vy, speed, bank, phaseTime, lastTime, landedIn, landedAt = 0, waitUp = 700, lookYaw = 0, lookPitch = 0, camPos, camLook, camRoll, fov, fovKick;
  let folded = 1, swingR = { x: 0, v: 0 }, swingP = { x: 0, v: 0 }, tailS = { x: 0, v: 0 }, inUpdraft = false, blink = 0, nextBlink = 3;
  let finger = null, keys = { left: false, right: false, down: false, up: false, dive: false }, steer = 0, steerTime = 0, flyTime = 0;
  let lean = 0, bodyLean = 0, bodyHop = 0, skimEff = 0, cloudEff = 0; // lean forward (+) / back (-) + ground/cloud effect
  let said = {}, liftCount = 0, starCount = 0, idleVoice = 0, nextAhead = 0, visited = new Set(), recentRings = [];
  let audio = null, musicOn = true;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const $ = s => root.querySelector(s);
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="gl-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
  const iconTag = (icon, cls = "") => icon.html || imgTag(icon.src, icon.fb, cls);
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
    if (!el || !icon) return;
    el.innerHTML = iconTag(icon, cls);
    if (icon.src) bindImgFallback(el);
  };

  /* ---------- Archipelago: starter island + 3 large distinct islands ---------- */
  const ISLANDS = [
    { id: "meadow",  x: 0,    z: 0,    r: 175 },
    { id: "desert",  x: -620, z: 480,  r: 340 },
    { id: "volcano", x: 680,  z: 180,  r: 340 },
    { id: "snow",    x: 240,  z: -680, r: 340 }
  ];
  function biome(x, z) {
    let best = ISLANDS[0], bd = 1e9;
    for (const isl of ISLANDS) { const d = Math.hypot(x - isl.x, z - isl.z) / isl.r; if (d < bd) { bd = d; best = isl; } }
    return best.id;
  }
  function canyon(x, z, x1, z1, x2, z2, width, depth) {
    const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1);
    const d = Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
    return depth * (1 - ss(0, width, d));
  }
  function terrainHeight(x, z) {
    const n = fbm(x * .005 + 7, z * .005 + 3) - .5;

    // 1) Starter island (smallest, round; all 5 landmarks stand safely on land)
    const d1 = Math.hypot(x, z) / ISLANDS[0].r + n * .32;
    const isl1 = 1 - ss(.72, 1.02, d1);
    const dx = x - PEAK.x, dz = z - PEAK.z;
    const peak1 = Math.min(48, 56 * Math.exp(-(dx * dx + dz * dz) / (2 * 27 * 27)) * (.88 + .24 * fbm(x * .04, z * .04)));
    const hill2 = 24 * Math.exp(-((x - 70) ** 2 + (z - 55) ** 2) / (2 * 22 * 22));
    const meadowH = (2.5 + 11 * fbm(x * .018, z * .018) + 5 * ss(.45, .8, fbm(x * .05 + 11, z * .05)) + peak1 + hill2)
      - canyon(x, z, 18, -95, 42, 20, 20, 22);

    // 2) Dune & canyon continent (curved peninsula with sand dunes, flat mesa, and deep canyon)
    const ox = x - ISLANDS[1].x, oz = z - ISLANDS[1].z;
    const u2 = ox * .78 + oz * .62, v2 = -ox * .62 + oz * .78 - Math.sin(u2 * .005) * 70;
    const d2 = Math.hypot(u2 / 390, v2 / 225) + n * .22;
    const isl2 = 1 - ss(.70, 1.02, d2);
    const dunes = 6 + 12 * Math.sin(u2 * .032 + fbm(x * .012, z * .012) * 3.5) + 8 * fbm(x * .014, z * .014);
    const mesa = 62 * (1 - ss(45, 95, Math.hypot(ox + 95, oz - 55)));
    const spire2 = 74 * Math.exp(-((ox - 125) ** 2 + (oz + 70) ** 2) / (2 * 45 * 45));
    const desertH = dunes + mesa + spire2 - canyon(x, z, -760, 350, -480, 610, 38, 42);

    // 3) Volcano atoll (crescent with open western lagoon and tall crater ridges)
    const vx = x - ISLANDS[2].x, vz = z - ISLANDS[2].z, dv = Math.hypot(vx, vz), va = Math.atan2(vz, vx);
    const lagoon = Math.max(0, -Math.cos(va + .25)); // opening toward west
    const d3 = Math.abs(dv - 195) / 135 + lagoon * .55 + n * .22;
    const isl3 = 1 - ss(.68, 1.04, d3);
    const ridge3 = 88 * Math.exp(-((dv - 200) ** 2) / (2 * 42 * 42)) * (.65 + .45 * Math.cos(va - .4) + .25 * fbm(x * .025, z * .025));
    const sideCrater = 52 * Math.exp(-((vx - 110) ** 2 + (vz + 130) ** 2) / (2 * 45 * 45)) - 38 * Math.exp(-((vx - 110) ** 2 + (vz + 130) ** 2) / (2 * 16 * 16));
    const volcanoH = 5 + 10 * fbm(x * .016, z * .016) + Math.max(0, ridge3) + sideCrater - canyon(x, z, 720, 40, 890, 260, 34, 46);

    // 4) Alpine & fjord island (jagged fjords + tall alpine peaks up to ~105m and deep valleys)
    const sx = x - ISLANDS[3].x, sz = z - ISLANDS[3].z, sd = Math.hypot(sx, sz), sa = Math.atan2(sz, sx);
    const fjordShape = 1 + .32 * Math.cos(3 * sa + .7) + .18 * Math.sin(5 * sa - .4);
    const d4 = sd / (300 * fjordShape) + n * .20;
    const isl4 = 1 - ss(.70, 1.02, d4);
    const alp1 = 98 * Math.exp(-((sx + 55) ** 2 + (sz + 65) ** 2) / (2 * 48 * 48));
    const alp2 = 86 * Math.exp(-((sx - 85) ** 2 + (sz - 30) ** 2) / (2 * 44 * 44));
    const alp3 = 72 * Math.exp(-((sx - 10) ** 2 + (sz + 130) ** 2) / (2 * 38 * 38));
    const snowRidge = (alp1 + alp2 + alp3) * (.78 + .4 * Math.abs(fbm(x * .03, z * .03) - .5) * 2);
    const snowH = 5 + 12 * fbm(x * .015, z * .015) + snowRidge - canyon(x, z, 110, -560, 370, -790, 36, 52);

    return Math.max(
      -12 + (meadowH + 12) * isl1,
      -12 + (desertH + 12) * isl2,
      -12 + (volcanoH + 12) * isl3,
      -12 + (snowH + 12) * isl4
    );
  }
  function hash(i, j) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + 1013904223) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise2d(x, z) {
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z) { let s = 0, a = .5, f = 1; for (let o = 0; o < 4; o++) { s += a * noise2d(x * f, z * f); f *= 2.03; a *= .5; } return s / .9375; }
  const groundY = (x, z) => Math.max(0, terrainHeight(x, z)); // land or water surface
  function flatness(x, z) {
    const gx = (terrainHeight(x + 1, z) - terrainHeight(x - 1, z)) / 2, gz = (terrainHeight(x, z + 1) - terrainHeight(x, z - 1)) / 2;
    return 1 / Math.sqrt(1 + gx * gx + gz * gz); // 1 = flat
  }
  // Direction with the most open air ahead (used at launch and after whirlwind lift)
  function openDirection(x, z, y) {
    let best = 0, bestV = -1e9;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
      let maxH = -99; for (let s = 6; s <= 60; s += 6) maxH = Math.max(maxH, groundY(x + sx * s, z + sz * s));
      const inward = -(sx * x + sz * z) / (Math.hypot(x, z) + 1); // prefer flying back toward the island
      const v = (y - maxH) + inward * 6;
      if (v > bestV) { bestV = v; best = a; }
    }
    return best;
  }

  /* ---------- Style: toon materials, outlines, and shader wind ---------- */
  // All plants, the flag, and outlines sway in the same wind (phase-shifted by position).
  function applyStyle(mat, o = {}) {
    const sway = o.sway || 0, thick = o.thick || 0, flag = !!o.flag;
    mat.customProgramCacheKey = () => `gl-${sway}-${thick}-${flag}`;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          ${flag ? "transformed.z += sin(position.x * 3.0 - uTime * 7.0) * 0.16 * position.x + sin(position.y * 4.0 - uTime * 5.0) * 0.04 * position.x;" : ""}
          ${thick ? `transformed += normalize(normal) * ${thick.toFixed(4)};` : ""}`)
        .replace("#include <project_vertex>", `
          vec4 mvPosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
            vec3 rootV = instanceMatrix[3].xyz;
          #else
            vec3 rootV = vec3(0.0);
          #endif
          ${sway ? `{
            vec3 rw = (modelMatrix * vec4(rootV, 1.0)).xyz;
            float hh = max((modelMatrix * mvPosition).y - rw.y, 0.0);
            float ph = uTime * 1.6 + rw.x * 0.09 + rw.z * 0.06;
            float sv = (sin(ph) * 0.6 + sin(ph * 2.7 + 1.3) * 0.25 + 0.4) * ${sway.toFixed(4)} * hh * hh;
            mvPosition.x += sv * 0.8; mvPosition.z += sv * 0.45;
          }` : ""}
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;`);
    };
    return mat;
  }
  function toon(color, o = {}) {
    const k = color + JSON.stringify(o);
    if (!matCache[k]) matCache[k] = applyStyle(new T.MeshToonMaterial({ color, gradientMap: gradient, side: o.side || T.FrontSide, vertexColors: !!o.vc }), o);
    return matCache[k];
  }
  function outline(thick, o = {}) {
    const k = "outline" + thick + JSON.stringify(o);
    if (!matCache[k]) matCache[k] = applyStyle(new T.MeshBasicMaterial({ color: OUTLINE_COLOR, side: T.BackSide }), { ...o, thick });
    return matCache[k];
  }

  /* ---------- Textures ---------- */
  function dotTex() {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; textures.push(t); return t;
  }
  function painterlyTex() {
    // Subtle hand-painted storybook texture (seamless brush strokes + soft paper grain) for trees, rocks, and landmarks
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "#f7f5f2"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * 128, y = Math.random() * 128, w = 8 + Math.random() * 22, h = 2 + Math.random() * 6;
      const light = Math.random() > .45 ? "rgba(255,255,255,0.14)" : "rgba(95,75,110,0.09)";
      g.fillStyle = light;
      for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) g.fillRect(x + ox, y + oy, w, h);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = T.SRGBColorSpace;
    textures.push(t); return t;
  }
  function terrainMat() {
    const mat = new T.MeshToonMaterial({ color: "#ffffff", gradientMap: gradient, vertexColors: true });
    mat.customProgramCacheKey = () => "gl-terrain-tex";
    mat.onBeforeCompile = sh => {
      sh.vertexShader = "varying vec3 vWPos; varying vec3 vWNorm;\n" + sh.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vWPos = position;
          vWNorm = normalize(normal);`);
      sh.fragmentShader = `varying vec3 vWPos; varying vec3 vWNorm;
        float glH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float glN(vec2 p){
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(glH(i), glH(i + vec2(1.0, 0.0)), f.x), mix(glH(i + vec2(0.0, 1.0)), glH(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        ` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          float n1 = glN(vWPos.xz * 0.24);
          float n2 = glN(vWPos.xz * 1.10);
          float n3 = glN(vWPos.xz * 0.055);
          float steep = smoothstep(0.86, 0.56, vWNorm.y);
          float flatA = 1.0 - steep;
          // Flat terrain: painted brush strokes, fine grass/sand ripples, and subtle color variation
          float ripple = sin(dot(vWPos.xz, vec2(0.52, 0.34)) + n1 * 3.2) * 0.035;
          float flatTex = (n1 - 0.5) * 0.11 + (n2 - 0.5) * 0.08 + (n3 - 0.5) * 0.07 + ripple;
          // Steep cliffs: horizontal rock strata and rough stone grain
          float strata = sin(vWPos.y * 0.85 + n3 * 5.5) * 0.075 + sin(vWPos.y * 2.1 + n1 * 3.0) * 0.035;
          float cliffTex = strata + (n2 - 0.5) * 0.14;
          float shore = smoothstep(1.8, 0.0, vWPos.y);
          diffuseColor.rgb *= (1.0 + flatA * flatTex + steep * cliffTex) * mix(1.0, 0.89, shore * 0.7);`);
    };
    return mat;
  }

  /* ---------- Sound: reactive flight audio & ambient music ---------- */
  // wind:    rushing air that rises in volume and pitch with speed
  // swish:   bright whoosh when the fox swings under the wing or turns sharply
  // flutter: fabric fluttering (faster and louder at high speed and in turns)
  // chime:   soft shimmering chord inside updrafts and whirlwinds
  function startAudio() {
    try {
      const ac = Game.audio(), n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < n; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 6; }
      const white = ac.createBuffer(1, n, ac.sampleRate), h = white.getChannelData(0);
      for (let i = 0; i < n; i++) h[i] = Math.random() * 2 - 1;
      const master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
      const src = (bf) => { const s = ac.createBufferSource(); s.buffer = bf; s.loop = true; s.start(); return s; };
      const filter = (type, f, q) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
      const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
      const brown = src(buf), bright = src(white);
      const vF = filter("bandpass", 400, .6), vG = gain(0); brown.connect(vF).connect(vG).connect(master);
      const sF = filter("bandpass", 1800, .9), sG = gain(0); bright.connect(sF).connect(sG).connect(master);
      const fF = filter("bandpass", 260, 2.2), fMod = gain(.5), fG = gain(0); brown.connect(fF).connect(fMod).connect(fG).connect(master);
      const lfo = ac.createOscillator(); lfo.type = "triangle"; lfo.frequency.value = 9;
      const lfoG = gain(.5); lfo.connect(lfoG).connect(fMod.gain); lfo.start();
      const kG = gain(0), kTrem = gain(.6); kTrem.connect(kG).connect(master);
      const trem = ac.createOscillator(); trem.frequency.value = 5.5; const tremG = gain(.4); trem.connect(tremG).connect(kTrem.gain); trem.start();
      const tones = [523.25, 659.25, 783.99, 1046.5].map((f, i) => {
        const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f; o.detune.value = (i - 1.5) * 4;
        const g = gain(.25 / (i + 1)); o.connect(g).connect(kTrem); o.start(); return o;
      });
      // Music: a soft pad of chords through a lowpass filter that opens up with altitude,
      // plus sparse bell notes that chime more often high up. Ducks under speech.
      const mG = gain(0), mF = filter("lowpass", 500, .5); mF.connect(mG); mG.connect(master);
      const bell = gain(1); bell.connect(mG);
      audio = { ac, master, vF, vG, sF, sG, fG, lfo, kG, mG, mF, bell, nextChord: ac.currentTime + .3, chordIdx: 0, nextBell: ac.currentTime + 3,
        sources: [brown, bright, lfo, trem, ...tones] };
    } catch (e) { audio = null; }
  }
  // C major: C(add9) - Am7 - Fmaj7 - G(sus)
  const CHORDS = [[130.81, 196, 293.66, 329.63], [110, 164.81, 261.63, 392], [87.31, 174.61, 220, 329.63], [98, 146.83, 293.66, 392]];
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const CHORD_LEN = 7;
  function stepMusic(altF) {
    const ac = audio.ac, now = ac.currentTime;
    if (audio.nextChord < now + .5) {
      const t0 = Math.max(audio.nextChord, now), dur = CHORD_LEN + 3.5;
      CHORDS[audio.chordIdx++ % CHORDS.length].forEach((f, i) => {
        for (const [type, det, v] of [["sine", 0, .05], ["triangle", 7, .018]]) {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = type; o.frequency.value = f; o.detune.value = det * (i % 2 ? 1 : -1);
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 2.2);
          g.gain.setValueAtTime(v, t0 + CHORD_LEN); g.gain.linearRampToValueAtTime(0, t0 + dur);
          o.connect(g).connect(audio.mF); o.start(t0); o.stop(t0 + dur + .1);
        }
      });
      audio.nextChord = t0 + CHORD_LEN;
    }
    if (audio.nextBell < now) {
      // High up: more frequent and brighter bell notes
      const n = PENTA.length, low = Math.floor(altF * 3), f = PENTA[low + Math.floor(Math.random() * (n - 3))];
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * 2;
      const g2 = ac.createGain(); g2.gain.value = .25;
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(.035, now + .02); g.gain.exponentialRampToValueAtTime(.0005, now + 2.6);
      o.connect(g); o2.connect(g2).connect(g); g.connect(audio.bell);
      o.start(now); o2.start(now); o.stop(now + 2.7); o2.stop(now + 2.7);
      audio.nextBell = now + (3.4 - altF * 2) * (.6 + Math.random() * .8);
    }
  }
  function setMusic(on) {
    musicOn = on;
    try { localStorage.setItem(SAVE_MUSIC, on ? "1" : "0"); } catch (e) {}
    const b = root && $(".gl-music");
    if (b) {
      b.classList.toggle("off", !on);
      const icon = on ? UI_ICONS.music : UI_ICONS.muted;
      if (b.dataset.icon !== icon.src) { b.dataset.icon = icon.src; setIcon(b, icon); }
    }
  }
  function stepAudio() {
    if (!audio) return;
    const ac = audio.ac, now = ac.currentTime, set = (param, v, tau = .15) => { try { param.setTargetAtTime(v, now, tau); } catch (e) {} };
    const flying = phase === "fly", whirling = phase === "whirl";
    const fn = clamp((speed - 5) / 28, 0, 1);           // 0 = slow, 1 = fast / dive
    const swing = Math.abs(swingR.v) + Math.abs(swingP.v);
    set(audio.vG.gain, flying ? .02 + fn * fn * .16 + Math.max(0, -vy - 2.5) * .009 + skimEff * .04 : whirling ? .1 : 0, .2);
    set(audio.vF.frequency, flying ? 260 + fn * 820 : 700, .25);
    set(audio.sG.gain, flying ? Math.min(.09, swing * .05 + Math.abs(yawVel) * .025) : 0, .08);
    set(audio.sF.frequency, 1300 + Math.min(1500, swing * 900), .1);
    set(audio.fG.gain, flying ? .015 + Math.abs(steer) * .05 + Math.max(0, fn - .55) * .12 : whirling ? .03 : 0, .2);
    set(audio.lfo.frequency, 6 + fn * 14 + Math.abs(steer) * 4, .2);
    set(audio.kG.gain, (flying && inUpdraft) || whirling ? .05 : 0, inUpdraft || whirling ? .4 : .8);
    // Music: altitude (0 at ground, 1 high up) controls brightness
    const altF = pos ? clamp((pos.y - groundY(pos.x, pos.z)) / 55, 0, 1) : 0;
    stepMusic(altF);
    // Background music ducks softly while speech is playing
    const talking = Game.isTalking();
    const mVol = !musicOn ? 0 : (flying || whirling ? .45 : .3) * (talking ? .08 : 1);
    set(audio.mG.gain, mVol, talking ? .08 : 1.5);
    set(audio.mF.frequency, 420 + altF * altF * 2600, .8);
  }
  function stopAudio() {
    if (!audio) return;
    audio.sources.forEach(s => { try { s.stop(); } catch (e) {} });
    try { audio.master.disconnect(); } catch (e) {}
    audio = null;
  }

  /* ---------- Scene ---------- */
  const srgb = hex => { const v = parseInt(hex.slice(1), 16); return new T.Vector3((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };

  function skyMat() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { top: { value: srgb("#6fb0ec") }, horizon: { value: srgb(HORIZON) }, sea: { value: srgb("#5bb0c9") },
        sunColor: { value: srgb("#fff1d0") }, sunDir: { value: new T.Vector3(...SUN_DIR).normalize() } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // Computed directly in sRGB so the horizon matches the fog color seamlessly
      fragmentShader: `uniform vec3 top, horizon, sea, sunColor, sunDir; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float y = d.y;
          vec3 c = y > 0.0 ? mix(horizon, top, pow(y, 0.55)) : mix(horizon, sea, pow(min(-y * 5.0, 1.0), 0.6));
          c = mix(c, vec3(1.0, 0.86, 0.9), smoothstep(0.25, 0.0, abs(y - 0.06)) * 0.18); // pink band above horizon
          float s = max(dot(d, sunDir), 0.0);
          c += sunColor * (pow(s, 5.0) * 0.22 + pow(s, 60.0) * 0.35) * smoothstep(-0.1, 0.05, y);
          c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.9984, 0.9991, s));
          gl_FragColor = vec4(c, 1.0);
        }`
    });
  }

  const yieldFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

  async function buildScene(setProgress) {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene();
    scene.fog = new T.Fog(HORIZON, 380, 1650);
    camera = new T.PerspectiveCamera(60, 1, .3, 3200);
    timeU = { value: 0 };
    gradient = new T.DataTexture(new Uint8Array([142, 188, 228, 255]), 4, 1, T.RedFormat);
    gradient.minFilter = gradient.magFilter = T.NearestFilter; gradient.needsUpdate = true; textures.push(gradient);
    paintTex = painterlyTex();

    skyMesh = new T.Mesh(new T.SphereGeometry(1800, 32, 16), skyMat()); skyMesh.renderOrder = -1; scene.add(skyMesh);
    const pm = new T.PMREMGenerator(renderer), envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), skyMesh.material));
    envTex = pm.fromScene(envScene, .02).texture; scene.environment = envTex; pm.dispose();
    envScene.children[0].geometry.dispose();

    // Warm sunlight with soft pastel-lilac shadows
    scene.add(new T.HemisphereLight("#e4f0ff", "#c7b3e0", 1.6));
    sunLight = new T.DirectionalLight("#ffe8c4", 1.45);
    sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048); sunLight.shadow.radius = 4; sunLight.shadow.bias = -.0004; sunLight.shadow.normalBias = .18;
    Object.assign(sunLight.shadow.camera, { left: -165, right: 165, top: 165, bottom: -165, near: 10, far: 480 });
    scene.add(sunLight, sunLight.target);
    setProgress(20); await yieldFrame(); if (!alive) return false;

    buildTerrain();
    setProgress(34); await yieldFrame(); if (!alive) return false;

    buildWater(); buildDistantIslands();
    setProgress(48); await yieldFrame(); if (!alive) return false;

    buildFlora();
    setProgress(62); await yieldFrame(); if (!alive) return false;

    buildClouds(); buildUpdrafts(); buildStars(); buildBirds(); buildFlag(); buildSkyRing();
    setProgress(72); await yieldFrame(); if (!alive) return false;

    const ok = await buildLandmarks(setProgress);
    if (!ok || !alive) return false;

    buildFox(); buildWing(); buildTrails(); buildWindLines(); buildSkim();
    setProgress(92); await yieldFrame(); if (!alive) return false;
    return true;
  }

  function buildTerrain() {
    const N = 256, g = new T.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, N, N); g.rotateX(-Math.PI / 2);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, terrainHeight(pa.getX(i), pa.getZ(i)));
    g.computeVertexNormals();
    const C = h => new T.Color(h);
    const P = { wet: C("#e6c58c"), sand: C("#ffe2b0"), g1: C("#a6dc7c"), g2: C("#68b86c"), g3: C("#d2dc80"),
      pink: C("#f5b9d2"), yellow: C("#ffe48a"), rock: C("#c3b3d6"), rock2: C("#a291bd"),
      dune1: C("#ffd98e"), dune2: C("#f0b56d"), ochre: C("#d9855b"),
      volc1: C("#6eb57a"), volc2: C("#7e6c96"), volcTop: C("#f2a88d"),
      snow: C("#f8fbff"), ice: C("#c6e8ff"), alpine: C("#9890b8") };
    const na = g.attributes.normal, colors = new Float32Array(pa.count * 3), o = new T.Color();
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i), h = pa.getY(i), ny = na.getY(i), bm = biome(x, z);
      const cliff = bm === "desert" ? P.ochre : bm === "volcano" ? P.volc2 : bm === "snow" ? P.alpine : P.rock2;
      if (h < 1.9) {
        o.copy(h < .25 ? P.wet : P.sand);
        // Steep coastal cliffs stay rocky all the way into the water
        const coastSteep = ss(.90, .72, ny);
        if (coastSteep > 0) o.lerp(cliff, coastSteep);
      } else if (bm === "desert") {
        o.copy(P.dune1).lerp(P.dune2, ss(.35, .75, fbm(x * .03, z * .03))).lerp(P.ochre, ss(28, 56, h));
        const steep = ss(.85, .64, ny);
        if (steep > 0) o.lerp(P.ochre, steep);
      } else if (bm === "volcano") {
        o.copy(P.volc1).lerp(P.volc2, ss(16, 48, h)).lerp(P.volcTop, ss(56, 74, h));
        if (h < 9 && Math.hypot(x - 220, z - 45) < 30) o.lerp(P.sand, .65);
        const steep = ss(.86, .66, ny);
        if (steep > 0) o.lerp(P.volc2, steep);
      } else if (bm === "snow") {
        o.copy(P.ice).lerp(P.snow, ss(14, 42, h));
        const steep = ss(.84, .62, ny);
        if (steep > 0) o.lerp(P.alpine, steep * .9);
      } else {
        o.copy(P.g1).lerp(P.g2, ss(.4, .7, fbm(x * .025 + 40, z * .025))).lerp(P.g3, ss(24, 46, h));
        if (h < 2.8) o.lerp(P.sand, .5);
        const meadow = fbm(x * .045 - 13, z * .045 + 21); // meadows with pink and yellow wildflowers
        if (ny > .9 && h < 32) { o.lerp(P.pink, ss(.66, .78, meadow) * .45); o.lerp(P.yellow, ss(.34, .22, meadow) * .4); }
        const steep = ss(.88, .7, ny);
        if (steep > 0) o.lerp(h > 22 ? P.rock : P.rock2, steep);
      }
      colors[i * 3] = o.r; colors[i * 3 + 1] = o.g; colors[i * 3 + 2] = o.b;
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    const m = new T.Mesh(g, terrainMat()); m.receiveShadow = true; scene.add(m);
  }

  function buildWater() {
    // Store seabed depth in a texture for turquoise shallows and shoreline foam
    const n = 512, data = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .5) / n * WORLD_SIZE - WORLD_SIZE / 2, z = (j + .5) / n * WORLD_SIZE - WORLD_SIZE / 2;
      data[j * n + i] = Math.round(clamp(-terrainHeight(x, z) / 7, 0, 1) * 255);
    }
    const depthTex = new T.DataTexture(data, n, n, T.RedFormat); depthTex.minFilter = depthTex.magFilter = T.LinearFilter; depthTex.needsUpdate = true; textures.push(depthTex);
    const u = T.UniformsUtils.merge([T.UniformsLib.fog]);
    Object.assign(u, { uTime: timeU, uDepth: { value: depthTex }, uShallow: { value: srgb("#86f2df") }, uMid: { value: srgb("#2d91cc") }, uDeep: { value: srgb("#1b5c94") },
      uFoam: { value: srgb("#ffffff") }, uSun: { value: new T.Vector3(...SUN_DIR).normalize() } });
    const mat = new T.ShaderMaterial({
      fog: true, uniforms: u,
      vertexShader: `uniform float uTime; varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.0);
          w.y += sin(w.x * 0.08 + uTime * 1.1) * 0.14 + cos(w.z * 0.07 + uTime * 0.9) * 0.14;
          vW = w.xyz;
          vec4 mvPosition = viewMatrix * w;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uTime; uniform sampler2D uDepth; uniform vec3 uShallow, uMid, uDeep, uFoam, uSun; varying vec3 vW;
        #include <common>
        #include <fog_pars_fragment>
        vec2 wHash(vec2 p){
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }
        float wCell(vec2 p, float t){
          vec2 i = floor(p), f = fract(p);
          float md = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = wHash(i + g);
            o = 0.5 + 0.42 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            md = min(md, dot(r, r));
          }
          return sqrt(md);
        }
        void main(){
          float d = texture2D(uDepth, vW.xz / ${WORLD_SIZE}.0 + 0.5).r;
          vec3 c = mix(uShallow, uMid, smoothstep(0.015, 0.32, d));
          c = mix(c, uDeep, smoothstep(0.32, 0.92, d));

          // Stylized water caustics
          float c1 = wCell(vW.xz * 0.11 + vec2(uTime * 0.14, -uTime * 0.09), uTime * 1.1);
          float c2 = wCell(vW.xz * 0.065 + vec2(-uTime * 0.08, uTime * 0.11), uTime * 0.85);
          float net = smoothstep(0.55, 0.92, c1) * 0.55 + smoothstep(0.58, 0.95, c2) * 0.45;
          float shoreF = 1.0 - smoothstep(0.1, 0.85, d);
          c += mix(vec3(0.09, 0.18, 0.24), vec3(0.22, 0.34, 0.32), shoreF) * net;

          // Rolling waves in 3 directions + whitecaps on open sea
          float w1 = sin(dot(vW.xz, vec2(0.24, 0.14)) + uTime * 1.35 + c2 * 2.2);
          float w2 = sin(dot(vW.xz, vec2(-0.17, 0.27)) - uTime * 1.05 + c1 * 2.0);
          float w3 = sin(dot(vW.xz, vec2(0.09, -0.31)) + uTime * 1.65);
          float crest = (w1 + w2 + w3 * 0.6) / 2.6;
          c += vec3(0.05, 0.09, 0.12) * smoothstep(0.15, 0.85, crest);
          float seaFoam = smoothstep(0.76, 0.94, crest) * smoothstep(0.15, 0.4, d) * 0.55;
          c = mix(c, uFoam, seaFoam);

          // Animated shoreline foam bands around all islands
          float b1 = sin(dot(vW.xz, vec2(0.10, 0.07)) - uTime * 1.3);
          float foam1 = smoothstep(0.06, 0.0, d - 0.022 * (0.5 + 0.5 * b1));
          float foam2 = smoothstep(0.016, 0.0, abs(d - 0.10 - 0.032 * sin(uTime * 0.9 - d * 28.0 + b1))) * 0.45;
          float foam3 = smoothstep(0.014, 0.0, abs(d - 0.19 - 0.028 * cos(uTime * 0.75 - d * 22.0))) * 0.25;
          c = mix(c, uFoam, clamp(foam1 * 0.95 + foam2 + foam3, 0.0, 1.0));

          // Fresnel sky reflection + sun glints on wave crests
          vec3 v = normalize(cameraPosition - vW);
          float fresnel = pow(1.0 - max(v.y, 0.0), 3.0);
          c = mix(c, vec3(0.74, 0.90, 0.98), fresnel * 0.56);

          vec3 nrm = normalize(vec3((w1 - w2) * 0.11, 1.0, (w2 + w3) * 0.11));
          float glint = pow(max(dot(reflect(-uSun, nrm), v), 0.0), 36.0);
          c += vec3(1.0, 0.96, 0.86) * (glint * 0.65 + smoothstep(0.84, 0.98, crest) * 0.16);
          gl_FragColor = vec4(c, 1.0);
          #include <fog_fragment>
        }`
    });
    const v = new T.Mesh(new T.PlaneGeometry(6000, 6000, 80, 80), mat);
    v.rotation.x = -Math.PI / 2; scene.add(v);
  }

  function buildDistantIslands() {
    // Lilac island silhouettes far out in the haze for depth
    const mat = new T.MeshBasicMaterial({ color: "#c9b3d4" }), geo = new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + .4, r = 1550 + (i % 3) * 120, h = 48 + (i * 37 % 65), b = 120 + (i * 23 % 110);
      const m = new T.Mesh(geo, mat);
      m.position.set(Math.cos(a) * r, -2, Math.sin(a) * r); m.scale.set(b, h, b * .6); m.rotation.y = -a;
      scene.add(m);
    }
  }

  function buildFlora() {
    const trunk = new T.CylinderGeometry(.2, .32, 2.0, 6); trunk.translate(0, 1.0, 0);
    const pine = new T.LatheGeometry([[0, 1.1], [1.55, 1.1], [.65, 2.35], [1.25, 2.35], [.45, 3.5], [.9, 3.5], [0, 4.8]].map(([x, y]) => new T.Vector2(x, y)), 8);
    const snowCap = new T.LatheGeometry([[0, 2.38], [1.28, 2.38], [.48, 3.53], [.93, 3.53], [0, 4.88]].map(([x, y]) => new T.Vector2(x, y)), 8);
    const palmTrunk = new T.CylinderGeometry(.14, .28, 3.7, 6); palmTrunk.rotateZ(.12); palmTrunk.translate(.15, 1.8, 0);
    // 5 curved palm fronds merged into one geometry at the top of the trunk
    const pk = [];
    for (let b = 0; b < 5; b++) {
      const a = b / 5 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), hx = -sa, hz = ca;
      const x0 = .35, y0 = 3.55, z0 = 0;
      const x1 = x0 + ca * 1.1, y1 = y0 + .45, z1 = z0 + sa * 1.1;
      const x2 = x0 + ca * 2.1, y2 = y0 - .45, z2 = z0 + sa * 2.1;
      pk.push(x0 + hx * .18, y0, z0 + hz * .18, x0 - hx * .18, y0, z0 - hz * .18, x1 + hx * .34, y1, z1 + hz * .34);
      pk.push(x0 - hx * .18, y0, z0 - hz * .18, x1 - hx * .34, y1, z1 - hz * .34, x1 + hx * .34, y1, z1 + hz * .34);
      pk.push(x1 + hx * .34, y1, z1 + hz * .34, x1 - hx * .34, y1, z1 - hz * .34, x2, y2, z2);
    }
    const palmCrown = new T.BufferGeometry(); palmCrown.setAttribute("position", new T.Float32BufferAttribute(pk, 3)); palmCrown.computeVertexNormals();
    const cactus = new T.CylinderGeometry(.25, .21, 2.1, 7); cactus.translate(0, 1.05, 0);
    const crystal = new T.OctahedronGeometry(.85, 0); crystal.scale(.65, 1.9, .65); crystal.translate(0, .9, 0);
    const roundCrown = new T.SphereGeometry(1.55, 11, 8); roundCrown.scale(1, .9, 1); roundCrown.translate(0, 3.1, 0);
    const bush = new T.SphereGeometry(.85, 10, 7); bush.scale(1, .75, 1); bush.translate(0, .45, 0);
    const rock = new T.DodecahedronGeometry(1, 0);
    const flower = new T.OctahedronGeometry(.2, 0); flower.translate(0, .45, 0);
    const grass = new T.BufferGeometry(), sp = [];
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, c = Math.cos(a) * .07, s = Math.sin(a) * .07, tx = Math.cos(a + .6) * .12, tz = Math.sin(a + .6) * .12;
      sp.push(-s, 0, c, s, 0, -c, tx, .55 + k * .08, tz); }
    grass.setAttribute("position", new T.Float32BufferAttribute(sp, 3)); grass.computeVertexNormals();

    const WIND = .0055; // same sway for trunk and crown so they stay attached
    const makeInst = (geo, n, o = {}) => {
      const m = new T.InstancedMesh(geo, applyStyle(new T.MeshToonMaterial({ color: "#ffffff", map: o.map ? paintTex : null, gradientMap: gradient, side: o.side || T.FrontSide }), { sway: o.sway || 0 }), n);
      m.castShadow = !!o.shadow; m.receiveShadow = true; m.count = 0; scene.add(m);
      if (o.thick) { m.userData.o = new T.InstancedMesh(geo, applyStyle(new T.MeshBasicMaterial({ color: OUTLINE_COLOR, side: T.BackSide }), { sway: o.sway || 0, thick: o.thick }), n); m.userData.o.count = 0; scene.add(m.userData.o); }
      return m;
    };
    const mTrunk = makeInst(trunk, 1400, { sway: WIND, thick: .07, shadow: true, map: true }), mPine = makeInst(pine, 800, { sway: WIND, thick: .09, shadow: true, map: true }),
      mSnow = makeInst(snowCap, 450, { sway: WIND, map: true }),
      mPalmT = makeInst(palmTrunk, 320, { sway: WIND, thick: .06, shadow: true, map: true }), mPalmC = makeInst(palmCrown, 320, { sway: WIND, side: T.DoubleSide, shadow: true }),
      mCactus = makeInst(cactus, 240, { thick: .06, map: true }), mCrystal = makeInst(crystal, 180, { thick: .07 }),
      mRound = makeInst(roundCrown, 800, { sway: WIND, thick: .09, shadow: true, map: true }), mBush = makeInst(bush, 600, { sway: .03, thick: .06, map: true }),
      mRock = makeInst(rock, 280, { thick: .06, map: true }), mFlower = makeInst(flower, 2200, { sway: .5 }), mGrass = makeInst(grass, 5000, { sway: 1.2, side: T.DoubleSide });
    const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), pTmp = new T.Vector3(), col = new T.Color();
    const place = (m, x, y, z, s, sy = s, color, v = .06, rotY = Math.random() * 6.3) => {
      e.set(0, rotY, 0); q.setFromEuler(e); sc.set(s, sy, s); pTmp.set(x, y, z);
      M.compose(pTmp, q, sc); m.setMatrixAt(m.count, M);
      if (m.userData.o) { m.userData.o.setMatrixAt(m.count, M); m.userData.o.count++; }
      col.set(color).offsetHSL((Math.random() - .5) * .03, 0, (Math.random() - .5) * v); m.setColorAt(m.count, col);
      m.count++;
    };
    const nearPeakOrLandmark = (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z) < 16 || LANDMARK_DEFS.some(v => Math.hypot(x - v.x, z - v.z) < 15);
    const canopyColors = ["#7cc96b", "#7cc96b", "#9bd46a", "#62b56c", "#f7a8c4", "#f2c45a"];
    for (let i = 0; i < 36000; i++) {
      const isl = i < 12000 ? ISLANDS[0] : ISLANDS[1 + (i % 3)];
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * isl.r * 1.15;
      const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr, h = terrainHeight(x, z);
      if (h < 1.5 || Math.hypot(x - PEAK.x, z - PEAK.z) < 4) continue;
      const fl = flatness(x, z), forest = fbm(x * .02 + 5, z * .02 - 9), bm = isl.id;
      if (bm === "desert") {
        if (h < 14 && fl > .86 && Math.random() < .08 && mPalmT.count < 320 && mPalmC.count < 320) {
          const s = .8 + Math.random() * .7, ry = Math.random() * 6.3;
          place(mPalmT, x, h - .2, z, s, s, "#a67550", .05, ry);
          place(mPalmC, x, h - .2, z, s, s, "#5fc46e", .06, ry);
        } else if (h > 4 && h < 36 && fl > .84 && Math.random() < .045 && mCactus.count < 240) {
          const s = .7 + Math.random() * .9;
          place(mCactus, x, h - .1, z, s, s * (.8 + Math.random() * .6), "#5fb865", .06);
        } else if (fl < .82 && Math.random() < .05 && mRock.count < 280) { const s = .7 + Math.random() * 2.2; place(mRock, x, h, z, s, s * .7, "#d9855b", .08); }
        else if (h > 2 && fl > .86 && Math.random() < .025 && mBush.count < 600) place(mBush, x, h - .1, z, .7 + Math.random() * .9, undefined, "#c7b26b");
        continue;
      }
      // Keep instance counts under each InstancedMesh capacity
      if ((bm === "volcano" || (bm === "meadow" && h < 4)) && h < 18 && fl > .86 && Math.random() < .05 && mPalmT.count < 320 && mPalmC.count < 320 && !nearPeakOrLandmark(x, z)) {
        const s = .85 + Math.random() * .7, ry = Math.random() * 6.3;
        place(mPalmT, x, h - .2, z, s, s, "#9e6e4a", .05, ry);
        place(mPalmC, x, h - .2, z, s, s, "#52bd69", .06, ry);
      } else if (h > 2.6 && h < 52 && fl > .86 && forest > .48 && !nearPeakOrLandmark(x, z) && mTrunk.count < 1400 && mPine.count < 800 && mRound.count < 800) {
        const s = .7 + Math.random() * .8, ry = Math.random() * 6.3;
        place(mTrunk, x, h - .2, z, s, s, "#8b5e4a", .06, ry);
        if (bm === "snow" || h > 18 || Math.random() < .4) {
          const sy = s * (.9 + Math.random() * .4);
          place(mPine, x, h - .2, z, s, sy, bm === "snow" ? "#3b8779" : "#3f9a7c", .06, ry);
          if ((bm === "snow" || h > 34) && mSnow.count < 450) place(mSnow, x, h - .2, z, s, sy, "#f8fbff", .02, ry);
        } else { const r = Math.random(); place(mRound, x, h - .2, z, s, s, bm === "volcano" ? "#f59e7a" : (r < .1 ? canopyColors[4] : r < .16 ? canopyColors[5] : canopyColors[Math.floor(Math.random() * 4)]), .06, ry); }
      } else if ((bm === "volcano" || bm === "snow") && h > 12 && Math.random() < .018 && mCrystal.count < 180) {
        const s = .7 + Math.random() * 1.4;
        place(mCrystal, x, h - .2, z, s, s, bm === "snow" ? "#a8e6ff" : ["#ff8a66", "#ffd23f", "#c78aff"][Math.floor(Math.random() * 3)], .05);
      } else if (h > 2 && fl > .8 && Math.random() < .04 && mBush.count < 600) place(mBush, x, h - .1, z, .7 + Math.random() * .9, undefined, bm === "snow" ? "#b6e3eb" : "#5fae63");
      else if (fl < .8 && Math.random() < .04 && mRock.count < 280) { const s = .6 + Math.random() * 1.9; place(mRock, x, h, z, s, s * .7, bm === "volcano" ? "#7e6c96" : bm === "snow" ? "#b8cde0" : "#c3b3d6", .08); }
      else if (bm === "meadow" && h > 2 && h < 62 && fl > .85 && Math.random() < .35 && mFlower.count < 2200)
        place(mFlower, x, h, z, .8 + Math.random() * .6, undefined, ["#ffffff", "#ffe066", "#ff9fbf", "#ffffff", "#c9a7ff"][Math.floor(Math.random() * 5)], .04);
      else if (bm !== "snow" && h > 1.8 && h < 70 && fl > .82 && mGrass.count < 5000) place(mGrass, x, h - .05, z, .8 + Math.random() * .9, undefined, bm === "volcano" ? "#7ac47e" : "#7fc96a", .1);
    }
    for (const m of [mTrunk, mPine, mSnow, mPalmT, mPalmC, mCactus, mCrystal, mRound, mBush, mRock, mFlower, mGrass]) {
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      if (m.userData.o) m.userData.o.instanceMatrix.needsUpdate = true;
    }
  }

  function buildClouds() {
    cloudGrp = new T.Group(); scene.add(cloudGrp);
    const puff = new T.SphereGeometry(1, 16, 12);
    const n = 20 * 9, m = new T.InstancedMesh(puff, applyStyle(new T.MeshToonMaterial({ color: "#ffffff", gradientMap: gradient, emissive: "#efe6ff", emissiveIntensity: .35 })), n);
    const M = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pTmp = new T.Vector3();
    let k = 0;
    for (let c = 0; c < 20; c++) {
      const a = c / 20 * Math.PI * 2 + Math.random() * .35, rr = 80 + Math.random() * 920;
      const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, cy = 62 + Math.random() * 30, sz = 1 + Math.random() * .8;
      for (let i = 0; i < 9; i++) {
        const mid = 1 - Math.abs(i - 4) / 5, s = (2.5 + mid * 4 + Math.random() * 1.5) * sz;
        pTmp.set(cx + (i - 4) * 2.8 * sz, cy + s * .35, cz + (Math.random() - .5) * 5 * sz);
        sc.set(s, s * .75, s * .9); M.compose(pTmp, q, sc); m.setMatrixAt(k++, M);
      }
    }
    cloudGrp.add(m);
  }

  function buildUpdrafts() {
    const PER = 80, n = UPDRAFTS.length * PER, pArr = new Float32Array(n * 3), cArr = new Float32Array(n * 3);
    updraftData = [];
    const cols = ["#fffbe8", "#ffe7a8", "#ffd1e3", "#d8f5ff"].map(h => new T.Color(h));
    for (let v = 0; v < UPDRAFTS.length; v++) {
      const [x, z] = UPDRAFTS[v], b = groundY(x, z);
      for (let i = 0; i < PER; i++) {
        updraftData.push({ x, z, b, y: b + Math.random() * 80, a: Math.random() * 6.3, r: 1 + Math.random() * 5, f: 5 + Math.random() * 6 });
        const c = cols[i % 4], k = (v * PER + i) * 3; cArr[k] = c.r; cArr[k + 1] = c.g; cArr[k + 2] = c.b;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pArr, 3)); g.setAttribute("color", new T.BufferAttribute(cArr, 3));
    updraftPts = new T.Points(g, new T.PointsMaterial({ size: 1.1, map: dotTex(), vertexColors: true, transparent: true, opacity: .65,
      depthWrite: false, blending: T.AdditiveBlending }));
    updraftPts.frustumCulled = false; scene.add(updraftPts);

    const hn = 160, hg = new T.BufferGeometry();
    hg.setAttribute("position", new T.BufferAttribute(new Float32Array(hn * 3), 3));
    whirlPts = new T.Points(hg, new T.PointsMaterial({ size: .55, map: dotTex(), color: "#ffffff", transparent: true, opacity: 0,
      depthWrite: false, blending: T.AdditiveBlending }));
    whirlPts.frustumCulled = false; whirlPts.userData.d = Array.from({ length: hn }, () => ({ a: Math.random() * 6.3, h: Math.random(), r: .4 + Math.random() }));
    scene.add(whirlPts);
  }
  function stepUpdrafts(dt) {
    const pa = updraftPts.geometry.attributes.position, arr = pa.array;
    for (let i = 0; i < updraftData.length; i++) {
      const d = updraftData[i];
      d.y += d.f * dt; if (d.y > d.b + 82) d.y = d.b;
      d.a += dt * (1.6 / (d.r * .4 + 1));
      const sp = d.r * (1 + (d.y - d.b) / 200);
      arr[i * 3] = d.x + Math.cos(d.a) * sp; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = d.z + Math.sin(d.a) * sp;
    }
    pa.needsUpdate = true;
  }

  function buildStars() {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? .45 : 1, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 1 }); geo.center();
    const mat = new T.MeshToonMaterial({ color: "#ffd23f", emissive: "#ffb000", emissiveIntensity: .45, gradientMap: gradient });
    const glow = new T.SpriteMaterial({ map: dotTex(), color: "#fff1a8", transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending });
    stars = [];
    for (let i = 0; i < 45; i++) {
      const grp = new T.Group(), m = new T.Mesh(geo, mat); m.scale.setScalar(1.7); m.castShadow = true; grp.add(m);
      m.add(new T.Mesh(geo, outline(.08)));
      const sp = new T.Sprite(glow); sp.scale.setScalar(7); grp.add(sp);
      grp.userData = { m, waitUntil: 0 }; placeStar(grp); scene.add(grp); stars.push(grp);
    }
  }
  function placeStar(s) {
    for (let k = 0; k < 40; k++) {
      const isl = ISLANDS[Math.floor(Math.random() * ISLANDS.length)];
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * isl.r * .95, x = isl.x + Math.cos(a) * r, z = isl.z + Math.sin(a) * r;
      const y = groundY(x, z) + 9 + Math.random() * 28;
      if (y < 95 && (!pos || Math.hypot(x - pos.x, z - pos.z) > 30)) { s.position.set(x, y, z); s.userData.y0 = y; break; }
    }
    s.visible = true;
  }

  function buildBirds() {
    birds = new T.Group(); scene.add(birds);
    const bodyG = new T.SphereGeometry(.22, 8, 6); bodyG.scale(1, .8, 2.4);
    const wingG = new T.BufferGeometry();
    wingG.setAttribute("position", new T.Float32BufferAttribute([0, 0, .28, 1.4, .05, -.1, 0, 0, -.25], 3)); wingG.computeVertexNormals();
    const white = toon("#ffffff"), gray = toon("#dfe2ea", { side: T.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const f = new T.Group(), k = new T.Mesh(bodyG, white);
      const wr = new T.Mesh(wingG, gray), wl = new T.Mesh(wingG, gray); wl.scale.x = -1;
      f.add(k, wr, wl);
      f.userData = { wr, wl, a: i * .9, r: 55 + (i % 3) * 5, h: 42 + (i % 2) * 3, fl: Math.random() * 6 };
      birds.add(f);
    }
  }
  function stepBirds(dt, t) {
    birds.children.forEach((f, i) => {
      const u = f.userData; u.a += dt * .16;
      f.position.set(20 + Math.cos(u.a) * u.r, u.h + Math.sin(t * .7 + i) * 1.5, 10 + Math.sin(u.a) * u.r);
      f.rotation.y = -u.a;
      const fl = Math.sin(t * 7 + u.fl) * .6; u.wr.rotation.z = fl; u.wl.rotation.z = -fl;
    });
  }

  function buildFlag() {
    const h = terrainHeight(PEAK.x + 3, PEAK.z - 2);
    const pole = new T.Mesh(new T.CylinderGeometry(.07, .07, 4, 6), toon("#7a5236"));
    pole.position.set(PEAK.x + 3, h + 2, PEAK.z - 2); pole.castShadow = true; scene.add(pole);
    pole.add(new T.Mesh(pole.geometry, outline(.04)));
    const fg = new T.PlaneGeometry(1.9, 1.1, 10, 4); fg.translate(.95, 0, 0);
    const flag = new T.Mesh(fg, applyStyle(new T.MeshToonMaterial({ color: "#ff6f61", gradientMap: gradient, side: T.DoubleSide }), { flag: true }));
    flag.position.set(PEAK.x + 3.05, h + 3.4, PEAK.z - 2); flag.castShadow = true; scene.add(flag);
  }

  /* ---------- Soft light-pillar shader (fades smoothly at edges and top) ---------- */
  function lightPillarMat(color, maxOp) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.FrontSide,
      uniforms: { uColor: { value: srgb(color) }, uOp: { value: maxOp } },
      vertexShader: `varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOp; varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);
          float h = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.5);
          gl_FragColor = vec4(uColor, uOp * edge * h);
        }`
    });
  }

  /* ---------- Rainbow sky ring: draws the fox to explore new places ---------- */
  function buildSkyRing() {
    const grp = new T.Group();
    const tGeo = new T.TorusGeometry(7.2, .68, 12, 42);
    const tp = tGeo.attributes.position, tc = new Float32Array(tp.count * 3), cTmp = new T.Color();
    for (let i = 0; i < tp.count; i++) {
      const ang = (Math.atan2(tp.getY(i), tp.getX(i)) + Math.PI) / (Math.PI * 2);
      cTmp.set(WING_COLORS[Math.floor(ang * WING_COLORS.length) % WING_COLORS.length]);
      tc[i * 3] = cTmp.r; tc[i * 3 + 1] = cTmp.g; tc[i * 3 + 2] = cTmp.b;
    }
    tGeo.setAttribute("color", new T.BufferAttribute(tc, 3));
    const ring = new T.Mesh(tGeo, toon("#ffffff", { vc: true }));
    ring.add(new T.Mesh(tGeo, outline(.11)));
    grp.add(ring);
    const glow = new T.Mesh(new T.TorusGeometry(7.2, 1.25, 8, 36),
      new T.MeshBasicMaterial({ color: "#fff2a8", transparent: true, opacity: .32, depthWrite: false, blending: T.AdditiveBlending }));
    grp.add(glow);
    // Big golden super-star inside the ring
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? .45 : 1, a = i / 10 * Math.PI * 2 + Math.PI / 2;
      i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const sGeo = new T.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 1 });
    sGeo.center();
    const star = new T.Mesh(sGeo, new T.MeshToonMaterial({ color: "#ffd23f", emissive: "#ffb000", emissiveIntensity: .55, gradientMap: gradient }));
    star.scale.setScalar(2.4); star.add(new T.Mesh(sGeo, outline(.09)));
    grp.add(star);
    const gleam = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color: "#fff3b0", transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending }));
    gleam.scale.setScalar(18); grp.add(gleam);
    // Soft light pillar below the ring so it's easy to spot across the island
    const pillar = new T.Mesh(new T.CylinderGeometry(1.1, 3.0, 48, 16, 1, true), lightPillarMat("#ffe98a", .26));
    pillar.position.y = -22; grp.add(pillar);
    scene.add(grp);
    skyRing = { grp, ring, glow, star, gleam, pillar, y0: 36, popTime: 1 };
    moveSkyRing(true);
  }

  function moveSkyRing(first) {
    if (!skyRing) return;
    // Pick a spot far from the fox and different from recent spots
    const refX = (!first && pos) ? pos.x : PEAK.x, refZ = (!first && pos) ? pos.z : PEAK.z;
    let cands = RING_SPOTS.map((st, idx) => ({ idx, x: st[0], z: st[1], d: Math.hypot(st[0] - refX, st[1] - refZ) }))
      .filter(k => !recentRings.includes(k.idx) && (first ? k.d > 65 : k.d > 80));
    if (!cands.length) cands = RING_SPOTS.map((st, idx) => ({ idx, x: st[0], z: st[1], d: Math.hypot(st[0] - refX, st[1] - refZ) }));
    const pick = cands[Math.floor(Math.random() * cands.length)];
    recentRings.push(pick.idx); if (recentRings.length > 3) recentRings.shift();
    const y = clamp(groundY(pick.x, pick.z) + 18 + Math.random() * 12, 22, 68);
    skyRing.grp.position.set(pick.x, y, pick.z);
    skyRing.grp.rotation.y = Math.atan2(refX - pick.x, refZ - pick.z);
    skyRing.y0 = y;
    skyRing.popTime = reducedMotion() ? 1 : 0;
  }

  function stepSkyRing(dt, t) {
    if (!skyRing) return;
    const hr = skyRing, red = reducedMotion();
    if (hr.popTime < 1) {
      hr.popTime = Math.min(1, hr.popTime + dt * 2.2);
      const u = hr.popTime, s = u < .7 ? (u / .7) * 1.15 : 1.15 - ((u - .7) / .3) * .15;
      hr.grp.scale.setScalar(Math.max(.01, s));
    }
    if (!red) {
      hr.ring.rotation.z += dt * .55;
      hr.star.rotation.y += dt * 2.4;
      hr.grp.position.y = hr.y0 + Math.sin(t * 1.6) * .9;
      hr.glow.material.opacity = .26 + Math.sin(t * 2.8) * .1;
      hr.pillar.material.uniforms.uOp.value = .22 + Math.sin(t * 2.2) * .06;
    }
    if (phase === "fly" || phase === "whirl") {
      const c = new T.Vector3(pos.x, pos.y + 1.6, pos.z);
      if (hr.grp.position.distanceTo(c) < 11.5) {
        const sp = screenPoint(hr.grp.position);
        vy = Math.max(vy, 5.2); fovKick = 9;
        Game.tone([523.25, 659.25, 783.99, 1046.5, 1318.5], .075, "sine");
        if (!red) {
          Game.burst(sp.x, sp.y, "🌈⭐✨🎉🌈");
          later(() => Game.burst(sp.x, sp.y - 25, "✨🌟⭐✨"), 180);
        }
        const unlocked = awardStars(2, sp, true);
        if (!unlocked && !Game.isTalking()) Game.say("", null, PRAISE[Math.floor(Math.random() * PRAISE.length)]);
        moveSkyRing(false);
      }
    }
  }

  /* ---------- Island landmarks (unlocked as stars accumulate) ---------- */
  function saveVisited() {
    try { localStorage.setItem(SAVE_VISITED, JSON.stringify([...visited])); } catch (e) {}
  }
  function updateStamps(popId) {
    if (!root) return;
    for (const def of LANDMARK_DEFS) {
      const el = root.querySelector(`.gl-stamp[data-id="${def.id}"]`);
      if (!el) continue;
      const v = landmarks.find(x => x.def.id === def.id);
      const unlocked = v ? v.unlocked : starCount >= def.req;
      const found = visited.has(def.id);
      el.classList.toggle("new", unlocked && !found);
      el.classList.toggle("found", unlocked && found);
      if (popId === def.id) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
    }
  }
  function stepCompass() {
    const el = root && $(".gl-compass");
    if (!el) return;
    if (phase !== "fly") { el.hidden = true; return; }
    // Prioritize nearest unvisited unlocked landmark; otherwise point toward the rainbow ring
    let target = null, targetD = 1e9, icon = UI_ICONS.rainbow, iconId = "rainbow", isLandmark = false, radius = 14;
    for (const v of landmarks) {
      if (!v.unlocked || visited.has(v.def.id)) continue;
      const d = Math.hypot(v.def.x - pos.x, v.def.z - pos.z);
      if (d < targetD) { targetD = d; target = { x: v.def.x, z: v.def.z }; icon = v.def.icon; iconId = v.def.id; isLandmark = true; radius = v.def.radius + 10; }
    }
    if (!target && skyRing) {
      target = { x: skyRing.grp.position.x, z: skyRing.grp.position.z };
      targetD = Math.hypot(target.x - pos.x, target.z - pos.z);
      icon = UI_ICONS.rainbow; iconId = "rainbow"; isLandmark = false; radius = 18;
    }
    if (!target) { el.hidden = true; return; }
    el.hidden = false;
    const ikEl = el.querySelector(".gl-compass-icon"), arrEl = el.querySelector(".gl-compass-arrow");
    if (ikEl.dataset.icon !== iconId) { ikEl.dataset.icon = iconId; setIcon(ikEl, icon); }
    const angle = Math.atan2(target.x - pos.x, target.z - pos.z);
    const rel = Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw));
    arrEl.style.transform = `rotate(${(-rel * 180 / Math.PI).toFixed(1)}deg)`;
    el.classList.toggle("near", isLandmark && targetD <= radius);
  }
  function playLandmarkSound(id) {
    try {
      const ac = Game.audio(), now = ac.currentTime;
      const tone = (f, t0, dur, type = "sine", vol = .12, fEnd = null) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t0);
        if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + .03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .05);
      };
      if (id === "lighthouse") {
        // Friendly foghorn + bright bell
        for (const [f, t0, d] of [[146.8, now, .65], [196, now + .5, .75]]) {
          const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
          o.type = "triangle"; o.frequency.value = f; fl.type = "lowpass"; fl.frequency.value = 420;
          g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(.18, t0 + .08);
          g.gain.setValueAtTime(.16, t0 + d - .15); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
          o.connect(fl).connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + .05);
        }
        tone(587.3, now + .9, .45, "sine", .09); tone(880, now + 1.05, .6, "sine", .09);
      } else if (id === "campfire") {
        // Crackle + warm chord
        for (let i = 0; i < 6; i++) tone(900 + Math.random() * 1100, now + i * .07, .06, "triangle", .05, 450);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + .15 + i * .09, .5, "sine", .09));
      } else if (id === "windmill") {
        // Happy wooden marimba
        [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => tone(f, now + i * .08, .35, "triangle", .11));
      } else if (id === "balloon") {
        // Burner whoosh + rising cheerful notes
        const n = Math.floor(ac.sampleRate * .6), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
        const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = buf; fl.type = "bandpass"; fl.frequency.value = 340; fl.Q.value = .8;
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(.16, now + .15); g.gain.exponentialRampToValueAtTime(0.0001, now + .58);
        s.connect(fl).connect(g).connect(ac.destination); s.start(now); s.stop(now + .6);
        [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, now + .12 + i * .1, .45, "sine", .1));
      } else if (id === "sailboat") {
        // Ship bell: ding-ding!
        for (const t0 of [now, now + .32]) {
          tone(880, t0, .75, "sine", .12); tone(1760, t0, .45, "sine", .06); tone(2349, t0, .28, "sine", .04);
        }
      }
    } catch (e) {}
  }

  async function buildLandmarks(setProgress) {
    landmarks = [];
    const pTex = dotTex();
    const part = (parent, geo, color, x, y, z, o = {}) => {
      const m = new T.Mesh(geo, toon(color, o.mat || {}));
      m.position.set(x, y, z);
      if (o.r) m.rotation.set(...o.r);
      if (o.s) m.scale.set(...o.s);
      m.castShadow = o.shadow !== false; m.receiveShadow = true;
      if (o.outline !== false) m.add(new T.Mesh(geo, outline(o.thick || .09)));
      parent.add(m); return m;
    };

    for (let idx = 0; idx < LANDMARK_DEFS.length; idx++) {
      const def = LANDMARK_DEFS[idx];
      const grp = new T.Group();
      const y0 = def.id === "sailboat" ? 0 : Math.min(
        terrainHeight(def.x, def.z), terrainHeight(def.x + 4, def.z), terrainHeight(def.x - 4, def.z),
        terrainHeight(def.x, def.z + 4), terrainHeight(def.x, def.z - 4)
      );
      grp.position.set(def.x, y0, def.z);
      const content = new T.Group();
      grp.add(content);
      const v = { def, grp, content, unlocked: starCount >= def.req, popTime: 1, celebTime: 0, coolTime: 0, extra: {} };

      // Golden glow ring + gleam + tall light pillar for unvisited unlocked landmarks
      const ringMat = new T.MeshBasicMaterial({ color: "#ffe57f", transparent: true, opacity: .65, depthWrite: false, blending: T.AdditiveBlending });
      const ring = new T.Mesh(new T.TorusGeometry(9.5, .42, 8, 36), ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = def.id === "sailboat" ? .6 : .55;
      grp.add(ring);
      const gleamMat = new T.SpriteMaterial({ map: pTex, color: "#fff2a8", transparent: true, opacity: .82, depthWrite: false, blending: T.AdditiveBlending });
      const gleam = new T.Sprite(gleamMat);
      gleam.scale.setScalar(18);
      grp.add(gleam);
      const pillarMat = lightPillarMat("#ffe680", .34);
      const pillar = new T.Mesh(new T.CylinderGeometry(1.5, 4.4, 78, 16, 1, true), pillarMat);
      pillar.position.y = 39;
      grp.add(pillar);
      v.ring = ring; v.gleam = gleam; v.pillar = pillar; v.gleamH = 19;

      if (def.id === "lighthouse") {
        // Red-and-white striped coastal lighthouse with rotating light beam
        part(content, new T.CylinderGeometry(3.4, 4.1, 2.6, 12), "#c3b3d6", 0, .5, 0, { thick: .11 });
        const stripeCols = ["#e85d56", "#fff6ea", "#e85d56", "#fff6ea", "#e85d56"];
        for (let i = 0; i < 5; i++) {
          const rB = 2.85 - i * .24, rT = 2.85 - (i + 1) * .24;
          part(content, new T.CylinderGeometry(rT, rB, 2.7, 14), stripeCols[i], 0, 2.9 + i * 2.65, 0, { thick: .1 });
        }
        part(content, new T.CylinderGeometry(2.35, 2.05, .7, 14), "#4a354a", 0, 15.1, 0, { thick: .08 });
        const lanternMat = new T.MeshBasicMaterial({ color: "#fff2a8" });
        const lantern = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 2.1, 12), lanternMat);
        lantern.position.y = 16.4; content.add(lantern);
        part(content, new T.ConeGeometry(2.15, 2.2, 14), "#e85d56", 0, 18.4, 0, { thick: .1 });
        part(content, new T.SphereGeometry(.42, 10, 8), "#ffd23f", 0, 19.6, 0, { thick: .06 });
        // Rotating light beam (two opposite cones)
        const beam = new T.Group(); beam.position.y = 16.4; content.add(beam);
        const sMat = new T.MeshBasicMaterial({ color: "#fff099", transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
        const sGeo = new T.ConeGeometry(3.4, 28, 14, 1, true); sGeo.translate(0, -14, 0); sGeo.rotateZ(Math.PI / 2);
        const s1 = new T.Mesh(sGeo, sMat), s2 = new T.Mesh(sGeo, sMat); s2.rotation.y = Math.PI;
        beam.add(s1, s2);
        v.gleamH = 23;
        v.extra = { beam, sMat, lanternMat };
      } else if (def.id === "campfire") {
        // Cozy tipi tent + glowing campfire with rising smoke puffs and sparks
        const tipi = new T.Group(); tipi.position.set(-4.2, -.2, -2.2); tipi.rotation.y = .5; content.add(tipi);
        part(tipi, new T.ConeGeometry(4.1, 7.6, 12), "#fff0d8", 0, 3.8, 0, { thick: .11 });
        part(tipi, new T.CylinderGeometry(2.95, 3.55, 1.1, 12, 1, true), "#ff8a7a", 0, 1.6, 0, { outline: false, mat: { side: T.DoubleSide } });
        part(tipi, new T.CylinderGeometry(1.75, 2.2, .9, 12, 1, true), "#7cc8f2", 0, 4.1, 0, { outline: false, mat: { side: T.DoubleSide } });
        part(tipi, new T.ConeGeometry(1.15, 2.7, 3), "#4a354a", 0, 1.35, 3.05, { r: [-.22, 0, 0], outline: false });
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2 + .4;
          part(tipi, new T.CylinderGeometry(.1, .14, 9.2, 6), "#8b5e4a", Math.cos(a) * .35, 4.5, Math.sin(a) * .35, { r: [Math.sin(a) * .22, 0, -Math.cos(a) * .22], thick: .04 });
        }
        // Fire pit
        const fire = new T.Group(); fire.position.set(2.8, 0, 1.8); content.add(fire);
        const stoneGeo = new T.DodecahedronGeometry(.62, 0);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2;
          part(fire, stoneGeo, "#b5a4c7", Math.cos(a) * 2.1, .25, Math.sin(a) * 2.1, { s: [1, .65, 1], thick: .05 });
        }
        for (let i = 0; i < 3; i++) part(fire, new T.CylinderGeometry(.22, .25, 2.9, 6), "#7a4f38", 0, .35, 0, { r: [Math.PI / 2 - .22, i * Math.PI / 3, 0], thick: .04 });
        const flame = new T.Group(); fire.add(flame);
        const f1 = new T.Mesh(new T.ConeGeometry(1.15, 2.8, 8), new T.MeshBasicMaterial({ color: "#ff7a2f" })); f1.position.y = 1.45;
        const f2 = new T.Mesh(new T.ConeGeometry(.75, 2.1, 8), new T.MeshBasicMaterial({ color: "#ffd23f" })); f2.position.y = 1.2;
        const f3 = new T.Mesh(new T.ConeGeometry(.42, 1.3, 6), new T.MeshBasicMaterial({ color: "#fff6b8" })); f3.position.y = .9;
        flame.add(f1, f2, f3);
        const fireGlow = new T.Sprite(new T.SpriteMaterial({ map: pTex, color: "#ffaa44", transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending }));
        fireGlow.position.y = 1.8; fireGlow.scale.setScalar(8); fire.add(fireGlow);
        // Rising smoke puffs (visible from high up)
        const smoke = [];
        const smokeGeo = new T.SphereGeometry(.85, 10, 8);
        for (let i = 0; i < 7; i++) {
          const rm = new T.MeshBasicMaterial({ color: "#fff6ee", transparent: true, opacity: .55, depthWrite: false });
          const m = new T.Mesh(smokeGeo, rm); fire.add(m);
          smoke.push({ m, rm, f: i / 7 });
        }
        // Golden sparks on landing
        const sparks = [];
        const sparkGeo = new T.SphereGeometry(.26, 6, 6);
        const sparkMat = new T.MeshBasicMaterial({ color: "#ffe566" });
        for (let i = 0; i < 16; i++) {
          const m = new T.Mesh(sparkGeo, sparkMat); m.visible = false; fire.add(m);
          sparks.push({ m, a: Math.random() * Math.PI * 2, r: .6 + Math.random() * 2.8, f: Math.random() });
        }
        v.gleamH = 16;
        v.extra = { flame, smoke, sparks };
      } else if (def.id === "windmill") {
        // Storybook windmill on the hill with spinning sails
        content.rotation.y = Math.atan2(-def.x, -def.z);
        part(content, new T.CylinderGeometry(3.8, 4.7, 4.6, 12), "#c3b3d6", 0, -.8, 0, { thick: .11 });
        part(content, new T.CylinderGeometry(2.15, 3.55, 12.6, 14), "#fff4e0", 0, 7.6, 0, { thick: .11 });
        part(content, new T.SphereGeometry(2.35, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#d95f5b", 0, 13.7, 0, { s: [1, 1.35, 1], thick: .1 });
        part(content, new T.BoxGeometry(1.5, 2.5, .5), "#8b5e4a", 0, 2.5, 3.35, { thick: .06 });
        part(content, new T.CylinderGeometry(.55, .55, .4, 10), "#7cc8f2", 0, 7.5, 2.75, { r: [Math.PI / 2, 0, 0], thick: .05 });
        const hub = new T.Group(); hub.position.set(0, 12.1, 2.55); content.add(hub);
        part(hub, new T.CylinderGeometry(.65, .65, 1.3, 10), "#8b5e4a", 0, 0, 0, { r: [Math.PI / 2, 0, 0], thick: .07 });
        const sailCols = ["#ffe07a", "#7cc8f2", "#ff8a7a", "#9ee39a"];
        for (let i = 0; i < 4; i++) {
          const arm = new T.Group(); arm.rotation.z = i * Math.PI / 2; hub.add(arm);
          part(arm, new T.BoxGeometry(.38, 8.8, .28), "#8b5e4a", 0, 4.4, .25, { thick: .05 });
          part(arm, new T.BoxGeometry(2.05, 6.8, .14), sailCols[i], 1.15, 5.2, .12, { thick: .06 });
        }
        v.gleamH = 22;
        v.extra = { hub, spin: .7 };
      } else if (def.id === "balloon") {
        // Striped rainbow hot-air balloon with basket and glowing burner
        for (const sx of [-2.8, 2.8]) part(content, new T.CylinderGeometry(.18, .22, 1.8, 6), "#8b5e4a", sx, .6, 0, { thick: .04 });
        const basketGrp = new T.Group(); content.add(basketGrp);
        part(basketGrp, new T.BoxGeometry(2.6, 2.1, 2.6), "#c98c53", 0, 1.3, 0, { thick: .09 });
        part(basketGrp, new T.BoxGeometry(2.9, .38, 2.9), "#8b5e4a", 0, 2.4, 0, { thick: .07 });
        for (const sx of [-1.1, 1.1]) for (const sz of [-1.1, 1.1]) {
          part(basketGrp, new T.CylinderGeometry(.06, .06, 3.8, 5), "#7a5236", sx, 4.3, sz, { outline: false });
        }
        const burnerMat = new T.MeshBasicMaterial({ color: "#ffaa33" });
        const burner = new T.Mesh(new T.SphereGeometry(.65, 10, 8), burnerMat);
        burner.position.y = 5.4; basketGrp.add(burner);
        const burnerGlow = new T.Sprite(new T.SpriteMaterial({ map: pTex, color: "#ffbb44", transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending }));
        burnerGlow.position.y = 5.5; burnerGlow.scale.setScalar(6); basketGrp.add(burnerGlow);
        // Balloon envelope with colorful vertical stripes
        const prof = [];
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const r = i === 16 ? 0 : (1.35 + 4.75 * Math.pow(Math.sin(Math.pow(u, .75) * Math.PI), .85));
          prof.push(new T.Vector2(r, 6.0 + u * 13.5));
        }
        const bGeo = new T.LatheGeometry(prof, 28);
        const bp = bGeo.attributes.position, bc = new Float32Array(bp.count * 3), cTmp = new T.Color();
        for (let i = 0; i < bp.count; i++) {
          const ang = (Math.atan2(bp.getZ(i), bp.getX(i)) + Math.PI) / (Math.PI * 2);
          const stripe = Math.floor(ang * WING_COLORS.length * 2) % WING_COLORS.length;
          cTmp.set(WING_COLORS[stripe]); bc[i * 3] = cTmp.r; bc[i * 3 + 1] = cTmp.g; bc[i * 3 + 2] = cTmp.b;
        }
        bGeo.setAttribute("color", new T.BufferAttribute(bc, 3));
        const bMesh = new T.Mesh(bGeo, toon("#ffffff", { vc: true })); bMesh.castShadow = true; bMesh.receiveShadow = true;
        bMesh.add(new T.Mesh(bGeo, outline(.14))); basketGrp.add(bMesh);
        v.gleamH = 24;
        v.extra = { basketGrp, burner, burnerGlow };
      } else if (def.id === "sailboat") {
        // Small wooden pier + cute sailboat with pennant
        content.rotation.y = Math.atan2(-.92, .39);
        part(content, new T.BoxGeometry(3.3, .38, 15.5), "#b88354", 0, 1.15, 3.2, { thick: .07 });
        for (const pz of [-3, 1, 5, 9.5]) for (const px of [-1.25, 1.25]) {
          part(content, new T.CylinderGeometry(.24, .26, 5.2, 7), "#7a5236", px, -1.1, pz, { thick: .05 });
        }
        part(content, new T.CylinderGeometry(.26, .3, .9, 8), "#e85d56", 1.2, 1.7, 9.8, { thick: .05 });
        const boat = new T.Group(); boat.position.set(-4.3, 0, 10.6); boat.rotation.y = .35; content.add(boat);
        const hull = new T.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
        hull.scale(1, .68, 2.05);
        part(boat, hull, "#e85d56", 0, 1.05, 0, { thick: .09 });
        part(boat, new T.CylinderGeometry(2.55, 2.55, .36, 14), "#fff6ea", 0, 1.15, 0, { s: [1, 1, 2.0], thick: .07 });
        part(boat, new T.CylinderGeometry(2.2, 2.2, .16, 14), "#c98c53", 0, 1.32, 0, { s: [1, 1, 1.9], outline: false });
        part(boat, new T.CylinderGeometry(.15, .2, 11.8, 8), "#7a5236", 0, 7.0, .2, { thick: .05 });
        // Mainsail + jib
        const s1Shape = new T.Shape(); s1Shape.moveTo(0, 0); s1Shape.lineTo(0, 9.2); s1Shape.lineTo(-4.6, .6); s1Shape.closePath();
        const s1Geo = new T.ExtrudeGeometry(s1Shape, { depth: .16, bevelEnabled: false }); s1Geo.rotateY(Math.PI / 2);
        const mainSail = part(boat, s1Geo, "#fff8eb", -.08, 2.4, .05, { thick: .06 });
        const s2Shape = new T.Shape(); s2Shape.moveTo(0, 0); s2Shape.lineTo(0, 7.2); s2Shape.lineTo(3.4, .4); s2Shape.closePath();
        const s2Geo = new T.ExtrudeGeometry(s2Shape, { depth: .14, bevelEnabled: false }); s2Geo.rotateY(Math.PI / 2);
        const jib = part(boat, s2Geo, "#7cc8f2", -.07, 2.4, .45, { thick: .05 });
        // Fluttering pennant at the masthead
        const vg = new T.PlaneGeometry(2.4, .95, 10, 4); vg.translate(1.2, 0, 0);
        const pennant = new T.Mesh(vg, applyStyle(new T.MeshToonMaterial({ color: "#ff6f61", gradientMap: gradient, side: T.DoubleSide }), { flag: true }));
        pennant.position.set(0, 12.4, .2); pennant.castShadow = true; boat.add(pennant);
        v.gleamH = 16;
        v.extra = { boat, mainSail, jib };
      }

      gleam.position.y = v.gleamH;
      grp.visible = v.unlocked;
      scene.add(grp);
      landmarks.push(v);
      if (setProgress) {
        setProgress(72 + Math.round(((idx + 1) / LANDMARK_DEFS.length) * 14));
        if (v.unlocked || idx % 2 === 1) { await yieldFrame(); if (!alive) return false; }
      }
    }
    return true;
  }

  function unlockLandmark(v, delaySpeech) {
    if (v.unlocked) return;
    v.unlocked = true; v.grp.visible = true;
    v.popTime = reducedMotion() ? 1 : 0;
    v.content.scale.setScalar(reducedMotion() ? 1 : .01);
    updateStamps(v.def.id);
    const speak = () => {
      if (delaySpeech && Game.isTalking()) { later(speak, 350); return; }
      Game.tone([523.25, 659.25, 783.99, 1046.5, 1318.5], .09, "sine");
      const stEl = $(".gl-stars");
      if (stEl && !reducedMotion()) Game.burstAt(stEl, "✨🌟⭐🎉✨");
      Game.say(v.def.newText, null, v.def.newKey);
    };
    if (delaySpeech) later(speak, 2200); else speak();
  }

  function nearLandmark(x, z) {
    let best = null, bestD = 1e9;
    for (const v of landmarks) {
      if (!v.unlocked) continue;
      const d = Math.hypot(x - v.def.x, z - v.def.z);
      if (d <= v.def.radius && d < bestD) { best = v; bestD = d; }
    }
    return best;
  }

  function celebrateLandmark(v, sp) {
    v.celebTime = 4.6; v.coolTime = 8;
    const isNew = !visited.has(v.def.id);
    if (isNew) {
      visited.add(v.def.id); saveVisited();
      updateStamps(v.def.id);
      updateTrailColor();
    }
    playLandmarkSound(v.def.id);
    if (!reducedMotion()) {
      Game.burst(sp.x, sp.y, v.def.emoji);
      later(() => Game.burst(sp.x, sp.y - 30, isNew ? "⭐🌟✨🎉⭐" : "⭐✨🎉✨⭐"), 280);
    }
    later(() => Game.say(v.def.landText, null, v.def.landKey), 260);
    if (isNew) {
      // Bonus stars for discovering a new landmark!
      later(() => {
        awardStars(3, sp, true, true);
        const stEl = root && root.querySelector(`.gl-stamp[data-id="${v.def.id}"]`);
        if (stEl && !reducedMotion()) Game.burstAt(stEl, "⭐✨🎉");
      }, 450);
    }
  }

  function stepLandmarks(dt, t) {
    const red = reducedMotion();
    for (const v of landmarks) {
      if (!v.unlocked) continue;
      // Pop-up animation when unlocked
      if (v.popTime < 1) {
        v.popTime = Math.min(1, v.popTime + dt * 1.35);
        const u = v.popTime, s = u < .7 ? (u / .7) * 1.18 : 1.18 - ((u - .7) / .3) * .18;
        v.content.scale.setScalar(Math.max(.01, s));
      }
      if (v.celebTime > 0) v.celebTime = Math.max(0, v.celebTime - dt);
      if (v.coolTime > 0) v.coolTime = Math.max(0, v.coolTime - dt);
      const celeb = v.celebTime > 0 ? Math.min(1, v.celebTime / 1.2) : 0;

      // Flying close over or into a landmark also counts as visiting it
      if (phase === "fly" && v.coolTime <= 0 && pos) {
        const d = Math.hypot(pos.x - v.def.x, pos.z - v.def.z);
        const y0 = v.grp.position.y;
        if (d <= 18 && pos.y <= y0 + v.gleamH + 8) {
          celebrateLandmark(v, screenPoint(new T.Vector3(v.def.x, y0 + v.gleamH * .55, v.def.z)));
        }
      }

      // Golden glow + tall light pillar on unvisited landmarks
      const unvisited = !visited.has(v.def.id);
      v.ring.visible = v.gleam.visible = v.pillar.visible = unvisited;
      if (unvisited) {
        const pulse = red ? 1 : (.88 + Math.sin(t * 2.6 + v.def.req) * .14);
        v.ring.scale.setScalar(pulse);
        v.ring.material.opacity = red ? .5 : (.45 + Math.sin(t * 2.6 + v.def.req) * .22);
        v.gleam.position.y = v.gleamH + (red ? 0 : Math.sin(t * 2.0 + v.def.req) * 1.2);
        v.gleam.material.opacity = red ? .65 : (.55 + Math.sin(t * 3.1 + v.def.req) * .25);
        v.pillar.material.uniforms.uOp.value = red ? .3 : (.26 + Math.sin(t * 2.2 + v.def.req) * .08);
      }

      const ex = v.extra;
      if (v.def.id === "lighthouse") {
        if (!red) ex.beam.rotation.y += dt * (1.1 + celeb * 3.4);
        const flash = celeb > 0 && !red ? (.5 + .5 * Math.sin(t * 16)) : 0;
        ex.sMat.opacity = .32 + celeb * (.35 + flash * .22);
        ex.lanternMat.color.setHex(celeb > 0 && flash > .5 ? 0xffffff : 0xfff2a8);
      } else if (v.def.id === "campfire") {
        const fs = 1 + (red ? 0 : Math.sin(t * 9) * .08) + celeb * .55;
        ex.flame.scale.set(1 + celeb * .28, fs, 1 + celeb * .28);
        for (const r of ex.smoke) {
          r.f = (r.f + dt * (red ? .04 : .16 + celeb * .12)) % 1;
          r.m.position.set(Math.sin(t * 1.2 + r.f * 6) * (1.2 * r.f), 2.2 + r.f * 21, Math.cos(t * .9 + r.f * 5) * (.9 * r.f));
          r.m.scale.setScalar(.55 + r.f * 2.1);
          r.rm.opacity = (1 - r.f) * .45;
        }
        for (const g of ex.sparks) {
          g.m.visible = celeb > 0 && !red;
          if (g.m.visible) {
            g.f = (g.f + dt * .85) % 1;
            const rad = g.r * (.4 + g.f * 1.6);
            g.m.position.set(Math.cos(g.a + t * 2.5) * rad, 1.5 + g.f * 14, Math.sin(g.a + t * 2.5) * rad);
            g.m.scale.setScalar(Math.max(.1, 1 - g.f));
          }
        }
      } else if (v.def.id === "windmill") {
        const targetSpin = red ? .2 : (.7 + celeb * 4.2);
        ex.spin += (targetSpin - ex.spin) * Math.min(1, dt * 3);
        ex.hub.rotation.z -= dt * ex.spin;
      } else if (v.def.id === "balloon") {
        const lift = celeb * (red ? 3.5 : (5.5 + Math.sin(t * 4.5) * .9));
        const bob = red ? 0 : Math.sin(t * 1.4) * .75;
        ex.basketGrp.position.y = bob + lift;
        ex.burner.scale.setScalar(1 + celeb * .95);
        ex.burnerGlow.scale.setScalar(6 + celeb * 7);
        ex.burnerGlow.material.opacity = .4 + celeb * .5;
      } else if (v.def.id === "sailboat") {
        const rock = red ? 0 : (1 + celeb * 1.4);
        ex.boat.position.y = Math.sin(t * 1.8) * .25 * rock;
        ex.boat.rotation.z = Math.sin(t * 1.5) * .08 * rock;
        ex.boat.rotation.x = Math.cos(t * 1.2) * .05 * rock;
        const puff = 1 + celeb * (red ? .25 : (.35 + Math.sin(t * 7) * .12));
        ex.mainSail.scale.set(puff, 1, 1 + celeb * .12);
        ex.jib.scale.set(puff, 1, 1 + celeb * .12);
      }
    }
  }

  /* ---------- The Fox ---------- */
  function buildFox() {
    fox = new T.Group(); scene.add(fox);
    rig = new T.Group(); rig.rotation.order = "ZXY"; rig.position.y = PIVOT_Y; fox.add(rig);
    innerRig = new T.Group(); innerRig.position.y = -PIVOT_Y; rig.add(innerRig);
    foxPivot = new T.Group(); foxPivot.position.y = PIVOT_Y; foxPivot.rotation.order = "ZXY"; innerRig.add(foxPivot);
    body = new T.Group(); body.position.y = -PIVOT_Y; foxPivot.add(body);

    const OR = "#f07c32", WH = "#fff4e6", BK = "#2d1f24", BR = "#5b3a2e", RD = "#e2435a";
    const part = (geo, color, x, y, z, o = {}) => {
      const m = new T.Mesh(geo, toon(color)); m.position.set(x, y, z);
      if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s);
      m.castShadow = true;
      if (o.outline !== false) m.add(new T.Mesh(geo, outline(o.thick || .03)));
      (o.to || body).add(m); return m;
    };
    const sphere = (r, a = 18, b = 14) => new T.SphereGeometry(r, a, b);
    // Torso and belly
    part(new T.CapsuleGeometry(.36, .42, 6, 14), OR, 0, .9, 0, { r: [.18, 0, 0] });
    part(sphere(.3), WH, 0, .86, .2, { s: [.92, 1.15, .62], outline: false });
    // Legs (dark socks) and arms holding the lines
    for (const s of [-1, 1]) {
      const lg = new T.Group(); lg.position.set(s * .17, .62, .02); body.add(lg); legs.push(lg);
      part(new T.CapsuleGeometry(.1, .3, 4, 8), BR, 0, -.26, 0, { to: lg });
      const arm = part(new T.CapsuleGeometry(.08, .42, 4, 8), OR, s * .34, 1.32, .06, { r: [0, 0, -s * .45] });
      part(sphere(.09, 8, 6), BR, 0, .28, 0, { to: arm, outline: false });
    }
    // Scarf around neck
    part(new T.TorusGeometry(.3, .09, 8, 18), RD, 0, 1.24, .02, { r: [Math.PI / 2 + .2, 0, 0] });
    // Head
    head = new T.Group(); head.position.set(0, 1.62, .08); body.add(head);
    part(sphere(.5, 22, 16), OR, 0, 0, 0, { s: [1.06, .92, 1], to: head });
    for (const s of [-1, 1]) {
      part(sphere(.23, 12, 10), WH, s * .27, -.14, .24, { to: head, s: [1, .85, .9], outline: false });
      const eyeMesh = part(sphere(.075, 10, 8), BK, s * .19, .07, .43, { to: head, s: [1, 1.35, .6], outline: false });
      part(sphere(.025, 6, 4), "#ffffff", .02, .035, .05, { to: eyeMesh, outline: false });
      foxEyes.push(eyeMesh);
      const eg = new T.Group(); eg.position.set(s * .27, .36, -.04); eg.rotation.set(-.15, 0, -s * .28); head.add(eg); ears.push(eg);
      part(new T.ConeGeometry(.18, .5, 12), OR, 0, .2, 0, { to: eg });
      part(new T.ConeGeometry(.11, .32, 10), BR, 0, .17, .07, { to: eg, outline: false });
    }
    part(sphere(.21, 14, 10), WH, 0, -.12, .4, { to: head, s: [1, .78, 1.35] });
    part(sphere(.075, 10, 8), BK, 0, -.06, .67, { to: head, outline: false });

    // Tail: bushy with a white tip, swinging with spring lag
    tailPivot = new T.Group(); tailPivot.position.set(0, .72, -.38); body.add(tailPivot);
    tail = new T.Group(); tailPivot.add(tail);
    const TL = 1.35, prof = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(i === 14 ? 0 : .07 + .28 * Math.sin(Math.PI * Math.pow(t, .75)), t * TL)); }
    const tg = new T.LatheGeometry(prof, 14), tc = [], cO = new T.Color(OR), cW = new T.Color(WH);
    for (let i = 0; i < tg.attributes.position.count; i++) { const c = tg.attributes.position.getY(i) / TL > .7 ? cW : cO; tc.push(c.r, c.g, c.b); }
    tg.setAttribute("color", new T.Float32BufferAttribute(tc, 3));
    const tm = new T.Mesh(tg, toon("#ffffff", { vc: true })); tm.rotation.x = -2.1; tm.castShadow = true; tail.add(tm);
    tm.add(new T.Mesh(tg, outline(.03)));

    // Fluttering scarf tail: ribbon mesh updated every frame
    const sg = new T.BufferGeometry(), SN = 10;
    sg.setAttribute("position", new T.BufferAttribute(new Float32Array((SN + 1) * 2 * 3), 3));
    const idx = []; for (let i = 0; i < SN; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    sg.setIndex(idx);
    scarf = new T.Mesh(sg, toon(RD, { side: T.DoubleSide })); scarf.castShadow = true; scarf.frustumCulled = false;
    body.add(scarf);
  }

  function stepScarf(t, power) {
    const pa = scarf.geometry.attributes.position, SN = 10;
    for (let i = 0; i <= SN; i++) {
      const s = i / SN, wave = Math.sin(t * 11 - s * 6) * .1 * s * (.4 + power), side = Math.sin(t * 8 - s * 5 + 1) * .12 * s * (.3 + power);
      const x = -.12 + side, y = 1.22 - s * (.55 - power * .4) + wave, z = -.22 - s * (.4 + power * .55);
      pa.setXYZ(i * 2, x - .07, y, z); pa.setXYZ(i * 2 + 1, x + .07, y - .03, z);
    }
    pa.needsUpdate = true; scarf.geometry.computeVertexNormals(); scarf.geometry.computeBoundingSphere();
  }

  /* ---------- The Wing: cellular airfoil that billows in the wind ---------- */
  const VPC = (SUBDIVS + 1) * (CHORD_SEGS + 1) * 2; // vertices per cell
  const vi = (c, j, k, s) => c * VPC + (j * (CHORD_SEGS + 1) + k) * 2 + s;
  function buildWing() {
    const n = CELLS * VPC, colors = new Float32Array(n * 3), idx = [], c1 = new T.Color();
    for (let c = 0; c < CELLS; c++) {
      for (let j = 0; j <= SUBDIVS; j++) for (let k = 0; k <= CHORD_SEGS; k++) for (let s = 0; s < 2; s++) {
        c1.set(WING_COLORS[c]); if (s) c1.multiplyScalar(.82);
        colors.set([c1.r, c1.g, c1.b], vi(c, j, k, s) * 3);
      }
      for (let j = 0; j < SUBDIVS; j++) {
        for (let k = 0; k < CHORD_SEGS; k++) {
          const a = vi(c, j, k, 0), b = vi(c, j + 1, k, 0), d = vi(c, j, k + 1, 0), e = vi(c, j + 1, k + 1, 0);
          idx.push(a, b, d, b, e, d);                        // top surface
          idx.push(a + 1, d + 1, b + 1, b + 1, d + 1, e + 1); // bottom surface
        }
        const a = vi(c, j, 0, 0), b = vi(c, j + 1, 0, 0);    // leading edge (open cells)
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    wingGeo = new T.BufferGeometry();
    wingGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
    wingGeo.setAttribute("color", new T.BufferAttribute(colors, 3));
    wingGeo.setIndex(idx);
    wingMesh = new T.Mesh(wingGeo, toon("#ffffff", { vc: true, side: T.DoubleSide }));
    wingMesh.castShadow = true; wingMesh.frustumCulled = false; innerRig.add(wingMesh);
    const o = new T.Mesh(wingGeo, outline(.045)); o.frustumCulled = false; wingMesh.add(o);

    lineGeo = new T.BufferGeometry();
    lineGeo.setAttribute("position", new T.BufferAttribute(new Float32Array((CELLS + 1) * 2 * 2 * 3), 3));
    const lines = new T.LineSegments(lineGeo, new T.LineBasicMaterial({ color: "#5a4656", transparent: true, opacity: .8 }));
    lines.frustumCulled = false; innerRig.add(lines); wingMesh.userData.lines = lines;
  }
  // Point on the wing: u = -1..1 across span, v = 0 (leading) .. 1 (trailing), s = 0 top / 1 bottom
  const wingPoint = (() => {
    let out = null;
    return (u, v, s, t, flutter, leftB, rightB) => {
      if (!out) out = new T.Vector3();
      const tuck = phase === "fly" ? Math.max(0, lean) * .22 : 0;
      const a = u * SPAN * (1 - folded * .45 - tuck), sa = Math.sin(a), ca = Math.cos(a);
      const chord = 2.1 * (1 - .3 * u ** 4);
      const th = s ? -.06 * Math.sqrt(v) * (1 - v) : .62 * Math.sqrt(v) * (1 - v) * (1 - .4 * u ** 4);
      const wave = Math.sin(t * 8 + u * 7 + v * 4) * .035 * v * flutter + Math.sin(t * 13 + u * 11) * .015 * flutter;
      const brake = (u < 0 ? rightB : leftB) * Math.abs(u) * v * v * .5;
      const off = th * (1 - folded) + wave;
      out.set(ARC_R * sa + sa * off, TOP_H - ARC_R * (1 - ca) + ca * off - brake, chord * (.5 - v));
      if (folded > 0) { out.y -= folded * folded * (TOP_H - .6) * (.55 + .45 * Math.abs(u)); out.z -= folded * 2.4; out.x *= 1 - folded * .3; }
      return out;
    };
  })();
  function stepWing(t) {
    const pa = wingGeo.attributes.position, flutter = .4 + Math.min(1.4, Math.abs(speed - 8) * .12 + Math.abs(steer) * .5);
    const leftB = Math.max(0, -steer), rightB = Math.max(0, steer);
    for (let c = 0; c < CELLS; c++) for (let j = 0; j <= SUBDIVS; j++) {
      const u = -1 + 2 * (c * SUBDIVS + j) / (CELLS * SUBDIVS);
      for (let k = 0; k <= CHORD_SEGS; k++) for (let s = 0; s < 2; s++) {
        const q = wingPoint(u, k / CHORD_SEGS, s, t, flutter, leftB, rightB);
        pa.setXYZ(vi(c, j, k, s), q.x, q.y, q.z);
      }
    }
    pa.needsUpdate = true; wingGeo.computeVertexNormals();
    // Suspension lines: from cell ribs down to the fox's shoulders
    const sn = lineGeo.attributes.position, shoulders = [new T.Vector3(.36, 1.55, .08), new T.Vector3(-.36, 1.55, .08)];
    const e = new T.Euler(foxPivot.rotation.x, 0, foxPivot.rotation.z, "ZXY");
    shoulders.forEach(v => { v.y -= PIVOT_Y; v.applyEuler(e); v.y += PIVOT_Y; });
    let k = 0;
    for (let b = 0; b <= CELLS; b++) {
      const u = -1 + 2 * b / CELLS, sh = u > 0 ? shoulders[0] : shoulders[1];
      for (const v of [.2, .65]) {
        const q = wingPoint(u, v, 1, t, flutter, leftB, rightB);
        sn.setXYZ(k++, q.x, q.y, q.z); sn.setXYZ(k++, sh.x, sh.y, sh.z);
      }
    }
    sn.needsUpdate = true;
  }

  /* ---------- Sense of speed: wingtip trails and wind streaks ---------- */
  const TRAIL_N = 40;
  function buildTrails() {
    trails = [];
    for (let i = 0; i < 2; i++) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
      const c = new Float32Array(TRAIL_N * 2 * 4);
      for (let k = 0; k < TRAIL_N; k++) { const a = (1 - k / TRAIL_N) ** 1.5 * .55; c.set([1, 1, 1, a, 1, 1, 1, a], k * 8); }
      g.setAttribute("color", new T.BufferAttribute(c, 4));
      const idx = []; for (let k = 0; k < TRAIL_N - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setIndex(idx);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }));
      m.frustumCulled = false; m.visible = false; scene.add(m);
      trails.push({ m, pts: [] });
    }
    updateTrailColor();
  }
  // Reward for visiting landmarks: wingtip trails grow more colorful with each discovery
  function updateTrailColor() {
    if (!trails || !trails.length || !T) return;
    const n = Math.min(5, visited.size), c = new T.Color();
    const palettes = [
      ["#ffffff"],
      ["#fff4b8", "#ffe07a"],
      ["#ff9f7a", "#ffe07a", "#fff4b8"],
      ["#7cc8f2", "#9ee39a", "#ffe07a"],
      ["#ff8a7a", "#ffe07a", "#9ee39a", "#7cc8f2", "#f59ac8"],
      WING_COLORS
    ];
    const pal = palettes[n];
    for (const sp of trails) {
      const ca = sp.m.geometry.attributes.color, arr = ca.array;
      for (let k = 0; k < TRAIL_N; k++) {
        const f = k / (TRAIL_N - 1);
        const a = (1 - k / TRAIL_N) ** 1.45 * (n >= 4 ? .78 : .58 + n * .04);
        if (pal.length === 1) c.set(pal[0]);
        else {
          const pIdx = f * (pal.length - 1), i0 = Math.floor(pIdx), i1 = Math.min(pal.length - 1, i0 + 1);
          c.set(pal[i0]).lerp(new T.Color(pal[i1]), pIdx - i0);
        }
        arr.set([c.r, c.g, c.b, a, c.r, c.g, c.b, a], k * 8);
      }
      ca.needsUpdate = true;
    }
  }
  function stepTrails(flying) {
    const v = new T.Vector3();
    const width = visited.size >= 5 ? .14 : .09 + visited.size * .008;
    trails.forEach((sp, i) => {
      if (!flying) { sp.m.visible = false; sp.pts.length = 0; return; }
      v.copy(wingPoint(i ? -1 : 1, 1, 0, 0, 0, 0, 0)); innerRig.localToWorld(v);
      sp.pts.unshift(v.clone()); if (sp.pts.length > TRAIL_N) sp.pts.pop();
      const pa = sp.m.geometry.attributes.position;
      for (let k = 0; k < TRAIL_N; k++) {
        const q = sp.pts[Math.min(k, sp.pts.length - 1)], b = width * (1 - k / TRAIL_N);
        pa.setXYZ(k * 2, q.x, q.y + b, q.z); pa.setXYZ(k * 2 + 1, q.x, q.y - b, q.z);
      }
      pa.needsUpdate = true; sp.m.visible = sp.pts.length > 2;
    });
  }
  const STREAK_N = 46;
  function buildWindLines() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(STREAK_N * 2 * 3), 3));
    windLines = new T.LineSegments(g, new T.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    windLines.frustumCulled = false; windLines.userData.d = Array.from({ length: STREAK_N }, () => new T.Vector3(1e5, 0, 0)); scene.add(windLines);
  }
  function stepWindLines(dt, flying) {
    const m = windLines.material, f = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const vel = new T.Vector3(f.x * speed, vy, f.z * speed), vn = vel.clone().normalize();
    const target = flying ? clamp((speed - 9) / 14, 0, 1) * .62 + skimEff * .28 + cloudEff * .15 + .1 : 0;
    m.opacity += (target - m.opacity) * Math.min(1, dt * 3);
    if (m.opacity < .01) return;
    const pa = windLines.geometry.attributes.position, right = new T.Vector3(-f.z, 0, f.x), len = .6 + speed * .13 + skimEff * .8;
    windLines.userData.d.forEach((q, i) => {
      const rel = q.clone().sub(pos);
      if (rel.dot(vn) < -6 || rel.length() > 40) {
        const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 9;
        q.copy(pos).addScaledVector(vn, 18 + Math.random() * 16).addScaledVector(right, Math.cos(a) * r).add(new T.Vector3(0, Math.sin(a) * r * .7 + 2, 0));
      }
      pa.setXYZ(i * 2, q.x, q.y, q.z); pa.setXYZ(i * 2 + 1, q.x - vn.x * len, q.y - vn.y * len, q.z - vn.z * len);
    });
    pa.needsUpdate = true;
  }

  /* ---------- Skim spray when flying low and fast over water/land ---------- */
  const SKIM_N = 64;
  function buildSkim() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(SKIM_N * 3), 3));
    skimPts = new T.Points(g, new T.PointsMaterial({ size: 1.4, map: dotTex(), color: "#e8fbff", transparent: true, opacity: 0,
      depthWrite: false, blending: T.AdditiveBlending }));
    skimPts.frustumCulled = false;
    skimPts.userData.d = Array.from({ length: SKIM_N }, (_, i) => ({ x: 1e5, y: 0, z: 0, vx: 0, vz: 0, life: i / SKIM_N }));
    scene.add(skimPts);
  }
  function stepSkim(dt) {
    if (!skimPts) return;
    const m = skimPts.material, active = phase === "fly" && skimEff > .12;
    m.opacity += ((active ? .3 + skimEff * .6 : 0) - m.opacity) * Math.min(1, dt * 7);
    if (m.opacity < .01) return;
    const arr = skimPts.geometry.attributes.position.array;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    const overWater = terrainHeight(pos.x, pos.z) < .35;
    m.color.set(overWater ? "#e8fbff" : "#fff2d0");
    skimPts.userData.d.forEach((d, i) => {
      d.life += dt * 1.9;
      if (d.life >= 1 && active) {
        d.life = 0;
        const side = i % 2 ? 1 : -1;
        d.x = pos.x + rx * side * (.8 + Math.random() * 1.1) - fx * 1.2;
        d.z = pos.z + rz * side * (.8 + Math.random() * 1.1) - fz * 1.2;
        d.y = groundY(d.x, d.z) + .25;
        d.vx = (rx * side * (4.5 + Math.random() * 3) - fx * 3.5);
        d.vz = (rz * side * (4.5 + Math.random() * 3) - fz * 3.5);
      } else {
        d.x += d.vx * dt; d.z += d.vz * dt;
        d.y = groundY(d.x, d.z) + .25 + Math.sin(d.life * Math.PI) * .9;
      }
      arr[i * 3] = d.x; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = d.z;
    });
    skimPts.geometry.attributes.position.needsUpdate = true;
  }

  /* ---------- Controls ---------- */
  function readControls() {
    // Left/right = turn. High on screen = lean back (slow), low on screen = lean forward (fast dive).
    let s = 0, l = 0;
    if (finger) {
      const b = cv.getBoundingClientRect(), dx = (finger.x - (b.left + b.width / 2)) / (b.width * .3);
      s = Math.abs(dx) < .08 ? 0 : clamp(dx, -1, 1);
      const dy = (finger.y - (b.top + b.height * .52)) / (b.height * .3);
      l = Math.abs(dy) < .2 ? 0 : clamp((dy - Math.sign(dy) * .2) / .8, -1, 1);
    }
    if (keys.left) s -= 1; if (keys.right) s += 1; if (keys.down || keys.dive) l += 1; if (keys.up) l -= 1;
    return { s: clamp(s, -1, 1), l: clamp(l, -1, 1) };
  }
  function onDown(e) {
    if (!alive || !renderer) return;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (phase === "ready") onAction();
  }
  function onMove(e) {
    if (!finger || e.pointerId !== finger.id) return;
    if (phase === "landed") {
      lookYaw -= (e.clientX - finger.x) * .0065;
      lookPitch = clamp(lookPitch + (e.clientY - finger.y) * .0045, -.35, .55);
    }
    finger.x = e.clientX; finger.y = e.clientY;
  }
  function onUp(e) { if (finger && e.pointerId === finger.id) finger = null; }
  function onKey(e) {
    const down = e.type === "keydown";
    if (e.key === "ArrowLeft") keys.left = down;
    else if (e.key === "ArrowRight") keys.right = down;
    else if (e.key === "ArrowDown") keys.down = down;
    else if (e.key === "ArrowUp") { keys.up = down; if (down && !e.repeat && phase === "ready") onAction(); }
    else if (e.key === " ") {
      e.preventDefault();
      keys.dive = down;
      if (down && !e.repeat && phase !== "fly") onAction();
    } else if (down && !e.repeat && e.key === "Enter") onAction();
  }
  function onAction() {
    if (phase === "ready") startJump();
    else if (phase === "landed" && performance.now() - landedAt > waitUp) startWhirlwind();
  }

  /* ---------- Phases ---------- */
  function showBtn(icon) { const b = $(".gl-btn"); if (!icon) { b.hidden = true; return; } setIcon(b, icon); b.hidden = false; }
  function setPhase(f) { phase = f; phaseTime = 0; }

  function setReady() {
    setPhase("ready");
    pos = new T.Vector3(PEAK.x, terrainHeight(PEAK.x, PEAK.z), PEAK.z);
    yaw = openDirection(pos.x, pos.z, pos.y + 6); vy = 0; bank = 0; speed = 0; yawVel = 0; folded = 1;
    showBtn(UI_ICONS.fox);
  }
  function startJump() { setPhase("jump"); showBtn(null); Game.sfx.click(); }
  function startFly() { setPhase("fly"); showBtn(null); }
  function doLand(water) {
    setPhase("landed"); landedIn = water ? "water" : "ground"; landedAt = performance.now();
    lookYaw = 0; lookPitch = 0;
    pos.y = water ? -.35 : terrainHeight(pos.x, pos.z); vy = 0; speed = 0;
    const sp = screenPoint(pos);
    const v = nearLandmark(pos.x, pos.z);
    waitUp = v ? 1800 : 700;
    if (v) {
      if (v.celebTime <= 0) celebrateLandmark(v, sp);
    } else {
      Game.tone(water ? [300, 200, 140] : [220, 170], .1, "triangle");
      if (!reducedMotion()) Game.burst(sp.x, sp.y, water ? "💧💦💧💦💧" : "🍃🌼🍃✨🍃");
      if (water && !said.splash) { said.splash = true; later(() => Game.say("Plask! Ræven landede i vandet.", null, "glide-splash"), 300); }
      else if (!said.landed) { said.landed = true; later(() => Game.say("Du er landet! Tryk, så løfter vinden dig op igen.", null, "glide-landed"), 400); }
    }
    later(() => phase === "landed" && showBtn(UI_ICONS.whirlwind), waitUp);
    idleVoice = 0;
  }
  function startWhirlwind() {
    setPhase("whirl"); showBtn(null);
    const start = pos.y, target = Math.max(pos.y, groundY(pos.x, pos.z)) + 30;
    const newYaw = openDirection(pos.x, pos.z, target);
    let d = newYaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    fox.userData.whirl = { start, target, yaw0: yaw, dYaw: d + Math.PI * 4 };
    liftCount++;
    if ((liftCount === 1 || liftCount % 5 === 0) && !Game.isTalking()) Game.say("Op i luften igen!", null, "glide-up");
    Game.tone([392, 523, 659, 784], .09, "sine");
  }

  /* ---------- Main loop ---------- */
  function screenPoint(v) {
    const q = new T.Vector3(v.x, v.y + 1.2, v.z).project(camera), b = cv.getBoundingClientRect();
    return { x: b.left + (q.x + 1) / 2 * b.width, y: b.top + (1 - q.y) / 2 * b.height };
  }
  function updraftAtFox() {
    let l = 0, nearest = 1e9;
    for (const [x, z] of UPDRAFTS) {
      const d = Math.hypot(pos.x - x, pos.z - z); nearest = Math.min(nearest, d);
      l += 1 - ss(9, 19, d); // wide updrafts so they're easy to catch even at high speed
    }
    return { l: Math.min(1, l) * UPDRAFT_LIFT * (1 - ss(CEILING - 25, CEILING, pos.y)), nearest };
  }
  const spring = (f, target, k, d, dt) => { f.v += ((target - f.x) * k - f.v * d) * dt; f.x += f.v * dt; };

  function stepFox(dt, t) {
    const vyPrev = vy, speedPrev = speed;
    let swingTarget = 0, pitchTarget = 0, legSwing = .2, power = 0, hop = 0, leanTarget = 0;
    if (phase === "ready") {
      hop = Math.abs(Math.sin(t * 2.2)) * .04; steer = 0;
    } else if (phase === "jump") {
      // Run a few steps, unfold the wing behind the fox, then leap off
      const k = phaseTime, f = { x: Math.sin(yaw), z: Math.cos(yaw) };
      pos.x += f.x * 5.5 * dt; pos.z += f.z * 5.5 * dt;
      hop = Math.abs(Math.sin(k * 14)) * .14; leanTarget = .25;
      legs.forEach((b, i) => b.rotation.x = Math.sin(k * 14 + i * Math.PI) * .8);
      if (k > .55) pos.y += (4 - (k - .55) * 6) * dt; else pos.y = terrainHeight(pos.x, pos.z);
      folded = 1 - ss(.1, 1.0, k);
      if (k > 1.1) { vy = 1; speed = 7; Game.tone([523, 784], .12, "sine"); startFly(); }
    } else if (phase === "fly") {
      flyTime += dt;
      let { s, l: leanIn } = readControls();
      lean += (leanIn - lean) * Math.min(1, dt * 2.5);
      if (Math.abs(s) > .1) steerTime += dt;
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > ARCHIPELAGO_R * 1.2) { // far out at sea: gently turn back toward the islands
        let d = Math.atan2(-pos.x, -pos.z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        s = clamp(s - clamp(d * 1.5, -1, 1) * Math.min(1, (dist - ARCHIPELAGO_R * 1.2) / 40), -1, 1);
      }
      steer += (s - steer) * Math.min(1, dt * 4);
      yawVel += (-steer * TURN_RATE - yawVel) * Math.min(1, dt * 3);
      yaw += yawVel * dt;
      bank += (steer * .62 - bank) * Math.min(1, dt * 2.5);
      const { l, nearest } = updraftAtFox();
      const windF = Math.min(1, l / UPDRAFT_LIFT);
      const agl = pos.y - groundY(pos.x, pos.z);
      // 1) Ground effect (skim): low and fast over water/beach cushions descent and kicks up spray
      skimEff = (1 - ss(1.0, 5.5, agl)) * clamp((speed - 12.5) / 10, 0, 1);
      // 2) Cloud surf: high in the cloud layer extends glide ratio
      cloudEff = ss(56, 70, pos.y) * (1 - ss(88, 108, pos.y));
      // 3) Ridge lift: flying fast up a slope grants extra lift
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const slope = (groundY(pos.x + fx * 3, pos.z + fz * 3) - groundY(pos.x - fx * 3, pos.z - fz * 3)) / 6;
      const ridge = slope > .06 && speed > 12 && agl < 20
        ? Math.min(1.2, slope * 2.0) * (1 - ss(7, 20, agl)) * Math.max(0, speed - 11) * .38 : 0;

      // Dive-and-swoop loop: diving builds high speed; pulling back converts speed into a steep climb.
      // Inside updrafts, lift dominates dive, and high speed adds a slingshot boost.
      const dive = Math.max(0, lean);
      const diveSink = dive * dive * 13.5 * (1 - windF * .7);
      let sink = SINK_RATE * (1 + Math.abs(steer) * .25) * (lean > 0 ? 1 : 1 + lean * .25) + diveSink;
      sink *= (1 - skimEff * .85) * (1 - cloudEff * .35);
      const excess = Math.max(0, speed - BASE_SPEED);
      const swoop = excess * (lean < 0 ? -lean * .62 : dive < .15 ? .04 : 0);
      const slingshot = excess * .22 * windF;
      const cloudLift = cloudEff * Math.max(0, speed - 16) * .03;
      let targetVy = -sink + l + slingshot + swoop + ridge + cloudLift;
      const skimming = skimEff > .25 && dive < .35 && agl < 3.4;
      if (skimming) targetVy = Math.max(targetVy, (3.2 - agl) * .9);
      const vyResp = skimming && vy < 0 ? 6.5 : windF > .15 ? 4.2 : (lean < -.1 && excess > 2) ? 3.5 : dive > .2 ? 3.2 : 2.0;
      vy += (targetVy - vy) * Math.min(1, dt * vyResp);

      if (vy < -1.0) speed += (-vy - .8) * 2.4 * dt;
      if (windF > .1) speed += windF * 2.8 * dt;
      if (lean < 0 && swoop > 0) speed -= swoop * .45 * dt;
      const targetSpeed = BASE_SPEED + (lean < 0 ? lean * 3.5 : dive * 12);
      const drag = speed > targetSpeed
        ? (.18 + dive * .05) * (1 - skimEff * .35) * (1 - cloudEff * .3)
        : 1.3;
      speed += (targetSpeed - speed) * Math.min(1, dt * drag);
      speed = clamp(speed, 5.5, 52);
      leanTarget = lean > 0 ? lean * .82 : lean * .45;
      pos.x += Math.sin(yaw) * speed * dt; pos.z += Math.cos(yaw) * speed * dt; pos.y += vy * dt;
      const inside = l > .3 * UPDRAFT_LIFT;
      if (inside && !inUpdraft) { fovKick = 7; Game.tone([330, 440, 554], .1, "sine"); }
      inUpdraft = inside;
      swingTarget = bank * .55; legSwing = .35 + Math.min(.6, Math.abs(vy) * .06); power = clamp((speed - 6) / 16, 0, 1);
      const g = terrainHeight(pos.x, pos.z);
      if (pos.y <= Math.max(g, 0) + .05) { doLand(g < 0); return; }
      if (!said.steer && flyTime > 7 && steerTime < .5 && !Game.isTalking()) { said.steer = true; Game.say("Hold fingeren til venstre eller til højre for at dreje.", null, "glide-steer"); }
      if (!said.wind && nearest < 30 && flyTime > 3 && !Game.isTalking()) { said.wind = true; Game.say("Flyv ind i den glitrende vind, så kommer du højt op!", null, "glide-wind"); }
    } else if (phase === "landed") {
      skimEff = 0; cloudEff = 0;
      bank += -bank * Math.min(1, dt * 2.5); steer *= .9; yawVel = 0; lean *= .9;
      folded = Math.min(1, folded + dt * 1.5);
      if (landedIn === "water") hop = Math.sin(t * 2) * .06 - .1;
      else {
        // Soft knee bend on landing followed by a little happy hop
        const k = phaseTime;
        hop = -.12 * Math.sin(Math.min(1, k / .4) * Math.PI) + (k > .55 && k < .95 ? .1 * Math.sin((k - .55) / .4 * Math.PI) : 0);
      }
      pos.y = landedIn === "water" ? -.35 : terrainHeight(pos.x, pos.z);
      idleVoice += dt;
      if (idleVoice > 12 && !said.landed2 && !Game.isTalking()) { said.landed2 = true; Game.say("Tryk, så løfter vinden dig op igen.", null, "glide-landed"); }
    } else if (phase === "whirl") {
      const hv = fox.userData.whirl, k = Math.min(1, phaseTime / 2.6), e = 1 - Math.pow(1 - k, 3);
      pos.y = hv.start + (hv.target - hv.start) * e;
      yaw = hv.yaw0 + hv.dYaw * e;
      bank += -bank * Math.min(1, dt * 2.5);
      folded = 1 - ss(.6, 1, k);
      legSwing = .6; power = .6;
      if (k >= 1) { vy = 0; speed = 8; startFly(); }
    }

    // Fox swings like a pendulum under the wing: outward in turns, fore/aft on acceleration.
    // On the ground it settles smoothly (critically damped).
    if (phase === "fly" || phase === "whirl") {
      pitchTarget = clamp(-(speed - speedPrev) / Math.max(dt, .001) * .06 + (vy - vyPrev) / Math.max(dt, .001) * .02, -.45, .45) + .1 - lean * .12;
      spring(swingR, swingTarget, 16, 3.2, dt); spring(swingP, pitchTarget, 12, 3, dt);
    } else { spring(swingR, 0, 9, 6, dt); spring(swingP, 0, 9, 6, dt); }
    foxPivot.rotation.set(swingP.x, 0, swingR.x);
    // Body leans forward/back around the harness (~1.4 above feet)
    bodyLean += (leanTarget - bodyLean) * Math.min(1, dt * 4);
    bodyHop += (hop - bodyHop) * Math.min(1, dt * 14);
    body.rotation.x = bodyLean;
    body.position.set(0, -PIVOT_Y + bodyHop + 1.4 * (1 - Math.cos(bodyLean)), -1.4 * Math.sin(bodyLean));

    // Lively character details
    head.rotation.y = clamp(yawVel * .45, -.5, .5);
    head.rotation.x = phase === "fly" ? .12 : 0;
    ears.forEach((o, i) => { o.rotation.x = -.15 - power * .5 + Math.sin(t * 22 + i) * .06 * power; });
    if (phase === "fly" || phase === "whirl") legs.forEach((b, i) => { b.rotation.x = Math.sin(t * 3 + i * 1.7) * legSwing - swingP.x * .8 + .25 + lean * .55; });
    else if (phase !== "jump") legs.forEach(b => { b.rotation.x *= .85; });
    spring(tailS, -yawVel * .5 + swingR.x * .6, 10, 2.5, dt);
    tailPivot.rotation.y = tailS.x + Math.sin(t * (phase === "landed" ? 9 : 2.4)) * (phase === "landed" ? .35 : .25);
    tailPivot.rotation.x = -power * .45;
    nextBlink -= dt; if (nextBlink < 0) { blink = .14; nextBlink = 2.5 + Math.random() * 3; }
    blink = Math.max(0, blink - dt); foxEyes.forEach(o => o.scale.y = blink > 0 ? .15 : 1.35);
    stepScarf(t, power);

    fox.position.copy(pos); fox.rotation.y = yaw; rig.rotation.z = bank;
    // Wing pitches visibly forward in a dive and lifts its nose in a swoop
    const rigTarget = phase === "fly" ? clamp(-vy * .035 + lean * .26, -.24, .52) : 0;
    rig.rotation.x += (rigTarget - rig.rotation.x) * Math.min(1, dt * 3);
    wingMesh.visible = wingMesh.userData.lines.visible = folded < .98;
    if (wingMesh.visible) stepWing(t);

    // Whirlwind particles
    const hp = whirlPts, hm = hp.material;
    const mod = phase === "whirl" ? 1 - ss(.75, 1, phaseTime / 2.6) : 0;
    hm.opacity += (mod * .9 - hm.opacity) * Math.min(1, dt * 6);
    if (hm.opacity > .01) {
      const arr = hp.geometry.attributes.position.array;
      hp.userData.d.forEach((d, i) => {
        d.a += dt * 9; d.h = (d.h + dt * .5) % 1;
        const r = d.r * (.6 + d.h * 2.6);
        arr[i * 3] = pos.x + Math.cos(d.a) * r; arr[i * 3 + 1] = pos.y - 3 + d.h * 9; arr[i * 3 + 2] = pos.z + Math.sin(d.a) * r;
      });
      hp.geometry.attributes.position.needsUpdate = true;
    }
  }

  // Always keep a star ahead of the fox at its projected glide altitude so flying straight catches stars
  function placeStarAhead(dt) {
    nextAhead -= dt;
    if (phase !== "fly" || nextAhead > 0) return;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const s of stars) {
      if (!s.visible) continue;
      const dx = s.position.x - pos.x, dz = s.position.z - pos.z, fwd = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      const expectedY = pos.y + vy * fwd / Math.max(speed, 5);
      if (fwd > 8 && fwd < 80 && side < 7 && Math.abs(s.userData.y0 - expectedY) < 7) return;
    }
    let pick = stars.find(s => !s.visible), best = -1;
    if (!pick) for (const s of stars) { const d = s.position.distanceTo(pos); if (d > best) { best = d; pick = s; } }
    const dist = 42 + Math.random() * 16, side = (Math.random() - .5) * 8;
    const x = pos.x + fx * dist - fz * side, z = pos.z + fz * dist + fx * side;
    const y = clamp(pos.y + vy * dist / Math.max(speed, 5) + .5, groundY(x, z) + 5, 88);
    pick.position.set(x, y, z); pick.userData.y0 = y; pick.visible = true; pick.userData.waitUntil = 0;
    nextAhead = 10;
  }

  function awardStars(count, sp, silent, delayUnlock) {
    starCount += count;
    try { localStorage.setItem(SAVE_STARS, String(starCount)); } catch (e) {}
    const el = root && $(".gl-stars");
    if (el) { el.querySelector("b").textContent = starCount; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
    const nextLm = landmarks.find(v => !v.unlocked && starCount >= v.def.req);
    if (nextLm) {
      unlockLandmark(nextLm, delayUnlock);
      return true;
    }
    if (!silent && !Game.isTalking()) {
      if (!said.star) { said.star = true; Game.say("Du fangede en stjerne!", null, "glide-star"); }
      else if (starCount % 5 === 0) Game.say("", null, PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    }
    return false;
  }

  function stepStars(dt, t) {
    const c = new T.Vector3(pos.x, pos.y + 1.6, pos.z), flying = phase === "fly" || phase === "whirl";
    placeStarAhead(dt);
    for (const s of stars) {
      if (!s.visible) { if (t > s.userData.waitUntil) placeStar(s); continue; }
      s.userData.m.rotation.y += dt * 2;
      // Magnetize nearby stars toward the fox so precision isn't required
      const to = c.clone().sub(s.position), d = to.length();
      if (flying && d < 18 && d > .01) {
        const step = Math.min(d, dt * (10 + (18 - d) * 1.8));
        s.position.x += to.x / d * step; s.position.z += to.z / d * step; s.userData.y0 += to.y / d * step;
      }
      s.position.y = s.userData.y0 + Math.sin(t * 1.5 + s.id) * .4;
      if (flying && s.position.distanceTo(c) < 6) {
        s.visible = false; s.userData.waitUntil = t + 10; nextAhead = 10;
        Game.tone([1047, 1319, 1568, 2093], .07, "sine");
        const sp = screenPoint(s.position.clone().setY(s.position.y - 1.2)); if (!reducedMotion()) Game.burst(sp.x, sp.y, "⭐✨🌟✨");
        awardStars(1, sp, false);
      }
    }
  }

  function stepCamera(dt) {
    if (phase === "landed") {
      if (keys.left) lookYaw += 1.7 * dt;
      if (keys.right) lookYaw -= 1.7 * dt;
      if (keys.up) lookPitch = clamp(lookPitch - .9 * dt, -.35, .55);
      if (keys.down) lookPitch = clamp(lookPitch + .9 * dt, -.35, .55);
    }
    const angle = phase === "landed" ? yaw + lookYaw : yaw;
    const f = new T.Vector3(Math.sin(angle), 0, Math.cos(angle)), right = new T.Vector3(-f.z, 0, f.x);
    const close = phase === "landed" || phase === "ready" || phase === "jump";
    const flying = phase === "fly";
    const narrow = cv.clientWidth < cv.clientHeight;
    const back = (close ? 8.5 : 11.5 + clamp((speed - BASE_SPEED) * .2, -1, 3.2)) * (narrow ? 1.25 : 1);
    const up = phase === "landed" ? 3.4 + lookPitch * 5.5 : (close ? 3.4 : 4.2);
    // In turns, camera drifts slightly sideways and looks into the turn (less on narrow phone screens)
    const asp = cv.clientWidth / Math.max(1, cv.clientHeight), sid = flying ? clamp(asp, .3, 1) : 0;
    const target = new T.Vector3(pos.x - f.x * back, pos.y + up, pos.z - f.z * back).addScaledVector(right, yawVel * 2.2 * sid);
    if (phase === "landed") target.y = Math.max(target.y, groundY(target.x, target.z) + 2.2);
    const k = 1 - Math.exp(-dt * (phase === "landed" ? 7 : phase === "whirl" ? 2 : 2.8));
    camPos.lerp(target, k);
    const floor = groundY(camPos.x, camPos.z) + 1.5; if (camPos.y < floor) camPos.y = floor;
    const lookY = phase === "landed" ? 1.8 - lookPitch * 6.5 : (close ? 1.4 : 2.2);
    const look = new T.Vector3(pos.x + f.x * 7, pos.y + lookY, pos.z + f.z * 7).addScaledVector(right, -yawVel * 3 * sid);
    // Also track the fox itself (it swings out in turns), especially on narrow screens
    if (flying) { const rv = body.getWorldPosition(new T.Vector3()); rv.y += 1.6; look.lerp(rv, asp < 1 ? .65 : .3); }
    camLook.lerp(look, Math.min(1, k * 1.5));
    // Camera rolls gently with turns
    camRoll += ((flying ? bank * .35 : 0) - camRoll) * Math.min(1, dt * 2.5);
    camera.position.copy(camPos);
    camera.up.set(0, 1, 0).multiplyScalar(Math.cos(camRoll)).addScaledVector(right, Math.sin(camRoll));
    camera.lookAt(camLook);
    // Field of view widens with speed
    const baseFov = asp < 1 ? 72 : 58;
    fovKick *= Math.exp(-dt * 2);
    const targetFov = baseFov + (flying ? clamp((speed - BASE_SPEED) * 1.15, -3, 18) : 0) + fovKick;
    fov += (targetFov - fov) * Math.min(1, dt * 3);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    skyMesh.position.copy(camera.position);
    const sd = new T.Vector3(...SUN_DIR).normalize();
    const sx = pos.x + f.x * 45, sz = pos.z + f.z * 45;
    sunLight.target.position.set(sx, pos.y, sz); sunLight.position.set(sx + sd.x * 200, pos.y + sd.y * 200, sz + sd.z * 200);
  }

  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - (lastTime || now)) / 1000); lastTime = now;
    const t = now / 1000;
    phaseTime += dt; timeU.value = t;
    stepFox(dt, t);
    stepAudio();
    fox.updateMatrixWorld(true);
    stepTrails(phase === "fly");
    stepWindLines(dt, phase === "fly");
    stepSkim(dt);
    stepStars(dt, t);
    stepSkyRing(dt, t);
    stepUpdrafts(dt);
    stepBirds(dt, t);
    stepLandmarks(dt, t);
    stepCompass();
    cloudGrp.rotation.y += dt * .004;
    stepCamera(dt);
    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer) return;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  Game.register({
    id: "glider", name: "Svæveren", icon: FOX_ICON, color: "#bfe3ff",
    start(rt) {
      alive = true; timers = []; textures = []; matCache = {}; lastTime = 0; finger = null; keys = { left: false, right: false, down: false, up: false, dive: false }; lean = 0; bodyLean = 0; bodyHop = 0;
      said = {}; liftCount = 0; nextAhead = 10; steerTime = 0; recentRings = []; skyRing = null; skimEff = 0; cloudEff = 0;
      try { musicOn = localStorage.getItem(SAVE_MUSIC) !== "0"; } catch (e) { musicOn = true; } flyTime = 0; phaseTime = 0; phase = "start"; steer = 0; folded = 1;
      foxEyes = []; ears = []; legs = []; camRoll = 0; fov = 60; fovKick = 0; inUpdraft = false;
      swingR = { x: 0, v: 0 }; swingP = { x: 0, v: 0 }; tailS = { x: 0, v: 0 };
      try { starCount = parseInt(localStorage.getItem(SAVE_STARS) || "0", 10) || 0; } catch (e) { starCount = 0; }
      visited = new Set();
      try { const raw = JSON.parse(localStorage.getItem(SAVE_VISITED) || "[]"); if (Array.isArray(raw)) raw.forEach(x => visited.add(x)); } catch (e) {}
      preloadUrls([...LANDMARK_DEFS.map(v => v.icon.src), ...Object.values(UI_ICONS).map(icon => icon.src)]);
      Game.preload(["glide-hi", "glide-steer", "glide-wind", "glide-landed", "glide-splash", "glide-up", "glide-star",
        ...LANDMARK_DEFS.flatMap(v => [v.newKey, v.landKey]), ...PRAISE]);
      const stampsHtml = LANDMARK_DEFS.map(v => `<span class="gl-stamp" data-id="${v.id}" style="--gl-c:${v.color}">${iconTag(v.icon)}<span class="gl-stamp-star">${imgTag(UI_ICONS.star.src, UI_ICONS.star.fb)}</span></span>`).join("");
      rt.innerHTML = `<div class="gl"><canvas class="gl-cv"></canvas>
        <div class="gl-wait" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="8">
          <div class="gl-wait-icon">${imgTag(UI_ICONS.fox.src, UI_ICONS.fox.fb)}</div>
          <div class="gl-bar"><div class="gl-bar-fill"></div></div>
        </div>
        <div class="gl-stamps" aria-hidden="true">${stampsHtml}</div>
        <div class="gl-compass" hidden aria-hidden="true"><span class="gl-compass-icon">${imgTag(UI_ICONS.rainbow.src, UI_ICONS.rainbow.fb)}</span><span class="gl-compass-arrow"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 19.5 19.5 12 15.6 4.5 19.5Z"/></svg></span></div>
        <div class="gl-stars">${imgTag(UI_ICONS.star.src, UI_ICONS.star.fb)} <b>${starCount}</b></div>
        <button class="gl-music" aria-label="Musik">${imgTag(UI_ICONS.music.src, UI_ICONS.music.fb)}</button>
        <button class="gl-btn" hidden aria-label="Flyv">${imgTag(UI_ICONS.fox.src, UI_ICONS.fox.fb)}</button></div>`;
      root = rt.querySelector(".gl"); cv = $(".gl-cv");
      bindImgFallback(root);
      const setProgress = pct => {
        const v = root && $(".gl-wait"), fill = v && v.querySelector(".gl-bar-fill");
        if (fill) fill.style.width = `${clamp(pct, 6, 100)}%`;
        if (v) v.setAttribute("aria-valuenow", String(Math.round(pct)));
      };
      setProgress(8);
      updateStamps();
      setMusic(musicOn);
      $(".gl-music").addEventListener("click", e => { e.stopPropagation(); Game.sfx.click(); setMusic(!musicOn); });
      $(".gl-btn").addEventListener("click", e => { e.stopPropagation(); onAction(); });
      cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
      cv.addEventListener("pointerup", onUp); cv.addEventListener("pointercancel", onUp);
      addEventListener("resize", resize); addEventListener("keydown", onKey); addEventListener("keyup", onKey);
      startAudio();
      Game.three().then(async mod => {
        if (!alive) return;
        T = mod;
        setProgress(14); await yieldFrame(); if (!alive) return;
        const ok = await buildScene(setProgress);
        if (!ok || !alive) return;
        resize();
        setReady();
        const deep = Game.deep;
        if (deep === "fly" || deep === "landed") {
          folded = 0; pos.set(40, 45, -20); yaw = openDirection(pos.x, pos.z, pos.y); speed = BASE_SPEED; startFly();
          if (deep === "landed") { pos.set(60, 0, 110); pos.y = terrainHeight(pos.x, pos.z); doLand(pos.y < 0); }
        } else if (deep === "landmarks" || deep.startsWith("landed-landmark")) {
          // Unlock all 5 landmarks for testing
          for (const v of landmarks) { v.unlocked = true; v.popTime = 1; v.grp.visible = true; v.content.scale.setScalar(1); }
          if (deep === "landmarks") {
            folded = 0; pos.set(22, 48, 45); yaw = Math.atan2(52 - 22, 118 - 45); speed = BASE_SPEED; startFly();
          } else {
            const wantId = deep.replace(/^landed-landmark-?/, "") || "lighthouse";
            const v = landmarks.find(x => x.def.id === wantId) || landmarks[0];
            const ang = v.def.id === "sailboat" ? Math.atan2(.92, -.39) : Math.atan2(-v.def.x, -v.def.z);
            const lx = v.def.x + Math.sin(ang) * 16, lz = v.def.z + Math.cos(ang) * 16;
            const ly = terrainHeight(lx, lz);
            pos.set(lx, Math.max(0, ly), lz); yaw = Math.atan2(v.def.x - lx, v.def.z - lz);
            doLand(ly < 0);
          }
        } else later(() => Game.say("Tryk på skærmen, så hopper ræven ud og flyver!", null, "glide-hi"), 700);
        updateStamps();
        fox.position.copy(pos); fox.rotation.y = yaw;
        wingMesh.visible = wingMesh.userData.lines.visible = folded < .98;
        if (wingMesh.visible) stepWing(0);
        const f = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        camPos = new T.Vector3(pos.x - f.x * 8.5, pos.y + 3.4, pos.z - f.z * 8.5); camLook = new T.Vector3(pos.x + f.x * 7, pos.y + 1.4, pos.z + f.z * 7);
        camera.position.copy(camPos); camera.lookAt(camLook);
        skyMesh.position.copy(camera.position);
        setProgress(96); await yieldFrame(); if (!alive) return;
        // Compile shaders and draw the first frame while the loading bar is still visible
        try { renderer.compile(scene, camera); } catch (e) {}
        renderer.render(scene, camera);
        setProgress(100);
        const waitEl = root && $(".gl-wait");
        later(() => {
          if (waitEl) {
            waitEl.classList.add("done");
            later(() => waitEl.remove(), 300);
          }
        }, 120);
        raf = requestAnimationFrame(loop);
      }, () => { if (alive) { const v = $(".gl-wait"); if (v) { v.innerHTML = `<div class="gl-wait-icon" style="animation:none"></div>`; setIcon(v.querySelector(".gl-wait-icon"), UI_ICONS.confused); } } });
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      removeEventListener("resize", resize); removeEventListener("keydown", onKey); removeEventListener("keyup", onKey);
      stopAudio();
      if (renderer) {
        if (scene) scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
        textures.forEach(t => t.dispose()); if (envTex) envTex.dispose();
        renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
      }
      renderer = scene = camera = null; textures = []; matCache = {}; landmarks = []; skyRing = null; finger = null;
    }
  });
})();
