// Game: Vet Clinic — help cute animals get well at the vet clinic (ages 3–5, easy for younger kids too).
// 1) Waiting room: choose between 3 animals (with hints about what's wrong).
// 2) Exam table: each animal has 1–2 tasks:
//    - X-ray (🔍 → 🤏): scan the belly with the x-ray lens, see the skeleton and spot a silly swallowed item
//      (boot, sock, fish, key, brick, teddy), then pull it out with tweezers!
//    - Splinter + Bandage (🤏 → 🩹): 2-step treatment! Pull out the splinter with tweezers, then pick a colorful bandage.
//    - Fever (🧊): cool down the hot forehead with the ice cube while the thermometer drops.
//    - Sniffles (🧻): wipe away the runny nose with the tissue.
//    - Heart (🩺): listen to the heartbeat on the chest (rhythmic Web Audio heartbeats).
//    The target ring is hidden initially (appears gently after a few seconds) so the child can discover on their own.
// 3) Treat & celebration: once healthy, give a treat; the animal jumps happily with its real sound (animal-<id>)
//    and is recorded on the "Healed friends" board (localStorage "lk-vet-clinic").
(function () {
  const SAVE_KEY = "lk-vet-clinic";
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  // The 8 animals — each has a WebP sprite in images/vet-clinic/<id>.webp and real sound in audio/animal-<id>.mp3
  // Anchor points in overlay viewBox 0 0 260 260 (square, bottom-centered like the sprites)
  const ANIMALS = [
    {
      id: "dog", name: "Hunden", icon: "🐶", treat: "🦴",
      arrives: "Se, her kommer hunden! Den har brug for hjælp.",
      anchor: { forehead: [130, 58], nose: [130, 102], chest: [130, 168], belly: [130, 184], scratch: [96, 212] }
    },
    {
      id: "cat", name: "Katten", icon: "🐱", treat: "🐟",
      arrives: "Se, her kommer katten! Den har brug for hjælp.",
      anchor: { forehead: [130, 68], nose: [130, 108], chest: [130, 174], belly: [130, 190], scratch: [152, 214] }
    },
    {
      id: "cow", name: "Koen", icon: "🐮", treat: "🌿",
      arrives: "Se, her kommer koen! Den har brug for hjælp.",
      anchor: { forehead: [130, 66], nose: [130, 118], chest: [130, 178], belly: [130, 192], scratch: [94, 214] }
    },
    {
      id: "pig", name: "Grisen", icon: "🐷", treat: "🍎",
      arrives: "Se, her kommer grisen! Den har brug for hjælp.",
      anchor: { forehead: [130, 68], nose: [130, 112], chest: [130, 176], belly: [130, 192], scratch: [154, 212] }
    },
    {
      id: "elephant", name: "Elefanten", icon: "🐘", treat: "🥜",
      arrives: "Se, her kommer elefanten! Den har brug for hjælp.",
      anchor: { forehead: [130, 62], nose: [156, 134], chest: [130, 180], belly: [130, 194], scratch: [96, 212] }
    },
    {
      id: "frog", name: "Frøen", icon: "🐸", treat: "🍓",
      arrives: "Se, her kommer frøen! Den har brug for hjælp.",
      anchor: { forehead: [130, 56], nose: [130, 74], chest: [130, 176], belly: [130, 190], scratch: [164, 216] }
    },
    {
      id: "monkey", name: "Aben", icon: "🐵", treat: "🍌",
      arrives: "Se, her kommer aben! Den har brug for hjælp.",
      anchor: { forehead: [130, 56], nose: [130, 110], chest: [130, 180], belly: [130, 196], scratch: [96, 212] }
    },
    {
      id: "sheep", name: "Fåret", icon: "🐑", treat: "🥕",
      arrives: "Se, her kommer fåret! Det har brug for hjælp.",
      anchor: { forehead: [130, 74], nose: [130, 112], chest: [130, 178], belly: [130, 194], scratch: [154, 212] }
    },
    {
      id: "unicorn", name: "Enhjørningen", icon: "🦄", treat: "⭐",
      sprite: "unicorn-sol", // gallery fallback; each visit uses a random named persona below
      arrives: "Se, her kommer enhjørningen! Den har brug for hjælp.",
      soundKey: null, // No recorded animal sound — play a magical sparkle instead
      anchor: { forehead: [86, 66], nose: [46, 117], chest: [97, 147], belly: [142, 157], scratch: [97, 208] }
    }
  ];

  // The three unicorns from Unicorn Stable visit the vet by name. All three sprites share
  // Sol's pose, so the anchor points above fit every persona. Favorite treats match the
  // stable game (Sol→apple, Måne→carrot, Blomst→cupcake).
  const UNICORN_PERSONAS = [
    { name: "Sol", sprite: "unicorn-sol", treat: "🍎",
      arrives: "Se, her kommer Sol! Den har brug for hjælp.", arriveKey: "vet-arrives-sol" },
    { name: "Måne", sprite: "unicorn-maane", treat: "🥕",
      arrives: "Se, her kommer Måne! Den har brug for hjælp.", arriveKey: "vet-arrives-maane" },
    { name: "Blomst", sprite: "unicorn-blomst", treat: "🧁",
      arrives: "Se, her kommer Blomst! Den har brug for hjælp.", arriveKey: "vet-arrives-blomst" }
  ];

  // Assign a random named persona for this visit; other animals pass through unchanged.
  // Already-persona'd animals pass through too, so card and exam table never disagree.
  function withPersona(d) {
    if (d.id !== "unicorn" || d.personaName) return d;
    const p = UNICORN_PERSONAS[Math.random() * UNICORN_PERSONAS.length | 0];
    return { ...d, ...p, personaName: p.name }; // id stays "unicorn": one shared gallery/save entry
  }

  const spriteOf = d => d.sprite || d.id;

  // Silly items the animal may have swallowed (discovered with the x-ray scanner!)
  const SWALLOWED = [
    { icon: "🥾", img: "images/vet-clinic/boot.svg", name: "gummistøvle", key: "vet-xray-boot",
      text: "Hovsa! Den har spist en hel gummistøvle! Brug pincetten, og tag den ud!" },
    { icon: "🧦", img: "images/vet-clinic/sock.svg", name: "sok", key: "vet-xray-sock",
      text: "Hi-hi! Den har spist en beskidt sok! Brug pincetten, og tag den ud!" },
    { icon: "🔑", img: "images/vet-clinic/key.svg", name: "nøgle", key: "vet-xray-key",
      text: "Ups! Aben har slugt en nøgle! Brug pincetten, og tag den ud!" },
    { icon: "🧱", img: "images/vet-clinic/brick.svg", name: "klods" },
    { icon: "🐟", img: "images/find-animal/fish.svg", name: "fisk" },
    { icon: "🧸", img: "images/vet-clinic/teddy.svg", name: "lille bamse", key: "vet-xray-teddy",
      text: "Åh nej! Den har spist en lille bamse! Brug pincetten, og tag den ud!" }
  ];

  // Signature silly items per animal (picked 70% of the time on x-ray visits)
  const SIGNATURE_SWALLOWED = {
    dog:      { icon: "🥾", img: "images/vet-clinic/boot.svg", name: "gummistøvle", key: "vet-xray-boot",
                text: "Hovsa! Den har spist en hel gummistøvle! Brug pincetten, og tag den ud!" },
    cat:      { icon: "🧶", img: "images/vet-clinic/yarn.svg", name: "garnnøgle", key: "vet-xray-yarn",
                text: "Ej altså! Den har spist et garnnøgle! Brug pincetten, og tag det ud!" },
    cow:      { icon: "⏰", img: "images/vet-clinic/alarm.svg", name: "vækkeur", key: "vet-xray-alarm",
                text: "Hvad for noget! Den har spist et vækkeur! Brug pincetten, og tag det ud!" },
    pig:      { icon: "🧦", img: "images/vet-clinic/sock.svg", name: "sok", key: "vet-xray-sock",
                text: "Hi-hi! Den har spist en beskidt sok! Brug pincetten, og tag den ud!" },
    elephant: { icon: "🎺", img: "images/vet-clinic/trumpet.svg", name: "trompet", key: "vet-xray-trumpet",
                text: "Hov! Den har slugt en trompet! Brug pincetten, og tag den ud!" },
    monkey:   { icon: "🔑", img: "images/vet-clinic/key.svg", name: "nøgle", key: "vet-xray-key",
                text: "Ups! Aben har slugt en nøgle! Brug pincetten, og tag den ud!" },
    frog:     { icon: "💍", img: "images/vet-clinic/ring.svg", name: "guldring", key: "vet-xray-ring",
                text: "Se lige! Frøen har slugt en guldring! Brug pincetten, og tag den ud!" },
    sheep:    { icon: "🧸", img: "images/vet-clinic/teddy.svg", name: "lille bamse", key: "vet-xray-teddy",
                text: "Åh nej! Den har spist en lille bamse! Brug pincetten, og tag den ud!" }
  };

  // Magical silly items exclusive to unicorns (Sol, Måne, Blomst) when scanned with the x-ray!
  const MAGIC_SWALLOWED = [
    { icon: "🌈", img: "images/vet-clinic/rainbow.svg", name: "regnbue", key: "vet-xray-rainbow",
      text: "Wow! Den har slugt en hel regnbue! Brug pincetten, og tag den ud!" },
    { icon: "👑", img: "images/vet-clinic/crown.svg", name: "prinsessekrone", key: "vet-xray-crown",
      text: "Hov! Den har spist en prinsessekrone! Brug pincetten, og tag den ud!" },
    { icon: "🧁", img: "images/vet-clinic/cupcake.svg", name: "kage", key: "vet-xray-cupcake",
      text: "Mums! Den har slugt en kage med krymmel! Brug pincetten, og tag den ud!" },
    { icon: "⭐", img: "images/memory-game/star.svg", name: "stjerne", key: "vet-xray-star",
      text: "Se! Den har slugt en glitrende stjerne! Brug pincetten, og tag den ud!" },
    { icon: "🎀", img: "images/vet-clinic/ribbon.svg", name: "sløjfe", key: "vet-xray-bow",
      text: "Hi-hi! Den har spist en stor sløjfe! Brug pincetten, og tag den ud!" },
    { icon: "💎", img: "images/vet-clinic/diamond.svg", name: "diamant", key: "vet-xray-diamond",
      text: "Øj! Den har slugt en skinnende diamant! Brug pincetten, og tag den ud!" }
  ];

  const TREATS = ["🦴", "🍎", "🥕", "🍌", "🐟", "🍓", "🌿", "🥜"];

  const TREAT_IMGS = {
    "🦴": "images/vet-clinic/bone.svg",
    "🍎": "images/memory-game/apple.svg",
    "🥕": "images/memory-game/carrot.svg",
    "🍌": "images/memory-game/banana.svg",
    "🐟": "images/find-animal/fish.svg",
    "🍓": "images/memory-game/strawberry.svg",
    "🌿": "images/vet-clinic/herb.svg",
    "🥜": "images/vet-clinic/peanuts.svg",
    "🧁": "images/vet-clinic/cupcake.svg",
    "⭐": "images/memory-game/star.svg"
  };

  const UI_ICONS = {
    greenHeart: { src: "images/vet-clinic/green-heart.svg", fb: "💚" },
    pinkHeart:  { src: "images/vet-clinic/pink-heart.svg",  fb: "💗" },
    arrowRight: { src: "images/vet-clinic/arrow-right.svg", fb: "➡️" }
  };

  const FAV_TREATS = {
    "🍎": { key: "vet-fav-apple",   text: "Åh ja! Den elsker sprøde æbler! Mums!" },
    "🥕": { key: "vet-fav-carrot",  text: "Åh ja! Den elsker søde gulerødder! Mums!" },
    "🧁": { key: "vet-fav-cupcake", text: "Åh ja! Den elsker kage med krymmel! Mums!" },
    "🦴": { key: "vet-fav-bone",    text: "Åh ja! Den elsker et lækkert kødben! Mums!" },
    "🐟": { key: "vet-fav-fish",    text: "Åh ja! Den elsker fisk! Mums!" }
  };
  const FAV_TREAT_DEFAULT = { key: "vet-fav-treat", text: "Åh ja! Det er lige dens livret! Mums!" };

  // The 6 tools in the tray (each has a hand-painted WebP sprite in images/vet-clinic/)
  const TOOLS = [
    { id: "xray", icon: "🔍", image: "images/vet-clinic/xray.webp", name: "Røntgen", color: "#e4e2ff",
      hintKey: "vet-hint-xray", hintText: "Prøv røntgen-luppen! Tryk på forstørrelsesglasset nede i bunden." },
    { id: "tweezers", icon: "🤏", image: "images/vet-clinic/tweezers.webp", name: "Pincet", color: "#ffe8f0",
      hintKey: "vet-hint-tweezers", hintText: "Prøv pincetten! Tryk på pincetten nede i bunden." },
    { id: "bandage", icon: "🩹", image: "images/vet-clinic/bandage.webp", name: "Plaster", color: "#ffe4d6",
      hintKey: "vet-hint-bandage", hintText: "Prøv plasteret! Tryk på plasteret nede i bunden." },
    { id: "stethoscope", icon: "🩺", image: "images/vet-clinic/stethoscope.webp", name: "Stetoskop", color: "#dceeff",
      hintKey: "vet-hint-stethoscope", hintText: "Prøv stetoskopet! Tryk på stetoskopet nede i bunden." },
    { id: "ice", icon: "🧊", image: "images/vet-clinic/ice-cube.webp", name: "Isterning", color: "#d6f5ff",
      hintKey: "vet-hint-ice", hintText: "Prøv isterningen! Tryk på isterningen nede i bunden." },
    { id: "tissue", icon: "🧻", image: "images/vet-clinic/tissue.webp", name: "Lommetørklæde", color: "#fff3d1",
      hintKey: "vet-hint-tissue", hintText: "Prøv lommetørklædet! Tryk på papiret nede i bunden." }
  ];

  const BANDAGES = [
    { id: "red", label: "Rød", bg: "#ff6b6b", border: "#d94848", motif: "❤️", img: "images/vet-clinic/heart.svg" },
    { id: "blue", label: "Blå", bg: "#4d96ff", border: "#2b6fd6", motif: "⭐", img: "images/memory-game/star.svg" },
    { id: "yellow", label: "Gul", bg: "#ffd13b", border: "#d9a416", motif: "😊", img: "images/vet-clinic/smile.svg" },
    { id: "green", label: "Grøn", bg: "#5cc46b", border: "#3b9c49", motif: "🍀", img: "images/vet-clinic/clover.svg" },
    { id: "purple", label: "Lilla", bg: "#b57dff", border: "#864fd9", motif: "🦄", img: "images/find-animal/unicorn.svg" }
  ];

  const TASK_INFO = {
    splinter: {
      icon: "🩹", image: "images/vet-clinic/bandage.webp",
      startKey: "vet-splinter", startText: "Uha! Der sidder en lille splint i poten! Brug pincetten først, og træk den ud!",
      step2Key: "vet-splinter-out", step2Text: "Svup! Splinten er ude! Nu skal der et fint plaster på!",
      okKey: "vet-bandage-ok", okText: "Så kom der et fint plaster på!"
    },
    xray: {
      icon: "❓", image: "images/vet-clinic/question.svg",
      startKey: "vet-xray", startText: "Hmm, maven knurrer mærkeligt! Brug røntgen-luppen, og kig ind i maven!",
      step2Key: "vet-xray-found", step2Text: "Hov! Hvad har den dog spist? Brug pincetten, og tag den ud!",
      okKey: "vet-xray-out", okText: "Svup! Så er maven helt glad igen!"
    },
    fever: {
      icon: "🤒", image: "images/vet-clinic/fever.svg",
      startKey: "vet-fever", startText: "Uha, panden er helt varm! Vælg isterningen, og køl den ned!",
      okKey: "vet-fever-ok", okText: "Åh, det køler dejligt! Feberen er væk!"
    },
    sniffles: {
      icon: "🤧", image: "images/vet-clinic/sneeze.svg",
      startKey: "vet-sniffles", startText: "Atju! Næsen løber! Vælg lommetørklædet, og tør næsen!",
      okKey: "vet-sniffles-ok", okText: "Så er næsen helt ren og tør!"
    },
    heart: {
      icon: "🩺", image: "images/vet-clinic/stethoscope.webp",
      startKey: "vet-heart", startText: "Lad os lytte til hjertet! Vælg stetoskopet, og hold det på maven!",
      okKey: "vet-heart-ok", okText: "Hjertet slår så fint!"
    }
  };

  Game.css("css-vet-clinic", `
    .vc{position:relative;height:100%;overflow:hidden;touch-action:none;
      background:url("images/vet-clinic/bg-clinic.webp") center bottom / cover no-repeat,
        linear-gradient(180deg,#dff6ee 0%,#eefaf5 58%,#f8f2e4 58%,#eedfc5 100%)}
    .vc *{touch-action:none}
    .vc-img{display:block;width:1em;height:1em;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}

    /* Healed friends button top-right */
    .vc-healed{position:absolute;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));
      right:max(16px,env(safe-area-inset-right,0px));
      height:clamp(54px,8vh,74px);padding:0 clamp(14px,2.2vw,22px);border-radius:99px;
      background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.22);
      display:flex;align-items:center;gap:8px;font-weight:800;font-size:clamp(22px,3.6vh,34px)}
    .vc-healed .vc-img{width:1.05em;height:1.05em}
    .vc-healed:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(31,58,95,.22)}
    .vc-healed.pop{animation:vc-pop .45s ease-out}

    /* Exam table */
    .vc-table{position:absolute;left:50%;bottom:clamp(192px,26.5vh,234px);translate:-50% 0;
      width:min(86vw,680px);height:clamp(48px,7.8vh,74px);border-radius:26px 26px 14px 14px;pointer-events:none;
      background:linear-gradient(#e6b984,#cf9a60);box-shadow:0 10px 0 rgba(120,76,34,.22),inset 0 6px 0 rgba(255,255,255,.35)}
    .vc-table::after{content:"";position:absolute;left:12%;right:12%;top:8px;height:clamp(14px,2.4vh,22px);
      border-radius:99px;background:rgba(255,255,255,.55)}

    /* Animal stage: sprite + aligned SVG overlay */
    .vc-scene{position:absolute;left:50%;bottom:clamp(214px,29.5vh,260px);translate:-50% 0;z-index:4;
      width:min(76vw,46vh,400px);aspect-ratio:1;display:flex;align-items:center;justify-content:center;
      transition:transform .45s cubic-bezier(.34,1.35,.64,1),opacity .35s}
    .vc-scene.enter{transform:translateX(85vw);opacity:0}
    .vc-scene.exit{transform:translateX(-85vw);opacity:0}
    .vc-scene.happy{animation:vc-hop .55s ease-in-out 3}
    .vc-scene.sneeze{animation:vc-sneeze .38s ease-in-out}
    .vc-scene.munch{animation:vc-munch .32s ease-in-out 3}
    .vc-animal-img{width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;
      -webkit-user-drag:none;filter:drop-shadow(0 10px 10px rgba(31,58,95,.16));transition:filter .35s}
    .vc-scene.hurt .vc-animal-img{filter:drop-shadow(0 10px 10px rgba(31,58,95,.16)) saturate(.92)}
    .vc-over{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}

    @keyframes vc-hop{0%,100%{transform:translateY(0) scale(1)}45%{transform:translateY(-24px) scale(1.05)}}
    @keyframes vc-sneeze{0%,100%{transform:translateY(0) rotate(0)}35%{transform:translateY(-8px) rotate(-5deg)}65%{transform:translateY(6px) rotate(4deg)}}
    @keyframes vc-munch{0%,100%{transform:scale(1,1)}50%{transform:scale(1.06,.94)}}
    @keyframes vc-pop{45%{transform:scale(1.18)}}

    /* Gentle hint ring (shown only after a delay so older kids can explore first) */
    .vc-target{fill:rgba(255,255,255,.18);stroke:#ff6b6b;stroke-width:4;stroke-dasharray:8 6;
      animation:vc-pulse 1.3s ease-in-out infinite;transform-origin:center;transform-box:fill-box}
    .vc-target.heart{stroke:#ff6b9d}
    .vc-target.fever{stroke:#4db8ff}
    .vc-target.sniffles{stroke:#f5a623}
    .vc-target.xray{stroke:#7c6bff}
    @keyframes vc-pulse{0%,100%{transform:scale(.94);opacity:.72}50%{transform:scale(1.1);opacity:1}}

    /* Fever thermometer */
    .vc-thermo{position:absolute;right:max(18px,16%);top:34%;width:clamp(36px,5.5vh,50px);height:clamp(110px,20vh,164px);
      border-radius:99px;background:#fff;box-shadow:0 6px 0 rgba(31,58,95,.18);padding:6px;box-sizing:border-box;
      display:flex;flex-direction:column;justify-content:flex-end;align-items:center;pointer-events:none;z-index:6}
    .vc-thermo[hidden]{display:none}
    .vc-thermo-bar{width:62%;border-radius:99px;transition:height .25s,background .35s;background:#ff5c5c}
    .vc-thermo-bulb{width:88%;aspect-ratio:1;border-radius:50%;margin-top:-6px;transition:background .35s;background:#ff5c5c}

    /* Heartbeat progress bar for stethoscope */
    .vc-heart-bar{position:absolute;left:50%;top:calc(12vh + env(safe-area-inset-top,0px));translate:-50% 0;z-index:7;pointer-events:none;
      padding:6px 14px;border-radius:99px;background:rgba(255,255,255,.94);box-shadow:0 4px 0 rgba(31,58,95,.16);
      display:flex;align-items:center;gap:8px;font-size:clamp(22px,3.6vh,32px)}
    .vc-heart-bar .vc-img{width:1.05em;height:1.05em}
    .vc-heart-bar[hidden]{display:none}
    .vc-heart-bar .vc-hp{width:clamp(76px,14vw,120px);height:14px;border-radius:99px;background:#ffe0ea;overflow:hidden}
    .vc-heart-bar .vc-hp i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#ff6b9d,#ff477e);transition:width .12s}

    /* Task bubbles above the animal (uses ? for hidden x-ray item) */
    .vc-tasks{position:absolute;left:50%;top:calc(2.2vh + env(safe-area-inset-top,0px));translate:-50% 0;z-index:8;
      display:flex;gap:12px;pointer-events:none}
    .vc-task{width:clamp(54px,8vh,74px);aspect-ratio:1;border-radius:50%;background:var(--card);
      box-shadow:0 5px 0 rgba(31,58,95,.18);display:flex;align-items:center;justify-content:center;
      font-size:clamp(28px,4.5vh,42px);position:relative;transition:transform .25s,background .25s}
    .vc-task img{width:68%;height:68%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .vc-task.active{outline:4px solid #ff9f43;transform:scale(1.08)}
    .vc-task.done{background:#c9f5cf;transform:scale(.95)}
    .vc-task.done::after{content:"✓";position:absolute;right:-4px;bottom:-4px;width:24px;height:24px;border-radius:50%;
      background:#3ab554;color:#fff;font:800 15px/24px system-ui,sans-serif;text-align:center}

    /* Bandage color picker just above the tray */
    .vc-colors{position:absolute;left:50%;bottom:calc(clamp(108px,16.5vh,144px) + env(safe-area-inset-bottom,0px));
      translate:-50% 0;z-index:10;display:flex;gap:clamp(8px,1.8vw,16px);padding:8px 14px;border-radius:99px;
      background:rgba(255,253,247,.94);box-shadow:0 5px 0 rgba(31,58,95,.18)}
    .vc-colors[hidden]{display:none}
    .vc-color{width:clamp(56px,8vh,72px);aspect-ratio:1;border-radius:50%;border:5px solid #fff;
      box-shadow:0 4px 0 rgba(31,58,95,.22);display:flex;align-items:center;justify-content:center;
      font-size:clamp(24px,3.6vh,32px);transition:transform .15s;padding:0}
    .vc-color .vc-img{width:1.05em;height:1.05em}
    .vc-color.selected{transform:translateY(-8px) scale(1.12);outline:4px solid var(--ink)}

    /* Treat tray once the animal is healed */
    .vc-treats{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));translate:-50% 0;z-index:12;
      display:flex;gap:clamp(14px,3vw,28px);padding:12px 22px;border-radius:36px;
      background:rgba(255,253,247,.96);box-shadow:0 8px 0 rgba(31,58,95,.2)}
    .vc-treats[hidden]{display:none}
    .vc-treat{width:clamp(74px,12vh,108px);aspect-ratio:1;border-radius:26px;background:#fff4d6;
      box-shadow:0 6px 0 rgba(31,58,95,.2);font-size:clamp(42px,7vh,64px);
      display:flex;align-items:center;justify-content:center;transition:transform .15s;
      animation:vc-btn-hop 1.3s ease-in-out infinite}
    .vc-treat .vc-img{width:68%;height:68%}
    .vc-treat:active{transform:scale(.92)}

    /* Tool tray at the bottom (6 tools) */
    .vc-tray{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));translate:-50% 0;z-index:9;
      display:flex;gap:clamp(8px,1.8vw,18px);padding:10px clamp(12px,2vw,22px);border-radius:30px;
      background:rgba(255,253,247,.94);box-shadow:0 8px 0 rgba(31,58,95,.18)}
    .vc-tray[hidden]{display:none}
    .vc-tool{width:clamp(64px,10.5vh,94px);aspect-ratio:1;border-radius:22px;
      box-shadow:0 6px 0 rgba(31,58,95,.22);display:flex;align-items:center;justify-content:center;
      font-size:clamp(34px,5.6vh,52px);line-height:1;padding:0;transition:transform .16s,box-shadow .16s;
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif}
    .vc-tool img{width:76%;height:76%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .vc-tool:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(31,58,95,.22)}
    .vc-tool.selected{transform:translateY(-10px) scale(1.08);outline:5px solid var(--ink);
      box-shadow:0 12px 0 rgba(31,58,95,.22)}
    .vc-tool.hint{animation:vc-wiggle 1s ease-in-out infinite}
    @keyframes vc-wiggle{0%,100%{transform:translateY(0) rotate(0)}35%{transform:translateY(-8px) rotate(-7deg)}70%{transform:translateY(-8px) rotate(7deg)}}

    /* Next patient button (returns to waiting room) */
    .vc-next{position:absolute;right:max(18px,env(safe-area-inset-right,0px));font-family:var(--emoji);
      bottom:calc(clamp(124px,18vh,160px) + env(safe-area-inset-bottom,0px));z-index:11;
      width:clamp(74px,12vh,108px);aspect-ratio:1;border-radius:50%;background:#63d471;color:#fff;
      box-shadow:0 6px 0 rgba(31,58,95,.25);font-size:clamp(38px,6.5vh,58px);
      display:flex;align-items:center;justify-content:center;animation:vc-btn-hop 1.2s ease-in-out infinite}
    .vc-next .vc-img{width:56%;height:56%}
    .vc-next[hidden]{display:none}
    .vc-next:active{transform:translateY(4px)}
    @keyframes vc-btn-hop{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}

    /* Floating tool cursor under the finger */
    .vc-cursor{position:fixed;z-index:25;pointer-events:none;font-size:clamp(46px,7.5vh,68px);
      translate:-50% -65%;filter:drop-shadow(0 6px 6px rgba(31,58,95,.25));
      font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif}
    .vc-cursor img{width:1.15em;height:1.15em;display:block;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .vc-cursor[hidden]{display:none}

    /* Small particles */
    .vc-part{position:fixed;z-index:24;pointer-events:none;font-size:28px;animation:vc-rise .85s ease-out forwards}
    .vc-part .vc-img{width:1.05em;height:1.05em}
    @keyframes vc-rise{0%{transform:translate(-50%,-50%) scale(.7);opacity:1}
      100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.25);opacity:0}}

    /* Waiting room (pick from 3 animals) */
    .vc-wait{position:absolute;inset:0;z-index:15;
      background:linear-gradient(rgba(255,253,247,.26),rgba(255,253,247,.34)),
        url("images/vet-clinic/bg-clinic.webp") center bottom / cover no-repeat;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(18px,3.5vh,34px);
      padding:calc(68px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
    .vc-wait[hidden]{display:none}
    .vc-bench{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(14px,3vw,32px);max-width:920px}
    .vc-patient-card{position:relative;width:clamp(148px,26vw,250px);aspect-ratio:.9;border-radius:34px;
      background:rgba(255,253,247,.95);box-shadow:0 10px 0 rgba(31,58,95,.18);padding:14px 12px 10px;
      display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .16s}
    .vc-patient-card:active{transform:translateY(6px);box-shadow:0 4px 0 rgba(31,58,95,.18)}
    .vc-patient-card > img{width:84%;height:84%;object-fit:contain;pointer-events:none}
    .vc-patient-bubble{position:absolute;top:-12px;right:-10px;min-width:48px;height:48px;padding:0 10px;border-radius:99px;
      background:#fff;box-shadow:0 4px 0 rgba(31,58,95,.18);border:3px solid #ff9f43;
      display:flex;align-items:center;justify-content:center;gap:4px;font-size:24px}
    .vc-patient-bubble img{width:28px;height:28px;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}

    /* Healed friends gallery */
    .vc-gal{position:absolute;inset:0;z-index:18;background:rgba(223,246,238,.97);
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
      padding:calc(74px + env(safe-area-inset-top,0px)) 20px calc(24px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
    .vc-gal[hidden]{display:none}
    .vc-gal-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(10px,2.2vw,20px);max-width:780px}
    .vc-gal-card{position:relative;width:clamp(84px,16vw,146px);aspect-ratio:1;border-radius:26px;background:var(--card);
      box-shadow:0 6px 0 rgba(31,58,95,.18);display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:2px;padding:8px;transition:transform .15s}
    .vc-gal-sticker{position:absolute;top:-6px;right:-6px;width:clamp(28px,4.4vh,38px);aspect-ratio:1;border-radius:50%;
      border:3px solid #fff;box-shadow:0 3px 0 rgba(31,58,95,.2);display:flex;align-items:center;justify-content:center;
      font-size:clamp(14px,2.2vh,20px);line-height:1;pointer-events:none}
    .vc-gal-sticker .vc-img{width:1.05em;height:1.05em}
    .vc-gal-card > img{width:70%;height:70%;object-fit:contain;pointer-events:none}
    .vc-gal-card:active{transform:scale(.94)}
    .vc-gal-card.unvisited{opacity:.38;filter:grayscale(1)}
    .vc-gal-card small{display:inline-flex;align-items:center;gap:.25em;font-size:clamp(14px,2.2vh,20px);font-weight:800;color:var(--ink)}
    .vc-gal-card small .vc-img{width:1em;height:1em}
    .vc-gal-close{width:clamp(68px,10vh,88px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;
      background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.22);font-size:clamp(32px,5vh,44px)}

    /* Phone portrait: 2 rows of 3 large tools */
    @media (max-aspect-ratio:1/1){
      .vc-thermo{right:12px;top:27%}
      .vc-table{width:92vw;bottom:clamp(218px,28vh,268px)}
      .vc-scene{width:min(78vw,38vh);bottom:clamp(238px,30.5vh,294px)}
      .vc-tray{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px 14px;border-radius:26px}
      .vc-tool{width:clamp(68px,21vw,86px);font-size:clamp(34px,9vw,46px)}
      .vc-colors{bottom:calc(clamp(176px,24vh,212px) + env(safe-area-inset-bottom,0px))}
      .vc-color{width:clamp(50px,13vw,62px)}
      .vc-patient-card{width:clamp(134px,40vw,176px)}
    }
    @media (prefers-reduced-motion:reduce){
      .vc-scene.happy,.vc-scene.sneeze,.vc-scene.munch,.vc-target,.vc-tool.hint,.vc-next,.vc-treat,.vc-part{animation:none}
    }
  `);

  /* ---------- SVG icon preloading and fallback helpers ---------- */
  const imgCache = new Map();
  function preloadImg(src) {
    if (!src) return null;
    let entry = imgCache.get(src);
    if (entry) return entry;
    const im = new Image();
    entry = { im, ok: false, err: false };
    imgCache.set(src, entry);
    im.onload = () => { entry.ok = true; };
    im.onerror = () => { entry.err = true; };
    im.src = src;
    if (im.complete && im.naturalWidth > 0) entry.ok = true;
    return entry;
  }
  const preloadUrls = urls => urls.forEach(preloadImg);
  const imgTag = (src, fb, cls = "") =>
    `<img class="vc-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
  const svgImgTag = (src, fb, x, y, size) => {
    const entry = imgCache.get(src);
    if (entry && entry.err) {
      const ty = Math.round(y + size * 0.85);
      return `<text x="${x + size / 2}" y="${ty}" text-anchor="middle" font-size="${Math.round(size * 0.94)}">${fb}</text>`;
    }
    return `<image href="${src}" data-fb="${fb}" data-sx="${x + size / 2}" data-sy="${Math.round(y + size * 0.85)}" data-fs="${Math.round(size * 0.94)}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  };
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
    el.querySelectorAll("image[data-fb]").forEach(im => {
      im.onerror = () => {
        if (!im.parentNode) return;
        im.onerror = null;
        const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        txt.setAttribute("x", im.dataset.sx || "0");
        txt.setAttribute("y", im.dataset.sy || "0");
        txt.setAttribute("text-anchor", "middle");
        txt.setAttribute("font-size", im.dataset.fs || "24");
        txt.textContent = im.dataset.fb || "";
        im.replaceWith(txt);
      };
    });
  };
  const treatIcon = g => TREAT_IMGS[g] ? imgTag(TREAT_IMGS[g], g) : g;

  /* ---------- Overlay SVG on top of the animal WebP (viewBox 0 0 260 260) ---------- */
  function drawOverlay(anim, state) {
    let over = "";
    const a = anim.anchor;

    // 1. Fever (red forehead + heat waves)
    if (state.fever > 0) {
      const op = Math.min(1, state.fever);
      const [px, py] = a.forehead;
      over += `<g opacity="${op.toFixed(2)}">
        <ellipse cx="${px}" cy="${py}" rx="34" ry="15" fill="#ff5252" opacity=".46"/>
        <path d="M${px - 22} ${py - 18} q4 -9 0 -18 M${px} ${py - 23} q4 -9 0 -18 M${px + 22} ${py - 18} q4 -9 0 -18"
          fill="none" stroke="#ff5c5c" stroke-width="4" stroke-linecap="round"/>
      </g>`;
    }

    // 2. Sniffles (droplet at the nose)
    if (state.sniffles > 0) {
      const [nx, ny] = a.nose;
      const sc = 0.55 + state.sniffles * 0.6;
      over += `<g transform="translate(${nx + 6},${ny + 6}) scale(${sc.toFixed(2)})">
        <path d="M0 0 C9 13 11 24 0 26 C-11 24 -9 13 0 0 Z" fill="#7cd4ff" stroke="#3aa0db" stroke-width="2.5"/>
        <ellipse cx="-2.5" cy="15" rx="2.4" ry="4.5" fill="#fff" opacity=".85"/>
      </g>`;
    }

    // 3. Splinter + Scratch → Bandage (2-step treatment)
    if (state.splinterStep === 1) {
      // Scratch WITH a little brown splinter sticking out
      const [sx, sy] = a.scratch;
      over += `<g transform="translate(${sx},${sy})">
        <ellipse rx="18" ry="12" fill="#ff5c5c" opacity=".78"/>
        <path d="M-4 0 L18 -14 L14 -19 L-6 -4 Z" fill="#8b5a2b" stroke="#4a2e12" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="-2" cy="-1" r="4" fill="#d93636"/>
      </g>`;
    } else if (state.splinterStep === 2) {
      // Splinter pulled out — now just needs a bandage
      const [sx, sy] = a.scratch;
      over += `<g transform="translate(${sx},${sy})">
        <ellipse rx="17" ry="11" fill="#ff6b6b" opacity=".72"/>
        <path d="M-8 -3 L8 3 M-6 4 L7 -4" stroke="#b82323" stroke-width="3" stroke-linecap="round"/>
      </g>`;
    } else if (state.bandage) {
      const [sx, sy] = a.scratch;
      const pl = state.bandage;
      over += `<g transform="translate(${sx},${sy}) rotate(-16)">
        <rect x="-28" y="-13" width="56" height="26" rx="12" fill="${pl.bg}" stroke="${pl.border}" stroke-width="3"/>
        <rect x="-11" y="-11" width="22" height="22" rx="4" fill="rgba(255,255,255,.35)"/>
        ${svgImgTag(pl.img, pl.motif, -8, -8, 16)}
      </g>`;
    }

    // 4. X-ray item glowing once spotted (ready to pull out with tweezers)
    if (state.xrayStep === 2 && state.swallowed) {
      const [mx, my] = a.belly;
      over += `<g transform="translate(${mx},${my})">
        <circle r="34" fill="rgba(22,42,88,.84)" stroke="#6fe3ff" stroke-width="4"/>
        ${svgImgTag(state.swallowed.img, state.swallowed.icon, -18, -18, 36)}
      </g>`;
    }

    // 5. Active x-ray circle following the finger (shows ribs + swallowed item)
    if (xrayPos && selectedTool === "xray" && !celebrating) {
      const rx = xrayPos.x, ry = xrayPos.y;
      const [mx, my] = a.belly;
      const [bx, by] = a.chest;
      over += `<defs><clipPath id="vc-xclip"><circle cx="${rx}" cy="${ry}" r="48"/></clipPath></defs>
        <g clip-path="url(#vc-xclip)">
          <circle cx="${rx}" cy="${ry}" r="48" fill="rgba(16,32,74,.9)"/>
          <g stroke="#8be9ff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7">
            <line x1="${bx}" y1="${by - 28}" x2="${bx}" y2="${by + 34}"/>
            <path d="M${bx - 28} ${by - 16} Q${bx} ${by - 22} ${bx + 28} ${by - 16}"/>
            <path d="M${bx - 32} ${by - 2} Q${bx} ${by - 8} ${bx + 32} ${by - 2}"/>
            <path d="M${bx - 30} ${by + 12} Q${bx} ${by + 6} ${bx + 30} ${by + 12}"/>
            <path d="M${bx - 24} ${by + 25} Q${bx} ${by + 20} ${bx + 24} ${by + 25}"/>
          </g>
          ${state.xrayStep >= 1 && state.swallowed
            ? svgImgTag(state.swallowed.img, state.swallowed.icon, mx - 19, my - 19, 38)
            : svgImgTag(UI_ICONS.pinkHeart.src, UI_ICONS.pinkHeart.fb, bx - 13, by - 13, 26)}
        </g>
        <circle cx="${rx}" cy="${ry}" r="48" fill="none" stroke="#6fe3ff" stroke-width="4.5"/>
        <circle cx="${rx}" cy="${ry}" r="52" fill="none" stroke="rgba(111,227,255,.35)" stroke-width="3"/>`;
    }

    // 6. Gentle target ring ONLY when hint is active (so older kids can explore first)
    if (state.showTarget && state.activeTask) {
      const ak = state.activeTask;
      const p = ak === "splinter" ? a.scratch
        : ak === "fever" ? a.forehead
        : ak === "sniffles" ? a.nose
        : ak === "xray" ? a.belly
        : a.chest;
      over += `<circle class="vc-target ${ak}" cx="${p[0]}" cy="${p[1]}" r="${ak === "heart" || ak === "xray" ? 34 : 26}"/>`;
    }

    return over;
  }

  /* ---------- Saved "Healed friends" ---------- */
  function loadSave() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (d && typeof d.count === "number" && d.animals) {
        if (!d.bandages || typeof d.bandages !== "object") d.bandages = {};
        return d;
      }
    } catch (e) {}
    return { count: 0, animals: {}, bandages: {} };
  }
  function saveData(d) {
    if (deepTest) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (e) {}
  }

  /* ---------- Web Audio effects ---------- */
  function sfxHeart() {
    try {
      const c = Game.audio(), t = c.currentTime;
      [0, 0.16].forEach((off, i) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(i === 0 ? 110 : 88, t + off);
        o.frequency.exponentialRampToValueAtTime(52, t + off + 0.12);
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.exponentialRampToValueAtTime(0.32, t + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.14);
        o.connect(g).connect(c.destination);
        o.start(t + off); o.stop(t + off + 0.16);
      });
    } catch (e) {}
  }
  function sfxPluck() { Game.tone([320, 520, 880], 0.06, "sine"); }
  function sfxCool() { Game.tone([660, 880], 0.06, "sine"); }
  function sfxWipe() { Game.tone([420, 560], 0.05, "triangle"); }
  function sfxBandage() { Game.tone([440, 660, 880], 0.07, "sine"); }
  function sfxCrunch() { Game.tone([260, 390, 290, 440], 0.06, "triangle"); }

  /* ---------- Game state ---------- */
  let root, alive, timers, raf, deepTest = false;
  let saved, patientNum, animal, tasks, state, selectedTool, selectedBandage, celebrating, awaitingTreat;
  let pointerActive = false, pointerId = null, lastRub = 0, heartTime = 0, lastHeartSound = 0;
  let hintTimer = null, lastWrongSound = 0, xrayPos = null;
  let waitingPatients = [];

  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const $ = s => root.querySelector(s);

  function activeTask() {
    const u = tasks.find(o => !o.done);
    return u ? u.type : null;
  }

  function rightToolFor(taskType) {
    if (taskType === "splinter") return state.splinterStep === 1 ? "tweezers" : "bandage";
    if (taskType === "xray") return state.xrayStep === 1 ? "xray" : "tweezers";
    if (taskType === "fever") return "ice";
    if (taskType === "sniffles") return "tissue";
    return "stethoscope";
  }

  function particle(x, y, ch, n = 4) {
    if (reducedMotion()) return;
    const isIcon = ch && typeof ch === "object" && ch.img;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "vc-part";
      if (isIcon) {
        el.innerHTML = imgTag(ch.img, ch.icon);
        bindImgFallback(el);
      } else {
        el.textContent = ch;
      }
      el.style.left = x + "px";
      el.style.top = y + "px";
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const dist = 36 + Math.random() * 44;
      el.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
      el.style.setProperty("--dy", Math.round(Math.sin(ang) * dist) + "px");
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 900);
    }
  }

  function renderPatient() {
    const sc = $(".vc-scene");
    if (!sc) return;
    state.activeTask = activeTask();
    sc.classList.toggle("hurt", !celebrating);
    const img = sc.querySelector(".vc-animal-img");
    const sprite = spriteOf(animal);
    if (img.dataset.animal !== sprite) {
      img.src = `images/vet-clinic/${sprite}.webp`;
      img.alt = animal.name;
      img.dataset.animal = sprite;
    }
    const over = $(".vc-over");
    over.innerHTML = drawOverlay(animal, state);
    bindImgFallback(over);

    // Fever thermometer
    const tEl = $(".vc-thermo");
    if (state.fever > 0) {
      tEl.hidden = false;
      const pct = Math.round(28 + state.fever * 68);
      const col = state.fever > 0.5 ? "#ff5c5c" : state.fever > 0.2 ? "#ffae42" : "#5cc46b";
      $(".vc-thermo-bar").style.height = pct + "%";
      $(".vc-thermo-bar").style.background = col;
      $(".vc-thermo-bulb").style.background = col;
    } else {
      tEl.hidden = true;
    }

    // Task bubbles at top
    const ob = $(".vc-tasks");
    const aType = activeTask();
    ob.innerHTML = tasks.map(o => {
      const ico = o.type === "xray" && state.xrayStep === 2 && state.swallowed
        ? imgTag(state.swallowed.img, state.swallowed.icon)
        : toolIcon(TASK_INFO[o.type]);
      const cls = o.done ? "done" : (o.type === aType ? "active" : "");
      return `<div class="vc-task ${cls}">${ico}</div>`;
    }).join("");
    bindImgFallback(ob);
  }

  function updateTray() {
    const tray = $(".vc-tray");
    tray.hidden = awaitingTreat;
    root.querySelectorAll(".vc-tool").forEach(b => {
      b.classList.toggle("selected", b.dataset.tool === selectedTool);
      b.classList.remove("hint");
    });
    const fv = $(".vc-colors");
    fv.hidden = selectedTool !== "bandage" || celebrating || awaitingTreat;
    root.querySelectorAll(".vc-color").forEach(b => {
      b.classList.toggle("selected", b.dataset.bandage === selectedBandage.id);
    });
  }

  function startHintTimer() {
    clearTimeout(hintTimer);
    if (!alive || celebrating) return;
    hintTimer = setTimeout(() => {
      if (!alive || celebrating) return;
      const a = activeTask();
      if (!a) return;
      // Show gentle target ring + wiggle the right tool after 6.5 s
      state.showTarget = true;
      renderPatient();
      const toolId = rightToolFor(a);
      const btn = root.querySelector(`.vc-tool[data-tool="${toolId}"]`);
      if (btn && selectedTool !== toolId) btn.classList.add("hint");
    }, 6500);
  }

  /* ---------- Waiting room (choose from 3 animals) ---------- */
  function buildTasksFor(forced) {
    if (forced && TASK_INFO[forced]) return [forced];
    const types = ["xray", "splinter", "fever", "sniffles", "heart"];
    const shuffled = Game.shuffle(types);
    const count = patientNum === 0 ? 1 : (Math.random() < 0.6 ? 2 : 1);
    return shuffled.slice(0, count);
  }

  function showWaitingRoom(firstTime) {
    celebrating = false;
    awaitingTreat = false;
    xrayPos = null;
    clearTimeout(hintTimer);
    $(".vc-next").hidden = true;
    $(".vc-treats").hidden = true;
    $(".vc-heart-bar").hidden = true;
    $(".vc-thermo").hidden = true;
    $(".vc-colors").hidden = true;

    const three = Game.shuffle(ANIMALS.slice()).slice(0, 3);
    waitingPatients = three.map(d => ({ animal: withPersona(d), tasks: buildTasksFor() }));

    const v = $(".vc-wait");
    v.hidden = false;
    const bench = $(".vc-bench");
    bench.innerHTML = waitingPatients.map((p, i) => {
      const icons = p.tasks.map(t => toolIcon(TASK_INFO[t])).join("");
      return `<button class="vc-patient-card" data-idx="${i}" aria-label="${p.animal.name}">
        <div class="vc-patient-bubble">${icons}</div>
        <img src="images/vet-clinic/${spriteOf(p.animal)}.webp" alt="${p.animal.name}">
      </button>`;
    }).join("");
    bindImgFallback(bench);

    if (firstTime) {
      later(() => Game.say("Velkommen til dyrlægen! Kan du hjælpe dyrene med at blive raske?", () => {
        if (!alive || $(".vc-wait").hidden) return;
        Game.say("Hvem vil du hjælpe først? Tryk på et dyr i venteværelset!", null, "vet-waiting-room");
      }, "vet-hi"), 260);
    } else {
      later(() => Game.say("Hvem vil du hjælpe først? Tryk på et dyr i venteværelset!", null, "vet-waiting-room"), 220);
    }
  }

  function startPatient(chosenAnimal, chosenTypes) {
    $(".vc-wait").hidden = true;
    celebrating = false;
    awaitingTreat = false;
    xrayPos = null;
    patientNum++;
    animal = withPersona(chosenAnimal || ANIMALS[Math.random() * ANIMALS.length | 0]);
    heartTime = 0;
    $(".vc-next").hidden = true;
    $(".vc-treats").hidden = true;
    $(".vc-heart-bar").hidden = true;

    const ty = chosenTypes && chosenTypes.length ? chosenTypes : buildTasksFor();
    tasks = ty.map(t => ({ type: t, done: false }));
    state = {
      splinterStep: ty.includes("splinter") ? 1 : 0, // 1 = splinter in, 2 = needs bandage, 0 = done
      bandage: null,
      xrayStep: ty.includes("xray") ? 1 : 0, // 1 = scan belly, 2 = found (tweezers), 0 = done
      swallowed: ty.includes("xray") ? (() => {
        if (animal.id === "unicorn") return MAGIC_SWALLOWED[Math.random() * MAGIC_SWALLOWED.length | 0];
        const sig = SIGNATURE_SWALLOWED[animal.id];
        if (sig && Math.random() < 0.7) return sig;
        const generic = SWALLOWED.filter(s => s.key !== "vet-xray-key");
        return generic[Math.random() * generic.length | 0];
      })() : null,
      fever: ty.includes("fever") ? 1 : 0,
      sniffles: ty.includes("sniffles") ? 1 : 0,
      showTarget: false,
      activeTask: ty[0]
    };

    selectedTool = null;
    updateTray();

    const sc = $(".vc-scene");
    sc.classList.remove("happy", "exit", "sneeze", "munch");
    sc.classList.add("enter");
    renderPatient();
    requestAnimationFrame(() => {
      if (!alive) return;
      requestAnimationFrame(() => {
        if (!alive) return;
        sc.classList.remove("enter");
      });
    });

    later(() => {
      if (!alive || celebrating) return;
      Game.say(animal.arrives, () => {
        if (!alive || celebrating) return;
        const a = activeTask();
        if (a) Game.say(TASK_INFO[a].startText, null, TASK_INFO[a].startKey);
      }, animal.arriveKey || "vet-arrives-" + animal.id);
    }, 300);

    if (state.sniffles > 0) {
      later(() => { if (alive && state.sniffles > 0) $(".vc-scene").classList.add("sneeze"); }, 850);
    }
    startHintTimer();
  }

  /* ---------- Task completed → Treat → Celebration ---------- */
  function completeTask(type, x, y) {
    const o = tasks.find(item => item.type === type && !item.done);
    if (!o) return;
    o.done = true;
    state.showTarget = false;
    xrayPos = null;
    $(".vc-heart-bar").hidden = true;
    Game.sfx.right();
    Game.burst(x, y, "⭐✨💚⭐✨💚");

    const info = TASK_INFO[type];
    const next = activeTask();

    if (!next) {
      // All tasks done → time for a treat!
      celebrating = true;
      awaitingTreat = true;
      clearTimeout(hintTimer);
      updateTray();
      renderPatient();

      const others = Game.shuffle(TREATS.filter(g => g !== animal.treat)).slice(0, 2);
      const three = Game.shuffle([animal.treat, ...others]);
      const gb = $(".vc-treats");
      gb.innerHTML = three.map(g => `<button class="vc-treat" data-g="${g}" aria-label="Godbid">${treatIcon(g)}</button>`).join("");
      bindImgFallback(gb);
      gb.hidden = false;

      later(() => {
        Game.say("Hurra! Nu er dyret helt rask igen! Giv det en lækker godbid!", null, [info.okKey, "vet-treat"]);
      }, 180);
    } else {
      renderPatient();
      const nInfo = TASK_INFO[next];
      Game.say(info.okText + " " + nInfo.startText, null, [info.okKey, nInfo.startKey]);
      startHintTimer();
    }
  }

  function giveTreat(icon) {
    if (!alive || !awaitingTreat) return;
    awaitingTreat = false;
    $(".vc-treats").hidden = true;
    sfxCrunch();

    const isFav = icon === animal.treat;
    const sc = $(".vc-scene");
    sc.classList.add("munch");
    Game.burstAt(sc, isFav ? icon + "🎉⭐✨❤️💖" : icon + "💚⭐✨❤️");

    saved.count++;
    saved.animals[animal.id] = (saved.animals[animal.id] || 0) + 1;
    if (state.bandage) saved.bandages[animal.id] = state.bandage.id;
    saveData(saved);
    updateCounter(true);

    later(() => {
      sc.classList.remove("munch");
      sc.classList.add("happy");
    }, 950);

    // Unicorns have no recorded animal sound — play a magical sparkle arpeggio right after the voice line finishes
    const isMagic = animal.soundKey === null;
    const fav = isFav ? (FAV_TREATS[icon] || FAV_TREAT_DEFAULT) : null;
    const sayText = fav ? fav.text : "Mums, hvor smager det godt! Hør, hvor glad den er!";
    const sayKey = fav ? fav.key : "vet-yum";
    Game.say(sayText, () => {
      if (!alive) return;
      if (isMagic) Game.tone([880, 1174.66, 1318.51, 1567.98, 2093], 0.08, "sine");
      $(".vc-next").hidden = false;
    }, isMagic ? [sayKey] : [sayKey, "animal-" + animal.id]);
    later(() => { if (alive && celebrating && !awaitingTreat) $(".vc-next").hidden = false; }, 2200);
  }

  function updateCounter(pop) {
    const b = $(".vc-healed");
    if (!b) return;
    b.innerHTML = `${imgTag(UI_ICONS.greenHeart.src, UI_ICONS.greenHeart.fb)} <span>${saved.count}</span>`;
    bindImgFallback(b);
    if (pop) {
      b.classList.remove("pop");
      void b.offsetWidth;
      b.classList.add("pop");
    }
  }

  /* ---------- Hit-testing against animal anchor points ---------- */
  function svgCoords(clientX, clientY) {
    const sc = $(".vc-scene");
    if (!sc) return null;
    const r = sc.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: (clientX - r.left) / r.width * 260,
      y: (clientY - r.top) / r.height * 260,
      inside: clientX >= r.left - 18 && clientX <= r.right + 18 && clientY >= r.top - 18 && clientY <= r.bottom + 18
    };
  }

  function hintRightTool() {
    const a = activeTask();
    if (!a) return;
    const toolId = rightToolFor(a);
    const tool = TOOLS.find(r => r.id === toolId);
    const btn = root.querySelector(`.vc-tool[data-tool="${tool.id}"]`);
    if (btn) btn.classList.add("hint");
    Game.say(tool.hintText, null, tool.hintKey);
  }

  function useTool(clientX, clientY, isTap) {
    if (!alive || celebrating) return;
    const pt = svgCoords(clientX, clientY);
    if (!pt || !pt.inside) {
      if (xrayPos) { xrayPos = null; renderPatient(); }
      return;
    }

    const now = Date.now();
    if (!selectedTool) {
      if (isTap && now - lastWrongSound > 1400) {
        lastWrongSound = now;
        Game.sfx.pop();
        particle(clientX, clientY, "💚", 3);
        hintRightTool();
      }
      return;
    }

    const a = animal.anchor;
    const dist = p => Math.hypot(pt.x - p[0], pt.y - p[1]);

    // 1. X-RAY SCANNER: sweep over the animal to see inside
    if (selectedTool === "xray") {
      xrayPos = { x: pt.x, y: pt.y };
      renderPatient();
      if (state.xrayStep === 1 && dist(a.belly) < 58) {
        // Found the silly item in the belly!
        state.xrayStep = 2;
        state.showTarget = false;
        xrayPos = null;
        Game.sfx.right();
        particle(clientX, clientY, state.swallowed, 4);
        renderPatient();
        const sw = state.swallowed;
        Game.say(sw && sw.text ? sw.text : TASK_INFO.xray.step2Text, null, sw && sw.key ? sw.key : TASK_INFO.xray.step2Key);
        startHintTimer();
      }
      return;
    }

    // 2. TWEEZERS: pull splinter from paw OR pull swallowed item from belly
    if (selectedTool === "tweezers") {
      if (state.splinterStep === 1 && dist(a.scratch) < 64) {
        state.splinterStep = 2;
        state.showTarget = false;
        sfxPluck();
        particle(clientX, clientY, "✨", 4);
        renderPatient();
        Game.say(TASK_INFO.splinter.step2Text, null, TASK_INFO.splinter.step2Key);
        startHintTimer();
        return;
      }
      if (state.xrayStep === 2 && dist(a.belly) < 68) {
        const item = state.swallowed || "✨";
        state.xrayStep = 0;
        sfxPluck();
        particle(clientX, clientY, item, 5);
        renderPatient();
        completeTask("xray", clientX, clientY);
        return;
      }
    }

    // 3. BANDAGE: apply to scratch (after splinter is removed)
    if (selectedTool === "bandage") {
      if (state.splinterStep === 2 && dist(a.scratch) < 68) {
        state.splinterStep = 0;
        state.bandage = selectedBandage;
        sfxBandage();
        renderPatient();
        completeTask("splinter", clientX, clientY);
        return;
      }
      if (state.splinterStep === 1 && dist(a.scratch) < 68 && isTap && now - lastWrongSound > 1600) {
        lastWrongSound = now;
        Game.sfx.wrong();
        hintRightTool();
        return;
      }
    }

    // 4. STETHOSCOPE: always works on the chest (fun to listen even without a heart task)
    if (selectedTool === "stethoscope") {
      if (dist(a.chest) < 72) {
        const hasTask = tasks.some(o => o.type === "heart" && !o.done);
        if (now - lastHeartSound > 560) {
          lastHeartSound = now;
          sfxHeart();
          particle(clientX, clientY, "💗", 2);
          if (hasTask) {
            heartTime += 0.34;
            const bar = $(".vc-heart-bar");
            bar.hidden = false;
            $(".vc-hp i").style.width = Math.min(100, Math.round(heartTime * 100)) + "%";
            if (heartTime >= 1) completeTask("heart", clientX, clientY);
          } else if (isTap && now - lastWrongSound > 2200) {
            lastWrongSound = now;
            hintRightTool();
          }
        }
        return;
      }
    }

    // 5. ICE CUBE: rub/tap on the forehead
    if (selectedTool === "ice") {
      if (state.fever > 0 && dist(a.forehead) < 76) {
        if (now - lastRub < 160 && !isTap) return;
        lastRub = now;
        state.fever = Math.max(0, state.fever - (isTap ? 0.34 : 0.2));
        sfxCool();
        particle(clientX, clientY, "❄️", 3);
        renderPatient();
        if (state.fever <= 0.01) {
          state.fever = 0;
          renderPatient();
          completeTask("fever", clientX, clientY);
        }
        return;
      }
    }

    // 6. TISSUE: wipe the nose
    if (selectedTool === "tissue") {
      if (state.sniffles > 0 && dist(a.nose) < 74) {
        if (now - lastRub < 160 && !isTap) return;
        lastRub = now;
        state.sniffles = Math.max(0, state.sniffles - (isTap ? 0.35 : 0.22));
        sfxWipe();
        particle(clientX, clientY, "✨", 3);
        renderPatient();
        if (state.sniffles <= 0.01) {
          state.sniffles = 0;
          renderPatient();
          completeTask("sniffles", clientX, clientY);
        }
        return;
      }
    }

    // Gentle reaction for any other tool (no punishment)
    if (isTap && now - lastWrongSound > 1700) {
      lastWrongSound = now;
      Game.sfx.pop();
      const ch = selectedTool === "ice" ? "💧" : selectedTool === "tissue" ? "💨" : selectedTool === "bandage" ? "🩹" : "✨";
      particle(clientX, clientY, ch, 2);
      const act = activeTask();
      if (act && rightToolFor(act) !== selectedTool) hintRightTool();
    }
  }

  const toolIcon = t => t.image ? imgTag(t.image, t.icon) : t.icon;

  /* ---------- Floating cursor and pointer handling ---------- */
  function showCursor(x, y) {
    const m = $(".vc-cursor");
    if (!m || !selectedTool) return;
    const r = TOOLS.find(t => t.id === selectedTool);
    if (m.dataset.tool !== r.id) {
      m.dataset.tool = r.id;
      m.innerHTML = toolIcon(r);
      bindImgFallback(m);
    }
    m.style.left = x + "px";
    m.style.top = y + "px";
    m.hidden = false;
  }
  function hideCursor() {
    const m = $(".vc-cursor");
    if (m) m.hidden = true;
  }

  function onPointerDown(e) {
    if (!alive || celebrating || !$(".vc-wait").hidden) return;
    if (e.target.closest(".vc-gal,.vc-healed,.vc-next,.vc-color,.vc-treats")) return;

    const tb = e.target.closest(".vc-tool");
    if (tb) {
      selectedTool = tb.dataset.tool;
      xrayPos = null;
      Game.sfx.click();
      updateTray();
      renderPatient();
      startHintTimer();
      pointerActive = true;
      pointerId = e.pointerId;
      showCursor(e.clientX, e.clientY);
      return;
    }

    pointerActive = true;
    pointerId = e.pointerId;
    if (selectedTool) showCursor(e.clientX, e.clientY);
    useTool(e.clientX, e.clientY, true);
  }

  function onPointerMove(e) {
    if (!alive || !pointerActive || e.pointerId !== pointerId) return;
    if (selectedTool) showCursor(e.clientX, e.clientY);
    useTool(e.clientX, e.clientY, false);
  }

  function onPointerUp(e) {
    if (e.pointerId !== pointerId) return;
    pointerActive = false;
    pointerId = null;
    hideCursor();
    if (xrayPos) { xrayPos = null; renderPatient(); }
  }

  /* ---------- Healed friends gallery ---------- */
  function openGallery() {
    Game.sfx.click();
    const g = $(".vc-gal");
    g.hidden = false;
    const grid = $(".vc-gal-grid");
    grid.innerHTML = ANIMALS.map(d => {
      const n = saved.animals[d.id] || 0;
      const bId = saved.bandages && saved.bandages[d.id];
      const b = bId ? BANDAGES.find(x => x.id === bId) : null;
      const sticker = b
        ? `<span class="vc-gal-sticker" style="background:${b.bg};border-color:${b.border}" title="${b.label}" aria-hidden="true">${imgTag(b.img, b.motif)}</span>`
        : "";
      return `<button class="vc-gal-card${n ? "" : " unvisited"}" data-animal="${d.id}" aria-label="${d.name}">
        ${sticker}<img src="images/vet-clinic/${spriteOf(d)}.webp" alt="${d.name}"><small>${n ? `${imgTag(UI_ICONS.greenHeart.src, UI_ICONS.greenHeart.fb)} ${n}` : "—"}</small></button>`;
    }).join("");
    bindImgFallback(grid);
    Game.say("Her er alle de dyr, du har hjulpet!", null, "vet-healed-list");
  }

  function closeGallery() {
    Game.sfx.click();
    $(".vc-gal").hidden = true;
  }

  /* ---------- Registration ---------- */
  Game.register({
    id: "vet-clinic",
    name: "Dyrlægen",
    icon: "🩺",
    color: "#c8f0e4",
    start(r) {
      alive = true;
      timers = [];
      deepTest = !!Game.deep;
      saved = loadSave();
      patientNum = 0;
      selectedTool = null;
      selectedBandage = BANDAGES[0];
      celebrating = false;
      awaitingTreat = false;
      xrayPos = null;

      preloadUrls([
        ...Object.values(TREAT_IMGS),
        ...SWALLOWED.map(s => s.img),
        ...Object.values(SIGNATURE_SWALLOWED).map(s => s.img),
        ...MAGIC_SWALLOWED.map(s => s.img),
        ...BANDAGES.map(b => b.img),
        ...Object.values(TASK_INFO).map(t => t.image),
        ...Object.values(UI_ICONS).map(ic => ic.src)
      ]);
      Game.preload([
        "vet-hi", "vet-waiting-room", "vet-splinter", "vet-splinter-out",
        "vet-xray", "vet-xray-found", "vet-xray-out",
        ...Object.values(SIGNATURE_SWALLOWED).map(s => s.key),
        ...MAGIC_SWALLOWED.map(s => s.key),
        "vet-fever", "vet-sniffles", "vet-heart",
        "vet-bandage-ok", "vet-fever-ok", "vet-sniffles-ok", "vet-heart-ok",
        "vet-treat", "vet-yum", "vet-healed-list",
        ...Object.values(FAV_TREATS).map(f => f.key), FAV_TREAT_DEFAULT.key,
        "vet-hint-stethoscope", "vet-hint-bandage", "vet-hint-ice",
        "vet-hint-tissue", "vet-hint-tweezers", "vet-hint-xray",
        ...ANIMALS.filter(d => d.id !== "unicorn").map(d => "vet-arrives-" + d.id),
        ...UNICORN_PERSONAS.map(p => p.arriveKey),
        ...ANIMALS.filter(d => d.soundKey !== null).map(d => "animal-" + d.id),
        "is-unicorn",
        ...BANDAGES.map(p => "color-" + p.id)
      ]);

      r.innerHTML = `<div class="vc">
        <div class="vc-tasks" aria-hidden="true"></div>
        <button class="vc-healed" aria-label="Raske venner">${imgTag(UI_ICONS.greenHeart.src, UI_ICONS.greenHeart.fb)} <span>${saved.count}</span></button>
        <div class="vc-table" aria-hidden="true"></div>
        <div class="vc-scene">
          <img class="vc-animal-img" alt="">
          <svg class="vc-over" viewBox="0 0 260 260" aria-hidden="true"></svg>
        </div>
        <div class="vc-thermo" hidden aria-hidden="true"><div class="vc-thermo-bar"></div><div class="vc-thermo-bulb"></div></div>
        <div class="vc-heart-bar" hidden aria-hidden="true">${imgTag(UI_ICONS.pinkHeart.src, UI_ICONS.pinkHeart.fb)}<div class="vc-hp"><i></i></div></div>
        <div class="vc-colors" hidden>${BANDAGES.map(p =>
          `<button class="vc-color" data-bandage="${p.id}" style="background:${p.bg}" aria-label="${p.label}">${imgTag(p.img, p.motif)}</button>`
        ).join("")}</div>
        <div class="vc-tray">${TOOLS.map(t =>
          `<button class="vc-tool" data-tool="${t.id}" style="background:${t.color}" aria-label="${t.name}">${toolIcon(t)}</button>`
        ).join("")}</div>
        <div class="vc-treats" hidden></div>
        <button class="vc-next" hidden aria-label="Næste dyr">${imgTag(UI_ICONS.arrowRight.src, UI_ICONS.arrowRight.fb)}</button>
        <div class="vc-cursor" hidden aria-hidden="true"></div>
        <div class="vc-wait" hidden>
          <div class="vc-bench"></div>
        </div>
        <div class="vc-gal" hidden>
          <div class="vc-gal-grid"></div>
          <button class="vc-gal-close" aria-label="Luk"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
        </div>
      </div>`;

      root = r.querySelector(".vc");
      bindImgFallback(root);

      // Pick patient in waiting room
      $(".vc-bench").onclick = e => {
        const card = e.target.closest(".vc-patient-card");
        if (!card) return;
        const p = waitingPatients[parseInt(card.dataset.idx, 10)];
        if (!p) return;
        Game.sfx.click();
        startPatient(p.animal, p.tasks);
      };

      // Pick bandage color
      root.querySelectorAll(".vc-color").forEach(b => {
        b.onclick = () => {
          selectedBandage = BANDAGES.find(p => p.id === b.dataset.bandage) || BANDAGES[0];
          Game.sfx.click();
          updateTray();
          Game.say(selectedBandage.label, null, "color-" + selectedBandage.id);
        };
      });

      // Give treat
      $(".vc-treats").onclick = e => {
        const b = e.target.closest(".vc-treat");
        if (!b) return;
        giveTreat(b.dataset.g);
      };

      // Return to waiting room
      $(".vc-next").onclick = () => {
        if (!alive) return;
        Game.sfx.click();
        $(".vc-next").hidden = true;
        $(".vc-scene").classList.add("exit");
        later(() => showWaitingRoom(false), 320);
      };

      // Healed friends gallery
      $(".vc-healed").onclick = openGallery;
      $(".vc-gal-close").onclick = closeGallery;
      $(".vc-gal-grid").onclick = e => {
        const k = e.target.closest(".vc-gal-card");
        if (!k) return;
        const d = ANIMALS.find(x => x.id === k.dataset.animal);
        if (!d) return;
        Game.burstAt(k, "💚⭐✨");
        if (d.soundKey === null) {
          Game.tone([880, 1174.66, 1567.98], 0.07, "sine");
          Game.say(d.name, null, ["is-unicorn"]);
        } else {
          Game.say(d.name, null, Game.yesAnimal(d.id));
        }
      };

      root.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);

      // Deep test links: #vet-clinic/xray, /splinter, /fever, /sniffles, /heart, /healed, /unicorn
      if (Game.deep === "healed") {
        startPatient(ANIMALS[0], ["splinter"]);
        openGallery();
      } else if (Game.deep === "unicorn" || Game.deep.startsWith("unicorn-")) {
        const task = Game.deep.startsWith("unicorn-") ? Game.deep.slice(8) : "fever";
        startPatient(ANIMALS.find(a => a.id === "unicorn"), [TASK_INFO[task] ? task : "fever"]);
      } else if (TASK_INFO[Game.deep]) {
        startPatient(ANIMALS[0], [Game.deep]);
      } else {
        showWaitingRoom(true);
      }
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      clearTimeout(hintTimer);
      if (raf) cancelAnimationFrame(raf);
      pointerActive = false;
      pointerId = null;
      xrayPos = null;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    }
  });
})();
