// Game: Bakery (Bageriet) — animals walk into the bakery and order a cake.
// The speech bubble shows the cake with pictures: shape, frosting color, topping, and count.
// The child bakes the cake step by step: choose shape, pour batter, bake in oven, choose frosting,
// choose topping, add the right count (voice counts along), and serve the cake to the customer.
// The customer pays with a coin; at 5 coins there is a party. Difficulty rises gently.
// No lose state: wrong choices give gentle help, and adding one too many brings a mouse to nibble it away.
(function () {
  // Shapes are drawn in a 100×100 viewBox (SVG). shine = glossy highlight on top-left of frosting.
  const SHAPES = [
    { key: "round", label: "Rund", svg: '<circle cx="50" cy="50" r="44"/>',
      shine: '<path d="M21 42A30 30 0 0 1 42 21"/><path d="M52 20.5h.1"/>' },
    { key: "square", label: "Firkantet", svg: '<rect x="8" y="8" width="84" height="84" rx="10"/>',
      shine: '<path d="M21 43V29q0-8 8-8h14"/><path d="M53 21h.1"/>' },
    { key: "heart", label: "Hjerte", svg: '<path d="M50 90C26 74 6 58 6 34 6 18 18 8 31 8c9 0 15 5 19 12 4-7 10-12 19-12 13 0 25 10 25 26 0 24-20 40-44 56z"/>',
      shine: '<path d="M18 40C17 29 22 22 31 21"/><path d="M40 23.5h.1"/>' },
  ];
  const COLORS = [
    { key: "red", label: "rød", hex: "#ff6b6b" }, { key: "yellow", label: "gul", hex: "#ffd84d" },
    { key: "green", label: "grøn", hex: "#7fd77a" }, { key: "blue", label: "blå", hex: "#6cb6ff" },
    { key: "purple", label: "lilla", hex: "#b48cf0" }, { key: "orange", label: "orange", hex: "#ffa04a" },
    { key: "pink", label: "lyserød", hex: "#ff9fd0" },
  ];
  const TOPPINGS = [
    { key: "strawberry", label: "Jordbær", emoji: "🍓", img: "images/memory-game/strawberry.svg" },
    { key: "cherry", label: "Kirsebær", emoji: "🍒", img: "images/memory-game/cherry.svg" },
    { key: "blueberry", label: "Blåbær", emoji: "🫐", img: "images/bakery/blueberry.svg" },
    { key: "candy", label: "Bolsjer", emoji: "🍬", img: "images/bakery/candy.svg" },
  ];
  const CUSTOMERS = [
    { emoji: "🐻", img: "images/find-animal/bear.svg" },
    { emoji: "🐰", img: "images/find-animal/rabbit.svg" },
    { emoji: "🐷", img: "images/find-animal/pig.svg" },
    { emoji: "🐱", img: "images/find-animal/cat.svg" },
    { emoji: "🐶", img: "images/find-animal/dog.svg" },
    { emoji: "🦊", img: "images/find-animal/fox.svg" },
    { emoji: "🐼", img: "images/find-animal/panda.svg" },
    { emoji: "🐸", img: "images/find-animal/frog.svg" },
    { emoji: "🐵", img: "images/find-animal/monkey.svg" },
    { emoji: "🦁", img: "images/find-animal/lion.svg" },
    { emoji: "🐯", img: "images/find-animal/tiger.svg" },
    { emoji: "🐨", img: "images/find-animal/koala.svg" },
  ];
  const UI_ICONS = {
    bowl: { src: "images/bakery/bowl.svg", fb: "🥣" },
    mouse: { src: "images/bakery/mouse-run.svg", fb: "🐁" },
    cake: { src: "images/bakery/birthday-cake.svg", fb: "🎂" },
    speaker: { src: "images/memory-game/speaker.svg", fb: "🔊" },
  };
  // Topping positions on the cake (percent of 100×100 box), by count
  const POSITIONS = {
    1: [[50, 50]], 2: [[34, 48], [66, 48]], 3: [[50, 32], [33, 62], [67, 62]],
    4: [[34, 34], [66, 34], [34, 64], [66, 64]], 5: [[33, 33], [67, 33], [33, 65], [67, 65], [50, 49]],
  };
  // Difficulty levels: shape choice, number of frosting bowls, number of topping jars, max topping count
  const LEVELS = [
    { shape: false, colors: 2, types: 1, max: 2 },
    { shape: false, colors: 3, types: 2, max: 3 },
    { shape: true, colors: 3, types: 3, max: 4 },
    { shape: true, colors: 4, types: 4, max: 5 },
  ];
  const levelFrom = n => n < 2 ? 0 : n < 5 ? 1 : n < 9 ? 2 : 3;

  // Fallback Danish texts for browser TTS (matching audio-tools/build_audio.py)
  const LINES = {
    "bakery-hi": "Velkommen til bageriet! Lad os bage kager.",
    "bakery-customer-0": "Hej! Må jeg få en kage?",
    "bakery-customer-1": "Hej bager! Jeg er så sulten.",
    "bakery-customer-2": "Goddag! Jeg vil gerne købe en kage.",
    "bakery-look": "Se på boblen. Sådan skal kagen se ud.",
    "bakery-shape": "Hvilken form skal kagen have?",
    "bakery-round": "Rund!", "bakery-square": "Firkantet!", "bakery-heart": "Et hjerte!",
    "bakery-batter": "Tryk på skålen, og hæld dejen i.",
    "bakery-oven": "Nu skal kagen i ovnen. Tryk på ovnen!",
    "bakery-ding": "Ding! Kagen er færdig!",
    "bakery-frosting": "Hvilken farve glasur skal kagen have?",
    "bakery-topping": "Hvad skal der på kagen?",
    "bakery-strawberry": "Jordbær!", "bakery-cherry": "Kirsebær!", "bakery-blueberry": "Blåbær!", "bakery-candy": "Bolsjer!",
    "bakery-how-many": "Hvor mange skal der på? Tryk på krukken.",
    "bakery-fits": "Det passer!",
    "bakery-mouse": "Hov, én for meget! Musen tager den.",
    "bakery-serve": "Kagen er klar! Tryk på kagen, og giv den til kunden.",
    "bakery-thanks-0": "Den er lækker! Tusind tak!",
    "bakery-thanks-1": "Hvor er den flot! Tak, bager!",
    "bakery-thanks-2": "Den ser lækker ud! Tak skal du have!",
    "bakery-look-again": "Hov, se på boblen igen.",
    // Full sentences for "what does the customer want?"
    "bakery-wants-round": "Kunden vil have en rund kage.",
    "bakery-wants-square": "Kunden vil have en firkantet kage.",
    "bakery-wants-heart": "Kunden vil have en kage som et hjerte.",
    "bakery-wants-red": "Kunden vil have rød glasur.", "bakery-wants-yellow": "Kunden vil have gul glasur.",
    "bakery-wants-green": "Kunden vil have grøn glasur.", "bakery-wants-blue": "Kunden vil have blå glasur.",
    "bakery-wants-purple": "Kunden vil have lilla glasur.", "bakery-wants-orange": "Kunden vil have orange glasur.",
    "bakery-wants-pink": "Kunden vil have lyserød glasur.",
    "bakery-wants-strawberry": "Kunden vil have jordbær på.", "bakery-wants-cherry": "Kunden vil have kirsebær på.",
    "bakery-wants-blueberry": "Kunden vil have blåbær på.", "bakery-wants-candy": "Kunden vil have bolsjer på.",
    "bakery-wants-1": "Kunden vil have én på kagen.", "bakery-wants-2": "Kunden vil have to på kagen.",
    "bakery-wants-3": "Kunden vil have tre på kagen.", "bakery-wants-4": "Kunden vil have fire på kagen.",
    "bakery-wants-5": "Kunden vil have fem på kagen.",
    "bakery-party": "Fem glade kunder! Sikke en fest!",
    "color-red": "rød", "color-yellow": "gul", "color-green": "grøn", "color-blue": "blå",
    "color-purple": "lilla", "color-orange": "orange", "color-pink": "lyserød",
    "num-1": "Én!", "num-2": "To!", "num-3": "Tre!", "num-4": "Fire!", "num-5": "Fem!",
    "praise-0": "Super!", "praise-1": "Flot klaret!", "praise-2": "Sejt!", "praise-3": "Du er god til det!", "praise-4": "Wow!",
  };
  const PROMPT = { shape: "bakery-shape", batter: "bakery-batter", oven: "bakery-oven", frosting: "bakery-frosting", type: "bakery-topping", count: "bakery-how-many", serve: "bakery-serve" };

  Game.css("css-bakery", `
    .bk{position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;
      --k:clamp(86px,17vh,150px);--cake:min(44vh,42vw,430px);--mini:min(23vh,22vw,200px);--animal:min(25vh,19vw,220px);
      background:repeating-linear-gradient(90deg,#ffeaf0 0 clamp(26px,4vw,44px),#fff6f8 clamp(26px,4vw,44px) clamp(52px,8vw,88px))}
    @media (max-aspect-ratio:1/1){
      .bk{--k:min(20vw,13vh,140px);--cake:min(34vh,76vw,420px);--mini:min(19vh,36vw,200px);--animal:min(17vh,32vw,180px)}
    }
    /* Awning at top: red and white stripes with scalloped edge */
    .bk::before{content:"";position:absolute;left:0;right:0;top:0;height:calc(3.4vh + env(safe-area-inset-top,0px));z-index:0;
      background:repeating-linear-gradient(90deg,#ff7b8a 0 40px,#fff 40px 80px);
      -webkit-mask:radial-gradient(22px 12px at 20px 100%,transparent 98%,#000) 0 0/40px 100%;
      mask:radial-gradient(22px 12px at 20px 100%,transparent 98%,#000) 0 0/40px 100%}
    .bk-top{position:relative;z-index:2;flex:none;display:flex;align-items:center;justify-content:center;
      height:calc(2vh + clamp(52px,8.5vh,78px));padding-top:calc(1.5vh + env(safe-area-inset-top,0px));box-sizing:border-box;
      padding-inline:calc(clamp(52px,8.5vh,78px) + 26px)}
    .bk-coins{display:flex;gap:clamp(3px,1vw,12px);background:#fffdf7d9;border-radius:999px;padding:6px clamp(8px,2vw,14px);
      box-shadow:0 4px 0 rgba(31,58,95,.12)}
    /* Coins: empty slot = dashed ring, earned coin = gold coin with rim and shine */
    .bk-coins span{display:block;width:clamp(20px,min(3.8vh,5.6vw),36px);aspect-ratio:1;border-radius:50%;box-sizing:border-box;
      border:max(2px,.3vh) dashed #d9c2a0;transition:transform .25s}
    .bk-coins span.on,.bk-fly{border:0;border-radius:50%;
      background:radial-gradient(circle at 34% 30%,#fffbe0 0 11%,transparent 12%),radial-gradient(circle,#ffd84d 0 50%,#eeb021 51% 58%,#ffd84d 59%);
      box-shadow:inset 0 -3px 0 #d99a1a,0 2px 0 #b97a12}
    .bk-coins span.on{animation:bk-plop .4s}
    .bk-say{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      width:clamp(52px,8.5vh,78px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);box-shadow:0 6px 0 #d9a21a;
      font-size:clamp(24px,4vh,38px);z-index:5}
    .bk-say .bk-img{width:64%;height:64%}
    .bk-img{display:block;width:1em;height:1em;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .bk-say:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}

    /* Golden bakery pretzel sign hanging on the wall (landscape only). Tap = it swings. */
    .bk-pretzel{position:absolute;z-index:2;left:40%;top:calc(3.5vh + clamp(52px,8.5vh,78px) + env(safe-area-inset-top,0px));
      width:min(22vh,18vw,220px);margin-left:calc(min(22vh,18vw,220px) / -2);
      transform-origin:50% 0;cursor:pointer;filter:drop-shadow(0 8px 6px rgba(110,60,20,.18))}
    .bk-pretzel svg{display:block;width:100%;height:auto;overflow:visible}
    .bk-pretzel.swing{animation:bk-swing 1.4s ease-in-out}
    @keyframes bk-swing{15%{transform:rotate(9deg)}40%{transform:rotate(-6deg)}65%{transform:rotate(3deg)}85%{transform:rotate(-1deg)}}
    @media (max-aspect-ratio:1/1){.bk-pretzel{display:none}}

    /* Stage: customer + bubble, cake on counter, choices on bottom counter */
    .bk-stage{flex:1;min-height:0;display:grid;position:relative;z-index:1;
      padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
      grid-template-columns:minmax(0,38fr) minmax(0,62fr);grid-template-rows:auto minmax(0,1fr) auto;
      grid-template-areas:"bubble work" "customer work" "choices choices"}
    @media (max-aspect-ratio:1/1){
      .bk-stage{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);grid-template-areas:"customer bubble" "work work" "choices choices"}
    }

    .bk-customer{grid-area:customer;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;min-height:0}
    .bk-customer span{display:block;font-size:var(--animal);line-height:1;margin-bottom:-.14em;cursor:pointer;
      filter:drop-shadow(0 8px 10px rgba(31,58,95,.18))}
    .bk-customer span.in{animation:bk-in .9s ease-out}
    .bk-customer span.out{transition:transform .8s ease-in;transform:translateX(-80vw)}
    .bk-customer span.eat{animation:bk-eat .9s ease-in-out}
    .bk-customer span.happy{animation:bk-hop .6s ease-out 2}
    @keyframes bk-in{0%{transform:translateX(-70vw)}20%{transform:translateX(-52vw) translateY(-6%)}40%{transform:translateX(-35vw)}
      60%{transform:translateX(-18vw) translateY(-6%)}80%{transform:translateX(0)}90%{transform:translateY(-4%)}}
    @keyframes bk-eat{20%,60%{transform:scale(1.12,.88)}40%,80%{transform:scale(.94,1.08)}}
    @keyframes bk-hop{40%{transform:translateY(-16%) rotate(-6deg)}}

    .bk-bubble{grid-area:bubble;justify-self:center;align-self:start;position:relative;margin-top:1vh;
      background:#fff;border-radius:clamp(20px,3vh,32px);padding:clamp(8px,1.6vh,16px);
      box-shadow:0 8px 0 rgba(31,58,95,.12);transform:scale(0);transform-origin:50% 120%;transition:transform .35s cubic-bezier(.3,1.5,.6,1);cursor:pointer}
    .bk-bubble.show{transform:scale(1)}
    .bk-bubble::after{content:"";position:absolute;left:50%;bottom:-16px;margin-left:-14px;border:14px solid transparent;border-bottom:0;border-top:18px solid #fff}
    .bk-bubble.wiggle{animation:bk-wiggle .5s}
    @media (max-aspect-ratio:1/1){
      /* On phone portrait, customer isn't behind the main counter, so give them a small ledge to peek over.
         Only clip bottom so ears and cheeks aren't cropped on the sides. */
      .bk-customer{position:relative;overflow:visible;clip-path:inset(-50vh -50vw 0 -50vw);padding-bottom:clamp(8px,1.2vh,12px)}
      .bk-customer::after{content:"";position:absolute;left:calc(-1 * max(16px,env(safe-area-inset-left,0px)));right:4px;bottom:0;
        height:clamp(24px,3.4vh,32px);border-radius:0 12px 12px 0;z-index:1;
        background:linear-gradient(180deg,#f2c999 0 6px,#c98a56 6px 10px,#e6b07c 10px,#d99c66);box-shadow:0 5px 0 rgba(110,60,20,.25)}
      .bk-customer span{margin-bottom:0}
      .bk-bubble{align-self:center;transform-origin:-10% 60%}
      .bk-bubble::after{left:-16px;top:50%;bottom:auto;margin:-14px 0 0;border:14px solid transparent;border-left:0;border-right:18px solid #fff}
    }
    @keyframes bk-wiggle{25%{transform:rotate(-5deg) scale(1.05)}75%{transform:rotate(5deg) scale(1.05)}}

    .bk-work{grid-area:work;position:relative;display:flex;align-items:flex-end;justify-content:center;min-height:0;padding-bottom:4px}

    /* Cake, top-down view on a plate */
    .bk-cake{--s:var(--cake);position:relative;width:var(--s);aspect-ratio:1;flex:none;
      transition:transform .7s ease-in,opacity .5s;cursor:pointer}
    .bk-bubble .bk-cake{--s:var(--mini);cursor:pointer}
    .bk-cake svg{display:block;width:100%;height:100%;overflow:visible}
    .bk-plate{fill:#fff;stroke:#dfe7ee;stroke-width:1.5}
    .bk-plate2{fill:none;stroke:#eef3f7;stroke-width:3}
    .bk-pan>*{fill:#cfd8df;stroke:#9eabb6;stroke-width:4;transition:fill .6s,stroke .6s}
    .bk-batter,.bk-frosting{transform-box:fill-box;transform-origin:center}
    .bk-batter{fill:#f6e0ae;transform:scale(0);transition:transform .4s cubic-bezier(.3,1.6,.6,1),fill 3s linear}
    .bk-cake.batter-1 .bk-batter{transform:scale(.5)}
    .bk-cake.batter-2 .bk-batter{transform:scale(.75)}
    .bk-cake.batter-3 .bk-batter{transform:scale(.9)}
    .bk-cake.baked .bk-batter{fill:#dba566}
    .bk-cake.baked .bk-pan>*{fill:#c98a4c;stroke:#ad6f36}
    .bk-frosting{fill:var(--frosting,#fff);stroke:rgba(0,0,0,.1);stroke-width:3;transform:scale(0);transition:transform .6s ease-out}
    .bk-cake.frosted .bk-frosting{transform:scale(.9)}
    .bk-shine{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;opacity:0;transition:opacity .6s .3s}
    .bk-cake.frosted .bk-shine{opacity:.6}
    .bk-toppings{position:absolute;inset:0;pointer-events:none}
    .bk-toppings span{position:absolute;transform:translate(-50%,-50%);font-size:calc(var(--s)*.17);line-height:1;
      animation:bk-drop .35s ease-out;filter:drop-shadow(0 3px 2px rgba(0,0,0,.2))}
    .bk-toppings span.checked::after{content:"";position:absolute;inset:-14%;border-radius:50%;border:max(3px,calc(var(--s)*.018)) solid #4cbb5c;animation:bk-plop .3s}
    @keyframes bk-drop{from{transform:translate(-50%,-130%) scale(1.3);opacity:0}}
    @keyframes bk-plop{50%{transform:scale(1.35)}}
    .bk-cake.hidden{visibility:hidden}
    .bk-cake.eaten{opacity:0}
    .bk-cake.hint,.bk-oven.hint{animation:bk-pulse 1s ease-in-out infinite}
    @keyframes bk-pulse{50%{transform:scale(1.05);filter:drop-shadow(0 0 14px #ffd84d)}}

    /* Oven */
    .bk-oven{position:absolute;bottom:4px;left:50%;width:calc(var(--cake)*1.1);aspect-ratio:1/1.02;margin-left:calc(var(--cake)*-.55);
      border-radius:clamp(16px,3vh,30px);background:linear-gradient(180deg,#f1f4f7,#cfd7de);box-shadow:0 10px 0 #9aa6b1,inset 0 -8px 0 rgba(0,0,0,.06);
      display:flex;flex-direction:column;align-items:center;padding:4% 7% 6%;box-sizing:border-box;gap:4%;cursor:pointer;
      animation:bk-oven-in .45s cubic-bezier(.3,1.5,.6,1)}
    @keyframes bk-oven-in{from{transform:scale(.4);opacity:0}}
    .bk-oven-dials{display:flex;gap:8%;width:100%;justify-content:center;align-items:center;height:12%}
    .bk-oven-dials i{height:100%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#9aa6b1);box-shadow:0 3px 0 #7d8994}
    .bk-oven-dials b{flex:1;max-width:40%;height:60%;border-radius:999px;background:#2c3e50;display:flex;gap:10%;align-items:center;justify-content:center;padding:0 4%}
    .bk-oven-dials b em{width:14%;aspect-ratio:1;border-radius:50%;background:#56636f;transition:background .3s}
    .bk-oven-dials b em.on{background:#ffb347;box-shadow:0 0 8px #ffb347}
    .bk-oven-window{flex:1;width:100%;border-radius:clamp(12px,2vh,22px);background:#2c3e50;border:clamp(6px,1.2vh,12px) solid #9aa6b1;box-sizing:border-box;
      display:grid;place-items:center;overflow:hidden;position:relative;transition:background .6s}
    .bk-oven-window .bk-cake{--s:calc(var(--cake)*.62)}
    /* Inside the oven, the cake sits in its pan on a rack, not on the serving plate */
    .bk-oven-window .bk-plate,.bk-oven-window .bk-plate2{display:none}
    .bk-oven-window::before{content:"";position:absolute;inset:8% 6%;border-radius:6px;
      border:3px solid rgba(255,255,255,.22);background:repeating-linear-gradient(90deg,transparent 0 calc(8% - 3px),rgba(255,255,255,.22) calc(8% - 3px) 8%)}
    .bk-oven-handle{flex:none;width:62%;height:5.5%;border-radius:999px;background:linear-gradient(180deg,#fff,#aab5bf);box-shadow:0 4px 0 #7d8994}
    .bk-oven.on .bk-oven-window{background:radial-gradient(circle at 50% 60%,#ffb347,#e2603a 70%,#8a2f1d)}
    .bk-oven.on .bk-oven-window::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 12px,rgba(255,255,255,.08) 12px 14px);animation:bk-heat 1s linear infinite}
    @keyframes bk-heat{to{background-position:0 -28px}}
    .bk-oven.open{transition:transform .35s ease-in,opacity .35s;transform:scale(.6);opacity:0}

    /* Counter with choices */
    .bk-choices{grid-area:choices;margin-inline:calc(-1 * max(16px,env(safe-area-inset-left,0px)));position:relative;
      display:flex;justify-content:center;align-items:center;gap:clamp(10px,2.4vw,30px);
      height:calc(var(--k) + 4vh + 20px + env(safe-area-inset-bottom,0px));padding:2vh 16px calc(2vh + env(safe-area-inset-bottom,0px));box-sizing:border-box;
      background:linear-gradient(180deg,#c98a56 0 12px,#e6b07c 12px 22%,#d99c66);border-top:6px solid #f2c999;
      box-shadow:0 -6px 14px rgba(110,60,20,.15)}
    .bk-btn{width:var(--k);aspect-ratio:1;border-radius:clamp(18px,3vh,28px);background:var(--card);box-shadow:0 8px 0 rgba(110,60,20,.35);
      display:grid;place-items:center;line-height:1;font-size:calc(var(--k)*.55);transition:transform .15s,opacity .3s;animation:bk-plop .35s ease-out;padding:0}
    .bk-btn:active{transform:scale(.93)}
    .bk-btn svg{width:74%;height:74%;overflow:visible}
    .bk-btn svg *{fill:#cfd8df;stroke:#8d9aa6;stroke-width:5}
    .bk-btn.wrong{animation:bk-shake .45s}
    .bk-btn.right{background:#fff3c4;box-shadow:0 8px 0 #e3b630;animation:bk-hop .5s}
    .bk-btn.dim{opacity:.35}
    .bk-btn.hint{animation:bk-btn-pulse 1s ease-in-out infinite}
    @keyframes bk-btn-pulse{50%{transform:scale(1.1);box-shadow:0 0 0 8px #ffe066,0 8px 0 rgba(110,60,20,.35)}}
    @keyframes bk-shake{20%,60%{transform:translateX(-10px) rotate(-4deg)}40%,80%{transform:translateX(10px) rotate(4deg)}}
    /* Frosting bowl seen from above */
    .bk-bowl{width:80%;aspect-ratio:1;border-radius:50%;background:#e8f1f8;box-shadow:inset 0 -5px 0 #c9d8e4,0 3px 0 #b7c6d2;display:grid;place-items:center}
    .bk-bowl i{width:74%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 32%,rgba(255,255,255,.55) 0 14%,transparent 15%),var(--c);
      box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)}
    /* Jar with toppings */
    .bk-jar{position:relative;width:76%;height:82%;border-radius:18% 18% 24% 24%;background:linear-gradient(90deg,#e4f4ff,#f7fcff 40%,#d6ecfa);
      box-shadow:inset 0 0 0 3px #bcdcf0;display:flex;flex-wrap:wrap-reverse;align-content:flex-start;justify-content:center;padding:6% 4% 10%;box-sizing:border-box;
      font-size:calc(var(--k)*.27);line-height:1}
    /* Toppings pile up at the bottom of the jar (full row at bottom) */
    .bk-jar i{font-style:normal;margin:-3% -1%}
    .bk-jar::before{content:"";position:absolute;left:-6%;right:-6%;top:-8%;height:16%;border-radius:8px;background:#e86a7a;box-shadow:0 3px 0 #c34f60}
    .bk-btn.wide{width:calc(var(--k)*1.3);height:var(--k);aspect-ratio:auto}
    .bk-btn.wide .bk-bowl-img{width:1.25em;height:1.25em}
    .bk-btn.wide .bk-jar{width:84%;font-size:calc(var(--k)*.22)}
    .bk-btn.pour{animation:bk-pour .45s}
    @keyframes bk-pour{40%{transform:rotate(-28deg) translate(-6%,-8%)}}

    .bk-mouse{position:absolute;font-size:calc(var(--cake)*.2);line-height:1;transform:translate(-50%,-50%);z-index:4;transition:left .8s linear;pointer-events:none}
    .bk-mouse.back{transform:translate(-50%,-50%) scaleX(-1)}
    .bk-fly{position:fixed;z-index:30;width:clamp(34px,6vh,56px);aspect-ratio:1;transition:transform .75s cubic-bezier(.4,-.3,.6,1);pointer-events:none}

    /* Party */
    .bk-party{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;
      background:radial-gradient(90% 70% at 50% 40%,#fff1f6,#ffc7da)}
    .bk-party .bk-big-cake{font-size:clamp(90px,24vh,220px);line-height:1;animation:bk-hop 1.2s ease-in-out infinite}
    .bk-party .bk-dance{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,2vw,26px);padding-inline:16px}
    .bk-party .bk-dance b{font-size:clamp(46px,11vh,110px);line-height:1;animation:bk-dance 1s ease-in-out infinite}
    @keyframes bk-dance{50%{transform:translateY(-22%) rotate(8deg) scale(1.08)}}

    @media (prefers-reduced-motion:reduce){
      .bk-customer span.in,.bk-customer span.eat,.bk-customer span.happy,.bk-bubble.wiggle,.bk-oven,.bk-btn,.bk-btn.wrong,.bk-btn.right,
      .bk-btn.hint,.bk-cake.hint,.bk-oven.hint,.bk-party b,.bk-party .bk-big-cake,.bk-toppings span,.bk-coins span.on,
      .bk-oven.on .bk-oven-window::after,.bk-pretzel.swing{animation:none}
      .bk-customer span.out,.bk-mouse,.bk-fly,.bk-cake,.bk-batter,.bk-frosting{transition:none}
      .bk-btn.hint,.bk-cake.hint,.bk-oven.hint{outline:6px solid #ffd84d;outline-offset:4px}
    }
  `);

  let root, alive, timers, order, cake, step, busy, wrongs, coins, customer, lastCustomer, lastCount,
    total, sessionDone, startLevel, served, orderNum, idle1, idle2, graceVer, testMode;
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };
  const q = sel => root.querySelector(sel);
  const pick = a => a[Math.random() * a.length | 0];
  const once = fn => { let d = false; return () => { if (!d) { d = true; fn(); } }; };
  const speak = (keys, done) => Game.say(keys.map(k => LINES[k] || "").join(" "), done, keys);
  const currentLevel = () => LEVELS[Math.max(startLevel, levelFrom(sessionDone))];
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="bk-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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

  /* ---------- Cake rendering ---------- */
  function cakeHTML(shape) {
    const s = shape ? shape.svg : "";
    // Shape is drawn slightly smaller than the plate (scale .8) so square corners stay inside the plate
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle class="bk-plate" cx="50" cy="50" r="49"/><circle class="bk-plate2" cx="50" cy="50" r="42"/>
      <g transform="translate(50 50) scale(.8) translate(-50 -50)">
        <g class="bk-pan">${s}</g><g class="bk-batter">${s}</g><g class="bk-frosting">${s}</g><g class="bk-shine">${shape ? shape.shine : ""}</g>
      </g></svg><div class="bk-toppings"></div>`;
  }
  const scaledPos = ([x, y]) => [50 + (x - 50) * .8, 50 + (y - 50) * .8];

  // Update a cake element from state {shape, batter, baked, color, topping, count}
  function renderCake(el, k, plan) {
    const fk = k.shape ? k.shape.key : "";
    if (el.dataset.shape !== fk) { el.dataset.shape = fk; el.innerHTML = cakeHTML(k.shape); }
    el.classList.toggle("batter-1", k.batter === 1);
    el.classList.toggle("batter-2", k.batter === 2);
    el.classList.toggle("batter-3", k.batter >= 3);
    el.classList.toggle("baked", !!k.baked);
    el.classList.toggle("frosted", !!k.color);
    if (k.color) el.style.setProperty("--frosting", k.color.hex);
    // Toppings: add new items, remove excess
    const layer = el.querySelector(".bk-toppings"), pl = POSITIONS[plan] || POSITIONS[1];
    while (layer.children.length > k.count) layer.lastChild.remove();
    while (layer.children.length < k.count) {
      const i = layer.children.length, sp = document.createElement("span");
      const [x, y] = scaledPos(pl[i] || [50, 84]); // an extra item lands near the plate rim
      sp.style.left = x + "%"; sp.style.top = y + "%";
      sp.innerHTML = imgTag(k.topping.img, k.topping.emoji);
      bindImgFallback(sp);
      layer.appendChild(sp);
    }
  }
  const workCake = () => q(".bk-work > .bk-cake");
  const refreshCake = () => renderCake(workCake(), cake, order.count);

  function renderCoins() {
    q(".bk-coins").innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < coins ? "on" : ""}"></span>`).join("");
  }

  /* ---------- Idle: repeat prompt, then highlight the right choice ---------- */
  function stopIdle() { clearTimeout(idle1); clearTimeout(idle2); }
  function resetIdle() {
    stopIdle();
    if (!step) return;
    idle1 = later(() => { if (!Game.isTalking()) speak([PROMPT[step]]); }, 9000);
    idle2 = later(showHint, 16000);
  }
  function showHint() {
    const el = q('[data-correct="1"]');
    if (el) el.classList.add("hint");
  }
  function clearHint() { root.querySelectorAll(".hint").forEach(e => e.classList.remove("hint")); }

  /* ---------- New customer ---------- */
  function newCustomer(direct) {
    if (!alive) return;
    step = null; busy = true; orderNum++;
    const n = currentLevel();
    const shape = n.shape ? pick(SHAPES) : SHAPES[0];
    let count;
    do { count = 1 + (Math.random() * n.max | 0); } while (count === lastCount && n.max > 1);
    lastCount = count;
    order = { shape, color: pick(COLORS), topping: pick(TOPPINGS), count, n };
    cake = { shape: n.shape ? null : shape, batter: 0, baked: false, color: null, topping: null, count: 0 };

    customer = pick(CUSTOMERS.filter(k => k !== lastCustomer)); lastCustomer = customer;
    q(".bk-customer").innerHTML = `<span class="in" role="img" aria-label="Kunde">${imgTag(customer.img, customer.emoji)}</span>`;
    bindImgFallback(q(".bk-customer"));
    q(".bk-customer span").onclick = () => step === "serve" ? serve() : tapBubble();

    // Speech bubble displays the finished target cake
    const b = q(".bk-bubble");
    b.classList.remove("show");
    b.innerHTML = `<div class="bk-cake"></div>`;
    renderCake(b.firstChild, { shape, batter: 3, baked: true, color: order.color, topping: order.topping, count }, count);

    q(".bk-work").innerHTML = `<div class="bk-cake" aria-label="Kagen"></div>`;
    workCake().onclick = serve;
    refreshCake();
    q(".bk-choices").innerHTML = "";
    if (direct) { q(".bk-customer span").classList.remove("in"); b.classList.add("show"); return; }

    Game.tone([784, 622], .3); // shop doorbell
    const nr = orderNum;
    const proceed = once(() => { if (alive && nr === orderNum && !step) goTo(n.shape ? "shape" : "batter"); });
    later(() => {
      b.classList.add("show");
      Game.sfx.pop();
      speak([pick(["bakery-customer-0", "bakery-customer-1", "bakery-customer-2"]), "bakery-look"], proceed);
      later(proceed, 6500); // proceed even if speech is interrupted
    }, 950);
  }

  // Tap bubble or customer: customer says what to choose right now
  function tapBubble() {
    if (!alive || !order) return;
    const b = q(".bk-bubble");
    b.classList.remove("wiggle"); void b.offsetWidth; b.classList.add("wiggle");
    speak([wantsKey() || "bakery-look"]);
  }
  // Full sentence for what the customer wants at the current step ("Kunden vil have rød glasur.")
  function wantsKey() {
    const answer = { shape: order.shape.key, frosting: order.color.key, type: order.topping.key, count: order.count }[step];
    return answer ? "bakery-wants-" + answer : null;
  }

  /* ---------- Steps ---------- */
  function goTo(t, before = []) {
    if (!alive) return;
    step = t; wrongs = 0; busy = false;
    clearHint();
    const v = q(".bk-choices");
    v.innerHTML = "";
    const addBtn = (html, correct, fn, label, extra = "") => {
      const b = document.createElement("button");
      b.className = "bk-btn " + extra; b.innerHTML = html; b.setAttribute("aria-label", label);
      bindImgFallback(b);
      if (correct) b.dataset.correct = "1";
      b.onclick = () => fn(b);
      v.appendChild(b);
      return b;
    };
    const n = order.n;

    if (t === "shape") {
      Game.shuffle(SHAPES.slice()).forEach(f =>
        addBtn(`<svg viewBox="0 0 100 100">${f.svg}</svg>`, f === order.shape, b => choose(b, f === order.shape, "bakery-" + f.key, () => {
          cake.shape = f; refreshCake(); goTo("batter", ["bakery-" + f.key]);
        }), f.label));
    } else if (t === "batter") {
      addBtn(imgTag(UI_ICONS.bowl.src, UI_ICONS.bowl.fb, "bk-bowl-img"), true, pourBatter, "Dej", "wide");
    } else if (t === "oven") {
      showOven();
    } else if (t === "frosting") {
      const opts = Game.shuffle([order.color, ...Game.shuffle(COLORS.filter(f => f !== order.color)).slice(0, n.colors - 1)]);
      opts.forEach(f => addBtn(`<div class="bk-bowl" style="--c:${f.hex}"><i></i></div>`, f === order.color,
        b => choose(b, f === order.color, "color-" + f.key, () => {
          cake.color = f; refreshCake(); Game.sfx.right();
          if (n.types > 1) goTo("type", ["color-" + f.key]);
          else { cake.topping = order.topping; goTo("count", ["color-" + f.key]); }
        }), "Glasur " + f.label));
    } else if (t === "type") {
      const opts = Game.shuffle([order.topping, ...Game.shuffle(TOPPINGS.filter(p => p !== order.topping)).slice(0, n.types - 1)]);
      opts.forEach(p => addBtn(`<div class="bk-jar">${`<i>${imgTag(p.img, p.emoji)}</i>`.repeat(3)}</div>`, p === order.topping,
        b => choose(b, p === order.topping, "bakery-" + p.key, () => {
          cake.topping = p; goTo("count", ["bakery-" + p.key]);
        }), p.label));
    } else if (t === "count") {
      const p = order.topping;
      addBtn(`<div class="bk-jar">${`<i>${imgTag(p.img, p.emoji)}</i>`.repeat(5)}</div>`, true, addTopping, "Læg på kagen", "wide");
    } else if (t === "serve") {
      workCake().dataset.correct = "1";
    }
    speak([...before, PROMPT[t]]);
    resetIdle();
  }

  // A choice (shape, frosting, topping): right -> advance, wrong -> gentle help
  function choose(btn, correct, chosenKey, next) {
    if (!alive || busy) return;
    resetIdle();
    if (correct) {
      busy = true; stopIdle();
      btn.classList.add("right");
      [...q(".bk-choices").children].forEach(c => c !== btn && c.classList.add("dim"));
      Game.burstAt(btn, "✨⭐✨⭐✨");
      later(next, 450);
      return;
    }
    wrongs++;
    btn.classList.remove("wrong"); void btn.offsetWidth; btn.classList.add("wrong");
    const b = q(".bk-bubble");
    b.classList.remove("wiggle"); void b.offsetWidth; b.classList.add("wiggle");
    Game.sfx.wrong();
    // First wrong tap: look at the bubble. After that, customer tells the answer and right button pulses.
    if (wrongs < 2) speak([chosenKey, "bakery-look-again"]);
    else { speak([wantsKey()]); showHint(); }
  }

  function pourBatter(btn) {
    if (!alive || busy || step !== "batter") return;
    resetIdle();
    btn.classList.remove("pour"); void btn.offsetWidth; btn.classList.add("pour");
    cake.batter++; refreshCake();
    Game.tone([420 + cake.batter * 90, 260], .09, "triangle");
    if (cake.batter >= 3) {
      busy = true; stopIdle();
      Game.burstAt(workCake(), "✨⭐✨");
      later(() => goTo("oven", [pick(["praise-0", "praise-1", "praise-2", "praise-4"])]), 600);
    }
  }

  function showOven() {
    const a = q(".bk-work");
    const oven = document.createElement("div");
    oven.className = "bk-oven"; oven.dataset.correct = "1"; oven.setAttribute("aria-label", "Ovnen"); oven.setAttribute("role", "button");
    oven.innerHTML = `<div class="bk-oven-dials"><i></i><b>${"<em></em>".repeat(5)}</b><i></i></div>
      <div class="bk-oven-handle"></div><div class="bk-oven-window"><div class="bk-cake"></div></div>`;
    a.appendChild(oven);
    renderCake(oven.querySelector(".bk-cake"), cake, order.count);
    workCake().classList.add("hidden");
    oven.onclick = bake;
  }

  function bake() {
    if (!alive || busy || step !== "oven") return;
    busy = true; stopIdle(); clearHint();
    const oven = q(".bk-oven"), lights = oven.querySelectorAll("em");
    oven.classList.add("on");
    Game.tone([300, 380], .12, "sawtooth");
    // Cake in window turns golden brown (3 s fill transition)
    cake.baked = true;
    later(() => renderCake(oven.querySelector(".bk-cake"), cake, order.count), 50);
    refreshCake();
    lights.forEach((l, i) => later(() => { l.classList.add("on"); Game.tone([1250], .03, "square"); }, 300 + i * 620));
    later(() => {
      Game.tone([1568, 1319, 1568], .22); // ding
      oven.classList.add("open");
      later(() => {
        oven.remove();
        const k = workCake();
        k.classList.remove("hidden");
        Game.burstAt(k, "✨⭐✨⭐");
        goTo("frosting", ["bakery-ding"]);
      }, 380);
    }, 3500);
  }

  function addTopping() {
    if (!alive || busy || step !== "count") return;
    resetIdle(); clearHint();
    cake.count++; refreshCake();
    const n = cake.count, my = ++graceVer;
    Game.sfx.pop();
    if (n <= order.count) {
      q(`.bk-bubble .bk-toppings span:nth-child(${n})`)?.classList.add("checked");
      speak(["num-" + n]);
    }
    if (n === order.count) {
      // Brief pause: if the child stops tapping, it's just right
      later(() => {
        if (my !== graceVer || step !== "count" || cake.count !== order.count) return;
        busy = true; stopIdle();
        Game.sfx.right();
        Game.burstAt(workCake(), "✨⭐✨⭐✨");
        later(() => goTo("serve", ["bakery-fits"]), 300);
      }, 1500);
    } else if (n > order.count) {
      // One too many: a mouse runs in and takes it
      busy = true; stopIdle();
      const sp = workCake().querySelector(".bk-toppings").lastChild;
      runMouse(sp);
      const done = once(() => {
        if (!alive || step !== "count") return;
        goTo("serve", ["num-" + order.count, "bakery-fits"]);
      });
      later(() => speak(["bakery-mouse"], () => later(done, 900)), 200);
      later(done, 5200);
    }
  }

  function runMouse(sp) {
    const a = q(".bk-work"), ar = a.getBoundingClientRect(), sr = sp.getBoundingClientRect();
    const m = document.createElement("div");
    m.className = "bk-mouse"; m.innerHTML = imgTag(UI_ICONS.mouse.src, UI_ICONS.mouse.fb);
    bindImgFallback(m);
    m.style.top = (sr.top - ar.top + sr.height / 2) + "px";
    m.style.left = (innerWidth - ar.left + 60) + "px";
    a.appendChild(m);
    later(() => { m.style.left = (sr.left - ar.left + sr.width / 2) + "px"; }, 40);
    later(() => {
      cake.count = order.count; refreshCake();
      Game.tone([1400, 1700], .05, "square");
      m.classList.add("back");
      m.style.left = (innerWidth - ar.left + 80) + "px";
    }, 900);
    later(() => m.remove(), 1800);
  }

  function serve() {
    if (!alive || busy || step !== "serve") return;
    busy = true; stopIdle(); clearHint(); step = null;
    const k = workCake(), animal = q(".bk-customer span");
    const kr = k.getBoundingClientRect(), dr = animal.getBoundingClientRect();
    const dx = dr.left + dr.width / 2 - (kr.left + kr.width / 2), dy = dr.top + dr.height * .62 - (kr.top + kr.height / 2);
    k.style.transform = `translate(${dx}px,${dy}px) scale(.4)`;
    q(".bk-bubble").classList.remove("show");
    later(() => {
      animal.classList.remove("in"); animal.classList.add("eat");
      k.classList.add("eaten");
      [0, 260, 520].forEach(t => later(() => Game.tone([240, 200], .07, "square"), t));
    }, 720);
    later(() => {
      animal.classList.remove("eat"); animal.classList.add("happy");
      Game.burstAt(animal, "💖✨💖✨💖");
      speak([pick(["bakery-thanks-0", "bakery-thanks-1", "bakery-thanks-2"])]);
      giveCoin(animal);
    }, 1650);
    later(() => {
      sessionDone++; total++;
      if (!testMode) try { localStorage.setItem("lk-bakery", String(total)); } catch (e) {}
      served.push(customer);
      if (coins >= 5) {
        // Let the customer finish thanking before starting the party (at most 2.5 s extra)
        const start = once(party);
        const wait = () => Game.isTalking() ? later(wait, 150) : start();
        wait(); later(start, 2500);
      } else customerLeaves();
    }, 4000);
  }

  function giveCoin(from) {
    const slot = q(`.bk-coins span:nth-child(${coins + 1})`);
    coins++;
    if (!slot) return;
    const fr = from.getBoundingClientRect(), tr = slot.getBoundingClientRect();
    const c = document.createElement("div");
    c.className = "bk-fly";
    c.style.left = (fr.left + fr.width / 2 - 24) + "px"; c.style.top = (fr.top + fr.height * .3) + "px";
    root.appendChild(c);
    later(() => { c.style.transform = `translate(${tr.left - fr.left - fr.width / 2 + 24}px,${tr.top - fr.top - fr.height * .3}px) scale(.7)`; }, 40);
    later(() => { c.remove(); slot.classList.add("on"); Game.tone([988, 1319], .1); }, 820);
  }

  function customerLeaves() {
    const animal = q(".bk-customer span");
    if (animal) { animal.classList.remove("happy", "in"); animal.classList.add("out"); }
    later(newCustomer, 900);
  }

  function party() {
    const p = document.createElement("div");
    p.className = "bk-party";
    p.innerHTML = `<div class="bk-big-cake">${imgTag(UI_ICONS.cake.src, UI_ICONS.cake.fb)}</div><div class="bk-dance">${served.slice(-5)
      .map((d, i) => `<b style="animation-delay:${(i * .13).toFixed(2)}s">${imgTag(d.img, d.emoji)}</b>`).join("")}</div>`;
    bindImgFallback(p);
    root.appendChild(p);
    Game.sfx.fanfare();
    speak(["bakery-party"]);
    const confetti = () => Game.burst(innerWidth * (.2 + Math.random() * .6), innerHeight * (.2 + Math.random() * .5), "🎉⭐🧁✨🎊🍓");
    confetti(); later(confetti, 500); later(confetti, 1000); later(confetti, 1600);
    p.onpointerdown = e => { Game.sfx.pop(); Game.burst(e.clientX, e.clientY, "🎉⭐🧁✨🎊🍓"); };
    later(() => { p.remove(); coins = 0; renderCoins(); customerLeaves(); }, 4600);
  }

  /* ---------- Deep links for testing (index.html?game=bakery&deep=...) ----------
     Jump directly to a step with a full order (shape, 4 frostings, 4 toppings):
     shape, batter, oven, baking (oven turned on), frosting, topping, count, mouse (one too many), serve, party,
     coins (serve step with three coins), partyready (serve step with four coins).
     Append "-round", "-square", or "-heart" to pick a shape (e.g. "serve-heart").
     Deep links do not write to localStorage. */
  function deepLink(d) {
    if (d === "partyready") { deepLink("serve"); coins = 4; renderCoins(); return; }
    const [t, f] = d.split("-");
    startLevel = 3;
    newCustomer(true);
    const shape = SHAPES.find(x => x.key === f);
    if (shape) {
      order.shape = shape;
      renderCake(q(".bk-bubble .bk-cake"), { shape, batter: 3, baked: true, color: order.color, topping: order.topping, count: order.count }, order.count);
    }
    if (t === "mouse" || t === "count") order.count = Math.max(order.count, 2);
    const stepOrder = ["shape", "batter", "oven", "frosting", "topping", "count", "serve"];
    const target = t === "baking" ? "oven" : t === "mouse" ? "count" : t === "party" || t === "coins" ? "serve" : t;
    const i = Math.max(0, stepOrder.indexOf(target));
    if (i > 0) cake.shape = order.shape;
    if (i > 1) cake.batter = 3;
    if (i > 2) cake.baked = true;
    if (i > 3) cake.color = order.color;
    if (i > 4) cake.topping = order.topping;
    if (i > 5) cake.count = order.count;
    refreshCake();
    if (t === "party") {
      coins = 5; renderCoins();
      served = Game.shuffle(CUSTOMERS.slice()).slice(0, 5);
      party();
      return;
    }
    if (t === "coins") { coins = 3; renderCoins(); } // three coins already earned
    goTo(target === "topping" ? "type" : target);
    if (t === "baking") { busy = false; bake(); }
    if (t === "mouse") { cake.count = order.count - 1; refreshCake(); addTopping(); later(addTopping, 200); }
  }

  Game.register({
    id: "bakery", name: "Bageriet", icon: "🧁", color: "#ffd6e5",
    start(r) {
      preloadUrls([
        ...CUSTOMERS.map(c => c.img),
        ...TOPPINGS.map(p => p.img),
        ...Object.values(UI_ICONS).map(ic => ic.src),
      ]);
      Game.preload(Object.keys(LINES));
      root = r; alive = true; timers = []; busy = true; step = null; order = null;
      coins = 0; lastCustomer = null; lastCount = 0; sessionDone = 0; served = []; orderNum = 0; graceVer = 0;
      total = 0;
      try { total = parseInt(localStorage.getItem("lk-bakery"), 10) || 0; } catch (e) {}
      // Start one level below what was reached last time so it's easy to get going
      startLevel = Math.max(0, levelFrom(total) - 1);
      root.innerHTML = `<div class="bk">
        <div class="bk-top"><div class="bk-coins" aria-label="Mønter"></div></div>
        <button class="bk-say" aria-label="Sig det igen">${imgTag(UI_ICONS.speaker.src, UI_ICONS.speaker.fb)}</button>
        <div class="bk-pretzel" aria-hidden="true"><svg viewBox="0 0 100 118">
          <path d="M50 6L22 40M50 6L78 40" fill="none" stroke="#7a5a3a" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="50" cy="6" r="4" fill="#d9a21a" stroke="#7a5a3a" stroke-width="2"/>
          <g transform="translate(0 36)" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M37 42L68 70C92 66 98 34 80 20 68 10 54 16 50 28 46 16 32 10 20 20 2 34 8 66 32 70L63 42" stroke="#b06a24" stroke-width="17"/>
            <path d="M37 42L68 70C92 66 98 34 80 20 68 10 54 16 50 28 46 16 32 10 20 20 2 34 8 66 32 70L63 42" stroke="#f0ae4e" stroke-width="12"/>
            <path d="M78 26C88 36 88 54 78 62M22 26C12 36 12 54 22 62" stroke="#ffd98a" stroke-width="3.5" opacity=".8"/>
            <g fill="#fff" stroke="none"><circle cx="18" cy="38" r="1.6"/><circle cx="26" cy="24" r="1.4"/><circle cx="82" cy="40" r="1.6"/>
              <circle cx="72" cy="22" r="1.4"/><circle cx="40" cy="20" r="1.3"/><circle cx="60" cy="20" r="1.3"/><circle cx="20" cy="56" r="1.4"/><circle cx="82" cy="58" r="1.4"/></g>
          </g></svg></div>
        <div class="bk-stage">
          <div class="bk-bubble" aria-label="Kunden vil have denne kage"></div>
          <div class="bk-customer"></div>
          <div class="bk-work"></div>
          <div class="bk-choices"></div>
        </div></div>`;
      renderCoins();
      bindImgFallback(q(".bk-say"));
      q(".bk-say").onclick = () => { if (step) speak([PROMPT[step]]); else if (order) speak(["bakery-look"]); };
      q(".bk-bubble").onclick = tapBubble;
      const pr = q(".bk-pretzel");
      pr.onclick = () => { pr.classList.remove("swing"); void pr.offsetWidth; pr.classList.add("swing"); Game.tone([1319, 1047], .12); };
      testMode = !!Game.deep;
      if (testMode) { deepLink(Game.deep); return; }
      const first = once(() => alive && newCustomer());
      speak(["bakery-hi"], first);
      later(first, 4200);
    },
    stop() { alive = false; timers.forEach(clearTimeout); stopIdle(); }
  });
})();
