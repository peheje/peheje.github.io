// Game: Rocket — press the red button, count down, and blast off into space.
// Each flight has a mission (stars, colored stars, astronauts). Meteors and turbo rings appear along the way.
// The rocket lands on a new planet where the child plants a flag (saved) and meets an alien. No lose state.
(function () {
  const PLANETS = [
    { k: "moon", name: "Månen", top: "#e6e6f0", bottom: "#9d9db3", spot: "#bdbdcf" },
    { k: "mars", name: "Mars", top: "#ff9a6b", bottom: "#b93e28", spot: "#de6440" },
    { k: "jupiter", name: "Jupiter", top: "#f6dcb0", bottom: "#c08552", stripe: "#dfae78" },
    { k: "saturn", name: "Saturn", top: "#ffe8a3", bottom: "#cf9f35", stripe: "#efc566" },
  ];
  const NUMS = ["Én!", "To!", "Tre!", "Fire!", "Fem!", "Seks!", "Syv!", "Otte!", "Ni!", "Ti!"];
  const COLORS = [
    { k: "red", col: "#ff5c5c", name: "røde" }, { k: "blue", col: "#4d96ff", name: "blå" },
    { k: "green", col: "#5cc46b", name: "grønne" }, { k: "yellow", col: "#ffd23f", name: "gule" },
  ];
  const MISSIONS = ["stars", "color", "astronaut"];
  const FLAGCOL = ["#ff4d5e", "#4d96ff", "#ffd23f", "#5cc46b", "#b57dff", "#ff9f43"];
  const CRATERS = [[.12, .3, .05], [.33, .62, .035], [.7, .25, .06], [.88, .65, .04], [.56, .82, .045], [.22, .85, .03]];
  const DECOR = ["🪐", "☄️", "🛸", "🌙", "🛰️"];
  // Illustrated alien (green, with antennas, body, and a waving arm) instead of the 👽 emoji head
  const ALIEN = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <g stroke="#2f7d2c" stroke-width="3" stroke-linecap="round">
      <path d="M41 20 Q36 10 31 6M59 20 Q64 10 69 6" fill="none"/>
      <circle cx="31" cy="6" r="5" fill="#ffd23f"/><circle cx="69" cy="6" r="5" fill="#ffd23f"/>
      <ellipse cx="42" cy="93" rx="8" ry="4.5" fill="#4fae46"/><ellipse cx="58" cy="93" rx="8" ry="4.5" fill="#4fae46"/>
      <path d="M66 63 Q76 70 79 77" fill="none" stroke-width="8"/><path d="M66 63 Q76 70 79 77" fill="none" stroke="#7ed957" stroke-width="3"/>
      <g class="rk-arm"><path d="M34 63 Q22 58 17 46" fill="none" stroke-width="8"/><path d="M34 63 Q22 58 17 46" fill="none" stroke="#7ed957" stroke-width="3"/>
        <circle cx="16" cy="44" r="5" fill="#7ed957"/></g>
      <circle cx="80" cy="78" r="5" fill="#7ed957"/>
      <path d="M35 56 Q50 51 65 56 L68 84 Q50 92 32 84 Z" fill="#7ed957"/>
      <ellipse cx="50" cy="36" rx="27" ry="22" fill="#7ed957"/>
    </g>
    <ellipse cx="50" cy="72" rx="10" ry="11" fill="#b7f09a"/>
    <ellipse cx="40" cy="34" rx="8" ry="10" fill="#fff"/><ellipse cx="60" cy="34" rx="8" ry="10" fill="#fff"/>
    <circle cx="41.5" cy="36" r="5" fill="#1f2a44"/><circle cx="61.5" cy="36" r="5" fill="#1f2a44"/>
    <circle cx="43" cy="34" r="1.8" fill="#fff"/><circle cx="63" cy="34" r="1.8" fill="#fff"/>
    <circle cx="30" cy="45" r="3.5" fill="#ff9bb0" opacity=".8"/><circle cx="70" cy="45" r="3.5" fill="#ff9bb0" opacity=".8"/>
    <path d="M43 47 Q50 53 57 47" fill="none" stroke="#1f2a44" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  Game.css("css-rocket", `
    .rk{position:relative;height:100%;overflow:hidden;background:#0b1030}
    .rk canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
    /* On narrow phones, shift counter right so it doesn't overlap the home button */
    @media (max-width:560px){.rk-count{left:auto;right:calc(12px + env(safe-area-inset-right,0px));transform:none}}
    .rk-big{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);font-weight:800;font-size:clamp(90px,24vh,240px);
      color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.3);pointer-events:none;z-index:3;white-space:nowrap}
    .rk-big.name{font-size:clamp(30px,min(10vh,9.5vw),100px)} /* "grønne stjerner" must fit on a narrow phone */
    .rk-big.pulse{animation:rk-pulse .5s ease-out}
    @keyframes rk-pulse{from{transform:translate(-50%,-50%) scale(1.7);opacity:0}}
    .rk-go{position:absolute;right:max(8vw,16px);bottom:calc(6vh + env(safe-area-inset-bottom,0px));width:clamp(90px,min(18vh,26vw),170px);aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle at 35% 30%,#ff9a9a 0 14%,#ff2d3d 45%,#c40f1e 100%);box-shadow:0 10px 0 #840a14;z-index:4}
    .rk-go::before{content:"";position:absolute;inset:-14px;border-radius:50%;border:6px solid rgba(255,255,255,.7);animation:rk-ring 1.3s ease-out infinite}
    .rk-go:active{transform:translateY(7px);box-shadow:0 3px 0 #840a14}
    @keyframes rk-ring{from{transform:scale(.9);opacity:1}to{transform:scale(1.35);opacity:0}}
    .rk-alien{position:absolute;z-index:3;background:none;font-size:clamp(64px,12vh,120px);line-height:1;padding:0;transform-origin:50% 100%;
      animation:rk-in .5s cubic-bezier(.3,1.6,.5,1) both,rk-bob 1.6s ease-in-out .5s infinite}
    .rk-alien.hi{animation:rk-hop .6s}
    .rk-alien svg{display:block;width:1em;height:1em;overflow:visible}
    .rk-arm{transform-origin:34px 62px;animation:rk-wave 1.2s ease-in-out infinite}
    @keyframes rk-wave{50%{transform:rotate(-22deg)}}
    @keyframes rk-in{from{transform:scale(0)}}
    @keyframes rk-bob{50%{transform:translateY(-8px) rotate(4deg)}}
    @keyframes rk-hop{30%{transform:translateY(-40px) scale(1.15) rotate(-8deg)}}
    .rk-count{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:3;
      background:rgba(255,255,255,.92);border-radius:999px;padding:.15em .8em .28em;font-weight:800;font-size:clamp(26px,5vh,48px);
      font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 5px 0 rgba(0,0,0,.25);white-space:nowrap;overflow:hidden}
    .rk-prog{position:absolute;left:0;right:0;bottom:0;height:.14em;background:rgba(0,0,0,.1)}
    .rk-prog>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#5cc46b);transition:width .25s ease-out}
    @media (prefers-reduced-motion:reduce){.rk-go::before,.rk-alien,.rk-big.pulse,.rk-arm{animation:none}}
  `);

  let root, cv, c, W, H, raf, last, alive, timers, phase, loc, count, goal, mission, color, trip, rocket, cam, sky,
    items, parts, decor, meteors, rings, spawnT, decorT, meteorT, ringT, turbo, oopsT, shake, landT, rumbleSrc, finishing, flags, clock, deepTest, alienSide;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = s => root.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`; };
  const RH = () => Math.max(Math.min(W, H) * 0.26, Math.min(H * 0.16, W * 0.36)); // rocket height (slightly larger in portrait)
  const groundY = () => H * 0.84;
  const rest = () => groundY() - RH() * 0.47;      // rocket resting on the ground
  const loadFlags = () => { try { return JSON.parse(localStorage.getItem("lk-flags")) || {}; } catch (e) { return {}; } };
  const saveFlags = () => { if (deepTest) return; try { localStorage.setItem("lk-flags", JSON.stringify(flags)); } catch (e) {} };

  /* ---------- Sound ---------- */
  function rumble(sec) {
    try {
      const a = Game.audio(), n = a.sampleRate * sec, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      let v = 0;
      for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * .1) / 1.02; d[i] = v * 3; } // brown noise
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      f.type = "lowpass"; f.frequency.value = 500;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.7, t + .4);
      g.gain.setValueAtTime(.7, t + sec * .5); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
      s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(); rumbleSrc = s;
    } catch (e) {}
  }
  function sweep() {
    try {
      const a = Game.audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(1600, t + .5);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + .65);
    } catch (e) {}
  }

  /* ---------- Drawing ---------- */
  function drawRocket(x, y, h, flame, tilt) {
    const w = h * .36;
    c.save(); c.translate(x, y); c.rotate(tilt);
    if (flame > 0) {
      const fl = h * (.25 + .45 * flame) * (.85 + Math.random() * .3);
      c.fillStyle = turbo > 0 ? "#7cc6f2" : "#ff7a2e";
      c.beginPath(); c.moveTo(-w * .3, h * .44); c.quadraticCurveTo(-w * .2, h * .44 + fl * .7, 0, h * .44 + fl);
      c.quadraticCurveTo(w * .2, h * .44 + fl * .7, w * .3, h * .44); c.fill();
      c.fillStyle = turbo > 0 ? "#ffffff" : "#ffe066";
      c.beginPath(); c.moveTo(-w * .16, h * .44); c.quadraticCurveTo(0, h * .44 + fl * .8, w * .16, h * .44); c.fill();
    }
    c.fillStyle = "#ff4d5e";
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * w * .42, h * .02); c.lineTo(s * w * .98, h * .42); c.lineTo(s * w * .42, h * .34); c.fill(); });
    const body = new Path2D();
    body.moveTo(0, -h * .5);
    body.bezierCurveTo(w * .75, -h * .28, w * .55, h * .22, w * .4, h * .4);
    body.lineTo(-w * .4, h * .4);
    body.bezierCurveTo(-w * .55, h * .22, -w * .75, -h * .28, 0, -h * .5);
    c.fillStyle = "#f4f6ff"; c.fill(body);
    c.save(); c.clip(body);
    c.fillStyle = "#ff4d5e"; c.fillRect(-w, -h * .5, w * 2, h * .2);
    c.fillStyle = "rgba(31,58,95,.12)"; c.fillRect(w * .12, -h * .5, w, h);
    c.fillStyle = "#ff4d5e"; c.fillRect(-w, h * .24, w * 2, h * .05);
    c.restore();
    c.beginPath(); c.arc(0, -h * .08, w * .22, 0, Math.PI * 2);
    c.fillStyle = "#7cc6f2"; c.fill(); c.lineWidth = w * .08; c.strokeStyle = "#3a4a7a"; c.stroke();
    c.beginPath(); c.arc(-w * .07, -h * .11, w * .07, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,.8)"; c.fill();
    c.fillStyle = "#5a6380"; c.fillRect(-w * .25, h * .4, w * .5, h * .06);
    c.restore();
  }

  function starPath(x, y, r, rot) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }

  function emoji(e, x, y, s, alpha = 1, rot = 0) {
    c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot);
    c.font = `${s}px serif`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(e, 0, 0); c.restore();
  }

  // Ground curve: y-value at x (matches the curve drawn in drawGround)
  function groundAt(x, gy) {
    const t = clamp((x + 10) / (W + 20), 0, 1), a = gy + H * .03, m = gy - H * .04;
    return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * m + t * t * a;
  }

  function cloud(x, y, s) {
    // Single combined cloud path with flat bottom and soft inner shadow so nothing shows through when fading
    c.save();
    const p = new Path2D();
    p.arc(x - s * .46, y + s * .04, s * .28, Math.PI * .5, Math.PI * 1.502);
    p.arc(x - s * .14, y - s * .12, s * .34, Math.PI * 1.115, Math.PI * 1.789);
    p.arc(x + s * .26, y - s * .06, s * .3, Math.PI * 1.355, Math.PI * 1.893);
    p.arc(x + s * .52, y + s * .08, s * .24, Math.PI * 1.531, Math.PI * .5);
    p.closePath();
    c.fillStyle = "#ffffff"; c.fill(p);
    c.clip(p);
    c.fillStyle = "#dceefb"; c.fillRect(x - s, y + s * .13, s * 2, s * .2);
    c.restore();
  }

  // Sky above the launchpad: sun, clouds at multiple altitudes, and soft distant hills
  function drawEarthSky(gy) {
    const m = Math.min(W, H), sx = W * .84, sy = H * .18 + cam * .05; // sun is distant and barely moves
    c.globalAlpha = 1 - clamp(cam / (H * 1.2), 0, 1); // sun and clouds fade out in space
    if (sy > -m * .2 && sy < H + m * .2) {
      const sg = c.createRadialGradient(sx, sy, m * .05, sx, sy, m * .13);
      sg.addColorStop(0, "rgba(255,245,200,.85)"); sg.addColorStop(1, "rgba(255,245,200,0)");
      c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, m * .13, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(sx, sy, m * .065, 0, Math.PI * 2); c.fill();
    }
    [[.18, .62, .09], [.6, .5, .07], [.82, .32, .06], [.3, .95, .1], [.75, 1.15, .08]].forEach(([x, y, k]) => {
      const cy = gy - H * y;
      if (cy > -m * .2 && cy < H + m * .2) cloud(W * x, cy, m * k * 1.6);
    });
    c.globalAlpha = 1;
    if (gy > H + 10) return;
    // Two layers of soft hills behind the launchpad
    c.fillStyle = "#9bd8a6";
    c.beginPath(); c.moveTo(-10, gy + H * .06);
    c.quadraticCurveTo(W * .2, gy - H * .11, W * .44, gy - H * .02);
    c.quadraticCurveTo(W * .72, gy - H * .13, W + 10, gy - H * .01);
    c.lineTo(W + 10, gy + H * .06); c.fill();
    c.fillStyle = "#83cc88";
    c.beginPath(); c.moveTo(-10, gy + H * .06);
    c.quadraticCurveTo(W * .16, gy - H * .05, W * .36, gy - H * .005);
    c.quadraticCurveTo(W * .64, gy - H * .08, W * .85, gy - H * .01);
    c.quadraticCurveTo(W * .94, gy - H * .04, W + 10, gy + H * .01);
    c.lineTo(W + 10, gy + H * .06); c.fill();
  }

  function drawFlag(x, gy, col, i) {
    const h = RH(), by = groundAt(x, gy) + H * .025, top = by - h * .62, wave = Math.sin(clock * 4 + i) * h * .03;
    c.fillStyle = "rgba(0,0,0,.22)";
    c.beginPath(); c.ellipse(x + h * .03, by + 2, h * .075, h * .022, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#e8e8f0"; c.lineWidth = Math.max(3, h * .03); c.lineCap = "round";
    c.beginPath(); c.moveTo(x, by + 1); c.lineTo(x, top); c.stroke();
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + h * .18, top + h * .05 + wave, x + h * .34, top + h * .1);
    c.quadraticCurveTo(x + h * .18, top + h * .17 - wave, x, top + h * .22); c.fill();
    c.fillStyle = "#fff"; starPath(x + h * .13, top + h * .1, h * .045, 0); c.fill();
  }

  function drawFlags(gy) {
    if (loc < 0 || gy > H + 10) return;
    const p = PLANETS[loc];
    (flags[p.k] || []).forEach((f, i) => drawFlag(f.x * W, gy, f.c, i));
    if (phase === "flag") {
      const hx = W < 560 ? W * .22 : W * .3;
      emoji("👆", hx, groundAt(hx, gy) + H * .06 + Math.sin(clock * 6) * 8, Math.min(W, H) * .1);
    }
  }

  // Small round moonlet with shading (used on Mars and Jupiter)
  function drawMoonlet(x, y, r, col, dark) {
    const g = c.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, dark);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(0,0,0,.15)";
    [[.3, -.2, .22], [-.3, .3, .18]].forEach(([a, b, k]) => { c.beginPath(); c.arc(x + a * r, y + b * r, k * r, 0, Math.PI * 2); c.fill(); });
  }

  // Earth seen from the Moon: atmosphere, ocean, recognizable continents, poles, soft cloud bands, and day/night shadow
  function drawEarth(x, y, r) {
    c.save();
    // Soft blue atmosphere glow around the globe
    const atm = c.createRadialGradient(x, y, r * .88, x, y, r * 1.32);
    atm.addColorStop(0, "rgba(110,195,255,.5)"); atm.addColorStop(1, "rgba(110,195,255,0)");
    c.fillStyle = atm; c.beginPath(); c.arc(x, y, r * 1.32, 0, Math.PI * 2); c.fill();

    // Ocean (bright toward sun at upper-left, deeper blue toward shadow side)
    const sea = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r * 1.15);
    sea.addColorStop(0, "#4ea8ff"); sea.addColorStop(.65, "#2876d8"); sea.addColorStop(1, "#174a96");
    c.fillStyle = sea; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.clip();

    // Organic continents (Americas on the left, Europe/Africa on the right)
    const land = pts => {
      c.beginPath();
      pts.forEach(([px, py], i) => {
        const ax = x + px * r, ay = y + py * r;
        if (i === 0) c.moveTo(ax, ay);
        else {
          const [qx, qy] = pts[i - 1], mx = (x + qx * r + ax) / 2, my = (y + qy * r + ay) / 2;
          c.quadraticCurveTo(x + qx * r, y + qy * r, mx, my);
        }
      });
      c.closePath(); c.fill();
    };
    c.fillStyle = "#56bf68";
    // North America
    land([[-.78, -.42], [-.48, -.64], [-.18, -.52], [-.22, -.26], [-.4, -.12], [-.5, .04], [-.66, -.12]]);
    // South America
    land([[-.42, .08], [-.18, .16], [-.12, .42], [-.28, .72], [-.44, .56], [-.48, .28]]);
    // Europe + Africa
    land([[.16, -.54], [.52, -.62], [.78, -.36], [.64, -.12], [.34, -.16], [.18, -.32]]);
    land([[.14, -.12], [.46, -.1], [.72, .12], [.58, .54], [.34, .64], [.2, .32]]);
    // Slightly lighter highlands on the sunlit side
    c.fillStyle = "#76d67a";
    land([[-.62, -.46], [-.4, -.54], [-.3, -.32], [-.52, -.24]]);
    land([[.24, -.42], [.48, -.46], [.54, -.26], [.28, -.28]]);

    // White polar caps
    c.fillStyle = "rgba(240,248,255,.85)";
    c.beginPath(); c.ellipse(x - r * .05, y - r * .94, r * .46, r * .16, -.08, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(x + r * .05, y + r * .96, r * .4, r * .14, .05, 0, Math.PI * 2); c.fill();

    // Soft curved cloud bands
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineCap = "round";
    [[-.55, -.18, .12, -.26, .09], [-.15, .14, .52, .04, .08], [-.45, .48, .15, .42, .07]].forEach(([x0, y0, x1, y1, w]) => {
      c.lineWidth = r * w; c.beginPath();
      c.moveTo(x + x0 * r, y + y0 * r);
      c.quadraticCurveTo(x + (x0 + x1) * .5 * r, y + ((y0 + y1) * .5 - .08) * r, x + x1 * r, y + y1 * r);
      c.stroke();
    });

    // Natural day/night shadow from bottom-right + thin bright atmosphere rim on sunlit side
    const sh = c.createRadialGradient(x - r * .48, y - r * .45, r * .45, x - r * .08, y - r * .08, r * 1.18);
    sh.addColorStop(0, "rgba(255,255,255,.12)");
    sh.addColorStop(.58, "rgba(0,0,0,0)");
    sh.addColorStop(.86, "rgba(8,18,56,.42)");
    sh.addColorStop(1, "rgba(5,10,36,.68)");
    c.fillStyle = sh; c.fillRect(x - r, y - r, r * 2, r * 2);

    c.strokeStyle = "rgba(175,228,255,.55)"; c.lineWidth = Math.max(1.5, r * .06);
    c.beginPath(); c.arc(x, y, r - c.lineWidth * .4, Math.PI * .85, Math.PI * 1.75); c.stroke();
    c.restore();
  }

  // Sky above each planet: each has its own signature feature
  function drawPlanetSky(p, dy) {
    const m = Math.min(W, H), gy = groundY() + cam;
    if (p.k === "moon") { drawEarth(W * .8, H * .17 + dy, m * .085); return; }
    // Warm glow along the horizon
    const glow = { mars: "255,120,80", jupiter: "240,170,110", saturn: "255,215,130" }[p.k];
    const g = c.createLinearGradient(0, gy - H * .35, 0, gy);
    g.addColorStop(0, `rgba(${glow},0)`); g.addColorStop(1, `rgba(${glow},.4)`);
    c.fillStyle = g; c.fillRect(0, gy - H * .35, W, H * .4); // extend slightly below ground so sides have no seam
    if (p.k === "mars") { // Mars' two small moons
      drawMoonlet(W * .8, H * .15 + dy, m * .035, "#c9b6a6", "#7d6a5c");
      drawMoonlet(W * .62, H * .27 + dy, m * .02, "#d8c8bb", "#8d7a6c");
    } else if (p.k === "jupiter") { // Io and Europa
      drawMoonlet(W * .8, H * .15 + dy, m * .04, "#fff08a", "#d8a03a");
      drawMoonlet(W * .64, H * .26 + dy, m * .028, "#ffffff", "#b9b2a6");
    } else { // Saturn's rings arching across the sky
      c.save(); c.translate(W * .55, gy + H * .04); c.rotate(-.2);
      const rx = Math.max(W * .92, H * .72), ry = H * .32;
      [["#fff3cf", .042, .8, 1], ["#e9c27c", .028, .72, .91], ["#ffe3a3", .022, .78, .8]].forEach(([col, w, a, k]) => {
        c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = m * w;
        c.beginPath(); c.ellipse(0, 0, rx * k, ry * k, 0, Math.PI, Math.PI * 2); c.stroke();
      });
      c.restore(); c.globalAlpha = 1;
    }
  }

  function drawGround(gy) {
    if (loc < 0) drawEarthSky(gy);
    if (gy > H + 10) return;
    const p = loc >= 0 ? PLANETS[loc] : null, m = Math.min(W, H), bottom = gy + H;
    const top = new Path2D();
    top.moveTo(-10, gy + H * .03); top.quadraticCurveTo(W / 2, gy - H * .04, W + 10, gy + H * .03);
    top.lineTo(W + 10, bottom); top.lineTo(-10, bottom); top.closePath();
    if (!p) {
      const gg = c.createLinearGradient(0, gy - H * .04, 0, gy + H * .2);
      gg.addColorStop(0, "#74cc6f"); gg.addColorStop(1, "#4e9f50");
      c.fillStyle = gg; c.fill(top);
      const h = RH(), tx = W / 2 - h * .62, tw = h * .2, th = h * 1.05, n = Math.round(th / tw), cell = th / n;
      const tBase = groundAt(tx, gy) + h * .04, pBase = groundAt(W / 2, gy);
      c.strokeStyle = "#8d95ad"; c.lineWidth = Math.max(2, h * .025); c.lineJoin = "round";
      c.strokeRect(tx - tw / 2, tBase - th, tw, th);
      c.beginPath(); // lattice reaches the exact top of the tower
      for (let i = 0; i < n; i++) {
        const y0 = tBase - i * cell, y1 = y0 - cell;
        c.moveTo(tx - tw / 2, y0); c.lineTo(tx + tw / 2, y1); c.moveTo(tx + tw / 2, y0); c.lineTo(tx - tw / 2, y1);
      }
      c.moveTo(tx + tw / 2, tBase - th * .7); c.lineTo(W / 2 - h * .14, tBase - th * .7);
      c.stroke();
      c.fillStyle = "#5a6380"; c.fillRect(tx - tw * .7, tBase - th - h * .04, tw * 1.4, h * .04); // top platform
      c.fillStyle = Math.sin(clock * 4) > 0 || still ? "#ff4d5e" : "#a8323d"; // blinking beacon
      c.beginPath(); c.arc(tx, tBase - th - h * .07, h * .03, 0, Math.PI * 2); c.fill();
      // Launchpad with sloped concrete base seated firmly in the hill
      c.fillStyle = "#485069";
      c.beginPath();
      c.moveTo(W / 2 - h * .52, pBase + h * .07); c.lineTo(W / 2 - h * .44, pBase - h * .01);
      c.lineTo(W / 2 + h * .44, pBase - h * .01); c.lineTo(W / 2 + h * .52, pBase + h * .07);
      c.closePath(); c.fill();
      c.fillStyle = "#6c7696"; c.fillRect(W / 2 - h * .45, pBase - h * .025, h * .9, h * .035);
      return;
    }
    const g = c.createLinearGradient(0, gy - H * .04, 0, gy + H * .2);
    g.addColorStop(0, p.top); g.addColorStop(1, p.bottom);
    c.fillStyle = g; c.fill(top);
    c.save(); c.clip(top);
    if (p.stripe) {
      // Bands follow the planet's curvature, alternating wide and narrow
      c.strokeStyle = p.stripe;
      [[.045, .022], [.095, .012], [.14, .03], [.2, .016]].forEach(([o, w]) => {
        c.lineWidth = H * w; c.beginPath();
        c.moveTo(-10, gy + H * (.03 + o)); c.quadraticCurveTo(W / 2, gy + H * (o - .04), W + 10, gy + H * (.03 + o)); c.stroke();
      });
      if (p.k === "jupiter") { // Great Red Spot
        const x = W * .74, y = groundAt(x, gy) + H * .09;
        c.fillStyle = "#c8583a"; c.beginPath(); c.ellipse(x, y, m * .1, m * .035, -.05, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#e07a52"; c.beginPath(); c.ellipse(x - m * .01, y - m * .005, m * .065, m * .02, -.05, 0, Math.PI * 2); c.fill();
      }
    } else {
      // Craters follow the curvature, with bright bottom rim and top shadow
      CRATERS.forEach(([x, y, r]) => {
        const cx = x * W, cy = groundAt(cx, gy) + H * .025 + y * H * .12, rx = r * m * 1.4, ry = r * m * .5;
        c.fillStyle = p.spot; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(cx, cy - ry * .25, rx * .85, ry * .65, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = Math.max(2, ry * .3); c.lineCap = "round";
        c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI * .1, Math.PI * .9); c.stroke();
      });
      if (p.k === "mars") { // Small rocks on the red ground
        [[.06, .2, .022], [.45, .35, .016], [.8, .12, .02], [.63, .55, .014]].forEach(([x, y, r]) => {
          const cx = x * W, cy = groundAt(cx, gy) + H * .02 + y * H * .14, rr = r * m;
          c.fillStyle = "#9c3a26"; c.beginPath(); c.ellipse(cx, cy, rr * 1.3, rr, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#e27a55"; c.beginPath(); c.ellipse(cx - rr * .35, cy - rr * .35, rr * .5, rr * .3, 0, 0, Math.PI * 2); c.fill();
        });
      }
    }
    c.restore();
  }

  function drawMeteor(m) {
    c.save(); c.translate(m.x, m.y); c.rotate(m.rot);
    c.fillStyle = "#8a6a55"; c.strokeStyle = "#5b4334"; c.lineWidth = m.r * .12;
    c.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr = m.r * (.85 + .15 * Math.sin(i * 2.7)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#6e5242";
    [[-.3, -.2, .22], [.3, .25, .18], [.1, -.4, .12]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x * m.r, y * m.r, r * m.r, 0, Math.PI * 2); c.fill(); });
    c.restore();
  }

  // Ring is drawn in two halves: back arc behind the rocket and front arc in front so the rocket flies through it
  function drawRing(r, front) {
    const cols = ["#ff5c5c", "#ff9f43", "#ffd23f", "#5cc46b", "#4d96ff", "#b57dff"];
    c.lineWidth = r.rx * .07; c.lineCap = "butt";
    const a0 = front ? 0 : Math.PI - .05, a1 = front ? Math.PI : Math.PI * 2 + .05; // slight overlap avoids seam
    // Fade slightly once the ring has passed the rocket
    const alpha = r.passed ? clamp(1 - (r.y - rocket.y) / RH(), .35, 1) : 1;
    cols.forEach((col, i) => {
      c.strokeStyle = col; c.globalAlpha = alpha;
      c.beginPath(); c.ellipse(r.x, r.y, r.rx - i * c.lineWidth, (r.rx - i * c.lineWidth) * .32, 0, a0, a1); c.stroke();
    });
    c.globalAlpha = 1;
  }

  function draw() {
    c.save();
    if (shake > 0) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    const space = loc >= 0 ? 1 : clamp(cam / (H * 1.2), 0, 1);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix("#5fb8ef", "#070b24", space)); g.addColorStop(1, mix("#cfeefc", "#22205a", space));
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    c.fillStyle = "#fff";
    const streak = turbo > 0 ? 12 : 1;
    // Stars twinkle gently
    sky.forEach(s => { c.globalAlpha = space * (.35 + .65 * s.z) * (still ? 1 : .75 + .25 * Math.sin(clock * 2.5 + s.x * 40)); const r = s.z * 2.2; c.fillRect(s.x * W, s.y * H, r, r * streak); });
    c.globalAlpha = 1;
    if (loc >= 0) drawPlanetSky(PLANETS[loc], cam * .3);
    decor.forEach(d => emoji(d.e, d.x, d.y, d.s, .55));
    drawGround(groundY() + cam);
    rings.forEach(r => drawRing(r, false));
    parts.forEach(p => {
      if (p.kind !== "smoke") return;
      c.globalAlpha = clamp(p.life / p.max, 0, 1) * .85; c.fillStyle = "#eef0f8";
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    });
    c.globalAlpha = 1;
    items.forEach(it => {
      if (it.kind === "astro") { emoji("🧑‍🚀", it.x, it.y, it.r * 2.4, 1, Math.sin(it.rot) * .5); return; }
      c.shadowColor = it.col; c.shadowBlur = 18; c.fillStyle = it.col;
      starPath(it.x, it.y, it.r, it.rot); c.fill();
    });
    c.shadowBlur = 0;
    meteors.forEach(drawMeteor);
    drawRocket(rocket.x, rocket.y, RH(), rocket.flame, rocket.tilt + Math.sin(clock * 28) * rocket.wob * .35);
    drawFlags(groundY() + cam);
    rings.forEach(r => drawRing(r, true));
    parts.forEach(p => {
      if (p.kind === "smoke") return;
      c.globalAlpha = clamp(p.life / p.max, 0, 1); c.fillStyle = p.col;
      if (p.kind === "rock") { c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); }
      else { starPath(p.x, p.y, p.r, p.life * 6); c.fill(); }
    });
    c.globalAlpha = 1;
    c.restore();
  }

  /* ---------- Update ---------- */
  function puff(n, strong) {
    const h = RH();
    for (let i = 0; i < n; i++) parts.push({
      kind: "smoke", x: rocket.x + (Math.random() - .5) * h * .2, y: rocket.y + h * .5,
      vx: (Math.random() - .5) * (strong ? W * .5 : W * .12), vy: (strong ? .2 : -.05) * H * Math.random(),
      r: h * (.08 + Math.random() * .08), grow: h * (strong ? .5 : .2), life: 1.4, max: 1.4,
    });
  }
  function sparks(x, y, cols = ["#ffd23f", "#fff3b0", "#ff9f43", "#7cc6f2"], kind = "spark", n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (.15 + Math.random() * .25) * Math.min(W, H);
      parts.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 + Math.random() * 8, grow: 0, life: .8, max: .8, col: cols[i % cols.length] });
    }
  }

  function update(dt) {
    const h = RH(); let scroll = 0;
    clock += dt;
    rocket.wob = Math.max(0, rocket.wob - dt * 1.2);
    if (phase === "launch") {
      rocket.vy += H * 1.2 * dt;
      const dy = rocket.vy * dt;
      if (rocket.y > H * .66) rocket.y -= dy; else { cam += dy; scroll = dy; }
      puff(3, cam < H * .4);
      shake = still ? 0 : Math.max(0, shake - dt * 2.5);
      if (cam > H * 1.5) startFly();
    } else if (phase === "fly") {
      turbo = Math.max(0, turbo - dt);
      scroll = H * .35 * dt * (turbo > 0 ? 3 : 1);
      rocket.flame = turbo > 0 ? 1 : .7;
      rocket.x += (rocket.tx - rocket.x) * Math.min(1, dt * 7);
      rocket.tilt = clamp((rocket.tx - rocket.x) / W * 2, -.35, .35);
      shake = Math.max(0, shake - dt * 10);
      updateItems(dt, h); updateHazards(dt, h);
    } else if (phase === "land") {
      landT = Math.min(1, landT + dt / 3.2);
      const e = 1 - Math.pow(1 - landT, 3), prev = cam;
      cam = H * 1.5 * (1 - e); scroll = cam - prev;
      rocket.x += (W / 2 - rocket.x) * Math.min(1, dt * 3);
      rocket.tilt *= .9;
      rocket.y = H * .66 + (rest() - H * .66) * e;
      rocket.flame = .25 + .3 * (1 - e);
      if (landT > .7) puff(1, false);
      if (landT >= 1) arrive();
    }
    if (phase === "fly") {
      decorT -= dt;
      if (decorT <= 0) {
        decorT = 3 + Math.random() * 3;
        decor.push({ e: DECOR[Math.random() * DECOR.length | 0], x: W * (.1 + Math.random() * .8), y: -80, s: Math.min(W, H) * (.08 + Math.random() * .08) });
      }
    }
    sky.forEach(s => { s.y += scroll * s.z / H * .9; if (s.y > 1) { s.y -= 1; s.x = Math.random(); } if (s.y < 0) s.y += 1; });
    decor.forEach(d => { d.y += scroll * (phase === "land" ? 1.5 : .5) + (phase === "fly" ? H * .03 * dt : 0); });
    decor = decor.filter(d => d.y < H + 120 && d.y > -200);
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt + (p.kind === "smoke" ? scroll : 0); p.r += p.grow * dt; p.life -= dt; });
    parts = parts.filter(p => p.life > 0);
  }

  function updateItems(dt, h) {
    const speed = H * .26 * (turbo > 0 ? 1.6 : 1);
    if (!finishing) {
      spawnT -= dt;
      const targets = items.filter(isTarget).length;
      if (spawnT <= 0 && count + targets < goal + 2) {
        const astro = mission === "astronaut";
        spawnT = astro ? 1.8 + Math.random() * .7 : 1.3 + Math.random() * .6;
        const near = Math.random() < .25; // some head straight toward the rocket
        const x = near ? clamp(rocket.x + (Math.random() - .5) * W * .15, W * .1, W * .9) : W * (.1 + Math.random() * .8);
        const it = { kind: astro ? "astro" : "star", x, y: -50, r: Math.min(W, H) * .055, rot: 0, col: "#ffd23f", k: null };
        if (mission === "color") {
          const f = Math.random() < .45 ? color : COLORS[Math.random() * COLORS.length | 0];
          it.col = f.col; it.k = f.k;
        }
        items.push(it);
      }
    }
    items.forEach(it => {
      it.y += speed * dt; it.rot += dt * 1.5;
      const dx = rocket.x - it.x, dy = rocket.y - it.y;
      if (isTarget(it) && Math.abs(dx) < h * .6 && Math.abs(dy) < h * .6) { it.x += dx * dt * 5; it.y += dy * dt * 3; } // gentle magnet
      if (Math.hypot(dx, dy) < h * .45) { it.got = true; collect(it); }
    });
    items = items.filter(it => !it.got && it.y < H + 60);
  }
  const isTarget = it => mission !== "color" || it.k === color.k;

  function updateHazards(dt, h) {
    if (finishing) {
      // Let any active rainbow rings scroll cleanly off screen instead of freezing during the fanfare
      rings.forEach(r => { r.y += H * .3 * dt; });
      rings = rings.filter(r => r.y < H + 80);
      return;
    }
    // Meteors from the second flight onward
    if (trip > 0) {
      meteorT -= dt;
      if (meteorT <= 0) {
        meteorT = 2.8 + Math.random() * 2;
        meteors.push({ x: W * (.1 + Math.random() * .8), y: -60, r: Math.min(W, H) * (.045 + Math.random() * .03), vx: (Math.random() - .5) * W * .08, vy: H * (.32 + Math.random() * .12), rot: 0, vr: (Math.random() - .5) * 3 });
      }
    }
    meteors.forEach(m => {
      m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt;
      if (!m.hit && Math.hypot(rocket.x - m.x, rocket.y - m.y) < m.r + h * .3) {
        m.hit = true; rocket.wob = 1; shake = still ? 0 : 6;
        sparks(m.x, m.y, ["#8a6a55", "#6e5242", "#b08b70"], "rock", 10);
        Game.tone([140, 90], .12, "triangle");
        if (clock - oopsT > 5) { oopsT = clock; Game.say("Hov! En meteor!", null, "rocket-oops"); }
      }
    });
    meteors = meteors.filter(m => !m.hit && m.y < H + 80);
    // Rainbow rings give a turbo boost
    ringT -= dt;
    if (ringT <= 0) {
      ringT = 6 + Math.random() * 3;
      rings.push({ x: W * (.2 + Math.random() * .6), y: -40, rx: h * .75 });
    }
    rings.forEach(r => {
      r.y += H * .3 * dt;
      if (!r.passed && Math.abs(r.y - rocket.y) < h * .25 && Math.abs(r.x - rocket.x) < r.rx * .85) {
        r.passed = true; turbo = 2.2; sweep();
        sparks(r.x, r.y, ["#ff5c5c", "#ffd23f", "#5cc46b", "#4d96ff", "#b57dff"]);
        if (!Game.isTalking()) Game.say("Wiiii!", null, "rocket-whee");
      }
    });
    rings = rings.filter(r => r.y < H + 80);
  }

  function counter() {
    const icon = mission === "astronaut" ? "🧑‍🚀" : mission === "color" ? `<span style="color:${color.col}">★</span>` : "⭐";
    const pct = Math.min(100, Math.round(count / goal * 100));
    q(".rk-count").innerHTML = `${icon} ${count} / ${goal}<span class="rk-prog"><i style="width:${pct}%"></i></span>`;
  }

  function collect(it) {
    if (finishing) return;
    if (!isTarget(it)) { // wrong color: tiny spark and voice says the color
      sparks(it.x, it.y, [it.col], "spark", 6);
      Game.tone([500, 420], .06, "triangle");
      const f = COLORS.find(f => f.k === it.k);
      Game.say(f.name, null, `color-${it.k}`);
      return;
    }
    count++; sparks(it.x, it.y, mission === "color" ? [it.col, "#fff"] : undefined);
    Game.tone([880 + count * 40, 1320 + count * 40], .07);
    counter();
    if (count >= goal) {
      finishing = true; items.forEach(i => { i.got = true; sparks(i.x, i.y); }); meteors = [];
      Game.sfx.fanfare();
      // "Ti stjerner! Super flot!" already says the number, so don't prepend "Ti!"
      const [txt, keys] = {
        stars: ["Ti stjerner! Super flot!", ["rocket-super"]],
        color: [`${NUMS[goal - 1]} Du fangede alle stjernerne! Super flot!`, [`num-${goal}`, "rocket-color-done"]],
        astronaut: [`${NUMS[goal - 1]} Alle astronauterne er reddet! Super flot!`, [`num-${goal}`, "rocket-all-saved"]],
      }[mission];
      Game.say(txt, () => later(startLand, 500), keys);
      later(startLand, 8000); // landing proceeds even if speech is interrupted
    } else if (mission === "astronaut" && count === 1) {
      Game.say("Tak! Du reddede mig!", null, "rocket-thanks");
    } else {
      Game.say(NUMS[count - 1], null, `num-${count}`);
    }
  }

  /* ---------- Phases ---------- */
  function big(txt, cls = "") {
    const b = q(".rk-big"); b.className = "rk-big " + cls; b.textContent = txt;
    if (txt) { void b.offsetWidth; b.classList.add("pulse"); }
  }

  function showGo(first) {
    q(".rk-go").hidden = false;
    Game.say(first ? "Tryk på den røde knap!" : "Skal vi flyve videre? Tryk på knappen!", null, first ? "rocket-press" : "rocket-again");
  }

  function press() {
    if (phase !== "pad" && phase !== "planet") return;
    Game.sfx.click();
    q(".rk-go").hidden = true; q(".rk-alien").hidden = true;
    phase = "count";
    // Countdown starts even if speech doesn't fire done
    let started = false; const start = () => { if (started || phase !== "count") return; started = true; step(5); };
    Game.say("Er du klar? Nu tæller vi ned!", () => later(start, 300), "rocket-ready");
    later(start, 6000);
  }

  function step(n) {
    if (n === 0) {
      big("Affyring!", "name");
      Game.say("Affyring!", null, "rocket-launch");
      phase = "launch"; rocket.vy = 0; rocket.flame = 1; shake = still ? 0 : 9; rumble(4.5);
      later(() => big(""), 1400);
      return;
    }
    big(String(n));
    rocket.flame = (5 - n) * .05; puff(4, false);
    let next = false; const go = () => { if (next) return; next = true; step(n - 1); };
    Game.say(NUMS[n - 1], () => later(go, 250), `num-${n}`);
    later(go, 2500);
  }

  function startFly() {
    mission = MISSIONS[trip % MISSIONS.length];
    goal = 10;
    color = COLORS[Math.random() * COLORS.length | 0];
    phase = "fly"; count = 0; finishing = false; spawnT = 1.2; items = []; meteors = []; rings = [];
    meteorT = 3; ringT = 4; turbo = 0;
    rocket.flame = .7; rocket.tx = rocket.x; shake = 0;
    q(".rk-count").hidden = false; counter();
    if (mission === "color") { big(`${color.name} stjerner`, "name"); later(() => big(""), 2500); }
    const intro = { stars: ["Fang stjernerne!", "rocket-catch"], color: [`Fang de ${color.name} stjerner!`, `rocket-color-${color.k}`], astronaut: ["Red astronauterne!", "rocket-astronaut"] }[mission];
    Game.say(intro[0], null, intro[1]);
  }

  function startLand() {
    if (phase !== "fly") return;
    trip++;
    loc = (loc + 1) % PLANETS.length; landT = 0; phase = "land";
    q(".rk-count").hidden = true; rings = []; meteors = []; turbo = 0;
    big(PLANETS[loc].name, "name");
  }

  function arrive() {
    phase = "flagwait"; rocket.flame = 0; rocket.tilt = 0; rocket.y = rest(); decor = [];
    const p = PLANETS[loc], r = root.getBoundingClientRect(), h = RH();
    Game.sfx.fanfare(); Game.burst(r.left + rocket.x, r.top + rocket.y - h * .3, "⭐✨🌟🎉⭐✨🌟🎉");
    Game.say(`Vi er fremme ved ${p.name}!`, () => later(askFlag, 400), `rocket-arrived-${p.k}`);
    later(askFlag, 7000);
  }

  function askFlag() {
    if (phase !== "flagwait") return;
    phase = "flag"; big("");
    Game.say("Tryk på jorden for at sætte flaget!", null, "rocket-flag");
    later(() => { if (phase === "flag") Game.say("Tryk på jorden for at sætte flaget!", null, "rocket-flag"); }, 9000);
  }

  function placeAlien(fx) {
    const a = q(".rk-alien");
    if (!a || a.hidden) return;
    const size = Math.min(120, Math.max(64, H * .12)), sz = Math.min(size, W * .22);
    // Compute red button footprint from CSS (button is hidden while planting the flag, so offsetLeft is 0)
    const goW = clamp(Math.min(H * .18, W * .26), 90, 170), goLeft = W - Math.max(W * .08, 16) - goW;
    const lx = Math.max(8, rocket.x - RH() * .5 - sz), rx = rocket.x + RH() * .5;
    const rOk = rx + sz < goLeft - 12;
    if (typeof fx === "number") {
      alienSide = rOk && Math.abs(rx + sz / 2 - fx) > Math.abs(lx + sz / 2 - fx) ? 1 : -1;
    } else if (alienSide === 1 && !rOk) {
      alienSide = -1;
    }
    const ax = alienSide === 1 ? rx : lx;
    a.style.fontSize = sz + "px";
    a.style.left = ax + "px";
    a.style.top = (groundAt(ax + sz / 2, groundY()) - sz * .96) + "px";
  }

  function plantFlag(x) {
    const p = PLANETS[loc], list = flags[p.k] = flags[p.k] || [];
    const col = FLAGCOL[(list.length + loc) % FLAGCOL.length];
    list.push({ x: clamp(x / W, .06, .94), c: col });
    if (list.length > 8) list.shift();
    saveFlags();
    phase = "planet";
    const r = root.getBoundingClientRect();
    Game.burst(r.left + x, r.top + groundAt(x, groundY()) - RH() * .4);
    Game.sfx.right();
    const a = q(".rk-alien");
    a.hidden = false; a.classList.remove("hi");
    placeAlien(x);
    Game.say("Flot! Nu er flaget sat!", readyAgain, "rocket-flag-placed");
    later(() => { if (!Game.isTalking()) readyAgain(); }, 6000);
  }

  // Launch button appears when speech finishes — even if interrupted by tapping the alien
  function readyAgain() {
    later(() => { if (phase === "planet" && q(".rk-go").hidden) showGo(false); }, 1200);
  }

  function sayHi() {
    const a = q(".rk-alien"); a.classList.remove("hi"); void a.offsetWidth; a.classList.add("hi");
    Game.sfx.click(); Game.say("Hej hej! Jeg er et rumvæsen!", readyAgain, "rocket-hi");
  }

  function resize() {
    if (!alive) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = root.clientWidth; H = root.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (["pad", "count", "planet", "flag", "flagwait"].includes(phase)) { rocket.x = W / 2; rocket.y = rest(); }
    rocket.x = clamp(rocket.x, W * .1, W * .9); rocket.tx = clamp(rocket.tx, W * .1, W * .9);
    placeAlien();
  }

  function frame(t) {
    if (!alive) return;
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    update(dt); draw();
    raf = requestAnimationFrame(frame);
  }

  function pointer(e) {
    const x = e.clientX - root.getBoundingClientRect().left;
    if (phase === "fly") rocket.tx = clamp(x, W * .08, W * .92);
    else if (phase === "flag" && e.type === "pointerdown") plantFlag(x);
  }

  // Deep link for testing (Game.deep). Flags planted via deep link are not saved.
  //   "countdown"                              = countdown in progress
  //   "fly-stars|fly-color|fly-astronaut"      = in space with that mission ("fly-meteor" = stars with meteors,
  //                                              "fly-ring" = a rainbow ring spawns immediately); "-9" = 9 caught
  //   "landing-<planet>"                       = landing on planet (moon, mars, jupiter, saturn)
  //   "planet-<planet>"                        = arrived on planet, ready to plant flag
  //   "alien-<planet>"                         = flag planted and alien standing on planet
  // Returns true if the deep link was handled.
  function deepLink(d) {
    let m;
    if (d === "countdown") { phase = "pad"; press(); return true; }
    if ((m = d.match(/^fly-(stars|color|astronaut|meteor|ring)(?:-(\d+))?$/))) {
      trip = Math.max(0, ["stars", "color", "astronaut", "meteor"].indexOf(m[1]));
      cam = H * 1.5; rocket.y = H * .66; startFly();
      if (m[1] === "ring") { ringT = 99; rings.push({ x: rocket.x, y: -40, rx: RH() * .75 }); } // ring straight ahead
      if (m[2]) { count = clamp(+m[2], 0, goal - 1); counter(); }
      return true;
    }
    if ((m = d.match(/^(landing|planet|alien)-(\w+)$/))) {
      const i = PLANETS.findIndex(p => p.k === m[2]);
      if (i < 0) return false;
      deepTest = true;
      if (m[1] === "landing") { loc = i - 1; cam = H * 1.5; rocket.y = H * .66; startFly(); startLand(); return true; }
      loc = i; cam = 0; rocket.y = rest();
      if (m[1] === "planet") { arrive(); return true; }
      phase = "flag"; rocket.flame = 0; plantFlag(W * .25); return true;
    }
    return false;
  }

  Game.register({
    id: "rocket", name: "Raketten", icon: "🚀", color: "#c9b8ff",
    start(r) {
      Game.preload(["rocket-press", "rocket-ready", "rocket-launch", "rocket-catch", "rocket-super", "rocket-hi", "rocket-again",
        "rocket-astronaut", "rocket-thanks", "rocket-all-saved", "rocket-color-done", "rocket-oops", "rocket-whee", "rocket-flag", "rocket-flag-placed",
        ...COLORS.flatMap(f => [`rocket-color-${f.k}`, `color-${f.k}`]),
        ...NUMS.map((_, i) => `num-${i + 1}`), ...PLANETS.map(p => `rocket-arrived-${p.k}`)]);
      alive = true; timers = []; last = 0;
      r.innerHTML = `<div class="rk">
        <canvas aria-hidden="true"></canvas>
        <div class="rk-count" hidden></div>
        <div class="rk-big"></div>
        <button class="rk-alien" hidden aria-label="Rumvæsen">${ALIEN}</button>
        <button class="rk-go" hidden aria-label="Affyr raketten"></button></div>`;
      root = r.querySelector(".rk");
      cv = root.querySelector("canvas"); c = cv.getContext("2d");
      phase = "pad"; loc = -1; trip = 0; count = 0; goal = 10; mission = "stars"; color = COLORS[0];
      cam = 0; clock = 0; oopsT = -99; items = []; parts = []; decor = []; meteors = []; rings = [];
      spawnT = 0; decorT = 2; meteorT = 3; ringT = 4; turbo = 0; shake = 0; finishing = false;
      flags = loadFlags();
      sky = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7 }));
      rocket = { x: 0, y: 0, vy: 0, tx: 0, tilt: 0, flame: 0, wob: 0 };
      resize();
      q(".rk-go").onclick = press;
      q(".rk-alien").onclick = sayHi;
      cv.onpointerdown = pointer; cv.onpointermove = pointer;
      addEventListener("resize", resize);
      raf = requestAnimationFrame(frame);
      deepTest = false;
      if (!deepLink(Game.deep || "")) later(() => showGo(true), 400);
    },
    stop() {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
      removeEventListener("resize", resize);
      try { rumbleSrc && rumbleSrc.stop(); } catch (e) {}
    }
  });
})();
