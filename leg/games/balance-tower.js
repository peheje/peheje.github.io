// Game: Balance Tower (Vippetårnet) — build with wooden blocks on a large seesaw, with real 2D physics (ages 2–5).
// The child drags wooden blocks from the tray onto the stage. They stack and topple like real blocks,
// and the seesaw in the middle tips according to weight × distance. If one side is heavy, the child can save
// the tower by placing something on the other side. A short tap on a block rotates it 90° with a little hop.
// No lose state: toppled towers land softly, the voice laughs it off, and 🧹 clears up.
//
// The physics is a small engine right here in this file: convex polygons and circles, fixed time step (1/120 s),
// iterative impulse solver, warm starting, Baumgarte position correction, and sleeping for resting stacks.
// The seesaw beam can only rotate (infinite linear mass). It is honest: no hidden spring straightens it out.
// It turns according to total torque (mass × lever arm about the pivot) until resting on its stops. There is only
// slight damping and a little pivot friction that grows with the load (like on a real seesaw), so a balanced
// seesaw stays still. Units: 1 ≈ one block width (y points up, floor is y = 0).
(function () {
  /* ================= Constants ================= */
  const H = 1 / 120;            // time step
  const ITER = 10;              // solver iterations per step
  const G = 22;                 // gravity (units/s²) — toy blocks at "giant scale" so falls are easy to see
  const BETA = 0.2, SLOP = 0.008, SPEC = 0.03; // position correction, allowed overlap, speculative margin
  const SLEEP_V = 0.06, SLEEP_W = 0.06, SLEEP_T = 0.5;
  const BEAM_DAMP = 4;          // seesaw angular damping (per second): tips calmly, yet clearly
  const BEAM_FRIC = 0.12;       // pivot friction: at most 0.12 × load in torque — ~5% of torque at beam end
  const LEVEL_LIMIT = 0.10;     // balanced: |sum of torques| < 10% of sum of |torques|
  const LEVEL_TIME = 1.5;       // ... and beam nearly horizontal and still for this long (s)
  const BEAM_MAX = 15 * Math.PI / 180;
  const BEAM_T = 0.36;          // beam thickness
  const MAX_BODIES = 40;
  const ZOOM_MIN = 0.55;        // camera zooms out at most this far so blocks stay big enough to grab

  const RM = matchMedia("(prefers-reduced-motion: reduce)");

  /* ================= Small vector helpers ================= */
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ================= Shapes ================= */
  // Polygon: counter-clockwise vertices, shifted so center of mass is at (0,0). Returns mass properties per density.
  function poly(pts) {
    let A = 0, cx = 0, cy = 0, I = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], c = cross(p[0], p[1], q[0], q[1]);
      A += c / 2; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c;
    }
    cx /= 6 * A; cy /= 6 * A;
    const v = pts.map(p => [p[0] - cx, p[1] - cy]);
    for (let i = 0; i < v.length; i++) {
      const p = v[i], q = v[(i + 1) % v.length], c = cross(p[0], p[1], q[0], q[1]);
      I += c * (p[0] * p[0] + p[0] * q[0] + q[0] * q[0] + p[1] * p[1] + p[1] * q[1] + q[1] * q[1]);
    }
    I /= 12;
    const n = v.map((p, i) => { const q = v[(i + 1) % v.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; });
    const r = Math.max(...v.map(p => Math.hypot(p[0], p[1])));
    return { type: "p", v, n, A, I, r };
  }
  const box = (w, h) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
  const circle = r => ({ type: "c", r, A: Math.PI * r * r, I: Math.PI * r * r * r * r / 2 });
  function semicircle(r, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
    return poly(pts); // goes from (r,0) over top to (-r,0): counter-clockwise
  }

  /* ================= Blocks ================= */
  // color, light highlight, and dark edge. Density 0.35: one cube weighs ~0.46.
  const BLOCKS = [
    { id: "cube", shape: () => box(1.15, 1.15), color: "#ef6f6c", light: "#ffa7a3", dark: "#b8403e", pitch: 1 },
    { id: "plank", shape: () => box(2.6, 0.62), color: "#ffc93c", light: "#ffe49a", dark: "#c9961a", pitch: 0.8 },
    { id: "small", shape: () => box(0.82, 0.82), color: "#7bc96f", light: "#b6e8ab", dark: "#4a9441", pitch: 1.35 },
    { id: "roof", shape: () => poly([[-0.8, 0], [0.8, 0], [0, 0.9]]), color: "#5aa9e6", light: "#a6d3f5", dark: "#2f78b3", pitch: 1.15 },
    { id: "arch", shape: () => semicircle(0.78, 12), color: "#ff9f43", light: "#ffcf9c", dark: "#c76d16", pitch: 0.95 },
    { id: "roller", shape: () => circle(0.5), color: "#b48ee0", light: "#dbc7f5", dark: "#7d58ad", pitch: 1.2 },
  ];
  const DENS = 0.35;

  /* ================= Physics engine ================= */
  function createWorld() {
    const W = { bodies: [], mf: new Map(), nid: 1, impacts: [], dragJ: null, statics: [], cfg: { warm: true, beta: BETA } };

    W.add = function (shape, x, y, a, o = {}) {
      const b = { id: W.nid++, s: shape, x, y, a, vx: 0, vy: 0, w: 0, still: 0, sleep: false,
        mu: o.mu ?? 0.6, e: o.e ?? 0.08, kind: o.kind || "", data: o.data || null, ld: o.ld ?? 0.02, ad: o.ad ?? 0.08,
        noGrav: false, ghost: false, edge: !!o.edge };
      if (o.static) { b.m = 0; b.invM = 0; b.invI = 0; }
      else {
        const m = o.m ?? shape.A * (o.dens ?? DENS); b.m = m; b.invM = o.pin ? 0 : 1 / m;
        b.I = shape.I * m / shape.A; b.invI = 1 / b.I;
      }
      b.wv = shape.type === "p" ? shape.v.map(() => [0, 0]) : null;
      b.wn = shape.type === "p" ? shape.n.map(() => [0, 0]) : null;
      b.aabb = [0, 0, 0, 0];
      xf(b);
      W.bodies.push(b);
      return b;
    };
    W.remove = function (b) {
      const i = W.bodies.indexOf(b); if (i >= 0) W.bodies.splice(i, 1);
      for (const [k, m] of W.mf) if (m.A === b || m.B === b) W.mf.delete(k);
      if (W.dragJ && W.dragJ.b === b) W.dragJ = null;
    };
    W.wake = b => { if (b.sleep) { b.sleep = false; b.still = 0; } };
    const isStatic = b => b.invM === 0 && b.invI === 0;

    // Update world vertices, normals, and AABB
    function xf(b) {
      const c = Math.cos(b.a), s = Math.sin(b.a), sh = b.s;
      if (sh.type === "p") {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = 0; i < sh.v.length; i++) {
          const p = sh.v[i], q = b.wv[i], vx = b.x + c * p[0] - s * p[1], vy = b.y + s * p[0] + c * p[1];
          q[0] = vx; q[1] = vy;
          if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy;
          const n = sh.n[i], wn = b.wn[i]; wn[0] = c * n[0] - s * n[1]; wn[1] = s * n[0] + c * n[1];
        }
        b.aabb[0] = x0; b.aabb[1] = y0; b.aabb[2] = x1; b.aabb[3] = y1;
      } else {
        b.aabb[0] = b.x - sh.r; b.aabb[1] = b.y - sh.r; b.aabb[2] = b.x + sh.r; b.aabb[3] = b.y + sh.r;
      }
    }
    W.xf = xf;

    /* ---------- Collision ---------- */
    // Maximum separation of B's vertices along A's edges
    function maxSep(A, B) {
      let best = -1e9, bi = 0;
      for (let i = 0; i < A.wv.length; i++) {
        const n = A.wn[i], v = A.wv[i];
        let mn = 1e9;
        for (let j = 0; j < B.wv.length; j++) { const d = n[0] * (B.wv[j][0] - v[0]) + n[1] * (B.wv[j][1] - v[1]); if (d < mn) mn = d; }
        if (mn > best) { best = mn; bi = i; }
      }
      return [best, bi];
    }
    function polyPoly(A, B, out) {
      const [sa, ia] = maxSep(A, B); if (sa > SPEC) return;
      const [sb, ib] = maxSep(B, A); if (sb > SPEC) return;
      let R, I, ri, flip;
      if (sb > sa + 0.005) { R = B; I = A; ri = ib; flip = true; } else { R = A; I = B; ri = ia; flip = false; }
      const n = R.wn[ri], nv = R.wv.length;
      // Incident edge: the one with normal most opposite the reference normal
      let ii = 0, mn = 1e9;
      for (let j = 0; j < I.wn.length; j++) { const d = n[0] * I.wn[j][0] + n[1] * I.wn[j][1]; if (d < mn) { mn = d; ii = j; } }
      const i2 = (ii + 1) % I.wv.length;
      let p1 = [I.wv[ii][0], I.wv[ii][1], ii], p2 = [I.wv[i2][0], I.wv[i2][1], i2];
      const v1 = R.wv[ri], v2 = R.wv[(ri + 1) % nv];
      const tx = v2[0] - v1[0], ty = v2[1] - v1[1], tl = Math.hypot(tx, ty), ux = tx / tl, uy = ty / tl;
      // Clip against the two sides of the reference edge
      const clip = (a, b, ox, oy, nx, ny) => {
        const da = nx * (a[0] - ox) + ny * (a[1] - oy), db = nx * (b[0] - ox) + ny * (b[1] - oy);
        const r = [];
        if (da <= 0) r.push(a); if (db <= 0) r.push(b);
        if (da * db < 0) { const t = da / (da - db); r.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), da > 0 ? a[2] : b[2]]); }
        return r;
      };
      let cp = clip(p1, p2, v1[0], v1[1], -ux, -uy); if (cp.length < 2) return;
      cp = clip(cp[0], cp[1], v2[0], v2[1], ux, uy); if (cp.length < 2) return;
      const nx = flip ? -n[0] : n[0], ny = flip ? -n[1] : n[1];
      for (const p of cp) {
        const sep = n[0] * (p[0] - v1[0]) + n[1] * (p[1] - v1[1]);
        if (sep <= SPEC) out.push({ x: p[0] - n[0] * sep / 2, y: p[1] - n[1] * sep / 2, nx, ny, sep, id: (flip ? 1000 : 0) + ri * 32 + p[2] });
      }
    }
    // Polygon A against circle B (normal from A toward B)
    function polyCirc(A, B, out, swap) {
      const r = B.s.r, cx = B.x, cy = B.y;
      let best = -1e9, bi = 0;
      for (let i = 0; i < A.wv.length; i++) { const s = A.wn[i][0] * (cx - A.wv[i][0]) + A.wn[i][1] * (cy - A.wv[i][1]); if (s > best) { best = s; bi = i; } }
      if (best > r + SPEC) return;
      const v1 = A.wv[bi], v2 = A.wv[(bi + 1) % A.wv.length];
      const u1 = (cx - v1[0]) * (v2[0] - v1[0]) + (cy - v1[1]) * (v2[1] - v1[1]);
      const u2 = (cx - v2[0]) * (v1[0] - v2[0]) + (cy - v2[1]) * (v1[1] - v2[1]);
      let nx, ny, sep, id = bi;
      if (best > 0 && (u1 <= 0 || u2 <= 0)) { // corner region
        const v = u1 <= 0 ? v1 : v2, dx = cx - v[0], dy = cy - v[1], d = Math.hypot(dx, dy);
        if (d > r + SPEC || d < 1e-9) return;
        nx = dx / d; ny = dy / d; sep = d - r; id = 100 + (u1 <= 0 ? bi : (bi + 1) % A.wv.length);
      } else { nx = A.wn[bi][0]; ny = A.wn[bi][1]; sep = best - r; }
      const px = cx - nx * (r + sep / 2), py = cy - ny * (r + sep / 2);
      out.push(swap ? { x: px, y: py, nx: -nx, ny: -ny, sep, id } : { x: px, y: py, nx, ny, sep, id });
    }
    function circCirc(A, B, out) {
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), r = A.s.r + B.s.r;
      if (d > r + SPEC || d < 1e-9) return;
      const nx = dx / d, ny = dy / d, sep = d - r;
      out.push({ x: A.x + nx * (A.s.r + sep / 2), y: A.y + ny * (A.s.r + sep / 2), nx, ny, sep, id: 0 });
    }
    function collide(A, B) {
      const out = [];
      if (A.s.type === "p" && B.s.type === "p") polyPoly(A, B, out);
      else if (A.s.type === "p") polyCirc(A, B, out, false);
      else if (B.s.type === "p") polyCirc(B, A, out, true);
      else circCirc(A, B, out);
      return out;
    }

    // Which pairs are allowed to collide?
    W.filter = (A, B) => true;
    // Does b overlap anything at all? (used when releasing a new block from the tray)
    W.overlap = function (b, depth = 0.02) {
      for (const o of W.bodies) {
        if (o === b || o.flying) continue;
        if (o.aabb[0] > b.aabb[2] || b.aabb[0] > o.aabb[2] || o.aabb[1] > b.aabb[3] || b.aabb[1] > o.aabb[3]) continue;
        const [P, Q] = o.id < b.id ? [o, b] : [b, o];
        if (collide(P, Q).some(c => c.sep < -depth)) return o;
      }
      return null;
    };

    /* ---------- One time step ---------- */
    W.step = function (h) {
      const bs = W.bodies, inv = 1 / h, J = W.dragJ;
      W.impacts.length = 0;
      // 1) Velocities: gravity, damping
      for (const b of bs) {
        if (isStatic(b) || b.sleep) continue;
        if (!b.noGrav && b.invM > 0) b.vy -= G * h;

        b.vx /= 1 + h * b.ld; b.vy /= 1 + h * b.ld; b.w /= 1 + h * b.ad;
        if (b.holdA !== undefined) b.w = clamp((b.holdA - b.a) * 14, -9, 9);
      }
      // 2) Collisions (sweep-and-prune on x)
      const list = bs.slice().sort((p, q) => p.aabb[0] - q.aabb[0]);
      const seen = new Set();
      for (let i = 0; i < list.length; i++) {
        const A = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const B = list[j];
          if (B.aabb[0] > A.aabb[2] + SPEC) break;
          if (B.aabb[1] > A.aabb[3] + SPEC || A.aabb[1] > B.aabb[3] + SPEC) continue;
          const sa = isStatic(A), sb = isStatic(B);
          if ((sa || A.sleep) && (sb || B.sleep)) {
            // keep old contacts between sleeping bodies alive so they can wake with warm start
            const k0 = A.id < B.id ? A.id + ":" + B.id : B.id + ":" + A.id; if (W.mf.has(k0)) seen.add(k0);
            continue;
          }
          if (A.invM === 0 && B.invM === 0 && (sa || sb)) continue; // seesaw against static
          if (!W.filter(A, B)) continue;
          const [P, Q] = A.id < B.id ? [A, B] : [B, A];
          const pts = collide(P, Q);
          const key = P.id + ":" + Q.id;
          if (!pts.length) continue;
          // awake touching sleeping -> wake it
          if (P.sleep) W.wake(P); if (Q.sleep) W.wake(Q);
          const old = W.mf.get(key);
          const m = { A: P, B: Q, pts, mu: Math.sqrt(P.mu * Q.mu), e: Math.max(P.e, Q.e) };
          for (const c of pts) {
            c.pn = 0; c.pt = 0;
            if (old) { const o = old.pts.find(q => q.id === c.id); if (o) { if (W.cfg.warm) { c.pn = o.pn; c.pt = W.cfg.warmT === false ? 0 : o.pt; } c.old = true; } }
          }
          W.mf.set(key, m); seen.add(key);
        }
      }
      for (const k of W.mf.keys()) if (!seen.has(k)) W.mf.delete(k);

      // 3) Preparation + warm start
      const act = [];
      for (const m of W.mf.values()) {
        const A = m.A, B = m.B;
        if ((isStatic(A) || A.sleep) && (isStatic(B) || B.sleep)) continue;
        act.push(m);
        for (const c of m.pts) {
          const rax = c.x - A.x, ray = c.y - A.y, rbx = c.x - B.x, rby = c.y - B.y;
          c.rax = rax; c.ray = ray; c.rbx = rbx; c.rby = rby;
          const rnA = cross(rax, ray, c.nx, c.ny), rnB = cross(rbx, rby, c.nx, c.ny);
          c.mn = 1 / (A.invM + B.invM + A.invI * rnA * rnA + B.invI * rnB * rnB);
          const tx = c.ny, ty = -c.nx;
          const rtA = cross(rax, ray, tx, ty), rtB = cross(rbx, rby, tx, ty);
          c.mt = 1 / (A.invM + B.invM + A.invI * rtA * rtA + B.invI * rtB * rtB);
          // Approach velocity BEFORE warm start (otherwise resting stacks look like impacts)
          const dvx = B.vx - B.w * rby - A.vx + A.w * ray, dvy = B.vy + B.w * rbx - A.vy - A.w * rax;
          const vn = dvx * c.nx + dvy * c.ny;
          c.bias = c.sep > 0 ? -c.sep * inv : W.cfg.beta * inv * Math.max(0, -c.sep - SLOP);
          if (vn < -1.2) { c.bias = Math.max(c.bias, -m.e * vn); }
          if (vn < -0.9 && !c.old) W.impacts.push({ A, B, v: -vn, x: c.x, y: c.y });
        }
      }
      // Pivot friction: a torque at most fric × load on the beam (load = sum of normal impulses from last step).
      // True friction — it can only brake, never straighten.
      const fric = [];
      for (const b of bs) if (b.fric && !b.sleep) fric.push({ b, load: 0, acc: 0 });
      if (fric.length) for (const m of act) for (const F of fric) if (m.A === F.b || m.B === F.b) for (const c of m.pts) F.load += c.pn;
      for (const F of fric) F.max = F.b.fric * F.load;
      // warm start (apply impulses from previous step)
      for (const m of act) {
        const A = m.A, B = m.B;
        for (const c of m.pts) {
          const tx = c.ny, ty = -c.nx;
          const px = c.pn * c.nx + c.pt * tx, py = c.pn * c.ny + c.pt * ty;
          A.vx -= A.invM * px; A.vy -= A.invM * py; A.w -= A.invI * cross(c.rax, c.ray, px, py);
          B.vx += B.invM * px; B.vy += B.invM * py; B.w += B.invI * cross(c.rbx, c.rby, px, py);
        }
      }
      // Drag joint (soft spring toward the finger)
      if (J && J.b.sleep) W.wake(J.b);
      if (J) {
        const b = J.b, c = Math.cos(b.a), s = Math.sin(b.a);
        J.rx = c * J.lx - s * J.ly; J.ry = s * J.lx + c * J.ly;
        const om = 2 * Math.PI * J.f, k = J.m * om * om, d = 2 * J.m * J.z * om;
        const gam = 1 / (h * (d + h * k)); J.gam = gam;
        const beta = h * k * gam;
        const k11 = b.invM + b.invI * J.ry * J.ry + gam, k12 = -b.invI * J.rx * J.ry, k22 = b.invM + b.invI * J.rx * J.rx + gam;
        const det = k11 * k22 - k12 * k12;
        J.K = [k22 / det, -k12 / det, k11 / det];
        J.cx = (b.x + J.rx - J.tx) * beta; J.cy = (b.y + J.ry - J.ty) * beta;
        J.maxI = J.maxF * h;
        J.ix *= 0.9; J.iy *= 0.9;
        b.vx += b.invM * J.ix; b.vy += b.invM * J.iy; b.w += b.invI * cross(J.rx, J.ry, J.ix, J.iy);
      }
      // Seesaw stops (one-sided angle limit). sd = -1: upper limit (w must decrease), sd = 1: lower limit
      const lim = [];
      for (const b of bs) if (b.limit && !b.sleep) {
        if (b.a > b.limit - 0.03) lim.push({ b, sd: -1, gap: b.limit - b.a, acc: 0 });
        else if (b.a < -b.limit + 0.03) lim.push({ b, sd: 1, gap: b.a + b.limit, acc: 0 });
      }
      for (const Lm of lim) { const vc = Lm.sd * Lm.b.w; if (vc < -0.4 && Lm.gap < 0.02) W.impacts.push({ A: Lm.b, B: Lm.b, v: -vc * 3, stop: true }); }

      // 4) Iterations
      for (let it = 0; it < (W.cfg.iter || ITER); it++) {
        for (const F of fric) {
          const b = F.b, o = F.acc;
          F.acc = clamp(o - b.w / b.invI, -F.max, F.max);
          b.w += (F.acc - o) * b.invI;
        }
        if (J) {
          const b = J.b;
          const vx = b.vx - b.w * J.ry, vy = b.vy + b.w * J.rx;
          const bx = -(vx + J.cx + J.gam * J.ix), by = -(vy + J.cy + J.gam * J.iy);
          let ix = J.K[0] * bx + J.K[1] * by, iy = J.K[1] * bx + J.K[2] * by;
          const ox = J.ix, oy = J.iy; J.ix += ix; J.iy += iy;
          const l = Math.hypot(J.ix, J.iy); if (l > J.maxI) { J.ix *= J.maxI / l; J.iy *= J.maxI / l; }
          ix = J.ix - ox; iy = J.iy - oy;
          b.vx += b.invM * ix; b.vy += b.invM * iy; b.w += b.invI * cross(J.rx, J.ry, ix, iy);
        }
        for (const Lm of lim) {
          const b = Lm.b, vc = Lm.sd * b.w;
          const target = Lm.gap > 0 ? -Lm.gap * inv : BETA * inv * -Lm.gap;
          let lam = (target - vc) / b.invI;
          const o = Lm.acc; Lm.acc = Math.max(0, o + lam); lam = Lm.acc - o;
          b.w += Lm.sd * lam * b.invI;
        }
        for (let mi = 0; mi < act.length; mi++) {
          const m = act[mi], A = m.A, B = m.B;
          for (const c of m.pts) {
            const tx = c.ny, ty = -c.nx;
            let dvx = B.vx - B.w * c.rby - A.vx + A.w * c.ray, dvy = B.vy + B.w * c.rbx - A.vy - A.w * c.rax;
            // friction
            const vt = dvx * tx + dvy * ty;
            let dpt = -vt * c.mt;
            const mx = m.mu * c.pn, ot = c.pt; c.pt = clamp(ot + dpt, -mx, mx); dpt = c.pt - ot;
            let px = dpt * tx, py = dpt * ty;
            A.vx -= A.invM * px; A.vy -= A.invM * py; A.w -= A.invI * cross(c.rax, c.ray, px, py);
            B.vx += B.invM * px; B.vy += B.invM * py; B.w += B.invI * cross(c.rbx, c.rby, px, py);
            // normal
            dvx = B.vx - B.w * c.rby - A.vx + A.w * c.ray; dvy = B.vy + B.w * c.rbx - A.vy - A.w * c.rax;
            const vn = dvx * c.nx + dvy * c.ny;
            let dpn = c.mn * (-vn + c.bias);
            const on = c.pn; c.pn = Math.max(on + dpn, 0); dpn = c.pn - on;
            px = dpn * c.nx; py = dpn * c.ny;
            A.vx -= A.invM * px; A.vy -= A.invM * py; A.w -= A.invI * cross(c.rax, c.ray, px, py);
            B.vx += B.invM * px; B.vy += B.invM * py; B.w += B.invI * cross(c.rbx, c.rby, px, py);
          }
        }
      }
      // Pivot friction cannot hold (seesaw is out of balance): do not let it sleep
      for (const F of fric) F.b.slipping = Math.abs(F.acc) >= F.max * 0.999 && F.load > 1e-9;
      // 5) Positions
      for (const b of bs) {
        if (isStatic(b) || b.sleep) continue;
        const v2 = b.vx * b.vx + b.vy * b.vy; if (v2 > 400) { const f = 20 / Math.sqrt(v2); b.vx *= f; b.vy *= f; }
        b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
        xf(b);
      }
      // 6) Sleep: islands of touching bodies fall asleep together
      if (!W.noSleep) sleepIslands(h);
    };

    function sleepIslands(h) {
      const bs = W.bodies, par = new Map();
      const find = b => { let r = b; while (par.get(r) !== r) r = par.get(r); let c = b; while (par.get(c) !== r) { const n = par.get(c); par.set(c, r); c = n; } return r; };
      for (const b of bs) {
        if (isStatic(b) || b.sleep) continue;
        par.set(b, b);
        const lin = b.vx * b.vx + b.vy * b.vy, ang = b.w * b.w;
        const hold = (W.dragJ && W.dragJ.b === b) || b.noSleep || b.slipping;

        if (!hold && lin < SLEEP_V * SLEEP_V && ang < SLEEP_W * SLEEP_W) b.still += h; else b.still = 0;
      }
      for (const m of W.mf.values()) {
        if (!par.has(m.A) || !par.has(m.B)) continue;
        const ra = find(m.A), rb = find(m.B); if (ra !== rb) par.set(ra, rb);
      }
      const minT = new Map();
      for (const b of par.keys()) { const r = find(b); minT.set(r, Math.min(minT.get(r) ?? 1e9, b.still)); }
      for (const b of par.keys()) if (minT.get(find(b)) > SLEEP_T) { b.sleep = true; b.vx = b.vy = b.w = 0; }
    }

    // Bodies touching a given body (via contacts)
    W.neighbors = function (b) {
      const r = [];
      for (const m of W.mf.values()) { if (m.A === b) r.push(m.B); else if (m.B === b) r.push(m.A); }
      return r;
    };
    return W;
  }

  /* ================= Wooden block rendering (pre-drawn sprites) ================= */
  function traceShape(ctx, sh, ppm) {
    ctx.beginPath();
    if (sh.type === "c") ctx.arc(0, 0, sh.r * ppm, 0, Math.PI * 2);
    else sh.v.forEach((p, i) => i ? ctx.lineTo(p[0] * ppm, -p[1] * ppm) : ctx.moveTo(p[0] * ppm, -p[1] * ppm));
    ctx.closePath();
  }
  function drawBlockSprite(type, sh, ppm, dpr) {
    const ext = sh.r * ppm + 6;
    const cv = document.createElement("canvas"); cv.width = cv.height = Math.ceil(ext * 2 * dpr);
    const c = cv.getContext("2d"); c.scale(dpr, dpr); c.translate(ext, ext);
    c.lineJoin = "round";
    // base color with soft sheen
    traceShape(c, sh, ppm);
    const g = c.createLinearGradient(-ext * .7, -ext * .7, ext * .7, ext * .7);
    g.addColorStop(0, type.light); g.addColorStop(.35, type.color); g.addColorStop(1, type.color);
    c.fillStyle = g; c.fill();
    // wood grain
    c.save(); traceShape(c, sh, ppm); c.clip();
    c.strokeStyle = "rgba(90,50,10,.13)"; c.lineWidth = Math.max(1, ppm * .018);
    for (let i = -4; i <= 4; i++) {
      c.beginPath();
      const y0 = i * ppm * .17;
      for (let x = -ext; x <= ext; x += 6) c.lineTo(x, y0 + Math.sin(x * .045 + i * 1.7) * ppm * .03);
      c.stroke();
    }
    if (type.id === "roller") { // growth rings on the end of the cylinder
      c.strokeStyle = "rgba(90,50,10,.16)";
      for (let r = .14; r < .5; r += .12) { c.beginPath(); c.arc(0, 0, r * ppm, 0, 7); c.stroke(); }
    }
    c.restore();
    // outline
    traceShape(c, sh, ppm);
    c.lineWidth = Math.max(2.5, ppm * .045); c.strokeStyle = type.dark; c.stroke();
    // inner highlight along top-left edge
    c.save(); traceShape(c, sh, ppm); c.clip();
    c.translate(-ppm * .05, ppm * .05);
    traceShape(c, sh, ppm); c.lineWidth = ppm * .07; c.strokeStyle = "rgba(255,255,255,.35)"; c.stroke();
    c.restore();
    return { cv, ext };
  }

  /* ================= CSS ================= */
  Game.css("css-balance-tower", `
    .bt{position:absolute;inset:0;overflow:hidden;touch-action:none;background:#fbf1dc}
    .bt canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
    .bt-btn{position:absolute;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));
      width:clamp(56px,8.5vh,78px);aspect-ratio:1;border-radius:50%;font-family:var(--emoji);line-height:1;background:var(--card);
      box-shadow:0 6px 0 rgba(31,58,95,.25);font-size:clamp(26px,4.2vh,38px);display:flex;align-items:center;justify-content:center;padding:0}
    .bt-btn:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .bt-clear{right:max(14px,env(safe-area-inset-right,0px))}
    .bt-say{right:calc(max(14px,env(safe-area-inset-right,0px)) + clamp(56px,8.5vh,78px) + 14px);background:var(--sun);box-shadow:0 6px 0 #d9a21a}
    .bt-say:active{box-shadow:0 2px 0 #d9a21a}
    .bt-clear.bt-sweep{animation:bt-sweep .6s ease-in-out}
    @keyframes bt-sweep{30%{transform:rotate(-25deg)}70%{transform:rotate(25deg)}}
    @media (prefers-reduced-motion:reduce){.bt-clear.bt-sweep{animation:none}}
  `);

  /* ================= Game ================= */
  let root, cv, ctx, alive, timers, raf, W, L, beam, sprites, flyers, sweep;
  let lastT, acc, pointer, frameMs, goal, stats, snd, releaseFollow, zoom = 1;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

  /* ---------- Sound (synth) ---------- */
  function createSound() {
    let a; try { a = Game.audio(); } catch (e) { return null; }
    const master = a.createGain(); master.gain.value = 0.9; master.connect(a.destination);
    const n = a.sampleRate, nb = a.createBuffer(1, n, n), d = nb.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // Creak sound: irregular tiny ticks, each a damped resonance — like wood rubbing against wood
    const cr = a.createBuffer(1, n * 2, n), cd = cr.getChannelData(0);
    let t = 0;
    while (t < n * 2 - 2000) {
      const f = 520 + Math.random() * 380, amp = .4 + Math.random() * .6, len = 900;
      for (let i = 0; i < len && t + i < cd.length; i++) cd[t + i] += Math.sin(i / n * f * 6.283) * Math.exp(-i / 160) * amp;
      t += (n / (28 + 30 * (0.5 + 0.5 * Math.sin(t / n * 9)))) * (0.6 + Math.random() * 0.8) | 0;
    }
    return { a, master, nb, cr, last: 0, active: 0, creak: null };
  }
  function clunk(strength, pitch) {
    if (!snd) return;
    const { a, master, nb } = snd, t = a.currentTime;
    if (t - snd.last < 0.025) return; snd.last = t;
    const s = clamp(strength, 0, 1), vol = 0.05 + 0.5 * s;
    // wood: short tone with fast decay + tiny noise click
    const f0 = (430 + Math.random() * 60) * pitch;
    const o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .82, t + .07);
    const dec = .07 + .06 * s;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dec);
    o.connect(g).connect(master); o.start(t); o.stop(t + dec + .02);
    const o2 = a.createOscillator(), g2 = a.createGain();
    o2.frequency.value = f0 * 2.7; g2.gain.setValueAtTime(vol * .25, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .035);
    o2.connect(g2).connect(master); o2.start(t); o2.stop(t + .05);
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), gn = a.createGain();
    src.buffer = nb; bp.type = "bandpass"; bp.frequency.value = 2400 * pitch; bp.Q.value = 1.2;
    gn.gain.setValueAtTime(vol * .5, t); gn.gain.exponentialRampToValueAtTime(.0001, t + .025);
    src.connect(bp).connect(gn).connect(master); src.start(t, Math.random() * .8, .04);
  }
  function creak(speed) {
    if (!snd) return;
    const { a, master } = snd;
    if (!snd.creak) {
      if (speed < 0.04) return;
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = snd.cr; src.loop = true; f.type = "bandpass"; f.frequency.value = 800; f.Q.value = 2;
      g.gain.value = 0; src.connect(f).connect(g).connect(master); src.start();
      snd.creak = { src, g, f };
    }
    const k = snd.creak, t = a.currentTime;
    const target = speed < 0.03 ? 0 : clamp((speed - 0.03) * 0.4, 0, 0.07);
    k.g.gain.setTargetAtTime(target, t, 0.08);
    k.src.playbackRate.setTargetAtTime(0.7 + clamp(speed * 3, 0, 1.5) * 0.4, t, 0.1);
  }
  function chime() {
    if (!snd) return;
    const { a, master } = snd, t0 = a.currentTime;
    [784, 988, 1175, 1568].forEach((f, i) => {
      const t = t0 + i * 0.11;
      [[1, .22], [2.76, .05], [5.4, .02]].forEach(([m, v]) => {
        const o = a.createOscillator(), g = a.createGain();
        o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01);
        g.gain.exponentialRampToValueAtTime(.0001, t + 1.4 / m);
        o.connect(g).connect(master); o.start(t); o.stop(t + 1.5);
      });
    });
  }
  function thud() {
    if (!snd) return;
    const { a, master, nb } = snd, t = a.currentTime;
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + .35);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .45);
    o.connect(g).connect(master); o.start(t); o.stop(t + .5);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain();
    s.buffer = nb; f.type = "lowpass"; f.frequency.value = 700;
    gn.gain.setValueAtTime(.35, t); gn.gain.exponentialRampToValueAtTime(.0001, t + .3);
    s.connect(f).connect(gn).connect(master); s.start(t, 0, .35);
  }
  function whoosh(sec) { // broom whoosh
    if (!snd) return;
    const { a, master, nb } = snd, t = a.currentTime;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = nb; s.loop = true; f.type = "bandpass"; f.Q.value = 1.5;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2200, t + sec);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + sec * .3); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + sec + .05);
  }
  function pluck(up) { // pick up / drop
    if (!snd) return;
    const { a, master } = snd, t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(up ? 420 : 620, t); o.frequency.exponentialRampToValueAtTime(up ? 680 : 380, t + .08);
    g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12);
    o.connect(g).connect(master); o.start(t); o.stop(t + .14);
  }

  /* ---------- Layout ---------- */
  function layout() {
    const Wd = root.clientWidth, Ht = root.clientHeight;
    const cs = getComputedStyle(root);
    const sL = parseFloat(cs.getPropertyValue("--sl")) || 0, sR = parseFloat(cs.getPropertyValue("--sr")) || 0;
    const sT = parseFloat(cs.getPropertyValue("--st")) || 0, sB = parseFloat(cs.getPropertyValue("--sb")) || 0;
    const land = Wd > Ht * 1.05;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // Top button row (🏠 from menu, 🔊 and 🧹): measure real buttons so trays always start below them
    let topBar = Ht * .02 + sT + clamp(Ht * .085, 56, 78);
    for (const k of [document.getElementById("home"), ...root.querySelectorAll(".bt-btn")]) {
      if (!k || k.hidden) continue;
      const r = k.getBoundingClientRect(); if (r.height) topBar = Math.max(topBar, r.bottom);
    }
    topBar += 6; // button shadows
    const o = { Wd, Ht, dpr, land, slots: [], topBar };
    // Tray: rounded panel with slots (cols × rows) for blocks, in the order listed in BLOCKS
    const tray = (x, y, w, h, cols, rows, from) => {
      const pad = 8, sw = (w - 2 * pad) / cols, sh = (h - 2 * pad) / rows;
      for (let i = 0; i < cols * rows; i++) o.slots.push({ kind: "block", t: BLOCKS[from + i], x: x + pad + (i % cols) * sw, y: y + pad + (i / cols | 0) * sh, w: sw, h: sh });
      return { x, y, w, h };
    };
    if (land) {
      // Two trays with three blocks each, one on each side, vertically centered below the button row
      const tw = clamp(Wd * .1, 100, 136);
      const y0 = topBar + 14, y1 = Ht - sB - 12;
      const th = Math.min(y1 - y0, 3 * 150 + 16), ty = y0 + (y1 - y0 - th) / 2;
      const xl = sL + 10, xr = Wd - sR - 10 - tw;
      o.trays = [tray(xl, ty, tw, th, 1, 3, 0), tray(xr, ty, tw, th, 1, 3, 3)];
      o.playL = xl + tw + 10; o.playR = xr - 10;
      o.floorY = Ht - sB - Math.max(18, Ht * .035);
    } else {
      // One tray at bottom: two rows with three large slots, horizontally centered
      const rh = clamp(Ht * .085, 68, 84), ww = Math.min(Wd - sL - sR - 16, 560);
      const th = 2 * rh + 16, ty = Ht - sB - 8 - th, x0 = sL + (Wd - sL - sR - ww) / 2;
      o.trays = [tray(x0, ty, ww, th, 3, 2, 0)];
      o.playL = sL + 4; o.playR = Wd - sR - 4;
      o.floorY = ty - 14;
    }
    const pw = o.playR - o.playL, ph = o.floorY - (topBar + 4);
    o.ppm0 = Math.max(84, Math.min(pw / 10, ph / 7.4, 120)); // pixels per unit at zoom 1
    o.ppm = o.ppm0;                                          // ... and right now (ppm0 × zoom), set by camera
    o.cx = (o.playL + o.playR) / 2;
    o.halfW = pw / 2 / o.ppm0;                // half width of play area in world units
    o.topY = (o.floorY - topBar) / o.ppm0;    // bottom of top button row in world units (at zoom 1)
    o.beamL = Math.min(6.4, o.halfW * 2 - 0.3);
    o.pivotY = (o.beamL / 2) * Math.sin(BEAM_MAX) + (BEAM_T / 2) * Math.cos(BEAM_MAX) + 0.015;
    return o;
  }
  const toScreen = (x, y) => [L.cx + x * L.ppm, L.floorY - y * L.ppm];
  const toWorld = (px, py) => [(px - L.cx) / L.ppm, (L.floorY - py) / L.ppm];

  /* ---------- Build world ---------- */
  function buildStatics() {
    // remove old static objects and beam (preserve angle)
    let a0 = 0, w0 = 0;
    if (beam) { a0 = beam.a; w0 = beam.w; W.remove(beam); }
    W.statics.forEach(b => W.remove(b)); W.statics = [];
    const floor = W.add(box(200, 4), 0, -2, 0, { static: true, mu: 0.75, edge: true });
    const wallL = W.add(box(4, 200), -L.halfW - 2, 100, 0, { static: true, mu: 0.3, edge: true });
    const wallR = W.add(box(4, 200), L.halfW + 2, 100, 0, { static: true, mu: 0.3, edge: true });
    const fw = Math.min(1.5, L.pivotY * 1.5);
    const base = W.add(poly([[-fw / 2, 0], [fw / 2, 0], [0, L.pivotY - BEAM_T / 2 - 0.04]]), 0, 0, 0, { static: true, mu: 0.6 });
    // poly() shifts to center of mass — place it back so its bottom rests on the floor
    base.y = -base.s.v[0][1]; W.xf(base); base.kind = "base";
    W.statics = [floor, wallL, wallR, base];
    const beamMass = 8;
    beam = W.add(box(L.beamL, BEAM_T), 0, L.pivotY, a0, { m: beamMass, pin: true, mu: 0.8, ad: BEAM_DAMP, kind: "beam" });
    beam.fric = BEAM_FRIC; beam.limit = BEAM_MAX; beam.w = w0; beam.noSleep = false;
    W.filter = (A, B) => {
      if ((A === beam && B === base) || (B === beam && A === base)) return false;
      if (A.ghost || B.ghost) return false; // new block from tray floats through everything until released
      if (A.flying || B.flying) return false;
      return true;
    };
    // keep bodies within the new walls
    for (const b of W.bodies) if (!W.statics.includes(b) && b !== beam) {
      const r = b.s.r; b.x = clamp(b.x, -L.halfW + r * .7, L.halfW - r * .7); if (b.y < r) b.y = r + .05; W.wake(b); W.xf(b);
    }
  }
  function createBody(kind, t, x, y, a = 0) {
    const b = W.add(t.shape(), x, y, a, { mu: t.id === "roller" ? 0.7 : 0.62, ad: t.id === "roller" ? 0.9 : 0.1, kind: "block", data: t });
    b.born = performance.now();
    return b;
  }
  const userBodies = () => W.bodies.filter(b => b.kind === "block");

  /* ---------- Presets (deep links) ---------- */
  function setupPreset(deep) {
    const cube = BLOCKS[0], s = 1.15;
    const atop = (x, h) => L.pivotY + BEAM_T / 2 + h; // height above beam top when horizontal
    if (deep === "tower" || deep === "tall") {
      // If there's room on the floor beside the seesaw, place the tower there; otherwise center on beam.
      // 'tall' is a tower taller than the screen at zoom 1: camera zooms out.
      const n = deep === "tall" ? 9 : 6, free = L.halfW - L.beamL / 2;
      if (free > 1.5) { const x = -(L.beamL / 2 + free / 2); for (let i = 0; i < n; i++) createBody("block", cube, x, s / 2 + i * s); }
      else for (let i = 0; i < n; i++) createBody("block", cube, 0, atop(0, s / 2 + i * s));
      if (deep === "tall") userBodies().forEach(b => b.child = true); // counts as child's own tower
    } else if (deep === "tip") {
      // two cubes at far left: seesaw tips all the way down
      const x = -(L.beamL / 2 - .7);
      for (let i = 0; i < 2; i++) createBody("block", cube, x, atop(x, s / 2 + i * s) + 0.2);
    } else if (deep === "level") {
      // one cube on each side, equidistant: balanced
      const x = Math.min(L.beamL / 2 - .7, 1.6);
      createBody("block", cube, -x, atop(-x, s / 2)); createBody("block", cube, x, atop(x, s / 2));
    } else if (deep === "tilted") {
      // one cube at far left, two at far right: tips right
      const x = L.beamL / 2 - .7;
      createBody("block", cube, -x, atop(-x, s / 2));
      for (let i = 0; i < 2; i++) createBody("block", cube, x, atop(x, s / 2 + i * s));
    } else if (deep === "lever") {
      // lever principle: two cubes half as far out on the left balance one at far right
      const x = L.beamL / 2 - .7;
      for (let i = 0; i < 2; i++) createBody("block", cube, -x / 2, atop(-x / 2, s / 2 + i * s));
      createBody("block", cube, x, atop(x, s / 2));
    } else if (deep === "fall") {
      // A tower near the edge of the seesaw: seesaw begins to tip and tower falls unless the child helps
      const x = Math.min(L.beamL / 2 - .7, 1.25);
      for (let i = 0; i < 5; i++) createBody("block", cube, x, atop(x, s / 2 + i * s));
    }
  }

  /* ---------- Camera ---------- */
  // The floor stays at the bottom of the stage. If the tower (or star) grows toward the button row, the camera
  // smoothly zooms out so the whole tower stays visible — up to ZOOM_MIN. It slowly zooms back in.
  function updateCamera(dt) {
    let top = goal.towerDone ? 0 : goal.mark + 0.75;
    for (const b of W.bodies) {
      if (b.kind !== "block" || b.ghost || (pointer && pointer.b === b)) continue;
      top = Math.max(top, b.aabb[3] + 1.5); // room for one more block on top
    }
    const target = clamp(L.topY / Math.max(top, 0.1), ZOOM_MIN, 1);
    // out: quick (~0.4 s), in: calm (~1.5 s) and not while the child holds a block
    const k = target < zoom ? 2.5 : (pointer && pointer.b ? 0 : 0.7);
    zoom += (target - zoom) * Math.min(1, dt * k);
    if (Math.abs(target - zoom) < 1e-4) zoom = target;
    L.ppm = L.ppm0 * zoom;
  }
  // Highest world height currently visible (bottom of button row). Blocks cannot be lifted higher
  // so the tower never grows beyond what the camera can show.
  const visibleTop = () => L.topY * L.ppm0 / L.ppm;
  const markStart = () => Math.min(4.7, L.topY - 0.8);
  const markMax = () => L.topY / ZOOM_MIN - 1.25; // highest star: visible at max zoom-out and reachable by a cube

  /* ---------- Goals and celebration ---------- */
  function createGoal() {
    return { mark: markStart(), towerDone: false, lowT: 0, towerT: 0, levelT: 0, levelReady: true, levelSig: "", lastCelebrate: 0,
      next: 0, idle: performance.now(), redT: 0, saved: 0, lastFall: -1e9, falls: [], smile: 0, lastHelp: -1e9 };
  }
  const GOALS = [["bal-goal-level", "Kan du få vippen helt lige?"], ["bal-goal-tower", "Kan du bygge et højt tårn helt op til stjernen?"]];
  function speakGoal(i) {
    const m = GOALS[(i ?? goal.next) % GOALS.length]; if (i === undefined) goal.next++;
    Game.say(m[1], null, m[0]); goal.idle = performance.now();
  }
  function praise() { const i = Math.random() * 5 | 0; return ["praise-" + i, ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"][i]]; }

  // Which bodies are resting on the seesaw (directly or via other blocks)?
  function onBeam() {
    const res = new Set([beam]), q = [beam];
    while (q.length) { const b = q.pop(); for (const n of W.neighbors(b)) if (!res.has(n) && n.invM > 0 && n.kind && !(pointer && pointer.b === n)) { res.add(n); q.push(n); } }
    res.delete(beam); return [...res];
  }

  // Torque about the pivot from everything on the seesaw: mass × horizontal arm (gravity G cancels out).
  // net > 0: left side is heavier. ratio = |net| / sum of |torques| (0 = perfect balance, 1 = one side only).
  function torque(on = onBeam()) {
    let net = 0, sum = 0;
    for (const b of on) { const t = -b.m * (b.x - beam.x); net += t; sum += Math.abs(t); }
    return { net, sum, ratio: sum > 1e-9 ? Math.abs(net) / sum : 1 };
  }

  function updateGoal(dt) {
    const now = performance.now();
    const on = onBeam();
    const left = on.filter(b => b.x < -0.2), right = on.filter(b => b.x > 0.2);
    const angle = Math.abs(beam.a), still = Math.abs(beam.w) < 0.03;
    // Balanced: something on each side, torques nearly cancel, and beam is horizontal and still.
    // No cheating: 1 block vs 2 at equal distance gives ratio 1/3 and never counts.
    const tq = torque(on);
    goal.ratio = tq.ratio;
    const level = left.length && right.length && tq.ratio < LEVEL_LIMIT && angle < 2 * Math.PI / 180 && still;
    if (level) goal.levelT += dt; else goal.levelT = 0;
    const sig = on.map(b => b.id).sort().join(",");
    if (angle > 4 * Math.PI / 180 || (sig !== goal.levelSig && !level)) goal.levelReady = true;
    goal.smile += ((level ? 1 : angle < 5 * Math.PI / 180 ? .4 : 0) - goal.smile) * Math.min(1, dt * 4);
    if (goal.levelT >= LEVEL_TIME && goal.levelReady) {
      goal.levelReady = false; goal.levelSig = sig; goal.levelT = 0;
      celebrateLevel();
    }

    // Tall tower: a resting block reaching up to the star
    let tall = null;
    let highest = 0;
    for (const b of userBodies()) {
      if (pointer && pointer.b === b) continue;
      highest = Math.max(highest, b.aabb[3]);
      if (!goal.towerDone && b.child && b.aabb[3] >= goal.mark && (b.sleep || Math.hypot(b.vx, b.vy) < .25) && b.aabb[1] > 0.3) tall = tall || b;
    }
    if (tall) goal.towerT += dt; else goal.towerT = 0;
    if (goal.towerT > 1.0) { goal.towerT = 0; celebrateTower(tall); }
    // If the tower toppled or was cleared, reset the star back to the first target
    if (goal.mark > markStart() + 0.01 || goal.towerDone) {
      if (highest < markStart() - 1.2) goal.lowT += dt; else goal.lowT = 0;
      if (goal.lowT > 2.5) { goal.mark = markStart(); goal.towerDone = false; goal.lowT = 0; }
    }

    // Help: seesaw tipping with a tower on it
    // a > 0 rotates counter-clockwise: left end goes down
    const lowSide = beam.a > 0 ? left : right;
    const tallOn = on.some(b => b.aabb[3] - L.pivotY > 2.4);
    if (angle > 9 * Math.PI / 180 && Math.abs(beam.w) > 0.02 && lowSide.some(b => b.aabb[3] - L.pivotY > 2.4) && now - goal.lastHelp > 20000 && !Game.isTalking()) {
      goal.lastHelp = now; goal.saving = now;
      Game.say("Hov! Vippen tipper. Læg noget på den anden side!", null, "bal-save");
    }
    if (goal.saving && now - goal.saving > 1500 && now - goal.saving < 15000 && angle < BEAM_MAX - 3 * Math.PI / 180 && Math.abs(beam.w) < 0.01 && tallOn && left.length && right.length) {
      goal.saving = 0; goal.levelReady = false; goal.levelSig = sig;
      later(() => { chime(); const [sx, sy] = toScreen(0, L.pivotY); Game.burst(sx, sy); Game.say("Puh! Du reddede tårnet!", null, "bal-saved"); }, 100);
    }
    if (goal.saving && now - goal.saving > 15000) goal.saving = 0;

    // Quiet for a while -> suggest a goal (less and less frequently)
    const pause = 35000 + goal.next * 15000;
    if (now - goal.idle > pause && !pointer && !Game.isTalking() && goal.next < 8) speakGoal();
  }

  function celebrateLevel() {
    goal.idle = performance.now(); goal.levelCount = (goal.levelCount || 0) + 1;
    chime();
    const [sx, sy] = toScreen(0, L.pivotY);
    Game.burst(sx, sy - 20);
    later(() => Game.burst(sx - L.beamL * L.ppm * .3, sy - 30, "⭐✨⭐✨"), 180);
    later(() => Game.burst(sx + L.beamL * L.ppm * .3, sy - 30, "⭐✨⭐✨"), 300);
    const r = praise();
    later(() => Game.say("Ahh! Nu er vippen helt lige! " + r[1], null, ["bal-level", r[0]]), 500);
  }
  function celebrateTower(b) {
    goal.idle = performance.now();
    Game.sfx.fanfare();
    const [sx, sy] = toScreen(L.halfW - 0.5, goal.mark);
    Game.burst(sx, sy);
    const [bx, by] = toScreen(b.x, b.aabb[3]); Game.burst(bx, by, "⭐✨🌟✨");
    goal.glint = 1;
    const r = praise();
    Game.say("Wow! Sikke et højt tårn! " + r[1], null, ["bal-tall", r[0]]);
    // next time slightly higher — camera zooms out so the new star stays visible. If at top, goal is complete.
    if (goal.mark >= markMax() - 0.01) goal.towerDone = true;
    else goal.mark = Math.min(Math.max(goal.mark, b.aabb[3]) + 1.15, markMax());
  }

  /* ---------- Toppling ---------- */
  function registerImpacts(imp) {
    const now = performance.now();
    for (const it of imp) for (const b of [it.A, it.B]) {
      if (!b.kind || b.kind === "beam") continue;
      if (b.restY !== undefined && b.restY > 0.9 && b.aabb[1] < b.restY - 0.7 && it.v > 2.2) {
        if (!goal.falls.some(f => f.b === b)) goal.falls.push({ b, t: now });
        b.restY = undefined;
      }
    }
    goal.falls = goal.falls.filter(f => now - f.t < 1200);
    if (goal.falls.length >= 3 && now - goal.lastFall > 9000) {
      goal.lastFall = now; goal.falls = [];
      thud();
      const lines = [["bal-fall-0", "Bum! Hov, det væltede. Vi bygger igen!"], ["bal-fall-1", "Bum! Sikke et brag! Vi bygger bare igen."], ["bal-fall-2", "Hov! Alle klodserne faldt ned. Det var sjovt!"]];
      const l = lines[(goal.fallN++) % 3];
      later(() => Game.say(l[1], null, l[0]), 350);
      goal.saving = 0;
    }
  }

  /* ---------- Pointer ---------- */
  function hit(px, py) {
    const [x, y] = toWorld(px, py), tol = 16 / L.ppm;
    let best = null, bd = 1e9;
    for (let i = W.bodies.length - 1; i >= 0; i--) {
      const b = W.bodies[i];
      if (!(b.kind === "block" || b.kind === "beam") || b.flying) continue;
      const d = distanceToBody(b, x, y);
      const t = b.kind === "beam" ? 0 : tol;
      if (d <= t && d < bd - 1e-6) { best = b; bd = d; if (d <= 0) break; }
    }
    return best;
  }
  function distanceToBody(b, x, y) { // signed: negative inside body
    if (b.s.type === "c") return Math.hypot(x - b.x, y - b.y) - b.s.r;
    let mx = -1e9;
    for (let i = 0; i < b.wv.length; i++) mx = Math.max(mx, b.wn[i][0] * (x - b.wv[i][0]) + b.wn[i][1] * (y - b.wv[i][1]));
    return mx;
  }
  function slotAt(px, py) { return L.slots.find(s => px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h); }
  const inTray = (px, py) => L.trays.some(r => px >= r.x - 4 && px <= r.x + r.w + 4 && py >= r.y - 4 && py <= r.y + r.h + 4);

  function startDrag(b, px, py, fromTray) {
    const [x, y] = toWorld(px, py);
    const isBeam = b === beam;
    let lx = 0, ly = 0;
    if (isBeam) { const c = Math.cos(-b.a), s = Math.sin(-b.a), dx = x - b.x, dy = y - b.y; lx = c * dx - s * dy; ly = s * dx + c * dy; }
    pointer.b = b; pointer.off = isBeam ? [0, 0] : [b.x - x, b.y - y];
    b.child = true; // counts toward "tall tower"
    W.wake(b);
    W.dragJ = { b, lx, ly, tx: b.x, ty: b.y, ix: 0, iy: 0, f: isBeam ? 2.2 : 8, z: isBeam ? 1 : 0.85,
      m: isBeam ? 12 : b.m, maxF: isBeam ? 160 : b.m * G * 30 };
    if (!isBeam) { b.noGrav = true; b.holdA = b.a; b.ghost = fromTray; }
    for (const n of W.neighbors(b)) W.wake(n);
  }
  // Block is released: it gets a brief moment to catch up to where the finger let go (at most 0.25 s), then the spring lets go
  function endReleaseFollow() {
    const e = releaseFollow; releaseFollow = null; if (!e || !W) return;
    if (W.dragJ && W.dragJ.b === e.b) W.dragJ = null;
    const b = e.b; b.noGrav = false; delete b.holdA;
    // gentle placement: toddlers want to set the block down, not fling it
    b.vx *= .4; b.vy *= .4; b.w *= .4;
    const sp = Math.hypot(b.vx, b.vy); if (sp > 3.5) { b.vx *= 3.5 / sp; b.vy *= 3.5 / sp; }
  }
  function releaseDrag(px, py) {
    const b = pointer.b; if (!b) return;
    if (b === beam) W.dragJ = null;
    if (b !== beam) {
      // released over the tray (or outside play area) -> fly back to tray
      if (inTray(px, py)) { W.dragJ = null; flyHome(b, 0); pluck(false); }
      else if (b.ghost) {
        // a new block still floating: lands right under the finger (even on a fast drag)
        const [fx, fy] = toWorld(px, py); b.x = fx + pointer.off[0]; b.y = fy + pointer.off[1];
        const hw = (b.aabb[2] - b.aabb[0]) / 2, hh = (b.aabb[3] - b.aabb[1]) / 2;
        b.x = clamp(b.x, -L.halfW + hw + .02, L.halfW - hw - .02); b.y = clamp(b.y, hh + .05, Math.max(hh + .05, visibleTop() - hh));
        W.xf(b);
        // if overlapping something, lift it above and let it drop
        for (let i = 0; i < 60 && W.overlap(b, 0); i++) { b.y += 0.1; W.xf(b); }
        b.vx = b.vy = 0; b.ghost = false; W.dragJ = null; b.noGrav = false; delete b.holdA;
        // tower is so tall that the block can't be seen on top: fly back to tray
        if (b.aabb[3] > visibleTop() + 0.05) { flyHome(b, 0); pluck(false); }
      } else if (W.dragJ && W.dragJ.b === b) { releaseFollow = { b, t: 0 }; }
    }
    pointer.b = null;
  }

  function onDown(e) {
    if (pointer && pointer.id !== undefined && pointer.id !== e.pointerId) return; // one finger at a time
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    endReleaseFollow();
    pointer = { id: e.pointerId, x0: px, y0: py, px, py, t0: performance.now(), b: null, maxMove: 0, from: null };
    goal.idle = performance.now();
    const s = slotAt(px, py);
    if (s) {
      if (userBodies().length >= MAX_BODIES) removeOldest();
      const [x, y] = toWorld(px, py);
      const b = createBody(s.kind, s.t, x, y);
      b.ghost = true;
      pointer.from = "tray";
      startDrag(b, px, py, true);
      pointer.off = [0, 0];
      pluck(true);
      return;
    }
    const b = hit(px, py);
    if (b) { startDrag(b, px, py, false); if (b !== beam) pluck(true); pointer.from = "stage"; }
  }
  function onMove(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const r = cv.getBoundingClientRect();
    pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top;
    pointer.maxMove = Math.max(pointer.maxMove, Math.hypot(pointer.px - pointer.x0, pointer.py - pointer.y0));
  }
  function onUp(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const p = pointer, b = p.b, shortTap = performance.now() - p.t0 < 280 && p.maxMove < 14;
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (b && shortTap && p.from === "stage") {
      W.dragJ = null; b.noGrav = false; delete b.holdA; p.b = null;
      if (b !== beam) hop(b);
      else clunk(.3, .7);
    } else if (b) releaseDrag(px, py);
    pointer = null;
  }

  // Short tap: block hops and rotates 90°.
  function hop(b) {
    W.wake(b); for (const n of W.neighbors(b)) W.wake(n);
    const q = Math.PI / 2;
    const target = Math.round(b.a / q) * q + q;
    b.hop = { t: 0, T: 0.32, a0: b.a, a1: target, x0: b.x, y0: b.y };
    b.noGrav = true;
    W.dragJ = { b, lx: 0, ly: 0, tx: b.x, ty: b.y, ix: 0, iy: 0, f: 7, z: 0.9, m: b.m, maxF: b.m * G * 25, hop: true };
    pluck(true);
  }

  /* ---------- Clearing ---------- */
  function slotFor(b) { return L.slots.find(s => s.t === b.data); }
  function flyHome(b, delay) {
    const s = slotFor(b); if (!s) { W.remove(b); return; }
    W.remove(b);
    const [sx, sy] = toScreen(b.x, b.y);
    flyers.push({ b, t: -delay, T: RM.matches ? 0.2 : 0.55, sx, sy, sa: b.a, ex: s.x + s.w / 2, ey: s.y + s.h / 2 });
  }
  function clearStage() {
    const all = userBodies();
    const btn = root.querySelector(".bt-clear"); btn.classList.remove("bt-sweep"); void btn.offsetWidth; btn.classList.add("bt-sweep");
    endReleaseFollow(); if (pointer && pointer.b) { W.dragJ = null; pointer.b = null; }
    if (!all.length) { Game.say("Her er allerede ryddet op!", null, "bal-already-clear"); return; }
    whoosh(0.9);
    all.sort((p, q) => p.x - q.x).forEach((b, i) => flyHome(b, RM.matches ? 0 : i * 0.035));
    sweep = RM.matches ? null : { t: 0, T: 0.9 };
    W.wake(beam);
    goal.saving = 0; goal.mark = markStart(); goal.towerDone = false;
    later(() => Game.say("Så er der ryddet op!", null, "bal-clear"), RM.matches ? 300 : 900);
  }
  function removeOldest() {
    const k = userBodies().filter(b => !(pointer && pointer.b === b)).sort((p, q) => p.born - q.born)[0];
    if (k) flyHome(k, 0);
  }

  /* ---------- Rendering ---------- */
  function drawBackground(c) {
    const { Wd, Ht, floorY } = L;
    // wall
    const g = c.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, "#fff7e6"); g.addColorStop(1, "#fde7c4");
    c.fillStyle = g; c.fillRect(0, 0, Wd, floorY);
    c.fillStyle = "rgba(255,214,165,.32)";
    for (let x = 0; x < Wd; x += 64) c.fillRect(x, 0, 26, floorY);
    // window with sky (decorative)
    const vw = Math.min(L.ppm0 * 2.2, Wd * .22), vx = L.cx + L.halfW * L.ppm0 * .55 - vw / 2, vy = Math.max(Ht * .1, L.topBar + 30);
    if (L.land) {
      c.fillStyle = "#cfeefe"; rr(c, vx, vy, vw, vw * .8, 14); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(vx + vw * .35, vy + vw * .35, vw * .12, 0, 7); c.arc(vx + vw * .5, vy + vw * .3, vw * .15, 0, 7); c.arc(vx + vw * .65, vy + vw * .36, vw * .11, 0, 7); c.fill();
      c.strokeStyle = "#d8b98b"; c.lineWidth = 8; rr(c, vx, vy, vw, vw * .8, 14); c.stroke();
      c.beginPath(); c.moveTo(vx + vw / 2, vy); c.lineTo(vx + vw / 2, vy + vw * .8); c.moveTo(vx, vy + vw * .4); c.lineTo(vx + vw, vy + vw * .4); c.lineWidth = 5; c.stroke();
    }
    // baseboard and wooden floor
    c.fillStyle = "#fffaf0"; c.fillRect(0, floorY - 12, Wd, 12);
    c.fillStyle = "#e2c9a0"; c.fillRect(0, floorY - 3, Wd, 3);
    const fg = c.createLinearGradient(0, floorY, 0, Ht);
    fg.addColorStop(0, "#e9cf9f"); fg.addColorStop(1, "#d9b77f");
    c.fillStyle = fg; c.fillRect(0, floorY, Wd, Ht - floorY);
    c.fillStyle = "rgba(150,105,55,.18)";
    for (let x = 0; x < Wd; x += 90) c.fillRect(x, floorY, 2, Ht - floorY);
    // rug under the play area
    const tl = L.cx - L.halfW * L.ppm - 4, tr = L.cx + L.halfW * L.ppm + 4, th = Math.min(16, (Ht - floorY) * .6 + 6);
    const colors = ["#ff9aa2", "#ffd6a5", "#caffbf", "#9bf6ff", "#bdb2ff"];
    c.save(); rr(c, tl, floorY - 2, tr - tl, th, 8); c.clip();
    for (let i = 0, x = tl; x < tr; i++, x += 34) { c.fillStyle = colors[i % 5]; c.fillRect(x, floorY - 2, 34, th); }
    c.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

  function drawMark(c) {
    if (goal.towerDone) return;
    const [, y] = toScreen(0, goal.mark), x0 = L.cx - L.halfW * L.ppm + 8, x1 = L.cx + L.halfW * L.ppm - 8;
    c.save();
    c.setLineDash([14, 12]); c.lineWidth = 4; c.strokeStyle = "rgba(255,170,30,.55)";
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1 - 40, y); c.stroke();
    c.setLineDash([]);
    const gl = goal.glint || 0, s = 40 + gl * 16;
    c.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("⭐", x1 - 18, y);
    c.restore();
  }

  function drawBase(c) {
    const [px, py] = toScreen(0, 0), ppm = L.ppm;
    const top = toScreen(0, L.pivotY);
    const fw = Math.min(1.5, L.pivotY * 1.5) * ppm;
    c.save();
    c.beginPath(); c.moveTo(px - fw / 2, py); c.lineTo(px + fw / 2, py); c.lineTo(px, top[1] + BEAM_T / 2 * ppm + 2); c.closePath();
    c.fillStyle = "#4d96ff"; c.fill(); c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "#2a63b8"; c.stroke();
    // face: smiles more the more level the seesaw is
    const fy = py - (L.pivotY - BEAM_T / 2) * ppm * .38, s = Math.min(fw * .22, (L.pivotY * ppm) * .2);
    c.fillStyle = "#1f3a5f";
    const blink = (performance.now() / 3200 % 1) > .97 ? .2 : 1;
    c.beginPath(); c.ellipse(px - s * .9, fy - s * .5, s * .22, s * .3 * blink, 0, 0, 7); c.ellipse(px + s * .9, fy - s * .5, s * .22, s * .3 * blink, 0, 0, 7); c.fill();
    const sm = goal.smile;
    c.strokeStyle = "#1f3a5f"; c.lineWidth = Math.max(3, s * .18); c.lineCap = "round";
    c.beginPath();
    if (sm > .35) c.arc(px, fy - s * .1, s * (.5 + sm * .35), .15 * Math.PI, .85 * Math.PI);
    else c.ellipse(px, fy + s * .45, s * .3, s * .25, 0, 0, 7);
    c.stroke();
    if (sm > .6) { c.fillStyle = "rgba(255,120,140,.45)"; c.beginPath(); c.arc(px - s * 1.5, fy + s * .2, s * .3, 0, 7); c.arc(px + s * 1.5, fy + s * .2, s * .3, 0, 7); c.fill(); }
    c.restore();
  }

  function drawBeam(c) {
    const [x, y] = toScreen(beam.x, beam.y), ppm = L.ppm, l = L.beamL * ppm, t = BEAM_T * ppm;
    // horizontal guide line so it's easy to see where "level" is
    if (Math.abs(beam.a) > 0.01) {
      c.save(); c.setLineDash([8, 10]); c.strokeStyle = "rgba(31,58,95,.18)"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - l / 2, y); c.lineTo(x + l / 2, y); c.stroke(); c.restore();
    }
    c.save(); c.translate(x, y); c.rotate(-beam.a);
    const g = c.createLinearGradient(0, -t / 2, 0, t / 2); g.addColorStop(0, "#f3c27a"); g.addColorStop(1, "#c98a3d");
    rr(c, -l / 2, -t / 2, l, t, t * .35); c.fillStyle = g; c.fill();
    c.lineWidth = 3; c.strokeStyle = "#8f5a22"; c.stroke();
    c.strokeStyle = "rgba(110,60,20,.25)"; c.lineWidth = 2;
    for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(-l / 2 + 12, -t / 2 + i * t / 3); c.bezierCurveTo(-l / 6, -t / 2 + i * t / 3 + 3, l / 6, -t / 2 + i * t / 3 - 3, l / 2 - 12, -t / 2 + i * t / 3); c.stroke(); }
    // rubber bumpers on ends
    c.fillStyle = "#ff6b6b";
    [-1, 1].forEach(sd => { rr(c, sd * l / 2 - (sd > 0 ? t * .5 : 0), -t / 2, t * .5, t, t * .2); c.fill(); });
    c.restore();
    // pivot bolt + balance ring
    c.save(); c.translate(x, y);
    const rb = t * .42;
    if (goal.levelT > 0.05 && goal.levelReady) {
      c.strokeStyle = "#ffc93c"; c.lineWidth = 6; c.lineCap = "round";
      c.beginPath(); c.arc(0, 0, rb + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, goal.levelT / LEVEL_TIME)); c.stroke();
    }
    c.fillStyle = "#8a9bb0"; c.beginPath(); c.arc(0, 0, rb, 0, 7); c.fill();
    c.fillStyle = "#c9d6e3"; c.beginPath(); c.arc(-rb * .25, -rb * .25, rb * .45, 0, 7); c.fill();
    c.restore();
  }

  function drawBody(c, b, x, y, a, sc) {
    const sp = getSprite(b);
    sc *= L.ppm / L.ppm0; // camera zoom
    c.save(); c.translate(x, y); c.rotate(-a); if (sc !== 1) c.scale(sc, sc);
    c.drawImage(sp.cv, -sp.ext, -sp.ext, sp.ext * 2, sp.ext * 2);
    c.restore();
  }
  function getSprite(b) {
    const k = b.data.id;
    // drawn once at zoom 1 and scaled down when camera zooms out
    if (!sprites[k]) sprites[k] = drawBlockSprite(b.data, b.s, L.ppm0, L.dpr);
    return sprites[k];
  }

  function drawTrays(c) {
    for (const r of L.trays) {
      c.save();
      rr(c, r.x, r.y, r.w, r.h, 22); c.fillStyle = "rgba(255,253,247,.9)"; c.fill();
      c.lineWidth = 4; c.strokeStyle = "#e2c9a0"; c.stroke();
      c.restore();
    }
    for (const s of L.slots) {
      const sh = s.sh || (s.sh = s.t.shape());
      const fake = { kind: s.kind, data: s.t, s: sh };
      const sp = getSprite(fake);
      // scale so the shape fits neatly in the slot
      const bw = sh.type === "c" ? sh.r * 2 : Math.max(...sh.v.map(p => p[0])) - Math.min(...sh.v.map(p => p[0]));
      const bh = sh.type === "c" ? sh.r * 2 : Math.max(...sh.v.map(p => p[1])) - Math.min(...sh.v.map(p => p[1]));
      const sc = Math.min((s.w - 14) / (bw * L.ppm0), (s.h - 12) / (bh * L.ppm0), 1);
      // center of the shape's AABB (center of mass isn't always the geometric center, e.g. roof)
      let mx = 0, my = 0;
      if (sh.type === "p") { mx = (Math.max(...sh.v.map(p => p[0])) + Math.min(...sh.v.map(p => p[0]))) / 2; my = (Math.max(...sh.v.map(p => p[1])) + Math.min(...sh.v.map(p => p[1]))) / 2; }
      const cx = s.x + s.w / 2 - mx * L.ppm0 * sc, cy = s.y + s.h / 2 + my * L.ppm0 * sc;
      c.save(); c.translate(cx, cy); c.scale(sc, sc); c.drawImage(sp.cv, -sp.ext, -sp.ext, sp.ext * 2, sp.ext * 2); c.restore();
    }
  }

  function draw() {
    const c = ctx, dpr = L.dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(c);
    drawMark(c);
    drawTrays(c);
    drawBase(c);
    // shadow under dragged block
    const tb = pointer && pointer.b && pointer.b !== beam ? pointer.b : null;
    drawBeam(c);
    for (const b of W.bodies) {
      if (!b.kind || b.kind === "base" || b === tb || b === beam) continue;
      const [x, y] = toScreen(b.x, b.y);
      drawBody(c, b, x, y, b.a, 1);
    }
    if (tb) {
      const [x, y] = toScreen(tb.x, tb.y);
      c.save(); c.globalAlpha = .18; c.fillStyle = "#1f3a5f";
      c.beginPath(); c.ellipse(x + 6, y + 10, tb.s.r * L.ppm * .8, tb.s.r * L.ppm * .5, 0, 0, 7); c.fill(); c.restore();
      if (tb.ghost && W.overlap(tb, 0)) c.globalAlpha = .7; // floating through something: slightly translucent
      drawBody(c, tb, x, y - 2, tb.a, 1.06);
      c.globalAlpha = 1;
    }
    for (const f of flyers) {
      if (f.t < 0) { drawBody(c, f.b, f.sx, f.sy, f.sa, 1); continue; }
      const u = Math.min(1, f.t / f.T), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const x = f.sx + (f.ex - f.sx) * e, y = f.sy + (f.ey - f.sy) * e - Math.sin(u * Math.PI) * 60;
      c.globalAlpha = u > .85 ? (1 - u) / .15 : 1;
      drawBody(c, f.b, x, y, f.sa * (1 - e), 1 - .55 * e);
      c.globalAlpha = 1;
    }
    if (sweep) {
      const u = sweep.t / sweep.T, x = L.cx - L.halfW * L.ppm + u * L.halfW * 2 * L.ppm;
      // dust clouds behind broom
      c.save();
      for (let i = 1; i <= 5; i++) {
        const px = x - i * 34, k = 1 - i / 6;
        c.globalAlpha = .55 * k * (1 - u * .5); c.fillStyle = "#fffaf0";
        c.beginPath(); c.arc(px, L.floorY - 12 - (i % 2) * 10, 14 + i * 4, 0, 7); c.fill();
      }
      c.restore();
      c.save(); c.translate(x, L.floorY - 58); c.rotate(.35 + Math.sin(u * 22) * .3);
      // vector broom (the emoji broom looks too faint on some platforms)
      const k = clamp(L.ppm / 90, .8, 1.3);
      c.scale(k, k); c.lineCap = "round"; c.lineJoin = "round";
      c.strokeStyle = "#8f5a22"; c.lineWidth = 9; c.beginPath(); c.moveTo(18, -70); c.lineTo(0, 20); c.stroke();
      c.fillStyle = "#c0392b"; rr(c, -14, 8, 28, 12, 4); c.fill();
      c.beginPath(); c.moveTo(-16, 18); c.lineTo(16, 18); c.lineTo(34, 62); c.lineTo(-34, 62); c.closePath();
      c.fillStyle = "#ffc93c"; c.fill(); c.strokeStyle = "#c9961a"; c.lineWidth = 4; c.stroke();
      c.lineWidth = 2.5; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 4, 22); c.lineTo(i * 9, 60); c.stroke(); }
      c.restore();
    }
  }

  /* ---------- Loop ---------- */
  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const t0 = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    updateCamera(dt);
    if (releaseFollow) {
      releaseFollow.t += dt; const J = W.dragJ, b = releaseFollow.b;
      if (!J || J.b !== b || releaseFollow.t > 0.25 || Math.hypot(b.x - J.tx, b.y - J.ty) < 0.12) endReleaseFollow();
    }
    if (pointer && pointer.b) {
      const J = W.dragJ;
      if (J && !J.hop) {
        const [x, y] = toWorld(pointer.px, pointer.py);
        if (pointer.b === beam) { J.tx = x; J.ty = y; }
        else {
          J.tx = x + pointer.off[0]; J.ty = Math.min(y + pointer.off[1], visibleTop() - (pointer.b.aabb[3] - pointer.b.aabb[1]) / 2);
          // A new block from the tray floats until released (so it doesn't knock over towers on the way)
        }
      }
    }
    acc += dt;
    let n = 0;
    const allImpacts = [];
    while (acc >= H && n < 5) {
      hopStep(H);
      W.step(H); acc -= H; n++;
      if (W.impacts.length) allImpacts.push(...W.impacts);
    }
    if (acc > H) acc = 0;
    // impact sounds
    if (allImpacts.length) {
      allImpacts.sort((p, q) => q.v - p.v);
      const used = new Set();
      let k = 0;
      for (const it of allImpacts) {
        if (k >= 3) break;
        const key = it.A.id + ":" + it.B.id; if (used.has(key)) continue; used.add(key);
        if (it.stop) { clunk(Math.min(1, it.v / 4), .55); k++; continue; } // seesaw hits its stop
        const blk = [it.A, it.B].find(b => b.kind === "block");
        if (!blk) continue;
        const pitch = blk.data.pitch * (([it.A, it.B].some(b => b === beam)) ? .85 : 1);
        clunk((it.v - 0.9) / 7, pitch); k++;
      }
      registerImpacts(allImpacts);
    }
    // remember how high bodies rested (to detect when a tower topples)
    for (const b of W.bodies) if (b.kind && b.kind !== "beam" && (b.sleep || b.still > 0.3)) b.restY = b.aabb[1];
    creak(Math.abs(beam.w));
    for (const f of flyers) f.t += dt;
    flyers = flyers.filter(f => f.t < f.T);
    if (sweep) { sweep.t += dt; if (sweep.t > sweep.T) sweep = null; }
    if (goal.glint) goal.glint = Math.max(0, goal.glint - dt * 1.5);
    updateGoal(dt);
    draw();
    const ms = performance.now() - t0;
    frameMs = frameMs * 0.95 + ms * 0.05;
    stats.frames++; stats.maxMs = Math.max(stats.maxMs, ms); stats.sumMs += ms;
  }
  // Hop animation is driven through the drag joint
  function hopStep(h) {
    const J = W.dragJ; if (!J || !J.hop) return;
    const b = J.b, hp = b.hop; if (!hp) { W.dragJ = null; return; }
    hp.t += h;
    const u = Math.min(1, hp.t / hp.T);
    J.tx = hp.x0; J.ty = hp.y0 + Math.sin(u * Math.PI) * 0.55 + u * 0.05;
    b.holdA = hp.a0 + (hp.a1 - hp.a0) * (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
    if (u >= 1) { W.dragJ = null; b.noGrav = false; delete b.holdA; delete b.hop; }
  }

  function resize() {
    if (!alive) return;
    L = layout(); L.ppm = L.ppm0 * zoom;
    cv.width = Math.round(L.Wd * L.dpr); cv.height = Math.round(L.Ht * L.dpr);
    sprites = {};
    buildStatics();
    if (goal) goal.mark = clamp(goal.mark, 2, markMax());
  }

  /* ---------- Registration ---------- */
  Game.register({
    id: "balance-tower", name: "Vippetårnet", icon: "⚖️", color: "#ffd6bf",
    start(r) {
      Game.preload(["bal-hi", "bal-goal-level", "bal-goal-tower", "bal-level", "bal-tall", "bal-fall-0", "bal-save", "bal-saved", "bal-clear",
        "praise-0", "praise-1", "praise-2", "praise-3", "praise-4"]);
      alive = true; timers = []; flyers = []; releaseFollow = null; sweep = null; pointer = null; frameMs = 0; acc = 0; lastT = performance.now(); zoom = 1;
      stats = { frames: 0, maxMs: 0, sumMs: 0 };
      r.innerHTML = `<div class="bt" style="--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)">
        <canvas></canvas>
        <button class="bt-btn bt-say" aria-label="Hør en opgave">🔊</button>
        <button class="bt-btn bt-clear" aria-label="Ryd op">🧹</button></div>`;
      root = r.querySelector(".bt"); cv = root.querySelector("canvas"); ctx = cv.getContext("2d");
      W = createWorld(); beam = null;
      snd = createSound();
      resize();
      goal = createGoal(); goal.fallN = 0;
      const deep = Game.deep || "";
      setupPreset(deep);
      cv.addEventListener("pointerdown", onDown);
      cv.addEventListener("pointermove", onMove);
      cv.addEventListener("pointerup", onUp);
      cv.addEventListener("pointercancel", onUp);
      root.querySelector(".bt-clear").onclick = () => { Game.sfx.click(); clearStage(); };
      root.querySelector(".bt-say").onclick = () => speakGoal();
      window.addEventListener("resize", resize);
      raf = requestAnimationFrame(loop);
      if (deep === "fall" || deep === "tip") later(() => Game.say("Hov! Vippen tipper. Læg noget på den anden side!", null, "bal-save"), 900);
      else if (deep === "tower") later(() => speakGoal(1), 500);
      else if (deep === "level") { /* seesaw is already level: celebration triggers automatically */ }
      else later(() => Game.say("Hej! Træk klodserne op på vippen.", () => later(() => speakGoal(0), 6000), "bal-hi"), 400);
      if (deep === "fall" || deep === "tip") { goal.lastHelp = performance.now(); goal.saving = performance.now(); }
      // for testing (Playwright): inspect state and step physics headless
      window.__balanceTower = { W: () => W, beam: () => beam, L: () => L, goal: () => goal, stats: () => stats, zoom: () => zoom, createWorld,
        shapes: { box, circle, poly }, BLOCKS, createBody,
        toScreen, torque, BEAM_DAMP, BEAM_FRIC, BEAM_MAX, G, H, BEAM_T };
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      if (cv) { cv.removeEventListener("pointerdown", onDown); cv.removeEventListener("pointermove", onMove); cv.removeEventListener("pointerup", onUp); cv.removeEventListener("pointercancel", onUp); }
      if (snd) { try { if (snd.creak) snd.creak.src.stop(); snd.master.disconnect(); } catch (e) {} snd = null; }
      W = null; beam = null; pointer = null; flyers = []; delete window.__balanceTower;
    }
  });
})();
