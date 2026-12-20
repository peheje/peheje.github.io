// Game: Flower Garden — plant seeds, water, give sunshine, brush leaves, welcome butterflies, and tie bouquets for animals.
// Combines tool-based care (like Vet Clinic), a living garden that remembers everything (like Aquarium), and creative bouquet-tying (like Pottery Wheel).
// No lose state: plants never die, and every bouquet is received with joy!
(function () {
  const SAVE_KEY = "lk-flower-garden";
  const IMG = "images/flower-garden/";
  const PRAISE = ["praise-0", "praise-1", "praise-2", "praise-3", "praise-4"];
  // Spoken Danish facts — distinct Gemini Kore voice (matches fg-*.mp3; keep in sync with audio-tools/build_audio.py)
  const FACTS = {
    ladybug: [
      { key: "fg-fact-ladybug-1", text: "Mariehønen spiser små lus på bladene, så blomsterne kan have det godt." },
      { key: "fg-fact-ladybug-2", text: "En mariehøne kan spise rigtig mange bladlus på én dag!" },
    ],
    bee: [
      { key: "fg-fact-bee-1", text: "Bien drikker nektar og hjælper blomsterne med at lave nye frø." },
      { key: "fg-fact-bee-2", text: "Når bien flyver fra blomst til blomst, tager den lidt gult støv med." },
    ],
    butterfly: [
      { key: "fg-fact-butterfly-1", text: "Sommerfuglen smager på blomsterne med sine små fødder!" },
    ],
    seed: [
      { key: "fg-fact-seed-1", text: "Inde i det lille frø gemmer der sig en hel ny blomst!" },
    ],
    water: [
      { key: "fg-fact-water-1", text: "Blomster drikker vand med deres rødder nede i jorden." },
      { key: "fg-fact-water-2", text: "Vand gør stilken stærk, så blomsten kan stå flot og lige." },
    ],
    sun: [
      { key: "fg-fact-sun-1", text: "Solen giver blomsten energi og hjælper den med at folde sig ud." },
      { key: "fg-fact-sun-2", text: "Blomster elsker solskin — så bliver deres blade grønne og glade!" },
    ],
    rose: [
      { key: "fg-fact-rose-1", text: "Rosen har skarpe torne på stilken, så den kan passe på sig selv." },
      { key: "fg-fact-rose-2", text: "Roser dufter så dejligt, at man bruger dem til parfume." },
    ],
    sunflower: [
      { key: "fg-fact-sunflower-1", text: "Solsikken drejer hovedet, så den hele tiden kigger på solen." },
      { key: "fg-fact-sunflower-2", text: "Inde i midten af solsikken sidder der masser af små frø." },
    ],
    tulip: [
      { key: "fg-fact-tulip-1", text: "Tulipanen vokser op fra et lille løg nede i jorden." },
      { key: "fg-fact-tulip-2", text: "Om natten lukker tulipanen sine blade sammen for at sove." },
    ],
    bluebell: [
      { key: "fg-fact-bluebell-1", text: "Blåklokken ligner en lille klokke og vokser tit i skoven." },
    ],
    daisy: [
      { key: "fg-fact-daisy-1", text: "Margueritten er Danmarks nationalblomst, og den har hvide blade." },
    ],
    rainbow: [
      { key: "fg-fact-rainbow-1", text: "Regnbueblomsten er helt magisk og har alle regnbuens farver!" },
    ],
    birdbath: [
      { key: "fg-fact-birdbath-1", text: "Fuglene elsker at drikke og bade i vandet i fuglebadet." },
    ],
    night: [
      { key: "fg-fact-night-1", text: "Mange blomster lukker sig sammen om natten og hviler sig." },
    ],
  };
  const ALL_FACT_KEYS = Object.values(FACTS).flat().map(f => f.key);
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  const FLOWERS = [
    { id: "sunflower", name: "Solsikke",      color: "#ffd23f", icon: "🌻", req: 0 },
    { id: "tulip",     name: "Tulipan",       color: "#ff8fa3", icon: "🌷", req: 0 },
    { id: "rose",      name: "Rose",          color: "#e85d56", icon: "🌹", req: 0 },
    { id: "bluebell",  name: "Blåklokke",     color: "#7cc8f2", icon: "🪻", req: 0 },
    { id: "daisy",     name: "Marguerit",     color: "#fff6cc", icon: "🌼", req: 0 },
    { id: "rainbow",   name: "Regnbueblomst", color: "#f59ac8", icon: "🌈", req: 2 },
  ];
  const FLOWER_MAP = Object.fromEntries(FLOWERS.map(s => [s.id, s]));

  const CUSTOMERS = [
    { id: "rabbit",   name: "Kaninen",    key: "fg-customer-rabbit",   text: "Hej! Kaninen ønsker sig en fin blomsterbuket!" },
    { id: "hedgehog", name: "Pindsvinet", key: "fg-customer-hedgehog", text: "Hej! Pindsvinet ønsker sig en fin blomsterbuket!" },
    { id: "bear",     name: "Bjørnen",    key: "fg-customer-bear",     text: "Hej! Bjørnen ønsker sig en fin blomsterbuket!" },
  ];

  const RIBBONS = [
    { id: "red",    label: "Rød",     color: "#ff6b6b", border: "#b83b3b" },
    { id: "yellow", label: "Gul",     color: "#ffd23f", border: "#b88a00" },
    { id: "blue",   label: "Blå",     color: "#6ec1f2", border: "#2b78a8" },
    { id: "pink",   label: "Lyserød", color: "#ff9ec7", border: "#b84e7d" },
    { id: "purple", label: "Lilla",   color: "#b89cf2", border: "#6b4fa8" },
  ];

  const ICONS = {
    seed: { src: `${IMG}seedling.svg`, fb: "🌱" },
    water: { src: "images/car-wash/water.svg", fb: "💧" },
    sun: { src: "images/caterpillar/sun.svg", fb: "☀️" },
    brush: { src: "images/find-animal/ladybug.svg", fb: "🐞" },
    bouquet: { src: `${IMG}bouquet.svg`, fb: "💐" },
    moon: { src: "images/caterpillar/crescent-moon.svg", fb: "🌙" },
    gift: { src: "images/snowman/wrapped-gift.svg", fb: "🎁" },
    sparkles: { src: "images/ice-cream-shop/sparkles.svg", fb: "✨" },
    lock: { src: `${IMG}lock.svg`, fb: "🔒" },
  };
  const TOOLS = [
    { id: "seed",    icon: ICONS.seed, name: "Plant frø" },
    { id: "water",   icon: ICONS.water, name: "Vandkande" },
    { id: "sun",     icon: ICONS.sun, name: "Solskin" },
    { id: "brush",   icon: ICONS.brush, name: "Børst blade" },
    { id: "bouquet", icon: ICONS.bouquet, name: "Pluk buket" },
  ];

  Game.css("css-flower-garden", `
    .fg{position:absolute;inset:0;overflow:hidden;display:flex;flex-direction:column;
      background:#a7dc7c;font-family:var(--display,system-ui);user-select:none;-webkit-user-select:none}
    .fg-bg-day,.fg-bg-night{position:absolute;inset:0;background-size:cover;background-position:center 46%;pointer-events:none;transition:opacity .9s ease}
    .fg-bg-day{background-image:url("${IMG}bg-day.webp");opacity:1}
    .fg-bg-night{background-image:url("${IMG}bg-night.webp");opacity:0}
    .fg.night .fg-bg-night{opacity:1}
    .fg-img{display:block;width:1em;height:1em;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}

    /* Gentle twinkling stars at night on top of the night background */
    .fg-sky{position:absolute;inset:0 0 42% 0;pointer-events:none;overflow:hidden}
    .fg-stars{position:absolute;inset:0;opacity:0;transition:opacity .9s}
    .fg.night .fg-stars{opacity:.85}
    .fg-star-dot{position:absolute;width:4px;height:4px;border-radius:50%;background:#fff8cc;box-shadow:0 0 8px #fff5aa;animation:fg-twinkle 2.8s ease-in-out infinite}

    /* Top bar: bouquet counter + day/night button */
    .fg-top{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      z-index:16;display:flex;align-items:center;gap:10px}
    .fg-counter{padding:8px 16px;border-radius:40px;background:rgba(255,252,242,.88);box-shadow:0 4px 0 rgba(61,43,61,.2);
      font:800 clamp(20px,3.4vh,30px)/1.1 var(--display,system-ui);color:#6e4326;display:flex;align-items:center;gap:6px}
    .fg-counter.pop{animation:fg-pop .5s ease-out}
    .fg-night-btn{width:clamp(54px,7.6vh,68px);aspect-ratio:1;border-radius:50%;background:rgba(255,252,242,.88);
      box-shadow:0 4px 0 rgba(61,43,61,.2);font-size:clamp(26px,4vh,34px);line-height:1;padding:0;
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif;
      display:flex;align-items:center;justify-content:center}
    .fg-night-btn:active{transform:translateY(3px)}

    /* Background: decorations and visiting animal */
    .fg-scene{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end}

    /* Garden decor (unlocked after 1, 2, 3 bouquets) — anchored on grass behind bench with shadow, day/night light, and tap reaction */
    .fg-decor{position:absolute;pointer-events:auto;cursor:pointer;bottom:34%;z-index:3;
      transform-origin:bottom center;transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .5s}
    .fg-decor::before{content:"";position:absolute;left:12%;right:12%;bottom:-4px;height:14px;border-radius:50%;
      background:radial-gradient(ellipse,rgba(35,55,25,.42) 0%,rgba(35,55,25,0) 72%);z-index:-1;pointer-events:none}
    .fg-decor img{display:block;height:clamp(92px,17vh,160px);width:auto;
      filter:drop-shadow(0 3px 4px rgba(45,30,45,.18));transition:filter .8s ease}
    .fg.night .fg-decor img{filter:brightness(.72) contrast(1.06) saturate(.88) drop-shadow(0 3px 6px rgba(10,15,35,.45))}
    .fg.night .fg-decor.lantern img{filter:brightness(.88) saturate(1.1) drop-shadow(0 0 12px rgba(255,220,110,.55))}
    .fg-decor[hidden]{display:none}
    .fg-decor:active{transform:scale(.95)}
    .fg-decor.hop img{animation:fg-hop .42s ease-in-out 2}
    .fg-decor.wiggle img{animation:fg-wiggle .5s ease-in-out}
    .fg-decor.mushroom-house{left:max(22px,4.5vw)}
    /* Warm window glow inside mushroom house at night */
    .fg-decor.mushroom-house::after{content:"";position:absolute;left:50%;bottom:24%;width:42%;height:34%;transform:translateX(-50%);
      border-radius:50%;background:radial-gradient(circle,rgba(255,230,120,.82) 0%,rgba(255,195,80,.35) 45%,rgba(255,195,80,0) 74%);
      opacity:0;transition:opacity .8s ease;pointer-events:none;mix-blend-mode:screen}
    .fg.night .fg-decor.mushroom-house::after{opacity:1}
    .fg-decor.birdbath{right:max(22px,4.5vw)}
    .fg-decor.lantern{left:20%;bottom:35%}
    .fg-decor.lantern::after{content:"";position:absolute;left:50%;top:28%;width:110px;height:110px;transform:translate(-50%,-50%);
      border-radius:50%;background:radial-gradient(circle,rgba(255,238,145,.88) 0%,rgba(255,210,85,.35) 45%,rgba(255,210,85,0) 72%);
      opacity:.18;transition:opacity .7s ease,transform .5s ease;pointer-events:none}
    .fg.night .fg-decor.lantern::after,.fg-decor.lantern.lit::after{opacity:1;transform:translate(-50%,-50%) scale(1.38)}

    /* Visiting animal at the garden gate */
    .fg-customer{position:absolute;left:50%;bottom:35%;transform:translateX(-50%);z-index:4;
      display:flex;align-items:flex-end;gap:10px;cursor:pointer;transition:transform .45s cubic-bezier(.34,1.56,.64,1),opacity .4s}
    .fg-customer::before{content:"";position:absolute;left:10px;bottom:-4px;width:clamp(80px,13vh,120px);height:14px;border-radius:50%;
      background:radial-gradient(ellipse,rgba(35,55,25,.38) 0%,rgba(35,55,25,0) 72%);z-index:-1;pointer-events:none}
    .fg.night .fg-customer-img{filter:brightness(.82) saturate(.92) drop-shadow(0 4px 6px rgba(10,15,35,.4))}
    .fg-customer.hidden{opacity:0;transform:translateX(-50%) translateY(30px) scale(.85);pointer-events:none}
    .fg-customer-img{height:clamp(108px,19vh,175px);width:auto;display:block;filter:drop-shadow(0 6px 8px rgba(45,30,45,.22));
      animation:fg-nod 3.2s ease-in-out infinite}
    .fg-customer.happy .fg-customer-img{animation:fg-hop .45s ease-in-out 4}
    .fg-wish{position:relative;margin-bottom:clamp(42px,8vh,74px);padding:8px 12px;border-radius:26px;
      background:rgba(255,253,246,.96);border:3px solid #4a354a;box-shadow:0 5px 0 rgba(61,43,61,.2);
      display:flex;align-items:center;gap:6px;min-height:54px}
    .fg-wish::before{content:"";position:absolute;left:-10px;bottom:14px;width:14px;height:14px;border-radius:50%;
      background:#fffdf6;border:3px solid #4a354a}
    .fg-wish-slot{width:clamp(40px,6.2vh,54px);height:clamp(40px,6.2vh,54px);border-radius:50%;
      background:#fff5db;border:2px dashed #d4b27a;display:flex;align-items:center;justify-content:center;position:relative}
    .fg-wish-slot.has{background:#dff7d4;border:2px solid #59a84f}
    .fg-wish-slot img{width:82%;height:82%;object-fit:contain;display:block}
    .fg-wish-slot.has::after{content:"✓";position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;
      background:#59a84f;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center}

    /* Flying butterflies, bees, and ladybugs */
    .fg-critter-layer{position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden}
    .fg-critter{position:absolute;width:clamp(48px,7.5vh,70px);height:clamp(48px,7.5vh,70px);
      pointer-events:auto;cursor:pointer;transition:transform .25s ease-out;will-change:transform}
    .fg-critter img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 4px 4px rgba(45,30,45,.2));
      animation:fg-flap .55s ease-in-out infinite alternate}
    .fg-critter.spin img{animation:fg-spin .65s ease-out}

    /* Flower bench and 6 pots */
    .fg-bench-wrap{position:relative;z-index:6;padding:0 max(12px,env(safe-area-inset-left,0px)) 8px max(12px,env(safe-area-inset-right,0px))}
    .fg-bench{max-width:1120px;margin:0 auto;display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(8px,1.4vw,18px);
      padding:10px 14px 12px;border-radius:28px 28px 18px 18px;
      background:linear-gradient(180deg,#d8a878 0%,#c48e5d 52%,#a77346 100%);
      box-shadow:0 8px 0 #7f5330,0 12px 24px rgba(45,30,45,.22);border:3px solid #6b4325}
    .fg-pot{touch-action:none;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;
      height:clamp(145px,24vh,215px);cursor:pointer;touch-action:manipulation;border-radius:20px;padding:4px;
      transition:transform .16s ease-out}
    .fg-pot:active{transform:scale(.95)}
    .fg-pot.pickable::before{content:"";position:absolute;inset:4px;border-radius:20px;
      box-shadow:0 0 0 4px #ffd23f,0 0 18px rgba(255,210,63,.7);animation:fg-pulse 1.4s ease-in-out infinite;pointer-events:none}
    .fg-plant-wrap{position:relative;width:100%;flex:1;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;margin-bottom:-24px;z-index:2}
    .fg-plant{max-height:clamp(95px,16.5vh,148px);max-width:96%;width:auto;object-fit:contain;display:block;
      transform-origin:bottom center;filter:drop-shadow(0 4px 5px rgba(45,30,45,.22));animation:fg-sway 3.4s ease-in-out infinite}
    .fg-plant.grow{animation:fg-grow .55s cubic-bezier(.34,1.56,.64,1)}
    .fg-plant.sprout{max-height:clamp(44px,7.5vh,68px)}
    .fg-plant.bud{max-height:clamp(74px,12.5vh,112px)}
    .fg-pot-back,.fg-pot-front{width:clamp(84px,11.5vw,124px);height:auto;max-height:clamp(60px,9.2vh,84px);
      object-fit:contain;display:block;pointer-events:none;transform-origin:bottom center}
    .fg-pot-back{position:relative;z-index:1;filter:drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    /* Front rim of pot sits in front of stem (z-index 3) so the stem always sits neatly inside the soil */
    .fg-pot-front{position:absolute;bottom:4px;left:50%;z-index:3;clip-path:inset(21% 0 0 0)}
    /* Subtle handcrafted variation across the 6 pots (hue, scale, mirroring) */
    .fg-pot[data-idx="0"] .fg-pot-back{transform:scale(1.03) rotate(-.8deg)}
    .fg-pot[data-idx="0"] .fg-pot-front{transform:translateX(-50%) scale(1.03) rotate(-.8deg)}
    .fg-pot[data-idx="1"] .fg-pot-back{transform:scaleX(-1) scale(.96) rotate(.9deg);filter:hue-rotate(8deg) brightness(1.05) saturate(.94) drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    .fg-pot[data-idx="1"] .fg-pot-front{transform:translateX(-50%) scaleX(-1) scale(.96) rotate(.9deg);filter:hue-rotate(8deg) brightness(1.05) saturate(.94)}
    .fg-pot[data-idx="2"] .fg-pot-back{transform:scale(1.01) rotate(.5deg);filter:hue-rotate(-7deg) brightness(.95) saturate(1.08) drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    .fg-pot[data-idx="2"] .fg-pot-front{transform:translateX(-50%) scale(1.01) rotate(.5deg);filter:hue-rotate(-7deg) brightness(.95) saturate(1.08)}
    .fg-pot[data-idx="3"] .fg-pot-back{transform:scaleX(-1) scale(1.04) rotate(-.6deg);filter:hue-rotate(4deg) brightness(.98) saturate(1.04) drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    .fg-pot[data-idx="3"] .fg-pot-front{transform:translateX(-50%) scaleX(-1) scale(1.04) rotate(-.6deg);filter:hue-rotate(4deg) brightness(.98) saturate(1.04)}
    .fg-pot[data-idx="4"] .fg-pot-back{transform:scale(.95) rotate(1.1deg);filter:hue-rotate(-5deg) brightness(1.06) saturate(.9) drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    .fg-pot[data-idx="4"] .fg-pot-front{transform:translateX(-50%) scale(.95) rotate(1.1deg);filter:hue-rotate(-5deg) brightness(1.06) saturate(.9)}
    .fg-pot[data-idx="5"] .fg-pot-back{transform:scaleX(-1) scale(1.02) rotate(-.7deg);filter:hue-rotate(10deg) brightness(.94) saturate(1.05) drop-shadow(0 5px 5px rgba(45,30,45,.25))}
    .fg-pot[data-idx="5"] .fg-pot-front{transform:translateX(-50%) scaleX(-1) scale(1.02) rotate(-.7deg);filter:hue-rotate(10deg) brightness(.94) saturate(1.05)}

    /* Need bubble above pot + dust specks */
    .fg-need{position:absolute;top:2px;right:4px;z-index:4;width:clamp(38px,5.6vh,48px);height:clamp(38px,5.6vh,48px);
      border-radius:50%;background:#fffdf6;border:3px solid #4a354a;box-shadow:0 3px 0 rgba(61,43,61,.22);padding:0;
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif;line-height:1;
      display:flex;align-items:center;justify-content:center;font-size:clamp(20px,3.2vh,26px);
      animation:fg-float 1.8s ease-in-out infinite;pointer-events:none}
    .fg-need[hidden]{display:none}
    .fg-dust{position:absolute;inset:12% 16% 32% 16%;pointer-events:none;z-index:3}
    .fg-dust span{position:absolute;width:10px;height:10px;border-radius:50%;background:#a89078;border:2px solid #5a4638;
      animation:fg-float 1.2s ease-in-out infinite}

    /* Water drops / sun rays when using tools */
    .fg-fx{position:fixed;pointer-events:none;z-index:25;font-size:30px;animation:fg-fall .75s ease-out forwards}

    /* Seed tray (opens when seed tool is selected) */
    .fg-seed-tray{position:relative;z-index:11;display:flex;justify-content:center;gap:10px;padding:6px 12px 2px;flex-wrap:wrap}
    .fg-seed-tray[hidden]{display:none}
    .fg-seed-btn{width:clamp(60px,8.5vh,76px);height:clamp(60px,8.5vh,76px);border-radius:20px;box-sizing:border-box;
      background:#fffdf6;border:3px solid #4a354a;box-shadow:0 4px 0 rgba(61,43,61,.22);
      display:flex;align-items:center;justify-content:center;padding:5px;position:relative;transition:transform .14s}
    .fg-seed-btn > img{width:100%;height:100%;object-fit:contain;display:block}
    .fg-lock{display:none;position:absolute;right:2px;bottom:2px;width:24px;height:24px;align-items:center;justify-content:center;
      font-size:20px;line-height:1;pointer-events:none}
    .fg-lock .fg-img{width:20px;height:20px}
    .fg-seed-btn.selected{background:#fff2b3;box-shadow:0 0 0 4px #ffd23f,0 4px 0 rgba(61,43,61,.22);transform:translateY(-5px) scale(1.06)}
    .fg-seed-btn.locked{opacity:.38;filter:grayscale(1);pointer-events:none}
    .fg-seed-btn.locked .fg-lock{display:flex}

    /* Bottom toolbar */
    .fg-dock{position:relative;z-index:12;display:flex;justify-content:center;align-items:center;gap:clamp(10px,2vw,20px);
      padding:8px max(12px,env(safe-area-inset-left,0px)) calc(12px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-right,0px));
      background:linear-gradient(180deg,rgba(255,250,238,0),rgba(255,250,238,.85) 35%)}
    .fg.night .fg-dock{background:linear-gradient(180deg,rgba(30,42,90,0),rgba(30,42,90,.75) 35%)}
    .fg-tool{width:clamp(66px,10vh,86px);height:clamp(66px,10vh,86px);border-radius:50%;padding:0;box-sizing:border-box;
      background:#fffdf6;border:3px solid #4a354a;box-shadow:0 5px 0 rgba(61,43,61,.25);
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif;
      display:flex;align-items:center;justify-content:center;font-size:clamp(32px,5vh,44px);line-height:1;
      position:relative;transition:transform .15s,background .2s}
    .fg-tool:active{transform:translateY(3px)}
    .fg-tool.selected{background:#fff0a8;transform:translateY(-8px) scale(1.09);box-shadow:0 0 0 4px #ffd23f,0 8px 0 rgba(61,43,61,.25)}
    .fg-tool.ready{animation:fg-pulse 1.4s ease-in-out infinite}
    .fg-tool-badge{position:absolute;top:-5px;right:-5px;min-width:26px;height:26px;padding:0 5px;border-radius:999px;
      background:#ff6b6b;color:#fff;font:800 15px/26px var(--display,system-ui);text-align:center;box-shadow:0 2px 0 rgba(61,43,61,.3)}
    .fg-tool-badge[hidden]{display:none}

    /* Bouquet workshop overlay (hand-painted wrapping, colored ribbons, and happy recipient) */
    .fg-bouquet-layer{position:absolute;inset:0;z-index:18;background:rgba(45,35,60,.45);backdrop-filter:blur(5px);
      display:flex;align-items:center;justify-content:center;padding:16px}
    .fg-bouquet-layer[hidden]{display:none}
    .fg-bouquet-card{width:min(500px,92vw);border-radius:38px;
      background:radial-gradient(circle at 50% 18%,#fffef8 0%,#fff7e2 68%,#f9ebd0 100%);
      border:4px solid #4a354a;box-shadow:0 12px 0 rgba(61,43,61,.28),0 20px 40px rgba(35,20,45,.25);
      padding:22px 20px 24px;display:flex;flex-direction:column;align-items:center;gap:16px;position:relative}
    .fg-bouquet-top{display:flex;align-items:flex-end;justify-content:center;gap:12px;width:100%}
    .fg-bouquet-recipient{height:clamp(108px,18vh,152px);width:auto;object-fit:contain;display:block;
      filter:drop-shadow(0 5px 6px rgba(45,30,45,.2));animation:fg-nod 2.6s ease-in-out infinite}
    .fg-bouquet-view{position:relative;width:220px;height:220px;display:flex;align-items:flex-end;justify-content:center}
    .fg-bouquet-flower{position:absolute;bottom:76px;height:142px;width:auto;object-fit:contain;transform-origin:bottom center;
      filter:drop-shadow(0 4px 5px rgba(45,30,45,.2));z-index:2}
    .fg-bouquet-paper-img{position:relative;z-index:3;height:132px;width:auto;object-fit:contain;display:block;
      filter:drop-shadow(0 6px 6px rgba(45,30,45,.22))}
    .fg-bouquet-ribbon-img{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);z-index:4;
      width:98px;height:auto;object-fit:contain;display:block;
      filter:drop-shadow(0 3px 4px rgba(45,30,45,.25));transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
    .fg-ribbon-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
    .fg-ribbon-btn{width:64px;height:64px;border-radius:50%;padding:7px;box-sizing:border-box;
      background:#fffdf6;border:3px solid #4a354a;box-shadow:0 4px 0 rgba(61,43,61,.22);
      display:flex;align-items:center;justify-content:center;transition:transform .14s}
    .fg-ribbon-btn img{width:100%;height:100%;object-fit:contain;display:block}
    .fg-ribbon-btn.selected{background:#fff1ad;transform:scale(1.14);box-shadow:0 0 0 4px #ffd23f,0 4px 0 rgba(61,43,61,.22)}
    .fg-give-btn{width:84px;height:84px;padding:0;border-radius:50%;background:#7ed957;border:4px solid #3d6b2b;
      box-shadow:0 6px 0 #3d6b2b;font-size:44px;line-height:1;
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif;
      display:flex;align-items:center;justify-content:center;animation:fg-pulse 1.3s ease-in-out infinite}
    .fg-give-btn:active{transform:translateY(4px);box-shadow:0 2px 0 #3d6b2b}

    /* Phone (narrow screen): 3x2 pots, compact buttons without horizontal scroll */
    @media (max-width:680px){
      .fg-bench{grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 10px 10px}
      .fg-pot{height:clamp(108px,16.5vh,140px)}
      .fg-plant{max-height:clamp(68px,11vh,94px)}
      .fg-plant.sprout{max-height:38px}
      .fg-plant.bud{max-height:60px}
      .fg-pot-back,.fg-pot-front{width:76px;max-height:54px}
      .fg-plant-wrap{margin-bottom:-17px}
      .fg-decor{bottom:47%}
      .fg-decor img{height:clamp(60px,10.5vh,86px)}
      .fg-decor.mushroom-house{left:4px}
      .fg-decor.lantern{left:20%;bottom:48%}
      .fg-decor.birdbath{right:4px}
      .fg-customer{bottom:48%}
      .fg-customer-img{height:clamp(80px,13vh,112px)}
      .fg-wish{margin-bottom:32px;padding:6px 9px}
      .fg-wish-slot{width:34px;height:34px}
      .fg-tool{width:60px;height:60px;font-size:30px}
      .fg-seed-tray{gap:6px;padding:4px 8px 2px}
      .fg-seed-btn{width:50px;height:50px;border-radius:16px}
    }

    @keyframes fg-sway{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}
    @keyframes fg-grow{0%{transform:scale(.25)}65%{transform:scale(1.16)}100%{transform:scale(1)}}
    @keyframes fg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    @keyframes fg-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
    @keyframes fg-pop{40%{transform:scale(1.28)}}
    @keyframes fg-nod{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-5px) rotate(1.5deg)}}
    @keyframes fg-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-18px)}}
    @keyframes fg-wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg) scale(1.06)}75%{transform:rotate(8deg) scale(1.06)}}
    @keyframes fg-flap{0%{transform:scaleY(1) rotate(-4deg)}100%{transform:scaleY(.86) rotate(4deg)}}
    @keyframes fg-spin{0%{transform:rotate(0) scale(1)}50%{transform:rotate(180deg) scale(1.25)}100%{transform:rotate(360deg) scale(1)}}
    @keyframes fg-twinkle{0%,100%{opacity:.45;transform:scale(.9)}50%{opacity:1;transform:scale(1.15)}}
    @keyframes fg-fall{0%{opacity:1;transform:translate(-50%,-50%) scale(.8)}100%{opacity:0;transform:translate(-50%,36px) scale(1.25)}}
    @media (prefers-reduced-motion:reduce){
      .fg-star-dot,.fg-customer-img,.fg-plant,.fg-need,.fg-critter img,.fg-tool.ready,.fg-pot.pickable::before,.fg-give-btn{animation:none}
    }
  `);

  let root, alive, timers, raf;
  let state, selectedTool, selectedSeed, selectedRibbon, basket, customer, critters = [], spoken = {}, lastFactAt = 0;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const $ = s => root && root.querySelector(s);
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="fg-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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

  function defaultState() {
    return {
      pots: [
        { type: "sunflower", stage: 3, need: null },
        { type: "tulip",     stage: 2, need: "sun" },
        { type: "rose",      stage: 1, need: "water" },
        { type: null,        stage: 0, need: "seed" },
        { type: null,        stage: 0, need: "seed" },
        { type: null,        stage: 0, need: "seed" },
      ],
      bouquets: 0,
      night: false,
    };
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (raw && Array.isArray(raw.pots) && raw.pots.length === 6) {
        return {
          pots: raw.pots,
          bouquets: raw.bouquets || 0,
          night: !!raw.night,
          seenFacts: Array.isArray(raw.seenFacts) ? raw.seenFacts : [],
        };
      }
    } catch (e) {}
    return defaultState();
  }

  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // Play the next unseen Danish fact for a topic (rotates once all facts for that topic have been heard)
  function sayFact(topic, force = false) {
    const list = FACTS[topic];
    if (!list || !list.length || Game.isTalking()) return false;
    const now = Date.now();
    if (!force && now - lastFactAt < 5000) return false;
    if (!Array.isArray(state.seenFacts)) state.seenFacts = [];
    let item = list.find(f => !state.seenFacts.includes(f.key));
    if (!item) {
      const keys = new Set(list.map(f => f.key));
      state.seenFacts = state.seenFacts.filter(k => !keys.has(k));
      item = list[0];
    }
    state.seenFacts.push(item.key);
    lastFactAt = now;
    saveState();
    Game.say(item.text, null, item.key);
    return true;
  }

  /* ---------- Gentle garden sounds (Web Audio) ---------- */
  function gardenSound(type) {
    try {
      const ac = Game.audio(), now = ac.currentTime;
      if (type === "water") {
        // Gentle trickle of water drops
        for (let i = 0; i < 6; i++) {
          const o = ac.createOscillator(), g = ac.createGain(), t0 = now + i * .055;
          o.type = "sine"; o.frequency.setValueAtTime(520 + i * 70 + Math.random() * 60, t0);
          o.frequency.exponentialRampToValueAtTime(980 + i * 90, t0 + .08);
          g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.09, t0 + .015);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + .09);
          o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .1);
        }
      } else if (type === "sun") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          const o = ac.createOscillator(), g = ac.createGain(), t0 = now + i * .065;
          o.type = "triangle"; o.frequency.value = f;
          g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.11, t0 + .02);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + .42);
          o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .45);
        });
      } else if (type === "brush") {
        for (let i = 0; i < 4; i++) {
          const o = ac.createOscillator(), g = ac.createGain(), t0 = now + i * .07;
          o.type = "sine"; o.frequency.setValueAtTime(700 + (i % 2) * 260, t0);
          g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.08, t0 + .01);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + .07);
          o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .08);
        }
      } else if (type === "plant") {
        Game.tone([330, 440, 523.25], .08, "sine");
      } else if (type === "pick") {
        Game.tone([587.33, 880], .07, "sine");
      } else if (type === "critter") {
        Game.tone([880, 1174.66, 1318.5], .06, "sine");
      } else if (type === "bird") {
        // Sweet double bird chirp
        for (const t0 of [now, now + .15]) {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = "sine"; o.frequency.setValueAtTime(1450, t0);
          o.frequency.exponentialRampToValueAtTime(2200, t0 + .06);
          o.frequency.exponentialRampToValueAtTime(1750, t0 + .12);
          g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.11, t0 + .015);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + .13);
          o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .14);
        }
      } else if (type === "mushroom") {
        Game.tone([659.25, 880, 1046.5, 1318.5], .07, "triangle");
      } else if (type === "lantern") {
        Game.tone([523.25, 783.99, 1046.5], .08, "sine");
      }
    } catch (e) {}
  }

  function showEffect(el, icon) {
    if (!el || reducedMotion()) return;
    const b = el.getBoundingClientRect();
    for (let i = 0; i < 4; i++) {
      const d = document.createElement("div");
      d.className = "fg-fx";
      setIcon(d, icon);
      d.style.left = (b.left + b.width * (.25 + Math.random() * .5)) + "px";
      d.style.top = (b.top + b.height * (.15 + Math.random() * .25)) + "px";
      d.style.animationDelay = (i * .08) + "s";
      document.body.appendChild(d);
      later(() => d.remove(), 900);
    }
  }

  /* ---------- Visiting animal with bouquet wish ---------- */
  function nextCustomer(quiet) {
    const available = FLOWERS.filter(s => state.bouquets >= s.req);
    const k = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    // Pick 2 flowers for the wish (preferably at least one already growing in the garden)
    const inGarden = state.pots.filter(p => p.type).map(p => p.type);
    const wishes = [];
    for (let i = 0; i < 2; i++) {
      const pool = i === 0 && inGarden.length ? inGarden : available.map(s => s.id);
      wishes.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    customer = { ...k, wishes };
    basket = [];
    renderCustomer();
    renderDock();
    renderPots();
    if (!quiet && !Game.isTalking()) {
      later(() => !Game.isTalking() && Game.say(k.text, null, k.key), 500);
    }
  }

  function renderCustomer() {
    const el = $(".fg-customer");
    if (!el) return;
    if (!customer) { el.classList.add("hidden"); return; }
    el.classList.remove("hidden", "happy");
    const img = el.querySelector(".fg-customer-img");
    img.src = `${IMG}${customer.id}.webp`;
    img.alt = customer.name;
    const wishEl = el.querySelector(".fg-wish");
    // Check which wished flowers are already in the basket
    const basketCopy = [...basket];
    wishEl.innerHTML = customer.wishes.map(id => {
      const idx = basketCopy.indexOf(id);
      const has = idx !== -1;
      if (has) basketCopy.splice(idx, 1);
      return `<div class="fg-wish-slot${has ? " has" : ""}"><img src="${IMG}${id}.webp" alt=""></div>`;
    }).join("");
  }

  /* ---------- Flying butterflies, bees, and ladybugs ---------- */
  function updateCritters() {
    const layer = $(".fg-critter-layer");
    if (!layer) return;
    const bloomCount = state.pots.filter(p => p.stage === 3).length;
    const target = Math.min(4, Math.max(1, Math.ceil(bloomCount * .75)));
    const kinds = ["butterfly", "bee", "ladybug", "butterfly"];
    while (critters.length < target) {
      const id = kinds[critters.length % kinds.length];
      const el = document.createElement("div");
      el.className = "fg-critter";
      el.innerHTML = `<img src="${IMG}${id}.webp" alt="" draggable="false">`;
      const k = {
        el, id,
        x: 15 + Math.random() * 70, y: 18 + Math.random() * 34,
        tx: 20 + Math.random() * 60, ty: 20 + Math.random() * 34,
        time: Math.random() * 6, flip: 1, restUntil: 0,
      };
      el.addEventListener("click", e => {
        e.stopPropagation();
        gardenSound("critter");
        el.classList.remove("spin"); void el.offsetWidth; el.classList.add("spin");
        if (!reducedMotion()) Game.burstAt(el, "✨🌸✨");
        sayFact(id, true);
        k.restUntil = 0;
        k.tx = 12 + Math.random() * 76; k.ty = 14 + Math.random() * 38;
      });
      layer.appendChild(el);
      critters.push(k);
    }
  }

  let lastCritter = 0;
  function critterLoop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(critterLoop);
    const dt = Math.min(.05, (now - (lastCritter || now)) / 1000);
    lastCritter = now;
    if (reducedMotion()) return;
    const t = now / 1000;
    for (const k of critters) {
      if (t >= k.restUntil) {
        const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy);
        if (d < 2.2) {
          // Rest calmly for 3–6.5 seconds before drifting on
          k.restUntil = t + 3 + Math.random() * 3.5;
          k.tx = 12 + Math.random() * 76;
          k.ty = 16 + Math.random() * 36;
        } else {
          const speed = k.id === "bee" ? 5.2 : 3.6; // % of screen per second (calm, refresh-rate independent)
          k.x += (dx / d) * speed * dt;
          k.y += (dy / d) * speed * dt;
          if (Math.abs(dx) > 1) k.flip = dx > 0 ? 1 : -1;
        }
      }
      const resting = t < k.restUntil;
      const bob = Math.sin(t * (resting ? 1.5 : 2.6) + k.time) * (resting ? 2.5 : 5);
      k.el.style.left = k.x + "%";
      k.el.style.top = k.y + "%";
      k.el.style.transform = `translate(-50%, calc(-50% + ${bob.toFixed(1)}px)) scaleX(${k.flip})`;
    }
  }

  /* ---------- Render pots, decor, seed tray, and dock ---------- */
  function renderDecor() {
    const b = state.bouquets;
    const mh = $(".fg-decor.mushroom-house"), bb = $(".fg-decor.birdbath"), ln = $(".fg-decor.lantern");
    if (mh) mh.hidden = b < 1;
    if (bb) bb.hidden = b < 2;
    if (ln) ln.hidden = b < 3;
    const cEl = $(".fg-counter b");
    if (cEl) cEl.textContent = b;
  }

  function renderSeedTray() {
    const tray = $(".fg-seed-tray");
    if (!tray) return;
    tray.hidden = selectedTool !== "seed";
    if (!tray.children.length) {
      tray.innerHTML = FLOWERS.map(s => `<button class="fg-seed-btn" data-type="${s.id}" aria-label="${s.name}">
        <img src="${IMG}${s.id}.webp" alt="${s.name}" draggable="false">
        <span class="fg-lock" aria-hidden="true">${imgTag(ICONS.lock.src, ICONS.lock.fb)}</span>
      </button>`).join("");
      bindImgFallback(tray);
      tray.querySelectorAll(".fg-seed-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          Game.sfx.click();
          selectedSeed = btn.dataset.type;
          renderSeedTray();
        });
      });
    }
    tray.querySelectorAll(".fg-seed-btn").forEach(btn => {
      const s = FLOWER_MAP[btn.dataset.type];
      const locked = state.bouquets < s.req;
      btn.classList.toggle("locked", locked);
      btn.classList.toggle("selected", selectedSeed === s.id && !locked);
    });
  }

  function renderDock() {
    const dock = $(".fg-dock");
    if (!dock) return;
    const hasFlower = state.pots.some(p => p.stage === 3);
    if (!dock.children.length) {
      dock.innerHTML = TOOLS.map(v =>
        `<button class="fg-tool" data-tool="${v.id}" aria-label="${v.name}">${imgTag(v.icon.src, v.icon.fb)}<span class="fg-tool-badge" hidden></span></button>`
      ).join("");
      bindImgFallback(dock);
      dock.querySelectorAll(".fg-tool").forEach(btn => {
        btn.addEventListener("click", () => {
          Game.sfx.click();
          const id = btn.dataset.tool;
          if (id === "bouquet" && basket.length >= 2) { openBouquetWorkshop(); return; }
          selectedTool = id;
          renderDock(); renderSeedTray(); renderPots();
          if (id === "bouquet" && !spoken.pick && state.pots.some(p => p.stage === 3) && !Game.isTalking()) {
            spoken.pick = true; Game.say("Pluk blomsterne til buketten!", null, "fg-pick");
          }
        });
      });
    }
    dock.querySelectorAll(".fg-tool").forEach(btn => {
      const id = btn.dataset.tool, sel = selectedTool === id;
      btn.classList.toggle("selected", sel);
      btn.classList.toggle("ready", id === "bouquet" && hasFlower && !sel && basket.length < 2);
      const badge = btn.querySelector(".fg-tool-badge");
      if (badge) {
        const show = id === "bouquet" && basket.length > 0;
        badge.hidden = !show;
        if (show) badge.textContent = String(basket.length);
      }
    });
  }

  function needIcon(b) {
    return ICONS[b] || null;
  }

  function updatePot(el, p, grew) {
    el.classList.toggle("pickable", selectedTool === "bouquet" && p.stage === 3);
    const nEl = el.querySelector(".fg-need"), nIcon = needIcon(p.need);
    const iconKey = nIcon ? nIcon.src : "";
    if (nEl.dataset.icon !== iconKey) {
      nEl.dataset.icon = iconKey;
      if (nIcon) setIcon(nEl, nIcon); else nEl.textContent = "";
    }
    nEl.hidden = !nIcon;
    const dustEl = el.querySelector(".fg-dust");
    dustEl.hidden = p.need !== "brush";
    // Only replace the plant image when species or growth stage changes so sway animation doesn't reset
    const key = `${p.stage}:${p.type || ""}`;
    const wrap = el.querySelector(".fg-plant-wrap");
    if (wrap.dataset.key !== key || grew) {
      wrap.dataset.key = key;
      if (p.stage === 1) wrap.innerHTML = `<img class="fg-plant sprout${grew ? " grow" : ""}" src="${IMG}sprout.webp" alt="" draggable="false">`;
      else if (p.stage === 2) wrap.innerHTML = `<img class="fg-plant bud${grew ? " grow" : ""}" src="${IMG}bud.webp" alt="" draggable="false">`;
      else if (p.stage === 3 && p.type) wrap.innerHTML = `<img class="fg-plant${grew ? " grow" : ""}" src="${IMG}${p.type}.webp" alt="" draggable="false">`;
      else wrap.innerHTML = "";
    }
  }

  function renderPots(grewIdx = -1) {
    const bench = $(".fg-bench");
    if (!bench) return;
    if (!bench.children.length) {
      bench.innerHTML = state.pots.map((_, idx) => `<div class="fg-pot" data-idx="${idx}" role="button" tabindex="0" aria-label="Potte ${idx + 1}">
        <div class="fg-need" hidden></div>
        <div class="fg-dust" hidden><span style="left:18%;top:28%"></span><span style="right:20%;top:18%;animation-delay:.3s"></span><span style="left:45%;top:52%;animation-delay:.6s"></span></div>
        <div class="fg-plant-wrap"></div>
        <img class="fg-pot-back" src="${IMG}pot.webp" alt="" draggable="false">
        <img class="fg-pot-front" src="${IMG}pot.webp" alt="" draggable="false">
      </div>`).join("");
      bench.querySelectorAll(".fg-pot").forEach(el => {
        el.addEventListener("click", () => tapPot(Number(el.dataset.idx), el));
      });
    }
    bench.querySelectorAll(".fg-pot").forEach((el, idx) => {
      updatePot(el, state.pots[idx], grewIdx === idx);
    });
  }

  /* ---------- Flower pot interaction ---------- */
  function tapPot(idx, el) {
    const p = state.pots[idx];
    if (!p) return;

    if (selectedTool === "seed") {
      if (p.stage === 0) {
        p.type = selectedSeed;
        p.stage = 1;
        p.need = "water";
        saveState();
        gardenSound("plant");
        showEffect(el, ICONS.seed);
        renderPots(idx); renderDock();
        if (!spoken.plant && !Game.isTalking()) {
          spoken.plant = true; Game.say("Flot! Giv nu frøet lidt vand.", null, "fg-plant");
        } else {
          sayFact("seed");
        }
      } else {
        // Already planted: happy little pop (and species fact when blooming)
        Game.sfx.pop();
        if (!reducedMotion()) Game.burstAt(el, "✨");
        if (p.stage === 3 && p.type) sayFact(p.type, true);
      }
      return;
    }

    if (selectedTool === "water") {
      gardenSound("water");
      showEffect(el, ICONS.water);
      if (p.stage === 1 && p.need === "water") {
        p.stage = 2;
        // About 1 in 3 buds gets dusty leaves to brush off, otherwise straight to sunshine
        p.need = Math.random() < .38 ? "brush" : "sun";
        saveState();
        renderPots(idx); renderDock();
        if (!spoken.water && !Game.isTalking()) {
          spoken.water = true; Game.say("Dejligt! Nu vokser din blomst.", null, "fg-water");
        } else {
          sayFact("water");
        }
      } else if (p.stage === 3) {
        if (!reducedMotion()) Game.burstAt(el, "💧✨");
        if (p.type) sayFact(p.type, true);
      }
      return;
    }

    if (selectedTool === "brush") {
      gardenSound("brush");
      showEffect(el, ICONS.sparkles);
      if (p.need === "brush") {
        p.need = "sun";
        saveState();
        renderPots(idx);
        if (!spoken.brush && !Game.isTalking()) {
          spoken.brush = true; Game.say("Sådan! Nu er bladene fine og rene igen.", null, "fg-brush");
        } else {
          sayFact("ladybug");
        }
      } else if (p.stage === 3 && p.type) {
        sayFact(p.type, true);
      }
      return;
    }

    if (selectedTool === "sun") {
      gardenSound("sun");
      showEffect(el, ICONS.sun);
      if (p.stage === 2 && p.need === "sun") {
        p.stage = 3;
        p.need = null;
        saveState();
        renderPots(idx); renderDock(); updateCritters();
        if (!reducedMotion()) Game.burstAt(el, "✨🌸⭐✨");
        if (!spoken.sun && !Game.isTalking()) {
          spoken.sun = true; Game.say("Åh, hvor solen varmer! Se, nu springer den ud!", null, "fg-sun");
        } else if (!spoken.butterfly && state.pots.filter(x => x.stage === 3).length >= 2 && !Game.isTalking()) {
          spoken.butterfly = true; Game.say("Se! En sommerfugl kommer på besøg i din have!", null, "fg-butterfly");
        } else if (!sayFact("sun") && !Game.isTalking()) {
          Game.say("Wow! Hvor er din blomst blevet smuk!", null, "fg-flower");
        }
      } else if (p.stage === 3) {
        if (!reducedMotion()) Game.burstAt(el, "☀️✨");
        if (p.type) sayFact(p.type, true);
      }
      return;
    }

    if (selectedTool === "bouquet") {
      if (p.stage === 3 && p.type) pickPot(idx, el);
      else Game.sfx.pop();
    }
  }

  // Pick a blooming flower and add it to the bouquet (used by tap, drag, and tapping the animal)
  function pickPot(idx, el) {
    const p = state.pots[idx];
    if (!p || p.stage !== 3 || !p.type) return false;
    gardenSound("pick");
    basket.push(p.type);
    if (!reducedMotion()) Game.burstAt(el, FLOWER_MAP[p.type].icon + "✨");
    // After picking, the pot is empty so the child can plant a new seed
    p.type = null;
    p.stage = 0;
    p.need = "seed";
    saveState();
    renderPots(idx); renderCustomer(); renderDock();
    if (basket.length >= 2) later(() => openBouquetWorkshop(), 350);
    return true;
  }

  // Tap the animal: pick a ready flower for it (preferring one it wished for). Returns false if none ready.
  function pickForCustomer() {
    if (!customer || basket.length >= 2) return false;
    const ready = state.pots.map((p, i) => ({ p, i })).filter(x => x.p.stage === 3 && x.p.type);
    if (!ready.length) return false;
    const cur = [...basket];
    const wishes = [...customer.wishes];
    cur.forEach(id => { const j = wishes.indexOf(id); if (j >= 0) wishes.splice(j, 1); });
    const pick = ready.find(x => wishes.includes(x.p.type)) || ready[0];
    const potEl = root.querySelectorAll(".fg-pot")[pick.i];
    return pickPot(pick.i, potEl);
  }

  // Drag a blooming flower up to the animal
  let drag = null;
  function dragDown(e) {
    const potEl = e.target.closest && e.target.closest(".fg-pot");
    if (!potEl || !customer) return;
    const idx = Number(potEl.dataset.idx), p = state.pots[idx];
    if (!p || p.stage !== 3 || !p.type) return;
    drag = { idx, potEl, id: e.pointerId, x0: e.clientX, y0: e.clientY, ghost: null };
  }
  function dragMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 14) return;
      const g = document.createElement("img");
      g.src = `${IMG}${state.pots[drag.idx].type}.webp`;
      g.draggable = false;
      g.style.cssText = "position:fixed;z-index:30;pointer-events:none;height:clamp(90px,16vh,140px);transform:translate(-50%,-70%) scale(1.1);filter:drop-shadow(0 8px 8px rgba(45,30,45,.3))";
      document.body.appendChild(g);
      drag.ghost = g;
      const k = $(".fg-customer"); if (k) k.style.filter = "drop-shadow(0 0 14px #ffd23f)";
    }
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
    e.preventDefault();
  }
  function dragUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const t = drag; drag = null;
    const k = $(".fg-customer"); if (k) k.style.filter = "";
    if (!t.ghost) return;
    t.ghost.remove();
    const r = k && k.getBoundingClientRect();
    const onAnimal = r && e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20;
    if (onAnimal) pickPot(t.idx, t.potEl);
    else Game.sfx.pop();
    // Prevent the release from also firing a click on the pot
    const stop = ev => { ev.stopPropagation(); };
    window.addEventListener("click", stop, { capture: true, once: true });
    later(() => window.removeEventListener("click", stop, true), 50);
  }
  function dragCleanup() {
    window.removeEventListener("pointerdown", dragDown);
    window.removeEventListener("pointermove", dragMove);
    window.removeEventListener("pointerup", dragUp);
    window.removeEventListener("pointercancel", dragUp);
    if (drag && drag.ghost) drag.ghost.remove();
    drag = null;
  }

  /* ---------- Bouquet workshop: pick ribbon and give bouquet to animal ---------- */
  function openBouquetWorkshop() {
    const layer = $(".fg-bouquet-layer");
    if (!layer) return;
    if (!basket.length) basket = ["sunflower", "tulip"];
    layer.hidden = false;
    renderBouquetCard();
    if (!Game.isTalking()) Game.say("Vælg en flot sløjfe til din buket!", null, "fg-ribbon");
  }

  function renderBouquetCard() {
    const view = $(".fg-bouquet-view");
    const row = $(".fg-ribbon-row");
    const rec = $(".fg-bouquet-recipient");
    if (!view || !row) return;
    if (rec && customer) { rec.src = `${IMG}${customer.id}.webp`; rec.alt = customer.name; }
    const angles = basket.length === 2 ? [-16, 16] : [-24, 0, 24];
    const flowersHtml = basket.map((id, i) => {
      const ang = angles[i] || 0;
      return `<img class="fg-bouquet-flower" src="${IMG}${id}.webp" alt="" style="transform:rotate(${ang}deg)">`;
    }).join("");
    view.innerHTML = `${flowersHtml}
      <img class="fg-bouquet-paper-img" src="${IMG}bouquet-paper.webp" alt="" draggable="false">
      <img class="fg-bouquet-ribbon-img" src="${IMG}ribbon-${selectedRibbon}.webp" alt="" draggable="false">`;
    row.innerHTML = RIBBONS.map(s =>
      `<button class="fg-ribbon-btn${s.id === selectedRibbon ? " selected" : ""}" data-s="${s.id}" aria-label="${s.label}"><img src="${IMG}ribbon-${s.id}.webp" alt="" draggable="false"></button>`
    ).join("");
    row.querySelectorAll(".fg-ribbon-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        Game.sfx.click();
        selectedRibbon = btn.dataset.s;
        renderBouquetCard();
      });
    });
  }

  function giveBouquet() {
    const layer = $(".fg-bouquet-layer");
    if (layer) layer.hidden = true;
    const before = state.bouquets;
    state.bouquets++;
    basket = [];
    saveState();
    renderDecor(); renderDock(); renderSeedTray();
    const kEl = $(".fg-customer"), cEl = $(".fg-counter");
    if (kEl) {
      kEl.classList.add("happy");
      if (!reducedMotion()) {
        Game.burstAt(kEl, "💐🌸⭐🎉✨");
        later(() => Game.burstAt(kEl, "💖✨🌷🌻✨"), 300);
      }
    }
    if (cEl) { cEl.classList.remove("pop"); void cEl.offsetWidth; cEl.classList.add("pop"); }
    Game.sfx.fanfare();
    const newDecor = (before < 1 && state.bouquets >= 1) || (before < 2 && state.bouquets >= 2) ||
      (before < 3 && state.bouquets >= 3);
    Game.say("Tusind tak! Hvor er det en dejlig buket!", () => {
      if (newDecor) {
        later(() => Game.say("Se! Du har fået ny pynt til din have!", null, "fg-new-decor"), 250);
      }
    }, "fg-thanks");
    selectedTool = "sun";
    renderDock(); renderPots();
    later(() => nextCustomer(true), 3200);
  }

  function toggleDayNight() {
    state.night = !state.night;
    saveState();
    root.classList.toggle("night", state.night);
    const b = $(".fg-night-btn");
    if (b) setIcon(b, state.night ? ICONS.sun : ICONS.moon);
    Game.sfx.click();
    if (!Game.isTalking()) {
      if (state.night && spoken.night) {
        sayFact("night", true);
      } else {
        if (state.night) spoken.night = true;
        Game.say(state.night ? "Godnat, lille have. Nu lyser lygten!" : "Godmorgen, lille have!", null, state.night ? "fg-night" : "fg-day");
      }
    }
  }

  Game.register({
    id: "flower-garden", name: "Haven", icon: "🌷", color: "#d9f2cc",
    start(rt) {
      alive = true; timers = []; critters = []; spoken = {};
      state = loadState();
      selectedTool = "seed"; selectedSeed = "sunflower"; selectedRibbon = "pink"; basket = [];

      // Deep test links (#flower-garden/full or #flower-garden/bouquet)
      if (Game.deep === "full" || Game.deep === "bouquet") {
        state = {
          pots: FLOWERS.map(s => ({ type: s.id, stage: 3, need: null })),
          bouquets: 4,
          night: false,
        };
      }

      preloadUrls(Object.values(ICONS).map(icon => icon.src));
      Game.preload([
        "fg-hi", "fg-plant", "fg-water", "fg-sun", "fg-brush", "fg-flower", "fg-butterfly",
        "fg-customer-rabbit", "fg-customer-hedgehog", "fg-customer-bear", "fg-pick", "fg-ribbon",
        "fg-thanks", "fg-new-decor", "fg-night", "fg-day", ...PRAISE,
        ...ALL_FACT_KEYS,
      ]);

      const starHtml = Array.from({ length: 18 }, (_, i) =>
        `<span class="fg-star-dot" style="left:${(i * 19 + 7) % 94}%;top:${(i * 23 + 5) % 52}%;animation-delay:${(i * .35).toFixed(2)}s"></span>`
      ).join("");
      const nightIcon = state.night ? ICONS.sun : ICONS.moon;

      rt.innerHTML = `<div class="fg${state.night ? " night" : ""}">
        <div class="fg-bg-day"></div>
        <div class="fg-bg-night"></div>
        <div class="fg-sky">
          <div class="fg-stars">${starHtml}</div>
        </div>
        <div class="fg-top">
          <div class="fg-counter" aria-label="Buketter">${imgTag(ICONS.bouquet.src, ICONS.bouquet.fb)} <b>${state.bouquets}</b></div>
          <button class="fg-night-btn" aria-label="Dag og nat">${imgTag(nightIcon.src, nightIcon.fb)}</button>
        </div>
        <div class="fg-scene">
          <div class="fg-decor mushroom-house" hidden><img src="${IMG}mushroom-house.webp" alt="" draggable="false"></div>
          <div class="fg-decor birdbath" hidden><img src="${IMG}birdbath.webp" alt="" draggable="false"></div>
          <div class="fg-decor lantern" hidden><img src="${IMG}lantern.webp" alt="" draggable="false"></div>
          <div class="fg-customer hidden" role="button" tabindex="0" aria-label="Besøgende dyr">
            <img class="fg-customer-img" src="${IMG}rabbit.webp" alt="" draggable="false">
            <div class="fg-wish"></div>
          </div>
          <div class="fg-critter-layer"></div>
          <div class="fg-bench-wrap"><div class="fg-bench"></div></div>
        </div>
        <div class="fg-seed-tray"></div>
        <div class="fg-dock"></div>
        <div class="fg-bouquet-layer" hidden>
          <div class="fg-bouquet-card">
            <div class="fg-bouquet-top">
              <img class="fg-bouquet-recipient" src="${IMG}rabbit.webp" alt="" draggable="false">
              <div class="fg-bouquet-view"></div>
            </div>
            <div class="fg-ribbon-row"></div>
            <button class="fg-give-btn" aria-label="Giv buket">${imgTag(ICONS.gift.src, ICONS.gift.fb)}</button>
          </div>
        </div>
      </div>`;

      root = rt.querySelector(".fg");
      bindImgFallback(root);
      $(".fg-night-btn").addEventListener("click", toggleDayNight);
      $(".fg-give-btn").addEventListener("click", giveBouquet);
      // Interactive garden props: birdbath, mushroom house, and lantern react with sound, motion, and sparkles
      const mhEl = $(".fg-decor.mushroom-house"), bbEl = $(".fg-decor.birdbath"), lnEl = $(".fg-decor.lantern");
      if (mhEl) mhEl.addEventListener("click", e => {
        e.stopPropagation(); gardenSound("mushroom");
        mhEl.classList.remove("wiggle"); void mhEl.offsetWidth; mhEl.classList.add("wiggle");
        if (!reducedMotion()) Game.burstAt(mhEl, "✨🍄⭐✨");
      });
      if (bbEl) bbEl.addEventListener("click", e => {
        e.stopPropagation(); gardenSound("bird");
        bbEl.classList.remove("hop"); void bbEl.offsetWidth; bbEl.classList.add("hop");
        if (!reducedMotion()) Game.burstAt(bbEl, "💧🐦✨💧");
        sayFact("birdbath", true);
      });
      if (lnEl) lnEl.addEventListener("click", e => {
        e.stopPropagation(); gardenSound("lantern");
        lnEl.classList.toggle("lit");
        lnEl.classList.remove("wiggle"); void lnEl.offsetWidth; lnEl.classList.add("wiggle");
        if (!reducedMotion()) Game.burstAt(lnEl, "✨💛⭐✨");
      });
      $(".fg-customer").addEventListener("click", () => {
        if (!customer) return;
        if (pickForCustomer()) return;
        Game.sfx.click();
        selectedTool = "bouquet";
        renderDock(); renderSeedTray(); renderPots();
        Game.say(customer.text, null, customer.key);
      });

      window.addEventListener("pointerdown", dragDown);
      window.addEventListener("pointermove", dragMove, { passive: false });
      window.addEventListener("pointerup", dragUp);
      window.addEventListener("pointercancel", dragUp);
      renderDecor();
      renderPots();
      updateCritters();
      nextCustomer(true);

      // Pick starting tool and greeting based on what the garden actually needs right now
      const hasEmpty = state.pots.some(p => p.stage === 0);
      const hasFlower = state.pots.some(p => p.stage === 3);
      const hasWater = state.pots.some(p => p.need === "water");
      const hasSun = state.pots.some(p => p.need === "sun");
      const hasBrush = state.pots.some(p => p.need === "brush");
      if (!hasEmpty) {
        selectedTool = hasFlower ? "bouquet" : hasWater ? "water" : hasBrush ? "brush" : hasSun ? "sun" : "seed";
      }
      renderSeedTray();
      renderDock();
      renderPots();

      if (Game.deep === "bouquet") {
        basket = ["sunflower", "tulip", "rainbow"];
        openBouquetWorkshop();
      } else if (!Game.deep) {
        later(() => {
          if (hasEmpty) Game.say("Velkommen til din blomsterhave! Plant et frø i en potte.", null, "fg-hi");
          else if (hasFlower && customer) Game.say(customer.text, null, customer.key);
          else if (hasFlower) Game.say("Pluk blomsterne til buketten!", null, "fg-pick");
          else if (hasWater) Game.say("Flot! Giv nu frøet lidt vand.", null, "fg-plant");
          else if (hasSun) Game.say("Dejligt! Nu vokser din blomst.", null, "fg-water");
        }, 500);
      }

      raf = requestAnimationFrame(critterLoop);
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      dragCleanup();
      critters = [];
    }
  });
})();
