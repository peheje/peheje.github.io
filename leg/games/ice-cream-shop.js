// Game: Ice Cream Shop — three scenes in lineless Sago Mini style:
// Scene 1 (Counter): choose a cone, cup, or ice-cream bowl, and scoop up to 3 scoops from 8 tubs.
// Scene 2 (Decorating workshop): 4 interactive topping stations (fluff, chocolate dip, sprinkles, sauce) + 4 toppers.
// Scene 3 (Patio): drag the ice cream to the cat, dog, rabbit, or penguin so they lick it down scoop by scoop!
//   Triggers silly SVG reactions + 6 secret combos (lk-ice-cream-shop). No lose state.
(function () {
  const IMG_DIR = "images/ice-cream-shop/";
  const SODA_DIR = "images/soda-maker/";
  const SAVE_KEY = "lk-ice-cream-shop";
  const COMBO_IDS = ["classic", "steam", "soursweet", "sleepbounce", "bubblebounce", "rainbow"];

  const BASES = [
    { id: "cone", label: "Vaffel",  key: "ice-base-cone" },
    { id: "cup",  label: "Bæger",   key: "ice-base-cup" },
    { id: "bowl", label: "Is-skål", key: "ice-base-bowl" }
  ];

  const FLAVORS = [
    { id: "strawberry", label: "Jordbær",    nameKey: "ice-name-strawberry", ico: "🍓", color: "#ff7aa2", pose: "happy",  colFx: "ic-col-pink",     motFx: "ic-mot-happy",  key: "ice-react-strawberry", say: "Mmm! Dejlig sød jordbær-is!",                      tag: "Mmm, SØD! 🍓",      sfx: "sweet" },
    { id: "chocolate",  label: "Chokolade",  nameKey: "ice-name-chocolate",  ico: "🍫", color: "#8e5634", pose: "happy",  colFx: "ic-col-choco",    motFx: "ic-mot-sugar",  key: "ice-react-chocolate",  say: "Wiiii! Chokolade-fart over feltet!",               tag: "CHOKO-FART! 🍫⚡",   sfx: "sugar" },
    { id: "vanilla",    label: "Vanilje",    nameKey: "ice-name-vanilla",    ico: "🌟", color: "#fff0b9", pose: "sleepy", colFx: "ic-col-sleepy",   motFx: "ic-mot-sleepy", key: "ice-react-vanilla",    say: "Gaaab... så dejlig blød vanilje!",                 tag: "Blød drøm... 💤",   sfx: "sleepy" },
    { id: "blueberry",  label: "Blåbær",     nameKey: "ice-name-blueberry",  ico: "❄️", color: "#70a8f6", pose: "sour",   colFx: "ic-col-cold",     motFx: "ic-mot-cold",   key: "ice-react-blueberry",  say: "Brrrr! Hjernefrys! Blåbær-isen er iskold!",        tag: "HJERNEFRYS! ❄️",    sfx: "cold" },
    { id: "lemon",      label: "Citron",     nameKey: "ice-name-lemon",      ico: "🍋", color: "#ffe24a", pose: "sour",   colFx: "ic-col-sour",     motFx: "ic-mot-sour",   key: "ice-react-lemon",      say: "Uuuuh! Citronen er helt vildt sur!",               tag: "Uuuuh, SUR! 🍋",    sfx: "sour" },
    { id: "bubblegum",  label: "Tyggegummi", nameKey: "ice-name-bubblegum",  ico: "🫧", color: "#ff8ad0", pose: "drink",  motFx: "ic-mot-float",    key: "ice-react-bubblegum",  say: "Hihi! Jeg svæver med kæmpe bobler!",               tag: "BOBLE-SVÆV! 🫧",    sfx: "bubbles" },
    { id: "licorice",   label: "Lakrids",    nameKey: "ice-name-licorice",   ico: "🖤", color: "#424452", pose: "happy",  colFx: "ic-col-licorice", motFx: "ic-mot-yoyo",   key: "ice-react-licorice",   say: "Hovsa! Lakrids får mig til at hoppe og strække!",  tag: "BOING-LAKRIDS! 🖤", sfx: "yoyo" },
    { id: "chili",      label: "Chili",      nameKey: "ice-name-chili",      ico: "🌶️", color: "#ff6238", pose: "sour",   colFx: "ic-col-spicy",    motFx: "ic-mot-spicy",  key: "ice-react-chili",      say: "Puha! Chili-isen er helt vildt varm!",             tag: "PUHA, VARM! 🌶️",    sfx: "spicy" }
  ];

  const STATIONS = [
    { id: "fluff",     label: "Guf",       ico: "🍥", tag: "Fluffy pink guf! 🍥" },
    { id: "dip",       label: "Choko-dyp", ico: "🍫", tag: "Knasende choko-dyp! 🍫" },
    { id: "sprinkles", label: "Krymmel",   ico: "✨", tag: "Regnbue-krymmel! ✨" },
    { id: "sauce",     label: "Is-sovs",   ico: "🍓", tag: "Lækker is-sovs! 🍓" }
  ];

  const TOPPERS = [
    { id: "marshmallow", label: "Flødebolle", key: "ice-top-marshmallow" },
    { id: "cherry",      label: "Kirsebær",   key: "ice-top-cherry" },
    { id: "wafer-roll",  label: "Vaffelrør",  key: "ice-top-wafer-roll" },
    { id: "umbrella",    label: "Paraply",    key: "ice-top-umbrella" }
  ];

  const GUEST_PAIRS = [
    ["cat", "rabbit"],
    ["dog", "penguin"],
    ["cat", "dog"],
    ["rabbit", "penguin"]
  ];

  const PET_INFO = {
    cat:     { name: "Kat",     dir: SODA_DIR, tag: "Miav! 🐱",    key: "ice-cat-hungry",     say: "Miav! Jeg elsker is! Lav en lækker is til mig!", tone: [620, 780, 680] },
    dog:     { name: "Hund",    dir: SODA_DIR, tag: "Vov! 🐶",     key: "ice-dog-hungry",     say: "Vov! Må jeg smage en stor is?",                 tone: [280, 340, 260] },
    rabbit:  { name: "Kanin",   dir: IMG_DIR,  tag: "Hop-hop! 🐰", key: "ice-rabbit-hungry",  say: "Hop-hop! Jeg vil så gerne have en is!",        tone: [520, 660, 780] },
    penguin: { name: "Pingvin", dir: IMG_DIR,  tag: "Pip-pip! 🐧", key: "ice-penguin-hungry", say: "Pip-pip! Kold is er min livret!",               tone: [720, 880, 760] }
  };

  const EMOJI_SVG = {
    "🍦": "images/car-wash/icecream.svg",
    "⭐": "images/memory-game/star.svg",
    "🍓": "images/memory-game/strawberry.svg",
    "🍋": "images/memory-game/lemon.svg",
    "🫧": "images/car-wash/bubbles.svg",
    "💤": "images/caterpillar/zzz.svg",
    "🐱": "images/find-animal/cat.svg",
    "🐶": "images/find-animal/dog.svg",
    "🐰": "images/find-animal/rabbit.svg",
    "🐧": "images/find-animal/penguin.svg",
    "🔔": `${IMG_DIR}bell.svg`,
    "🧻": `${IMG_DIR}roll-of-paper.svg`,
    "🗑️": `${IMG_DIR}wastebasket.svg`,
    "🍫": `${IMG_DIR}chocolate-bar.svg`,
    "⚡": `${IMG_DIR}zap.svg`,
    "🌟": `${IMG_DIR}glowing-star.svg`,
    "❄️": `${IMG_DIR}snowflake.svg`,
    "🖤": `${IMG_DIR}black-heart.svg`,
    "🌶️": `${IMG_DIR}hot-pepper.svg`,
    "🍥": `${IMG_DIR}fish-cake.svg`,
    "✨": `${IMG_DIR}sparkles.svg`,
    "💖": `${IMG_DIR}sparkling-heart.svg`,
    "☁️": `${IMG_DIR}cloud.svg`,
    "💨": `${IMG_DIR}dash.svg`,
    "🌈": `${IMG_DIR}rainbow.svg`
  };

  const ALL_KEYS = [
    "ice-hi", "ice-decorate", "ice-terrace", "ice-new-friends", "ice-napkin", "ice-all-combos",
    "ice-combo-classic", "ice-combo-steam", "ice-combo-soursweet", "ice-combo-sleepbounce", "ice-combo-bubblebounce", "ice-combo-rainbow",
    ...BASES.map(b => b.key),
    ...FLAVORS.map(f => f.nameKey),
    ...FLAVORS.map(f => f.key),
    ...TOPPERS.map(t => t.key),
    ...Object.values(PET_INFO).map(p => p.key)
  ];

  Game.css("css-ice-cream-shop", `
    .ic-root {
      position: fixed; inset: 0; overflow: hidden;
      color: #4a2e1b; font-family: var(--display, system-ui, sans-serif);
      user-select: none; -webkit-user-select: none;
      background: #fff6f2;
    }

    /* Top bar: top-left corner is clear for 🏠 */
    .ic-top {
      position: absolute; top: 0; left: 0; right: 0; z-index: 25;
      display: flex; align-items: center; justify-content: flex-end; gap: 8px;
      padding: max(12px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 4px 86px;
      pointer-events: none;
    }
    .ic-stars {
      pointer-events: auto;
      display: flex; align-items: center; gap: 4px;
      background: rgba(255,255,255,0.9); border-radius: 999px;
      padding: 8px 13px; box-shadow: 0 4px 12px rgba(74,46,27,0.12);
      font-size: 19px; line-height: 1;
    }
    .ic-star { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; flex: none; opacity: 0.24; transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s; }
    .ic-star.on { opacity: 1; transform: scale(1.14); }
    .ic-svg {
      display: inline-block; width: 1.15em; height: 1.15em; vertical-align: -0.2em; flex: none;
      object-fit: contain; pointer-events: none; user-select: none; -webkit-user-drag: none;
    }
    .ic-star .ic-svg { display: block; width: 100%; height: 100%; vertical-align: 0; }
    .ic-pill .ic-svg { width: 1.25em; height: 1.25em; vertical-align: 0; flex-shrink: 0; }
    .ic-rinse .ic-svg { width: 1.1em; height: 1.1em; vertical-align: 0; }
    .ic-new-ice .ic-svg { width: 1.3em; height: 1.3em; vertical-align: 0; flex-shrink: 0; }
    .ic-riser .ic-svg { display: block; width: 1.1em; height: 1.1em; vertical-align: 0; }

    .ic-pill {
      pointer-events: auto; border: none; border-radius: 999px;
      background: rgba(255,255,255,0.94); color: #4a2e1b;
      min-width: 56px; min-height: 50px; padding: 0 15px;
      font-family: inherit; font-weight: 800; font-size: 16px;
      display: flex; align-items: center; gap: 6px; cursor: pointer;
      box-shadow: 0 4px 12px rgba(74,46,27,0.14);
      transition: transform 0.12s;
      touch-action: manipulation;
    }
    .ic-pill:active { transform: scale(0.93); }
    .ic-pill[hidden] { display: none; }

    /* ==================== 3 SCENES ==================== */
    .ic-view {
      position: absolute; inset: 0;
      visibility: visible;
      transition: opacity 0.32s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s;
    }
    .ic-view.out-left, .ic-view.out-right {
      opacity: 0; pointer-events: none; visibility: hidden;
      transform: scale(0.985);
      transition: opacity 0.32s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.32s;
    }

    /* ---------- SCENE 1: COUNTER (8 TUBS ON THE SHELF) ---------- */
    .ic-shop, .ic-decor {
      background: url("${IMG_DIR}bg-counter.webp") center bottom / cover no-repeat;
      display: flex; flex-direction: column; justify-content: flex-end;
    }

    .ic-shelves {
      position: absolute; left: 0; right: 0; bottom: var(--ic-shelf-bottom, 58.6%); z-index: 6;
      display: flex; flex-direction: column; align-items: center;
      pointer-events: none;
    }
    .ic-shelf {
      position: relative; pointer-events: auto;
      display: grid; grid-template-columns: repeat(8, minmax(0, 1fr));
      align-items: end; justify-items: center;
      gap: clamp(4px, 0.9vw, 12px);
      width: var(--ic-shelf-width, min(880px, 76vw));
      padding: 0 8px;
    }
    .ic-tub {
      position: relative; z-index: 2;
      background: none; border: none; padding: 0; cursor: pointer;
      width: 100%; min-height: 60px;
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px;
      transform-origin: center bottom;
      transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
      touch-action: manipulation;
    }
    .ic-tub:hover { transform: translateY(-6px) scale(1.06); }
    .ic-tub:active { transform: scale(0.92); }
    .ic-label {
      background: rgba(255, 250, 244, 0.94);
      color: #5c3a21;
      border: 1.5px solid rgba(210, 150, 120, 0.45);
      border-radius: 9px;
      padding: 3px 7px;
      font-size: clamp(10px, 1.0vw, 13px);
      font-weight: 800; line-height: 1.15;
      white-space: nowrap;
      box-shadow: 0 3px 7px rgba(90, 52, 22, 0.14);
      pointer-events: none;
    }
    .ic-tub img {
      width: 100%; max-height: clamp(68px, 11vh, 112px);
      object-fit: contain; object-position: center bottom;
      pointer-events: none;
      filter: drop-shadow(0 5px 7px rgba(90, 52, 22, 0.2));
    }

    /* Flying ice cream scoop from tub to cone */
    .ic-fly-scoop {
      position: absolute; z-index: 18;
      width: 68px; height: 60px; pointer-events: none;
      transition: left 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), top 0.4s cubic-bezier(0.25, 1.35, 0.5, 1), transform 0.4s ease;
    }
    .ic-fly-scoop img {
      width: 100%; height: 100%; object-fit: contain;
      filter: drop-shadow(0 8px 14px rgba(74,46,27,0.22));
    }

    /* Counter zone at the bottom */
    .ic-counter {
      position: relative; z-index: 10;
      display: flex; align-items: flex-end; justify-content: center;
      gap: clamp(14px, 4vw, 52px);
      padding: 0 16px max(22px, calc(env(safe-area-inset-bottom) + 14px));
      min-height: 225px;
    }

    .ic-bases {
      display: flex; align-items: center; gap: 10px;
      margin-bottom: 14px;
    }
    .ic-base-btn, .ic-rinse {
      border: 3px solid rgba(255,255,255,0.95); border-radius: 20px;
      width: 68px; height: 68px; padding: 6px;
      background: rgba(255,255,255,0.92);
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 6px 14px rgba(74,46,27,0.14);
      transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), background 0.2s, border-color 0.2s, opacity 0.2s;
      touch-action: manipulation;
    }
    .ic-base-btn img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
    .ic-base-btn:active, .ic-rinse:active { transform: scale(0.91); }
    .ic-base-btn.on {
      background: #fff3b0; border-color: #f4a261;
      transform: scale(1.08) translateY(-3px);
    }
    .ic-rinse {
      background: #ffe8e6; border-color: #ffb8b0;
      font-family: var(--emoji); font-size: 28px; line-height: 1; padding: 0;
    }
    .ic-rinse.hide { opacity: 0; pointer-events: none; transform: scale(0.75); }

    /* Layered ice cream preview container */
    .ic-preview-cone {
      position: relative; width: clamp(136px, 18vw, 174px); height: clamp(206px, 28vw, 268px);
      display: flex; align-items: flex-end; justify-content: center;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
      transform-origin: center bottom;
    }
    .ic-preview-cone.bump { transform: scale(1.11, 0.91); }
    .ic-preview-cone.tall { animation: ic-tall-sway 2.8s ease-in-out infinite; }
    @keyframes ic-tall-sway {
      0%, 100% { transform: rotate(-1.5deg); }
      50%      { transform: rotate(1.5deg); }
    }

    .ic-stack {
      position: relative; aspect-ratio: 140 / 216;
      width: auto; max-width: 100%; height: 100%; margin: 0 auto;
      filter: drop-shadow(0 10px 14px rgba(74,46,27,0.18));
    }
    .ic-stack.rainbow-glow::before {
      content: ""; position: absolute; left: 50%; bottom: 26%; width: 112%; height: 68%;
      transform: translateX(-50%); border-radius: 50%;
      background: radial-gradient(circle, rgba(255,140,210,0.34) 0%, rgba(120,225,255,0.22) 55%, transparent 74%);
      pointer-events: none; z-index: 0;
    }
    .ic-layer {
      position: absolute; left: 50%; transform: translateX(-50%);
      pointer-events: none; height: auto; object-fit: contain;
    }
    .ic-layer-scoop {
      transform-origin: center bottom;
      transition: transform 0.08s linear, opacity 0.12s linear;
    }
    .ic-layer-overlay {
      transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), opacity 0.18s ease;
      transform-origin: center bottom;
    }

    .ic-next {
      border: 4px solid #ffffff; border-radius: 999px;
      min-width: 118px; height: 82px; padding: 0 22px; margin-bottom: 14px;
      background: linear-gradient(135deg, #6ee07c, #3ec45d);
      color: #ffffff; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      box-shadow: 0 8px 22px rgba(45, 145, 68, 0.34);
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s;
      animation: ic-pulse 1.2s ease-in-out infinite;
      touch-action: manipulation;
    }
    .ic-next.hide { opacity: 0; pointer-events: none; transform: scale(0.5); animation: none; }
    .ic-next:active { transform: scale(0.92); }
    .ic-next img { width: 44px; height: 44px; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.18)); }
    .ic-next .arr { font-size: 32px; font-weight: 900; line-height: 1; }
    @keyframes ic-pulse {
      0%, 100% { transform: scale(1); }
      50%      { transform: scale(1.07); }
    }

    /* ---------- SCENE 2: DECORATING WORKSHOP ---------- */
    .ic-stations-wrap {
      position: absolute; left: 0; right: 0; bottom: var(--ic-shelf-bottom, 58.6%); z-index: 6;
      display: flex; justify-content: center;
      pointer-events: none;
    }
    .ic-stations {
      pointer-events: auto;
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
      align-items: end; justify-items: center;
      gap: clamp(10px, 2.2vw, 32px);
      width: var(--ic-shelf-width, min(880px, 76vw));
      padding: 0 12px;
    }
    .ic-station-btn {
      position: relative; z-index: 2;
      background: none; border: none; padding: 0; cursor: pointer;
      width: 100%; max-width: 158px; min-height: 60px;
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px;
      transform-origin: center bottom;
      transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
      touch-action: manipulation;
    }
    .ic-station-btn:hover { transform: translateY(-6px) scale(1.05); }
    .ic-station-btn:active { transform: scale(0.93); }
    .ic-station-btn img {
      width: 100%; max-height: clamp(92px, 14vh, 152px);
      object-fit: contain; object-position: center bottom;
      pointer-events: none;
      filter: drop-shadow(0 8px 10px rgba(90, 52, 22, 0.22));
    }
    .ic-station-btn.done .ic-label { background: #d8f8dc; border-color: #4ec964; }
    .ic-station-check {
      position: absolute; top: 4px; right: 6px;
      width: 28px; height: 28px; border-radius: 50%;
      background: #3ec45d; color: #fff; border: 2px solid #fff;
      font-size: 16px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 8px rgba(0,0,0,0.18);
      opacity: 0; transform: scale(0.4);
      transition: opacity 0.25s, transform 0.28s cubic-bezier(0.34,1.56,0.64,1);
    }
    .ic-station-btn.done .ic-station-check { opacity: 1; transform: scale(1); }

    .ic-toppers {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
      margin-bottom: 10px;
    }
    .ic-topper-btn {
      border: 3px solid rgba(255,255,255,0.95); border-radius: 18px;
      width: 66px; height: 66px; padding: 7px;
      background: rgba(255,255,255,0.92);
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 5px 12px rgba(74,46,27,0.14);
      transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), background 0.2s, border-color 0.2s;
      touch-action: manipulation;
    }
    .ic-topper-btn:active { transform: scale(0.9); }
    .ic-topper-btn.on { background: #fff3b0; border-color: #f4a261; transform: scale(1.08); }
    .ic-topper-btn img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }

    .ic-decor-tag {
      position: absolute; top: -38px; left: 50%; transform: translateX(-50%) scale(0);
      background: #fff; color: #4a2e1b; padding: 6px 14px; border-radius: 999px;
      font-weight: 800; font-size: 16px; white-space: nowrap;
      box-shadow: 0 6px 16px rgba(74,46,27,0.16); pointer-events: none; z-index: 15;
      transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1);
    }
    .ic-decor-tag.show { transform: translateX(-50%) scale(1); }

    /* ---------- INTERACTIVE TOPPING STATION OVERLAY (SAME ROOM) ---------- */
    .ic-decor .ic-stations-wrap, .ic-decor .ic-counter { transition: opacity 0.24s ease; }
    .ic-decor.working .ic-stations-wrap { opacity: 0.28; pointer-events: none; }
    .ic-decor .ic-station-btn { transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease; }
    .ic-decor.working .ic-station-btn.in-use { opacity: 0; }
    .ic-decor.working .ic-counter { opacity: 0; pointer-events: none; }

    .ic-station {
      position: absolute; inset: 0; z-index: 19;
      background: transparent;
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 10px;
      padding: max(68px, env(safe-area-inset-top)) 20px max(22px, calc(env(safe-area-inset-bottom) + 14px));
      opacity: 0; pointer-events: none;
      transition: opacity 0.24s ease;
    }
    .ic-station.open { opacity: 1; pointer-events: auto; }
    .ic-st-close {
      position: absolute; top: max(76px, calc(env(safe-area-inset-top) + 64px)); right: max(16px, env(safe-area-inset-right));
      border: none; border-radius: 50%; width: 58px; height: 58px; padding: 0; line-height: 1;
      display: flex; align-items: center; justify-content: center;
      background: rgba(255,255,255,0.95); color: #4a2e1b; font-size: 24px; font-weight: 900;
      cursor: pointer; box-shadow: 0 4px 12px rgba(74,46,27,0.15);
    }
    .ic-st-close:active { transform: scale(0.92); }
    .ic-st-hint {
      background: rgba(255,255,255,0.96); color: #4a2e1b; padding: 8px 18px; border-radius: 999px;
      font-weight: 900; font-size: clamp(16px, 2.2vw, 21px);
      box-shadow: 0 6px 16px rgba(74,46,27,0.14);
      text-align: center;
    }
    .ic-st-meter {
      width: min(320px, 76vw); height: 22px; border-radius: 999px;
      background: rgba(255,255,255,0.95); border: 3px solid #fff;
      box-shadow: 0 4px 12px rgba(74,46,27,0.14); overflow: hidden;
    }
    .ic-st-fill {
      width: 0%; height: 100%; border-radius: 999px;
      background: linear-gradient(90deg, #ff7aa2, #ffd93d, #6bcb77);
      transition: width 0.14s ease-out;
    }
    .ic-st-stage {
      position: relative; width: min(560px, 94vw); height: min(410px, 58vh);
      display: flex; align-items: center; justify-content: center;
      overflow: visible;
    }
    .ic-st-cone {
      position: absolute; width: 146px; height: 226px; z-index: 8;
      display: flex; align-items: flex-end; justify-content: center;
      transition: transform 0.25s cubic-bezier(0.34,1.3,0.64,1), left 0.3s, top 0.3s, bottom 0.3s;
    }
    .ic-st-cone.dragging { transition: none; cursor: grabbing; }

    .ic-st-tool {
      position: absolute; width: 185px; height: 195px; z-index: 6;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; touch-action: none;
      transition: transform 0.24s cubic-bezier(0.34,1.3,0.64,1);
    }
    .ic-st-tool.dragging { transition: none; cursor: grabbing; }
    .ic-st-tool img {
      width: 100%; height: 100%; object-fit: contain; pointer-events: none;
      filter: drop-shadow(0 12px 18px rgba(74,46,27,0.2));
    }
    .ic-st-tool.swirling img { animation: ic-swirl-jiggle 0.1s linear infinite; }
    .ic-st-tool.shaking  img { animation: ic-shake 0.22s ease-in-out; }
    .ic-st-tool.squirt   img { animation: ic-squirt 0.28s ease-in-out; }
    @keyframes ic-swirl-jiggle { 0% { transform: translate(-2px,0); } 50% { transform: translate(2px,1px); } 100% { transform: translate(-1px,-1px); } }
    @keyframes ic-shake { 0%,100% { transform: rotate(-12deg) translateY(0); } 50% { transform: rotate(12deg) translateY(-16px); } }
    @keyframes ic-squirt { 0%,100% { transform: scale(1,1); } 45% { transform: scale(1.16,0.82); } }

    /* Live streams & falling sprinkles inside decorating stations */
    .ic-st-stream {
      position: absolute; left: 50%; transform: translateX(-50%);
      width: 18px; border-radius: 999px; z-index: 7;
      pointer-events: none; opacity: 0;
      transition: opacity 0.12s ease;
    }
    .ic-st-stream.on { opacity: 0.95; animation: ic-stream-wiggle 0.14s ease-in-out infinite alternate; }
    @keyframes ic-stream-wiggle {
      0%   { transform: translateX(-50%) scaleX(0.84); }
      100% { transform: translateX(-50%) scaleX(1.18); }
    }
    .ic-fall-sprinkle {
      position: absolute; z-index: 11; pointer-events: none;
      width: 14px; height: 6px; border-radius: 999px;
      animation: ic-sprinkle-fall 0.65s ease-in forwards;
    }
    @keyframes ic-sprinkle-fall {
      0%   { transform: translate(0, 0) rotate(0deg) scale(0.7); opacity: 1; }
      100% { transform: translate(var(--dx), 145px) rotate(var(--rot)) scale(1.05); opacity: 0; }
    }
    .ic-dip-splash {
      position: absolute; z-index: 11; pointer-events: none;
      width: 16px; height: 16px; border-radius: 50%; background: #5a2d15;
      animation: ic-fly-out 0.65s ease-out forwards;
    }

    .ic-hotspot {
      position: absolute; z-index: 12; border-radius: 50%;
      width: 68px; height: 68px;
      border: 4px solid rgba(255,255,255,0.95);
      background: rgba(255, 226, 95, 0.3);
      box-shadow: 0 0 0 6px rgba(255, 185, 60, 0.32);
      pointer-events: none;
      animation: ic-hot-pulse 1.05s ease-in-out infinite;
    }
    .ic-hotspot.hide { opacity: 0; animation: none; }
    @keyframes ic-hot-pulse {
      0%, 100% { transform: translate(-50%, -50%) scale(0.92); opacity: 0.95; }
      50%      { transform: translate(-50%, -50%) scale(1.16); opacity: 0.65; }
    }

    /* ---------- SCENE 3: PATIO (4 ANIMALS, IN PAIRS) ---------- */
    .ic-patio {
      background: url("${IMG_DIR}bg-beach.webp") center bottom / cover no-repeat;
      display: flex; flex-direction: column; justify-content: flex-end;
    }
    .ic-banner {
      position: absolute; top: max(68px, calc(env(safe-area-inset-top) + 58px)); left: 50%;
      transform: translateX(-50%) scale(0); z-index: 22;
      background: linear-gradient(135deg, #fff5b8, #ffd6ec);
      border: 3px solid #fff; border-radius: 999px;
      padding: 8px 18px; font-weight: 900; font-size: 17px; white-space: nowrap;
      box-shadow: 0 8px 22px rgba(74,46,27,0.18); pointer-events: none;
      transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1);
    }
    .ic-banner.show { transform: translateX(-50%) scale(1); }

    .ic-row {
      position: relative; z-index: 6;
      display: flex; align-items: flex-end; justify-content: center;
      gap: clamp(32px, 11vw, 190px);
      padding-bottom: max(76px, calc(env(safe-area-inset-bottom) + 64px));
      flex: 1;
    }
    .ic-pet {
      position: relative;
      width: clamp(210px, 33vw, 370px); height: clamp(210px, 33vw, 370px);
      max-width: 46vh; max-height: 46vh;
      display: flex; align-items: flex-end; justify-content: center;
      cursor: pointer; touch-action: manipulation;
      transition: transform 1.1s cubic-bezier(0.25, 1.25, 0.45, 1);
      transform-origin: center bottom;
    }
    .ic-pet.drop-over { transform: scale(1.08); }
    .ic-shadow {
      position: absolute; bottom: -4px; left: 50%; width: 66%; height: 22px;
      transform: translateX(-50%);
      background: radial-gradient(ellipse at center, rgba(95,58,28,0.26) 0%, transparent 72%);
      transition: transform 0.5s, opacity 0.5s; pointer-events: none;
    }
    .ic-pet.ic-mot-float .ic-shadow { transform: translateX(-50%) scale(0.5); opacity: 0.3; }

    .ic-motion {
      position: relative; width: 100%; height: 100%;
      display: flex; align-items: flex-end; justify-content: center;
      transform-origin: center bottom;
      animation: ic-breathe 3.2s ease-in-out infinite;
    }
    .ic-pet.right .ic-motion { animation-delay: -1.4s; }
    .ic-pet.eager .ic-motion { animation: ic-eager 0.85s ease-in-out infinite; }
    .ic-img {
      width: 100%; height: 100%; object-fit: contain; pointer-events: none;
      transition: filter 0.45s ease;
      filter: drop-shadow(0 6px 10px rgba(74,46,27,0.14));
    }

    .ic-tag {
      position: absolute; top: -18px; left: 50%; transform: translateX(-50%) scale(0);
      background: #fff; color: #4a2e1b; padding: 6px 14px; border-radius: 999px;
      font-weight: 800; font-size: 16px; white-space: nowrap;
      box-shadow: 0 6px 16px rgba(74,46,27,0.16); pointer-events: none; z-index: 15;
      transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1), top 0.3s;
    }
    .ic-tag.show { transform: translateX(-50%) scale(1); }
    .ic-pet.ic-mot-float .ic-tag { top: -88px; }

    /* Pet reaction axes */
    .ic-pet.ic-yoyo  { animation: ic-yoyo 2.4s ease-in-out infinite; z-index: 9; }
    .ic-pet.drinking .ic-motion            { animation: ic-lick 0.38s ease-in-out infinite !important; }
    .ic-pet.ic-mot-happy .ic-motion        { animation: ic-happy-hop 0.72s ease-in-out infinite !important; }
    .ic-pet.ic-mot-sour .ic-motion         { animation: ic-sour 0.52s ease-in-out infinite !important; }
    .ic-pet.ic-mot-sugar .ic-motion        { animation: ic-sugar 0.6s cubic-bezier(0.36,0.07,0.19,0.97) infinite !important; }
    .ic-pet.ic-mot-spicy .ic-motion        { animation: ic-spicy 0.38s ease-in-out infinite !important; }
    .ic-pet.ic-mot-cold .ic-motion         { animation: ic-cold 0.16s linear infinite !important; }
    .ic-pet.ic-mot-sleepy .ic-motion       { animation: ic-sleepy 3.2s ease-in-out infinite !important; }
    .ic-pet.ic-mot-float .ic-motion        { animation: ic-float 2.2s ease-in-out infinite !important; }
    .ic-pet.ic-mot-sleepbounce .ic-motion  { animation: ic-sleepbounce 1.1s ease-in-out infinite !important; }
    .ic-pet.ic-mot-yoyo .ic-motion         { animation: ic-happy-hop 0.65s ease-in-out infinite !important; }

    .ic-pet.ic-col-sour .ic-img     { filter: saturate(1.3) hue-rotate(16deg) drop-shadow(0 6px 10px rgba(74,46,27,0.14)); }
    .ic-pet.ic-col-pink .ic-img     { filter: hue-rotate(320deg) saturate(1.4) drop-shadow(0 6px 10px rgba(210,60,130,0.22)); }
    .ic-pet.ic-col-choco .ic-img    { filter: sepia(0.25) saturate(1.35) drop-shadow(0 6px 10px rgba(90,45,15,0.25)); }
    .ic-pet.ic-col-spicy .ic-img    { filter: saturate(2.1) hue-rotate(-14deg) drop-shadow(0 0 18px rgba(255,70,30,0.55)); }
    .ic-pet.ic-col-cold .ic-img     { filter: hue-rotate(165deg) saturate(1.35) brightness(1.08) drop-shadow(0 0 16px rgba(90,200,255,0.55)); }
    .ic-pet.ic-col-licorice .ic-img { filter: contrast(1.12) saturate(1.15) drop-shadow(0 6px 10px rgba(30,30,45,0.28)); }
    .ic-pet.ic-col-sleepy .ic-img   { filter: hue-rotate(245deg) saturate(0.85) brightness(1.02) drop-shadow(0 6px 10px rgba(100,70,150,0.2)); }
    .ic-pet.ic-rainbow .ic-img      { animation: ic-rainbow 1.5s linear infinite; }

    @keyframes ic-breathe   { 0%,100% { transform: scale(1,1) translateY(0); } 50% { transform: scale(1.025,0.975) translateY(2px); } }
    @keyframes ic-eager     { 0%,100% { transform: translateY(0) scale(1,1); } 40% { transform: translateY(-10px) scale(0.96,1.05); } 65% { transform: translateY(0) scale(1.05,0.95); } }
    @keyframes ic-lick      { 0%,100% { transform: scale(1,1) rotate(0); } 45% { transform: scale(1.08,0.92) rotate(-3deg); } 75% { transform: scale(0.96,1.06) rotate(2deg); } }
    @keyframes ic-happy-hop { 0%,100% { transform: translateY(0) scale(1.04,0.95); } 45% { transform: translateY(-22px) scale(0.96,1.06); } }
    @keyframes ic-sour      { 0%,100% { transform: scale(1.12,0.84) rotate(-5deg) translateX(-4px); } 50% { transform: scale(0.93,1.04) rotate(6deg) translateX(5px); } }
    @keyframes ic-sugar {
      0%,100% { transform: translate(0,0) rotate(0) scale(1,1); }
      20% { transform: translate(-24px,-36px) rotate(-14deg) scale(0.92,1.12); }
      40% { transform: translate(0,0) rotate(0) scale(1.12,0.88); }
      62% { transform: translate(26px,-42px) rotate(15deg) scale(0.92,1.12); }
      82% { transform: translate(0,0) rotate(-6deg) scale(1.1,0.9); }
    }
    @keyframes ic-spicy       { 0%,100% { transform: translateY(0) scale(1.06,0.92); } 50% { transform: translateY(-28px) scale(0.94,1.08); } }
    @keyframes ic-cold        { 0%,100% { transform: translateX(-4px) rotate(-2deg); } 50% { transform: translateX(4px) rotate(2deg); } }
    @keyframes ic-sleepy      { 0%,100% { transform: rotate(-6deg) scale(1.02,0.98); } 50% { transform: rotate(6deg) scale(0.99,1.01); } }
    @keyframes ic-sleepbounce { 0%,100% { transform: translateY(0) rotate(-6deg); } 45% { transform: translateY(-18px) rotate(6deg); } }
    @keyframes ic-float       { 0%,100% { transform: translateY(-54px) rotate(-5deg); } 50% { transform: translateY(-86px) rotate(6deg); } }
    @keyframes ic-yoyo        { 0%,100% { transform: scale(1.24); } 50% { transform: scale(0.76); } }
    @keyframes ic-rainbow {
      0%   { filter: hue-rotate(0deg) saturate(1.7) drop-shadow(0 8px 14px rgba(255,100,180,0.35)); }
      100% { filter: hue-rotate(360deg) saturate(1.7) drop-shadow(0 8px 14px rgba(100,200,255,0.35)); }
    }

    /* Serving ice cream on the table */
    .ic-cone {
      position: absolute; left: 50%; bottom: max(22px, calc(env(safe-area-inset-bottom) + 14px));
      transform: translateX(-50%);
      z-index: 12; width: clamp(112px, 11vw, 146px); height: clamp(168px, 16.5vw, 224px);
      cursor: grab; touch-action: none;
      transition: left 0.42s cubic-bezier(0.34,1.3,0.64,1), bottom 0.42s cubic-bezier(0.34,1.3,0.64,1), transform 0.42s cubic-bezier(0.34,1.3,0.64,1), opacity 0.3s;
    }
    .ic-cone.ready { animation: ic-cone-beckon 1.9s ease-in-out infinite; }
    .ic-cone.nudge { animation: ic-cone-nudge 0.48s ease-in-out !important; }
    .ic-cone.dragging { transition: none; animation: none !important; cursor: grabbing; z-index: 18; }
    .ic-cone.empty { opacity: 0; pointer-events: none; animation: none !important; transform: translateX(-50%) scale(0.7); }
    @keyframes ic-cone-beckon {
      0%, 100% { transform: translateX(-50%) translateY(0) rotate(0deg); }
      45%      { transform: translateX(-50%) translateY(-8px) rotate(-3deg); }
      70%      { transform: translateX(-50%) translateY(-4px) rotate(3deg); }
    }
    @keyframes ic-cone-nudge {
      0%, 100% { transform: translateX(-50%) scale(1); }
      35%      { transform: translateX(-50%) translateY(-18px) scale(1.14) rotate(-6deg); }
      70%      { transform: translateX(-50%) translateY(-10px) scale(1.1) rotate(6deg); }
    }

    .ic-new-ice {
      position: absolute; left: 50%; bottom: max(32px, calc(env(safe-area-inset-bottom) + 22px));
      transform: translateX(-50%) scale(0); z-index: 15;
      border: 4px solid #ffffff; border-radius: 999px;
      height: 76px; padding: 0 24px;
      background: linear-gradient(135deg, #ff9fd0, #ff7aa2);
      color: #ffffff; font-family: inherit; font-weight: 900; font-size: 20px;
      display: flex; align-items: center; gap: 10px; cursor: pointer;
      box-shadow: 0 8px 22px rgba(185, 55, 95, 0.32);
      opacity: 0; pointer-events: none;
      transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s;
      touch-action: manipulation;
    }
    .ic-new-ice.show {
      opacity: 1; pointer-events: auto;
      transform: translateX(-50%) scale(1);
      animation: ic-new-pulse 1.4s ease-in-out 0.4s infinite;
    }
    .ic-new-ice:active { transform: translateX(-50%) scale(0.93); }
    @keyframes ic-new-pulse {
      0%, 100% { transform: translateX(-50%) scale(1); }
      50%      { transform: translateX(-50%) scale(1.06); }
    }

    /* ==================== SVG REACTIONS & FLUFF MUSTACHE ==================== */
    .ic-fx { position: absolute; inset: 0; pointer-events: none; z-index: 14; overflow: hidden; }
    .ic-riser { position: absolute; font-size: 26px; pointer-events: none; animation: ic-rise 2.4s ease-out forwards; }
    @keyframes ic-rise {
      0%   { transform: translate(-50%, 0) scale(0.5); opacity: 0.95; }
      100% { transform: translate(calc(-50% + var(--dx)), -140px) scale(1.3); opacity: 0; }
    }
    .ic-bubble {
      position: absolute; width: 54px; height: 54px; border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95) 0%, var(--bcol, rgba(255,150,210,0.58)) 55%, rgba(160,235,255,0.45) 100%);
      border: 2px solid rgba(255,255,255,0.88);
      box-shadow: inset -4px -4px 10px rgba(255,120,200,0.35), 0 4px 10px rgba(0,0,0,0.08);
      pointer-events: auto; cursor: pointer;
      animation: ic-bub 4.2s ease-in forwards;
    }
    @keyframes ic-bub {
      0%   { transform: translate(-50%,0) scale(0.35); opacity: 0.9; }
      15%  { transform: translate(calc(-50% + var(--sway)),-40px) scale(1); opacity: 1; }
      100% { transform: translate(calc(-50% - var(--sway)),-360px) scale(1.1); opacity: 0; }
    }

    .ic-mustache {
      position: absolute; left: 50%; top: 53%; width: 34%; height: 15%;
      transform: translate(-50%, -50%) scale(0.3); z-index: 12; pointer-events: none;
      animation: ic-must-pop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards;
    }
    @keyframes ic-must-pop { 0% { transform: translate(-50%,-50%) scale(0.3); opacity: 0; } 100% { transform: translate(-50%,-50%) scale(1); opacity: 1; } }

    .ic-flame {
      position: absolute; left: 50%; top: 44%; width: 78%; height: 78%;
      transform: translate(-50%, -82%) scale(0); transform-origin: 50% 92%;
      pointer-events: none; z-index: 13;
      animation: ic-flame-pop 1.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .ic-flame svg {
      width: 100%; height: 100%; overflow: visible;
      filter: drop-shadow(0 0 18px rgba(255, 110, 40, 0.55));
      animation: ic-flame-flicker 0.14s ease-in-out infinite alternate;
      transform-origin: 50% 92%;
    }
    @keyframes ic-flame-pop {
      0%   { transform: translate(-50%, -82%) scale(0.15, 0.1); opacity: 0; }
      14%  { transform: translate(-50%, -86%) scale(1.18, 1.24); opacity: 1; }
      78%  { transform: translate(-50%, -90%) scale(1.0, 1.05); opacity: 0.95; }
      100% { transform: translate(-50%, -96%) scale(0.45, 0.25); opacity: 0; }
    }
    @keyframes ic-flame-flicker { 0% { transform: scale(0.95,1.04) rotate(-3deg); } 100% { transform: scale(1.06,0.96) rotate(3deg); } }

    .ic-steam { position: absolute; width: 64px; height: 46px; pointer-events: none; z-index: 13; opacity: 0; filter: drop-shadow(0 4px 8px rgba(120, 95, 75, 0.28)); }
    .ic-steam.left  { left: 10%; top: 26%; animation: ic-steam-l 1.15s ease-out forwards; }
    .ic-steam.right { right: 10%; top: 26%; animation: ic-steam-r 1.15s ease-out forwards; }
    @keyframes ic-steam-l { 0% { transform: translate(12px,0) scale(0.35); opacity: 0.95; } 100% { transform: translate(-76px,-46px) scale(1.35) rotate(-14deg); opacity: 0; } }
    @keyframes ic-steam-r { 0% { transform: translate(-12px,0) scale(0.35); opacity: 0.95; } 100% { transform: translate(76px,-46px) scale(1.35) rotate(14deg); opacity: 0; } }

    .ic-sweat { position: absolute; left: 74%; top: 34%; width: 22px; height: 28px; pointer-events: none; z-index: 13; animation: ic-sweat-drop 0.85s ease-in forwards; }
    @keyframes ic-sweat-drop { 0% { transform: translate(0,0) scale(0.4); opacity: 0.95; } 35% { transform: translate(14px,-14px) scale(1.05) rotate(18deg); opacity: 1; } 100% { transform: translate(26px,28px) scale(0.85) rotate(32deg); opacity: 0; } }

    .ic-icecube {
      position: absolute; left: 50%; bottom: -6px; width: 108%; height: 106%;
      transform: translateX(-50%) scale(0.2); transform-origin: center bottom;
      pointer-events: auto; cursor: pointer; z-index: 13;
      animation: ic-ice-freeze 0.45s cubic-bezier(0.22, 1.25, 0.36, 1) forwards;
    }
    .ic-icecube svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 8px 18px rgba(70,185,245,0.38)); }
    .ic-icecube.melt { animation: ic-ice-melt 0.45s ease-in forwards !important; pointer-events: none; }
    @keyframes ic-ice-freeze { 0% { transform: translateX(-50%) scale(0.25,0.15); opacity: 0; } 100% { transform: translateX(-50%) scale(1,1); opacity: 1; } }
    @keyframes ic-ice-melt   { 0% { transform: translateX(-50%) scale(1,1); opacity: 1; } 100% { transform: translateX(-50%) scale(1.18,0.25); opacity: 0; } }

    .ic-moon { position: absolute; right: -6%; top: -18%; width: 74px; height: 74px; pointer-events: none; z-index: 13; animation: ic-moon-in 0.6s cubic-bezier(0.34,1.56,0.64,1) forwards, ic-moon-bob 3.4s ease-in-out 0.6s infinite; }
    .ic-moon svg { width: 100%; height: 100%; filter: drop-shadow(0 0 12px rgba(255,220,110,0.65)); }
    @keyframes ic-moon-in  { 0% { transform: scale(0) rotate(-25deg); opacity: 0; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
    @keyframes ic-moon-bob { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-9px) rotate(5deg); } }
    .ic-svg-riser { position: absolute; pointer-events: none; z-index: 14; animation: ic-rise 2.4s ease-out forwards; }

    .ic-zigs { position: absolute; inset: -10% -14% 25% -14%; pointer-events: none; z-index: 13; animation: ic-zigs-vib 0.18s linear infinite alternate; }
    .ic-zigs svg { width: 100%; height: 100%; overflow: visible; }
    @keyframes ic-zigs-vib { 0% { transform: translate(-2px,-1px) scale(0.98); } 100% { transform: translate(2px,1px) scale(1.03); } }

    .ic-fly { position: absolute; pointer-events: none; z-index: 14; animation: ic-fly-out 0.95s cubic-bezier(0.2,0.85,0.3,1) forwards; }
    .ic-mustache svg, .ic-steam svg, .ic-sweat svg, .ic-svg-riser svg, .ic-fly svg { display: block; width: 100%; height: 100%; }
    @keyframes ic-fly-out { 0% { transform: translate(-50%,-50%) scale(0.35) rotate(0); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.15) rotate(var(--rot)); opacity: 0; } }

    /* Phone portrait: 2 shelves with 4 tubs each */
    @media (max-width: 720px) {
      .ic-top { padding-left: 70px; gap: 5px; flex-wrap: wrap; }
      .ic-stars { font-size: 14px; padding: 6px 9px; gap: 2px; }
      .ic-star { width: 15px; height: 15px; }
      .ic-pill { min-height: 44px; padding: 0 11px; font-size: 13px; }
      .ic-shop, .ic-decor {
        justify-content: space-between;
        background:
          linear-gradient(180deg, transparent 74%, #d99f62 74%, #c98f52 100%),
          repeating-linear-gradient(90deg, #e7f6ee 0 28px, #fff8ee 28px 56px);
      }
      .ic-shelves {
        position: relative; bottom: auto;
        margin-top: max(108px, calc(env(safe-area-inset-top) + 96px)); gap: 14px;
      }
      .ic-shelf {
        display: flex; justify-content: center;
        gap: 8px; padding: 0 8px 14px; width: 100%;
      }
      .ic-shelf::after {
        display: block; content: ""; position: absolute; left: 4%; right: 4%; bottom: 0; height: 16px;
        background: linear-gradient(180deg, #e7b57c 0%, #d49a5d 70%, #b87e42 100%);
        border-radius: 9px;
        box-shadow: 0 5px 12px rgba(105,65,28,0.22), inset 0 3px 0 rgba(255,255,255,0.3);
        z-index: 1;
      }
      .ic-tub { width: 21vw; max-width: 84px; gap: 4px; }
      .ic-tub img { height: 20vw; max-height: 82px; }
      .ic-label { font-size: 10px; padding: 2px 5px; }

      .ic-stations-wrap {
        position: relative; bottom: auto;
        margin-top: max(108px, calc(env(safe-area-inset-top) + 94px));
      }
      .ic-stations {
        display: grid; grid-template-columns: repeat(2, 1fr);
        justify-items: center; gap: 16px 12px; padding: 0 18px; width: 100%;
      }
      .ic-station-btn { width: 38vw; max-width: 148px; }
      .ic-station-btn img { height: 26vw; max-height: 108px; }

      .ic-counter { gap: 10px; min-height: 184px; padding-bottom: max(16px, env(safe-area-inset-bottom)); }
      .ic-bases { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-bottom: 6px; }
      .ic-base-btn, .ic-rinse { width: 54px; height: 54px; border-radius: 16px; font-size: 22px; }
      .ic-preview-cone { width: 112px; height: 174px; }
      .ic-toppers { gap: 5px; margin-bottom: 6px; }
      .ic-topper-btn { width: 54px; height: 54px; }
      .ic-next { min-width: 90px; height: 68px; padding: 0 12px; }
      .ic-next img { width: 32px; height: 32px; }
      .ic-row { gap: 12px; padding-bottom: 112px; }
      .ic-pet { width: 45vw; height: 45vw; }
      .ic-cone { width: 92px; height: 138px; bottom: 18px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .ic-motion, .ic-img, .ic-pet, .ic-next, .ic-new-ice, .ic-cone, .ic-preview-cone { animation: none !important; }
    }
  `);

  const MAX_EAT_MS = 2800;
  let root, alive, timers, intervals, base, scoops, toppings, eatMsLeft;
  let saidForIce, saidDecorIntro, saidPatioIntro, scooping, working, scene, saved, dragState;
  let guestPairIdx = 0;
  let activeLickPet = null, lickRaf = null, lickSnapshot = null;
  const petTimers = {};
  const lickingPet = {};
  Object.keys(PET_INFO).forEach(p => { petTimers[p] = {}; lickingPet[p] = false; });

  const later = (fn, ms) => { const id = setTimeout(() => alive && fn(), ms); timers.push(id); return id; };
  const every = (fn, ms) => { const id = setInterval(() => alive && fn(), ms); intervals.push(id); return id; };

  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="ic-svg${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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
  const setIcon = (el, src, fb, cls = "") => {
    if (!el) return;
    el.innerHTML = imgTag(src, fb, cls);
    bindImgFallback(el);
  };
  const escHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const EMOJI_RE = new RegExp(
    Object.keys(EMOJI_SVG).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g"
  );
  const richHtml = text => {
    const s = String(text);
    let out = "", last = 0;
    for (const m of s.matchAll(EMOJI_RE)) {
      if (m.index > last) out += escHtml(s.slice(last, m.index));
      out += imgTag(EMOJI_SVG[m[0]], m[0]);
      last = m.index + m[0].length;
    }
    if (last < s.length) out += escHtml(s.slice(last));
    return out;
  };
  const setRichText = (el, text) => {
    if (!el) return;
    el.innerHTML = richHtml(text);
    bindImgFallback(el);
  };

  function loadSaved() {
    try {
      const v = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (v && Array.isArray(v.combos)) return v;
    } catch (e) {}
    return { combos: [], served: 0 };
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {}
  }

  function currentPets() {
    return GUEST_PAIRS[guestPairIdx % GUEST_PAIRS.length];
  }

  /* ==================== SOUND EFFECTS ==================== */
  function playScoopPlop() {
    Game.tone([320, 480, 620], 0.06, "sine");
  }
  function playLickSound() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(660, now + 0.11);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.15);
    } catch (e) {}
  }
  function playCrunchSound() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.18);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass"; filt.frequency.value = 1800; filt.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filt); filt.connect(g); g.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }
  function playBellChime() {
    Game.tone([1046, 1318], 0.16, "triangle");
  }
  function playFireWhoosh() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 1.0);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass"; filt.frequency.setValueAtTime(240, now);
      filt.frequency.exponentialRampToValueAtTime(920, now + 0.25);
      filt.frequency.exponentialRampToValueAtTime(340, now + 0.98);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.26, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      src.connect(filt); filt.connect(g); g.connect(ctx.destination);
      src.start(now); src.stop(now + 1.0);
    } catch (e) {}
  }
  function playKettleWhistle() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(920, now);
      o.frequency.exponentialRampToValueAtTime(1480, now + 0.32);
      o.frequency.exponentialRampToValueAtTime(1240, now + 0.52);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.56);
    } catch (e) {}
  }
  function playSfx(kind) {
    if (kind === "sour")    Game.tone([520, 410, 620, 380], 0.09, "sawtooth");
    if (kind === "sugar")   Game.tone([523, 659, 784, 1047, 1318], 0.07, "triangle");
    if (kind === "sweet")   Game.tone([440, 554, 659, 880], 0.08, "sine");
    if (kind === "spicy")   playFireWhoosh();
    if (kind === "cold")    Game.tone([980, 1240, 880, 1180], 0.06, "sine");
    if (kind === "sleepy")  Game.tone([392, 349, 330, 294], 0.14, "sine");
    if (kind === "yoyo")    Game.tone([330, 520, 260, 580], 0.10, "triangle");
    if (kind === "bubbles") Game.tone([440, 587, 784, 987, 1175], 0.07, "sine");
    if (kind === "combo")   Game.sfx.fanfare();
  }

  /* ==================== ALIGN SHELF TO BACKGROUND ARTWORK ==================== */
  function alignShelf() {
    if (!root) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (W <= 720) {
      root.style.removeProperty("--ic-shelf-bottom");
      root.style.removeProperty("--ic-shelf-width");
      return;
    }
    const scale = Math.max(W / 2048, H / 1143);
    const shelfBottom = Math.round(1143 * 0.586 * scale);
    const shelfWidth = Math.min(W - 32, Math.round(2048 * 0.675 * scale));
    root.style.setProperty("--ic-shelf-bottom", shelfBottom + "px");
    root.style.setProperty("--ic-shelf-width", shelfWidth + "px");
  }

  /* ==================== LAYERED ICE CREAM BUILDER ==================== */
  function renderIce(container, eatFrac = 1, liveOpts = null) {
    if (!container) return;
    const n = scoops.length;
    const hasRainbow = new Set(scoops.map(s => s.id)).size >= 3;
    const rimBottom = { cone: 38, cup: 18, bowl: 16 }[base] || 38;
    const scoopW = base === "cone" ? 51 : 54;
    const step = 15.5;
    const baseDims = {
      cone: "width: 58%; bottom: 0%;",
      cup:  "width: 72%; bottom: 2%;",
      bowl: "width: 82%; bottom: 2%;"
    }[base];

    // Back of container (behind all scoops)
    let html = `<img class="ic-layer ic-layer-base" src="${IMG_DIR}base-${base}.webp" alt="" draggable="false" style="${baseDims} z-index: 2;">`;
    let topVisibleBottom = rimBottom;
    const tilts = [-2.5, 2.2, -1.5];

    for (let i = 0; i < n; i++) {
      let sScale = 1;
      if (eatFrac < 1 && n > 0) {
        const startF = (i / n) * 0.88;
        const endF = ((i + 1) / n) * 0.88;
        sScale = Math.max(0, Math.min(1, (eatFrac - startF) / Math.max(0.05, endF - startF)));
      }
      if (sScale <= 0.04) continue;
      const bPct = rimBottom + i * step;
      topVisibleBottom = bPct;
      const tilt = tilts[i % tilts.length];
      html += `<img class="ic-layer ic-layer-scoop" src="${IMG_DIR}scoop-${scoops[i].id}.webp" alt="" draggable="false"
        style="width: ${scoopW}%; bottom: ${bPct}%; z-index: ${4 + i * 2}; transform: translateX(-50%) rotate(${tilt}deg) scale(${sScale.toFixed(3)});">`;
    }

    // Front rim of container (in front of bottom scoop at z=4, behind scoops 2 and 3 at z=6,8)
    html += `<img class="ic-layer ic-layer-front" src="${IMG_DIR}base-${base}-front.webp" alt="" draggable="false" style="${baseDims} z-index: 5;">`;

    const showDecor = (eatFrac > 0.80 && n > 0) || (liveOpts && n > 0);
    if (showDecor) {
      const ty = topVisibleBottom;
      const fluffVal = liveOpts && "fluff" in liveOpts ? liveOpts.fluff : (toppings.fluff ? 1 : 0);
      const dipVal = liveOpts && "dip" in liveOpts ? liveOpts.dip : (toppings.dip ? 1 : 0);
      const sprinklesVal = liveOpts && "sprinkles" in liveOpts ? liveOpts.sprinkles : (toppings.sprinkles ? 1 : 0);
      const sauceVal = liveOpts && "sauce" in liveOpts ? liveOpts.sauce : (toppings.sauce ? 1 : 0);
      const hasFluff = fluffVal > 0.15;

      if (dipVal > 0) {
        html += `<img class="ic-layer ic-layer-overlay" src="${IMG_DIR}overlay-dip.webp" alt="" draggable="false"
          style="width: 57%; bottom: ${ty + 5}%; z-index: 12; opacity: ${Math.min(1, dipVal).toFixed(2)};">`;
      }
      if (sauceVal > 0) {
        html += `<img class="ic-layer ic-layer-overlay" src="${IMG_DIR}overlay-sauce.webp" alt="" draggable="false"
          style="width: 56%; bottom: ${ty + 4}%; z-index: 13; opacity: ${Math.min(1, sauceVal).toFixed(2)};">`;
      }
      if (fluffVal > 0) {
        const gs = (0.35 + 0.65 * Math.min(1, fluffVal)).toFixed(3);
        html += `<img class="ic-layer ic-layer-overlay" src="${IMG_DIR}overlay-fluff.webp" alt="" draggable="false"
          style="width: 54%; bottom: ${ty + 18}%; z-index: 14; opacity: ${Math.min(1, fluffVal * 1.4).toFixed(2)}; transform: translateX(-50%) scale(${gs});">`;
      }
      if (sprinklesVal > 0) {
        const ky = ty + (hasFluff ? 22 : 10);
        html += `<img class="ic-layer ic-layer-overlay" src="${IMG_DIR}overlay-sprinkles.webp" alt="" draggable="false"
          style="width: 50%; bottom: ${ky}%; z-index: 15; opacity: ${Math.min(1, sprinklesVal).toFixed(2)};">`;
      }
      if (toppings.topper && eatFrac > 0.84) {
        const topY = ty + (hasFluff ? 33 : 21);
        const tSpec = {
          marshmallow:  `width: 34%; left: 50%; bottom: ${topY}%; transform: translateX(-50%);`,
          cherry:       `width: 24%; left: 50%; bottom: ${topY}%; transform: translateX(-50%);`,
          "wafer-roll": `width: 34%; left: 60%; bottom: ${topY - 2}%; transform: translateX(-50%);`,
          umbrella:     `width: 36%; left: 61%; bottom: ${topY - 3}%; transform: translateX(-50%) rotate(12deg);`
        }[toppings.topper];
        if (tSpec) {
          html += `<img class="ic-layer ic-layer-topper" src="${IMG_DIR}top-${toppings.topper}.webp" alt="" draggable="false" style="${tSpec} z-index: 16;">`;
        }
      }
    }

    container.innerHTML = `<div class="ic-stack${hasRainbow ? " rainbow-glow" : ""}">${html}</div>`;
  }

  function syncAllUI() {
    renderIce(root.querySelector(".ic-shop-cone"), 1);
    renderIce(root.querySelector(".ic-decor-svg"), 1);
    const eatFrac = scoops.length > 0 ? Math.max(0, eatMsLeft / MAX_EAT_MS) : 0;
    renderIce(root.querySelector(".ic-cone"), eatFrac);

    root.querySelectorAll(".ic-base-btn").forEach(b => b.classList.toggle("on", b.dataset.base === base));
    root.querySelectorAll(".ic-topper-btn").forEach(b => b.classList.toggle("on", b.dataset.topper === toppings.topper));
    root.querySelectorAll(".ic-station-btn").forEach(b => b.classList.toggle("done", !!toppings[b.dataset.station]));

    const rinse = root.querySelector(".ic-rinse");
    const toDecor = root.querySelector(".ic-to-decor");
    if (rinse) rinse.classList.toggle("hide", scoops.length === 0);
    if (toDecor) toDecor.classList.toggle("hide", scoops.length === 0);

    const shopCone = root.querySelector(".ic-shop-cone");
    if (shopCone) shopCone.classList.toggle("tall", scoops.length >= 3);

    const hasPatioIce = scoops.length > 0 && eatMsLeft > 0;
    const anyLicking = Object.values(lickingPet).some(Boolean);
    const patioCone = root.querySelector(".ic-cone");
    const newBtn = root.querySelector(".ic-new-ice");
    if (patioCone) {
      patioCone.classList.toggle("empty", !hasPatioIce);
      patioCone.classList.toggle("ready", scene === "patio" && hasPatioIce && !dragState);
    }
    if (newBtn) newBtn.classList.toggle("show", scene === "patio" && !hasPatioIce && !anyLicking);

    root.querySelectorAll(".ic-pet").forEach(el => {
      const p = el.dataset.pet;
      el.classList.toggle("eager", scene === "patio" && hasPatioIce && !lickingPet[p]);
    });
  }

  function renderStars() {
    const box = root.querySelector(".ic-stars");
    if (!box) return;
    box.innerHTML = COMBO_IDS.map(id =>
      `<span class="ic-star${saved.combos.includes(id) ? " on" : ""}">${imgTag(EMOJI_SVG["⭐"], "⭐")}</span>`
    ).join("");
    bindImgFallback(box);
  }

  function renderServeIcons() {
    const btn = root.querySelector(".ic-serve-patio");
    if (!btn) return;
    const [p1, p2] = currentPets();
    btn.innerHTML = `
      <img src="${PET_INFO[p1].dir}${p1}-idle.webp" alt="">
      <img src="${PET_INFO[p2].dir}${p2}-idle.webp" alt="">
      <span class="arr">➜</span>
    `;
  }

  /* ==================== SCENE SWITCHING (COUNTER -> DECOR -> PATIO) ==================== */
  function goScene(next) {
    if (!alive) return;
    closeStation();
    scene = next;
    const shop = root.querySelector(".ic-shop");
    const decor = root.querySelector(".ic-decor");
    const patio = root.querySelector(".ic-patio");
    const backBtn = root.querySelector(".ic-btn-back");
    const swapBtn = root.querySelector(".ic-btn-swap");
    const napkinBtn = root.querySelector(".ic-btn-napkin");

    shop.classList.remove("out-left", "out-right");
    decor.classList.remove("out-left", "out-right");
    patio.classList.remove("out-left", "out-right");

    if (next === "shop") {
      decor.classList.add("out-right");
      patio.classList.add("out-right");
      backBtn.hidden = true; swapBtn.hidden = true; napkinBtn.hidden = true;
    } else if (next === "decor") {
      shop.classList.add("out-left");
      patio.classList.add("out-right");
      backBtn.hidden = false; swapBtn.hidden = true; napkinBtn.hidden = true;
      renderServeIcons();
      if (!saidDecorIntro) {
        saidDecorIntro = true;
        later(() => {
          if (scene === "decor" && !working) {
            Game.say("Nu skal vi pynte! Prøv guf, chokolade-dyp, krymmel eller sovs!", null, "ice-decorate");
          }
        }, 350);
      }
    } else {
      shop.classList.add("out-left");
      decor.classList.add("out-left");
      backBtn.hidden = false; swapBtn.hidden = false; napkinBtn.hidden = false;
      if (!saidPatioIntro && scoops.length > 0 && eatMsLeft > 0) {
        saidPatioIntro = true;
        later(() => {
          if (scene === "patio" && !Object.values(lickingPet).some(Boolean) && eatMsLeft > 0) {
            Game.say("Hvem skal smage din is? Træk isen hen til en ven!", null, "ice-terrace");
          }
        }, 350);
      }
    }
    syncAllUI();
  }

  /* ==================== SCENE 1: SCOOP FROM TUB ==================== */
  function addScoop(flavor, btnEl) {
    if (!alive || scooping) return;
    scooping = true;
    if (scoops.length >= 3) {
      scoops = [];
      toppings = { fluff: false, dip: false, sprinkles: false, sauce: false, topper: null };
    }
    Game.say(flavor.label + ".", null, flavor.nameKey);

    const shopEl = root.querySelector(".ic-shop");
    const coneEl = root.querySelector(".ic-shop-cone");
    const sr = shopEl.getBoundingClientRect();
    const br = btnEl.getBoundingClientRect();
    const cr = coneEl.getBoundingClientRect();

    const fly = document.createElement("div");
    fly.className = "ic-fly-scoop";
    fly.innerHTML = `<img src="${IMG_DIR}scoop-${flavor.id}.webp" alt="">`;
    fly.style.left = (br.left - sr.left + br.width / 2 - 34) + "px";
    fly.style.top  = (br.top - sr.top + br.height * 0.25) + "px";
    shopEl.appendChild(fly);

    const targetY = cr.top - sr.top + cr.height * (0.48 - scoops.length * 0.14);
    requestAnimationFrame(() => {
      fly.style.left = (cr.left - sr.left + cr.width / 2 - 34) + "px";
      fly.style.top  = targetY + "px";
      fly.style.transform = "scale(0.95)";
    });

    later(() => {
      fly.remove();
      scoops.push(flavor);
      eatMsLeft = MAX_EAT_MS;
      saidForIce = false;
      playScoopPlop();
      syncAllUI();
      coneEl.classList.add("bump");
      Game.burstAt(coneEl, flavor.ico);
      scooping = false;
      later(() => coneEl.classList.remove("bump"), 220);
    }, 390);
  }

  /* ==================== SCENE 2: INTERACTIVE TOPPING STATION ==================== */
  let station = null;

  function stopMotor() {
    if (!station || !station.motor) return;
    try {
      const m = station.motor, now = Game.audio().currentTime;
      m.g.gain.cancelScheduledValues(now);
      m.g.gain.setTargetAtTime(0.0001, now, 0.04);
      m.o.stop(now + 0.12);
    } catch (e) {}
    station.motor = null;
  }
  function startMotor() {
    if (!station || station.motor) return;
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain(), filt = ctx.createBiquadFilter();
      o.type = "triangle";
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(240, now + 0.4);
      filt.type = "lowpass"; filt.frequency.value = 540;
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.14, now + 0.08);
      o.connect(filt); filt.connect(g); g.connect(ctx.destination);
      o.start(now);
      station.motor = { o, g };
    } catch (e) {}
  }
  function playRattle() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.08);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "highpass"; filt.frequency.value = 2400 + Math.random() * 800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      src.connect(filt); filt.connect(g); g.connect(ctx.destination);
      src.start(now);
    } catch (e) {}
  }
  function playSquirt() {
    try {
      const ctx = Game.audio(), now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(480, now);
      o.frequency.exponentialRampToValueAtTime(180, now + 0.16);
      g.gain.setValueAtTime(0.2, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.19);
    } catch (e) {}
  }

  function closeStation() {
    stopMotor();
    if (station && station.raf) cancelAnimationFrame(station.raf);
    if (station && station.el) station.el.remove();
    if (root) {
      const decor = root.querySelector(".ic-decor");
      if (decor) decor.classList.remove("working");
      root.querySelectorAll(".ic-station-btn.in-use").forEach(b => b.classList.remove("in-use"));
    }
    station = null;
    working = false;
  }

  function spawnFallingSprinkles(stageEl, count = 7) {
    const cols = ["#ff4d79", "#ffd13b", "#4cd97b", "#45b6fe", "#b56bff", "#ff914d"];
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("div");
      sp.className = "ic-fall-sprinkle";
      sp.style.background = cols[Math.floor(Math.random() * cols.length)];
      sp.style.left = (43 + Math.random() * 14) + "%";
      sp.style.top = (28 + Math.random() * 8) + "%";
      sp.style.setProperty("--dx", (Math.random() * 76 - 38) + "px");
      sp.style.setProperty("--rot", (Math.random() * 260 - 130) + "deg");
      stageEl.appendChild(sp);
      later(() => sp.remove(), 700);
    }
  }

  function spawnDipSplashes(stageEl, count = 6) {
    for (let i = 0; i < count; i++) {
      const d = document.createElement("div");
      d.className = "ic-dip-splash";
      d.style.left = (46 + Math.random() * 8) + "%";
      d.style.top = "58%";
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const dist = 36 + Math.random() * 48;
      d.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      d.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      d.style.setProperty("--rot", "0deg");
      stageEl.appendChild(d);
      later(() => d.remove(), 680);
    }
  }

  function openStation(stInfo) {
    if (!alive || working || scoops.length === 0) return;
    working = true;

    const hints = {
      fluff:     "Hold på guf-maskinen for at sprøjte guf! 🍥",
      dip:       "Træk isen ned i chokoladen (eller tryk 3 gange)! 🍫",
      sprinkles: "Ryst krymmel-glasset (eller tryk på det)! ✨",
      sauce:     "Tryk 3 gange på flasken for at sprøjte sovs! 🍓"
    };

    const ov = document.createElement("div");
    ov.className = "ic-station";
    ov.innerHTML = `
      <button class="ic-st-close" type="button" aria-label="Luk"><svg viewBox="0 0 24 24" width="46%" height="46%" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
      <div class="ic-st-hint">${richHtml(hints[stInfo.id])}</div>
      <div class="ic-st-meter"><div class="ic-st-fill"></div></div>
      <div class="ic-st-stage">
        <div class="ic-st-stream"></div>
        <div class="ic-st-cone"></div>
        <div class="ic-st-tool"><img src="${IMG_DIR}station-${stInfo.id}.webp" alt="" draggable="false"></div>
        <div class="ic-hotspot"></div>
      </div>
    `;
    bindImgFallback(ov);
    const decorEl = root.querySelector(".ic-decor");
    const prevTag = decorEl.querySelector(".ic-decor-tag");
    if (prevTag) prevTag.classList.remove("show");
    decorEl.classList.add("working");
    const srcBtn = root.querySelector(`.ic-station-btn[data-station="${stInfo.id}"]`);
    if (srcBtn) srcBtn.classList.add("in-use");
    decorEl.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("open"));

    const stageEl  = ov.querySelector(".ic-st-stage");
    const streamEl = ov.querySelector(".ic-st-stream");
    const coneEl   = ov.querySelector(".ic-st-cone");
    const toolEl   = ov.querySelector(".ic-st-tool");
    const fillEl   = ov.querySelector(".ic-st-fill");
    const hintEl   = ov.querySelector(".ic-st-hint");
    const hotEl    = ov.querySelector(".ic-hotspot");

    const liveOpts = { [stInfo.id]: 0 };
    renderIce(coneEl, 1, liveOpts);

    if (stInfo.id === "fluff") {
      toolEl.style.left = "50%"; toolEl.style.top = "4%"; toolEl.style.transform = "translateX(-50%)";
      coneEl.style.left = "50%"; coneEl.style.bottom = "2%"; coneEl.style.transform = "translateX(-50%) scale(0.84)";
      streamEl.style.background = "linear-gradient(180deg, #ffc4dd, #ff99c2)";
      streamEl.style.top = "38%"; streamEl.style.height = "90px";
      hotEl.style.left  = "58%"; hotEl.style.top  = "26%";
    } else if (stInfo.id === "dip") {
      toolEl.style.left = "50%"; toolEl.style.bottom = "2%"; toolEl.style.transform = "translateX(-50%)";
      coneEl.style.left = "50%"; coneEl.style.top = "4%"; coneEl.style.transform = "translateX(-50%) rotate(180deg) scale(0.86)";
      coneEl.style.cursor = "grab"; coneEl.style.touchAction = "none";
      hotEl.style.left  = "50%"; hotEl.style.top  = "34%";
    } else if (stInfo.id === "sprinkles") {
      toolEl.style.left = "50%"; toolEl.style.top = "2%"; toolEl.style.transform = "translateX(-50%) rotate(150deg)";
      coneEl.style.left = "50%"; coneEl.style.bottom = "2%"; coneEl.style.transform = "translateX(-50%) scale(0.88)";
      hotEl.style.left  = "50%"; hotEl.style.top  = "26%";
    } else {
      toolEl.style.left = "50%"; toolEl.style.top = "2%"; toolEl.style.transform = "translateX(-50%) rotate(155deg)";
      coneEl.style.left = "50%"; coneEl.style.bottom = "2%"; coneEl.style.transform = "translateX(-50%) scale(0.88)";
      streamEl.style.background = "linear-gradient(180deg, #ff3b6b, #e8922d)";
      streamEl.style.top = "38%"; streamEl.style.height = "95px";
      hotEl.style.left  = "50%"; hotEl.style.top  = "26%";
    }

    station = { el: ov, id: stInfo.id, progress: 0, done: false, holding: false, raf: null, lastTime: 0, motor: null, drag: null, lastBurst: 0 };

    ov.querySelector(".ic-st-close").onclick = () => { Game.sfx.click(); closeStation(); };

    function completeStation() {
      if (!station || station.done) return;
      station.done = true;
      station.holding = false;
      stopMotor();
      streamEl.classList.remove("on");
      toolEl.classList.remove("swirling", "shaking", "squirt", "dragging");
      hotEl.classList.add("hide");

      toppings[stInfo.id] = true;
      renderIce(coneEl, 1);
      syncAllUI();
      setRichText(hintEl, stInfo.tag);
      Game.sfx.right();
      Game.burstAt(coneEl, stInfo.ico);

      later(() => {
        const tag = root.querySelector(".ic-decor-tag");
        if (tag) { setRichText(tag, stInfo.tag); tag.classList.add("show"); later(() => tag.classList.remove("show"), 1800); }
        closeStation();
      }, 950);
    }

    function setProgress(val) {
      if (!station || station.done) return;
      station.progress = Math.max(0, Math.min(100, val));
      fillEl.style.width = station.progress + "%";
      liveOpts[stInfo.id] = station.progress / 100;
      renderIce(coneEl, 1, liveOpts);
      if (station.progress >= 100) completeStation();
    }

    if (stInfo.id === "fluff") {
      const tick = (ts) => {
        if (!station || !alive || station.done) return;
        if (station.holding) {
          const dt = station.lastTime ? Math.min(0.08, (ts - station.lastTime) / 1000) : 0.016;
          station.lastTime = ts;
          setProgress(station.progress + dt * 62);
          if (ts - station.lastBurst > 280) {
            station.lastBurst = ts;
            Game.burstAt(coneEl, "🍥");
          }
          if (station && station.holding && !station.done) station.raf = requestAnimationFrame(tick);
        }
      };
      const startHold = (e) => {
        if (!station || station.done) return;
        e.preventDefault();
        try { toolEl.setPointerCapture(e.pointerId); } catch (_) {}
        station.holding = true; station.lastTime = 0;
        toolEl.classList.add("swirling"); streamEl.classList.add("on"); hotEl.classList.add("hide");
        startMotor();
        station.raf = requestAnimationFrame(tick);
      };
      const endHold = (e) => {
        if (!station || station.done) return;
        try { if (e && e.pointerId != null) toolEl.releasePointerCapture(e.pointerId); } catch (_) {}
        station.holding = false;
        toolEl.classList.remove("swirling"); streamEl.classList.remove("on");
        stopMotor();
        hotEl.classList.remove("hide");
      };
      toolEl.addEventListener("pointerdown", startHold);
      toolEl.addEventListener("pointerup", endHold);
      toolEl.addEventListener("pointercancel", endHold);
    } else if (stInfo.id === "dip") {
      const doDipStep = (amt) => {
        if (!station || station.done) return;
        Game.tone([260, 380], 0.08, "sine");
        spawnDipSplashes(stageEl, 6);
        setProgress(station.progress + amt);
      };
      const onDown = (e) => {
        if (!station || station.done) return;
        e.preventDefault();
        try { coneEl.setPointerCapture(e.pointerId); } catch (_) {}
        coneEl.classList.add("dragging"); hotEl.classList.add("hide");
        station.drag = { id: e.pointerId, sy: e.clientY, dipped: false };
      };
      const onMove = (e) => {
        if (!station || !station.drag || e.pointerId !== station.drag.id || station.done) return;
        const dy = Math.max(-10, Math.min(130, e.clientY - station.drag.sy));
        coneEl.style.transform = `translateX(-50%) translateY(${dy}px) rotate(180deg) scale(0.86)`;
        if (dy > 75 && !station.drag.dipped) {
          station.drag.dipped = true;
          doDipStep(100);
        }
      };
      const onUp = (e) => {
        if (!station || !station.drag || e.pointerId !== station.drag.id) return;
        const dipped = station.drag.dipped;
        try { coneEl.releasePointerCapture(e.pointerId); } catch (_) {}
        station.drag = null;
        coneEl.classList.remove("dragging");
        coneEl.style.transform = "translateX(-50%) rotate(180deg) scale(0.86)";
        if (!dipped) doDipStep(34);
      };
      coneEl.addEventListener("pointerdown", onDown);
      coneEl.addEventListener("pointermove", onMove);
      coneEl.addEventListener("pointerup", onUp);
      coneEl.addEventListener("pointercancel", onUp);
      toolEl.addEventListener("pointerdown", () => doDipStep(34));
    } else if (stInfo.id === "sprinkles") {
      const doShake = (amt) => {
        if (!station || station.done) return;
        playRattle();
        toolEl.classList.remove("shaking"); void toolEl.offsetWidth; toolEl.classList.add("shaking");
        spawnFallingSprinkles(stageEl, 8);
        setProgress(station.progress + amt);
      };
      toolEl.addEventListener("pointerdown", (e) => {
        if (!station || station.done) return;
        e.preventDefault();
        try { toolEl.setPointerCapture(e.pointerId); } catch (_) {}
        toolEl.classList.add("dragging"); hotEl.classList.add("hide");
        station.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
      });
      toolEl.addEventListener("pointermove", (e) => {
        if (!station || !station.drag || e.pointerId !== station.drag.id || station.done) return;
        const dx = Math.max(-75, Math.min(75, e.clientX - station.drag.sx));
        const dy = Math.max(-45, Math.min(45, e.clientY - station.drag.sy));
        toolEl.style.transform = `translate(calc(-50% + ${dx}px), ${dy}px) rotate(${150 + dx * 0.25}deg)`;
        if (Math.hypot(e.clientX - station.drag.lx, e.clientY - station.drag.ly) > 48) {
          station.drag.lx = e.clientX; station.drag.ly = e.clientY;
          station.drag.moved = true;
          doShake(16);
        }
      });
      const endShake = (e) => {
        if (!station || !station.drag || e.pointerId !== station.drag.id) return;
        const moved = station.drag.moved;
        try { toolEl.releasePointerCapture(e.pointerId); } catch (_) {}
        station.drag = null;
        toolEl.classList.remove("dragging");
        toolEl.style.transform = "translateX(-50%) rotate(150deg)";
        if (!moved) doShake(26);
      };
      toolEl.addEventListener("pointerup", endShake);
      toolEl.addEventListener("pointercancel", endShake);
    } else {
      toolEl.addEventListener("pointerdown", (e) => {
        if (!station || station.done) return;
        e.preventDefault();
        hotEl.classList.add("hide");
        playSquirt();
        toolEl.classList.remove("squirt"); void toolEl.offsetWidth; toolEl.classList.add("squirt");
        streamEl.classList.add("on");
        later(() => streamEl && streamEl.classList.remove("on"), 260);
        Game.burstAt(coneEl, "🍓");
        setProgress(station.progress + 34);
      });
    }
  }

  /* ==================== SCENE 3: PETS, LICKING & SVG EFFECTS ==================== */
  function setPose(pet, pose) {
    const img = root.querySelector(`#ic-img-${pet}`);
    if (img) img.src = `${PET_INFO[pet].dir}${pet}-${pose}.webp`;
  }
  function clearPetOverlays(slot) {
    if (!slot) return;
    slot.querySelectorAll(".ic-flame, .ic-steam, .ic-sweat, .ic-icecube, .ic-moon, .ic-zigs, .ic-mustache").forEach(el => el.remove());
  }
  function clearPetLoops(pet) {
    if (!petTimers[pet]) return;
    if (petTimers[pet].loop) { clearInterval(petTimers[pet].loop); petTimers[pet].loop = null; }
    if (petTimers[pet].alt)  { clearInterval(petTimers[pet].alt);  petTimers[pet].alt  = null; }
    if (petTimers[pet].calm) { clearTimeout(petTimers[pet].calm);  petTimers[pet].calm = null; }
  }
  function calmPet(pet) {
    if (!alive) return;
    clearPetLoops(pet);
    const slot = root.querySelector(`#ic-pet-${pet}`);
    if (!slot) return;
    const ice = slot.querySelector(".ic-icecube");
    if (ice && !ice.classList.contains("melt")) {
      ice.classList.add("melt");
      later(() => ice.remove(), 440);
    }
    slot.querySelectorAll(".ic-flame, .ic-steam, .ic-sweat, .ic-moon, .ic-zigs, .ic-mustache").forEach(el => el.remove());
    const sideCls = slot.classList.contains("right") ? " right" : "";
    const eager = slot.classList.contains("eager") ? " eager" : "";
    slot.className = "ic-pet" + sideCls + eager;
    setPose(pet, "idle");
  }

  function showTag(pet, text) {
    const el = root.querySelector(`#ic-tag-${pet}`);
    if (!el) return;
    setRichText(el, text); el.classList.add("show");
    clearTimeout(petTimers[pet].tag);
    petTimers[pet].tag = later(() => el.classList.remove("show"), 2800);
  }
  function showBanner(text) {
    const el = root.querySelector(".ic-banner");
    if (!el) return;
    setRichText(el, text); el.classList.add("show");
    clearTimeout(petTimers.banner);
    petTimers.banner = later(() => el.classList.remove("show"), 3200);
  }

  function spawnFluffMustache(slot) {
    const el = document.createElement("div");
    el.className = "ic-mustache";
    el.innerHTML = `<svg viewBox="0 0 120 46">
      <path d="M12 24 C10 14 26 8 38 15 C45 7 56 8 60 16 C64 8 75 7 82 15 C94 8 110 14 108 24 C112 34 94 40 78 32 C68 38 52 38 42 32 C26 40 8 34 12 24 Z"
            fill="#ffb7d5"/>
      <path d="M24 18 Q36 12 46 18 M74 18 Q84 12 96 18" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
    slot.appendChild(el);
  }
  function spawnFireBreath(slot) {
    const el = document.createElement("div"); el.className = "ic-flame";
    el.innerHTML = `<svg viewBox="0 0 160 180">
      <path d="M80 172 C32 166 10 124 22 76 C30 46 56 34 62 10 C82 28 92 48 92 64 C104 48 112 28 110 16 C138 42 152 84 140 124 C130 156 108 174 80 172 Z" fill="#ff5238"/>
      <path d="M80 168 C46 162 32 128 42 90 C48 68 64 58 70 36 C84 52 90 68 90 80 C98 68 104 54 104 46 C122 66 130 100 120 130 C112 154 98 168 80 168 Z" fill="#ff9f2e"/>
      <path d="M80 164 C60 160 52 136 60 112 C66 96 74 88 80 70 C92 86 102 104 100 130 C98 150 90 164 80 164 Z" fill="#fff066"/>
    </svg>`;
    slot.appendChild(el); later(() => el.remove(), 1700);
  }
  function spawnEarSteam(slot) {
    const cloudSvg = `<svg viewBox="0 0 70 50"><path d="M18 42 C8 42 4 34 8 26 C6 18 14 10 24 12 C30 4 46 4 50 14 C60 14 66 24 62 32 C64 38 58 42 50 42 Z" fill="#ffffff" opacity="0.92"/></svg>`;
    ["left", "right"].forEach(side => {
      const s = document.createElement("div"); s.className = "ic-steam " + side; s.innerHTML = cloudSvg;
      slot.appendChild(s); later(() => s.remove(), 1200);
    });
    const sw = document.createElement("div"); sw.className = "ic-sweat";
    sw.innerHTML = `<svg viewBox="0 0 28 36"><path d="M14 2 C14 2 26 16 26 24 C26 30 20 35 14 35 C8 35 2 30 2 24 C2 16 14 2 14 2 Z" fill="#7dd6ff"/></svg>`;
    slot.appendChild(sw); later(() => sw.remove(), 900);
  }
  function spawnIceCube(slot, pet) {
    const el = document.createElement("div"); el.className = "ic-icecube";
    el.innerHTML = `<svg viewBox="0 0 220 220">
      <rect x="14" y="14" width="192" height="192" rx="30" fill="rgba(160, 232, 255, 0.42)" stroke="rgba(255, 255, 255, 0.92)" stroke-width="6"/>
      <path d="M36 68 L74 30 L102 30 L36 96 Z" fill="rgba(255, 255, 255, 0.62)"/>
      <path d="M36 118 L124 30 L140 30 L36 134 Z" fill="rgba(255, 255, 255, 0.34)"/>
    </svg>`;
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      Game.tone([1200, 900, 1500], 0.05, "triangle");
      spawnSvgFly(slot, "ice", 8);
      el.classList.add("melt");
      later(() => el.remove(), 420);
      calmPet(pet);
    });
    slot.appendChild(el);
  }
  function spawnSleepMoon(slot) {
    const el = document.createElement("div"); el.className = "ic-moon";
    el.innerHTML = `<svg viewBox="0 0 80 80"><path d="M46 12 C28 14 16 30 18 48 C20 64 36 74 52 70 C60 68 66 63 70 56 C56 60 40 52 38 36 C36 26 40 18 46 12 Z" fill="#ffe47a"/></svg>`;
    slot.appendChild(el);
  }
  function spawnSleepZ(slot) {
    const fx = root.querySelector(".ic-fx");
    const r = slot.getBoundingClientRect(), sr = root.querySelector(".ic-patio").getBoundingClientRect();
    const el = document.createElement("div"); el.className = "ic-svg-riser";
    const sz = 24 + Math.random() * 14;
    el.style.width = sz + "px"; el.style.height = sz + "px";
    el.style.left = (r.left - sr.left + r.width * (0.42 + Math.random() * 0.25)) + "px";
    el.style.top  = (r.top - sr.top + r.height * 0.24) + "px";
    el.style.setProperty("--dx", (18 + Math.random() * 34) + "px");
    el.innerHTML = `<svg viewBox="0 0 40 40"><path d="M8 10 H32 L10 30 H32" fill="none" stroke="#8a6be8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    fx.appendChild(el); later(() => el.remove(), 2450);
  }
  function spawnSourZigs(slot) {
    const el = document.createElement("div"); el.className = "ic-zigs";
    el.innerHTML = `<svg viewBox="0 0 240 160">
      <path d="M24 38 L10 54 L26 68 L12 84" fill="none" stroke="#ffcf24" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M216 38 L230 54 L214 68 L228 84" fill="none" stroke="#ffcf24" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
    slot.appendChild(el);
  }
  function spawnSvgFly(slot, kind, count = 7) {
    const fx = root.querySelector(".ic-fx");
    const r = slot.getBoundingClientRect(), sr = root.querySelector(".ic-patio").getBoundingClientRect();
    const cx = r.left - sr.left + r.width / 2, cy = r.top - sr.top + r.height * 0.42;
    const shapes = {
      sugar: [
        `<svg viewBox="0 0 36 36"><path d="M18 2 L22 13 L34 14 L25 22 L28 34 L18 27 L8 34 L11 22 L2 14 L14 13 Z" fill="#ffd93d"/></svg>`,
        `<svg viewBox="0 0 36 36"><path d="M20 2 L8 20 H18 L15 34 L28 16 H18 Z" fill="#ff66b5"/></svg>`
      ],
      sour: [
        `<svg viewBox="0 0 28 36"><path d="M14 2 C14 2 26 16 26 24 C26 30 20 35 14 35 C8 35 2 30 2 24 C2 16 14 2 14 2 Z" fill="#ffe135"/></svg>`
      ],
      ice: [
        `<svg viewBox="0 0 32 32"><polygon points="16,2 28,12 22,30 6,24 4,10" fill="#a8ecff" stroke="#ffffff" stroke-width="2.5"/></svg>`
      ]
    };
    const list = shapes[kind] || shapes.sugar;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div"); p.className = "ic-fly";
      const sz = 22 + Math.random() * 14;
      p.style.width = sz + "px"; p.style.height = sz + "px"; p.innerHTML = list[i % list.length];
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = 62 + Math.random() * 95;
      p.style.left = cx + "px"; p.style.top = cy + "px";
      p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      p.style.setProperty("--dy", (Math.sin(ang) * dist - 24) + "px");
      p.style.setProperty("--rot", (Math.random() * 160 - 80) + "deg");
      fx.appendChild(p); later(() => p.remove(), 1000);
    }
  }
  function spawnRiser(petEl, symbol) {
    const fx = root.querySelector(".ic-fx");
    const r = petEl.getBoundingClientRect(), sr = root.querySelector(".ic-patio").getBoundingClientRect();
    const el = document.createElement("div"); el.className = "ic-riser";
    if (EMOJI_SVG[symbol]) setIcon(el, EMOJI_SVG[symbol], symbol);
    else el.textContent = symbol;
    el.style.left = (r.left - sr.left + r.width * (0.28 + Math.random() * 0.44)) + "px";
    el.style.top  = (r.top - sr.top + r.height * 0.25) + "px";
    el.style.setProperty("--dx", (Math.random() * 60 - 30) + "px");
    fx.appendChild(el); later(() => el.remove(), 2450);
  }
  function spawnBubble(petEl, rainbow) {
    const fx = root.querySelector(".ic-fx");
    const r = petEl.getBoundingClientRect(), sr = root.querySelector(".ic-patio").getBoundingClientRect();
    const b = document.createElement("div"); b.className = "ic-bubble";
    if (rainbow) {
      const cols = ["rgba(255,110,160,0.55)","rgba(255,220,90,0.55)","rgba(100,235,140,0.55)","rgba(110,180,255,0.55)"];
      b.style.setProperty("--bcol", cols[Math.floor(Math.random() * cols.length)]);
    }
    b.style.left = (r.left - sr.left + r.width * (0.32 + Math.random() * 0.36)) + "px";
    b.style.top  = (r.top - sr.top + r.height * 0.45) + "px";
    b.style.setProperty("--sway", (Math.random() * 60 - 30) + "px");
    b.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      Game.tone([523, 587, 659, 784, 880, 1047][Math.floor(Math.random() * 6)], 0.07, "sine");
      Game.burstAt(b, "🫧"); b.remove();
    });
    fx.appendChild(b); later(() => b.remove(), 4300);
  }

  function renderGuests() {
    const row = root.querySelector(".ic-row");
    const [p1, p2] = currentPets();
    row.innerHTML = [p1, p2].map((pet, idx) => `
      <div class="ic-pet${idx === 1 ? " right" : ""}" id="ic-pet-${pet}" data-pet="${pet}" role="button" aria-label="${PET_INFO[pet].name}">
        <div class="ic-tag" id="ic-tag-${pet}"></div>
        <div class="ic-shadow"></div>
        <div class="ic-motion"><img class="ic-img" id="ic-img-${pet}" src="${PET_INFO[pet].dir}${pet}-idle.webp" alt="${PET_INFO[pet].name}" draggable="false"></div>
      </div>
    `).join("");
    [p1, p2].forEach(pet => {
      root.querySelector(`#ic-pet-${pet}`).onclick = () => onPetTap(pet);
    });
  }

  function onPetTap(pet) {
    if (!alive || lickingPet[pet]) return;
    const slot = root.querySelector(`#ic-pet-${pet}`);
    const info = PET_INFO[pet];
    Game.tone(info.tone, 0.08, "triangle");
    showTag(pet, info.tag);
    Game.say(info.say, null, info.key);
    Game.burstAt(slot, "💖");
    if (scoops.length > 0 && eatMsLeft > 0) {
      const cone = root.querySelector(".ic-cone");
      if (cone && !dragState) {
        cone.classList.remove("nudge"); void cone.offsetWidth; cone.classList.add("nudge");
        later(() => cone.classList.remove("nudge"), 520);
      }
    }
  }

  function updatePatioConeEat(eatFrac) {
    const cone = root.querySelector(".ic-cone");
    if (!cone) return;
    const n = scoops.length;
    const scoopEls = cone.querySelectorAll(".ic-layer-scoop");
    scoopEls.forEach((el, i) => {
      const startF = (i / n) * 0.88;
      const endF = ((i + 1) / n) * 0.88;
      const sScale = Math.max(0, Math.min(1, (eatFrac - startF) / Math.max(0.05, endF - startF)));
      const tilt = [-2.5, 2.2, -1.5][i % 3];
      el.style.transform = `translateX(-50%) rotate(${tilt}deg) scale(${sScale.toFixed(3)})`;
      el.style.opacity = sScale <= 0.04 ? "0" : "1";
    });
    const showDec = eatFrac > 0.80 && n > 0;
    cone.querySelectorAll(".ic-layer-overlay, .ic-layer-topper").forEach(el => {
      el.style.opacity = showDec ? "1" : "0";
    });
  }

  function stopLicking(pet, applyReaction) {
    if (lickRaf) { cancelAnimationFrame(lickRaf); lickRaf = null; }
    if (activeLickPet === pet) activeLickPet = null;
    const slot = root && root.querySelector(`#ic-pet-${pet}`);
    if (slot) slot.classList.remove("drinking");
    lickingPet[pet] = false;
    const snap = lickSnapshot;
    if (applyReaction && snap && snap.scoops.length > 0) {
      applyIceReaction(pet, snap);
    }
    syncAllUI();
  }

  function startLicking(pet) {
    if (!alive || scoops.length === 0 || eatMsLeft <= 0 || lickingPet[pet]) return;
    if (activeLickPet && activeLickPet !== pet) stopLicking(activeLickPet, true);

    const slot = root.querySelector(`#ic-pet-${pet}`);
    activeLickPet = pet;
    lickSnapshot = { base, scoops: [...scoops], toppings: Object.assign({}, toppings) };
    lickingPet[pet] = true;
    slot.classList.add("drinking");
    setPose(pet, "drink");
    playLickSound();

    let lastTick = performance.now();
    let lastLick = lastTick;
    syncAllUI();

    const tick = (now) => {
      if (!alive || activeLickPet !== pet) return;
      const dt = Math.min(now - lastTick, 100);
      lastTick = now;
      eatMsLeft = Math.max(0, eatMsLeft - dt);
      updatePatioConeEat(Math.max(0, eatMsLeft / MAX_EAT_MS));

      if (now - lastLick >= 340 && eatMsLeft > 0) {
        lastLick = now;
        playLickSound();
      }
      if (eatMsLeft <= 0) {
        playCrunchSound();
        scoops = [];
        toppings = { fluff: false, dip: false, sprinkles: false, sauce: false, topper: null };
        const cone = root.querySelector(".ic-cone");
        if (dragState && cone) {
          try { cone.releasePointerCapture(dragState.id); } catch (_) {}
          cone.classList.remove("dragging");
          dragState = null;
        }
        if (cone) { cone.style.left = "50%"; cone.style.bottom = ""; cone.style.transform = ""; }
        root.querySelectorAll(".ic-pet").forEach(el => el.classList.remove("drop-over"));
        stopLicking(pet, true);
        return;
      }
      lickRaf = requestAnimationFrame(tick);
    };
    lickRaf = requestAnimationFrame(tick);
  }

  function applyIceReaction(pet, snap) {
    const slot = root.querySelector(`#ic-pet-${pet}`);
    if (!slot) return;
    clearPetLoops(pet);
    clearPetOverlays(slot);
    const ids = new Set(snap.scoops.map(s => s.id));
    const primary = snap.scoops[snap.scoops.length - 1];
    const isRb = ids.size >= 3;

    const sideCls = slot.classList.contains("right") ? " right" : "";
    slot.className = "ic-pet" + sideCls;

    let comboId = null, comboName = null, comboKey = null, comboSay = null, comboTag = null, emitterChars = null;

    if (snap.base === "cone" && ids.has("strawberry") && snap.toppings.fluff && snap.toppings.topper === "marshmallow") {
      slot.classList.add("ic-mot-happy", "ic-col-pink");
      comboId = "classic"; comboName = "🍦 Gammeldags Isvaffel!"; comboKey = "ice-combo-classic";
      comboSay = "Juhuu! En ægte gammeldags isvaffel med guf og flødebolle!"; comboTag = "GAMMELDAGS! 🍦";
      emitterChars = ["💖", "🍦"];
    } else if (ids.has("blueberry") && ids.has("chili")) {
      slot.classList.add("ic-mot-float");
      comboId = "steam"; comboName = "☁️ Iskold Damp-sky!"; comboKey = "ice-combo-steam";
      comboSay = "Pssssht! Iskold blåbær og varm chili laver en damp-sky!"; comboTag = "DAMP-SKY! ☁️💨";
      emitterChars = ["☁️", "💨"];
    } else if (ids.has("lemon") && (ids.has("strawberry") || ids.has("chocolate"))) {
      slot.classList.add("ic-mot-sugar");
      comboId = "soursweet"; comboName = "⚡ Sur-sød Is-eksplosion!"; comboKey = "ice-combo-soursweet";
      comboSay = "Uuuuh-wiiii! Sur citron og sød is på samme tid!"; comboTag = "SUR-SØD! 🍋🍓";
      let t = false;
      petTimers[pet].alt = every(() => { t = !t; setPose(pet, t ? "sour" : "happy"); }, 420);
    } else if (ids.has("vanilla") && ids.has("chocolate")) {
      slot.classList.add("ic-mot-sleepbounce", "ic-col-sleepy");
      comboId = "sleepbounce"; comboName = "💤 Søvnig Choko-hop!"; comboKey = "ice-combo-sleepbounce";
      comboSay = "Gaaab... boing! Vanilje og chokolade hopper i søvne!"; comboTag = "SOVE-HOP! 💤⚡";
      emitterChars = ["💤", "⭐"];
    } else if (ids.has("bubblegum") && ids.has("licorice")) {
      slot.classList.add("ic-yoyo", "ic-mot-float");
      comboId = "bubblebounce"; comboName = "🫧 Boble-lakrids Hop!"; comboKey = "ice-combo-bubblebounce";
      comboSay = "Plop-boing! Bobler og lakrids i vildt hop!"; comboTag = "BOBLE-BOING! 🫧";
    } else {
      if (ids.has("licorice")) slot.classList.add("ic-yoyo");
      const lastMot = [...snap.scoops].reverse().find(d => d.motFx);
      if (lastMot) slot.classList.add(lastMot.motFx);
      const lastCol = [...snap.scoops].reverse().find(d => d.colFx);
      if (lastCol) slot.classList.add(lastCol.colFx);
    }

    if (isRb) {
      slot.classList.remove("ic-col-sour","ic-col-pink","ic-col-choco","ic-col-spicy","ic-col-cold","ic-col-licorice","ic-col-sleepy");
      slot.classList.add("ic-rainbow");
      if (!comboId) {
        comboId = "rainbow"; comboName = "🌈 Kæmpe Regnbue-is!"; comboKey = "ice-combo-rainbow";
        comboSay = "Wow! En kæmpe regnbue-is med tre kugler!"; comboTag = "REGNBUE-IS! 🌈";
      }
    }

    if (!petTimers[pet].alt) {
      if (ids.has("chili") && !ids.has("blueberry")) setPose(pet, "drink");
      else if (ids.has("vanilla") && !ids.has("lemon")) setPose(pet, "sleepy");
      else if (ids.has("lemon") || ids.has("blueberry")) setPose(pet, "sour");
      else setPose(pet, primary.pose);
    }

    if (snap.toppings.fluff) spawnFluffMustache(slot);
    if (snap.toppings.sprinkles) Game.burstAt(slot, "✨");

    if (ids.has("bubblegum")) {
      spawnBubble(slot, isRb);
      petTimers[pet].loop = every(() => spawnBubble(slot, isRb), 820);
    } else if (ids.has("chili") && !ids.has("blueberry")) {
      spawnFireBreath(slot);
      later(() => {
        if (!slot.classList.contains("ic-mot-spicy")) return;
        setPose(pet, "sour");
        playKettleWhistle();
        spawnEarSteam(slot);
        petTimers[pet].loop = every(() => spawnEarSteam(slot), 820);
      }, 1450);
    } else if (ids.has("blueberry") && !ids.has("chili")) {
      spawnIceCube(slot, pet);
      spawnSvgFly(slot, "ice", 6);
    } else if (ids.has("vanilla")) {
      spawnSleepMoon(slot);
      spawnSleepZ(slot);
      petTimers[pet].loop = every(() => spawnSleepZ(slot), 950);
    } else if (ids.has("lemon")) {
      spawnSourZigs(slot);
      spawnSvgFly(slot, "sour", 8);
      petTimers[pet].loop = every(() => spawnSvgFly(slot, "sour", 4), 1100);
    } else if (ids.has("chocolate")) {
      spawnSvgFly(slot, "sugar", 9);
      petTimers[pet].loop = every(() => spawnSvgFly(slot, "sugar", 5), 900);
    } else if (emitterChars) {
      let k = 0;
      spawnRiser(slot, emitterChars[0]);
      petTimers[pet].loop = every(() => spawnRiser(slot, emitterChars[++k % emitterChars.length]), 720);
    } else {
      spawnRiser(slot, "💖");
      petTimers[pet].loop = every(() => spawnRiser(slot, "💖"), 850);
    }

    saved.served = (saved.served || 0) + 1;
    let foundAllNow = false;
    if (comboId && !saved.combos.includes(comboId)) {
      saved.combos.push(comboId);
      renderStars();
      if (saved.combos.length === COMBO_IDS.length) foundAllNow = true;
    }
    saveState();

    playSfx(comboId ? "combo" : primary.sfx);
    Game.burstAt(slot, isRb ? "🌈" : primary.ico);
    showTag(pet, comboTag || (snap.scoops.length > 1 ? `MIX! ${snap.scoops.map(d => d.ico).join("")}` : primary.tag));
    if (comboName) showBanner(comboName);

    if (!saidForIce || foundAllNow) {
      saidForIce = true;
      const sayKey = foundAllNow ? [comboKey, "ice-all-combos"] : (comboKey || primary.key);
      const sayTxt = foundAllNow ? `${comboSay} Fantastisk! Du har fundet alle de hemmelige is-blandinger!` : (comboSay || primary.say);
      Game.say(sayTxt, null, sayKey);
    }

    const dur = ids.has("bubblegum") ? 8200 : 6500;
    petTimers[pet].calm = later(() => calmPet(pet), dur);
  }

  function swapGuests() {
    if (!alive) return;
    if (activeLickPet) stopLicking(activeLickPet, false);
    Object.keys(PET_INFO).forEach(p => { clearPetLoops(p); lickingPet[p] = false; });
    const fx = root.querySelector(".ic-fx");
    if (fx) fx.innerHTML = "";
    root.querySelector(".ic-banner").classList.remove("show");
    guestPairIdx = (guestPairIdx + 1) % GUEST_PAIRS.length;
    renderGuests();
    renderServeIcons();
    playBellChime();
    Game.say("Ding-dong! Nye venner på besøg!", null, "ice-new-friends");
    syncAllUI();
  }

  function wipePets() {
    if (!alive) return;
    if (activeLickPet) stopLicking(activeLickPet, false);
    Object.keys(PET_INFO).forEach(p => { lickingPet[p] = false; });
    const fx = root.querySelector(".ic-fx");
    if (fx) fx.innerHTML = "";
    root.querySelector(".ic-banner").classList.remove("show");
    currentPets().forEach(pet => {
      calmPet(pet);
      showTag(pet, "Ren snude! 🧻");
    });
    Game.tone([440, 554, 659], 0.08, "sine");
    Game.say("Sådan! Rene snuder igen!", null, "ice-napkin");
    syncAllUI();
  }

  /* Drag ice cream onto a pet to lick */
  function petAtPoint(x, y) {
    for (const pet of currentPets()) {
      const el = root.querySelector(`#ic-pet-${pet}`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return pet;
    }
    return null;
  }
  function onConeDown(e) {
    if (!alive || scoops.length === 0 || eatMsLeft <= 0) return;
    const cone = root.querySelector(".ic-cone");
    const sr = root.querySelector(".ic-patio").getBoundingClientRect();
    cone.setPointerCapture(e.pointerId);
    cone.classList.remove("ready", "nudge");
    cone.classList.add("dragging");
    dragState = { id: e.pointerId, sr };
    moveCone(e);
  }
  function moveCone(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    const cone = root.querySelector(".ic-cone");
    const sr = dragState.sr;
    const hit = petAtPoint(e.clientX, e.clientY);
    const [p1, p2] = currentPets();
    const tilt = hit === p1 ? -22 : hit === p2 ? 22 : 0;

    cone.style.left = (e.clientX - sr.left) + "px";
    cone.style.bottom = (sr.bottom - e.clientY - 40) + "px";
    cone.style.transform = `translateX(-50%) rotate(${tilt}deg) scale(1.06)`;

    currentPets().forEach(pet => {
      const el = root.querySelector(`#ic-pet-${pet}`);
      if (el) el.classList.toggle("drop-over", pet === hit);
    });
    if (hit !== activeLickPet) {
      if (activeLickPet) stopLicking(activeLickPet, true);
      if (hit && eatMsLeft > 0) startLicking(hit);
    }
  }
  function onConeUp(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    const cone = root.querySelector(".ic-cone");
    try { cone.releasePointerCapture(e.pointerId); } catch (_) {}
    cone.classList.remove("dragging");
    dragState = null;
    if (activeLickPet) stopLicking(activeLickPet, true);
    currentPets().forEach(pet => {
      const el = root.querySelector(`#ic-pet-${pet}`);
      if (el) el.classList.remove("drop-over");
    });
    cone.style.left = "50%"; cone.style.bottom = ""; cone.style.transform = "";
    syncAllUI();
  }

  /* ==================== BUILD SHELF (1 ROW ON IPAD, 2 ROWS ON PHONE) ==================== */
  function buildShelves() {
    const wrap = root.querySelector(".ic-shelves");
    wrap.innerHTML = "";
    const narrow = window.innerWidth <= 720;
    const groups = narrow ? [FLAVORS.slice(0, 4), FLAVORS.slice(4, 8)] : [FLAVORS];
    groups.forEach(group => {
      const row = document.createElement("div");
      row.className = "ic-shelf";
      group.forEach(f => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ic-tub";
        b.setAttribute("aria-label", f.label);
        b.dataset.flavor = f.id;
        b.innerHTML = `<span class="ic-label">${f.label}</span><img src="${IMG_DIR}tub-${f.id}.webp" alt="" draggable="false">`;
        b.onclick = () => addScoop(f, b);
        row.appendChild(b);
      });
      wrap.appendChild(row);
    });
  }

  let onResize;

  Game.register({
    id: "ice-cream-shop",
    name: "Isboden",
    icon: "🍦",
    color: "#ffd6ec",
    start(r) {
      Game.preload(ALL_KEYS);
      preloadUrls(Object.values(EMOJI_SVG));
      ["bg-counter.webp", "bg-beach.webp"].forEach(f => { const i = new Image(); i.src = `${IMG_DIR}${f}`; });
      BASES.forEach(b => {
        const i1 = new Image(); i1.src = `${IMG_DIR}base-${b.id}.webp`;
        const i2 = new Image(); i2.src = `${IMG_DIR}base-${b.id}-front.webp`;
      });
      FLAVORS.forEach(f => {
        const i1 = new Image(); i1.src = `${IMG_DIR}tub-${f.id}.webp`;
        const i2 = new Image(); i2.src = `${IMG_DIR}scoop-${f.id}.webp`;
      });
      STATIONS.forEach(s => {
        const i1 = new Image(); i1.src = `${IMG_DIR}station-${s.id}.webp`;
        const i2 = new Image(); i2.src = `${IMG_DIR}overlay-${s.id}.webp`;
      });
      TOPPERS.forEach(t => { const i = new Image(); i.src = `${IMG_DIR}top-${t.id}.webp`; });
      Object.entries(PET_INFO).forEach(([p, info]) => {
        ["idle", "drink", "happy", "sour", "sleepy"].forEach(m => { const i = new Image(); i.src = `${info.dir}${p}-${m}.webp`; });
      });

      alive = true; timers = []; intervals = [];
      base = "cone"; scoops = [];
      toppings = { fluff: false, dip: false, sprinkles: false, sauce: false, topper: null };
      eatMsLeft = 0; saidForIce = false; saidDecorIntro = false; saidPatioIntro = false;
      scooping = false; working = false; scene = "shop"; dragState = null;
      activeLickPet = null; lickRaf = null; lickSnapshot = null;
      Object.keys(PET_INFO).forEach(p => { lickingPet[p] = false; });
      saved = loadSaved();

      r.innerHTML = `
        <div class="ic-root">
          <div class="ic-top">
            <div class="ic-stars" aria-label="Hemmelige is-blandinger"></div>
            <button class="ic-pill ic-btn-back" type="button" hidden aria-label="Tilbage til disken">${imgTag(EMOJI_SVG["🍦"], "🍦")} Disk</button>
            <button class="ic-pill ic-btn-swap" type="button" hidden aria-label="Skift venner">${imgTag(EMOJI_SVG["🔔"], "🔔")} Venner</button>
            <button class="ic-pill ic-btn-napkin" type="button" hidden aria-label="Tør snuder med serviet">${imgTag(EMOJI_SVG["🧻"], "🧻")} Serviet</button>
          </div>

          <!-- SCENE 1: COUNTER -->
          <div class="ic-view ic-shop">
            <div class="ic-shelves"></div>
            <div class="ic-counter">
              <div class="ic-bases">
                ${BASES.map(b => `<button class="ic-base-btn" type="button" data-base="${b.id}" aria-label="${b.label}"><img src="${IMG_DIR}base-${b.id}.webp" alt="" draggable="false"></button>`).join("")}
                <button class="ic-rinse hide" type="button" aria-label="Ryd isen">${imgTag(EMOJI_SVG["🗑️"], "🗑️")}</button>
              </div>
              <div class="ic-preview-cone ic-shop-cone"></div>
              <button class="ic-next ic-to-decor hide" type="button" aria-label="Videre til pynt">
                <img src="${IMG_DIR}station-fluff.webp" alt="">
                <span class="arr">➜</span>
              </button>
            </div>
          </div>

          <!-- SCENE 2: DECORATING WORKSHOP -->
          <div class="ic-view ic-decor out-right">
            <div class="ic-stations-wrap">
              <div class="ic-stations">
                ${STATIONS.map(s => `
                  <button class="ic-station-btn" type="button" data-station="${s.id}" aria-label="${s.label}">
                    <span class="ic-station-check">✓</span>
                    <span class="ic-label">${s.label}</span>
                    <img src="${IMG_DIR}station-${s.id}.webp" alt="" draggable="false">
                  </button>
                `).join("")}
              </div>
            </div>
            <div class="ic-counter">
              <div class="ic-toppers">
                ${TOPPERS.map(t => `<button class="ic-topper-btn" type="button" data-topper="${t.id}" aria-label="${t.label}"><img src="${IMG_DIR}top-${t.id}.webp" alt="" draggable="false"></button>`).join("")}
              </div>
              <div class="ic-preview-cone ic-decor-cone">
                <div class="ic-decor-tag"></div>
                <div class="ic-decor-svg" style="width:100%;height:100%"></div>
              </div>
              <button class="ic-next ic-serve-patio" type="button" aria-label="Servér på terrassen"></button>
            </div>
          </div>

          <!-- SCENE 3: PATIO -->
          <div class="ic-view ic-patio out-right">
            <div class="ic-banner"></div>
            <div class="ic-row"></div>
            <div class="ic-cone empty" aria-label="Din is"></div>
            <button class="ic-new-ice" type="button" aria-label="Lav ny is">${imgTag(EMOJI_SVG["🍦"], "🍦")} Lav ny is!</button>
            <div class="ic-fx"></div>
          </div>
        </div>
      `;
      root = r.querySelector(".ic-root");
      bindImgFallback(root);
      alignShelf();
      renderStars();
      buildShelves();
      renderGuests();
      renderServeIcons();

      let lastNarrow = window.innerWidth <= 720;
      onResize = () => {
        alignShelf();
        const nowNarrow = window.innerWidth <= 720;
        if (nowNarrow !== lastNarrow) { lastNarrow = nowNarrow; buildShelves(); }
      };
      window.addEventListener("resize", onResize);

      root.querySelectorAll(".ic-base-btn").forEach(btn => {
        btn.onclick = () => {
          if (scooping) return;
          const b = BASES.find(x => x.id === btn.dataset.base);
          base = b.id;
          Game.sfx.click();
          Game.say(b.label + ".", null, b.key);
          syncAllUI();
        };
      });

      root.querySelector(".ic-rinse").onclick = () => {
        if (scooping) return;
        scoops = [];
        toppings = { fluff: false, dip: false, sprinkles: false, sauce: false, topper: null };
        eatMsLeft = 0;
        Game.tone([440, 330], 0.08, "sine");
        syncAllUI();
      };

      root.querySelector(".ic-to-decor").onclick = () => {
        if (scooping || scoops.length === 0) return;
        Game.sfx.click();
        goScene("decor");
      };

      root.querySelectorAll(".ic-station-btn").forEach(btn => {
        const s = STATIONS.find(x => x.id === btn.dataset.station);
        btn.onclick = () => openStation(s);
      });

      root.querySelectorAll(".ic-topper-btn").forEach(btn => {
        btn.onclick = () => {
          const t = TOPPERS.find(x => x.id === btn.dataset.topper);
          toppings.topper = toppings.topper === t.id ? null : t.id;
          Game.sfx.pop();
          if (toppings.topper) {
            Game.say(t.label + "!", null, t.key);
            Game.burstAt(root.querySelector(".ic-decor-cone"), "✨");
          }
          syncAllUI();
        };
      });

      root.querySelector(".ic-serve-patio").onclick = () => {
        if (working || scoops.length === 0) return;
        eatMsLeft = MAX_EAT_MS; saidForIce = false;
        Game.sfx.click();
        goScene("patio");
      };

      root.querySelector(".ic-btn-back").onclick = () => { Game.sfx.click(); goScene("shop"); };
      root.querySelector(".ic-new-ice").onclick = () => { Game.sfx.click(); goScene("shop"); };
      root.querySelector(".ic-btn-swap").onclick = swapGuests;
      root.querySelector(".ic-btn-napkin").onclick = wipePets;

      const cone = root.querySelector(".ic-cone");
      cone.addEventListener("pointerdown", onConeDown);
      cone.addEventListener("pointermove", moveCone);
      cone.addEventListener("pointerup", onConeUp);
      cone.addEventListener("pointercancel", onConeUp);

      if (Game.deep === "decor") {
        scoops = [FLAVORS[0], FLAVORS[3]];
        eatMsLeft = MAX_EAT_MS;
        goScene("decor");
      } else if (Game.deep === "patio") {
        scoops = [FLAVORS[0], FLAVORS[1], FLAVORS[5]];
        toppings = { fluff: true, dip: false, sprinkles: true, sauce: false, topper: "marshmallow" };
        eatMsLeft = MAX_EAT_MS;
        goScene("patio");
      } else {
        goScene("shop");
        later(() => Game.say("Velkommen i isboden! Vælg en vaffel eller et bæger, og lav din egen is!", null, "ice-hi"), 350);
      }
    },
    stop() {
      alive = false;
      if (lickRaf) { cancelAnimationFrame(lickRaf); lickRaf = null; }
      activeLickPet = null; lickSnapshot = null;
      closeStation();
      if (onResize) { window.removeEventListener("resize", onResize); onResize = null; }
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      Object.keys(PET_INFO).forEach(clearPetLoops);
      timers = []; intervals = []; dragState = null;
    }
  });
})();
