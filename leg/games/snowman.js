// Game: Snowman — roll three snowballs in a snowy Christmas garden, pick their sizes yourself,
// decorate body and head (snowman or snowwoman) with camera zoom, light up the Christmas tree at night,
// and visit saved snowmen in the Christmas garden (real 3D with three.js).
// 1) Roll: drag your finger over the snow (or tap the snow). Roll over snowdrifts on the lawn for extra snow.
//    You decide the size: roll the ball into the glowing ring in the center (or tap ✅) when you want to stack it!
// 2) Decorate body (camera zooms in on the belly): scarf, bow, pearl necklace, dress, Christmas vest,
//    heart buttons, branch arms, red mittens, broom, candy cane, and glowing Christmas lantern.
// 3) Decorate head (camera zooms in close on the face): eyelashes & rosy cheeks, glasses, Santa beard,
//    carrot, glowing Rudolph nose, strawberry, braids, Santa hat, top hat, gold crown, beanie, and reindeer antlers.
// 4) Party & Christmas Garden: the snowman wakes up, waves, and dances by the tree (saved in localStorage "lk-snowmen", up to 6).
//    🌨️ summons a big snow cloud that drops fresh snow and new drifts; 🌙/☀️ toggles winter day and Christmas night!
(function () {
  const OUTLINE = "#2d2842";
  const DAY_TOP = "#4a78c2", DAY_MID = "#9fd0f7", DAY_HORIZON = "#ffe6cf";
  const NIGHT_TOP = "#0e1736", NIGHT_MID = "#1c2d5e", NIGHT_HORIZON = "#394878";
  const SAVE_KEY = "lk-snowmen", MAX_SAVED = 6;
  const START_R = [.34, .29, .25];
  const MIN_READY_R = [.52, .44, .36];
  const TARGET_R = [1.02, .80, .60];
  const MAX_R = [1.42, 1.15, .90];
  const SNOW_SIZE = 512, GARDEN_R = 7.4;
  const PRAISE = ["praise-0", "praise-1", "praise-2", "praise-3", "praise-4"];
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  // Step A: Decorate body (zoom on belly and arms) — 2 rows of 6 large buttons
  const BODY_DECOR = [
    { id: "red", cat: "neck", icon: "🧣", img: "images/snowman/scarf.svg", text: "Et varmt halstørklæde!", sound: "snow-scarf" },
    { id: "blue", cat: "neck", icon: "💙", img: "images/snowman/blue-heart.svg", text: "Et varmt halstørklæde!", sound: "snow-scarf" },
    { id: "bow", cat: "neck", icon: "🎀", img: "images/vet-clinic/ribbon.svg", text: "En fin sløjfe!", sound: "snow-bow" },
    { id: "pearls", cat: "neck", icon: "📿", img: "images/snowman/prayer-beads.svg", text: "En fin perlekæde!", sound: "snow-pearls" },
    { id: "dress", cat: "outfit", icon: "👗", img: "images/snowman/dress.svg", text: "En fin kjole!", sound: "snow-dress" },
    { id: "vest", cat: "outfit", icon: "🦺", img: "images/snowman/safety-vest.svg", text: "En flot julevest!", sound: "snow-vest" },
    null,
    { id: "hearts", cat: "buttons", icon: "❤️", img: "images/vet-clinic/heart.svg", text: "Hjerteknapper på maven!", sound: "snow-hearts" },
    { id: "branches", cat: "arms", icon: "🌿", img: "images/vet-clinic/herb.svg", text: "Arme af grene!", sound: "snow-branches" },
    { id: "mittens", cat: "arms", icon: "🧤", img: "images/snowman/gloves.svg", text: "Varme juleluffer!", sound: "snow-mittens" },
    { id: "broom", cat: "prop", icon: "🧹", img: "images/snowman/broom.svg", text: "En fejekost!", sound: "snow-broom" },
    { id: "candy-cane", cat: "prop", icon: "🍬", img: "images/bakery/candy.svg", text: "En sød sukkerstok!", sound: "snow-candy-cane" },
    { id: "lantern", cat: "prop", icon: "🏮", img: "images/snowman/red-paper-lantern.svg", text: "En lanterne, der lyser!", sound: "snow-lantern" },
  ];

  // Step B: Decorate head (close zoom on face and hat) — 2 rows of 6 large buttons
  const HEAD_DECOR = [
    { id: "lashes", cat: "face", icon: "🥰", img: "images/snowman/smiling-face-with-hearts.svg", text: "Lange øjenvipper og røde kinder!", sound: "snow-lashes" },
    { id: "glasses", cat: "glasses", icon: "👓", img: "images/snowman/glasses.svg", text: "Flotte briller!", sound: "snow-glasses" },
    { id: "beard", cat: "face", icon: "🧔", img: "images/snowman/bearded-person.svg", text: "Et stort hvidt julemandsskæg!", sound: "snow-beard" },
    { id: "carrot", cat: "nose", icon: "🥕", img: "images/memory-game/carrot.svg", text: "En gulerodsnæse!", sound: "snow-carrot" },
    { id: "rudolph", cat: "nose", icon: "🔴", img: "images/snowman/red-circle.svg", text: "En rød næse, der lyser!", sound: "snow-rudolph" },
    { id: "strawberry", cat: "nose", icon: "🍓", img: "images/memory-game/strawberry.svg", text: "Et jordbær til næse!", sound: "snow-strawberry" },
    null,
    { id: "braids", cat: "hair", icon: "👱‍♀️", img: "images/snowman/blond-woman.svg", text: "Fine fletninger!", sound: "snow-braids" },
    { id: "santa-hat", cat: "hat", icon: "🎅", img: "images/snowman/santa-claus.svg", text: "En nissehue! Glædelig jul!", sound: "snow-santa-hat" },
    { id: "top-hat", cat: "hat", icon: "🎩", img: "images/snowman/top-hat.svg", text: "En fin høj hat!", sound: "snow-top-hat" },
    { id: "crown", cat: "hat", icon: "👑", img: "images/vet-clinic/crown.svg", text: "En guldkrone!", sound: "snow-crown" },
    { id: "beanie", cat: "hat", icon: "🧶", img: "images/vet-clinic/yarn.svg", text: "En varm strikhue!", sound: "snow-beanie" },
    { id: "antlers", cat: "hat", icon: "🦌", img: "images/find-animal/deer.svg", text: "Et rensdyrgevir!", sound: "snow-antlers" },
  ];

  const NEW_CHOICES = () => ({
    neck: null, outfit: null, buttons: null, arms: "branches", prop: null,
    face: null, glasses: null, nose: null, hair: null, hat: null, gift: null
  });

  const GIFT_ITEMS = [
    { id: "sunglasses", icon: "🕶️", img: "images/snowman/sunglasses.svg", text: "Se lige! Solbriller til snemanden!", sound: "snow-gift-sunglasses" },
    { id: "cocoa", icon: "☕", img: "images/snowman/hot-beverage.svg", text: "Mmm! En kop varm kakao!", sound: "snow-gift-cocoa" },
  ];

  const ICON = "☃️";
  const UI_ICONS = {
    check: { src: "images/snowman/check-mark-button.svg", fb: "✅" },
    back: { src: "images/snowman/down-arrow.svg", fb: "⬇️" },
    gift: { src: "images/snowman/wrapped-gift.svg", fb: "🎁" },
    snow: { src: "images/snowman/cloud-with-snow.svg", fb: "🌨️" },
    moon: { src: "images/caterpillar/crescent-moon.svg", fb: "🌙" },
    sun: { src: "images/caterpillar/sun.svg", fb: "☀️" },
    snowman: { src: "images/snowman/snowman.svg", fb: ICON },
    snowmanWithoutSnow: { src: "images/snowman/snowman-without-snow.svg", fb: "⛄" },
    confused: { src: "images/snowman/confused-face.svg", fb: "😕" }
  };

  Game.css("css-snowman", `
    .sm{position:absolute;inset:0;overflow:hidden;background:linear-gradient(${DAY_TOP},${DAY_MID} 60%,${DAY_HORIZON})}
    .sm-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
    .sm-img{display:block;width:1em;height:1em;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .sm-wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(60px,14vh,140px);
      animation:sm-rock 1.8s ease-in-out infinite}
    @keyframes sm-rock{0%,100%{transform:rotate(-8deg) translateY(-6px)}50%{transform:rotate(8deg) translateY(6px)}}
    .sm button{position:absolute;border-radius:50%;background:var(--card);box-shadow:0 6px 0 rgba(45,40,66,.26);
      display:flex;align-items:center;justify-content:center;line-height:1;transition:transform .15s,opacity .25s;
      padding:0;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif}
    .sm button:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(45,40,66,.26)}
    .sm button[hidden]{display:none}
    .sm-next{right:max(18px,env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));
      width:clamp(76px,13vh,120px);aspect-ratio:1;font-size:clamp(40px,7vh,66px);z-index:5}
    .sm-back{left:max(18px,env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));
      width:clamp(68px,11.5vh,104px);aspect-ratio:1;font-size:clamp(34px,6vh,54px);z-index:5}
    .sm-next.show{animation:sm-hop 1.4s ease-in-out infinite}
    @keyframes sm-hop{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
    .sm-top{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      display:flex;gap:clamp(10px,1.6vw,16px);z-index:5;pointer-events:none}
    .sm-top button{position:relative;pointer-events:auto;width:clamp(56px,8.5vh,80px);aspect-ratio:1;font-size:clamp(28px,4.6vh,42px)}
    .sm-top .sm-giftbtn{border:4px solid #fff}
    .sm-top .sm-giftbtn.picked{border-color:#ffcf3f;background:#fff9e2}
    .sm-decor{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));
      display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,1.5vw,16px);pointer-events:none;
      padding:0 calc(clamp(76px,13vh,120px) + 26px);z-index:4}
    .sm-decor[hidden]{display:none}
    .sm-decor button{position:relative;pointer-events:auto;width:clamp(62px,10.5vh,92px);aspect-ratio:1;
      font-size:clamp(32px,5.8vh,52px);border:5px solid #fff;box-shadow:0 6px 0 rgba(45,40,66,.25)}
    .sm-decor button.picked{transform:translateY(-10px) scale(1.1);border-color:#ffcf3f;background:#fff9e2}
    .sm-break{flex-basis:100%;height:0}
    @media (max-aspect-ratio:1/1){
      .sm-decor{padding:0 14px calc(clamp(74px,12vh,108px) + 12px);max-width:420px;margin:0 auto;gap:8px}
      .sm-decor button{width:clamp(60px,18.5vw,82px);font-size:clamp(30px,9vw,44px)}
      .sm-break{display:none}
    }
    @media (prefers-reduced-motion:reduce){.sm-wait,.sm-next.show{animation:none}}
  `);

  let T, root, alive, timers, raf, cv, renderer, scene, camera, ray, ndc, timeU, gradient, envTex;
  let skyMat, hemiLight, sunLight, treeLight, treeFootLight, snowCanvas, snowTex, groundMesh, snowFlakes, snowPuff;
  let treeGrp, treeLights = [], fairyLights = [], giftList = [], starTop, starHalo, rabbitGrp, spotRing, cloudGrp, cloudAnim = null;
  let driftsGrp, drifts = [], skyColors = null;
  let activeGrp, balls = [], rollBall, rollR = .34, rollPos, rollTarget = null, hopAnim = null, ballIdx = 0, rollDist = 0;
  let choices = NEW_CHOICES(), decorList = BODY_DECOR, decorHop = 0, snowmanWobble = 0;
  let gardenGrp, gardenSnowmen = [], dancers = [], focusedSnowman = null;
  let phase = "start", isNight = false, nightBlend = 0, lastTime = 0, lastTouched = 0;
  let saidHint = false, saidCenter = false, saidBig = false, snowSquall = 0, lightTheme = 0;
  let pointerDown = false, dragStartX = null, spinAngle = 0, camPos, camLook, camPosTarget, camLookTarget;
  let textures = [], matCache = {}, snowAudio = null;

  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const $ = s => root.querySelector(s);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="sm-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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
  const setIcon = (el, src, fb, cls = "") => {
    if (!el) return;
    el.innerHTML = imgTag(src, fb, cls);
    bindImgFallback(el);
  };

  /* ---------- Saved snowmen ---------- */
  function loadSaved() {
    try { const a = JSON.parse(localStorage.getItem(SAVE_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveSnowman(s) {
    const a = loadSaved(); a.push(s);
    while (a.length > MAX_SAVED) a.shift();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(a)); } catch (e) {}
  }

  /* ---------- Cartoon materials and outlines ---------- */
  function styleMat(mat, o = {}) {
    const thick = o.thick || 0, sway = o.sway || 0;
    mat.customProgramCacheKey = () => `sm-${thick}-${sway}`;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = timeU;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          ${thick ? `transformed += normalize(normal) * ${thick.toFixed(4)};` : ""}
          ${sway ? `transformed.x += sin(uTime * 2.2 + position.y * 1.4) * ${sway.toFixed(4)} * max(0.0, position.y);` : ""}`);
    };
    return mat;
  }
  function toon(color, o = {}) {
    const k = color + JSON.stringify(o);
    if (!matCache[k]) {
      const m = new T.MeshToonMaterial({
        color, gradientMap: gradient, side: o.side || T.FrontSide,
        emissive: o.emissive || "#000000", emissiveIntensity: o.emissiveIntensity || 0
      });
      matCache[k] = styleMat(m, o);
    }
    return matCache[k];
  }
  function outlineMat(thick, o = {}) {
    const k = "outline-" + thick + JSON.stringify(o);
    if (!matCache[k]) matCache[k] = styleMat(new T.MeshBasicMaterial({ color: OUTLINE, side: T.BackSide }), { ...o, thick });
    return matCache[k];
  }
  function outlined(geo, mat, thick = .04, shadow = true) {
    const m = new T.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = shadow;
    if (thick > 0) m.add(new T.Mesh(geo, outlineMat(thick)));
    return m;
  }

  /* ---------- Audio: crunching snow and Christmas bells ---------- */
  function startSnowAudio() {
    try {
      const ac = Game.audio(), n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        b = b * .92 + w * .08;
        d[i] = (b * 2.5 + w * .35) * (.6 + .4 * Math.sin(i * .003));
      }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 950; bp.Q.value = 1.1;
      const crunchG = ac.createGain(); crunchG.gain.value = 0;
      src.connect(bp).connect(crunchG).connect(ac.destination);
      src.start();
      snowAudio = { ac, src, bp, crunchG };
    } catch (e) { snowAudio = null; }
  }
  function setCrunch(speed) {
    if (!snowAudio) return;
    try {
      const now = snowAudio.ac.currentTime, v = clamp(speed * .035, 0, .16);
      snowAudio.crunchG.gain.setTargetAtTime(v, now, .06);
      snowAudio.bp.frequency.setTargetAtTime(750 + clamp(speed, 0, 8) * 90, now, .08);
    } catch (e) {}
  }
  function stopSnowAudio() {
    if (!snowAudio) return;
    try { snowAudio.src.stop(); } catch (e) {}
    try { snowAudio.crunchG.disconnect(); } catch (e) {}
    snowAudio = null;
  }
  function bells(notes = [523.25, 659.25, 783.99, 1046.5], tempo = .11) {
    try {
      const ac = Game.audio();
      notes.forEach((f, i) => {
        const t = ac.currentTime + i * tempo;
        for (const [mult, amp] of [[1, .18], [2, .06], [3, .02]]) {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = "sine"; o.frequency.value = f * mult;
          g.gain.setValueAtTime(.0001, t);
          g.gain.linearRampToValueAtTime(amp, t + .015);
          g.gain.exponentialRampToValueAtTime(.0001, t + .9);
          o.connect(g).connect(ac.destination);
          o.start(t); o.stop(t + .95);
        }
      });
    } catch (e) {}
  }

  /* ---------- Textures (snow tracks and snowflakes) ---------- */
  function dotTex() {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(.45, "rgba(240,248,255,.75)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; textures.push(t); return t;
  }
  function resetSnow() {
    if (!snowCanvas) return;
    const g = snowCanvas.getContext("2d"), w = SNOW_SIZE;
    g.fillStyle = "#f4f8ff"; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = i % 2 ? "rgba(214,232,252,.35)" : "rgba(255,255,255,.6)";
      g.beginPath(); g.arc(Math.random() * w, Math.random() * w, 12 + Math.random() * 36, 0, 7); g.fill();
    }
    if (snowTex) snowTex.needsUpdate = true;
  }
  function sprinkleFreshSnow(alpha = .4) {
    if (!snowCanvas) return;
    const g = snowCanvas.getContext("2d"), w = SNOW_SIZE;
    g.fillStyle = `rgba(244,248,255,${alpha})`;
    g.fillRect(0, 0, w, w);
    snowTex.needsUpdate = true;
  }
  function drawTrack(x, z, r) {
    if (!snowCanvas) return;
    const g = snowCanvas.getContext("2d");
    const u = (x / 28 + .5) * SNOW_SIZE, v = (z / 28 + .5) * SNOW_SIZE, pr = Math.max(8, r * 14);
    const gr = g.createRadialGradient(u, v, pr * .1, u, v, pr);
    gr.addColorStop(0, "rgba(138,184,158,.72)");
    gr.addColorStop(.55, "rgba(182,210,238,.65)");
    gr.addColorStop(1, "rgba(244,248,255,0)");
    g.fillStyle = gr;
    g.beginPath(); g.arc(u, v, pr, 0, 7); g.fill();
    snowTex.needsUpdate = true;
  }

  /* ---------- Scene: Winter garden with Christmas tree, snowdrifts, cloud, and rabbit ---------- */
  const srgb = hex => { const v = parseInt(hex.slice(1), 16); return new T.Vector3((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };

  function buildScene() {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene();
    scene.fog = new T.Fog(DAY_HORIZON, 26, 78);
    camera = new T.PerspectiveCamera(42, 1, .1, 200);
    ray = new T.Raycaster(); ndc = new T.Vector2();
    timeU = { value: 0 };

    gradient = new T.DataTexture(new Uint8Array([115, 175, 228, 255]), 4, 1, T.RedFormat);
    gradient.minFilter = gradient.magFilter = T.NearestFilter; gradient.needsUpdate = true; textures.push(gradient);

    // Winter sky with smooth blend between winter day and starry Christmas night
    skyColors = {
      dayTop: srgb(DAY_TOP), nightTop: srgb(NIGHT_TOP),
      dayMid: srgb(DAY_MID), nightMid: srgb(NIGHT_MID),
      dayHor: srgb(DAY_HORIZON), nightHor: srgb(NIGHT_HORIZON),
      dayFog: new T.Color(DAY_HORIZON), nightFog: new T.Color(NIGHT_HORIZON)
    };
    skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: {
        top: { value: skyColors.dayTop.clone() }, mid: { value: skyColors.dayMid.clone() },
        horizon: { value: skyColors.dayHor.clone() }, night: { value: 0 },
        uTime: timeU,
        sunDir: { value: new T.Vector3(.45, .38, -.75).normalize() }
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 top, mid, horizon, sunDir; uniform float night, uTime; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float y = max(d.y, 0.0);
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.35, y));
          c = mix(c, top, smoothstep(0.28, 0.9, y));
          float s = max(dot(d, sunDir), 0.0);
          c += vec3(1.0, 0.92, 0.78) * (pow(s, 6.0) * 0.22 + pow(s, 48.0) * 0.35) * (1.0 - night * 0.75);
          // Twinkling Christmas stars in the night sky
          if (night > 0.05 && y > 0.12) {
            vec2 p = floor(d.xz / (d.y + 0.3) * 55.0);
            float h = fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            if (h > 0.965) {
              float blink = 0.65 + 0.35 * sin(uTime * (2.0 + fract(h * 97.0) * 3.0) + h * 120.0);
              c += vec3(1.0, 0.97, 0.85) * night * blink * smoothstep(0.12, 0.3, y);
            }
          }
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    const sky = new T.Mesh(new T.SphereGeometry(110, 28, 16), skyMat);
    sky.renderOrder = -1; scene.add(sky);

    const pm = new T.PMREMGenerator(renderer), envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), skyMat));
    envTex = pm.fromScene(envScene, .03).texture; scene.environment = envTex; pm.dispose();
    envScene.children[0].geometry.dispose();

    hemiLight = new T.HemisphereLight("#e6f2ff", "#a999cc", 1.35);
    scene.add(hemiLight);
    sunLight = new T.DirectionalLight("#fff1d6", 2.0);
    sunLight.position.set(10, 16, 12);
    sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.bias = -.0005; sunLight.shadow.normalBias = .04;
    Object.assign(sunLight.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 2, far: 45 });
    scene.add(sunLight);

    buildGarden();
    buildTree();
    buildRabbit();
    buildCloud();
    buildSnowfall();

    activeGrp = new T.Group(); scene.add(activeGrp);
    gardenGrp = new T.Group(); scene.add(gardenGrp);
    driftsGrp = new T.Group(); scene.add(driftsGrp);

    // Ring on the ground in the center where the snowman is stacked
    spotRing = new T.Mesh(
      new T.RingGeometry(.82, 1.28, 36),
      new T.MeshBasicMaterial({ color: "#a5ceff", side: T.DoubleSide, transparent: true, opacity: .6 })
    );
    spotRing.rotation.x = -Math.PI / 2; spotRing.position.y = .025;
    scene.add(spotRing);

    camPos = new T.Vector3(0, 5.2, 9.5); camLook = new T.Vector3(0, 1.2, 0);
    camPosTarget = camPos.clone(); camLookTarget = camLook.clone();
  }

  function gardenHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r < GARDEN_R) return 0;
    const u = (r - GARDEN_R) / 14;
    return u * u * 3.8 + (Math.sin(x * .35) * Math.cos(z * .35)) * Math.min(1, u) * .65;
  }

  function buildGarden() {
    snowCanvas = document.createElement("canvas"); snowCanvas.width = snowCanvas.height = SNOW_SIZE;
    resetSnow();
    snowTex = new T.CanvasTexture(snowCanvas); snowTex.colorSpace = T.SRGBColorSpace; textures.push(snowTex);

    const midGeo = new T.PlaneGeometry(28, 28, 56, 56); midGeo.rotateX(-Math.PI / 2);
    const pa = midGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, gardenHeight(pa.getX(i), pa.getZ(i)));
    midGeo.computeVertexNormals();
    groundMesh = new T.Mesh(midGeo, new T.MeshToonMaterial({ map: snowTex, gradientMap: gradient }));
    groundMesh.receiveShadow = true; scene.add(groundMesh);

    const outerGeo = new T.RingGeometry(13.5, 75, 48, 8); outerGeo.rotateX(-Math.PI / 2);
    const ypa = outerGeo.attributes.position;
    for (let i = 0; i < ypa.count; i++) ypa.setY(i, gardenHeight(ypa.getX(i), ypa.getZ(i)));
    outerGeo.computeVertexNormals();
    const outer = new T.Mesh(outerGeo, toon("#eaf3ff")); outer.receiveShadow = true; scene.add(outer);

    const trunkGeo = new T.CylinderGeometry(.18, .28, 1.2, 7); trunkGeo.translate(0, .6, 0);
    const pineGeo = new T.LatheGeometry([[0, .8], [1.4, .8], [.6, 1.9], [1.15, 1.9], [.42, 2.9], [.82, 2.9], [0, 4.1]].map(([x, y]) => new T.Vector2(x, y)), 8);
    const snowTipGeo = new T.ConeGeometry(.46, .75, 8); snowTipGeo.translate(0, 3.78, 0);
    const snowRim1 = new T.TorusGeometry(1.28, .11, 6, 12); snowRim1.rotateX(Math.PI / 2); snowRim1.translate(0, .86, 0);
    const snowRim2 = new T.TorusGeometry(1.04, .10, 6, 12); snowRim2.rotateX(Math.PI / 2); snowRim2.translate(0, 1.95, 0);
    const snowRim3 = new T.TorusGeometry(.74, .09, 6, 12); snowRim3.rotateX(Math.PI / 2); snowRim3.translate(0, 2.95, 0);

    const trunkMat = toon("#8a5a44"), pineMat = toon("#388e72"), snowMat = toon("#ffffff");
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * .08;
      if (Math.abs(Math.sin(a)) < .38 && Math.cos(a) > 0) continue;
      const r = 9.8 + (i % 3) * 2.6 + (i * 17 % 5) * .5;
      const x = Math.sin(a) * r, z = Math.cos(a) * r, y = gardenHeight(x, z) - .1;
      const s = .85 + (i * 13 % 7) * .12;
      const tGrp = new T.Group(); tGrp.position.set(x, y, z); tGrp.scale.setScalar(s);
      tGrp.add(outlined(trunkGeo, trunkMat, .05));
      tGrp.add(outlined(pineGeo, pineMat, .06));
      tGrp.add(new T.Mesh(snowTipGeo, snowMat));
      tGrp.add(new T.Mesh(snowRim1, snowMat));
      tGrp.add(new T.Mesh(snowRim2, snowMat));
      tGrp.add(new T.Mesh(snowRim3, snowMat));
      scene.add(tGrp);
    }

    const postGeo = new T.BoxGeometry(.22, .95, .22), railGeo = new T.BoxGeometry(2.3, .16, .1);
    const fenceMat = toon("#c95247");
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const a = side * (.65 + k * .24), r = 8.4;
        const p = outlined(postGeo, fenceMat, .03);
        p.position.set(Math.sin(a) * r, gardenHeight(Math.sin(a) * r, -Math.cos(a) * r) + .42, -Math.cos(a) * r);
        p.rotation.y = -a;
        scene.add(p);
        const snowCap = new T.Mesh(new T.SphereGeometry(.16, 8, 6), snowMat);
        snowCap.scale.set(1, .55, 1); snowCap.position.y = .5; p.add(snowCap);
        if (k < 3) {
          const rail = outlined(railGeo, fenceMat, .025);
          rail.position.set(side * 1.05, .12, 0); p.add(rail);
        }
      }
    }
  }

  // Big 3D snow cloud floating across the garden when tapping 🌨️
  function buildCloud() {
    cloudGrp = new T.Group();
    const cloudMat = toon("#ffffff", { emissive: "#dceeff", emissiveIntensity: .25 });
    const puffs = [[0, 0, 0, 1.4], [-1.2, -.15, .2, 1.05], [1.25, -.1, -.1, 1.1], [-.6, .35, -.3, .95], [.65, .3, .25, 1.0]];
    puffs.forEach(([x, y, z, r]) => {
      const m = outlined(new T.SphereGeometry(r, 16, 12), cloudMat, .05, false);
      m.position.set(x, y, z); m.scale.y = .78;
      cloudGrp.add(m);
    });
    cloudGrp.position.set(-16, 6.2, 0);
    cloudGrp.visible = false;
    scene.add(cloudGrp);
  }

  function clearDrifts() {
    if (!driftsGrp) return;
    while (driftsGrp.children.length) {
      const c = driftsGrp.children[0];
      c.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      driftsGrp.remove(c);
    }
    drifts = [];
  }

  function spawnDrifts(count = 6) {
    if (!driftsGrp) return;
    clearDrifts();
    const snowMat = toon("#ffffff", { emissive: "#e3f2ff", emissiveIntensity: .12 });
    const spots = [
      [-3.2, 3.2], [3.5, 3.0], [-2.8, -1.6], [4.2, -.5],
      [-2.4, -2.8], [2.9, -2.4], [0.2, 4.3], [-1.5, 3.8], [1.9, 3.9]
    ];
    Game.shuffle(spots).slice(0, count).forEach(([bx, bz]) => {
      const x = bx + (Math.random() - .5) * .65;
      const z = bz + (Math.random() - .5) * .65;
      const g = new T.Group();
      g.position.set(x, gardenHeight(x, z), z);
      const r = .52 + Math.random() * .16;
      const main = outlined(new T.SphereGeometry(r, 14, 10), snowMat, .03);
      main.scale.set(1.25, .48, 1.05); main.position.y = r * .18; g.add(main);
      const side = outlined(new T.SphereGeometry(r * .72, 12, 8), snowMat, .025);
      side.scale.set(1.15, .44, .95); side.position.set(r * .58, r * .12, r * .18); g.add(side);
      g.rotation.y = Math.random() * Math.PI * 2;
      g.scale.setScalar(.01);
      driftsGrp.add(g);
      drifts.push({ grp: g, x, z, r: r * 1.15, used: false, scale: .01 });
    });
  }

  function summonCloud() {
    snowSquall = 5.5;
    cloudGrp.visible = true;
    cloudAnim = { t: 0, refilled: false };
    bells([783.99, 987.77, 1174.66, 1567.98], .08);
    Game.say("Se, en snesky! Nu kommer der frisk sne!", null, "snow-snowing");
  }

  function toggleDayNight() {
    isNight = !isNight;
    const b = $(".sm-nightbtn");
    const icon = isNight ? UI_ICONS.sun : UI_ICONS.moon;
    if (b) setIcon(b, icon.src, icon.fb);
    bells(isNight ? [659.25, 783.99, 987.77, 1318.5] : [523.25, 659.25, 783.99, 1046.5], .1);
    Game.say(
      isNight ? "Godaften! Se alle julelysene i mørket!" : "Godmorgen i sneen!",
      null,
      isNight ? "snow-night" : "snow-day"
    );
  }

  function makeGlowTex() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,0.8)");
    g.addColorStop(0.24, "rgba(255,255,255,0.48)");
    g.addColorStop(0.58, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    textures.push(t);
    return t;
  }

  function buildTree() {
    treeGrp = new T.Group();
    treeGrp.position.set(0, gardenHeight(0, -6.8), -6.8);
    scene.add(treeGrp);
    const glowTex = makeGlowTex();

    const trunk = outlined(new T.CylinderGeometry(.32, .45, 1.4, 10), toon("#7c4e38"), .05);
    trunk.position.y = .7; treeGrp.add(trunk);

    const tiers = [[2.35, 1.9, 1.1], [1.9, 1.75, 2.3], [1.4, 1.55, 3.45], [.9, 1.35, 4.45]];
    tiers.forEach(([r, h, y]) => {
      const cone = outlined(new T.ConeGeometry(r, h, 14), toon("#2e8568"), .055);
      cone.position.y = y + h / 2; treeGrp.add(cone);
      const snowRing = new T.Mesh(new T.TorusGeometry(r * .92, .13, 8, 20), toon("#ffffff"));
      snowRing.rotation.x = Math.PI / 2; snowRing.scale.z = .65; snowRing.position.y = y + .12;
      treeGrp.add(snowRing);
    });

    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? .24 : .58, a = i / 10 * Math.PI * 2 - Math.PI / 2;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new T.ExtrudeGeometry(s, { depth: .18, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 1 });
    starGeo.center();
    starTop = outlined(starGeo, toon("#ffd84a", { emissive: "#ffae00", emissiveIntensity: .85 }), .04);
    starTop.position.y = 6.05;
    treeGrp.add(starTop);

    const starMat = new T.SpriteMaterial({
      map: glowTex, color: "#ffe066", blending: T.AdditiveBlending,
      transparent: true, opacity: .72, depthWrite: false
    });
    starHalo = new T.Sprite(starMat);
    starHalo.position.y = 6.05;
    starHalo.scale.setScalar(2.6);
    treeGrp.add(starHalo);

    // Warm holiday light illuminating the tree, gifts, and snow at night
    treeLight = new T.PointLight("#ffcf70", 0, 22);
    treeLight.position.set(0, 3.4, 2.2);
    treeGrp.add(treeLight);
    treeFootLight = new T.PointLight("#ffb347", 0, 10);
    treeFootLight.position.set(0, 1.0, 1.4);
    treeGrp.add(treeFootLight);

    // Spiraling garland with twinkling fairy lights around the tree
    fairyLights = [];
    const wirePts = [];
    const wireSteps = 42;
    for (let i = 0; i <= wireSteps; i++) {
      const t = i / wireSteps, y = 1.25 + t * 4.3, r = (1 - t * .78) * 2.22, a = t * Math.PI * 7.5;
      wirePts.push(new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    }
    const wireGeo = new T.TubeGeometry(new T.CatmullRomCurve3(wirePts), 48, .022, 5, false);
    treeGrp.add(new T.Mesh(wireGeo, toon("#1f5a45")));
    for (let i = 0; i <= wireSteps; i++) {
      const pt = wirePts[i];
      const fMat = new T.SpriteMaterial({
        map: glowTex, color: i % 2 ? "#fff4c2" : "#ffd27d",
        blending: T.AdditiveBlending, transparent: true, opacity: .65, depthWrite: false
      });
      const sp = new T.Sprite(fMat);
      sp.position.copy(pt);
      sp.scale.setScalar(.36);
      treeGrp.add(sp);
      fairyLights.push({ sprite: sp, mat: fMat, i });
    }

    treeLights = [];
    const bulbGeo = new T.SphereGeometry(.17, 12, 10);
    const colors = ["#ff4d4d", "#ffd23f", "#4da6ff", "#ff7ac6", "#7be382"];
    for (let i = 0; i < 22; i++) {
      const t = i / 21, y = 1.35 + t * 4.15, r = (1 - t * .76) * 2.1, a = i * 1.15;
      const c = colors[i % colors.length];
      const mat = new T.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: .65, gradientMap: gradient });
      const b = outlined(bulbGeo, mat, .025, false);
      b.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      treeGrp.add(b);

      const haloMat = new T.SpriteMaterial({
        map: glowTex, color: c, blending: T.AdditiveBlending,
        transparent: true, opacity: .65, depthWrite: false
      });
      const halo = new T.Sprite(haloMat);
      halo.position.copy(b.position);
      halo.scale.setScalar(1.05);
      treeGrp.add(halo);

      treeLights.push({ mesh: b, mat, halo, haloMat, baseColor: new T.Color(c), i });
    }

    giftList = [];
    const gifts = [
      [-1.35, .42, .95, "#e5483f", "#ffd23f", .55, .2],
      [1.4, .36, .85, "#3b82e6", "#ffffff", .48, -.35],
      [-.35, .32, 1.55, "#52b765", "#ff5c5c", .42, .15],
    ];
    gifts.forEach(([x, y, z, c1, c2, size, rot]) => {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot;
      g.add(outlined(new T.BoxGeometry(size, size, size), toon(c1), .03));
      g.add(new T.Mesh(new T.BoxGeometry(size * 1.04, size * 1.04, size * .22), toon(c2)));
      g.add(new T.Mesh(new T.BoxGeometry(size * .22, size * 1.04, size * 1.04), toon(c2)));
      treeGrp.add(g);
      giftList.push({ grp: g, baseY: y, baseRot: rot, hop: 0 });
    });
  }

  function cycleTreeLights(speak = true) {
    lightTheme = (lightTheme + 1) % 4;
    bells([523.25, 659.25, 783.99, 1046.5, 1318.5], .09);
    const p = screenPoint(new T.Vector3(0, 4.5, -6.8));
    if (!reducedMotion()) Game.burst(p.x, p.y, "⭐✨🎄🌟✨");
    if (rabbitGrp) rabbitGrp.userData.hop = 1.3;
    if (phase === "garden") {
      gardenSnowmen.forEach(sm => {
        if (!dancers.some(d => d.sm === sm)) dancers.push({ sm, t: 0 });
      });
    }
    if (speak) Game.say("Se, juletræet lyser!", null, "snow-tree");
  }

  function buildRabbit() {
    rabbitGrp = new T.Group();
    rabbitGrp.position.set(-4.3, gardenHeight(-4.3, .8), .8);
    rabbitGrp.rotation.y = .85;
    scene.add(rabbitGrp);

    const white = toon("#fffaf2"), pink = toon("#ffb3c6"), red = toon("#e53e38"), dark = toon(OUTLINE);
    const body = outlined(new T.SphereGeometry(.46, 16, 12), white, .035);
    body.scale.set(.95, 1.05, 1.1); body.position.y = .45; rabbitGrp.add(body);

    const tail = outlined(new T.SphereGeometry(.16, 10, 8), white, .025);
    tail.position.set(0, .32, -.48); rabbitGrp.add(tail);

    const head = new T.Group(); head.position.set(0, .95, .15); rabbitGrp.add(head);
    head.add(outlined(new T.SphereGeometry(.34, 16, 12), white, .035));

    const ears = [];
    for (const s of [-1, 1]) {
      const eye = new T.Mesh(new T.SphereGeometry(.055, 10, 8), dark);
      eye.position.set(s * .14, .06, .29); head.add(eye);
      const ear = new T.Group(); ear.position.set(s * .13, .28, -.04); ear.rotation.z = -s * .18;
      const outer = outlined(new T.CapsuleGeometry(.075, .36, 6, 10), white, .025); outer.position.y = .2; ear.add(outer);
      const inner = new T.Mesh(new T.CapsuleGeometry(.04, .26, 4, 8), pink); inner.position.set(0, .2, .045); ear.add(inner);
      head.add(ear); ears.push(ear);
    }
    const snout = new T.Mesh(new T.SphereGeometry(.055, 8, 6), pink);
    snout.position.set(0, -.01, .33); head.add(snout);

    const hat = new T.Group(); hat.position.set(0, .28, -.02); hat.rotation.x = -.25; head.add(hat);
    hat.add(outlined(new T.TorusGeometry(.22, .065, 8, 18), white, .02));
    const cone = outlined(new T.ConeGeometry(.21, .48, 12), red, .025); cone.position.y = .24; hat.add(cone);
    const pom = outlined(new T.SphereGeometry(.085, 10, 8), white, .02); pom.position.set(0, .49, -.04); hat.add(pom);
    rabbitGrp.userData = { head, ears, hop: 0 };
  }

  function buildSnowfall() {
    const N = 260, pos = new Float32Array(N * 3), data = [];
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - .5) * 32, y = Math.random() * 16, z = (Math.random() - .5) * 28;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      data.push({ f: 1.1 + Math.random() * 1.2, a: Math.random() * 6.28, r: .3 + Math.random() * .6 });
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
    snowFlakes = new T.Points(g, new T.PointsMaterial({
      size: .36, map: dotTex(), color: "#ffffff", transparent: true, opacity: .88, depthWrite: false
    }));
    snowFlakes.userData.d = data;
    scene.add(snowFlakes);

    const PN = 42, pPos = new Float32Array(PN * 3);
    const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pPos, 3));
    snowPuff = new T.Points(pg, new T.PointsMaterial({
      size: .28, map: dotTex(), color: "#ffffff", transparent: true, opacity: .85, depthWrite: false
    }));
    snowPuff.userData.p = Array.from({ length: PN }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 }));
    scene.add(snowPuff);
  }

  function puffSnow(x, y, z, n = 4) {
    if (!snowPuff || reducedMotion()) return;
    const ps = snowPuff.userData.p;
    for (let k = 0; k < n; k++) {
      const p = ps.find(u => u.life <= 0) || ps[Math.floor(Math.random() * ps.length)];
      const a = Math.random() * Math.PI * 2, f = 1.2 + Math.random() * 2.2;
      p.x = x + (Math.random() - .5) * .3; p.y = y + .1; p.z = z + (Math.random() - .5) * .3;
      p.vx = Math.cos(a) * f; p.vy = 1.6 + Math.random() * 2.2; p.vz = Math.sin(a) * f;
      p.life = .45 + Math.random() * .25;
    }
  }

  /* ---------- Build 3D snowball and all decorations (Body + Head, Snowman & Snowwoman) ---------- */
  function makeSnowballMesh(r) {
    const geo = new T.SphereGeometry(1, 24, 18);
    const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      const bump = 1 + .025 * Math.sin(x * 5 + y * 4) * Math.cos(z * 5);
      pa.setXYZ(i, x * bump, y * (.94 * bump), z * bump);
    }
    geo.computeVertexNormals();
    const m = outlined(geo, toon("#f8fbff"), .042);
    m.scale.setScalar(r);
    return m;
  }

  function stackY(radii, idx) {
    let y = 0;
    for (let i = 0; i < idx; i++) y += radii[i] * 1.52;
    return y + radii[idx] * .86;
  }

  function buildDecor(grp, radii, ch) {
    const old = grp.getObjectByName("decorRoot");
    if (old) {
      old.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      grp.remove(old);
    }
    const rootNode = new T.Group(); rootNode.name = "decorRoot"; grp.add(rootNode);

    const r0 = radii[0] || 1.0, r1 = radii[1] || .8, r2 = radii[2] || .6;
    const y0 = stackY(radii, 0), y1 = stackY(radii, 1), y2 = stackY(radii, 2);
    const coalMat = toon(OUTLINE), whiteMat = toon("#ffffff"), redMat = toon("#e53e38"),
      goldMat = toon("#ffd23f", { emissive: "#ff9900", emissiveIntensity: .3 }),
      pinkMat = toon("#ff7597");

    // --- FACE: Eyes, lashes, cheeks, glasses, beard, and mouth ---
    const eyes = [];
    for (const s of [-1, 1]) {
      const eye = outlined(new T.SphereGeometry(r2 * .135, 12, 10), coalMat, .015);
      eye.position.set(s * r2 * .34, y2 + r2 * .20, r2 * .89);
      const glint = new T.Mesh(new T.SphereGeometry(r2 * .048, 8, 6), whiteMat);
      glint.position.set(s * r2 * .03, r2 * .04, r2 * .11); eye.add(glint);

      if (ch.face === "lashes") {
        for (let v = 0; v < 3; v++) {
          const lash = new T.Mesh(new T.CapsuleGeometry(r2 * .018, r2 * .11, 4, 6), coalMat);
          const va = s * (.35 + v * .32);
          lash.position.set(Math.sin(va) * r2 * .14, Math.cos(va) * r2 * .14, r2 * .03);
          lash.rotation.z = -va;
          eye.add(lash);
        }
        const cheek = new T.Mesh(new T.SphereGeometry(r2 * .14, 10, 8), pinkMat);
        cheek.scale.set(1.2, .75, .5);
        cheek.position.set(s * r2 * .48, y2 - r2 * .04, r2 * .82);
        rootNode.add(cheek);
      }
      rootNode.add(eye); eyes.push(eye);
    }
    grp.userData.eyes = eyes;

    if (ch.gift === "sunglasses") {
      const sg = new T.Group(); sg.position.set(0, y2 + r2 * .20, r2 * 1.06);
      const lensMat = toon("#1d2033");
      const frameMat = toon("#2d2842");
      const shineMat = toon("#dff4ff", { emissive: "#b8e6ff", emissiveIntensity: .35 });
      for (const s of [-1, 1]) {
        const lens = outlined(new T.CylinderGeometry(r2 * .24, r2 * .24, r2 * .05, 16), lensMat, .016);
        lens.rotation.x = Math.PI / 2; lens.scale.set(1.12, 1, .86);
        lens.position.x = s * r2 * .34; sg.add(lens);
        const shine = new T.Mesh(new T.BoxGeometry(r2 * .14, r2 * .035, r2 * .01), shineMat);
        shine.position.set(s * r2 * .34 - r2 * .06, r2 * .07, r2 * .032);
        shine.rotation.z = .65; sg.add(shine);
      }
      const bridge = new T.Mesh(new T.BoxGeometry(r2 * .28, r2 * .055, r2 * .045), frameMat);
      bridge.position.y = r2 * .07; sg.add(bridge);
      rootNode.add(sg);
    } else if (ch.glasses === "glasses" || ch.face === "glasses") {
      const gl = new T.Group(); gl.position.set(0, y2 + r2 * .20, r2 * .97);
      const frameMat = toon("#d43b3b");
      for (const s of [-1, 1]) {
        const ring = outlined(new T.TorusGeometry(r2 * .22, r2 * .035, 8, 20), frameMat, .012);
        ring.position.x = s * r2 * .34; gl.add(ring);
      }
      const bridge = new T.Mesh(new T.CylinderGeometry(r2 * .028, r2 * .028, r2 * .26, 8), frameMat);
      bridge.rotation.z = Math.PI / 2; gl.add(bridge);
      rootNode.add(gl);
    }

    if (ch.face === "beard") {
      const bd = new T.Group();
      const puffs = [
        [0, -.32, .88, .28], [-.24, -.26, .86, .24], [.24, -.26, .86, .24],
        [-.42, -.14, .80, .20], [.42, -.14, .80, .20],
        [0, -.52, .78, .26], [-.2, -.48, .78, .22], [.2, -.48, .78, .22], [0, -.68, .66, .21]
      ];
      puffs.forEach(([x, y, z, r]) => {
        const m = outlined(new T.SphereGeometry(r2 * r, 12, 10), whiteMat, .02);
        m.position.set(x * r2, y2 + y * r2, z * r2);
        bd.add(m);
      });
      rootNode.add(bd);
    } else if (ch.face === "lashes") {
      // Happy red snowwoman smile
      for (let i = -2; i <= 2; i++) {
        const l = new T.Mesh(new T.SphereGeometry(r2 * .072, 10, 8), redMat);
        const vx = i * .19, vy = -.24 + (i * i) * .042;
        const vz = Math.sqrt(Math.max(.1, 1 - vx * vx - vy * vy));
        l.position.set(vx * r2, y2 + vy * r2, vz * r2 * .98);
        rootNode.add(l);
      }
    } else {
      // Classic coal smile
      for (let i = -2; i <= 2; i++) {
        const coal = outlined(new T.DodecahedronGeometry(r2 * .072, 0), coalMat, .012);
        const vx = i * .21, vy = -.24 + (i * i) * .042;
        const vz = Math.sqrt(Math.max(.1, 1 - vx * vx - vy * vy));
        coal.position.set(vx * r2, y2 + vy * r2, vz * r2 * .98);
        rootNode.add(coal);
      }
    }

    // --- NOSE ---
    if (ch.nose === "carrot") {
      const c = outlined(new T.ConeGeometry(r2 * .15, r2 * .82, 12), toon("#ff7a22"), .025);
      c.rotation.x = Math.PI / 2; c.position.set(0, y2 + r2 * .02, r2 * 1.18);
      rootNode.add(c);
    } else if (ch.nose === "rudolph") {
      const n = outlined(new T.SphereGeometry(r2 * .22, 16, 12), toon("#ff2a2a", { emissive: "#ff1a1a", emissiveIntensity: .85 }), .025);
      n.position.set(0, y2 + r2 * .03, r2 * .98);
      const light = new T.PointLight("#ff3333", .35, 2.4);
      light.position.set(0, 0, r2 * .42); n.add(light);
      rootNode.add(n);
    } else if (ch.nose === "strawberry") {
      const sb = outlined(new T.ConeGeometry(r2 * .22, r2 * .45, 12), toon("#e83858"), .025);
      sb.rotation.x = Math.PI / 2; sb.position.set(0, y2 + r2 * .02, r2 * 1.04);
      rootNode.add(sb);
    }

    // --- HAIR (Snowwoman braids) ---
    const topY = y2 + r2 * .82;
    if (ch.hair === "braids") {
      const hairMat = toon("#f5c242");
      // Bangs + two long braids with red bows
      for (let i = -2; i <= 2; i++) {
        const tuft = outlined(new T.SphereGeometry(r2 * .18, 10, 8), hairMat, .02);
        tuft.scale.set(1.2, .7, .9);
        tuft.position.set(i * r2 * .24, y2 + r2 * .68 - Math.abs(i) * r2 * .05, r2 * .52);
        rootNode.add(tuft);
      }
      for (const s of [-1, 1]) {
        const br = new T.Group();
        for (let k = 0; k < 5; k++) {
          const bead = outlined(new T.SphereGeometry(r2 * (.20 - k * .018), 10, 8), hairMat, .02);
          bead.position.set(s * r2 * (.82 + k * .08), y2 + r2 * (.35 - k * .26), r2 * (.15 + k * .04));
          br.add(bead);
        }
        const bow = outlined(new T.OctahedronGeometry(r2 * .16, 0), redMat, .02);
        bow.scale.set(1.4, .8, .7);
        bow.position.set(s * r2 * 1.14, y2 - r2 * .72, r2 * .32);
        br.add(bow);
        rootNode.add(br);
      }
    }

    // --- HAT ---
    if (ch.hat === "santa-hat") {
      const h = new T.Group(); h.position.set(0, topY, 0);
      const trim = outlined(new T.TorusGeometry(r2 * .68, r2 * .17, 10, 24), whiteMat, .03);
      trim.rotation.x = Math.PI / 2; h.add(trim);
      const cone = outlined(new T.ConeGeometry(r2 * .66, r2 * 1.35, 16), redMat, .035);
      cone.position.set(0, r2 * .62, -r2 * .08); cone.rotation.x = -.22; cone.rotation.z = .15; h.add(cone);
      const pom = outlined(new T.SphereGeometry(r2 * .24, 12, 10), whiteMat, .025);
      pom.position.set(-r2 * .18, r2 * 1.24, -r2 * .32); h.add(pom);
      rootNode.add(h);
    } else if (ch.hat === "top-hat") {
      const h = new T.Group(); h.position.set(0, topY, 0);
      h.add(outlined(new T.CylinderGeometry(r2 * .95, r2 * .95, r2 * .12, 24), coalMat, .03));
      const crown = outlined(new T.CylinderGeometry(r2 * .64, r2 * .58, r2 * .95, 22), coalMat, .035);
      crown.position.y = r2 * .5; h.add(crown);
      const band = new T.Mesh(new T.CylinderGeometry(r2 * .61, r2 * .60, r2 * .2, 22), redMat);
      band.position.y = r2 * .18; h.add(band);
      rootNode.add(h);
    } else if (ch.hat === "crown") {
      const h = new T.Group(); h.position.set(0, topY + r2 * .18, 0);
      h.add(outlined(new T.CylinderGeometry(r2 * .62, r2 * .54, r2 * .42, 16), goldMat, .03));
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const spike = outlined(new T.ConeGeometry(r2 * .16, r2 * .34, 8), goldMat, .02);
        spike.position.set(Math.sin(a) * r2 * .54, r2 * .34, Math.cos(a) * r2 * .54);
        h.add(spike);
        const gem = new T.Mesh(new T.SphereGeometry(r2 * .07, 8, 6), i % 2 ? redMat : pinkMat);
        gem.position.set(Math.sin(a) * r2 * .59, 0, Math.cos(a) * r2 * .59);
        h.add(gem);
      }
      rootNode.add(h);
    } else if (ch.hat === "beanie") {
      const h = new T.Group(); h.position.set(0, topY - r2 * .05, 0);
      const purpleMat = toon("#9b5de5"), stripeMat = toon("#ff7597");
      const cuff = outlined(new T.TorusGeometry(r2 * .68, r2 * .17, 10, 24), stripeMat, .03);
      cuff.rotation.x = Math.PI / 2; h.add(cuff);
      const dome = outlined(new T.SphereGeometry(r2 * .72, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), purpleMat, .035);
      h.add(dome);
      const pom = outlined(new T.SphereGeometry(r2 * .28, 12, 10), whiteMat, .025);
      pom.position.y = r2 * .78; h.add(pom);
      rootNode.add(h);
    } else if (ch.hat === "antlers") {
      const h = new T.Group(); h.position.set(0, topY, 0);
      const brown = toon("#8c583a");
      for (const s of [-1, 1]) {
        const g = new T.Group(); g.position.set(s * r2 * .38, 0, 0); g.rotation.z = -s * .38;
        const stem = outlined(new T.CapsuleGeometry(r2 * .08, r2 * .85, 6, 10), brown, .025);
        stem.position.y = r2 * .42; g.add(stem);
        for (const [ty, ang] of [[.35, .65], [.65, -.55]]) {
          const tine = outlined(new T.CapsuleGeometry(r2 * .06, r2 * .38, 5, 8), brown, .02);
          tine.position.set(s * (ang > 0 ? .18 : -.14), r2 * ty, 0); tine.rotation.z = -s * ang;
          g.add(tine);
        }
        h.add(g);
      }
      rootNode.add(h);
    }

    // --- BODY: Scarf, Bow, Pearls, Dress, Vest, and Buttons ---
    const neckY = y2 - r2 * .68;
    if (ch.neck === "red" || ch.neck === "blue") {
      const col = ch.neck === "blue" ? "#3b82e6" : "#e53e38";
      const sMat = toon(col);
      const ring = outlined(new T.TorusGeometry(r2 * .74, r2 * .19, 10, 24), sMat, .03);
      ring.rotation.x = Math.PI / 2; ring.position.y = neckY; rootNode.add(ring);
      const tail = outlined(new T.BoxGeometry(r2 * .3, r1 * .85, r2 * .14), sMat, .025);
      tail.position.set(r2 * .38, neckY - r1 * .38, r2 * .64); tail.rotation.z = -.18; tail.rotation.x = -.15;
      rootNode.add(tail);
    } else if (ch.neck === "bow") {
      const bw = new T.Group(); bw.position.set(0, neckY + r2 * .04, r2 * .78);
      for (const s of [-1, 1]) {
        const wing = outlined(new T.ConeGeometry(r2 * .26, r2 * .44, 10), redMat, .025);
        wing.rotation.z = s * Math.PI / 2; wing.position.x = s * r2 * .22;
        bw.add(wing);
      }
      bw.add(outlined(new T.SphereGeometry(r2 * .13, 10, 8), goldMat, .02));
      rootNode.add(bw);
    } else if (ch.neck === "pearls") {
      const pMat = toon("#fff0f6", { emissive: "#ffd6e8", emissiveIntensity: .2 });
      const N = 16;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const pearl = outlined(new T.SphereGeometry(r2 * .11, 10, 8), i % 2 ? pMat : pinkMat, .016);
        pearl.position.set(Math.sin(a) * r2 * .76, neckY - Math.cos(a) * r2 * .08, Math.cos(a) * r2 * .76);
        rootNode.add(pearl);
      }
    }

    if (ch.outfit === "dress") {
      // Snowwoman skirt around the belly/bottom ball
      const skMat = toon("#e84a7f"), hemMat = toon("#ffffff");
      const skirt = outlined(new T.CylinderGeometry(r1 * .86, r0 * 1.24, r0 * .95, 24, 1, true), skMat, .035);
      skirt.position.y = y0 + r0 * .42; rootNode.add(skirt);
      const belt = outlined(new T.TorusGeometry(r1 * .87, r1 * .11, 8, 24), goldMat, .025);
      belt.rotation.x = Math.PI / 2; belt.position.y = y0 + r0 * .88; rootNode.add(belt);
      const hem = outlined(new T.TorusGeometry(r0 * 1.22, r0 * .09, 8, 24), hemMat, .025);
      hem.rotation.x = Math.PI / 2; hem.position.y = y0 - r0 * .04; rootNode.add(hem);
    } else if (ch.outfit === "vest") {
      const vMat = toon("#c93434");
      const vest = outlined(new T.CylinderGeometry(r1 * .88, r1 * 1.04, r1 * 1.15, 22, 1, true, .45, Math.PI * 2 - .9), vMat, .035);
      vest.rotation.y = Math.PI; vest.position.y = y1; rootNode.add(vest);
    }

    // Belly buttons (hearts or round buttons)
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * .34;
      const ky = y1 + Math.sin(a) * r1 * .82, kz = Math.cos(a) * r1 * .95;
      if (ch.buttons === "hearts") {
        const ht = new T.Group(); ht.position.set(0, ky, kz);
        for (const s of [-1, 1]) {
          const lobe = outlined(new T.CapsuleGeometry(r1 * .075, r1 * .09, 6, 8), redMat, .015);
          lobe.position.x = s * r1 * .045; lobe.rotation.z = s * .52;
          ht.add(lobe);
        }
        rootNode.add(ht);
      } else {
        const bMat = ch.outfit === "vest" ? goldMat : ch.neck === "red" ? redMat : ch.neck === "blue" ? toon("#3b82e6") : coalMat;
        const btn = outlined(new T.SphereGeometry(r1 * .11, 10, 8), bMat, .018);
        btn.position.set(0, ky, kz);
        rootNode.add(btn);
      }
    }

    // --- ARMS, MITTENS & HANDHELD PROPS ---
    const arms = [];
    const hasArms = ch.arms || ch.prop || ch.gift === "cocoa";
    if (hasArms) {
      const branchMat = toon("#7a4b32");
      for (const s of [-1, 1]) {
        const arm = new T.Group();
        arm.position.set(s * r1 * .82, y1 + r1 * .2, 0);
        arm.rotation.z = -s * .45;
        const stick = outlined(new T.CylinderGeometry(r1 * .055, r1 * .08, r1 * 1.25, 8), branchMat, .022);
        stick.position.set(s * r1 * .55, r1 * .25, 0); stick.rotation.z = -s * 1.15;
        arm.add(stick);

        if (ch.arms === "mittens") {
          const mit = new T.Group(); mit.position.set(s * r1 * 1.12, r1 * .5, 0);
          mit.add(outlined(new T.SphereGeometry(r1 * .22, 12, 10), redMat, .025));
          const thumb = outlined(new T.SphereGeometry(r1 * .11, 8, 8), redMat, .02);
          thumb.position.set(-s * r1 * .12, r1 * .16, r1 * .08); mit.add(thumb);
          const cuff = outlined(new T.TorusGeometry(r1 * .15, r1 * .06, 8, 14), whiteMat, .02);
          cuff.position.set(-s * r1 * .16, -r1 * .08, 0); cuff.rotation.y = Math.PI / 2; mit.add(cuff);
          arm.add(mit);
        } else {
          const twig = outlined(new T.CylinderGeometry(r1 * .035, r1 * .05, r1 * .42, 6), branchMat, .018);
          twig.position.set(s * r1 * .82, r1 * .48, 0); twig.rotation.z = -s * .55;
          arm.add(twig);
        }

        if (s === 1 && ch.prop === "broom") {
          const br = new T.Group(); br.position.set(r1 * 1.05, r1 * .1, .15); br.rotation.z = .35;
          br.add(outlined(new T.CylinderGeometry(.05, .05, 2.2, 8), toon("#c48b52"), .02));
          const bristles = outlined(new T.ConeGeometry(.38, .75, 12), toon("#e6b84e"), .03);
          bristles.position.y = 1.15; br.add(bristles);
          arm.add(br);
        } else if (s === 1 && ch.prop === "candy-cane") {
          const cane = new T.Group(); cane.position.set(r1 * 1.02, r1 * .35, .18); cane.rotation.z = .25;
          cane.add(outlined(new T.CylinderGeometry(.075, .075, 1.35, 12), whiteMat, .022));
          for (let k = -2; k <= 2; k++) {
            const stripe = new T.Mesh(new T.CylinderGeometry(.082, .082, .13, 12), redMat);
            stripe.position.y = k * .25; cane.add(stripe);
          }
          const hook = outlined(new T.TorusGeometry(.22, .075, 10, 18, Math.PI), redMat, .022);
          hook.position.set(-.22, .67, 0); cane.add(hook);
          arm.add(cane);
        } else if (s === 1 && ch.prop === "lantern") {
          const lan = new T.Group(); lan.position.set(r1 * 1.12, r1 * .12, .22);
          lan.add(outlined(new T.CylinderGeometry(.18, .22, .08, 8), coalMat, .02));
          const glass = outlined(new T.CylinderGeometry(.16, .18, .38, 8), toon("#ffe680", { emissive: "#ffae00", emissiveIntensity: .95 }), .02);
          glass.position.y = -.22; lan.add(glass);
          const base = outlined(new T.CylinderGeometry(.22, .18, .08, 8), coalMat, .02);
          base.position.y = -.44; lan.add(base);
          const light = new T.PointLight("#ffae33", 2.2, 6);
          light.position.set(0, -.22, .2); lan.add(light);
          arm.add(lan);
        } else if (s === -1 && ch.gift === "cocoa") {
          const mug = new T.Group(); mug.position.set(-r1 * 1.06, r1 * .36, .20); mug.rotation.z = -.32;
          const cup = outlined(new T.CylinderGeometry(r1 * .22, r1 * .19, r1 * .40, 14), redMat, .02);
          mug.add(cup);
          const handle = outlined(new T.TorusGeometry(r1 * .11, r1 * .035, 8, 12, Math.PI * 1.3), whiteMat, .015);
          handle.position.set(-r1 * .20, 0, 0); handle.rotation.z = Math.PI * .35; mug.add(handle);
          const drink = new T.Mesh(new T.CylinderGeometry(r1 * .19, r1 * .19, r1 * .04, 14), toon("#4e2c1d"));
          drink.position.y = r1 * .19; mug.add(drink);
          for (const [mx, mz] of [[-.06, .04], [.06, -.04]]) {
            const mallow = new T.Mesh(new T.CylinderGeometry(r1 * .055, r1 * .055, r1 * .06, 8), whiteMat);
            mallow.position.set(mx * r1, r1 * .22, mz * r1); mug.add(mallow);
          }
          for (const [sx, sy, sr] of [[-.05, .36, .06], [.06, .48, .08]]) {
            const puff = new T.Mesh(new T.SphereGeometry(r1 * sr, 8, 6), toon("#ffffff", { emissive: "#eef6ff", emissiveIntensity: .35 }));
            puff.position.set(sx * r1, sy * r1, 0); mug.add(puff);
          }
          arm.add(mug);
        }
        rootNode.add(arm); arms.push(arm);
      }
    }
    grp.userData.arms = arms;
  }

  /* ---------- Camera framing (entire snowman visible above buttons) ---------- */
  function frameCamera() {
    if (!cv) return;
    const asp = cv.clientWidth / Math.max(1, cv.clientHeight);
    const narrow = asp < 1;
    const r0 = balls[0] ? balls[0].r : 1, r1 = balls[1] ? balls[1].r : .8, r2 = balls[2] ? balls[2].r : .6;
    const radii = [r0, r1, r2];
    const y2 = stackY(radii, 2);

    if (phase === "roll") {
      camLookTarget.set(0, 1.1, .7);
      camPosTarget.set(0, narrow ? 6.8 : 5.2, narrow ? 12.2 : 9.4);
    } else if (phase === "body") {
      const y1 = stackY(radii, 1);
      const top = y2 + r2 + 1.1;
      const lift = narrow ? 1.1 : .68;
      camLookTarget.set(0, y1 - lift * .65, 0);
      const dist = (narrow ? 8.6 : 6.1) * Math.max(.86, top / 4.2);
      camPosTarget.set(0, y1 + .35, dist);
    } else if (phase === "head") {
      // Zoom close on head and hat, lifted above the bottom decor buttons
      const lift = narrow ? .95 : .52;
      camLookTarget.set(0, y2 + r2 * .25 - lift, 0);
      const dist = (narrow ? 6.8 : 5.0) * Math.max(.85, r2 / .60);
      camPosTarget.set(0, y2 + r2 * .45, dist);
    } else if (phase === "party") {
      const top = y2 + r2 + 1.15;
      const lift = narrow ? .35 : .15;
      camLookTarget.set(0, top * .46 - lift, 0);
      const dist = (narrow ? 10.2 : 7.4) * Math.max(.88, top / 3.8);
      camPosTarget.set(0, top * .50 + .55, dist);
    } else if (phase === "garden") {
      const tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      if (focusedSnowman) {
        const p = focusedSnowman.position;
        camLookTarget.set(p.x, 1.55, p.z);
        camPosTarget.set(p.x * .7, 2.4, p.z + (narrow ? 6.8 : 5.2));
      } else {
        const halfW = gardenSnowmen.length > 2 ? 4.7 : 3.4;
        const d = Math.max(4.4 / tv, halfW / (tv * asp));
        camLookTarget.set(0, 2.0, -2.8);
        camPosTarget.set(0, 2.4 + d * .26, -2.5 + d * .96);
      }
    }
  }

  /* ---------- Phases: Roll -> Decorate Body -> Decorate Head -> Party -> Garden ---------- */
  function showNextBtn(icon, visible, bounce = true) {
    const b = $(".sm-next");
    const ui = Object.values(UI_ICONS).find(i => i.fb === icon);
    if (ui) setIcon(b, ui.src, ui.fb); else b.textContent = icon;
    b.hidden = !visible;
    b.classList.toggle("show", visible && bounce);
  }

  function renderDecorButtons(list) {
    decorList = list;
    const box = $(".sm-decor");
    box.innerHTML = list.map((p, i) => p
      ? `<button data-i="${i}" class="${choices[p.cat] === p.id ? "picked" : ""}" aria-label="${p.text}">${imgTag(p.img, p.icon)}</button>`
      : `<i class="sm-break"></i>`).join("");
    bindImgFallback(box);
    box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => pickDecor(decorList[+b.dataset.i])));
    box.hidden = false;
  }

  function clearActive() {
    while (activeGrp.children.length) {
      const c = activeGrp.children[0];
      c.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      activeGrp.remove(c);
    }
    balls = [];
    if (rollBall) {
      rollBall.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      scene.remove(rollBall); rollBall = null;
    }
  }

  function updateGiftBtn() {
    const b = $(".sm-giftbtn");
    if (!b) return;
    const item = GIFT_ITEMS.find(g => g.id === choices.gift);
    if (item) setIcon(b, item.img, item.icon);
    else setIcon(b, UI_ICONS.gift.src, UI_ICONS.gift.fb);
    b.classList.toggle("picked", Boolean(item));
    b.setAttribute("aria-label", item ? item.text : "Overraskelsesgave");
    b.hidden = !(phase === "body" || phase === "head" || phase === "party");
  }

  function toggleGift() {
    if (phase !== "body" && phase !== "head" && phase !== "party") return;
    const idx = GIFT_ITEMS.findIndex(g => g.id === choices.gift);
    const next = idx < GIFT_ITEMS.length - 1 ? GIFT_ITEMS[idx + 1] : null;
    choices.gift = next ? next.id : null;
    updateGiftBtn();
    buildDecor(activeGrp, balls.map(k => k.r), choices);
    decorHop = .9; snowmanWobble = .2;
    if (rabbitGrp) rabbitGrp.userData.hop = .8;
    if (next) {
      Game.sfx.pop();
      bells([659.25, 880, 1046.5], .08);
      const r0 = balls[0] ? balls[0].r : 1, r1 = balls[1] ? balls[1].r : .8, r2 = balls[2] ? balls[2].r : .6;
      const spY = next.id === "sunglasses" ? stackY([r0, r1, r2], 2) + r2 * .2 : stackY([r0, r1, r2], 1);
      const sp = screenPoint(new T.Vector3(0, spY, 0));
      if (!reducedMotion()) Game.burst(sp.x, sp.y, `${next.icon}✨🎁⭐`);
      Game.say(next.text, null, next.sound);
    } else {
      Game.sfx.click();
    }
  }

  function newSnowman(speak = true) {
    phase = "roll"; focusedSnowman = null; hopAnim = null; rollTarget = null;
    clearActive();
    activeGrp.position.set(0, 0, 0); activeGrp.rotation.set(0, 0, 0); activeGrp.scale.setScalar(1);
    activeGrp.visible = true; spotRing.visible = true;
    if (driftsGrp) driftsGrp.visible = true;
    choices = NEW_CHOICES();
    updateGiftBtn();
    $(".sm-decor").hidden = true;
    $(".sm-back").hidden = true;
    $(".sm-gardenbtn").hidden = !loadSaved().length;
    resetSnow();
    spawnDrifts();
    buildGardenSnowmen();
    ballIdx = 0;
    startNewBall(false);
    frameCamera();
    if (speak) later(() => Game.say("Lad os bygge en snemand! Rul snebolden rundt i sneen med fingeren.", null, "snow-hi"), 450);
  }

  function startNewBall(speak = true) {
    rollR = START_R[ballIdx];
    rollDist = 0; rollTarget = null; saidCenter = false; saidBig = false;
    spotRing.material.color.set("#a5ceff");
    if (rollBall) {
      rollBall.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      scene.remove(rollBall);
    }
    rollBall = makeSnowballMesh(rollR);
    const startX = ballIdx % 2 === 0 ? -2.6 : 2.6;
    rollPos = new T.Vector3(startX, rollR * .9, 2.6);
    rollBall.position.copy(rollPos);
    scene.add(rollBall);
    showNextBtn("✅", false);
    lastTouched = performance.now();
    if (speak) {
      const key = ballIdx === 1 ? "snow-belly" : "snow-head";
      const text = ballIdx === 1 ? "Nu skal vi rulle maven! Rul en snebold mere." : "Og nu hovedet! Rul den sidste snebold.";
      later(() => phase === "roll" && Game.say(text, null, key), 350);
    }
  }

  function hopIntoPlace() {
    if (phase !== "roll" || hopAnim || !rollBall) return;
    rollTarget = null; pointerDown = false; setCrunch(0);
    showNextBtn("✅", false);
    Game.sfx.pop();
    const radii = [...balls.map(k => k.r), rollR];
    const targetY = stackY(radii, ballIdx);
    hopAnim = {
      t: 0,
      from: rollPos.clone(),
      to: new T.Vector3(0, targetY, 0),
      r: rollR
    };
  }

  function onBallLanded() {
    const r = hopAnim.r, targetY = hopAnim.to.y;
    hopAnim = null;
    scene.remove(rollBall);
    rollBall.position.set(0, targetY, 0);
    rollBall.rotation.set(0, 0, 0);
    activeGrp.add(rollBall);
    balls.push({ mesh: rollBall, r, y: targetY });
    rollBall = null;

    Game.tone([260, 390, 520], .08, "triangle");
    puffSnow(0, targetY, 0, 10);
    rabbitGrp.userData.hop = 1;
    snowmanWobble = .28;

    ballIdx++;
    if (ballIdx < 3) {
      startNewBall(true);
    } else {
      toDecorBody(true);
    }
  }

  function toDecorBody(speak = true) {
    phase = "body";
    spotRing.visible = false;
    if (driftsGrp) driftsGrp.visible = false;
    $(".sm-gardenbtn").hidden = true;
    $(".sm-back").hidden = true;
    updateGiftBtn();
    buildDecor(activeGrp, balls.map(k => k.r), choices);
    renderDecorButtons(BODY_DECOR);
    showNextBtn("✅", true, true);
    decorHop = 1;
    Game.sfx.right();
    frameCamera();
    if (speak) later(() => phase === "body" && Game.say("Flot! Lad os pynte snemandens krop først.", null, "snow-body"), 300);
  }

  function toDecorHead(speak = true) {
    phase = "head";
    $(".sm-back").hidden = false;
    updateGiftBtn();
    buildDecor(activeGrp, balls.map(k => k.r), choices);
    renderDecorButtons(HEAD_DECOR);
    showNextBtn("✅", true, Boolean(choices.nose || choices.hat));
    decorHop = .8;
    Game.sfx.click();
    frameCamera();
    if (speak) later(() => phase === "head" && Game.say("Og nu hovedet! Skal det være en snemand eller en snekone?", null, "snow-head-decorate"), 250);
  }

  function pickDecor(p) {
    if (phase !== "body" && phase !== "head") return;
    Game.sfx.pop();
    bells([659.25, 880], .08);
    choices[p.cat] = choices[p.cat] === p.id ? null : p.id;
    renderDecorButtons(decorList);
    buildDecor(activeGrp, balls.map(k => k.r), choices);
    decorHop = 1; snowmanWobble = .22; rabbitGrp.userData.hop = .8;
    showNextBtn("✅", true, true);
    const r0 = balls[0] ? balls[0].r : 1, r1 = balls[1] ? balls[1].r : .8, r2 = balls[2] ? balls[2].r : .6;
    const spY = phase === "head" ? stackY([r0, r1, r2], 2) + r2 * .3 : stackY([r0, r1, r2], 1);
    const sp = screenPoint(new T.Vector3(0, spY, 0));
    if (!reducedMotion()) Game.burst(sp.x, sp.y, [p.icon, "✨", "❄️", "⭐", p.icon, "✨"].join(""));
    Game.say(p.text, null, p.sound);
  }

  function startParty() {
    if (phase !== "head" && phase !== "body") return;
    phase = "party";
    $(".sm-decor").hidden = true;
    $(".sm-back").hidden = true;
    updateGiftBtn();
    showNextBtn("✅", false);
    if (!choices.nose) choices.nose = "carrot";
    if (!choices.arms && !choices.prop) choices.arms = "branches";
    buildDecor(activeGrp, balls.map(k => k.r), choices);
    frameCamera();

    Game.sfx.fanfare();
    bells([523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5], .13);
    snowSquall = 4.5;
    rabbitGrp.userData.hop = 1.4;
    const sp = screenPoint(new T.Vector3(0, 2.4, 0));
    if (!reducedMotion()) Game.burst(sp.x, sp.y, "⛄🎄⭐❄️🎅✨⛄");
    Game.say("Hurra! Se, snemanden vinker! Glædelig jul!", null, "snow-alive");

    saveSnowman({
      r: balls.map(k => Math.round(k.r * 100) / 100),
      choices: { ...choices }
    });
    later(() => { if (phase === "party") showNextBtn("⛄", true, true); }, 1800);
    later(() => {
      if (phase === "party") {
        // Re-save if a gift was toggled during the party window
        const list = loadSaved();
        if (list.length) { list[list.length - 1].choices = { ...choices }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(list)); } catch (e) {} }
        showGarden(true);
      }
    }, 4800);
  }

  function buildSnowmanFromData(d) {
    const grp = new T.Group();
    const radii = Array.isArray(d.r) && d.r.length === 3 ? d.r : [...TARGET_R];
    radii.forEach((r, idx) => {
      const m = makeSnowballMesh(r);
      m.position.y = stackY(radii, idx);
      grp.add(m);
    });
    buildDecor(grp, radii, { ...NEW_CHOICES(), ...(d.choices || { nose: "carrot", hat: "santa-hat", neck: "red" }) });
    grp.userData.radii = radii;
    return grp;
  }

  function buildGardenSnowmen(newest = false) {
    while (gardenGrp.children.length) {
      const c = gardenGrp.children[0];
      c.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      gardenGrp.remove(c);
    }
    gardenSnowmen = []; dancers = [];
    let saved = loadSaved();
    if (!saved.length && phase === "garden") {
      saved = [
        { r: [1.0, .78, .58], choices: { nose: "carrot", hat: "santa-hat", neck: "red", arms: "mittens", prop: "candy-cane" } },
        { r: [1.05, .82, .60], choices: { face: "lashes", nose: "strawberry", hair: "braids", hat: "crown", neck: "pearls", outfit: "dress", buttons: "hearts", arms: "branches", prop: "lantern" } },
      ];
    }
    const spots = [
      [-2.1, -2.3, .32], [2.1, -2.3, -.32],
      [-3.8, -.8, .50], [3.8, -.8, -.50],
      [-1.3, -4.1, .18], [1.3, -4.1, -.18],
    ];
    saved.forEach((d, i) => {
      const [x, z, rot] = spots[i % spots.length];
      const sm = buildSnowmanFromData(d);
      sm.position.set(x, gardenHeight(x, z), z);
      sm.rotation.y = rot;
      sm.userData.baseY = sm.position.y;
      sm.userData.baseRot = rot;
      gardenGrp.add(sm);
      gardenSnowmen.push(sm);
      if (newest && i === saved.length - 1) dancers.push({ sm, t: 0 });
    });
  }

  function showGarden(isNew = false) {
    phase = "garden"; focusedSnowman = null;
    clearActive();
    activeGrp.visible = false; spotRing.visible = false;
    if (driftsGrp) driftsGrp.visible = false;
    $(".sm-decor").hidden = true;
    $(".sm-back").hidden = true;
    $(".sm-gardenbtn").hidden = true;
    updateGiftBtn();
    buildGardenSnowmen(isNew);
    showNextBtn("⛄", true, true);
    frameCamera();
    if (!isNew) Game.say("Her er alle dine snemænd i julehaven. Tryk på dem, så danser de!", null, "snow-garden");
  }

  /* ---------- Interaction (Point, drag, and tap) ---------- */
  function updateNDC(e) {
    const b = cv.getBoundingClientRect();
    ndc.x = ((e.clientX - b.left) / b.width) * 2 - 1;
    ndc.y = -((e.clientY - b.top) / b.height) * 2 + 1;
  }

  function groundPoint() {
    ray.setFromCamera(ndc, camera);
    const p = new T.Vector3();
    const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    if (ray.ray.intersectPlane(plane, p)) {
      const d = Math.hypot(p.x, p.z);
      if (d > GARDEN_R - .8) p.multiplyScalar((GARDEN_R - .8) / d);
      return p;
    }
    return null;
  }

  function screenPoint(v) {
    const p = v.clone().project(camera);
    const b = cv.getBoundingClientRect();
    return { x: b.left + (p.x + 1) / 2 * b.width, y: b.top + (1 - p.y) / 2 * b.height };
  }

  function onDown(e) {
    if (!renderer) return;
    updateNDC(e);
    ray.setFromCamera(ndc, camera);
    lastTouched = performance.now();

    const giftHit = giftList.find(g => ray.intersectObjects(g.grp.children, true).length);
    if (giftHit) {
      giftHit.hop = 1;
      bells([659.25, 783.99, 1046.5, 1318.5], .09);
      const p = screenPoint(giftHit.grp.getWorldPosition(new T.Vector3()));
      if (!reducedMotion()) Game.burst(p.x, p.y, "🎁✨🎀⭐");
      return;
    }
    if (treeGrp && ray.intersectObjects(treeGrp.children, true).length) {
      cycleTreeLights(true);
      return;
    }
    if (rabbitGrp && ray.intersectObjects(rabbitGrp.children, true).length) {
      rabbitGrp.userData.hop = 1.2;
      Game.tone([587, 880], .08, "sine");
      return;
    }

    if (phase === "roll" && !hopAnim && rollBall) {
      pointerDown = true;
      const p = groundPoint();
      if (p) {
        if (Math.hypot(p.x - rollPos.x, p.z - rollPos.z) < .7) {
          // Tap on the snowball itself: nudge it out into the snow (not straight to center until ready)
          const ready = rollR >= MIN_READY_R[ballIdx] && rollDist > 3.2;
          const a = ready ? Math.atan2(-rollPos.z, -rollPos.x) : Math.atan2(rollPos.z, rollPos.x) + 1.3;
          rollTarget = new T.Vector3(
            clamp(rollPos.x + Math.cos(a) * 2.8, -5.2, 5.2),
            0,
            clamp(rollPos.z + Math.sin(a) * 2.8, -3.8, 4.2)
          );
        } else {
          rollTarget = p;
        }
      }
    } else if (phase === "body" || phase === "head") {
      pointerDown = true;
      dragStartX = e.clientX;
      spinAngle = activeGrp.rotation.y;
      if (ray.intersectObjects(activeGrp.children, true).length) {
        snowmanWobble = .28; decorHop = .7;
        bells([784, 987.77, 1174.66], .07);
      }
    } else if (phase === "party") {
      if (ray.intersectObjects(activeGrp.children, true).length) {
        decorHop = 1;
        bells([523.25, 659.25, 783.99, 1046.5], .08);
        const sp = screenPoint(new T.Vector3(0, 2.3, 0));
        if (!reducedMotion()) Game.burst(sp.x, sp.y, "❄️⭐⛄✨🎄");
        if (rabbitGrp) rabbitGrp.userData.hop = 1.2;
      }
    } else if (phase === "garden") {
      for (const sm of gardenSnowmen) {
        if (ray.intersectObjects(sm.children, true).length) {
          Game.sfx.pop();
          bells([523.25, 659.25, 783.99, 1046.5], .09);
          if (!dancers.some(d => d.sm === sm)) dancers.push({ sm, t: 0 });
          const sp = screenPoint(sm.position.clone().setY(2));
          if (!reducedMotion()) Game.burst(sp.x, sp.y, "❄️⭐⛄✨");
          focusedSnowman = focusedSnowman === sm ? null : sm;
          frameCamera();
          if (!Game.isTalking()) Game.say("", null, PRAISE[Math.floor(Math.random() * PRAISE.length)]);
          return;
        }
      }
      if (focusedSnowman) { focusedSnowman = null; frameCamera(); }
    }
  }

  function onMove(e) {
    if (!pointerDown || !renderer) return;
    updateNDC(e);
    lastTouched = performance.now();
    if (phase === "roll" && !hopAnim && rollBall) {
      const p = groundPoint();
      if (p) rollTarget = p;
    } else if ((phase === "body" || phase === "head") && dragStartX !== null) {
      const dx = (e.clientX - dragStartX) / Math.max(200, cv.clientWidth);
      activeGrp.rotation.y = spinAngle + dx * 3.8;
    }
  }

  function onUp() {
    pointerDown = false; dragStartX = null;
  }

  /* ---------- Animation loop ---------- */
  function rollStep(dt) {
    if (hopAnim) {
      hopAnim.t = Math.min(1, hopAnim.t + dt / .55);
      const k = hopAnim.t, e = 1 - Math.pow(1 - k, 3);
      rollBall.position.lerpVectors(hopAnim.from, hopAnim.to, e);
      rollBall.position.y += Math.sin(k * Math.PI) * 1.85;
      rollBall.scale.setScalar(hopAnim.r * (1 + Math.sin(k * Math.PI * 2) * .08));
      if (k >= 1) onBallLanded();
      return;
    }
    if (!rollBall) return;

    let speed = 0;
    if (rollTarget) {
      const dx = rollTarget.x - rollPos.x, dz = rollTarget.z - rollPos.z, dist = Math.hypot(dx, dz);
      if (dist > .06) {
        const step = Math.min(dist, dt * 6.2);
        const nx = dx / dist, nz = dz / dist;
        rollPos.x += nx * step;
        rollPos.z += nz * step;
        speed = step / Math.max(dt, .001);

        const axis = new T.Vector3(nz, 0, -nx).normalize();
        rollBall.rotateOnWorldAxis(axis, step / rollR);

        // Grows at a calm pace so the child can roll around in the snow for a while
        rollR = Math.min(MAX_R[ballIdx], rollR + step * .042);

        // Roll over small snowdrifts on the lawn for extra snow!
        for (const d of drifts) {
          if (!d.used && Math.hypot(rollPos.x - d.x, rollPos.z - d.z) < rollR + d.r * .75) {
            d.used = true;
            rollR = Math.min(MAX_R[ballIdx], rollR + .14);
            puffSnow(d.x, .25, d.z, 9);
            Game.sfx.pop();
            Game.tone([440, 620], .06, "triangle");
          }
        }

        // Rabbit hops happily if the snowball rolls close by
        if (rabbitGrp && rabbitGrp.userData.hop <= 0 &&
            Math.hypot(rollPos.x - rabbitGrp.position.x, rollPos.z - rabbitGrp.position.z) < 1.85) {
          rabbitGrp.userData.hop = 1.1;
          Game.tone([660, 990], .07, "sine");
        }

        rollPos.y = rollR * .9;
        rollBall.position.copy(rollPos);
        rollBall.scale.setScalar(rollR);

        drawTrack(rollPos.x, rollPos.z, rollR);
        rollDist += step;
        if (Math.random() < .65) puffSnow(rollPos.x, .15, rollPos.z, 2);

        // Once the ball reaches a nice minimum size, the child can tap ✅ or roll it into the center;
        // or keep rolling until it reaches max size and hops into place automatically!
        const ready = rollR >= MIN_READY_R[ballIdx] && rollDist > 3.2;
        if (ready) {
          if ($(".sm-next").hidden) {
            showNextBtn("✅", true, false);
            spotRing.material.color.set("#ffcf3f");
            if (!saidCenter && ballIdx === 0 && !Game.isTalking()) {
              saidCenter = true;
              Game.say("Rul snebolden hen til ringen i midten, når den har den rigtige størrelse!", null, "snow-center");
            }
          }
          if (!saidBig && rollR >= TARGET_R[ballIdx] * 1.05 && !Game.isTalking()) {
            saidBig = true;
            Game.say("Se, hvor stor den blev! Rul den ind i midten, når du er klar.", null, "snow-big");
          }
          if (Math.hypot(rollPos.x, rollPos.z) < 1.15 || rollR >= MAX_R[ballIdx] - .01) {
            hopIntoPlace();
            return;
          }
        }
      } else if (!pointerDown) {
        rollTarget = null;
      }
    }
    setCrunch(speed);

    if (!saidHint && rollDist < .2 && performance.now() - lastTouched > 11000 && !Game.isTalking()) {
      saidHint = true;
      Game.say("Træk fingeren hen over sneen, så ruller snebolden!", null, "snow-hint");
    }
  }

  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - (lastTime || now)) / 1000); lastTime = now;
    const t = now / 1000;
    timeU.value = reducedMotion() ? 0 : t;

    // Smooth transition between winter day and Christmas night
    const nightGoal = isNight ? 1 : 0;
    if (Math.abs(nightBlend - nightGoal) > .002 && skyColors) {
      nightBlend += (nightGoal - nightBlend) * Math.min(1, dt * 2.8);
      skyMat.uniforms.night.value = nightBlend;
      skyMat.uniforms.top.value.lerpVectors(skyColors.dayTop, skyColors.nightTop, nightBlend);
      skyMat.uniforms.mid.value.lerpVectors(skyColors.dayMid, skyColors.nightMid, nightBlend);
      skyMat.uniforms.horizon.value.lerpVectors(skyColors.dayHor, skyColors.nightHor, nightBlend);
      scene.fog.color.lerpColors(skyColors.dayFog, skyColors.nightFog, nightBlend);
      hemiLight.intensity = 1.35 - nightBlend * .85;
      sunLight.intensity = 2.0 - nightBlend * 1.55;
      if (treeLight) treeLight.intensity = nightBlend * 3.8;
      if (treeFootLight) treeFootLight.intensity = nightBlend * 2.4;
    }

    // 3D snow cloud drifts across the garden dropping fresh snow + new drifts
    if (cloudAnim) {
      cloudAnim.t += dt;
      const k = cloudAnim.t / 4.8;
      cloudGrp.position.x = -16 + k * 32;
      cloudGrp.position.y = 6.2 + Math.sin(t * 4) * .25;
      sprinkleFreshSnow(dt * .28);
      if (Math.random() < .8) puffSnow(cloudGrp.position.x + (Math.random() - .5) * 4, 4.5, (Math.random() - .5) * 4, 3);
      if (k >= .45 && !cloudAnim.refilled) {
        cloudAnim.refilled = true;
        if (phase === "roll") spawnDrifts();
      }
      if (k >= 1) {
        cloudGrp.visible = false;
        cloudAnim = null;
      }
    }

    // Small snowdrifts pop in smoothly (and shrink away when rolled over)
    for (const d of drifts) {
      const goal = d.used ? 0 : 1;
      if (Math.abs(d.scale - goal) > .01) {
        d.scale += (goal - d.scale) * Math.min(1, dt * (d.used ? 12 : 6));
        d.grp.scale.setScalar(Math.max(.001, d.scale));
        d.grp.visible = d.scale > .02;
      }
    }

    if (phase === "roll") {
      rollStep(dt);
      const ringReady = !$(".sm-next").hidden;
      const ringPulse = ringReady ? .11 : .06;
      spotRing.scale.setScalar(1 + Math.sin(t * (ringReady ? 5.2 : 3.5)) * ringPulse);
      spotRing.material.opacity = ringReady ? .78 : .58;
    } else {
      setCrunch(0);
    }

    if (decorHop > 0) {
      decorHop = Math.max(0, decorHop - dt * 2.8);
      const s = 1 + Math.sin(decorHop * Math.PI * 2) * .09 * decorHop;
      activeGrp.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    }
    if (snowmanWobble > 0) {
      snowmanWobble = Math.max(0, snowmanWobble - dt * .9);
      activeGrp.rotation.z = Math.sin(t * 14) * snowmanWobble * .35;
    } else if (phase !== "party") {
      activeGrp.rotation.z *= .85;
    }

    const blink = (t % 3.8) < .13;
    if (activeGrp.userData.eyes) {
      activeGrp.userData.eyes.forEach(o => { o.scale.y = blink ? .18 : 1; });
    }
    if (phase === "party") {
      activeGrp.position.y = Math.abs(Math.sin(t * 7.5)) * .38;
      activeGrp.rotation.z = Math.sin(t * 3.75) * .12;
      activeGrp.rotation.y = Math.sin(t * 2.5) * .35;
      if (activeGrp.userData.arms) {
        activeGrp.userData.arms.forEach((a, i) => {
          const s = i === 0 ? -1 : 1;
          a.rotation.z = -s * (.45 - Math.sin(t * 11 + i) * .45);
        });
      }
    }

    for (let i = dancers.length - 1; i >= 0; i--) {
      const d = dancers[i], sm = d.sm;
      d.t += dt;
      const k = Math.min(1, d.t / 1.5);
      sm.position.y = sm.userData.baseY + Math.abs(Math.sin(k * Math.PI * 3)) * .45 * (1 - k * .5);
      sm.rotation.z = Math.sin(k * Math.PI * 6) * .14 * (1 - k);
      sm.rotation.y = sm.userData.baseRot + Math.sin(k * Math.PI * 2) * .4 * (1 - k);
      if (sm.userData.arms) {
        sm.userData.arms.forEach((a, idx) => {
          const s = idx === 0 ? -1 : 1;
          a.rotation.z = -s * (.45 - Math.sin(k * Math.PI * 6) * .4 * (1 - k));
        });
      }
      if (k >= 1) {
        sm.position.y = sm.userData.baseY;
        sm.rotation.z = 0; sm.rotation.y = sm.userData.baseRot;
        dancers.splice(i, 1);
      }
    }

    if (starTop) starTop.rotation.z = Math.sin(t * 1.8) * .08;
    if (starHalo) {
      const sPulse = 1 + .12 * Math.sin(t * 2.6);
      starHalo.scale.setScalar((2.1 + nightBlend * 1.15) * sPulse);
      starHalo.material.opacity = .32 + nightBlend * .52;
    }
    const nightGlow = .65 + nightBlend * .45;
    treeLights.forEach(({ mat, halo, haloMat, baseColor, i }) => {
      const pulse = lightTheme === 0
        ? .48 + .48 * Math.sin(t * 3.2 + i * .7)
        : lightTheme === 1
          ? ((Math.floor(t * 4) + i) % 2 ? .98 : .18)
          : lightTheme === 2
            ? .6 + .38 * Math.sin(t * 6 + i * .3)
            : .72 + .28 * Math.sin(t * 4.2 + i * .45);
      if (lightTheme === 3) {
        const hue = ((t * .22 + i * .06) % 1 + 1) % 1;
        mat.color.setHSL(hue, .9, .58);
        mat.emissive.setHSL(hue, .95, .52);
        haloMat.color.setHSL(hue, 1, .62);
      } else {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseColor);
        haloMat.color.copy(baseColor);
      }
      mat.emissiveIntensity = pulse * nightGlow;
      haloMat.opacity = (.16 + nightBlend * .4) * (.45 + pulse * .55);
      halo.scale.setScalar((.82 + nightBlend * .42) * (.85 + pulse * .45));
    });
    fairyLights.forEach(({ sprite, mat, i }) => {
      const glint = .45 + .55 * Math.sin(t * 4.5 + i * 1.3);
      mat.opacity = (.15 + nightBlend * .68) * glint;
      sprite.scale.setScalar((.26 + nightBlend * .18) * (.8 + glint * .4));
    });
    giftList.forEach(g => {
      if (g.hop > 0) {
        g.hop = Math.max(0, g.hop - dt * 2.2);
        g.grp.position.y = g.baseY + Math.abs(Math.sin(g.hop * Math.PI * 2)) * .32;
        g.grp.rotation.z = Math.sin(g.hop * Math.PI * 6) * .16 * g.hop;
      } else {
        g.grp.position.y = g.baseY;
        g.grp.rotation.z = 0;
      }
    });

    if (rabbitGrp) {
      const kd = rabbitGrp.userData;
      if (kd.hop > 0) {
        kd.hop = Math.max(0, kd.hop - dt * 1.6);
        rabbitGrp.position.y = gardenHeight(-4.3, .8) + Math.abs(Math.sin(kd.hop * Math.PI * 2)) * .45;
      }
      kd.head.rotation.z = Math.sin(t * 2.1) * .08;
      if (kd.ears) {
        const wag = kd.hop > 0 ? Math.sin(kd.hop * Math.PI * 6) * .28 : Math.sin(t * 3.2) * .05;
        kd.ears.forEach((o, i) => { o.rotation.z = (i === 0 ? 1 : -1) * (.18 + wag); });
      }
    }

    if (snowSquall > 0) snowSquall = Math.max(0, snowSquall - dt);
    if (snowFlakes && !reducedMotion()) {
      const pa = snowFlakes.geometry.attributes.position, arr = pa.array, d = snowFlakes.userData.d;
      const mult = snowSquall > 0 ? 2.8 : 1;
      for (let i = 0; i < d.length; i++) {
        arr[i * 3 + 1] -= d[i].f * mult * dt;
        arr[i * 3] += Math.sin(t * 1.4 + d[i].a) * d[i].r * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 15.5;
      }
      pa.needsUpdate = true;
    }

    if (snowPuff) {
      const pa = snowPuff.geometry.attributes.position, arr = pa.array, ps = snowPuff.userData.p;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        if (p.life > 0) {
          p.life -= dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vy -= 7.5 * dt;
          arr[i * 3] = p.x; arr[i * 3 + 1] = Math.max(0, p.y); arr[i * 3 + 2] = p.z;
        } else {
          arr[i * 3 + 1] = -20;
        }
      }
      pa.needsUpdate = true;
    }

    camPos.lerp(camPosTarget, Math.min(1, dt * 3.5));
    camLook.lerp(camLookTarget, Math.min(1, dt * 4));
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer) return;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    frameCamera();
  }

  function advance() {
    if (phase === "roll") hopIntoPlace();
    else if (phase === "body") toDecorHead(true);
    else if (phase === "head") startParty();
    else if (phase === "party") showGarden(true);
    else if (phase === "garden") {
      Game.sfx.click();
      newSnowman(false);
      later(() => Game.say("Lad os bygge en ny snemand!", null, "snow-new"), 300);
    }
  }

  Game.register({
    id: "snowman", name: "Snemanden", icon: ICON, color: "#cfe8ff",
    start(rt) {
      alive = true; timers = []; textures = []; matCache = {}; lastTime = 0; pointerDown = false;
      isNight = false; nightBlend = 0; cloudAnim = null;
      saidHint = false; saidCenter = false; saidBig = false; snowSquall = 0; decorHop = 0; snowmanWobble = 0;
      preloadUrls([
        ...BODY_DECOR.filter(Boolean).map(p => p.img),
        ...HEAD_DECOR.filter(Boolean).map(p => p.img),
        ...GIFT_ITEMS.map(p => p.img),
        ...Object.values(UI_ICONS).map(icon => icon.src)
      ]);
      Game.preload([
        "snow-hi", "snow-hint", "snow-belly", "snow-head", "snow-center", "snow-big",
        "snow-body", "snow-head-decorate", "snow-scarf", "snow-bow", "snow-pearls",
        "snow-dress", "snow-vest", "snow-hearts", "snow-branches", "snow-mittens",
        "snow-broom", "snow-candy-cane", "snow-lantern", "snow-lashes", "snow-glasses",
        "snow-beard", "snow-carrot", "snow-rudolph", "snow-strawberry", "snow-braids",
        "snow-santa-hat", "snow-top-hat", "snow-crown", "snow-beanie", "snow-antlers",
        "snow-gift-sunglasses", "snow-gift-cocoa",
        "snow-snowing", "snow-night", "snow-day", "snow-alive", "snow-garden", "snow-tree", "snow-new", ...PRAISE
      ]);
      rt.innerHTML = `<div class="sm"><canvas class="sm-cv"></canvas><div class="sm-wait">${imgTag(UI_ICONS.snowman.src, UI_ICONS.snowman.fb)}</div>
        <div class="sm-decor" hidden></div>
        <button class="sm-back" hidden aria-label="Tilbage til kroppen">${imgTag(UI_ICONS.back.src, UI_ICONS.back.fb)}</button>
        <button class="sm-next" hidden aria-label="Videre">${imgTag(UI_ICONS.check.src, UI_ICONS.check.fb)}</button>
        <div class="sm-top">
          <button class="sm-giftbtn" hidden aria-label="Overraskelsesgave">${imgTag(UI_ICONS.gift.src, UI_ICONS.gift.fb)}</button>
          <button class="sm-snowbtn" aria-label="Snesky">${imgTag(UI_ICONS.snow.src, UI_ICONS.snow.fb)}</button>
          <button class="sm-nightbtn" aria-label="Julenat">${imgTag(UI_ICONS.moon.src, UI_ICONS.moon.fb)}</button>
          <button class="sm-gardenbtn" hidden aria-label="Se julehaven">${imgTag(UI_ICONS.snowmanWithoutSnow.src, UI_ICONS.snowmanWithoutSnow.fb)}</button>
        </div></div>`;
      root = rt.querySelector(".sm"); cv = $(".sm-cv");
      bindImgFallback(root);

      $(".sm-next").addEventListener("click", advance);
      $(".sm-back").addEventListener("click", () => { if (phase === "head") toDecorBody(false); });
      $(".sm-gardenbtn").addEventListener("click", () => { Game.sfx.click(); showGarden(false); });
      $(".sm-giftbtn").addEventListener("click", toggleGift);
      $(".sm-snowbtn").addEventListener("click", () => {
        summonCloud();
        const b = $(".sm-snowbtn");
        if (!reducedMotion()) Game.burstAt(b, "❄️🌨️❄️⛄❄️");
      });
      $(".sm-nightbtn").addEventListener("click", toggleDayNight);

      cv.addEventListener("pointerdown", onDown);
      cv.addEventListener("pointermove", onMove);
      cv.addEventListener("pointerup", onUp);
      cv.addEventListener("pointercancel", onUp);
      addEventListener("resize", resize);
      startSnowAudio();

      Game.three().then(mod => {
        if (!alive) return;
        T = mod; $(".sm-wait").remove();
        buildScene(); resize();
        const deep = Game.deep;
        newSnowman(!deep);
        if (deep === "decor" || deep === "body" || deep === "head") {
          if (rollBall) { scene.remove(rollBall); rollBall = null; }
          TARGET_R.forEach((r, idx) => {
            const m = makeSnowballMesh(r), y = stackY(TARGET_R, idx);
            m.position.y = y; activeGrp.add(m);
            balls.push({ mesh: m, r, y });
          });
          ballIdx = 3;
          if (deep === "head") toDecorHead(false);
          else toDecorBody(false);
        } else if (deep === "garden") {
          showGarden(false);
        }
        camPos.copy(camPosTarget); camLook.copy(camLookTarget);
        raf = requestAnimationFrame(loop);
      }, () => {
        if (alive) {
          const v = $(".sm-wait");
          if (v) { v.style.animation = "none"; setIcon(v, UI_ICONS.confused.src, UI_ICONS.confused.fb); }
        }
      });
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      stopSnowAudio();
      if (renderer) {
        scene.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
        });
        textures.forEach(t => t.dispose());
        if (envTex) envTex.dispose();
        renderer.dispose();
        try { renderer.forceContextLoss(); } catch (e) {}
      }
      renderer = scene = camera = rollBall = skyColors = null;
      treeLight = treeFootLight = starHalo = null;
      textures = []; matCache = {}; treeLights = []; fairyLights = []; giftList = []; gardenSnowmen = []; dancers = []; drifts = [];
    }
  });
})();
