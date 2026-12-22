// Game: Bathtub — a playful sensory bath playground with fizzy bath bombs (color mixing),
// fill & drain controls, interactive floating toys (duck, sailboat, whale), and poppable bubbles.
// No quiz, no numbers, no cleaning chores, no lose state.
(function () {
  // Existing color audio files in audio/ (others use browser Danish TTS cleanly without 404s)
  const BOMBS = [
    { k: "red", img: "bomb-red.webp", label: "Rød badebombe", hex: "#ff6b81" },
    { k: "yellow", img: "bomb-yellow.webp", label: "Gul badebombe", hex: "#ffd94a" },
    { k: "blue", img: "bomb-blue.webp", label: "Blå badebombe", hex: "#4db8ff" },
    { k: "rainbow", img: "bomb-rainbow.webp", label: "Regnbue badebombe", hex: "#c792ff" },
  ];

  // Resulting water colors from mixing primary bombs
  const MIXES = {
    "":        { name: "klart vand", top: "#d9f4ff", mid: "#85d5f7", bot: "#3f9fd6", fizz: "#c2ecff" },
    "r":       { name: "rødt",       top: "#ffd1d9", mid: "#ff8598", bot: "#e04863", fizz: "#ff99aa" },
    "y":       { name: "gult",       top: "#fff6be", mid: "#ffe066", bot: "#f0b429", fizz: "#ffe885" },
    "b":       { name: "blåt",       top: "#ccebff", mid: "#5cb8ff", bot: "#247fd6", fizz: "#7ac7ff" },
    "ry":      { name: "orange",     top: "#ffe0bd", mid: "#ffa64d", bot: "#e8711c", fizz: "#ffb86e" },
    "by":      { name: "grønt",      top: "#ccf5d2", mid: "#63d97d", bot: "#28a84c", fizz: "#82e897" },
    "br":      { name: "lilla",      top: "#e6d4ff", mid: "#a87aff", bot: "#6d3fd1", fizz: "#bd99ff" },
    "rainbow": { name: "regnbue",    top: "#ffdfef", mid: "#9de6ff", bot: "#a685ff", fizz: "#ffe394", disco: true },
  };
  const COLOR_AUDIO = {
    r: "bath-water-red",
    y: "bath-water-yellow",
    b: "bath-water-blue",
    ry: "bath-water-orange",
    by: "bath-water-green",
    br: "bath-water-purple",
    rainbow: "bath-water-rainbow",
  };

  Game.css("css-bathtub", `
    .bt{position:relative;height:100%;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;
      padding-top:max(14px,env(safe-area-inset-top,0px));
      padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px));
      /* Bathroom tiles: soft light blue tiles with pale grout and warm top light */
      background-color:#e9f6fb;
      background-image:
        linear-gradient(90deg,rgba(150,200,225,.5) 0 3px,transparent 3px),
        linear-gradient(180deg,rgba(150,200,225,.5) 0 3px,transparent 3px),
        radial-gradient(130% 70% at 50% -10%,#fff 0 35%,rgba(255,255,255,0) 72%),
        linear-gradient(180deg,#eef9ff,#dbedf7);
      background-size:
        clamp(70px,10vh,120px) clamp(70px,10vh,120px),
        clamp(70px,10vh,120px) clamp(70px,10vh,120px),
        100% 100%,100% 100%;
    }

    /* Top shelf holding the 4 fizzy bath bombs */
    .bt-shelf{position:relative;z-index:8;display:flex;justify-content:center;align-items:center;
      gap:clamp(10px,3vw,26px);margin:clamp(6px,1.5vh,18px) auto 0;
      padding:clamp(8px,1.2vh,12px) clamp(14px,3vw,28px) clamp(10px,1.6vh,16px);
      background:rgba(255,255,255,.78);border-radius:999px;
      box-shadow:0 6px 0 rgba(130,175,205,.35),0 10px 22px rgba(31,58,95,.12),inset 0 2px 0 #fff;
      backdrop-filter:blur(4px)}
    .bt-bomb{position:relative;width:clamp(54px,min(10.5vh,17vw),92px);aspect-ratio:1;
      background:none;padding:0;border:0;cursor:pointer;border-radius:50%;
      transition:transform .16s cubic-bezier(.3,1.5,.5,1),filter .2s}
    .bt-bomb:hover{transform:translateY(-4px) scale(1.06)}
    .bt-bomb:active{transform:scale(.88)}
    .bt-bomb img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;
      filter:drop-shadow(0 5px 6px rgba(31,58,95,.18))}
    .bt-bomb.used{filter:drop-shadow(0 0 12px rgba(255,255,255,.95))}
    .bt-bomb.used::after{content:"";position:absolute;inset:-4px;border-radius:50%;
      border:3px solid rgba(255,255,255,.95);box-shadow:0 0 10px rgba(100,190,255,.55);pointer-events:none}

    /* Flying bath bomb clone */
    .bt-fly{position:absolute;width:clamp(46px,8vh,74px);aspect-ratio:1;z-index:12;pointer-events:none;
      transform:translate(-50%,-50%)}
    .bt-fly img{width:100%;height:100%;object-fit:contain}

    /* Main scene */
    .bt-scene{position:relative;flex:1;min-height:0}
    .bt-tub{position:absolute;left:50%;bottom:clamp(10px,3vh,28px);transform:translateX(-50%);
      width:min(96%,calc(48vh * 968 / 440));aspect-ratio:968/440;z-index:2}
    @media (min-aspect-ratio:1/1){.bt-tub{width:min(88%,calc(56vh * 968 / 440))}}

    /* 2-layer illustrated open clawfoot bathtub */
    .bt-tub-back{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;
      filter:drop-shadow(0 14px 24px rgba(31,58,95,.16))}
    .bt-tub-front{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none}

    /* Water region cleanly inside the rim; level changes via transform */
    .bt-water{position:absolute;left:9.5%;right:9.5%;top:18%;bottom:48%;z-index:2;overflow:visible;
      --w-top:#d9f4ff;--w-mid:#85d5f7;--w-bot:#3f9fd6;
      transition:transform .75s cubic-bezier(.35,1.25,.5,1),opacity .5s}
    .bt-water.draining{transform:translateY(42%) scaleY(.35);opacity:.25}
    .bt-water.full{transform:translateY(-8%) scaleY(1.06)}
    .bt-water-fill{position:absolute;inset:0;overflow:hidden;cursor:pointer;
      border-radius:50% 50% 42% 42%/44% 44% 46% 46%;
      clip-path:inset(0 round 50% 50% 42% 42% / 44% 44% 46% 46%);
      background:linear-gradient(180deg,var(--w-top) 0 6%,var(--w-mid) 36%,var(--w-bot) 100%);
      box-shadow:inset 0 8px 14px rgba(18,78,118,.16);
      transition:background .8s ease}
    .bt-water.disco .bt-water-fill{
      background:linear-gradient(90deg,#ff8da1,#ffe066,#6be09a,#5cb8ff,#b784ff,#ff8da1);
      background-size:300% 100%;
      animation:bt-disco 5s linear infinite}
    @keyframes bt-disco{from{background-position:0 0}to{background-position:300% 0}}
    .bt-water.ripple .bt-water-fill{animation:bt-ripple .45s ease-out}
    @keyframes bt-ripple{35%{transform:scaleY(1.07)}70%{transform:scaleY(.97)}}

    /* Soft waves */
    .bt-wave{position:absolute;left:-6%;width:112%;top:12%;height:clamp(18px,3.2vh,32px);pointer-events:none;
      animation:bt-wave 5.5s ease-in-out infinite alternate}
    .bt-wave.w2{animation-delay:-2.7s;animation-duration:7s;top:24%}
    @keyframes bt-wave{from{transform:translateX(-14px)}to{transform:translateX(14px)}}

    /* Drain swirl vortex overlay */
    .bt-vortex{position:absolute;left:50%;top:50%;width:28%;aspect-ratio:1;border-radius:50%;
      transform:translate(-50%,-50%) scale(0);opacity:0;pointer-events:none;z-index:4;
      border:5px dashed rgba(255,255,255,.85);transition:transform .3s,opacity .3s}
    .bt-water.draining .bt-vortex{transform:translate(-50%,-50%) scale(1.1);opacity:.9;animation:bt-spin .65s linear infinite}
    @keyframes bt-spin{to{transform:translate(-50%,-50%) scale(1.1) rotate(360deg)}}

    /* Foam strip along the waterline + overflow mounds spilling over the sides */
    .bt-foam{position:absolute;left:2%;right:2%;top:2%;height:26%;z-index:3;pointer-events:none;transition:opacity .3s}
    .bt-foam span{position:absolute;border-radius:50%;
      background:radial-gradient(circle at 34% 26%,#fff 0 45%,#f6fcff 70%,#dceff9 100%);
      box-shadow:inset 0 -3px 6px rgba(90,150,185,.10),0 2px 5px rgba(31,58,95,.10);
      animation:bt-foambob 6s ease-in-out infinite alternate,bt-foam-pop .35s cubic-bezier(.3,1.6,.5,1) both}
    .bt-foam span.back{background:radial-gradient(circle at 34% 26%,#f2fbff 0 50%,#e4f4fc 75%,#cfe8f5 100%)}
    .bt-overflow{position:absolute;inset:-14% -10% -8% -10%;z-index:7;pointer-events:none}
    .bt-overflow span{position:absolute;border-radius:50%;
      background:radial-gradient(circle at 34% 26%,#fff 0 48%,#f0faff 76%,#d4ecf8 100%);
      box-shadow:inset 0 -4px 8px rgba(90,150,185,.14),0 4px 10px rgba(31,58,95,.12);
      animation:bt-foam-pop .45s cubic-bezier(.3,1.6,.5,1) both,bt-foambob 5s ease-in-out infinite alternate}
    @keyframes bt-foam-pop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
    @keyframes bt-foambob{from{transform:translateY(0)}to{transform:translateY(-3px)}}

    /* Chrome faucet on right rim + stream aligned directly to the spout nozzle */
    .bt-faucet{position:absolute;right:4%;bottom:calc(100% - 22%);width:clamp(54px,min(12vh,16vw),104px);z-index:8;cursor:pointer;
      background:none;padding:0;border:0;filter:drop-shadow(0 4px 4px rgba(31,58,95,.2));transition:transform .15s}
    .bt-faucet:active{transform:scale(.93)}
    .bt-faucet svg{display:block;width:100%;height:auto}
    .bt-stream{position:absolute;right:calc(4% + clamp(54px,min(12vh,16vw),104px) * .67);top:calc(22% - clamp(54px,min(12vh,16vw),104px) * .50);
      width:clamp(10px,1.8vh,18px);height:0;
      border-radius:99px;z-index:5;pointer-events:none;opacity:0;
      background:linear-gradient(90deg,rgba(255,255,255,.85),rgba(110,205,248,.92),rgba(255,255,255,.7));
      box-shadow:0 0 10px rgba(140,220,255,.75);transition:height .18s ease-out,opacity .18s}
    .bt-stream.on{height:28%;opacity:1}
    .bt-drip{position:absolute;right:calc(4% + clamp(54px,min(12vh,16vw),104px) * .68);top:calc(22% - clamp(54px,min(12vh,16vw),104px) * .50);
      width:clamp(7px,1.2vh,12px);height:clamp(10px,1.7vh,16px);
      border-radius:50% 50% 50% 50%/65% 65% 35% 35%;z-index:5;pointer-events:none;
      background:radial-gradient(circle at 35% 30%,#fff 0 22%,#7cd4fa 65%,#399fd8);
      animation:bt-drip 2.8s ease-in infinite}
    @keyframes bt-drip{0%,60%{transform:translateY(0) scale(.7);opacity:0}72%{transform:translateY(4px) scale(1);opacity:.95}100%{transform:translateY(34px) scale(.85);opacity:0}}

    /* Pink soap bar on left rim */
    .bt-soap{position:absolute;left:13%;top:31%;width:8.5%;height:11%;min-width:36px;min-height:18px;
      border-radius:40% 44% 40% 44%/50%;z-index:7;transform:rotate(12deg);cursor:pointer;border:0;padding:0;
      background:linear-gradient(150deg,#ffd3e6,#ff9ec4 60%,#f2749f);
      box-shadow:inset 0 3px 0 rgba(255,255,255,.75),0 4px 8px rgba(31,58,95,.18);transition:transform .15s}
    .bt-soap.wiggle{animation:bt-wiggle .45s ease-in-out}
    @keyframes bt-wiggle{25%{transform:rotate(-8deg) scale(1.18)}60%{transform:rotate(22deg) scale(1.1)}100%{transform:rotate(12deg) scale(1)}}
    .bt-soap::after{content:"";position:absolute;left:18%;top:24%;width:34%;height:22%;border-radius:50%;background:rgba(255,255,255,.8)}

    /* Drain plug button on the lower front right of the tub */
    .bt-plug{position:absolute;right:20%;bottom:16%;width:clamp(36px,min(7vh,10vw),56px);aspect-ratio:1;
      border-radius:50%;z-index:9;cursor:pointer;padding:0;border:3px solid #fff;
      background:radial-gradient(circle at 35% 30%,#ff9eb0 0,#e85b74 70%,#b83852 100%);
      box-shadow:0 4px 0 rgba(120,25,45,.45),0 6px 14px rgba(31,58,95,.22);
      display:flex;align-items:center;justify-content:center;font-size:clamp(16px,3vh,24px);line-height:1;
      transition:transform .14s}
    .bt-plug:active{transform:translateY(3px) scale(.94);box-shadow:0 1px 0 rgba(120,25,45,.45)}
    .bt-plug.spin{animation:bt-plugspin .6s ease-in-out}
    @keyframes bt-plugspin{50%{transform:rotate(180deg) scale(1.12)}100%{transform:rotate(360deg) scale(1)}}

    /* Rubber duck (CSS) */
    .bt-duck{position:absolute;left:10%;bottom:10%;width:clamp(58px,min(15vh,20vw),128px);aspect-ratio:1.15/1;z-index:5;cursor:grab;
      background:none;border:0;padding:0;touch-action:none}
    .bt-duck.dragging,.bt-toy.dragging,.bt-toy-free{position:absolute!important;cursor:grabbing;z-index:11!important;animation:none!important;transition:none!important;right:auto!important;bottom:auto!important}
    .bt-toy-free{cursor:grab}
    .bt-duck .dk{position:absolute;inset:0;transform-origin:50% 78%;animation:bt-swim 5s ease-in-out infinite}
    .bt-duck.hop .dk{animation:bt-hop .75s cubic-bezier(.3,1.5,.5,1)}
    .bt-duck .tail{position:absolute;left:0;bottom:24%;width:26%;height:28%;
      border-radius:60% 20% 40% 50%/60% 30% 50% 60%;transform:rotate(-18deg);
      background:linear-gradient(140deg,#ffe066,#f1b900)}
    .bt-duck .torso{position:absolute;left:6%;right:0;bottom:0;height:60%;
      border-radius:52% 52% 44% 44%/62% 62% 38% 38%;
      background:radial-gradient(circle at 34% 22%,#fff8cc 0 7%,#ffdf5e 30%,#ffc61a 70%,#eda900 100%);
      box-shadow:inset -4px -8px 12px rgba(185,115,0,.26)}
    .bt-duck .head{position:absolute;left:44%;top:2%;width:50%;aspect-ratio:1;border-radius:50%;
      background:radial-gradient(circle at 32% 26%,#fff8cc 0 8%,#ffdf5e 34%,#ffc61a 72%,#eda900 100%);
      box-shadow:inset -3px -5px 10px rgba(185,115,0,.22)}
    .bt-duck .beak{position:absolute;left:84%;top:33%;width:28%;height:17%;
      border-radius:44% 56% 56% 44%/60% 60% 40% 40%;
      background:linear-gradient(180deg,#ffb340,#f08a00);box-shadow:inset 0 -3px 0 rgba(150,70,0,.2)}
    .bt-duck .eye{position:absolute;left:65%;top:24%;width:10%;aspect-ratio:1;border-radius:50%;
      background:#3a2a10;box-shadow:inset 1px 1px 0 #fff}
    .bt-duck .wing{position:absolute;left:17%;top:49%;width:44%;height:30%;
      border-radius:50% 60% 40% 50%/60% 50% 50% 40%;transform:rotate(-8deg);
      background:linear-gradient(140deg,#ffe680,#f0b800);box-shadow:inset -2px -3px 7px rgba(165,95,0,.34),0 1px 0 rgba(255,255,255,.6)}
    @keyframes bt-swim{0%,100%{transform:translateX(-5%) rotate(-2deg)}50%{transform:translateX(5%) rotate(2deg)}}
    @keyframes bt-hop{0%{transform:translateY(0) rotate(0)}
      30%{transform:translateY(-38%) rotate(-8deg) scale(1.06)}
      62%{transform:translateY(0) rotate(4deg) scale(.98)}
      82%{transform:translateY(-9%) rotate(-2deg)}
      100%{transform:translateY(0) rotate(0)}}

    /* Silly foam crown / bubble beard gag on the duck */
    .bt-gag{position:absolute;pointer-events:none;z-index:3;opacity:0;transform:scale(.4);transition:opacity .25s,transform .35s cubic-bezier(.3,1.6,.5,1)}
    .bt-duck.gag-crown .bt-gag-crown,.bt-duck.gag-beard .bt-gag-beard{opacity:1;transform:scale(1)}
    .bt-gag-crown{left:40%;top:-26%;width:58%;height:42%;display:flex;align-items:flex-end;justify-content:center}
    .bt-gag-crown .crown{font-family:var(--emoji);font-size:clamp(22px,min(4.6vh,7vw),40px);line-height:1;
      filter:drop-shadow(0 2px 3px rgba(31,58,95,.25));position:relative;z-index:2;transform:rotate(6deg)}
    .bt-gag-crown i,.bt-gag-beard i{position:absolute;border-radius:50%;pointer-events:none;
      background:radial-gradient(circle at 34% 28%,#fff 0 48%,#f2fbff 74%,#d6ecf8 100%);
      box-shadow:inset 0 -2px 4px rgba(90,150,185,.18),0 2px 4px rgba(31,58,95,.14)}
    .bt-gag-crown i:nth-of-type(1){left:2%;bottom:-2%;width:34%;aspect-ratio:1}
    .bt-gag-crown i:nth-of-type(2){right:2%;bottom:-4%;width:30%;aspect-ratio:1}
    .bt-gag-crown i:nth-of-type(3){left:22%;bottom:-8%;width:28%;aspect-ratio:1}
    .bt-gag-crown i:nth-of-type(4){right:20%;bottom:-8%;width:26%;aspect-ratio:1}
    .bt-gag-beard{left:57%;top:35%;width:48%;height:34%}
    .bt-gag-beard i:nth-of-type(1){left:6%;top:0;width:44%;aspect-ratio:1}
    .bt-gag-beard i:nth-of-type(2){left:34%;top:-6%;width:46%;aspect-ratio:1}
    .bt-gag-beard i:nth-of-type(3){right:-2%;top:2%;width:40%;aspect-ratio:1}
    .bt-gag-beard i:nth-of-type(4){left:18%;top:34%;width:48%;aspect-ratio:1}
    .bt-gag-beard i:nth-of-type(5){left:42%;top:38%;width:40%;aspect-ratio:1}

    /* Illustrated floating toys: sailboat & whale */
    .bt-toy{position:absolute;z-index:4;background:none;border:0;padding:0;cursor:grab;transform-origin:50% 80%;touch-action:none}
    .bt-toy img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;
      filter:drop-shadow(0 5px 6px rgba(31,58,95,.16))}
    .bt-boat{left:39%;bottom:16%;width:clamp(62px,min(16vh,21vw),136px);aspect-ratio:1;
      animation:bt-rock 4.4s ease-in-out infinite alternate}
    .bt-boat.sail{animation:bt-sail .8s cubic-bezier(.3,1.4,.5,1)}
    @keyframes bt-rock{from{transform:rotate(-5deg) translateY(0)}to{transform:rotate(5deg) translateY(-5px)}}
    @keyframes bt-sail{25%{transform:rotate(-14deg) translate(-12px,-16px)}65%{transform:rotate(12deg) translate(12px,-6px)}100%{transform:rotate(0)}}
    .bt-whale{right:11%;bottom:12%;width:clamp(66px,min(16.5vh,22vw),144px);aspect-ratio:1;z-index:5;
      animation:bt-bobw 4.8s ease-in-out -1.5s infinite alternate}
    .bt-whale.spout{animation:bt-whop .65s cubic-bezier(.3,1.6,.5,1)}
    @keyframes bt-bobw{from{transform:translateY(0) rotate(2deg)}to{transform:translateY(-8px) rotate(-3deg)}}
    @keyframes bt-whop{35%{transform:translateY(-26%) scale(1.08) rotate(-6deg)}100%{transform:translateY(0)}}

    /* Poppable floating soap bubbles & fizz particles */
    .bt-pbubble{position:absolute;border-radius:50%;z-index:10;cursor:pointer;border:1.5px solid rgba(255,255,255,.92);padding:0;
      background:radial-gradient(circle at 30% 26%,rgba(255,255,255,.95) 0 14%,rgba(255,255,255,.22) 22%,
        var(--bc,rgba(164,220,246,.32)) 68%,rgba(255,255,255,.55));
      box-shadow:inset -3px -4px 8px rgba(70,150,210,.25),0 3px 10px rgba(31,58,95,.08);
      animation:bt-pb-rise 6.5s ease-out forwards}
    @keyframes bt-pb-rise{
      0%{transform:translate(0,0) scale(.4);opacity:0}
      12%{transform:translate(0,-14px) scale(1);opacity:1}
      85%{opacity:.95}
      100%{transform:translate(var(--dx,20px),-56vh) scale(1.1);opacity:0}}
    .bt-drop{position:absolute;width:clamp(8px,1.5vh,14px);aspect-ratio:1;border-radius:50%;z-index:10;pointer-events:none;
      background:radial-gradient(circle at 32% 30%,#fff 0 28%,#84d8ff 68%,#3fa4de);
      animation:bt-drop-fly .9s ease-out forwards}
    @keyframes bt-drop-fly{
      0%{transform:translate(0,0) scale(.7);opacity:1}
      55%{transform:translate(calc(var(--dx) * .7),var(--dy)) scale(1);opacity:1}
      100%{transform:translate(var(--dx),calc(var(--dy) + 70px)) scale(.7);opacity:0}}

    @media (prefers-reduced-motion:reduce){
      .bt-duck .dk,.bt-boat,.bt-whale,.bt-wave,.bt-foam span{animation:none!important}
      .bt-pbubble,.bt-drop{display:none}
    }
  `);

  let root, alive, timers, mixed, filled, soapTaps, foamGag;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);

  /* ---------- Web Audio effects ---------- */
  function splash(sec = .25, gainVal = .16) {
    try {
      const a = Game.audio(), n = Math.max(1, a.sampleRate * sec | 0);
      const b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      f.type = "highpass"; f.frequency.value = 800;
      g.gain.setValueAtTime(gainVal, t); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
      s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + sec);
    } catch (e) {}
  }

  function fizz(sec = .9) {
    try {
      const a = Game.audio(), n = Math.max(1, a.sampleRate * sec | 0);
      const b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const env = Math.sin((i / n) * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env * (Math.random() < .25 ? 1.3 : .4);
      }
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = .8;
      g.gain.setValueAtTime(.14, t); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
      s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + sec);
    } catch (e) {}
  }

  function glug() {
    try {
      const a = Game.audio(), t0 = a.currentTime;
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * .14, o = a.createOscillator(), g = a.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(420 - i * 55, t);
        o.frequency.exponentialRampToValueAtTime(160 - i * 20, t + .12);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.18, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + .13);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + .14);
      }
    } catch (e) {}
  }

  function quack() {
    try {
      const a = Game.audio(), t0 = a.currentTime;
      for (let i = 0; i < 2; i++) {
        const t = t0 + i * .17, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(760, t); o.frequency.exponentialRampToValueAtTime(360, t + .13);
        f.type = "lowpass"; f.frequency.value = 1500;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + .15);
        o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + .2);
      }
    } catch (e) {}
  }

  /* ---------- Particles & water ---------- */
  function sprayFrom(el, n = 16, dir = 1, upBias = .35) {
    const scene = q(".bt-scene");
    if (!el || !scene) return;
    const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
    const ox = (dir > 0 ? r.right - r.width * .15 : r.left + r.width * .5) - s.left;
    const oy = (r.top + r.height * .25) - s.top;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("div");
      d.className = "bt-drop";
      d.style.left = ox + "px"; d.style.top = oy + "px";
      const spread = (Math.random() - .5) * 1.1;
      const angle = dir === 0 ? -Math.PI / 2 + spread * .9 : -Math.PI * (upBias + Math.random() * .25);
      const speed = 85 + Math.random() * 140;
      const dx = Math.cos(angle) * speed * (dir === 0 ? 1.1 : 1.3 * dir);
      const dy = Math.sin(angle) * speed;
      d.style.setProperty("--dx", dx.toFixed(0) + "px");
      d.style.setProperty("--dy", dy.toFixed(0) + "px");
      d.style.animationDelay = (i / n * .22).toFixed(2) + "s";
      scene.appendChild(d);
      setTimeout(() => d.remove(), 1100);
    }
  }

  function spawnBubbles(el, n = 8, colorHex = null) {
    const scene = q(".bt-scene");
    if (!el || !scene) return;
    const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const b = document.createElement("button");
      b.className = "bt-pbubble";
      b.setAttribute("aria-label", "Pop boble");
      const size = 22 + Math.random() * 34;
      b.style.width = size + "px"; b.style.height = size + "px";
      b.style.left = (r.left - s.left + r.width * (.15 + Math.random() * .7)) + "px";
      b.style.top = (r.top - s.top + r.height * .2) + "px";
      b.style.setProperty("--dx", ((Math.random() - .5) * 120).toFixed(0) + "px");
      if (colorHex) b.style.setProperty("--bc", colorHex + "88");
      b.style.animationDelay = (i * .06).toFixed(2) + "s";
      b.onpointerdown = e => {
        e.stopPropagation();
        e.preventDefault();
        Game.sfx.pop();
        Game.burstAt(b, "🫧✨");
        b.remove();
      };
      scene.appendChild(b);
      setTimeout(() => b.remove(), 6800);
    }
  }

  function mixKey() {
    if (mixed.has("rainbow") || mixed.size >= 3) return "rainbow";
    return [...mixed].sort().join("");
  }

  function applyWaterColor(sayName = false) {
    const w = q(".bt-water");
    if (!w) return;
    const key = mixKey();
    const m = MIXES[key] || MIXES[""];
    w.classList.toggle("disco", !!m.disco);
    w.style.setProperty("--w-top", m.top);
    w.style.setProperty("--w-mid", m.mid);
    w.style.setProperty("--w-bot", m.bot);
    root.querySelectorAll(".bt-bomb").forEach(btn => {
      const k = btn.dataset.k;
      const short = k === "rainbow" ? "rainbow" : k[0];
      btn.classList.toggle("used", mixed.has(short));
    });
    if (sayName && key) {
      const audio = COLOR_AUDIO[key] || null;
      Game.say(m.disco ? "Regnbuevand!" : `${m.name[0].toUpperCase() + m.name.slice(1)} vand!`, null, audio);
    }
  }

  function dropBomb(btn, bomb) {
    if (!alive) return;
    const scene = q(".bt-scene"), water = q(".bt-water");
    if (!scene || !water) return;
    const sr = scene.getBoundingClientRect(), br = btn.getBoundingClientRect(), wr = water.getBoundingClientRect();
    const fly = document.createElement("div");
    fly.className = "bt-fly";
    fly.innerHTML = `<img src="images/bathtub/${bomb.img}" alt="">`;
    const sx = br.left - sr.left + br.width / 2, sy = br.top - sr.top + br.height / 2;
    const ex = wr.left - sr.left + wr.width * (.25 + Math.random() * .5), ey = wr.top - sr.top + wr.height * .3;
    fly.style.left = sx + "px"; fly.style.top = sy + "px";
    scene.appendChild(fly);
    fly.animate([
      { left: sx + "px", top: sy + "px", transform: "translate(-50%,-50%) scale(1) rotate(0deg)" },
      { left: ((sx + ex) / 2) + "px", top: Math.min(sy, ey) - 24 + "px", transform: "translate(-50%,-50%) scale(1.15) rotate(140deg)" },
      { left: ex + "px", top: ey + "px", transform: "translate(-50%,-50%) scale(.5) rotate(280deg)" },
    ], { duration: 480, easing: "ease-in" }).onfinish = () => {
      fly.remove();
      if (!alive) return;
      const short = bomb.k === "rainbow" ? "rainbow" : bomb.k[0];
      mixed.add(short);
      splash(.35, .2); fizz(1.0);
      water.classList.remove("draining", "ripple"); void water.offsetWidth; water.classList.add("ripple");
      applyWaterColor(true);
      spawnBubbles(water, 12, bomb.k === "rainbow" ? "#ff9ee5" : bomb.hex);
      Game.burst(wr.left + wr.width * .5, wr.top + wr.height * .2, bomb.k === "rainbow" ? "🌈✨🫧💫" : "🫧✨⭐");
    };
    Game.tone([520, 680], .08);
  }

  function makeFoam(level = soapTaps) {
    const layer = q(".bt-foam"), over = q(".bt-overflow");
    if (!alive || !layer) return;
    const w = layer.clientWidth, h = layer.clientHeight;
    if (!w || !h) return;
    layer.innerHTML = "";
    if (over) over.innerHTML = "";
    if (level <= 0) return;

    const add = (parent, d, x, y, back) => {
      const s = document.createElement("span");
      if (back) s.className = "back";
      s.style.width = d + "px"; s.style.height = d * (.8 + Math.random() * .32) + "px";
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.animationDelay = `0s, ${(-Math.random() * 6).toFixed(2)}s`;
      s.style.animationDuration = `.38s, ${(4.5 + Math.random() * 3).toFixed(2)}s`;
      parent.appendChild(s);
    };
    const base = h * .55;
    if (level === 1) {
      // Little: a few light patches of bubbles
      const n = Math.max(5, Math.round(w / (base * 2.1)));
      for (let i = 0; i < n; i++)
        add(layer, base * (.6 + Math.random() * .4), Math.random() * (w - base), base * (.1 + Math.random() * .4), false);
    } else if (level === 2) {
      // Medium: cozy full bubble strip along the waterline
      const n = Math.max(6, Math.round(w / (base * .95)));
      for (let i = 0; i < n; i++)
        add(layer, base * (.95 + Math.random() * .45), (i / n) * (w + base * .4) - base * .2, -base * .15 + Math.random() * base * .4, true);
      const m = Math.max(6, Math.round(w / (base * .85)));
      for (let i = 0; i < m; i++)
        add(layer, base * (.6 + Math.random() * .45), (i / m) * (w + base * .4) - base * .2, base * (.35 + Math.random() * .4), false);
    } else {
      // A lot (3) or OVERFLOW (4): towering puffy mounds rising over the rim
      const scale = level >= 4 ? 1.55 : 1.25;
      const n = Math.max(8, Math.round(w / (base * .75)));
      for (let i = 0; i < n; i++)
        add(layer, base * (1.1 + Math.random() * .6) * scale, (i / n) * (w + base * .6) - base * .4, -base * (.7 + Math.random() * .6) * (level >= 4 ? 1.15 : .85), true);
      const m = Math.max(10, Math.round(w / (base * .62)));
      for (let i = 0; i < m; i++)
        add(layer, base * (.75 + Math.random() * .65) * scale, (i / m) * (w + base * .5) - base * .3, -base * .2 + Math.random() * base * .75, false);
    }
    if (level >= 4 && over) {
      // OVERFLOW: huge foam cascades spilling over both sides & onto the floor!
      const ow = over.clientWidth, oh = over.clientHeight;
      const ob = Math.min(ow, oh) * .16;
      const spots = [
        [.04, .22], [.08, .34], [.05, .48], [.1, .62], [.03, .74], [.11, .82], [.18, .85],
        [.86, .22], [.84, .36], [.88, .50], [.82, .64], [.90, .75], [.80, .84], [.72, .86],
        [.26, .28], [.38, .24], [.50, .25], [.62, .26], [.72, .28],
        [.30, .88], [.46, .90], [.60, .88],
      ];
      spots.forEach(([fx, fy]) => {
        const d = ob * (.9 + Math.random() * .85);
        add(over, d, fx * ow - d * .35, fy * oh - d * .35, false);
      });
    }
  }

  const DUCK = `<div class="dk"><div class="tail"></div><div class="torso"></div><div class="wing"></div>
    <div class="head"></div><div class="beak"></div><div class="eye"></div>
    <div class="bt-gag bt-gag-crown" aria-hidden="true"><span class="crown">👑</span><i></i><i></i><i></i><i></i></div>
    <div class="bt-gag bt-gag-beard" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>`;

  Game.register({
    id: "bathtub", name: "Badekarret", icon: "🛁", color: "var(--sky)",
    start(r) {
      Game.preload([
        "bath-water-red", "bath-water-yellow", "bath-water-blue",
        "bath-water-orange", "bath-water-green", "bath-water-purple",
        "bath-water-rainbow", "bath-overflow",
        "bath-bubble-crown", "bath-bubble-beard",
      ]);
      root = r; alive = true; timers = []; mixed = new Set(); filled = false; soapTaps = 0; foamGag = false;

      root.innerHTML = `<div class="bt">
        <div class="bt-shelf" aria-label="Badebomber">
          ${BOMBS.map(b => `<button class="bt-bomb" data-k="${b.k}" aria-label="${b.label}">
            <img src="images/bathtub/${b.img}" alt="" draggable="false">
          </button>`).join("")}
        </div>
        <div class="bt-scene">
          <div class="bt-tub">
            <img class="bt-tub-back" src="images/bathtub/tub-full.webp" alt="" aria-hidden="true">
            <div class="bt-water">
              <div class="bt-water-fill">
                <svg class="bt-wave" viewBox="0 0 240 26" preserveAspectRatio="none" aria-hidden="true">
                  <defs><linearGradient id="bt-wave-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#fff" stop-opacity=".75"/>
                    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                  </linearGradient></defs>
                  <path d="M0 13 Q 7.5 4 15 13 T 30 13 T 45 13 T 60 13 T 75 13 T 90 13 T 105 13 T 120 13 T 135 13 T 150 13 T 165 13 T 180 13 T 195 13 T 210 13 T 225 13 T 240 13 V 26 H0 Z"
                    fill="url(#bt-wave-grad)"/>
                </svg>
                <svg class="bt-wave w2" viewBox="0 0 240 26" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 13 Q 7.5 4 15 13 T 30 13 T 45 13 T 60 13 T 75 13 T 90 13 T 105 13 T 120 13 T 135 13 T 150 13 T 165 13 T 180 13 T 195 13 T 210 13 T 225 13 T 240 13 V 26 H0 Z"
                    fill="url(#bt-wave-grad)" opacity=".7"/>
                </svg>
              </div>
              <div class="bt-vortex" aria-hidden="true"></div>
              <div class="bt-foam"></div>
              <button class="bt-duck" aria-label="Badeand">${DUCK}</button>
              <button class="bt-toy bt-boat" aria-label="Sejlbåd">
                <img src="images/bathtub/boat.webp" alt="" draggable="false">
              </button>
              <button class="bt-toy bt-whale" aria-label="Hval">
                <img src="images/bathtub/whale.webp" alt="" draggable="false">
              </button>
            </div>
            <img class="bt-tub-front" src="images/bathtub/tub-front.webp" alt="" aria-hidden="true">
            <div class="bt-overflow" aria-hidden="true"></div>
            <button class="bt-soap" aria-label="Sæbe"></button>
            <div class="bt-drip" aria-hidden="true"></div>
            <div class="bt-stream" aria-hidden="true"></div>
            <button class="bt-faucet" aria-label="Vandhane">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <defs><linearGradient id="bt-chrome" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d3dde6"/><stop offset="1" stop-color="#8ea2b3"/>
                </linearGradient></defs>
                <path d="M74 92 V42 Q74 16 50 16 Q28 16 28 36 V44" fill="none" stroke="url(#bt-chrome)" stroke-width="12" stroke-linecap="round"/>
                <path d="M70 88 V43 Q70 21 50 21" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
                <rect x="21" y="42" width="14" height="8" rx="3" fill="#7f93a5"/>
                <rect x="54" y="86" width="40" height="12" rx="6" fill="url(#bt-chrome)"/>
                <circle cx="56" cy="78" r="9" fill="url(#bt-chrome)"/><circle cx="56" cy="78" r="4.5" fill="#ff6b6b"/>
                <circle cx="92" cy="78" r="9" fill="url(#bt-chrome)"/><circle cx="92" cy="78" r="4.5" fill="#4aa8e8"/>
              </svg>
            </button>
            <button class="bt-plug" aria-label="Træk proppen ud">
              <svg viewBox="0 0 48 48" aria-hidden="true" style="width:74%;height:74%;display:block">
                <circle cx="24" cy="24" r="19" fill="#f2f6fa" stroke="#8ea2b3" stroke-width="3"/>
                <circle cx="24" cy="24" r="11" fill="#3a5266"/>
                <path d="M24 13v22M13 24h22M16 16l16 16M32 16L16 32" stroke="#8ea2b3" stroke-width="2.4" stroke-linecap="round"/>
                <circle cx="24" cy="24" r="4" fill="#d9e4ee"/>
              </svg>
            </button>
          </div>
        </div>
      </div>`;

      // Bath bombs
      root.querySelectorAll(".bt-bomb").forEach((btn, i) => {
        btn.onclick = () => dropBomb(btn, BOMBS[i]);
      });

      // Tap water surface for ripples & splash
      q(".bt-water-fill").onclick = () => {
        const w = q(".bt-water");
        w.classList.remove("ripple"); void w.offsetWidth; w.classList.add("ripple");
        splash(.22, .14);
        spawnBubbles(w, 4);
      };

      // Faucet: run stream & fill tub higher
      q(".bt-faucet").onclick = e => {
        e.stopPropagation();
        const st = q(".bt-stream"), w = q(".bt-water");
        st.classList.add("on"); later(() => st.classList.remove("on"), 1100);
        w.classList.remove("draining");
        filled = true;
        w.classList.add("full");
        splash(.5, .18);
        spawnBubbles(st, 7);
        if (foamGag || soapTaps > 0) {
          foamGag = false;
          soapTaps = Math.max(0, soapTaps - 1);
          makeFoam(soapTaps);
          q(".bt-duck").classList.remove("gag-crown", "gag-beard");
        }
      };

      // Drain plug: glug-glug vortex drains water & resets bomb color + foam back to clear
      q(".bt-plug").onclick = e => {
        e.stopPropagation();
        const plug = q(".bt-plug"), w = q(".bt-water");
        plug.classList.remove("spin"); void plug.offsetWidth; plug.classList.add("spin");
        w.classList.remove("full");
        w.classList.add("draining");
        glug();
        later(() => {
          mixed.clear();
          soapTaps = 0; foamGag = false;
          makeFoam(0);
          q(".bt-duck").classList.remove("gag-crown", "gag-beard");
          applyWaterColor(false);
          w.classList.remove("draining");
          filled = false;
        }, 1250);
      };

      // Soap bar: 0 (none) -> 1 (little) -> 2 (medium) -> 3 (a lot + duck gag) -> 4 (OVERFLOW!)
      q(".bt-soap").onclick = e => {
        e.stopPropagation();
        const sb = q(".bt-soap"), d = q(".bt-duck"), w = q(".bt-water");
        sb.classList.remove("wiggle"); void sb.offsetWidth; sb.classList.add("wiggle");
        Game.tone([660, 880, 1047], .06);
        soapTaps = Math.min(4, soapTaps + 1);
        makeFoam(soapTaps);
        spawnBubbles(sb, soapTaps >= 4 ? 16 : 7 + soapTaps * 2);
        if (soapTaps === 3 && !foamGag) {
          foamGag = true;
          const isCrown = Math.random() < .5;
          d.classList.remove("gag-crown", "gag-beard");
          d.classList.add(isCrown ? "gag-crown" : "gag-beard");
          Game.burstAt(d, "🫧✨");
          if (isCrown) Game.say("Wow! En fin skum-krone!", null, "bath-bubble-crown");
          else Game.say("Hi-hi! Se, et stort skum-skæg!", null, "bath-bubble-beard");
        } else if (soapTaps === 4) {
          Game.sfx.fanfare();
          splash(.4, .2);
          spawnBubbles(w, 18);
          Game.burst(innerWidth * .5, innerHeight * .55, "🫧✨🎉💫🫧");
          Game.say("Whoa! Det løber over med skum!", null, "bath-overflow");
        }
      };

      // Real 2D fling/throw physics for floating toys (duck, boat, whale).
      // Toys can be tossed overboard onto the floor, bounced off walls, and thrown back into the tub!
      const scene = q(".bt-scene"), waterEl = q(".bt-water");
      const physToys = [];
      let physRaf = 0, lastPt = 0;

      function ensureLoop() {
        if (physRaf || !alive) return;
        lastPt = performance.now();
        physRaf = requestAnimationFrame(stepPhysics);
      }

      function toScene(t) {
        if (t.el.parentElement === scene) return;
        const sr = scene.getBoundingClientRect(), er = t.el.getBoundingClientRect();
        t.x = er.left - sr.left;
        t.y = er.top - sr.top;
        t.w = er.width; t.h = er.height;
        scene.appendChild(t.el);
        t.el.classList.add("bt-toy-free");
        t.el.style.width = t.w + "px";
        t.el.style.height = t.h + "px";
        t.el.style.left = t.x + "px";
        t.el.style.top = t.y + "px";
      }

      function returnToTub(t) {
        const wr = waterEl.getBoundingClientRect();
        const pct = Math.max(2, Math.min(82, ((t.x - (wr.left - scene.getBoundingClientRect().left)) / wr.width) * 100));
        t.el.classList.remove("bt-toy-free", "dragging");
        t.el.style.width = ""; t.el.style.height = "";
        t.el.style.top = ""; t.el.style.right = "auto";
        t.el.style.left = pct + "%";
        t.el.style.bottom = "12%";
        t.el.style.transform = "";
        t.vx = 0; t.vy = 0; t.rot = 0; t.vrot = 0; t.active = false; t.onFloor = false;
        waterEl.appendChild(t.el);
      }

      function stepPhysics(now) {
        if (!alive) { physRaf = 0; return; }
        const dt = Math.min(.04, (now - lastPt) / 1000);
        lastPt = now;
        const sr = scene.getBoundingClientRect(), wr = waterEl.getBoundingClientRect();
        const tubL = wr.left - sr.left, tubR = wr.right - sr.left;
        const waterY = wr.bottom - sr.top - wr.height * .12; // resting bottom of floating toys
        const floorY = sr.height - 6;
        let anyActive = false;

        for (const t of physToys) {
          if (!t.active || t.dragging) continue;
          anyActive = true;
          t.vy += 720 * dt; // light, floaty gravity
          t.vx *= Math.pow(.68, dt);
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          t.rot += t.vrot * dt;

          // Wall bounces (left, right, ceiling)
          if (t.x < 4) { t.x = 4; t.vx = Math.abs(t.vx) * .78; t.vrot = -t.vrot * .65; Game.tone([320, 440], .05, "triangle"); }
          else if (t.x + t.w > sr.width - 4) { t.x = sr.width - 4 - t.w; t.vx = -Math.abs(t.vx) * .78; t.vrot = -t.vrot * .65; Game.tone([320, 440], .05, "triangle"); }
          if (t.y < 4) { t.y = 4; t.vy = Math.abs(t.vy) * .68; }

          const cx = t.x + t.w / 2;
          const overTub = cx > tubL + t.w * .15 && cx < tubR - t.w * .15;
          // Splash back into tub when falling into the open basin!
          if (overTub && t.vy > 0 && t.y + t.h >= waterY && t.y + t.h <= waterY + 56) {
            const impact = Math.min(1, t.vy / 850);
            waterEl.classList.remove("ripple"); void waterEl.offsetWidth; waterEl.classList.add("ripple");
            splash(.22 + impact * .26, .13 + impact * .14);
            spawnBubbles(t.el, Math.round(4 + impact * 10));
            returnToTub(t);
            continue;
          }

          // Floor bounce (overboard!)
          if (t.y + t.h >= floorY) {
            t.y = floorY - t.h;
            if (Math.abs(t.vy) > 100) {
              t.vy = -t.vy * .58;
              t.vx *= .84;
              t.vrot *= .65;
              Game.tone([180, 120], .06, "triangle");
            } else {
              t.vy = 0;
              t.vx *= Math.pow(.04, dt);
              t.vrot *= Math.pow(.02, dt);
              t.rot *= Math.pow(.05, dt);
              if (Math.abs(t.vx) < 8 && Math.abs(t.rot) < 1) {
                t.vx = 0; t.vrot = 0; t.rot = 0; t.active = false; t.onFloor = true;
              }
            }
          }
          t.el.style.left = t.x + "px";
          t.el.style.top = t.y + "px";
          t.el.style.transform = `rotate(${t.rot.toFixed(1)}deg)`;
        }

        if (anyActive) physRaf = requestAnimationFrame(stepPhysics);
        else physRaf = 0;
      }

      function makeDraggable(el, onTap) {
        const t = { el, x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, rot: 0, vrot: 0, active: false, dragging: false, onFloor: false };
        physToys.push(t);
        let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, pid = null, samples = [];

        const onMove = e => {
          if (pid !== e.pointerId) return;
          const dx = e.clientX - sx, dy = e.clientY - sy;
          if (!moved && Math.hypot(dx, dy) > 8) {
            moved = true;
            t.dragging = true;
            toScene(t);
            el.classList.add("dragging");
          }
          if (!moved) return;
          const now = performance.now();
          samples.push({ x: e.clientX, y: e.clientY, ts: now });
          while (samples.length > 5 || (samples.length > 2 && now - samples[0].ts > 110)) samples.shift();
          t.x = ox + dx;
          t.y = oy + dy;
          t.rot = Math.max(-24, Math.min(24, dx * .08));
          el.style.left = t.x + "px";
          el.style.top = t.y + "px";
          el.style.transform = `rotate(${t.rot.toFixed(1)}deg) scale(1.06)`;
        };
        const end = e => {
          if (pid !== e.pointerId) return;
          removeEventListener("pointermove", onMove);
          removeEventListener("pointerup", end);
          removeEventListener("pointercancel", end);
          pid = null;
          if (!moved) {
            // If sitting on floor, tapping gives a cute bounce!
            if (t.onFloor) {
              t.onFloor = false; t.active = true; t.vy = -520; t.vx = (Math.random() - .5) * 180; t.vrot = (Math.random() - .5) * 260;
              ensureLoop();
            }
            onTap();
            return;
          }
          t.dragging = false;
          el.classList.remove("dragging");
          // Compute release velocity from recent pointer samples
          const a = samples[0], b = samples[samples.length - 1];
          const dtMs = Math.max(16, b.ts - a.ts);
          t.vx = Math.max(-1800, Math.min(1800, (b.x - a.x) / dtMs * 1000));
          t.vy = Math.max(-1800, Math.min(1400, (b.y - a.y) / dtMs * 1000));
          t.vrot = Math.max(-420, Math.min(420, t.vx * .35));
          t.active = true;
          t.onFloor = false;
          ensureLoop();
        };

        el.onpointerdown = e => {
          e.stopPropagation();
          if (pid !== null) return;
          pid = e.pointerId;
          sx = e.clientX; sy = e.clientY; moved = false;
          t.vx = 0; t.vy = 0; t.vrot = 0; t.active = false;
          samples = [{ x: e.clientX, y: e.clientY, ts: performance.now() }];
          const sr = scene.getBoundingClientRect(), er = el.getBoundingClientRect();
          ox = er.left - sr.left; oy = er.top - sr.top;
          addEventListener("pointermove", onMove);
          addEventListener("pointerup", end);
          addEventListener("pointercancel", end);
        };
      }

      // Duck: tap to hop/quack/splash, or drag anywhere
      makeDraggable(q(".bt-duck"), () => {
        const d = q(".bt-duck");
        d.classList.remove("hop"); void d.offsetWidth; d.classList.add("hop");
        quack(); splash(.22, .14); sprayFrom(d.querySelector(".beak"), 14, 1);
      });

      // Sailboat: tap to rock/splash, or drag anywhere
      makeDraggable(q(".bt-boat"), () => {
        const b = q(".bt-boat");
        b.classList.remove("sail"); void b.offsetWidth; b.classList.add("sail");
        Game.tone([440, 587], .08, "triangle");
        splash(.25, .14);
        spawnBubbles(b, 5);
      });

      // Whale: tap to hop & spout water fountain, or drag anywhere
      makeDraggable(q(".bt-whale"), () => {
        const wh = q(".bt-whale");
        wh.classList.remove("spout"); void wh.offsetWidth; wh.classList.add("spout");
        splash(.35, .18);
        Game.tone([320, 520, 740], .07, "sine");
        sprayFrom(wh, 22, 0);
        spawnBubbles(wh, 6);
      });

      makeFoam(soapTaps);
      const onResize = () => makeFoam(soapTaps);
      addEventListener("resize", onResize);
      root._btResize = onResize;
      const deep = Game.deep || "";
      if (deep === "rainbow") { mixed.add("rainbow"); applyWaterColor(false); }
      else if (deep === "purple") { mixed.add("r"); mixed.add("b"); applyWaterColor(false); }
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      if (root && root._btResize) removeEventListener("resize", root._btResize);
    }
  });
})();
