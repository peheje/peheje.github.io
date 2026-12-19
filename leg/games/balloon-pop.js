// Game: Balloon Pop — balloons float up over a meadow, tap to pop. The voice says the color,
// and each color plays its own note so you make music as you pop.
// Some balloons have an animal inside: it floats down onto the meadow and stays there (tap it to hear its sound).
// Every 10 balloons a giant balloon appears that takes three taps. No lose state.
(function () {
  // color, English key, Danish name, note (C-major pentatonic so everything sounds pleasant together)
  const COLORS = [
    ["#ff5c5c", "red", "rød", 523], ["#ff9f43", "orange", "orange", 587], ["#ffc93c", "yellow", "gul", 659], ["#5cc46b", "green", "grøn", 784],
    ["#4d96ff", "blue", "blå", 880], ["#b57dff", "purple", "lilla", 1047], ["#ff7fbf", "pink", "lyserød", 1175]
  ];
  // Animals that can ride inside a balloon (the yes-<animal> audio clips are shared with Find Animal)
  const ANIMALS = [
    ["🐄", "cow", "ko"], ["🐈", "cat", "kat"], ["🐕", "dog", "hund"], ["🐖", "pig", "gris"], ["🦆", "duck", "and"], ["🐑", "sheep", "får"],
    ["🐸", "frog", "frø"], ["🐔", "hen", "høne"], ["🐭", "mouse", "mus"], ["🐘", "elephant", "elefant"], ["🐒", "monkey", "abe"], ["🐻", "bear", "bjørn"]
  ];
  const PRAISE = ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"];
  const ANIMAL_IMG = id => `images/find-animal/${id}.svg`;
  const BALLOON_IMG = "images/balloon-pop/balloon.svg";
  const imgTag = (src, cls = "") => `<img class="bp-svg${cls ? " " + cls : ""}" src="${src}" alt="" draggable="false">`;
  const attachFallback = (img, emoji) => {
    if (!img) return;
    img.onerror = function () { this.replaceWith(document.createTextNode(emoji)); };
  };
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  // Curly string below the balloon
  const STRING_IMG = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 100"><path d="M10 0 C2 12 18 22 10 34 C2 46 18 56 10 68 C4 78 14 88 10 100" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="2"/></svg>')}")`;

  Game.css("css-balloon-pop", `
    .bp{position:relative;height:100%;overflow:hidden;overflow:clip;background:linear-gradient(#6ec0f0 0%,#a9dcfa 48%,#d8f1ff 66%)}
    .bp-sun{position:absolute;right:7%;top:6%;width:clamp(70px,14vh,130px);aspect-ratio:1;border-radius:50%;cursor:pointer;z-index:2;
      background:radial-gradient(circle,#fff3a0 0 40%,#ffd84a 41% 52%,rgba(255,216,74,.35) 54%,rgba(255,216,74,0) 70%);animation:bp-glow 3s ease-in-out infinite alternate}
    .bp-sun.happy{animation:bp-sunpop .55s ease-out}
    @keyframes bp-sunpop{35%{transform:scale(1.24) rotate(12deg)}70%{transform:scale(.95) rotate(-6deg)}100%{transform:scale(1) rotate(0)}}
    @keyframes bp-glow{to{transform:scale(1.07)}}
    .bp-cloud{position:absolute;height:clamp(28px,5vh,48px);border-radius:99px;background:#fff;opacity:.95;pointer-events:none;animation:bp-drift linear infinite}
    .bp-cloud::before,.bp-cloud::after{content:"";position:absolute;background:#fff;border-radius:50%}
    .bp-cloud::before{width:46%;aspect-ratio:1;left:14%;bottom:30%}
    .bp-cloud::after{width:34%;aspect-ratio:1;right:16%;bottom:36%}
    @keyframes bp-drift{from{transform:translateX(-30vw)}to{transform:translateX(130vw)}}
    .bp-hill{position:absolute;left:-15%;right:-15%;border-radius:50% 50% 0 0;pointer-events:none}
    /* Far hill extends all the way down so the sky never peeks out underneath on the right edge */
    .bp-hill.far{bottom:0;height:42%;border-radius:50% 50% 0 0/31% 31% 0 0;background:linear-gradient(#bfe6a8,#9fd486 62%)}
    .bp-hill.near{bottom:0;height:22%;left:-25%;right:-5%;background:linear-gradient(#95d775,#5fae4a);border-radius:60% 40% 0 0/100% 100% 0 0}
    .bp-tree{position:absolute;bottom:17%;width:clamp(10px,1.6vh,18px);height:clamp(40px,9vh,90px);background:#8a592e;border-radius:6px;cursor:pointer;z-index:1}
    .bp-tree.rustle::before{animation:bp-rustle .45s ease-in-out!important}
    @keyframes bp-rustle{25%{transform:translateX(-50%) rotate(-11deg) scale(1.08)}65%{transform:translateX(-50%) rotate(9deg) scale(1.04)}100%{transform:translateX(-50%) rotate(0)}}
    .bp-tree::after{content:"";position:absolute;left:50%;bottom:-5px;width:clamp(46px,9vh,96px);height:clamp(10px,2vh,18px);transform:translateX(-50%);
      border-radius:50%;background:radial-gradient(closest-side,rgba(40,85,30,.28),rgba(40,85,30,0))}
    .bp-tree::before{content:"";position:absolute;left:50%;bottom:70%;width:clamp(50px,11vh,110px);aspect-ratio:1;transform:translateX(-50%);border-radius:50%;
      transform-origin:50% 95%;animation:bp-tree-sway 5.5s ease-in-out infinite alternate;
      background:radial-gradient(circle at 32% 30%,#a6df92 0 14%,transparent 15%),radial-gradient(circle at 50% 60%,#5aa94f,#3d7f3a 75%)}
    .bp-tree:nth-of-type(even)::before{animation-delay:-2.6s}
    @keyframes bp-tree-sway{from{transform:translateX(-50%) rotate(-2deg)}to{transform:translateX(-50%) rotate(2deg)}}
    /* Flower: yellow center, five petals (box-shadows of the center), stem, and a leaf */
    .bp-flower{position:absolute;font-size:clamp(8px,1.5vh,13px);width:1em;height:1em;border-radius:50%;cursor:pointer;z-index:2;background:#ffd84a;
      transform-origin:50% 3.6em;animation:bp-flower-sway 4.2s ease-in-out infinite alternate;
      box-shadow:0 -.78em 0 .08em var(--f),.74em -.24em 0 .08em var(--f),.46em .63em 0 .08em var(--f),-.46em .63em 0 .08em var(--f),-.74em -.24em 0 .08em var(--f)}
    .bp-flower.hop{animation:bp-flhop .5s ease-out!important}
    @keyframes bp-flhop{35%{transform:scale(1.45) translateY(-10px)}70%{transform:scale(.92)}100%{transform:scale(1)}}
    .bp-flower:nth-of-type(2n){animation-duration:5s;animation-delay:-1.5s}
    .bp-flower:nth-of-type(3n){animation-duration:3.7s;animation-delay:-2.8s}
    @keyframes bp-flower-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
    .bp-flower::before{content:"";position:absolute;left:50%;top:1.2em;width:.24em;height:2.4em;margin-left:-.12em;background:#3d7f3a;border-radius:.12em}
    .bp-flower::after{content:"";position:absolute;left:.5em;top:2em;width:1.15em;height:.55em;background:#4f9a43;border-radius:0 100% 0 100%;transform:rotate(-20deg)}
    .bp-tuft{position:absolute;width:clamp(22px,3.6vh,38px);height:clamp(14px,2.4vh,26px);pointer-events:none;transform-origin:50% 100%;
      animation:bp-flower-sway 4.6s ease-in-out infinite alternate}
    .bp-svg{object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none;display:block}
    .bp-count{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);
      display:inline-flex;align-items:center;gap:.2em;line-height:1;
      background:var(--card);border-radius:999px;padding:.2em .8em;font-weight:800;font-size:clamp(26px,5vh,48px);
      box-shadow:0 5px 0 #8fc3e0;z-index:3;font-variant-numeric:tabular-nums;pointer-events:none}
    .bp-count-icon{width:1.05em;height:1.05em;flex:none}

    /* Balloons: glossy surface with highlight, knot, and curly string */
    /* Balloon shape: wide top, tapering toward the knot; sharp highlight top-left and edge shading */
    .bp .balloon{border-radius:50% 50% 50% 50%/40% 40% 60% 60%;
      background:radial-gradient(11% 16% at 31% 25%,rgba(255,255,255,.9) 55%,rgba(255,255,255,0) 100%),
      radial-gradient(4% 5% at 24% 44%,rgba(255,255,255,.6) 50%,rgba(255,255,255,0) 100%),
      radial-gradient(70% 70% at 38% 32%,rgba(255,255,255,.18),rgba(255,255,255,0) 55%,rgba(0,0,0,.2) 100%),var(--c);
      box-shadow:inset -5px -8px 14px rgba(0,0,0,.1);z-index:2}
    .bp .balloon::before{content:"";position:absolute;left:50%;top:97%;width:17%;height:7%;transform:translateX(-50%);background:var(--c);
      clip-path:polygon(32% 0,68% 0,100% 100%,0 100%);border-radius:0 0 40% 40%;filter:brightness(.78)}
    .bp .balloon::after{width:16px;height:9vh;background:${STRING_IMG} center/100% 100% no-repeat;transform:translateX(-50%);top:104%}
    /* Translucent balloon with a large animal inside and specular highlight on top so it looks enclosed in rubber */
    .bp .balloon.animal{--c:#e9f6ff;border:2px solid rgba(255,255,255,.85);
      background:radial-gradient(70% 70% at 40% 34%,rgba(255,255,255,.35),rgba(255,255,255,.12) 55%,rgba(150,205,240,.55) 100%);
      box-shadow:inset -5px -8px 16px rgba(80,150,210,.25),0 0 0 1px rgba(80,150,210,.18)}
    .bp .balloon.animal::before{background:#d9efff;filter:none;box-shadow:inset 0 -2px 0 rgba(80,150,210,.35)}
    .bp .balloon.animal span{position:absolute;inset:0;display:grid;place-items:center;padding-top:6%;font-size:clamp(50px,9vh,92px);line-height:1;pointer-events:none}
    .bp .balloon.animal span .bp-svg{width:74%;height:auto;max-height:74%;aspect-ratio:1}
    .bp .balloon.animal span::after{content:"";position:absolute;inset:0;border-radius:inherit;z-index:1;
      background:radial-gradient(11% 16% at 31% 25%,rgba(255,255,255,.95) 55%,rgba(255,255,255,0) 100%),
        radial-gradient(4% 5% at 24% 44%,rgba(255,255,255,.7) 50%,rgba(255,255,255,0) 100%)}
    .bp .balloon.giant{--w:clamp(150px,min(30vh,52vw),280px);width:var(--w);left:calc(50% - var(--w) / 2);z-index:3;animation:bp-up 5s ease-out forwards,bp-bob 2s ease-in-out 5s infinite alternate;
      /* Rainbow balloon: vertical stripes (like a hot-air balloon); edge shading makes them curve */
      background:radial-gradient(11% 16% at 31% 25%,rgba(255,255,255,.9) 55%,rgba(255,255,255,0) 100%),
        radial-gradient(4% 5% at 24% 44%,rgba(255,255,255,.6) 50%,rgba(255,255,255,0) 100%),
        radial-gradient(62% 62% at 42% 36%,rgba(255,255,255,.2),rgba(255,255,255,0) 50%,rgba(0,0,0,.3) 100%),
        linear-gradient(90deg,#ff5c5c 0 14.3%,#ff9f43 0 28.6%,#ffc93c 0 42.9%,#5cc46b 0 57.1%,#4d96ff 0 71.4%,#b57dff 0 85.7%,#ff7fbf 0);
      transition:scale .2s}
    .bp .balloon.giant::before{background:#5cc46b}
    @keyframes bp-up{from{transform:translateY(0)}to{transform:translateY(-58vh)}}
    @keyframes bp-bob{from{transform:translateY(-58vh)}to{transform:translateY(-61vh) rotate(3deg)}}
    .bp-bit{position:absolute;width:clamp(10px,1.8vh,16px);height:clamp(6px,1vh,10px);border-radius:3px;pointer-events:none;z-index:4;
      animation:bp-bit .6s ease-out forwards}
    @keyframes bp-bit{to{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}
    .bp-word{position:absolute;font-weight:800;font-size:clamp(30px,6vh,56px);color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.25);
      pointer-events:none;z-index:4;animation:bp-word 1s ease-out forwards}
    @keyframes bp-word{from{transform:translate(-50%,-50%) scale(.6)}30%{transform:translate(-50%,-70%) scale(1.15)}to{transform:translate(-50%,-140%);opacity:0}}
    /* Animals on the meadow: soft shadow on the grass + gentle breathing */
    .bp-pet{position:absolute;bottom:calc(3vh + env(safe-area-inset-bottom,0px));font-size:clamp(46px,9vh,84px);width:1em;height:1em;line-height:1;padding:0;background:none;z-index:3;
      transform:translateX(-50%);transition:opacity .4s;transform-origin:50% 90%;animation:bp-pet-idle 3s ease-in-out infinite}
    .bp-pet .bp-svg{width:100%;height:100%}
    .bp-pet::after{content:"";position:absolute;left:12%;right:12%;bottom:-4px;height:14%;border-radius:50%;z-index:-1;
      background:radial-gradient(closest-side,rgba(35,75,28,.3),rgba(35,75,28,0))}
    .bp-pet:nth-of-type(even){animation-delay:-1.4s}
    @keyframes bp-pet-idle{0%,100%{transform:translateX(-50%) scale(1,1)}50%{transform:translateX(-50%) scale(.97,1.04) translateY(-2px)}}
    .bp-pet.fall{animation:bp-fall var(--t) cubic-bezier(.5,0,.8,.6) forwards}
    @keyframes bp-fall{from{transform:translate(-50%,var(--from)) rotate(-20deg)}75%{transform:translate(-50%,0) rotate(5deg)}88%{transform:translate(-50%,-14%)}to{transform:translate(-50%,0)}}
    .bp-pet.hop{animation:bp-hop .55s}
    @keyframes bp-hop{40%{transform:translate(-50%,-30%) scale(1.1)}}
    .bp-pet.gone{opacity:0}
    @media (prefers-reduced-motion:reduce){.bp-sun,.bp-cloud,.bp-tree::before,.bp-flower,.bp-tuft,.bp-bit,.bp-pet,.bp-pet.fall,.bp-pet.hop{animation:none}.bp .balloon.giant{animation:none;transform:translateY(-58vh)}}
  `);

  let root, field, pops, alive, timers, spawner, sinceAnimal, giant, pets, praising = false, queuedAnimal = null;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);

  // Soft chime in the balloon's note on top of a small pop
  function chime(f) {
    Game.tone([f, f * 2], .09, "triangle");
    Game.tone([f], .25, "sine");
  }

  function bits(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i"); b.className = "bp-bit";
      const a = i / n * Math.PI * 2 + Math.random() * .5, d = 50 + Math.random() * 70;
      b.style.left = x + "px"; b.style.top = y + "px"; b.style.background = col;
      b.style.setProperty("--dx", Math.cos(a) * d + "px"); b.style.setProperty("--dy", Math.sin(a) * d + "px");
      b.style.setProperty("--r", (Math.random() * 540 | 0) + "deg");
      field.appendChild(b); setTimeout(() => b.remove(), 650);
    }
  }
  function center(el) {
    const r = el.getBoundingClientRect(), fr = field.getBoundingClientRect();
    return [r.left + r.width / 2 - fr.left, r.top + r.height / 2 - fr.top];
  }
  function word(x, y, txt) {
    const w = document.createElement("div"); w.className = "bp-word"; w.textContent = txt;
    w.style.left = x + "px"; w.style.top = y + "px"; field.appendChild(w); setTimeout(() => w.remove(), 1000);
  }
  const count = () => { q(".bp-count-num").textContent = pops; };
  // Balloon bursts right where it is (freeze position, puff up, and fade out)
  function burstB(b) {
    const t = getComputedStyle(b).transform;
    b.classList.add("popped"); b.style.animation = "none"; b.style.transform = t === "none" ? "" : t;
    b.style.transition = "scale .18s ease-out,opacity .18s ease-out"; void b.offsetWidth;
    b.style.scale = (parseFloat(b.style.scale) || 1) * 1.5; b.style.opacity = 0;
    setTimeout(() => b.remove(), 220);
  }

  // opt (only for deep links): { animal: true/false, color: index, left: %, still: true }
  function spawn(opt = {}) {
    if (!alive) return;
    sinceAnimal++;
    const withAnimal = opt.animal ?? (Game.deep === "animal" || (sinceAnimal > 5 && Math.random() < .3));
    const b = document.createElement("button");
    b.className = "balloon";
    b.style.left = (opt.left ?? 4 + Math.random() * 82) + "%";
    // Still: the balloon sits mid-sky without floating (for inspecting shapes)
    if (opt.still) { b.style.animationDelay = "-3.6s"; b.style.animationPlayState = "paused"; }
    b.style.animationDuration = (opt.still ? 8 : 6 + Math.random() * 4) + "s"; // slow enough for small fingers
    b.onanimationend = () => b.remove();
    if (withAnimal) {
      sinceAnimal = 0;
      const a = ANIMALS[Math.random() * ANIMALS.length | 0];
      b.classList.add("animal"); b.innerHTML = `<span>${imgTag(ANIMAL_IMG(a[1]))}</span>`; b.setAttribute("aria-label", "Ballon med dyr");
      attachFallback(b.querySelector("img"), a[0]);
      b.onpointerdown = () => popAnimal(b, a);
    } else {
      const [col, key, name, f] = COLORS[opt.color ?? Math.random() * COLORS.length | 0];
      b.style.setProperty("--c", col); b.setAttribute("aria-label", name + " ballon");
      b.onpointerdown = () => {
        if (b.classList.contains("popped")) return;
        const [x, y] = center(b); burstB(b); Game.sfx.pop(); chime(f);
        bits(x, y, col); word(x, y, name);
        scored();
        if (!Game.isTalking()) Game.say(name, null, `color-${key}`); // say the color, but don't interrupt praise
      };
    }
    field.appendChild(b);
  }

  function scored() {
    pops++; count();
    if (pops % 10 === 0) later(bigOne, 500);
  }

  // The animal floats down onto the meadow and stays there
  function popAnimal(b, a) {
    if (b.classList.contains("popped")) return;
    const [x, y] = center(b); burstB(b); Game.sfx.pop(); Game.tone([784, 988, 1175], .08);
    bits(x, y, "#ffffff", 8);
    scored();
    placePet(a, x, y, true);
    sayAnimal(a);
  }

  // The animal makes its sound, without interrupting praise after the giant balloon: it waits for silence.
  // If multiple animals are popped meanwhile, only the last one waits.
  function sayAnimal(a) {
    if (praising && Game.isTalking()) { const waiting = queuedAnimal; queuedAnimal = a; if (!waiting) waitSpeak(); return; }
    Game.say(a[2], null, Game.yesAnimal(a[1]));
  }
  function waitSpeak() {
    later(() => {
      if (praising && Game.isTalking()) return waitSpeak();
      const a = queuedAnimal; queuedAnimal = null; Game.say(a[2], null, Game.yesAnimal(a[1]));
    }, 250);
  }

  // Place an animal on the meadow (fall = float down from x,y; otherwise just stand there)
  function placePet(a, x, y, fall) {
    const p = document.createElement("button"); p.className = "bp-pet" + (fall ? " fall" : "");
    p.innerHTML = imgTag(ANIMAL_IMG(a[1]));
    attachFallback(p.querySelector("img"), a[0]);
    p.setAttribute("aria-label", a[2]);
    const fh = field.clientHeight;
    // Find the free spot on the meadow closest to the balloon (outermost spot at least 52 px from edge so the animal isn't clipped)
    const ns = Math.max(3, Math.min(6, field.clientWidth / 110 | 0)), m = Math.max(8, 52 / field.clientWidth * 100), SLOTS = Array.from({ length: ns }, (_, i) => Math.round(m + i * (100 - 2 * m) / (ns - 1))), taken = pets.map(o => o._slot), want = x / field.clientWidth * 100;
    const free = SLOTS.filter(v => !taken.includes(v)), slot = (free.length ? free : SLOTS).sort((u, v) => Math.abs(u - want) - Math.abs(v - want))[0];
    if (taken.includes(slot)) { const old = pets.find(o => o._slot === slot); pets = pets.filter(o => o !== old); old.classList.add("gone"); setTimeout(() => old.remove(), 450); }
    // "_slot" instead of "slot": slot is a built-in DOM property that coerces numbers to strings
    p._slot = slot; p.style.left = slot + "%";
    field.appendChild(p);
    const fromY = y - (fh - p.offsetHeight / 2 - fh * .03);
    p.style.setProperty("--from", fromY + "px"); p.style.setProperty("--t", Math.max(.6, Math.abs(fromY) / 700) + "s");
    p.onanimationend = () => p.classList.remove("fall", "hop");
    p.onpointerdown = () => { p.classList.remove("hop"); void p.offsetWidth; p.classList.add("hop"); sayAnimal(a); };
    // At most 6 animals on the meadow; the oldest one leaves
    pets.push(p);
    if (pets.length > SLOTS.length) { const old = pets.shift(); old.classList.add("gone"); setTimeout(() => old.remove(), 450); }
  }

  // Giant rainbow balloon: three taps and it pops with a celebration and praise
  function bigOne() {
    if (giant) return;
    const b = document.createElement("button");
    b.className = "balloon giant"; b.setAttribute("aria-label", "Kæmpe-ballon");
    let hits = 0;
    b.onpointerdown = () => {
      if (b.classList.contains("popped")) return;
      hits++;
      if (hits < 3) {
        b.style.scale = 1 + hits * .15;
        Game.tone([300 + hits * 150, 500 + hits * 150], .1, "sine");
        return;
      }
      const [x, y] = center(b); burstB(b); giant = null;
      Game.sfx.pop(); Game.sfx.fanfare();
      COLORS.forEach((c, i) => setTimeout(() => alive && bits(x + (Math.random() - .5) * 120, y + (Math.random() - .5) * 120, c[0], 8), i * 60));
      Game.burst(x + field.getBoundingClientRect().left, y + field.getBoundingClientRect().top, "⭐🌟✨🎉⭐🌟✨🎉");
      const p = Math.random() * PRAISE.length | 0, n = Math.min(200, Math.round(pops / 10) * 10);
      praising = true;
      Game.say(`${n} balloner! ${PRAISE[p]}`, () => { praising = false; }, [`balloons-${n}`, `praise-${p}`]);
    };
    giant = b;
    field.appendChild(b);
    Game.tone([392, 523, 659, 784], .1);
  }

  Game.register({
    id: "balloon-pop", name: "Ballon-pop", icon: "🎈", color: "var(--sky)",
    start(r) {
      root = r; pops = 0; alive = true; timers = []; sinceAnimal = 3; giant = null; pets = [];
      const flowers = [["#ff7fbf", 8, 8], ["#fff", 22, 5], ["#ff5c5c", 40, 9], ["#b57dff", 58, 6], ["#fff", 74, 10], ["#ff9f43", 90, 7]]
        .map(([f, x, y]) => `<i class="bp-flower" style="--f:${f};left:${x}%;bottom:${y}%"></i>`).join("");
      const tufts = [[15, 4], [32, 11], [49, 4], [66, 9], [83, 5]]
        .map(([x, y], i) => `<svg class="bp-tuft" style="left:${x}%;bottom:${y}%;animation-delay:-${i * .9}s" viewBox="0 0 36 22" aria-hidden="true"><path d="M6 21 Q2 10 9 4 Q12 12 16 20 M16 21 Q17 7 22 2 Q22 12 22 21 M23 21 Q28 11 33 6 Q30 14 27 21" fill="none" stroke="#4f9a43" stroke-width="3.2" stroke-linecap="round"/></svg>`).join("");
      root.innerHTML = `<div class="bp">
        <div class="bp-sun" role="button" aria-label="Sol"></div>
        <div class="bp-cloud" style="top:12%;width:clamp(90px,16vw,170px);animation-duration:60s;animation-delay:-10s"></div>
        <div class="bp-cloud" style="top:28%;width:clamp(70px,12vw,130px);animation-duration:85s;animation-delay:-50s"></div>
        <div class="bp-hill far"></div>
        <div class="bp-tree" style="left:10%" role="button" aria-label="Træ"></div><div class="bp-tree" style="right:14%;bottom:18%" role="button" aria-label="Træ"></div>
        <div class="bp-hill near"></div>${tufts}${flowers}
        <div class="bp-count">${imgTag(BALLOON_IMG, "bp-count-icon")}<span class="bp-count-num">0</span></div></div>`;
      field = q(".bp");
      attachFallback(q(".bp-count-icon"), "🎈");
      const sunEl = q(".bp-sun");
      sunEl.onpointerdown = () => {
        sunEl.classList.remove("happy"); void sunEl.offsetWidth; sunEl.classList.add("happy");
        Game.tone([523, 659, 784, 1047], .07);
        const [x, y] = center(sunEl); bits(x, y, "#ffd84a", 10);
      };
      root.querySelectorAll(".bp-tree").forEach(tr => {
        tr.onpointerdown = () => {
          tr.classList.remove("rustle"); void tr.offsetWidth; tr.classList.add("rustle");
          Game.tone([392, 440], .06, "triangle");
          const [x, y] = center(tr); bits(x, y - 35, "#8fd674", 8);
        };
      });
      root.querySelectorAll(".bp-flower").forEach((fl, i) => {
        fl.onpointerdown = () => {
          fl.classList.remove("hop"); void fl.offsetWidth; fl.classList.add("hop");
          chime(COLORS[i % COLORS.length][3]);
          const [x, y] = center(fl); bits(x, y, getComputedStyle(fl).getPropertyValue("--f").trim() || "#ffd84a", 6);
        };
      });
      Game.preload([...COLORS.map(c => "color-" + c[1]), ...PRAISE.map((_, i) => "praise-" + i), ...ANIMALS.flatMap(a => Game.yesAnimal(a[1])),
        ...Array.from({ length: 20 }, (_, i) => `balloons-${(i + 1) * 10}`)]);
      [BALLOON_IMG, ...ANIMALS.map(a => ANIMAL_IMG(a[1]))].forEach(src => { const im = new Image(); im.src = src; });
      // Deep links for testing: giant, animal, meadow, still
      const deep = Game.deep;
      if (deep === "still") {
        COLORS.forEach((_, i) => spawn({ animal: false, color: i, left: 3 + i * 11, still: true }));
        spawn({ animal: true, left: 80, still: true });
        return;
      }
      if (deep === "meadow") {
        const w = field.clientWidth;
        ANIMALS.slice(0, 6).forEach(a => placePet(a, w / 2, 0, false));
      }
      if (deep === "giant") { pops = 9; count(); later(scored, 300); }
      Game.say("Pop ballonerne!", null, "pop-balloons");
      for (let i = 0; i < 3; i++) later(spawn, i * 400);
      spawner = setInterval(spawn, 1100);
    },
    stop() { alive = false; clearInterval(spawner); timers.forEach(clearTimeout); praising = false; queuedAnimal = null; }
  });
})();
