// Game: Paint — calm finger painting with multi-touch support.
// Features colors, rainbow brush, glitter, stamps, coloring book outlines, and a gallery where
// drawings are saved automatically when starting a new one or returning home. No wrong answers, nothing lost.
(function () {
  const PAPER = "#fffdf7";
  const COLORS = [
    { k: "red", name: "rød", c: "#ff5252", key: "color-red" },
    { k: "orange", name: "orange", c: "#ff9f1c", key: "color-orange" },
    { k: "yellow", name: "gul", c: "#ffd21f", key: "color-yellow" },
    { k: "green", name: "grøn", c: "#43c463", key: "color-green" },
    { k: "blue", name: "blå", c: "#3d8bfd", key: "color-blue" },
    { k: "purple", name: "lilla", c: "#a566ff", key: "color-purple" },
    { k: "pink", name: "lyserød", c: "#ff7fc4", key: "color-pink" },
    { k: "brown", name: "brun", c: "#9c5b2f", key: "paint-brown" },
    { k: "black", name: "sort", c: "#2b2b2b", key: "paint-black" },
    { k: "white", name: "hvid", c: "#ffffff", key: "paint-white" },
  ];
  const STAMPS = [
    { emoji: "⭐", img: "images/memory-game/star.svg" },
    { emoji: "❤️", img: "images/vet-clinic/heart.svg" },
    { emoji: "🌸", img: "images/caterpillar/cherry-blossom.svg" },
    { emoji: "☀️", img: "images/caterpillar/sun.svg" },
    { emoji: "🦋", img: "images/find-animal/butterfly.svg" },
    { emoji: "🐞", img: "images/find-animal/ladybug.svg" },
  ];
  const UI_ICONS = {
    brush: { emoji: "🖌️", img: "images/paint/paintbrush.svg" },
    rainbow: { emoji: "🌈", img: "images/ice-cream-shop/rainbow.svg" },
    glitter: { emoji: "✨", img: "images/ice-cream-shop/sparkles.svg" },
    moon: { emoji: "🌙", img: "images/caterpillar/crescent-moon.svg" },
    sun: { emoji: "☀️", img: "images/caterpillar/sun.svg" },
    sponge: { emoji: "🧽", img: "images/car-wash/sponge.svg" },
    gallery: { emoji: "🖼️", img: "images/paint/framed-picture.svg" },
    music: { emoji: "🎵", img: "images/paint/musical-note.svg" },
    muted: { emoji: "🔇", img: "images/paint/muted-speaker.svg" },
    speaker: { emoji: "🔊", img: "images/memory-game/speaker.svg" },
    droplets: { emoji: "💦", img: "images/soda-maker/sweat-droplets.svg" },
    dice: { emoji: "🎲", img: "images/paint/game-die.svg" },
    palette: { emoji: "🎨", img: "images/paint/artist-palette.svg" },
    check: { emoji: "✓", img: "images/paint/check-mark.svg" },
  };
  const OUTLINES = [
    { k: "fish", name: "en fisk" },
    { k: "house", name: "et hus" },
    { k: "sun", name: "en sol" },
    { k: "car", name: "en bil" },
    { k: "butterfly", name: "en sommerfugl" },
    { k: "cat", name: "en kat" },
    { k: "tractor", name: "en traktor" },
    { k: "train", name: "et tog" },
    { k: "flower", name: "en blomst" },
    { k: "rocket", name: "en raket" },
    { k: "firetruck", name: "en brandbil" },
    { k: "elephant", name: "en elefant" },
    { k: "rainbow", name: "en regnbue" },
    { k: "teddy", name: "en bamse" },
    { k: "boat", name: "en båd" },
    { k: "appletree", name: "et æbletræ" },
    { k: "snowman", name: "en snemand" },
    { k: "owl", name: "en ugle" },
    { k: "frog", name: "en frø" },
    { k: "icecream", name: "en is" },
  ];
  const TOOL_TXT = {
    brush: ["Pensel!", "paint-brush"],
    rainbow: ["Regnbue-pensel!", "paint-rainbow"],
    glitter: ["Glimmer!", "paint-glitter"],
  };

  // Coloring book outlines (viewBox 0 0 800 600). Thick strokes, no fill.
  // Append new drawings at the end so existing keys and order stay stable.
  const ART = {
    fish: `
        <path d="M175 300 C215 190 360 160 460 228 C505 258 532 286 545 300 C532 314 505 342 460 372 C360 440 215 410 175 300 Z"/>
        <path d="M545 300 L690 218 C668 264 668 336 690 382 Z"/>
        <path d="M395 202 C420 156 462 142 500 152 C474 182 466 208 468 232"/>
        <path d="M395 398 C420 444 462 458 500 448 C474 418 466 392 468 368"/>
        <circle cx="272" cy="268" r="17"/>`,
    house: `
        <path d="M190 535 L190 305 L400 168 L610 305 L610 535 Z"/>
        <path d="M140 305 L400 130 L660 305"/>
        <path d="M338 535 L338 402 L462 402 L462 535"/>
        <path d="M232 346 L322 346 L322 436 L232 436 Z"/>
        <path d="M232 391 L322 391 M277 346 L277 436"/>
        <path d="M505 201 L505 150 L560 150 L560 238"/>`,
    sun: (() => {
      const rays = Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return `<path d="M${(400 + Math.cos(a) * 150).toFixed(1)} ${(300 + Math.sin(a) * 150).toFixed(1)} L${(400 + Math.cos(a) * 208).toFixed(1)} ${(300 + Math.sin(a) * 208).toFixed(1)}"/>`;
      }).join("");
      return `<circle cx="400" cy="300" r="112"/>${rays}`;
    })(),
    car: `
        <path d="M120 415 L120 345 C120 325 134 314 156 314 L246 314 L306 232 L492 232 L556 314 L648 326 C668 330 680 344 680 364 L680 415 Z"/>
        <path d="M320 252 L378 252 L378 314 L270 314 Z"/>
        <path d="M398 252 L470 252 L514 314 L398 314 Z"/>
        <circle cx="240" cy="428" r="58"/>
        <circle cx="556" cy="428" r="58"/>`,
    butterfly: `
        <ellipse cx="400" cy="320" rx="20" ry="92"/>
        <path d="M382 292 C330 180 205 168 172 238 C142 302 240 350 380 330 Z"/>
        <path d="M418 292 C470 180 595 168 628 238 C658 302 560 350 420 330 Z"/>
        <path d="M382 352 C320 370 220 410 240 480 C258 540 362 470 382 408 Z"/>
        <path d="M418 352 C480 370 580 410 560 480 C542 540 438 470 418 408 Z"/>
        <path d="M388 232 C372 180 340 156 312 146"/>
        <path d="M412 232 C428 180 460 156 488 146"/>
        <circle cx="310" cy="144" r="10"/><circle cx="490" cy="144" r="10"/>`,
    cat: `
        <circle cx="400" cy="330" r="140"/>
        <path d="M296 240 L272 114 L392 196"/>
        <path d="M504 240 L528 114 L408 196"/>
        <circle cx="350" cy="300" r="18"/>
        <circle cx="450" cy="300" r="18"/>
        <path d="M400 342 L378 324 L422 324 Z"/>
        <path d="M400 342 C400 372 370 382 352 366"/>
        <path d="M400 342 C400 372 430 382 448 366"/>
        <path d="M270 318 L190 300 M270 342 L192 348 M530 318 L610 300 M530 342 L608 348"/>`,

    tractor: `
        <circle cx="530" cy="450" r="105"/>
        <circle cx="530" cy="450" r="38"/>
        <circle cx="200" cy="450" r="75"/>
        <circle cx="200" cy="450" r="26"/>
        <path d="M100 360 L100 300 Q100 276 126 276 L318 276 L318 180 Q318 156 344 156 L560 156 Q588 156 588 184 L588 360 Z"/>
        <path d="M352 204 L532 204 Q550 204 550 222 L550 276 L352 276 Z"/>
        <path d="M160 276 L160 190 M140 190 L180 190"/>`,
    train: `
        <path d="M100 402 L100 220 Q100 186 134 186 L288 186 L288 402 Z"/>
        <path d="M142 232 L246 232 Q262 232 262 248 L262 320 L142 320 Z"/>
        <path d="M288 402 L288 300 Q288 278 312 278 L600 278 Q630 278 630 308 L630 402 Z"/>
        <path d="M535 278 L548 196 L608 196 L621 278"/>
        <path d="M528 196 L628 196"/>
        <path d="M400 278 Q400 232 436 232 Q472 232 472 278"/>
        <circle cx="190" cy="430" r="58"/>
        <circle cx="190" cy="430" r="16"/>
        <circle cx="400" cy="430" r="58"/>
        <circle cx="400" cy="430" r="16"/>
        <circle cx="560" cy="430" r="58"/>
        <circle cx="560" cy="430" r="16"/>`,
    flower: `
        <circle cx="400" cy="90" r="70"/>
        <circle cx="543" cy="194" r="70"/>
        <circle cx="488" cy="361" r="70"/>
        <circle cx="312" cy="361" r="70"/>
        <circle cx="257" cy="194" r="70"/>
        <circle cx="400" cy="240" r="80"/>
        <path d="M400 320 L400 548"/>
        <path d="M395 470 C345 425 255 430 245 480 C295 525 375 518 395 478 Z"/>
        <path d="M405 505 C455 460 530 465 540 510 C495 550 430 548 405 512 Z"/>
        <path d="M250 548 L550 548"/>`,
    rocket: `
        <path d="M400 60 C470 140 502 232 502 330 L502 420 L298 420 L298 330 C298 232 330 140 400 60 Z"/>
        <circle cx="400" cy="250" r="54"/>
        <path d="M298 330 L208 470 L298 420 Z"/>
        <path d="M502 330 L592 470 L502 420 Z"/>
        <path d="M330 420 L318 470 L482 470 L470 420 Z"/>
        <path d="M340 470 C350 530 375 562 400 576 C425 562 450 530 460 470 Z"/>`,
    firetruck: `
        <path d="M110 402 L110 224 Q110 196 140 196 L292 196 Q318 196 318 226 L318 402 Z"/>
        <path d="M148 240 L282 240 Q294 240 294 254 L294 326 L148 326 Z"/>
        <path d="M318 402 L318 306 Q318 280 348 280 L674 280 Q702 280 702 308 L702 402 Z"/>
        <path d="M356 248 L666 186 L672 212 L362 274"/>
        <path d="M410 236 L416 262 M470 224 L476 250 M530 212 L536 238 M590 200 L596 226 M650 188 L656 214"/>
        <path d="M180 196 L180 168 Q180 154 196 154 L236 154 Q250 154 250 168 L250 196"/>
        <circle cx="220" cy="432" r="64"/>
        <circle cx="220" cy="432" r="22"/>
        <circle cx="570" cy="432" r="64"/>
        <circle cx="570" cy="432" r="22"/>
        <circle cx="505" cy="340" r="42"/>`,
    elephant: `
        <ellipse cx="480" cy="300" rx="205" ry="130"/>
        <path d="M320 381 L320 522 Q320 548 346 548 L349 548 Q375 548 375 522 L375 412"/>
        <path d="M395 418 L395 522 Q395 548 421 548 L424 548 Q450 548 450 522 L450 429"/>
        <path d="M520 427 L520 522 Q520 548 546 548 L549 548 Q575 548 575 522 L575 415"/>
        <path d="M595 408 L595 522 Q595 548 621 548 L624 548 Q650 548 650 522 L650 373"/>
        <circle cx="190" cy="262" r="88"/>
        <path d="M125 322 C83 390 89 470 135 504 Q161 520 178 497 Q187 482 174 468 C153 438 157 393 193 343"/>
        <ellipse cx="240" cy="285" rx="42" ry="68" transform="rotate(8 240 285)"/>
        <circle cx="158" cy="234" r="13"/>
        <path d="M683 290 C718 312 722 362 706 402 M706 402 L692 424 M706 402 L718 426"/>`,
    rainbow: `
        <path d="M100 460 A300 300 0 0 1 700 460"/>
        <path d="M160 460 A240 240 0 0 1 640 460"/>
        <path d="M220 460 A180 180 0 0 1 580 460"/>
        <path d="M280 460 A120 120 0 0 1 520 460"/>
        <path d="M80 510 C58 510 48 492 52 474 C56 454 74 446 92 450 C94 420 120 404 144 414 C156 388 192 384 208 406 C232 390 264 400 270 426 C296 426 310 446 306 468 C322 482 316 506 296 512 Z"/>
        <g transform="translate(800 0) scale(-1 1)"><path d="M80 510 C58 510 48 492 52 474 C56 454 74 446 92 450 C94 420 120 404 144 414 C156 388 192 384 208 406 C232 390 264 400 270 426 C296 426 310 446 306 468 C322 482 316 506 296 512 Z"/></g>`,
    teddy: `
        <ellipse cx="400" cy="214" rx="58" ry="42"/>
        <ellipse cx="400" cy="198" rx="20" ry="14"/>
        <circle cx="358" cy="150" r="13"/>
        <circle cx="442" cy="150" r="13"/>
        <ellipse cx="318" cy="518" rx="66" ry="46"/>
        <ellipse cx="482" cy="518" rx="66" ry="46"/>
        <circle cx="400" cy="168" r="106"/>
        <path d="M423 498 A74 84 0 0 1 377 498"/>
        <path d="M347 477 A74 84 0 1 1 453 477"/>
        <path d="M424 540 A130 142 0 0 1 376 540"/>
        <path d="M290 476 A130 142 0 0 1 358 266"/>
        <path d="M442 266 A130 142 0 0 1 510 476"/>
        <path d="M275 439 A42 86 28 1 1 313 295"/>
        <path d="M487 295 A42 86 -28 1 1 525 439"/>
        <path d="M302 127 A46 46 0 1 1 362 69"/>
        <path d="M438 69 A46 46 0 1 1 498 127"/>
        <path d="M400 212 L400 228 M376 238 Q400 252 424 238"/>`,
    boat: `
        <path d="M130 380 L670 380 C650 448 606 498 540 504 L260 504 C194 498 150 448 130 380 Z"/>
        <path d="M400 380 L400 100"/>
        <path d="M420 120 L620 350 L420 350 Z"/>
        <path d="M380 150 L210 350 L380 350 Z"/>
        <path d="M400 100 L470 122 L400 148 Z"/>`,
    appletree: `
        <path d="M400 80 C470 80 522 118 534 176 C592 182 624 232 610 288 C632 344 590 392 534 392 L266 392 C210 392 168 344 190 288 C176 232 208 182 266 176 C278 118 330 80 400 80 Z"/>
        <path d="M362 392 L362 540 L438 540 L438 392"/>
        <circle cx="330" cy="190" r="34"/>
        <circle cx="472" cy="178" r="34"/>
        <circle cx="400" cy="270" r="34"/>
        <circle cx="288" cy="290" r="34"/>
        <circle cx="512" cy="300" r="34"/>
        <path d="M200 548 L600 548"/>`,
    snowman: `
        <circle cx="400" cy="470" r="115"/>
        <circle cx="400" cy="320" r="88"/>
        <circle cx="400" cy="180" r="66"/>
        <path d="M348 118 L348 58 L452 58 L452 118"/>
        <path d="M316 118 L484 118"/>
        <circle cx="376" cy="166" r="11"/>
        <circle cx="424" cy="166" r="11"/>
        <path d="M400 186 L472 202 L400 214 Z"/>
        <circle cx="400" cy="292" r="14"/>
        <circle cx="400" cy="330" r="14"/>
        <circle cx="400" cy="368" r="14"/>
        <path d="M312 300 L208 250 M258 274 L244 236"/>
        <path d="M488 300 L592 250 M542 274 L556 236"/>`,
    owl: `
        <circle cx="330" cy="265" r="30"/>
        <circle cx="470" cy="265" r="30"/>
        <circle cx="330" cy="265" r="66"/>
        <circle cx="470" cy="265" r="66"/>
        <ellipse cx="248" cy="432" rx="44" ry="96" transform="rotate(12 248 432)"/>
        <ellipse cx="552" cy="432" rx="44" ry="96" transform="rotate(-12 552 432)"/>
        <ellipse cx="400" cy="466" rx="90" ry="60"/>
        <path d="M520 479 A174 220 0 0 1 280 479"/>
        <path d="M229 362 A174 220 0 1 1 571 362"/>
        <path d="M300 140 L268 62 L356 107"/>
        <path d="M500 140 L532 62 L444 107"/>
        <path d="M400 330 L370 358 L400 396 L430 358 Z"/>
        <path d="M346 528 L338 558 M362 534 L360 564 M378 538 L382 566"/>
        <path d="M422 538 L418 566 M438 534 L440 564 M454 528 L462 558"/>`,
    frog: `
        <path d="M400 280 C500 280 570 350 570 440 C570 525 500 555 400 555 C300 555 230 525 230 440 C230 350 300 280 400 280 Z"/>
        <circle cx="318" cy="225" r="70"/>
        <circle cx="482" cy="225" r="70"/>
        <circle cx="318" cy="215" r="30"/>
        <circle cx="482" cy="215" r="30"/>
        <path d="M330 440 Q400 500 470 440"/>
        <ellipse cx="300" cy="540" rx="70" ry="35"/>
        <ellipse cx="500" cy="540" rx="70" ry="35"/>`,
    icecream: `
        <path d="M300 352 L400 584 L500 352"/>
        <path d="M334 425 L466 425 M360 485 L440 485"/>
        <circle cx="400" cy="160" r="88"/>
        <path d="M285 345 C255 330 250 270 285 235 C300 215 330 210 400 210 C470 210 500 215 515 235 C550 270 545 330 515 345 Q490 360 462 346 Q431 366 400 346 Q369 366 338 346 Q310 360 285 345 Z"/>
        <circle cx="400" cy="58" r="26"/>
        <path d="M400 32 Q418 12 442 18"/>`,
  };
  function outlineArt(k) { return ART[k] || ART.cat; }

  Game.css("css-paint", `
    .pt{position:relative;height:100%;display:flex;flex-direction:row;gap:clamp(6px,1vh,10px);box-sizing:border-box;
      --sz:clamp(48px,min(7.6vh,15vw),76px);
      padding:max(8px,env(safe-area-inset-top,0px)) max(8px,env(safe-area-inset-right,0px)) max(8px,env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-left,0px));
      background:linear-gradient(160deg,#e9f5ff,#f4ecff 55%,#fff1e4);font-family:var(--display)}
    .pt-img{display:block;width:1em;height:1em;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .pt-wrap{position:relative;flex:1;min-width:0;min-height:0;border-radius:clamp(14px,2.6vh,26px);overflow:hidden;background:${PAPER};
      box-shadow:0 6px 0 rgba(31,58,95,.16),inset 0 0 0 2px rgba(31,58,95,.08);touch-action:none;transition:background .35s}
    .pt-wrap.night{background:radial-gradient(ellipse at 50% 0%,#263a70 0%,#162244 65%,#0e1630 100%);
      box-shadow:0 6px 0 rgba(12,18,40,.35),inset 0 0 0 2px rgba(255,255,255,.12)}
    .pt-wrap.night::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.65;
      background-image:
        radial-gradient(2px 2px at 12% 18%,#fff8cc,transparent),
        radial-gradient(1.5px 1.5px at 28% 72%,#cfe8ff,transparent),
        radial-gradient(2.2px 2.2px at 45% 26%,#fff,transparent),
        radial-gradient(1.5px 1.5px at 64% 14%,#ffeaa0,transparent),
        radial-gradient(2px 2px at 78% 42%,#fff,transparent),
        radial-gradient(1.5px 1.5px at 88% 78%,#cfe8ff,transparent),
        radial-gradient(2px 2px at 20% 48%,#fff,transparent),
        radial-gradient(1.8px 1.8px at 56% 84%,#fff8cc,transparent),
        radial-gradient(1.5px 1.5px at 90% 20%,#fff,transparent),
        radial-gradient(2px 2px at 36% 60%,#ffeaa0,transparent)}
    .pt-wrap.night .pt-canvas{filter:drop-shadow(0 0 5px rgba(255,255,255,.22))}
    .pt-wrap.night .pt-outline svg{stroke:#eef4ff;opacity:.85}
    .pt-wrap.night .pt-wipe{background:#162244}
    .pt-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair;z-index:1}
    /* Brush cursor (mouse/pen): shows color and size, with dark + light ring so it's visible on all backgrounds */
    @media (hover:hover){.pt-canvas{cursor:none}}
    .pt-cur{position:absolute;left:0;top:0;z-index:4;pointer-events:none;border-radius:50%;transform:translate(-50%,-50%);
      box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(31,58,95,.8),0 2px 6px 4px rgba(31,58,95,.18)}
    .pt-cur.emo{box-shadow:none;background:none!important;display:grid;place-items:center;line-height:1;
      filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 1px rgba(31,58,95,.9))}
    .pt-outline{position:absolute;inset:0;z-index:2;pointer-events:none}
    .pt-outline svg{width:100%;height:100%;display:block;fill:none;stroke:#26364a;stroke-width:10;stroke-linecap:round;stroke-linejoin:round;opacity:.9}
    .pt-mus{position:absolute;z-index:4;top:clamp(10px,1.6vh,16px);right:clamp(10px,1.6vh,16px);font-family:var(--emoji);line-height:1;
      width:clamp(46px,7vh,62px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.86);
      box-shadow:0 4px 0 rgba(31,58,95,.16);font-size:clamp(20px,3.2vh,28px);display:grid;place-items:center;padding:0;
      transition:transform .12s,opacity .2s}
    .pt-mus.off{opacity:.55;filter:grayscale(1)}
    .pt-mus:active{transform:translateY(3px) scale(.95)}
    .pt-wrap.night .pt-mus{background:rgba(255,255,255,.16);color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.3)}
    .pt-mus-pop{position:absolute;z-index:5;top:calc(clamp(10px,1.6vh,16px) + clamp(46px,7vh,62px) + 8px);right:clamp(10px,1.6vh,16px);
      display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:20px;background:rgba(255,255,255,.95);
      box-shadow:0 10px 28px rgba(31,58,95,.22)}
    .pt-mus-pop[hidden]{display:none}
    .pt-wrap.night .pt-mus-pop{background:rgba(25,36,64,.95);color:#fff;box-shadow:0 10px 28px rgba(0,0,0,.45)}
    .pt-mus-ico{width:44px;height:44px;border-radius:50%;background:#eef4ff;font-size:22px;display:grid;place-items:center;padding:0;flex:none}
    .pt-wrap.night .pt-mus-ico{background:rgba(255,255,255,.14);color:#fff}
    .pt-mus-rng{width:clamp(120px,20vw,180px);height:36px;accent-color:#5ec2e6;cursor:pointer;margin:0}
    .pt-rail{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(5px,1.4vh,14px);flex:none}
    .pt-colors,.pt-tools{display:grid;grid-template-columns:repeat(2,auto);gap:clamp(4px,1vh,9px);justify-content:center}
    .pt-color,.pt-tool{width:var(--sz);height:var(--sz);display:grid;place-items:center;padding:0;font-family:var(--emoji);
      font-size:calc(var(--sz)*.52);line-height:1;background:#fff;box-shadow:0 4px 0 rgba(31,58,95,.18);transition:transform .12s}
    .pt-color{border-radius:50%;box-shadow:0 4px 0 rgba(31,58,95,.18),inset 0 0 0 3px rgba(31,58,95,.14)}
    .pt-tool{border-radius:28%}
    .pt-tool svg{width:84%;height:84%;fill:none;stroke:#26364a;stroke-width:30;stroke-linecap:round;stroke-linejoin:round}
    .pt-tool svg > :first-child{fill:var(--pt-col,#ff5252)} /* painted fish in the selected color = coloring book */
    .pt-color.on{transform:scale(1.12);box-shadow:0 0 0 4px #fff,0 0 0 8px var(--ink),0 5px 0 rgba(31,58,95,.2)}
    .pt-tool.on{background:var(--sun);box-shadow:0 4px 0 #d9a21a,inset 0 0 0 3px #fff}
    .pt-tool[data-tool="thin"].on,.pt-tool[data-tool="thick"].on{background:#fff;box-shadow:0 4px 0 rgba(31,58,95,.18),inset 0 0 0 4px var(--ink)}
    .pt-color:active,.pt-tool:active{transform:translateY(3px) scale(.96)}
    .pt-dot{width:34%;aspect-ratio:1;border-radius:50%;background:var(--pt-col,#1f3a5f);box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(31,58,95,.55)}
    .pt-tool[data-tool="thick"] .pt-dot{width:58%}
    .pt-mini{font-size:calc(var(--sz) * .28);line-height:1}
    .pt-tool[data-tool="thick"] .pt-mini{font-size:calc(var(--sz) * .56)}
    .pt-confirm{position:absolute;inset:0;z-index:6;display:grid;place-items:center;pointer-events:none}
    .pt-yes{pointer-events:auto;width:clamp(110px,22vh,190px);aspect-ratio:1;border-radius:50%;color:#fff;padding:0;line-height:1;
      display:flex;align-items:center;justify-content:center;
      font-size:clamp(56px,11vh,96px);background:radial-gradient(circle at 35% 30%,#a8f0b0,#43c463 62%,#2e9b46);
      box-shadow:0 10px 0 #1f7a34,0 0 0 9px rgba(255,255,255,.85);animation:pt-pulse 1s ease-in-out infinite}
    .pt-yes:active{transform:scale(.94)}
    @keyframes pt-pulse{
      0%,100%{box-shadow:0 10px 0 #1f7a34,0 0 0 9px rgba(255,255,255,.85)}
      50%{box-shadow:0 10px 0 #1f7a34,0 0 0 22px rgba(255,255,255,.92),0 0 52px 18px rgba(122,240,152,.85)}
    }
    .pt-wipe{position:absolute;inset:0;z-index:5;background:${PAPER};will-change:transform;
      box-shadow:-16px 0 26px rgba(31,58,95,.2)}
    .pt-wipe-sponge{position:absolute;right:0;top:50%;width:clamp(48px,10vh,96px);height:clamp(48px,10vh,96px);transform:translate(52%,-50%) rotate(-12deg)}
    .pt-wipe-water{position:absolute;right:6%;top:16%;width:clamp(28px,6vh,56px);height:clamp(28px,6vh,56px)}
    .pt-picker{position:absolute;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;
      padding:max(14px,env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-right,0px)) max(14px,env(safe-area-inset-bottom,0px)) max(14px,env(safe-area-inset-left,0px));
      background:rgba(31,58,95,.24)}
    .pt-sheet{position:relative;display:flex;flex-direction:column;background:#fff;border-radius:28px;box-sizing:border-box;
      padding:clamp(14px,3vh,24px) clamp(14px,3vw,28px);
      box-shadow:0 10px 0 rgba(31,58,95,.2);width:100%;max-width:620px;max-height:100%;min-height:0;overflow:visible}
    .pt-sheet-in{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(8px,1.6vh,14px);
      justify-content:center;align-content:start;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;
      padding:6px 4px 8px;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
    .pt-pick{width:100%;min-width:0;aspect-ratio:1;border-radius:22px;background:#fff8ee;
      box-shadow:0 4px 0 rgba(31,58,95,.16);display:grid;place-items:center;padding:5px;font-size:clamp(36px,7vh,60px)}
    .pt-pick svg{width:100%;height:100%;fill:none;stroke:#26364a;stroke-width:34;stroke-linecap:round;stroke-linejoin:round}
    .pt-pick:active{transform:translateY(4px)}
    .pt-dice{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;height:clamp(56px,9vh,72px);
      margin:0 4px clamp(8px,1.6vh,14px);border-radius:20px;background:var(--sun);box-shadow:0 4px 0 #d9a21a;
      font-size:clamp(28px,5vh,40px);color:#4a3200;line-height:1}
    .pt-dice span{font-size:clamp(16px,2.6vh,24px);font-weight:800}
    .pt-dice:active{transform:translateY(3px)}
    .pt-close{position:absolute;z-index:3;top:calc(1.5vh + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));
      width:clamp(52px,8vh,72px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;background:#fff;
      box-shadow:0 5px 0 rgba(31,58,95,.2);font-size:clamp(22px,3.6vh,32px)}
    .pt-sheet .pt-close{top:-14px;right:-10px}
    @media (max-width:620px){.pt-sheet-in{grid-template-columns:repeat(2,minmax(0,1fr))}}
    /* Narrow screen: start sheet below the 🏠 button so it doesn't cover "Overrask mig" */
    @media (max-width:800px){.pt-picker{padding-top:calc(2vh + env(safe-area-inset-top,0px) + clamp(52px,8vh,76px) + 14px)}}
    .pt-gal{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;background:${PAPER};touch-action:pan-y}
    .pt-gal h2{margin:calc(2vh + env(safe-area-inset-top,0px)) 92px 1.5vh;min-height:clamp(52px,8vh,76px);display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:clamp(22px,4.4vh,42px)}
    .pt-grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(120px,min(22vh,38vw),200px),1fr));
      gap:clamp(10px,2vw,22px);padding:1vh max(16px,3vw) calc(3vh + env(safe-area-inset-bottom,0px));align-content:start;justify-items:center;touch-action:pan-y}
    .pt-card{width:100%;max-width:240px;background:#fff;padding:8px;border-radius:12px;line-height:0;
      box-shadow:0 6px 14px rgba(31,58,95,.18)}
    .pt-card img{width:100%;height:auto;display:block;border-radius:6px}
    .pt-card:active{transform:translateY(4px)}
    .pt-empty{grid-column:1/-1;text-align:center;font-size:clamp(84px,20vh,180px);opacity:.55;padding-top:8vh}
    .pt-big{position:fixed;inset:0;z-index:15;display:grid;place-items:center;padding:clamp(12px,3vh,30px);background:rgba(31,58,95,.68)}
    .pt-big img{max-width:100%;max-height:100%;border-radius:10px;background:#fff;box-shadow:0 14px 40px rgba(0,0,0,.35)}
    .pt-big .pt-close{position:fixed}
    /* iPad: thin and thick share a row (coloring, paper, new, and gallery follow); phone: DOM order */
    .pt-tool[data-tool="coloring"],.pt-tool[data-tool="paper"],.pt-tool[data-tool="new"],.pt-tool[data-tool="gallery"]{order:1}
    @media (orientation:portrait){
      .pt{flex-direction:column}
      .pt-tool[data-tool]{order:0}
      .pt-colors,.pt-tools{grid-template-columns:repeat(5,auto)}
      .pt-rail{gap:clamp(5px,1.2vh,12px)}
      .pt-gal h2{font-size:clamp(20px,6vw,34px)}
    }
    @media (max-height:560px){.pt{--sz:clamp(34px,8.4vh,54px)}}
    @media (prefers-reduced-motion:reduce){
      .pt-yes{animation:none}
      .pt-color,.pt-tool,.pt-card{transition:none}
    }
  `);

  let root, canvas, ctx, base, bctx, wrap, alive, timers, ro;
  let W = 0, H = 0;
  let color = COLORS[0].c, tool = "brush", stamp = STAMPS[0], thick = true, nightPaper = false;
  let dirty = false, confirming = false, confirmTimer = 0;
  let gallery = [], outlineKey = null, outlineImg = null;
  const active = new Map();
  let brushSound = null, noiseBuf = null, lastTwinkle = 0, wipeAnim = null;
  const levelCache = new Map();
  const q = s => root.querySelector(s);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive) fn(); }, ms); timers.push(id); return id; };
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
  const preloadUrls = urls => urls.forEach(url => preloadImg(url));
  const imgTag = (src, fb, cls = "") =>
    `<img class="pt-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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
    if (!el || !icon) return;
    const key = icon.img + "|" + icon.emoji;
    if (el.dataset.icon === key && el.firstChild) return;
    el.dataset.icon = key;
    el.innerHTML = imgTag(icon.img, icon.emoji, cls);
    bindImgFallback(el);
  };

  /* ---------- Colors and soft edges ---------- */
  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => {
    const A = hex2rgb(a), B = hex2rgb(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
  };
  function levelsFor(c, light) {
    if (light) return ["#dfe6f0", "#eef3f9", "#ffffff"]; // white needs subtle contrast on white paper
    let L = levelCache.get(c);
    if (!L) { L = [mix(c, PAPER, .5), mix(c, PAPER, .25), c]; levelCache.set(c, L); }
    return L;
  }

  /* ---------- Canvas: a "base" for finished strokes + active strokes in progress ---------- */
  function copyCanvas(src) {
    const c = document.createElement("canvas");
    c.width = src.width; c.height = src.height;
    c.getContext("2d").drawImage(src, 0, 0);
    return c;
  }

  function fit() {
    if (!canvas || !wrap) return;
    const r = wrap.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const oldMain = canvas.width && canvas.height ? copyCanvas(canvas) : null;
    const oldBase = base && base.width && base.height ? copyCanvas(base) : null;
    W = w; H = h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    base = document.createElement("canvas");
    base.width = canvas.width; base.height = canvas.height;
    bctx = base.getContext("2d");
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.lineCap = "round"; bctx.lineJoin = "round";
    const src = oldBase || oldMain;
    if (src) {
      bctx.save(); bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.drawImage(src, 0, 0, canvas.width, canvas.height);
      bctx.restore();
    }
    renderAll();
    styleCursor(); // brush size scales with canvas size
  }

  function renderAll() {
    if (!ctx || !base) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.restore();
    active.forEach(st => { if (st.mode === "brush") drawStroke(ctx, st); });
  }

  function strokePath(st) {
    const p = new Path2D();
    const pts = st.pts, n = pts.length;
    if (n < 2) { p.moveTo(pts[0].x, pts[0].y); p.lineTo(pts[0].x + .01, pts[0].y); return p; }
    p.moveTo(pts[0].x, pts[0].y);
    if (n === 2) { p.lineTo(pts[1].x, pts[1].y); return p; }
    for (let i = 1; i < n - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      p.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    p.quadraticCurveTo(pts[n - 2].x, pts[n - 2].y, pts[n - 1].x, pts[n - 1].y);
    return p;
  }

  function rainbowStyle(g, st, light) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    st.pts.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    if (x1 - x0 < 2 && y1 - y0 < 2) { x1 = x0 + 2; y1 = y0 + 2; }
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i <= 10; i++) {
      const hue = (st.hue0 + i / 10 * 300) % 360;
      gr.addColorStop(i / 10, `hsl(${hue.toFixed(0)},92%,${light}%)`);
    }
    return gr;
  }

  function drawStroke(g, st) {
    const path = strokePath(st);
    g.save();
    g.lineCap = "round"; g.lineJoin = "round";
    const layers = st.rainbow
      ? [[1.5, 82], [1.22, 70], [1, 57]]
      : levelsFor(st.color, st.light).map((c, i) => [i === 0 ? 1.5 : i === 1 ? 1.22 : 1, c]);
    layers.forEach(([f, c]) => {
      g.strokeStyle = st.rainbow ? rainbowStyle(g, st, c) : c;
      g.lineWidth = st.width * f;
      g.stroke(path);
    });
    g.restore();
  }

  const brushWidth = () => {
    const m = Math.min(W, H);
    return thick ? Math.max(26, m * .06) : Math.max(12, m * .025);
  };
  const isLight = c => c.toLowerCase() === "#ffffff";

  /* ---------- Small sound effects (brush, plop, glitter) ---------- */
  function blip(freqs, dur, type, vol) {
    try {
      const a = Game.audio(), t = a.currentTime;
      freqs.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.value = f;
        const s = t + i * dur;
        g.gain.setValueAtTime(.0001, s);
        g.gain.exponentialRampToValueAtTime(vol, s + .01);
        g.gain.exponentialRampToValueAtTime(.0001, s + dur * 1.6);
        o.connect(g); g.connect(a.destination);
        o.start(s); o.stop(s + dur * 1.8);
      });
    } catch (e) {}
  }
  const plop = () => blip([640, 300], .075, "sine", .13);
  function twinkle() {
    const now = performance.now();
    if (now - lastTwinkle < 240) return;
    lastTwinkle = now;
    blip([1100 + Math.random() * 500], .04, "sine", .012);
  }

  function noiseBuffer() {
    if (noiseBuf) return noiseBuf;
    const a = Game.audio(), len = Math.floor(a.sampleRate * 1.5);
    const b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * .9 + w * .1; d[i] = last * .5; }
    noiseBuf = b;
    return b;
  }
  function startBrushSound() {
    if (brushSound) return;
    try {
      const a = Game.audio(), t = a.currentTime;
      const src = a.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
      const filt = a.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 600; filt.Q.value = .5;
      const gain = a.createGain(); gain.gain.value = .0001;
      src.connect(filt); filt.connect(gain); gain.connect(a.destination);
      src.start(t);
      brushSound = { a, src, filt, gain };
      brushLevel(.1);
    } catch (e) { brushSound = null; }
  }
  function brushLevel(v) {
    if (!brushSound) return;
    try {
      const t = brushSound.a.currentTime;
      brushSound.gain.gain.setTargetAtTime(.012 + v * .1, t, .05);
      brushSound.filt.frequency.setTargetAtTime(450 + v * 1900, t, .08);
    } catch (e) {}
  }
  function stopBrushSound() {
    if (!brushSound) return;
    try {
      const t = brushSound.a.currentTime;
      brushSound.gain.gain.cancelScheduledValues(t);
      brushSound.gain.gain.setTargetAtTime(.0001, t, .03);
      brushSound.src.stop(t + .12);
    } catch (e) {}
    brushSound = null;
  }

  /* ---------- Stamps and glitter (drawn on both main canvas and base) ---------- */
  const canvases = () => bctx ? [ctx, bctx] : [ctx];

  function stampAt(x, y) {
    const m = Math.min(W, H);
    // thin/thick applies to stamps as well: small or large
    const size = thick ? Math.max(64, m * (.13 + Math.random() * .05)) : Math.max(40, m * (.065 + Math.random() * .025));
    const rot = Math.random() * .5 - .25;
    const entry = preloadImg(stamp.img);
    canvases().forEach(g => {
      g.save();
      g.translate(x, y); g.rotate(rot);
      if (entry && entry.ok && !entry.err && entry.im.naturalWidth > 0) {
        g.drawImage(entry.im, -size / 2, -size / 2, size, size);
      } else {
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        g.fillText(stamp.emoji, 0, 0);
      }
      g.restore();
    });
    dirty = true;
    plop();
    const L = levelsFor(isLight(color) ? "#cfd8e6" : color, false);
    const dots = [];
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2, r = size * (.45 + Math.random() * .35);
      dots.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, s: 2 + Math.random() * 4, c: i % 2 ? "#fff" : L[1] });
    }
    canvases().forEach(g => dots.forEach(d => {
      g.fillStyle = d.c;
      g.beginPath(); g.arc(d.x, d.y, d.s, 0, Math.PI * 2); g.fill();
    }));
  }

  // Four-pointed sparkle with curved sides and a white dot in the center
  function glint(g, x, y, r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r * .8, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r * .8, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(x, y, Math.max(1, r * .16), 0, Math.PI * 2); g.fill();
  }

  function sparkleAt(x, y, n = 7) {
    const L = levelsFor(isLight(color) ? "#cfd8e6" : color, false);
    const dots = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = thick ? 8 + Math.random() * 54 : 4 + Math.random() * 24;
      const star = Math.random() < .3;
      const rr = Math.random();
      dots.push({
        x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, star,
        s: star ? (thick ? 9 + Math.random() * 9 : 5 + Math.random() * 4)
          : (thick ? 1.5 + Math.random() * 4.5 : 1 + Math.random() * 2.5),
        // white dots only show on top of paint, so keep fewer of them
        c: !star && rr < .2 ? "#ffffff" : (rr < .55 ? L[1] : L[2]),
      });
    }
    canvases().forEach(g => dots.forEach(d => {
      if (d.star) return glint(g, d.x, d.y, d.s, d.c);
      g.fillStyle = d.c;
      g.beginPath(); g.arc(d.x, d.y, d.s, 0, Math.PI * 2); g.fill();
    }));
    dirty = true;
    twinkle();
  }

  /* ---------- Pointer handling (multi-touch) ---------- */
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function down(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    cancelConfirm();
    const p = pos(e);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (tool === "stamp") { stampAt(p.x, p.y); return; }
    if (tool === "glitter") {
      active.set(e.pointerId, { mode: "glitter", x: p.x, y: p.y });
      sparkleAt(p.x, p.y, 10);
      return;
    }
    const st = {
      mode: "brush", pts: [{ x: p.x, y: p.y }], x: p.x, y: p.y, t: performance.now(), sp: 0,
      rainbow: tool === "rainbow", hue0: Math.random() * 360,
      color, light: isLight(color), width: brushWidth(),
    };
    active.set(e.pointerId, st);
    dirty = true;
    renderAll();
    startBrushSound();
  }

  function move(e) {
    const st = active.get(e.pointerId);
    if (!st) return;
    e.preventDefault();
    const p = pos(e);
    if (st.mode === "brush") {
      const now = performance.now();
      const dt = Math.max(4, now - st.t);
      const dist = Math.hypot(p.x - st.x, p.y - st.y);
      if (dist < 1.2) return;
      st.sp = st.sp * .55 + (dist / dt) * .45;
      st.pts.push({ x: p.x, y: p.y });
      st.x = p.x; st.y = p.y; st.t = now;
      renderAll();
      brushLevel(Math.min(1, st.sp / 1.5));
      dirty = true;
    } else {
      const dist = Math.hypot(p.x - st.x, p.y - st.y);
      if (dist > 10) {
        sparkleAt(p.x, p.y, 4);
        st.x = p.x; st.y = p.y;
      }
    }
  }

  function up(e) {
    const st = active.get(e.pointerId);
    if (!st) return;
    active.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (st.mode === "brush" && bctx) drawStroke(bctx, st); // commit finished stroke to base
    renderAll();
    if ([...active.values()].every(s => s.mode !== "brush")) stopBrushSound();
  }

  // If the app loses focus mid-stroke (e.g. an iPad gesture), finish strokes cleanly.
  function releaseAll() {
    active.forEach(st => { if (st.mode === "brush" && bctx) drawStroke(bctx, st); });
    active.clear();
    renderAll();
    stopBrushSound();
  }

  /* ---------- Toolbar ---------- */
  function updateTools() {
    root.querySelectorAll(".pt-tool").forEach(b => {
      const k = b.dataset.tool;
      if (k === "thin" || k === "thick") {
        b.classList.toggle("on", thick === (k === "thick"));
        const icon = tool === "stamp" ? stamp : tool === "glitter" ? UI_ICONS.glitter : null;
        if (icon) {
          let mini = b.querySelector(".pt-mini");
          if (!mini) {
            b.innerHTML = '<span class="pt-mini"></span>';
            mini = b.querySelector(".pt-mini");
          }
          setIcon(mini, icon);
        } else if (!b.querySelector(".pt-dot")) b.innerHTML = '<i class="pt-dot"></i>';
      }
      else if (k === "coloring") b.classList.toggle("on", !!outlineKey);
      else if (k === "stamp") { b.classList.toggle("on", tool === "stamp"); setIcon(b, stamp); }
      else b.classList.toggle("on", tool === k);
    });
    root.querySelectorAll(".pt-color").forEach(b => b.classList.toggle("on", b.dataset.c === color));
    root.style.setProperty("--pt-col", color);
    styleCursor();
  }

  /* ---------- Brush cursor (mouse or pen only; touch has no cursor) ---------- */
  function styleCursor() {
    const c = q(".pt-cur");
    if (!c) return;
    const icon = tool === "stamp" ? stamp : tool === "glitter" ? UI_ICONS.glitter : null;
    c.classList.toggle("emo", !!icon);
    if (icon) setIcon(c, icon);
    else if (c.dataset.icon) { c.textContent = ""; delete c.dataset.icon; }
    const d = icon ? (thick ? 44 : 30) : Math.max(10, brushWidth());
    c.style.width = c.style.height = d + "px";
    c.style.fontSize = icon ? (thick ? "36px" : "22px") : "";
    c.style.background = icon ? "" : tool === "rainbow"
      ? "conic-gradient(#ff5252,#ffd21f,#43c463,#3d8bfd,#a566ff,#ff5252)" : color;
  }
  function hover(e) {
    const c = q(".pt-cur");
    if (!c) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") { c.hidden = true; return; }
    const p = pos(e);
    c.hidden = false;
    c.style.left = p.x + "px"; c.style.top = p.y + "px";
  }
  function hideCursor() { const c = q(".pt-cur"); if (c) c.hidden = true; }

  function chooseColor(c) {
    color = c.c;
    cancelConfirm();
    updateTools();
    Game.sfx.click();
    Game.say(c.name, null, c.key);
  }

  function chooseTool(k) {
    Game.sfx.click();
    cancelConfirm();
    if (k === "new") return askNew();
    if (k === "gallery") return openGallery();
    if (k === "paper") {
      nightPaper = !nightPaper;
      wrap.classList.toggle("night", nightPaper);
      const btn = q('.pt-tool[data-tool="paper"]');
      if (btn) { setIcon(btn, nightPaper ? UI_ICONS.sun : UI_ICONS.moon); btn.classList.toggle("on", nightPaper); }
      Game.tone(nightPaper ? [440, 554, 659] : [523, 659, 784], .07);
      return;
    }
    if (k === "stamp") return openPicker("stamp");
    if (k === "coloring") return openPicker("coloring");
    if (k === "thin") { thick = false; updateTools(); return; }
    if (k === "thick") { thick = true; updateTools(); return; }
    tool = k;
    updateTools();
    const t = TOOL_TXT[k];
    if (t) Game.say(t[0], null, t[1]);
  }

  function closePicker() {
    const p = q(".pt-picker");
    p.hidden = true; p.innerHTML = ""; p.onclick = null;
  }

  function openPicker(kind) {
    closePicker();
    closeGallery();
    const p = q(".pt-picker");
    if (kind === "stamp") {
      p.innerHTML = `<div class="pt-sheet"><button class="pt-close" aria-label="Luk"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
        <div class="pt-sheet-in">${STAMPS.map((s, i) => `<button class="pt-pick" data-i="${i}" aria-label="Stempel">${imgTag(s.img, s.emoji)}</button>`).join("")}</div></div>`;
      bindImgFallback(p);
      p.querySelectorAll(".pt-pick").forEach(b => b.onclick = () => {
        stamp = STAMPS[+b.dataset.i];
        tool = "stamp";
        updateTools();
        closePicker();
        Game.sfx.click();
      });
      p.querySelector(".pt-close").onclick = closePicker;
      p.onclick = ev => { if (ev.target === p) closePicker(); };
      p.hidden = false;
      Game.say("Stempler! Tryk på lærredet!", null, "paint-stamp");
    } else {
      p.innerHTML = `<div class="pt-sheet"><button class="pt-close" aria-label="Luk"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
        <button class="pt-dice" aria-label="Vælg en tilfældig tegning">${imgTag(UI_ICONS.dice.img, UI_ICONS.dice.emoji)}<span>Overrask mig</span></button>
        <div class="pt-sheet-in">${OUTLINES.map(o => `<button class="pt-pick" data-k="${o.k}" aria-label="${o.name}">
          <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${outlineArt(o.k)}</svg></button>`).join("")}</div></div>`;
      bindImgFallback(p);
      p.querySelectorAll(".pt-pick").forEach(b => b.onclick = () => {
        chooseOutline(b.dataset.k);
        closePicker();
      });
      p.querySelector(".pt-dice").onclick = () => {
        const others = OUTLINES.filter(o => o.k !== outlineKey);
        const pick = others[Math.floor(Math.random() * others.length)] || OUTLINES[0];
        chooseOutline(pick.k, true);
        closePicker();
      };
      p.querySelector(".pt-close").onclick = closePicker;
      p.onclick = ev => { if (ev.target === p) closePicker(); };
      p.hidden = false;
      Game.say("Vælg en tegning, du kan male indeni!", null, "paint-coloring");
    }
  }

  function chooseOutline(k, force) {
    Game.sfx.click();
    if (outlineKey === k && !force) { // tap the same one again = remove outline
      outlineKey = null; outlineImg = null;
      q(".pt-outline").innerHTML = "";
      updateTools();
      return;
    }
    outlineKey = k; outlineImg = null;
    q(".pt-outline").innerHTML = `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${outlineArt(k)}</svg>`;
    try {
      const img = new Image();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" fill="none" stroke="#26364a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${outlineArt(k)}</svg>`;
      img.onload = () => { if (outlineKey === k) outlineImg = img; };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    } catch (e) {}
    updateTools();
  }

  /* ---------- New drawing with confirmation ---------- */
  function askNew() {
    if (confirming) return;
    confirming = true;
    q(".pt-confirm").hidden = false;
    Game.say("Skal vi lave en ny tegning? Tryk på den grønne knap!", null, "paint-new-ask");
    clearTimeout(confirmTimer);
    confirmTimer = later(hideConfirm, 6500);
  }
  function hideConfirm() {
    confirming = false;
    clearTimeout(confirmTimer);
    const c = q(".pt-confirm");
    if (c) c.hidden = true;
  }
  function cancelConfirm() { if (confirming) hideConfirm(); }

  function clearCanvas() {
    if (ctx) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    if (bctx) {
      bctx.save(); bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, base.width, base.height);
      bctx.restore();
    }
    active.clear();
    dirty = false;
  }

  function wipe(after) {
    const el = q(".pt-wipe");
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (wipeAnim) { wipeAnim.cancel(); wipeAnim = null; }
      el.hidden = true;
      el.style.transform = "";
      clearCanvas();
      outlineKey = null; outlineImg = null;
      q(".pt-outline").innerHTML = "";
      updateTools();
      after && after();
    };
    if (!el.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
    el.hidden = false;
    el.style.transform = "translateX(-101%)";
    if (wipeAnim) wipeAnim.cancel();
    const a = wipeAnim = el.animate(
      [{ transform: "translateX(-101%)" }, { transform: "translateX(0)" }],
      { duration: 800, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" }
    );
    a.onfinish = finish;
    later(finish, 1600);
  }

  function doNew() {
    if (!confirming) return;
    hideConfirm();
    saveDrawing();
    Game.sfx.pop();
    wipe(() => Game.say("Klar! En helt ny tegning!", null, "paint-new-ready"));
  }

  /* ---------- Gallery ---------- */
  const GKEY = "lk-paint";
  function readGallery() {
    try {
      const a = JSON.parse(localStorage.getItem(GKEY));
      return Array.isArray(a) ? a.filter(x => typeof x === "string" && x.startsWith("data:image")) : [];
    } catch (e) { return []; }
  }
  function writeGallery(list) {
    try { localStorage.setItem(GKEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }

  function snapshotURL() {
    if (!canvas || !canvas.width) return null;
    try {
      const w = Math.min(640, Math.max(1, Math.round(W)));
      const h = Math.max(1, Math.round(w * H / W));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d");
      g.fillStyle = nightPaper ? "#162244" : PAPER; g.fillRect(0, 0, w, h);
      g.drawImage(canvas, 0, 0, w, h);
      if (outlineKey && outlineImg) {
        const s = Math.min(w / 800, h / 600), dw = 800 * s, dh = 600 * s;
        g.drawImage(outlineImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      return c.toDataURL("image/jpeg", .7);
    } catch (e) { return null; }
  }

  function saveDrawing() {
    if (!dirty) return;
    dirty = false;
    const url = snapshotURL();
    if (!url) return;
    let list = readGallery();
    if (list[0] === url) return;
    list.unshift(url);
    if (list.length > 8) list.length = 8;
    let ok = false;
    while (list.length) {
      if (writeGallery(list)) { ok = true; break; }
      list.pop(); // if storage is full, keep fewer drawings
    }
    if (ok) gallery = list;
  }

  function closeGallery() {
    const g = q(".pt-gal");
    if (!g || g.hidden) return;
    g.hidden = true; g.innerHTML = "";
    closeBig();
  }
  function closeBig() {
    const b = q(".pt-big");
    if (!b || b.hidden) return;
    b.hidden = true; b.innerHTML = "";
  }

  function showBig(i) {
    const url = gallery[i];
    if (!url) return;
    const b = q(".pt-big");
    b.innerHTML = `<img src="${url}" alt="En af dine tegninger"><button class="pt-close" aria-label="Luk"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>`;
    b.hidden = false;
    b.querySelector(".pt-close").onclick = closeBig;
    b.onclick = ev => { if (ev.target === b) closeBig(); };
    Game.sfx.pop();
    Game.say("Flot!", null, "paint-nice");
  }

  // list: only for deep links (test previews that are not saved)
  function openGallery(list) {
    hideConfirm();
    closePicker();
    gallery = list || readGallery();
    const g = q(".pt-gal");
    g.hidden = false;
    g.innerHTML = `<h2>Mine tegninger</h2><button class="pt-close" aria-label="Luk"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
      <div class="pt-grid">${gallery.length
        ? gallery.map((d, i) => `<button class="pt-card" data-i="${i}" aria-label="Tegning"><img src="${d}" alt=""></button>`).join("")
        : `<div class="pt-empty">${imgTag(UI_ICONS.palette.img, UI_ICONS.palette.emoji)}</div>`}</div>`;
    bindImgFallback(g);
    g.querySelector(".pt-close").onclick = closeGallery;
    g.querySelectorAll(".pt-card").forEach(c => c.onclick = () => showBig(+c.dataset.i));
    if (gallery.length) Game.say("Her er dine tegninger!", null, "paint-gallery");
    else Game.say("Der er ingen tegninger endnu. Mal en, så gemmer jeg den!", null, "paint-empty");
  }

  /* ---------- Deep links (testing only): index.html?game=paint&deep=... ---------- */
  // A small demo painting so brush, rainbow, glitter, and stamps can be seen in one click.
  // Not saved to the gallery so the child's drawings stay untouched.
  function demoPainting() {
    if (!bctx) return;
    const pt = ([fx, fy]) => ({ x: W * fx, y: H * fy });
    const stroke = (pts, c, rainbow) => drawStroke(bctx, {
      pts: pts.map(pt), width: brushWidth(), color: c, light: false, rainbow, hue0: 20,
    });
    stroke([[.1, .22], [.3, .12], [.5, .26], [.72, .16]], "#3d8bfd", false);
    stroke([[.12, .5], [.34, .4], [.56, .54], [.82, .44]], null, true);
    const saved = { color, stamp, tool };
    color = "#ffd21f";
    for (let i = 0; i < 8; i++) sparkleAt(W * (.2 + i * .08), H * (.68 + (i % 2) * .04), 8);
    stamp = STAMPS[0]; stampAt(W * .25, H * .86);
    stamp = STAMPS[4]; stampAt(W * .7, H * .84);
    ({ color, stamp, tool } = saved);
    renderAll();
    dirty = false;
  }

  function applyDeep(d) {
    if (d === "coloring") return openPicker("coloring");
    if (d === "stamp") return openPicker("stamp");
    if (d.startsWith("drawing-")) { chooseOutline(d.slice(8)); return; }
    if (d === "paint") return demoPainting();
    if (d === "new") { demoPainting(); return askNew(); }
    if (d === "gallery") return openGallery();
    if (d === "gallery-demo") {
      demoPainting();
      const url = snapshotURL();
      return openGallery(url ? [url, url, url] : []);
    }
  }

  /* ---------- Start ---------- */
  Game.register({
    id: "paint", name: "Mal", icon: "🎨", color: "#a8e6dc",
    start(r) {
      preloadUrls([...STAMPS.map(s => s.img), ...Object.values(UI_ICONS).map(icon => icon.img)]);
      Game.preload(["paint-hi", "paint-choose", "paint-brush", "paint-rainbow", "paint-glitter", "paint-stamp",
        "paint-coloring", "paint-new-ask", "paint-new-ready", "paint-gallery", "paint-empty", "paint-nice", "paint-brown", "paint-black", "paint-white",
        ...COLORS.map(c => c.key)]);
      alive = true; timers = []; dirty = false; confirming = false; active.clear();
      tool = "brush"; color = COLORS[0].c; stamp = STAMPS[0]; thick = true; nightPaper = false;
      outlineKey = null; outlineImg = null; gallery = readGallery();

      r.innerHTML = `<div class="pt">
        <div class="pt-wrap">
          <canvas class="pt-canvas" aria-label="Tegning"></canvas>
          <div class="pt-outline" aria-hidden="true"></div>
          <button class="pt-mus" aria-label="Musik og lydstyrke">${imgTag(UI_ICONS.music.img, UI_ICONS.music.emoji)}</button>
          <div class="pt-mus-pop" hidden>
            <button class="pt-mus-ico" aria-label="Musik til og fra">${imgTag(UI_ICONS.muted.img, UI_ICONS.muted.emoji)}</button>
            <input class="pt-mus-rng" type="range" min="0" max="100" step="5" value="100" aria-label="Musikstyrke">
          </div>
          <div class="pt-cur" hidden></div>
          <div class="pt-confirm" hidden><button class="pt-yes" aria-label="Ja, lav en ny tegning">${imgTag(UI_ICONS.check.img, UI_ICONS.check.emoji)}</button></div>
          <div class="pt-wipe" hidden>${imgTag(UI_ICONS.sponge.img, UI_ICONS.sponge.emoji, "pt-wipe-sponge")}${imgTag(UI_ICONS.droplets.img, UI_ICONS.droplets.emoji, "pt-wipe-water")}</div>
        </div>
        <div class="pt-rail">
          <div class="pt-colors">${COLORS.map(c => `<button class="pt-color" data-c="${c.c}" style="background:${c.c}" aria-label="${c.name}"></button>`).join("")}</div>
          <div class="pt-tools">
            <button class="pt-tool" data-tool="brush" aria-label="Pensel">${imgTag(UI_ICONS.brush.img, UI_ICONS.brush.emoji)}</button>
            <button class="pt-tool" data-tool="rainbow" aria-label="Regnbue-pensel">${imgTag(UI_ICONS.rainbow.img, UI_ICONS.rainbow.emoji)}</button>
            <button class="pt-tool" data-tool="glitter" aria-label="Glimmer">${imgTag(UI_ICONS.glitter.img, UI_ICONS.glitter.emoji)}</button>
            <button class="pt-tool" data-tool="stamp" aria-label="Stempel">${imgTag(stamp.img, stamp.emoji)}</button>
            <button class="pt-tool" data-tool="coloring" aria-label="Malebog"><svg viewBox="150 120 565 360" aria-hidden="true">${ART.fish}</svg></button>
            <button class="pt-tool" data-tool="paper" aria-label="Nat-papir">${imgTag(UI_ICONS.moon.img, UI_ICONS.moon.emoji)}</button>
            <button class="pt-tool" data-tool="thin" aria-label="Tynd pensel / små stempler"><i class="pt-dot"></i></button>
            <button class="pt-tool" data-tool="thick" aria-label="Tyk pensel / store stempler"><i class="pt-dot"></i></button>
            <button class="pt-tool" data-tool="new" aria-label="Ny tegning">${imgTag(UI_ICONS.sponge.img, UI_ICONS.sponge.emoji)}</button>
            <button class="pt-tool" data-tool="gallery" aria-label="Galleri">${imgTag(UI_ICONS.gallery.img, UI_ICONS.gallery.emoji)}</button>
          </div>
        </div>
        <div class="pt-picker" hidden></div>
        <div class="pt-gal" hidden></div>
        <div class="pt-big" hidden></div>
      </div>`;

      root = r.querySelector(".pt");
      bindImgFallback(root);
      wrap = q(".pt-wrap");
      canvas = q(".pt-canvas");
      ctx = canvas.getContext("2d");
      base = null; bctx = null;
      fit();
      requestAnimationFrame(() => { if (alive) fit(); });

      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointermove", hover);
      canvas.addEventListener("pointerdown", hover);
      canvas.addEventListener("pointerleave", hideCursor);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      canvas.addEventListener("contextmenu", ev => ev.preventDefault());
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
      addEventListener("blur", releaseAll);

      root.querySelectorAll(".pt-color").forEach(b => b.onclick = () => chooseColor(COLORS.find(c => c.c === b.dataset.c)));
      root.querySelectorAll(".pt-tool").forEach(b => b.onclick = () => chooseTool(b.dataset.tool));
      q(".pt-yes").onclick = doNew;
      const musBtn = q(".pt-mus"), musPop = q(".pt-mus-pop"), musIco = q(".pt-mus-ico"), musRng = q(".pt-mus-rng");
      const syncMus = () => {
        const vol = Game.music ? Game.music.getVolume() : 1;
        const off = Game.music && Game.music.isMuted();
        setIcon(musBtn, off ? UI_ICONS.muted : UI_ICONS.music);
        musBtn.classList.toggle("off", !!off);
        setIcon(musIco, off ? UI_ICONS.muted : UI_ICONS.speaker);
        musRng.value = String(Math.round((off ? 0 : vol) * 100));
      };
      syncMus();
      musBtn.onclick = ev => { ev.stopPropagation(); Game.sfx.click(); musPop.hidden = !musPop.hidden; syncMus(); };
      musPop.addEventListener("pointerdown", ev => ev.stopPropagation());
      musIco.onclick = () => { Game.sfx.click(); Game.music && Game.music.toggle(); syncMus(); };
      musRng.oninput = () => { Game.music && Game.music.setVolume(Number(musRng.value) / 100); syncMus(); };
      canvas.addEventListener("pointerdown", () => { if (!musPop.hidden) musPop.hidden = true; });
      Game.music && Game.music.play("audio/music-paint.mp3", .14);

      if (window.ResizeObserver) {
        ro = new ResizeObserver(() => fit());
        ro.observe(wrap);
      } else addEventListener("resize", fit);

      updateTools();
      const deep = Game.deep || "";
      if (deep) later(() => { fit(); applyDeep(deep); }, 150);
      else later(() => Game.say("Lad os male! Vælg en farve, og mal med fingeren!", null, ["paint-hi", "paint-choose"]), 500);
    },
    stop() {
      saveDrawing(); // save current drawing when going home
      alive = false;
      timers.forEach(clearTimeout); timers = [];
      try { ro && ro.disconnect(); } catch (e) {}
      ro = null;
      removeEventListener("resize", fit);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("blur", releaseAll);
      stopBrushSound();
      Game.music && Game.music.stop();
      active.clear();
      hideConfirm();
      closeBig();
    }
  });
})();
