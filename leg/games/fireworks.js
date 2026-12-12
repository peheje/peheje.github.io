// Game: Fyrværkeri — a night-sky shader playground. The child taps (or drags) anywhere and
// fireworks bloom at that spot with a pop sound and a musical note; every fourth firework the
// voice says something nice. Background: twinkling stars, a slow aurora. No lose state.
// Rendering: one fullscreen WebGL2 fragment shader (night sky + up to 10 concurrent fireworks
// passed as a uniform array). If WebGL2 is missing, falls back to canvas-2D particles so the
// game still gives a reward on every tap.
(function () {
  const MAX = 10;                                   // concurrent fireworks (matches shader array size)
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175]; // C-major pentatonic: everything sounds pleasant
  const PRAISE = ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"];
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const nowSec = () => performance.now() / 1000;

  const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_fw[${MAX}];   // x,y = position (0..1, y up), z = start time, w = hue
uniform float u_rm;          // 1.0 when prefers-reduced-motion
out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;                // 0..1, y up
  vec2 asp = vec2(u_res.x / u_res.y, 1.0);
  vec2 p = uv * asp;
  float t = u_time;

  // --- night sky: indigo horizon glow fading to deep navy ---
  vec3 col = mix(vec3(0.07, 0.06, 0.17), vec3(0.01, 0.02, 0.08), uv.y);

  // --- slow aurora band ---
  float a = sin(p.x * 2.0 + t * 0.20 * (1.0 - u_rm * 0.85)) * 0.5
          + sin(p.x * 3.7 - t * 0.13 * (1.0 - u_rm * 0.85)) * 0.3;
  float band = exp(-abs(uv.y - 0.55 - a * 0.10) * 6.0);
  col += band * vec3(0.05, 0.16, 0.12) * (0.6 + 0.4 * sin(t * 0.3 + p.x * 3.0)) * (1.0 - u_rm * 0.5);

  // --- two layers of twinkling stars ---
  for (float L = 0.0; L < 2.0; L += 1.0) {
    vec2 g = p * (26.0 + L * 21.0);
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash21(id + L * 17.0);
    if (h > 0.92) {
      float tw = mix(0.6 + 0.4 * sin(t * (1.5 + h * 3.0) + h * 40.0), 0.8, u_rm);
      float s = smoothstep(0.10, 0.0, length(f)) * (h - 0.92) * 12.0;
      col += vec3(0.9, 0.95, 1.0) * s * tw * (0.5 + 0.5 * L);
    }
  }

  // --- fireworks ---
  for (int i = 0; i < ${MAX}; i++) {
    vec4 fw = u_fw[i];
    float age = t - fw.z;
    if (fw.z < -50.0 || age <= 0.0 || age > 2.4) continue;
    vec2 d2 = p - fw.xy * asp;
    d2.y += age * age * 0.045;                      // gentle gravity droop
    float d = length(d2);
    float fade = pow(max(0.0, 1.0 - age / 2.4), 1.6);
    vec3 fwc = hsv2rgb(vec3(fw.w, 0.75, 1.0));

    float R = 0.03 + age * (0.30 - 0.05 * u_rm);    // expanding shell
    col += fwc * exp(-abs(d - R) * 22.0) * fade * 0.9;              // soft shell glow
    col += vec3(1.0) * exp(-d * 9.0) * exp(-age * 7.0) * 0.8;       // birth flash

    // sparkle dots riding the shell
    float ang = atan(d2.y, d2.x);
    vec2 cell = vec2(floor((ang / 6.2831 + 0.5) * 46.0), floor(d * 70.0));
    float rnd = hash21(cell + float(i) * 7.3);
    float flick = mix(0.55 + 0.45 * sin(t * (14.0 + rnd * 10.0) + rnd * 50.0), 0.8, u_rm);
    float spark = step(0.55, rnd) * exp(-abs(d - R) * 14.0) * flick;
    col += hsv2rgb(vec3(fract(fw.w + (rnd - 0.5) * 0.12), 0.6, 1.0)) * spark * fade * 1.4;
  }

  outColor = vec4(col, 1.0);
}`;

  Game.css("css-fireworks", `
    .fw{position:relative;height:100%;overflow:hidden;overflow:clip;background:linear-gradient(#010208,#12102b 70%,#1c1440);touch-action:none}
    .fw canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
    .fw-hint{position:absolute;left:50%;top:50%;width:clamp(90px,18vmin,160px);aspect-ratio:1;
      transform:translate(-50%,-50%);border-radius:50%;border:4px solid rgba(255,255,255,.8);
      box-shadow:0 0 24px rgba(255,255,255,.35);pointer-events:none;animation:fw-hint 1.6s ease-out infinite}
    @keyframes fw-hint{0%{transform:translate(-50%,-50%) scale(.55);opacity:.9}
      70%{opacity:.3}100%{transform:translate(-50%,-50%) scale(1.15);opacity:0}}
    @media (prefers-reduced-motion: reduce){.fw-hint{animation-duration:3.2s}}
  `);

  let root, alive, timers, raf = 0;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

  Game.register({
    id: "fireworks", name: "Fyrværkeri", icon: "🎆", color: "#c9b8ff",
    start(r) {
      Game.preload(["fyra-hi"]);
      alive = true; timers = [];
      r.innerHTML = `<div class="fw"><canvas></canvas><div class="fw-hint"></div></div>`;
      root = r.querySelector(".fw");
      let canvas = root.querySelector("canvas");

      // ---- state ----
      const fwData = new Float32Array(MAX * 4).fill(-100);
      let fwIdx = 0, tapCount = 0, lastSpawn = 0, pressing = false;
      let gl = null, prog = null, U = {}, parts = [];

      // ---- WebGL2 setup (or canvas-2D fallback) ----
      const dpr = () => Math.min(2, window.devicePixelRatio || 1);
      function resize() {
        const w = Math.max(2, Math.round(root.clientWidth * dpr()));
        const h = Math.max(2, Math.round(root.clientHeight * dpr()));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
        return false;
      }
      function initGL() {
        const c = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, alpha: false });
        if (!c) return null;
        const compile = (type, src) => {
          const s = c.createShader(type);
          c.shaderSource(s, src); c.compileShader(s);
          if (!c.getShaderParameter(s, c.COMPILE_STATUS)) throw new Error(c.getShaderInfoLog(s));
          return s;
        };
        const p = c.createProgram();
        c.attachShader(p, compile(c.VERTEX_SHADER, VERT));
        c.attachShader(p, compile(c.FRAGMENT_SHADER, FRAG));
        c.linkProgram(p);
        if (!c.getProgramParameter(p, c.LINK_STATUS)) throw new Error(c.getProgramInfoLog(p));
        c.useProgram(p);
        for (const n of ["u_res", "u_time", "u_fw", "u_rm"]) U[n] = c.getUniformLocation(p, n);
        gl = c; prog = p; glRef = gl;
        return true;
      }
      let use2D;
      try {
        use2D = !initGL();
      } catch (err) {
        // A canvas can only ever hold one context type, so swap in a fresh canvas for the 2D fallback.
        console.warn("fireworks: WebGL2 setup failed, using 2D fallback:", err && err.message);
        const fresh = document.createElement("canvas");
        canvas.replaceWith(fresh);
        canvas = fresh; // re-bind below
        use2D = true;
      }
      const ctx2d = use2D ? canvas.getContext("2d") : null;
      if (use2D) {
        // starfield once per resize; taps still get particles + sound + voice
        drawStars2D();
      }
      function drawStars2D() {
        if (!ctx2d) return;
        const w = canvas.width, h = canvas.height;
        ctx2d.fillStyle = "#050820"; ctx2d.fillRect(0, 0, w, h);
        for (let i = 0; i < 220; i++) {
          const x = Math.random() * w, y = Math.random() * h, s = Math.random() * 1.6 + 0.4;
          ctx2d.fillStyle = `rgba(230,238,255,${0.3 + Math.random() * 0.6})`;
          ctx2d.fillRect(x, y, s, s);
        }
      }

      // ---- fireworks ----
      function spawn(x, y) {
        lastSpawn = performance.now();
        const hue = Math.random();
        if (!use2D) {
          const i = fwIdx; fwIdx = (fwIdx + 1) % MAX;
          fwData[i * 4] = x; fwData[i * 4 + 1] = y;
          fwData[i * 4 + 2] = nowSec(); fwData[i * 4 + 3] = hue;
        } else {
          for (let k = 0; k < 42; k++) {
            const a = Math.random() * Math.PI * 2, v = (0.25 + Math.random() * 0.75) * canvas.height * 0.35;
            parts.push({ x: x * canvas.width, y: (1 - y) * canvas.height,
              vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
          }
        }
        Game.sfx.pop();
        Game.tone([NOTES[(Math.random() * NOTES.length) | 0]], 0.09, "sine");
        tapCount++;
        const hint = root.querySelector(".fw-hint");
        if (hint) hint.remove();
        if (tapCount % 4 === 0 && !Game.isTalking()) {
          const k = (tapCount / 4 - 1) % PRAISE.length;
          Game.say(PRAISE[k], null, "praise-" + k);
        }
      }

      function hit(e) {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = 1 - (e.clientY - rect.top) / rect.height;
        spawn(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
      }
      const onDown = (e) => { pressing = true; hit(e); };
      const onMove = (e) => { if (pressing && performance.now() - lastSpawn > 150) hit(e); };
      const onUp = () => { pressing = false; };
      fwHandlers.down = onDown; fwHandlers.move = onMove; fwHandlers.up = onUp;
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);

      // ---- render loop ----
      function frame() {
        if (!alive) return;
        raf = requestAnimationFrame(frame);
        const resized = resize();
        const t = nowSec();
        if (!use2D) {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform2f(U.u_res, canvas.width, canvas.height);
          gl.uniform1f(U.u_time, t);
          gl.uniform1f(U.u_rm, RM.matches ? 1 : 0);
          gl.uniform4fv(U.u_fw, fwData);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          if (resized) drawStars2D();
          const w = canvas.width, h = canvas.height;
          ctx2d.fillStyle = "rgba(5,8,32,0.35)"; ctx2d.fillRect(0, 0, w, h);   // fade trail
          parts = parts.filter(p => p.life > 0);
          for (const p of parts) {
            p.x += p.vx * 0.016; p.y += p.vy * 0.016;
            p.vy += canvas.height * 0.12 * 0.016; p.life -= 0.016;
            ctx2d.fillStyle = `hsla(${p.hue * 360},90%,65%,${Math.max(0, p.life)})`;
            ctx2d.beginPath(); ctx2d.arc(p.x, p.y, 2.4 * dpr(), 0, 7); ctx2d.fill();
          }
        }
      }
      raf = requestAnimationFrame(frame);

      later(() => Game.say("Tryk op på himlen!", null, "fyra-hi"), 500);
    },

    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      if (root) {
        if (fwHandlers.down) root.removeEventListener("pointerdown", fwHandlers.down);
        if (fwHandlers.move) root.removeEventListener("pointermove", fwHandlers.move);
      }
      window.removeEventListener("pointerup", fwHandlers.up);
      window.removeEventListener("pointercancel", fwHandlers.up);
      fwHandlers.down = fwHandlers.move = fwHandlers.up = null;
      if (glRef) {
        const lose = glRef.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      }
      Game.stopTalking();
    },
  });

  // stop() needs the same handler identities that start() added, and the GL context to dispose;
  // keep them module-level so both hooks agree.
  const fwHandlers = { down: null, move: null, up: null };
  let glRef = null;
})();