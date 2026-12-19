// Game: Shape Sorter (Puttekassen) — the child drags blocks to the matching holes in a wooden toy box lid.
// Two ways to play, both active at all times:
//   1) Drag a block with a finger to the hole (pointer events + setPointerCapture, touch-action:none).
//   2) Tap a block (voice names the shape and the matching hole glows) then tap the hole,
//      and the block flies over and drops into the box. Great for toddlers who can't drag yet.
// No lose state: wrong drops give a gentle sound, friendly Danish line, and a hint toward the right hole.
// When the box is full, it rattles, the lid pops open, and an animal pops out and introduces itself. Then blocks
// tumble back out with one new shape at a time (3 -> 4 -> 5 -> 6) and holes in a fresh order.
(function () {
  /* ---------- Shapes (viewBox 0 0 100 100) ---------- */
  const PATHS = {
    circle: "M50 9 A41 41 0 1 1 50 91 A41 41 0 1 1 50 9 Z",
    square: "M20 10 H80 A10 10 0 0 1 90 20 V80 A10 10 0 0 1 80 90 H20 A10 10 0 0 1 10 80 V20 A10 10 0 0 1 20 10 Z",
    triangle: "M50 11 L92 86 L8 86 Z",
    star: "M50 8 L60.6 37.4 L91.9 38.4 L67.1 57.6 L75.9 87.6 L50 70 L24.1 87.6 L32.9 57.6 L8.1 38.4 L39.4 37.4 Z",
    heart: "M50 90 C20 68 8 52 8 36 C8 21 20 12 32 12 C41 12 47 18 50 25 C53 18 59 12 68 12 C80 12 92 21 92 36 C92 52 80 68 50 90 Z",
    moon: "M81 16 A40 40 0 1 0 81 84 A34 34 0 0 1 81 16 Z" // centered in box and plump enough to read as a moon
  };
  // color, light (3D sheen) and dark (edge) belong to each shape so the child recognizes it
  const INFO = {
    circle: { name: "Cirklen", audio: "sort-circle", color: "#ff6b6b", light: "#ffb3b3", dark: "#c93a3a" },
    square: { name: "Firkanten", audio: "sort-square", color: "#4d96ff", light: "#a9cbff", dark: "#2a63b8" },
    triangle: { name: "Trekanten", audio: "sort-triangle", color: "#ffc93c", light: "#ffe393", dark: "#c99a10" },
    star: { name: "Stjernen", audio: "sort-star", color: "#b57dff", light: "#dcc4ff", dark: "#7a41c9" },
    heart: { name: "Hjertet", audio: "sort-heart", color: "#ff7ab8", light: "#ffb9d8", dark: "#cc3f85" },
    moon: { name: "Månen", audio: "sort-moon", color: "#6bcb77", light: "#b2e8b8", dark: "#3d8f4d" }
  };
  const ORDER = ["circle", "square", "triangle", "star", "heart", "moon"];
  // Surprise in the box: animals with a ready "yes-<animal>" line ("Ja! Hør, hvad koen siger!")
  // [emoji, english key, Danish fallback line]
  const ANIMALS = [
    ["🐄", "cow", "Ja! Koen siger muh!"], ["🐈", "cat", "Ja! Katten siger miav!"],
    ["🐕", "dog", "Ja! Hunden siger vov vov!"], ["🐖", "pig", "Ja! Grisen siger øf øf!"],
    ["🦆", "duck", "Ja! Anden siger rap rap!"], ["🐑", "sheep", "Ja! Fåret siger mææh!"],
    ["🐎", "horse", "Ja! Hesten siger ihahaha!"], ["🦁", "lion", "Ja! Løven siger roaaar!"],
    ["🐸", "frog", "Ja! Frøen siger kvæk kvæk!"], ["🦉", "owl", "Ja! Uglen siger uhu!"],
    ["🐔", "hen", "Ja! Hønen siger gok gok!"], ["🐭", "mouse", "Ja! Musen siger pip pip!"],
    ["🐘", "elephant", "Ja! Elefanten siger trut!"], ["🐒", "monkey", "Ja! Aben siger uh uh ah ah!"],
    ["🐟", "fish", "Ja! Fisken siger blub blub!"], ["🐝", "bee", "Ja! Bien siger bzzz!"],
    ["🐻", "bear", "Ja! Det er en bjørn!"], ["🐍", "snake", "Ja! Slangen siger sssss!"]
  ];

  Game.css("css-shape-sorter", `
    .ss{position:relative;height:100%;box-sizing:border-box;overflow:hidden;
      display:flex;flex-direction:column;
      padding-left:max(14px,env(safe-area-inset-left,0px));
      padding-right:max(14px,env(safe-area-inset-right,0px));
      padding-bottom:max(10px,env(safe-area-inset-bottom,0px));
      touch-action:none;
      /* Bright nursery: striped wallpaper, baseboard, and wooden floor */
      --floor:50%;
      background:
        radial-gradient(120% 60% at 50% 0%,rgba(255,253,246,.85) 0 30%,rgba(255,253,246,0) 72%) 0 0 / 100% var(--floor) no-repeat,
        linear-gradient(#fffaf0 0 9px,#e8d6b6 9px 11px,rgba(140,100,55,.28) 11px,rgba(140,100,55,0) 22px) 0 calc(var(--floor) - 11px) / 100% 34px no-repeat,
        repeating-linear-gradient(90deg,rgba(150,105,55,.2) 0 2px,rgba(0,0,0,0) 2px 12.5%) 0 100% / 100% calc(100% - var(--floor)) no-repeat,
        linear-gradient(#efe2c8,#e2cfac) 0 100% / 100% calc(100% - var(--floor)) no-repeat,
        repeating-linear-gradient(90deg,rgba(255,255,255,0) 0 34px,rgba(255,220,170,.28) 34px 52px) 0 0 / 100% var(--floor) no-repeat,
        #fbf1dc;
      --hole:clamp(84px,min(26vw,12.5vh),150px);
      --block:calc(var(--hole) * 1.02);
      --gap:clamp(7px,1.3vh,16px);
    }
    @media (min-aspect-ratio:1/1){.ss{--hole:clamp(96px,min(19vh,13vw),170px);--floor:60%}}

    /* Repeat-voice button (home button sits top-left) */
    .ss-say{position:absolute;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));right:max(14px,env(safe-area-inset-right,0px));
      width:clamp(52px,8.5vh,76px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);
      box-shadow:0 6px 0 #d9a21a;font-size:clamp(24px,4vh,36px)}
    .ss-say:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}
    .ss-img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-select:none;user-select:none}
    .ss-say .ss-img{width:64%;height:64%}

    /* Stage: box in the middle and blocks around it. On portrait phone, box is on top and blocks below. */
    .ss-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;
      gap:clamp(6px,1.4vh,20px);flex-direction:column}
    /* On phone both trays share space so blocks sit in neat rows beneath the box */
    .ss-tray-pair{order:2;flex:0 0 auto;width:100%;display:flex;flex-wrap:wrap;align-items:center;
      justify-content:center;gap:var(--gap)}
    .ss-tray{display:contents}
    .ss-mid{order:1;position:relative;flex:0 0 auto;display:flex;align-items:center;justify-content:center}
    @media (min-aspect-ratio:1/1){
      .ss-stage{flex-direction:row;gap:clamp(10px,3vw,54px)}
      .ss-tray-pair{display:contents}
      .ss-tray{display:flex;flex-direction:column;gap:calc(var(--gap) * 1.15);flex:0 0 auto}
      .ss-tray-1{order:-1} .ss-mid{order:0} .ss-tray-2{order:1}
    }

    /* ---------- Wooden box (front view, slightly thick lid) ---------- */
    .ss-box{position:relative;display:flex;flex-direction:column;align-items:stretch}
    .ss-shadow{position:absolute;left:-6%;right:-6%;bottom:-18px;height:28px;border-radius:50%;z-index:0;pointer-events:none;
      background:radial-gradient(closest-side,rgba(90,58,25,.3),rgba(90,58,25,0));transition:transform .25s,opacity .25s}
    .ss-box.rattle .ss-shadow{transform:scale(.94);opacity:.78}
    .ss-lid-zone{position:relative;z-index:4}
    .ss-lid{position:relative;box-sizing:border-box;padding:calc(var(--hole) * .10);
      border-radius:20px 20px 12px 12px;transform-origin:50% 100%;
      transform:none;
      transition:transform .375s cubic-bezier(.34,1.2,.5,1);
      background:
        repeating-linear-gradient(2deg,rgba(150,95,40,.10) 0 3px,rgba(0,0,0,0) 3px 13px),
        linear-gradient(#f7dcb8,#e8c091 55%,#d5a474);
      box-shadow:
        inset 0 5px 0 rgba(255,255,255,.6),
        inset 0 -4px 0 rgba(140,90,45,.18),
        0 9px 0 #b07f4c,
        0 16px 20px rgba(90,60,25,.28);
      z-index:3;
    }
    .ss-box.open .ss-lid{transform:translateY(-100%) perspective(700px) rotateX(52deg);
      background:repeating-linear-gradient(2deg,rgba(120,70,30,.12) 0 3px,rgba(0,0,0,0) 3px 13px),linear-gradient(#c38c56,#a87140);
      box-shadow:inset 0 4px 0 rgba(255,255,255,.25),inset 0 -6px 10px rgba(80,45,15,.3),0 -4px 12px rgba(90,60,25,.2)}
    .ss-holes{transition:opacity .125s}
    .ss-box.open .ss-holes{opacity:0}
    /* Inside of the box: visible when lid flips open */
    .ss-inner{position:absolute;inset:3px;z-index:1;border-radius:12px;overflow:hidden;box-sizing:border-box;
      border-style:solid;border-width:calc(var(--hole) * .42) calc(var(--hole) * .34) 0;
      border-color:#b47c49 #8f5c30 transparent #8f5c30;
      background:radial-gradient(90% 80% at 50% 35%,#7a4e28,#553417 80%)}
    /* top rim shadow and warm glow on bottom */
    .ss-inner::before{content:"";position:absolute;left:-40%;right:-40%;top:-60%;height:60%;
      box-shadow:0 10px 18px rgba(40,20,5,.55)}
    .ss-inner::after{content:"";position:absolute;left:15%;right:15%;bottom:8%;height:30%;border-radius:50%;
      background:radial-gradient(closest-side,rgba(255,220,160,.22),rgba(255,220,160,0))}

    .ss-holes{display:grid;grid-template-columns:repeat(var(--cols,3),var(--hole));
      justify-content:center;justify-items:center;align-content:center;gap:calc(var(--hole) * .10)}
    .ss-hole{position:relative;width:var(--hole);height:var(--hole);cursor:pointer;transition:opacity .2s}
    .ss-hole svg{width:100%;height:100%;display:block;overflow:visible}
    .ss-hole-rim{fill:#8a5a2c;stroke:#8a5a2c;opacity:.5}
    .ss-hole-wall{fill:#7a4c22}
    .ss-hole-bottom{fill:#2e1e0d}
    .ss-hole-fill{opacity:0;transition:opacity .3s}
    .ss-hole.glow .ss-hole-fill{opacity:.5}
    .ss-hole.hint{filter:drop-shadow(0 0 12px #fff);animation:ss-wobble .8s ease-in-out 3}
    .ss-hole.hint .ss-hole-fill{opacity:.95}
    .ss-hole.filled .ss-hole-fill{opacity:1}
    .ss-hole.wrong{animation:ss-shake .4s}
    @keyframes ss-wobble{0%,100%{transform:none}25%{transform:translateY(-8px) rotate(-4deg)}75%{transform:translateY(-4px) rotate(4deg)}}
    @keyframes ss-shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}

    /* Box rattles while the surprise animal waits to pop up */
    .ss-box.rattle{animation:ss-rattle .3s ease-in-out infinite}
    @keyframes ss-rattle{0%,100%{transform:none}25%{transform:translateY(-3px) rotate(-1.2deg)}75%{transform:translateY(-1px) rotate(1.2deg)}}
    .ss-body{position:relative;z-index:2;height:calc(var(--hole) * .72);margin-top:2px;
      border-radius:0 0 18px 18px;display:grid;place-items:center;
      background:
        repeating-linear-gradient(92deg,rgba(140,88,38,.12) 0 3px,rgba(0,0,0,0) 3px 15px),
        linear-gradient(#e9c093,#cd9760 62%,#b9824d);
      box-shadow:
        inset 0 8px 12px -6px rgba(255,255,255,.5),
        inset 0 -10px 16px -8px rgba(90,50,15,.45),
        0 11px 0 #9c6a3c,
        0 20px 24px rgba(90,60,25,.26);
    }
    .ss-body::before,.ss-body::after{content:"";position:absolute;top:24%;width:6%;aspect-ratio:1;border-radius:50%;
      background:
        linear-gradient(90deg,rgba(0,0,0,0) 43%,rgba(90,60,25,.6) 43% 57%,rgba(0,0,0,0) 57%),
        radial-gradient(circle at 34% 30%,#f6e2c8,#b98a55 62%,#8a5c2f);
      box-shadow:inset 0 1px 2px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.4)}
    .ss-body::before{left:7%} .ss-body::after{right:7%}
    /* Brass handle on front (no shape emblem so it's never confused with the blocks) */
    .ss-handle{position:relative;width:calc(var(--hole) * 1.05);height:calc(var(--hole) * .2);border-radius:999px;
      background:linear-gradient(#fbe3a0,#d9a441 48%,#a8741c);
      box-shadow:inset 0 2px 1px rgba(255,255,255,.6),inset 0 -2px 2px rgba(110,70,10,.35),
        0 4px 0 rgba(110,70,25,.35),0 6px 8px rgba(80,45,15,.25)}
    .ss-handle::before,.ss-handle::after{content:"";position:absolute;top:50%;width:calc(var(--hole) * .2);aspect-ratio:1;
      border-radius:50%;transform:translateY(-50%);
      background:radial-gradient(circle at 35% 30%,#fff2c4,#d9a441 55%,#8f5f14);
      box-shadow:0 2px 3px rgba(80,45,15,.35)}
    .ss-handle::before{left:calc(var(--hole) * -.06)} .ss-handle::after{right:calc(var(--hole) * -.06)}

    /* Animal popping up inside the open box */
    .ss-popup{position:absolute;left:50%;bottom:6%;z-index:6;display:flex;flex-direction:column;align-items:center;
      opacity:0;pointer-events:none;transform:translate(-50%,34%) scale(.2);transform-origin:50% 100%;
      transition:transform .3s cubic-bezier(.3,1.6,.5,1),opacity .1s}
    .ss-popup::after{content:"";width:72%;height:14px;margin-top:-6px;border-radius:50%;
      background:radial-gradient(closest-side,rgba(45,25,8,.38),rgba(45,25,8,0));pointer-events:none}
    .ss-popup.up{opacity:1;pointer-events:auto;transform:translate(-50%,0) scale(1)}
    .ss-figure{width:calc(var(--hole) * .95);height:calc(var(--hole) * .95);display:grid;place-items:center;
      font-size:calc(var(--hole) * .85);line-height:1;filter:drop-shadow(0 6px 6px rgba(90,60,25,.32));
      transform-origin:50% 85%;animation:ss-figure-idle 1.9s ease-in-out infinite}
    .ss-popup.hop .ss-figure{animation:ss-jump .7s cubic-bezier(.3,1.5,.5,1)}
    @keyframes ss-figure-idle{0%,100%{transform:translateY(0) rotate(-2deg) scale(1,1)}50%{transform:translateY(-6px) rotate(2deg) scale(.97,1.04)}}
    @keyframes ss-jump{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-38%) scale(1.12)}
      70%{transform:translateY(0) scale(.96)}100%{transform:translateY(0) scale(1)}}

    /* ---------- Blocks ---------- */
    .ss-block{position:relative;z-index:5;width:var(--block);height:var(--block);padding:0;border:0;
      background:transparent;touch-action:none;cursor:grab;
      filter:drop-shadow(0 6px 5px rgba(90,60,25,.28))}
    .ss-block svg{width:100%;height:100%;display:block;overflow:visible}
    .ss-block.lifted{z-index:40;cursor:grabbing;animation:none;
      filter:drop-shadow(0 16px 14px rgba(90,60,25,.34)) drop-shadow(0 0 16px rgba(255,255,255,.95))}
    /* Selected block lifts up clearly so the child sees which one is active */
    .ss-block.selected,.ss-block.enter.selected{animation:none;transform:translateY(-10%) scale(1.12);transition:transform .25s cubic-bezier(.3,1.6,.5,1);
      filter:drop-shadow(0 18px 10px rgba(90,60,25,.32)) drop-shadow(0 0 10px #fff) drop-shadow(0 0 4px #fff)}
    .ss-block.enter{animation:ss-tumble .85s cubic-bezier(.3,1.4,.5,1) both}
    @keyframes ss-tumble{0%{transform:translateY(-46px) rotate(-26deg) scale(.82);opacity:0}
      58%{transform:translateY(7px) rotate(7deg) scale(1.03);opacity:1}
      78%{transform:translateY(-5px) rotate(-3deg) scale(1)}
      100%{transform:none;opacity:1}}
    .ss-slot{visibility:hidden;flex:0 0 auto}

    @media (prefers-reduced-motion:reduce){
      .ss-lid,.ss-popup,.ss-hole-fill,.ss-hole{transition:none}
      .ss-hole.hint,.ss-hole.wrong,.ss-block.enter,.ss-figure,.ss-popup.hop .ss-figure,.ss-box.rattle{animation:none}
    }
  `);

  let root, alive, timers, ss, holes, blocks, selected, drag, full, round, nextTimer, lastWrong, figure, nextAnimal, planId;
  const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
  const q = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];
  const animalSrc = id => `images/find-animal/${id}.svg`;
  const speakerSrc = "images/shape-sorter/speaker.svg";
  const preloadImg = src => { const im = new Image(); im.src = src; };
  function setIcon(el, src, fallbackEmoji) {
    el.innerHTML = `<img class="ss-img" src="${src}" alt="" draggable="false">`;
    const im = el.firstElementChild;
    const fb = () => { if (im && im.parentNode) { im.onerror = null; el.textContent = fallbackEmoji; } };
    im.onerror = fb;
    if (im.complete && im.naturalWidth === 0) fb();
  }

  /* ---------- Sound (small Web Audio synth building blocks) ---------- */
  function synthTone(type, pts, t0, dur, peak = .3, lp = 0, vib = null) {
    const a = Game.audio(), t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(pts[0][1], t);
    pts.slice(1).forEach(([f, hz]) => o.frequency.exponentialRampToValueAtTime(hz, t + f * dur));
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(.06, dur * .25));
    g.gain.setValueAtTime(peak, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let n = o;
    if (lp) { const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; o.connect(f); n = f; }
    if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1];
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
    n.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function synthNoise(t0, dur, freq, peak = .3, qv = 1, to = 0) {
    const a = Game.audio(), t = a.currentTime + t0, len = Math.ceil(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = "bandpass"; f.Q.value = qv; f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .03);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur);
  }
  const SFX = {
    // "clunk": block lands inside the box
    clunk() { synthTone("sine", [[0, 260], [.28, 105], [1, 62]], 0, .34, .45, 0, [11, 26]);
      synthNoise(0, .1, 210, .26, 1.3, 80); synthTone("triangle", [[0, 780], [1, 320]], .02, .09, .12); },
    // "slurp": block is pulled into the hole
    slurp() { synthNoise(0, .26, 700, .15, 1.7, 2600); synthTone("sine", [[0, 320], [.6, 780], [1, 520]], 0, .26, .13); },
    // "boing": surprise animal pops out of the box
    spring() { synthTone("sine", [[0, 140], [.3, 520], [.7, 290], [1, 470]], 0, .9, .3, 0, [13, 55]);
      synthTone("triangle", [[0, 280], [1, 880]], .04, .5, .09, 0, [19, 42]); },
    hop() { synthTone("sine", [[0, 560], [1, 190]], 0, .2, .22); synthNoise(.02, .1, 500, .1, 1.6, 200); },
    wrong() { synthTone("triangle", [[0, 300], [1, 190]], 0, .26, .17); }
  };
  const playSfx = k => { try { SFX[k](); } catch (e) {} };

  /* ---------- Markup ---------- */
  // Rim is an even stroke around the hole; inside shows a bit of inner wall at top so the hole looks deep
  const svgHole = f => `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs><clipPath id="ssc-${f}"><path d="${PATHS[f]}"/></clipPath></defs>
      <path class="ss-hole-rim" d="${PATHS[f]}" stroke-width="11" stroke-linejoin="round"/>
      <g clip-path="url(#ssc-${f})">
        <rect class="ss-hole-wall" x="0" y="0" width="100" height="100"/>
        <path class="ss-hole-bottom" d="${PATHS[f]}" transform="translate(0 7)"/>
      </g>
      <path class="ss-hole-fill" d="${PATHS[f]}" fill="${INFO[f].color}"/>
    </svg>`;
  const svgBlock = f => `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id="ssg-${f}" x1=".25" y1="0" x2=".75" y2="1">
        <stop offset="0" stop-color="${INFO[f].light}"/><stop offset=".62" stop-color="${INFO[f].color}"/>
        <stop offset="1" stop-color="${INFO[f].color}"/>
      </linearGradient></defs>
      <path d="${PATHS[f]}" fill="url(#ssg-${f})" stroke="${INFO[f].dark}" stroke-width="7"
        stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${PATHS[f]}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"
        stroke-linejoin="round" transform="translate(50 50) scale(.82) translate(-50 -50)"/>
    </svg>`;

  /* ---------- Helpers ---------- */
  const rectOf = el => el.getBoundingClientRect();
  function clearSelection() {
    selected = null;
    all(".ss-block").forEach(e => e.classList.remove("selected"));
    all(".ss-hole").forEach(e => e.classList.remove("glow", "hint"));
  }
  function highlightHole(shape) { // matching hole glows softly so the child sees where the block belongs
    const h = holes.find(x => x.shape === shape && !x.filled);
    if (h) h.el.classList.add("glow");
  }
  function nudgeHole(shape) { // stronger hint: hole wobbles and lights up
    const h = holes.find(x => x.shape === shape && !x.filled);
    if (!h) return;
    h.el.classList.remove("hint"); void h.el.offsetWidth; h.el.classList.add("hint");
    later(() => h.el && h.el.classList.remove("hint"), 2600);
  }

  /* Block is lifted out of the tray and positioned absolutely so it follows the finger with zero lag.
     An invisible placeholder stays in the tray so the other blocks don't shift. */
  function detachBlock(k) {
    if (k.free) { // cancel any ongoing return glide so the block follows the finger immediately
      if (k.returnT) { clearTimeout(k.returnT); k.returnT = null; }
      k.el.style.transition = "none";
      return;
    }
    k.el.classList.remove("enter"); // entrance animation must not override transform
    k.el.classList.add("lifted");
    const r = rectOf(k.el), o = rectOf(ss);
    k.w = r.width; k.h = r.height;
    const p = document.createElement("div");
    p.className = "ss-slot";
    p.style.width = r.width + "px"; p.style.height = r.height + "px";
    k.el.parentNode.insertBefore(p, k.el);
    k.slot = p;
    const s = k.el.style;
    s.position = "absolute"; s.left = "0px"; s.top = "0px";
    s.width = r.width + "px"; s.height = r.height + "px";
    s.transition = "none";
    k.ox = o.left; k.oy = o.top;
    k.x = r.left - o.left; k.y = r.top - o.top;
    s.transform = `translate(${k.x}px,${k.y}px)`;
    k.free = true;
  }
  function returnBlock(k) { // gently glides back to its slot in the tray
    if (!k.free || !k.el.isConnected) return;
    const r = rectOf(k.slot), o = rectOf(ss), s = k.el.style;
    k.el.classList.remove("lifted");
    s.transition = "transform .5s cubic-bezier(.3,1.3,.5,1)";
    s.transform = `translate(${r.left - o.left}px,${r.top - o.top}px)`;
    k.returnT = later(() => {
      k.returnT = null;
      if (!k.el.isConnected) return;
      k.el.style.cssText = "";
      k.free = false;
      if (k.slot) { k.slot.remove(); k.slot = null; }
    }, 520);
  }

  function finishInsert(k, hole) {
    if (!alive) return;
    k.el.remove();
    if (k.slot) { k.slot.remove(); k.slot = null; }
    hole.filled = true;
    hole.el.classList.remove("glow", "hint");
    hole.el.classList.add("filled");
    blocks = blocks.filter(x => x !== k);
    playSfx("clunk");
    Game.burstAt(hole.el, "⭐✨");
    try { Game.tone([784, 1046], .09, "sine"); } catch (e) {}
    Game.say(INFO[k.shape].name + "!", null, INFO[k.shape].audio);
    if (!holes.some(h => !h.filled)) boxFull();
  }

  // Block flies to the hole and sinks into the box
  function insertIntoBox(k, hole, long) {
    if (!alive || hole.filled) return;
    detachBlock(k);
    k.el.classList.remove("lifted", "selected");
    const r = rectOf(hole.el), o = rectOf(ss);
    const tx = r.left + r.width / 2 - o.left - k.w / 2;
    const ty = r.top + r.height / 2 - o.top - k.h / 2;
    const dur = long ? .52 : .34;
    playSfx("slurp");
    k.el.style.transition = `transform ${dur}s cubic-bezier(.35,.95,.45,1),opacity ${dur}s ease-in .12s`;
    k.el.style.transform = `translate(${tx}px,${ty}px) scale(.18)`;
    k.el.style.opacity = "0";
    later(() => finishInsert(k, hole), dur * 1000 + 90);
  }

  function handleWrong(k, hole) {
    if (hole) { hole.el.classList.remove("wrong"); void hole.el.offsetWidth; hole.el.classList.add("wrong"); }
    returnBlock(k);
    playSfx("wrong");
    const now = Date.now();
    if (now - lastWrong > 1000) {
      lastWrong = now;
      Game.say("Den passer ikke. Prøv et andet hul!", null, "sort-no-fit");
    }
    nudgeHole(k.shape);
    highlightHole(k.shape);
  }

  /* ---------- Finger dragging ---------- */
  function startDrag(k, e) {
    if (!alive || full || drag) return;
    if (e.button !== undefined && e.button > 0 && e.pointerType === "mouse") return;
    clearSelection();
    drag = { k, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
    const r = rectOf(k.el);
    drag.gx = e.clientX - r.left; drag.gy = e.clientY - r.top;
    detachBlock(k);
    drag.ox = k.ox; drag.oy = k.oy;
    try { k.el.setPointerCapture(e.pointerId); } catch (err) {}
    highlightHole(k.shape);
    try { e.preventDefault(); } catch (err) {}
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 10) drag.moved = true;
    const k = drag.k;
    if (!drag.moved) return;
    k.x = e.clientX - drag.gx - drag.ox;
    k.y = e.clientY - drag.gy - drag.oy;
    k.el.style.transform = `translate(${k.x}px,${k.y}px) scale(1.08)`;
    try { e.preventDefault(); } catch (err) {}
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    const k = d.k;
    try { k.el.releasePointerCapture(e.pointerId); } catch (err) {}
    if (!k.el.isConnected) return;
    all(".ss-hole").forEach(h => h.classList.remove("glow"));
    if (!d.moved) { returnBlock(k); selectBlock(k); return; } // a tap: lift and select block
    const br = rectOf(k.el);
    const bx = br.left + br.width / 2, by = br.top + br.height / 2;
    const match = holes.find(h => h.shape === k.shape && !h.filled);
    let dist = Infinity, nearest = null;
    holes.forEach(h => {
      if (h.filled) return;
      const r = rectOf(h.el);
      const dd = Math.hypot(bx - (r.left + r.width / 2), by - (r.top + r.height / 2));
      if (dd < dist) { dist = dd; nearest = h; }
    });
    // Generous drop radius so toddlers don't need pixel accuracy
    const threshold = match ? Math.max(rectOf(match.el).width, rectOf(match.el).height) * .82 : 80;
    if (match) {
      const r = rectOf(match.el);
      if (Math.hypot(bx - (r.left + r.width / 2), by - (r.top + r.height / 2)) <= threshold) {
        insertIntoBox(k, match, false);
        return;
      }
    }
    handleWrong(k, nearest && dist <= threshold ? nearest : null);
  }

  function onCancel(e) {
    if (drag && drag.id === e.pointerId) {
      const d = drag; drag = null;
      all(".ss-hole").forEach(h => h.classList.remove("glow"));
      returnBlock(d.k);
    }
  }

  function selectBlock(k) {
    if (!alive || full || !k.el.isConnected) return;
    if (selected === k) { speakShape(k); nudgeHole(k.shape); return; }
    clearSelection();
    selected = k;
    k.el.classList.add("selected");
    speakShape(k);
    nudgeHole(k.shape);
  }
  const speakShape = k => Game.say(INFO[k.shape].name + "!", null, INFO[k.shape].audio);

  function tapHole(h) {
    if (!alive || full || h.filled) return;
    if (!selected) { Game.say("Tag en klods først.", null, "sort-pick"); return; }
    const k = selected;
    if (k.shape === h.shape) { clearSelection(); insertIntoBox(k, h, true); }
    else handleWrong(k, h);
  }

  // Wait until voice finishes (at most ~2 s) so a line isn't cut off by the next one
  function whenQuiet(fn, n = 0) {
    if (Game.isTalking() && n < 21) later(() => whenQuiet(fn, n + 1), 100);
    else fn();
  }
  // Start next round in ms milliseconds, waiting for the animal to finish speaking (at most 6 s extra)
  function scheduleNextRound(ms) {
    if (nextTimer) clearTimeout(nextTimer);
    const id = ++planId;
    const check = (n = 0) => {
      if (id !== planId) return;
      if (Game.isTalking() && n < 40) { nextTimer = later(() => check(n + 1), 150); return; }
      nextRound();
    };
    nextTimer = later(check, ms);
  }

  /* ---------- Rounds ---------- */
  function buildBlocks(shapes) {
    const b1 = q(".ss-tray-1"), b2 = q(".ss-tray-2");
    b1.innerHTML = ""; b2.innerHTML = ""; q(".ss-holes").innerHTML = "";
    holes = []; blocks = [];
    // Holes in the lid in a fresh order (4 holes -> 2x2, 5-6 holes -> 3+2 / 3+3)
    const holeOrder = Game.shuffle(shapes.slice());
    q(".ss-holes").style.setProperty("--cols", shapes.length === 4 ? 2 : Math.min(3, shapes.length));
    holeOrder.forEach(f => {
      const h = document.createElement("div");
      h.className = "ss-hole"; h.dataset.shape = f;
      h.setAttribute("role", "button");
      h.setAttribute("aria-label", "Hul til " + INFO[f].name.toLowerCase());
      h.innerHTML = svgHole(f);
      h.onpointerdown = e => { try { e.preventDefault(); } catch (err) {} const hh = holes.find(x => x.el === h); if (hh) tapHole(hh); };
      q(".ss-holes").appendChild(h);
      holes.push({ shape: f, el: h, filled: false });
    });
    // Blocks in the trays (alternating sides so they sit evenly distributed)
    const blockOrder = Game.shuffle(shapes.slice());
    blockOrder.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ss-block enter";
      b.dataset.shape = f;
      b.setAttribute("aria-label", INFO[f].name);
      b.innerHTML = svgBlock(f);
      b.style.animationDelay = (i * .12) + "s";
      const k = { shape: f, el: b, free: false, slot: null, returnT: null };
      b.addEventListener("pointerdown", e => startDrag(k, e));
      b.addEventListener("contextmenu", e => e.preventDefault());
      (i % 2 === 0 ? b1 : b2).appendChild(b);
      blocks.push(k);
    });
  }

  function nextRound(first) {
    if (!alive) return;
    nextTimer = null;
    full = false; drag = null;
    clearSelection();
    if (!first) round++;
    const count = Math.min(3 + round, 6);
    const grew = !first && count > Math.min(3 + round - 1, 6);
    // Pick & preload this round's surprise animal SVG so the reveal is instant
    nextAnimal = Game.shuffle(ANIMALS.slice())[0];
    preloadImg(animalSrc(nextAnimal[1]));
    // Close lid and hide animal again
    q(".ss-box").classList.remove("open");
    q(".ss-popup").classList.remove("up", "hop");
    q(".ss-box").classList.remove("rattle");
    buildBlocks(ORDER.slice(0, count));
    if (first) Game.say("Hej! Kan du putte klodserne i kassen? Træk en klods hen til et hul.", null, "sort-hi");
    else if (grew) Game.say("Nu er der flere huller!", null, ["sort-more", "sort-block"]);
    else Game.say("Se, nu vælter klodserne ud igen!", null, "sort-again");
  }

  // Danish indefinite animal names (for "Det er en ko." — audio files is-<animal> shared with Find Animal)
  const INDEF = { cow: "en ko", cat: "en kat", dog: "en hund", pig: "en gris", duck: "en and", sheep: "et får",
    horse: "en hest", lion: "en løve", frog: "en frø", owl: "en ugle", hen: "en høne", mouse: "en mus",
    elephant: "en elefant", monkey: "en abe", fish: "en fisk", bee: "en bi", bear: "en bjørn", snake: "en slange" };

  // Box is full: first brief suspense ("Hvem gemmer sig i kassen?" while box rattles),
  // then lid pops open, animal emerges, and voice names it.
  function boxFull() {
    if (!alive || full) return;
    full = true; clearSelection();
    later(() => whenQuiet(() => { // let the shape name ("Trekanten!") finish first
      if (!alive) return;
      const d = nextAnimal || Game.shuffle(ANIMALS.slice())[0];
      nextAnimal = null;
      figure = d;
      Game.preload(["is-" + d[1], ...Game.yesAnimal(d[1])]);
      setIcon(q(".ss-figure"), animalSrc(d[1]), d[0]);
      const box = q(".ss-box");
      let popped = false;
      const knock = () => { // tiny knocks from inside while the animal waits
        if (popped || !alive) return;
        synthTone("sine", [[0, 190], [1, 85]], 0, .09, .3); synthNoise(0, .05, 300, .12);
        later(knock, 330 + Math.random() * 160);
      };
      const pop = () => {
        if (popped || !alive) return;
        popped = true;
        box.classList.remove("rattle");
        box.classList.add("open");
        later(() => {
          q(".ss-popup").classList.add("up");
          playSfx("spring");
          confetti(3);
          later(() => Game.say(`Det er ${INDEF[d[1]] || d[1]}!`, null, "is-" + d[1]), 175);
          scheduleNextRound(7000);
        }, 230);
      };
      box.classList.add("rattle");
      knock();
      Game.say("Hvem gemmer sig i kassen?", () => later(pop, 125), "sort-who");
      later(pop, 2750); // fallback if voice is interrupted
    }), 200);
  }

  // Deep-link helper: box immediately opens with the animal visible
  function showAnimal(d) {
    full = true; figure = d;
    Game.stopTalking();
    setIcon(q(".ss-figure"), animalSrc(d[1]), d[0]);
    q(".ss-box").classList.add("open");
    q(".ss-popup").classList.add("up");
  }

  function confetti(count = 1) {
    if (!alive) return;
    for (let i = 0; i < count; i++)
      later(() => Game.burst(innerWidth * (.1 + Math.random() * .8), innerHeight * (.12 + Math.random() * .42),
        "🎉⭐✨💫🎊"), i * 260);
  }

  function tapFigure() {
    if (!alive || !full || !figure) return;
    const s = q(".ss-popup");
    s.classList.remove("hop"); void s.offsetWidth; s.classList.add("hop");
    playSfx("hop");
    Game.burstAt(s, "🎉⭐✨💫");
    Game.say(figure[2], null, Game.yesAnimal(figure[1]));
    scheduleNextRound(4500); // enough time to hear the animal, then next round
  }

  Game.register({
    id: "shape-sorter", name: "Puttekassen", icon: "📦", color: "#ffe9a8",
    start(r) {
      Game.preload(["sort-hi", "sort-block", "sort-no-fit", "sort-pick",
        "sort-who", "sort-more", "sort-again", ...ORDER.map(f => INFO[f].audio)]);
      preloadImg(speakerSrc);
      root = r; alive = true; timers = []; holes = []; blocks = [];
      selected = null; drag = null; full = false; round = 0; nextTimer = null; lastWrong = 0; figure = null; nextAnimal = null; planId = 0;

      root.innerHTML = `<div class="ss">
        <button class="ss-say" aria-label="Hør det igen"></button>
        <div class="ss-stage">
          <div class="ss-mid">
            <div class="ss-box">
              <div class="ss-shadow" aria-hidden="true"></div>
              <div class="ss-lid-zone">
                <div class="ss-inner"></div>
                <div class="ss-lid"><div class="ss-holes"></div></div>
                <div class="ss-popup"><div class="ss-figure"></div></div>
              </div>
              <div class="ss-body"><div class="ss-handle"></div></div>
            </div>
          </div>
          <div class="ss-tray-pair">
            <div class="ss-tray ss-tray-1"></div>
            <div class="ss-tray ss-tray-2"></div>
          </div>
        </div>
      </div>`;
      ss = q(".ss");
      setIcon(q(".ss-say"), speakerSrc, "🔊");
      q(".ss-say").onclick = () => {
        if (selected) speakShape(selected);
        else Game.say("Træk klodsen hen til hullet.", null, "sort-block");
      };
      q(".ss-popup").addEventListener("pointerdown", e => { e.preventDefault(); tapFigure(); });
      addEventListener("pointermove", onMove);
      addEventListener("pointerup", onUp);
      addEventListener("pointercancel", onCancel);
      // Deep links for testing: round-1..round-4 (3-6 shapes), selected, full, animal or animal-<key> (e.g. animal-cow)
      const deep = (Game.deep || "").toLowerCase();
      const m = deep.match(/^round-(\d)$/);
      if (m) round = Math.max(0, Math.min(3, +m[1] - 1));
      nextRound(true);
      if (deep === "selected") selectBlock(blocks[0]);
      if (deep === "full" || deep.startsWith("animal")) {
        blocks.forEach(k => { const h = holes.find(x => x.shape === k.shape); k.el.remove(); h.filled = true; h.el.classList.add("filled"); });
        blocks = [];
        if (deep === "full") boxFull();
        else showAnimal(ANIMALS.find(d => d[1] === deep.slice(7)) || ANIMALS[0]);
      }
    },
    stop() {
      alive = false; planId++;
      timers.forEach(clearTimeout); timers = [];
      if (nextTimer) clearTimeout(nextTimer);
      drag = null; selected = null;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
    }
  });
})();
