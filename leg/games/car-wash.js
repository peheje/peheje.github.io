// Game: Car Wash — dirty cars drive into the wash hall, and the child washes them clean with their finger.
// The child picks a tool at the bottom (water, soap, or sponge) and rubs across the car (or taps):
// first water, then soap, then sponge. The tool does not auto-switch. With the wrong tool it still sprays
// and foams (which is fun), but the spots stay put and the voice hints which tool to pick. Each mud spot
// needs a few scrubs; when the car is clean it shines, the animal driver says thanks, and the car drives off happily.
// There are three wash tasks: whole body, wheels, and windows. The first two cars are always the whole body;
// then wheels and windows appear for more focused scrubbing.
// No lose state and no wrong order: you can spray and scrub as long as you like.
// A simple tap also counts (so the youngest children can play), and after a pause a hand hints where to rub.
// Total washed cars is saved in lk-car-wash.
(function () {
  const COLORS = [
    ["#ff5c5c", "red"], ["#4d96ff", "blue"], ["#ffc93c", "yellow"],
    ["#5cc46b", "green"], ["#b57dff", "purple"], ["#ff9f43", "orange"]
  ];
  // Drivers (emoji fallback + Noto SVG — the car is the main character)
  const DRIVERS = [
    { emoji: "🐻", img: "images/find-animal/bear.svg" },
    { emoji: "🐰", img: "images/find-animal/rabbit.svg" },
    { emoji: "🐱", img: "images/find-animal/cat.svg" },
    { emoji: "🐶", img: "images/find-animal/dog.svg" },
    { emoji: "🐷", img: "images/find-animal/pig.svg" },
    { emoji: "🐸", img: "images/find-animal/frog.svg" },
    { emoji: "🦊", img: "images/find-animal/fox.svg" },
    { emoji: "🐨", img: "images/find-animal/koala.svg" },
    { emoji: "🦁", img: "images/find-animal/lion.svg" },
    { emoji: "🐮", img: "images/find-animal/cow.svg" },
    { emoji: "🐵", img: "images/find-animal/monkey.svg" },
    { emoji: "🐔", img: "images/find-animal/hen.svg" },
    { emoji: "🐧", img: "images/find-animal/penguin.svg" },
    { emoji: "🐹", img: "images/find-animal/hamster.svg" }
  ];
  // Playful "secret dirty decal" gag: why this car arrived dirty
  const DIRTY_REASONS = [
    { id: "mud", emoji: "🟤", img: "images/car-wash/mud.svg", key: "wash-why-mud", text: "Hovsa! Bilen har kørt i en stor mudderpøl!" },
    { id: "icecream", emoji: "🍦", img: "images/car-wash/icecream.svg", key: "wash-why-icecream", text: "Hi-hi! Der sidder smeltet is på bilen!" },
    { id: "confetti", emoji: "🎊", img: "images/car-wash/confetti.svg", key: "wash-why-confetti", text: "Ej! Bilen er fuld af fest-konfetti!" },
    { id: "paws", emoji: "🐾", img: "images/car-wash/paws.svg", key: "wash-why-paws", text: "Se lige! En kat har sat mudrede poteaftryk!" }
  ];
  // The three steps: icon, Noto SVG, voice keys, and fraction of spots per zone required to advance
  const STEPS = [
    { icon: "💧", img: "images/car-wash/water.svg", audio: "wash-water", pick: "wash-pick-water", name: "wash-name-water", share: .5 },
    { icon: "🫧", img: "images/car-wash/bubbles.svg", audio: "wash-soap", pick: "wash-pick-soap", name: "wash-name-soap", share: .5 },
    { icon: "🧽", img: "images/car-wash/sponge.svg", audio: "wash-sponge", pick: "wash-pick-sponge", name: "wash-name-sponge", share: .66 }
  ];
  const UI_ICONS = {
    car: { src: "images/memory-game/car.svg", fb: "🚗" },
    pointUp: { src: "images/car-wash/point-up.svg", fb: "👆" }
  };
  const STAGE_CLS = ["wet", "foam", "gone"];
  const HITS = 3;      // how many scrubs each spot needs per step
  const COOLDOWN = 140; // ms between hits on the same spot (so a slow stroke doesn't double-count)
  // Car body path (viewBox 0 0 220 110) so spots align cleanly on top
  const BODY = "M 14 74 C 6 74 2 70 2 62 L 2 56 C 2 50 6 48 12 48 L 60 48 L 76 24 " +
    "C 80 17 87 14 95 14 L 138 14 C 146 14 152 18 156 25 L 172 48 L 198 50 " +
    "C 208 51 214 55 214 62 L 214 68 C 214 72 210 74 204 74 " +
    "L 191 74 A 23 18 0 0 0 145 74 L 79 74 A 23 18 0 0 0 33 74 Z"; // with wheel arches

  // Wash tasks: spot positions (% of car box), spot scale, and start/end voice lines.
  // Spots are split into x-axis zones so every zone must meet its share before advancing (e.g. both wheels).
  const TASKS = {
    body: {
      scale: 1,
      spots: [[14, 53], [19, 63], [26, 50], [31, 60], [38, 54], [44, 64],
              [50, 49], [56, 61], [63, 52], [69, 63], [76, 51], [83, 60]],
      zones: [38, 62],                   // front, middle, rear
      start: "wash-water", end: "wash-clean"
    },
    wheels: {
      scale: .6,
      spots: [[22, 69.5], [28.5, 74], [24.5, 77.5], [71, 69.5], [77.5, 74], [73.5, 77.5]],
      zones: [50],                       // left and right wheel
      start: "wash-wheels", end: "wash-wheels-done"
    },
    windows: {
      scale: .62,
      spots: [[36, 28], [43, 36], [38.5, 39.5], [55, 26], [67, 37], [60, 22.5], [45.5, 15.5]],
      zones: [50],                       // front and rear window
      start: "wash-windows", end: "wash-windows-done"
    }
  };

  const LINES = {
    "wash-hi": "Hej! Kan du hjælpe med at vaske bilerne? Vælg vandet, og stryg med fingeren hen over bilen!",
    "wash-red": "Se, en rød bil! Den er beskidt.",
    "wash-blue": "Se, en blå bil! Den er beskidt.",
    "wash-yellow": "Se, en gul bil! Den er beskidt.",
    "wash-green": "Se, en grøn bil! Den er beskidt.",
    "wash-purple": "Se, en lilla bil! Den er beskidt.",
    "wash-orange": "Se, en orange bil! Den er beskidt.",
    "wash-water": "Sprøjt vand på bilen!",
    "wash-wheels": "Se på hjulene! De er helt beskidte. Sprøjt vand på dem!",
    "wash-windows": "Ruderne er snavsede! Sprøjt vand på dem!",
    "wash-soap": "Nu skal der sæbe på!",
    "wash-sponge": "Skur bilen med svampen!",
    "wash-good": "Godt! Bliv bare ved!",
    "wash-clean": "Så blev bilen ren og fin!",
    "wash-wheels-done": "Sikke nogle fine hjul! Nu kan bilen køre igen.",
    "wash-windows-done": "Nu kan man se ud af ruderne! Hvor er det flot.",
    "wash-thanks": "Tak for hjælpen! Hvor er den blevet fin!",
    // Tool selection
    "wash-pick-water": "Vælg vandet! Tryk på dråben.",
    "wash-pick-soap": "Nu skal der sæbe på! Tryk på boblerne.",
    "wash-pick-sponge": "Nu skal bilen skures! Tryk på svampen.",
    "wash-name-water": "Vand!",
    "wash-name-soap": "Sæbe!",
    "wash-name-sponge": "Svamp!",
    // Playful reasons why the car is dirty
    "wash-why-mud": "Hovsa! Bilen har kørt i en stor mudderpøl!",
    "wash-why-icecream": "Hi-hi! Der sidder smeltet is på bilen!",
    "wash-why-confetti": "Ej! Bilen er fuld af fest-konfetti!",
    "wash-why-paws": "Se lige! En kat har sat mudrede poteaftryk!"
  };
  const AUDIO_KEYS = Object.keys(LINES);

  Game.css("css-car-wash", `
    .cw{position:relative;height:100%;overflow:hidden;touch-action:none;cursor:crosshair;
      --bw:min(84vw,78vh); --road:26%;
      background:linear-gradient(#9fd8f6 0%,#c8ebfd 46%,#e8f7ff 64%)}
    @media (max-aspect-ratio:1/1){.cw{--bw:min(94vw,52vh);--road:34%}}

    /* Sky, sun, and clouds */
    .cw-sun{position:absolute;right:7%;top:5%;width:clamp(58px,10vh,120px);aspect-ratio:1;border-radius:50%;pointer-events:none;
      background:radial-gradient(circle,#fff7b8 0 38%,#ffd23c 41% 58%,rgba(255,210,60,.26) 60%,rgba(255,210,60,0) 74%);
      animation:cw-glow 3.6s ease-in-out infinite alternate}
    @keyframes cw-glow{to{scale:1.07}}
    .cw-cloud{position:absolute;height:clamp(22px,4.2vh,42px);border-radius:99px;background:#fff;opacity:.95;pointer-events:none;
      animation:cw-drift 9s ease-in-out infinite alternate}
    .cw-cloud::before,.cw-cloud::after{content:"";position:absolute;background:#fff;border-radius:50%}
    .cw-cloud::before{width:46%;aspect-ratio:1;left:14%;bottom:30%}
    .cw-cloud::after{width:34%;aspect-ratio:1;right:16%;bottom:36%}
    .cw-cloud.a{width:clamp(80px,14vh,170px);top:15%;left:7%}
    .cw-cloud.b{width:clamp(58px,10vh,130px);top:30%;left:63%;animation-delay:-4s;opacity:.88}
    @keyframes cw-drift{to{translate:3vw -1.2vh}}

    /* Hills, grass, and asphalt */
    .cw-hill{position:absolute;left:-16%;right:-16%;bottom:calc(var(--road) + 8%);height:16%;pointer-events:none;
      border-radius:50% 50% 0 0/100% 100% 0 0;background:linear-gradient(#cbe9b4,#aedb92)}
    .cw-hill.b{bottom:calc(var(--road) + 5%);left:-30%;right:-2%;height:12%;background:linear-gradient(#b7e09d,#9bd07d);opacity:.95}
    .cw-ground{position:absolute;left:0;right:0;bottom:var(--road);height:16%;background:linear-gradient(#a9de88,#8ed070);pointer-events:none}
    .cw-road{position:absolute;left:0;right:0;bottom:0;height:var(--road);pointer-events:none;
      background:linear-gradient(#e3e9f0 0%,#c9d2dd 38%,#b9c3cf 100%);border-top:5px solid #f4f8fb}
    .cw-puddle{position:absolute;border-radius:50%;pointer-events:none;
      background:radial-gradient(circle at 42% 38%,#eaf7ff,#b7dcf0 70%,#9ccbe4)}

    /* Wash hall: yellow arch and two rotating brushes */
    .cw-hall{position:absolute;left:50%;bottom:calc(var(--road) - 2px);translate:-50% 0;z-index:1;pointer-events:none;
      width:min(calc(var(--bw) * 1.16),97vw);height:calc(var(--bw) * .56);
      border:calc(var(--bw) * .032) solid #ffd23c;border-bottom:0;
      border-radius:calc(var(--bw) * .3) calc(var(--bw) * .3) 0 0;
      box-shadow:inset 0 calc(var(--bw) * .012) 0 rgba(255,255,255,.5);
      /* Tiled back wall so the wash bay looks like a room and not just an arch */
      background:
        repeating-linear-gradient(90deg,rgba(31,58,95,.08) 0 2px,transparent 2px calc(var(--bw) * .07)),
        repeating-linear-gradient(0deg,rgba(31,58,95,.08) 0 2px,transparent 2px calc(var(--bw) * .07)),
        linear-gradient(#e6f5fd,#c9e6f6)}
    /* Roof sign (decorative Danish text only) */
    .cw-hall::before{content:"BILVASK";position:absolute;left:50%;bottom:calc(100% + var(--bw) * .045);translate:-50%;
      padding:.12em .7em;border-radius:.5em;background:var(--coral);color:#fff;white-space:nowrap;
      font:800 calc(var(--bw) * .05)/1.1 var(--display);letter-spacing:.06em;
      box-shadow:0 calc(var(--bw) * .008) 0 rgba(31,58,95,.18),inset 0 0 0 calc(var(--bw) * .006) rgba(255,255,255,.55)}
    /* Overhead pipe with spray nozzles */
    .cw-hall::after{content:"";position:absolute;left:18%;right:18%;top:7%;height:calc(var(--bw) * .05);
      background:
        linear-gradient(#b9c9d8,#8ea3b8) top/100% 50% no-repeat,
        repeating-linear-gradient(90deg,transparent 0 calc(var(--bw) * .045),#8ea3b8 calc(var(--bw) * .045) calc(var(--bw) * .06)) bottom/100% 50% no-repeat;
      border-radius:calc(var(--bw) * .012)}
    .cw-brush{position:absolute;bottom:calc(var(--road) - 4px);z-index:2;width:calc(var(--bw) * .105);height:calc(var(--bw) * .3);
      border-radius:42% 42% 38% 38% / 14% 14% 10% 10%;pointer-events:none;
      /* Vertical bristles on a spinning roller: side shading makes it look cylindrical */
      background:
        linear-gradient(90deg,rgba(31,58,95,.30),rgba(31,58,95,0) 32%,rgba(255,255,255,.25) 46%,rgba(31,58,95,0) 60%,rgba(31,58,95,.32)),
        repeating-linear-gradient(90deg,#5fb3e6 0 6px,#9ed6f6 6px 12px,#e4f5ff 12px 18px);
      box-shadow:inset 0 -5px 0 rgba(31,58,95,.12)}
    /* Shaft the roller hangs from */
    .cw-brush::before{content:"";position:absolute;left:50%;bottom:100%;translate:-50%;width:18%;height:calc(var(--bw) * .17);
      border-radius:4px 4px 0 0;background:linear-gradient(90deg,#8ea3b8,#c7d4e0,#8ea3b8)}
    .cw-brush.l{left:calc(50% - var(--bw) * .56)}
    .cw-brush.r{left:calc(50% + var(--bw) * .5075)}
    .cw.washer .cw-brush{animation:cw-spin .4s linear infinite}
    @keyframes cw-spin{to{background-position:0 0,18px 0}}
    /* On phones there is no room for the side brushes */
    @media (max-aspect-ratio:1/1){.cw-brush{display:none}}

    /* Soap bucket on the asphalt */
    .cw-bucket{position:absolute;left:5%;bottom:2%;width:clamp(42px,8.4vh,78px);aspect-ratio:1;pointer-events:none;z-index:2}
    .cw-bucket svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 2px rgba(31,58,95,.18))}
    /* On portrait phones the tool bar sits at the bottom, so move the bucket above it */
    @media (max-aspect-ratio:1/1){.cw-bucket{bottom:calc(14% + 4vh)}}

    /* Car */
    .cw-car{position:absolute;left:50%;bottom:calc(var(--road) - var(--bw) * .06);width:var(--bw);aspect-ratio:2/1;z-index:3;
      transform:translateX(-50%);transition:transform 1.4s cubic-bezier(.4,0,.3,1);touch-action:none}
    /* Each wheel spins clockwise around its hub because the car drives right */
    .cw-car.driving .cw-wheel{animation:cw-roll .45s linear infinite}
    @keyframes cw-roll{to{rotate:360deg}}
    .cw-inner{position:relative;width:100%;height:100%;--c:#ff5c5c}
    .cw-svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none;
      filter:drop-shadow(0 7px 6px rgba(31,58,95,.20));transition:filter .5s}
    .cw-inner.wet .cw-svg{filter:drop-shadow(0 7px 6px rgba(31,58,95,.20)) brightness(.96) saturate(1.06)}
    .cw-inner.clean .cw-svg{filter:drop-shadow(0 7px 10px rgba(31,58,95,.24)) brightness(1.06) saturate(1.12)}
    .cw-car.shiny .cw-inner{animation:cw-hop .85s cubic-bezier(.32,1.5,.5,1)}
    @keyframes cw-hop{30%{translate:0 -12%}55%{translate:0 0}72%{translate:0 -5%}}
    .cw-wheel{transform-box:fill-box;transform-origin:center}
    .cw-spots{position:absolute;inset:0;pointer-events:none}
    /* Driver sits inside the cabin: clipped to the windshield shape */
    .cw-cabin{position:absolute;left:51.4%;top:20.9%;width:18.6%;height:20%;pointer-events:none;
      clip-path:polygon(0 0,48.8% 0,62% 4%,70.7% 22.7%,100% 100%,0 100%)}
    .cw-driver{position:absolute;left:46%;top:66%;translate:-50% -50%;font-size:calc(var(--bw) * .09);
      line-height:1;pointer-events:none;transition:translate .3s}
    /* Steering wheel in front of the driver, side view */
    .cw-cabin::after{content:"";position:absolute;left:66%;top:52%;width:9%;height:58%;border-radius:50%;
      border:max(2px,calc(var(--bw) * .007)) solid #2f3542;rotate:-24deg}
    .cw-driver.happy{translate:-50% -60%;animation:cw-wave .55s ease-in-out infinite alternate}
    @keyframes cw-wave{to{rotate:14deg}}

    /* Dirt tint: dirty windows turn gray, dirty wheels get a mud ring */
    .cw-window{fill:#dff0fb;transition:fill .45s}
    .cw-inner.job-windows .cw-window{fill:#c6cdc3}
    .cw-inner.job-windows.clean .cw-window{fill:#dff0fb}
    .cw-mud{fill:none;stroke:#8b5e33;stroke-width:0;stroke-dasharray:8 10;stroke-linecap:round;transition:stroke-width .45s}
    .cw-inner.job-wheels .cw-mud{stroke-width:5}
    .cw-inner.job-wheels.clean .cw-mud{stroke-width:0}
    /* Dirt differs by task: mud on tires, grayish film on glass.
       :not(.foam) and :not(.gone) keep soap suds and cleared spots styled properly */
    .cw-spots.job-wheels .cw-spot:not(.foam):not(.gone){background:#a97a45}
    .cw-spots.job-windows .cw-spot:not(.foam):not(.gone){background:#9aa79c;box-shadow:none}

    /* Mud spot: gets wet, turns foamy, then disappears */
    .cw-spot{position:absolute;left:var(--x);top:var(--y);width:calc(var(--bw) * .062 * var(--f));aspect-ratio:1;
      translate:-50% -50%;rotate:var(--r);pointer-events:none;background:#8b5e33;
      border-radius:48% 52% 55% 45% / 54% 46% 54% 46%;
      box-shadow:inset -2px -3px 0 rgba(80,52,20,.22),0 1px 2px rgba(80,52,20,.18);
      transition:scale .28s cubic-bezier(.3,1.5,.5,1),opacity .28s,background .22s,filter .22s,box-shadow .22s}
    .cw-spot::before,.cw-spot::after{content:"";position:absolute;border-radius:50%;background:inherit}
    .cw-spot::before{width:38%;aspect-ratio:1;left:-17%;top:26%}
    .cw-spot::after{width:30%;aspect-ratio:1;right:-15%;bottom:10%}
    .cw-spot.half{scale:.82;opacity:.94}
    .cw-spot.half2{scale:.64;opacity:.85}
    .cw-spot.wet{filter:brightness(.7) saturate(.8)}
    .cw-spot.foam{background:radial-gradient(circle at 32% 28%,#fff 0 38%,#eef8ff 66%,#d2eaf8 100%);
      filter:none;scale:1.14;box-shadow:inset -4px -5px 0 rgba(150,200,225,.5),0 2px 5px rgba(31,58,95,.12)}
    .cw-spot.gone{scale:0;opacity:0}
    .cw-spot.point{animation:cw-point 1s ease-in-out infinite}
    @keyframes cw-point{50%{scale:1.2}}
    /* Playful secret dirty decal near the car */
    .cw-decal{position:absolute;left:74%;top:56%;translate:-50% -50%;font-size:calc(var(--bw) * .085);line-height:1;
      pointer-events:none;rotate:-12deg;filter:drop-shadow(0 2px 3px rgba(31,58,95,.22));
      transition:opacity .45s,scale .45s cubic-bezier(.3,1.5,.5,1)}
    .cw-inner.clean .cw-decal{opacity:0;scale:.2}

    /* Bottom tool bar: water, soap, sponge. Child picks the tool. */
    .cw-steps{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom,0px));translate:-50%;z-index:6;
      display:flex;align-items:center;gap:clamp(10px,2.2vh,22px);border-radius:999px;padding:clamp(6px,1vh,10px) clamp(10px,1.8vh,18px);
      background:rgba(255,255,255,.82);box-shadow:0 6px 0 rgba(31,58,95,.12)}
    .cw-step{position:relative;width:clamp(64px,11vh,104px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;
      font:inherit;font-size:clamp(34px,6vh,58px);line-height:1;padding:0;border:0;cursor:pointer;touch-action:manipulation;
      background:#eef6fc;box-shadow:0 5px 0 rgba(31,58,95,.18);
      transition:scale .2s,background .2s,box-shadow .2s,translate .1s}
    .cw-step:active{translate:0 3px;box-shadow:0 2px 0 rgba(31,58,95,.18)}
    .cw-step.selected{background:var(--sun);box-shadow:0 5px 0 #d9a21a,0 0 0 4px #fff;scale:1.12}
    .cw-step.done::after{content:"✓";position:absolute;right:-.15em;bottom:-.15em;width:1.25em;height:1.25em;display:grid;place-items:center;
      border-radius:50%;background:#fff;color:#3d8f4d;font-weight:800;font-size:.42em;box-shadow:0 2px 0 rgba(31,58,95,.14)}
    .cw-step.show{animation:cw-show .8s ease-in-out 4}
    @keyframes cw-show{50%{scale:1.28;box-shadow:0 5px 0 rgba(31,58,95,.18),0 0 0 8px rgba(255,210,60,.75)}}
    .cw-counter{position:absolute;left:50%;top:calc(2vh + env(safe-area-inset-top,0px));translate:-50%;z-index:5;
      display:flex;align-items:center;gap:.3em;border-radius:999px;padding:.12em .75em;background:var(--card);
      font-weight:800;font-size:clamp(20px,4vh,34px);box-shadow:0 5px 0 rgba(31,58,95,.15);pointer-events:none}
    .cw-counter b{font-variant-numeric:tabular-nums}
    .cw-img{display:block;width:1em;height:1em;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .cw-counter .cw-img{width:1.1em;height:1.1em}

    /* Tool cursor and splash particles */
    .cw-hand{position:fixed;left:0;top:0;translate:-50% -115%;font-size:clamp(34px,6.4vh,62px);line-height:1;
      pointer-events:none;z-index:9;opacity:0;scale:.6;transition:opacity .15s,scale .15s}
    .cw-hand.vis{opacity:1;scale:1}
    .cw-hand.hint{animation:cw-wave-hand 1s ease-in-out infinite}
    @keyframes cw-wave-hand{50%{scale:1.16;rotate:10deg}}
    .cw-layer{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:8}
    /* Water jet from the finger (only while spraying) */
    .cw-jet{position:fixed;left:0;top:0;width:0;height:0;z-index:7;pointer-events:none;opacity:0;transition:opacity .15s}
    .cw-jet.vis{opacity:1}
    .cw-jet::before{content:"";position:absolute;left:4px;top:-19px;width:clamp(96px,17vh,190px);height:clamp(26px,4.8vh,46px);
      clip-path:polygon(0 46%,100% 2%,100% 98%,0 54%);
      background:radial-gradient(ellipse at 0 50%,rgba(255,255,255,.98) 0 18%,rgba(205,242,255,.9) 42%,rgba(160,220,250,.5) 70%,rgba(160,220,250,0) 92%);
      mix-blend-mode:screen;
      animation:cw-jet-pulse .16s ease-in-out infinite alternate}
    @keyframes cw-jet-pulse{to{scale:.92 1.14}}
    /* Splash rings, wet marks, and soap suds that linger on the car */
    .cw-ring{position:absolute;width:34px;height:15px;border-radius:50%;border:3px solid #c4ecff;
      translate:-50% -50%;animation:cw-ring .5s ease-out forwards;pointer-events:none}
    @keyframes cw-ring{from{scale:.3;opacity:.95}to{scale:1.9;opacity:0}}
    .cw-water-layer,.cw-suds-layer{position:absolute;inset:0;pointer-events:none;transition:opacity .4s}
    .cw-water-layer.dry,.cw-suds-layer.dry{opacity:0}
    .cw-water-layer i{position:absolute;aspect-ratio:1.5;border-radius:50%;translate:-50% -50%;
      background:radial-gradient(ellipse at 45% 40%,rgba(255,255,255,.3) 0 26%,rgba(150,214,250,.24) 60%,rgba(150,214,250,0) 88%);
      animation:cw-in .25s ease-out}
    .cw-suds-layer i{position:absolute;aspect-ratio:1;border-radius:50%;translate:-50% -50%;
      background:radial-gradient(circle at 32% 28%,#fff 0 34%,#eef8ff 68%,#d8ecf8 100%);
      box-shadow:0 1px 2px rgba(31,58,95,.12);animation:cw-in .3s cubic-bezier(.3,1.5,.5,1)}
    @keyframes cw-in{from{scale:.2;opacity:0}}
    .cw-part{position:absolute;border-radius:50%;transform:translate(-50%,-50%);animation:cw-fly .7s ease-out forwards}
    .cw-part.drop{background:radial-gradient(circle at 34% 28%,#fff 0 20%,#93d9ff 46%,#3fa2dd 100%)}
    .cw-part.bubble{background:radial-gradient(circle at 32% 26%,#fff 0 32%,#eef9ff 62%,#cfe9f7 100%);border:1px solid #fff}
    @keyframes cw-fly{to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.25);opacity:0}}
    @media (prefers-reduced-motion:reduce){
      .cw-sun,.cw-cloud,.cw-car.driving .cw-wheel,.cw-car.shiny .cw-inner,.cw-spot.point,.cw-hand.hint,.cw-step.show,
      .cw-driver.happy,.cw.washer .cw-brush,.cw-jet::before{animation:none}
      .cw-car{transition:none} /* car swaps directly instead of driving in/out */
      .cw-part{animation-duration:.35s}
      .cw-water-layer i,.cw-suds-layer i{animation:none}
    }
  `);

  let root, car, inner, driver, spotsEl, decal, hand, layer, counter, jet, waterLayer, sudsLayer;
  let alive, timers, dragId, busy, step, tool = -1, wrongCount = 0, lastHintedTool = 0, praised, washed, hintT, hintEnd, spray, lastPuff, holdT, pointer;
  let lastColor = -1, lastDriver = -1, lastReason = -1, carSeq = 0;
  // Deep link for testing (Game.deep): "<task>-<step>", e.g. "wheels", "windows-soap", "sponge", "clean".
  // Task: body/wheels/windows. Step: water/soap/sponge/clean. Nothing is saved in test mode.
  let deepTask = "", deepStep = 0, testMode = false;
  let task = "body", lastTask = "", spotCount = 12, jetAngle = 0, lastRing = 0, speed = 0;
  const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); return t; };
  const all = s => [...root.querySelectorAll(s)];
  const say = k => Game.say(LINES[k] || "", null, k);
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="cw-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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
  // Wait for speech to finish (up to maxMs) before speaking the next line so nothing is cut off
  function whenQuiet(fn, maxMs) {
    const t0 = Date.now();
    const check = () => { if (Game.isTalking() && Date.now() - t0 < maxMs) later(check, 150); else fn(); };
    check();
  }

  /* ---------- Saved washed car count ---------- */
  function loadCount() {
    try { washed = (JSON.parse(localStorage.getItem("lk-car-wash") || "{}").washed | 0) || 0; }
    catch (e) { washed = 0; }
  }
  function saveCount() {
    try { localStorage.setItem("lk-car-wash", JSON.stringify({ washed })); } catch (e) {}
  }

  /* ---------- Sound: water/soap/sponge noise while touching the car ---------- */
  let noiseCache = null; // build noise buffer once so quick taps don't allocate 2s of audio each time
  function noiseBuffer(c) {
    if (noiseCache && noiseCache.c === c) return noiseCache.buf;
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .6;
    noiseCache = { c, buf };
    return buf;
  }
  function sprayOn() {
    if (spray) return;
    try {
      const c = Game.audio();
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = .8;
      bp.frequency.value = [2300, 900, 480][Math.max(0, tool)];
      const g = c.createGain(); g.gain.setValueAtTime(.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(tool === 0 ? .085 : .05, c.currentTime + .1);
      src.connect(bp).connect(g).connect(c.destination);
      src.start();
      spray = { src, g, c, bp };
    } catch (e) {}
  }
  function sprayOff() {
    if (!spray) return;
    const { src, g, c } = spray; spray = null;
    try {
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setTargetAtTime(.0001, c.currentTime, .05);
      src.stop(c.currentTime + .3);
    } catch (e) {}
  }

  /* ---------- Small particles: water droplets and soap bubbles ---------- */
  function puff(x, y, n, kind, ang) {
    if (!layer) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "cw-part " + kind;
      const s = (kind === "drop" ? 7 : 9) + Math.random() * 9;
      p.style.width = s + "px"; p.style.height = s + "px";
      p.style.left = x + "px"; p.style.top = y + "px";
      // With a direction, droplets fly in a stream; otherwise they splash in all directions
      const a = ang === undefined ? Math.random() * Math.PI * 2 : ang + (Math.random() - .5) * 1.4;
      const d = 22 + Math.random() * 58;
      p.style.setProperty("--dx", Math.cos(a) * d + "px");
      p.style.setProperty("--dy", (Math.sin(a) * d - (ang === undefined ? 42 : 8)) + "px");
      layer.appendChild(p);
      setTimeout(() => p.remove(), 750);
    }
  }

  /* ---------- Water jet, splash rings, and lingering marks on the car ---------- */
  // Coordinates in % of the car box so marks move with the car
  function inCar(x, y) {
    const r = car.getBoundingClientRect();
    return { x: (x - r.left) / r.width * 100, y: (y - r.top) / r.height * 100 };
  }
  function showJet(x, y) {
    if (!jet) return;
    jet.style.left = x + "px"; jet.style.top = y + "px";
    jet.style.rotate = jetAngle + "rad";
    jet.classList.add("vis");
  }
  function hideJet() { if (jet) jet.classList.remove("vis"); }
  function ring(x, y) {
    const now = performance.now();
    if (now - lastRing < 85 || !layer) return;
    lastRing = now;
    const d = document.createElement("i");
    d.className = "cw-ring";
    d.style.left = x + "px"; d.style.top = y + "px";
    layer.appendChild(d);
    setTimeout(() => d.remove(), 520);
  }
  // Wet marks (step 0) and soap suds (step 1) that stay until the step advances
  function addMark(el, x, y, min, max) {
    if (!el || el.childElementCount > 26) return;
    const p = inCar(x, y);
    const d = document.createElement("i");
    d.style.left = p.x.toFixed(1) + "%"; d.style.top = p.y.toFixed(1) + "%";
    d.style.width = (min + Math.random() * (max - min)).toFixed(1) + "%";
    el.appendChild(d);
  }
  function clearLayer(el) {
    if (!el || !el.childElementCount) return;
    el.classList.add("dry");
    setTimeout(() => {
      if (!el.isConnected) return;
      el.innerHTML = "";
      el.classList.remove("dry");
    }, 420);
  }
  // Big splash when a step finishes: water rinses the spots away
  function splash() {
    if (!layer || !car) return;
    const r = car.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const d = document.createElement("i");
      d.className = "cw-ring";
      d.style.left = (r.left + r.width * (.12 + Math.random() * .76)) + "px";
      d.style.top = (r.top + r.height * (.3 + Math.random() * .5)) + "px";
      layer.appendChild(d);
      setTimeout(() => d.remove(), 560);
    }
    puff(r.left + r.width * .3, r.top + r.height * .5, 8, "drop");
    puff(r.left + r.width * .7, r.top + r.height * .5, 8, "drop");
    Game.tone([880, 1240, 1560], .05, "sine");
  }

  /* ---------- Spots on the car ---------- */
  function pickTask() {
    const n = washed;
    if (n < 2) return "body";         // first cars: just wash the whole body
    if (n === 2) return "wheels";     // then introduce focused tasks
    if (n === 3) return "windows";
    const choices = ["body", "body", "wheels", "windows"];
    let j, i = 0;
    do { j = choices[(Math.random() * choices.length) | 0]; } while (j === lastTask && ++i < 8);
    return j;
  }
  function drawSpots(name) {
    const o = TASKS[name];
    spotsEl.className = "cw-spots job-" + name;
    spotsEl.innerHTML = "";
    spotCount = o.spots.length;
    o.spots.forEach(([x, y]) => {
      const b = document.createElement("i");
      b.className = "cw-spot";
      b.dataset.z = o.zones.filter(g => x >= g).length;
      b.style.setProperty("--x", (x + (Math.random() * 3 - 1.5)).toFixed(1) + "%");
      b.style.setProperty("--y", (y + (Math.random() * 3 - 1.5)).toFixed(1) + "%");
      b.style.setProperty("--f", ((0.72 + Math.random() * 0.7) * o.scale).toFixed(2));
      b.style.setProperty("--r", (Math.random() * 64 - 32).toFixed(0) + "deg");
      spotsEl.appendChild(b);
    });
  }
  // Progress per zone in the current step: [{ done, req }]
  function zones() {
    const z = {};
    all(".cw-spot").forEach(b => {
      const o = z[b.dataset.z] = z[b.dataset.z] || { n: 0, done: 0 };
      o.n++; if (b.classList.contains(STAGE_CLS[step])) o.done++;
    });
    return Object.keys(z).map(k => ({ z: k, done: z[k].done, req: Math.max(1, Math.ceil(z[k].n * STEPS[step].share)) }));
  }
  const missingZones = () => zones().filter(o => o.done < o.req);

  function updateSteps() {
    all(".cw-step").forEach((el, i) => {
      el.classList.toggle("selected", i === tool);
      el.classList.toggle("done", i < step);
    });
    const handIcon = tool >= 0 ? { src: STEPS[tool].img, fb: STEPS[tool].icon } : UI_ICONS.pointUp;
    if (hand.dataset.icon !== handIcon.src) {
      hand.dataset.icon = handIcon.src;
      setIcon(hand, handIcon.src, handIcon.fb);
    }
  }
  // Child taps a tool button
  function pickTool(i) {
    if (!alive) return;
    const changed = i !== tool;
    tool = i; wrongCount = 0;
    all(".cw-step").forEach(el => el.classList.remove("show"));
    updateSteps();
    Game.sfx.click();
    if (changed && !Game.isTalking()) say(STEPS[i].name);
    if (spray) { sprayOff(); if (dragId !== null) sprayOn(); }
    hintIn(9000);
  }
  // Show (via voice and pulsing button) which tool is needed now
  function showNeededTool() {
    if (step >= STEPS.length) return;
    const now = Date.now();
    if (now - lastHintedTool < 5000) return;
    lastHintedTool = now;
    const el = root.querySelector(`.cw-step[data-i="${step}"]`);
    if (el) { el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); }
    say(STEPS[step].pick);
  }

  /* ---------- Scrubbing with the finger ---------- */
  function showPointer(x, y) {
    pointer = { x, y };
    hand.style.left = x + "px"; hand.style.top = y + "px";
    hand.classList.add("vis");
  }

  // Hit a spot: it shrinks first, and after HITS hits it transitions to the next stage
  function hitSpot(b) {
    const now = performance.now();
    if (now - (+b.dataset.t || 0) < COOLDOWN) return 0;
    b.dataset.t = now;
    const h = (+b.dataset.h || 0) + 1;
    b.dataset.h = h;
    b.classList.remove("point"); // otherwise the hint pulse overrides the shrink
    const r = b.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    puff(x, y, (step === 2 ? 4 : 3) + Math.min(speed / 10 | 0, 3), step === 0 ? "drop" : "bubble", step === 0 ? jetAngle : undefined);
    if (step === 0) { ring(x, y); addMark(waterLayer, x, y, 8, 14); }
    else if (step === 1) addMark(sudsLayer, x, y, 2.5, 5.5);
    if (h < HITS) {
      b.classList.add(h === 1 ? "half" : "half2");
      Game.tone(step === 0 ? [360, 250] : step === 1 ? [560, 830] : [1250, 900], .045, step === 2 ? "square" : "sine");
      return 1;
    }
    b.classList.remove("half", "half2");
    b.classList.add(STAGE_CLS[step]);
    Game.tone(step === 0 ? [330, 205] : step === 1 ? [700, 980] : [1600, 1000], .05, step === 2 ? "square" : "sine");
    return 1;
  }

  function rubAt(x, y) {
    if (!alive || busy) return;
    if (tool < 0) { showNeededTool(); return; }   // no tool selected yet
    // Wrong tool: still sprays and foams, but spots remain and the voice helps
    if (tool !== step) {
      const now = Date.now();
      if (now - lastPuff > 110) {
        lastPuff = now;
        puff(x, y, 3, tool === 0 ? "drop" : "bubble", tool === 0 ? jetAngle : undefined);
        if (tool === 0) { ring(x, y); addMark(waterLayer, x, y, 7, 12); }
        else if (tool === 1) addMark(sudsLayer, x, y, 2, 4.5);
        if (++wrongCount >= 5) showNeededTool();
      }
      return;
    }
    const R = Math.max(26, car.clientWidth * .085);
    let hits = 0;
    all(".cw-spot").forEach(b => {
      if (b.classList.contains(STAGE_CLS[step])) return;
      const r = b.getBoundingClientRect();
      if (Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < R) hits += hitSpot(b);
    });
    const now = Date.now();
    if (!hits && now - lastPuff > 110) {
      lastPuff = now;
      puff(x, y, 3, step === 0 ? "drop" : "bubble", step === 0 ? jetAngle : undefined);
      if (step === 0) { ring(x, y); addMark(waterLayer, x, y, 7, 12); }
      else if (step === 1) addMark(sudsLayer, x, y, 2, 4.5);
    }
    if (hits) hintIn(9000);
    const zList = zones(), missing = zList.filter(o => o.done < o.req);
    if (!missing.length) { nextStep(); return; }
    // If one zone is done while another still has dirt, pulse a spot there right away
    if (hits && missing.length < zList.length) { hintIn(1800); pointAtMissing(missing); }
    // Gentle praise midway, only if the voice isn't already speaking
    const done = zList.reduce((s, o) => s + Math.min(o.done, o.req), 0), total = zList.reduce((s, o) => s + o.req, 0);
    if (!praised && done >= Math.ceil(total * .6)) {
      praised = true;
      if (!Game.isTalking()) say("wash-good");
    }
  }

  let pointedStep = -1;
  function pointAtMissing(missing) {
    if (pointedStep === step) return; // only once per step so it doesn't blink constantly
    pointedStep = step;
    const z = new Set(missing.map(o => o.z));
    const candidates = all(".cw-spot:not(." + STAGE_CLS[step] + ")").filter(b => z.has(b.dataset.z));
    candidates.slice(0, 2).forEach(b => { b.classList.add("point"); later(() => b.classList.remove("point"), 3500); });
  }

  function nextStep() {
    busy = true; sprayOff();
    hideJet();
    splash();
    all(".cw-spot").forEach(b => {
      b.classList.remove("half", "half2");
      b.dataset.h = 0; b.dataset.t = 0;
      b.classList.add(STAGE_CLS[step]);
    });
    step++;
    praised = false;
    updateSteps();
    if (step >= STEPS.length) { finishCar(); return; }
    if (step === 1) { inner.classList.add("wet"); clearLayer(waterLayer); } // water rinsed off
    if (step === 2) clearLayer(sudsLayer);                                  // soap rinsed off
    Game.tone([700, 940, 1240], .07, "triangle");
    hand.classList.remove("vis", "hint");
    root.classList.remove("washer");
    wrongCount = 0; lastHintedTool = Date.now(); // voice announces the next step
    later(() => {
      busy = false;
      const t = step;
      whenQuiet(() => { if (step === t) say(STEPS[t].audio); }, 2500); // let "Godt! Bliv bare ved!" finish
      if (dragId !== null) { // finger is still down: restore sound and hand (same tool)
        sprayOn();
        root.classList.add("washer");
        if (pointer) showPointer(pointer.x, pointer.y);
      }
      hintIn(9000);
    }, 850);
  }

  /* ---------- Car is clean ---------- */
  // Force-release the pointer when the car drives away so an old touch doesn't wash the next car
  function releaseAll() {
    dragId = null;
    clearInterval(holdT);
    sprayOff();
    hideJet();
    if (root) root.classList.remove("washer");
    if (hand) hand.classList.remove("vis", "hint");
  }

  function finishCar() {
    releaseAll();
    hideJet();
    clearLayer(waterLayer);
    clearLayer(sudsLayer);
    inner.classList.remove("wet");
    inner.classList.add("clean");
    car.classList.add("shiny");
    driver.classList.add("happy");
    if (!testMode) { washed++; saveCount(); }
    counter.textContent = washed;
    Game.sfx.fanfare();
    Game.burstAt(car, "✨⭐✨🌟");
    later(() => Game.burstAt(car, "✨💫⭐"), 420);
    later(() => Game.say(LINES[TASKS[task].end] + " " + LINES["wash-thanks"], null,
      [TASKS[task].end, "wash-thanks"]), 800);
    later(driveAway, 3400);
    later(nextCar, 4900);
  }

  function driveAway() {
    if (!alive) return;
    Game.tone([300, 380, 470], .09, "sine");
    later(() => { if (alive) Game.tone([640, 640], .09, "square"); }, 700);
    car.classList.add("driving");
    car.style.transform = "translateX(calc(100vw + 60%))";
    later(() => { if (alive) driver.classList.remove("happy"); }, 1200);
  }

  /* ---------- Next car drives in ---------- */
  function nextCar(first) {
    if (!alive) return;
    releaseAll();
    hideJet();
    busy = true; step = 0; tool = -1; wrongCount = 0; lastHintedTool = 0; praised = false; pointedStep = -1;
    lastTask = task;
    task = first && deepTask ? deepTask : pickTask();
    const o = TASKS[task];
    // Never the same color or driver twice in a row
    let ci, di, ri;
    do ci = (Math.random() * COLORS.length) | 0; while (ci === lastColor);
    do di = (Math.random() * DRIVERS.length) | 0; while (di === lastDriver);
    do ri = (Math.random() * DIRTY_REASONS.length) | 0; while (ri === lastReason && DIRTY_REASONS.length > 1);
    const myCarId = ++carSeq;
    lastColor = ci; lastDriver = di; lastReason = ri;
    const col = COLORS[ci];
    const drv = DRIVERS[di];
    const reason = DIRTY_REASONS[ri];
    inner.style.setProperty("--c", col[0]);
    setIcon(driver, drv.img, drv.emoji);
    if (decal) setIcon(decal, reason.img, reason.emoji);
    car.className = "cw-car";
    inner.className = "cw-inner job-" + task;
    drawSpots(task);
    clearLayer(waterLayer);
    clearLayer(sudsLayer);
    updateSteps();
    // Drive in from the left (no transition for the initial off-screen jump)
    car.style.transition = "none";
    car.style.transform = "translateX(calc(-50vw - 100%))";
    void car.offsetWidth;
    car.style.transition = "";
    car.style.transform = "translateX(-50%)";
    car.classList.add("driving");
    later(() => car.classList.remove("driving"), 1250);
    later(() => {
      busy = false;
      if (first && testMode) { jumpTo(deepStep, col, o); return; }
      if (first) {
        Game.say(LINES["wash-hi"], () => later(() => {
          if (alive && carSeq === myCarId && step === 0 && !busy && !Game.isTalking()) {
            Game.say(reason.text, null, reason.key);
            hintIn(11000);
          }
        }, 350), "wash-hi");
      } else whenQuiet(() => {     // let "Tak for hjælpen!" from the previous car finish
        if (alive && carSeq === myCarId && step === 0) {
          Game.say(LINES["wash-" + col[1]] + " " + LINES[o.start], () => later(() => {
            if (alive && carSeq === myCarId && step === 0 && !busy && !Game.isTalking()) {
              Game.say(reason.text, null, reason.key);
              hintIn(11000);
            }
          }, 350), ["wash-" + col[1], o.start]);
        }
      }, 4000);
      hintIn(14000);
    }, 1250);
  }

  // Deep link: jump straight to a step (earlier steps already cleared), or to "clean"
  function jumpTo(t, col, o) {
    for (let i = 0; i < Math.min(t, STEPS.length); i++) all(".cw-spot").forEach(b => b.classList.add(STAGE_CLS[i]));
    step = t;
    if (step >= STEPS.length) { finishCar(); return; }
    if (step >= 1) inner.classList.add("wet");
    tool = step;
    updateSteps();
    if (step === 0) Game.say(LINES["wash-" + col[1]] + " " + LINES[o.start], null, ["wash-" + col[1], o.start]);
    else say(STEPS[step].audio);
    hintIn(11000);
  }

  /* ---------- Gentle hint if the child hesitates ---------- */
  function hintIn(ms) {
    clearTimeout(hintT);
    clearTimeout(hintEnd);
    if (!alive) return;
    hintT = setTimeout(() => {
      if (!alive || busy || dragId !== null) return;
      if (tool !== step) { lastHintedTool = 0; showNeededTool(); hintIn(12000); return; }
      const missing = new Set(missingZones().map(o => o.z));
      const allOpen = all(".cw-spot:not(." + STAGE_CLS[step] + ")");
      const open = allOpen.filter(b => missing.has(b.dataset.z)).length ? allOpen.filter(b => missing.has(b.dataset.z)) : allOpen;
      if (!open.length) return;
      const b = open[(Math.random() * open.length) | 0];
      const r = b.getBoundingClientRect();
      showPointer(r.left + r.width / 2, r.top + r.height / 2);
      hand.classList.add("hint");
      b.classList.add("point");
      if (!Game.isTalking()) say(STEPS[step].audio);
      // Hide the hint hand again unless the child started washing (then it follows their finger)
      hintEnd = setTimeout(() => {
        if (!alive) return;
        b.classList.remove("point");
        hand.classList.remove("hint");
        if (dragId === null) hand.classList.remove("vis");
      }, 4200);
    }, ms);
  }

  /* ---------- Markup ---------- */
  const HTML = `
    <div class="cw">
      <div class="cw-sun"></div>
      <div class="cw-cloud a"></div>
      <div class="cw-cloud b"></div>
      <div class="cw-hill b"></div>
      <div class="cw-hill"></div>
      <div class="cw-ground"></div>
      <div class="cw-road">
        <div class="cw-puddle" style="left:14%;bottom:16%;width:9vh;height:2.6vh"></div>
        <div class="cw-puddle" style="left:74%;bottom:30%;width:6vh;height:1.9vh"></div>
        <div class="cw-puddle" style="left:46%;bottom:8%;width:11vh;height:2.2vh;opacity:.75"></div>
      </div>
      <div class="cw-bucket" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <path d="M13 46 Q50 -34 87 46" fill="none" stroke="#8ea3b8" stroke-width="5" stroke-linecap="round"/>
          <g fill="#fff" stroke="#cfe6f5" stroke-width="1.5">
            <circle cx="22" cy="41" r="10"/><circle cx="38" cy="34" r="12"/><circle cx="56" cy="31" r="13"/>
            <circle cx="72" cy="37" r="11"/><circle cx="84" cy="42" r="8"/>
            <circle cx="92" cy="20" r="5"/><circle cx="100" cy="8" r="3.4"/>
          </g>
          <path d="M11 45 H89 L81 95 Q50 101 19 95 Z" fill="#4d96ff"/>
          <path d="M11 45 H89 L81 95 Q50 101 19 95 Z" fill="url(#cw-bucket-shine)"/>
          <rect x="6" y="40" width="88" height="10" rx="5" fill="#7cb4ff"/>
          <path d="M26 58 L30 86" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>
          <defs>
            <linearGradient id="cw-bucket-shine" x1="0" x2="1">
              <stop offset="0" stop-color="#1f3a5f" stop-opacity=".22"/>
              <stop offset=".4" stop-color="#fff" stop-opacity=".12"/>
              <stop offset="1" stop-color="#1f3a5f" stop-opacity=".28"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div class="cw-hall"></div>
      <div class="cw-brush l"></div>
      <div class="cw-brush r"></div>
      <div class="cw-car">
        <div class="cw-inner">
          <svg class="cw-svg" viewBox="0 0 220 110" aria-hidden="true">
            <defs>
              <linearGradient id="cw-shine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".32"/>
                <stop offset="52%" stop-color="#fff" stop-opacity="0"/>
                <stop offset="100%" stop-color="#000" stop-opacity=".10"/>
              </linearGradient>
            </defs>
            <ellipse cx="110" cy="100" rx="96" ry="6" fill="#1f3a5f" opacity=".14"/>
            <path d="M33 74 A23 18 0 0 1 79 74 Z M145 74 A23 18 0 0 1 191 74 Z" fill="#3b4352"/>
            ${[56, 168].map(x => `<g class="cw-wheel">
              <circle cx="${x}" cy="80" r="17" fill="#2f3542"/>
              <circle cx="${x}" cy="80" r="8" fill="#e9eff6"/>
              <path d="M${x} 73 V87 M${x - 7} 80 H${x + 7}" stroke="#a9b8c9" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="${x}" cy="80" r="2.6" fill="#7d8da0"/>
              <circle class="cw-mud" cx="${x}" cy="80" r="13"/>
            </g>`).join("")}
            <path d="${BODY}" fill="var(--c)"/>
            <path d="${BODY}" fill="url(#cw-shine)"/>
            <path class="cw-window" d="M 70 45 L 82 27 C 84 24 87 23 90 23 L 107 23 L 107 45 Z"/>
            <path class="cw-window" d="M 113 45 L 113 23 L 133 23 C 137 23 140 25 142 28 L 154 45 Z"/>
            <rect x="196" y="54" width="16" height="11" rx="5" fill="#ffe9a8"/>
            <rect x="4" y="54" width="13" height="10" rx="4.5" fill="#ff9d9d"/>
            <path d="M109 48 V70" stroke="rgba(0,0,0,.10)" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="90" y="52.5" width="11" height="3.4" rx="1.7" fill="rgba(0,0,0,.18)"/>
            <rect x="127" y="52.5" width="11" height="3.4" rx="1.7" fill="rgba(0,0,0,.18)"/>
            <rect x="195" y="66" width="22" height="8" rx="4" fill="#dfe6ee"/>
            <rect x="-1" y="66" width="20" height="8" rx="4" fill="#dfe6ee"/>
            <circle cx="197" cy="66" r="2.4" fill="#fff" opacity=".55"/>
          </svg>
          <div class="cw-cabin"><div class="cw-driver">${imgTag(DRIVERS[0].img, DRIVERS[0].emoji)}</div></div>
          <div class="cw-water-layer"></div>
          <div class="cw-spots"></div>
          <div class="cw-decal" aria-hidden="true"></div>
          <div class="cw-suds-layer"></div>
        </div>
      </div>
      <div class="cw-counter"><span aria-hidden="true">${imgTag(UI_ICONS.car.src, UI_ICONS.car.fb)}</span><b>0</b></div>
      <div class="cw-steps">
        ${STEPS.map((t, i) => `<button class="cw-step" data-i="${i}" aria-label="${["Vand", "Sæbe", "Svamp"][i]}">${imgTag(t.img, t.icon)}</button>`).join("")}
      </div>
      <div class="cw-layer"></div>
      <div class="cw-jet" aria-hidden="true"></div>
      <div class="cw-hand" aria-hidden="true">${imgTag(UI_ICONS.pointUp.src, UI_ICONS.pointUp.fb)}</div>
    </div>`;

  /* ---------- Game ---------- */
  Game.register({
    id: "car-wash", name: "Bilvasken", icon: "🧼", color: "#bfe6fb",
    start(r) {
      preloadUrls([
        ...DRIVERS.map(d => d.img),
        ...DIRTY_REASONS.map(d => d.img),
        ...STEPS.map(s => s.img),
        ...Object.values(UI_ICONS).map(ic => ic.src)
      ]);
      alive = true; timers = []; busy = true; dragId = null; step = 0; praised = false;
      spray = null; lastPuff = 0; pointer = null; jetAngle = 0; clearTimeout(hintT); clearTimeout(hintEnd); clearInterval(holdT);
      loadCount();
      const dm = /^(body|wheels|windows)?-?(water|soap|sponge|clean)?$/.exec(Game.deep || "");
      testMode = !!(Game.deep && dm);
      deepTask = testMode ? dm[1] || "body" : "";
      deepStep = testMode ? ["water", "soap", "sponge", "clean"].indexOf(dm[2] || "water") : 0;
      r.innerHTML = HTML;
      root = r.querySelector(".cw");
      bindImgFallback(root);
      car = root.querySelector(".cw-car");
      inner = root.querySelector(".cw-inner");
      driver = root.querySelector(".cw-driver");
      spotsEl = root.querySelector(".cw-spots");
      decal = root.querySelector(".cw-decal");
      hand = root.querySelector(".cw-hand");
      layer = root.querySelector(".cw-layer");
      jet = root.querySelector(".cw-jet");
      waterLayer = root.querySelector(".cw-water-layer");
      sudsLayer = root.querySelector(".cw-suds-layer");
      counter = root.querySelector(".cw-counter b");
      counter.textContent = washed;
      Game.preload(AUDIO_KEYS);
      tool = -1; wrongCount = 0; lastHintedTool = 0;
      updateSteps();
      all(".cw-step").forEach((el, i) => el.addEventListener("pointerdown", e => {
        try { e.preventDefault(); } catch (err) {}
        pickTool(i);
      }));

      car.addEventListener("pointerdown", e => {
        if (!alive || busy) return;
        try { e.preventDefault(); } catch (err) {}
        dragId = e.pointerId;
        try { car.setPointerCapture(e.pointerId); } catch (err) {}
        hand.classList.remove("hint");
        root.classList.add("washer");
        if (tool >= 0) sprayOn();
        showPointer(e.clientX, e.clientY);
        if (tool === 0) showJet(e.clientX, e.clientY);
        rubAt(e.clientX, e.clientY);
        // Holding still keeps scrubbing automatically (helpful for the youngest children)
        clearInterval(holdT);
        holdT = setInterval(() => {
          if (!alive || dragId === null || !pointer) return;
          if (tool === 0) showJet(pointer.x, pointer.y);
          rubAt(pointer.x, pointer.y);
        }, 220);
      });
      car.addEventListener("pointermove", e => {
        if (dragId !== e.pointerId) return;
        try { e.preventDefault(); } catch (err) {}
        // The water jet follows finger direction, and filter frequency follows scrub speed
        const dx = e.clientX - (pointer ? pointer.x : e.clientX), dy = e.clientY - (pointer ? pointer.y : e.clientY);
        const move = Math.hypot(dx, dy);
        if (move > 3) {
          speed = move;
          jetAngle = Math.atan2(dy, dx);
          if (spray && spray.bp) {
            try {
              spray.bp.frequency.setTargetAtTime(1300 + Math.min(move, 40) * 45, spray.c.currentTime, .05);
            } catch (err) {}
          }
        }
        showPointer(e.clientX, e.clientY);
        if (tool === 0) showJet(e.clientX, e.clientY);
        rubAt(e.clientX, e.clientY);
      });
      const release = e => {
        if (dragId !== e.pointerId) return;
        dragId = null;
        clearInterval(holdT);
        sprayOff();
        hideJet();
        speed = 0; // next touch starts gently again
        root.classList.remove("washer");
        hand.classList.remove("vis", "hint");
      };
      car.addEventListener("pointerup", release);
      car.addEventListener("pointercancel", release);

      later(() => nextCar(true), 500);
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      timers = [];
      clearTimeout(hintT);
      clearTimeout(hintEnd);
      clearInterval(holdT);
      dragId = null;
      sprayOff();
      spray = null;
      hideJet();
      layer = null;
      root = null;
    }
  });
})();
