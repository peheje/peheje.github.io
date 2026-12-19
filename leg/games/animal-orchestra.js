// Game: Animal Orchestra — five animals on a stage, each with its own note in a happy pentatonic scale.
// Free play: tap the animals to make music. The 🎵 button starts "listen and repeat":
// the animals play a short melody (2 notes, later 3 and 4), and the child repeats it.
// Correct gives praise and celebration; wrong gives a gentle "Prøv igen!" and replays the melody.
// No lose state. The orchestra is conducted by a penguin with a baton.
(function () {
  // The notes form a happy C-major pentatonic scale so everything sounds good together.
  const ANIMALS = [
    { e: "🐄", ins: "🥁", img: "images/animal-orchestra/cow-drum.webp", name: "Koen", f: 261.63, type: "triangle", h: [1, .3, .12], c1: "#ffe6a1", c2: "#efb234" },
    { e: "🐈", ins: "🎻", img: "images/animal-orchestra/cat-violin.webp", name: "Katten", f: 293.66, type: "sine", h: [1, .42, .1], c1: "#cfe9ff", c2: "#5fa8dd" },
    { e: "🐕", ins: "🎺", img: "images/animal-orchestra/dog-trumpet.webp", name: "Hunden", f: 329.63, type: "triangle", h: [1, .22, .16], c1: "#ffd8c9", c2: "#ef855c" },
    { e: "🐸", ins: "🎸", img: "images/animal-orchestra/frog-guitar.webp", name: "Frøen", f: 392.0, type: "sine", h: [1, .5, .06], c1: "#d6f5c2", c2: "#6fc255" },
    { e: "🦆", ins: "🎷", img: "images/animal-orchestra/duck-saxophone.webp", name: "Anden", f: 440.0, type: "triangle", h: [1, .34, .06], c1: "#ffe1f0", c2: "#e884b6" },
  ];
  const PRAISE = ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"];
  // Background decor: floating notes and sparkles (decorative only, non-interactive)
  const NOTES = [["♪", 7, 20, 0], ["♫", 82, 12, 1.2], ["♩", 91, 36, 2.4], ["♪", 13, 44, 3.2],
    ["♫", 63, 28, 1.7], ["♬", 36, 9, 2.6], ["♪", 47, 42, 4.1], ["♩", 25, 11, 3.6]];
  const SPARKLES = [[10, 9], [23, 31], [44, 15], [57, 47], [70, 7], [87, 25], [93, 47], [31, 47], [78, 44]];
  const ICONS = {
    star: { src: "images/memory-game/star.svg", fb: "⭐" },
    sparkles: { src: "images/ice-cream-shop/sparkles.svg", fb: "✨" },
    penguin: { src: "images/find-animal/penguin.svg", fb: "🐧" },
    party: { src: "images/animal-orchestra/party-popper.svg", fb: "🎉" },
    note: { src: "images/animal-orchestra/musical-note.svg", fb: "🎵" },
    piano: { src: "images/animal-orchestra/musical-keyboard.svg", fb: "🎹" },
  };
  const FLY_ICONS = { "🎉": ICONS.party, "⭐": ICONS.star, "✨": ICONS.sparkles, "🎵": ICONS.note };

  Game.css("css-animal-orchestra", `
    .ao{height:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:clamp(3px,.9vh,10px);
      padding-block:calc(1.4vh + env(safe-area-inset-top,0px)) calc(1vh + env(safe-area-inset-bottom,0px));
      padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px));
      background:radial-gradient(120% 80% at 50% -10%,#4a3577 0%,#2b1f4f 46%,#180e2f 100%);
      color:#fff8e7;overflow:hidden}

    /* Stars and prompt (text is decorative only, voice guides the child) */
    .ao-top{display:flex;justify-content:center;align-items:center;min-height:clamp(28px,5vh,52px)}
    .ao-stars{display:flex;gap:clamp(4px,.9vw,10px);font-size:clamp(20px,3.4vh,34px);line-height:1}
    .ao-img{display:block;width:1em;height:1em;flex:none;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
    .ao-stars span{display:block;width:1em;height:1em;opacity:.26;filter:grayscale(1);transition:transform .25s,opacity .25s}
    .ao-stars span.on{opacity:1;filter:none;transform:scale(1.14)}
    .ao-prompt{text-align:center;font-weight:800;font-size:clamp(20px,4vh,44px);line-height:1.05;
      min-height:1.15em;color:#ffe9b0;text-shadow:0 3px 0 rgba(0,0,0,.35)}

    /* Stage: curtains, spotlights, and wooden floor */
    .ao-scene{position:relative;flex:1;min-height:0;overflow:hidden;border-radius:clamp(16px,2.6vh,32px);
      background:radial-gradient(90% 72% at 50% 0%,#6b4e9f 0%,#3d2b6b 46%,#241a45 100%);
      box-shadow:inset 0 0 70px rgba(0,0,0,.5),0 8px 0 rgba(0,0,0,.16)}
    .ao-beam{position:absolute;top:-4%;left:50%;width:clamp(150px,40vw,470px);height:118%;pointer-events:none;z-index:2;
      transform:translateX(-50%) rotate(var(--r));
      transform-origin:50% 0;mix-blend-mode:screen;filter:blur(6px);opacity:.9;
      clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);
      animation:ao-sway 9s ease-in-out infinite alternate}
    .ao-beam.b1{--r:-16deg;left:26%;background:linear-gradient(180deg,rgba(255,236,160,.55),rgba(255,236,160,.1) 60%,transparent 88%)}
    .ao-beam.b2{--r:0deg;left:50%;background:linear-gradient(180deg,rgba(190,235,255,.45),rgba(190,235,255,.08) 62%,transparent 88%)}
    .ao-beam.b3{--r:16deg;left:74%;background:linear-gradient(180deg,rgba(255,200,230,.5),rgba(255,200,230,.09) 60%,transparent 88%)}
    @keyframes ao-sway{from{transform:translateX(-50%) rotate(calc(var(--r) - 5deg))}
      to{transform:translateX(-50%) rotate(calc(var(--r) + 5deg))}}
    /* Background decor: drifting notes and twinkling stars */
    .ao-sky{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
    .ao-sky span{position:absolute;color:rgba(255,240,190,.3);font-size:clamp(18px,3.4vh,34px);line-height:1;
      text-shadow:0 0 14px rgba(255,230,150,.3);animation:ao-drift 15s ease-in-out infinite alternate}
    .ao-sky i{position:absolute;width:clamp(3px,.5vh,5px);aspect-ratio:1;border-radius:50%;background:#fff6cf;
      box-shadow:0 0 10px 3px rgba(255,240,180,.5);animation:ao-twinkle 3.6s ease-in-out infinite}
    @keyframes ao-drift{from{transform:translate(0,0) rotate(-6deg)}to{transform:translate(16px,-24px) rotate(9deg)}}
    @keyframes ao-twinkle{0%,100%{opacity:.85;transform:scale(1)}40%{opacity:.2;transform:scale(.65)}}
    .ao-valance{position:absolute;top:0;left:0;right:0;height:clamp(20px,4.4vh,48px);z-index:5;pointer-events:none;
      background:
        radial-gradient(circle at 50% 0,#cf2b40 0 60%,transparent 62%) 0 40%/clamp(22px,4.2vw,52px) 60% repeat-x,
        linear-gradient(#d63448 0%,#a4162a 100%) 0 0/100% 48% no-repeat;
      filter:drop-shadow(0 7px 10px rgba(0,0,0,.45))}
    /* A small bulb in each scallop of the valance (same pitch as the scallops so they align) */
    .ao-valance::after{content:"";position:absolute;left:0;right:0;top:50%;height:clamp(7px,1.3vh,13px);
      background:radial-gradient(circle closest-side,#fffbe2 0 52%,rgba(255,236,160,.55) 66%,transparent 100%) 0 0/clamp(22px,4.2vw,52px) 100% repeat-x;
      filter:drop-shadow(0 0 6px #ffd76a);opacity:.9;animation:ao-twinkle 3.2s ease-in-out infinite}
    /* Side curtains draped and tied back with gold bands; positioned behind the floor */
    .ao-curtain{position:absolute;top:0;height:84%;width:clamp(30px,7.2vw,96px);z-index:2;pointer-events:none;
      filter:drop-shadow(4px 0 8px rgba(0,0,0,.4))}
    .ao-curtain.l{left:0}
    .ao-curtain.r{right:0;transform:scaleX(-1)}
    .ao-curtain::before{content:"";position:absolute;inset:0;
      background:
        linear-gradient(90deg,rgba(0,0,0,.25),transparent 30%,transparent 70%,rgba(0,0,0,.2)),
        repeating-linear-gradient(90deg,#9c1427 0 9%,#d63a4c 9% 17%,#b72236 17% 24%);
      clip-path:polygon(0 0,100% 0,90% 10%,72% 28%,50% 47%,36% 58%,45% 66%,60% 81%,70% 100%,0 100%)}
    /* Gold tieback band */
    .ao-curtain::after{content:"";position:absolute;left:-4%;top:55.5%;width:46%;height:clamp(7px,1.5vh,14px);
      border-radius:999px;background:linear-gradient(#ffe48a,#d9a21a);box-shadow:0 2px 3px rgba(0,0,0,.35)}
    .ao-floor{position:absolute;left:-8%;right:-8%;bottom:-1%;height:42%;pointer-events:none;z-index:3;
      border-radius:50% 50% 0 0/24% 24% 0 0;
      background:
        repeating-linear-gradient(90deg,rgba(0,0,0,.09) 0 1px,transparent 1px 9%),
        linear-gradient(180deg,#aa7240 0%,#8a5526 55%,#5d3617 100%);
      box-shadow:inset 0 16px 34px rgba(0,0,0,.35)}

    /* String lights only pulse opacity (ao-twinkle also scaled them, shrinking toward the center) */
    .ao-valance::after{filter:drop-shadow(0 0 5px #ffd76a);opacity:1;animation-name:ao-glow}
    @keyframes ao-glow{0%,100%{opacity:1}45%{opacity:.55}}

    /* The five animals */
    .ao-band{position:absolute;left:0;right:0;bottom:14%;z-index:6;display:flex;align-items:flex-end;justify-content:center;
      gap:clamp(2px,1.3vw,22px);padding-inline:clamp(4px,1.6vw,18px);box-sizing:border-box}
    .ao-animal{position:relative;flex:0 1 auto;width:clamp(60px,16vmin,154px);aspect-ratio:1;background:none;padding:0;
      display:grid;place-items:center;border-radius:50%;transition:transform .12s;touch-action:manipulation}
    .ao-pad{position:absolute;inset:2%;border-radius:50%;
      background:radial-gradient(circle at 50% 28%,var(--c1),var(--c2));
      box-shadow:0 7px 0 rgba(0,0,0,.28),inset 0 -6px 0 rgba(0,0,0,.12),inset 0 6px 0 rgba(255,255,255,.28);
      transition:transform .16s,box-shadow .16s,filter .16s}
    .ao-sprite{position:relative;display:block;width:102%;height:102%;object-fit:contain;
      pointer-events:none;user-select:none;-webkit-user-drag:none;
      filter:drop-shadow(0 5px 6px rgba(0,0,0,.32));animation:ao-bob 3.2s ease-in-out infinite;animation-delay:var(--d)}
    /* Wider screens have room for bigger animals */
    @media (min-aspect-ratio:1/1){
      .ao-animal{width:min(23vmin,17.5vw,200px)}
    }
    /* On phones, keep prompt text clear of the home button */
    @media (max-width:560px){
      .ao-prompt{padding-left:clamp(46px,13vw,70px);padding-right:2px;font-size:clamp(19px,3.7vh,30px)}
      .ao-maestro{font-size:clamp(30px,5.2vh,46px)}
    }
    /* Portrait: two rows (3 + 2) so animals stay big enough for little fingers */
    @media (max-aspect-ratio:3/4){
      .ao-band{flex-wrap:wrap;align-items:center;row-gap:clamp(10px,2.4vh,22px);column-gap:clamp(6px,2.4vw,16px);bottom:7%;padding-inline:2vw}
      .ao-animal{width:min(27.5vw,150px)}
    }
    @keyframes ao-bob{50%{transform:translateY(-7%) rotate(-2deg)}}
    .ao-animal:active .ao-pad{transform:translateY(4px) scale(.97);box-shadow:0 2px 0 rgba(0,0,0,.28)}
    .ao-animal.hop .ao-sprite{animation:ao-hop .55s cubic-bezier(.3,1.5,.5,1)}
    @keyframes ao-hop{35%{transform:translateY(-34%) scale(1.14) rotate(6deg)}70%{transform:translateY(0) scale(.96)}}
    /* Animal lights up when playing in the melody; lift the whole button since sprite uses bob transform */
    .ao-animal.glow{z-index:2;transform:translateY(-10%) scale(1.13)}
    .ao-animal.glow .ao-pad{filter:brightness(1.3) saturate(1.2);
      box-shadow:0 0 0 6px #fff3c4,0 0 50px 22px rgba(255,226,120,.75),0 7px 0 rgba(0,0,0,.28)}
    @media (prefers-reduced-motion:reduce){.ao-animal.glow{transform:none}}
    .ao-animal.ok .ao-pad{box-shadow:0 0 0 6px #fff3c4,0 0 46px 18px rgba(255,240,150,.75),0 7px 0 rgba(0,0,0,.28)}
    .ao-animal.nope .ao-sprite{animation:ao-wobble .45s ease-in-out}
    @keyframes ao-wobble{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}

    /* Notes and stars flying up from the animal */
    .ao-layer{position:absolute;inset:0;z-index:7;pointer-events:none;overflow:hidden}
    .ao-fly{position:absolute;font-size:clamp(18px,2.8vh,30px);line-height:1;color:#fff6cf;
      text-shadow:0 2px 8px rgba(0,0,0,.35);animation:ao-fly 1.05s ease-out forwards}
    @keyframes ao-fly{from{opacity:1;transform:translate(0,0) scale(.7)}
      35%{opacity:1;transform:translate(calc(var(--dx)*.6),-46px) scale(1.15)}
      to{opacity:0;transform:translate(var(--dx),-112px) scale(.85)}}
    @keyframes ao-fly-calm{from{opacity:1}to{opacity:0}}

    /* Conductor and mode buttons */
    .ao-bar{position:relative;flex:none;display:flex;align-items:center;justify-content:center;
      min-height:clamp(76px,12.4vh,112px)}
    .ao-maestro{position:absolute;left:clamp(0px,1.4vw,26px);bottom:0;display:block;font-size:clamp(34px,7.2vh,62px);
      line-height:1;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
    .ao-maestro .ao-peng{display:block;animation:ao-bob 2.6s ease-in-out infinite}
    /* Small podium for the conductor so the penguin doesn't float in the corner */
    .ao-podium{display:block;width:1.25em;height:.26em;margin:-.17em -.12em 0;border-radius:.08em .08em .03em .03em;
      background:linear-gradient(180deg,#e0ad5e 0 22%,#9c6630 22% 100%);box-shadow:0 .05em 0 #5d3617,inset 0 -.04em 0 rgba(0,0,0,.2)}
    .ao-baton{position:absolute;right:2%;top:12%;width:clamp(3px,.5vh,5px);height:48%;border-radius:6px;
      background:linear-gradient(#fffbe0,#ffd24d);transform-origin:50% 100%;transform:rotate(20deg);
      box-shadow:0 0 10px #ffe58a;transition:transform .15s}
    .ao-baton::after{content:"";position:absolute;left:50%;top:-5px;width:200%;aspect-ratio:1;transform:translateX(-50%);
      border-radius:50%;background:#fff3b0}
    .ao-maestro.wave .ao-baton{animation:ao-wave .6s ease-in-out infinite}
    @keyframes ao-wave{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-26deg)}}
    .ao-maestro.bow .ao-peng{animation:ao-bow .7s ease-in-out}
    @keyframes ao-bow{40%{transform:translateY(8%) rotate(-14deg) scale(.94)}}

    .ao-buttons{display:flex;gap:clamp(10px,2.4vw,24px);align-items:center}
    .ao-play,.ao-free{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;
      min-width:clamp(100px,22vh,168px);height:clamp(62px,10.2vh,94px);padding:0 clamp(14px,3vw,30px);
      border-radius:999px;background:linear-gradient(180deg,#ffe89c,#ffc93c 56%,#eaa92a);
      box-shadow:0 7px 0 #b9820f,0 14px 26px rgba(0,0,0,.35);color:#4a2c00;
      font-weight:800;font-size:clamp(11px,1.8vh,17px);line-height:1;transition:transform .12s,box-shadow .12s}
    .ao-play .ao-note,.ao-free .ao-note{font-size:clamp(28px,5.4vh,44px);line-height:1}
    .ao-play.on .ao-note,.ao-free.on .ao-note{animation:ao-beat 1.9s ease-in-out infinite}
    /* The inactive button is light and calm */
    .ao-play:not(.on),.ao-free:not(.on){background:linear-gradient(180deg,#fffaf0,#efe3ff);box-shadow:0 7px 0 #a99bc9,0 14px 26px rgba(0,0,0,.3);color:#3d2f63}
    .ao-free:active{transform:translateY(5px)}
    .ao-play:active{transform:translateY(5px);box-shadow:0 2px 0 #b9820f,0 7px 14px rgba(0,0,0,.3)}
    @keyframes ao-beat{50%{transform:scale(1.13) rotate(-8deg)}}

    /* Party overlay after five stars */
    .ao-party{position:fixed;inset:0;z-index:9;display:grid;place-items:center;align-content:center;
      background:radial-gradient(72% 58% at 50% 46%,#8a63c9 0%,#4a3177 46%,#1d1236 100%)}
    .ao-party-stars{position:absolute;top:9%;left:50%;transform:translateX(-50%);z-index:1;display:flex;gap:.1em;
      font-size:clamp(22px,min(5.6vh,7.5vw),52px);line-height:1;white-space:nowrap;pointer-events:none}
    .ao-party-stars span{display:block;width:1em;height:1em}
    /* Spotlight cone from above onto the animals */
    .ao-party::after{content:"";position:absolute;left:50%;top:0;height:64%;width:min(96vw,980px);pointer-events:none;
      transform:translateX(-50%);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);
      background:linear-gradient(180deg,rgba(255,236,160,.42),rgba(255,236,160,.08) 80%,transparent)}
    .ao-party .ao-dance{position:relative;z-index:1;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;
      gap:clamp(6px,2vw,26px);width:min(100%,1000px);padding-inline:max(12px,env(safe-area-inset-left,0px));box-sizing:border-box;
      font-size:clamp(44px,min(13vh,24vw),116px)}
    /* Animals dancing on a round wooden stage floor */
    .ao-party .ao-dance::before{content:"";position:absolute;z-index:-1;left:2%;right:2%;bottom:-.38em;height:.78em;border-radius:50%;
      background:radial-gradient(60% 70% at 50% 40%,rgba(255,230,150,.55),transparent 70%),
        repeating-linear-gradient(90deg,rgba(0,0,0,.1) 0 2px,transparent 2px 9%),
        linear-gradient(180deg,#b57a45,#8a5526 60%,#5d3617);
      box-shadow:0 10px 0 #4a2a10,0 22px 40px rgba(0,0,0,.45)}
    .ao-party b{display:block;font-size:1em;line-height:1;animation:ao-dance 1s ease-in-out infinite;
      filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))}
    .ao-party-img{display:block;width:1.18em;height:1.18em;object-fit:contain;
      pointer-events:none;user-select:none;-webkit-user-drag:none}
    @keyframes ao-dance{50%{transform:translateY(-26%) rotate(8deg) scale(1.08)}}

    .ao-top.hidden{visibility:hidden}
    /* Phone: narrower buttons and room for the penguin on the left */
    @media (orientation:portrait){.ao-buttons{margin-left:clamp(44px,13vw,66px)}
      .ao-play,.ao-free{min-width:0;width:clamp(108px,34vw,160px);padding:0 8px}}
    @media (prefers-reduced-motion:reduce){
      .ao-beam,.ao-sprite,.ao-maestro .ao-peng,.ao-play .ao-note,.ao-free .ao-note,.ao-baton,.ao-sky span,.ao-sky i,.ao-valance::after{animation:none}
      .ao-animal.hop .ao-sprite,.ao-animal.nope .ao-sprite,.ao-party b{animation:none}
      .ao-fly{animation:ao-fly-calm 1.2s ease-out forwards}
    }
  `);

  let root, alive, timers, animals, mode, melody, pos, score, seq, live, roundId, conductorTimer;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = s => root.querySelector(s);
  const inParty = () => mode === "party";
  const preloadedImgs = new Set();
  const preloadUrls = urls => urls.forEach(u => {
    if (!u || preloadedImgs.has(u)) return;
    preloadedImgs.add(u);
    const im = new Image(); im.src = u;
  });
  const imgTag = (src, fb, cls = "") =>
    `<img class="ao-img${cls ? " " + cls : ""}" src="${src}" data-fb="${fb}" alt="" draggable="false">`;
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

  /* ---------- Sound: a pleasant musical note per animal ---------- */
  function stopNotes() {
    live.forEach(o => { try { o.stop(0); } catch (e) {} });
    live.clear();
  }

  // Play animal #i, optionally offset by `when` seconds (for melodies). Duration and volume are configurable.
  function playNote(i, when = 0, dur = .6, vol = .24) {
    const aData = ANIMALS[i]; if (!aData) return;
    try {
      const a = Game.audio(), t = a.currentTime + Math.max(0, when) + .02;
      const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2800;
      const out = a.createGain();
      out.gain.setValueAtTime(.0001, t);
      out.gain.exponentialRampToValueAtTime(vol, t + .018);
      out.gain.exponentialRampToValueAtTime(.0001, t + dur);
      out.connect(lp).connect(a.destination);
      // Fundamental plus a couple of overtones gives each animal its own timbre.
      aData.h.forEach((amp, n) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = aData.type;
        o.frequency.setValueAtTime(aData.f * (n + 1), t);
        o.frequency.linearRampToValueAtTime(aData.f * (n + 1) * 1.006, t + .09);
        g.gain.value = amp;
        o.connect(g).connect(out);
        o.start(t); o.stop(t + dur + .12);
        live.add(o);
        o.onended = () => live.delete(o);
      });
    } catch (e) {}
  }

  /* ---------- Small visual effects ---------- */
  function hop(el) {
    if (!el) return;
    el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop");
    later(() => el.classList.remove("hop"), 600);
  }

  function fly(el, chars = "♪♫🎵") {
    const layer = q(".ao-layer"); if (!layer || !el) return;
    const r = el.getBoundingClientRect(), s = layer.getBoundingClientRect();
    const n = 1 + (Math.random() * 2 | 0);
    for (let k = 0; k < n; k++) {
      const d = document.createElement("span");
      d.className = "ao-fly";
      const glyphs = [...chars]; // emoji like 🎵 are surrogate pairs, so split properly
      const glyph = glyphs[Math.random() * glyphs.length | 0], icon = FLY_ICONS[glyph];
      if (icon) setIcon(d, icon); else d.textContent = glyph;
      d.style.left = (r.left - s.left + r.width * (.2 + Math.random() * .6)) + "px";
      d.style.top = (r.top - s.top + r.height * .12) + "px";
      d.style.setProperty("--dx", (Math.random() * 70 - 35).toFixed(0) + "px");
      d.style.animationDelay = (k * 80) + "ms";
      layer.appendChild(d);
      later(() => d.remove(), 1200 + k * 80);
    }
  }

  function glow(i, ms = 460) {
    const el = animals[i]; if (!el) return;
    el.classList.add("glow");
    later(() => el.classList.remove("glow"), ms);
  }

  function clearMarks() {
    animals.forEach(el => el.classList.remove("glow", "ok", "nope", "hop"));
    q(".ao-maestro").classList.remove("wave", "bow");
  }

  function setPrompt(t) { q(".ao-prompt").textContent = t; }

  // Show which mode is active and hide stars in free play
  function updateModeUI() {
    const free = mode === "free";
    q(".ao-free").classList.toggle("on", free);
    q(".ao-play").classList.toggle("on", !free);
    q(".ao-top").classList.toggle("hidden", free);
  }

  // Free play: just tap the animals to make music. Any ongoing melody round stops cleanly.
  function startFreePlay() {
    if (!alive) return;
    roundId++; seq++;           // invalidate pending timers and voice callbacks from listen-and-repeat
    stopNotes(); clearMarks();
    root.querySelectorAll(".ao-party").forEach(p => p.remove());
    const wasFree = mode === "free";
    mode = "free";
    setPrompt("Tryk på dyrene!");
    updateModeUI();
    Game.sfx.click();
    if (!wasFree) Game.say("Nu spiller vi frit! Tryk på dyrene.", null, "orchestra-free");
  }

  function drawStars() {
    const on = inParty() && score > 0 && score % 5 === 0 ? 5 : score % 5;
    const el = q(".ao-stars");
    el.innerHTML = Array.from({ length: 5 },
      (_, i) => `<span class="${i < on ? "on" : ""}">${imgTag(ICONS.star.src, ICONS.star.fb)}</span>`).join("");
    bindImgFallback(el);
  }

  // Speak a line and proceed when done — or after a fallback timeout if interrupted.
  function sayThen(text, keys, ms, fn) {
    const mine = ++seq; let done = false;
    const run = () => { if (done || !alive || mine !== seq) return; done = true; fn(); };
    Game.say(text, run, keys);
    later(run, ms);
  }

  /* ---------- Melody ---------- */
  const noteCount = () => score < 2 ? 2 : score < 4 ? 3 : 4;

  function createMelody() {
    const n = noteCount(), m = [];
    for (let i = 0; i < n; i++) {
      let k = Math.random() * ANIMALS.length | 0;
      // At most two identical notes in a row so the melody feels musical
      if (i >= 2 && m[i - 1] === k && m[i - 2] === k) k = (k + 1 + (Math.random() * (ANIMALS.length - 1) | 0)) % ANIMALS.length;
      m.push(k);
    }
    if (m.every(x => x === m[0])) m[m.length - 1] = (m[0] + 2) % ANIMALS.length;
    return m;
  }

  // Play the melody with glowing animals, then hand the turn to the child.
  function playMelody() {
    if (!alive) return;
    stopNotes();
    mode = "listen"; pos = 0;
    const mine = roundId;
    setPrompt("Lyt godt efter!");
    q(".ao-maestro").classList.add("wave");
    const gap = .62, start = .12;
    melody.forEach((i, k) => {
      playNote(i, start + k * gap, .58);
      later(() => { if (roundId === mine) { glow(i, 430); fly(animals[i]); } }, (start + k * gap) * 1000);
    });
    later(() => {
      if (!alive || roundId !== mine) return;
      q(".ao-maestro").classList.remove("wave");
      mode = "answer"; pos = 0;
      setPrompt("Spil det efter!");
      Game.say("Spil det efter!", null, "orchestra-repeat");
    }, (start + melody.length * gap) * 1000 + 140);
  }

  // Start a new "listen and repeat" turn: voice announces before the melody plays.
  function startListen() {
    if (!alive) return;
    stopNotes(); clearMarks();
    mode = "listen"; pos = 0;
    updateModeUI();
    setPrompt("Lyt godt efter!");
    drawStars();
    Game.sfx.click();
    sayThen("Lyt godt efter!", "orchestra-listen", 2300, playMelody);
  }

  function nextRound() {
    melody = createMelody();
    startListen();
  }

  /* ---------- Child input ---------- */
  function tapAnimal(i, el) {
    if (!alive) return;
    playNote(i);
    hop(el);
    fly(el);
    if (mode === "free") {
      // The penguin conducts along while the child plays
      const m = q(".ao-maestro");
      m.classList.add("wave");
      clearTimeout(conductorTimer);
      conductorTimer = setTimeout(() => alive && mode === "free" && m.classList.remove("wave"), 900);
      return;
    }
    if (mode === "answer") checkAnswer(i, el);
  }

  function checkAnswer(i, el) {
    if (mode !== "answer") return;
    if (melody[pos] === i) {
      pos++;
      el.classList.add("ok");
      later(() => el.classList.remove("ok"), 520);
      if (pos >= melody.length) {
        // Lock immediately so an extra tap isn't treated as wrong
        mode = "pause";
        later(win, 240);
      }
    } else {
      mode = "pause";
      el.classList.add("nope");
      later(() => el.classList.remove("nope"), 520);
      later(() => Game.sfx.wrong(), 160);
      setPrompt("Prøv igen!");
      // Gentle feedback, then replay the same melody.
      sayThen("Prøv igen!", "orchestra-try-again", 2000, playMelody);
    }
  }

  function win() {
    if (!alive || mode !== "pause") return;
    mode = "party"; score++;
    drawStars();
    setPrompt("Sikke et orkester!");
    Game.sfx.fanfare();
    q(".ao-maestro").classList.remove("wave");
    q(".ao-maestro").classList.add("bow");
    animals.forEach((el, k) => {
      later(() => hop(el), k * 80);
      later(() => { fly(el, "🎉⭐✨"); Game.burstAt(el, "🎉✨🎵⭐"); }, 90 + k * 80);
    });
    // Praise comes right after the fanfare (~0.85 s) so the voice isn't drowned out
    const praiseIdx = score % 5;
    later(() => { if (mode === "party") Game.say(PRAISE[praiseIdx], null, "praise-" + praiseIdx); }, 850);
    later(() => {
      if (!alive || mode !== "party") return;
      q(".ao-maestro").classList.remove("bow");
      if (score % 5 === 0) party(); else nextRound();
    }, 3000);
  }

  function party() {
    const p = document.createElement("div");
    p.className = "ao-party";
    const stars = Array.from({ length: 5 }, () => `<span>${imgTag(ICONS.star.src, ICONS.star.fb)}</span>`).join("");
    p.innerHTML = `<div class="ao-party-stars" aria-hidden="true">${stars}</div><div class="ao-dance">${
      Game.shuffle(ANIMALS.slice()).map((a, i) =>
        `<b style="animation-delay:${(i * .11).toFixed(2)}s"><img class="ao-party-img" src="${a.img}" alt="" draggable="false" aria-hidden="true"></b>`).join("")}</div>`;
    bindImgFallback(p);
    root.appendChild(p);
    Game.sfx.fanfare();
    const mine = roundId;
    // Wait for fanfare to finish before speaking
    later(() => { if (roundId === mine) Game.say("Fem stjerner! Sikke en koncert!", null, "orchestra-party"); }, 850);
    const confetti = () => {
      if (!alive) return;
      Game.burst(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.15 + Math.random() * 0.5), "🎉⭐🎈✨🎊🎵");
    };
    confetti(); later(confetti, 550); later(confetti, 1100); later(confetti, 1650);
    // Child can tap for more confetti — or just wait and the party moves on automatically.
    p.onpointerdown = e => {
      Game.sfx.pop();
      Game.burst(e.clientX, e.clientY, "🎉⭐🎈✨🎊🎵");
    };
    later(() => {
      p.remove();
      if (roundId !== mine) return; // switched to free play meanwhile
      score = 0; drawStars();       // party ended, start fresh with two notes
      if (alive) nextRound();
    }, 4200);                       // voice line (2.5 s) needs time to finish after fanfare
  }

  Game.register({
    id: "animal-orchestra", name: "Dyre-orkester", icon: "🎺", color: "#ffd6a5",
    start(r) {
      preloadUrls(Object.values(ICONS).map(ic => ic.src));
      Game.preload(["orchestra-hi", "orchestra-listen", "orchestra-repeat", "orchestra-try-again",
        "orchestra-free", "orchestra-party", "praise-0", "praise-1", "praise-2", "praise-3", "praise-4"]);
      root = r; alive = true; timers = []; live = new Set();
      mode = "free"; melody = []; pos = 0; score = 0; seq = 0; roundId = 0; conductorTimer = 0;

      const decor = NOTES.map(([c, x, y, d]) =>
        `<span style="left:${x}%;top:${y}%;animation-delay:${d}s">${c}</span>`).join("")
        + SPARKLES.map(([x, y], i) =>
          `<i style="left:${x}%;top:${y}%;animation-delay:${(i * .37).toFixed(1)}s"></i>`).join("");

      root.innerHTML = `<div class="ao">
        <div class="ao-top"><div class="ao-stars" aria-label="Stjerner"></div></div>
        <div class="ao-prompt">Tryk på dyrene!</div>
        <div class="ao-scene">
          <div class="ao-beam b1"></div><div class="ao-beam b2"></div><div class="ao-beam b3"></div>
          <div class="ao-sky" aria-hidden="true">${decor}</div>
          <div class="ao-curtain l"></div><div class="ao-curtain r"></div>
          <div class="ao-valance"></div>
          <div class="ao-floor"></div>
          <div class="ao-band"></div>
          <div class="ao-layer"></div>
        </div>
        <div class="ao-bar">
          <div class="ao-maestro" aria-hidden="true">
            <span class="ao-baton"></span>
            <span class="ao-peng">${imgTag(ICONS.penguin.src, ICONS.penguin.fb)}</span>
            <span class="ao-podium"></span>
          </div>
          <div class="ao-buttons">
            <button class="ao-free on" aria-label="Spil frit">
              <span class="ao-note">${imgTag(ICONS.piano.src, ICONS.piano.fb)}</span><span>Spil frit</span>
            </button>
            <button class="ao-play" aria-label="Lyt og spil efter">
              <span class="ao-note">${imgTag(ICONS.note.src, ICONS.note.fb)}</span><span>Lyt og spil efter</span>
            </button>
          </div>
        </div></div>`;
      bindImgFallback(root);

      const band = q(".ao-band");
      animals = ANIMALS.map((d, i) => {
        const b = document.createElement("button");
        b.className = "ao-animal";
        b.setAttribute("aria-label", d.name);
        b.style.setProperty("--d", (i * .23).toFixed(2) + "s");
        b.style.setProperty("--c1", d.c1);
        b.style.setProperty("--c2", d.c2);
        b.innerHTML = `<span class="ao-pad"></span><img class="ao-sprite" src="${d.img}" alt="" draggable="false" aria-hidden="true">`;
        b.onclick = () => tapAnimal(i, b);
        band.appendChild(b);
        return b;
      });

      q(".ao-play").onclick = () => {
        if (!alive) return;
        if (mode === "free" || mode === "party" || !melody.length) melody = createMelody();
        startListen();        // mid-round: replays the same melody as help
      };
      q(".ao-free").onclick = startFreePlay;
      q(".ao-prompt").onclick = () => { if (alive && mode === "answer") startListen(); };
      drawStars(); updateModeUI();

      // Deep links for testing: listen, answer, answer-3 (three stars), won, party
      const deep = Game.deep || "", m = /^answer(?:-(\d))?$/.exec(deep);
      if (deep === "listen") { melody = createMelody(); startListen(); }
      else if (m) {
        score = Math.min(4, +(m[1] || 0)); melody = createMelody();
        mode = "answer"; updateModeUI(); drawStars(); setPrompt("Spil det efter!");
      }
      else if (deep === "won") { melody = createMelody(); mode = "pause"; updateModeUI(); drawStars(); later(win, 200); }
      else if (deep === "party") { score = 5; mode = "party"; updateModeUI(); drawStars(); setPrompt("Sikke et orkester!"); party(); }
      else Game.say("Hej! Tryk på dyrene, og lav musik!", null, "orchestra-hi");
    },
    stop() {
      alive = false;
      timers.forEach(clearTimeout);
      clearTimeout(conductorTimer);
      stopNotes();
      try { Game.stopTalking(); } catch (e) {}
    }
  });
})();
