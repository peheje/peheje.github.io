// Game: Unicorn Stable ("Enhjørning") — rich, tactile unicorn care, dress-up, magic & flying for ages 2–5.
// 1) Scrub off meadow puddle splashes with the rainbow sponge (builds real soapy foam + poppable bubbles).
// 2) Rinse the foam away with the pastel watering can (sparkling water droplets + shine sweep).
// 3) Brush golden hay straws & meadow petals out of the mane (musical ascending harp glissando + glitter).
// 4) Wave the magic wand to draw glowing rainbow stardust ribbons AND transform the unicorn's magical coat/mane hue!
// 5) Dress up with princess tiara, daisy flower garland around the neck, and fluttering fairy wings.
// 6) With wings equipped, tap the sky or the "Flyv!" button to make the unicorn fly around the meadow sky!
// 7) Feed treats sitting on the meadow (apple, carrot, cupcake — drag to mouth or tap!).
// No lose state, no timers, all important feedback spoken in Danish.
(function () {
  const SAVE_KEY = "lk-unicorn-stable";
  const reducedMotion = () => {
    try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
  };

  const ICONS = {
    unicorn: { src: "images/find-animal/unicorn.svg", fb: "🦄" },
    sparklingHeart: { src: "images/ice-cream-shop/sparkling-heart.svg", fb: "💖" },
    twoHearts: { src: "images/unicorn-stable/two-hearts.svg", fb: "💕" },
    star: { src: "images/memory-game/star.svg", fb: "⭐" },
    glowingStar: { src: "images/ice-cream-shop/glowing-star.svg", fb: "🌟" },
    sparkles: { src: "images/ice-cream-shop/sparkles.svg", fb: "✨" },
    dizzy: { src: "images/unicorn-stable/dizzy.svg", fb: "💫" },
    rainbow: { src: "images/ice-cream-shop/rainbow.svg", fb: "🌈" },
    butterfly: { src: "images/find-animal/butterfly.svg", fb: "🦋" },
    bubbles: { src: "images/car-wash/bubbles.svg", fb: "🫧" },
    droplet: { src: "images/car-wash/water.svg", fb: "💧" },
    crown: { src: "images/vet-clinic/crown.svg", fb: "👑" },
    cherryBlossom: { src: "images/caterpillar/cherry-blossom.svg", fb: "🌸" },
    blossom: { src: "images/caterpillar/blossom.svg", fb: "🌼" },
    thoughtBalloon: { src: "images/unicorn-stable/thought-balloon.svg", fb: "💭" },
    question: { src: "images/vet-clinic/question.svg", fb: "❓" },
    back: { src: "images/unicorn-stable/leftwards-arrow-with-hook.svg", fb: "↩" },
    redHeart: { src: "images/vet-clinic/heart.svg", fb: "❤️" },
    smile: { src: "images/vet-clinic/smile.svg", fb: "😊" },
    clover: { src: "images/vet-clinic/clover.svg", fb: "🍀" }
  };

  Game.css("css-unicorn-stable", `
    .us{position:relative;width:100%;height:100%;overflow:hidden;user-select:none;-webkit-user-select:none;
      -webkit-touch-callout:none;touch-action:none;
      background:url('images/unicorn-stable/bg.webp') center bottom/cover no-repeat}
    .us-img{display:inline-block;width:1em;height:1em;object-fit:contain;pointer-events:none;
      user-select:none;-webkit-user-select:none;-webkit-user-drag:none;vertical-align:middle;flex:none}

    /* Top-right HUD: 4 care stars + pampered count */
    .us-hud{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));
      right:max(14px,env(safe-area-inset-right,0px));z-index:12;
      display:flex;align-items:center;gap:clamp(6px,1.2vmin,12px)}
    .us-stars{display:flex;align-items:center;gap:clamp(4px,0.9vmin,8px);
      background:rgba(255,255,255,.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
      padding:6px 12px;border-radius:99px;box-shadow:0 4px 12px rgba(40,30,70,.14)}
    .us-star{width:clamp(26px,4vmin,34px);height:clamp(26px,4vmin,34px);display:grid;place-items:center;
      border-radius:50%;background:rgba(160,130,190,.16);transition:transform .35s cubic-bezier(.3,1.6,.5,1),background .3s}
    .us-star img{width:76%;height:76%;object-fit:contain;filter:grayscale(1) opacity(.45);transition:filter .3s}
    .us-star.on{background:linear-gradient(135deg,#fff3b0,#ffd6e8);transform:scale(1.14);
      box-shadow:0 2px 8px rgba(255,160,210,.45)}
    .us-star.on img{filter:none}
    .us-count{display:flex;align-items:center;gap:5px;background:rgba(255,255,255,.88);
      border-radius:99px;padding:6px 13px;box-shadow:0 4px 12px rgba(40,30,70,.16);
      font-family:var(--display);font-weight:800;color:#7a4a9e;font-size:clamp(15px,2.4vmin,21px)}
    .us-count .us-img{width:1.15em;height:1.15em}

    /* Playfield */
    .us-stage{position:absolute;inset:0;pointer-events:none}

    /* Painterly celebration rainbow arch behind the unicorn */
    .us-rainbow-svg{position:absolute;left:50%;bottom:clamp(115px,20vh,170px);
      width:min(94vw,760px);height:auto;transform:translateX(-50%) scale(.88);
      opacity:0;transition:opacity .7s ease,transform .8s cubic-bezier(.2,1.3,.4,1);
      pointer-events:none;z-index:1;filter:drop-shadow(0 0 18px rgba(255,240,200,.6))}
    .us-rainbow-svg.on{opacity:.92;transform:translateX(-50%) scale(1)}

    /* Grounded unicorn container — hooves sit squarely on the sunlit foreground meadow */
    .us-unicorn-anchor{position:absolute;left:46%;bottom:clamp(108px,19vh,164px);
      width:clamp(225px,44vmin,390px);aspect-ratio:1;
      transform:translate(calc(-50% + var(--fly-x,0px)),var(--fly-y,0px));
      transition:transform 1.15s cubic-bezier(.35,.05,.25,1);
      z-index:4;pointer-events:auto;cursor:pointer}
    @media (max-width:640px){
      .us-unicorn-anchor{left:45%;bottom:clamp(176px,24vh,225px);width:clamp(215px,62vw,285px)}
    }

    /* Ground contact shadow — stays planted on the meadow even when the unicorn flies up! */
    .us-shadow{position:absolute;left:48%;bottom:2%;width:58%;height:11%;
      transform:translate(calc(-50%),calc(0px - var(--fly-y,0px))) scale(var(--shadow-s,1));
      border-radius:50%;pointer-events:none;z-index:0;
      background:radial-gradient(ellipse at center,rgba(56,78,34,.42) 0%,rgba(56,78,34,.18) 55%,rgba(56,78,34,0) 78%);
      transition:transform 1.15s cubic-bezier(.35,.05,.25,1),opacity .45s ease}
    .us-unicorn-anchor.flying .us-shadow{opacity:.38}
    .us-unicorn-anchor.bounce .us-shadow{opacity:.55}
    .us-unicorn-anchor.prance .us-shadow{animation:us-shadow-prance .9s ease-in-out infinite}
    @keyframes us-shadow-prance{0%,100%{opacity:.85}50%{opacity:.45}}

    /* Magic aura behind the unicorn */
    .us-aura{position:absolute;inset:-14%;border-radius:50%;z-index:0;opacity:0;
      transition:opacity .45s;pointer-events:none;filter:blur(10px)}
    .us-aura.on{opacity:.9;animation:us-aura-pulse 2.2s ease-in-out infinite}
    @keyframes us-aura-pulse{0%,100%{transform:scale(.95)}50%{transform:scale(1.08)}}
    .us-aura.a-pink{background:radial-gradient(circle,rgba(255,120,205,.72) 0%,rgba(255,158,214,0) 68%)}
    .us-aura.a-lavender{background:radial-gradient(circle,rgba(175,130,255,.75) 0%,rgba(190,156,255,0) 68%)}
    .us-aura.a-mint{background:radial-gradient(circle,rgba(90,235,185,.72) 0%,rgba(138,236,198,0) 68%)}
    .us-aura.a-gold{background:radial-gradient(circle,rgba(255,205,70,.78) 0%,rgba(255,214,112,0) 68%)}
    .us-aura.a-rainbow{background:conic-gradient(#ff8fa3,#ffc880,#fff080,#9bf0a8,#7ae8ff,#8ab8ff,#c89eff,#ff8fa3);
      -webkit-mask:radial-gradient(circle,#000 18%,transparent 68%);mask:radial-gradient(circle,#000 18%,transparent 68%)}

    /* Animated body group */
    .us-body{position:relative;width:100%;height:100%;transform-origin:48% 94%;
      animation:us-breathe 3.8s ease-in-out infinite}
    @keyframes us-breathe{0%,100%{transform:scaleY(1) translateY(0)}50%{transform:scaleY(1.018) translateY(-1%)}}
    .us-unicorn-anchor.flying .us-body{animation:us-soar 1.1s ease-in-out infinite}
    @keyframes us-soar{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-8%) rotate(-2deg)}}
    .us-unicorn-anchor.bounce .us-body{animation:us-bounce .68s cubic-bezier(.3,1.5,.5,1)}
    @keyframes us-bounce{0%{transform:translateY(0) scale(1)}
      28%{transform:translateY(-11%) scale(1.04,.97) rotate(-2deg)}
      62%{transform:translateY(0) scale(.98,1.03) rotate(1.5deg)}
      100%{transform:translateY(0) scale(1)}}
    .us-unicorn-anchor.yum .us-body{animation:us-yum .55s ease-in-out}
    @keyframes us-yum{0%,100%{transform:scale(1)}30%{transform:scale(1.06,.94) rotate(-2deg)}65%{transform:scale(.97,1.04) rotate(1deg)}}
    .us-unicorn-anchor.prance .us-body{animation:us-prance .9s ease-in-out infinite}
    @keyframes us-prance{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-10%) rotate(3.5deg)}}

    /* Fairy butterfly wings attached squarely to the unicorn's upper back/shoulders */
    .us-wings{position:absolute;left:56%;top:43%;width:48%;height:auto;z-index:1;pointer-events:none;
      transform:translate(-50%,-50%) rotate(6deg) scale(.2);opacity:0;transform-origin:46% 58%;
      transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .3s;
      filter:drop-shadow(0 4px 10px rgba(180,120,210,.32))}
    .us-wings.on{opacity:.97;transform:translate(-50%,-50%) rotate(6deg) scale(1);
      animation:us-flutter 1.8s ease-in-out infinite}
    .us-unicorn-anchor.flying .us-wings.on{animation:us-flap .32s ease-in-out infinite}
    @keyframes us-flutter{0%,100%{transform:translate(-50%,-50%) rotate(6deg) scale(1,1)}
      50%{transform:translate(-50%,-50%) rotate(11deg) scale(.9,1.05)}}
    @keyframes us-flap{0%,100%{transform:translate(-50%,-50%) rotate(4deg) scale(1.06,1.04)}
      50%{transform:translate(-50%,-50%) rotate(18deg) scale(.76,.92)}}

    /* Main unicorn sprite — magic wand visibly shifts its pastel coat/mane shimmer! */
    .us-unicorn{position:relative;z-index:2;width:100%;height:100%;object-fit:contain;pointer-events:none;
      transition:filter .45s ease;filter:hue-rotate(var(--uni-hue,0deg))}
    .us-unicorn.m-pink{filter:hue-rotate(var(--uni-hue,0deg)) saturate(1.22) drop-shadow(0 0 12px rgba(255,140,210,.65))}
    .us-unicorn.m-lavender{filter:hue-rotate(calc(var(--uni-hue,0deg) - 32deg)) saturate(1.25) drop-shadow(0 0 12px rgba(185,140,255,.7))}
    .us-unicorn.m-mint{filter:hue-rotate(calc(var(--uni-hue,0deg) + 120deg)) saturate(1.15) drop-shadow(0 0 12px rgba(110,235,195,.7))}
    .us-unicorn.m-gold{filter:hue-rotate(calc(var(--uni-hue,0deg) + 36deg)) saturate(1.3) brightness(1.03) drop-shadow(0 0 14px rgba(255,210,80,.75))}
    .us-unicorn.m-rainbow{animation:us-rainbow-hue 3.2s linear infinite}
    @keyframes us-rainbow-hue{
      0%{filter:hue-rotate(0deg) saturate(1.25) drop-shadow(0 0 12px rgba(255,160,220,.7))}
      50%{filter:hue-rotate(180deg) saturate(1.25) drop-shadow(0 0 14px rgba(130,230,255,.75))}
      100%{filter:hue-rotate(360deg) saturate(1.25) drop-shadow(0 0 12px rgba(255,160,220,.7))}}

    /* Masked mud + soap foam canvases aligned 1:1 with the unicorn sprite */
    .us-layer-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .us-mud-canvas{z-index:3}
    .us-foam-canvas{z-index:4}

    /* Clean sparkle shine sweep after rinsing/brushing */
    .us-shine{position:absolute;inset:10%;z-index:7;pointer-events:none;border-radius:50%;opacity:0;
      background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.9) 50%,transparent 70%)}
    .us-shine.go{animation:us-shine-sweep .85s ease-out}
    @keyframes us-shine-sweep{0%{opacity:0;transform:translateX(-45%) scale(.8)}
      40%{opacity:1}100%{opacity:0;transform:translateX(45%) scale(1.1)}}

    /* Tiara nestled cleanly between horn and ear */
    .us-tiara{position:absolute;left:38.5%;top:8.5%;width:21%;height:auto;z-index:5;pointer-events:none;
      transform:translate(-50%,-50%) rotate(12deg) scale(.25);opacity:0;
      transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .3s;
      filter:drop-shadow(0 2px 4px rgba(110,70,20,.28))}
    .us-tiara.on{transform:translate(-50%,-50%) rotate(12deg) scale(1);opacity:1}

    /* Flower garland wrapped snugly around the unicorn's neck/collarbone in perspective */
    .us-garland{position:absolute;left:43%;top:57%;width:27%;height:auto;z-index:5;pointer-events:none;
      transform:translate(-50%,-50%) rotate(-12deg) scale(.3,.2);opacity:0;
      transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .3s;
      filter:drop-shadow(0 3px 5px rgba(70,50,80,.22))}
    .us-garland.on{transform:translate(-50%,-50%) rotate(-12deg) scale(1,.64);opacity:1}

    /* Mane hay straws & meadow blossoms */
    .us-tangles{position:absolute;inset:0;z-index:6;pointer-events:none}
    .us-tangle{position:absolute;width:15%;height:15%;pointer-events:auto;cursor:pointer;
      transform:translate(-50%,-50%) rotate(var(--rot,0deg));
      transition:transform .55s cubic-bezier(.2,.8,.3,1),opacity .45s ease;
      filter:drop-shadow(0 2px 3px rgba(60,40,20,.22))}
    .us-tangle svg{width:100%;height:100%;display:block}
    .us-tangle.gone{transform:translate(calc(-50% + var(--flyx,50px)),calc(-50% - 45px)) rotate(calc(var(--rot,0deg) + 140deg)) scale(.35);
      opacity:0;pointer-events:none}

    /* Cute picture-only thought bubble above the unicorn */
    .us-thought{position:absolute;left:4%;top:-22%;z-index:9;pointer-events:auto;cursor:pointer;
      width:clamp(62px,11vmin,82px);height:clamp(62px,11vmin,82px);
      background:rgba(255,255,255,.94);border:3px solid rgba(240,200,255,.9);border-radius:50%;
      box-shadow:0 6px 16px rgba(90,50,130,.18);display:grid;place-items:center;
      transition:transform .35s cubic-bezier(.3,1.5,.5,1),opacity .35s;
      animation:us-thought-bob 2.8s ease-in-out infinite}
    .us-thought::before,.us-thought::after{content:"";position:absolute;background:rgba(255,255,255,.94);
      border:2px solid rgba(240,200,255,.9);border-radius:50%}
    .us-thought::before{width:14px;height:14px;right:6px;bottom:-10px}
    .us-thought::after{width:8px;height:8px;right:-2px;bottom:-20px}
    .us-thought img{width:68%;height:68%;object-fit:contain;pointer-events:none}
    .us-thought.hide{opacity:0;transform:scale(.4);pointer-events:none}
    @keyframes us-thought-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}

    /* Meadow treats sitting on the right grass — drag to mouth or tap! */
    .us-treats{position:absolute;right:max(16px,env(safe-area-inset-right,0px));
      bottom:clamp(118px,20vh,172px);z-index:7;
      display:flex;flex-direction:column;gap:clamp(8px,1.5vmin,14px);pointer-events:auto}
    @media (max-width:640px){
      .us-treats{right:10px;bottom:clamp(192px,26vh,238px);gap:8px}
    }
    .us-treat-btn{width:clamp(64px,11vmin,84px);height:clamp(64px,11vmin,84px);
      border-radius:50%;border:3px solid rgba(255,255,255,.92);cursor:grab;
      background:radial-gradient(circle at 35% 30%,#fffdf8,#fff0d8);
      box-shadow:0 5px 12px rgba(50,60,30,.22),inset 0 -3px 6px rgba(210,160,100,.22);
      display:grid;place-items:center;padding:6px;transition:transform .2s;
      touch-action:none;-webkit-tap-highlight-color:transparent}
    .us-treat-btn:active{transform:scale(.92);cursor:grabbing}
    .us-treat-btn img{width:82%;height:82%;object-fit:contain;pointer-events:none}

    /* Interactive poppable soap bubbles */
    .us-bubble{position:absolute;z-index:10;border-radius:50%;cursor:pointer;pointer-events:auto;
      background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.92) 0%,rgba(255,220,255,.35) 40%,
        rgba(170,235,255,.32) 72%,rgba(255,180,235,.48) 100%);
      border:1.5px solid rgba(255,255,255,.78);
      box-shadow:inset 2px 3px 6px rgba(255,255,255,.7),0 2px 8px rgba(120,160,220,.2);
      animation:us-bubble-rise 4.6s ease-out forwards}
    @keyframes us-bubble-rise{
      0%{transform:translate(0,0) scale(.4);opacity:0}
      15%{opacity:.95}
      100%{transform:translate(var(--bx,20px),-260px) scale(1.1);opacity:0}}

    /* Water droplets when pouring watering can */
    .us-drop{position:absolute;z-index:10;pointer-events:none;width:10px;height:14px;
      border-radius:50% 50% 50% 50% / 65% 65% 35% 35%;
      background:linear-gradient(180deg,#e0f7ff,#6ecbff);
      box-shadow:0 0 6px rgba(120,210,255,.65);
      animation:us-drop-fall .55s ease-in forwards}
    @keyframes us-drop-fall{
      0%{transform:translate(0,0) scale(.8);opacity:.95}
      100%{transform:translate(var(--dx,-14px),115px) scale(.6);opacity:0}}

    /* Floating reward icons & stardust */
    .us-particle{position:absolute;z-index:11;pointer-events:none;font-family:var(--emoji);
      font-size:clamp(18px,3.2vmin,28px);animation:us-float 1.15s ease-out forwards}
    .us-particle .us-img{display:block;width:1em;height:1em}
    @keyframes us-float{to{transform:translate(var(--dx,0),var(--dy,-76px)) scale(.45);opacity:0}}

    /* Dragged tool / treat ghost following the child's finger or mouse */
    .us-ghost{position:fixed;z-index:30;pointer-events:none;width:clamp(68px,11vmin,92px);height:clamp(68px,11vmin,92px);
      transform:translate(-50%,-50%);filter:drop-shadow(0 8px 14px rgba(40,30,70,.28));display:none}
    .us-ghost.on{display:block}
    .us-ghost.tilt{transform:translate(-50%,-50%) rotate(-26deg)}
    .us-ghost.wiggle{animation:us-brush-wiggle .28s ease-in-out infinite}
    @keyframes us-brush-wiggle{0%,100%{transform:translate(-50%,-50%) rotate(-12deg)}50%{transform:translate(-50%,-50%) rotate(14deg)}}
    .us-ghost img{width:100%;height:100%;object-fit:contain}

    /* Fullscreen magic stardust canvas for wand drawing & flight trail */
    .us-magic-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:9;pointer-events:none}

    /* Flying treat animation on tap */
    .us-fly-treat{position:fixed;z-index:25;pointer-events:none;width:68px;height:68px;
      transform:translate(-50%,-50%);transition:left .52s cubic-bezier(.25,1.1,.4,1),top .52s cubic-bezier(.25,1.1,.4,1),transform .52s,opacity .52s}
    .us-fly-treat img{width:100%;height:100%;object-fit:contain}

    /* Left-side action pills (Flyv! when wings equipped, Regnbuefest! once pampered) */
    .us-left-actions{position:absolute;left:max(14px,env(safe-area-inset-left,0px));
      bottom:clamp(118px,20vh,172px);z-index:11;display:flex;flex-direction:column;gap:10px}
    @media (max-width:640px){
      .us-left-actions{bottom:clamp(192px,26vh,238px);gap:8px}
    }
    .us-action-pill{display:none;align-items:center;gap:6px;padding:10px 16px;min-height:60px;
      border-radius:99px;border:3px solid #fff;cursor:pointer;
      box-shadow:0 6px 18px rgba(120,70,170,.3);font-family:var(--display);font-weight:800;
      color:#5a2e82;font-size:clamp(14px,2.2vmin,18px);animation:us-pulse-btn 1.6s ease-in-out infinite}
    .us-action-pill.on{display:flex}
    .us-action-pill .us-img{width:1.2em;height:1.2em}
    .us-fly-btn{background:linear-gradient(135deg,#ffd6f2,#d8c8ff,#bceeff)}
    .us-parade-btn{background:linear-gradient(135deg,#ffadad,#ffd6a5,#fdffb6,#caffbf,#9bf6ff,#bdb2ff)}
    @media (max-width:640px){
      .us-action-pill{padding:8px 12px;font-size:13px;min-height:54px}
    }
    @keyframes us-pulse-btn{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}

    /* Bottom dock: 7 big tactile tools */
    .us-dock{position:absolute;left:0;right:0;bottom:0;z-index:12;
      display:flex;flex-wrap:wrap;justify-content:center;align-items:center;
      gap:clamp(6px,1.4vmin,14px);
      padding:clamp(8px,1.4vmin,12px) max(10px,env(safe-area-inset-right,0px))
        calc(clamp(8px,1.4vmin,14px) + env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px))}
    .us-tool{width:clamp(68px,11.5vmin,94px);height:clamp(68px,11.5vmin,94px);flex:0 0 auto;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
      border:3px solid rgba(255,255,255,.92);border-radius:22px;cursor:pointer;
      background:linear-gradient(180deg,#ffffff,#fdf0ff);
      box-shadow:0 5px 0 rgba(145,95,180,.35),0 8px 14px rgba(31,58,95,.18);
      padding:5px 6px;touch-action:manipulation;-webkit-tap-highlight-color:transparent;
      transition:transform .15s,border-color .2s}
    .us-tool:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(145,95,180,.35)}
    .us-tool img{width:58%;height:58%;object-fit:contain;pointer-events:none}
    .us-tool span{font-family:var(--display);font-weight:800;color:#7a4a9e;
      font-size:clamp(10px,1.65vmin,14px);line-height:1.1;pointer-events:none;white-space:nowrap}
    .us-tool.sel{border-color:#ffbe2e;background:linear-gradient(180deg,#fffbe3,#ffe9a3);
      box-shadow:0 5px 0 #d99c16,0 0 0 4px rgba(255,200,60,.38),0 8px 14px rgba(31,58,95,.18);
      transform:translateY(-3px)}
    .us-tool.equipped{border-color:#ff87c6;background:linear-gradient(180deg,#fff2f9,#ffdbf0);
      box-shadow:0 5px 0 #d465a0,0 8px 14px rgba(31,58,95,.18)}

    /* ===== Stable hub: three stalls, three unicorns ===== */
    .us-stable{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;
      gap:clamp(6px,1.6vmin,16px);padding:clamp(44px,7vmin,66px) clamp(10px,2vmin,24px) clamp(10px,2vmin,24px)}
    .us-stable-title{display:flex;align-items:center;justify-content:center;gap:.25em;
      font-family:var(--display);font-weight:900;color:#6b3fa0;pointer-events:none;
      font-size:clamp(20px,4.2vmin,34px);text-shadow:0 2px 0 #fff,0 4px 12px rgba(120,70,170,.3)}
    .us-stalls{display:flex;gap:clamp(8px,2vmin,24px);width:100%;max-width:1020px;flex:1;min-height:0;
      align-items:stretch;justify-content:center}
    .us-stall{flex:1;max-width:320px;min-width:0;display:flex;flex-direction:column;align-items:center;
      justify-content:center;gap:clamp(3px,.8vmin,8px);padding:clamp(8px,1.6vmin,16px) 6px;
      border:4px solid #fff;border-radius:26px;cursor:pointer;font-family:var(--display);
      background:linear-gradient(180deg,rgba(255,255,255,.92),rgba(255,238,250,.85));
      box-shadow:0 6px 0 rgba(145,95,180,.3),0 10px 20px rgba(31,58,95,.2);
      touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .15s,box-shadow .15s}
    .us-stall:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(145,95,180,.3)}
    .us-stall.cared{border-color:#ffd23e;background:linear-gradient(180deg,#fffbe6,#ffefb8)}
    .us-stall-uni{width:clamp(78px,16vmin,148px);height:clamp(78px,16vmin,148px);object-fit:contain;pointer-events:none;
      animation:us-stall-bob 2.8s ease-in-out infinite}
    .us-stall:nth-child(2) .us-stall-uni{animation-delay:.6s}
    .us-stall:nth-child(3) .us-stall-uni{animation-delay:1.2s}
    @keyframes us-stall-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
    .us-stall-name{font-weight:900;color:#6b3fa0;font-size:clamp(15px,2.8vmin,23px);pointer-events:none}
    .us-stall-hearts{min-height:1.2em;font-size:clamp(12px,2.4vmin,19px);pointer-events:none;
      display:flex;align-items:center;justify-content:center;gap:2px}
    .us-stall-need{min-height:clamp(34px,6vmin,48px);display:flex;align-items:center;justify-content:center;pointer-events:none}
    .us-stall-need img{width:clamp(30px,5.4vmin,44px);height:clamp(30px,5.4vmin,44px);object-fit:contain;
      animation:us-pulse-btn 1.8s ease-in-out infinite}
    .us-stall-need .done-txt{display:inline-flex;align-items:center;gap:4px;
      font-weight:800;color:#2e9e57;font-size:clamp(13px,2.4vmin,19px)}
    @media (max-width:560px){
      .us-stalls{gap:6px}
      .us-stall{border-width:3px;border-radius:18px;padding:6px 3px}
    }

    /* Back-to-stable button inside the care view (kept right of the global 🏠) */
    .us-back-btn{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));
      left:calc(66px + env(safe-area-inset-left,0px));z-index:14;min-height:60px;
      border-radius:99px;border:3px solid #fff;cursor:pointer;padding:8px 16px;
      display:inline-flex;align-items:center;justify-content:center;gap:6px;
      background:linear-gradient(180deg,#ffffff,#ffe9f6);color:#7a4a9e;
      font-family:var(--display);font-weight:800;font-size:clamp(13px,2.2vmin,17px);
      box-shadow:0 5px 0 rgba(145,95,180,.35),0 8px 14px rgba(31,58,95,.18);
      touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .us-back-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(145,95,180,.35)}

    /* Count pips under the thought bubble while feeding */
    .us-pips{position:absolute;left:50%;bottom:-16px;transform:translateX(-50%);display:flex;gap:4px}
    .us-pips i{width:11px;height:11px;border-radius:50%;background:#ff5c8a;border:2px solid #fff;
      box-shadow:0 1px 4px rgba(120,40,80,.4)}

    /* Whole-stable parade when every unicorn has been pampered */
    .us-parade-ov{position:absolute;inset:0;z-index:26;display:flex;align-items:center;justify-content:center;
      gap:3vw;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.8),rgba(255,214,242,.6));
      pointer-events:none}
    .us-parade-uni{width:clamp(100px,22vmin,210px);height:clamp(100px,22vmin,210px);object-fit:contain;
      animation:us-parade-bounce 1s ease-in-out infinite}
    .us-parade-uni:nth-child(2){animation-delay:.22s}
    .us-parade-uni:nth-child(3){animation-delay:.44s}
    @keyframes us-parade-bounce{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-26px) rotate(3deg)}}
    .us-parade-txt{position:absolute;top:10%;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:.2em;
      text-align:center;font-family:var(--display);font-weight:900;color:#7a3fb8;
      font-size:clamp(22px,5vmin,42px);text-shadow:0 2px 0 #fff}

    /* Vet Clinic bandage sticker badge */
    .us-vet-badge{position:absolute;left:34%;top:72%;z-index:6;pointer-events:none;
      width:clamp(28px,6vmin,40px);height:clamp(28px,6vmin,40px);border-radius:50%;
      border:3px solid #d94848;box-shadow:0 2px 6px rgba(40,20,60,.28);
      display:grid;place-items:center;font-family:var(--emoji);font-size:clamp(14px,3vmin,20px);
      line-height:1;transform:translate(-50%,-50%) rotate(-12deg)}
    .us-vet-badge .us-img{width:72%;height:72%}

    @media (prefers-reduced-motion:reduce){
      .us-body,.us-wings,.us-aura,.us-thought,.us-action-pill,.us-shadow,.us-bubble,.us-drop,.us-unicorn.m-rainbow,.us-stall-uni,.us-parade-uni,.us-stall-need img{animation:none!important}
      .us-tiara,.us-garland,.us-tangle,.us-rainbow-svg,.us-unicorn-anchor{transition-duration:.15s}
    }
  `);

  const TANGLE_SVGS = [
    `<svg viewBox="0 0 64 64" fill="none"><path d="M12 46 Q32 28 54 18" stroke="#e4b448" stroke-width="5" stroke-linecap="round"/><path d="M16 52 Q36 36 52 28" stroke="#d49b2f" stroke-width="4.5" stroke-linecap="round"/><path d="M10 36 Q28 24 44 12" stroke="#f2ca63" stroke-width="4" stroke-linecap="round"/><path d="M24 48 Q38 30 48 16" stroke="#c88d26" stroke-width="3.5" stroke-linecap="round"/></svg>`,
    `<svg viewBox="0 0 64 64" fill="none"><g transform="translate(32,32)"><ellipse rx="7" ry="15" transform="rotate(0)" fill="#ffb3d1" stroke="#c96b92" stroke-width="2"/><ellipse rx="7" ry="15" transform="rotate(60)" fill="#ffc2dc" stroke="#c96b92" stroke-width="2"/><ellipse rx="7" ry="15" transform="rotate(120)" fill="#ffb3d1" stroke="#c96b92" stroke-width="2"/><circle r="7.5" fill="#ffe066" stroke="#c99520" stroke-width="2"/></g></svg>`,
    `<svg viewBox="0 0 64 64" fill="none"><path d="M10 42 Q32 30 56 26" stroke="#e4b448" stroke-width="5" stroke-linecap="round"/><path d="M18 50 Q36 32 48 14" stroke="#f0c458" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="24" r="7" fill="#fff099" stroke="#d4a020" stroke-width="2"/><circle cx="38" cy="24" r="3" fill="#ff9ebb"/></svg>`,
    `<svg viewBox="0 0 64 64" fill="none"><g transform="translate(32,32)"><circle cx="0" cy="-10" r="9" fill="#d4b8ff" stroke="#8a68b8" stroke-width="2"/><circle cx="10" cy="4" r="9" fill="#dfc9ff" stroke="#8a68b8" stroke-width="2"/><circle cx="-10" cy="4" r="9" fill="#d4b8ff" stroke="#8a68b8" stroke-width="2"/><circle r="5.5" fill="#fff1a8"/></g></svg>`
  ];

  const TANGLE_SLOTS = [
    [0.52, 0.25], [0.58, 0.37], [0.46, 0.18], [0.76, 0.56]
  ];

  const DOCK_TOOLS = [
    ["sponge", "Svamp", "sponge.webp"],
    ["rinse", "Vandkande", "watering-can.webp"],
    ["brush", "Børste", "brush.webp"],
    ["wand", "Tryllestav", "wand.webp"],
    ["tiara", "Krone", "tiara.webp"],
    ["garland", "Blomster", "garland.webp"],
    ["wings", "Vinger", "wings.webp"],
  ];

  const TREATS = [
    ["apple", "Æble", "apple.webp", "æbler", "et æble"],
    ["carrot", "Gulerod", "carrot.webp", "gulerødder", "en gulerod"],
    ["cupcake", "Kage", "cupcake.webp", "kager", "en kage"],
  ];
  const TREAT_INFO = Object.fromEntries(TREATS.map(t => [t[0], { label: t[1], img: t[2], plural: t[3], one: t[4] }]));

  /* Three resident unicorns, each with dedicated sprite art. `hue` tints the
     shared fallback sprite (unicorn.webp) only if a dedicated sprite is missing. */
  const UNICORNS = [
    { id: "sol", name: "Sol", hue: "0deg", favorite: "apple", sprite: "unicorn-sol.webp" },
    { id: "maane", name: "Måne", hue: "185deg", favorite: "carrot", sprite: "unicorn-maane.webp" },
    { id: "blomst", name: "Blomst", hue: "95deg", favorite: "cupcake", sprite: "unicorn-blomst.webp" },
  ];
  const NUM_WORDS = ["", "én", "to", "tre", "fire"];

  const AURAS = ["pink", "lavender", "mint", "gold", "rainbow"];
  const HARP_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

  const VET_BANDAGES = {
    red:    { bg: "#ff6b6b", border: "#d94848", icon: ICONS.redHeart },
    blue:   { bg: "#4d96ff", border: "#2b6fd6", icon: ICONS.star },
    yellow: { bg: "#ffd13b", border: "#d9a416", icon: ICONS.smile },
    green:  { bg: "#5cc46b", border: "#3b9c49", icon: ICONS.clover },
    purple: { bg: "#b57dff", border: "#864fd9", icon: ICONS.unicorn },
  };
  function getVetBandage() {
    try {
      const d = JSON.parse(localStorage.getItem("lk-vet-clinic") || "null");
      const id = d && d.bandages && d.bandages.unicorn;
      return (id && VET_BANDAGES[id]) || null;
    } catch (e) {
      return null;
    }
  }

  let root, alive, timers, rafId, tool, dragging, dragTreat, celebrating, flying;
  let hasTiara, hasGarland, hasWings, auraStep;
  let view, curUni, uniStates, treatGiven, treatNeed, caredSet, paradeShown, welcomed, vetGreeted;
  let mudCanvas, mudCtx, foamCanvas, foamCtx, magicCanvas, magicCtx, unicornImg;
  let mudAmount, foamAmount, maxMud, maxFoam, harpIdx, lastSfxAt, lastDropAt, lastBubbleAt;
  let done, magicSparks, magicRibbon, winListeners;

  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="us-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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

  const loadUniStates = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY + "-v2") || "null");
      if (raw && raw.sol && raw.maane && raw.blomst) return raw;
    } catch (e) {}
    // Migrate the old single-unicorn count: every unicorn starts with it.
    let old = 0;
    try { old = parseInt(localStorage.getItem(SAVE_KEY), 10) || 0; } catch (e) {}
    const st = {};
    UNICORNS.forEach(u => {
      st[u.id] = { hearts: old, tanglesGone: 0, treatGiven: 0, treatNeed: 0,
        done: { wash: false, rinse: false, brush: false, treat: false } };
    });
    return st;
  };
  const saveUniStates = () => {
    try { localStorage.setItem(SAVE_KEY + "-v2", JSON.stringify(uniStates)); } catch (e) {}
  };
  /* Treat-count difficulty grows gently with the unicorn's hearts. */
  const treatNeedFor = hearts =>
    hearts < 2 ? 1 : hearts < 5 ? (Math.random() < 0.5 ? 1 : 2) : (Math.random() < 0.5 ? 2 : 3);
  const persistDone = () => {
    if (!curUni || !uniStates[curUni]) return;
    uniStates[curUni].done = { wash: !!done.wash, rinse: !!done.rinse, brush: !!done.brush, treat: !!done.treat };
    saveUniStates();
  };

  /* ---------- Stable hub (three stalls) ---------- */
  const curUnicorn = () => UNICORNS.find(u => u.id === curUni) || UNICORNS[0];

  function renderStable() {
    view = "stable";
    root.innerHTML = `<div class="us">
      <div class="us-stable">
        <div class="us-stable-title">${imgTag(ICONS.unicorn.src, ICONS.unicorn.fb)}<span>Enhjørningestalden</span></div>
        <div class="us-stalls">
          ${UNICORNS.map(u => `
            <button class="us-stall" type="button" data-uni="${u.id}" aria-label="Pas ${u.name}">
              <img class="us-stall-uni" style="filter:${u.sprite ? "saturate(1.05)" : `hue-rotate(${u.hue}) saturate(1.15)`} drop-shadow(0 8px 10px rgba(31,58,95,.25))" src="images/unicorn-stable/${u.sprite || "unicorn.webp"}" alt="" draggable="false">
              <span class="us-stall-name">${u.name}</span>
              <span class="us-stall-hearts"></span>
              <span class="us-stall-need"></span>
            </button>`).join("")}
        </div>
      </div>
    </div>`;
    bindImgFallback(root);
    root.querySelectorAll(".us-stall").forEach((b, i) => {
      b.onclick = () => {
        if (!alive || view !== "stable") return;
        Game.sfx.pop();
        enterCare(i);
      };
    });
    renderStallStates();
    if (!welcomed) {
      welcomed = true;
      Game.say("Velkommen til enhjørningestalden! Tryk på en enhjørning for at lege med den.", null, "unicorn-stable-welcome");
    }
  }

  function renderStallStates() {
    UNICORNS.forEach(u => {
      const st = uniStates[u.id];
      const card = root.querySelector(`.us-stall[data-uni="${u.id}"]`);
      if (!card || !st) return;
      const hearts = st.hearts || 0;
      const heartBox = card.querySelector(".us-stall-hearts");
      heartBox.innerHTML = hearts > 0 ? imgTag(ICONS.sparklingHeart.src, ICONS.sparklingHeart.fb).repeat(Math.min(hearts, 5)) : "";
      if (hearts > 5) {
        const more = document.createElement("span");
        more.textContent = " ×" + hearts;
        heartBox.appendChild(more);
      }
      bindImgFallback(heartBox);
      const need = card.querySelector(".us-stall-need");
      const d = st.done || {};
      if (d.wash && d.rinse && d.brush && d.treat) {
        card.classList.add("cared");
        need.innerHTML = `<span class="done-txt">${imgTag(ICONS.sparklingHeart.src, ICONS.sparklingHeart.fb)}<span>Glad!</span></span>`;
      } else {
        card.classList.remove("cared");
        const img = !d.wash ? "sponge.webp" : !d.rinse ? "watering-can.webp" : !d.brush ? "brush.webp" : u.favorite + ".webp";
        need.innerHTML = `<img src="images/unicorn-stable/${img}" alt="">`;
      }
      bindImgFallback(need);
    });
  }

  function enterCare(idx) {
    curUni = UNICORNS[idx].id;
    view = "care";
    const game = Game.games.find(x => x.id === "unicorn-stable");
    game.buildCare();
  }

  function leaveCare() {
    view = "stable";
    dragging = false; dragTreat = null; flying = false;
    hasTiara = false; hasGarland = false; hasWings = false; auraStep = -1;
    saveUniStates();
    renderStable();
    if (caredSet.size === UNICORNS.length && !paradeShown) {
      paradeShown = true;
      later(runParade, 600);
    } else {
      Game.say("Så er du ren og glat! Vælg en ny ven at besøge!", null, "unicorn-back-stable");
    }
  }

  /* Restore (or freshen) the care state for the unicorn currently being visited. */
  function syncCareState() {
    const st = uniStates[curUni];
    const d = st.done || {};
    if (d.wash && d.rinse && d.brush && d.treat) {
      // Fully pampered earlier — begin a fresh round (hearts are already banked).
      st.done = { wash: false, rinse: false, brush: false, treat: false };
      st.tanglesGone = 0; st.treatGiven = 0;
      treatGiven = 0; treatNeed = treatNeedFor(st.hearts || 0);
      st.treatNeed = treatNeed; // persist so a mid-round exit resumes the same ask
      saveUniStates();
      newRound(false);
      return;
    }
    done = { wash: !!d.wash, rinse: !!d.rinse, brush: !!d.brush, treat: !!d.treat };
    treatGiven = st.treatGiven || 0;
    treatNeed = st.treatNeed || treatNeedFor(st.hearts || 0);
    populateTangles();
    root.querySelectorAll(".us-tangle").forEach((t, i) =>
      t.classList.toggle("gone", i < (st.tanglesGone || 0)));
    if (mudCtx) mudCtx.clearRect(0, 0, CSZ, CSZ);
    if (foamCtx) foamCtx.clearRect(0, 0, CSZ, CSZ);
    if (!done.wash) {
      drawMudLayer();
      mudAmount = measureAlpha(mudCtx);
      maxMud = Math.max(1, mudAmount);
    } else if (!done.rinse) {
      // Recreate foam so the rinse still has a job to do.
      for (let i = 0; i < 9; i++) {
        foamBubblesAt(CSZ * (0.25 + Math.random() * 0.5), CSZ * (0.18 + Math.random() * 0.55));
      }
      foamAmount = measureAlpha(foamCtx);
      maxFoam = Math.max(1, foamAmount);
    }
    updateHud();
  }

  function runParade() {
    if (!alive) return;
    // The child may have entered a stall within the 600 ms window — wait for the hub instead of losing the parade.
    if (view !== "stable") { later(runParade, 600); return; }
    const ov = document.createElement("div");
    ov.className = "us-parade-ov";
    ov.innerHTML = UNICORNS.map(u =>
      `<img class="us-parade-uni" style="filter:${u.sprite ? "saturate(1.05)" : `hue-rotate(${u.hue}) saturate(1.15)`} drop-shadow(0 8px 10px rgba(31,58,95,.25))" src="images/unicorn-stable/${u.sprite || "unicorn.webp"}" alt="">`).join("") +
      `<div class="us-parade-txt">${imgTag(ICONS.rainbow.src, ICONS.rainbow.fb)}<span>Hurra!</span>${imgTag(ICONS.rainbow.src, ICONS.rainbow.fb)}</div>`;
    bindImgFallback(ov);
    root.appendChild(ov);
    Game.sfx.fanfare();
    Game.burstAt(ov, ["🌈", "✨", "💖", "⭐", "🎉"]);
    Game.say("Hurra! Hele stalden er glad i dag! I er dejlige!", null, "unicorn-parade");
    later(() => {
      ov.remove();
      caredSet.clear();
      paradeShown = false;
    }, 4200);
  }

  /* ---------- Web Audio SFX ---------- */
  function playBubblePop(pitch) {
    try {
      const a = Game.audio(), t = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      const f = pitch || (560 + Math.random() * 420);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.65, t + 0.08);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.12);
    } catch (e) {}
  }

  function playWaterDrop() {
    try {
      const a = Game.audio(), t = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      const f = 900 + Math.random() * 500;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.07);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.09);
    } catch (e) {}
  }

  function playHarpNote() {
    const f = HARP_NOTES[harpIdx % HARP_NOTES.length];
    harpIdx++;
    Game.tone([f, f * 1.25], 0.08, "triangle");
  }

  function playHarpGliss() { Game.tone(HARP_NOTES.slice(0, 6), 0.055, "triangle"); }
  function playMagicChime() { Game.tone([880, 1174.66, 1318.51, 1760], 0.09, "sine"); }
  function playFlyWhoosh() { Game.tone([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.075, "sine"); }

  function playMunch() {
    Game.tone([230, 150], 0.065, "triangle");
    later(() => Game.tone([210, 135], 0.065, "triangle"), 170);
    later(() => Game.tone([250, 170], 0.06, "triangle"), 330);
  }

  function playRainbowFanfare() {
    Game.tone([523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51], 0.12, "triangle");
    later(() => Game.sfx.fanfare(), 950);
  }

  /* ---------- Particles, Poppable Bubbles & Water Droplets ---------- */
  function floaters(x, y, iconKeys, n) {
    const stage = q(".us-stage");
    if (!stage || !alive) return;
    const list = Array.isArray(iconKeys) ? iconKeys : [iconKeys];
    const s = stage.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const d = document.createElement("div");
      d.className = "us-particle";
      setIcon(d, ICONS[list[i % list.length]]);
      d.style.left = (x - s.left) + "px";
      d.style.top = (y - s.top) + "px";
      d.style.setProperty("--dx", ((Math.random() - 0.5) * 120).toFixed(0) + "px");
      d.style.setProperty("--dy", (-55 - Math.random() * 85).toFixed(0) + "px");
      d.style.animationDelay = (i * 0.04).toFixed(2) + "s";
      stage.appendChild(d);
      later(() => d.remove(), 1400);
    }
  }

  function floatersAtEl(el, chars, n) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    floaters(r.left + r.width / 2, r.top + r.height / 2, chars, n);
  }

  function spawnBubble(x, y) {
    const stage = q(".us-stage");
    if (!stage || !alive) return;
    const s = stage.getBoundingClientRect();
    const b = document.createElement("div");
    b.className = "us-bubble";
    const size = 28 + Math.random() * 28;
    b.style.width = size + "px";
    b.style.height = size + "px";
    b.style.left = (x - s.left - size / 2) + "px";
    b.style.top = (y - s.top - size / 2) + "px";
    b.style.setProperty("--bx", ((Math.random() - 0.5) * 90).toFixed(0) + "px");
    b.addEventListener("pointerdown", ev => {
      ev.stopPropagation();
      if (!alive) return;
      playBubblePop(720 + Math.random() * 350);
      floatersAtEl(b, ["sparkles", "bubbles"], 3);
      b.remove();
    });
    stage.appendChild(b);
    later(() => b.remove(), 4700);
  }

  function spawnDrops(x, y) {
    const stage = q(".us-stage");
    if (!stage || !alive) return;
    const s = stage.getBoundingClientRect();
    for (let i = 0; i < 3; i++) {
      const d = document.createElement("div");
      d.className = "us-drop";
      d.style.left = (x - s.left - 18 + (Math.random() - 0.5) * 26) + "px";
      d.style.top = (y - s.top + 8 + Math.random() * 14) + "px";
      d.style.setProperty("--dx", (-10 - Math.random() * 24).toFixed(0) + "px");
      stage.appendChild(d);
      later(() => d.remove(), 600);
    }
  }

  /* ---------- Masked Canvas Layers (Watercolor Puddle Splashes & Fluffy Soap Foam) ---------- */
  const CSZ = 256;

  function drawMudLayer() {
    if (!mudCtx || !unicornImg || !unicornImg.complete) return;
    const tmp = document.createElement("canvas");
    tmp.width = CSZ; tmp.height = CSZ;
    const tctx = tmp.getContext("2d");
    const splashes = [
      [88, 224, 24, 14, "rgba(154,122,88,.68)"],
      [118, 232, 26, 15, "rgba(142,110,76,.72)"],
      [164, 218, 24, 14, "rgba(154,122,88,.65)"],
      [104, 178, 30, 18, "rgba(166,136,100,.52)"],
      [148, 172, 28, 16, "rgba(158,128,94,.50)"],
      [130, 196, 22, 14, "rgba(130,152,92,.44)"],
      [92, 198, 18, 12, "rgba(130,152,92,.42)"]
    ];
    splashes.forEach(([cx, cy, rx, ry, col]) => {
      const grad = tctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0, col);
      grad.addColorStop(0.7, col);
      grad.addColorStop(1, "rgba(154,122,88,0)");
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.ellipse(cx, cy, rx, ry, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2);
      tctx.fill();
      for (let k = 0; k < 4; k++) {
        tctx.fillStyle = col;
        tctx.beginPath();
        tctx.arc(cx + (Math.random() - 0.5) * rx * 1.9, cy + (Math.random() - 0.5) * ry * 1.9, 2 + Math.random() * 2.5, 0, Math.PI * 2);
        tctx.fill();
      }
    });
    mudCtx.clearRect(0, 0, CSZ, CSZ);
    mudCtx.globalCompositeOperation = "source-over";
    mudCtx.drawImage(unicornImg, 0, 0, CSZ, CSZ);
    mudCtx.globalCompositeOperation = "source-in";
    mudCtx.drawImage(tmp, 0, 0);
    mudCtx.globalCompositeOperation = "source-over";
    mudAmount = measureAlpha(mudCtx);
    maxMud = Math.max(1, mudAmount);
  }

  /* Paint a cluster of foam bubbles clipped to the unicorn silhouette. */
  function foamBubblesAt(cx, cy) {
    if (!foamCtx || !unicornImg) return;
    const tmp = document.createElement("canvas");
    tmp.width = CSZ; tmp.height = CSZ;
    const tctx = tmp.getContext("2d");
    for (let i = 0; i < 4; i++) {
      const bx = cx + (Math.random() - 0.5) * 32;
      const by = cy + (Math.random() - 0.5) * 32;
      const br = 7 + Math.random() * 10;
      const tints = ["rgba(255,255,255,.88)", "rgba(255,235,250,.85)", "rgba(232,250,255,.85)"];
      tctx.fillStyle = tints[i % tints.length];
      tctx.beginPath(); tctx.arc(bx, by, br, 0, Math.PI * 2); tctx.fill();
      tctx.strokeStyle = "rgba(210,190,240,.5)"; tctx.lineWidth = 1; tctx.stroke();
    }
    tctx.globalCompositeOperation = "destination-in";
    tctx.drawImage(unicornImg, 0, 0, CSZ, CSZ);
    foamCtx.drawImage(tmp, 0, 0);
  }

  function clearFoamLayer() {
    if (!foamCtx) return;
    foamCtx.clearRect(0, 0, CSZ, CSZ);
    foamAmount = 0;
    maxFoam = 0;
  }

  function measureAlpha(ctx) {
    const data = ctx.getImageData(0, 0, CSZ, CSZ).data;
    let total = 0;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 35) total++;
    }
    return total;
  }

  function clientToUnicornCanvas(clientX, clientY) {
    const wrap = q(".us-unicorn-anchor");
    if (!wrap) return null;
    const r = wrap.getBoundingClientRect();
    const cx = ((clientX - r.left) / r.width) * CSZ;
    const cy = ((clientY - r.top) / r.height) * CSZ;
    if (cx < -24 || cx > CSZ + 24 || cy < -24 || cy > CSZ + 24) return null;
    return [cx, cy];
  }

  function scrubWithSponge(clientX, clientY) {
    const pt = clientToUnicornCanvas(clientX, clientY);
    if (!pt || !mudCtx || !foamCtx || !unicornImg) return;
    const [cx, cy] = pt;

    mudCtx.save();
    mudCtx.globalCompositeOperation = "destination-out";
    const eg = mudCtx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    eg.addColorStop(0, "rgba(0,0,0,1)");
    eg.addColorStop(1, "rgba(0,0,0,0)");
    mudCtx.fillStyle = eg;
    mudCtx.beginPath();
    mudCtx.arc(cx, cy, 34, 0, Math.PI * 2);
    mudCtx.fill();
    mudCtx.restore();

    const tmp = document.createElement("canvas");
    tmp.width = CSZ; tmp.height = CSZ;
    const tctx = tmp.getContext("2d");
    for (let i = 0; i < 4; i++) {
      const bx = cx + (Math.random() - 0.5) * 32;
      const by = cy + (Math.random() - 0.5) * 32;
      const br = 7 + Math.random() * 10;
      const tints = ["rgba(255,255,255,.88)", "rgba(255,235,250,.85)", "rgba(232,250,255,.85)"];
      tctx.fillStyle = tints[i % tints.length];
      tctx.beginPath();
      tctx.arc(bx, by, br, 0, Math.PI * 2);
      tctx.fill();
      tctx.strokeStyle = "rgba(210,190,240,.5)";
      tctx.lineWidth = 1;
      tctx.stroke();
    }
    tctx.globalCompositeOperation = "destination-in";
    tctx.drawImage(unicornImg, 0, 0, CSZ, CSZ);
    foamCtx.drawImage(tmp, 0, 0);

    const now = Date.now();
    if (now - lastSfxAt > 170) { lastSfxAt = now; playBubblePop(); }
    if (now - lastBubbleAt > 240) { lastBubbleAt = now; spawnBubble(clientX, clientY); }

    mudAmount = measureAlpha(mudCtx);
    foamAmount = measureAlpha(foamCtx);
    maxFoam = Math.max(maxFoam, foamAmount);

    if (!done.wash && mudAmount < maxMud * 0.28) {
      mudCtx.clearRect(0, 0, CSZ, CSZ);
      mudAmount = 0;
      done.wash = true;
      persistDone();
      updateHud();
      Game.say("Sikke meget fint skum! Nu kan vi skylle med vandkanden!", null, "unicorn-wash-done");
      checkRound();
    }
  }

  function rinseWithWateringCan(clientX, clientY) {
    const now = Date.now();
    if (now - lastDropAt > 90) { lastDropAt = now; spawnDrops(clientX, clientY); }
    if (now - lastSfxAt > 130) { lastSfxAt = now; playWaterDrop(); }

    const pt = clientToUnicornCanvas(clientX, clientY);
    if (!pt || !foamCtx) return;
    const [cx, cy] = pt;

    if (mudCtx && mudAmount > 0) {
      mudCtx.save();
      mudCtx.globalCompositeOperation = "destination-out";
      mudCtx.beginPath();
      mudCtx.arc(cx, cy + 12, 26, 0, Math.PI * 2);
      mudCtx.fill();
      mudCtx.restore();
      mudAmount = measureAlpha(mudCtx);
      if (!done.wash && mudAmount < maxMud * 0.28) {
        mudCtx.clearRect(0, 0, CSZ, CSZ);
        mudAmount = 0;
        done.wash = true;
        persistDone();
      }
    }

    foamCtx.save();
    foamCtx.globalCompositeOperation = "destination-out";
    const rg = foamCtx.createRadialGradient(cx, cy + 16, 8, cx, cy + 16, 46);
    rg.addColorStop(0, "rgba(0,0,0,1)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    foamCtx.fillStyle = rg;
    foamCtx.beginPath();
    foamCtx.arc(cx, cy + 16, 46, 0, Math.PI * 2);
    foamCtx.fill();
    foamCtx.restore();

    foamAmount = measureAlpha(foamCtx);
    if (!done.rinse && done.wash && foamAmount < Math.max(18, maxFoam * 0.22)) {
      foamCtx.clearRect(0, 0, CSZ, CSZ);
      foamAmount = 0;
      done.rinse = true;
      persistDone();
      triggerShine();
      playMagicChime();
      floatersAtEl(q(".us-unicorn"), ["sparkles", "droplet", "glowingStar"], 7);
      updateHud();
      Game.say("Så er du helt ren og skinner!", null, "unicorn-rinse-done");
      checkRound();
    }
  }

  function triggerShine() {
    const s = q(".us-shine");
    if (!s) return;
    s.classList.remove("go");
    void s.offsetWidth;
    s.classList.add("go");
  }

  /* ---------- Brushing Mane (works by tapping OR dragging anywhere over the unicorn!) ---------- */
  function brushAt(clientX, clientY, isTap) {
    const now = Date.now();
    let hitAny = false;
    const rem = [...root.querySelectorAll(".us-tangle:not(.gone)")];
    rem.forEach(el => {
      const r = el.getBoundingClientRect();
      if (Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2)) < Math.max(76, r.width * 1.45)) {
        brushTangle(el);
        hitAny = true;
      }
    });
    // Forgiving tap: if child taps the unicorn with Brush selected, sweep the nearest tangle!
    if (isTap && !hitAny && rem.length > 0 && clientToUnicornCanvas(clientX, clientY)) {
      let best = rem[0], bestD = Infinity;
      rem.forEach(el => {
        const r = el.getBoundingClientRect();
        const d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
        if (d < bestD) { bestD = d; best = el; }
      });
      brushTangle(best);
      hitAny = true;
    }
    if (clientToUnicornCanvas(clientX, clientY) && (isTap || now - lastSfxAt > 150)) {
      lastSfxAt = now;
      playHarpNote();
      addMagicSpark(clientX, clientY, "#ffcf33", 5);
      floaters(clientX, clientY, ["sparkles", "star"], isTap ? 4 : 2);
      if (isTap && done.brush) triggerShine();
    }
  }

  function brushTangle(el) {
    if (!alive || el.classList.contains("gone")) return;
    el.classList.add("gone");
    const st = uniStates[curUni];
    st.tanglesGone = (st.tanglesGone || 0) + 1;
    saveUniStates();
    playHarpNote();
    floatersAtEl(el, ["sparkles", "star", "dizzy"], 6);
    if (root.querySelector(".us-tangle:not(.gone)")) {
      if (!Game.isTalking()) Game.say("Sikke en blød manke!", null, "unicorn-brush-1");
    } else {
      done.brush = true;
      persistDone();
      playHarpGliss();
      triggerShine();
      updateHud();
      Game.say("Wow, hvor manken glitrer!", null, "unicorn-brush-done");
      checkRound();
    }
  }

  /* ---------- Magic Wand: Glowing Rainbow Stardust Ribbon + Unicorn Color Magic ---------- */
  function addMagicSpark(x, y, color, count) {
    const colors = ["#ff5eb8", "#a86bff", "#34e8b4", "#ffc824", "#4bc6ff"];
    const n = count || 4;
    for (let i = 0; i < n; i++) {
      magicSparks.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -0.8 - Math.random() * 1.6,
        r: 5 + Math.random() * 6,
        life: 1,
        color: color || colors[(Math.random() * colors.length) | 0]
      });
    }
  }

  function addRibbonPoint(x, y) {
    const hue = (Date.now() * 0.25) % 360;
    magicRibbon.push({ x, y, hue, life: 1 });
    if (magicRibbon.length > 48) magicRibbon.shift();
  }

  function renderMagicLoop() {
    if (!alive) return;
    if (magicCtx && magicCanvas) {
      magicCtx.clearRect(0, 0, magicCanvas.width, magicCanvas.height);

      // Glowing rainbow ribbon trail
      if (magicRibbon.length > 1) {
        magicCtx.save();
        magicCtx.lineCap = "round";
        magicCtx.lineJoin = "round";
        for (let i = 1; i < magicRibbon.length; i++) {
          const p0 = magicRibbon[i - 1], p1 = magicRibbon[i];
          if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 90) continue;
          magicCtx.strokeStyle = `hsla(${p1.hue}, 95%, 65%, ${p1.life * 0.85})`;
          magicCtx.lineWidth = 14 * p1.life;
          magicCtx.beginPath();
          magicCtx.moveTo(p0.x, p0.y);
          magicCtx.lineTo(p1.x, p1.y);
          magicCtx.stroke();

          magicCtx.strokeStyle = `rgba(255, 255, 255, ${p1.life * 0.9})`;
          magicCtx.lineWidth = 5 * p1.life;
          magicCtx.beginPath();
          magicCtx.moveTo(p0.x, p0.y);
          magicCtx.lineTo(p1.x, p1.y);
          magicCtx.stroke();
        }
        magicCtx.restore();
      }
      for (let i = magicRibbon.length - 1; i >= 0; i--) {
        magicRibbon[i].life -= 0.032;
        if (magicRibbon[i].life <= 0) magicRibbon.splice(i, 1);
      }

      // Flight sparkles when flying!
      if (flying && Math.random() < 0.45) {
        const ar = q(".us-unicorn-anchor").getBoundingClientRect();
        addMagicSpark(ar.left + ar.width * 0.62, ar.top + ar.height * 0.56, null, 2);
      }

      // Vivid twinkling 4-point stars
      for (let i = magicSparks.length - 1; i >= 0; i--) {
        const p = magicSparks[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.024;
        if (p.life <= 0) { magicSparks.splice(i, 1); continue; }
        magicCtx.save();
        magicCtx.globalAlpha = p.life;
        magicCtx.shadowColor = p.color;
        magicCtx.shadowBlur = 10;
        magicCtx.fillStyle = p.color;
        magicCtx.translate(p.x, p.y);
        const r = p.r * (0.4 + 0.6 * p.life);
        magicCtx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? r * 1.7 : r * 0.55;
          const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (k === 0) magicCtx.moveTo(px, py); else magicCtx.lineTo(px, py);
        }
        magicCtx.closePath();
        magicCtx.fill();
        magicCtx.fillStyle = "#ffffff";
        magicCtx.beginPath();
        magicCtx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
        magicCtx.fill();
        magicCtx.restore();
      }
    }
    rafId = requestAnimationFrame(renderMagicLoop);
  }

  function castMagic() {
    if (!alive || celebrating) return;
    auraStep = (auraStep + 1) % AURAS.length;
    const theme = AURAS[auraStep];
    q(".us-aura").className = "us-aura on a-" + theme;
    q(".us-unicorn").className = "us-unicorn m-" + theme;
    triggerShine();
    playMagicChime();
    const ur = q(".us-unicorn").getBoundingClientRect();
    addMagicSpark(ur.left + ur.width * 0.5, ur.top + ur.height * 0.45, null, 14);
    Game.burstAt(q(".us-unicorn"), ["✨", "🌟", "💫", "⭐", "🦄"]);
    Game.say("Tryllestøv! Sikke en flot magi!", null, "unicorn-magic");
  }

  /* ---------- Flying with Fairy Wings! ---------- */
  function flyToSky(targetX, targetY) {
    if (!alive || !hasWings) return;
    const anchor = q(".us-unicorn-anchor");
    const rootRect = root.getBoundingClientRect();
    const baseLeft = rootRect.width * (window.innerWidth <= 640 ? 0.45 : 0.46);
    const baseBottom = Math.max(110, Math.min(220, rootRect.height * 0.22));
    const baseCenterY = rootRect.height - baseBottom - anchor.offsetHeight / 2;

    const dx = targetX != null
      ? Math.max(-rootRect.width * 0.34, Math.min(rootRect.width * 0.34, targetX - baseLeft))
      : (Math.random() > 0.5 ? 1 : -1) * rootRect.width * 0.16;
    const dy = targetY != null
      ? Math.max(-rootRect.height * 0.42, Math.min(-rootRect.height * 0.14, targetY - baseCenterY))
      : -rootRect.height * 0.28;

    flying = true;
    anchor.classList.add("flying");
    anchor.style.setProperty("--fly-x", dx.toFixed(0) + "px");
    anchor.style.setProperty("--fly-y", dy.toFixed(0) + "px");
    anchor.style.setProperty("--shadow-s", "0.52");
    playFlyWhoosh();
    floatersAtEl(q(".us-unicorn"), ["butterfly", "sparkles", "glowingStar"], 6);
    if (!Game.isTalking()) Game.say("Wiii! Se, jeg flyver op i himlen!", null, "unicorn-fly");

    // Auto-land gently after a soaring loop if no new sky tap happens
    const landToken = Date.now();
    anchor.dataset.flyToken = String(landToken);
    later(() => {
      if (!alive || anchor.dataset.flyToken !== String(landToken)) return;
      landFromFlight();
    }, 2600);
  }

  function landFromFlight() {
    const anchor = q(".us-unicorn-anchor");
    if (!anchor) return;
    flying = false;
    anchor.classList.remove("flying");
    anchor.style.setProperty("--fly-x", "0px");
    anchor.style.setProperty("--fly-y", "0px");
    anchor.style.setProperty("--shadow-s", "1");
  }

  /* ---------- Dress-up Accessories ---------- */
  function toggleAccessory(kind) {
    if (!alive) return;
    playMagicChime();
    if (kind === "tiara") {
      hasTiara = !hasTiara;
      q(".us-tiara").classList.toggle("on", hasTiara);
      floatersAtEl(q(".us-tiara"), ["sparkles", "sparklingHeart", "crown"], 5);
      Game.say(hasTiara ? "En ægte prinsessekrone! Hvor er du fin!" : "Krone af igen!",
        null, hasTiara ? "unicorn-tiara" : "unicorn-tiara-off");
    } else if (kind === "garland") {
      hasGarland = !hasGarland;
      q(".us-garland").classList.toggle("on", hasGarland);
      floatersAtEl(q(".us-garland"), ["cherryBlossom", "blossom", "sparkles"], 5);
      Game.say(hasGarland ? "En fin blomsterkrans!" : "Blomsterkrans af igen!",
        null, hasGarland ? "unicorn-garland" : "unicorn-garland-off");
    } else if (kind === "wings") {
      hasWings = !hasWings;
      q(".us-wings").classList.toggle("on", hasWings);
      if (!hasWings && flying) landFromFlight();
      floatersAtEl(q(".us-unicorn"), ["butterfly", "sparkles", "dizzy"], 6);
      Game.say(hasWings ? "Wow! Nu har du fe-vinger og kan flyve!" : "Vingerne tager en pause!",
        null, hasWings ? "unicorn-wings" : "unicorn-wings-off");
      if (hasWings) later(() => flyToSky(null, null), 350);
    }
    updateDockStates();
    updateHud();
  }

  /* ---------- Feeding Treats (Drag to mouth OR Tap!) ---------- */
  function feedTreat(kind, fromEl) {
    if (!alive || celebrating) return;
    const anchor = q(".us-unicorn-anchor");
    const ar = anchor.getBoundingClientRect();
    const mouthX = ar.left + ar.width * 0.24;
    const mouthY = ar.top + ar.height * 0.46;

    if (fromEl) {
      const fr = fromEl.getBoundingClientRect();
      const fly = document.createElement("div");
      fly.className = "us-fly-treat";
      fly.style.left = (fr.left + fr.width / 2) + "px";
      fly.style.top = (fr.top + fr.height / 2) + "px";
      fly.innerHTML = `<img src="images/unicorn-stable/${kind}.webp" alt="">`;
      root.appendChild(fly);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        fly.style.left = mouthX + "px";
        fly.style.top = mouthY + "px";
        fly.style.transform = "translate(-50%,-50%) scale(.45)";
        fly.style.opacity = "0";
      }));
      later(() => { fly.remove(); completeFeed(kind, mouthX, mouthY); }, 480);
    } else {
      completeFeed(kind, mouthX, mouthY);
    }
  }

  function completeFeed(kind, mouthX, mouthY) {
    // The tap path feeds via a 480 ms timer; the child may have left to the stable already.
    if (!alive || view !== "care") return;
    const u = curUnicorn();
    const st = uniStates[curUni];
    playMunch();

    if (kind !== u.favorite) {
      // Wrong treat: gentle guidance, never a penalty.
      Game.sfx.wrong();
      floaters(mouthX, mouthY, ["thoughtBalloon", "question"], 2);
      Game.say(`Hovsa! ${u.name} vil helst have ${TREAT_INFO[u.favorite].one}!`, null, "unicorn-wrong-treat");
      return;
    }

    const anchor = q(".us-unicorn-anchor");
    anchor.classList.remove("yum"); void anchor.offsetWidth; anchor.classList.add("yum");
    later(() => anchor.classList.remove("yum"), 600);
    floaters(mouthX, mouthY, ["sparklingHeart", "twoHearts", "sparkles"], 6);

    treatGiven++;
    st.treatGiven = treatGiven;
    st.treatNeed = treatNeed;
    saveUniStates();

    if (treatGiven < treatNeed) {
      // Counting practice: name every treat as it disappears.
      Game.say(NUM_WORDS[treatGiven] + "!", null, "num-" + treatGiven);
      updateHud();
      return;
    }

    done.treat = true;
    st.done.treat = true;
    saveUniStates();
    updateHud();
    const lines = {
      apple: ["Mums! Et sprødt rødt æble!", "unicorn-apple"],
      carrot: ["Nam-nam! En sød gulerod!", "unicorn-carrot"],
      cupcake: ["Uhm! En lækker kage med stjerne på!", "unicorn-cupcake"]
    };
    const [txt, key] = lines[kind] || lines.apple;
    Game.say(txt, null, key);
    checkRound();
  }

  function happyBounce() {
    if (!alive || celebrating) return;
    const anchor = q(".us-unicorn-anchor");
    anchor.classList.remove("bounce"); void anchor.offsetWidth; anchor.classList.add("bounce");
    later(() => anchor.classList.remove("bounce"), 720);
    playHarpGliss();
    floatersAtEl(q(".us-unicorn"), ["sparklingHeart", "twoHearts", "sparkles"], 6);
    Game.say("Ih, hvor er enhjørningen glad!", null, "unicorn-happy");
  }

  /* ---------- Thought Bubble & HUD ---------- */
  function currentWish() {
    if (!done.wash) return { img: "sponge.webp", tool: "sponge", key: "unicorn-need-wash", text: "Hovsa! Den har leget i vandpytter. Brug svampen og lav sæbebobler!" };
    if (!done.rinse) return { img: "watering-can.webp", tool: "rinse", key: "unicorn-need-rinse", text: "Sikke meget skum! Skyl sæben af med vandkanden!" };
    if (!done.brush) return { img: "brush.webp", tool: "brush", key: "unicorn-need-brush", text: "Der sidder hø og blade i manken. Børst den blød!" };
    if (!done.treat) {
      const u = curUnicorn();
      const t = TREAT_INFO[u.favorite];
      const left = Math.max(1, treatNeed - treatGiven);
      const text = treatGiven === 0
        ? `${u.name} er sulten! Giv den ${left === 1 ? t.one : NUM_WORDS[left] + " " + t.plural}!`
        : `${NUM_WORDS[left]} mere, tak!`;
      return { img: u.favorite + ".webp", tool: null, key: "unicorn-need-treat", text, pips: left };
    }
    return null;
  }

  function updateHud() {
    const states = [
      ["sponge.webp", done.wash],
      ["watering-can.webp", done.rinse],
      ["brush.webp", done.brush],
      ["cupcake.webp", done.treat]
    ];
    q(".us-stars").innerHTML = states.map(([img, on]) =>
      `<span class="us-star${on ? " on" : ""}"><img src="images/unicorn-stable/${img}" alt=""></span>`).join("");
    const hearts = curUni ? (uniStates[curUni].hearts || 0) : 0;
    q(".us-count-n").textContent = hearts;

    const thought = q(".us-thought");
    const wish = currentWish();
    if (wish && !celebrating && !flying) {
      thought.classList.remove("hide");
      thought.innerHTML = `<img src="images/unicorn-stable/${wish.img}" alt="">` +
        (wish.pips > 1 ? `<span class="us-pips">${"<i></i>".repeat(wish.pips)}</span>` : "");
    } else {
      thought.classList.add("hide");
    }

    q(".us-fly-btn").classList.toggle("on", hasWings && !celebrating);
    q(".us-parade-btn").classList.toggle("on", !celebrating && (hearts > 0 || (done.wash && done.rinse && done.brush && done.treat)));
  }

  function updateDockStates() {
    root.querySelectorAll(".us-tool").forEach(b => {
      const id = b.dataset.tool;
      b.classList.toggle("sel", id === tool);
      const eq = (id === "tiara" && hasTiara) || (id === "garland" && hasGarland) || (id === "wings" && hasWings);
      b.classList.toggle("equipped", eq);
    });
  }

  function selectTool(t) {
    tool = t;
    updateDockStates();
  }

  /* ---------- Round & Celebration ---------- */
  function checkRound() {
    if (!alive || celebrating) return;
    if (done.wash && done.rinse && done.brush && done.treat) {
      later(() => celebrate(true), 650);
    }
  }

  function celebrate(autoReset) {
    if (!alive || celebrating) return;
    if (flying) landFromFlight();
    celebrating = true;
    const st = uniStates[curUni];
    st.hearts = (st.hearts || 0) + 1;
    st.done = { wash: true, rinse: true, brush: true, treat: true };
    st.tanglesGone = 4;
    st.treatGiven = 0; st.treatNeed = 0;
    saveUniStates();
    caredSet.add(curUni);
    updateHud();
    q(".us-rainbow-svg").classList.add("on");
    q(".us-unicorn-anchor").classList.add("prance");
    playRainbowFanfare();
    Game.burstAt(q(".us-unicorn"), ["🌈", "✨", "💖", "⭐", "🦄"]);
    later(() => Game.burstAt(q(".us-unicorn"), ["🎉", "💖", "✨"]), 750);
    later(() => Game.burstAt(q(".us-unicorn"), ["🌈", "⭐", "🦋"]), 1500);
    Game.say("Hurra! Du er verdens bedste enhjørningeven!", null, "unicorn-celebrate");
    later(() => {
      if (!alive) return;
      const rainbow = q(".us-rainbow-svg");
      const anchor = q(".us-unicorn-anchor");
      if (rainbow) rainbow.classList.remove("on");
      if (anchor) anchor.classList.remove("prance");
      celebrating = false;
      leaveCare();
    }, 3800);
  }

  function populateTangles() {
    const layer = q(".us-tangles");
    layer.innerHTML = "";
    TANGLE_SLOTS.forEach(([fx, fy], idx) => {
      const d = document.createElement("div");
      d.className = "us-tangle";
      const jx = (Math.random() - 0.5) * 0.04;
      const jy = (Math.random() - 0.5) * 0.04;
      d.style.left = ((fx + jx) * 100).toFixed(1) + "%";
      d.style.top = ((fy + jy) * 100).toFixed(1) + "%";
      d.style.setProperty("--rot", ((Math.random() * 50 - 25) | 0) + "deg");
      d.style.setProperty("--flyx", ((Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 45)).toFixed(0) + "px");
      d.innerHTML = TANGLE_SVGS[idx % TANGLE_SVGS.length];
      d.setAttribute("role", "button");
      d.setAttribute("aria-label", "Hø i manken");
      layer.appendChild(d);
    });
  }

  function newRound(again) {
    if (!alive) return;
    done = { wash: false, rinse: false, brush: false, treat: false };
    clearFoamLayer();
    drawMudLayer();
    populateTangles();
    updateHud();
    if (again) later(() => Game.say("Kom så, skal vi lege lidt mere?", null, "unicorn-again"), 600);
  }

  /* ---------- Ghost Cursor ---------- */
  function showGhost(imgFile, x, y, mode) {
    const g = q(".us-ghost");
    if (!g) return;
    g.querySelector("img").src = "images/unicorn-stable/" + imgFile;
    g.style.left = x + "px";
    g.style.top = y + "px";
    g.classList.add("on");
    g.classList.toggle("tilt", mode === "tilt");
    g.classList.toggle("wiggle", mode === "wiggle");
  }
  function hideGhost() {
    const g = q(".us-ghost");
    if (g) g.classList.remove("on", "tilt", "wiggle");
  }

  function addWinListener(type, fn) {
    window.addEventListener(type, fn);
    winListeners.push([type, fn]);
  }

  function resizeMagicCanvas() {
    if (!magicCanvas || !root) return;
    const r = root.getBoundingClientRect();
    magicCanvas.width = Math.max(1, r.width);
    magicCanvas.height = Math.max(1, r.height);
  }

  Game.register({
    id: "unicorn-stable", name: "Enhjørning", icon: "🦄", color: "#f5d0fe",
    start(r) {
      preloadUrls(Object.values(ICONS).map(icon => icon.src));
      Game.preload([
        "unicorn-hi", "unicorn-need-wash", "unicorn-need-rinse", "unicorn-need-brush", "unicorn-need-treat",
        "unicorn-wash-1", "unicorn-wash-done", "unicorn-rinse-done", "unicorn-brush-1", "unicorn-brush-done",
        "unicorn-magic", "unicorn-tiara", "unicorn-tiara-off", "unicorn-garland", "unicorn-garland-off",
        "unicorn-wings", "unicorn-wings-off", "unicorn-fly", "unicorn-apple", "unicorn-carrot", "unicorn-cupcake",
        "unicorn-happy", "unicorn-celebrate", "unicorn-again",
        "unicorn-stable-welcome", "unicorn-hi-sol", "unicorn-hi-maane", "unicorn-hi-blomst",
        "unicorn-wrong-treat", "unicorn-parade", "unicorn-back-stable", "unicorn-vet-bandage"
      ]);
      alive = true; timers = []; winListeners = []; magicSparks = []; magicRibbon = [];
      tool = "sponge"; dragging = false; dragTreat = null; celebrating = false; flying = false;
      hasTiara = false; hasGarland = false; hasWings = false; auraStep = -1;
      mudAmount = 0; foamAmount = 0; maxMud = 1; maxFoam = 1; harpIdx = 0;
      lastSfxAt = 0; lastDropAt = 0; lastBubbleAt = 0;
      done = { wash: false, rinse: false, brush: false, treat: false };
      root = r;
      view = "stable"; curUni = null;
      uniStates = loadUniStates();
      caredSet = new Set(); paradeShown = false; welcomed = false; vetGreeted = false;
      treatGiven = 0; treatNeed = 1;
      renderStable();
      // Small debug hook for automated play-testing (harmless in production).
      window.__us = () => ({
        view, curUni, done: Object.assign({}, done),
        treatGiven, treatNeed,
        hearts: curUni && uniStates[curUni] ? uniStates[curUni].hearts : 0,
        cared: Array.from(caredSet), paradeShown
      });
    },

    /* The care view is rebuilt from scratch every time a unicorn is visited. */
    buildCare() {
      winListeners.forEach(([t, fn]) => window.removeEventListener(t, fn));
      winListeners = [];
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      const uni = curUnicorn();
      const vetBandage = getVetBandage();

      root.innerHTML = `<div class="us">
        <button class="us-back-btn" type="button" aria-label="Tilbage til stalden">${imgTag(ICONS.back.src, ICONS.back.fb)}<span>Stalden</span></button>
        <div class="us-hud">
          <div class="us-stars" aria-hidden="true"></div>
          <div class="us-count" aria-label="Antal hjerter">${imgTag(ICONS.star.src, ICONS.star.fb)}<b class="us-count-n">0</b></div>
        </div>
        <div class="us-stage">
          <svg class="us-rainbow-svg" viewBox="0 0 600 320" aria-hidden="true">
            <path d="M40,300 A260,260 0 0,1 560,300" fill="none" stroke="#ffadad" stroke-width="24" stroke-linecap="round" opacity=".88"/>
            <path d="M64,300 A236,236 0 0,1 536,300" fill="none" stroke="#ffd6a5" stroke-width="24" stroke-linecap="round" opacity=".88"/>
            <path d="M88,300 A212,212 0 0,1 512,300" fill="none" stroke="#fdffb6" stroke-width="24" stroke-linecap="round" opacity=".88"/>
            <path d="M112,300 A188,188 0 0,1 488,300" fill="none" stroke="#caffbf" stroke-width="24" stroke-linecap="round" opacity=".88"/>
            <path d="M136,300 A164,164 0 0,1 464,300" fill="none" stroke="#9bf6ff" stroke-width="24" stroke-linecap="round" opacity=".88"/>
            <path d="M160,300 A140,140 0 0,1 440,300" fill="none" stroke="#bdb2ff" stroke-width="24" stroke-linecap="round" opacity=".88"/>
          </svg>
          <div class="us-unicorn-anchor">
            <div class="us-shadow"></div>
            <div class="us-aura"></div>
            <div class="us-thought" role="button" aria-label="Hvad ønsker enhjørningen sig?">
              <img src="images/unicorn-stable/sponge.webp" alt="">
            </div>
            <div class="us-body">
              <img class="us-wings" src="images/unicorn-stable/wings.webp" alt="" draggable="false">
              <img class="us-unicorn" src="images/unicorn-stable/${uni.sprite || "unicorn.webp"}" alt="" draggable="false">
              <canvas class="us-layer-canvas us-mud-canvas" width="${CSZ}" height="${CSZ}"></canvas>
              <canvas class="us-layer-canvas us-foam-canvas" width="${CSZ}" height="${CSZ}"></canvas>
              <img class="us-tiara" src="images/unicorn-stable/tiara.webp" alt="" draggable="false">
              <img class="us-garland" src="images/unicorn-stable/garland.webp" alt="" draggable="false">
              <div class="us-tangles"></div>
              ${vetBandage ? `<div class="us-vet-badge" style="background:${vetBandage.bg};border-color:${vetBandage.border}" aria-hidden="true">${imgTag(vetBandage.icon.src, vetBandage.icon.fb)}</div>` : ""}
              <div class="us-shine"></div>
            </div>
          </div>
        </div>
        <canvas class="us-magic-canvas"></canvas>
        <div class="us-left-actions">
          <button class="us-action-pill us-fly-btn" type="button" aria-label="Flyv">${imgTag(ICONS.butterfly.src, ICONS.butterfly.fb)}<span>Flyv!</span></button>
          <button class="us-action-pill us-parade-btn" type="button" aria-label="Regnbuefest">${imgTag(ICONS.rainbow.src, ICONS.rainbow.fb)}<span>Regnbuefest!</span></button>
        </div>
        <div class="us-treats"></div>
        <div class="us-dock"></div>
        <div class="us-ghost"><img src="" alt=""></div>
      </div>`;
      bindImgFallback(root);

      mudCanvas = q(".us-mud-canvas"); mudCtx = mudCanvas.getContext("2d");
      foamCanvas = q(".us-foam-canvas"); foamCtx = foamCanvas.getContext("2d");
      magicCanvas = q(".us-magic-canvas"); magicCtx = magicCanvas.getContext("2d");
      unicornImg = q(".us-unicorn");
      unicornImg.style.setProperty("--uni-hue", uni.sprite ? "0deg" : uni.hue);
      resizeMagicCanvas();
      addWinListener("resize", resizeMagicCanvas);

      // Build bottom dock
      const dock = q(".us-dock");
      DOCK_TOOLS.forEach(([id, label, img]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "us-tool";
        b.dataset.tool = id;
        b.setAttribute("aria-label", label);
        b.innerHTML = `<img src="images/unicorn-stable/${img}" alt="" draggable="false"><span>${label}</span>`;
        b.onclick = () => {
          if (!alive) return;
          Game.sfx.click();
          if (id === "sponge" || id === "rinse" || id === "brush") {
            selectTool(id);
          } else if (id === "wand") {
            selectTool("wand");
            castMagic();
          } else {
            toggleAccessory(id);
          }
        };
        dock.appendChild(b);
      });

      // Build meadow treats
      const treatsBox = q(".us-treats");
      TREATS.forEach(([id, label, img]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "us-treat-btn";
        b.dataset.treat = id;
        b.setAttribute("aria-label", label);
        b.innerHTML = `<img src="images/unicorn-stable/${img}" alt="" draggable="false">`;
        b.addEventListener("pointerdown", e => {
          if (!alive || celebrating) return;
          e.stopPropagation();
          dragTreat = { id, img, startX: e.clientX, startY: e.clientY, moved: false, btn: b };
          showGhost(img, e.clientX, e.clientY, "");
        });
        treatsBox.appendChild(b);
      });

      q(".us-thought").addEventListener("pointerdown", e => {
        e.stopPropagation();
        const wish = currentWish();
        if (!wish) return;
        Game.sfx.pop();
        if (wish.tool) selectTool(wish.tool);
        Game.say(wish.text, null, wish.key);
      });

      q(".us-back-btn").onclick = () => {
        if (!alive || celebrating) return;
        Game.sfx.click();
        saveUniStates();
        leaveCare();
      };

      q(".us-fly-btn").onclick = () => {
        if (!alive || celebrating || !hasWings) return;
        Game.sfx.click();
        flyToSky(null, null);
      };

      q(".us-parade-btn").onclick = () => {
        if (!alive || celebrating) return;
        Game.sfx.click();
        celebrate(false);
      };

      // Main interactive pointer handling — works starting ANYWHERE on the canvas!
      const usRoot = q(".us");
      const toolImgMap = { sponge: "sponge.webp", rinse: "watering-can.webp", brush: "brush.webp", wand: "wand.webp" };

      usRoot.addEventListener("pointerdown", e => {
        if (!alive || celebrating) return;
        if (e.target.closest(".us-dock, .us-treats, .us-hud, .us-left-actions, .us-thought, .us-bubble")) return;

        const tangle = e.target.closest(".us-tangle");
        if (tangle) {
          if (tool !== "brush") selectTool("brush");
          brushTangle(tangle);
          dragging = true;
          showGhost("brush.webp", e.clientX, e.clientY, "wiggle");
          return;
        }

        const onUnicorn = !!e.target.closest(".us-unicorn-anchor");

        // If wings are equipped and user taps open sky (upper half, not using wand), fly there!
        if (hasWings && !onUnicorn && tool !== "wand" && e.clientY < window.innerHeight * 0.55) {
          flyToSky(e.clientX, e.clientY);
          return;
        }

        dragging = true;
        if (tool && toolImgMap[tool]) {
          const mode = tool === "rinse" ? "tilt" : tool === "brush" ? "wiggle" : "";
          showGhost(toolImgMap[tool], e.clientX, e.clientY, mode);
        }

        if (tool === "wand") {
          addRibbonPoint(e.clientX, e.clientY);
          addMagicSpark(e.clientX, e.clientY, null, 7);
          if (onUnicorn) castMagic();
          else playMagicChime();
        } else if (tool === "sponge") {
          if (onUnicorn) {
            if (done.wash && done.rinse) happyBounce();
            else scrubWithSponge(e.clientX, e.clientY);
          }
        } else if (tool === "rinse") {
          rinseWithWateringCan(e.clientX, e.clientY);
        } else if (tool === "brush") {
          brushAt(e.clientX, e.clientY, true);
        } else if (onUnicorn) {
          happyBounce();
        }
      });

      addWinListener("pointermove", e => {
        if (!alive) return;
        if (dragTreat) {
          if (Math.hypot(e.clientX - dragTreat.startX, e.clientY - dragTreat.startY) > 12) dragTreat.moved = true;
          showGhost(dragTreat.img, e.clientX, e.clientY, "");
          const pt = clientToUnicornCanvas(e.clientX, e.clientY);
          if (pt && dragTreat.moved) {
            const kind = dragTreat.id;
            dragTreat = null;
            hideGhost();
            const ar = q(".us-unicorn-anchor").getBoundingClientRect();
            completeFeed(kind, ar.left + ar.width * 0.24, ar.top + ar.height * 0.46);
          }
          return;
        }
        if (!dragging || celebrating) return;
        if (tool && toolImgMap[tool]) {
          const mode = tool === "rinse" ? "tilt" : tool === "brush" ? "wiggle" : "";
          showGhost(toolImgMap[tool], e.clientX, e.clientY, mode);
        }
        if (tool === "sponge") scrubWithSponge(e.clientX, e.clientY);
        else if (tool === "rinse") rinseWithWateringCan(e.clientX, e.clientY);
        else if (tool === "brush") brushAt(e.clientX, e.clientY, false);
        else if (tool === "wand") {
          addRibbonPoint(e.clientX, e.clientY);
          addMagicSpark(e.clientX, e.clientY, null, 3);
          if (Date.now() - lastSfxAt > 140) { lastSfxAt = Date.now(); playHarpNote(); }
        }
      });

      const endPointer = () => {
        if (dragTreat) {
          const dt = dragTreat;
          dragTreat = null;
          hideGhost();
          if (!dt.moved) feedTreat(dt.id, dt.btn);
        }
        dragging = false;
        hideGhost();
      };
      addWinListener("pointerup", endPointer);
      addWinListener("pointercancel", endPointer);

      const initRound = () => {
        if (!alive || view !== "care") return;
        syncCareState();
        updateDockStates();
      };
      if (unicornImg.complete && unicornImg.naturalWidth > 0) initRound();
      else unicornImg.addEventListener("load", initRound, { once: true });

      if (!reducedMotion()) rafId = requestAnimationFrame(renderMagicLoop);
      if (vetBandage && !vetGreeted) {
        vetGreeted = true;
        Game.say("Hej! Jeg har stadig mit fine plaster fra dyrlægen!", null, "unicorn-vet-bandage");
      } else {
        Game.say(`Hej, jeg er ${uni.name}! Skal vi lege?`, null, "unicorn-hi-" + uni.id);
      }
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      if (rafId) cancelAnimationFrame(rafId);
      winListeners.forEach(([t, fn]) => window.removeEventListener(t, fn));
      winListeners = [];
      Game.stopTalking();
    }
  });
})();
