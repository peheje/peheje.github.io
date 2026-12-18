// Game: Bathtub — a yellow rubber duck swims in a bathtub full of foam.
// Soap bubbles with numbers rise slowly from the water, and the voice asks for a number.
// Right bubble: pop, confetti, and the duck jumps. Wrong bubble: gentle sound, and the voice says the number.
// Every 5th right answer, the duck sprays water and ducklings appear. No lose state.
(function () {
  // "én" ... "ti" (lines bath-pop-1 ... 10 and bath-is-1 ... 10)
  const WORDS = ["én", "to", "tre", "fire", "fem", "seks", "syv", "otte", "ni", "ti"];
  const PRAISE = ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"];
  // Where bubbles float (x, y as fraction of stage). Enough space for large bubbles without overlap.
  const SLOTS = {
    3: [[.20, .32], [.52, .13], [.82, .36]],
    4: [[.17, .30], [.44, .13], [.72, .27], [.84, .53]],
    5: [[.16, .32], [.44, .12], [.72, .26], [.26, .56], [.62, .52]],
  };

  Game.css("css-bathtub", `
    .bt{position:relative;height:100%;box-sizing:border-box;display:flex;flex-direction:column;
      padding-block:2vh 0;
      padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
      /* Bathroom tiles: light blue tiles with pale grout and soft top lighting */
      background-color:#e9f6fb;
      background-image:
        linear-gradient(90deg,rgba(150,200,225,.55) 0 3px,transparent 3px),
        linear-gradient(180deg,rgba(150,200,225,.55) 0 3px,transparent 3px),
        radial-gradient(130% 70% at 50% -10%,#fff 0 35%,rgba(255,255,255,0) 72%),
        linear-gradient(180deg,#eef9ff,#dbedf7);
      background-size:
        clamp(70px,10vh,120px) clamp(70px,10vh,120px),
        clamp(70px,10vh,120px) clamp(70px,10vh,120px),
        100% 100%,100% 100%;
    }
    .bt-top{display:flex;justify-content:center;align-items:center;min-height:clamp(30px,5.4vh,52px);position:relative;z-index:6}
    .bt-stars{display:flex;gap:clamp(4px,1vw,12px);font-size:clamp(20px,3.6vh,34px);line-height:1}
    /* Stars drawn with SVG: empty are white with blue stroke, filled are golden */
    .bt-stars svg{width:clamp(24px,min(4.4vh,7.4vw),42px);height:auto;overflow:visible;transition:transform .25s}
    .bt-stars path{fill:rgba(255,255,255,.85);stroke:#9cc9e2;stroke-width:2.2;stroke-linejoin:round}
    .bt-stars .on{transform:scale(1.15)}
    .bt-stars .on path{fill:#ffc93c;stroke:#e09a00;filter:drop-shadow(0 2px 0 rgba(176,110,0,.35))}
    .bt-say{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));
      width:clamp(52px,8.5vh,78px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);box-shadow:0 6px 0 #d9a21a;
      font-size:clamp(24px,4vh,38px);z-index:7}
    .bt-say:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}

    /* Scene: bathtub at the bottom, bubbles floating above the water */
    .bt-scene{position:relative;flex:1;min-height:0}
    .bt-tub{position:absolute;left:2.5%;right:2.5%;bottom:clamp(14px,3.4vh,30px);height:38%}
    @media (min-aspect-ratio:1/1){.bt-tub{height:51%}}
    /* Small claw feet under the tub and a shiny faucet on the rim */
    .bt-foot{position:absolute;top:94%;width:clamp(26px,5.5%,60px);height:clamp(18px,3.8vh,36px);
      border-radius:30% 30% 50% 50%/25% 25% 75% 75%;
      background:radial-gradient(circle at 36% 30%,#fff 0 12%,#dfe7ee 40%,#a9b8c6 100%);
      box-shadow:inset -3px -4px 6px rgba(31,58,95,.2),0 4px 6px rgba(31,58,95,.16)}
    .bt-foot.l{left:9%;transform:rotate(8deg)}
    .bt-foot.r{right:9%;transform:rotate(-8deg)}
    .bt-faucet{position:absolute;right:.5%;bottom:calc(100% - 5%);width:clamp(54px,min(12vh,16vw),104px);z-index:6;cursor:pointer;
      filter:drop-shadow(0 4px 4px rgba(31,58,95,.2));transition:transform .15s}
    .bt-faucet:active{transform:scale(.94)}
    .bt-stream{position:absolute;right:calc(.5% + clamp(54px,min(12vh,16vw),104px) * .67);top:-5%;width:clamp(10px,1.8vh,18px);height:0;
      border-radius:99px;z-index:5;pointer-events:none;opacity:0;
      background:linear-gradient(90deg,rgba(255,255,255,.85),rgba(110,205,248,.92),rgba(255,255,255,.7));
      box-shadow:0 0 10px rgba(140,220,255,.75);transition:height .18s ease-out,opacity .18s}
    .bt-stream.on{height:38%;opacity:1}
    .bt-drip{position:absolute;right:calc(.5% + clamp(54px,min(12vh,16vw),104px) * .68);top:-6%;width:clamp(7px,1.2vh,12px);height:clamp(10px,1.7vh,16px);
      border-radius:50% 50% 50% 50%/65% 65% 35% 35%;z-index:5;pointer-events:none;
      background:radial-gradient(circle at 35% 30%,#fff 0 22%,#7cd4fa 65%,#399fd8);
      animation:bt-drip 2.8s ease-in infinite}
    @keyframes bt-drip{0%,60%{transform:translateY(0) scale(.7);opacity:0}72%{transform:translateY(4px) scale(1);opacity:.95}100%{transform:translateY(34px) scale(.85);opacity:0}}
    .bt-body{position:absolute;inset:0;border-radius:22% 22% 30% 30%/14% 14% 22% 22%;
      background:linear-gradient(180deg,#fff 0 34%,#f5fafd 62%,#d8e7f0 100%);
      box-shadow:inset 0 -22px 30px rgba(31,58,95,.14),inset 18px 0 26px -18px rgba(31,58,95,.12),
        inset -18px 0 26px -18px rgba(31,58,95,.12),0 14px 26px rgba(31,58,95,.16)}
    /* Water has a white porcelain rim so it sits inside the tub */
    .bt-water{position:absolute;left:5%;right:5%;top:9%;bottom:10%;overflow:hidden;
      border:clamp(7px,1.5vh,15px) solid #fff;
      border-radius:48% 48% 40% 40%/17% 17% 26% 26%;
      background:linear-gradient(180deg,#d9f4ff 0 2%,#a9e5fc 8%,#6cc2ec 40%,#3f9fd6 100%);
      box-shadow:inset 0 12px 22px rgba(18,78,118,.26),inset 0 -18px 26px rgba(20,80,120,.35),
        0 7px 16px -3px rgba(31,58,95,.22)}
    /* Waves: gentle crests swaying past each other */
    .bt-wave{position:absolute;left:-6%;width:112%;top:10%;height:clamp(20px,3.8vh,38px);
      animation:bt-wave 5.5s ease-in-out infinite alternate}
    .bt-wave.w2{animation-delay:-2.7s;animation-duration:7s;top:17%}
    @keyframes bt-wave{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
    /* Foam: a wide strip of white bubbles along the water surface (filled via JS) */
    .bt-foam{position:absolute;left:0;right:0;top:0;height:14%;z-index:2;pointer-events:none}
    .bt-foam span{position:absolute;border-radius:50%;
      background:radial-gradient(circle at 34% 26%,#fff 0 45%,#f6fcff 70%,#dceff9 100%);
      box-shadow:inset 0 -3px 6px rgba(90,150,185,.10),0 2px 5px rgba(31,58,95,.10);
      animation:bt-foambob 6s ease-in-out infinite alternate}
    .bt-foam span.back{background:radial-gradient(circle at 34% 26%,#f2fbff 0 50%,#e4f4fc 75%,#cfe8f5 100%)}
    @keyframes bt-foambob{from{transform:translateY(0)}to{transform:translateY(-3px)}}
    /* A bar of soap on the rim */
    .bt-soap{position:absolute;left:7%;top:2.5%;width:9%;height:7%;min-width:38px;min-height:18px;
      border-radius:40% 44% 40% 44%/50%;z-index:6;transform:rotate(-7deg);cursor:pointer;
      background:linear-gradient(150deg,#ffd3e6,#ff9ec4 60%,#f2749f);
      box-shadow:inset 0 3px 0 rgba(255,255,255,.75),0 4px 8px rgba(31,58,95,.18);transition:transform .15s}
    .bt-soap.wiggle{animation:bt-wiggle .45s ease-in-out}
    @keyframes bt-wiggle{25%{transform:rotate(-18deg) scale(1.15)}60%{transform:rotate(8deg) scale(1.1)}100%{transform:rotate(-7deg) scale(1)}}
    .bt-soap::after{content:"";position:absolute;left:18%;top:24%;width:34%;height:22%;border-radius:50%;
      background:rgba(255,255,255,.8)}
    /* Decorative ambient air bubbles */
    .bt-dot{position:absolute;border-radius:50%;z-index:4;pointer-events:none;
      background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 12%,rgba(255,255,255,.28) 13% 24%,
        rgba(164,220,246,.32) 60%,rgba(120,190,230,.45));
      border:1px solid rgba(255,255,255,.85);box-shadow:inset -2px -3px 6px rgba(70,160,215,.28);
      animation:bt-dot 7s ease-in-out infinite alternate}
    @keyframes bt-dot{from{transform:translateY(0)}to{transform:translateY(-26px)}}

    /* Rubber duck (drawn with CSS so it looks soft and yellow) */
    .bt-duck{position:absolute;left:13%;bottom:16%;width:clamp(68px,min(18vh,26vw),158px);aspect-ratio:1.15/1;z-index:5;cursor:pointer}
    .bt-duck .dk{position:absolute;inset:0;transform-origin:50% 78%;animation:bt-swim 5s ease-in-out infinite}
    .bt-duck.hop .dk{animation:bt-hop .8s cubic-bezier(.3,1.5,.5,1)}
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
    .bt-duck .head::before{content:"";position:absolute;left:6%;top:-18%;width:46%;height:34%;border-radius:50%;
      background:radial-gradient(circle at 36% 30%,#fff,#e8f7ff);box-shadow:0 2px 5px rgba(31,58,95,.12)}
    .bt-duck .head::after{content:"";position:absolute;left:38%;top:-26%;width:34%;height:27%;border-radius:50%;
      background:radial-gradient(circle at 36% 30%,#fff,#f0fbff);box-shadow:0 2px 5px rgba(31,58,95,.10)}
    .bt-duck .beak{position:absolute;left:84%;top:33%;width:28%;height:17%;
      border-radius:44% 56% 56% 44%/60% 60% 40% 40%;
      background:linear-gradient(180deg,#ffb340,#f08a00);box-shadow:inset 0 -3px 0 rgba(150,70,0,.2)}
    .bt-duck .eye{position:absolute;left:65%;top:24%;width:10%;aspect-ratio:1;border-radius:50%;
      background:#3a2a10;box-shadow:inset 1px 1px 0 #fff}
    .bt-duck .wing{position:absolute;left:17%;top:49%;width:44%;height:30%;
      border-radius:50% 60% 40% 50%/60% 50% 50% 40%;transform:rotate(-8deg);
      background:linear-gradient(140deg,#ffe680,#f0b800);box-shadow:inset -2px -3px 7px rgba(165,95,0,.34),
        0 1px 0 rgba(255,255,255,.6)}
    /* Waterline: lower part of the duck sits in the water with a small ripple ring around it */
    .bt-duck .dk{z-index:1}
    .bt-duck::before{content:"";position:absolute;left:-4%;right:-10%;bottom:-9%;height:24%;border-radius:50%;
      background:radial-gradient(closest-side,rgba(20,90,150,.28),rgba(20,90,150,0));z-index:0}
    .bt-duck::after{content:"";position:absolute;left:1%;right:-7%;bottom:-5%;height:25%;border-radius:50%;z-index:2;
      background:linear-gradient(180deg,rgba(232,248,255,.95) 0 6%,rgba(130,206,240,.94) 20%,rgba(88,178,228,.95) 60%,rgba(74,164,220,.9));
      box-shadow:0 0 0 4px rgba(255,255,255,.28),0 0 0 11px rgba(255,255,255,.12);animation:bt-ring 5s ease-in-out infinite}
    @keyframes bt-ring{0%,100%{transform:translateX(-5%) scaleX(1)}50%{transform:translateX(5%) scaleX(1.04)}}
    @keyframes bt-swim{0%,100%{transform:translateX(-5%) rotate(-2deg)}50%{transform:translateX(5%) rotate(2deg)}}
    @keyframes bt-hop{0%{transform:translateY(0) rotate(0)}
      30%{transform:translateY(-34%) rotate(-8deg) scale(1.06)}
      62%{transform:translateY(0) rotate(4deg) scale(.98)}
      82%{transform:translateY(-9%) rotate(-2deg)}
      100%{transform:translateY(0) rotate(0)}}

    /* Ducklings that appear during the celebration */
    .bt-ducklings{position:absolute;inset:0;z-index:3;pointer-events:none}
    .bt-duck.small{width:clamp(34px,min(8vh,12vw),74px);opacity:0;transform:translateY(24px) scale(.6);
      transition:opacity .4s,transform .5s cubic-bezier(.3,1.5,.5,1)}
    .bt-duck.small.show{opacity:1;transform:translateY(0) scale(1)}
    .bt-duck.small .dk{animation-duration:4.2s;animation-delay:var(--sd,0s)}

    /* Numbered soap bubbles */
    .bt-bubbles{position:absolute;inset:0;z-index:5;pointer-events:none}
    .bt-bubble{position:absolute;transform:translate(-50%,-50%);pointer-events:none}
    .bt-b{pointer-events:auto;position:relative;width:clamp(80px,min(16vh,26vw),140px);aspect-ratio:1;
      border-radius:50%;display:grid;place-items:center;font-weight:800;
      /* Number fills over half the bubble so it's readable from a distance */
      font-size:clamp(50px,min(11vh,20vw),96px);line-height:1;letter-spacing:-.04em;color:#0c3f61;
      text-shadow:0 2px 0 rgba(255,255,255,.95),0 0 10px rgba(255,255,255,.85);
      border:3px solid rgba(255,255,255,.9);
      background:
        radial-gradient(circle at 31% 26%,rgba(255,255,255,.95) 0 7%,rgba(255,255,255,.4) 8% 19%,transparent 20%),
        radial-gradient(circle at 71% 79%,rgba(255,255,255,.4) 0 7%,transparent 8%),
        radial-gradient(circle at 50% 46%,rgba(186,238,255,.42) 0 52%,rgba(108,196,236,.62) 100%);
      box-shadow:inset 0 0 0 2px rgba(255,255,255,.5),inset -10px -14px 22px rgba(70,160,215,.34),
        inset 10px 12px 22px rgba(255,255,255,.7),0 8px 18px rgba(31,58,95,.18);
      animation:bt-appear .55s cubic-bezier(.2,1.5,.5,1) var(--fd,0s) both,
        bt-bob var(--bobt,3.6s) ease-in-out var(--bd,.6s) infinite}
    @keyframes bt-appear{from{transform:translateY(140px) scale(.25);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
    @keyframes bt-bob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}
    .bt-b.popping{animation:bt-pop .5s ease-out forwards!important;pointer-events:none}
    @keyframes bt-pop{0%{transform:scale(1);opacity:1}55%{transform:scale(1.45);opacity:.85}100%{transform:scale(1.75);opacity:0}}
    .bt-b.puff{animation:bt-puff .55s ease-out!important}
    @keyframes bt-puff{0%{transform:scale(1)}40%{transform:scale(1.26);opacity:0}70%{transform:scale(.72);opacity:0}100%{transform:scale(1);opacity:1}}

    /* Extra soap bubbles rising during the celebration */
    .bt-partybubble{position:absolute;border-radius:50%;z-index:6;pointer-events:none;
      background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 14%,rgba(255,255,255,.32) 15% 26%,
        rgba(170,225,250,.35) 60%,rgba(120,190,230,.5));
      border:2px solid rgba(255,255,255,.85);box-shadow:inset -3px -4px 8px rgba(70,160,215,.3);
      animation:bt-partybubble 4s ease-in forwards}
    @keyframes bt-partybubble{0%{transform:translate(0,0) scale(.4);opacity:0}
      15%{opacity:.95}
      100%{transform:translate(var(--dx,0),-72vh) scale(1);opacity:0}}

    /* Water spray from the beak */
    /* Droplets have a darker blue core and white rim so they show against both water and tiles */
    .bt-drop{position:absolute;width:clamp(11px,2vh,19px);aspect-ratio:1;margin:-6px 0 0 -6px;
      border-radius:50% 50% 50% 50%/60% 60% 40% 40%;z-index:6;pointer-events:none;
      background:radial-gradient(circle at 34% 28%,#fff 0 18%,#6cc6f2 45%,#1f86c9);
      box-shadow:0 0 0 2px rgba(255,255,255,.9),0 2px 4px rgba(31,58,95,.25);
      animation:bt-drop .85s ease-out forwards}
    @keyframes bt-drop{0%{transform:translate(0,0) scale(.5);opacity:1}
      55%{transform:translate(calc(var(--dx) * .7),var(--dy)) scale(1);opacity:1}
      100%{transform:translate(var(--dx),calc(var(--dy) + 60px)) scale(.8);opacity:0}}

    /* Silly foam crown / bubble beard gag (non-interactive overlay on the duck) */
    .bt-gag{position:absolute;pointer-events:none;z-index:3;opacity:0;transform:scale(.4);transition:opacity .25s,transform .35s cubic-bezier(.3,1.6,.5,1)}
    .bt-duck.gag-crown .bt-gag-crown,.bt-duck.gag-beard .bt-gag-beard{opacity:1;transform:scale(1)}
    .bt-gag-crown{left:40%;top:-26%;width:58%;height:42%;display:flex;align-items:flex-end;justify-content:center}
    .bt-gag-crown .crown{font-family:var(--emoji);font-size:clamp(22px,min(5vh,7.5vw),44px);line-height:1;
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

    @media (prefers-reduced-motion:reduce){
      .bt-b,.bt-duck .dk,.bt-duck::after,.bt-wave,.bt-foam span,.bt-dot{animation:none!important}
      .bt-drop,.bt-partybubble{display:none}
      .bt-duck.small,.bt-gag{transition:opacity .2s}
    }
  `);

  let root, alive, timers, busy, score, target, lastTarget, fullSentence = false, foamLevel = 0, foamGag = false;
  const FOAM_THRESHOLD = 3;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);

  /* ---------- Custom sounds not in shared.js ---------- */
  // Water splash: short, bright noise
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
  // Duck quack: two short descending notes
  function quack() {
    try {
      const a = Game.audio(), t0 = a.currentTime;
      for (let i = 0; i < 2; i++) {
        const t = t0 + i * .17, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(760, t);
        o.frequency.exponentialRampToValueAtTime(360, t + .13);
        f.type = "lowpass"; f.frequency.value = 1500;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.2, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + .15);
        o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + .2);
      }
    } catch (e) {}
  }

  /* ---------- Bubbles ---------- */
  // Round five-pointed star (drawn as SVG so it looks consistent on all screens)
  const STAR = `<path d="M20 2.5l5.2 10.9 11.9 1.6-8.7 8.3 2.2 11.8L20 29.4 9.4 35.1l2.2-11.8-8.7-8.3 11.9-1.6z"/>`;
  function drawStars() {
    // On the 5th right answer, show all 5 stars until the celebration begins
    const on = busy && score > 0 && score % 5 === 0 ? 5 : score % 5;
    q(".bt-stars").innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<svg class="${i < on ? "on" : ""}" viewBox="0 0 40 38" aria-hidden="true">${STAR}</svg>`).join("");
  }

  function ask(praise) {
    if (!alive || !target || busy) return;
    const text = praise != null ? PRAISE[praise] + " " : "";
    Game.say(`${text}Pop boblen med ${WORDS[target - 1]}!`, null,
      praise != null ? [`praise-${praise}`, `bath-pop-${target}`] : `bath-pop-${target}`);
  }

  function nextRound(praise, intro) {
    if (!alive) return;
    busy = false;
    drawStars();

    // More numbers and bubbles as the child progresses
    const count = score < 5 ? 3 : score < 10 ? 4 : 5;
    const maxNum = score < 5 ? 5 : score < 10 ? 7 : 10;
    const pool = [];
    for (let n = 1; n <= maxNum; n++) pool.push(n);

    target = Game.shuffle(pool.filter(n => n !== lastTarget))[0];
    lastTarget = target;
    const nums = Game.shuffle([target, ...Game.shuffle(pool.filter(n => n !== target)).slice(0, count - 1)]);

    const layer = q(".bt-bubbles");
    layer.innerHTML = "";
    const slots = SLOTS[count];
    nums.forEach((n, i) => {
      const wrap = document.createElement("div");
      wrap.className = "bt-bubble";
      wrap.style.left = (slots[i][0] * 100) + "%";
      wrap.style.top = (slots[i][1] * 100) + "%";
      const b = document.createElement("button");
      b.className = "bt-b";
      b.textContent = n;
      b.setAttribute("aria-label", `Boble med tallet ${WORDS[n - 1]}`);
      b.style.setProperty("--fd", (i * .07).toFixed(2) + "s");
      b.style.setProperty("--bd", (.6 + i * .18).toFixed(2) + "s");
      b.style.setProperty("--bobt", (3.2 + (i % 3) * .55).toFixed(2) + "s");
      b.onclick = e => { e.stopPropagation(); tap(b, n); };
      wrap.appendChild(b);
      layer.appendChild(wrap);
    });

    if (intro) Game.say(`Hej! Lad os bade! Pop boblen med ${WORDS[target - 1]}!`, null, ["bath-hi", `bath-pop-${target}`]);
    else ask(praise);
  }

  function tap(btn, n) {
    if (!alive || busy) return;
    if (n === target) {
      busy = true;
      Game.stopTalking(); // interrupt any "Det er ..." from a previous wrong tap
      btn.classList.add("popping");
      Game.burstAt(btn, "🫧✨⭐💫");
      Game.sfx.pop(); splash(.2, .14); quack();
      score++; drawStars();
      const advance = () => { if (score % 5 === 0) party(); else nextRound(Math.random() * PRAISE.length | 0); };
      const triggered = addFoam(1, () => later(() => { if (alive) advance(); }, 350));
      later(() => { const d = q(".bt-duck"); if (d) { d.classList.remove("hop"); void d.offsetWidth; d.classList.add("hop"); } }, 300);
      if (!triggered) later(advance, 950);
      else later(() => { if (alive && busy) advance(); }, 3800);
    } else {
      // Gentle feedback: bubble puffs and returns, and the voice names the number
      btn.classList.remove("puff"); void btn.offsetWidth; btn.classList.add("puff");
      Game.tone([380, 250], .13, "triangle");
      // Full sentences ("Det er fem.") instead of splicing "Det er" + a standalone number
      Game.say(`Det er ${WORDS[n - 1]}. Pop boblen med ${WORDS[target - 1]}!`, null,
        fullSentence ? [`bath-is-${n}`, `bath-pop-${target}`] : ["bath-it-is", `num-${n}`, `bath-pop-${target}`]);
      later(() => btn.classList.remove("puff"), 620);
    }
  }

  function spray() {
    const beak = q(".bt-duck .beak"), scene = q(".bt-scene");
    if (!beak || !scene) return;
    const r = beak.getBoundingClientRect(), s = scene.getBoundingClientRect();
    // Duck faces right, so water arcs forward and up from the beak
    for (let i = 0; i < 22; i++) {
      const d = document.createElement("div");
      d.className = "bt-drop";
      d.style.left = (r.right - s.left) + "px";
      d.style.top = (r.top + r.height / 2 - s.top) + "px";
      const angle = -Math.PI * (.2 + Math.random() * .3), speed = 90 + Math.random() * 140;
      d.style.setProperty("--dx", (Math.cos(angle) * speed * 1.3).toFixed(0) + "px");
      d.style.setProperty("--dy", (Math.sin(angle) * speed).toFixed(0) + "px");
      d.style.animationDelay = (i / 22 * .3).toFixed(2) + "s";
      scene.appendChild(d);
      setTimeout(() => d.remove(), 1200);
    }
  }

  // Extra soap bubbles rising from the water during the celebration
  function partyBubbles() {
    const scene = q(".bt-scene"), water = q(".bt-water");
    if (!scene || !water) return;
    const s = scene.getBoundingClientRect(), v = water.getBoundingClientRect();
    for (let i = 0; i < 9; i++) {
      const d = document.createElement("div");
      d.className = "bt-partybubble";
      const size = 18 + Math.random() * 26;
      d.style.width = size + "px"; d.style.height = size + "px";
      d.style.left = (v.left - s.left + Math.random() * v.width) + "px";
      d.style.top = (v.top - s.top + v.height * .25) + "px";
      d.style.setProperty("--dx", ((Math.random() - .5) * 70).toFixed(0) + "px");
      d.style.animationDelay = (Math.random() * .9).toFixed(2) + "s";
      scene.appendChild(d);
      setTimeout(() => d.remove(), 5400);
    }
  }

  function party() {
    if (!alive) return;
    busy = true;
    drawStars();
    q(".bt-bubbles").innerHTML = "";
    const duck = q(".bt-duck");
    duck.classList.remove("hop"); void duck.offsetWidth; duck.classList.add("hop");
    Game.sfx.fanfare(); splash(.7, .2); quack(); spray(); partyBubbles();
    later(() => { spray(); splash(.35, .14); }, 1100);
    later(() => { spray(); splash(.35, .14); }, 2200);
    [...q(".bt-ducklings").children].forEach((d, i) => later(() => {
      d.classList.add("show");
      splash(.18, .1);
    }, 220 + i * 280));
    Game.say("Fem bobler! Sikke en fest!", null, "bath-party");
    const confetti = () => { if (alive) Game.burst(innerWidth * (.12 + Math.random() * .76), innerHeight * (.16 + Math.random() * .45), "🎉⭐🫧✨💫🎈"); };
    confetti(); confetti(); later(confetti, 500); later(confetti, 1000); later(confetti, 1600); later(confetti, 2200);
    later(() => {
      [...q(".bt-ducklings").children].forEach(d => d.classList.remove("show"));
      nextRound(Math.random() * PRAISE.length | 0);
    }, 3600);
  }

  // Foam laid out as a strip of loose white bubbles along the water surface.
  // Scales with water height so it looks consistent in landscape and portrait.
  function makeFoam() {
    const layer = q(".bt-foam");
    if (!alive || !layer) return;
    const w = layer.clientWidth, h = layer.clientHeight;
    if (!w || !h) return;
    const base = h * .5;
    layer.innerHTML = "";
    const add = (d, x, y, back) => {
      const s = document.createElement("span");
      if (back) s.className = "back";
      s.style.width = d + "px";
      s.style.height = d * (.8 + Math.random() * .34) + "px";
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.animationDelay = (-Math.random() * 6).toFixed(2) + "s";
      s.style.animationDuration = (4.5 + Math.random() * 3).toFixed(2) + "s";
      layer.appendChild(s);
    };
    // Back row: large bubbles
    const n = Math.max(4, Math.round(w / (base * .95)));
    for (let i = 0; i < n; i++)
      add(base * (1.05 + Math.random() * .55), (i / n) * (w + base) - base * .6,
        -base * .3 + Math.random() * base * .5, true);
    // Front row: smaller bubbles covering the transition to the water
    const m = Math.max(5, Math.round(w / (base * .72)));
    for (let i = 0; i < m; i++)
      add(base * (.6 + Math.random() * .55), (i / m) * (w + base) - base * .5,
        base * (.45 + Math.random() * .5), false);
    // A few tiny bubbles in front
    for (let i = 0; i < Math.max(2, m / 4 | 0); i++)
      add(base * (.3 + Math.random() * .22), Math.random() * w,
        base * (.8 + Math.random() * .3), false);
  }

  /* ---------- Foam gag (bubble beard / foam crown) ---------- */
  function clearFoamGag() {
    foamLevel = 0;
    foamGag = false;
    const duck = q(".bt-water > .bt-duck");
    if (duck) duck.classList.remove("gag-crown", "gag-beard");
  }
  function addFoam(amount = 1, onDone = null) {
    if (!alive || foamGag) return false;
    foamLevel += amount;
    if (foamLevel < FOAM_THRESHOLD) return false;
    foamGag = true;
    const duck = q(".bt-water > .bt-duck");
    if (!duck) return false;
    const isCrown = Math.random() < .5;
    duck.classList.remove("gag-crown", "gag-beard");
    duck.classList.add(isCrown ? "gag-crown" : "gag-beard");
    Game.burstAt(duck, "🫧✨");
    if (isCrown) Game.say("Wow! En fin skum-krone!", onDone, "bath-bubble-crown");
    else Game.say("Hi-hi! Se, et stort skum-skæg!", onDone, "bath-bubble-beard");
    return true;
  }

  /* ---------- Duck and ducklings markup ---------- */
  const DUCK = `<div class="dk"><div class="tail"></div><div class="torso"></div><div class="wing"></div>
    <div class="head"></div><div class="beak"></div><div class="eye"></div>
    <div class="bt-gag bt-gag-crown" aria-hidden="true"><span class="crown">👑</span><i></i><i></i><i></i><i></i></div>
    <div class="bt-gag bt-gag-beard" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>`;

  Game.register({
    id: "bathtub", name: "Badekarret", icon: "🛁", color: "var(--sky)",
    start(r) {
      Game.preload(["bath-hi", "bath-party", "bath-bubble-beard", "bath-bubble-crown",
        ...WORDS.map((_, i) => `bath-pop-${i + 1}`),
        "bath-it-is", ...WORDS.map((_, i) => `num-${i + 1}`),
        ...PRAISE.map((_, i) => `praise-${i}`)]);
      // Full "Det er ..."-sentences exist as audio files (bath-is-1 ... bath-is-10)
      fullSentence = true;
      Game.preload(WORDS.map((_, i) => `bath-is-${i + 1}`));
      root = r; alive = true; timers = []; busy = false; score = 0; target = null; lastTarget = 0; foamLevel = 0; foamGag = false;

      root.innerHTML = `<div class="bt">
        <div class="bt-top"><div class="bt-stars" aria-label="Stjerner"></div></div>
        <button class="bt-say" aria-label="Sig det igen">🔊</button>
        <div class="bt-scene">
          <div class="bt-dot" style="left:86%;top:18%;width:clamp(16px,3vh,32px);aspect-ratio:1;animation-duration:8s"></div>
          <div class="bt-dot" style="left:72%;top:8%;width:clamp(10px,2vh,20px);aspect-ratio:1;animation-duration:6s;animation-delay:-2s"></div>
          <div class="bt-dot" style="left:9%;top:56%;width:clamp(12px,2.4vh,24px);aspect-ratio:1;animation-duration:7s;animation-delay:-4s"></div>
          <div class="bt-bubbles"></div>
          <div class="bt-tub">
            <div class="bt-foot l"></div><div class="bt-foot r"></div>
            <div class="bt-body"></div>
            <div class="bt-water">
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
              <div class="bt-foam"></div>
              <div class="bt-duck">${DUCK}</div>
              <div class="bt-ducklings">
                <div class="bt-duck small" style="left:52%;bottom:30%;--sd:.9s">${DUCK}</div>
                <div class="bt-duck small" style="left:68%;bottom:16%;--sd:1.4s">${DUCK}</div>
                <div class="bt-duck small" style="left:82%;bottom:34%;--sd:.4s">${DUCK}</div>
              </div>
            </div>
            <div class="bt-soap" role="button" aria-label="Sæbe"></div>
            <div class="bt-drip"></div>
            <div class="bt-stream"></div>
            <svg class="bt-faucet" viewBox="0 0 100 100" role="button" aria-label="Vandhane">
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
          </div>
        </div>
      </div>`;

      q(".bt-say").onclick = () => ask();
      q(".bt-tub").onclick = () => ask();
      const soapBubbles = (el, n = 7) => {
        const scene = q(".bt-scene"); if (!scene || !el) return;
        const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
        for (let i = 0; i < n; i++) {
          const d = document.createElement("div"); d.className = "bt-partybubble";
          const size = 14 + Math.random() * 20;
          d.style.width = size + "px"; d.style.height = size + "px";
          d.style.left = (r.left - s.left + r.width * (.2 + Math.random() * .6)) + "px";
          d.style.top = (r.top - s.top) + "px";
          d.style.setProperty("--dx", ((Math.random() - .5) * 80).toFixed(0) + "px");
          d.style.animationDelay = (i * .06).toFixed(2) + "s";
          scene.appendChild(d); setTimeout(() => d.remove(), 4200);
        }
      };
      q(".bt-faucet").onclick = e => {
        e.stopPropagation();
        const st = q(".bt-stream");
        if (st) { st.classList.add("on"); later(() => st.classList.remove("on"), 1000); }
        splash(.45, .18);
        soapBubbles(st || q(".bt-faucet"), 8);
        clearFoamGag();
      };
      q(".bt-soap").onclick = e => {
        e.stopPropagation();
        const sb = q(".bt-soap");
        sb.classList.remove("wiggle"); void sb.offsetWidth; sb.classList.add("wiggle");
        Game.tone([660, 880, 1047], .06);
        soapBubbles(sb, 9);
        addFoam(1);
      };
      q(".bt-duck").onclick = e => {
        e.stopPropagation();
        const d = q(".bt-duck");
        d.classList.remove("hop"); void d.offsetWidth; d.classList.add("hop");
        quack(); splash(.2, .12); spray();
      };
      makeFoam();
      addEventListener("resize", makeFoam);
      // Deep links for testing (index.html?game=bathtub&deep=...):
      // "level-2" = 4 bubbles up to 7, "level-3" = 5 bubbles up to 10,
      // "party" = immediate duckling celebration, "wrong" = triggers a wrong tap after a moment.
      const deep = Game.deep || "";
      if (deep === "level-2") score = 5;
      if (deep === "level-3") score = 10;
      if (deep === "party") { score = 5; party(); return; }
      // First line greets and asks for the first number
      nextRound(null, true);
      if (deep === "wrong") later(() => {
        const wrong = [...root.querySelectorAll(".bt-b")].find(b => +b.textContent !== target);
        if (wrong) wrong.click();
      }, 900);
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      removeEventListener("resize", makeFoam);
    }
  });
})();
