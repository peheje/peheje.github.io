// Game: Garbage Truck — the garbage truck parks on a street, and the child sorts trash into the right bins.
// Two ways to play, both active at all times:
//   1) Drag the trash item to a bin (pointer events + setPointerCapture, touch-action:none).
//   2) Tap the trash item (the voice says what it is) and then tap a bin so it flies there in an arc.
//      Great for the youngest children who cannot drag yet.
// Right bin: lands with a soft clunk, the bin hops, confetti and praise appear.
// Wrong bin: glides gently back, the voice says "Prøv igen", and the right bin wiggles and glows.
// After 5 items, the truck reverses, lifts each bin one by one and crushes the trash, then drives to a new street.
// The first street has only two bins (food and paper); glass joins from the second street onward.
// Every third street ends in a celebration. No lose state anywhere.
(function () {
  /* ---------- Trash items and bins ---------- */
  // Bins: body/lid colors and a large icon of what belongs inside. No text.
  const BINS = {
    food: { name: "mad", audio: "trash-bin-food", body: "#a5682a", lid: "#7a4818", icon: "images/garbage-truck/banana-peel.webp" },
    paper: { name: "papir", audio: "trash-bin-paper", body: "#3f7fd0", lid: "#2b5fa4", icon: "images/garbage-truck/newspaper.webp" },
    glass: { name: "glas", audio: "trash-bin-glass", body: "#3f9e5a", lid: "#2c7442", icon: "images/garbage-truck/bottle.webp" }
  };
  // Trash items: image filename (images/garbage-truck/<img>.webp), target bin, audio key, and Danish speech fallback.
  // "easy" marks the items included on the first street (only food and paper, fewer types).
  const TRASH = [
    { img: "banana-peel", bin: "food", key: "trash-banana-peel", text: "Et bananskal!", easy: true },
    { img: "apple-core", bin: "food", key: "trash-apple-core", text: "Et æbleskrog!", easy: true },
    { img: "eggshell", bin: "food", key: "trash-eggshell", text: "Et æggeskal!" },
    { img: "carrot", bin: "food", key: "trash-carrot", text: "En gulerod!" },
    { img: "bread", bin: "food", key: "trash-bread", text: "Et stykke brød!", easy: true },
    { img: "newspaper", bin: "paper", key: "trash-newspaper", text: "En avis!", easy: true },
    { img: "cardboard", bin: "paper", key: "trash-cardboard", text: "En papkasse!", easy: true },
    { img: "letter", bin: "paper", key: "trash-letter", text: "Et brev!" },
    { img: "paper", bin: "paper", key: "trash-paper", text: "Et stykke papir!" },
    { img: "bottle", bin: "glass", key: "trash-bottle", text: "En flaske!" },
    { img: "glass", bin: "glass", key: "trash-glass", text: "Et glas!" },
    { img: "milk", bin: "glass", key: "trash-milk", text: "Et glas mælk!" }
  ];
  const PRAISE = [["Super!", "praise-0"], ["Flot klaret!", "praise-1"], ["Sejt!", "praise-2"],
    ["Du er god til det!", "praise-3"], ["Wow!", "praise-4"]];
  const INTRO_TEXT = "Hej! Kan du hjælpe skraldebilen med at sortere skrald? Træk skraldet hen til den rigtige spand.";
  // Three streets with distinct skies, houses (wall, roof), and trees (round, pine, or autumn)
  const STREETS = [
    { sky: ["#8fd3f7", "#dff3ff"], tree: "round",
      houses: [["#f7d9a8", "#c9553f"], ["#f2b8b0", "#8c4a56"], ["#d6e7f7", "#4f6c9c"], ["#f7e6b8", "#b9803a"]] },
    { sky: ["#a9e2ef", "#eefaff"], tree: "pine",
      houses: [["#f7c9a0", "#a84c3c"], ["#d8d2f0", "#5c4c94"], ["#e8f0c8", "#6a8c3a"], ["#f7d9a8", "#8c5a2f"]] },
    { sky: ["#ffd6ad", "#fff4e4"], tree: "autumn",
      houses: [["#f0d0c0", "#9c4436"], ["#c9e0d8", "#3f7a6a"], ["#f7e0a8", "#b07a2a"], ["#dcd6f7", "#5a4a94"]] }
  ];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  Game.css("css-garbage-truck", `
    .gt{position:relative;height:100%;overflow:hidden;display:flex;flex-direction:column;touch-action:none;
      --st:clamp(88px,15vh,150px);--binh:clamp(136px,24vh,210px);
      padding-left:max(8px,env(safe-area-inset-left,0px));
      padding-right:max(8px,env(safe-area-inset-right,0px));
      background:#cfeaff}
    .gt *{box-sizing:border-box}

    /* Repeat-voice button (home button stays fixed top-left) */
    .gt-say{position:absolute;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));
      width:clamp(56px,8.6vh,78px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);
      box-shadow:0 6px 0 #d9a21a;font-size:clamp(24px,4vh,36px)}
    .gt-say:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}

    /* Five progress dots: how many items have been sorted on this street */
    .gt-counter{position:absolute;z-index:12;top:calc(2vh + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);
      display:flex;gap:clamp(6px,1.4vh,14px);padding:clamp(6px,1.2vh,12px) clamp(10px,2vh,20px);border-radius:999px;
      background:rgba(255,255,255,.78);box-shadow:0 4px 0 rgba(31,58,95,.12);pointer-events:none}
    .gt-counter span{width:clamp(13px,2.2vh,22px);aspect-ratio:1;border-radius:50%;background:#dbe6ee;
      box-shadow:inset 0 2px 0 rgba(0,0,0,.08);transition:background .2s}
    .gt-counter span.filled{background:#5cc46b;box-shadow:inset 0 2px 0 rgba(255,255,255,.45)}

    /* ---------- Scene: sky, houses, sidewalk, and road ---------- */
    .gt-scene{position:relative;flex:1;min-height:0;overflow:hidden;
      background:linear-gradient(#8fd3f7,#dff3ff 58%,#f6fcff);transition:background .6s}
    /* Drawn sun and clouds (emoji look small and gray on iPad) */
    .gt-sun{position:absolute;z-index:0;top:5%;right:clamp(96px,15vh,140px);width:clamp(48px,10vh,96px);aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle at 40% 38%,#fff6b8,#ffd23f 55%,#ffb61e);
      box-shadow:0 0 0 clamp(5px,1vh,10px) rgba(255,224,102,.45),0 0 34px 10px rgba(255,210,63,.55)}
    .gt-sun::before{content:"";position:absolute;inset:-34%;z-index:-1;border-radius:50%;
      background:repeating-conic-gradient(rgba(255,206,52,.75) 0 9deg,rgba(255,206,52,0) 9deg 30deg);
      animation:gt-rays 60s linear infinite}
    @keyframes gt-rays{to{transform:rotate(1turn)}}
    .gt-cloud{position:absolute;width:calc(clamp(74px,14vw,176px) * var(--s,1));aspect-ratio:2.4/1;opacity:.95;
      background:
        radial-gradient(closest-side,#fff 94%,rgba(255,255,255,0)) 6% 100%/30% 72% no-repeat,
        radial-gradient(closest-side,#fff 94%,rgba(255,255,255,0)) 44% 0/44% 100% no-repeat,
        radial-gradient(closest-side,#fff 94%,rgba(255,255,255,0)) 90% 90%/32% 76% no-repeat,
        radial-gradient(closest-side,#f4f9fd 94%,rgba(255,255,255,0)) 50% 100%/94% 52% no-repeat;
      filter:drop-shadow(0 5px 6px rgba(120,170,210,.3));animation:gt-drift 26s ease-in-out infinite alternate}
    .gt-cloud-1{top:9%;left:9%;animation-duration:24s}
    .gt-cloud-2{top:24%;left:42%;--s:.7;animation-duration:32s;opacity:.8}
    .gt-cloud-3{top:12%;left:62%;--s:.85;animation-duration:29s;opacity:.88}
    @keyframes gt-drift{to{transform:translateX(clamp(18px,6vw,80px))}}

    .gt-houses{position:absolute;left:0;right:0;bottom:30%;z-index:1;display:flex;align-items:flex-end;
      justify-content:space-around;padding:0 3%}
    /* House: roof with eaves and chimney, two stories of mullioned windows, and a door with handle */
    .gt-house{position:relative;width:clamp(62px,15vw,190px);display:flex;flex-direction:column;align-items:stretch;
      --roofh:calc(clamp(26px,min(7vh,9vw),66px) * var(--f,1));
      filter:drop-shadow(0 6px 8px rgba(60,90,120,.14))}
    .gt-house-chimney{position:absolute;right:20%;top:calc(var(--roofh) * .08);width:12%;height:calc(var(--roofh) * .6);
      background:linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),var(--roof,#b06a4a);border-radius:2px 2px 0 0;
      box-shadow:inset 0 4px 0 rgba(0,0,0,.18)}
    .gt-house-roof{position:relative;margin:0 -7%;height:var(--roofh);
      background:linear-gradient(rgba(0,0,0,0) 84%,rgba(0,0,0,.22) 84%),
        repeating-linear-gradient(rgba(0,0,0,.08) 0 2px,rgba(0,0,0,0) 2px 22%),var(--roof,#b06a4a);
      clip-path:polygon(50% 0,100% 100%,0 100%)}
    .gt-house-body{position:relative;height:calc(clamp(56px,min(15vh,24vw),150px) * var(--f,1));background:var(--wall,#f4dfb9);
      box-shadow:inset 0 -7px 0 rgba(0,0,0,.06),inset 0 8px 6px -4px rgba(0,0,0,.12)}
    .gt-win{position:absolute;width:26%;height:30%;border-radius:2px;
      background:linear-gradient(90deg,rgba(0,0,0,0) 45%,#fff 45% 55%,rgba(0,0,0,0) 55%),
        linear-gradient(rgba(0,0,0,0) 45%,#fff 45% 55%,rgba(0,0,0,0) 55%),
        linear-gradient(160deg,#eef9ff 0 35%,#b8e0f7 36%);
      box-shadow:0 0 0 clamp(2px,.4vw,4px) #fff,0 clamp(3px,.6vw,6px) 0 clamp(2px,.4vw,4px) rgba(0,0,0,.12)}
    .gt-win:nth-child(1){left:14%;top:13%} .gt-win:nth-child(2){right:14%;top:13%} .gt-win:nth-child(3){left:14%;top:56%}
    .gt-door{position:absolute;right:15%;bottom:0;width:27%;height:44%;border-radius:clamp(4px,1vw,12px) clamp(4px,1vw,12px) 0 0;
      background:radial-gradient(circle at 78% 55%,#ffd23f 0 6%,rgba(0,0,0,0) 7%),
        linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,.2)),var(--roof,#b06a4a);
      box-shadow:inset 0 0 0 clamp(2px,.3vw,3px) rgba(0,0,0,.15)}
    /* Drawn trees between houses: trunk + canopy (round, pine, or autumn colors) */
    .gt-tree{position:relative;align-self:flex-end;width:clamp(30px,6vw,80px);aspect-ratio:.68;
      --k1:#8fd46a;--k2:#4f9a3c;filter:drop-shadow(0 5px 6px rgba(40,90,50,.2))}
    .gt-tree::before{content:"";position:absolute;left:42%;bottom:0;width:16%;height:36%;border-radius:3px 3px 0 0;
      background:linear-gradient(90deg,#8a5a34,#6b4226)}
    .gt-tree::after{content:"";position:absolute;left:0;right:0;top:0;height:76%;border-radius:50% 50% 46% 46%;
      background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.3) 0 14%,rgba(255,255,255,0) 15%),
        radial-gradient(circle at 70% 64%,rgba(0,0,0,.12) 0 16%,rgba(0,0,0,0) 17%),
        radial-gradient(circle at 36% 30%,var(--k1),var(--k2))}
    .gt-tree.autumn{--k1:#ffc44d;--k2:#e0702a}
    .gt-tree.pine{--k1:#5fb064;--k2:#2f7340}
    .gt-tree.pine::after{height:86%;border-radius:0;background:linear-gradient(100deg,var(--k1),var(--k2));
      clip-path:polygon(50% 0,74% 30%,63% 30%,86% 60%,72% 60%,100% 92%,0 92%,28% 60%,14% 60%,37% 30%,26% 30%)}

    /* Grass strip in front of houses, paving slabs, and curb down to the road */
    .gt-sidewalk{position:absolute;left:0;right:0;bottom:15%;height:15%;z-index:0;
      background:
        linear-gradient(#8fd06a,#6bb34c 80%,#5a9a40) 0 0/100% 24% no-repeat,
        linear-gradient(#f6f3ec,#d9d3c7 70%,#b9b2a4) 0 100%/100% 17% no-repeat,
        linear-gradient(rgba(0,0,0,0) 48%,rgba(120,110,95,.2) 48% 52%,rgba(0,0,0,0) 52%) 0 59%/100% 59% no-repeat,
        repeating-linear-gradient(90deg,rgba(120,110,95,.24) 0 2px,rgba(0,0,0,0) 2px clamp(56px,9vw,104px)) 0 59%/100% 59% no-repeat,
        linear-gradient(#ece6da,#e2dbcd);
      box-shadow:inset 0 -2px 0 #a59e90}
    .gt-road{position:absolute;left:0;right:0;bottom:0;height:15%;background:#5f6673;
      background-image:repeating-linear-gradient(90deg,#ffd23f 0 30px,rgba(0,0,0,0) 30px 74px);
      background-size:100% 6px;background-position:0 58%;background-repeat:no-repeat;
      box-shadow:inset 0 5px 0 rgba(0,0,0,.18)}

    /* ---------- Garbage truck ---------- */
    .gt-truck{position:absolute;left:50%;bottom:calc(clamp(6px,2vh,18px) + 1%);z-index:2;width:clamp(150px,30vw,360px);aspect-ratio:2.2/1;
      transform:translateX(calc(-50% + var(--dx,0px)));
      transition:transform .9s cubic-bezier(.35,.05,.55,1);pointer-events:none}
    .gt-truck.driving{transition-duration:1.6s}
    /* Chassis and bumper under the truck */
    .gt-truck::before{content:"";position:absolute;left:2%;right:0;bottom:13%;height:12%;border-radius:3px 4px 4px 3px;
      background:linear-gradient(#5b6170,#3a3f4b);box-shadow:inset 0 2px 0 rgba(255,255,255,.18)}
    .gt-truck-box{position:absolute;left:0;bottom:22%;width:68%;height:72%;border-radius:12px 8px 3px 6px;
      background:
        linear-gradient(rgba(0,0,0,0) 52%,#f4f7f2 52% 60%,rgba(0,0,0,0) 60%),
        repeating-linear-gradient(90deg,rgba(0,0,0,.09) 0 3px,rgba(0,0,0,0) 3px 16%),
        linear-gradient(#6cc581,#3d8d54);
      box-shadow:inset 0 6px 0 rgba(255,255,255,.3),inset 0 -8px 0 rgba(0,0,0,.14),inset -4px 0 0 rgba(0,0,0,.12)}
    /* Rear compactor tailgate where bins empty: dark opening and red taillight */
    .gt-truck-rear{position:absolute;left:-1%;bottom:22%;width:10%;height:62%;border-radius:8px 3px 3px 8px;
      background:linear-gradient(90deg,#24603a,#2f7a44);box-shadow:inset 2px 0 0 rgba(255,255,255,.18)}
    .gt-truck-rear::after{content:"";position:absolute;left:18%;bottom:8%;width:40%;height:12%;border-radius:2px;background:#ff5a4f}
    .gt-truck-cab{position:absolute;right:0;bottom:22%;width:30%;height:60%;border-radius:8px 34% 6px 4px;
      background:linear-gradient(#ffb14a,#ef8a2b);box-shadow:inset 0 4px 0 rgba(255,255,255,.3),
        inset 0 -6px 0 rgba(0,0,0,.12)}
    /* Door outline and handle */
    .gt-truck-cab::before{content:"";position:absolute;left:16%;top:22%;width:44%;bottom:12%;border-radius:4px;
      box-shadow:inset 0 0 0 2px rgba(150,70,10,.3)}
    .gt-truck-cab::after{content:"";position:absolute;left:44%;top:56%;width:12%;height:5%;border-radius:2px;background:rgba(120,55,8,.5)}
    .gt-truck-win{position:absolute;right:3%;bottom:52%;width:21%;height:26%;border-radius:3px 60% 3px 3px;
      background:linear-gradient(135deg,#eaf7ff 0 40%,#bfe3fb 40% 55%,#d6efff 55%);box-shadow:inset 0 0 0 2px rgba(31,58,95,.28)}
    .gt-truck-light{position:absolute;right:0;bottom:27%;width:5%;height:9%;border-radius:3px 0 0 3px;background:#fff3b0;
      box-shadow:0 0 8px #fff3b0}
    .gt-truck-beacon{position:absolute;right:12%;bottom:81%;width:10%;height:7%;border-radius:4px 4px 1px 1px;
      background:#4d96ff;animation:gt-beacon 1.1s steps(1,end) infinite}
    @keyframes gt-beacon{50%{background:#9ecbff;box-shadow:0 0 12px #9ecbff}}
    .gt-truck-wheel{position:absolute;bottom:0;width:19%;aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle,#5b6170 0 8%,rgba(0,0,0,0) 9%),
        radial-gradient(circle,rgba(0,0,0,0) 0 31%,#9aa1b0 32% 35%,#2b2f3a 36% 66%,#3a3f4b 67%),
        repeating-conic-gradient(#d4d7df 0 12%,#a3a8b5 12% 20%);
      filter:drop-shadow(0 2px 0 rgba(0,0,0,.22));
      /* wheel rotates proportionally to truck displacement (--roll set in start()), inheriting truck timing */
      transform:rotate(var(--roll,0deg));transition:inherit}
    .gt-wheel-a{left:11%} .gt-wheel-b{right:13%}
    .gt-truck.shaking .gt-truck-box{animation:gt-shake .16s linear infinite}
    @keyframes gt-shake{25%{transform:translateY(-2px)}75%{transform:translateY(2px)}}

    /* Pile spot on the sidewalk where the current trash item rests */
    .gt-pile{position:absolute;left:22%;bottom:24%;width:0;height:0;z-index:0}
    .gt-pile::after{content:"";position:absolute;left:50%;top:calc(var(--st) * .36);width:calc(var(--st) * .72);
      aspect-ratio:2.6/1;transform:translate(-50%,-50%);border-radius:50%;
      background:radial-gradient(closest-side,rgba(90,70,45,.2),rgba(90,70,45,0))}

    /* ---------- Draggable trash item ---------- */
    .gt-item{position:absolute;left:0;top:0;z-index:40;width:var(--st);height:var(--st);
      display:grid;place-items:center;border-radius:50%;
      background:radial-gradient(closest-side,rgba(255,250,232,.55) 0 32%,rgba(255,250,232,0) 92%);
      filter:drop-shadow(0 0 3px rgba(31,58,95,.32)) drop-shadow(0 8px 8px rgba(40,70,100,.28));
      transform-origin:50% 50%;will-change:transform;touch-action:none;cursor:grab;
      -webkit-user-drag:none;-webkit-touch-callout:none}
    .gt-item img{width:92%;height:92%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .gt-item.lifted{cursor:grabbing;z-index:41;
      filter:drop-shadow(0 16px 14px rgba(40,70,100,.34)) drop-shadow(0 0 14px rgba(255,255,255,.95))}
    .gt-item.selected{filter:drop-shadow(0 10px 10px rgba(40,70,100,.3)) drop-shadow(0 0 18px #fff);
      animation:gt-pulse 1.3s ease-in-out infinite}
    @keyframes gt-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.95)}55%{box-shadow:0 0 0 12px rgba(255,255,255,0)}}
    .gt-item.new{animation:gt-in .45s ease-out}
    @keyframes gt-in{from{opacity:0}to{opacity:1}}

    /* ---------- Bins ---------- */
    .gt-bins{position:relative;z-index:3;display:flex;justify-content:center;align-items:flex-end;
      gap:clamp(8px,1.6vw,22px);height:var(--binh);margin-top:calc(-1 * clamp(6px,2vh,18px));
      padding:0 max(4px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(4px,env(safe-area-inset-left,0px))}
    .gt-bin{position:relative;flex:1 1 0;max-width:clamp(180px,26vw,300px);height:100%;min-width:92px;display:flex;flex-direction:column;
      padding:0;background:transparent;border:0;cursor:pointer;transform-origin:50% 100%;
      touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .gt-bin.hidden{display:none}
    /* Front-facing wheeled bin: lid with handle, tapered body, two wheels */
    .gt-bin{padding-bottom:calc(var(--binh) * .08)}
    .gt-bin::after{content:"";position:absolute;left:10%;right:10%;bottom:0;height:calc(var(--binh) * .11);
      pointer-events:none;--w:radial-gradient(circle closest-side,#9aa1b0 0 28%,#2b2f3a 33% 94%,rgba(0,0,0,0) 100%);
      background:var(--w) left/calc(var(--binh) * .11) 100% no-repeat,var(--w) right/calc(var(--binh) * .11) 100% no-repeat}
    .gt-bin .gt-lid{display:block;position:relative;z-index:1;height:15%;margin:0 -2%;border-radius:14px 14px 6px 6px;
      background:linear-gradient(rgba(255,255,255,.38),rgba(255,255,255,0) 45%,rgba(0,0,0,.18)),var(--lid);
      box-shadow:0 4px 0 rgba(0,0,0,.22)}
    .gt-bin .gt-lid::after{content:"";position:absolute;left:50%;top:-16%;transform:translateX(-50%);
      width:42%;height:36%;border-radius:8px 8px 3px 3px;background:var(--lid);
      box-shadow:inset 0 3px 0 rgba(255,255,255,.3),inset 0 -3px 0 rgba(0,0,0,.25)}
    .gt-bin .gt-body{position:relative;flex:1;display:grid;place-items:center;margin:0 1.5%;
      border-radius:4px 4px 14px 14px;clip-path:polygon(0 0,100% 0,95% 100%,5% 100%);container-type:inline-size;
      background:
        linear-gradient(90deg,rgba(0,0,0,.16),rgba(0,0,0,0) 14% 86%,rgba(0,0,0,.16)),
        linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,0) 12%,rgba(255,255,255,.12) 70%,rgba(0,0,0,.14)),var(--body);
      transition:transform .15s}
    .gt-bin .gt-body::after{content:"";position:absolute;left:14%;right:14%;bottom:7%;height:6%;
      border-radius:6px;background:rgba(0,0,0,.2)}
    /* Icon sits on a white badge so it stands out on every bin color */
    .gt-icon{display:grid;place-items:center;width:min(calc(var(--binh) * .56),78%);aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle at 50% 38%,#fff,#eef3f6);box-shadow:0 4px 0 rgba(0,0,0,.2),inset 0 -4px 0 rgba(31,58,95,.08);
      transition:opacity .3s,transform .3s}
    .gt-icon img{width:78%;height:78%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .gt-bin.emptied .gt-icon{opacity:0;transform:scale(.55)}

    .gt-bin.hop{animation:gt-hop .75s cubic-bezier(.3,1.3,.5,1)}
    .gt-bin.hop .gt-lid{animation:gt-lid .75s ease-out}
    @keyframes gt-hop{0%,100%{transform:none}30%{transform:translateY(-16px) scale(1.05,.95)}
      62%{transform:translateY(0) scale(.97,1.04)}82%{transform:translateY(-4px) scale(1,1)}}
    @keyframes gt-lid{0%,100%{transform:none}30%{transform:rotate(-9deg) translateY(-5px)}}
    .gt-bin.hint{animation:gt-wiggle .7s ease-in-out 3;filter:drop-shadow(0 0 20px #fff)}
    @keyframes gt-wiggle{0%,100%{transform:none}20%{transform:rotate(-4deg)}55%{transform:rotate(4deg)}80%{transform:rotate(-2deg)}}
    .gt-bin.wrong{animation:gt-shake-bin .32s}
    @keyframes gt-shake-bin{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
    .gt-bin.over{filter:drop-shadow(0 0 18px #fff) brightness(1.1)}
    .gt-bin.over .gt-body{transform:translateY(-5px)}
    .gt-bin.over .gt-lid{transform:translateY(-5px)}
    .gt-bin.empty{animation:gt-empty 1.5s cubic-bezier(.35,0,.35,1)}
    /* Bin lifts up to the rear of the truck and tips into it (rear is on the left, so clockwise) */
    @keyframes gt-empty{0%,100%{transform:none}
      18%{transform:translateY(calc(var(--lift,60px) * -1)) scale(.86)}
      32%,58%{transform:translateY(calc(var(--lift,60px) * -1)) rotate(40deg) scale(.86)}
      72%{transform:translateY(calc(var(--lift,60px) * -1)) scale(.86)}}
    .gt-bin.new{animation:gt-new-in .85s cubic-bezier(.3,1.5,.5,1)}
    @keyframes gt-new-in{0%{transform:translateY(70px) scale(.55);opacity:0}55%{opacity:1}100%{transform:none;opacity:1}}

    /* Portrait phone: trash centered, bins as wide buttons along the bottom */
    @media (max-aspect-ratio:1/1){
      .gt-pile{left:50%;bottom:26%}
      .gt-sun{top:17%;left:9%;right:auto;width:clamp(40px,12vw,72px)}
      .gt-cloud-3{top:20%;left:66%}
      .gt-cloud-1{top:31%;left:4%}
      .gt-house{width:clamp(54px,16vw,110px)}
      .gt-truck{width:clamp(150px,52vw,260px)}
      .gt-tree{width:clamp(28px,8vw,60px)}
    }
    @media (prefers-reduced-motion:reduce){
      .gt-cloud,.gt-truck-beacon,.gt-sun::before{animation:none}
      .gt-truck,.gt-bin .gt-body,.gt-bin .gt-lid,.gt-counter span{transition:none}
      .gt-bin.hop,.gt-bin.hint,.gt-bin.wrong,.gt-bin.empty,.gt-bin.new,
      .gt-bin.hop .gt-lid,.gt-item.selected,.gt-item.new,.gt-truck.shaking .gt-truck-box{animation:none}
    }
  `);

  let root, alive, timers, gt, truck, pile, bins, item, drag, selected, busy, queue, count, streetIdx, finished,
    waitIntro, lastWrong, sources;
  let rollObs;
  const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
  const q = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];

  /* ---------- Sound (small Web Audio building blocks) ---------- */
  // Track all active nodes so they stop immediately on exit
  const track = n => { sources.push(n); return n; };
  function stopAudio() {
    sources.forEach(n => { try { n.stop(); } catch (e) {} });
    sources = [];
  }
  function tone(type, pts, t0, dur, peak = .3, lp = 0, vib = null) {
    const a = Game.audio(), t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(pts[0][1], t);
    pts.slice(1).forEach(([f, hz]) => o.frequency.exponentialRampToValueAtTime(hz, t + f * dur));
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(.06, dur * .25));
    g.gain.setValueAtTime(peak, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let n = o;
    if (lp) { const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; o.connect(f); n = f; }
    if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1];
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05); track(l); }
    n.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05); track(o);
  }
  function noise(t0, dur, freq, peak = .3, qv = 1, to = 0) {
    const a = Game.audio(), t = a.currentTime + t0, len = Math.max(1, Math.ceil(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = "bandpass"; f.Q.value = qv; f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .03);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur); track(s);
  }
  // Trash lands in a bin: a soft clunk
  function clunk() {
    try {
      tone("sine", [[0, 300], [.3, 118], [1, 68]], 0, .3, .4, 0, [11, 24]);
      noise(0, .09, 230, .2, 1.2, 85);
      tone("triangle", [[0, 640], [1, 300]], .01, .09, .1);
    } catch (e) {}
  }
  // Truck crushes the trash: bursts of noise + low rumble
  function crunch() {
    try {
      for (let i = 0; i < 7; i++) {
        const dur = .09;
        noise(i * .1, dur, 420 + Math.random() * 1300, .16, .8);
      }
      tone("sawtooth", [[0, 90], [.5, 62], [1, 44]], 0, .78, .12, 420);
    } catch (e) {}
  }
  // Truck engine
  function engine(sec) {
    try {
      const a = Game.audio(), t = a.currentTime, o = a.createOscillator(), o2 = a.createOscillator(),
        g = a.createGain(), lp = a.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.setValueAtTime(56, t); o.frequency.linearRampToValueAtTime(76, t + sec * .7);
      o2.type = "square"; o2.frequency.value = 28;
      lp.type = "lowpass"; lp.frequency.value = 300;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.055, t + .15);
      g.gain.setValueAtTime(.055, t + Math.max(.2, sec - .35)); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
      o.connect(lp); o2.connect(lp); lp.connect(g).connect(a.destination);
      o.start(t); o2.start(t); o.stop(t + sec + .06); o2.stop(t + sec + .06); track(o); track(o2);
    } catch (e) {}
  }
  // Horn honk and reverse beeps
  const honk = () => { try {
    tone("square", [[0, 440]], 0, .16, .09, 2200);
    tone("square", [[0, 494]], .24, .2, .09, 2200);
  } catch (e) {} };
  const backupBeep = () => { try { Game.tone([1250, 1250, 1250], .17, "square"); } catch (e) {} };

  /* ---------- Helpers ---------- */
  const gtRect = () => gt.getBoundingClientRect();
  function pilePos() {
    const s = gtRect(), r = pile.getBoundingClientRect();
    const w = item && item.el ? item.el.offsetWidth : 0;
    return { x: r.left - s.left - w / 2, y: r.top - s.top - w / 2 };
  }
  function binFor(type) { return bins.find(b => b.dataset.type === type && !b.classList.contains("hidden")); }
  function clearSelection() {
    selected = false;
    all(".gt-item").forEach(e => e.classList.remove("selected"));
  }
  function updateCounter() {
    all(".gt-counter span").forEach((s, i) => s.classList.toggle("filled", i < count));
  }

  // Bin under pointer (or nearest bin when released slightly off)
  function binUnder(x, y, hovering) {
    let best = null, minDist = Infinity;
    for (const b of bins) {
      if (b.classList.contains("hidden")) continue;
      const r = b.getBoundingClientRect();
      const pad = hovering ? 26 : 44;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return b;
      const dist = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (dist < minDist) { minDist = dist; best = b; }
    }
    return !hovering && minDist < 120 ? best : null;
  }

  /* ---------- Trash items ---------- */
  function speakItem() {
    if (!alive || busy || !item || !item.el) return;
    const s = item;
    Game.say(s.text + " Hvor skal det hen?", null, [s.key, "trash-where"]);
  }
  function speakAfterIntro() { if (!alive || !waitIntro) return; waitIntro = false; speakItem(); }

  function nextItem() {
    if (!alive) return;
    busy = false; clearSelection();
    if (!queue.length) return;
    const s = queue.shift();
    const el = document.createElement("div");
    el.className = "gt-item new";
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", s.text);
    el.innerHTML = `<img src="images/garbage-truck/${s.img}.webp" alt="" draggable="false">`;
    el.addEventListener("pointerdown", startDrag);
    el.addEventListener("contextmenu", e => e.preventDefault());
    gt.appendChild(el);
    item = { bin: s.bin, text: s.text, key: s.key, el, x: 0, y: 0 };
    const p = pilePos();
    item.x = p.x; item.y = p.y;
    el.style.transform = `translate(${p.x}px,${p.y}px)`;
    later(() => { if (el.isConnected) el.classList.remove("new"); }, 700);
    if (!waitIntro) later(speakItem, 220);
  }

  function glideBack() {
    if (!item || !item.el) return;
    const el = item.el, p = pilePos();
    item.x = p.x; item.y = p.y;
    el.classList.remove("lifted");
    el.style.transition = "transform .45s cubic-bezier(.3,1.25,.5,1)";
    el.style.transform = `translate(${p.x}px,${p.y}px)`;
    later(() => { if (el.isConnected && !drag) el.style.transition = ""; }, 500);
  }

  function onWrong(bin) {
    if (!item || !item.el) return;
    if (bin) {
      bin.classList.remove("wrong"); void bin.offsetWidth; bin.classList.add("wrong");
      later(() => bin.classList.remove("wrong"), 700);
    }
    const rightBin = binFor(item.bin);
    if (rightBin) { // the right bin wiggles and glows softly
      rightBin.classList.remove("hint"); void rightBin.offsetWidth; rightBin.classList.add("hint");
      later(() => rightBin.classList.remove("hint"), 2400);
    }
    clearSelection();
    glideBack();
    try { Game.sfx.wrong(); } catch (e) {}
    const now = Date.now();
    if (now - lastWrong > 1300) {
      lastWrong = now;
      Game.say("Nej, det skal et andet sted hen. Prøv igen!", null, "trash-wrong");
    }
  }

  // Trash item flies in an arc into the bin
  function dropInto(bin) {
    if (!item || !item.el || busy) return;
    busy = true;
    const el = item.el, x0 = item.x, y0 = item.y;
    clearSelection();
    el.classList.remove("lifted");
    el.style.pointerEvents = "none";
    el.style.transition = "none";
    const s = gtRect(), r = bin.getBoundingClientRect();
    const w = el.offsetWidth;
    const tx = r.left + r.width / 2 - s.left - w / 2;
    const ty = r.top + r.height / 2 - s.top - w / 2;
    const mx = (x0 + tx) / 2, my = Math.min(y0, ty) - Math.max(60, Math.abs(ty - y0) * .38);
    let landed = false;
    const land = () => { if (landed) return; landed = true; onLand(el, bin); };
    const kf = [
      { transform: `translate(${x0}px,${y0}px) scale(1.05) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${mx}px,${my}px) scale(.94) rotate(10deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${tx}px,${ty}px) scale(.3) rotate(22deg)`, opacity: .2 }
    ];
    try {
      const an = el.animate(kf, { duration: still ? 140 : 440, easing: "cubic-bezier(.4,.05,.6,1)", fill: "forwards" });
      an.onfinish = land;
      an.oncancel = land;
    } catch (e) { land(); }
  }

  function onLand(el, bin) {
    if (el && el.isConnected) el.remove();
    item = null;
    if (!alive) return;
    bin.classList.remove("hop"); void bin.offsetWidth; bin.classList.add("hop");
    clunk();
    Game.burstAt(bin, "⭐✨");
    const praise = PRAISE[Math.random() * PRAISE.length | 0];
    Game.say(praise[0], null, praise[1]);
    count++;
    updateCounter();
    later(() => bin.classList.remove("hop"), 800);
    const done = count >= 5;
    later(done ? streetDone : nextItem, done ? 2000 : 1650);
  }

  /* ---------- Dragging (plus tap-to-select for the youngest) ---------- */
  function startDrag(e) {
    if (!alive || busy || !item) return;
    if (e.pointerType === "mouse" && e.button > 0) return;
    const el = item.el;
    if (!el || !el.isConnected) return;
    if (drag) { // another finger or a lost pointerup: start fresh
      clearDrag();
      drag = null;
    }
    const r = el.getBoundingClientRect();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false,
      gx: e.clientX - r.left, gy: e.clientY - r.top, gt: gtRect() };
    // Safety watchdog so the item never gets stuck if pointerup is lost outside the window
    drag.guard = later(() => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      if (item && item.el) { item.el.classList.remove("lifted"); glideBack(); }
      bins.forEach(x => x.classList.remove("over"));
    }, 8000);
    el.style.transition = "none";
    el.classList.add("lifted");
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    try { e.preventDefault(); } catch (err) {}
  }

  function clearDrag() {
    if (drag && drag.guard) clearTimeout(drag.guard);
    bins.forEach(x => x.classList.remove("over"));
  }

  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.id || !item || !item.el) return;
    if (e.pointerType === "mouse" && e.buttons === 0) { endDrag(e); return; }
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 10) {
      drag.moved = true;
      clearSelection();
    }
    if (!drag.moved) return;
    item.x = e.clientX - drag.gx - drag.gt.left;
    item.y = e.clientY - drag.gy - drag.gt.top;
    item.el.style.transform = `translate(${item.x}px,${item.y}px) scale(1.06) rotate(-3deg)`;
    const b = binUnder(e.clientX, e.clientY, true);
    bins.forEach(x => x.classList.toggle("over", x === b));
    try { e.preventDefault(); } catch (err) {}
  }

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    clearDrag();
    drag = null;
    const el = item && item.el;
    try { if (el) el.releasePointerCapture(e.pointerId); } catch (err) {}
    if (!el || !el.isConnected) return;
    if (!d.moved) { // tap: select the item and announce what it is
      el.classList.remove("lifted");
      selectItem();
      return;
    }
    const b = binUnder(e.clientX, e.clientY, false);
    if (!b) { glideBack(); return; }
    if (b.dataset.type === item.bin) dropInto(b); else onWrong(b);
  }

  function cancelDrag(e) {
    if (drag && drag.id === e.pointerId) {
      clearDrag();
      drag = null;
      glideBack();
    }
  }

  function selectItem() {
    if (!alive || busy || !item || !item.el) return;
    selected = true;
    item.el.classList.add("selected");
    speakItem();
  }

  /* ---------- Bins ---------- */
  function tapBin(b) {
    if (!alive || busy || !item) return;
    if (!selected) { // youngest kids may tap a bin first: speak the bin's name
      const el = item.el;
      if (el) { el.classList.remove("selected"); void el.offsetWidth; el.classList.add("selected"); }
      selected = true;
      const now = Date.now();
      if (now - lastWrong > 900) {
        lastWrong = now;
        const t = BINS[b.dataset.type];
        Game.say(t.name.charAt(0).toUpperCase() + t.name.slice(1) + "!", null, t.audio);
      }
      return;
    }
    if (b.dataset.type === item.bin) dropInto(b); else onWrong(b);
  }

  /* ---------- Street, emptying, and truck ---------- */
  function buildHouses(n) {
    const g = STREETS[n % STREETS.length];
    const scene = q(".gt-scene");
    scene.style.background = `linear-gradient(${g.sky[0]},${g.sky[1]} 58%,#f6fcff)`;
    const houses = q(".gt-houses");
    houses.innerHTML = "";
    g.houses.forEach(([wall, roof], i) => {
      const d = document.createElement("div");
      d.className = "gt-house";
      d.style.setProperty("--wall", wall);
      d.style.setProperty("--roof", roof);
      d.style.setProperty("--f", (0.8 + ((i * 29) % 4) * .09).toFixed(2));
      d.innerHTML = `<i class="gt-house-chimney"></i><div class="gt-house-roof"></div>
        <div class="gt-house-body"><i class="gt-win"></i><i class="gt-win"></i><i class="gt-win"></i><i class="gt-door"></i></div>`;
      houses.appendChild(d);
      if (i === 0 || i === 2) { // a tree after the first and third house
        const t = document.createElement("div");
        t.className = "gt-tree " + g.tree;
        houses.appendChild(t);
      }
    });
  }

  function buildBins() {
    const wrap = q(".gt-bins");
    wrap.innerHTML = "";
    bins = [];
    ["food", "paper", "glass"].forEach(t => {
      const d = BINS[t];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gt-bin" + (t === "glass" ? " hidden" : "");
      b.dataset.type = t;
      b.style.setProperty("--body", d.body);
      b.style.setProperty("--lid", d.lid);
      b.setAttribute("aria-label", "Spand til " + d.name);
      b.innerHTML = `<span class="gt-lid"></span><span class="gt-body"><span class="gt-icon"><img src="${d.icon}" alt="" draggable="false"></span></span>`;
      b.addEventListener("click", () => tapBin(b));
      wrap.appendChild(b);
      bins.push(b);
    });
  }

  // Five trash items: every active bin type appears at least once, shuffled.
  // First street only uses easy items (food and paper).
  function newQueue() {
    const types = streetIdx === 0 ? ["food", "paper"] : ["food", "paper", "glass"];
    const pool = Game.shuffle(TRASH.filter(s => types.includes(s.bin) && (streetIdx > 0 || s.easy)));
    const k = [];
    types.forEach(t => {
      const i = pool.findIndex(s => s.bin === t);
      if (i >= 0) k.push(pool.splice(i, 1)[0]);
    });
    while (k.length < 5 && pool.length) k.push(pool.pop());
    Game.shuffle(k);
    // avoid two items of the same bin back-to-back when possible
    for (let i = 1; i < k.length; i++) {
      if (k[i].bin !== k[i - 1].bin) continue;
      const j = k.findIndex((s, idx) => idx > i && s.bin !== k[i - 1].bin);
      if (j > i) { const tmp = k[i]; k[i] = k[j]; k[j] = tmp; }
    }
    return k;
  }

  function startStreet() {
    count = 0; updateCounter();
    bins.forEach(b => b.classList.remove("emptied", "hop", "hint", "wrong", "empty", "over"));
    queue = newQueue();
    waitIntro = true;
    later(nextItem, streetIdx === 0 ? 900 : 1500);
    if (streetIdx === 0) Game.say(INTRO_TEXT, speakAfterIntro, "trash-hi");
    else {
      const glass = bins.find(b => b.dataset.type === "glass");
      const newGlass = glass.classList.contains("hidden");
      if (newGlass) {
        glass.classList.remove("hidden");
        glass.classList.remove("new"); void glass.offsetWidth; glass.classList.add("new");
        later(() => glass.classList.remove("new"), 1000);
      }
      const text = newGlass ? "Se, en ny gade! Nu har vi også en spand til glas." : "Se, en ny gade!";
      const keys = newGlass ? ["trash-new-street", "trash-glass-bin"] : ["trash-new-street"];
      Game.say(text, speakAfterIntro, keys);
    }
    later(speakAfterIntro, 7000); // fallback if intro is interrupted
  }

  function streetDone() {
    if (!alive) return;
    busy = true; clearSelection();
    finished++;
    Game.say("Alle fem er på plads! Nu tømmer skraldebilen spandene.", null, "trash-street-done");
    later(emptyAll, 1600);
  }

  function emptyAll() {
    if (!alive) return;
    truck.style.setProperty("--dx", "-16px"); // truck backs up toward the bins
    backupBeep();
    later(() => {
      if (!alive) return;
      const list = bins.filter(b => !b.classList.contains("hidden"));
      let i = 0;
      const nextBin = () => {
        if (!alive) return;
        if (i >= list.length) { driveAway(); return; }
        emptyBin(list[i++]);
        later(nextBin, 1800);
      };
      nextBin();
    }, 1100);
  }

  // Truck lines up with the bin, lifts and tips it, and crushes the trash
  function emptyBin(b) {
    const s = gtRect(), r = b.getBoundingClientRect(), truckW = truck.offsetWidth;
    const center = s.left + s.width / 2;
    const rear = center - truckW / 2 + truckW * .04; // rear tailgate of the truck
    let dx = (r.left + r.width * .62) - rear; // rear stops slightly right of bin center
    const max = Math.max(0, s.width / 2 - truckW / 2 - 8);
    dx = Math.max(-max, Math.min(max, dx));
    truck.style.setProperty("--dx", dx.toFixed(1) + "px");
    engine(.7);
    later(() => {
      if (!alive) return;
      // lift the bottom of the bin up to the truck's body so it tips into the rear
      const br = truck.getBoundingClientRect();
      const lift = Math.max(48, r.bottom - (br.top + br.height * .7));
      b.style.setProperty("--lift", lift.toFixed(0) + "px");
      b.classList.remove("empty"); void b.offsetWidth; b.classList.add("empty");
      later(() => {
        if (!alive) return;
        crunch();
        truck.classList.add("shaking");
        b.classList.add("emptied");
        Game.burstAt(b, "💨✨");
      }, 560);
      later(() => {
        truck.classList.remove("shaking");
        b.classList.remove("empty");
      }, 1560);
    }, 320);
  }

  function driveAway() {
    const partyNow = finished % 3 === 0;
    if (partyNow) later(party, 300);
    const wait = partyNow ? 3600 : 0; // truck stays parked during the celebration
    truck.style.setProperty("--dx", "0px");
    later(() => {
      if (!alive) return;
      honk();
      engine(1.5);
      truck.classList.add("driving");
      truck.style.setProperty("--dx", (innerWidth + 700) + "px");
      Game.burstAt(truck, "💨");
    }, 550 + wait);
    later(prepareNextStreet, 2600 + wait);
  }

  function prepareNextStreet() {
    if (!alive) return;
    streetIdx++;
    buildHouses(streetIdx);
    // truck drives in from the left again
    truck.classList.remove("driving");
    truck.style.transition = "none";
    truck.style.setProperty("--dx", (-(innerWidth + 700)) + "px");
    void truck.offsetWidth;
    requestAnimationFrame(() => {
      if (!alive) return;
      truck.style.transition = "";
      truck.style.setProperty("--dx", "0px");
      engine(1.4);
    });
    bins.forEach(b => b.classList.remove("hop", "hint", "wrong", "empty", "over"));
    startStreet();
  }

  function party() {
    Game.sfx.fanfare();
    Game.say("Hurra! Du er en rigtig skraldehelt!", null, "trash-party");
    for (let i = 0; i < 8; i++) {
      later(() => Game.burst(innerWidth * (.1 + Math.random() * .8), innerHeight * (.1 + Math.random() * .45),
        "🎉⭐✨💫🎊"), i * 240);
    }
    bins.forEach(b => later(() => Game.burstAt(b, "🎉✨"), 300));
  }

  function reposition() {
    if (!item || !item.el || drag) return;
    const p = pilePos();
    item.x = p.x; item.y = p.y;
    item.el.style.transition = "none";
    item.el.style.transform = `translate(${p.x}px,${p.y}px)`;
    truck.style.setProperty("--dx", "0px");
  }

  Game.register({
    id: "garbage-truck", name: "Skraldebilen", icon: "🚛", color: "#a8e6a3",
    start(r) {
      Game.preload(["trash-hi", "trash-where", "trash-wrong", "trash-street-done",
        "trash-new-street", "trash-glass-bin", "trash-party",
        ...TRASH.map(s => s.key), ...Object.values(BINS).map(b => b.audio), ...PRAISE.map(x => x[1])]);
      TRASH.forEach(s => { const img = new Image(); img.src = "images/garbage-truck/" + s.img + ".webp"; });
      root = r; alive = true; timers = []; sources = [];
      item = null; drag = null; selected = false; busy = false; queue = []; count = 0;
      streetIdx = 0; finished = 0; waitIntro = false; lastWrong = 0;

      root.innerHTML = `<div class="gt">
        <button class="gt-say" aria-label="Hør det igen">🔊</button>
        <div class="gt-counter" aria-hidden="true">${"<span></span>".repeat(5)}</div>
        <div class="gt-scene">
          <div class="gt-sun"></div>
          <div class="gt-cloud gt-cloud-1"></div>
          <div class="gt-cloud gt-cloud-2"></div>
          <div class="gt-cloud gt-cloud-3"></div>
          <div class="gt-houses"></div>
          <div class="gt-sidewalk"></div>
          <div class="gt-road"></div>
          <div class="gt-truck" aria-hidden="true">
            <div class="gt-truck-box"></div>
            <div class="gt-truck-rear"></div>
            <div class="gt-truck-cab"></div>
            <div class="gt-truck-win"></div>
            <div class="gt-truck-light"></div>
            <div class="gt-truck-beacon"></div>
            <div class="gt-truck-wheel gt-wheel-a"></div>
            <div class="gt-truck-wheel gt-wheel-b"></div>
          </div>
          <div class="gt-pile"></div>
        </div>
        <div class="gt-bins"></div>
      </div>`;
      gt = q(".gt"); truck = q(".gt-truck"); pile = q(".gt-pile");
      // Wheels roll with the truck: whenever --dx changes, rotate by exact arc distance
      // (forward = clockwise, reverse = counter-clockwise)
      let lastDx = 0, roll = 0;
      rollObs = new MutationObserver(() => {
        const dx = parseFloat(truck.style.getPropertyValue("--dx")) || 0;
        if (dx === lastDx) return;
        roll += (dx - lastDx) / (Math.PI * .19 * truck.offsetWidth) * 360;
        lastDx = dx;
        truck.style.setProperty("--roll", roll.toFixed(1) + "deg");
      });
      rollObs.observe(truck, { attributes: true, attributeFilter: ["style"] });
      buildBins();
      buildHouses(0);
      updateCounter();
      // Deep links for testing: street-1 … street-3 start on that street, empty jumps to bin emptying,
      // party empties the third street so the celebration triggers immediately.
      const deep = Game.deep || "", m = /^street-([1-9])$/.exec(deep);
      if (m) { streetIdx = +m[1] - 1; buildHouses(streetIdx); }
      if (deep === "party") { streetIdx = 2; finished = 2; buildHouses(streetIdx); }
      q(".gt-say").onclick = () => {
        if (item && item.el) speakItem();
        else Game.say("Træk skraldet hen til den rigtige spand.", null, "trash-hi");
      };
      addEventListener("pointermove", moveDrag);
      addEventListener("pointerup", endDrag);
      addEventListener("pointercancel", cancelDrag);
      addEventListener("resize", reposition);
      if (deep === "empty" || deep === "party") { // street already sorted
        if (streetIdx > 0) bins.find(b => b.dataset.type === "glass").classList.remove("hidden");
        count = 5; updateCounter(); busy = true;
        later(streetDone, 500);
      } else startStreet();
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout); timers = [];
      drag = null; item = null; selected = false;
      stopAudio();
      removeEventListener("pointermove", moveDrag);
      removeEventListener("pointerup", endDrag);
      removeEventListener("pointercancel", cancelDrag);
      removeEventListener("resize", reposition);
      if (rollObs) rollObs.disconnect();
    }
  });
})();
