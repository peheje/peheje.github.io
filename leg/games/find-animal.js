// Game: Find the animal — the voice asks for an animal, the child taps the right one.
// 2 animals at first, 3 after 5 stars, 4 after 10. After 15 stars, the animals hide every other round
// behind a bush, a box, a cloud, or a tree so only part of them is visible. Balloon party every 5 stars.
(function () {
  const ANIMALS = [
    { emoji: "🐄", id: "cow", def: "koen", name: "ko", sound: "muh" },
    { emoji: "🐈", id: "cat", def: "katten", name: "kat", sound: "miav" },
    { emoji: "🐕", id: "dog", def: "hunden", name: "hund", sound: "vov vov" },
    { emoji: "🐖", id: "pig", def: "grisen", name: "gris", sound: "øf øf" },
    { emoji: "🦆", id: "duck", def: "anden", name: "and", sound: "rap rap" },
    { emoji: "🐑", id: "sheep", def: "fåret", name: "får", sound: "mææh" },
    { emoji: "🐎", id: "horse", def: "hesten", name: "hest", sound: "ihahaha" },
    { emoji: "🦁", id: "lion", def: "løven", name: "løve", sound: "roaaar" },
    { emoji: "🐸", id: "frog", def: "frøen", name: "frø", sound: "kvæk kvæk" },
    { emoji: "🦉", id: "owl", def: "uglen", name: "ugle", sound: "uhu" },
    { emoji: "🐔", id: "hen", def: "hønen", name: "høne", sound: "gok gok" },
    { emoji: "🐭", id: "mouse", def: "musen", name: "mus", sound: "pip pip" },
    { emoji: "🐘", id: "elephant", def: "elefanten", name: "elefant", sound: "trut" },
    { emoji: "🐒", id: "monkey", def: "aben", name: "abe", sound: "uh uh ah ah" },
    { emoji: "🐟", id: "fish", def: "fisken", name: "fisk", sound: "blub blub" },
    { emoji: "🐝", id: "bee", def: "bien", name: "bi", sound: "bzzz" },
    { emoji: "🐻", id: "bear", def: "bjørnen", name: "bjørn", sound: "brum" },
    { emoji: "🐍", id: "snake", def: "slangen", name: "slange", sound: "sssss" }
  ];
  const NEUTER = ["sheep", "bee"];
  // How an animal hides on the card, and which props fit each side
  const HIDE_SIDES = { "v-top": ["bush", "bush", "box", "cloud"], "v-bottom": ["box", "cloud"], "v-left": ["tree", "bush"], "v-right": ["tree", "bush"] };
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // Hiding props are drawn as SVG in the prop's box (in % of the card: 108×62 / 108×50 / 62×108).
  // "d" is distance from the open edge (the side where the animal peeks out), "x" is along the edge.
  const BOX = { "v-top": [108, 62], "v-bottom": [108, 50], "v-left": [62, 108], "v-right": [62, 108] };
  function drawHide(hide, side) {
    const [W, H] = BOX[side];
    const P = (x, d) => side === "v-top" ? [x, d] : side === "v-bottom" ? [x, H - d] : side === "v-left" ? [d, x] : [W - d, x];
    const C = (x, d, r, f) => { const [cx, cy] = P(x, d); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"/>`; };
    const R = (d0, f) => { // fills everything from distance d0 inward
      const [x0, y0] = P(-10, d0), [x1, y1] = P(118, 140);
      return `<rect x="${Math.min(x0, x1)}" y="${Math.min(y0, y1)}" width="${Math.abs(x1 - x0)}" height="${Math.abs(y1 - y0)}" fill="${f}"/>`;
    };
    let g = "";
    if (hide === "bush") {
      const top = [[2, 22, 15], [20, 14, 17], [40, 9, 18], [60, 11, 18], [80, 9, 17], [98, 15, 16], [112, 22, 14]];
      g = R(20, "#3f8a3b") + top.map(([x, d, r]) => C(x, d + 2, r, "#3f8a3b")).join("")
        + top.map(([x, d, r]) => C(x, d, r - 2, "#5fae50")).join("")
        + top.map(([x, d, r]) => C(x - r * .3, d - r * .3, r * .45, "#8fd07a")).join("")
        + [[16, 36, 11], [46, 34, 12], [76, 36, 11], [100, 40, 10], [30, 50, 9], [62, 50, 10], [90, 54, 9]].map(([x, d, r]) => C(x, d, r, "#529f47")).join("")
        + [[28, 26], [70, 24], [52, 42], [92, 30]].map(([x, d]) => C(x, d, 2.6, "#e9506b")).join("");
    } else if (hide === "cloud") {
      const top = [[4, 24, 16], [22, 16, 18], [44, 10, 21], [68, 12, 20], [90, 17, 18], [108, 24, 16]];
      g = R(20, "#b9d2ea") + top.map(([x, d, r]) => C(x, d, r + 1.6, "#b9d2ea")).join("")
        + R(22, "#fff") + top.map(([x, d, r]) => C(x, d, r, "#fff")).join("");
    } else if (hide === "box") {
      // Cardboard box: the open edge has flaps, and a tape strip runs down the middle
      const [bx0, by0] = P(4, 8), [bx1, by1] = P(104, 140);
      const box = `<rect x="${Math.min(bx0, bx1)}" y="${Math.min(by0, by1)}" width="${Math.abs(bx1 - bx0)}" height="${Math.abs(by1 - by0)}" rx="3" fill="#d39a5e"/>`;
      const poly = (pts, f) => `<polygon points="${pts.map(([x, d]) => P(x, d).join(",")).join(" ")}" fill="${f}"/>`;
      g = (side === "v-top" ? poly([[6, 8], [0, 1], [40, 3], [52, 8]], "#e2b07a") + poly([[56, 8], [68, 2], [108, 1], [102, 8]], "#e2b07a") : "")
        + box + poly([[4, 8], [104, 8], [104, 15], [4, 15]], "#b97f45")
        + poly([[47, 15], [61, 15], [61, 140], [47, 140]], "#ecc998")
        + poly([[14, 26], [36, 26], [36, 30], [14, 30]], "#b97f45") + poly([[72, 26], [94, 26], [94, 30], [72, 30]], "#b97f45");
    } else { // tree: trunk with bark, a knothole, and a leafy canopy at the top
      const bark = [16, 26, 38, 50].map(x => { const [a] = P(0, 4 + x * .9); return `<path d="M${a} 18 q3 20 0 40 t0 50" stroke="#7a4c24" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; }).join("");
      const [kx] = P(0, 30), [sx0] = P(0, 6), [sx1] = P(0, 62);
      const canopy = [[4, 16, 13], [22, 6, 15], [42, 2, 15], [60, 6, 14], [14, 28, 11], [36, 22, 13], [56, 24, 12]];
      g = `<rect x="${Math.min(sx0, sx1)}" y="-10" width="${Math.abs(sx1 - sx0)}" height="130" fill="#9b6334"/>`
        + `<rect x="${side === "v-left" ? 50 : 0}" y="-10" width="12" height="130" fill="#87532a"/>` + bark
        + `<ellipse cx="${kx}" cy="64" rx="7" ry="9" fill="#7a4c24"/><ellipse cx="${kx}" cy="65" rx="4.5" ry="6.5" fill="#4a2c12"/>`
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d); return `<circle cx="${cx}" cy="${y + 2}" r="${r}" fill="#3f8a3b"/>`; }).join("")
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d); return `<circle cx="${cx}" cy="${y}" r="${r - 2}" fill="#5fae50"/>`; }).join("")
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d - r * .3); return `<circle cx="${cx}" cy="${y - r * .3}" r="${r * .42}" fill="#8fd07a"/>`; }).join("");
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`;
  }

  Game.css("css-find-animal", `
    .fa{height:100%;display:flex;flex-direction:column;gap:2vh;box-sizing:border-box;padding-block:2vh 3vh;
      padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
      position:relative;overflow:hidden;
      background:
        radial-gradient(120% 60% at 50% 110%,var(--meadow-deep) 0 45%,transparent 46%),
        radial-gradient(70% 34% at 8% 84%,#cdebb4 0 60%,transparent 61%),radial-gradient(70% 30% at 95% 86%,#cdebb4 0 60%,transparent 61%),
        linear-gradient(#a9dcf7,#d4eefb 30%,var(--meadow) 52%)}
    /* Drifting clouds in two layers (far and near) */
    .fa-cloud{position:absolute;height:clamp(24px,4.6vh,44px);border-radius:99px;background:#fff;opacity:.88;pointer-events:none;z-index:0;
      filter:drop-shadow(0 4px 6px rgba(31,58,95,.08));animation:fa-drift linear infinite}
    .fa-cloud::before,.fa-cloud::after{content:"";position:absolute;background:#fff;border-radius:50%}
    .fa-cloud::before{width:46%;aspect-ratio:1;left:14%;bottom:30%}
    .fa-cloud::after{width:34%;aspect-ratio:1;right:16%;bottom:36%}
    .fa-cloud.far{opacity:.62;transform:scale(.82)}
    @keyframes fa-drift{from{translate:-32vw 0}to{translate:132vw 0}}
    /* Swaying flowers and grass tufts along the meadow */
    .fa-flora{position:absolute;left:0;right:0;bottom:1.1vh;display:flex;justify-content:space-evenly;align-items:flex-end;
      pointer-events:none;z-index:0;padding-inline:4vw}
    .fa-fl{display:inline-block;font-size:clamp(18px,min(4vh,7vw),36px);transform-origin:50% 90%;
      animation:fa-sway 4.4s ease-in-out infinite alternate}
    .fa-fl:nth-child(2n){animation-duration:5.2s;animation-delay:-1.7s}
    .fa-fl:nth-child(3n){animation-duration:3.8s;animation-delay:-2.9s}
    .fa-tuft{width:clamp(18px,3.2vh,32px);height:clamp(12px,2.2vh,22px);transform-origin:50% 100%;
      animation:fa-sway 4s ease-in-out infinite alternate}
    @keyframes fa-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
    .fa-top{display:flex;align-items:center;justify-content:center;gap:12px;min-height:clamp(56px,9vh,84px);position:relative;z-index:1}
    .fa-stars{display:flex;gap:6px;font-size:clamp(22px,min(4.5vh,6vw),44px)}
    .fa-stars span{opacity:.75;filter:grayscale(1) brightness(1.9) drop-shadow(0 2px 0 rgba(31,58,95,.25));transition:transform .3s,opacity .3s,filter .3s}
    .fa-stars span.on{opacity:1;filter:drop-shadow(0 2px 0 rgba(150,100,0,.35));transform:scale(1.15)}
    .fa-speak{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));z-index:2;
      width:clamp(56px,9vh,84px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);box-shadow:0 6px 0 #d9a21a,0 10px 16px rgba(31,58,95,.14);font-size:clamp(26px,4.5vh,40px)}
    .fa-speak:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}
    .fa-prompt{text-align:center;font-weight:800;font-size:clamp(34px,min(7vh,13vw),72px);line-height:1.05;text-wrap:balance;min-height:1.1em;position:relative;z-index:1}
    .fa-grid{position:relative;z-index:1;flex:1;min-height:0;display:grid;gap:clamp(12px,2.5vh,28px);align-content:center;justify-content:center}
    .fa-card{background:var(--card);border-radius:28px;box-shadow:0 8px 0 var(--shadow);display:grid;place-items:center;
      font-size:clamp(70px,16vh,170px);line-height:1.3;aspect-ratio:1;width:100%;max-width:100%;transition:transform .15s,opacity .3s;
      overflow:visible;padding:0;animation:fa-bob 2.4s ease-in-out infinite alternate}
    .fa-card:nth-child(2n){animation-delay:-1.2s}.fa-card:nth-child(3n){animation-delay:-.6s}
    .fa-card:nth-child(4n+1){background:#fff8e6}.fa-card:nth-child(4n+2){background:#eefaff}.fa-card:nth-child(4n+3){background:#fff0f6}.fa-card:nth-child(4n){background:#f1ffe9}
    @keyframes fa-bob{to{transform:translateY(-6px)}}
    .fa-card:active{transform:scale(.95)}
    .fa-card.wrong{animation:fa-shake .45s}
    .fa-card.right{animation:fa-hop .7s;background:#fff3c4!important;box-shadow:0 8px 0 #e3b630}
    .fa-card.dim{opacity:.35}
    @keyframes fa-shake{20%,60%{transform:translateX(-12px) rotate(-4deg)}40%,80%{transform:translateX(12px) rotate(4deg)}}
    @keyframes fa-hop{30%{transform:translateY(-30px) scale(1.12)}60%{transform:translateY(0) scale(.96)}}
    .fa-party{position:fixed;inset:0;background:linear-gradient(var(--sky),#bfe6fb);overflow:hidden;z-index:5;display:flex;align-items:center;justify-content:center;text-align:center}
    /* Balloons: shine, little knot, and string hanging from the knot (rest is in index.html) */
    .fa-party .balloon{background-image:radial-gradient(circle at 32% 28%,rgba(255,255,255,.75) 0 9%,rgba(255,255,255,0) 22%),
      radial-gradient(circle at 60% 70%,rgba(0,0,0,0) 45%,rgba(0,0,0,.14) 75%)!important;border-radius:50% 50% 48% 48%/56% 56% 44% 44%;
      filter:drop-shadow(0 8px 10px rgba(31,58,95,.16))}
    .fa-party .balloon::before{content:"";position:absolute;left:50%;top:99%;width:14%;aspect-ratio:1.2;transform:translateX(-50%);
      background:inherit;background-image:none!important;clip-path:polygon(50% 0,100% 100%,0 100%);filter:brightness(.85)}
    .fa-party .balloon::after{top:calc(100% + 6%);height:9vh;width:2px;background:rgba(255,255,255,.85)}
    .fa-party p{margin:0;font-weight:800;font-size:clamp(36px,7vh,70px);color:#fff;text-shadow:0 4px 0 #3b8fc0;position:relative;z-index:2;pointer-events:none}
    /* Hidden animals: only half of the animal is visible, the rest is covered by a prop that moves away on the right answer */
    .fa-card.hidden{position:relative;overflow:hidden}
    .fa-a{display:block;line-height:1;transition:clip-path .45s ease-out}
    .fa-hide{position:absolute;transition:transform .5s ease-in,opacity .25s ease-in .25s;filter:drop-shadow(0 6px 8px rgba(31,58,95,.2))}
    /* Living props: bush and tree rustle gently, cloud floats lightly */
    .fa-hide.bush,.fa-hide.tree{animation:fa-rustle 4.2s ease-in-out infinite alternate;transform-origin:50% 90%}
    .fa-hide.cloud{animation:fa-float 3.6s ease-in-out infinite alternate}
    @keyframes fa-rustle{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
    @keyframes fa-float{from{transform:translateY(-2px)}to{transform:translateY(2px)}}
    .v-top .fa-a{clip-path:inset(0 0 50% 0)}
    .v-top .fa-hide{top:44%;left:-4%;right:-4%;bottom:-6%}
    .v-bottom .fa-a{clip-path:inset(50% 0 0 0)}
    .v-bottom .fa-hide{top:-6%;bottom:44%;left:-4%;right:-4%}
    .v-left .fa-a{clip-path:inset(0 50% 0 0)}
    .v-left .fa-hide{top:-4%;bottom:-4%;left:44%;right:-6%}
    .v-right .fa-a{clip-path:inset(0 0 0 50%)}
    .v-right .fa-hide{top:-4%;bottom:-4%;left:-6%;right:44%}
    .fa-hide svg{display:block;width:100%;height:100%;overflow:visible}
    .fa-card.reveal .fa-a{clip-path:inset(0 0 0 0)}
    .fa-card.reveal .fa-hide{transform:translateY(90%) rotate(-12deg) scale(.7);opacity:0;animation:none}
    @media (prefers-reduced-motion:reduce){.fa-card,.fa-card.right,.fa-card.wrong,.fa-cloud,.fa-fl,.fa-tuft,.fa-hide.bush,.fa-hide.tree,.fa-hide.cloud{animation:none}.fa-a,.fa-hide{transition:none}}
  `);

  let root, score, target, busy, last, alive, timers, rounds, warned, hideTest;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);
  // Don't interrupt while "Ja! ..." is speaking: a new say would cancel the callback and the next round wouldn't start
  const ask = () => target && !busy && Game.say(`Find ${target.def}!`, null, `find-${target.id}`);

  function drawStars() {
    const on = score % 5 === 0 && score > 0 && busy ? 5 : score % 5;
    q(".fa-stars").innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < on ? "on" : ""}">⭐</span>`).join("");
  }
  const count = () => score < 5 ? 2 : score < 10 ? 3 : 4;
  const hiding = () => score >= 15 && rounds % 2 === 0;

  function round() {
    if (!alive) return;
    busy = false; drawStars(); rounds++;
    const hideRound = hiding(), n = hideRound ? 3 : count();
    const opts = Game.shuffle(ANIMALS.filter(a => !last.includes(a))).slice(0, n);
    target = opts[Math.random() * n | 0]; last = [target];
    q(".fa-prompt").textContent = `Find ${target.def}!`;
    const g = q(".fa-grid"); g.innerHTML = "";
    opts.forEach(a => {
      const b = document.createElement("button"); b.className = "fa-card";
      if (hideRound) {
        const sides = Object.keys(HIDE_SIDES).filter(k => !hideTest || HIDE_SIDES[k].includes(hideTest)), side = sides[Math.random() * sides.length | 0];
        const hide = hideTest || HIDE_SIDES[side][Math.random() * HIDE_SIDES[side].length | 0];
        b.classList.add("hidden", side);
        b.innerHTML = `<span class="fa-a">${a.emoji}</span><i class="fa-hide ${hide}">${drawHide(hide, side)}</i>`;
      } else b.textContent = a.emoji;
      b.setAttribute("aria-label", a.name); b.onclick = () => choose(b, a); g.appendChild(b);
    });
    layout();
    if (hideRound && !warned) { warned = true; Game.say(`Nu gemmer dyrene sig! Find ${target.def}!`, null, ["find-hiding", `find-${target.id}`]); }
    else ask();
  }

  function choose(btn, a) {
    if (busy) return;
    if (a === target) {
      busy = true; score++; btn.classList.add("right", "reveal");
      [...q(".fa-grid").children].forEach(c => c !== btn && c.classList.add("dim"));
      Game.sfx.right(); Game.burstAt(btn); drawStars();
      // Wait until the voice finishes + a short pause before the next animal
      Game.say(target.id === "bear" ? "Ja! Det er en bjørn!" : `Ja! ${cap(target.def)} siger ${target.sound}!`, () => later(() => score % 5 === 0 ? party() : round(), 700), Game.yesAnimal(target.id));
    } else {
      btn.classList.remove("wrong"); void btn.offsetWidth; btn.classList.add("wrong"); Game.sfx.wrong();
      Game.say(`Det er ${NEUTER.includes(a.id) ? "et" : "en"} ${a.name}. Find ${target.def}!`, null, [`is-${a.id}`, `find-${target.id}`]);
    }
  }

  function party() {
    const p = document.createElement("div"); p.className = "fa-party";
    p.innerHTML = `<div class="fa-cloud far" style="top:16%;width:clamp(80px,14vw,150px);animation-duration:72s;animation-delay:-18s"></div>
      <div class="fa-cloud" style="top:11%;width:clamp(100px,18vw,190px);animation-duration:54s;animation-delay:-35s"></div>
      <p>Pop ballonerne!</p>`;
    root.appendChild(p);
    Game.sfx.fanfare(); Game.say("Super flot! Pop ballonerne!", null, "super-pop");
    const cols = ["#ff6b6b", "#ffc93c", "#6bcb77", "#4d96ff", "#c77dff", "#ff9f43"]; let left = 12;
    let over = false;
    const end = () => { if (over) return; over = true; later(() => { p.remove(); round(); }, 600); };
    const done = () => { if (--left === 0) end(); };
    later(end, 16000); // fallback so the party always ends
    for (let i = 0; i < 12; i++) {
      const b = document.createElement("button"); b.className = "balloon"; b.setAttribute("aria-label", "Ballon");
      b.style.background = cols[i % cols.length]; b.style.left = `calc((100% - clamp(80px,14vh,140px)) * ${(.03 + Math.random() * .94).toFixed(3)})`; // keep the whole balloon on screen
      b.style.animationDuration = (5 + Math.random() * 4) + "s"; b.style.animationDelay = (i * .45) + "s";
      b.onpointerdown = () => { if (b.classList.contains("pop")) return; b.classList.add("pop"); Game.sfx.pop(); done(); };
      b.onanimationend = e => { if (e.animationName === "rise") { b.remove(); done(); } else b.remove(); };
      p.appendChild(b);
    }
  }

  function layout() {
    if (!alive) return;
    const g = q(".fa-grid"), n = g.children.length; if (!n) return;
    // Choose the column count that yields the largest cards in the space the grid actually has
    g.style.gridTemplateColumns = ""; const gap = parseFloat(getComputedStyle(g).rowGap) || 16;
    const W = Math.min(g.clientWidth, innerWidth - 40), H = Math.min(g.clientHeight - innerHeight * .06, innerHeight * .6); // room for shadow and flowers
    let cols = 1, size = 0, best = 0;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), s = Math.min((W - (c - 1) * gap) / c, (H - (r - 1) * gap) / r);
      const v = r * c > n ? s * .85 : s; // a hole in the grid looks lopsided, so only if cards get much larger
      if (v > best) { best = v; size = s; cols = c; }
    }
    g.style.gridTemplateColumns = `repeat(${cols},${Math.floor(size)}px)`;
    [...g.children].forEach(b => b.style.fontSize = Math.floor(size * .56) + "px"); // animal fills the card without clipping
  }

  Game.register({
    id: "find-animal", name: "Find dyret", icon: "🐄", color: "var(--meadow-deep)",
    start(r) {
      Game.preload(["super-pop", "find-hiding", ...ANIMALS.flatMap(a => ["find-", "is-"].map(p => p + a.id).concat(Game.yesAnimal(a.id)))]);
      root = r; score = 0; target = null; busy = false; last = []; alive = true; timers = []; rounds = 0; warned = false; hideTest = "";
      // Deep links for testing (index.html?game=find-animal&deep=...): "three" / "four" = 3 or 4 animals,
      // "hide" = animals hiding, "hide-bush" / "hide-box" / "hide-cloud" / "hide-tree" = only that prop, "party" = balloon party
      const deep = Game.deep || "";
      if (deep === "three") score = 5;
      if (deep === "four") score = 10;
      if (deep.startsWith("hide")) { score = 15; rounds = 1; hideTest = ["bush", "box", "cloud", "tree"].find(k => deep === "hide-" + k) || ""; }
      if (deep === "party") score = 5;
      const tuft = `<svg class="fa-tuft" viewBox="0 0 36 22" aria-hidden="true"><path d="M6 21 Q2 10 9 4 Q12 12 16 20 M16 21 Q17 7 22 2 Q22 12 22 21 M23 21 Q28 11 33 6 Q30 14 27 21" fill="none" stroke="#5aa94f" stroke-width="3.2" stroke-linecap="round"/></svg>`;
      root.innerHTML = `<div class="fa">
        <div class="fa-cloud far" style="top:14%;width:clamp(76px,13vw,140px);animation-duration:76s;animation-delay:-22s"></div>
        <div class="fa-cloud" style="top:23%;width:clamp(92px,16vw,175px);animation-duration:56s;animation-delay:-40s"></div>
        <div class="fa-flora" aria-hidden="true">
          ${tuft}<span class="fa-fl">🌼</span>${tuft}<span class="fa-fl">🌷</span><span class="fa-fl">🌼</span>${tuft}<span class="fa-fl">🌸</span><span class="fa-fl">🌼</span>${tuft}
        </div>
        <div class="fa-top"><div class="fa-stars" aria-label="Stjerner"></div></div>
        <button class="fa-speak" aria-label="Sig det igen">🔊</button>
        <div class="fa-prompt"></div>
        <div class="fa-grid"></div></div>`;
      q(".fa-speak").onclick = ask; q(".fa-prompt").onclick = ask;
      addEventListener("resize", layout);
      if (deep === "party") { drawStars(); party(); } else round();
    },
    stop() { alive = false; timers.forEach(clearTimeout); removeEventListener("resize", layout); }
  });
})();
