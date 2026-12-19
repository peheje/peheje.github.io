// Game: Caterpillar — an open garden where the child cares for a little caterpillar.
// Egg -> caterpillar: feed it, play with it, and put it to bed when it gets tired.
// Every morning the caterpillar has grown, and something new appears in the garden (new food or a new toy).
// After 4 nights the caterpillar becomes a cocoon, and out comes a butterfly that the child paints.
// The butterfly flies out into the garden and stays there, and a new egg lies on the leaf. State is saved in lk-caterpillar.
// No right or wrong choices: the bubble above the caterpillar simply shows what it feels like doing.
// Apples are picked from the tree: tap an apple so it falls down, and the caterpillar crawls over to eat it.
(function () {
  const DAYS = 4;
  // 🍃 renders as "leaves in the wind" (two leaves with wind lines on iPad), so the leaf is drawn as SVG instead
  const LEAF_FOOD = `<svg class="cp-leaf-food" viewBox="0 0 100 100"><path d="M20 80 L8 92" stroke="#3f8a34" stroke-width="7" stroke-linecap="round"/>
    <path d="M20 80 C2 36 40 4 92 8 C96 60 64 98 20 80 Z" fill="#58bb42" stroke="#2c7228" stroke-width="5" stroke-linejoin="round"/>
    <path d="M22 78 Q52 50 80 22" fill="none" stroke="#2f7a2e" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    <path d="M26 54 C20 40 30 24 42 20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/></svg>`;
  const START_FOOD = [{ key: "leaf", emoji: "🍃", svg: LEAF_FOOD }]; // apples hang in the tree
  // Where apples hang in the tree canopy (percentage of canopy; kept left so they stay visible on phones)
  const APPLE_SPOTS = [[18, 52], [36, 40], [52, 62], [30, 76]];
  // Items unlocked each morning, in order
  const UNLOCKS = [
    { type: "food", key: "strawberry", emoji: "🍓", img: "images/memory-game/strawberry.svg" },
    { type: "play", key: "flower" },
    { type: "play", key: "puddle" },
    { type: "food", key: "pear", emoji: "🍐", img: "images/memory-game/pear.svg" },
    { type: "play", key: "swing" },
    { type: "food", key: "watermelon", emoji: "🍉", img: "images/memory-game/watermelon.svg" },
    { type: "play", key: "ladybug" },
    { type: "food", key: "blueberry", emoji: "🫐", img: "images/bakery/blueberry.svg" },
  ];
  const CATERPILLAR_COLORS = ["#8fd16a", "#ffb84d", "#6cc4f0", "#ff9fd0", "#b48cf0", "#ffd84d"];
  const PAINT = [
    { key: "red", label: "rød", hex: "#ff5d5d" },
    { key: "orange", label: "orange", hex: "#ffa04a" },
    { key: "yellow", label: "gul", hex: "#ffd84d" },
    { key: "green", label: "grøn", hex: "#7fd77a" },
    { key: "blue", label: "blå", hex: "#5aa8f5" },
    { key: "purple", label: "lilla", hex: "#b48cf0" },
    { key: "pink", label: "lyserød", hex: "#ff9fd0" },
  ];
  const DECOR_FLOWERS = [
    { emoji: "🌸", img: "images/caterpillar/cherry-blossom.svg" },
    { emoji: "🌼", img: "images/caterpillar/blossom.svg" },
    { emoji: "🌷", img: "images/caterpillar/tulip.svg" },
    { emoji: "🌻", img: "images/caterpillar/sunflower.svg" },
    { emoji: "🌺", img: "images/caterpillar/hibiscus.svg" },
  ];
  const ICONS = {
    apple: { src: "images/memory-game/apple.svg", fb: "🍎" },
    ball: { src: "images/caterpillar/soccer-ball.svg", fb: "⚽" },
    flower: { src: "images/caterpillar/tulip.svg", fb: "🌷" },
    ladybug: { src: "images/find-animal/ladybug.svg", fb: "🐞" },
    moon: { src: "images/caterpillar/crescent-moon.svg", fb: "🌙" },
    sun: { src: "images/caterpillar/sun.svg", fb: "☀️" },
    speaker: { src: "images/memory-game/speaker.svg", fb: "🔊" },
    star: { src: "images/memory-game/star.svg", fb: "⭐" },
    butterfly: { src: "images/find-animal/butterfly.svg", fb: "🦋" },
    zzz: { src: "images/caterpillar/zzz.svg", fb: "💤" },
  };
  // The leaf bed where the caterpillar sleeps: pointed tip, midrib, side veins, and a little stem (viewBox 220×100)
  const LEAF_SVG = `<svg viewBox="0 0 220 100" preserveAspectRatio="none">
    <defs><linearGradient id="cp-leaf-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdc68"/><stop offset="1" stop-color="#3a9440"/></linearGradient></defs>
    <path d="M2 74 Q8 66 16 64" fill="none" stroke="#3f8a34" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 64 C40 14 140 4 216 30 C168 92 60 104 14 64 Z" fill="url(#cp-leaf-g)" stroke="#2f7a2e" stroke-width="3" stroke-linejoin="round"/>
    <g fill="none" stroke="#2f7a2e" stroke-linecap="round" opacity=".55">
      <path d="M16 64 Q110 52 208 32" stroke-width="3.5"/>
      <path d="M60 57 Q70 38 84 30 M104 49 Q116 32 132 24 M148 41 Q160 28 176 22 M60 57 Q76 70 92 76 M104 49 Q122 62 140 66 M148 41 Q164 50 178 52" stroke-width="2.2"/>
    </g>
  </svg>`;

  const T = {
    "catp-egg": "Se, et lille æg på bladet! Tryk på det.",
    "catp-hatch": "En lille larve! Hej, larve!",
    "catp-hi-again": "Hej igen! Jeg har savnet dig.",
    "catp-hungry": "Jeg er sulten! Giv mig noget mad.",
    "catp-yum-0": "Mums!",
    "catp-yum-1": "Hvor er det lækkert!",
    "catp-yum-2": "Mere, mere!",
    "catp-full": "Puha, nu er jeg mæt! Skal vi lege?",
    "catp-no-thanks": "Nej tak, jeg er helt mæt.",
    "catp-tickles": "Hihi, det kilder!",
    "catp-fun-0": "Hihi, det er sjovt!",
    "catp-fun-1": "En gang til!",
    "catp-ball": "Bolden ruller!",
    "catp-smells": "Den dufter dejligt!",
    "catp-splash": "Plask! Hihi!",
    "catp-swing": "Vi gynger højt!",
    "catp-catch": "Fang mig, mariehøne!",
    "catp-tired": "Jeg er så træt. Tryk på månen, så sover jeg.",
    "catp-not-tired": "Jeg er slet ikke træt endnu!",
    "catp-goodnight": "Godnat, lille larve.",
    "catp-morning": "Godmorgen! Se, der er kommet noget nyt i haven!",
    "catp-new-strawberry": "Et jordbær!",
    "catp-new-flower": "En blomst!",
    "catp-new-puddle": "En vandpyt!",
    "catp-new-pear": "En pære!",
    "catp-new-swing": "En gynge!",
    "catp-new-watermelon": "En vandmelon!",
    "catp-new-ladybug": "En mariehøne!",
    "catp-new-blueberry": "Blåbær!",
    "catp-big": "Jeg er blevet så stor! Nu skal jeg sove en lang, lang nat.",
    "catp-cocoon": "Se, larven er blevet til en puppe! Tryk på puppen.",
    "catp-butterfly": "Se! Larven er blevet til en sommerfugl!",
    "catp-paint": "Vælg en farve, og mal vingerne!",
    "catp-fly": "Tryk på den grønne knap, så flyver den ud i haven!",
    "catp-bye": "Farvel, sommerfugl! Se, et nyt æg!",
    "color-red": "rød",
    "color-orange": "orange",
    "color-yellow": "gul",
    "color-green": "grøn",
    "color-blue": "blå",
    "color-purple": "lilla",
    "color-pink": "lyserød",
  };

  /* ---------- Butterfly (SVG, viewBox 0 0 200 160) ---------- */
  const WING_TOP = "M100 72 C76 16 18 2 14 44 C10 80 66 90 100 80 Z";
  const WING_BOTTOM = "M100 84 C68 86 30 100 42 134 C54 160 92 132 100 92 Z";
  function butterflySVG(c, cls = "") {
    const side = `<path class="cp-top" d="${WING_TOP}" fill="${c.top}"/><path class="cp-bottom" d="${WING_BOTTOM}" fill="${c.bottom}"/>
      <circle class="cp-dot" cx="50" cy="42" r="13" fill="${c.dot}"/><circle class="cp-dot" cx="60" cy="118" r="9" fill="${c.dot}"/>`;
    return `<svg class="cp-butterfly ${cls}" viewBox="0 0 200 160">
      <g class="cp-wing l">${side}</g>
      <g class="cp-wing r"><g transform="matrix(-1 0 0 1 200 0)">${side}</g></g>
      <path d="M98 40 C92 22 84 14 76 10 M102 40 C108 22 116 14 124 10" fill="none" stroke="#3b2f2f" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="76" cy="10" r="4.5" fill="#3b2f2f"/><circle cx="124" cy="10" r="4.5" fill="#3b2f2f"/>
      <ellipse cx="100" cy="88" rx="9" ry="46" fill="#4a3a3a"/>
      <circle cx="100" cy="42" r="12" fill="#4a3a3a"/>
      <circle cx="95" cy="40" r="3.4" fill="#fff"/><circle cx="105" cy="40" r="3.4" fill="#fff"/>
    </svg>`;
  }

  // Tree canopy: a cloud of round foliage clusters with bottom shading and top highlights (viewBox 130×100)
  const CANOPY_C = [[30, 55, 26], [55, 35, 28], [85, 32, 27], [108, 52, 22], [95, 70, 22], [62, 66, 26], [30, 72, 18], [18, 46, 15]];
  const CANOPY_SVG = `<svg viewBox="0 0 130 100" preserveAspectRatio="none">
    <g fill="#469236">${CANOPY_C.map(([x, y, r]) => `<circle cx="${x}" cy="${y + 5}" r="${r}"/>`).join("")}</g>
    <g fill="#5cb447">${CANOPY_C.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
    <g fill="#7fcd60"><circle cx="50" cy="26" r="13"/><circle cx="82" cy="22" r="11"/><circle cx="24" cy="44" r="8"/><circle cx="104" cy="44" r="7"/></g>
  </svg>`;

  Game.css("css-caterpillar", `
    .cp{position:relative;height:100%;overflow:hidden;--k:min(15vw,11vh,96px);--seg:clamp(30px,8vmin,72px);
      --ground:calc(var(--k) + 4vh + env(safe-area-inset-bottom,0px))}
    .cp-garden{position:absolute;inset:0}
    .cp-sky{position:absolute;inset:0;background:linear-gradient(180deg,#8fd3ff 0%,#c9ecff 55%,#e8f8ff 70%);transition:background 1.5s}
    .cp-sun{position:absolute;top:6vh;left:max(22%,100px);width:min(16vmin,130px);aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle,#fff6b0 0 40%,#ffd84d 41% 62%,transparent 64%);box-shadow:0 0 50px 10px #fff3a0;transition:opacity 1.2s,transform 1.5s}
    .cp-cloud{position:absolute;height:min(9vmin,70px);aspect-ratio:2.6;border-radius:999px;background:#fff;opacity:.9;animation:cp-cloud 60s linear infinite}
    .cp-cloud::before{content:"";position:absolute;width:45%;aspect-ratio:1;border-radius:50%;background:#fff;left:18%;top:-40%}
    @keyframes cp-cloud{from{transform:translateX(-30vw)}to{transform:translateX(120vw)}}
    .cp-hill{position:absolute;left:-10%;right:-10%;bottom:0;height:calc(var(--ground) + 18vh);border-radius:50% 50% 0 0/22% 22% 0 0;
      background:linear-gradient(180deg,#9fdc7c,#79c35a 40%,#5fae47)}
    .cp-hill2{position:absolute;left:30%;right:-30%;bottom:0;height:calc(var(--ground) + 24vh);border-radius:50% 50% 0 0/30% 30% 0 0;
      background:#b5e597;opacity:.7}
    .cp-grass{position:absolute;left:0;right:0;bottom:calc(var(--ground) - 6px);height:14px;
      background:radial-gradient(6px 12px at 6px 12px,#5fae47 98%,transparent) 0 0/14px 14px repeat-x;opacity:.8}

    /* Tree on the right with a branch (swing and cocoon hang from the branch) */
    /* Trunk height is capped so the canopy never overlaps the top buttons on iPad landscape */
    .cp-tree{position:absolute;right:2%;bottom:calc(var(--ground) - 4px);width:min(11vmin,90px);--kw:min(52vmin,420px);
      height:min(58%,calc((100% - var(--ground) - var(--kw) / 1.3 - 96px) / .88));border-radius:30% 30% 8% 8%/6% 6% 4% 4%;
      background:linear-gradient(90deg,#8a5a32,#a8713f 50%,#8a5a32);z-index:1}
    .cp-tree::before,.cp-tree::after{content:"";position:absolute;bottom:-2px;width:45%;height:12%;background:#93603a;border-radius:100% 0 0 0}
    .cp-tree::before{right:92%}.cp-tree::after{left:92%;border-radius:0 100% 0 0}
    .cp-canopy{position:absolute;bottom:88%;left:50%;width:var(--kw);aspect-ratio:1.3;transform:translateX(-62%)}
    .cp-canopy>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
    /* Apples in the canopy: tap to drop them. When the caterpillar is hungry, they dangle gently. */
    .cp-apple{position:absolute;width:min(10vmin,68px);aspect-ratio:1;translate:-50% -50%;display:grid;place-items:center;padding:0;background:none;
      font-size:min(7vmin,50px);line-height:1;cursor:pointer;transform-origin:50% 10%;transition:scale .5s cubic-bezier(.3,1.6,.5,1),opacity .4s;
      filter:drop-shadow(0 3px 2px rgba(0,0,0,.18))}
    .cp-apple.gone{scale:0;opacity:0;pointer-events:none}
    .cp-apple.wobble{animation:cp-wobble .45s}
    .cp-garden.hungry .cp-apple:not(.gone){animation:cp-dangle 1.4s ease-in-out infinite}
    .cp-garden.hungry .cp-apple:nth-child(2n){animation-delay:-.7s}
    @keyframes cp-dangle{0%,100%{rotate:-7deg}50%{rotate:7deg}}
    @keyframes cp-wobble{25%{rotate:-14deg}75%{rotate:14deg}}
    @media (prefers-reduced-motion:reduce){.cp-garden.hungry .cp-apple:not(.gone),.cp-apple.wobble{animation:none}}
    .cp-branch{position:absolute;top:30%;right:70%;width:min(34vw,300px);height:min(2.6vmin,22px);border-radius:999px;background:#9a6535;transform:rotate(-6deg);transform-origin:100% 50%}
    .cp-swing{position:absolute;top:50%;left:22%;width:min(18vmin,150px);height:calc(var(--h,30vh));transform-origin:50% 0;cursor:pointer}
    .cp-swing::before,.cp-swing::after{content:"";position:absolute;top:0;bottom:12px;width:3px;background:#6b4a2b}
    .cp-swing::before{left:8%}.cp-swing::after{right:8%}
    .cp-swing i{position:absolute;left:0;right:0;bottom:0;height:14px;border-radius:6px;background:#c98a4c;box-shadow:0 4px 0 #a06a38}
    .cp-swing.swinging{animation:cp-swing 1.4s ease-in-out 3}
    @keyframes cp-swing{25%{transform:rotate(22deg)}75%{transform:rotate(-22deg)}}
    .cp-swing .cp-caterpillar{position:absolute;left:50%;bottom:10px}
    /* Cocoon hangs by a silk thread at the tip of the branch (clear of the swing ropes) and sways gently */
    .cp-cocoon{position:absolute;top:60%;left:-3%;width:max(60px,min(9vmin,74px));aspect-ratio:.56;transform-origin:50% 0;cursor:pointer;
      padding-top:min(3vmin,24px);box-sizing:content-box;animation:cp-cocoon-in 1s ease-out,cp-cocoon-sway 3.2s ease-in-out 1s infinite}
    .cp-cocoon::before{content:"";position:absolute;top:0;left:calc(50% - 1px);width:2px;height:min(3vmin,24px);background:#f4f1e6;opacity:.9}
    .cp-cocoon>svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 2px rgba(0,0,0,.18))}
    @keyframes cp-cocoon-sway{0%,100%{rotate:-3deg}50%{rotate:3deg}}
    @media (prefers-reduced-motion:reduce){.cp-cocoon{animation:none}}
    .cp-cocoon.wiggle{animation:cp-wiggle .5s}
    @keyframes cp-wiggle{25%{transform:rotate(12deg)}75%{transform:rotate(-12deg)}}
    @keyframes cp-cocoon-in{from{transform:scale(0)}}

    /* Leaf bed on the left where the caterpillar sleeps and the egg rests */
    .cp-bed{position:absolute;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(var(--ground) - 10px);width:min(30vmin,240px);aspect-ratio:2.2;z-index:1;
      transform:rotate(-4deg)}
    .cp-bed>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 0 rgba(0,0,0,.1))}
    .cp-egg{position:absolute;left:52%;bottom:45%;width:max(28%,60px);aspect-ratio:.8;translate:-50% 0;border-radius:50% 50% 46% 46%/58% 58% 42% 42%;
      background:radial-gradient(circle at 35% 30%,#fff 0 18%,#fff8dc 19% 60%,#f0e2b0);box-shadow:0 4px 0 rgba(0,0,0,.12);cursor:pointer;z-index:2}
    .cp-egg.wiggle{animation:cp-wiggle .45s}

    /* Garden items */
    .cp-item{position:absolute;bottom:calc(var(--ground) - 4px);transform:translateX(-50%);line-height:1;cursor:pointer;z-index:2;
      filter:drop-shadow(0 4px 3px rgba(0,0,0,.18))}
    .cp-item.new{animation:cp-new 1s ease-out 3}
    @keyframes cp-new{40%{transform:translateX(-50%) scale(1.35) rotate(-6deg)}}
    .cp-ball{font-size:calc(var(--seg)*1.1);transition:left 1.2s cubic-bezier(.2,.8,.3,1)}
    .cp-ball.rolling{animation:cp-roll 1.2s cubic-bezier(.2,.8,.3,1)}
    @keyframes cp-roll{to{rotate:var(--rot,360deg)}}
    .cp-flower{font-size:calc(var(--seg)*2.2)}
    .cp-puddle{width:calc(var(--seg)*3.4);height:calc(var(--seg)*.8);border-radius:50%;bottom:calc(var(--ground) - 14px);
      background:radial-gradient(ellipse at 40% 35%,#d5f1ff 0 15%,#7cc6f2 40%,#4ea6dc);box-shadow:inset 0 -5px 0 rgba(0,0,0,.1);z-index:1}
    .cp-puddle.splash{animation:cp-splash .5s}
    @keyframes cp-splash{50%{transform:translateX(-50%) scale(1.15,.8)}}
    .cp-ladybug{font-size:calc(var(--seg)*.9);transition:left 2.2s ease-in-out}
    .cp-decor{font-size:calc(var(--seg)*1.2);z-index:1}
    .cp-food{position:absolute;bottom:calc(var(--ground) - 2px);transform:translateX(-50%);font-size:calc(var(--seg)*1.2);line-height:1;z-index:4;
      animation:cp-drop .45s cubic-bezier(.3,1.5,.6,1);transition:scale .2s;pointer-events:none;filter:drop-shadow(0 3px 2px rgba(0,0,0,.2))}
    @keyframes cp-drop{from{transform:translate(-50%,-60vh)}}
    .cp-leaf-food{display:block;width:1.05em;height:1.05em}

    /* Caterpillar: segments in a row, head on the right (flipped with scaleX) */
    .cp-caterpillar{position:absolute;bottom:calc(var(--ground) - 2px);transform:translateX(-50%);z-index:3;cursor:pointer}
    .cp-garden>.cp-caterpillar{transition:left var(--dur,1s) linear}
    .cp-body{display:flex;align-items:flex-end;--s:calc(var(--seg) * var(--sz,1))}
    .cp-body.left{transform:scaleX(-1)}
    .cp-seg{width:var(--s);aspect-ratio:1;border-radius:50%;margin-right:calc(var(--s) * -.28);background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.45) 0 18%,transparent 20%),var(--c);
      box-shadow:inset 0 calc(var(--s) * -.12) 0 rgba(0,0,0,.12);position:relative;animation:cp-breathe 2.4s ease-in-out infinite;animation-delay:calc(var(--i) * .12s)}
    .cp-seg:nth-child(even){background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.45) 0 18%,transparent 20%),var(--c2)}
    .cp-seg::after{content:"";position:absolute;bottom:-8%;left:30%;width:16%;height:22%;border-radius:40%;background:#4a3a3a;opacity:.7}
    .cp-head{width:calc(var(--s)*1.32);aspect-ratio:1;border-radius:50%;position:relative;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.45) 0 16%,transparent 18%),var(--c);
      box-shadow:inset 0 calc(var(--s) * -.14) 0 rgba(0,0,0,.12);margin-bottom:calc(var(--s) * .25)}
    .cp-head::before,.cp-head::after{content:"";position:absolute;top:-34%;width:7%;height:40%;background:#4a3a3a;border-radius:4px;transform-origin:50% 100%}
    .cp-head::before{left:30%;transform:rotate(-18deg)}
    .cp-head::after{left:58%;transform:rotate(14deg)}
    .cp-eye{position:absolute;top:24%;width:26%;aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)}
    .cp-eye.a{left:34%}.cp-eye.b{left:62%}
    .cp-eye::after{content:"";position:absolute;left:35%;top:30%;width:52%;aspect-ratio:1;border-radius:50%;background:#2c2c3a;transition:transform .2s}
    .cp-mouth{position:absolute;left:52%;top:60%;width:30%;height:16%;border-radius:0 0 999px 999px;background:#c94f5c}
    .cp-cheek{position:absolute;left:74%;top:52%;width:18%;aspect-ratio:1.4;border-radius:50%;background:#ff8fa3;opacity:.7}
    .cp-caterpillar.crawl .cp-seg{animation:cp-crawl .5s ease-in-out infinite;animation-delay:calc(var(--i) * -.08s)}
    @keyframes cp-crawl{50%{transform:translateY(-26%)}}
    @keyframes cp-breathe{50%{transform:scale(1.04,.96)}}
    .cp-caterpillar.eating .cp-head{animation:cp-chew .3s ease-in-out infinite}
    @keyframes cp-chew{50%{transform:translateY(8%) rotate(8deg)}}
    .cp-caterpillar.giggle .cp-body{animation:cp-giggle .25s ease-in-out 4}
    @keyframes cp-giggle{50%{translate:0 -8%;rotate:-4deg}}
    .cp-caterpillar.sleeping .cp-eye{height:4px;top:36%;aspect-ratio:auto;background:#2c2c3a}
    .cp-caterpillar.sleeping .cp-eye::after{display:none}
    .cp-caterpillar.sleeping .cp-mouth{width:14%;left:58%;border-radius:50%}
    .cp-caterpillar.small .cp-body{--sz:.75}

    .cp-bubble{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%) scale(0);transform-origin:50% 120%;
      background:#fff;border-radius:999px;padding:.2em .35em;font-size:calc(var(--seg)*.75);line-height:1;box-shadow:0 4px 0 rgba(0,0,0,.1);
      transition:transform .3s cubic-bezier(.3,1.5,.6,1);pointer-events:none;white-space:nowrap}
    .cp-bubble::after{content:"";position:absolute;left:50%;top:100%;margin-left:-8px;border:8px solid transparent;border-top-color:#fff;border-bottom:0}
    .cp-bubble.show{transform:translateX(-50%) scale(1)}
    .cp-zzz{position:absolute;bottom:100%;left:60%;font-size:calc(var(--seg)*.6);font-weight:800;color:#fff;opacity:0;pointer-events:none}
    .cp-caterpillar.sleeping .cp-zzz{animation:cp-zzz 2.2s ease-out infinite}
    @keyframes cp-zzz{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translate(30px,-60px) scale(1.2)}}

    /* Night */
    .cp-dark{position:absolute;inset:0;background:linear-gradient(180deg,#0d1b4a,#24306e 60%,#2b2f5c);opacity:0;transition:opacity 1.5s;pointer-events:none;z-index:5;mix-blend-mode:multiply}
    .cp-garden.night .cp-dark{opacity:.85}
    .cp-garden.night .cp-sun{opacity:0;transform:translateY(30vh)}
    .cp-nightsky{position:absolute;inset:0 0 40% 0;z-index:6;opacity:0;pointer-events:none;transition:opacity 1.5s}
    .cp-garden.night .cp-nightsky{opacity:1;pointer-events:auto}
    .cp-moon{position:absolute;top:7vh;left:max(20%,100px);width:min(14vmin,110px);aspect-ratio:1;border-radius:50%;box-shadow:inset -18px -6px 0 0 #fff4b0;transform:rotate(-20deg)}
    .cp-star{position:absolute;padding:0;background:none;font-size:clamp(22px,4vmin,40px);line-height:1;width:clamp(44px,8vmin,70px);aspect-ratio:1;
      display:grid;place-items:center;color:#fff6b0;animation:cp-twinkle 2s ease-in-out infinite}
    .cp-star.sparkle{animation:cp-sparkle .6s}
    @keyframes cp-twinkle{50%{opacity:.5;transform:scale(.85)}}
    @keyframes cp-sparkle{50%{transform:scale(1.8) rotate(30deg)}}
    .cp-garden.night .cp-caterpillar.sleeping{z-index:7}

    /* Butterflies in the garden */
    .cp-flock .cp-butterfly{position:absolute;width:clamp(56px,10vmin,96px);height:auto;transition:left 3.5s ease-in-out,top 3.5s ease-in-out;z-index:4;cursor:pointer}
    .cp-butterfly .cp-wing{transform-box:fill-box;animation:cp-flap .35s ease-in-out infinite alternate}
    .cp-butterfly .cp-wing.l{transform-origin:100% 50%}.cp-butterfly .cp-wing.r{transform-origin:0 50%}
    @keyframes cp-flap{to{transform:scaleX(.55)}}
    .cp-butterfly.big .cp-wing{animation:none}
    .cp-butterfly.big.flying .cp-wing{animation:cp-flap .3s ease-in-out infinite alternate}

    /* Controls: food tray at the bottom, moon/sun and speaker at the top */
    .cp-bar{position:absolute;left:0;right:0;bottom:0;z-index:8;display:flex;justify-content:center;align-items:center;gap:clamp(8px,2vw,22px);
      padding:1.4vh 16px calc(1.6vh + env(safe-area-inset-bottom,0px));min-height:calc(var(--k) + 3vh);box-sizing:border-box;
      background:linear-gradient(180deg,#c98a56 0 8px,#e2aa74 8px);border-top:5px solid #f2c999}
    /* Without food (egg, cocoon) show grass at the bottom instead of an empty tray */
    .cp-bar:empty{background:linear-gradient(180deg,#5fae47,#4f9a3c);border-top-color:transparent}
    .cp-btn{width:var(--k);aspect-ratio:1;border-radius:clamp(16px,2.6vh,26px);background:var(--card);box-shadow:0 7px 0 rgba(110,60,20,.35);
      font-size:calc(var(--k)*.6);line-height:1;display:grid;place-items:center;padding:0;animation:cp-pop .35s backwards}
    .cp-btn:active{transform:scale(.92)}
    .cp-btn.new{animation:cp-new-btn 1s ease-in-out 3}
    @keyframes cp-new-btn{50%{transform:scale(1.18);box-shadow:0 0 0 7px #ffe066,0 7px 0 rgba(110,60,20,.35)}}
    @keyframes cp-pop{from{transform:scale(.3);opacity:0}}
    .cp-round{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));width:clamp(52px,8.5vh,78px);aspect-ratio:1;border-radius:50%;
      font-family:var(--emoji);font-size:clamp(24px,4vh,38px);line-height:1;z-index:9;display:grid;place-items:center;padding:0}
    .cp-img{display:block;width:1em;height:1em;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .cp-round .cp-img,.cp-done .cp-img{width:64%;height:64%}
    .cp-say{right:max(16px,env(safe-area-inset-right,0px));background:var(--sun);box-shadow:0 6px 0 #d9a21a}
    .cp-night-btn{right:calc(max(16px,env(safe-area-inset-right,0px)) + clamp(52px,8.5vh,78px) + 14px);background:#2b3a78;box-shadow:0 6px 0 #18224d}
    .cp-night-btn.day{background:#fff3c4;box-shadow:0 6px 0 #e3b630}
    .cp-night-btn.pulse{animation:cp-new-btn 1.2s ease-in-out infinite}
    .cp-round:active{transform:translateY(4px)}

    /* Paint the butterfly */
    .cp-paint{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;
      background:radial-gradient(90% 70% at 50% 40%,#f4fbff,#c9ecff);padding:calc(2vh + clamp(52px,8.5vh,78px)) 16px calc(2vh + env(safe-area-inset-bottom,0px))}
    .cp-paint .cp-butterfly{width:min(84vw,58vh,560px);height:auto;flex:none}
    .cp-paint .cp-butterfly path,.cp-paint .cp-butterfly circle.cp-dot{cursor:pointer;stroke:#4a3a3a;stroke-width:2.5;transition:fill .25s}
    .cp-paint .cp-butterfly .cp-wing{animation:none}
    .cp-paint.fly .cp-butterfly{transition:transform 1.6s ease-in,opacity 1.6s;transform:translate(30vw,-60vh) scale(.2) rotate(20deg);opacity:0}
    .cp-paint.fly .cp-butterfly .cp-wing{animation:cp-flap .25s ease-in-out infinite alternate}
    .cp-pots{--pw:clamp(60px,min(10vw,9vh),82px);--pg:clamp(8px,1.8vw,18px);display:flex;flex-wrap:wrap;justify-content:center;gap:var(--pg);max-width:100%}
    /* Portrait: two neat rows (4 + 3) of large paint pots instead of 6 + 1 small ones */
    @media (max-aspect-ratio:1/1){.cp-pots{--pw:clamp(60px,17vw,82px);--pg:14px;max-width:calc(4 * var(--pw) + 3 * var(--pg))}}
    .cp-pot{width:var(--pw);aspect-ratio:1;border-radius:50%;padding:0;background:var(--c);
      box-shadow:inset 0 -6px 0 rgba(0,0,0,.15),0 5px 0 rgba(31,58,95,.25);transition:transform .15s}
    .cp-pot.selected{transform:translateY(-8px) scale(1.12);box-shadow:inset 0 -6px 0 rgba(0,0,0,.15),0 0 0 5px #fff,0 0 0 9px var(--c)}
    .cp-done{position:absolute;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(3vh + env(safe-area-inset-bottom,0px));
      width:clamp(64px,11vh,100px);aspect-ratio:1;border-radius:50%;background:#5cc46a;box-shadow:0 7px 0 #3d9a4b;font-family:var(--emoji);font-size:clamp(30px,5.5vh,50px);line-height:1;padding:0;
      display:grid;place-items:center;opacity:.35;transition:opacity .3s}
    .cp-done.ready{opacity:1;animation:cp-new-btn 1.2s ease-in-out infinite}
    @media (max-aspect-ratio:1/1){.cp-done{position:static}}

    @media (prefers-reduced-motion:reduce){
      .cp-cloud,.cp-seg,.cp-caterpillar.crawl .cp-seg,.cp-butterfly .cp-wing,.cp-star,.cp-item.new,.cp-btn.new,.cp-night-btn.pulse,
      .cp-done.ready,.cp-swing.swinging,.cp-caterpillar.sleeping .cp-zzz,.cp-caterpillar.giggle .cp-body,.cp-caterpillar.eating .cp-head,.cp-food{animation:none}
      .cp-garden>.cp-caterpillar,.cp-flock .cp-butterfly,.cp-ball,.cp-ladybug{transition:none}
    }
  `);

  let deepTest = false;
  let root, alive, timers, state, caterpillar, need, eaten, played, busy, queue, resizeFn, flockTimer, idleTimer, nightTok;
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };
  const q = sel => root.querySelector(sel);
  const pick = a => a[Math.random() * a.length | 0];
  const speak = (keys, done) => Game.say(keys.map(k => T[k] || "").join(" "), done, keys);
  // Short remarks ("Mums!", "Hihi!") never interrupt an important line already playing (e.g. "Tryk på månen")
  const quickSpeak = key => { if (!Game.isTalking()) speak([key]); };
  // Mix a hex color toward white
  const lighten = (hex, a) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - a) + 255 * a).toString(16).padStart(2, "0")).join("");
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="cp-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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

  /* ---------- Saved state ---------- */
  function loadState() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem("lk-caterpillar")); } catch (e) {}
    return Object.assign({ phase: "egg", day: 1, color: CATERPILLAR_COLORS[0], unlocked: 0, butterflies: [], ballX: .42 }, s || {});
  }
  function saveState() { if (deepTest) return; try { localStorage.setItem("lk-caterpillar", JSON.stringify(state)); } catch (e) {} }

  // Deep links for testing (Game.deep). Not persisted so the child's real caterpillar is untouched.
  // "egg", "day-1" … "day-4" (caterpillar on that day with unlocked items), "all" (everything + decor + butterflies),
  // "tired" (caterpillar is full and tired), "night", "cocoon", "paint", "flock" (garden with butterflies).
  const DEEP_BUTTERFLIES = [
    { top: "#ff9fd0", bottom: "#b48cf0", dot: "#ffd84d" },
    { top: "#ffa04a", bottom: "#ffd84d", dot: "#ff5d5d" },
    { top: "#5aa8f5", bottom: "#7fd77a", dot: "#ffffff" },
  ];
  function deepState(d) {
    const m = d.match(/^day-([1-4])$/);
    const s = { phase: "caterpillar", day: 1, color: CATERPILLAR_COLORS[0], unlocked: 0, butterflies: [], ballX: .42 };
    if (m) { s.day = +m[1]; s.unlocked = s.day - 1; }
    else if (d === "egg") s.phase = "egg";
    else if (d === "tired" || d === "night") { s.day = 2; s.unlocked = 1; }
    else if (d === "all") { s.day = 4; s.unlocked = UNLOCKS.length + 4; s.butterflies = DEEP_BUTTERFLIES; }
    else if (d === "flock") { s.phase = "egg"; s.butterflies = DEEP_BUTTERFLIES; }
    else if (d === "cocoon" || d === "paint") { s.phase = "cocoon"; s.day = DAYS; s.unlocked = UNLOCKS.length; }
    else return null;
    return s;
  }
  function deepAfterStart(d) {
    if (d === "paint") { q(".cp-branch .cp-cocoon")?.remove(); Game.stopTalking(); paintButterfly(); return; }
    if (d === "tired" || d === "night") {
      eaten = 3; played = 3; updateNeed();
      if (d === "night") later(nightButton, 300);
    }
  }
  const unlockedItems = () => UNLOCKS.slice(0, state.unlocked);
  const hasItem = key => unlockedItems().some(n => n.key === key);

  /* ---------- Garden ---------- */
  const W = () => q(".cp-garden").clientWidth;
  function buildGarden() {
    root.innerHTML = `<div class="cp"><div class="cp-garden">
      <div class="cp-sky"></div><div class="cp-sun"></div>
      <div class="cp-cloud" style="top:9vh;animation-delay:-12s"></div><div class="cp-cloud" style="top:18vh;animation-delay:-41s;transform:scale(.7)"></div>
      <div class="cp-hill2"></div><div class="cp-hill"></div><div class="cp-grass"></div>
      <div class="cp-tree"><div class="cp-canopy">${CANOPY_SVG}</div><div class="cp-branch"></div></div>
      <div class="cp-bed"></div>
      <div class="cp-items-layer"></div>
      <div class="cp-flock"></div>
      <div class="cp-dark"></div>
      <div class="cp-nightsky"><div class="cp-moon"></div></div>
    </div>
    <div class="cp-bar"></div>
    <button class="cp-round cp-night-btn" aria-label="Sov">${imgTag(ICONS.moon.src, ICONS.moon.fb)}</button>
    <button class="cp-round cp-say" aria-label="Sig det igen">${imgTag(ICONS.speaker.src, ICONS.speaker.fb)}</button></div>`;
    bindImgFallback(root);
    // Stars that can be tapped at night
    const ns = q(".cp-nightsky");
    // Stars that would overlap a button, the moon, or the tree canopy are hidden (see placeStars)
    [[.08, .18], [.36, .1], [.5, .3], [.62, .12], [.78, .26], [.14, .5], [.44, .58], [.7, .48], [.9, .1],
      [.3, .34], [.58, .7], [.06, .72], [.2, .82], [.84, .16]].forEach(([x, y], i) => {
      const b = document.createElement("button");
      b.className = "cp-star"; setIcon(b, ICONS.star); b.setAttribute("aria-label", "Stjerne");
      b.style.left = x * 100 + "%"; b.style.top = y * 100 + "%"; b.style.animationDelay = (i * .3) + "s";
      b.onclick = () => { b.classList.remove("sparkle"); void b.offsetWidth; b.classList.add("sparkle"); Game.tone([[784, 880, 988, 1175, 1319][i % 5]], .25); };
      ns.appendChild(b);
    });
    placeStars();
    q(".cp-say").onclick = () => sayNeed(true);
    drawApples();
    q(".cp-garden").onclick = e => {
      if (!caterpillar || busy || state.phase !== "caterpillar" || q(".cp-garden").classList.contains("night")) return;
      const hr = q(".cp-garden").getBoundingClientRect();
      if (e.clientY < hr.top + hr.height * .45) return; // grass area only
      resetIdle(); busy = true; bubble(null);
      crawl((e.clientX - hr.left) / hr.width, () => { busy = false; updateNeed(); nextAction(); });
    };
    q(".cp-night-btn").onclick = nightButton;
    renderItems();
    renderFlock();
    q(".cp-bed").innerHTML = LEAF_SVG;
  }

  function placeStars() {
    const blockers = [...root.querySelectorAll(".cp-round,.cp-canopy,.cp-moon"), document.getElementById("home")]
      .filter(Boolean).map(e => e.getBoundingClientRect());
    root.querySelectorAll(".cp-star").forEach(b => {
      const r = b.getBoundingClientRect();
      const hit = blockers.some(h => r.left < h.right + 6 && r.right > h.left - 6 && r.top < h.bottom + 6 && r.bottom > h.top - 6);
      b.style.visibility = hit ? "hidden" : "";
    });
  }

  function renderItems(newKey) {
    const layer = q(".cp-items-layer");
    layer.innerHTML = "";
    const add = (cls, html, x, fn, key) => {
      const d = document.createElement("div");
      d.className = "cp-item " + cls + (key && key === newKey ? " new" : "");
      d.innerHTML = html; bindImgFallback(d); d.style.left = x * 100 + "%";
      if (fn) d.onclick = e => { e.stopPropagation(); fn(d); };
      layer.appendChild(d);
      return d;
    };
    add("cp-ball", imgTag(ICONS.ball.src, ICONS.ball.fb), state.ballX, d => enqueue({ type: "ball", el: d }), "ball");
    if (hasItem("flower")) add("cp-flower", imgTag(ICONS.flower.src, ICONS.flower.fb), .27, d => enqueue({ type: "flower", el: d }), "flower");
    if (hasItem("puddle")) add("cp-puddle", "", .6, d => enqueue({ type: "puddle", el: d }), "puddle");
    if (hasItem("ladybug")) add("cp-ladybug", imgTag(ICONS.ladybug.src, ICONS.ladybug.fb), .5, d => enqueue({ type: "ladybug", el: d }), "ladybug");
    // Decorative flowers once all unlockable items have arrived
    const extra = Math.max(0, state.unlocked - UNLOCKS.length);
    for (let i = 0; i < Math.min(extra, 6); i++) {
      const fl = DECOR_FLOWERS[i % DECOR_FLOWERS.length];
      add("cp-decor", imgTag(fl.img, fl.emoji), .18 + i * .11, d => { Game.burstAt(d, "🌸✨🌼"); Game.sfx.pop(); }, i === extra - 1 ? newKey : "");
    }
    // The swing hangs from the tree branch
    const branch = q(".cp-branch");
    branch.querySelector(".cp-swing")?.remove();
    if (hasItem("swing")) {
      const g = document.createElement("div");
      g.className = "cp-swing" + (newKey === "swing" ? " new" : "");
      g.innerHTML = "<i></i>";
      g.onclick = e => { e.stopPropagation(); enqueue({ type: "swing", el: g }); };
      branch.appendChild(g);
      measureSwing();
    }
    renderBar(newKey);
  }
  // Swing ropes should reach down to the grass
  function measureSwing() {
    const g = q(".cp-swing"); if (!g) return;
    // The seat should hang right above the grass (just above the food bar)
    const br = q(".cp-branch").getBoundingClientRect(), ground = q(".cp-bar").getBoundingClientRect().top - 24;
    g.style.setProperty("--h", Math.max(80, ground - (br.top + br.height / 2)) + "px");
  }

  function renderBar(newKey) {
    const bar = q(".cp-bar");
    bar.innerHTML = "";
    if (state.phase !== "caterpillar") return;
    const foods = START_FOOD.concat(unlockedItems().filter(n => n.type === "food"));
    foods.slice(-5).forEach((m, i) => {
      const b = document.createElement("button");
      b.className = "cp-btn" + (m.key === newKey ? " new" : "");
      b.style.animationDelay = (i * .05) + "s";
      if (m.svg) b.innerHTML = m.svg; else setIcon(b, { src: m.img, fb: m.emoji });
      b.setAttribute("aria-label", "Mad");
      b.onclick = () => giveFood(m);
      bar.appendChild(b);
    });
  }

  /* ---------- Butterflies in the garden ---------- */
  function renderFlock() {
    const f = q(".cp-flock");
    f.innerHTML = state.butterflies.slice(-8).map(c => butterflySVG(c)).join("");
    [...f.children].forEach(el => {
      moveButterfly(el, true);
      el.onclick = e => { e.stopPropagation(); moveButterfly(el); Game.tone([1047, 1319], .1); };
    });
  }
  function moveButterfly(el, instant) {
    if (instant) el.style.transition = "none";
    el.style.left = (5 + Math.random() * 78) + "%";
    el.style.top = (8 + Math.random() * 38) + "%";
    if (instant) { void el.offsetWidth; el.style.transition = ""; }
  }

  /* ---------- Caterpillar ---------- */
  function createCaterpillar(parent) {
    const n = 2 + Math.min(state.day, DAYS + 1); // body segments excluding head: grows each day
    const c = state.color;
    const d = document.createElement("div");
    d.className = "cp-caterpillar";
    const segs = Array.from({ length: n }, (_, i) => `<span class="cp-seg" style="--i:${n - i}"></span>`).join("");
    d.innerHTML = `<div class="cp-bubble"></div><div class="cp-zzz">z</div>
      <div class="cp-body" style="--c:${c};--c2:${lighten(c, .22)};--sz:${(.8 + state.day * .06).toFixed(2)}">
        ${segs}<span class="cp-head"><i class="cp-eye a"></i><i class="cp-eye b"></i><i class="cp-mouth"></i><i class="cp-cheek"></i></span></div>`;
    d.onclick = e => { e.stopPropagation(); tickle(); };
    (parent || q(".cp-garden")).appendChild(d);
    return d;
  }
  const catX = () => parseFloat(caterpillar.style.left) / 100;
  const catWidth = () => caterpillar.getBoundingClientRect().width / W();
  function face(dir) { caterpillar.querySelector(".cp-body").classList.toggle("left", dir < 0); }

  // Crawl to x (fraction of garden width) so the head ends up at x
  function crawl(x, done) {
    const L = catWidth(), from = catX();
    const dir = x >= from ? 1 : -1;
    let target = x - dir * L * .42;
    target = Math.max(L / 2 + .02, Math.min(.86 - L / 2, target));
    face(dir);
    const px = Math.abs(target - from) * W(), dur = Math.max(.25, px / 140);
    if (px < 6) { done && later(done, 50); return; }
    caterpillar.style.setProperty("--dur", dur + "s");
    caterpillar.classList.add("crawl");
    caterpillar.style.left = target * 100 + "%";
    later(() => { caterpillar.classList.remove("crawl"); face(dir); done && done(); }, dur * 1000 + 30);
  }

  function bubble(icon) {
    const b = caterpillar && caterpillar.querySelector(".cp-bubble");
    if (!b) return;
    if (icon) { setIcon(b, icon); b.classList.add("show"); } else b.classList.remove("show");
  }
  function updateNeed(doSpeak) {
    need = eaten < 3 ? "hungry" : played < 3 ? "play" : "tired";
    bubble(busy ? null : { hungry: ICONS.apple, play: ICONS.ball, tired: ICONS.zzz }[need]);
    q(".cp-night-btn").classList.toggle("pulse", need === "tired");
    q(".cp-garden").classList.toggle("hungry", need === "hungry" && state.phase === "caterpillar"); // apples dangle
    if (doSpeak) sayNeed();
  }
  function sayNeed(force) {
    if (!alive) return;
    if (state.phase === "egg") return speak(["catp-egg"]);
    if (state.phase === "cocoon") return speak(["catp-cocoon"]);
    if (state.phase === "paint") return speak(["catp-paint"]);
    if (!force && Game.isTalking()) return;
    if (q(".cp-garden").classList.contains("night")) return;
    speak([{ hungry: "catp-hungry", play: "catp-full", tired: "catp-tired" }[need]]);
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = later(() => { if (!busy) sayNeed(); resetIdle(); }, 15000);
  }

  // Requests are queued so the caterpillar handles them one at a time
  function enqueue(req) {
    if (!alive || state.phase !== "caterpillar" || q(".cp-garden").classList.contains("night")) return;
    resetIdle();
    if (req.type !== "food" && queue.some(k => k.type === req.type)) return;
    if (queue.length < 4) queue.push(req);
    if (!busy) nextAction();
  }
  function nextAction() {
    if (!alive || busy) return;
    const req = queue.shift();
    if (!req) { updateNeed(); return; }
    busy = true; bubble(null);
    const done = () => { busy = false; later(nextAction, 250); };
    ({ food: eat, ball: playBall, flower: smellFlower, puddle: splashPuddle, swing: rideSwing, ladybug: chaseLadybug })[req.type](req, done);
  }

  /* ---------- Apple tree ---------- */
  function drawApples() {
    const canopy = q(".cp-canopy");
    APPLE_SPOTS.forEach(([x, y]) => {
      const b = document.createElement("button");
      b.className = "cp-apple"; setIcon(b, ICONS.apple); b.setAttribute("aria-label", "Æble");
      b.style.left = x + "%"; b.style.top = y + "%";
      b.onclick = e => { e.stopPropagation(); pickApple(b); };
      canopy.appendChild(b);
    });
  }

  // The apple drops onto the grass, and the caterpillar crawls over to eat it. A new apple grows back after a while.
  function pickApple(b) {
    if (!alive || b.classList.contains("gone")) return;
    const garden = q(".cp-garden");
    const canPick = caterpillar && state.phase === "caterpillar" && !garden.classList.contains("night") && root.querySelectorAll(".cp-food").length < 4;
    if (!canPick) { b.classList.remove("wobble"); void b.offsetWidth; b.classList.add("wobble"); Game.tone([520, 440], .08, "triangle"); return; }
    const hr = garden.getBoundingClientRect(), ar = b.getBoundingClientRect();
    const ax = (ar.left + ar.width / 2 - hr.left) / hr.width;
    const x = Math.max(.12, Math.min(.8, ax)); // within reach of the caterpillar's head
    b.classList.add("gone");
    Game.tone([700, 560], .07, "sine");
    const el = document.createElement("div");
    el.className = "cp-food"; setIcon(el, ICONS.apple);
    el.style.left = x * 100 + "%";
    q(".cp-items-layer").appendChild(el);
    const er = el.getBoundingClientRect();
    const dx = ar.left + ar.width / 2 - (er.left + er.width / 2), dy = ar.top + ar.height / 2 - (er.top + er.height / 2);
    const tf = (px, py, r = 0) => `translate(calc(-50% + ${px}px),${py}px) rotate(${r}deg)`;
    el.animate([
      { transform: tf(dx, dy), easing: "cubic-bezier(.5,0,1,1)" },
      { transform: tf(0, 0, 300), offset: .72, easing: "ease-out" },
      { transform: tf(0, -18, 340), offset: .86, easing: "ease-in" },
      { transform: tf(0, 0, 360) }
    ], { duration: 750 });
    later(() => { Game.tone([180, 110], .07, "sine"); }, 540); // thud in the grass
    later(() => enqueue({ type: "food", el, x }), 650);
    later(() => b.classList.remove("gone"), 8000);
  }

  function giveFood(m) {
    if (!alive || state.phase !== "caterpillar" || q(".cp-garden").classList.contains("night")) return;
    if (root.querySelectorAll(".cp-food").length >= 4) return;
    Game.sfx.click();
    const el = document.createElement("div");
    el.className = "cp-food";
    if (m.svg) el.innerHTML = m.svg; else setIcon(el, { src: m.img, fb: m.emoji });
    // Place the food a bit away from the caterpillar so it crawls over to it
    const lx = catX(); let x;
    do { x = .2 + Math.random() * .58; } while (Math.abs(x - lx) < .15);
    el.style.left = x * 100 + "%";
    q(".cp-items-layer").appendChild(el);
    enqueue({ type: "food", el, x });
  }

  function eat(req, done) {
    if (eaten >= 5) {
      // Completely full: shakes its head and the food disappears
      caterpillar.classList.add("giggle");
      speak(["catp-no-thanks"]);
      later(() => { caterpillar.classList.remove("giggle"); req.el.style.scale = "0"; }, 1100);
      later(() => { req.el.remove(); done(); }, 1400);
      return;
    }
    crawl(req.x, () => {
      caterpillar.classList.add("eating");
      [.72, .45, .18].forEach((s, i) => later(() => {
        req.el.style.scale = s; Game.tone([300 - i * 30, 220], .06, "square");
      }, 300 + i * 380));
      later(() => {
        req.el.remove(); caterpillar.classList.remove("eating");
        eaten++;
        Game.burstAt(caterpillar.querySelector(".cp-head"), "✨💛✨");
        if (eaten === 3) { speak(["catp-full"]); Game.sfx.right(); }
        else quickSpeak("catp-yum-" + (Math.random() * 3 | 0));
        later(done, 500);
      }, 1500);
    });
  }

  function onPlayed(lineKey) {
    played++;
    if (played === 3 && eaten >= 3) { speak([lineKey]); later(() => { updateNeed(); speak(["catp-tired"]); }, 1800); }
    else quickSpeak(lineKey);
  }

  function playBall(req, done) {
    const bx = parseFloat(req.el.style.left) / 100;
    crawl(bx, () => {
      // The caterpillar nudges the ball away
      const dir = bx > catX() ? 1 : -1;
      let nx = bx + dir * (.18 + Math.random() * .2);
      if (nx > .78 || nx < .18) nx = bx - dir * (.18 + Math.random() * .15);
      nx = Math.max(.16, Math.min(.78, nx));
      req.el.style.setProperty("--rot", (nx > bx ? 540 : -540) + "deg");
      req.el.classList.remove("rolling"); void req.el.offsetWidth; req.el.classList.add("rolling");
      req.el.style.left = nx * 100 + "%";
      state.ballX = nx; saveState();
      Game.tone([392, 523, 659], .08);
      onPlayed(pick(["catp-ball", "catp-fun-0", "catp-fun-1"]));
      later(done, 1300);
    });
  }
  function smellFlower(req, done) {
    crawl(.27, () => {
      Game.burstAt(req.el, "🌸✨🌸✨🌸");
      Game.tone([659, 784, 1047], .12);
      onPlayed("catp-smells");
      later(done, 1500);
    });
  }
  function splashPuddle(req, done) {
    crawl(.6, () => {
      req.el.classList.remove("splash"); void req.el.offsetWidth; req.el.classList.add("splash");
      Game.burstAt(req.el, "💧💦💧💦💧");
      Game.tone([900, 600, 1200, 500], .05, "triangle");
      onPlayed("catp-splash");
      later(done, 1300);
    });
  }
  function rideSwing(req, done) {
    const r = req.el.getBoundingClientRect(), garden = q(".cp-garden").getBoundingClientRect();
    crawl((r.left + r.width / 2 - garden.left) / garden.width, () => {
      // The caterpillar hops onto the swing, swings three times, and hops back down
      caterpillar.style.visibility = "hidden";
      const mini = createCaterpillar(req.el);
      mini.classList.add("small"); mini.style.left = "50%";
      mini.onclick = null;
      req.el.classList.add("swinging");
      Game.tone([523, 659, 784, 659, 523], .18);
      onPlayed("catp-swing");
      later(() => { req.el.classList.remove("swinging"); mini.remove(); caterpillar.style.visibility = ""; done(); }, 4300);
    });
  }
  function chaseLadybug(req, done) {
    const mx = parseFloat(req.el.style.left) / 100;
    crawl(mx, () => {
      // The ladybug scurries somewhere else
      let nx; do { nx = .18 + Math.random() * .6; } while (Math.abs(nx - mx) < .2);
      req.el.style.left = nx * 100 + "%";
      Game.tone([1175, 1397, 1568], .07);
      onPlayed("catp-catch");
      later(done, 900);
    });
  }
  function tickle() {
    if (!alive || state.phase !== "caterpillar" || q(".cp-garden").classList.contains("night")) return;
    resetIdle();
    if (caterpillar.classList.contains("crawl")) return;
    caterpillar.classList.remove("giggle"); void caterpillar.offsetWidth; caterpillar.classList.add("giggle");
    Game.tone([880, 990, 880, 1100], .07);
    if (!busy && played < 3) { played++; if (played === 3 && eaten >= 3) { updateNeed(); speak(["catp-tickles", "catp-tired"]); return; } }
    quickSpeak("catp-tickles");
    later(() => caterpillar.classList.remove("giggle"), 1100);
  }

  /* ---------- Night and morning ---------- */
  function nightButton() {
    if (!alive) return;
    const garden = q(".cp-garden");
    if (garden.classList.contains("night")) { if (q(".cp-night-btn").classList.contains("day")) morning(); return; }
    if (state.phase !== "caterpillar" || busy) return;
    if (need !== "tired") { Game.sfx.wrong(); speak(["catp-not-tired"]); return; }
    busy = true; bubble(null); queue = [];
    root.querySelectorAll(".cp-food").forEach(m => m.remove());
    q(".cp-night-btn").classList.remove("pulse");
    // Caterpillar crawls onto the leaf bed and lies down
    const bed = q(".cp-bed").getBoundingClientRect(), hr = q(".cp-garden").getBoundingClientRect();
    crawl((bed.left + bed.width * .75 - hr.left) / hr.width, () => {
      face(1);
      caterpillar.classList.add("sleeping");
      garden.classList.add("night");
      setIcon(q(".cp-night-btn"), ICONS.sun);
      q(".cp-night-btn").setAttribute("aria-label", "Vågn op");
      Game.tone([523, 440, 392, 330, 294], .35);
      speak(["catp-goodnight"]);
      const tok = ++nightTok;
      later(() => { if (tok === nightTok) q(".cp-night-btn").classList.add("day"); }, 1500);
      later(() => { if (tok === nightTok && garden.classList.contains("night")) morning(); }, 11000);
    });
  }

  function morning() {
    if (!alive) return;
    nightTok++;
    const garden = q(".cp-garden");
    garden.classList.remove("night");
    const btn = q(".cp-night-btn");
    setIcon(btn, ICONS.moon); btn.classList.remove("day"); btn.setAttribute("aria-label", "Sov");
    Game.tone([392, 523, 659, 784], .16);

    if (state.phase === "cocoon") { later(() => speak(["catp-cocoon"]), 800); return; }

    // The caterpillar has grown and something new appeared
    state.day++;
    if (state.day > DAYS) { becomeCocoon(); return; }
    const newItem = state.unlocked < UNLOCKS.length ? UNLOCKS[state.unlocked].key : "decor";
    state.unlocked++;
    saveState();
    spawnCaterpillar();
    caterpillar.classList.add("sleeping");
    renderItems(newItem);
    later(() => {
      caterpillar.classList.remove("sleeping");
      Game.burstAt(caterpillar, "✨⭐✨⭐✨");
      const newKey = newItem === "decor" ? "catp-new-flower" : "catp-new-" + newItem;
      const el = q(".cp-item.new") || q(".cp-btn.new");
      if (el) Game.burstAt(el, "✨⭐🌟⭐✨");
      speak(["catp-morning", newKey], () => later(() => updateNeed(true), 600));
      newDay();
    }, 1300);
  }

  function newDay() { eaten = 0; played = 0; busy = false; queue = []; updateNeed(); resetIdle(); }

  function spawnCaterpillar(x) {
    const prev = caterpillar ? caterpillar.style.left : null;
    caterpillar?.remove();
    caterpillar = createCaterpillar();
    const bed = q(".cp-bed").getBoundingClientRect(), hr = q(".cp-garden").getBoundingClientRect();
    caterpillar.style.left = x != null ? x * 100 + "%" : prev || ((bed.left + bed.width * .6 - hr.left) / hr.width * 100) + "%";
  }

  /* ---------- Cocoon and butterfly ---------- */
  function becomeCocoon() {
    state.day = DAYS; saveState();
    spawnCaterpillar();
    renderBar();
    busy = true;
    later(() => speak(["catp-big"]), 900);
    // Caterpillar crawls to the tree and becomes a cocoon on the branch
    later(() => {
      const tr = q(".cp-tree").getBoundingClientRect(), hr = q(".cp-garden").getBoundingClientRect();
      crawl((tr.left - hr.left) / hr.width, () => {
        Game.burstAt(caterpillar, "✨🌟✨🌟✨");
        Game.tone([523, 659, 784, 1047, 1319], .14);
        caterpillar.remove(); caterpillar = null;
        state.phase = "cocoon"; saveState();
        showCocoon();
        later(() => speak(["catp-cocoon"]), 600);
      });
    }, 4200);
  }

  function showCocoon() {
    q(".cp-bar").innerHTML = "";
    const p = document.createElement("div");
    p.className = "cp-cocoon"; p.setAttribute("aria-label", "Puppe"); p.setAttribute("role", "button");
    // Wide at the top, pointed at the bottom, with ridges and a band of small gold dots
    p.innerHTML = `<svg viewBox="0 0 50 90">
      <defs><linearGradient id="cp-cocoon-g" x1="0" x2="1"><stop offset="0" stop-color="#6fa63e"/><stop offset=".45" stop-color="#b6e07a"/><stop offset="1" stop-color="#6fa63e"/></linearGradient></defs>
      <path d="M25 2 C37 3 46 16 46 34 C46 54 36 74 25 88 C14 74 4 54 4 34 C4 16 13 3 25 2 Z" fill="url(#cp-cocoon-g)" stroke="#55862f" stroke-width="2"/>
      <g fill="none" stroke="#55862f" stroke-width="1.8" stroke-linecap="round" opacity=".7">
        <path d="M8 48 Q25 56 42 48"/><path d="M11 60 Q25 67 39 60"/><path d="M16 72 Q25 77 34 72"/></g>
      <g fill="#ffd84d" stroke="#c9a227" stroke-width=".8"><circle cx="11" cy="36" r="1.9"/><circle cx="18" cy="37.5" r="1.9"/><circle cx="25" cy="38" r="1.9"/><circle cx="32" cy="37.5" r="1.9"/><circle cx="39" cy="36" r="1.9"/></g>
      <ellipse cx="17" cy="20" rx="4" ry="9" fill="#fff" opacity=".35"/>
    </svg>`;
    q(".cp-branch").appendChild(p);
    let taps = 0;
    p.onclick = e => {
      e.stopPropagation();
      if (q(".cp-garden").classList.contains("night")) return;
      taps++;
      p.classList.remove("wiggle"); void p.offsetWidth; p.classList.add("wiggle");
      Game.tone([300 + taps * 120, 200 + taps * 120], .08, "triangle");
      if (taps >= 4) {
        p.onclick = null;
        Game.burstAt(p, "✨🦋✨🌟✨🦋");
        Game.sfx.fanfare();
        later(() => { p.remove(); paintButterfly(); }, 500);
      }
    };
  }

  function paintButterfly() {
    state.phase = "paint"; saveState();
    const colors = { top: "#ffffff", bottom: "#ffffff", dot: "#ffffff" };
    let selected = null, painted = 0;
    const m = document.createElement("div");
    m.className = "cp-paint";
    m.innerHTML = butterflySVG(colors, "big") + `<div class="cp-pots"></div><button class="cp-done" aria-label="Flyv">${imgTag(ICONS.butterfly.src, ICONS.butterfly.fb)}</button>`;
    bindImgFallback(m.querySelector(".cp-done"));
    root.querySelector(".cp").appendChild(m);
    const pots = m.querySelector(".cp-pots");
    PAINT.forEach(c => {
      const b = document.createElement("button");
      b.className = "cp-pot"; b.style.setProperty("--c", c.hex); b.setAttribute("aria-label", c.label);
      b.onclick = () => {
        selected = c;
        pots.querySelectorAll(".cp-pot").forEach(x => x.classList.toggle("selected", x === b));
        Game.sfx.click();
        speak(["color-" + c.key]);
      };
      pots.appendChild(b);
    });
    // Tap a wing section: it is colored symmetrically on both sides
    m.querySelectorAll(".cp-top,.cp-bottom,.cp-dot").forEach(el => {
      el.addEventListener("click", () => {
        if (!selected) { selected = pick(PAINT); pots.children[PAINT.indexOf(selected)].classList.add("selected"); }
        const part = el.classList.contains("cp-top") ? "top" : el.classList.contains("cp-bottom") ? "bottom" : "dot";
        colors[part] = selected.hex;
        m.querySelectorAll(".cp-" + part).forEach(x => x.setAttribute("fill", selected.hex));
        Game.sfx.pop();
        const r = el.getBoundingClientRect();
        Game.burst(r.left + r.width / 2, r.top + r.height / 2, "✨⭐✨");
        painted++;
        if (painted === 1) { m.querySelector(".cp-done").classList.add("ready"); later(() => speak(["catp-fly"]), 1600); }
      });
    });
    m.querySelector(".cp-done").onclick = () => {
      if (!painted) { speak(["catp-paint"]); return; }
      m.querySelector(".cp-done").onclick = null;
      m.classList.add("fly");
      Game.tone([659, 784, 988, 1175, 1319, 1568], .1);
      state.butterflies.push(Object.assign({}, colors));
      state.butterflies = state.butterflies.slice(-12);
      later(() => {
        m.remove();
        renderFlock();
        newEgg(true);
      }, 1700);
    };
    later(() => speak(["catp-butterfly", "catp-paint"]), 400);
  }

  /* ---------- Egg ---------- */
  function newEgg(sayBye) {
    state.phase = "egg"; state.day = 1;
    state.color = sayBye ? pick(CATERPILLAR_COLORS.filter(c => c !== state.color)) : state.color;
    saveState();
    caterpillar?.remove(); caterpillar = null;
    renderBar();
    const bed = q(".cp-bed");
    bed.querySelector(".cp-egg")?.remove();
    const egg = document.createElement("div");
    egg.className = "cp-egg"; egg.setAttribute("aria-label", "Æg"); egg.setAttribute("role", "button");
    bed.appendChild(egg);
    let taps = 0;
    egg.onclick = e => {
      e.stopPropagation();
      taps++;
      egg.classList.remove("wiggle"); void egg.offsetWidth; egg.classList.add("wiggle");
      Game.tone([500 + taps * 100], .08, "triangle");
      if (taps >= 3) {
        egg.onclick = null;
        Game.burstAt(egg, "✨⭐✨⭐✨");
        Game.sfx.right();
        later(() => {
          egg.remove();
          state.phase = "caterpillar"; saveState();
          spawnCaterpillar();
          renderBar("apple");
          Game.burstAt(caterpillar, "✨💚✨");
          speak(["catp-hatch", "catp-hungry"]);
          newDay();
        }, 300);
      }
    };
    speak([sayBye ? "catp-bye" : "catp-egg"]);
  }

  Game.register({
    id: "caterpillar", name: "Larven", icon: "🐛", color: "#d6f2b8",
    start(r) {
      preloadUrls([
        ...UNLOCKS.map(u => u.img),
        ...DECOR_FLOWERS.map(f => f.img),
        ...Object.values(ICONS).map(ic => ic.src),
      ]);
      Game.preload(Object.keys(T));
      root = r; alive = true; timers = []; queue = []; busy = false; caterpillar = null; eaten = 0; played = 0; nightTok = 0;
      const deep = deepState(Game.deep || "");
      deepTest = !!deep;
      state = deep || loadState();
      buildGarden();
      if (state.phase === "paint") state.phase = "cocoon";
      if (state.phase === "egg") newEgg(false);
      else if (state.phase === "cocoon") { showCocoon(); later(() => speak(["catp-cocoon"]), 300); }
      else {
        spawnCaterpillar();
        speak(["catp-hi-again", "catp-hungry"]);
        newDay();
      }
      if (deep) deepAfterStart(Game.deep);
      // Butterflies flutter around the garden
      flockTimer = setInterval(() => {
        if (!alive) return;
        const f = root.querySelectorAll(".cp-flock .cp-butterfly");
        if (f.length) moveButterfly(pick([...f]));
        const lb = root.querySelector(".cp-ladybug");
        if (lb && Math.random() < .3 && !queue.some(k => k.type === "ladybug")) lb.style.left = (.18 + Math.random() * .6) * 100 + "%";
        // If bored, the caterpillar crawls around a bit on its own
        if (caterpillar && !busy && state.phase === "caterpillar" && !q(".cp-garden").classList.contains("night") && Math.random() < .12) {
          busy = true; bubble(null);
          crawl(.2 + Math.random() * .55, () => { busy = false; updateNeed(); nextAction(); });
        }
      }, 1600);
      resizeFn = () => { measureSwing(); placeStars(); };
      window.addEventListener("resize", resizeFn);
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); clearTimeout(idleTimer); clearInterval(flockTimer);
      window.removeEventListener("resize", resizeFn);
    }
  });
})();
