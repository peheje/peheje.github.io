// Game: Roller Track — a little hedgehog has rolled into a ball and needs to get home to its burrow.
// Each level is one screen with gravity. The child cuts ropes (swipe across) or pulls the hedgehog
// back and releases to launch it. Apples along the way are an optional bonus.
// Levels take place above ground (sunshine) and underground (cozy dim caves with glowing mushrooms).
// No lose state: if the hedgehog falls off or stops, it simply resets to the start,
// and after a couple of tries a helper hand shows what to do.
//
// Structure:
//   games/roller-track-levels.js — level data (window.ROLLER_TRACK_LEVELS). Add new levels there.
//   games/roller-track.js        — engine: physics, rendering, controls, level map.
// The world is always 100 x 160 units (portrait), x right and y down. It scales to the screen;
// on wide screens the landscape extends to the sides.
(function () {
  const VB = 100, VH = 160;           // world size
  const G = 260;                      // gravity (units/s^2)
  const R = 5;                        // hedgehog radius
  const H = 1 / 240;                  // physics timestep
  const K = 6, MAX_PULL = 26;         // launch: speed per pull unit, and max pull distance
  const MAXV = 320;                   // speed cap (prevents tunneling through walls)
  const ROPE_LINKS = 14;              // links in a rope
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const SAVE_KEY = "lk-roller-track";

  /* =====================================================================
     Physics: Verlet particles (hedgehog + rope links), distance constraints, segment collision
     ===================================================================== */
  const P = (x, y, w) => ({ x, y, px: x, py: y, w });
  const seg = (a, b, t, extra) => Object.assign({ ax: a[0], ay: a[1], bx: b[0], by: b[1], t }, extra);

  // Builds a playable world from a level definition. Used by both the game and automated tests.
  function build(def) {
    const w = {
      def, theme: def.theme || "over", statics: [], ropes: [], parts: [], apples: [], ground: [], planks: [], trampolines: [],
      burrow: null, sling: null, status: "play", time: 0, still: 0, collected: 0, events: [],
      ball: Object.assign(P(def.start[0], def.start[1], 1 / 6), { r: R, rot: 0, spin: 0, fixed: false, contact: false }),
    };
    (def.elements || []).forEach(e => {
      const make = ELEMENTS[e.type];
      if (make) make(w, e); else console.warn("Roller Track: unknown element", e.type);
    });
    return w;
  }

  // Element builders. A new element = a new function here (+ optional drawing in drawWorld).
  const ELEMENTS = {
    // Ground/walls: a polyline. fill: "down" (ground below), "up" (ceiling), "none" (thick wall/root).
    ground(w, e) {
      for (let i = 0; i < e.points.length - 1; i++) w.statics.push(seg(e.points[i], e.points[i + 1], e.thick ?? 1, { kind: "ground" }));
      w.ground.push(e);
    },
    plank(w, e) { w.statics.push(seg(e.from, e.to, 1.4, { kind: "plank" })); w.planks.push(e); },
    trampoline(w, e) { w.statics.push(seg(e.from, e.to, 1.4, { kind: "trampoline", bounce: e.bounce ?? 175 })); w.trampolines.push(e); },
    apple(w, e) { w.apples.push({ x: e.x, y: e.y, taken: false }); },
    burrow(w, e) { w.burrow = { x: e.x, y: e.y, r: e.r ?? 8 }; },
    // Sling: a leaf/mushroom cap the hedgehog rests on and can be launched from
    sling(w, e) {
      w.statics.push(seg([e.x - 6, e.y], [e.x + 6, e.y], 1, { kind: "sling" }));
      w.sling = { x: e.x, y: e.y, hx: e.x, hy: e.y - 1 - R };
      const b = w.ball; b.x = b.px = e.x; b.y = b.py = e.y - 1 - R;
    },
    // Rope from an anchor to the hedgehog. slack > 1 gives a looser rope.
    rope(w, e) {
      const b = w.ball, a = P(e.anchor[0], e.anchor[1], 0);
      const pts = [a];
      for (let i = 1; i < ROPE_LINKS; i++) {
        const t = i / ROPE_LINKS;
        pts.push(P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3)); // light rope, heavy hedgehog
      }
      pts.push(b);
      const length = Math.hypot(b.x - a.x, b.y - a.y) * (e.slack ?? 1);
      const links = [];
      for (let i = 0; i < pts.length - 1; i++) links.push({ a: pts[i], b: pts[i + 1], rest: length / ROPE_LINKS, on: true });
      w.ropes.push({ anchor: a, pts, links });
      pts.slice(1, -1).forEach(p => w.parts.push(p));
    },
  };

  const ropeHeld = w => w.ropes.some(r => r.links.every(l => l.on));
  const atSling = w => w.sling && Math.hypot(w.ball.x - w.sling.hx, w.ball.y - w.sling.hy) < 4;
  const speedOf = b => Math.hypot(b.x - b.px, b.y - b.py) / H;

  function collide(w, s) {
    const b = w.ball;
    const ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey || 1e-9;
    const t = Math.max(0, Math.min(1, ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / l2));
    const cx = s.ax + ex * t, cy = s.ay + ey * t;
    let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    const min = b.r + s.t;
    if (d >= min) return;
    if (d < 1e-6) { dx = -ey; dy = ex; d = Math.hypot(dx, dy); }
    const nx = dx / d, ny = dy / d;
    let vx = (b.x - b.px) / H, vy = (b.y - b.py) / H;
    b.x += nx * (min - d); b.y += ny * (min - d);
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      let tx = vx - vn * nx, ty = vy - vn * ny;
      const roll = Math.max(0, 1 - 0.35 * H);          // slight rolling resistance
      tx *= roll; ty *= roll;
      let ny2;
      if (s.kind === "trampoline") { ny2 = Math.max(-vn * 1.05, s.bounce); w.events.push("boing"); }
      else ny2 = -vn < 18 ? 0 : -vn * 0.28;            // small bumps settle
      if (-vn > 70 && s.kind !== "trampoline") w.events.push("bump");
      vx = tx + nx * ny2; vy = ty + ny * ny2;
      b.px = b.x - vx * H; b.py = b.y - vy * H;
    }
    b.contact = true; b.nx = nx; b.ny = ny;
  }

  // One physics step. Pushes sound/game events into w.events.
  function step(w) {
    if (w.status !== "play") return;
    w.time += H;
    const b = w.ball, g = G * H * H;
    // Integrate particles
    for (const p of w.parts) {
      const vx = (p.x - p.px) * .998, vy = (p.y - p.py) * .998;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
    }
    if (!b.fixed) {
      const vx = (b.x - b.px) * .9995, vy = (b.y - b.py) * .9995;
      b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + g;
    }
    // Ropes: links cannot stretch beyond rest length (but may go slack)
    const bw = b.w;
    if (b.fixed) b.w = 0;
    for (let it = 0; it < 12; it++) {
      for (const r of w.ropes) for (const l of r.links) {
        if (!l.on) continue;
        const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, d = Math.hypot(dx, dy) || 1e-9;
        if (d <= l.rest) continue;
        const ws = l.a.w + l.b.w; if (!ws) continue;
        const k = (d - l.rest) / d / ws;
        l.a.x += dx * k * l.a.w; l.a.y += dy * k * l.a.w;
        l.b.x -= dx * k * l.b.w; l.b.y -= dy * k * l.b.w;
      }
    }
    b.w = bw;
    // Collisions with ground, planks, and trampolines
    if (!b.fixed) {
      b.contact = false;
      for (let it = 0; it < 2; it++) for (const s of w.statics) collide(w, s);
      // Speed cap
      const vx = (b.x - b.px) / H, vy = (b.y - b.py) / H, v = Math.hypot(vx, vy);
      if (v > MAXV) { b.px = b.x - vx / v * MAXV * H; b.py = b.y - vy / v * MAXV * H; }
      // Rolling: on ground rotation tracks speed; in air it coasts
      if (b.contact) b.spin = ((b.x - b.px) * -b.ny + (b.y - b.py) * b.nx) / b.r;
      b.rot += b.contact ? b.spin : b.spin * .995;
    }
    // Apples
    for (const a of w.apples) if (!a.taken && Math.hypot(a.x - b.x, a.y - b.y) < b.r + 3.5) {
      a.taken = true; w.collected++; w.events.push("apple");
    }
    // Home?
    if (w.burrow && Math.hypot(w.burrow.x - b.x, w.burrow.y - b.y) < w.burrow.r) { w.status = "home"; w.events.push("home"); return; }
    // Out of bounds?
    if (b.y > VH + 15 || b.x < -18 || b.x > VB + 18 || b.y < -60) { w.status = "oops"; w.events.push("oops"); return; }
    // Stuck somewhere with nothing left happening?
    const stopped = !b.fixed && !ropeHeld(w) && !atSling(w) && speedOf(b) < 6;
    w.still = stopped ? w.still + H : 0;
    if (w.still > 1.8) { w.status = "oops"; w.events.push("oops"); }
  }

  // Cut: a swipe from p to q severs every rope link it crosses
  function crosses(p, q, a, b) {
    const d = (q[0] - p[0]) * (b.y - a.y) - (q[1] - p[1]) * (b.x - a.x);
    if (Math.abs(d) < 1e-9) return false;
    const u = ((a.x - p[0]) * (b.y - a.y) - (a.y - p[1]) * (b.x - a.x)) / d;
    const v = ((a.x - p[0]) * (q[1] - p[1]) - (a.y - p[1]) * (q[0] - p[0])) / d;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1;
  }
  function cut(w, p, q) {
    let severed = null;
    for (const r of w.ropes) for (const l of r.links) if (l.on && crosses(p, q, l.a, l.b)) {
      l.on = false; severed = l;
      r.links[r.links.length - 1].on = false; // the cut tail releases the hedgehog and falls away
    }
    return severed;
  }
  // Launch: pull is the vector from the resting spot to where the hedgehog was dragged
  function launch(w, pull) {
    const b = w.ball, s = w.sling;
    b.fixed = false;
    // Always launch from the resting spot (player can drag "into" the ground while aiming)
    b.x = s.hx; b.y = s.hy;
    b.px = b.x + pull[0] * K * H; b.py = b.y + pull[1] * K * H;
    // In air, spin forward matching ground rolling rate (visual only)
    b.spin = -pull[0] * K * H / R;
  }
  const clampPull = (dx, dy) => { const l = Math.hypot(dx, dy); return l > MAX_PULL ? [dx / l * MAX_PULL, dy / l * MAX_PULL] : [dx, dy]; };

  // Headless simulation using the level's help actions. For automated testing.
  function simulate(def, actions = def.help || [], maxSec = 10) {
    const w = build(def);
    const queue = actions.map((h, i) => Object.assign({ t: h.t ?? (0.4 + i * 0.9) }, h));
    while (w.status === "play" && w.time < maxSec) {
      while (queue.length && w.time >= queue[0].t) {
        const h = queue.shift();
        if (h.type === "cut") cut(w, h.from, h.to);
        if (h.type === "launch") launch(w, clampPull(...h.pull));
      }
      step(w);
    }
    return { result: w.status === "play" ? "timeout" : w.status, apples: w.collected, of: w.apples.length, time: +w.time.toFixed(2) };
  }

  /* =====================================================================
     Synth sounds
     ===================================================================== */
  function noise(dur, freq, type = "bandpass", vol = .25, to = 0) {
    try {
      const a = Game.audio(), t = a.currentTime, n = Math.ceil(a.sampleRate * dur);
      const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = buf; f.type = type; f.frequency.setValueAtTime(freq, t);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur);
    } catch (e) {}
  }
  function toneSlide(f1, f2, dur, type = "sine", vol = .25) {
    try {
      const a = Game.audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
    } catch (e) {}
  }
  const SFX = {
    cut: () => { noise(.09, 4200, "highpass", .3); toneSlide(1400, 700, .08, "triangle", .08); },
    boing: () => toneSlide(160, 520, .32, "sine", .3),
    apple: () => { Game.tone([880, 1175, 1568], .07, "sine"); },
    bump: () => { toneSlide(140, 70, .12, "sine", .25); noise(.06, 300, "bandpass", .12); },
    launch: () => noise(.35, 500, "bandpass", .2, 2400),
    oops: () => toneSlide(500, 220, .35, "triangle", .2),
    home: () => Game.sfx.fanfare(),
  };
  let lastSfx = {};
  function playSfx(k) {
    const now = performance.now();
    if (now - (lastSfx[k] || 0) < 90) return; // avoid overlapping identical sounds
    lastSfx[k] = now; SFX[k] && SFX[k]();
  }

  /* =====================================================================
     Drawing
     Shared visual style: top-left light, soft gradients, warm dark outlines (STROKE),
     and small highlights. New elements should use these helpers for consistency.
     ===================================================================== */
  // Deterministic pseudo-random so stones/roots stay consistent
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  const STROKE = .45, INK = "#4a2f1a", SOFT = "rgba(60,34,14,.6)";
  const fillStroke = (c, fill, stroke = INK, width = STROKE) => {
    c.fillStyle = fill; c.fill();
    if (stroke) { c.lineJoin = "round"; c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  };
  const vGrad = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((f, i) => g.addColorStop(i / (cols.length - 1), f)); return g; };
  // Radial gradient for round objects: bright top-left, darker edge
  const sphereGrad = (c, x, y, r, light, dark) => { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.05); g.addColorStop(0, light); g.addColorStop(1, dark); return g; };
  const glint = (c, x, y, rx, ry, rot = -.6, a = .6) => { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
  const glow = (c, x, y, r, rgb, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  };
  // Walk along a polyline in fixed steps, calling fn(x, y, idx, segIdx)
  function along(p, stepSize, fn) {
    let k = 0, rem = stepSize / 2;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay);
      if (l < .01) continue;
      for (; rem <= l; rem += stepSize) fn(ax + (bx - ax) * rem / l, ay + (by - ay) * rem / l, k++, i);
      rem -= l;
    }
  }

  // Height of nearest ground/plank directly below (x, y) so burrows, mushrooms, leaves, and trampolines sit on slopes.
  function groundBelow(w, x, y) {
    w._gc = w._gc || {};
    const k = x.toFixed(1) + "|" + y.toFixed(1);
    if (k in w._gc) return w._gc[k];
    let best = null;
    for (const st of w.statics) {
      if (st.kind !== "ground" && st.kind !== "plank") continue;
      const x0 = Math.min(st.ax, st.bx), x1 = Math.max(st.ax, st.bx);
      if (x1 - x0 < .5 || x < x0 || x > x1) continue;
      const yy = st.ay + (st.by - st.ay) * (x - st.ax) / (st.bx - st.ax) - st.t;
      if (yy >= y - 2 && (best == null || yy < best)) best = yy;
    }
    return (w._gc[k] = best);
  }
  const onGround = (w, x, y, max = 40) => { const g = groundBelow(w, x, y); return g != null && g - y < max ? g : y + 6; };

  const THEME = {
    over: { sky: ["#5db9ee", "#a9defa", "#e9f7ff"], soil: ["#bd8756", "#8f5e37", "#6c4426"], edge: "#5cb043", edge2: "#9ade74", edgeD: "#3d8a31" },
    under: { sky: ["#3b2a21", "#2a1c14", "#170f0a"], soil: ["#6d4c35", "#4b3220", "#2f1e12"], edge: "#8d6546", edge2: "#b98d66", edgeD: "#3d2717" },
  };
  const WOOD = { light: "#c99a66", mid: "#a47143", dark: "#73492a", end: "#efd09c", ring: "#b98a52" };

  /* ---------- Background (in screen pixels) ---------- */
  function drawCloud(c, x, y, r) {
    const puffs = [[0, 0, 1], [1.05, -.42, 1.25], [2.2, -.1, 1.05], [3.1, .15, .72], [-.85, .22, .68]];
    const path = dy => { c.beginPath(); puffs.forEach(([bx, by, br]) => { c.moveTo(x + (bx + br) * r, y + by * r + dy); c.arc(x + bx * r, y + by * r + dy, br * r, 0, 7); }); };
    c.save(); c.beginPath(); c.rect(x - 2.2 * r, y - 2.4 * r, 7 * r, 3.05 * r); c.clip(); // flat bottom
    c.fillStyle = "#cfe4f3"; path(0); c.fill();
    c.fillStyle = "#ffffff"; path(-.2 * r); c.fill();
    c.restore();
  }
  // Distant rolling hills fading into haze (clearly background, not solid ground)
  function drawHills(c, cw, ch, y0, amp, top, bottom, phase, trees) {
    const yv = x => y0 - amp * (.5 + .5 * Math.sin(x / (ch * .34) + phase)) - amp * .3 * Math.sin(x / (ch * .13) + phase * 2.3);
    c.beginPath(); c.moveTo(-20, ch);
    for (let x = -20; x <= cw + 20; x += 16) c.lineTo(x, yv(x));
    c.lineTo(cw + 20, ch); c.closePath();
    c.fillStyle = vGrad(c, y0 - amp * 1.3, y0 + ch * .22, top, bottom); c.fill();
    if (trees) {
      c.fillStyle = top;
      for (let x = 30 + hash(phase) * 60, k = 0; x < cw; x += 70 + hash(k + phase) * 150, k++) {
        const y = yv(x), h = ch * (.022 + hash(k + 9) * .02);
        [[0, -1.1, .8], [-.6, -.5, .6], [.6, -.5, .6]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(x + dx * h, y + dy * h, r * h, 0, 7); c.fill(); });
      }
    }
  }
  function drawBackground(c, v, cw, ch, t) {
    const th = THEME[v.theme], still = RM.matches;
    c.fillStyle = vGrad(c, 0, ch, ...th.sky); c.fillRect(0, 0, cw, ch);
    if (v.theme === "over") {
      drawHills(c, cw, ch, ch * .6, ch * .085, "#8fc9ea", "#e3f4fd", 1.3, false);
      c.globalAlpha = .95;
      [[.1, .1, 1], [.5, .22, .7], [.82, .06, .85], [.3, .36, .55]].forEach(([x, y, k], i) => {
        const r = 24 * k * Math.max(1, cw / 900);
        drawCloud(c, ((x * cw + (still ? 0 : t * (7 + i * 3.5))) % (cw + 260)) - 130, y * ch, r);
      });
      c.globalAlpha = 1;
      drawHills(c, cw, ch, ch * .7, ch * .06, "#9fd9b6", "#e6f6ee", 4.1, true);
      // Floating pollen specks
      c.fillStyle = "rgba(255,255,255,.75)";
      for (let i = 0; i < 9; i++) {
        const x = (hash(i + 3) * cw + (still ? 0 : t * (9 + hash(i) * 8))) % cw, y = ch * (.15 + .6 * hash(i + 40)) + (still ? 0 : Math.sin(t * .7 + i * 2) * 14);
        c.beginPath(); c.arc(x, y, 1.2 + hash(i + 70) * 1.3, 0, 7); c.fill();
      }
    } else {
      // Cavern wall texture
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? "rgba(255,214,170,.035)" : "rgba(0,0,0,.16)";
        c.beginPath(); c.ellipse(hash(i + 2) * cw, hash(i + 31) * ch, (.08 + hash(i + 5) * .14) * ch + 30, (.05 + hash(i + 8) * .08) * ch + 20, hash(i) - .5, 0, 7); c.fill();
      }
      // Distant stalactites / stalagmites
      c.fillStyle = "rgba(0,0,0,.2)";
      for (let x = hash(7) * 60, k = 0; x < cw; x += 50 + hash(k + 12) * 110, k++) {
        const b = 14 + hash(k + 3) * 22, h = ch * (.06 + hash(k + 21) * .16), up = k % 3 === 1;
        c.beginPath();
        if (up) { c.moveTo(x - b, ch); c.quadraticCurveTo(x - b * .2, ch - h * .5, x, ch - h); c.quadraticCurveTo(x + b * .2, ch - h * .5, x + b, ch); }
        else { c.moveTo(x - b, 0); c.quadraticCurveTo(x - b * .2, h * .5, x, h); c.quadraticCurveTo(x + b * .2, h * .5, x + b, 0); }
        c.fill();
      }
      // Faint warm central glow
      const gl = c.createRadialGradient(cw / 2, ch * .45, 10, cw / 2, ch * .45, Math.max(cw, ch) * .7);
      gl.addColorStop(0, "rgba(255,190,120,.13)"); gl.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gl; c.fillRect(0, 0, cw, ch);
    }
  }

  /* ---------- Ground, walls, and planks (static; cached once per level to an offscreen layer) ---------- */
  // Tree trunk in local coords: x=0..l, half-thickness h. freeEnds = [leftFree, rightFree]
  function drawLog(c, l, h, freeEnds, light) {
    const pal = light ? ["#dcb283", "#bd8d5d", "#8d6540"] : [WOOD.light, WOOD.mid, WOOD.dark];
    c.beginPath(); c.roundRect(-h * .3, -h, l + h * .6, h * 2, h * .35);
    fillStroke(c, vGrad(c, -h, h, ...pal));
    c.strokeStyle = "rgba(58,32,14,.5)"; c.lineWidth = .32; c.lineCap = "round";
    for (let x = 2 + h, k = 0; x < l - 2; x += 5 + hash(k + 2) * 4, k++) { // bark
      const y = (hash(k + 11) - .5) * h * 1.3, ll = 1.6 + hash(k + 5) * 3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(Math.min(l - 1, x + ll), y + .12); c.stroke();
    }
    c.strokeStyle = "rgba(255,236,200,.35)"; c.lineWidth = .4;
    c.beginPath(); c.moveTo(h * .4, -h * .62); c.lineTo(l - h * .4, -h * .62); c.stroke();
    freeEnds.forEach((isFree, k) => {
      if (!isFree) return;
      const x = k ? l + h * .3 : -h * .3;
      c.beginPath(); c.ellipse(x, 0, h * .42, h * .98, 0, 0, 7); fillStroke(c, WOOD.end, INK, .35);
      c.strokeStyle = WOOD.ring; c.lineWidth = .28;
      [.62, .3].forEach(f => { c.beginPath(); c.ellipse(x, 0, h * .42 * f, h * .98 * f, 0, 0, 7); c.stroke(); });
    });
  }

  // Ground with grass edge (over) or rock edge (under). Extends to screen edges if touching x<=0 or x>=100.
  function drawGround(c, v, e, bounds) {
    if (e.hidden) return;
    const th = THEME[v.theme], over = v.theme === "over", p = e.points.slice(), thick = e.thick ?? 1;
    if (e.fill !== "none") {
      if (p[0][0] <= 0) p.unshift([bounds.l - 5, p[0][1]]);
      if (p[p.length - 1][0] >= VB) p.push([bounds.r + 5, p[p.length - 1][1]]);
    }
    c.lineJoin = c.lineCap = "round";
    const trace = (dy = 0) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1] + dy) : c.moveTo(q[0], q[1] + dy)); };
    const steep = i => Math.abs(p[i + 1][0] - p[i][0]) < Math.abs(p[i + 1][1] - p[i][1]) * .8;
    if (e.fill === "down" || e.fill === "up") {
      const down = e.fill === "down", r = down ? 1 : -1, edge = down ? bounds.b + 5 : bounds.t - 5;
      const ys = p.map(q => q[1]), y0 = down ? Math.min(...ys) : Math.max(...ys);
      c.beginPath(); c.moveTo(p[0][0], edge);
      p.forEach(q => c.lineTo(q[0], q[1]));
      c.lineTo(p[p.length - 1][0], edge); c.closePath();
      c.fillStyle = vGrad(c, y0, y0 + r * 75, ...th.soil); c.fill();
      c.save(); c.clip();
      // Darker topsoil layer and faint strata below
      c.strokeStyle = over ? "rgba(84,48,20,.3)" : "rgba(0,0,0,.28)"; c.lineWidth = 8; trace(r * 4.5); c.stroke();
      c.strokeStyle = over ? "rgba(70,38,14,.13)" : "rgba(0,0,0,.16)"; c.lineWidth = .9;
      trace(r * 19); c.stroke(); trace(r * 36); c.stroke();
      // Stones in the soil
      along(p, 6.5, (x, y, k) => {
        if (x < bounds.l - 3 || x > bounds.r + 3 || hash(k * 3 + 1) < .25) return;
        const d = 9 + hash(k * 5 + 2) * 30, rx = .9 + hash(k + 17) * 1.5, ry = rx * (.55 + hash(k + 4) * .25), sx = x + (hash(k + 9) - .5) * 5, sy = y + r * d;
        c.fillStyle = over ? "rgba(92,56,28,.6)" : "rgba(22,12,6,.55)";
        c.beginPath(); c.ellipse(sx, sy, rx, ry, hash(k) - .5, 0, 7); c.fill();
        c.fillStyle = over ? "rgba(255,226,180,.3)" : "rgba(255,214,170,.14)";
        c.beginPath(); c.ellipse(sx - rx * .25, sy - ry * .35, rx * .5, ry * .35, -.3, 0, 7); c.fill();
      });
      c.restore();
      // Surface edge: dark underside, main color, and bright highlight on top
      const b = thick * 2 + 1.2;
      c.strokeStyle = th.edgeD; c.lineWidth = b; trace(); c.stroke();
      c.strokeStyle = th.edge; c.lineWidth = b - .8; trace(-r * .28); c.stroke();
      c.strokeStyle = th.edge2; c.lineWidth = .8; trace(-r * thick * .95); c.stroke();
      if (over && down) {
        // Grass tufts
        const cols = [th.edgeD, th.edge, th.edge2];
        c.lineWidth = .55;
        along(p, 3.1, (x, y, k, i) => {
          if (x < bounds.l - 2 || x > bounds.r + 2 || hash(k + 3) < .22 || steep(i)) return;
          for (let j = 0; j < 3; j++) {
            const h = 1.1 + hash(k * 3 + j) * 1.9, lean = (hash(k * 7 + j) - .5) * 1.6, bx = x + (j - 1) * .55;
            c.strokeStyle = cols[(k + j) % 3];
            c.beginPath(); c.moveTo(bx, y - thick * .5); c.quadraticCurveTo(bx + lean * .2, y - thick - h * .5, bx + (j - 1) * .5 + lean, y - thick - .5 - h); c.stroke();
          }
        });
      } else if (!over && down) {
        // Pebbles on cave floor
        along(p, 8.3, (x, y, k, i) => {
          if (x < bounds.l - 2 || x > bounds.r + 2 || hash(k + 13) < .45 || steep(i)) return;
          const rx = .8 + hash(k + 2) * .9;
          c.beginPath(); c.ellipse(x + (hash(k) - .5) * 3, y - thick - .25, rx, rx * .62, 0, 0, 7);
          fillStroke(c, hash(k + 8) < .5 ? "#9a8068" : "#7f6852", SOFT, .28);
        });
      }
    } else if (p.length === 2 && p[0][0] === p[1][0] && (p[0][0] <= 0 || p[0][0] >= VB)) {
      drawEdgePost(c, v, e, p);
    } else {
      const distToSeg = (q, st) => {
        const ex = st.bx - st.ax, ey = st.by - st.ay, l2 = ex * ex + ey * ey || 1e-9;
        const t = Math.max(0, Math.min(1, ((q[0] - st.ax) * ex + (q[1] - st.ay) * ey) / l2));
        return Math.hypot(q[0] - st.ax - ex * t, q[1] - st.ay - ey * t);
      };
      // An end is free if it doesn't touch another ground segment
      const free = p.length === 2 ? p.map(q => !v.statics.some(st => !(st.ax === p[0][0] && st.ay === p[0][1] && st.bx === p[1][0] && st.by === p[1][1]) && distToSeg(q, st) < thick + st.t + .8)) : [false, false];
      if (free[0] || free[1]) {
        const [[ax, ay], [bx, by]] = p;
        c.save(); c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax));
        drawLog(c, Math.hypot(bx - ax, by - ay), thick, free, !over);
        c.restore();
      } else {
        c.strokeStyle = INK; c.lineWidth = thick * 2; trace(); c.stroke();
        c.strokeStyle = over ? WOOD.mid : "#8d6540"; c.lineWidth = Math.max(.6, thick * 2 - .9); c.stroke();
        c.strokeStyle = "rgba(255,236,200,.3)"; c.lineWidth = Math.max(.3, thick * .4); c.stroke();
      }
    }
  }

  // Vertical wall at level edge: a thick wooden post so the child sees what the hedgehog bounces off.
  function drawEdgePost(c, v, e, p) {
    const thick = e.thick ?? 1, x0 = p[0][0], dir = x0 <= 0 ? -1 : 1;
    const inner = x0 - dir * thick, W = 4.6, mid = inner + dir * W / 2;
    const top = Math.min(p[0][1], p[1][1]), bottom = Math.max(p[0][1], p[1][1]);
    c.save(); c.translate(mid, bottom + 1); c.rotate(-Math.PI / 2);
    drawLog(c, bottom - top + 1, W / 2, [false, true], v.theme === "under");
    c.restore();
  }

  // Underground: roots hanging from the cavern ceiling (fill "up") across the screen
  function drawRoots(c, v, e, bounds) {
    const p = e.points.slice();
    if (p[0][0] <= 0) p.unshift([bounds.l - 5, p[0][1]]);
    if (p[p.length - 1][0] >= VB) p.push([bounds.r + 5, p[p.length - 1][1]]);
    c.lineCap = "round"; c.lineJoin = "round";
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      if (Math.abs(bx - ax) < 1) continue;
      const from = Math.min(ax, bx), to = Math.max(ax, bx);
      for (let k = Math.ceil(from / 7); k * 7 <= to; k++) {
        const h = hash(k + 31), x = k * 7 + (h - .5) * 3;
        if (x < from || x > to || h < .18) continue;
        const y = ay + (by - ay) * (x - ax) / (bx - ax) + .6;
        const l = 5 + hash(k + 57) * 12, b = (hash(k + 83) - .5) * 5, thick = .8 + hash(k + 11) * .9;
        const root = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + b, y + l * .55, x + b * .3, y + l); };
        const branch = l > 10 ? () => { const sy = y + l * .45, sx = x + b * .45; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 2.2, sy + 1, sx + 2.6, sy + 3.4); } : null;
        c.strokeStyle = "#2c1a0e"; c.lineWidth = thick + .5; root(); c.stroke();
        if (branch) { c.lineWidth = thick * .6 + .45; branch(); c.stroke(); }
        c.strokeStyle = "#7d5534"; c.lineWidth = thick; root(); c.stroke();
        if (branch) { c.lineWidth = thick * .6; branch(); c.stroke(); }
        c.strokeStyle = "rgba(255,226,180,.22)"; c.lineWidth = thick * .3; root(); c.stroke();
      }
    }
  }

  function drawPlank(c, v, e) {
    const [ax, ay] = e.from, [bx, by] = e.to, l = Math.hypot(bx - ax, by - ay), h = 1.8, light = v.theme === "under";
    c.save(); c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax)); c.lineCap = "round";
    c.beginPath(); c.roundRect(-1, -h, l + 2, h * 2, .8);
    fillStroke(c, vGrad(c, -h, h, light ? "#e0b88a" : "#d9a871", light ? "#bd8d5d" : "#b27c49", light ? "#94683f" : "#8a5c33"));
    // Wood grain, top sheen, and nails at both ends
    c.strokeStyle = "rgba(74,44,20,.38)"; c.lineWidth = .28;
    for (let x = 1.5, k = 0; x < l - 3; x += 6 + hash(k + 4) * 5, k++) {
      const y = (hash(k + 21) - .5) * 1.9, ll = Math.min(l - x - .5, 3 + hash(k + 7) * 5);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + ll / 2, y + .35, x + ll, y); c.stroke();
    }
    c.strokeStyle = "rgba(255,240,210,.5)"; c.lineWidth = .45;
    c.beginPath(); c.moveTo(-.2, -h + .75); c.lineTo(l + .2, -h + .75); c.stroke();
    [.6, l - .6].forEach(x => {
      c.fillStyle = "#5a4636"; c.beginPath(); c.arc(x, 0, .55, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(x - .15, -.15, .2, 0, 7); c.fill();
    });
    c.restore();
  }

  /* ---------- Level objects ---------- */
  function drawTrampoline(c, v, e, t) {
    const [ax, ay] = e.from, [bx, by] = e.to, mx = (ax + bx) / 2, my = (ay + by) / 2;
    const ang = Math.atan2(by - ay, bx - ax), l = Math.hypot(bx - ax, by - ay);
    const bump = e._pulse ? Math.max(0, 1 - (t - e._pulse) * 4) : 0;
    c.lineCap = c.lineJoin = "round";
    if (v.theme === "over") {
      // Two wooden legs down to the ground
      [[ax + (bx - ax) * .14, ay + (by - ay) * .14], [ax + (bx - ax) * .86, ay + (by - ay) * .86]].forEach(([x, y]) => {
        c.beginPath(); c.roundRect(x - .9, y, 1.8, onGround(v, x, y) + 2 - y, .4); fillStroke(c, vGrad(c, y, y + 14, WOOD.mid, WOOD.dark));
      });
      c.save(); c.translate(mx, my); c.rotate(ang);
      // Springs under the mat
      c.strokeStyle = "#8d8f96"; c.lineWidth = .4;
      [-.3, 0, .3].forEach(f => { c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(f * l + (k % 2 ? .7 : -.7), 1.2 + bump + k * .35); c.stroke(); });
      // Red mat with white stripes
      const pad = () => { c.beginPath(); c.roundRect(-l / 2 - .6, -1.6 + bump, l + 1.2, 3.2, 1.6); };
      pad(); c.fillStyle = vGrad(c, -1.6 + bump, 1.6 + bump, "#ff8a7a", "#f2545b", "#cf3a48"); c.fill();
      c.save(); pad(); c.clip();
      c.fillStyle = "rgba(255,255,255,.92)";
      for (let i = 0; i < 4; i++) { const x = -l / 2 + (i * 2 + .55) * l / 8; c.beginPath(); c.moveTo(x, -2 + bump); c.lineTo(x + l / 8, -2 + bump); c.lineTo(x + l / 8 - .9, 2 + bump); c.lineTo(x - .9, 2 + bump); c.fill(); }
      c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-l / 2, -1.6 + bump, l, .8);
      c.restore();
      pad(); c.strokeStyle = "#8f2433"; c.lineWidth = STROKE; c.stroke();
      c.restore();
    } else {
      // Big glowing mushroom cap on a stalk
      glow(c, mx, my - 1, l * .75, "200,130,255", .28);
      c.beginPath(); c.roundRect(mx - 1.7, my, 3.4, onGround(v, mx, my) + 2 - my, 1.2);
      fillStroke(c, vGrad(c, my, my + 12, "#f6ead8", "#cdb89c"), "#6e5a44");
      c.save(); c.translate(mx, my); c.rotate(ang);
      c.beginPath(); c.ellipse(0, 1 + bump, l / 2 + 1, 5 - bump, 0, Math.PI, 0); c.closePath();
      fillStroke(c, vGrad(c, -4, 1.5, "#e3a6ff", "#a561e0", "#7a3fba"), "#4a2378");
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = .5;
      c.beginPath(); c.ellipse(0, 1 + bump, l / 2 - .4, 4.2 - bump, 0, Math.PI * 1.12, Math.PI * 1.45); c.stroke();
      [[-.27, -2.3, 1], [.08, -3.3, 1.15], [.32, -1.7, .8], [-.08, -1.2, .6]].forEach(([x, y, r]) => { c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.ellipse(x * l, y + bump, r, r * .75, 0, 0, 7); c.fill(); });
      c.restore();
    }
  }

  function drawBurrow(c, v, h, t) {
    const isHome = v.status === "home";
    c.lineCap = c.lineJoin = "round";
    if (v.theme === "over") {
      // Grassy earthen mound with a wooden-framed entrance
      const th = THEME.over, cx = h.x, cy = h.y + 4, rx = h.r + 6, ry = h.r + 3, ix = h.r - 1, iy = h.r - 2;
      const bottom = Math.max(onGround(v, cx - rx, h.y), onGround(v, cx, h.y), onGround(v, cx + rx, h.y)) + 4;
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); c.lineTo(cx + rx, bottom); c.lineTo(cx - rx, bottom); c.closePath();
      fillStroke(c, sphereGrad(c, cx, cy - ry * .2, rx * 1.25, "#c8925f", "#7d4f2c"));
      // Grass across the mound top
      const arc = (d, a0 = 1.14, a1 = 1.86) => { c.beginPath(); c.ellipse(cx, cy, rx - d, ry - d, 0, Math.PI * a0, Math.PI * a1); };
      c.strokeStyle = th.edgeD; c.lineWidth = 2.6; arc(.3); c.stroke();
      c.strokeStyle = th.edge; c.lineWidth = 1.8; arc(.1); c.stroke();
      c.strokeStyle = th.edge2; c.lineWidth = .6; arc(-.45, 1.2, 1.8); c.stroke();
      c.lineWidth = .55;
      for (let i = -5; i <= 5; i++) {
        const a = -Math.PI / 2 + i * .2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, hh = 1.6 + hash(i + 20) * 1.8;
        c.strokeStyle = [th.edgeD, th.edge, th.edge2][(i + 6) % 3];
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + i * .08, y - hh * .6, x + i * .22, y - hh); c.stroke();
      }
      // Entrance: dark, or warmly lit once home
      const inside = c.createRadialGradient(cx, cy + 1, .5, cx, cy, ix * 1.3);
      if (isHome) { inside.addColorStop(0, "#fff6da"); inside.addColorStop(1, "#f0b25c"); } else { inside.addColorStop(0, "#150b05"); inside.addColorStop(1, "#3d2515"); }
      c.beginPath(); c.ellipse(cx, cy, ix, iy, 0, Math.PI, 0); c.lineTo(cx + ix, bottom); c.lineTo(cx - ix, bottom); c.closePath();
      c.fillStyle = inside; c.fill();
      const frame = () => { c.beginPath(); c.moveTo(cx - ix, bottom); c.lineTo(cx - ix, cy); c.ellipse(cx, cy, ix, iy, 0, Math.PI, 0); c.lineTo(cx + ix, bottom); };
      frame(); c.strokeStyle = INK; c.lineWidth = 1.9; c.stroke();
      frame(); c.strokeStyle = WOOD.light; c.lineWidth = 1.05; c.stroke();
      frame(); c.strokeStyle = "rgba(255,240,210,.45)"; c.lineWidth = .3; c.stroke();
      if (isHome) glow(c, cx, cy, rx * 1.3, "255,214,130", .3);
    } else {
      // Round wooden hobbit door in a stone ring with a lit window and doorknob
      const gl = .75 + (RM.matches ? 0 : Math.sin(t * 2) * .1), r = h.r;
      glow(c, h.x, h.y, r + 15, "255,200,120", .38 * gl);
      const bottom = onGround(v, h.x, h.y) + 3;
      c.fillStyle = "#3d2717"; c.fillRect(h.x - r - 1.5, h.y, 2 * r + 3, bottom - h.y);
      // Stone ring
      c.beginPath(); c.arc(h.x, h.y, r + 2.5, 0, 7); fillStroke(c, "#4a3b32", "#1e120a");
      for (let i = 0; i < 14; i++) {
        const a0 = i / 14 * Math.PI * 2 + .03, a1 = a0 + Math.PI * 2 / 14 - .07;
        c.fillStyle = ["#a59383", "#8c7b6c", "#b3a292"][i % 3];
        c.beginPath(); c.arc(h.x, h.y, r + 2.15, a0, a1); c.arc(h.x, h.y, r + .4, a1, a0, true); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,.16)";
        c.beginPath(); c.arc(h.x, h.y, r + 2.1, a0 + .05, a1 - .12); c.arc(h.x, h.y, r + 1.5, a1 - .12, a0 + .05, true); c.closePath(); c.fill();
      }
      if (isHome) {
        const inside = c.createRadialGradient(h.x, h.y + 1, 1, h.x, h.y, r);
        inside.addColorStop(0, "#fff6da"); inside.addColorStop(1, "#f0b25c");
        c.fillStyle = inside; c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.fill();
        c.beginPath(); c.ellipse(h.x - r * .92, h.y, r * .28, r * .98, 0, 0, 7); fillStroke(c, vGrad(c, h.y - r, h.y + r, "#c98a50", "#8f5428"), INK, .4);
      } else {
        c.save(); c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.clip();
        c.fillStyle = vGrad(c, h.y - r, h.y + r, "#d39558", "#b0733c", "#86501f"); c.fillRect(h.x - r, h.y - r, 2 * r, 2 * r);
        c.strokeStyle = "rgba(74,40,14,.7)"; c.lineWidth = .35;
        for (let k = -2; k <= 2; k++) { const x = h.x + k * r * .38; c.beginPath(); c.moveTo(x, h.y - r); c.lineTo(x, h.y + r); c.stroke(); }
        c.strokeStyle = "#4b3a30"; c.lineWidth = .7;
        [-.55, .55].forEach(f => { c.beginPath(); c.moveTo(h.x - r, h.y + r * f); c.lineTo(h.x - r * .1, h.y + r * f); c.stroke(); });
        c.restore();
        c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.strokeStyle = INK; c.lineWidth = .4; c.stroke();
        const wy = h.y - r * .42, wr = r * .27;
        c.beginPath(); c.arc(h.x, wy, wr, 0, 7); fillStroke(c, `rgba(255,220,150,${gl})`, "#4a2a12", .6);
        c.strokeStyle = "#4a2a12"; c.lineWidth = .4;
        c.beginPath(); c.moveTo(h.x - wr, wy); c.lineTo(h.x + wr, wy); c.moveTo(h.x, wy - wr); c.lineTo(h.x, wy + wr); c.stroke();
        c.beginPath(); c.arc(h.x + r * .58, h.y + r * .12, r * .1 + .35, 0, 7); fillStroke(c, sphereGrad(c, h.x + r * .58, h.y + r * .12, r * .1 + .35, "#fff0a0", "#e0a520"), "#7a5510", .3);
      }
    }
  }

  // Apple silhouette around (0, 0); r is roughly half-width
  function applePath(c, r) {
    c.beginPath(); c.moveTo(0, -r * .62);
    c.bezierCurveTo(r * .75, -r * 1.3, r * 1.75, -r * .35, r * 1.08, r * .7);
    c.bezierCurveTo(r * .7, r * 1.3, r * .25, r * 1.08, 0, r * .92);
    c.bezierCurveTo(-r * .25, r * 1.08, -r * .7, r * 1.3, -r * 1.08, r * .7);
    c.bezierCurveTo(-r * 1.75, -r * .35, -r * .75, -r * 1.3, 0, -r * .62);
    c.closePath();
  }
  function drawApple(c, a, t, i) {
    if (a.taken) return;
    const y = a.y + (RM.matches ? 0 : Math.sin(t * 2.4 + i) * .8), r = 2.75;
    c.save(); c.translate(a.x, y + .3); c.lineCap = c.lineJoin = "round";
    if (!a.icon) glow(c, 0, 0, 7.5, "255,244,200", .32);
    applePath(c, r); fillStroke(c, sphereGrad(c, 0, 0, r * 1.5, "#ff8a6e", "#cf2a30"), "#7d1620");
    c.fillStyle = "rgba(120,10,25,.25)"; c.beginPath(); c.ellipse(0, -r * .62, r * .42, r * .16, 0, 0, 7); c.fill();
    glint(c, -r * .55, -r * .3, r * .26, r * .45, .5, .7);
    c.strokeStyle = "#5a3418"; c.lineWidth = .65; c.beginPath(); c.moveTo(0, -r * .6); c.quadraticCurveTo(.1, -r * 1.1, .7, -r * 1.42); c.stroke();
    c.beginPath(); c.moveTo(.3, -r * 1.05); c.quadraticCurveTo(1.4, -r * 1.9, 3.3, -r * 1.35); c.quadraticCurveTo(1.9, -r * .85, .3, -r * 1.05);
    fillStroke(c, vGrad(c, -r * 1.8, -r * .9, "#9ade74", "#4f9e3c"), "#2f6b2c", .35);
    if (!RM.matches) {
      const b = Math.max(0, Math.sin(t * 1.7 + i * 2.1) - .86) / .14;
      if (b > 0) { c.fillStyle = `rgba(255,255,255,${b})`; c.beginPath(); for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2; c.lineTo(2.3 + Math.cos(an) * 1.5 * b, -2.2 + Math.sin(an) * 1.5 * b); c.lineTo(2.3 + Math.cos(an + .785) * .35, -2.2 + Math.sin(an + .785) * .35); } c.fill(); }
    }
    c.restore();
  }

  // Does the rope hang from a ceiling hook, or from a floating balloon?
  function isBalloonRope(v, r) {
    if (r.balloon == null) {
      const a = r.anchor;
      r.balloon = !v.statics.some(st => {
        if (st.kind !== "ground" || Math.min(st.ax, st.bx) > a.x + 2 || Math.max(st.ax, st.bx) < a.x - 2) return false;
        const yy = Math.abs(st.bx - st.ax) < .5 ? Math.min(st.ay, st.by) : st.ay + (st.by - st.ay) * (a.x - st.ax) / (st.bx - st.ax);
        return yy <= a.y + 1 && yy >= a.y - 4;
      });
    }
    return r.balloon;
  }
  const BALLOON_COLS = [["#ff8a94", "#e8384f", "#8f1830"], ["#ffe07a", "#f2a81e", "#96600a"], ["#96d4ff", "#3b8fe0", "#1c4f8f"]];
  // Once cut, the balloon floats up and carries the remaining rope stub with it
  function floatBalloons(v, dt, t) {
    v.ropes.forEach(r => {
      if (!isBalloonRope(v, r) || r.links.every(l => l.on) || r.anchor.y < bounds.t - 40) return;
      const dx = RM.matches ? 0 : Math.sin(t * 1.3 + r.anchor.x) * 4 * dt, dy = -24 * dt;
      const move = [r.anchor];
      for (const l of r.links) { if (!l.on) break; move.push(l.b); }
      move.forEach(p => { p.x += dx; p.y += dy; p.px += dx; p.py += dy; });
    });
  }
  function drawBalloon(c, v, r, i, t) {
    const a = r.anchor, [light, col, dark] = BALLOON_COLS[i % BALLOON_COLS.length];
    const sway = RM.matches ? 0 : Math.sin(t * 1.4 + i * 2) * .07;
    c.save(); c.translate(a.x, a.y); c.rotate(sway);
    c.strokeStyle = "rgba(90,60,40,.85)"; c.lineWidth = .35;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.8, -1, 0, -2.2); c.stroke();
    c.beginPath(); c.moveTo(0, -2.5); c.lineTo(1, -1.4); c.lineTo(-1, -1.4); c.closePath(); fillStroke(c, col, dark, .35);
    c.beginPath(); c.moveTo(0, -2.3);
    c.bezierCurveTo(-5.6, -5.2, -4.9, -12, 0, -12); c.bezierCurveTo(4.9, -12, 5.6, -5.2, 0, -2.3); c.closePath();
    fillStroke(c, sphereGrad(c, 0, -7.4, 5.4, light, col), dark);
    glint(c, -1.7, -9.2, .9, 1.7, .45, .75);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = .4; c.beginPath(); c.arc(0, -7.4, 3.6, .6, 1.4); c.stroke();
    c.restore();
  }

  function drawRope(c, r, v, i, t) {
    c.lineCap = c.lineJoin = "round";
    if (isBalloonRope(v, r)) drawBalloon(c, v, r, i, t);
    else {
      // Ceiling hook: small iron ring on a wooden block
      const a = r.anchor;
      c.beginPath(); c.roundRect(a.x - 2.2, a.y - 1.6, 4.4, 2.2, .6); fillStroke(c, vGrad(c, a.y - 1.6, a.y + .6, "#c99a66", "#8d6540"), "#1e120a", .4);
      c.beginPath(); c.arc(a.x, a.y + 1, 1.1, 0, 7); c.strokeStyle = "#1e120a"; c.lineWidth = 1; c.stroke();
      c.strokeStyle = "#b9bcc4"; c.lineWidth = .5; c.stroke();
    }
    // Draw connected rope runs: dark border, light cord, and twist dashes
    const runs = []; let cur = null;
    r.links.forEach(l => { if (l.on) { if (!cur) { cur = [l.a]; runs.push(cur); } cur.push(l.b); } else cur = null; });
    runs.forEach(s => {
      c.beginPath(); s.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
      c.strokeStyle = "#5e3d1f"; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = "#e8c690"; c.lineWidth = .95; c.stroke();
      c.strokeStyle = "#b98a55"; c.lineWidth = .95; c.lineCap = "butt"; c.setLineDash([.45, 1.25]); c.stroke(); c.setLineDash([]); c.lineCap = "round";
    });
  }

  function drawSling(c, v, s) {
    const foot = onGround(v, s.x, s.y + 1) + 3;
    c.lineCap = c.lineJoin = "round";
    if (v.theme === "over") {
      // Large leaf on a stem
      const stem = () => { c.beginPath(); c.moveTo(s.x, s.y + 1); c.quadraticCurveTo(s.x - 3, (s.y + foot) / 2, s.x + 1, foot); };
      stem(); c.strokeStyle = "#255c26"; c.lineWidth = 2; c.stroke();
      stem(); c.strokeStyle = "#4f9e3c"; c.lineWidth = 1.2; c.stroke();
      c.save(); c.translate(s.x - 2.4, (s.y + foot) / 2 + 1); c.rotate(-.6);
      c.beginPath(); c.moveTo(-2.8, 0); c.quadraticCurveTo(0, -1.5, 2.8, 0); c.quadraticCurveTo(0, 1.5, -2.8, 0); fillStroke(c, "#7ccb5a", "#255c26", .35);
      c.restore();
      c.save(); c.translate(s.x, s.y + .5);
      c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-5, -2.2, 5, -2.2, 9, -.2); c.bezierCurveTo(5, 3.6, -5, 3.6, -9, 0); c.closePath();
      fillStroke(c, vGrad(c, -1.6, 2.8, "#93da6c", "#5cb043", "#3d8a31"), "#255c26");
      c.strokeStyle = "rgba(37,92,38,.7)"; c.lineWidth = .4;
      c.beginPath(); c.moveTo(-8.2, .1); c.quadraticCurveTo(0, .9, 8.2, 0); c.stroke();
      c.lineWidth = .28;
      [-5, -2, 1, 4].forEach(x => { c.beginPath(); c.moveTo(x, .5); c.lineTo(x + 1.5, -.9); c.moveTo(x, .5); c.lineTo(x + 1.5, 1.9); c.stroke(); });
      c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = .4; c.beginPath(); c.moveTo(-6, -.8); c.quadraticCurveTo(-1, -1.5, 4, -1.2); c.stroke();
      c.restore();
    } else {
      // Orange mushroom cap on a stalk
      glow(c, s.x, s.y, 13, "255,180,90", .25);
      c.beginPath(); c.roundRect(s.x - 1.9, s.y, 3.8, foot - s.y, 1.4); fillStroke(c, vGrad(c, s.y, s.y + 12, "#f6ead8", "#cdb89c"), "#6e5a44");
      c.beginPath(); c.ellipse(s.x, s.y + 1, 8.4, 3.1, 0, Math.PI, 0); c.closePath();
      fillStroke(c, vGrad(c, s.y - 2.2, s.y + 1, "#ffd27a", "#ff9f3c", "#e07a1e"), "#8a4208");
      [[-4.4, -.3, .9], [-1, -1.2, 1.1], [3, -.7, .9], [5.8, .1, .6]].forEach(([x, y, r]) => { c.fillStyle = "rgba(255,250,235,.85)"; c.beginPath(); c.ellipse(s.x + x, s.y + y, r, r * .6, 0, 0, 7); c.fill(); });
    }
  }

  // Ring of quills: n quills starting at angle a0 with step da; from inner ellipse (rx, ry) to outer (RX, RY)
  function quills(c, n, a0, da, rx, ry, RX, RY, col, skip) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = a0 + i * da;
      if (skip && skip(a)) continue;
      c.moveTo(Math.cos(a - da * .52) * rx, Math.sin(a - da * .52) * ry);
      c.lineTo(Math.cos(a) * RX, Math.sin(a) * RY);
      c.lineTo(Math.cos(a + da * .52) * rx, Math.sin(a + da * .52) * ry);
    }
    c.fill();
  }
  // Face details shared between rolled-up and happy unrolled hedgehog
  function hedgehogFace(c, x, y, k, happy) {
    // Ear
    c.beginPath(); c.arc(x - 1.9 * k, y - 2.5 * k, .95 * k, 0, 7); fillStroke(c, "#b57d4b", INK, .3);
    c.fillStyle = "#f2a9a0"; c.beginPath(); c.arc(x - 1.85 * k, y - 2.45 * k, .45 * k, 0, 7); c.fill();
    // Cheek, eye, nose, and smile
    c.fillStyle = "rgba(255,130,140,.5)"; c.beginPath(); c.ellipse(x + .5 * k, y + 1 * k, .8 * k, .55 * k, 0, 0, 7); c.fill();
    c.lineCap = "round";
    if (happy) { c.strokeStyle = "#2b1a0e"; c.lineWidth = .45 * k; c.beginPath(); c.arc(x - .1 * k, y - .7 * k, .7 * k, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else {
      c.fillStyle = "#2b1a0e"; c.beginPath(); c.arc(x - .1 * k, y - 1 * k, .68 * k, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(x + .12 * k, y - 1.22 * k, .24 * k, 0, 7); c.fill();
    }
    c.fillStyle = "#2b1a0e"; c.beginPath(); c.arc(x + 2.45 * k, y - .1 * k, .8 * k, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.arc(x + 2.25 * k, y - .35 * k, .22 * k, 0, 7); c.fill();
    c.strokeStyle = "#7a4a2a"; c.lineWidth = .35 * k;
    c.beginPath(); c.arc(x + 1.2 * k, y + .35 * k, .95 * k, .25, happy ? 2.2 : 1.7); c.stroke();
  }
  // Hedgehog: rolled-up spiky ball with a little face, or unrolled and dancing (when home)
  function drawHedgehog(c, b, t, homeElapsed) {
    c.save(); c.translate(b.x, b.y); c.lineJoin = c.lineCap = "round";
    if (homeElapsed != null) {
      const hop = Math.abs(Math.sin(homeElapsed * 7)) * 3 * Math.min(1, homeElapsed * 2);
      c.translate(0, -hop);
      [[-2.6, 4.3], [2.4, 4.3]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 1.5, 1, 0, 0, 7); fillStroke(c, "#8f5f38", INK, .35); });
      quills(c, 11, Math.PI + .02, .29, 5, 3.7, 8.6, 6.9, "#4a2f1a");
      quills(c, 10, Math.PI + .165, .29, 5, 3.7, 7.6, 6, "#80562f");
      c.beginPath(); c.ellipse(0, 0, 6, 4.4, 0, 0, 7); fillStroke(c, sphereGrad(c, 0, 0, 6, "#cf9a66", "#8c5c36"));
      c.strokeStyle = "rgba(74,47,26,.5)"; c.lineWidth = .35;
      [[-3.6, -1.4], [-1.8, -2.6], [-4, .8], [-2, -.4], [-.2, -1.8], [-2.6, 1.8]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - .7, y - .65); c.stroke(); });
      c.beginPath(); c.ellipse(4.2, .6, 3.5, 2.9, 0, 0, 7); fillStroke(c, vGrad(c, -2.3, 3.5, "#fdecd2", "#ecc9a0"), "#8a6238", .35);
      hedgehogFace(c, 4.9, .5, 1.05, true);
      c.restore(); return;
    }
    c.rotate(b.rot);
    // Two layers of quills: longer dark ones behind, shorter lighter ones in front
    const faceArc = a => { const x = Math.cos(a), y = Math.sin(a); return x > .5 && y > -.6 && y < .68; };
    quills(c, 18, 0, Math.PI / 9, 4.2, 4.2, 6.7, 6.7, "#4a2f1a", faceArc);
    quills(c, 18, Math.PI / 18, Math.PI / 9, 4.2, 4.2, 5.9, 5.9, "#80562f", faceArc);
    c.beginPath(); c.arc(0, 0, 4.7, 0, 7); fillStroke(c, sphereGrad(c, 0, 0, 4.7, "#cf9a66", "#8c5c36"));
    c.strokeStyle = "rgba(74,47,26,.5)"; c.lineWidth = .35;
    [[-2.7, -1.5], [-1.1, -3], [-3.2, .7], [-1.4, -.7], [-2.2, 2.3], [-.5, 1.6], [.5, -2.3], [-.2, 3.3]].forEach(([x, y]) => {
      const l = Math.hypot(x, y) || 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + x / l * .85, y + y / l * .85); c.stroke();
    });
    c.beginPath(); c.ellipse(3, .3, 2.7, 2.4, 0, 0, 7); fillStroke(c, vGrad(c, -2.1, 2.7, "#fdecd2", "#ecc9a0"), "#8a6238", .35);
    hedgehogFace(c, 2.95, .3, .95, false);
    c.restore();
  }

  /* ---------- Decorations ---------- */
  function drawDecor(c, v, p0, t, i) {
    const p = p0.type === "sun" || p0.free ? p0 : Object.assign({}, p0, { y: onGround(v, p0.x, p0.y - 8, 24) + .6 });
    const still = RM.matches, sway = still ? 0 : Math.sin(t * 1.5 + i) * .08;
    c.lineCap = c.lineJoin = "round";
    if (p.type === "mushroom") {
      const s = p.s ?? 1;
      glow(c, p.x, p.y - 3 * s, 12 * s, "120,230,255", .4);
      c.save(); c.translate(p.x, p.y); c.rotate(sway); c.scale(s, s);
      c.beginPath(); c.roundRect(-.9, -4.2, 1.8, 4.6, .6); fillStroke(c, vGrad(c, -4, 0, "#f6f1e6", "#c9c0ae"), "#5c6a70", .35);
      c.beginPath(); c.ellipse(0, -4, 3.6, 2.5, 0, Math.PI, 0); c.closePath(); fillStroke(c, vGrad(c, -6.5, -4, "#c6f6ff", "#59cbee"), "#1f7ea3", .4);
      [[-1.6, -4.9, .5], [.3, -5.6, .6], [1.9, -4.7, .4]].forEach(([x, y, r]) => { c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
      c.restore();
    } else if (p.type === "flower") {
      const col = p.color || "#ff7fbf";
      c.save(); c.translate(p.x, p.y); c.rotate(sway);
      c.strokeStyle = "#255c26"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, .4); c.quadraticCurveTo(.5, -2.6, 0, -5.4); c.stroke();
      c.strokeStyle = "#4f9e3c"; c.lineWidth = .5; c.stroke();
      c.beginPath(); c.moveTo(.2, -1.6); c.quadraticCurveTo(1.6, -3.2, 2.6, -2.2); c.quadraticCurveTo(1.6, -1.2, .2, -1.6); fillStroke(c, "#7ccb5a", "#255c26", .3);
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2 - Math.PI / 2;
        c.beginPath(); c.ellipse(Math.cos(a) * 1.45, -5.6 + Math.sin(a) * 1.45, 1.3, 1, a, 0, 7); fillStroke(c, col, SOFT, .3);
        c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(Math.cos(a) * 1.7, -5.6 + Math.sin(a) * 1.7, .55, .32, a, 0, 7); c.fill();
      }
      c.beginPath(); c.arc(0, -5.6, .95, 0, 7); fillStroke(c, sphereGrad(c, 0, -5.6, .95, "#fff0a0", "#f2b21e"), "#8a5a0a", .3);
      c.restore();
    } else if (p.type === "tree") {
      c.beginPath(); c.moveTo(p.x - 2.6, p.y + .5); c.quadraticCurveTo(p.x - 1.5, p.y - 3, p.x - 1.5, p.y - 15); c.lineTo(p.x + 1.5, p.y - 15); c.quadraticCurveTo(p.x + 1.5, p.y - 3, p.x + 2.6, p.y + .5); c.closePath();
      fillStroke(c, vGrad(c, p.y - 15, p.y, WOOD.dark, WOOD.mid));
      c.strokeStyle = "rgba(58,32,14,.5)"; c.lineWidth = .3;
      [[-.5, -4, 3], [.6, -8, 2.4], [-.3, -11.5, 2]].forEach(([x, y, l]) => { c.beginPath(); c.moveTo(p.x + x, p.y + y); c.lineTo(p.x + x + .1, p.y + y - l); c.stroke(); });
      const kr = [[0, -19.5, 7.6], [-5.6, -16.5, 5], [5.6, -16.5, 5], [-3.4, -23, 5.2], [3.6, -23.2, 5]];
      c.save(); c.translate(p.x, p.y); c.rotate(sway * .25);
      const crown = (dx, dy, k) => { c.beginPath(); kr.forEach(([x, y, r]) => { c.moveTo(x + dx + r * k, y + dy); c.arc(x + dx, y + dy, r * k, 0, 7); }); };
      crown(0, 0, 1); c.strokeStyle = "#255c26"; c.lineWidth = STROKE * 2; c.stroke();
      c.fillStyle = vGrad(c, -29, -11, "#7ccb5a", "#3f9136"); c.fill();
      crown(-1.1, -1.2, .62); c.fillStyle = "rgba(170,230,120,.55)"; c.fill();
      c.fillStyle = "rgba(37,92,38,.28)";
      [[2.2, -14.6, 2], [-4.6, -13.6, 1.6], [5.6, -19.2, 1.5]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
      c.restore();
    } else if (p.type === "bush") {
      const kr = [[-5.4, -3.6, 3.8], [0, -5.2, 5.2], [5.4, -3.4, 3.6]];
      const crown = (dx, dy, k) => { c.beginPath(); kr.forEach(([x, y, r]) => { c.moveTo(p.x + x + dx + r * k, p.y + y + dy); c.arc(p.x + x + dx, p.y + y + dy, r * k, 0, 7); }); c.rect(p.x - 6, p.y - 3.6, 12, 4); };
      crown(0, 0, 1); c.strokeStyle = "#255c26"; c.lineWidth = STROKE * 2; c.stroke();
      c.fillStyle = vGrad(c, p.y - 10, p.y, "#7ccb5a", "#3f9136"); c.fill();
      c.beginPath(); kr.forEach(([x, y, r]) => { c.moveTo(p.x + x - .6 + r * .55, p.y + y - .9); c.arc(p.x + x - .6, p.y + y - .9, r * .55, 0, 7); }); c.fillStyle = "rgba(170,230,120,.5)"; c.fill();
    } else if (p.type === "sun") {
      glow(c, p.x, p.y, 22, "255,236,150", .55);
      c.save(); c.translate(p.x, p.y); c.rotate(still ? 0 : t * .12);
      c.fillStyle = "rgba(255,214,90,.75)"; c.beginPath();
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, l = k % 2 ? 12.4 : 14.2; c.moveTo(Math.cos(a - .12) * 8, Math.sin(a - .12) * 8); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.lineTo(Math.cos(a + .12) * 8, Math.sin(a + .12) * 8); }
      c.fill(); c.restore();
      c.beginPath(); c.arc(p.x, p.y, 8.4, 0, 7); fillStroke(c, sphereGrad(c, p.x, p.y, 8.4, "#fff3a8", "#ffc93c"), "#e09a1a");
      glint(c, p.x - 3, p.y - 3.4, 1.6, 2.6, .7, .45);
    } else if (p.type === "crystal") {
      const col = p.color || "#b48cf0";
      glow(c, p.x, p.y - 3.5, 11, "200,170,255", .3);
      const shard = (x, h, b, rot) => {
        c.save(); c.translate(p.x + x, p.y + .4); c.rotate(rot);
        c.beginPath(); c.moveTo(0, -h); c.lineTo(b, -h * .68); c.lineTo(b * .85, 0); c.lineTo(-b * .85, 0); c.lineTo(-b, -h * .68); c.closePath();
        fillStroke(c, col, SOFT, .35);
        c.fillStyle = "rgba(255,255,255,.42)"; c.beginPath(); c.moveTo(0, -h); c.lineTo(-b, -h * .68); c.lineTo(-b * .85, 0); c.lineTo(-b * .1, 0); c.closePath(); c.fill();
        c.fillStyle = "rgba(30,10,60,.22)"; c.beginPath(); c.moveTo(0, -h); c.lineTo(b, -h * .68); c.lineTo(b * .85, 0); c.lineTo(b * .25, 0); c.closePath(); c.fill();
        c.restore();
      };
      shard(-2.6, 4.2, 1.2, -.42); shard(2.5, 3.6, 1.1, .45); shard(0, 7, 1.9, 0);
      if (!still) { const b = Math.max(0, Math.sin(t * 2 + i * 1.7)) * .7; c.fillStyle = `rgba(255,255,255,${b})`; c.beginPath(); c.arc(p.x - .7, p.y - 4.8, .5, 0, 7); c.fill(); }
    }
  }

  // Underground fireflies (gentle ambient lights)
  function fireflies(t, bounds) {
    return Array.from({ length: 10 }, (_, i) => ({
      x: bounds.l + (bounds.r - bounds.l) * hash(i + 1) + (RM.matches ? 0 : Math.sin(t * .6 + i) * 6),
      y: bounds.t + (bounds.b - bounds.t) * (.15 + .7 * hash(i + 20)) + (RM.matches ? 0 : Math.cos(t * .5 + i * 2) * 4),
    }));
  }

  // Dust puffs when the hedgehog lands or bumps into something
  let dust = [];
  function dustPuff(x, y, under) {
    if (RM.matches) return;
    for (let k = 0; k < 5; k++) dust.push({ x, y: y + 3.5, vx: (k - 2) * 5 + (Math.random() - .5) * 4, vy: -4 - Math.random() * 5, r: 1 + Math.random() * 1.2, life: 1, under });
    if (dust.length > 40) dust.splice(0, dust.length - 40);
  }
  function drawDust(c, dt) {
    dust = dust.filter(p => (p.life -= dt * 2.2) > 0);
    dust.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .94;
      c.fillStyle = p.under ? `rgba(230,205,175,${p.life * .45})` : `rgba(255,250,235,${p.life * .7})`;
      c.beginPath(); c.arc(p.x, p.y, p.r * (1.6 - p.life * .6), 0, 7); c.fill();
    });
  }

  /* =====================================================================
     Main game
     ===================================================================== */
  Game.css("css-roller-track", `
    .rt{position:relative;height:100%;overflow:hidden;overflow:clip;background:#21170f;touch-action:none}
    .rt-c{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
    .rt-btns{position:absolute;z-index:5;top:calc(2vh + env(safe-area-inset-top,0px));right:max(14px,env(safe-area-inset-right,0px));display:flex;gap:12px}
    .rt-btn{width:clamp(56px,8.5vh,76px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.3);font-size:clamp(26px,4.2vh,38px)}
    .rt-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(31,58,95,.3)}
    /* Level map: sky on top, underground below; levels as bubbles along a winding path */
    .rt-map{position:absolute;inset:0;z-index:8;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y}
    .rt-map-in{position:relative;min-height:100%;margin:0 auto;max-width:620px}
    .rt-path{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .rt-map-decor{position:absolute;left:0;top:0;width:100%;overflow:hidden;pointer-events:none}
    .rt-map-decor svg,.rt-map-decor img{position:absolute;overflow:visible}
    .rt-bubble{position:absolute;transform:translate(-50%,-50%);width:clamp(76px,11vh,100px);aspect-ratio:1;border-radius:50%;
      display:grid;place-items:center;font-size:clamp(34px,5.4vh,48px);background:#fffaf0;box-shadow:0 7px 0 rgba(31,58,95,.3),inset 0 0 0 5px #ffd84a}
    .rt-bubble.under{background:#4a3426;box-shadow:0 7px 0 rgba(0,0,0,.4),inset 0 0 0 5px #b48cf0}
    .rt-bubble.next{animation:rt-pulse 1.3s ease-in-out infinite}
    @keyframes rt-pulse{50%{transform:translate(-50%,-50%) scale(1.1)}}
    .rt-bubble:active{transform:translate(-50%,-45%)}
    .rt-bubble>img{width:86%;height:86%;pointer-events:none}
    .rt-bubble small{position:absolute;top:calc(100% - .2em);left:50%;transform:translateX(-50%);display:flex;gap:1px;pointer-events:none}
    .rt-bubble small img{width:clamp(22px,3.2vh,30px);height:auto;filter:drop-shadow(0 2px 1px rgba(0,0,0,.25))}
    /* Home! */
    .rt-home{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2vh;
      padding-bottom:calc(6vh + env(safe-area-inset-bottom,0px));pointer-events:none}
    .rt-apples{display:flex;gap:.4vh;filter:drop-shadow(0 4px 4px rgba(0,0,0,.3))}
    .rt-apples img{width:clamp(56px,10vh,92px);height:auto}
    .rt-home .rt-row{display:flex;gap:20px;pointer-events:auto}
    .rt-next{width:clamp(92px,14vh,130px);font-size:clamp(44px,7vh,64px);background:#5cc46b;color:#fff;box-shadow:0 7px 0 #3d8f4d;animation:rt-pulse2 1.2s ease-in-out infinite}
    @keyframes rt-pulse2{50%{transform:scale(1.08)}}
    @media (prefers-reduced-motion:reduce){.rt-bubble.next,.rt-next{animation:none}}
  `);

  let root, alive, timers, canvas, ctx, raf, last, acc, w, idx, tries, lastTouched, helpSince, trail, drag, homeT, saved, bounds, deepTest;
  let s = 1, ox = 0, oy = 0, cw = 0, ch = 0, dpr = 1, avgDt = 0;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);
  const LEVELS = () => window.ROLLER_TRACK_LEVELS || [];
  const loadSaved = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || { levels: {} }; } catch (e) { return { levels: {} }; } };
  const saveProgress = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {} };

  function measure() {
    const r = canvas.getBoundingClientRect();
    cw = r.width; ch = r.height; dpr = Math.min(2.5, devicePixelRatio || 1);
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    s = Math.min(cw / VB, ch / VH);
    ox = (cw - VB * s) / 2; oy = (ch - VH * s) / 2;
    bounds = { l: -ox / s, r: (cw - ox) / s, t: -oy / s, b: (ch - oy) / s };
  }
  const toWorld = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s]; };

  /* ---------- Level map ---------- */
  // Map bubble icons rendered with the game's own sprites (consistent across devices)
  const icons = {};
  function mapIcon(type, theme = "over") {
    const k = type + theme;
    if (icons[k]) return icons[k];
    const el = document.createElement("canvas"); el.width = el.height = 160;
    const c = el.getContext("2d"); c.scale(160 / 22, 160 / 22);
    if (theme === "under" && type !== "apple" && type !== "empty") {
      // Warm glow behind the hedgehog underground so quills stay visible
      const g = c.createRadialGradient(11, 12.5, 1, 11, 12.5, 11);
      g.addColorStop(0, "rgba(255,214,150,.8)"); g.addColorStop(1, "rgba(255,214,150,0)");
      c.fillStyle = g; c.fillRect(0, 0, 22, 22);
    }
    if (type === "cut") {
      c.lineCap = "round";
      c.strokeStyle = "#5e3d1f"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(11, -1); c.lineTo(11, 7.5); c.stroke();
      c.strokeStyle = "#e8c690"; c.lineWidth = .95; c.stroke();
      drawHedgehog(c, { x: 11, y: 13, rot: -.35 }, 0, null);
    } else if (type === "launch") {
      c.save(); c.beginPath(); c.rect(0, 0, 22, 21.2); c.clip(); // clip stem at bottom of bubble
      drawSling(c, { theme, statics: [] }, { x: 11, y: 18 });
      c.restore();
      drawHedgehog(c, { x: 11, y: 12, rot: 0 }, 0, null);
    } else if (type === "home") {
      c.translate(11, 12); c.scale(1.2, 1.2); c.translate(-11, -12);
      drawHedgehog(c, { x: 10.2, y: 12.6, rot: 0 }, 0, 0);
    } else {
      c.translate(11, 12); c.scale(2.4, 2.4); c.translate(-11, -12);
      if (type === "apple") drawApple(c, { x: 11, y: 12, taken: false, icon: true }, 0, 0);
      else {
        // Uncollected apple silhouette
        c.translate(11, 12.3);
        applePath(c, 2.75); fillStroke(c, "rgba(255,255,255,.4)", "rgba(255,255,255,.95)", .5);
        c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = .65; c.lineCap = "round";
        c.beginPath(); c.moveTo(0, -1.65); c.quadraticCurveTo(.1, -3, .7, -3.9); c.stroke();
      }
    }
    return (icons[k] = el.toDataURL());
  }

  function showMap() {
    w = null; idx = -1;
    const levels = LEVELS(), N = levels.length;
    const firstUnder = levels.findIndex(b => b.theme === "under");
    const height = Math.max(ch, 190 + N * 120);
    const pos = levels.map((b, i) => [i % 2 ? 68 : 32, 140 + i * (height - 230) / Math.max(1, N - 1)]); // clear of 🏠 top-left
    const split = firstUnder > 0 ? (pos[firstUnder - 1][1] + pos[firstUnder][1]) / 2 : firstUnder === 0 ? 0 : height;
    const next = levels.findIndex(b => saved.levels[b.id] == null);
    const map = q(".rt-map");
    map.style.background = `linear-gradient(#8fd3f7 0, #d6f0ff ${split - 4}px, #5fae47 ${split - 4}px, #5fae47 ${split + 4}px, #8a5a32 ${split + 4}px, #4a3426 ${split + 150}px, #21170f 100%) local`;
    map.innerHTML = `${mapDecor(height, split)}<div class="rt-map-in" style="height:${height}px">
      <svg class="rt-path" viewBox="0 0 100 ${height}" preserveAspectRatio="none"><path d="${pos.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ")}"
        fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" style="stroke-width:6px"/></svg>
      ${levels.map((b, i) => {
        const best = saved.levels[b.id], total = (b.elements || []).filter(e => e.type === "apple").length;
        const icon = b.icon ? b.icon : `<img alt="" src="${mapIcon(best != null ? "home" : (b.help || [])[0]?.type === "launch" ? "launch" : "cut", b.theme)}">`;
        return `<button class="rt-bubble ${b.theme === "under" ? "under" : ""} ${i === next ? "next" : ""}" data-i="${i}"
          style="left:${pos[i][0]}%;top:${pos[i][1]}px" aria-label="Bane ${i + 1}">${icon}
          <small>${Array.from({ length: total }, (_, k) => `<img alt="" src="${mapIcon(k < (best || 0) ? "apple" : "empty")}">`).join("")}</small></button>`;
      }).join("")}</div>`;
    map.hidden = false;
    map.querySelectorAll(".rt-bubble").forEach(el => el.onclick = () => { Game.sfx.click(); startLevel(+el.dataset.i, true); });
    if (next > 1) map.scrollTop = Math.max(0, pos[next][1] - ch / 2);
    q(".rt-home").hidden = true;
    q(".rt-map-btn").hidden = true;
    q(".rt-retry").hidden = true;
  }

  // Render a sprite snapshot for the level map. bw x bh are in world units.
  const sprites = {};
  function sprite(key, bw, bh, fn) {
    if (sprites[key]) return sprites[key];
    const el = document.createElement("canvas"), px = 8; el.width = Math.round(bw * px); el.height = Math.round(bh * px);
    const c = el.getContext("2d"); c.scale(px, px); fn(c);
    return (sprites[key] = el.toDataURL());
  }
  const decorSprite = (key, bw, bh, p) => sprite(key, bw, bh, c => drawDecor(c, null, Object.assign({ free: true }, p), 0, 0));

  // Level map scenery behind the bubbles: sun, clouds, trees, flowers on grass; roots, glowing mushrooms, crystals underground.
  function mapDecor(height, split) {
    const S = 3.6; // screen pixels per world unit on the map
    const img = (x, y, bw, bh, src, style = "") => `<img alt="" src="${src}" style="left:${x}%;top:${y}px;width:${bw * S}px;height:${bh * S}px;margin-left:-${bw * S / 2}px;${style}">`;
    const items = [];
    const sky = Math.min(split, height);
    if (sky > 200) {
      items.push(img(84, 14, 46, 46, decorSprite("sun", 46, 46, { type: "sun", x: 23, y: 23 })));
      const cloud = sprite("cloud", 48, 24, c => drawCloud(c, 13, 16, 9));
      for (let k = 0; 60 + k * 230 < sky - 160; k++) {
        const x = k % 2 ? 76 + hash(k + 3) * 14 : 12 + hash(k + 5) * 14, sc = .65 + hash(k + 8) * .4;
        items.push(img(x, 150 + k * 230, 48 * sc, 24 * sc, cloud, "opacity:.95"));
      }
    }
    if (split < height && split > 120) {
      const onGrass = (x, bw, bh, src) => items.push(img(x, split - 3 - bh * S, bw, bh, src));
      const tree = decorSprite("tree", 26, 32, { type: "tree", x: 13, y: 31 });
      const bush = decorSprite("bush", 22, 12, { type: "bush", x: 11, y: 11.4 });
      onGrass(7, 26, 32, tree); onGrass(93, 26, 32, tree); onGrass(19, 22, 12, bush); onGrass(80, 22, 12, bush);
      [[12, "#ff7fbf"], [27, "#b48cf0"], [72, "#ffd84a"], [87, "#ff7fbf"], [52, "#ffffff"]].forEach(([x, f]) =>
        onGrass(x, 8, 9, decorSprite("flower" + f, 8, 9, { type: "flower", x: 3.6, y: 8.5, color: f })));
      // Roots hanging from the grass line
      [5, 16, 29, 41, 58, 71, 83, 95].forEach((x, k) => {
        const l = 40 + hash(k + 40) * 60, b = (hash(k + 50) - .5) * 24;
        const root = `M20 0 Q${20 + b} ${l * .55} ${20 + b * .3} ${l}`, branch = `M${20 + b * .45} ${l * .45} q8 4 10 14`;
        items.push(`<svg style="left:${x}%;top:${split + 2}px;margin-left:-20px" width="40" height="${l + 4}" viewBox="0 0 40 ${l + 4}" fill="none" stroke-linecap="round">
          <path d="${root}" stroke="#2c1a0e" stroke-width="7"/><path d="${branch}" stroke="#2c1a0e" stroke-width="5"/>
          <path d="${root}" stroke="#7d5534" stroke-width="5"/><path d="${branch}" stroke="#7d5534" stroke-width="3"/>
          <path d="${root}" stroke="rgba(255,226,180,.25)" stroke-width="1.4"/></svg>`);
      });
      // Glowing mushrooms and crystals along the edges
      for (let k = 0, y = split + 150; y < height - 50; k++, y += 120) {
        const x = k % 2 ? 86 + hash(k + 60) * 8 : 6 + hash(k + 70) * 8;
        if (k % 3 === 2) {
          const f = ["#b48cf0", "#ff9fd0", "#7fe3ff"][(k >> 1) % 3];
          items.push(img(x, y, 26, 26, decorSprite("crystal" + f, 26, 26, { type: "crystal", x: 13, y: 16.5, color: f })));
        } else items.push(img(x, y, 36, 36, decorSprite("mushroom", 36, 36, { type: "mushroom", x: 18, y: 22.5, s: 1.4 })));
      }
    }
    return `<div class="rt-map-decor" style="height:${height}px">${items.join("")}</div>`;
  }

  /* ---------- Playing a level ---------- */
  function startLevel(i, isNew) {
    const def = LEVELS()[i]; if (!def) return showMap();
    const prev = idx;
    idx = i; w = build(def); trail = []; drag = null; homeT = null;
    if (isNew) { tries = 0; helpSince = null; }
    lastTouched = performance.now();
    q(".rt-map").hidden = true; q(".rt-home").hidden = true;
    q(".rt-map-btn").hidden = false; q(".rt-retry").hidden = false;
    if (isNew) {
      const enteringUnder = def.theme === "under" && (prev < 0 || LEVELS()[prev]?.theme !== "under");
      const line = def.line || ((def.help || [])[0]?.type === "launch" ? "roll-launch" : "roll-cut");
      const text = { "roll-launch": "Træk pindsvinet tilbage, som en elastik, og giv slip!", "roll-cut": "Stryg over snoren med fingeren!" }[line] || "";
      if (enteringUnder) Game.say("Nu skal vi ned under jorden! " + text, null, ["roll-underground", line]);
      else Game.say(text, null, line);
    }
  }

  function onOops() {
    playSfx("oops");
    tries++;
    Game.say("Hov! Prøv igen.", null, "roll-oops");
    later(() => { startLevel(idx, false); if (tries >= 2) helpSince = performance.now(); }, 1300);
  }

  function onHome() {
    playSfx("home");
    homeT = 0;
    const def = LEVELS()[idx], total = w.apples.length, got = w.collected;
    if (!deepTest) { saved.levels[def.id] = Math.max(saved.levels[def.id] ?? 0, got); saveProgress(); }
    deepTest = false;
    Game.burst(cw / 2, ch * .4, "🎉⭐🍎✨🦔🎊");
    later(() => Game.burst(cw * .3, ch * .3, "⭐✨🌟"), 400); later(() => Game.burst(cw * .7, ch * .35, "⭐✨🌟"), 700);
    if (total && got === total) Game.say("Hjemme! Godt klaret! Du fandt alle æblerne!", null, ["roll-home", "roll-all-apples"]);
    else Game.say("Hjemme! Godt klaret!", null, "roll-home");
    const el = q(".rt-home");
    el.innerHTML = `${total ? `<div class="rt-apples">${Array.from({ length: total }, (_, k) => `<img alt="" src="${mapIcon(k < got ? "apple" : "empty")}">`).join("")}</div>` : ""}
      <div class="rt-row"><button class="rt-btn rt-next" aria-label="Næste bane">▶</button></div>`;
    el.hidden = false;
    el.querySelector(".rt-next").onclick = () => { Game.sfx.click(); nextLevel(); };
    later(() => { if (w && w.status === "home" && !q(".rt-home").hidden) advanceWhenQuiet(); }, 9000);
  }
  // Auto-advance only after "Hjemme! Godt klaret!" finishes (max 6 s wait). ▶ advances immediately.
  function advanceWhenQuiet(since = performance.now()) {
    if (!w || w.status !== "home") return;
    if (Game.isTalking() && performance.now() - since < 6000) { later(() => advanceWhenQuiet(since), 120); return; }
    nextLevel();
  }
  function nextLevel() { if (idx + 1 < LEVELS().length) startLevel(idx + 1, true); else showMap(); }

  /* ---------- Pointer input ---------- */
  const pointers = new Map();
  function onDown(e) {
    if (!w || w.status !== "play") return;
    e.preventDefault();
    lastTouched = performance.now(); helpSince = tries >= 2 ? helpSince : null;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    const p = toWorld(e), b = w.ball;
    // Grab the hedgehog if resting on the sling
    if (w.sling && !drag && atSling(w) && speedOf(b) < 25 && Math.hypot(p[0] - b.x, p[1] - b.y) < R * 3.4) {
      drag = { id: e.pointerId, v: [0, 0] }; b.fixed = true; return;
    }
    pointers.set(e.pointerId, p);
  }
  function onMove(e) {
    if (!w) return;
    const p = toWorld(e);
    if (drag && e.pointerId === drag.id) {
      const sl = w.sling;
      drag.v = clampPull(p[0] - sl.hx, p[1] - sl.hy);
      w.ball.x = w.ball.px = sl.hx + drag.v[0]; w.ball.y = w.ball.py = sl.hy + drag.v[1];
      return;
    }
    const from = pointers.get(e.pointerId);
    if (!from) return;
    trail.push({ x: p[0], y: p[1], t: performance.now() });
    if (w.status === "play" && cut(w, from, p)) { playSfx("cut"); Game.burst(e.clientX, e.clientY, "✂️✨"); }
    pointers.set(e.pointerId, p);
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    if (drag && e.pointerId === drag.id) {
      const v = drag.v; drag = null;
      const sl = w.sling, b = w.ball;
      // Pulled toward the burrow (wrong way)? Don't launch; voice explains the slingshot
      const wrongWay = w.burrow && Math.abs(v[0]) > 4 && v[0] * (w.burrow.x - sl.hx) > 0;
      if (Math.hypot(...v) > 3 && w.status === "play" && !wrongWay) { launch(w, v); playSfx("launch"); }
      else {
        b.fixed = false; b.x = b.px = sl.hx; b.y = b.py = sl.hy;
        if (wrongWay) {
          playSfx("oops");
          Game.say("Den anden vej! Træk pindsvinet væk fra hulen, som en elastik, og giv slip.", null, "roll-slingshot");
          if (++tries >= 2 && !helpSince) helpSince = performance.now();
        }
      }
    }
  }

  /* ---------- Main loop ---------- */
  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    // Smooth out uneven frame intervals so physics advances steadily without stutter
    const raw = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (raw > 0) avgDt = avgDt ? avgDt + (raw - avgDt) * .05 : raw;
    const dt = avgDt && Math.abs(raw - avgDt) < avgDt * .3 ? avgDt : raw;
    if (w && w.status === "play") {
      acc += dt;
      while (acc >= H) { step(w); acc -= H; if (w.status !== "play") break; }
      for (const ev of w.events.splice(0)) {
        if (ev === "boing") { playSfx("boing"); w.trampolines.forEach(t => t._pulse = now / 1000); }
        else if (ev === "apple") { playSfx("apple"); const sp = toScreen(w.ball.x, w.ball.y); Game.burst(sp[0], sp[1], "🍎✨"); }
        else if (ev === "bump") { playSfx("bump"); dustPuff(w.ball.x, w.ball.y, w.theme === "under"); }
        else if (ev === "oops") onOops();
        else if (ev === "home") onHome();
      }
      // Show helper hand after idle time
      if (!helpSince && now - lastTouched > 8000) helpSince = now;
    } else acc = 0;
    if (homeT != null) homeT += dt;
    if (w) floatBalloons(w, dt, now / 1000);
    // Interpolate hedgehog and ropes between physics steps for smooth rendering
    const restore = w && w.status === "play" ? interpolateStep(w, acc / H) : null;
    draw(now / 1000);
    if (restore) restore();
  }
  function interpolateStep(w, a) {
    const b = w.ball, ps = b.fixed ? w.parts : w.parts.concat(b), prev = ps.map(p => [p.x, p.y]), rot = b.rot;
    const k = 1 - a;
    ps.forEach(p => { p.x -= (p.x - p.px) * k; p.y -= (p.y - p.py) * k; });
    if (!b.fixed) b.rot -= (b.contact ? b.spin : b.spin * .995) * k;
    return () => { ps.forEach((p, i) => { p.x = prev[i][0]; p.y = prev[i][1]; }); b.rot = rot; };
  }
  const toScreen = (x, y) => { const r = canvas.getBoundingClientRect(); return [r.left + ox + x * s, r.top + oy + y * s]; };

  function draw(t) {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!w) { c.fillStyle = "#21170f"; c.fillRect(0, 0, cw, ch); return; }
    drawBackground(c, w, cw, ch, t);
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    // Grounded objects drawn before ground so their bases tuck neatly into the soil
    (w.def.decor || []).forEach((p, i) => p.back !== false && drawDecor(c, w, p, t, i));
    if (w.burrow) drawBurrow(c, w, w.burrow, t);
    w.trampolines.forEach(e => drawTrampoline(c, w, e, t));
    if (w.sling) drawSling(c, w, w.sling);
    // Ground, walls, and planks are static: render once to an offscreen canvas and blit each frame
    if (!w._layer || w._layer.width !== canvas.width || w._layer.height !== canvas.height) {
      const layer = w._layer = document.createElement("canvas"); layer.width = canvas.width; layer.height = canvas.height;
      const l = layer.getContext("2d"); l.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      w.ground.forEach(e => drawGround(l, w, e, bounds));
      if (w.theme === "under") w.ground.forEach(e => e.fill === "up" && !e.hidden && drawRoots(l, w, e, bounds));
      w.planks.forEach(e => drawPlank(l, w, e));
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(w._layer, 0, 0);
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    w.apples.forEach((a, i) => drawApple(c, a, t, i));
    drawDust(c, RM.matches ? 1 : Math.min(.05, t - (draw.last ?? t))); draw.last = t;
    // Slingshot band and dotted trajectory preview while pulling
    if (drag && w.sling) {
      const sl = w.sling, b = w.ball;
      c.strokeStyle = "#7a5530"; c.lineWidth = .8; c.beginPath(); c.moveTo(sl.x - 5, sl.y - 1); c.lineTo(b.x, b.y); c.lineTo(sl.x + 5, sl.y - 1); c.stroke();
      const vx = -drag.v[0] * K, vy = -drag.v[1] * K;
      c.fillStyle = "rgba(255,255,255,.9)";
      for (let k = 1; k <= 9; k++) { const tt = k * .07; c.beginPath(); c.arc(sl.hx + vx * tt, sl.hy + vy * tt + G * tt * tt / 2, 1.1 - k * .07, 0, 7); c.fill(); }
    }
    w.ropes.forEach((r, i) => drawRope(c, r, w, i, t));
    // Hedgehog (when home: slides into the burrow and dances)
    if (homeT != null && w.burrow) {
      const k = Math.min(1, homeT / .35), h = w.burrow;
      const b = { x: w.ball.x + (h.x - w.ball.x) * k, y: w.ball.y + (h.y - 1 - w.ball.y) * k, rot: w.ball.rot };
      drawHedgehog(c, b, t, homeT > .35 ? homeT - .35 : null);
    } else drawHedgehog(c, w.ball, t, null);
    // Finger swipe trail
    const now = performance.now();
    trail = trail.filter(p => now - p.t < 220);
    if (trail.length > 1) {
      c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.3;
      c.beginPath(); trail.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
    }
    // Underground lighting: dim darkness with warm light cutouts around key elements
    if (w.theme === "under") drawDarkness(c, t);
    if (helpSince && w.status === "play") drawHelp(c, (performance.now() - helpSince) / 1000);
  }

  let shadowLayer = null;
  function drawDarkness(c, t) {
    if (!shadowLayer || shadowLayer.width !== canvas.width || shadowLayer.height !== canvas.height) {
      shadowLayer = document.createElement("canvas"); shadowLayer.width = canvas.width; shadowLayer.height = canvas.height;
    }
    const m = shadowLayer.getContext("2d");
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-over";
    m.clearRect(0, 0, shadowLayer.width, shadowLayer.height);
    m.fillStyle = "rgba(14,8,22,.5)"; m.fillRect(0, 0, shadowLayer.width, shadowLayer.height);
    m.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    m.globalCompositeOperation = "destination-out";
    const light = (x, y, r) => { const g = m.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); m.fillStyle = g; m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); };
    light(w.ball.x, w.ball.y, 34);
    if (w.burrow) light(w.burrow.x, w.burrow.y, 26);
    if (w.sling) light(w.sling.x, w.sling.y, 18);
    (w.def.decor || []).forEach(p => p.type === "mushroom" && light(p.x, p.y - 3, 16 * (p.s ?? 1)));
    w.trampolines.forEach(e => light((e.from[0] + e.to[0]) / 2, (e.from[1] + e.to[1]) / 2, 18));
    w.apples.forEach(a => !a.taken && light(a.x, a.y, 9));
    const fl = fireflies(t, bounds);
    fl.forEach(f => light(f.x, f.y, 7));
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(shadowLayer, 0, 0);
    // Fireflies themselves
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    fl.forEach((f, i) => {
      const a = .55 + .45 * Math.sin(t * 3 + i * 1.7);
      c.fillStyle = `rgba(255,230,140,${a})`; c.beginPath(); c.arc(f.x, f.y, .9, 0, 7); c.fill();
    });
  }

  // Helper hand: demonstrates the level's solution (cut: swipe; launch: pull back and release)
  function drawHelp(c, t) {
    const intactRope = h => w.ropes.some(r => r.links.every(l => l.on) && r.links.some(l => crosses(h.from, h.to, l.a, l.b)));
    const h = (LEVELS()[idx].help || []).find(h => h.type !== "cut" || intactRope(h)); if (!h) return;
    const T = 1.8, k = (t % T) / T;
    let x, y, alpha = 1;
    if (h.type === "cut") {
      const e = Math.min(1, Math.max(0, (k - .15) / .6));
      x = h.from[0] + (h.to[0] - h.from[0]) * e; y = h.from[1] + (h.to[1] - h.from[1]) * e;
      c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1; c.setLineDash([2, 2]);
      c.beginPath(); c.moveTo(...h.from); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    } else if (h.type === "launch" && w.sling) {
      const e = Math.min(1, Math.max(0, (k - .15) / .55)), sl = w.sling;
      x = sl.hx + h.pull[0] * e; y = sl.hy + h.pull[1] * e;
      if (k > .78) alpha = 0;
    } else return;
    if (k > .9) alpha = 0;
    c.globalAlpha = alpha; c.font = "11px serif"; c.textAlign = "center"; c.textBaseline = "top";
    c.fillText("👆", x + 1, y - 1.5); c.globalAlpha = 1;
  }

  // Deep link for testing (Game.deep): "map" = level map, "level-3" or a level id (e.g. "under-1") = start level,
  // "help-3" = level with helper hand visible, "home-3" = level completed with all apples (not saved).
  // Returns true if the link started a level.
  function deepLink(d) {
    const m = d.match(/^(level|help|home)-(\d+)$/);
    let i = m ? +m[2] - 1 : LEVELS().findIndex(b => b.id === d);
    if (!LEVELS()[i]) return false;
    startLevel(i, true);
    if (m && m[1] === "help") { tries = 2; helpSince = performance.now(); }
    if (m && m[1] === "home") {
      deepTest = true;
      w.apples.forEach(a => a.taken = true); w.collected = w.apples.length;
      w.ropes.forEach(r => r.links.forEach(l => l.on = false));
      const b = w.ball, h = w.burrow; b.fixed = false; b.x = b.px = h.x; b.y = b.py = h.y;
    }
    return true;
  }

  Game.register({
    id: "roller-track", name: "Rullebanen", icon: "🦔", color: "#c9e7a7",
    start(r) {
      Game.preload(["roll-hi", "roll-cut", "roll-launch", "roll-oops", "roll-slingshot", "roll-home", "roll-underground", "roll-all-apples"]);
      alive = true; timers = []; acc = 0; avgDt = 0; last = performance.now(); saved = loadSaved(); w = null; idx = -1; tries = 0; helpSince = null; trail = []; drag = null; homeT = null;
      r.innerHTML = `<div class="rt">
        <canvas class="rt-c" aria-label="Rullebanen"></canvas>
        <div class="rt-btns"><button class="rt-btn rt-retry" aria-label="Start forfra" hidden>↻</button><button class="rt-btn rt-map-btn" aria-label="Banerne" hidden>🗺️</button></div>
        <div class="rt-home" hidden></div>
        <div class="rt-map" hidden></div></div>`;
      root = r.querySelector(".rt");
      canvas = q(".rt-c"); ctx = canvas.getContext("2d");
      measure();
      addEventListener("resize", measure);
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
      q(".rt-retry").onclick = () => { if (w) { Game.sfx.click(); startLevel(idx, false); } };
      q(".rt-map-btn").onclick = () => { Game.sfx.click(); showMap(); };
      deepTest = false;
      showMap();
      if (!deepLink(Game.deep || "")) Game.say("Hjælp det lille pindsvin hjem til sin hule! Vælg en bane!", null, ["roll-hi", "roll-choose"]);
      raf = requestAnimationFrame(loop);
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      removeEventListener("resize", measure); pointers.clear();
    }
  });

  // For testing and building new levels: Game.rollerTrack.simulate(ROLLER_TRACK_LEVELS[i]) runs the level solution headless
  Game.rollerTrack = { build, step, cut, launch, simulate, ELEMENTS, VB, VH };
})();
