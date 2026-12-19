// Game: Memory Game — classic memory matching with themes. Find two of a kind!
// First pick a theme (animals, vehicles, fruit & veggies, shapes & colors),
// then how many cards to play with. Theme tiles are big pictures with no text,
// so the child doesn't need to read. Last theme is remembered and gently highlighted.
// When all pairs are found, there's a celebration and the next round gets a bit harder automatically.
// On easy levels, cards briefly show face-up before flipping ("Kig godt!").
// No lose state: two different cards simply flip back over.
(function () {
  // Same animals as Find Animal, so yes-<animal> ("Ja! Hør, hvad koen siger!") can be reused
  const ANIMALS = [
    { emoji: "🐄", key: "cow" }, { emoji: "🐈", key: "cat" }, { emoji: "🐕", key: "dog" },
    { emoji: "🐖", key: "pig" }, { emoji: "🦆", key: "duck" }, { emoji: "🐑", key: "sheep" },
    { emoji: "🐎", key: "horse" }, { emoji: "🦁", key: "lion" }, { emoji: "🐸", key: "frog" },
    { emoji: "🦉", key: "owl" }, { emoji: "🐔", key: "hen" }, { emoji: "🐭", key: "mouse" },
    { emoji: "🐘", key: "elephant" }, { emoji: "🐒", key: "monkey" }, { emoji: "🐟", key: "fish" },
    { emoji: "🐝", key: "bee" }, { emoji: "🐻", key: "bear" }, { emoji: "🐍", key: "snake" },
  ];

  // Vehicles and fruit/veggies: clear emojis with self-hosted Noto Emoji 2D SVGs in images/memory-game/.
  // key is the audio filename in audio/, text is the Danish fallback.
  const VEHICLES = [
    { emoji: "🚗", key: "mem-car", text: "Ja! Det er en bil!" },
    { emoji: "🚒", key: "mem-fire-truck", text: "Ja! Det er en brandbil!" },
    { emoji: "🚜", key: "mem-tractor", text: "Ja! Det er en traktor!" },
    { emoji: "✈️", key: "mem-plane", text: "Ja! Det er et fly!" },
    { emoji: "🚂", key: "mem-train", text: "Ja! Det er et tog!" },
    { emoji: "🚲", key: "mem-bike", text: "Ja! Det er en cykel!" },
    { emoji: "🚁", key: "mem-helicopter", text: "Ja! Det er en helikopter!" },
    { emoji: "⛵", key: "mem-boat", text: "Ja! Det er en båd!" },
    { emoji: "🚌", key: "mem-bus", text: "Ja! Det er en bus!" },
    { emoji: "🚑", key: "mem-ambulance", text: "Ja! Det er en ambulance!" },
    { emoji: "🏍️", key: "mem-motorcycle", text: "Ja! Det er en motorcykel!" },
    { emoji: "🛵", key: "mem-scooter", text: "Ja! Det er en scooter!" },
  ];
  const FRUIT = [
    { emoji: "🍎", key: "mem-apple", text: "Ja! Det er et æble!" },
    { emoji: "🍌", key: "mem-banana", text: "Ja! Det er en banan!" },
    { emoji: "🍓", key: "mem-strawberry", text: "Ja! Det er et jordbær!" },
    { emoji: "🍇", key: "mem-grapes", text: "Ja! Det er vindruer!" },
    { emoji: "🍊", key: "mem-orange", text: "Ja! Det er en appelsin!" },
    { emoji: "🍉", key: "mem-watermelon", text: "Ja! Det er en vandmelon!" },
    { emoji: "🥕", key: "mem-carrot", text: "Ja! Det er en gulerod!" },
    { emoji: "🍒", key: "mem-cherry", text: "Ja! Det er et kirsebær!" },
    { emoji: "🍍", key: "mem-pineapple", text: "Ja! Det er en ananas!" },
    { emoji: "🥦", key: "mem-broccoli", text: "Ja! Det er broccoli!" },
    { emoji: "🍋", key: "mem-lemon", text: "Ja! Det er en citron!" },
    { emoji: "🍐", key: "mem-pear", text: "Ja! Det er en pære!" },
  ];

  // Shapes & colors drawn as SVG so they look identical across devices.
  // Each card is unique: one shape in one color.
  const COLOR_HEX = { red: "#e5484d", blue: "#3d7be0", yellow: "#f5c518", green: "#37a852", purple: "#9b5de5", orange: "#f7861f" };
  const COLOR_NAME = { red: "rød", blue: "blå", yellow: "gul", green: "grøn", purple: "lilla", orange: "orange" };
  const SHAPE_PATH = {
    circle: '<circle cx="50" cy="50" r="45"/>',
    square: '<rect x="7" y="7" width="86" height="86" rx="12"/>',
    triangle: '<polygon points="50,5 96,92 4,92"/>',
    star: '<polygon points="50,3 61,36 96,36 68,57 79,92 50,71 21,92 32,57 4,36 39,36"/>',
    heart: '<path d="M50 90 C22 70 4 52 4 31 C4 16 15 7 28 7 C38 7 46 13 50 23 C54 13 62 7 72 7 C85 7 96 16 96 31 C96 52 78 70 50 90 Z"/>',
    moon: '<path d="M75 8 A44 44 0 1 0 75 92 A52 52 0 0 1 75 8 Z"/>',
  };
  const SHAPE_NAME = { circle: "cirkel!", square: "firkant!", triangle: "trekant!", star: "stjerne!", heart: "hjerte!", moon: "måne!" };
  const SHAPE_ARTICLE = { heart: "et" }; // all others are common gender: en cirkel, en måne ...
  const shapeSvg = (color, shape) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${COLOR_HEX[color]}">${SHAPE_PATH[shape]}</g></svg>`;

  // Theme tile icon: four shapes in different colors so it fills the tile like the other icons
  const SHAPES_ICON = `<svg viewBox="0 0 100 100" aria-hidden="true">${
    [["red", "circle", 0, 0], ["blue", "square", 52, 0], ["yellow", "triangle", 0, 52], ["green", "star", 52, 52]]
      .map(([c, s, x, y]) => `<g fill="${COLOR_HEX[c]}" transform="translate(${x} ${y}) scale(.48)">${SHAPE_PATH[s]}</g>`).join("")
  }</svg>`;

  // Heart and moon get purple/orange: those Danish color adjectives don't inflect ("et lilla hjerte", "en orange måne").
  const SHAPES = [
    ["red", "circle"], ["blue", "square"], ["yellow", "triangle"], ["green", "star"],
    ["purple", "heart"], ["orange", "moon"], ["blue", "circle"], ["red", "square"],
    ["green", "triangle"], ["yellow", "star"], ["orange", "heart"], ["purple", "moon"],
  ].map(([color, shape]) => ({
    shape, color, svg: shapeSvg(color, shape),
    // Full sentences, one audio file per card: "Ja! En rød cirkel!"
    keys: ["mem-shape-" + color + "-" + shape],
    text: "Ja! " + (SHAPE_ARTICLE[shape] ? "Et" : "En") + " " + COLOR_NAME[color] + " " + SHAPE_NAME[shape],
  }));

  // Reuse exact 1-1 Noto Emoji animal SVGs from images/find-animal/
  ANIMALS.forEach(d => { d.img = `images/find-animal/${d.key}.svg`; });
  VEHICLES.forEach(t => { t.img = `images/memory-game/${t.key.replace(/^mem-/, "")}.svg`; });
  FRUIT.forEach(t => { t.img = `images/memory-game/${t.key.replace(/^mem-/, "")}.svg`; });

  const UI_ICONS = {
    star: { src: "images/memory-game/star.svg", fb: "⭐" },
    speaker: { src: "images/memory-game/speaker.svg", fb: "🔊" },
  };

  // Themes. keys(item) returns the audio keys spoken when a pair is found.
  const THEMES = [
    { id: "animals", name: "Dyr", icon: "🐄", iconImg: "images/find-animal/cow.svg", backMark: "🐾", backImg: "images/memory-game/back-animals.svg", color: "#d6f0c9", voice: "mem-theme-animals", peek: "mem-look-animals",
      items: ANIMALS, keys: t => Game.yesAnimal(t.key) },
    { id: "vehicles", name: "Køretøjer", icon: "🚗", iconImg: "images/memory-game/car.svg", backMark: "🏁", backImg: "images/memory-game/back-vehicles.svg", color: "#cfe8ff", voice: "mem-theme-vehicles",
      peek: "mem-look-vehicles", items: VEHICLES, keys: t => [t.key] },
    { id: "fruit", name: "Frugt og grønt", icon: "🍎", iconImg: "images/memory-game/apple.svg", backMark: "🍃", backImg: "images/memory-game/back-fruit.svg", color: "#ffd9d4", voice: "mem-theme-fruit",
      peek: "mem-look-fruit", items: FRUIT, keys: t => [t.key] },
    { id: "shapes", name: "Former og farver", icon: "🔺", backMark: "✨", backImg: "images/memory-game/back-shapes.svg", svgIcon: SHAPES_ICON, color: "#e8dcff", voice: "mem-theme-shapes",
      peek: "mem-look-shapes", items: SHAPES, keys: t => t.keys },
  ];

  // Levels: number of pairs, and how long cards peek face-up first (0 = no peek)
  const LEVELS = [
    { pairs: 2, peek: 2200 }, { pairs: 3, peek: 2600 }, { pairs: 4, peek: 3000 },
    { pairs: 6, peek: 3200 }, { pairs: 8, peek: 0 }, { pairs: 10, peek: 0 },
  ];
  const BACKS = ["#ff8fab", "#7cc6f2", "#ffc93c", "#9ad987", "#b48cf0", "#ffa04a"];

  const T = {
    "mem-hi": "Hej! Lad os spille vendespil.",
    "mem-theme": "Hvad vil du spille med?",
    "mem-theme-animals": "Dyr!",
    "mem-theme-vehicles": "Køretøjer!",
    "mem-theme-fruit": "Frugt og grønt!",
    "mem-theme-shapes": "Former og farver!",
    "mem-choose": "Hvor mange kort vil du spille med?",
    "mem-look-animals": "Kig godt på dyrene!",
    "mem-look-vehicles": "Kig godt på køretøjerne!",
    "mem-look-fruit": "Kig godt på frugterne!",
    "mem-look-shapes": "Kig godt på formerne og farverne!",
    "mem-find": "Find to ens!",
    "mem-not-match": "De er ikke ens. Prøv igen!",
    "mem-all": "Du fandt dem alle sammen!",
    "mem-harder": "Nu bliver det lidt sværere!",
    "mem-master": "Det sværeste spil! Du er en mester!",
    "praise-0": "Super!", "praise-1": "Flot klaret!", "praise-2": "Sejt!", "praise-4": "Wow!",
  };
  ANIMALS.forEach(d => { T["yes-" + d.key] = "Ja!"; });
  VEHICLES.forEach(t => { T[t.key] = t.text; });
  FRUIT.forEach(t => { T[t.key] = t.text; });
  SHAPES.forEach(f => { T[f.keys[0]] = f.text; });

  Game.css("css-memory-game", `
    .mg{position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;
      background:radial-gradient(120% 70% at 50% 0%,#eaf6ff 0 40%,transparent 41%),
        radial-gradient(circle at 12% 88%,#ffe4ec 0 14%,transparent 15%),radial-gradient(circle at 92% 70%,#fff3c4 0 10%,transparent 11%),
        #dff0fb}
    .mg-top{flex:none;position:relative;z-index:3;display:flex;align-items:center;justify-content:center;
      height:calc(2vh + clamp(52px,8.5vh,78px));padding-top:calc(1.5vh + env(safe-area-inset-top,0px));box-sizing:border-box;
      padding-inline:calc(3 * clamp(52px,8.5vh,78px) + 60px)}
    @media (max-aspect-ratio:1/1){
      .mg-top{height:auto;padding:calc(2vh + clamp(52px,8.5vh,78px) + 1.4vh + env(safe-area-inset-top,0px)) 16px 0}
    }
    .mg-found{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(2px,.6vw,8px);background:#ffffffc9;border-radius:999px;
      padding:4px clamp(8px,1.6vw,14px);box-shadow:0 4px 0 rgba(31,58,95,.1);max-width:100%}
    .mg-found:empty{display:none}
    .mg-found span{display:inline-flex;align-items:center;justify-content:center;
      font-size:clamp(20px,min(3.8vh,6vw),34px);line-height:1;opacity:.3;filter:grayscale(1)}
    .mg-found span.on{opacity:1;filter:none;animation:mg-plop .4s}
    /* Empty slot: a small dashed card waiting for its pair */
    .mg-found span:not(.on){opacity:1;filter:none;width:.8em;height:1.05em;margin:.04em .12em;box-sizing:border-box;
      border:max(2px,.09em) dashed #a9c3da;border-radius:.2em;background:#eef5fb}
    .mg-found .mg-shape{width:1em;height:1em}
    .mg-img{display:block;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .mg-found .mg-img{width:1.05em;height:1.05em}
    .mg-round{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));width:clamp(52px,8.5vh,78px);aspect-ratio:1;border-radius:50%;
      font-family:var(--emoji);font-size:clamp(24px,4vh,38px);line-height:1;z-index:5;display:grid;place-items:center;padding:0}
    .mg-say{right:max(16px,env(safe-area-inset-right,0px));background:var(--sun);box-shadow:0 6px 0 #d9a21a}
    .mg-say .mg-img{width:58%;height:58%}
    .mg-say:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}
    .mg-menu-btn{right:calc(max(16px,env(safe-area-inset-right,0px)) + clamp(52px,8.5vh,78px) + 14px);background:var(--card);box-shadow:0 6px 0 rgba(31,58,95,.25)}
    .mg-menu-btn:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .mg-theme-btn{right:calc(max(16px,env(safe-area-inset-right,0px)) + 2 * (clamp(52px,8.5vh,78px) + 14px));
      background:var(--card);box-shadow:0 6px 0 rgba(31,58,95,.25)}
    .mg-theme-btn:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    /* When the level button is hidden (picking card count), slide theme button next to 🔊 so there's no gap */
    .mg:has(.mg-menu-btn[hidden]) .mg-theme-btn{right:calc(max(16px,env(safe-area-inset-right,0px)) + clamp(52px,8.5vh,78px) + 14px)}
    /* Small card-deck icon (2x2 cards) */
    .mg-icon{display:grid;grid-template-columns:repeat(2,1fr);gap:3px;width:52%}
    .mg-icon i{aspect-ratio:3/4;border-radius:3px;background:#7cc6f2}
    .mg-icon i:nth-child(2),.mg-icon i:nth-child(3){background:#ff8fab}

    /* Board: card size (--w) and column count are computed in JS so everything fits */
    /* flex-wrap instead of grid so a half-filled last row is centered */
    .mg-board{flex:1;min-height:0;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:var(--g,12px);
      margin-inline:auto;width:calc(var(--cols,4) * var(--w,100px) + (var(--cols,4) - 1) * var(--g,12px));box-sizing:content-box;
      padding:1vh max(16px,env(safe-area-inset-right,0px)) calc(2.5vh + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
    .mg-card{width:var(--w);aspect-ratio:3/4;padding:0;background:none;perspective:900px;animation:mg-in .4s backwards}
    @keyframes mg-in{from{transform:scale(.3) rotate(-10deg);opacity:0}}
    .mg-inner{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,1.3,.6,1)}
    .mg-card.open .mg-inner,.mg-card.matched .mg-inner{transform:rotateY(180deg)}
    .mg-side{position:absolute;inset:0;border-radius:calc(var(--w)*.14);-webkit-backface-visibility:hidden;backface-visibility:hidden;
      display:grid;place-items:center;box-shadow:0 calc(var(--w)*.05) 0 rgba(31,58,95,.22)}
    .mg-back{background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.55) 0 26%,transparent 27%),
        repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 8px,transparent 8px 16px),var(--bg);
      border:calc(var(--w)*.05) solid #fff;box-sizing:border-box;font-size:calc(var(--w)*.3)}
    .mg-back .mg-bm-img{width:44%;height:44%;opacity:.92;filter:drop-shadow(0 2px 2px rgba(31,58,95,.16))}
    .mg-front{background:var(--card);transform:rotateY(180deg);font-size:calc(var(--w)*.62);line-height:1;border:calc(var(--w)*.04) solid #fff;box-sizing:border-box}
    .mg-front .mg-shape{width:68%;height:68%;display:block}
    .mg-front .mg-img{width:78%;height:78%}
    .mg-shape svg{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 1px rgba(31,58,95,.16))}
    .mg-card.matched .mg-front{background:#fff3c4;border-color:#ffd84d;animation:mg-hop .6s .15s}
    .mg-card.matched{cursor:default}
    .mg-card.shaken .mg-inner{animation:mg-shake .4s}
    @keyframes mg-shake{25%{transform:rotateY(180deg) rotate(-5deg)}75%{transform:rotateY(180deg) rotate(5deg)}}
    @keyframes mg-hop{40%{transform:rotateY(180deg) translateY(-12%) scale(1.08)}}
    @keyframes mg-plop{50%{transform:scale(1.4)}}

    /* Theme picker: four large picture tiles with no text */
    .mg-themes{flex:1;min-height:0;display:grid;place-content:center;gap:clamp(12px,3vmin,30px);
      grid-template-columns:repeat(4,var(--tk));padding:2vh 16px calc(4vh + env(safe-area-inset-bottom,0px));
      --tk:min(19vw,30vh,230px)}
    @media (max-aspect-ratio:1/1){.mg-themes{grid-template-columns:repeat(2,var(--tk));--tk:min(40vw,23vh,230px)}}
    .mg-theme{position:relative;width:var(--tk);aspect-ratio:1;border-radius:clamp(20px,3.4vh,34px);background:var(--tc,var(--card));
      box-shadow:0 9px 0 rgba(31,58,95,.2);display:grid;place-items:center;font-size:calc(var(--tk)*.48);line-height:1;
      animation:mg-in .4s backwards}
    .mg-theme .mg-theme-svg,.mg-theme .mg-img{width:64%;height:64%;display:block}
    .mg-theme-btn .mg-theme-svg,.mg-theme-btn .mg-img{width:62%;height:62%;display:block}
    .mg-theme:active{transform:translateY(5px);box-shadow:0 4px 0 rgba(31,58,95,.2)}
    .mg-theme.last{box-shadow:0 9px 0 #e3b630,0 0 0 6px #ffd84d}
    .mg-theme.last .mg-star{position:absolute;top:-10px;right:-10px;width:clamp(24px,3.8vh,38px);height:clamp(24px,3.8vh,38px);
      display:grid;place-items:center;font-size:clamp(22px,3.4vh,34px);line-height:1;pointer-events:none;
      filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
    .mg-theme.last .mg-star .mg-img{width:100%;height:100%}

    /* Difficulty picker: six large buttons with mini card grids */
    .mg-pick{flex:1;min-height:0;display:grid;place-content:center;gap:clamp(12px,3vmin,30px);
      grid-template-columns:repeat(3,var(--vk));padding:2vh 16px calc(4vh + env(safe-area-inset-bottom,0px));
      --vk:min(26vw,30vh,230px)}
    @media (max-aspect-ratio:1/1){.mg-pick{grid-template-columns:repeat(2,var(--vk));--vk:min(40vw,23vh,230px)}}
    .mg-lvl{position:relative;width:var(--vk);aspect-ratio:1;border-radius:clamp(20px,3.4vh,34px);background:var(--card);
      box-shadow:0 9px 0 rgba(31,58,95,.2);display:grid;place-items:center;padding:12%;box-sizing:border-box;animation:mg-in .4s backwards}
    .mg-lvl:active{transform:translateY(5px);box-shadow:0 4px 0 rgba(31,58,95,.2)}
    .mg-lvl .mg-mini{display:grid;gap:5%;justify-items:center;align-content:center}
    .mg-lvl .mg-mini i{width:100%;aspect-ratio:3/4;border-radius:18%;background:var(--bg);box-shadow:0 2px 0 rgba(31,58,95,.2)}
    .mg-lvl b{position:absolute;top:-10px;right:-10px;width:clamp(28px,4.6vh,42px);height:clamp(28px,4.6vh,42px);
      display:grid;place-items:center;font-size:clamp(26px,4.4vh,40px);line-height:1;pointer-events:none;
      filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
    .mg-lvl b .mg-img{width:100%;height:100%}
    .mg-lvl.next{animation:mg-pulse 1.2s ease-in-out infinite;box-shadow:0 9px 0 #e3b630,0 0 0 6px #ffd84d}
    @keyframes mg-pulse{50%{transform:scale(1.06)}}

    /* Celebration */
    .mg-party{position:absolute;inset:0;z-index:10;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;
      gap:clamp(14px,3vmin,30px);padding:16px;background:radial-gradient(90% 70% at 50% 40%,#fdfbff,#bfe4fb)}
    /* Each matched pair dances on its own face-up card just like on the board */
    .mg-party b{display:inline-flex;align-items:center;justify-content:center;font-size:var(--fs,70px);line-height:1;
      width:1.3em;aspect-ratio:3/4;box-sizing:border-box;border-radius:.2em;background:#fff3c4;border:.06em solid #ffd84d;
      box-shadow:0 .07em 0 rgba(31,58,95,.2);animation:mg-dance-card 1s ease-in-out infinite}
    @keyframes mg-dance-card{50%{transform:translateY(-10%) rotate(6deg) scale(1.04)}}
    .mg-party b .mg-shape{width:.9em;height:.9em;display:block}
    .mg-party b .mg-img{width:1em;height:1em}

    @media (prefers-reduced-motion:reduce){
      .mg-inner{transition:none}
      .mg-card,.mg-lvl,.mg-lvl.next,.mg-theme,.mg-card.matched .mg-front,.mg-card.shaken .mg-inner,.mg-party b,.mg-found span.on{animation:none}
    }
  `);

  let root, alive, timers, level, best, cards, openCards, locked, found, misses, lastPick, onResize, themeId, screen;
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };
  const q = sel => root.querySelector(sel);
  const speak = (keys, done) => Game.say(keys.map(k => T[k] || "").join(" "), done, keys);
  const saveBest = () => { try { localStorage.setItem("lk-memory", String(best)); } catch (e) {} };
  const saveTheme = () => { try { localStorage.setItem("lk-memory-theme", themeId); } catch (e) {} };
  const getTheme = () => THEMES.find(t => t.id === themeId) || THEMES[0];
  // Card face renders as SVG sprite (with emoji fallback) or inline SVG shape; theme icon likewise.
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const preloadTheme = t => {
    if (!t) return;
    preloadUrls([t.iconImg, t.backImg, ...t.items.map(x => x.img)]);
  };
  const imgTag = (src, fb, cls = "") =>
    `<img class="mg-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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
  const themeIcon = t => t.svgIcon ? `<i class="mg-shape mg-theme-svg">${t.svgIcon}</i>` : t.iconImg ? imgTag(t.iconImg, t.icon) : t.icon;
  const backIcon = t => t.backImg ? imgTag(t.backImg, t.backMark, "mg-bm-img") : t.backMark;
  const itemIcon = t => t.svg ? `<i class="mg-shape">${t.svg}</i>` : t.img ? imgTag(t.img, t.emoji) : t.emoji;
  const starBadge = (cls = "") => `<span class="${cls}">${imgTag(UI_ICONS.star.src, UI_ICONS.star.fb)}</span>`;

  // Mini card grid on level buttons: same card count as the level
  const miniCols = n => n <= 4 ? 2 : n <= 6 ? 3 : n <= 16 ? 4 : 5;
  // Max width (%) so the mini grid also fits vertically (3:4 cards, 5% gap)
  const miniWidth = n => {
    const k = miniCols(n), r = Math.ceil(n / k), w = (1 - (k - 1) * .05) / k;
    return Math.min(100, 100 / (r * w * 4 / 3 + (r - 1) * .05)).toFixed(1);
  };

  /* ---------- Choose theme ---------- */
  function showThemes(talk = true) {
    locked = true; cards = []; screen = "theme";
    q(".mg-found").innerHTML = "";
    q(".mg-menu-btn").hidden = true;
    q(".mg-theme-btn").hidden = true;
    const area = q(".mg-area");
    area.className = "mg-area mg-themes";
    area.innerHTML = "";
    THEMES.forEach((t, i) => {
      const b = document.createElement("button");
      b.className = "mg-theme" + (t.id === themeId ? " last" : "");
      b.style.setProperty("--tc", t.color);
      b.style.animationDelay = (i * .05) + "s";
      b.setAttribute("aria-label", t.name);
      b.innerHTML = themeIcon(t) + (t.id === themeId ? starBadge("mg-star") : "");
      bindImgFallback(b);
      b.onclick = () => pickTheme(t);
      area.appendChild(b);
    });
    if (talk) speak(["mem-theme"]);
  }

  function pickTheme(t) {
    if (!alive) return;
    if (t.id !== themeId) lastPick = [];
    themeId = t.id; saveTheme();
    Game.sfx.click();
    showLevels(false);
    speak([t.voice, "mem-choose"]);
  }

  /* ---------- Choose difficulty ---------- */
  function showLevels(talk = true) {
    locked = true; cards = []; screen = "pick";
    q(".mg-found").innerHTML = "";
    q(".mg-menu-btn").hidden = true;
    const themeBtn = q(".mg-theme-btn");
    themeBtn.hidden = false;
    themeBtn.innerHTML = themeIcon(getTheme());
    bindImgFallback(themeBtn);
    themeBtn.style.background = getTheme().color;
    preloadTheme(getTheme());
    const next = Math.min(best + 1, LEVELS.length - 1);
    const area = q(".mg-area");
    area.className = "mg-area mg-pick";
    area.innerHTML = "";
    LEVELS.forEach((t, i) => {
      const b = document.createElement("button");
      const n = t.pairs * 2, col = BACKS[i % BACKS.length];
      b.className = "mg-lvl" + (i === next ? " next" : "");
      b.style.animationDelay = (i * .05) + "s";
      b.setAttribute("aria-label", n + " kort");
      b.innerHTML = `<div class="mg-mini" style="grid-template-columns:repeat(${miniCols(n)},1fr);width:${miniWidth(n)}%;--bg:${col}">${"<i></i>".repeat(n)}</div>`
        + (i <= best ? `<b>${imgTag(UI_ICONS.star.src, UI_ICONS.star.fb)}</b>` : "");
      bindImgFallback(b);
      b.onclick = () => { Game.sfx.click(); startRound(i); };
      area.appendChild(b);
    });
    if (talk) speak(["mem-choose"]);
  }

  /* ---------- Gameplay ---------- */
  function startRound(i, intro = []) {
    if (!alive) return;
    level = i; openCards = []; found = 0; misses = 0; locked = true; screen = "play";
    const t = LEVELS[i];
    const theme = getTheme();
    q(".mg-menu-btn").hidden = false;
    q(".mg-theme-btn").hidden = false;
    // Pick items from the theme, preferring ones not used in the previous round
    const fresh = Game.shuffle(theme.items.filter(x => !lastPick.includes(x)));
    const picked = fresh.concat(Game.shuffle(theme.items.filter(x => lastPick.includes(x)))).slice(0, t.pairs);
    lastPick = picked;
    preloadUrls([theme.backImg, ...picked.map(x => x.img)]);
    const bg = BACKS[Math.random() * BACKS.length | 0];
    q(".mg-found").innerHTML = picked.map(() => "<span></span>").join("");

    const area = q(".mg-area");
    area.className = "mg-area mg-board";
    area.innerHTML = "";
    cards = Game.shuffle(picked.concat(picked).map(item => ({ item })));
    cards.forEach((k, n) => {
      const b = document.createElement("button");
      b.className = "mg-card"; b.style.setProperty("--bg", bg);
      b.style.animationDelay = (n * .03) + "s";
      b.setAttribute("aria-label", "Kort");
      b.innerHTML = `<div class="mg-inner"><div class="mg-side mg-back">${backIcon(theme)}</div><div class="mg-side mg-front">${itemIcon(k.item)}</div></div>`;
      bindImgFallback(b);
      b.onclick = () => flip(k);
      k.el = b;
      area.appendChild(b);
    });
    fitBoard();

    if (t.peek) {
      // Peek: show all cards face-up first, then flip them face-down
      // Flip back only after peek time has elapsed AND voice is quiet so "Find to ens!" doesn't cut it off.
      later(() => cards.forEach(k => k.el.classList.add("open")), 500);
      const deadline = Date.now() + 500 + t.peek + 2500;
      const hide = () => {
        if (Game.isTalking() && Date.now() < deadline) { later(hide, 200); return; }
        cards.forEach(k => k.el.classList.remove("open"));
        Game.tone([660, 520], .08);
        later(() => { locked = false; speak(["mem-find"]); }, 500);
      };
      speak([...intro, theme.peek]);
      later(hide, 500 + t.peek);
    } else {
      speak([...intro, "mem-find"]);
      later(() => { locked = false; }, 400);
    }
  }

  // Find the column count that maximizes card size on screen
  function fitBoard() {
    const area = q(".mg-board");
    if (!area || !cards.length) return;
    const cs = getComputedStyle(area);
    const W = q(".mg").clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const H = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const n = cards.length, g = Math.max(8, Math.min(18, Math.min(W, H) * .022));
    let bestW = 0, bestCols = 1;
    for (let k = 1; k <= n; k++) {
      const r = Math.ceil(n / k);
      if (k * r - n >= Math.min(k, r)) continue; // avoid a completely empty row/column
      const w = Math.min((W - (k - 1) * g) / k, ((H - (r - 1) * g) / r) * .75);
      // Prefer layouts without a half-empty last row
      const penalty = n % k ? .92 : 1;
      if (w * penalty > bestW) { bestW = w * penalty; bestCols = k; }
    }
    const r = Math.ceil(n / bestCols);
    const w = Math.floor(Math.min((W - (bestCols - 1) * g) / bestCols, ((H - (r - 1) * g) / r) * .75, 220));
    area.style.setProperty("--cols", bestCols);
    area.style.setProperty("--w", w + "px");
    area.style.setProperty("--g", g + "px");
  }

  function flip(k) {
    if (!alive || locked || k.matched || openCards.includes(k)) return;
    k.el.classList.add("open");
    Game.tone([520 + openCards.length * 140], .06, "triangle");
    openCards.push(k);
    if (openCards.length < 2) return;

    locked = true;
    const [a, b] = openCards;
    if (a.item === b.item) {
      later(() => {
        a.matched = b.matched = true;
        a.el.classList.add("matched"); b.el.classList.add("matched");
        Game.sfx.right();
        Game.burstAt(a.el, "✨⭐✨"); Game.burstAt(b.el, "✨⭐✨");
        const slot = q(`.mg-found span:nth-child(${found + 1})`);
        if (slot) { slot.innerHTML = itemIcon(a.item); slot.classList.add("on"); bindImgFallback(slot); }
        found++;
        openCards = []; locked = false;
        const keys = getTheme().keys(a.item);
        if (found === LEVELS[level].pairs) {
          // Wait for the voice line (and animal sound) to finish before celebrating; safety timer in case it's interrupted
          locked = true;
          let done = false;
          const celebrate = () => { if (!done) { done = true; won(); } };
          speak(keys, () => later(celebrate, 400));
          later(celebrate, 8000);
        }
        else speak(keys);
      }, 380);
    } else {
      misses++;
      later(() => {
        a.el.classList.add("shaken"); b.el.classList.add("shaken");
        Game.tone([330, 262], .12, "triangle");
        // Only speak on the first couple of misses so it doesn't get repetitive
        if (misses <= 2) speak(["mem-not-match"]);
      }, 650);
      later(() => {
        [a, b].forEach(x => x.el.classList.remove("open", "shaken"));
        openCards = [];
        later(() => { locked = false; }, 250);
      }, 1500);
    }
  }

  function won() {
    if (level > best) { best = level; saveBest(); }
    const p = document.createElement("div");
    p.className = "mg-party";
    p.innerHTML = lastPick.map((d, i) => `<b style="animation-delay:${(i * .1).toFixed(2)}s">${itemIcon(d)}</b>`).join("");
    bindImgFallback(p);
    root.appendChild(p);
    // Find card size (by rows) that best fills the screen: up to 62% height, cards are 1.3em wide and 3:4
    const n = lastPick.length, g = parseFloat(getComputedStyle(p).columnGap) || 12;
    const W = p.clientWidth - 32, H = p.clientHeight * .62;
    let bestEm = 0, bestCols = n, bestPen = 1;
    for (let r = 1; r <= n; r++) {
      const k = Math.ceil(n / r);
      // Give each row 15% extra height so cards can dance without overlapping
      const em = Math.min((W - (k - 1) * g) / k, ((H - (r - 1) * g) / r / 1.15) * .75) / 1.3;
      const pen = n % k && n % k < k / 2 ? .85 : 1; // avoid a single orphan card on the last row
      if (em * pen > bestEm * (bestPen || 1)) { bestEm = em; bestCols = k; bestPen = pen; }
    }
    const fs = Math.floor(Math.min(bestEm, 130));
    p.style.setProperty("--fs", fs + "px");
    p.style.rowGap = Math.round(g + fs * 1.3 * 4 / 3 * .15) + "px";
    p.style.paddingInline = Math.max(16, (p.clientWidth - bestCols * fs * 1.3 - (bestCols - 1) * g) / 2 - 1) + "px";
    Game.sfx.fanfare();
    speak(["mem-all"]);
    const confetti = () => Game.burst(innerWidth * (.2 + Math.random() * .6), innerHeight * (.2 + Math.random() * .5), "🎉⭐🎈✨🎊🌟");
    confetti(); later(confetti, 500); later(confetti, 1000); later(confetti, 1500);
    p.onpointerdown = e => { Game.sfx.pop(); Game.burst(e.clientX, e.clientY, "🎉⭐🎈✨🎊🌟"); };
    later(() => {
      p.remove();
      // Next round gets harder; on the hardest level, play it again
      if (level < LEVELS.length - 1) startRound(level + 1, ["mem-harder"]);
      else startRound(level, ["mem-master"]);
    }, 4200);
  }

  // Deep links for testing (Game.deep):
  //   "theme"                  choose theme
  //   "animals"                choose card count for animals (also vehicles, fruit, shapes)
  //   "animals-3"              play level 3 (1-6) with animals, normal start (with peek on levels 1-4)
  //   "animals-3-open"         level 3 with all cards face-up (to inspect fronts)
  //   "animals-3-almost"       level 3 with all pairs found except one
  //   "party-animals"          celebration after a round (level 3)
  function deepLink(d) {
    if (!d) return false;
    const m = /^(party-)?([a-z]+)(?:-(\d))?(?:-(open|almost))?$/.exec(d);
    if (!m) return false;
    if (m[2] === "theme") { showThemes(); return true; }
    const theme = THEMES.find(t => t.id === m[2]);
    if (!theme) return false;
    themeId = theme.id;
    const idx = Math.max(0, Math.min(LEVELS.length - 1, (parseInt(m[3], 10) || 3) - 1));
    if (!m[1] && !m[3]) { showLevels(); return true; }
    const themeBtn = q(".mg-theme-btn");
    themeBtn.innerHTML = themeIcon(theme); bindImgFallback(themeBtn); themeBtn.style.background = theme.color;
    startRound(idx);
    if (!m[1] && !m[4]) return true; // normal start on the level (with peek on easy levels)
    timers.forEach(clearTimeout); timers = [];
    locked = false;
    if (m[1]) { cards.forEach(k => { k.matched = true; k.el.classList.add("matched"); }); found = LEVELS[idx].pairs; won(); return true; }
    if (m[4] === "open") cards.forEach(k => k.el.classList.add("open"));
    if (m[4] === "almost") {
      const last = cards[0].item;
      cards.filter(k => k.item !== last).forEach(k => { k.matched = true; k.el.classList.add("matched"); });
      q(".mg-found").querySelectorAll("span").forEach((s, i) => {
        const t = lastPick.filter(x => x !== last)[i];
        if (t) { s.innerHTML = itemIcon(t); s.classList.add("on"); bindImgFallback(s); }
      });
      found = LEVELS[idx].pairs - 1;
    }
    return true;
  }

  Game.register({
    id: "memory-game", name: "Vendespil", icon: "🃏", color: "#cfe8ff",
    start(r) {
      Game.preload(Object.keys(T));
      preloadUrls([...THEMES.map(t => t.iconImg), UI_ICONS.star.src, UI_ICONS.speaker.src]);
      root = r; alive = true; timers = []; cards = []; openCards = []; locked = true; lastPick = [];
      best = -1;
      try { const v = parseInt(localStorage.getItem("lk-memory"), 10); if (!isNaN(v)) best = v; } catch (e) {}
      // Remember last theme (animals if nothing valid is saved)
      themeId = "animals";
      try {
        const saved = localStorage.getItem("lk-memory-theme");
        if (THEMES.some(t => t.id === saved)) themeId = saved;
      } catch (e) {}
      root.innerHTML = `<div class="mg">
        <div class="mg-top"><div class="mg-found" aria-label="Fundne par"></div></div>
        <button class="mg-round mg-theme-btn" aria-label="Vælg tema" hidden></button>
        <button class="mg-round mg-menu-btn" aria-label="Vælg antal kort" hidden><span class="mg-icon"><i></i><i></i><i></i><i></i></span></button>
        <button class="mg-round mg-say" aria-label="Sig det igen">${imgTag(UI_ICONS.speaker.src, UI_ICONS.speaker.fb)}</button>
        <div class="mg-area"></div></div>`;
      bindImgFallback(root);
      // While all cards are peeking face-up, 🔊 repeats "Kig godt på ..." instead of "Find to ens!"
      const peeking = () => screen === "play" && cards.length && cards.every(k => !k.matched && k.el.classList.contains("open"));
      q(".mg-say").onclick = () => speak([screen === "theme" ? "mem-theme" : screen === "pick" ? "mem-choose" : peeking() ? getTheme().peek : "mem-find"]);
      q(".mg-menu-btn").onclick = () => { Game.sfx.click(); timers.forEach(clearTimeout); timers = []; root.querySelector(".mg-party")?.remove(); showLevels(); };
      q(".mg-theme-btn").onclick = () => { Game.sfx.click(); timers.forEach(clearTimeout); timers = []; root.querySelector(".mg-party")?.remove(); showThemes(); };
      onResize = () => fitBoard();
      window.addEventListener("resize", onResize);
      if (deepLink(Game.deep)) return;
      showThemes(false);
      speak(["mem-hi", "mem-theme"]);
    },
    stop() {
      alive = false; timers.forEach(clearTimeout);
      window.removeEventListener("resize", onResize);
    }
  });
})();
