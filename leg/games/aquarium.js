// Game: Aquarium — a living aquarium. Tap near the water surface to sprinkle food; the fish race for the flakes,
// and after ten flakes a young fish grows big. Golden bubbles give pearls: five pearls open the treasure chest, and a new
// sea creature swims out into a spotlight. Each creature has its own trick when tapped. The aquarium book shows all 15,
// and the sun/moon button switches to night so the fish sleep and the anglerfish and jellyfish glow.
// When an adult has been full a few times, it lays an egg; tap the egg and a little baby hatches and follows its parent.
// Water, light, and creatures are drawn on one canvas; buttons, pearls, and the book are regular DOM elements on top.
(function () {
  const IMG_DIR = "images/aquarium/";
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;
  const GROW_FLAKES = 10; // flakes before a young fish grows big
  // Full: after FULL_FLAKES flakes a fish is full for about NAP_SEC seconds. It keeps swimming and playing (little hearts above it,
  // tricks still work), but ignores food so other fish get a chance and you can't grow everyone big in a few minutes.
  // No forced sleep or wait timer. Time follows the real clock and is saved (state.nap).
  const FULL_FLAKES = 2, NAP_SEC = 40;
  const isFull = f => f.napUntil > Date.now();
  const PEARLS_NEEDED = 5; // pearls before the chest opens
  // Babies: when an adult has been full EGG_FULLS times, it lays an egg on the sand. Tap the egg and a little baby hatches
  // and swims behind its parent. At most one baby per species. Babies stay small (on purpose) and can be fed.
  // The dolphin and whale don't lay eggs; their baby arrives in a big bubble instead.
  const EGG_FULLS = 3, BABY_SCALE = .78;
  const LIVE_BIRTH = new Set(["dolphin", "whale"]);
  // Calm aquarium: when there are many creatures, some occasionally swim off-screen and return later,
  // so there are at most ~MAX_VISIBLE swimmers on screen at once. Crab, starfish, and jellyfish stay (and don't count).
  const MAX_VISIBLE = { wide: 6, narrow: 4 };
  const STAYERS = new Set(["crab", "starfish", "jellyfish"]);
  // Voice only helps beginners: once BEGINNER_COUNT species are found, repeated helper lines stop.
  const BEGINNER_COUNT = 6;
  const isAway = f => !!(f.out && f.out.gone && !f.out.returning);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const spring = t => { const c = 1.7; t = clamp(t, 0, 1); return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
  const bump = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);
  const wrapAngle = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- Creatures ---------- */
  // The order is also the discovery order: the first three are present from the start.
  // size: largest dimension relative to base size (adult). speed: swim speed. zone: preferred depth (0 = surface, 1 = bottom).
  // mouth: where the mouth is in the sprite (fraction from center, sprite faces left). front: sprite faces us (never flipped).
  const SPECIES = [
    { id: "clownfish", name: "Klovnfisk", def: "klovnfisken", isFish: 1, size: 1, speed: .55, kind: "fish", zone: [.15, .8], mouth: [.42, .1] },
    { id: "goldfish", name: "Guldfisk", def: "guldfisken", isFish: 1, size: 1, speed: .45, kind: "fish", zone: [.1, .75], mouth: [.43, .08] },
    { id: "crab", name: "Krabbe", def: "krabben", size: .85, speed: .4, kind: "crab", front: 1, mouth: [0, 0] },
    { id: "pufferfish", name: "Kuglefisk", def: "kuglefisken", isFish: 1, size: .95, speed: .32, kind: "fish", zone: [.2, .8], mouth: [.4, .12] },
    { id: "starfish", name: "Søstjerne", def: "søstjernen", size: .72, speed: .05, kind: "starfish", front: 1, mouth: [0, 0] },
    { id: "jellyfish", name: "Vandmand", def: "vandmanden", size: .9, speed: .14, kind: "jellyfish", front: 1, glows: 1, zone: [.05, .6], mouth: [0, 0] },
    { id: "sea-turtle", name: "Havskildpadde", def: "havskildpadden", size: 1.3, speed: .28, kind: "turtle", zone: [.15, .7], mouth: [.44, .02] },
    { id: "tang", name: "Kirurgfisk", def: "kirurgfisken", isFish: 1, size: 1.05, speed: .7, kind: "fish", zone: [.1, .85], mouth: [.42, .05] },
    { id: "octopus", name: "Blæksprutte", def: "blæksprutten", size: 1.05, speed: .4, kind: "octopus", front: 1, zone: [.5, 1], mouth: [0, .1] },
    { id: "seahorse", name: "Søhest", def: "søhesten", isFish: 1, size: .85, speed: .15, kind: "seahorse", zone: [.3, .85], mouth: [.3, -.25] },
    { id: "anglerfish", name: "Lysfisk", def: "lysfisken", isFish: 1, size: 1, speed: .28, kind: "fish", glows: 1, zone: [.55, .95], mouth: [.36, .1] },
    { id: "manta-ray", name: "Rokke", def: "rokken", isFish: 1, size: 1.35, speed: .42, kind: "ray", zone: [.5, .95], mouth: [.4, .05] },
    { id: "dolphin", name: "Delfin", def: "delfinen", size: 1.4, speed: .95, kind: "dolphin", zone: [.05, .55], mouth: [.46, .05] },
    { id: "shark", name: "Haj", def: "hajen", isFish: 1, size: 1.5, speed: .6, kind: "fish", zone: [.2, .75], mouth: [.42, .15] },
    { id: "whale", name: "Hval", def: "hvalen", size: 1.9, speed: .28, kind: "whale", zone: [.05, .45], mouth: [.44, .15] },
  ];
  const BY_ID = Object.fromEntries(SPECIES.map(a => [a.id, a]));
  // Real Danish facts for the aquarium book. Tap a discovered creature in the book: the voice reads one fact, next tap reads the next.
  // Audio files: audio/fact-<species>-<n>.mp3 (n from 0). Falls back to browser Danish TTS if missing.
  const FACTS = {
    clownfish: ["Klovnfisken bor i en søanemone. Anemonen brænder andre fisk, men klovnfisken har et slimlag, der beskytter den.",
      "Klovnfisken er ikke ret stor. Den er cirka så lang som din hånd.",
      "I en klovnfiskefamilie er den største fisk altid moren."],
    goldfish: ["Guldfisken har ingen mave. Maden går direkte ned i tarmen.",
      "Guldfisk kan huske ting i mange måneder. Nogle kan lære at komme, når man skal fodre dem.",
      "Guldfisk kommer oprindeligt fra Kina, og nogle bliver over tyve år gamle."],
    crab: ["Krabben går sidelæns.",
      "Krabben har ti ben. De to forreste er store klosakse.",
      "Når krabben vokser, smider den sit gamle skjold og får et nyt. Ved stranden i Danmark kan du finde strandkrabber."],
    pufferfish: ["Når kuglefisken bliver bange, pumper den sig op med vand og bliver rund som en bold.",
      "Kuglefisken er giftig, så de fleste andre dyr lader den være.",
      "Kuglefisken har fire store tænder, som kan knuse muslinger og snegle."],
    starfish: ["Søstjernen har fem arme. Hvis den mister en arm, kan den gro en ny.",
      "Søstjernen har et lille øje for enden af hver arm.",
      "Søstjernen har ingen hjerne. Du kan finde søstjerner ved stranden i Danmark."],
    jellyfish: ["Vandmanden er næsten kun lavet af vand.",
      "Vandmanden har ingen hjerne, intet hjerte og ingen knogler.",
      "I Danmark findes der en rød vandmand, der hedder brandmand. Den kan brænde, så den må man ikke røre ved."],
    "sea-turtle": ["Havskildpadden kan ikke trække hovedet ind i skjoldet, sådan som skildpadder på land kan.",
      "Havskildpadden lægger sine æg i sandet på en strand. Når ungerne kommer ud, kravler de selv ned til havet.",
      "Havskildpadden kan holde vejret i flere timer, når den sover under vandet."],
    tang: ["Kirurgfisken har en skarp torn ved halen, ligesom en lille kniv. Det er derfor, den hedder kirurgfisk.",
      "Kirurgfisken spiser alger og hjælper med at holde koralrevet rent.",
      "Kirurgfisken bor i varme have ved koralrev."],
    octopus: ["Blæksprutten har otte arme med sugekopper, så den kan holde fast.",
      "Blæksprutten har tre hjerter, og dens blod er blåt.",
      "Blæksprutten kan skifte farve, og den sprøjter blæk, når den vil gemme sig."],
    seahorse: ["Søhesten er en fisk, selv om den ligner en lille hest.",
      "Hos søhesten er det far, der bærer ungerne i en lomme på maven.",
      "Søhesten holder fast i tang med halen, så den ikke flyder væk."],
    anglerfish: ["Lysfisken bor dybt nede i havet, hvor der er helt mørkt.",
      "Lysfisken har en lille lampe på hovedet. Lyset lokker små dyr hen til dens mund.",
      "Lyset i lampen bliver lavet af bittesmå bakterier."],
    "manta-ray": ["Rokken svømmer ved at blafre med sine store, flade finner, som om den flyver.",
      "Rokken har munden på undersiden af kroppen, så den kan spise ting på bunden.",
      "Rokken er i familie med hajen. Den har ingen knogler, men brusk, ligesom dine ører."],
    dolphin: ["Delfinen er ikke en fisk. Den skal op til overfladen for at trække vejret gennem et hul på hovedet.",
      "Delfiner snakker med hinanden med klik og fløjt.",
      "Når delfinen sover, hviler den kun den ene halvdel af hjernen ad gangen."],
    shark: ["Hajen får nye tænder hele livet. Når en tand falder ud, kommer der en ny.",
      "Hajen har ingen knogler. Dens skelet er lavet af brusk, ligesom dine ører.",
      "Den største fisk i verden er hvalhajen. Den er længere end en bus, men den spiser kun bittesmå dyr."],
    whale: ["Blåhvalen er det største dyr, der nogensinde har levet. Den er større end alle dinosaurerne.",
      "Hvalen trækker vejret gennem et pustehul på toppen af hovedet. Når den puster ud, sprøjter det vand op.",
      "Hvalen er ikke en fisk. Hvalungen drikker mælk fra sin mor."],
  };
  const factIdx = {};
  // A fact must not be interrupted by short lines (pearl count, hints). factEnd is an upper bound for when it finishes (~80 ms per char
  // + padding), and resets when speech actually ends. Short lines are skipped or wait while a fact is being read.
  let factEnd = 0;
  const factPlaying = () => factEnd > Date.now() && Game.isTalking();
  const markFact = text => { factEnd = Date.now() + 1500 + text.length * 80; };
  const STARTERS = SPECIES.slice(0, 3).map(a => a.id);
  // Fixed anchor points in sprites (fraction of width and height, sprite faces left)
  const ANCHORS = {
    "anglerfish-baby": [.17, .3], "anglerfish-adult": [.09, .42], // lantern
    "whale-baby": [.38, .04], "whale-adult": [.35, .19], // blowhole
    "sea-turtle-baby": [.62, .08], "sea-turtle-adult": [.56, .04], // top of shell
  };
  const INK_COLORS = ["#ff5fa2", "#22c3b0", "#ff9f1c"];
  const FLAKE_COLORS = ["#ff9f43", "#ffd166", "#ef6f6c", "#8ac926", "#f4a259"];

  // Bottom decorations: u = horizontal position (fraction of width), z = depth, d = size, sway = sway amplitude
  const DECOR_LIST = [
    { n: "seaweed", u: .66, z: .02, d: 1.15, sway: .05 },
    { n: "seaweed", u: .34, z: .1, d: 1.35, sway: .05 },
    { n: "rock-coral", u: .13, z: .22, d: 1.25, sway: 0, rock: 1 },
    { n: "seaweed", u: .91, z: .22, d: 1.8, sway: .055 },
    { n: "seaweed", u: .04, z: .32, d: 1.7, sway: .06 },
    { n: "coral-red", u: .8, z: .42, d: 1.45, sway: .012, coral: 1 },
    { n: "treasure-chest", u: .55, z: .55, d: 1.25, sway: 0, chest: 1 },
    { n: "clam", u: .3, z: .8, d: .8, sway: 0, clam: 1 },
    { n: "seaweed", u: .99, z: 1.08, d: 2.1, sway: .045 },
  ];

  /* ---------- Images and procedural sprites (created once) ---------- */
  const IMAGES = {};
  function getImg(n) {
    if (!IMAGES[n]) { const i = new Image(); i.decoding = "async"; i.src = IMG_DIR + n + ".webp"; IMAGES[n] = i; }
    return IMAGES[n];
  }
  const ready = i => i && i.complete && i.naturalWidth > 0;
  const allImages = () => [...SPECIES.flatMap(a => [a.id + "-baby", a.id + "-adult"]), "coral-red", "seaweed", "treasure-chest", "clam", "rock-coral"];
  const preloadSleepImages = () => SPECIES.filter(a => !a.glows).flatMap(a => [a.id + "-baby-sleep", a.id + "-adult-sleep"]).forEach(getImg);

  // Octopus color shift: same image, new hue, preserving lighting and shading
  const TINTED = {};
  function tintedImg(n, color) {
    const key = n + color;
    if (TINTED[key]) return TINTED[key];
    const i = getImg(n); if (!ready(i)) return null;
    const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight;
    const g = c.getContext("2d"); g.drawImage(i, 0, 0);
    g.globalCompositeOperation = "hue"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-in"; g.drawImage(i, 0, 0);
    return (TINTED[key] = c);
  }

  let SPR = null;
  function initSprites() {
    if (SPR) return SPR;
    const mk = (s, fn) => { const c = document.createElement("canvas"); c.width = c.height = s; fn(c.getContext("2d"), s); return c; };
    const soft = f => mk(64, g => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, f(1)); r.addColorStop(.35, f(.5)); r.addColorStop(1, f(0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    });
    SPR = {
      bubble: mk(64, g => {
        const r = g.createRadialGradient(27, 25, 2, 32, 32, 31);
        r.addColorStop(0, "rgba(255,255,255,.28)"); r.addColorStop(.65, "rgba(190,240,255,.1)");
        r.addColorStop(.9, "rgba(255,255,255,.7)"); r.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = r; g.beginPath(); g.arc(32, 32, 31, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(22, 20, 7, 4.5, -.6, 0, TAU); g.fill();
      }),
      gold: mk(128, g => {
        const r = g.createRadialGradient(54, 50, 4, 64, 64, 62);
        r.addColorStop(0, "rgba(255,250,215,.55)"); r.addColorStop(.6, "rgba(255,214,90,.35)");
        r.addColorStop(.88, "rgba(255,196,40,.95)"); r.addColorStop(1, "rgba(255,190,40,0)");
        g.fillStyle = r; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill();
        // pearl inside
        const p = g.createRadialGradient(58, 58, 2, 64, 66, 26);
        p.addColorStop(0, "#fff"); p.addColorStop(.35, "#f8f4ff"); p.addColorStop(.8, "#d8cdee"); p.addColorStop(1, "#b3a6d6");
        g.fillStyle = p; g.beginPath(); g.arc(64, 66, 24, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(42, 36, 13, 7, -.7, 0, TAU); g.fill();
        g.strokeStyle = "rgba(255,240,170,.9)"; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 57, .3, 1.5); g.stroke();
      }),
      star: mk(64, g => {
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
        r.addColorStop(0, "rgba(255,255,230,.9)"); r.addColorStop(.3, "rgba(255,230,140,.35)"); r.addColorStop(1, "rgba(255,220,120,0)");
        g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        g.fillStyle = "#fff"; g.beginPath();
        g.moveTo(32, 4); g.quadraticCurveTo(35, 29, 60, 32); g.quadraticCurveTo(35, 35, 32, 60);
        g.quadraticCurveTo(29, 35, 4, 32); g.quadraticCurveTo(29, 29, 32, 4); g.fill();
      }),
      white: soft(a => `rgba(255,255,255,${a})`),
      yellow: soft(a => `rgba(255,214,110,${a})`),
      pink: soft(a => `rgba(255,140,215,${a})`),
      ink: soft(a => `rgba(58,28,88,${a})`),
      shadow: soft(a => `rgba(20,40,60,${a})`),
      caustic: [makeCaustic(3), makeCaustic(11)],
    };
    return SPR;
  }

  // Light pattern on the sand: tileable Voronoi cells (distance to second-nearest minus nearest point)
  function makeCaustic(seed) {
    const N = 192, c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data;
    let s = seed;
    const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const P = Array.from({ length: 13 }, () => [r(), r()]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N; let f1 = 9, f2 = 9;
      for (const [px, py] of P) {
        let dx = Math.abs(u - px), dy = Math.abs(v - py);
        if (dx > .5) dx = 1 - dx; if (dy > .5) dy = 1 - dy;
        const dd = dx * dx + dy * dy;
        if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
      }
      const e = Math.sqrt(f2) - Math.sqrt(f1), a = Math.pow(clamp(1 - e * 11, 0, 1), 2.6);
      const i = (y * N + x) * 4; d[i] = 255; d[i + 1] = 252; d[i + 2] = 220; d[i + 3] = a * 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  /* ---------- CSS ---------- */
  Game.css("css-aquarium", `
    .aq{position:relative;height:100%;overflow:hidden;overflow:clip;touch-action:none;background:#2a9fd8;
      --aqk:clamp(60px,min(9vh,16vw),84px);--aqp:clamp(28px,min(5.6vh,7.6vw),50px)}
    .aq canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
    .aq-btn{position:absolute;z-index:6;top:calc(2vh + env(safe-area-inset-top,0px));width:var(--aqk);height:var(--aqk);border-radius:50%;padding:0;
      background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.25);font-family:var(--emoji);font-size:calc(var(--aqk) * .5);line-height:1;display:grid;place-items:center}
    .aq-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(31,58,95,.25)}
    .aq-bookbtn,.aq-close{right:max(16px,env(safe-area-inset-right,0px))}
    .aq-nightbtn{right:calc(max(16px,env(safe-area-inset-right,0px)) + var(--aqk) + 12px)}
    .aq-nightbtn.night{background:#24345f}
    @media (orientation:portrait){.aq-nightbtn{top:auto;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(2vh + env(safe-area-inset-bottom,0px))}}
    .aq-bookbtn.new{animation:aq-pulse 1.2s ease-in-out infinite}
    .aq-bookbtn.new::after{content:"";position:absolute;top:2%;right:2%;width:26%;height:26%;border-radius:50%;background:#ffc93c;box-shadow:0 0 0 3px #fff}
    @keyframes aq-pulse{50%{transform:scale(1.12)}}
    .aq-shell{position:absolute;z-index:5;top:calc(2vh + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);height:var(--aqk);box-sizing:border-box;
      display:flex;align-items:center;gap:calc(var(--aqp) * .22);padding:0 calc(var(--aqp) * .5);border-radius:999px;pointer-events:none;
      background:radial-gradient(120% 150% at 50% -30%,#fff6fa 0 35%,#ffd3e3 68%,#f4a6c4 100%);
      box-shadow:0 5px 0 rgba(150,60,100,.28),inset 0 -5px 0 rgba(214,110,156,.28),inset 0 3px 0 rgba(255,255,255,.7)}
    .aq-shell{transition:opacity .4s}.aq-spout .aq-shell{opacity:.15}
    .aq-pearl{width:var(--aqp);height:var(--aqp);border-radius:50%;background:rgba(160,70,110,.16);box-shadow:inset 0 3px 5px rgba(120,40,80,.3)}
    .aq-pearl.full,.aq-fly{background:radial-gradient(circle at 34% 30%,#fff 0 14%,#f8f4ff 30%,#ddd3f2 64%,#b3a6d6 100%)}
    .aq-pearl.full{box-shadow:0 2px 0 rgba(120,60,110,.25),0 0 14px rgba(255,255,255,.9)}
    .aq-pearl.hop{animation:aq-hop .5s cubic-bezier(.3,1.8,.5,1)}
    @keyframes aq-hop{from{transform:scale(.2)}}
    .aq-fly{position:absolute;left:0;top:0;width:var(--aqp);height:var(--aqp);margin:calc(var(--aqp) * -.5) 0 0 calc(var(--aqp) * -.5);
      border-radius:50%;z-index:7;pointer-events:none;box-shadow:0 0 18px 6px rgba(255,236,170,.9)}
    .aq-name{position:absolute;left:50%;z-index:5;transform:translateX(-50%);pointer-events:none;white-space:nowrap;font-weight:800;
      font-size:clamp(32px,7vh,68px);color:#fff;text-shadow:0 4px 0 rgba(10,40,90,.45),0 0 30px rgba(255,220,120,.9);opacity:0;transition:opacity .5s}
    .aq-name.show{opacity:1;animation:aq-name .7s cubic-bezier(.3,1.6,.5,1)}
    @keyframes aq-name{from{transform:translateX(-50%) scale(.3)}}
    .aq-hand{position:absolute;z-index:4;pointer-events:none;font-size:clamp(46px,8vh,76px);line-height:1;margin-left:-.5em;
      animation:aq-hand 1.4s ease-in-out infinite;filter:drop-shadow(0 4px 4px rgba(0,30,60,.35))}
    @keyframes aq-hand{0%,100%{transform:translateY(18px)}50%{transform:translateY(-4px) scale(.92)}}
    .aq-book{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:rgba(6,28,64,.55);
      padding:calc(env(safe-area-inset-top,0px) + 8px) max(12px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 8px) max(12px,env(safe-area-inset-left,0px));
      --g:clamp(8px,1.4vmin,16px);--k:min(calc((100vw - 130px - 4 * var(--g)) / 5),calc((100vh - 150px - 2 * var(--g)) / 3))}
    .aq-book[hidden]{display:none}
    @media (orientation:portrait){.aq-book{--k:min(calc((100vw - 64px - 2 * var(--g)) / 3),calc((100vh - 250px - 4 * var(--g)) / 5))}}
    .aq-page{background:linear-gradient(#fffdf7,#e3f4ff);border-radius:32px;padding:calc(var(--g) * 1.3);box-shadow:0 10px 0 rgba(10,40,80,.35);
      animation:aq-book .35s cubic-bezier(.3,1.4,.5,1)}
    @keyframes aq-book{from{transform:scale(.85);opacity:0}}
    .aq-title{display:block;text-align:center;font-weight:800;font-size:clamp(24px,5vh,44px);line-height:1.1;color:var(--ink);margin:0 0 var(--g)}
    .aq-grid{display:grid;grid-template-columns:repeat(5,var(--k));gap:var(--g)}
    @media (orientation:portrait){.aq-grid{grid-template-columns:repeat(3,var(--k))}}
    .aq-card{position:relative;width:var(--k);height:var(--k);border-radius:20px;padding:0;overflow:hidden;
      background:radial-gradient(circle at 50% 38%,#d4f4ff,#86cff2 62%,#4aa6dc);box-shadow:0 5px 0 rgba(20,70,120,.3);
      display:flex;flex-direction:column;align-items:center;justify-content:center}
    .aq-card:active{transform:translateY(3px)}
    .aq-card img{width:80%;height:58%;object-fit:contain;filter:drop-shadow(0 3px 2px rgba(0,30,60,.25))}
    .aq-card-name{font-weight:800;font-size:calc(var(--k) * .12);line-height:1.1;color:#fff;text-shadow:0 2px 0 rgba(10,50,90,.5);margin-top:4%}
    .aq-dots{display:flex;gap:calc(var(--k) * .025);margin-top:3%}
    .aq-dots i{width:calc(var(--k) * .065);height:calc(var(--k) * .065);border-radius:50%;background:rgba(255,255,255,.4)}
    .aq-dots i.full{background:#ffc93c;box-shadow:0 0 0 2px #fff}
    .aq-star{position:absolute;top:5%;right:6%;font-size:calc(var(--k) * .17);line-height:1}
    .aq-babybadge{position:absolute;top:5%;left:6%;font-size:calc(var(--k) * .17);line-height:1}
    .aq-card.sil{background:radial-gradient(circle at 50% 40%,#5f7f9c,#2c4865)}
    .aq-card.sil img{filter:brightness(0) opacity(.42)}
    .aq-q{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;font-size:calc(var(--k) * .42);color:rgba(255,255,255,.88);text-shadow:0 3px 0 rgba(0,0,0,.25)}
    .aq-card.new{box-shadow:0 0 0 4px #ffc93c,0 0 22px 6px rgba(255,201,60,.8)}
    .aq-card.aq-wiggle{animation:aq-wig .4s}
    @keyframes aq-wig{25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
    .aq-close{z-index:9}
    /* Fact view: no white box. Fish and text sit directly on dark water covering the whole screen.
       All dimensions are viewport units (vw/vh), not percentages of a parent, so the fish can never grow over the text. */
    .aq-page[hidden]{display:none}
    .aq-fact{position:absolute;inset:0;z-index:2;box-sizing:border-box;background:radial-gradient(120% 90% at 50% 40%,rgba(8,46,96,.9),rgba(3,18,44,.96));
      --fk:min(40vw,62vh);padding:calc(env(safe-area-inset-top,0px) + var(--aqk) + 4vh) max(5vw,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 4vh) max(5vw,env(safe-area-inset-left,0px));
      display:flex;align-items:center;justify-content:center;gap:4vw;animation:aq-fk-in .3s ease-out}
    @keyframes aq-fk-in{from{opacity:0}}
    .aq-fact[hidden]{display:none}
    .aq-fk-pic{flex:none;width:var(--fk);height:var(--fk);padding:0;background:none;border-radius:50%;display:grid;place-items:center}
    .aq-fk-pic img{display:block;width:var(--fk);height:var(--fk);max-width:none;object-fit:contain;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}
    .aq-fk-pic.aq-wiggle img{animation:aq-wig .4s}
    .aq-fk-pic.small img{width:calc(var(--fk) * .7);height:calc(var(--fk) * .7)}
    .aq-fk-text{flex:0 1 auto;min-width:0;max-width:min(46vw,640px);display:flex;flex-direction:column;align-items:flex-start;gap:2.2vh;color:#fff}
    .aq-fk-name{font-weight:800;font-size:clamp(30px,7vh,76px);line-height:1;text-shadow:0 4px 0 rgba(0,20,50,.5)}
    .aq-fk-body{margin:0;font-weight:600;font-size:clamp(18px,3.4vh,34px);line-height:1.3;text-wrap:pretty;text-shadow:0 2px 6px rgba(0,0,0,.5);min-height:2.6em}
    .aq-fk-dots{display:flex;gap:10px}
    .aq-fk-dots i{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.3)}
    .aq-fk-dots i.full{background:#ffc93c}
    .aq-fk-btns{display:flex;gap:2vw;margin-top:1vh}
    .aq-fk-btns button{width:var(--aqk);height:var(--aqk);border-radius:50%;padding:0;font-size:calc(var(--aqk) * .5);line-height:1;
      display:grid;place-items:center;background:#fff;box-shadow:0 5px 0 rgba(0,20,50,.4)}
    .aq-fk-btns .aq-fk-more{background:var(--sun);box-shadow:0 5px 0 #b8860b}
    .aq-fk-btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,20,50,.4)}
    @media (orientation:portrait){
      .aq-fact{flex-direction:column;gap:3vh;--fk:min(72vw,36vh);text-align:center}
      .aq-fk-text{max-width:88vw;align-items:center}
      .aq-fk-btns{gap:5vw}
    }
    @media (prefers-reduced-motion:reduce){.aq-fact,.aq-fk-pic.aq-wiggle img{animation:none!important}}
    @media (prefers-reduced-motion:reduce){.aq-hand,.aq-bookbtn.new,.aq-name.show,.aq-page,.aq-pearl.hop,.aq-card.aq-wiggle{animation:none!important}}
  `);

  /* ---------- State ---------- */
  let root, cv, cx, bgCv, bg, darkCv, darkCtx, lightCv, lightCtx, alive, timers, raf, lastT, T;
  let W = 1, H = 1, dpr = 1, qual = 2, surfY = 100, floorY = 600, S = 150, portrait = false;
  let fish, flakes, bubbles, golds, bigs, parts, ripples, decos, chest, coral, sorted, eggs = [];
  let state, demo, heard, night, nightF, dimLocal, dimF, dimT, scene, bookOpen, pointer, lastTouch, hintN, nextGold, lastGold, inFlight;
  let fullSaid = false, allFullT = -99, awayTimer = 0, helpTimer = 24;
  let digs = [], digTimer = 0; // clams under the sand (see below)
  let timeScale = 1, fontFam = "sans-serif", handShown, growHint, pearlHint, chestHint, nextAuto, frameStat, bubbleTimer, hazeGrad, sandTop, stars;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  // Speak once the current line finishes (so e.g. "Saml fem perler ..." isn't cut off by a fish name)
  function whenQuiet(fn, max = 6000) { const t0 = Date.now(); const check = () => { if (!Game.isTalking() || Date.now() - t0 > max) fn(); else later(check, 150); }; check(); }
  const q = s => root.querySelector(s);

  function loadState() {
    try { const g = JSON.parse(localStorage.getItem("lk-aquarium")); if (g && Array.isArray(g.found)) return g; } catch (e) {}
    return null;
  }
  function saveState() { if (demo) return; try { localStorage.setItem("lk-aquarium", JSON.stringify(state)); } catch (e) {} }

  /* ---------- Sound (soft synth effects) ---------- */
  let master = null, noiseBuf = null;
  function audioOut() {
    const a = Game.audio();
    if (!master) { master = a.createGain(); master.gain.value = .9; master.connect(a.destination); }
    return a;
  }
  function tone(type, f0, f1, t0, dur, peak = .12, lp = 0, vib = null) {
    try {
      const a = audioOut(), t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(.04, dur * .3));
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      let n = o;
      if (lp) { const fl = a.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; o.connect(fl); n = fl; }
      if (vib) {
        const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1];
        l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05);
      }
      n.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
    } catch (e) {}
  }
  function whoosh(t0, dur, f0, f1, peak = .1, Q = 1.2) {
    try {
      const a = audioOut();
      if (!noiseBuf || noiseBuf.sampleRate !== a.sampleRate) {
        noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = a.currentTime + t0, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noiseBuf; s.loop = true; fl.type = "bandpass"; fl.Q.value = Q; fl.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(.05, dur * .3));
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(fl).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
    } catch (e) {}
  }
  const SFX = {
    nom() { tone("sine", 240, 420, 0, .06, .1, 1500); tone("sine", 460, 280, .06, .14, .13, 1500); },
    bloop() { tone("sine", 480 + Math.random() * 200, 1300, 0, .07, .07); },
    sprinkle() { whoosh(0, .18, 5200, 6500, .035, 2); whoosh(.08, .14, 4200, 5200, .025, 2); },
    plop() { tone("sine", 170, 560, 0, .2, .2); [1319, 1568, 2093, 2637].forEach((f, i) => tone("sine", f, f, .16 + i * .07, .35, .05)); },
    ding(n) { const f = 660 * Math.pow(1.122, n); tone("sine", f, f, 0, .6, .13); tone("triangle", f * 2, f * 2, 0, .35, .035); },
    goldPop() { tone("sine", 700, 1700, 0, .1, .12); whoosh(0, .16, 3000, 5200, .05, 1.5); },
    goldAppear() { [988, 1319].forEach((f, i) => tone("sine", f, f, i * .12, .5, .04)); },
    rumble() { tone("triangle", 62, 118, 0, 1.6, .2, 420, [9, 6]); whoosh(0, 1.6, 180, 520, .08, .9); },
    burst() {
      whoosh(0, 1, 500, 2600, .16, .6); tone("sine", 90, 50, 0, .5, .25);
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone("sine", f, f, .08 + i * .09, .7, .07));
      tone("triangle", 262, 262, .1, 1.1, .06);
    },
    splash(big) { whoosh(0, big ? .6 : .4, 1900, 380, big ? .2 : .13, .8); whoosh(.04, .3, 3600, 1600, .06, 1); },
    spout() { whoosh(0, 1.8, 700, 2600, .1, .6); tone("sine", 130, 196, 0, 1, .11, 0, [5, 4]); tone("sine", 196, 110, 1, 1.1, .09, 0, [5, 4]); },
    pfft() { whoosh(0, .4, 900, 300, .14, .8); tone("sine", 320, 170, .4, .12, .08); tone("sine", 360, 190, .58, .12, .07); },
    puffUp() { tone("sine", 170, 560, 0, .45, .12, 0, [18, 14]); },
    puffOut() { tone("triangle", 880, 260, 0, 1.6, .04, 0, [12, 18]); whoosh(0, 1.5, 2400, 900, .025, 3); },
    click() { whoosh(0, .035, 3600, 3600, .16, 7); whoosh(.07, .035, 4200, 4200, .14, 7); },
    bop(n) { const f = [220, 330, 262, 392][n % 4]; tone("triangle", f, f, 0, .16, .09, 1200); },
    sparkle() { [1319, 1760, 2093, 2637].forEach((f, i) => tone("sine", f, f, i * .09, .7, .035)); },
    toot() { [523, 659, 784, 659, 523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, i * .19, .17, .07, 2400)); },
    hop() { tone("sine", 300, 700, 0, .25, .1); },
    suction() { tone("sine", 900, 220, 0, .12, .12); whoosh(0, .08, 1500, 900, .06, 2); },
    squeak() { tone("sine", 1500, 1000, 0, 1.6, .022, 0, [7, 30]); },
    pulse(n) { const f = [660, 784, 988, 1175][n % 4]; tone("sine", f, f, 0, .5, .07); tone("sine", f * 1.5, f * 1.5, .04, .4, .025); },
    swoosh() { whoosh(0, .9, 400, 1700, .1, .7); whoosh(.9, .6, 1700, 500, .08, .7); },
    hehe() { tone("triangle", 660, 720, 0, .1, .09); tone("triangle", 880, 960, .15, .1, .09); },
    dash() { whoosh(0, 1.2, 500, 2000, .08, .7); [523, 659, 784, 1047, 784].forEach((f, i) => tone("triangle", f, f, .3 + i * .14, .14, .06, 2400)); },
    twirl() { [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone("sine", f, f, i * .11, .25, .055)); },
    peek() { tone("sine", 880, 1180, 0, .1, .08); },
    peekaboo() { tone("sine", 784, 784, 0, .13, .1); tone("sine", 1047, 1047, .17, .22, .1); },
    blub() { tone("sine", 330, 170, 0, .9, .1, 0, [7, 16]); },
    zig(n) { const f = n % 2 ? 660 : 880; tone("triangle", f, f, 0, .08, .06, 2600); },
    startle() { tone("sine", 320, 160, 0, .12, .08); },
    night() { [784, 659, 523, 392].forEach((f, i) => tone("sine", f, f, i * .32, .9, .06)); },
    day() { [523, 659, 784, 1047].forEach((f, i) => tone("sine", f, f, i * .14, .45, .07)); },
    page() { tone("sine", 600, 900, 0, .12, .07); whoosh(0, .2, 2500, 1500, .03, 1); },
    swish() { whoosh(0, .35, 700, 1400, .05, 1); },
  };

  /* ---------- Layout and sizing ---------- */
  const sandY = z => lerp(floorY + (H - floorY) * .2, H - (H - floorY) * .18, clamp(z, 0, 1.1));
  const foodZone = () => surfY + Math.max(44, H * .075);

  function resize() {
    W = root.clientWidth || 1; H = root.clientHeight || 1; portrait = H > W;
    dpr = Math.min(qual, window.devicePixelRatio || 1);
    for (const c of [cv, bgCv]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    darkCv.width = Math.ceil(W / 4); darkCv.height = Math.ceil(H / 4);
    lightCv.width = Math.ceil(W / 2); lightCv.height = Math.ceil((H - floorY + H * .05) / 2);
    const rt = root.getBoundingClientRect().top;
    let ui = 0;
    root.querySelectorAll(".aq-top").forEach(e => { const r = e.getBoundingClientRect(); if (r.top - rt < H / 2) ui = Math.max(ui, r.bottom - rt); });
    surfY = Math.round(Math.max(H * .11, ui + H * .03));
    floorY = H * (portrait ? .8 : .77);
    S = Math.min(H * .19, W * .27);
    // Top edge of the sand: a gentle wave
    sandTop = [];
    for (let i = 0; i <= 24; i++) { const x = i / 24 * W; sandTop.push([x, floorY + Math.sin(i * .9) * H * .008 + Math.sin(i * .37 + 1) * H * .012]); }
    hazeGrad = null;
    stars = Array.from({ length: 26 }, (_, i) => [((i * 0.6180339 * 7) % 1) * W, (.15 + ((i * .37) % 1) * .7) * surfY, .6 + (i % 3) * .5, i]);
    placeDecors();
    drawBackground();
    if (fish) fish.forEach(f => { f.x = clamp(f.x, 20, W - 20); f.y = clamp(f.y, surfY + 20, H - 20); newGoal(f); });
    const n = q(".aq-name"); if (n) n.style.top = (surfY + 8) + "px";
    const h = q(".aq-hand"); if (h) { h.style.left = (W * (portrait ? .5 : .42)) + "px"; h.style.top = (surfY + 6) + "px"; }
  }

  function placeDecors() {
    decos = DECOR_LIST.map((p, i) => {
      const img = getImg(p.n), ar = ready(img) ? img.naturalHeight / img.naturalWidth : 1;
      const d = S * p.d * (.6 + .4 * Math.min(p.z, 1.1));
      const w = ar > 1 ? d / ar : d, h = ar > 1 ? d : d * ar;
      const old = decos && decos[i];
      return Object.assign({ ...p, img, w, h, x: p.u * W, by: sandY(p.z) + h * .04, f: i * 1.7, wig: 0, shake: 0, glow: 0, open: 0, openT: 0, front: false },
        old ? { wig: old.wig, open: old.open, openT: old.openT } : {});
    });
    chest = decos.find(d => d.chest); coral = decos.find(d => d.coral);
  }

  function sandPath(g) {
    g.moveTo(0, H); g.lineTo(0, sandTop[0][1]);
    for (let i = 1; i < sandTop.length; i++) {
      const [x0, y0] = sandTop[i - 1], [x1, y1] = sandTop[i];
      g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    g.lineTo(W, sandTop[sandTop.length - 1][1]); g.lineTo(W, H); g.closePath();
  }

  // Static background (redrawn only on start and resize)
  function drawBackground() {
    const g = bg; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let gr = g.createLinearGradient(0, 0, 0, surfY);
    gr.addColorStop(0, "#eefaff"); gr.addColorStop(1, "#c4ebfb");
    g.fillStyle = gr; g.fillRect(0, 0, W, surfY + 2);
    gr = g.createLinearGradient(0, surfY, 0, H);
    gr.addColorStop(0, "#74d8f2"); gr.addColorStop(.22, "#43b6e2"); gr.addColorStop(.5, "#2189c8");
    gr.addColorStop(.8, "#13619f"); gr.addColorStop(1, "#0e4d86");
    g.fillStyle = gr; g.fillRect(0, surfY, W, H - surfY);
    // distant reefs and rocks fading into the blue
    let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    [["rgba(18,86,146,.32)", .16, 22], ["rgba(16,96,156,.35)", .09, 15]].forEach(([c, hh, n]) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, floorY + 10);
      for (let i = 0; i <= n; i++) {
        const x = i / n * W, y = floorY - H * hh * (.4 + .6 * r());
        g.quadraticCurveTo(x - W / n / 2, y - H * .03 * r(), x, y + H * .01);
      }
      g.lineTo(W, floorY + 10); g.closePath(); g.fill();
    });
    // sandy floor
    g.save(); g.beginPath(); sandPath(g); g.clip();
    gr = g.createLinearGradient(0, floorY - H * .02, 0, H);
    gr.addColorStop(0, "#d9c999"); gr.addColorStop(.25, "#ecd8a2"); gr.addColorStop(.7, "#e0bf80"); gr.addColorStop(1, "#c99c5f");
    g.fillStyle = gr; g.fillRect(0, floorY - H * .05, W, H);
    // sand ripples
    g.strokeStyle = "rgba(160,118,62,.18)"; g.lineWidth = Math.max(1.5, S * .012); g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const y = lerp(floorY + H * .03, H - H * .02, i / 8), x0 = r() * W * .3;
      g.beginPath(); g.moveTo(x0, y);
      for (let x = x0; x < W; x += S * .9) g.quadraticCurveTo(x + S * .22, y - S * .05, x + S * .45, y);
      g.stroke();
    }
    // pebbles and shells
    const stones = ["#b9a78e", "#d8c7a7", "#9b8b78", "#f4ead0", "#c7b08a", "#e8c9b0"];
    for (let i = 0; i < 70; i++) {
      const y = lerp(floorY + H * .02, H, r()), k = (y - floorY) / (H - floorY);
      g.fillStyle = stones[i % stones.length]; g.beginPath();
      g.ellipse(r() * W, y, S * (.015 + .03 * r()) * (.5 + k), S * (.01 + .018 * r()) * (.5 + k), r() * 3, 0, TAU); g.fill();
    }
    // distant sand fades into water
    gr = g.createLinearGradient(0, floorY - H * .02, 0, floorY + (H - floorY) * .45);
    gr.addColorStop(0, "rgba(40,130,190,.55)"); gr.addColorStop(1, "rgba(40,130,190,0)");
    g.fillStyle = gr; g.fillRect(0, floorY - H * .05, W, H);
    g.restore();
    // glass: subtle reflection and darker vignette corners
    g.fillStyle = "rgba(255,255,255,.05)"; g.beginPath();
    g.moveTo(W * .78, surfY); g.lineTo(W * .86, surfY); g.lineTo(W * .7, H); g.lineTo(W * .6, H); g.closePath(); g.fill();
    gr = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .35, W / 2, H * .45, Math.max(W, H) * .8);
    gr.addColorStop(0, "rgba(0,20,50,0)"); gr.addColorStop(1, "rgba(0,20,50,.32)");
    g.fillStyle = gr; g.fillRect(0, surfY, W, H - surfY);
  }

  /* ---------- Creatures ---------- */
  // parent = the parent creature if this is a newly hatched baby
  function createFish(id, x, y, parent) {
    const a = BY_ID[id], m = parent ? 0 : state.food[id] || 0;
    const f = {
      a, id, x: x ?? rnd(W * .15, W * .85), y: y ?? rnd(surfY + S, floorY - S * .3), z: newDepth(), vx: 0, vy: 0,
      dir: Math.random() < .5 ? -1 : 1, dirS: 0, rot: 0, mr: 0, mx: 1, my: 1, bob: 0, ph: rnd(0, TAU), bp: rnd(0, TAU), strokeX: 1, strokeY: 1,
      w: S, h: S * .7, tx: 0, ty: 0, tz: .5, wt: 0, rest: 0, scare: 0, pause: 0, spd: 1, food: m, grown: !parent && m >= GROW_FLAKES, napUntil: parent ? 0 : (state.nap && state.nap[id]) || 0, growT: -1, eatT: 0,
      baby: !!parent, parent: parent || null, popIn: 1,
      spot: 0, spotT: 0, heroS: 1, trick: null, ride: null, scene: false, over: false, glow: 0, tint: 0, tintA: 0, lock: false, turn: null,
      sleepY: 0, sleepA: nightF > .5 && !a.glows ? 1 : 0, zTimer: rnd(2, 6), autoTimer: 0, roll: -1, pulseLock: false,
    };
    if (a.front) { f.dir = -1; f.dirS = -1; } else f.dirS = f.dir;
    f.tz = f.z; updateDims(f); newGoal(f);
    if (a.kind === "crab" || a.kind === "starfish") { f.z = f.tz = rnd(.45, .95); updateDims(f); f.y = sandY(f.z) - f.h * .42; }
    return f;
  }

  // Creature size: base size * species * (baby/adult) * depth * spotlight
  function updateDims(f) {
    const adult = f.growT >= 0 ? spring(f.growT) : f.grown ? 1 : 0;
    const d = S * f.a.size * lerp(.68, 1, adult) * (f.baby ? BABY_SCALE : 1) * (.5 + .5 * clamp(f.z, 0, 1)) * lerp(1, f.heroS, f.spot);
    const img = getImg(f.id + (f.grown ? "-adult" : "-baby")), ar = ready(img) ? img.naturalHeight / img.naturalWidth : .7;
    f.d = d;
    if (ar > 1) { f.h = d; f.w = d / ar; } else { f.w = d; f.h = d * ar; }
  }

  // Many creatures stay further back (smaller and bluish); only a few come right up front at a time
  function newDepth() { const u = Math.random(); return u < .3 ? rnd(.08, .3) : u < .75 ? rnd(.3, .65) : rnd(.65, .95); }
  function newGoal(f) {
    const a = f.a, z = a.zone || [.2, .8];
    const top = surfY + f.h * .6, bottom = sandY(f.z) - f.h * .55;
    f.tx = rnd(f.w * .5, W - f.w * .5);
    f.ty = lerp(top, Math.max(top, bottom), rnd(z[0], z[1]));
    f.wt = rnd(3, 8);
    if (Math.random() < .3) f.tz = newDepth();
    if (Math.random() < .25) f.rest = rnd(1, 2.5);
  }

  // Point in sprite (u, v as fractions, sprite faces left) -> screen coordinates
  function localPt(f, u, v) {
    let lx = (u - .5) * f.w * Math.abs(f.mx), ly = (v - .5) * f.h * f.my;
    if (f.dirS * Math.sign(f.mx || 1) > 0) lx = -lx;
    const r = f.rot + f.mr, c = Math.cos(r), s = Math.sin(r);
    return [f.x + lx * c - ly * s, f.y + f.bob + lx * s + ly * c];
  }
  const mouthPt = f => f.a.front ? [f.x + f.a.mouth[0] * f.w, f.y + f.bob + f.a.mouth[1] * f.h] : localPt(f, .5 - f.a.mouth[0], .5 + f.a.mouth[1]);
  const anchorPt = f => ANCHORS[f.id + (f.grown ? "-adult" : "-baby")] || [.5, .5];

  function nearestFlake(f, bottomOnly, range) {
    let best = null, bd = range * range;
    const [mx, my] = mouthPt(f);
    for (const fl of flakes) {
      if (fl.dead) continue;
      if (bottomOnly && fl.y < sandY(fl.z) - S * .9) continue;
      if (!bottomOnly && fl.pellet) continue; // pellets are for bottom dwellers
      const dx = fl.x - mx, dy = fl.y - my, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = fl; }
    }
    return best;
  }

  // Baby's spot: right behind its parent. null if parent is not in the tank or is in the spotlight.
  function followParent(f) {
    const m = f.parent;
    if (!m || m.scene || isAway(m) || !fish.includes(m)) return null;
    const behind = m.a.front ? (f.x < m.x ? -1 : 1) : -m.dir;
    return [m.x + behind * (m.w * .55 + f.w * .35), m.y + m.h * .18];
  }

  function curiousFinger() { return pointer && pointer.mode === "water" && T - pointer.t0 > .28 ? pointer : null; }

  // Swimmers: smooth steering toward a goal (food, finger, sleep spot, or random point), with separation and mild schooling
  function swim(f, dt) {
    const a = f.a, kd = a.kind, sleeping = nightF > .5 && !a.glows;
    let tx = f.tx, ty = f.ty, speed = a.speed * S * f.spd * (.6 + .4 * clamp(f.z, 0, 1)), arrive = S * .7;
    f.wt -= dt;
    const leaving = f.out && !f.out.returning;
    const fl = isFull(f) || leaving ? null : nearestFlake(f, false, sleeping ? S * 2 : S * 9);
    const finger = !fl && !sleeping && curiousFinger();
    const mp = !fl && !sleeping && f.baby ? followParent(f) : null;
    if (f.out && !mp) {
      // swimming off-screen or returning
      const u = f.out;
      if (!u.returning) { tx = u.side < 0 ? -f.w * 1.3 : W + f.w * 1.3; ty = u.y; if (f.x < -f.w * .9 || f.x > W + f.w * .9) u.gone = T; }
      else { tx = u.mx; ty = u.y; if (f.x > f.w * .5 && f.x < W - f.w * .5) f.out = null; }
      f.rest = 0;
    } else if (fl) {
      tx = fl.x - (a.front ? 0 : f.dir * a.mouth[0] * f.w); ty = fl.y - a.mouth[1] * f.h;
      speed *= sleeping ? .8 : 2.1; arrive = S * .15; f.rest = 0;
    } else if (finger && Math.hypot(finger.x - f.x, finger.y - f.y) < S * 4.5) {
      const dx = f.x - finger.x, dy = f.y - finger.y, d = Math.hypot(dx, dy) || 1, stop = f.w * .55 + S * .35;
      tx = finger.x + dx / d * stop; ty = finger.y + dy / d * stop * .6; speed *= .55; arrive = S * .5;
      if (d < stop * 1.4 && !a.front) { f.dir = finger.x > f.x ? 1 : -1; f.lock = true; }
    } else if (mp) {
      tx = mp[0]; ty = mp[1]; f.tz = clamp(f.parent.z + .03, 0, 1); speed *= 1.3; arrive = S * .6; f.rest = 0;
    } else if (sleeping) {
      if (!f.sleepY) f.sleepY = sandY(f.z) - f.h * .6 - rnd(0, S * .25);
      ty = f.sleepY; speed *= Math.abs(ty - f.y) > S * .5 ? .6 : .18;
      if (Math.abs(f.tx - f.x) < S * .3 || f.wt <= 0) { f.tx = clamp(f.x + rnd(-1, 1) * S, f.w * .5, W - f.w * .5); f.wt = rnd(5, 10); }
    } else {
      f.sleepY = 0;
      if (f.wt <= 0 || Math.hypot(tx - f.x, ty - f.y) < S * .4) newGoal(f);
      if (f.rest > 0) { f.rest -= dt; speed *= .15; }
    }
    const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
    let want = speed * Math.min(1, d / arrive);
    // octopus jet propulsion: speed comes in pulses
    if (kd === "octopus") { f.ph += dt * 2.4; const p = Math.max(0, Math.sin(f.ph)); want *= .25 + 1.7 * p * p; f.mx *= 1 + .05 * p; f.my *= 1 - .07 * p; }
    let dvx = dx / d * want, dvy = dy / d * want * .85;
    let ax = 0, ay = 0, n = 0;
    for (const o of fish) {
      if (o === f || o.ride || Math.abs(o.z - f.z) > .3) continue;
      const ox = f.x - o.x, oy = f.y - o.y, r = (f.w + o.w) * .4, dd = ox * ox + oy * oy;
      if (dd < r * r && dd > .01) { const l = Math.sqrt(dd), k = 1 - l / r; dvx += ox / l * k * S * 1.3; dvy += oy / l * k * S * .9; }
      if (kd === "fish" && o.a.kind === "fish" && dd < S * S * 2.5) { ax += o.vx; ay += o.vy; n++; }
    }
    if (n) { dvx = lerp(dvx, ax / n, .12); dvy = lerp(dvy, ay / n, .12); }
    const acc = f.scare > 0 ? .7 : kd === "ray" || kd === "whale" ? 1.1 : 1.7;
    f.vx += (dvx - f.vx) * Math.min(1, acc * dt);
    f.vy += (dvy - f.vy) * Math.min(1, acc * dt);
    // each species has its own swimming motion
    if (kd === "seahorse") { f.bob += Math.sin(f.bp * 1.2) * S * .07; f.mr += Math.sin(T * 1.3 + f.ph) * .06; }
    else if (kd === "turtle") f.mr += Math.sin(f.ph * .45) * .05;
    else if (kd === "ray") { f.my *= 1 + .08 * Math.sin(f.ph * .6); f.mr += Math.sin(f.ph * .6 + 1) * .03; }
    else if (kd === "dolphin") {
      // occasional happy barrel roll
      f.autoTimer -= dt;
      if (f.autoTimer <= 0) { f.autoTimer = rnd(9, 18); if (!RM.matches && !sleeping) f.roll = 0; }
      if (f.roll >= 0) { f.roll += dt / .9; f.mx *= Math.cos(f.roll * TAU); if (f.roll >= 1) f.roll = -1; }
      if (!fl && Math.random() < dt * .4) f.ty = clamp(f.ty + rnd(-1, 1) * S, surfY + f.h, floorY - f.h);
    }
    if (!sleeping || a.glows) f.bob += Math.sin(f.bp) * S * .025; else f.bob += Math.sin(f.bp * .5) * S * .015;
  }

  // Jellyfish: contracts and shoots upward, then drifts slowly down
  function moveJellyfish(f, dt) {
    const period = 2.7;
    if (!f.pulseLock) {
      const prev = f.ph % period; f.ph += dt * (nightF > .5 ? .8 : 1);
      if (f.ph % period < prev) f.vy -= S * (f.y < surfY + f.h * 1.2 ? .2 : .7);
    }
    const k = (f.ph % period) / period;
    f.mx *= 1 - .1 * bump(k, 0, .3) + .04 * bump(k, .3, 1); f.my *= 1 + .08 * bump(k, 0, .3) - .03 * bump(k, .3, 1);
    f.wt -= dt; if (f.wt <= 0) newGoal(f);
    const fl = nearestFlake(f, false, S * 3), mp = !fl && f.baby ? followParent(f) : null, tx = fl ? fl.x : mp ? mp[0] : f.tx;
    if (mp) f.tz = clamp(f.parent.z + .03, 0, 1);
    f.vx += ((tx - f.x) * .25 - f.vx) * dt * .8;
    f.vy += S * .22 * dt; f.vy *= 1 - dt * 1.1;
    if (f.y < surfY + f.h * .6) f.vy = Math.max(f.vy, 0);
    f.mr += f.vx / S * .25;
  }

  // Crab walks sideways on the sand, starfish creeps slowly
  function moveBottom(f, dt) {
    const crab = f.a.kind === "crab";
    f.wt -= dt;
    const fl = isFull(f) ? null : nearestFlake(f, true, S * 6);
    let tx = fl ? fl.x : f.tx;
    if (fl) f.tz = clamp(fl.z, .3, 1); // walk toward food, including depth on the sand
    if (!fl && f.wt <= 0) {
      f.tx = clamp(f.x + rnd(-1, 1) * S * (crab ? 3 : 1), f.w * .5, W - f.w * .5); f.wt = rnd(3, 7);
      f.pause = Math.random() < .5 ? rnd(1, 3) : 0; f.tz = clamp(f.tz + rnd(-.2, .2), .4, 1);
    }
    const mp = !fl && f.baby && nightF < .5 ? followParent(f) : null;
    if (mp) { tx = mp[0]; f.tz = clamp(f.parent.z + .03, .4, 1); f.pause = 0; }
    let want = 0;
    if (f.pause > 0 && !fl) f.pause -= dt;
    else want = clamp((tx - f.x) / (S * .3), -1, 1) * f.a.speed * S * (fl ? 1.6 : 1) * (nightF > .5 ? .3 : 1) * f.spd;
    if (f.scare > 0) want *= .1;
    f.vx += (want - f.vx) * Math.min(1, dt * 3); f.vy = 0;
    f.x += f.vx * dt;
    f.z += (f.tz - f.z) * dt * (fl ? 1.2 : .05);
    const ty = sandY(f.z) - f.h * .42;
    f.y += (ty - f.y) * Math.min(1, dt * 3);
    if (crab) {
      f.ph += dt * Math.abs(f.vx) / S * 16;
      f.bob += -Math.abs(Math.sin(f.ph)) * f.h * .08; f.mr += Math.sin(f.ph) * .05;
      if (f.scare > 0) f.my *= .85; // ducks down
    } else { f.ph += dt * .7; f.mr += Math.sin(f.ph) * .05 + f.vx / S * .4; }
  }

  // Small fish riding on the sea turtle's shell
  function rideHost(f, dt) {
    const h = f.ride.host, [u, v] = anchorPt(h), i = f.ride.i;
    const [sx, sy] = localPt(h, u + (i - 1) * .27, v + Math.abs(i - 1) * .06);
    f.ride.t += dt;
    const k = Math.min(1, dt * 6);
    f.x += (sx - f.x) * k; f.y += (sy - f.h * .32 - f.y) * k;
    f.vx = h.vx; f.vy = 0; f.dir = h.dir; f.lock = true; f.z = h.z + .01 + i * .002;
    const s = lerp(1, .66, Math.min(1, f.ride.t / .6)); f.mx *= s; f.my *= s;
    f.bob += h.bob + Math.sin(T * 6 + i) * 2;
  }

  /* ---------- Tricks ---------- */
  // d = duration, moves = creature swims away from spotlight, turn = tilt with swim direction ("full" or "soft")
  const TRICKS = {
    pufferfish: { d: 4.2, start() { SFX.puffUp(); }, upd(f, t, dt, q) {
      const s = t < .45 ? 1 + .7 * spring(t / .45) : t < 2.4 ? 1.7 + .04 * Math.sin(t * 16) : 1.7 - .7 * smooth((t - 2.4) / 1.8);
      f.mx *= s; f.my *= s * (1 + (s - 1) * .14); f.spd = .15;
      if (t >= 2.4 && !q.out) { q.out = 1; SFX.puffOut(); }
      if (t > 2.4 && t < 4 && Math.random() < dt * 9) { const [x, y] = mouthPt(f); addBubble(x, y, rnd(.03, .06), f.z); }
    } },
    octopus: { d: 4.4, start(f) {
      SFX.pfft();
      for (let i = 0; i < (RM.matches ? 6 : 18); i++) parts.push({ t: "ink", x: f.x + rnd(-.25, .25) * f.w, y: f.y + rnd(-.1, .35) * f.h,
        vx: rnd(-1, 1) * S * .5, vy: rnd(-.3, .6) * S * .45, life: 0, max: rnd(2.2, 3.4), s: rnd(.45, .8) * S });
      f.vx = (f.x < W / 2 ? 1 : -1) * S * 2; f.vy = -S * .9; f.scare = .8;
    }, upd(f, t, dt, q) {
      const n = t > .35 && t < 3.9 ? 1 + Math.floor((t - .35) / 1.18) % 3 : 0;
      if (n !== f.tint && n) SFX.sparkle();
      if (n) f.tint = n;
      f.tintA += ((n ? 1 : 0) - f.tintA) * Math.min(1, dt * 5);
    } },
    dolphin: { d: 2.9, moves: 1, turn: "full", start(f, q) {
      const dir = f.x < W / 2 ? 1 : f.x > W / 2 ? -1 : (Math.random() < .5 ? 1 : -1), h = f.h;
      const room = dir > 0 ? W * .92 - f.x : f.x - W * .08, span = clamp(Math.min(W * .5, S * 3.4), Math.min(room, S * 1.6), room);
      q.dir = dir; f.dir = dir; f.lock = true;
      q.p0 = [f.x, f.y]; q.p1 = [f.x + dir * span * .22, surfY + h * .6];
      q.pk = [f.x + dir * span * .5, Math.max(surfY - h * .95, h * .5)];
      q.p3 = [f.x + dir * span * .78, surfY + h * .6]; q.p4 = [f.x + dir * span, Math.min(surfY + S * 1.7, floorY - h)];
    }, upd(f, t, dt, q) {
      f.dir = q.dir; f.lock = true;
      let x, y;
      if (t < .7) { const u = (t / .7) ** 1.6; x = lerp(q.p0[0], q.p1[0], u); y = lerp(q.p0[1], q.p1[1], u); }
      else if (t < 1.9) {
        const u = (t - .7) / 1.2, c = [q.pk[0], 2 * q.pk[1] - (q.p1[1] + q.p3[1]) / 2];
        x = (1 - u) ** 2 * q.p1[0] + 2 * u * (1 - u) * c[0] + u * u * q.p3[0];
        y = (1 - u) ** 2 * q.p1[1] + 2 * u * (1 - u) * c[1] + u * u * q.p3[1];
      } else { const u = smooth((t - 1.9) / 1); x = lerp(q.p3[0], q.p4[0], u); y = lerp(q.p3[1], q.p4[1], u); }
      f.x = x; f.y = y;
      if (!q.out && t >= .78) { q.out = 1; splash(q.p1[0] + q.dir * f.w * .2, false); }
      if (!q.in && t >= 1.85) { q.in = 1; splash(q.p3[0], true); }
      f.over = t > .6 && t < 2.1;
      return true;
    } },
    whale: { d: 5.4, moves: 1, start(f, q) {
      // spout in a spot with open air above the water (not under the pearl shell)
      q.y0 = f.y; q.x0 = f.x; q.xt = portrait ? clamp(f.x, W * .3, W * .7) : (f.x < W / 2 ? W * .24 : W * .76);
    }, upd(f, t, dt, q) {
      const top = surfY + f.h * .3;
      f.lock = true; f.spd = 0;
      if (t < 1.6) f.y = lerp(q.y0, top, smooth(t / 1.6));
      else if (t < 3.8) {
        f.y = top + Math.sin((t - 1.6) * 3) * 2;
        if (!q.snd) { q.snd = 1; SFX.spout(); ripple(f.x, 1.4); }
        const [bx, by] = localPt(f, ...anchorPt(f)), n = RM.matches ? 1 : 4, power = Math.min(1, (t - 1.6) * 3) * (t > 3 ? (3.4 - t) / .4 : 1);
        if (t < 3.4) for (let i = 0; i < n; i++) if (Math.random() < dt * 40) {
          const v = rnd(.7, 1) * power, sp = rnd(-1, 1) * (.2 + .9 * (1 - v));
          parts.push({ t: "drop", x: bx + rnd(-3, 3), y: Math.min(by, surfY - 3), vx: sp * S, vy: -S * (2.4 + .9 * v),
            g: S * 6, s: rnd(4, 8) * S / 150, life: 0, max: 2.6 });
        }
        if (t < 3.3 && Math.random() < dt * 8) parts.push({ t: "mist", x: bx + rnd(-1, 1) * S * .2, y: Math.min(by, surfY) - S * rnd(.4, 1), vx: rnd(-.3, .3) * S, vy: -S * .3, life: 0, max: 1.4, s: S * .35 });
        if (Math.random() < dt * 3) ripple(f.x + rnd(-1, 1) * f.w * .4, .4);
      } else f.y = lerp(top, q.y0, smooth((t - 3.8) / 1.6));
      f.x = lerp(q.x0, q.xt, smooth(t / 1.6)) + Math.sin(t * .7) * S * .1 - (t > 3.8 ? (q.xt - q.x0) * smooth((t - 3.8) / 1.6) * .5 : 0);
      f.over = t > 1.3 && t < 4.2;
      // on phone there is no open sky: fade the pearl shell back while the whale spouts
      root.classList.toggle("aq-spout", portrait && t > 1.4 && t < 4);
      return true;
    }, end() { root.classList.remove("aq-spout"); } },
    anglerfish: { d: 4.6, start() { SFX.sparkle(); }, upd(f, t, dt, q) {
      f.glow = t < .5 ? t / .5 : t > 3.8 ? (4.6 - t) / .8 : 1 + .15 * Math.sin(t * 9);
      f.spd = .3;
      if (Math.random() < dt * 6) { const [x, y] = localPt(f, ...anchorPt(f)); spark(x + rnd(-1, 1) * S * .3, y + rnd(-1, 1) * S * .3, S * .14); }
      if (!q.g && t > 1.6) { q.g = 1; SFX.sparkle(); }
    } },
    "sea-turtle": { d: 6.6, moves: 1, turn: "soft", start(f, q) {
      q.riders = fish.filter(o => o !== f && !o.trick && !o.ride && !o.scene && o.a.size <= 1.05 && (o.a.kind === "fish" || o.a.kind === "seahorse"))
        .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y)).slice(0, 3);
      q.riders.forEach((o, i) => { o.ride = { host: f, i: q.riders.length === 1 ? 1 : i, t: 0 }; });
      q.y0 = clamp(f.y, surfY + f.h * 1.4, floorY - f.h * .2); q.y1 = f.y; SFX.toot();
    }, upd(f, t, dt, q) {
      f.x += S * .45 * f.dir * dt;
      if ((f.x < f.w * .6 && f.dir < 0) || (f.x > W - f.w * .6 && f.dir > 0)) f.dir *= -1;
      f.y = lerp(q.y1, q.y0, smooth(t / .8)) + Math.sin(t * 1.6) * S * .06;
      f.mr += Math.sin(t * 2.4) * .05;
      if (Math.random() < dt * 2) parts.push({ t: "note", x: f.x + rnd(-.3, .3) * f.w, y: f.y - f.h * .7, vx: 0, vy: -S * .4, life: 0, max: 1.4, s: S * .22, c: "#fff", txt: "♪" });
      if (t > this.d - .6 && !q.released) releaseRiders(q);
      return true;
    }, end(f, q) { releaseRiders(q); } },
    crab: { d: 3.8, start(f, q) { q.x0 = f.x; q.y0 = f.y; }, upd(f, t, dt, q) {
      if (t < 1.1) {
        const k = (t % .37) / .37, n = Math.floor(t / .37);
        f.my *= 1 + .14 * bump(k, 0, .5); f.mx *= 1 + .08 * bump(k, 0, .5);
        if (q.n !== n) { q.n = n; SFX.click(); }
      } else {
        const u = t - 1.1, n = Math.floor(u / .34);
        f.x = clamp(q.x0 + Math.sin(u * 4.2) * S * .5, f.w * .5, W - f.w * .5);
        f.bob += -Math.abs(Math.sin(u * 8.4)) * S * .13; f.mr += Math.sin(u * 8.4) * .13;
        if (q.m !== n) { q.m = n; SFX.bop(n); if (n % 2) SFX.click();
          parts.push({ t: "note", x: f.x + rnd(-.4, .4) * f.w, y: f.y - f.h * .6, vx: rnd(-.2, .2) * S, vy: -S * .5, life: 0, max: 1.2, s: S * .24, c: "#fff6c0", txt: n % 2 ? "♪" : "♫" }); }
      }
      f.y = q.y0;
      return true;
    } },
    starfish: { d: 6.2, moves: 1, start(f, q) {
      q.x0 = f.x; q.y0 = f.y; q.z0 = f.z; q.gx = clamp(f.x, W * .25, W * .75); q.gy = surfY + (floorY - surfY) * .32; q.by = floorY + (H - floorY) * .35;
      q.st = clamp(S * 1.6 / (f.d / lerp(1, f.heroS, f.spot)), 1.3, 2.4); // large as when pressed right up against the glass
      SFX.hop();
    }, upd(f, t, dt, q) {
      const st = q.st;
      if (t < .8) {
        const u = smooth(t / .8);
        f.x = lerp(q.x0, q.gx, u); f.y = lerp(q.y0, q.gy, u) - Math.sin(u * Math.PI) * S * .6; f.z = lerp(q.z0, 1.4, u);
        const s = lerp(1, st, spring(t / .8)); f.mx *= s; f.my *= s; f.mr += u * TAU;
      } else if (t < 5.2) {
        if (!q.p) { q.p = 1; SFX.suction(); parts.push({ t: "ring", x: f.x, y: f.y, life: 0, max: .6, s: f.w * st * .7 }); }
        if (!q.s && t > 1.3) { q.s = 1; SFX.squeak(); }
        const u = (t - .8) / 4.4, s = st * (1 + .025 * Math.sin(t * 3));
        f.x = q.gx + Math.sin(u * 7) * S * .05; f.y = lerp(q.gy, q.by, smooth(u)); f.z = 1.4;
        f.mx *= s; f.my *= s; f.mr += Math.sin(t * 1.5) * .08;
        // subtle glint on the glass where it sticks
        if (Math.random() < dt * 2) spark(f.x + rnd(-.4, .4) * f.w * st, f.y + rnd(-.4, .4) * f.h * st, S * .12);
      } else {
        const u = smooth((t - 5.2) / 1), s = lerp(st, 1, u);
        f.mx *= s; f.my *= s; f.z = lerp(1.4, q.z0, u); f.y = lerp(q.by, sandY(q.z0) - f.h * .42, u);
      }
      return true;
    }, end(f, q) { f.z = q.z0 ?? f.z; } },
    jellyfish: { d: 3.4, upd(f, t, dt, q) {
      const n = Math.floor(t / .8), k = (t % .8) / .8;
      f.pulseLock = true;
      if (n !== q.n && n < 4) {
        q.n = n; f.vy = -S * (f.y < surfY + f.h * 1.5 ? .2 : .9); SFX.pulse(n);
        for (let i = 0; i < 5; i++) spark(f.x + rnd(-.5, .5) * f.w, f.y + rnd(-.3, .5) * f.h, S * .12, "pink");
      }
      f.mx *= 1 - .14 * bump(k, 0, .35); f.my *= 1 + .1 * bump(k, 0, .35);
      f.glow = Math.min(1, t * 3) * (t > 2.8 ? (3.4 - t) / .6 : 1);
    }, end(f) { f.pulseLock = false; } },
    "manta-ray": { d: 2.8, moves: 1, turn: "full", start(f, q) {
      q.R = Math.min(S * .95, (floorY - surfY) * .26); q.dir = f.dir; q.x0 = f.x; q.y0 = f.y;
      q.cx = f.x; q.cy = clamp(f.y - q.R, surfY + q.R + f.h * .6, floorY - q.R); SFX.swoosh();
    }, upd(f, t, dt, q) {
      f.dir = q.dir; f.lock = true;
      const u = Math.min(1, t / 2.3), a = Math.PI / 2 - q.dir * TAU * smooth(u);
      let x = q.cx + q.dir * smooth(u) * S * .9 + Math.cos(a) * q.R, y = q.cy + Math.sin(a) * q.R;
      if (t > 2.3) x += q.dir * S * 1.4 * (t - 2.3);
      const k = smooth(Math.min(1, t / .3));
      f.x = lerp(q.x0, x, k); f.y = lerp(q.y0, y, k);
      return true;
    } },
    shark: { d: 5, moves: 1, turn: "soft", start() { SFX.hehe(); }, upd(f, t, dt, q) {
      if (t < .8) {
        f.mx *= 1 + .14 * bump(t, 0, .8); f.my *= 1 + .14 * bump(t, 0, .8); f.spd = .1;
        if (!q.g) { q.g = 1; const [x, y] = mouthPt(f); for (let i = 0; i < 4; i++) spark(x + rnd(-.2, .2) * f.w, y + rnd(-.1, .1) * f.h, S * .2); }
        return false;
      }
      if (!q.lap) {
        q.lap = 1; SFX.dash(); q.bx = f.x; q.by = f.y;
        q.cx = W / 2; q.cy = (surfY + floorY) / 2; q.rx = W * .36; q.ry = (floorY - surfY) * .3;
        q.a0 = Math.atan2((f.y - q.cy) / q.ry, (f.x - q.cx) / q.rx);
        q.s = -Math.sin(q.a0) * f.dir >= 0 ? 1 : -1;
      }
      if (t < 4.4) {
        const u = (t - .8) / 3.6, a = q.a0 + q.s * TAU * smooth(u), k = smooth(Math.min(1, (t - .8) / .6));
        f.x = lerp(q.bx, q.cx + Math.cos(a) * q.rx, k); f.y = lerp(q.by, q.cy + Math.sin(a) * q.ry, k);
        if (Math.random() < dt * 14) { const [x, y] = localPt(f, .95, .5); addBubble(x, y, rnd(.03, .06), f.z); }
        return true;
      }
      f.scare = .4;
      return false;
    } },
    seahorse: { d: 3.2, start() { SFX.twirl(); }, upd(f, t, dt, q) {
      if (t < 1.6) { let s = Math.cos(t / 1.6 * 2 * TAU); if (Math.abs(s) < .12) s = s < 0 ? -.12 : .12; f.mx *= s; }
      f.bob += Math.sin(t * 5) * S * .16 * bump(t, 0, 3.2);
      f.mr += Math.sin(t * 9) * .14 * bump(t, 1.4, 3.2); f.spd = .2;
      const n = Math.floor(t / .45);
      if (q.n !== n) { q.n = n; parts.push({ t: "note", x: f.x + rnd(-.4, .4) * f.w, y: f.y - f.h * .4, vx: rnd(-.2, .2) * S, vy: -S * .45, life: 0, max: 1.3, s: S * .22, c: "#ff8fc6", txt: "♥" }); }
    } },
    clownfish: { d: 6.6, moves: 1, turn: "soft", start(f, q) {
      q.x0 = f.x; q.y0 = f.y; q.z0 = f.z; q.cx = coral.x; q.cy = coral.by - coral.h * .45; q.cz = coral.z - .03;
    }, upd(f, t, dt, q) {
      if (t < 1.8) {
        const u = smooth(t / 1.8);
        f.x = lerp(q.x0, q.cx, u); f.y = lerp(q.y0, q.cy, u) - Math.sin(u * Math.PI) * S * .3; f.z = lerp(q.z0, q.cz, Math.min(1, u * 1.5));
      } else if (t < 2.6) { f.x = q.cx; f.y = q.cy + Math.sin(t * 3) * 2; f.z = q.cz; f.vx = 0; }
      else if (t < 4.4) {
        const right = t < 3.5, b = right ? bump(t, 2.6, 3.4) : bump(t, 3.6, 4.4), side = right ? 1 : -1;
        f.x = q.cx + side * coral.w * .42 * b; f.y = q.cy; f.z = q.cz;
        f.lock = true; f.dir = side; f.dirS = side;
        const k = right ? "a" : "b";
        if (b > .9 && !q[k]) { q[k] = 1; SFX.peek(); }
      } else if (t < 5.2) {
        const u = smooth((t - 4.4) / .8);
        f.x = q.cx; f.y = lerp(q.cy, q.cy - coral.h * .8, u); f.z = u > .5 ? coral.z + .05 : q.cz;
        if (!q.out) { q.out = 1; SFX.peekaboo(); for (let i = 0; i < 6; i++) spark(q.cx + rnd(-.5, .5) * coral.w, q.cy - coral.h * .4 + rnd(-.3, .3) * coral.h, S * .18); }
      } else { f.z = lerp(f.z, q.z0, Math.min(1, dt * 2)); return false; }
      return true;
    }, end(f, q) { if (q.z0 != null) f.tz = q.z0; } },
    goldfish: { d: 2.6, start(f, q) { SFX.blub(); q.b = { x: f.x, y: f.y, r: 2, ph: rnd(0, TAU), vy: 0, free: false, z: f.z }; bigs.push(q.b); }, upd(f, t, dt, q) {
      const b = q.b;
      if (t < 1.5 && !b.free) {
        const [mx, my] = mouthPt(f);
        b.r = Math.max(2, S * .34 * smooth(t / 1.5)); b.x = mx + f.dir * b.r * .92; b.y = my; f.spd = .04;
        f.mx *= 1 + .05 * Math.sin(t * 18); f.my *= 1 + .05 * Math.sin(t * 18);
      } else if (!b.free) { b.free = true; b.vy = -S * .2; f.vx = -f.dir * S * .8; f.scare = .5; }
    }, end(f, q) { if (q.b) q.b.free = true; } },
    tang: { d: 2.6, moves: 1, turn: "soft", start(f, q) { q.y0 = clamp(f.y, surfY + f.h * 1.2 + S * .45, floorY - f.h * .4 - S * .45); q.x = f.x; q.dir = f.dir; q.yb = f.y; }, upd(f, t, dt, q) {
      if (t > 2.4) return false;
      q.x += q.dir * S * 2.6 * dt;
      if ((q.x < f.w * .6 && q.dir < 0) || (q.x > W - f.w * .6 && q.dir > 0)) q.dir *= -1;
      const tri = u => 2 * Math.abs(2 * (u - Math.floor(u + .5))) - 1, k = smooth(Math.min(1, t / .3));
      f.x = q.x; f.y = lerp(q.yb, q.y0 + tri(t * 1.9) * S * .45, k);
      const n = Math.floor(t * 3.8 + .5);
      if (n !== q.n) { q.n = n; SFX.zig(n); }
      if (Math.random() < dt * 12) { const [x, y] = localPt(f, .95, .5); addBubble(x, y, rnd(.025, .05), f.z); }
      return true;
    } },
  };

  function releaseRiders(q) {
    if (q.released) return; q.released = 1;
    (q.riders || []).forEach(o => { if (o.ride) { o.ride = null; o.lock = false; o.vy = -S * 1.1; o.vx = rnd(-1, 1) * S * .6; o.scare = .6; } });
  }

  function startTrick(f, withName) {
    if (f.trick || f.ride) return false;
    f.trick = { def: TRICKS[f.id], t: 0, q: {}, wait: withName ? .8 : 0, started: false };
    if (withName) whenQuiet(() => Game.say(cap(f.a.def) + "!", null, "aqua-name-" + f.id));
    return true;
  }
  function endTrick(f) {
    const tr = f.trick; if (!tr) return;
    if (tr.started && tr.def.end) tr.def.end(f, tr.q);
    f.trick = null; f.lock = false; f.over = false; f.glow = 0; f.turn = null;
  }

  /* ---------- Bubbles, food, particles ---------- */
  function addBubble(x, y, r, z) {
    if (bubbles.length > 140) return;
    bubbles.push({ x, y, r: r * S, vy: -S * rnd(.45, .7) - r * S * 3, ph: rnd(0, TAU), z: z ?? .5 });
  }
  function spark(x, y, s, color) { parts.push({ t: "spark", x, y, vx: rnd(-.3, .3) * S, vy: rnd(-.5, .1) * S, life: 0, max: rnd(.6, 1.1), s, rot: rnd(0, TAU), c: color }); }
  function sparkRing(x, y, n, r, s) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rnd(-.2, .2);
      parts.push({ t: "spark", x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, life: 0, max: rnd(.7, 1.2), s: s * rnd(.7, 1.2), rot: rnd(0, TAU), big: 1 });
    }
  }
  function ripple(x, amp) { ripples.push({ x, t: 0, amp: amp * S * .05 }); if (ripples.length > 14) ripples.shift(); }
  function splash(x, big) {
    SFX.splash(big); ripple(x, big ? 2.2 : 1.5);
    const n = RM.matches ? 6 : big ? 26 : 16;
    for (let i = 0; i < n; i++) parts.push({ t: "drop", x: x + rnd(-1, 1) * S * .3, y: surfY, vx: rnd(-1, 1) * S * 1.1, vy: -S * rnd(1.2, 2.6), g: S * 7, s: rnd(2.5, 5.5) * S / 150, life: 0, max: 2 });
    for (let i = 0; i < 8; i++) addBubble(x + rnd(-1, 1) * S * .4, surfY + rnd(10, S * .5), rnd(.03, .07), .8);
  }

  function sprinkle(x, many) {
    if (fish.length && fish.every(f => isFull(f) || f.scene || f.out) && allFullT < 0 && !Game.isTalking()) {
      allFullT = T; Game.say("Alle fiskene er mætte. Tryk på dem, så laver de tricks!", null, "aqua-all-full");
    }
    const n = many ? 4 : 2;
    for (let i = 0; i < n && flakes.length < 70; i++) {
      // Roughly 1 in 7 is a heavy brown pellet that sinks quickly to the bottom. Swimmers ignore them,
      // so the crab and starfish can also get food (a bit harder, never impossible).
      const pellet = Math.random() < .14;
      flakes.push({ x: clamp(x + rnd(-1, 1) * S * .28, 10, W - 10), y: surfY + rnd(2, 12), vy: S * (pellet ? rnd(.5, .62) : rnd(.17, .25)),
        ph: rnd(0, TAU), z: rnd(.3, .95), rot: rnd(0, TAU), c: pellet ? "#8a5a2b" : FLAKE_COLORS[Math.random() * FLAKE_COLORS.length | 0],
        pellet, life: 0, landed: false, dead: false });
    }
    ripple(x, many ? .7 : .35); SFX.sprinkle();
    if (!handShown) { handShown = true; const h = q(".aq-hand"); if (h) h.hidden = true; }
  }

  function eat(f, fl) {
    fl.dead = true; f.eatT = .32; SFX.nom();
    const [mx, my] = mouthPt(f); addBubble(mx, my - 4, .03, f.z); addBubble(mx + 6, my - 10, .02, f.z);
    if (f.ride || f.scene) return;
    if (f.baby) { // baby gets full like the others, but stays small
      f.eaten = (f.eaten || 0) + 1;
      if (f.eaten >= FULL_FLAKES) { f.eaten = 0; f.napUntil = Date.now() + NAP_SEC * 1000 * rnd(.85, 1.15); }
      return;
    }
    f.food++; state.food[f.id] = f.food;
    f.eaten = (f.eaten || 0) + 1;
    if (f.eaten >= FULL_FLAKES) {
      f.eaten = 0; f.napUntil = Date.now() + NAP_SEC * 1000 * rnd(.85, 1.15); (state.nap = state.nap || {})[f.id] = f.napUntil;
      if (!fullSaid && !demo) { fullSaid = true; later(() => whenQuiet(() => { if (!scene) Game.say("Fisken er mæt! Nu vil den hellere lege.", null, "aqua-full"); }), 900); }
      if (f.grown && canHaveBaby(f.id)) {
        const l = state.ready || (state.ready = {});
        l[f.id] = (l[f.id] || 0) + 1;
        if (l[f.id] >= EGG_FULLS) { l[f.id] = 0; later(() => layEgg(f), 2500); }
      }
    }
    if (!f.grown && f.food >= GROW_FLAKES) growUp(f);
    else {
      saveState();
      if (!f.grown && !growHint && f.food >= 2) { growHint = true; later(() => { if (!Game.isTalking() && !scene) Game.say("Når fiskene spiser, bliver de store!", null, "aqua-grows"); }, 700); }
    }
  }

  function growUp(f) {
    f.grown = true; f.growT = 0; saveState();
    SFX.plop(); sparkRing(f.x, f.y, RM.matches ? 8 : 18, S * 1.4, S * .22);
    parts.push({ t: "ring", x: f.x, y: f.y, life: 0, max: .7, s: f.w * 1.6 });
    later(() => whenQuiet(() => { if (!scene) Game.say(cap(f.a.def) + " er blevet stor!", null, "aqua-big-" + f.id); }), 300);
  }

  /* ---------- Eggs and babies ---------- */
  const canHaveBaby = id => !state.babies.includes(id) && !state.eggs.includes(id);
  const findParent = id => fish.find(o => o.id === id && !o.baby);
  // An egg on the sand (or a bubble mid-water for dolphin and whale) near the parent
  function addEgg(id, f, fresh) {
    const bubble = LIVE_BIRTH.has(id), z = f ? clamp(f.z, .35, .9) : rnd(.4, .85);
    let x = f ? f.x + rnd(-.4, .4) * S : rnd(W * .2, W * .8);
    if (chest && Math.abs(x - chest.x) < chest.w * .7) x = chest.x + (x < chest.x ? -1 : 1) * chest.w * .8;
    const e = { id, bubble, x: clamp(x, S * .6, W - S * .6), z, y: 0, fresh: fresh ? 0 : 1, wig: 0, timer: rnd(1.5, 3), ph: rnd(0, TAU), hatch: -1, isEgg: true,
      fy: f ? f.y : lerp(surfY, floorY, .45) };
    eggs.push(e); placeEgg(e);
    return e;
  }
  function placeEgg(e) {
    e.x = clamp(e.x, S * .6, W - S * .6);
    if (e.bubble) { e.r = S * .5; e.y = clamp(e.fy, surfY + S * 1.1, floorY - S * .9) + Math.sin(e.ph) * S * .08; }
    else { e.r = S * .2 * (.7 + .3 * e.z); e.y = sandY(e.z) - e.r; }
  }
  function layEgg(f) {
    if (!alive || !fish.includes(f) || !canHaveBaby(f.id)) return;
    state.eggs.push(f.id); saveState();
    const e = addEgg(f.id, f, true);
    SFX.plop(); sparkRing(e.x, e.y, RM.matches ? 5 : 10, S * .8, S * .16);
    whenQuiet(() => { if (!scene && !bookOpen) Game.say(e.bubble ? "Se, en lille boble! Tryk på den!" : "Se, et æg! Tryk på det!", null, e.bubble ? "aqua-baby-bubble" : "aqua-egg"); });
  }
  function startHatch(e) {
    if (e.hatch >= 0) return;
    e.hatch = 0; SFX.click(); Game.stopTalking();
  }
  // once the egg finishes cracking, the baby emerges
  function finishHatch(e) {
    eggs.splice(eggs.indexOf(e), 1);
    state.eggs = state.eggs.filter(k => k !== e.id);
    const parent = findParent(e.id);
    if (!parent || state.babies.includes(e.id)) { saveState(); return; }
    state.babies.push(e.id); saveState();
    const u = createFish(e.id, e.x, e.bubble ? e.y : e.y - S * .25, parent);
    u.popIn = 0; u.z = u.tz = e.z; updateDims(u); u.vy = e.bubble ? 0 : -S * .6;
    fish.push(u);
    SFX.goldPop(); SFX.plop(); Game.sfx.right();
    sparkRing(e.x, e.y, RM.matches ? 8 : 16, S * 1.2, S * .2);
    parts.push({ t: "ring", x: e.x, y: e.y, life: 0, max: .6, s: e.r * 3 });
    for (let i = 0; i < 8; i++) addBubble(e.x + rnd(-1, 1) * e.r, e.y + rnd(-1, .5) * e.r, rnd(.02, .05), e.z);
    heard.add(e.id);
    Game.say(cap(parent.a.def) + " har fået en unge!", null, "aqua-baby-" + e.id);
  }
  function updateEggs(dt) {
    for (const e of eggs.slice()) {
      e.ph += dt * 1.3;
      if (e.fresh < 1) e.fresh = Math.min(1, e.fresh + dt / .5);
      if (e.hatch >= 0) { e.hatch += dt / (RM.matches ? .25 : .55); if (e.hatch >= 1) { finishHatch(e); continue; } }
      else if ((e.timer -= dt) <= 0) { e.timer = rnd(2.2, 4); e.wig = 1; }
      e.wig = Math.max(0, e.wig - dt * 1.5);
      placeEgg(e);
    }
  }
  function drawEgg(e) {
    const k = e.hatch >= 0 ? e.hatch : 0, s = spring(e.fresh) * (1 + .22 * k);
    const wob = RM.matches ? 0 : Math.sin(T * 22) * (.2 * e.wig + .3 * k);
    cx.save();
    if (e.bubble) {
      // baby visible inside the bubble
      cx.translate(e.x, e.y); cx.rotate(wob * .3); cx.scale(s, s);
      const img = getImg(e.id + "-baby"), r = e.r;
      if (ready(img)) {
        const ar = img.naturalHeight / img.naturalWidth, w = r * 1.35, h = w * ar;
        cx.globalAlpha = .95; cx.drawImage(img, -w / 2, -h / 2, w, h);
      }
      cx.globalAlpha = 1 - k * .6; cx.drawImage(SPR.bubble, -r, -r, r * 2, r * 2);
      cx.globalAlpha = .35; cx.strokeStyle = "#fff"; cx.lineWidth = Math.max(2, r * .05);
      cx.beginPath(); cx.arc(0, 0, r * .96, 0, TAU); cx.stroke();
    } else {
      const r = e.r;
      cx.globalAlpha = .22; cx.fillStyle = "#06243f";
      cx.beginPath(); cx.ellipse(e.x, e.y + r * .95, r * .9 * s, r * .22 * s, 0, 0, TAU); cx.fill();
      cx.globalAlpha = 1;
      cx.translate(e.x, e.y + r); cx.rotate(wob); cx.scale(s, s); // rocks around bottom of egg
      const g = cx.createRadialGradient(-r * .3, -r * 1.35, r * .1, 0, -r, r * 1.1);
      g.addColorStop(0, "#fffef6"); g.addColorStop(.7, "#fbe9c8"); g.addColorStop(1, "#e2c596");
      cx.fillStyle = g; cx.strokeStyle = "rgba(120,80,30,.45)"; cx.lineWidth = Math.max(1.5, r * .07);
      cx.beginPath(); cx.ellipse(0, -r, r * .78, r, 0, 0, TAU); cx.fill(); cx.stroke();
      cx.fillStyle = "rgba(255,143,184,.55)";
      for (const [px, py, pr] of [[-.3, -1.3, .14], [.28, -.75, .11], [-.1, -.5, .08], [.22, -1.45, .09]]) { cx.beginPath(); cx.arc(px * r, py * r, pr * r, 0, TAU); cx.fill(); }
      cx.fillStyle = "rgba(255,255,255,.7)"; cx.beginPath(); cx.ellipse(-r * .3, -r * 1.45, r * .14, r * .22, -.4, 0, TAU); cx.fill();
      if (k > .25) { // crack
        cx.strokeStyle = "rgba(90,55,20,.8)"; cx.lineWidth = Math.max(1.5, r * .08); cx.beginPath();
        const n = 5, b = r * .78 * Math.min(1, (k - .25) * 2);
        cx.moveTo(-b, -r * 1.05);
        for (let i = 1; i <= n; i++) cx.lineTo(-b + 2 * b * i / n, -r * (1.05 + (i % 2 ? -.12 : .1)));
        cx.stroke();
      }
    }
    cx.restore();
  }

  function spawnGold(x, y) {
    golds.push({ x: x ?? chest.x, y: y ?? chest.by - chest.h * .62, r: S * .3, ph: rnd(0, TAU), vy: -S * .28, x0: x ?? chest.x, t: 0 });
    chest.wig = .7; SFX.goldAppear(); lastGold = T;
    for (let i = 0; i < 4; i++) addBubble(chest.x + rnd(-.3, .3) * chest.w, chest.by - chest.h * .6, rnd(.02, .05), chest.z);
    if (pearlHint < 1 && hintN < 3 && state.found.length < BEGINNER_COUNT && !Game.isTalking() && !scene) { pearlHint++; hintN++; later(() => { if (!Game.isTalking() && !scene) Game.say("Pop de gyldne bobler!", null, "aqua-bubbles"); }, 900); }
  }

  function popGold(b) {
    golds.splice(golds.indexOf(b), 1);
    SFX.goldPop(); sparkRing(b.x, b.y, RM.matches ? 6 : 12, S * 1.1, S * .2);
    for (let i = 0; i < 6; i++) addBubble(b.x + rnd(-1, 1) * b.r, b.y + rnd(-1, 1) * b.r, rnd(.02, .05), .9);
    pearlHint = 9;
    flyPearl(b.x, b.y);
    nextGold = T + rnd(5, 9);
  }

  // A pearl flies from (x, y) to the next slot in the pearl shell
  function flyPearl(x, y) {
    if (state.pearls + inFlight >= PEARLS_NEEDED) return;
    const nr = state.pearls + inFlight; inFlight++;
    const slot = root.querySelectorAll(".aq-pearl")[nr], el = document.createElement("div");
    el.className = "aq-fly"; root.appendChild(el);
    const rr = root.getBoundingClientRect(), sr = slot.getBoundingClientRect();
    const tx = sr.left + sr.width / 2 - rr.left, ty = sr.top + sr.height / 2 - rr.top;
    const mx = (x + tx) / 2 + rnd(-1, 1) * S * .5, my = Math.min(y, ty) - S * .3;
    const anim = el.animate([
      { transform: `translate(${x}px,${y}px) scale(1.3)` },
      { transform: `translate(${mx}px,${my}px) scale(1.5)`, offset: .45 },
      { transform: `translate(${tx}px,${ty}px) scale(1)` }], { duration: RM.matches ? 300 : 750, easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" });
    anim.onfinish = () => {
      el.remove(); if (!alive) return;
      inFlight--; state.pearls++; saveState(); renderPearls(state.pearls - 1);
      SFX.ding(state.pearls);
      const hasNew = SPECIES.some(a => !state.found.includes(a.id));
      if (state.pearls >= PEARLS_NEEDED) {
        // chest waits until an ongoing fact finishes reading (otherwise the reveal interrupts it)
        const open = () => { Game.say(hasNew ? "Fem perler! Skattekisten åbner sig!" : "Fem perler!", null, hasNew ? ["num-5", "aqua-chest"] : "num-5"); later(openChest, 700); };
        if (factPlaying()) whenQuiet(open, 12000); else open();
      }
      else if (factPlaying()) { if (state.pearls === 1 && !state.pearlSaid) whenQuiet(() => { if (!scene && !state.pearlSaid) { state.pearlSaid = 1; saveState(); Game.say("Én! En perle! Saml fem perler, så åbner skattekisten!", null, ["num-1", "aqua-pearl"]); } }, 12000); }
      else if (state.pearls === 1 && !state.pearlSaid) { state.pearlSaid = 1; saveState(); Game.say("Én! En perle! Saml fem perler, så åbner skattekisten!", null, ["num-1", "aqua-pearl"]); }
      else Game.say(String(state.pearls), null, "num-" + state.pearls);
    };
  }

  function renderPearls(hopIdx) {
    root.querySelectorAll(".aq-pearl").forEach((p, i) => {
      p.classList.toggle("full", i < state.pearls);
      if (i === hopIdx) { p.classList.remove("hop"); void p.offsetWidth; p.classList.add("hop"); }
    });
  }

  /* ---------- Treasure chest and new creature ---------- */
  // Where the creature stands in the spotlight: mid-water, except crab and starfish right up front on the sand
  function heroPoint(f) {
    const y = surfY + (floorY - surfY) * (portrait ? .5 : .52);
    if (f && (f.a.kind === "crab" || f.a.kind === "starfish")) return [W / 2, Math.max(y, H - f.h * .62)];
    return [W / 2, y];
  }
  function heroScale(f) {
    const base = S * f.a.size * (f.grown ? 1 : .68);
    return Math.max(1, Math.min(H * .42, W * (portrait ? .5 : .46)) / base);
  }

  function openChest() {
    if (scene) return;
    closeBook();
    const a = SPECIES.find(x => !state.found.includes(x.id));
    scene = { kind: "chest", t: 0, a, f: null, phase: 0 };
    // pearls fly down into the chest
    const rr = root.getBoundingClientRect();
    root.querySelectorAll(".aq-pearl").forEach((p, i) => {
      const r = p.getBoundingClientRect(), el = document.createElement("div"); el.className = "aq-fly"; root.appendChild(el);
      const x0 = r.left + r.width / 2 - rr.left, y0 = r.top + r.height / 2 - rr.top;
      const an = el.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${chest.x + (i - 2) * chest.w * .08}px,${chest.by - chest.h * .55}px) scale(.5)`, opacity: .9 }],
        { duration: 800, delay: i * 70, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" });
      an.onfinish = () => el.remove();
    });
    state.pearls = 0; saveState(); renderPearls();
    later(() => SFX.rumble(), 1000);
  }

  function showcaseFish(f) {
    if (scene) return;
    endTrick(f); if (f.ride) f.ride = null;
    if (f.out) { // bring back to spotlight even if it had swum away
      if (f.x < 0 || f.x > W) f.x = f.x < 0 ? -f.w * .5 : W + f.w * .5;
      f.out = null;
    }
    scene = { kind: "show", t: 0, f, phase: 1, t0: 0, x0: f.x, y0: f.y, z0: f.z };
    f.scene = true; f.heroS = heroScale(f); f.spotT = 1; f.lock = false;
    Game.say(cap(f.a.def) + "!", null, "aqua-name-" + f.id); heard.add(f.id);
    showNameBanner(f.a.name);
  }

  function showNameBanner(txt) {
    const n = q(".aq-name"); n.textContent = txt;
    n.classList.remove("show"); void n.offsetWidth; if (txt) n.classList.add("show");
  }

  function updateScene(dt) {
    const s = scene; s.t += dt; const t = s.t;
    if (s.kind === "chest" && s.phase === 0) {
      dimT = t < .4 ? .1 : .38;
      chest.front = true;
      chest.shake = RM.matches ? 0 : clamp((t - .8) / 1.8, 0, 1) ** 1.5;
      chest.glow = clamp((t - .3) / 2.1, 0, 1);
      if (Math.random() < dt * 10 * chest.glow) addBubble(chest.x + rnd(-.35, .35) * chest.w, chest.by - chest.h * .58, rnd(.02, .04), chest.z);
      if (Math.random() < dt * 9 * chest.glow) spark(chest.x + rnd(-.45, .45) * chest.w, chest.by - chest.h * rnd(.5, .7), S * rnd(.1, .18));
      if (t >= 2.6) {
        s.phase = 1; s.t0 = t; chest.openT = 1; chest.shake = 0; SFX.burst();
        for (let i = 0; i < (RM.matches ? 12 : 50); i++) addBubble(chest.x + rnd(-.4, .4) * chest.w, chest.by - chest.h * rnd(.4, .7), rnd(.02, .08), 1.2);
        sparkRing(chest.x, chest.by - chest.h * .6, RM.matches ? 8 : 22, S * 2, S * .26);
        if (s.a) {
          const f = createFish(s.a.id, chest.x, chest.by - chest.h * .55);
          f.z = .6; f.scene = true; f.heroS = heroScale(f); f.spot = 0; f.spotT = 1; f.dir = f.x < W / 2 ? 1 : -1; f.dirS = f.dir;
          fish.push(f); s.f = f; s.x0 = f.x; s.y0 = f.y; s.z0 = f.z;
          state.found.push(s.a.id); state.newIds = (state.newIds || []).concat(s.a.id); saveState(); heard.add(s.a.id);
          q(".aq-bookbtn").classList.add("new");
        } else {
          Game.burst(chest.x, chest.by - chest.h * .6, "🐠🐟⭐🐡✨🐚🌟🐙");
          fish.forEach(o => { if (!o.trick && !o.a.front) { o.vy = -S * 1.4; o.scare = .6; } });
          Game.say("Wow!", null, "praise-4");
          s.phase = 3; s.t3 = t + 1.6;
        }
      }
      return;
    }
    const f = s.f;
    if (s.phase === 1) {
      // creature swims forward to the glass, close to us
      dimT = .55;
      const u = clamp((t - s.t0) / 1.7, 0, 1), e = smooth(u), [hx, hy] = heroPoint(f);
      f.x = lerp(s.x0, hx, e); f.y = lerp(s.y0, hy, e) - (s.kind === "chest" ? Math.sin(u * Math.PI) * S * .5 : 0);
      f.z = lerp(s.z0, 1, e); f.vx = (hx - s.x0) * .3; f.vy = 0;
      if (!f.a.front && Math.abs(hx - s.x0) > 4) { f.dir = hx > s.x0 ? 1 : -1; }
      if (s.kind === "chest" && !s.said && t - s.t0 > .5) {
        s.said = 1; showNameBanner(f.a.name);
        // Name, then one full fact. The scene (and tap lock) lasts only until half the fact is spoken;
        // the rest finishes playing while the child can already keep playing (voice stops on the next speaking tap).
        const fl = FACTS[f.id] || [], fact = fl[0];
        Game.say((f.a.isFish ? "En ny fisk! Det er " : "Et nyt havdyr! Det er ") + f.a.def + "!", null,
          fact ? ["aqua-new-" + f.id, "fact-" + f.id + "-0"] : "aqua-new-" + f.id);
        state.factHeard = state.factHeard || []; if (fact && !state.factHeard.includes(f.id)) { state.factHeard.push(f.id); saveState(); }
        if (fact) { s.lockUntil = t + 2.5 + fact.length * .065 * .5; markFact(fact); factEnd += 2500; } // name ~2.5s + half of fact (~65 ms/char)
        SFX.sparkle();
      }
      if (Math.random() < dt * 5) spark(f.x + rnd(-.6, .6) * f.w, f.y + rnd(-.5, .5) * f.h, S * .16);
      if (t - s.t0 > (s.kind === "chest" ? 3.6 : 1.9)) {
        // during the trick, shrink slightly for room (or almost normal size if it swims away)
        s.phase = 2; startTrick(f, false); f.spotT = .62; showNameBanner("");
        if (f.trick && f.trick.def.moves) { f.spotT = .22; f.spot = Math.min(f.spot, .55); dimT = .2; }
      }
    } else if (s.phase === 2) {
      if (!f.trick && t >= (s.lockUntil || 0)) {
        s.phase = 3; s.t3 = t; f.scene = false; f.spotT = 0; showNameBanner("");
        chest.openT = 0; chest.glow = 0; newGoal(f); f.tz = rnd(.5, .9);
      }
    } else if (s.phase === 3) {
      dimT = 0; chest.openT = 0; chest.glow = Math.max(0, chest.glow - dt);
      if (t - s.t3 > 1.4) {
        chest.front = false;
        const all = SPECIES.every(a => state.found.includes(a.id));
        if (s.kind === "chest" && s.a && all) {
          Game.burst(W / 2, H / 2, "🐠🐟⭐🐡✨🐚🌟🐙"); Game.sfx.fanfare();
          later(() => Game.say("Du har fundet alle havdyrene! Hurra!", null, "aqua-all"), 300);
        }
        scene = null;
      }
    }
  }

  /* ---------- Aquarium Book ---------- */
  function openBook() {
    if (scene) return;
    bookOpen = true; SFX.page();
    const newIds = state.newIds || [];
    q(".aq-grid").innerHTML = SPECIES.map(a => {
      const found = state.found.includes(a.id), m = Math.min(GROW_FLAKES, state.food[a.id] || 0), adult = m >= GROW_FLAKES;
      if (!found) return `<button class="aq-card sil" data-id="${a.id}" aria-label="Ikke fundet endnu"><img src="${IMG_DIR}${a.id}-baby.webp" alt=""><span class="aq-q">?</span></button>`;
      return `<button class="aq-card${newIds.includes(a.id) ? " new" : ""}" data-id="${a.id}" aria-label="${a.name}">
        <img src="${IMG_DIR}${a.id}-${adult ? "adult" : "baby"}.webp" alt="">${adult ? `<span class="aq-star">⭐</span>` : ""}${state.babies.includes(a.id) ? `<span class="aq-babybadge">🍼</span>` : ""}
        <span class="aq-card-name">${a.name}</span>
        ${adult ? "" : `<span class="aq-dots">${Array.from({ length: GROW_FLAKES }, (_, i) => `<i${i < m ? ' class="full"' : ""}></i>`).join("")}</span>`}</button>`;
    }).join("");
    root.querySelectorAll(".aq-card").forEach(b => b.onclick = e => {
      e.stopPropagation();
      const id = b.dataset.id;
      if (!state.found.includes(id)) {
        b.classList.remove("aq-wiggle"); void b.offsetWidth; b.classList.add("aq-wiggle"); Game.sfx.wrong();
        Game.say("Den har du ikke fundet endnu. Pop de gyldne bobler!", null, ["aqua-missing", "aqua-bubbles"]);
        return;
      }
      Game.sfx.click();
      showFact(id);
    });
    q(".aq-fact").hidden = true; q(".aq-page").hidden = false;
    q(".aq-book").hidden = false;
    state.newIds = []; saveState(); q(".aq-bookbtn").classList.remove("new");
    Game.say("Her er din akvariebog.", null, "aqua-book");
  }
  function closeBook() { bookOpen = false; const b = q(".aq-book"); if (b) b.hidden = true; const fk = q(".aq-fact"); if (fk) fk.hidden = true; }

  // Fact view: big picture, name, one fact at a time (read aloud). 🔊 or tapping the picture = next fact,
  // 👀 = close book and view creature in the tank, ⬅️ = back to book. If adult, 🐣 toggles between
  // "when it was little" and how it looks now.
  function showFact(id) {
    const a = BY_ID[id], list = FACTS[id] || [];
    const adult = Math.min(GROW_FLAKES, state.food[id] || 0) >= GROW_FLAKES;
    const d = q(".aq-fact");
    d.innerHTML = `<button class="aq-fk-pic" aria-label="Fortæl mere om ${a.def}"><img src="${IMG_DIR}${id}-${adult ? "adult" : "baby"}.webp" alt=""></button>
      <div class="aq-fk-text"><span class="aq-fk-name">${a.name}</span><p class="aq-fk-body"></p>
        <div class="aq-fk-dots">${list.map(() => "<i></i>").join("")}</div>
      <div class="aq-fk-btns">
        <button class="aq-fk-back" aria-label="Tilbage til bogen">⬅️</button>
        <button class="aq-fk-more" aria-label="Fortæl mere">🔊</button>
        ${adult ? `<button class="aq-fk-small" aria-label="Da den var lille" aria-pressed="false">🐣</button>` : ""}
        <button class="aq-fk-see" aria-label="Se ${a.def} i akvariet">👀</button></div></div>`;
    d.hidden = false; q(".aq-page").hidden = true;
    d.onclick = e => e.stopPropagation();
    const next = () => {
      if (!list.length) return;
      const i = factIdx[id] = ((factIdx[id] ?? -1) + 1) % list.length;
      d.querySelector(".aq-fk-body").textContent = list[i];
      d.querySelectorAll(".aq-fk-dots i").forEach((p, j) => p.classList.toggle("full", j === i));
      const b = d.querySelector(".aq-fk-pic"); b.classList.remove("aq-wiggle"); void b.offsetWidth; b.classList.add("aq-wiggle");
      Game.say(list[i], null, "fact-" + id + "-" + i);
    };
    d.querySelector(".aq-fk-pic").onclick = () => { Game.sfx.click(); next(); };
    d.querySelector(".aq-fk-more").onclick = () => { Game.sfx.click(); next(); };
    const sm = d.querySelector(".aq-fk-small");
    if (sm) sm.onclick = () => {
      const small = sm.getAttribute("aria-pressed") !== "true";
      sm.setAttribute("aria-pressed", String(small)); sm.textContent = small ? "⭐" : "🐣";
      sm.setAttribute("aria-label", small ? "Sådan ser den ud nu" : "Da den var lille");
      const b = d.querySelector(".aq-fk-pic");
      b.querySelector("img").src = `${IMG_DIR}${id}-${small ? "baby" : "adult"}.webp`;
      b.classList.toggle("small", small);
      b.classList.remove("aq-wiggle"); void b.offsetWidth; b.classList.add("aq-wiggle");
      SFX.plop();
      Game.say(small ? "Sådan så den ud, da den var lille." : "Og sådan ser den ud nu!", null, small ? "aqua-when-little" : "aqua-now-big");
    };
    d.querySelector(".aq-fk-back").onclick = () => { Game.sfx.click(); Game.stopTalking(); d.hidden = true; q(".aq-page").hidden = false; };
    d.querySelector(".aq-fk-see").onclick = () => {
      Game.stopTalking(); closeBook(); Game.sfx.click();
      const f = findParent(id); if (f) showcaseFish(f);
    };
    next();
  }

  /* ---------- Day and night ---------- */
  function setNight(isNight) {
    night = isNight;
    if (isNight) preloadSleepImages();
    const k = q(".aq-nightbtn"); k.textContent = isNight ? "☀️" : "🌙"; k.classList.toggle("night", isNight); k.setAttribute("aria-label", isNight ? "Dag" : "Nat");
    fish.forEach(f => { f.sleepY = 0; });
    if (isNight) { SFX.night(); Game.say("Godnat, fisk. Nu sover de.", null, "aqua-night"); }
    else { SFX.day(); Game.say("Godmorgen, fisk!", null, "aqua-day"); }
  }

  /* ---------- Pointer input ---------- */
  function pointerPos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  function hitFish(x, y) {
    let best = null, bs = 1e9;
    for (const f of fish) {
      if (f.ride || f.scene || f.out) continue;
      const w = Math.max(f.w * Math.abs(f.mx) * .5, 38), h = Math.max(f.h * f.my * .5, 38);
      const dx = (x - f.x) / w, dy = (y - f.y - f.bob) / h, d = dx * dx + dy * dy;
      if (d > 1.15) continue;
      const sc = d - f.z * .6;
      if (sc < bs) { bs = sc; best = f; }
    }
    return best;
  }
  function hitDecor(x, y) {
    for (let i = decos.length - 1; i >= 0; i--) {
      const d = decos[i];
      if (d.z > 1) continue;
      const pad = d.chest ? 20 : 0;
      if (x > d.x - d.w / 2 - pad && x < d.x + d.w / 2 + pad && y > d.by - d.h - pad && y < d.by + pad) return d;
    }
    return null;
  }

  function tapFish(f) {
    if (f.trick) { f.eatT = .3; SFX.bloop(); return; }
    const first = !heard.has(f.id); heard.add(f.id);
    startTrick(f, first);
    // Starter creatures (and any that didn't get their fact at the chest) tell one fact on first tap:
    // first the name, then the trick, then the fact as soon as the voice is quiet. Saved so it happens once per creature.
    state.factHeard = state.factHeard || []; state.taps = state.taps || {}; state.factNum = state.factNum || {};
    const fl = FACTS[f.id], n = state.taps[f.id] = (state.taps[f.id] || 0) + 1;
    let i = -1;
    if (fl && fl.length) {
      if (!state.factHeard.includes(f.id)) { state.factHeard.push(f.id); i = 0; state.factNum[f.id] = 1 % fl.length; }
      else if (n % 2 === 0) { i = state.factNum[f.id] ?? 1; state.factNum[f.id] = (i + 1) % fl.length; } // every 2nd tap: next fact, cycling
    }
    saveState();
    if (i >= 0) whenQuiet(() => { if (!scene && !bookOpen) { markFact(fl[i]); Game.say(fl[i], () => { factEnd = 0; }, "fact-" + f.id + "-" + i); } }, 8000);
  }

  function tapDecor(d) {
    d.wig = 1;
    if (d.chest) {
      SFX.swish();
      for (let i = 0; i < 6; i++) addBubble(d.x + rnd(-.3, .3) * d.w, d.by - d.h * .58, rnd(.02, .05), d.z);
      if (!golds.length && T - lastGold > 3 && state.pearls + inFlight < PEARLS_NEEDED) spawnGold();
      else if (chestHint < 2 && !Game.isTalking()) { chestHint++; Game.say("Saml fem perler, så åbner skattekisten!", null, "aqua-chest-hint"); }
    } else if (d.clam) {
      SFX.sparkle();
      for (let i = 0; i < 5; i++) spark(d.x + rnd(-.15, .15) * d.w, d.by - d.h * .45 + rnd(-.1, .1) * d.h, S * .18);
    } else {
      SFX.swish();
      const n = d.rock ? 12 : 5;
      for (let i = 0; i < n; i++) addBubble(d.x + rnd(-.3, .3) * d.w, d.by - d.h * rnd(.3, .9), rnd(.02, .06), d.z);
    }
  }

  function startleAt(x, y) {
    let any = false;
    for (const f of fish) {
      if (f.trick || f.ride || f.scene) continue;
      const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1, R = S * 2.3;
      if (d > R) continue;
      any = true;
      const k = (1 - d / R) * (nightF > .5 ? .4 : 1);
      if (f.a.front && f.a.kind !== "jellyfish" && f.a.kind !== "octopus") { f.scare = .5 * k + .2; continue; }
      f.vx = dx / d * S * (1.5 + 2.2 * k); f.vy = dy / d * S * (1 + 1.4 * k); f.scare = .5 + .8 * k; f.rest = 0;
      if (!f.a.front && Math.abs(f.vx) > S * .1) f.dir = Math.sign(f.vx);
    }
    parts.push({ t: "ring", x, y, life: 0, max: .55, s: S * .9 });
    for (let i = 0; i < 4; i++) addBubble(x + rnd(-1, 1) * 10, y + rnd(-1, 1) * 10, rnd(.02, .045), .9);
    if (any) SFX.startle(); else SFX.bloop();
  }

  function onDown(e) {
    e.preventDefault();
    const [x, y] = pointerPos(e); lastTouch = T;
    if (scene || bookOpen) return;
    for (const b of bigs) if (b.r > S * .12 && Math.hypot(x - b.x, y - b.y) < b.r + 26) { popBigBubble(b); return; }
    for (const b of golds) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.15 + 24) { popGold(b); return; }
    let ae = null, ad = 1e9; // nearest egg not already hatching
    for (const eg of eggs) { const d = Math.hypot(x - eg.x, y - eg.y) - eg.r; if (eg.hatch < 0 && d < eg.r * .2 + 30 && d < ad) { ad = d; ae = eg; } }
    if (ae) { startHatch(ae); return; }
    if (y < foodZone()) { sprinkle(x, true); pointer = { mode: "food", x, y, lx: x, lt: T }; return; }
    const f = hitFish(x, y); if (f) { tapFish(f); return; }
    const sf = hitSilhouette(x, y); if (sf) { summonSilhouette(sf); return; }
    // sand: a clam being dug takes priority over bottom decorations
    const dm = digs.find(k => k.st === 0 && Math.abs(x - k.x) < k.w * .6 && Math.abs(y - k.y) < S * .25);
    if (dm) { pointer = { mode: "dig", x, y, lx: x, ly: y }; digAt(x, y, S * .2); return; }
    const d = hitDecor(x, y); if (d) { tapDecor(d); return; }
    // on the sand: dragging digs for clams (even when a decoration overlaps)
    if (y > floorY - S * .1) { pointer = { mode: "dig", x, y, lx: x, ly: y }; digAt(x, y, S * .2); return; }
    pointer = { mode: "water", x, y, x0: x, y0: y, t0: T, ring: T };
  }
  function onMove(e) {
    if (!pointer) return;
    const [x, y] = pointerPos(e); pointer.x = x; pointer.y = y;
    if (pointer.mode === "food" && (Math.abs(x - pointer.lx) > S * .3 || T - pointer.lt > .18)) { sprinkle(x, false); pointer.lx = x; pointer.lt = T; }
    if (pointer.mode === "dig") { const d = Math.hypot(x - pointer.lx, y - pointer.ly); if (d > 2) { digAt(x, y, d); pointer.lx = x; pointer.ly = y; } }
  }
  function onUp() {
    const p = pointer; pointer = null;
    if (p && p.mode === "water" && T - p.t0 < .28 && Math.hypot(p.x - p.x0, p.y - p.y0) < 24) startleAt(p.x, p.y);
  }
  function popBigBubble(b) {
    b.dead = true; SFX.goldPop(); Game.sfx.right();
    sparkRing(b.x, b.y, RM.matches ? 6 : 14, S * 1.2, S * .2);
    parts.push({ t: "ring", x: b.x, y: b.y, life: 0, max: .5, s: b.r * 2.4 });
    for (let i = 0; i < 10; i++) addBubble(b.x + rnd(-1, 1) * b.r, b.y + rnd(-1, 1) * b.r, rnd(.02, .05), b.z);
  }

  /* ---------- Sand: dig for clams ---------- */
  // Clams lie buried under the sand, each holding a pearl. Drag a finger over the sand mound to dig,
  // and once uncovered, the clam opens and the pearl flies to the pearl shell.

  // Find a spot on the sand as far from existing mounds as possible
  function freeSandSpot(z0, z1) {
    let best = null, bd = -1;
    for (let k = 0; k < 40; k++) {
      const z = rnd(z0, z1), x = W * rnd(.08, .92), y = sandY(z);
      if (portrait && x > W * .45 && y > H * .86) continue; // moon button sits bottom-right on phone
      let d = 1e9;
      const check = (px, py) => { d = Math.min(d, Math.hypot(x - px, y - py)); };
      digs.forEach(m => check(m.x, m.y));
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return best;
  }

  function addDig() {
    const p = freeSandSpot(.05, .9);
    digs.push({ x: p.x, y: p.y, w: S * .5, p: 0, n: 4, st: 0, t: 0, wig: 0 });
  }

  function digAt(x, y, d) {
    const m = digs.find(k => k.st === 0 && Math.abs(x - k.x) < k.w * .6 && Math.abs(y - k.y) < S * .25);
    if (!m) return;
    if (!state.digSaid && !Game.isTalking()) { state.digSaid = 1; saveState(); Game.say("Træk fingeren hen over sandet, så graver du efter muslinger!", null, "aqua-dig"); }
    const before = Math.floor(m.p);
    m.p += d / (S * .4); m.wig = 1;
    spark(x, y, S * .08, "#f0d89a");
    if (Math.floor(m.p) > before) SFX.sprinkle();
    if (m.p >= m.n) {
      m.st = 1; m.t = 0; SFX.sparkle();
      flyPearl(m.x, m.y - S * .1);
      whenQuiet(() => { if (!scene && !bookOpen) Game.say("Der var en perle i muslingen!", null, "aqua-clam"); });
    }
  }

  function updateSand(dt) {
    for (const m of digs) { if (m.st === 1) m.t += dt; m.wig = Math.max(0, m.wig - dt * 2); }
    digs = digs.filter(m => !(m.st === 1 && m.t > 2.2));
    digTimer -= dt;
    if (digTimer <= 0) { digTimer = 3.5; if (digs.filter(m => m.st === 0).length < 2) addDig(); }
  }

  // Drawn behind the fish: clams rest on the bottom
  function drawImgCentered(img, x, y, w, a) {
    if (!ready(img) || a <= 0) return;
    const h = w * img.naturalHeight / img.naturalWidth;
    cx.globalAlpha = a; cx.drawImage(img, x - w / 2, y - h / 2, w, h); cx.globalAlpha = 1;
  }

  function drawSand() {
    for (const m of digs) {
      const sc = 1 + .12 * m.wig;
      if (m.st === 0) {
        const h = S * .12 * (1 - .4 * m.p / m.n) * sc;
        cx.fillStyle = "#e6c283"; cx.beginPath(); cx.ellipse(m.x, m.y, m.w * .5, h, 0, 0, TAU); cx.fill();
        cx.strokeStyle = "rgba(160,110,50,.55)"; cx.lineWidth = 2; cx.stroke();
        if (!RM.matches) { cx.fillStyle = `rgba(255,255,240,${.35 + .4 * Math.sin(T * 3 + m.x)})`; cx.beginPath(); cx.arc(m.x + m.w * .18, m.y - h * .6, S * .03, 0, TAU); cx.fill(); }
      } else {
        const u = clamp(m.t / .4, 0, 1), a = m.t > 1.6 ? clamp((2.2 - m.t) / .6, 0, 1) : 1;
        drawImgCentered(getImg("clam"), m.x, m.y - S * .05, m.w * (.6 + .4 * u), a);
      }
    }
  }

  /* ---------- Parent shortcut ---------- */
  // If an adult types "voksen" on the keyboard, all creatures unlock. No on-screen button so the child doesn't see it.
  let keyBuf = "";
  function onKey(e) {
    if (!e.key || e.key.length !== 1) return;
    keyBuf = (keyBuf + e.key.toLowerCase()).slice(-12);
    if (keyBuf.endsWith("voksen")) { keyBuf = ""; unlockAll(); }
  }
  function unlockAll() {
    if (!state || scene) return;
    const missing = SPECIES.filter(a => !state.found.includes(a.id));
    if (!missing.length) return;
    state.found = SPECIES.map(a => a.id);
    for (const a of missing) fish.push(createFish(a.id));
    saveState(); Game.sfx.fanfare();
  }

  /* ---------- Main loop ---------- */
  function step(now) {
    raf = requestAnimationFrame(step);
    const t0 = performance.now();
    const dtr = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now;
    const dt = (RM.matches ? dtr * .8 : dtr) * timeScale;
    T += dtr * timeScale;
    update(dt);
    draw();
    // measure frame time; if too slow, lower resolution slightly
    const st = frameStat;
    st.n++; st.js += performance.now() - t0; st.dt += dtr * 1000;
    if (st.n >= 120) {
      st.lastJs = st.js / st.n; st.lastDt = st.dt / st.n;
      if (st.lastDt > 26 && qual > 1 && !st.test) { qual = Math.max(1, qual - .5); resize(); }
      st.n = 0; st.js = 0; st.dt = 0;
    }
  }

  function update(dt) {
    nightF += ((night ? 1 : 0) - nightF) * Math.min(1, dt * .6);
    updateSand(dt);
    if (scene) updateScene(dt);
    else dimT = 0;
    dimF += (dimT - dimF) * Math.min(1, dt * 2.5);
    let localT = 0;
    for (const f of fish) if (f.trick && f.id === "anglerfish" && f.trick.started) localT = Math.max(localT, f.glow * .75);
    dimLocal += (localT * (1 - nightF) - dimLocal) * Math.min(1, dt * 3);

    for (const f of fish) updateFish(f, dt);
    updateEggs(dt);

    // food
    for (const fl of flakes) {
      if (fl.dead) continue;
      if (!fl.landed) {
        fl.y += fl.vy * dt; fl.ph += dt * 2; fl.x += Math.sin(fl.ph) * S * .2 * dt; fl.rot += dt * 1.5;
        if (fl.y >= sandY(fl.z) - 3) fl.landed = true;
      } else { fl.life += dt; if (fl.life > 14) fl.dead = true; }
      for (const f of fish) {
        if (f.scene || (f.trick && f.trick.def.moves && f.trick.started) || f.eatT > .15 || isFull(f)) continue;
        const bottomDweller = f.a.kind === "crab" || f.a.kind === "starfish";
        if (fl.pellet && !bottomDweller) continue;
        if (bottomDweller && fl.landed && Math.abs(fl.x - f.x) < f.w * .45 && Math.abs(fl.z - f.z) < .12) { eat(f, fl); break; }
        const [mx, my] = mouthPt(f), r = S * .2 * (.6 + .4 * clamp(f.z, 0, 1));
        if (Math.abs(fl.x - mx) < r && Math.abs(fl.y - my) < r) { eat(f, fl); break; }
      }
    }
    flakes = flakes.filter(f => !f.dead);

    // bubbles
    bubbleTimer -= dt;
    if (bubbleTimer <= 0) {
      bubbleTimer = rnd(.25, .6);
      const st = decos.find(d => d.rock);
      if (st) addBubble(st.x + st.w * rnd(.05, .15), st.by - st.h * .85, rnd(.015, .04), st.z);
      if (Math.random() < .25) addBubble(chest.x + rnd(-.3, .3) * chest.w, chest.by - chest.h * .58, rnd(.015, .035), chest.z);
      if (Math.random() < .3) { const f = fish[Math.random() * fish.length | 0]; if (f && !f.a.front) { const [x, y] = mouthPt(f); addBubble(x, y, rnd(.015, .03), f.z); } }
      if (nightF > .8 && Math.random() < .35) {
        const f = fish[Math.random() * fish.length | 0];
        if (f && !f.a.glows && !f.trick) parts.push({ t: "note", x: f.x + f.w * .2, y: f.y - f.h * .5, vx: S * .1, vy: -S * .25, life: 0, max: 2.2, s: S * .2, c: "rgba(220,235,255,.9)", txt: "z" });
      }
    }
    for (const b of bubbles) {
      b.ph += dt * 3; b.y += b.vy * dt; b.x += Math.sin(b.ph) * S * .12 * dt;
      if (b.y < surfY + b.r) { b.dead = true; if (b.r > S * .035) ripple(b.x, .15); }
    }
    bubbles = bubbles.filter(b => !b.dead);

    // golden bubbles
    if (!scene && !bookOpen && T > nextGold && !golds.length && state.pearls + inFlight < PEARLS_NEEDED) { spawnGold(); nextGold = T + rnd(9, 14); }
    for (const b of golds) {
      b.t += dt; b.ph += dt * 1.6; b.y += b.vy * dt * (scene ? .2 : 1); b.x = b.x0 + Math.sin(b.ph) * S * .28;
      if (b.y < surfY + b.r * .9) { b.dead = true; ripple(b.x, .6); SFX.bloop(); nextGold = Math.min(nextGold, T + 3); }
    }
    golds = golds.filter(b => !b.dead);
    for (const b of bigs) {
      if (!b.free) continue;
      b.ph += dt * 1.4; b.y += b.vy * dt; b.x += Math.sin(b.ph) * S * .15 * dt;
      if (b.y < surfY + b.r) { popBigBubble(b); ripple(b.x, .8); }
    }
    bigs = bigs.filter(b => !b.dead);

    // particles
    for (const p of parts) {
      p.life += dt;
      if (p.life >= p.max) { p.dead = true; continue; }
      if (p.vx) p.x += p.vx * dt;
      if (p.vy) p.y += p.vy * dt;
      if (p.t === "spark") { p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 2; p.rot += dt * 2; }
      else if (p.t === "ink") { p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5; }
      else if (p.t === "mist") { p.vx *= 1 - dt; p.vy *= 1 - dt * 1.5; }
      else if (p.t === "drop") {
        p.vy += p.g * dt;
        // when a drop falls back into the water, it creates a tiny ripple
        if (p.vy > 0 && p.y > surfY + 3) { p.dead = true; if (Math.random() < .3) ripple(p.x, .2); }
      }
    }
    parts = parts.filter(p => !p.dead);
    if (parts.length > 400) parts.splice(0, parts.length - 400);
    for (const r of ripples) r.t += dt;
    ripples = ripples.filter(r => r.t < 2.6);
    for (const d of decos) {
      d.wig = Math.max(0, d.wig - dt * 1.1);
      d.open += (d.openT - d.open) * Math.min(1, dt * 5);
    }
    if (!scene) chest.glow = state.pearls + inFlight >= PEARLS_NEEDED - 1 ? .35 + .15 * Math.sin(T * 3) : Math.max(0, chest.glow - dt);

    if (!scene && !bookOpen) manageAway(dt);
    // occasionally a creature performs its trick on its own so the tank feels alive
    if (!scene && !bookOpen && T > nextAuto) {
      nextAuto = T + rnd(25, 40);
      const can = fish.filter(f => !f.trick && !f.ride && !f.out && f.id !== "anglerfish" && (nightF < .5 || f.a.glows));
      if (can.length) startTrick(can[Math.random() * can.length | 0], false);
    }
    // gentle hint if no one has touched the screen for a while
    if (!scene && !bookOpen && T - lastTouch > helpTimer && !Game.isTalking() && hintN < 3 && state.found.length < BEGINNER_COUNT) {
      lastTouch = T; hintN++; helpTimer *= 2; // 24s, 48s, 96s, then stop
      if (golds.length) Game.say("Pop de gyldne bobler!", null, "aqua-bubbles");
      else if (hintN % 2) Game.say("Giv fiskene mad! Tryk her oppe ved vandet.", null, "aqua-food");
      else Game.say("Tryk på en fisk!", null, "aqua-tap-fish");
    }
    if (pointer && pointer.mode === "water" && T - pointer.t0 > .3 && T - pointer.ring > .5) {
      pointer.ring = T; parts.push({ t: "ring", x: pointer.x, y: pointer.y, life: 0, max: .8, s: S * .6, soft: 1 });
    }
  }

  // Manage how many creatures are on screen: send one out, bring one back, and rotate occasionally so everyone visits
  // a baby counts as half: it is small and swims right behind its parent
  const visibleCount = () => fish.reduce((n, f) => n + (f.out || STAYERS.has(f.a.kind) ? 0 : f.baby ? .5 : 1), 0);
  // At startup: if too many creatures, some wait off-screen and swim in later
  function initAway() {
    const max = portrait ? MAX_VISIBLE.narrow : MAX_VISIBLE.wide;
    const can = Game.shuffle(fish.filter(f => !f.baby && !STAYERS.has(f.a.kind)));
    while (visibleCount() > max && can.length) {
      const f = can.pop(), side = Math.random() < .5 ? -1 : 1;
      f.x = side < 0 ? -f.w * 1.1 : W + f.w * 1.1;
      f.out = { side, y: clamp(f.y, surfY + f.h, floorY - f.h * .5), returning: false, gone: T - rnd(0, 20) };
      for (const u of fish) if (u.parent === f) { u.x = f.x; u.out = { side, y: f.out.y, returning: false, gone: f.out.gone, follower: 1 }; }
    }
  }
  function sendOut(f) {
    const side = f.x < W / 2 ? -1 : 1, y = clamp(f.y, surfY + f.h, floorY - f.h * .5);
    f.out = { side, y, returning: false, gone: 0 };
    for (const u of fish) if (u.parent === f) u.out = { side, y, returning: false, gone: 0, follower: 1 };
  }
  // side: which edge to swim in from (-1 left, 1 right); otherwise random
  function bringIn(f, side) {
    side = side || (Math.random() < .5 ? -1 : 1);
    f.z = f.tz = newDepth(); updateDims(f);
    f.x = side < 0 ? -f.w * .9 : W + f.w * .9; f.out.returning = true; f.out.sil = null;
    f.out.mx = rnd(W * .25, W * .75); f.out.y = rnd(surfY + f.h, floorY - f.h);
    for (const u of fish) if (u.parent === f && u.out) { u.out = null; u.x = f.x - side * f.w * .6; u.y = f.out.y; } // only babies away with it
  }

  /* ---------- Silhouettes: creatures that swam off-screen appear far out in the blue ---------- */
  const SIL = {};
  function getSilhouette(n) {
    if (SIL[n]) return SIL[n];
    const i = getImg(n); if (!ready(i)) return null;
    const c = document.createElement("canvas"), w = 160, h = Math.max(1, Math.round(w * i.naturalHeight / i.naturalWidth));
    c.width = w; c.height = h;
    const g = c.getContext("2d"); g.drawImage(i, 0, 0, w, h);
    g.globalCompositeOperation = "source-in"; g.fillStyle = "#0b3d66"; g.fillRect(0, 0, w, h);
    return (SIL[n] = c);
  }
  const silSize = f => S * f.a.size * .3 * (f.grown ? 1 : .75);
  // silhouette glides slowly back and forth; starts at the edge where the creature exited
  function moveSilhouette(f, dt) {
    let s = f.out.sil;
    if (!s) {
      const side = f.out.side || 1;
      s = f.out.sil = { x: side < 0 ? S * .4 : W - S * .4, y: lerp(surfY, floorY, rnd(.15, .6)), dir: -side, dirS: -side, ph: rnd(0, TAU), a: 0 };
    }
    s.a = Math.min(1, s.a + dt / 1.5); s.ph += dt * .8;
    s.x += s.dir * S * (.08 + .1 * f.a.speed) * dt;
    if ((s.x < S * .4 && s.dir < 0) || (s.x > W - S * .4 && s.dir > 0)) s.dir = -s.dir;
    s.dirS += clamp(s.dir - s.dirS, -dt * 1.5, dt * 1.5);
    s.x = clamp(s.x, 0, W); s.y = clamp(s.y, surfY + S * .4, floorY - S * .2);
  }
  function drawSil(n, x, y, d, dirS, a) {
    const c = getSilhouette(n); if (!c) return;
    const ar = c.height / c.width, w = ar > 1 ? d / ar : d, h = ar > 1 ? d : d * ar;
    let sx = -dirS; if (Math.abs(sx) < .18) sx = sx < 0 ? -.18 : .18;
    cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.scale(sx, 1); cx.drawImage(c, -w / 2, -h / 2, w, h); cx.restore();
  }
  function drawSilhouettes() {
    const a0 = .3 * (1 - nightF * .5);
    for (const f of fish) {
      const s = !f.baby && isAway(f) && f.out.sil; if (!s) continue;
      const d = silSize(f), y = s.y + Math.sin(s.ph) * S * .05;
      drawSil(f.id + (f.grown ? "-adult" : "-baby"), s.x, y, d, s.dirS, a0 * s.a);
      // baby swims right behind its parent out there too
      for (const u of fish) if (u.parent === f && (u.x < -u.w * .6 || u.x > W + u.w * .6))
        drawSil(u.id + "-baby", s.x - s.dirS * d * .75, y + d * .12, d * .5, s.dirS, a0 * s.a);
    }
  }
  function hitSilhouette(x, y) {
    for (const f of fish) {
      const s = !f.baby && isAway(f) && f.out.sil; if (!s || s.a < .5) continue;
      if (Math.hypot(x - s.x, y - s.y) < silSize(f) * .6 + 30) return f;
    }
    return null;
  }
  // tap a silhouette: the creature swims back in from the nearest edge
  function summonSilhouette(f) {
    const s = f.out.sil;
    SFX.bloop(); parts.push({ t: "ring", x: s.x, y: s.y, life: 0, max: .6, s: S * .7, soft: 1 });
    bringIn(f, s.x < W / 2 ? -1 : 1);
    awayTimer = Math.max(awayTimer, 4);
  }

  function manageAway(dt) {
    if ((awayTimer -= dt) > 0) return;
    const max = portrait ? MAX_VISIBLE.narrow : MAX_VISIBLE.wide;
    const vis = visibleCount();
    awayTimer = vis > max + 1.5 ? rnd(2, 3.5) : rnd(6, 11);
    const away = fish.filter(f => isAway(f) && T - f.out.gone > 12).sort((a, b) => a.out.gone - b.out.gone);
    const canLeave = fish.filter(f => !f.out && !f.baby && !f.trick && !f.ride && !f.scene && f.spot < .05 && !STAYERS.has(f.a.kind));
    if (vis > max && canLeave.length) sendOut(canLeave[Math.random() * canLeave.length | 0]);
    else if (vis < max && away.length) bringIn(away[0]);
    else if (away.length && T - away[0].out.gone > 30) { bringIn(away[0]); if (canLeave.length) sendOut(canLeave[Math.random() * canLeave.length | 0]); } // swap so everyone visits
    // babies simply follow their parent; clear their away flag once the parent returns
    for (const u of fish) if (u.out && u.out.follower && !(u.parent && u.parent.out)) u.out = null;
  }

  function updateFish(f, dt) {
    if (isAway(f)) { f.vx = f.vy = 0; if (!f.baby) moveSilhouette(f, dt); return; } // baby drawn behind parent's silhouette
    if (f.baby && f.parent && isAway(f.parent) && (f.x < -f.w * .6 || f.x > W + f.w * .6)) { f.vx = f.vy = 0; return; }
    f.mx = 1; f.my = 1; f.mr = 0; f.bob = 0; f.spd = 1; f.over = false;
    f.glow = 0; f.lock = !!f.ride;
    if (f.id !== "octopus" || !f.trick) { f.tintA = Math.max(0, f.tintA - dt * 3); }
    if (f.growT >= 0) { f.growT += dt / .9; if (f.growT >= 1) f.growT = -1; }
    if (f.popIn < 1) { f.popIn = Math.min(1, f.popIn + dt / .6); const s = Math.max(.05, spring(f.popIn)); f.mx *= s; f.my *= s; } // newly hatched baby pops in
    f.spot += (f.spotT - f.spot) * Math.min(1, dt * 2.4);
    if (f.scare > 0) f.scare -= dt;
    const sleepTarget = !f.a.glows && nightF > .5 && !f.trick && !f.scene && !f.ride && f.eatT <= 0 && f.scare <= 0 ? 1 : 0;
    f.sleepA = (f.sleepA || 0) + (sleepTarget - (f.sleepA || 0)) * Math.min(1, dt * (sleepTarget ? 2.5 : 8));
    f.bp += dt * 1.4;
    const px = f.x, py = f.y;
    let steered = false;
    const tr = f.trick;
    if (tr) {
      if (tr.wait > 0) { tr.wait -= dt; f.my *= 1 + .08 * Math.sin(tr.wait * 20); f.spd = .3; }
      else {
        if (!tr.started) { tr.started = true; tr.def.start && tr.def.start(f, tr.q); }
        tr.t += dt;
        steered = !!tr.def.upd(f, tr.t, dt, tr.q);
        if (tr.t >= tr.def.d) endTrick(f);
      }
    }
    const kd = f.a.kind;
    if (f.ride) rideHost(f, dt);
    else if (steered) { f.vx = (f.x - px) / dt; f.vy = (f.y - py) / dt; }
    else if (f.scene) {
      // in spotlight: hold position near the glass
      if (scene && scene.phase === 2) { const [hx, hy] = heroPoint(f); f.x += (hx - f.x) * Math.min(1, dt * 2); f.y += (hy - f.y) * Math.min(1, dt * 2); }
      f.bob += Math.sin(f.bp) * S * .03;
    }
    else if (kd === "crab" || kd === "starfish") moveBottom(f, dt);
    else if (kd === "jellyfish") moveJellyfish(f, dt);
    else swim(f, dt);

    if (!steered && !f.ride && !f.scene && kd !== "crab" && kd !== "starfish") {
      f.x += f.vx * dt; f.y += f.vy * dt;
      // stay inside the water
      const free = f.out || (f.baby && f.parent && f.parent.out);
      const minX = free ? -1e9 : f.w * .3, maxX = free ? 1e9 : W - f.w * .3, minY = surfY + f.h * .5 + 6, maxY = Math.max(minY, sandY(f.z) - f.h * .35);
      if (f.x < minX) f.vx += (minX - f.x) * 4 * dt; if (f.x > maxX) f.vx -= (f.x - maxX) * 4 * dt;
      if (f.y < minY) { f.vy += (minY - f.y) * 5 * dt; f.y = Math.max(f.y, surfY + 4); }
      if (f.y > maxY) f.vy -= (f.y - maxY) * 5 * dt;
      f.x = free ? clamp(f.x, -W * .6 - f.w, W * 1.6 + f.w) : clamp(f.x, -W * .1, W * 1.1); f.y = Math.min(f.y, H);
      f.zTimer -= dt; f.z += (f.tz - f.z) * Math.min(1, dt * .12);
    }
    // face and pitch in swimming direction
    const speed = Math.hypot(f.vx, f.vy);
    if (!f.a.front) {
      if (!f.lock) { if (f.vx > S * .1) f.dir = 1; else if (f.vx < -S * .1) f.dir = -1; }
      f.dirS += clamp(f.dir - f.dirS, -dt * 4.5, dt * 4.5);
      let rt = 0;
      const turn = f.trick && f.trick.started && f.trick.def.turn;
      if (turn === "full" && speed > S * .3) { const h = Math.atan2(f.vy, f.vx); rt = wrapAngle(f.dir > 0 ? h : h - Math.PI); f.rot += wrapAngle(rt - f.rot) * Math.min(1, dt * 12); }
      else {
        if (kd !== "seahorse" && !f.scene) rt = clamp(f.dir * Math.atan2(f.vy, Math.abs(f.vx) + S * .25) * (turn ? 1 : .7), -.5, .5);
        f.rot += wrapAngle(rt - f.rot) * Math.min(1, dt * 3);
      }
    } else { f.dir = -1; f.dirS = -1; f.rot += (0 - f.rot) * Math.min(1, dt * 3); }
    // swimming stroke
    f.ph += dt * (1.4 + speed / S * 5);
    if (kd !== "jellyfish" && kd !== "crab" && kd !== "starfish" && kd !== "octopus") { f.strokeX = 1 + .022 * Math.sin(f.ph); f.strokeY = 1 - .018 * Math.sin(f.ph); }
    else { f.strokeX = f.strokeY = 1; }
    if (f.eatT > 0) { const k = bump(f.eatT, 0, .32); f.mx *= 1 + .12 * k; f.my *= 1 + .1 * k; f.eatT -= dt; }
    if (f.growT >= 0) { const k = Math.sin(f.growT * Math.PI) * .22; f.mx *= 1 + k; f.my *= 1 + k; }
    updateDims(f);
  }

  /* ---------- Rendering ---------- */
  const RAYS = Array.from({ length: 7 }, (_, i) => ({ u: (i + .5) / 7 + rnd(-.04, .04), b: rnd(.045, .1), f: rnd(0, TAU), s: rnd(.15, .35) }));
  const KELP = Array.from({ length: 11 }, (_, i) => ({ u: (i + rnd(.1, .9)) / 11, h: rnd(.25, .6), w: rnd(.09, .16), f: rnd(0, TAU), z: rnd(0, .15) }));

  function drawRays(g, alpha, color) {
    if (alpha < .005) return;
    const len = (floorY - surfY) + (H - floorY) * .5, tilt = .28, t = RM.matches ? 0 : T;
    g.globalCompositeOperation = "lighter";
    for (const r of RAYS) {
      const x0 = r.u * W * 1.15 - W * .12 + Math.sin(t * r.s * .6 + r.f) * W * .03;
      const w0 = r.b * W * (.7 + .3 * Math.sin(t * r.s + r.f * 2)), w1 = w0 * 2.3, x1 = x0 + len * tilt;
      const a = alpha * (.55 + .45 * Math.sin(t * r.s * 1.3 + r.f));
      const gr = g.createLinearGradient(0, surfY, 0, surfY + len);
      gr.addColorStop(0, `rgba(${color},${a})`); gr.addColorStop(.6, `rgba(${color},${a * .4})`); gr.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = gr; g.beginPath();
      g.moveTo(x0 - w0 / 2, surfY); g.lineTo(x0 + w0 / 2, surfY); g.lineTo(x1 + w1 / 2, surfY + len); g.lineTo(x1 - w1 / 2, surfY + len); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = "source-over";
  }

  // Distant background kelp: soft waving ribbons tapering upward and swaying most at the tips
  function drawDistantKelp() {
    const t = RM.matches ? 0 : T, n = 12;
    for (const s of KELP) {
      const x = s.u * W, y = sandY(s.z) - (H - floorY) * .12, h = s.h * (floorY - surfY), bw = s.w * S;
      const L = [], R = [];
      for (let i = 0; i <= n; i++) {
        const v = i / n, sw = (Math.sin(t * .8 + s.f - v * 2.2) * S * .32 + Math.sin(t * 1.7 + s.f * 2 - v * 5) * S * .05) * v * v;
        const px = x + sw, py = y - v * h, w = bw * (1 - v * .8) * (1 + .25 * Math.sin(v * 9 + s.f));
        L.push([px - w / 2, py]); R.push([px + w / 2, py]);
      }
      cx.fillStyle = s.f > 3 ? "rgba(22,104,124,.42)" : "rgba(30,118,120,.38)";
      cx.beginPath(); cx.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i <= n; i++) cx.lineTo(L[i][0], L[i][1]);
      for (let i = n; i >= 0; i--) cx.lineTo(R[i][0], R[i][1]);
      cx.closePath(); cx.fill();
    }
  }

  function drawCaustics(g) {
    const t = RM.matches ? 0 : T, a0 = (1 - nightF * .85) * (1 - dimLocal * .7);
    if (a0 < .02) return;
    g.save(); g.beginPath(); sandPath(g); g.clip();
    g.globalCompositeOperation = "lighter";
    const ts = S * 2.3, th = ts * .45;
    const layers = [[SPR.caustic[0], t * S * .11, t * S * .045, .55], [SPR.caustic[1], -t * S * .08, t * S * .03, .45]];
    for (const [img, ox, oy, a] of layers) {
      g.globalAlpha = a * a0;
      const sx = ((ox % ts) + ts) % ts, sy = ((oy % th) + th) % th;
      for (let y = floorY - H * .03 - sy; y < H; y += th) for (let x = -sx; x < W; x += ts) g.drawImage(img, x, y, ts + 1, th + 1);
    }
    g.restore();
  }

  function drawShadows() {
    for (const f of fish) {
      if (f.over || f.scene) continue;
      const sy = sandY(f.z), height = sy - (f.y + f.h * .4);
      const a = .26 * clamp(1 - height / (H * .45), 0, 1);
      if (a < .02) continue;
      const w = f.w * Math.abs(f.mx) * (.9 - .3 * clamp(height / (H * .45), 0, 1));
      cx.globalAlpha = a; cx.drawImage(SPR.shadow, f.x - w / 2, sy - w * .1, w, w * .2);
    }
    cx.globalAlpha = 1;
  }

  function drawFish(f) {
    const base = f.id + (f.grown ? "-adult" : "-baby"), img = getImg(base);
    if (!ready(img)) return;
    cx.save();
    cx.translate(f.x, f.y + f.bob); cx.rotate(f.rot + f.mr);
    let sx = -f.dirS; if (Math.abs(sx) < .18) sx = sx < 0 ? -.18 : .18;
    cx.scale(sx * f.mx * f.strokeX, f.my * f.strokeY);
    if (f.growT >= 0) {
      // young grows into adult: crossfade between the two sprites
      const u = getImg(f.id + "-baby"), p = clamp(f.growT * 1.6, 0, 1);
      if (ready(u)) { const ar = u.naturalHeight / u.naturalWidth, uw = ar > 1 ? f.d / ar : f.d, uh = ar > 1 ? f.d : f.d * ar; cx.globalAlpha = 1 - p; cx.drawImage(u, -uw / 2, -uh / 2, uw, uh); }
      cx.globalAlpha = p;
    }
    const sleepImg = f.sleepA > .02 && f.growT < 0 && !f.a.glows ? getImg(base + "-sleep") : null, hasSleep = ready(sleepImg);
    if (hasSleep) {
      if (f.sleepA > .98) cx.drawImage(sleepImg, -f.w / 2, -f.h / 2, f.w, f.h);
      else {
        cx.drawImage(img, -f.w / 2, -f.h / 2, f.w, f.h);
        cx.globalAlpha = f.sleepA;
        cx.drawImage(sleepImg, -f.w / 2, -f.h / 2, f.w, f.h);
        cx.globalAlpha = 1;
      }
    } else cx.drawImage(img, -f.w / 2, -f.h / 2, f.w, f.h);
    const srcName = hasSleep && f.sleepA > .5 ? base + "-sleep" : base;
    if (f.tintA > .02 && f.tint) {
      const c = tintedImg(srcName, INK_COLORS[f.tint - 1]);
      if (c) { cx.globalAlpha = f.tintA; cx.drawImage(c, -f.w / 2, -f.h / 2, f.w, f.h); }
    }
    const far = f.scene ? 0 : clamp((.32 - f.z) / .3, 0, 1);
    if (far > .03) { const c = tintedImg(srcName, "#4aa6dc"); if (c) { cx.globalAlpha = far * .4; cx.drawImage(c, -f.w / 2, -f.h / 2, f.w, f.h); } }
    cx.restore();
    if (f.glow > .02 && f.a.glows) {
      // glowing lantern or bell
      const [x, y] = f.id === "anglerfish" ? localPt(f, ...anchorPt(f)) : [f.x, f.y + f.bob - f.h * .12];
      const r = (f.id === "anglerfish" ? S * .75 : f.w * .95) * (.8 + .2 * Math.sin(T * 7)) * Math.min(1.2, f.glow);
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = Math.min(1, f.glow) * (f.id === "anglerfish" ? 1 : .6);
      cx.drawImage(SPR[f.id === "anglerfish" ? "yellow" : "pink"], x - r, y - r, r * 2, r * 2);
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
  }

  function drawDecor(d) {
    const img = d.img; if (!ready(img)) return;
    if (d.chest) return drawChest(d);
    const t = RM.matches ? 0 : T;
    const sw = d.sway * Math.sin(t * .9 + d.f) + d.wig * .14 * Math.sin(t * 9) * (d.sway ? 1 : .3);
    if (d.sway && !RM.matches) {
      // Seaweed bends: horizontal slices (4 source px) sheared sideways more near the top.
      // Slice edges snap to integer screen pixels to avoid seams; pre-scaled once onto a backing canvas.
      const pw = Math.max(1, Math.round(d.w * dpr)), ph = Math.max(1, Math.round(d.h * dpr));
      if (!d.cv || d.cv.width !== pw || d.cv.height !== ph) {
        d.cv = document.createElement("canvas"); d.cv.width = pw; d.cv.height = ph;
        d.cv.getContext("2d").drawImage(img, 0, 0, pw, ph);
      }
      const st = Math.max(2, Math.round(4 * dpr)), ox = Math.round(d.x * dpr), oy = Math.round(d.by * dpr);
      cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
      for (let y = 0; y < ph; y += st) {
        const hg = Math.min(st, ph - y);
        const v = 1 - (y + hg / 2) / ph;
        const dx = sw * d.h * dpr * .9 * Math.pow(v, 1.5);
        cx.drawImage(d.cv, 0, y, pw, hg, ox - pw / 2 + dx, oy - ph + y, pw, hg);
      }
      cx.restore();
    } else {
      cx.save(); cx.translate(d.x, d.by); cx.rotate(sw); cx.drawImage(img, -d.w / 2, -d.h, d.w, d.h);
      cx.restore();
    }
  }

  function drawChest(c) {
    const img = c.img, iw = img.naturalWidth, ih = img.naturalHeight, sp = .42;
    cx.save(); cx.translate(c.x, c.by);
    if (c.shake > 0) { const s = c.shake; cx.translate(Math.sin(T * 53) * 4 * s, 0); cx.rotate(Math.sin(T * 41) * .06 * s); }
    else if (c.wig > 0 && !RM.matches) cx.rotate(Math.sin(T * 14) * .05 * c.wig);
    if (c.glow > .01) {
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = c.glow * .9;
      const g = c.w * (2.2 + .2 * Math.sin(T * 5)); cx.drawImage(SPR.yellow, -g / 2, -c.h * .55 - g / 2, g, g);
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
    const bh = c.h * (1 - sp), o = c.open;
    if (o > .01) {
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = o * .9;
      const g = c.w * 1.5; cx.drawImage(SPR.yellow, -g / 2, -bh - g * .62, g, g);
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
    cx.drawImage(img, 0, ih * sp, iw, ih * (1 - sp), -c.w / 2, -bh, c.w, bh);
    if (o > .01) {
      // inside: dark interior with a glowing pile of gold
      cx.fillStyle = "#3a1d08"; cx.beginPath(); cx.ellipse(0, -bh, c.w * .42, c.h * .11 * o, 0, 0, TAU); cx.fill();
      cx.fillStyle = "#ffcf3f"; cx.beginPath(); cx.ellipse(0, -bh - c.h * .02 * o, c.w * .34, c.h * .07 * o, 0, 0, TAU); cx.fill();
      cx.fillStyle = "#fff3b0"; cx.beginPath(); cx.ellipse(-c.w * .08, -bh - c.h * .04 * o, c.w * .12, c.h * .03 * o, 0, 0, TAU); cx.fill();
    } else if (c.glow > .3) {
      // light leaking out of the crack under the lid
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = (c.glow - .3) * 1.4;
      cx.fillStyle = "#ffe07a"; cx.fillRect(-c.w * .44, -bh - c.h * .03, c.w * .88, c.h * .06);
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
    cx.save(); cx.translate(0, -bh - o * c.h * .24); cx.rotate(-o * .16); cx.scale(1, 1 - o * .35);
    cx.drawImage(img, 0, 0, iw, ih * sp + 1, -c.w / 2, -c.h * sp, c.w, c.h * sp + 1);
    cx.restore();
    cx.restore();
  }

  // Fan of light rays from the open chest
  function drawChestLight() {
    const o = chest.open; if (o < .02) return;
    const x = chest.x, y = chest.by - chest.h * .6, L = S * 4.2;
    cx.save(); cx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * .3 + Math.sin(T * .8 + i) * .05 + (RM.matches ? 0 : T * .15 % .3), bw = .07;
      const gr = cx.createRadialGradient(x, y, 0, x, y, L);
      gr.addColorStop(0, `rgba(255,226,140,${.35 * o})`); gr.addColorStop(1, "rgba(255,226,140,0)");
      cx.fillStyle = gr; cx.beginPath(); cx.moveTo(x, y);
      cx.lineTo(x + Math.cos(a - bw) * L, y + Math.sin(a - bw) * L); cx.lineTo(x + Math.cos(a + bw) * L, y + Math.sin(a + bw) * L); cx.closePath(); cx.fill();
    }
    cx.restore();
  }

  function surfaceYAt(x) {
    const t = RM.matches ? 0 : T;
    let y = surfY + Math.sin(x * .012 + t * 1.3) * 2.2 + Math.sin(x * .027 - t * 1.9) * 1.4;
    for (const r of ripples) {
      const front = r.t * S * 1.3, dd = Math.abs(Math.abs(x - r.x) - front), L = S * .8;
      if (dd < L) y += r.amp * Math.exp(-r.t * 1.4) * Math.cos(dd * .09) * (1 - dd / L);
    }
    return y;
  }

  function drawSurface() {
    // air above the water
    const stepX = 14, pts = [];
    for (let x = 0; x <= W + stepX; x += stepX) pts.push([x, surfaceYAt(x)]);
    const gr = cx.createLinearGradient(0, 0, 0, surfY);
    gr.addColorStop(0, "#eefaff"); gr.addColorStop(1, "#c8edfc");
    cx.fillStyle = gr; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(W, 0);
    for (let i = pts.length - 1; i >= 0; i--) cx.lineTo(pts[i][0], pts[i][1]);
    cx.closePath(); cx.fill();
    // bright band just below the surface
    const ub = cx.createLinearGradient(0, surfY, 0, surfY + S * .45);
    ub.addColorStop(0, "rgba(255,255,255,.32)"); ub.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = ub; cx.fillRect(0, surfY - 3, W, S * .45);
    // waterline
    cx.strokeStyle = "rgba(255,255,255,.95)"; cx.lineWidth = Math.max(2.5, S * .02); cx.lineJoin = "round";
    cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    cx.strokeStyle = "rgba(60,170,220,.35)"; cx.lineWidth = Math.max(2, S * .015);
    cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y + S * .03) : cx.moveTo(x, y + S * .03)); cx.stroke();
    // surface rings
    for (const r of ripples) {
      const a = .55 * Math.exp(-r.t * 1.4), rx = r.t * S * 1.3 + 6;
      if (a < .03) continue;
      cx.strokeStyle = `rgba(255,255,255,${a})`; cx.lineWidth = 2;
      cx.beginPath(); cx.ellipse(r.x, surfY + 5, rx, rx * .12, 0, 0, Math.PI); cx.stroke();
    }
  }

  function drawBubbles() {
    for (const b of bubbles) cx.drawImage(SPR.bubble, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    for (const b of bigs) {
      const r = b.r * (1 + .04 * Math.sin(T * 5 + b.ph));
      cx.globalAlpha = .95; cx.drawImage(SPR.bubble, b.x - r, b.y - r, r * 2, r * 2); cx.globalAlpha = 1;
      // crisp rim and rainbow sheen so the big bubble is easy to see and pop
      const lw = Math.max(2.5, r * .07);
      cx.lineWidth = lw; cx.strokeStyle = "rgba(255,255,255,.85)"; cx.beginPath(); cx.arc(b.x, b.y, r - lw / 2, 0, TAU); cx.stroke();
      cx.lineWidth = lw * 1.4;
      cx.strokeStyle = "rgba(255,150,220,.55)"; cx.beginPath(); cx.arc(b.x, b.y, r * .82, .2 + b.ph, 1.3 + b.ph); cx.stroke();
      cx.strokeStyle = "rgba(120,240,255,.55)"; cx.beginPath(); cx.arc(b.x, b.y, r * .82, 3.3 + b.ph, 4.2 + b.ph); cx.stroke();
    }
    for (const b of golds) {
      const r = b.r * (1 + .05 * Math.sin(T * 4 + b.ph)), g = r * 3.4;
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = .55 + .2 * Math.sin(T * 4 + b.ph);
      cx.drawImage(SPR.yellow, b.x - g / 2, b.y - g / 2, g, g);
      cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
      cx.drawImage(SPR.gold, b.x - r, b.y - r, r * 2, r * 2);
    }
  }

  function drawHearts() {
    cx.save();
    cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round";
    for (const f of fish) {
      if (!isFull(f) || f.scene) continue;
      const x0 = f.x + f.dir * f.w * .12, y0 = f.y + f.bob - f.h * .45;
      for (let i = 0; i < 1; i++) {
        const c = (T * .3 + f.ph * .16) % 1, t = c / .55; // heart rises for just over half the cycle, then pauses
        if (t >= 1) continue;
        const s = S * .1 * (.45 + .55 * clamp(f.z, 0, 1));
        cx.globalAlpha = Math.sin(t * Math.PI) * .55;
        cx.font = `800 ${s.toFixed(1)}px Grandstander, system-ui, sans-serif`;
        const x = x0 + Math.sin(t * 5 + i) * S * .08 + i * S * .09, y = y0 - t * S * .55;
        cx.lineWidth = s * .22; cx.strokeStyle = "rgba(160,40,90,.45)"; cx.strokeText("♥", x, y);
        cx.fillStyle = "#ff8fb8"; cx.fillText("♥", x, y);
      }
    }
    cx.restore();
  }

  function drawFlakes() {
    for (const fl of flakes) {
      const s = S * .075 * (.6 + .4 * fl.z);
      cx.globalAlpha = fl.landed ? clamp((14 - fl.life) / 2, 0, 1) : 1;
      cx.save(); cx.translate(fl.x, fl.y);
      if (!fl.pellet) { cx.rotate(fl.rot); cx.scale(1, .55 + .45 * Math.abs(Math.sin(fl.rot))); }
      cx.fillStyle = fl.c; cx.beginPath(); cx.ellipse(0, 0, s, s * .7, 0, 0, TAU); cx.fill();
      cx.fillStyle = "rgba(255,255,255,.55)"; cx.beginPath(); cx.ellipse(-s * .3, -s * .25, s * .35, s * .2, 0, 0, TAU); cx.fill();
      cx.restore();
    }
    cx.globalAlpha = 1;
  }

  // layer 0: underwater, layer 1: drops (also above water), layer 2: sparks on top
  function drawParticles(layer) {
    for (const p of parts) {
      if ((p.t === "spark" ? 2 : p.t === "drop" ? 1 : 0) !== layer) continue;
      const k = p.life / p.max;
      if (p.t === "spark") {
        const s = p.s * (1 - k * .6) * (p.big ? 1.2 : 1);
        cx.save(); cx.globalCompositeOperation = "lighter"; cx.globalAlpha = 1 - k;
        cx.translate(p.x, p.y); cx.rotate(p.rot);
        cx.drawImage(p.c === "pink" ? SPR.pink : SPR.star, -s, -s, s * 2, s * 2);
        cx.restore();
      } else if (p.t === "ink") {
        const s = p.s * (1 + k * 1.4); cx.globalAlpha = Math.min(1, (1 - k) * 1.6); cx.drawImage(SPR.ink, p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.t === "drop") {
        cx.globalAlpha = Math.min(1, (1 - k) * 2.5);
        cx.fillStyle = "rgba(70,170,225,.55)"; cx.beginPath(); cx.arc(p.x, p.y + p.s * .25, p.s * 1.15, 0, TAU); cx.fill();
        cx.fillStyle = "#f2fbff"; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, TAU); cx.fill();
      } else if (p.t === "mist") {
        const s = p.s * (1 + k); cx.globalAlpha = .55 * (1 - k); cx.drawImage(SPR.white, p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.t === "ring") {
        cx.globalAlpha = (p.soft ? .35 : .6) * (1 - k); cx.strokeStyle = "#fff"; cx.lineWidth = Math.max(2, S * .02);
        cx.beginPath(); cx.arc(p.x, p.y, p.s * (.3 + k * .7), 0, TAU); cx.stroke();
      } else if (p.t === "note") {
        cx.globalAlpha = Math.min(1, (1 - k) * 2); cx.fillStyle = p.c; cx.font = `800 ${p.s | 0}px ${fontFam}`;
        cx.textAlign = "center"; cx.fillText(p.txt, p.x + Math.sin(p.life * 4) * S * .06, p.y);
      }
    }
    cx.globalAlpha = 1;
  }

  // Night: low-res dark overlay with cutouts where something glows
  function drawNightLayer() {
    const m = Math.max(nightF * .68, dimLocal * .6);
    if (m < .01) return;
    const g = darkCtx, w = darkCv.width, h = darkCv.height, k = w / W;
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(4,12,40,${m})`; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a) => {
      const gr = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.5, `rgba(0,0,0,${a * .55})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect((x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k);
    };
    const glows = [];
    for (const f of fish) {
      if (f.id === "anglerfish") {
        const s = Math.max(nightF, f.glow); if (s < .02) continue;
        const [x, y] = localPt(f, ...anchorPt(f)); hole(x, y, S * 2.2 * (.7 + .3 * s), .95 * Math.min(1, s)); glows.push([x, y, S * .9 * s, "yellow", .9]);
        hole(f.x, f.y, f.w * .8, .5 * s);
      } else if (f.id === "jellyfish") {
        const s = Math.max(nightF, f.glow); if (s < .02) continue;
        const pu = .85 + .15 * Math.sin(T * 2.3);
        hole(f.x, f.y - f.h * .1, S * 1.3 * pu, .85 * s); glows.push([f.x, f.y - f.h * .15, f.w * 1.1 * pu, "pink", .5 * s]);
      }
    }
    for (const b of golds) hole(b.x, b.y, b.r * 3.2, .8);
    if (chest.glow > .05 || chest.open > .05) hole(chest.x, chest.by - chest.h * .5, chest.w * 1.4, .7 * Math.max(chest.glow, chest.open));
    cx.drawImage(darkCv, 0, 0, W, H);
    cx.globalCompositeOperation = "lighter";
    for (const [x, y, r, s, a] of glows) { cx.globalAlpha = a; cx.drawImage(SPR[s], x - r, y - r, r * 2, r * 2); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    if (nightF > .02) {
      // moon and stars above the water
      cx.globalAlpha = nightF;
      const mr = Math.min(surfY * .28, S * .32), mx = W * .68, my = surfY * .52;
      if (!portrait) {
        cx.globalCompositeOperation = "lighter"; cx.drawImage(SPR.white, mx - mr * 3, my - mr * 3, mr * 6, mr * 6); cx.globalCompositeOperation = "source-over";
        cx.fillStyle = "#fff6d8"; cx.beginPath(); cx.arc(mx, my, mr, 0, TAU); cx.fill();
        cx.fillStyle = "rgba(220,205,160,.6)"; cx.beginPath(); cx.arc(mx - mr * .3, my + mr * .1, mr * .18, 0, TAU); cx.arc(mx + mr * .3, my - mr * .25, mr * .12, 0, TAU); cx.fill();
      }
      // moonlight reflection on the water
      cx.globalCompositeOperation = "lighter"; cx.globalAlpha = nightF * .35;
      const gx = portrait ? W * .5 : mx; cx.drawImage(SPR.white, gx - S * 1.2, surfY - S * .15, S * 2.4, S * .5);
      cx.globalCompositeOperation = "source-over"; cx.globalAlpha = nightF;
      cx.fillStyle = "#fff";
      for (const [x, y, r, i] of stars) { cx.globalAlpha = nightF * (.5 + .5 * Math.sin(T * 2 + i)); cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); }
      cx.globalAlpha = 1;
    }
  }

  function drawDim() {
    if (dimF < .01) return;
    cx.fillStyle = `rgba(4,16,44,${dimF})`; cx.fillRect(0, 0, W, H);
  }

  function drawSpotlight(f) {
    if (f.spot < .03) return;
    const a = f.spot, x = f.x, top = surfY, w0 = f.w * .35, w1 = f.w * 1.1, y1 = f.y + f.h * .7;
    cx.save(); cx.globalCompositeOperation = "lighter";
    const gr = cx.createLinearGradient(0, top, 0, y1);
    gr.addColorStop(0, `rgba(255,244,200,${.28 * a})`); gr.addColorStop(1, `rgba(255,244,200,${.05 * a})`);
    cx.fillStyle = gr; cx.beginPath(); cx.moveTo(x - w0, top); cx.lineTo(x + w0, top); cx.lineTo(x + w1, y1); cx.lineTo(x - w1, y1); cx.closePath(); cx.fill();
    const g = Math.max(f.w, f.h) * 2; cx.globalAlpha = .5 * a; cx.drawImage(SPR.white, x - g / 2, f.y - g / 2, g, g);
    cx.restore();
  }

  const TEST_OFF = {}; // for performance testing: layers that can be toggled off
  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    const off = TEST_OFF;
    if (!off.rays) drawRays(cx, .16 * (1 - nightF) * (1 - dimLocal), "255,250,225");
    // caustics on the sand are soft, so render at half resolution and composite in one draw
    const sy0 = floorY - H * .05, sh = H - sy0;
    if (!off.caustic && (1 - nightF * .85) * (1 - dimLocal * .7) > .02) {
      lightCtx.setTransform(lightCv.width / W, 0, 0, lightCv.height / sh, 0, -sy0 * lightCv.height / sh); lightCtx.clearRect(0, sy0, W, sh);
      drawCaustics(lightCtx);
      cx.globalCompositeOperation = "lighter"; cx.drawImage(lightCv, 0, sy0, W, sh); cx.globalCompositeOperation = "source-over";
    }
    if (!off.kelp) drawDistantKelp();
    drawShadows();
    drawSilhouettes();
    // creatures and decorations sorted by depth, with a haze pass in between so distant objects look bluish
    if (!hazeGrad) { hazeGrad = cx.createLinearGradient(0, surfY, 0, H); hazeGrad.addColorStop(0, "#7fd6f0"); hazeGrad.addColorStop(1, "#1a6aa8"); }
    const heroes = [], above = [];
    sorted.length = 0;
    for (const d of decos) if (!d.front) sorted.push(d);
    for (const e of eggs) sorted.push(e);
    for (const f of fish) {
      if (f.x < -f.w * 1.2 || f.x > W + f.w * 1.2) continue; // off-screen
      // in spotlight, draw on top — except during a moving trick (e.g. hiding in coral)
      const moving = f.trick && f.trick.started && f.trick.def.moves;
      // starfish hops right onto the glass during its trick, so it (and anything in front of the glass) draws over the chest
      if ((f.scene && (!moving || f.z > 1 || f.a.kind === "starfish")) || f.spot > .3) heroes.push(f); else if (f.over) above.push(f); else sorted.push(f);
    }
    sorted.sort((a, b) => a.z - b.z);
    drawSand();
    let passedHaze = 0;
    const haze = a => { if (off.haze) return; cx.globalAlpha = a; cx.fillStyle = hazeGrad; cx.fillRect(0, surfY, W, H - surfY); cx.globalAlpha = 1; };
    for (const o of sorted) {
      if (!passedHaze && o.z >= .4) { haze(.28); passedHaze = 1; }
      if (o.a) drawFish(o); else if (o.isEgg) drawEgg(o); else drawDecor(o);
    }
    if (!passedHaze) haze(.28);
    drawFlakes();
    drawHearts();
    drawBubbles();
    drawParticles(0);
    drawSurface();
    for (const f of above) drawFish(f);
    drawParticles(1);
    drawNightLayer();
    drawRays(cx, .09 * nightF, "170,200,255");
    drawDim();
    if (chest.front) { drawChestLight(); drawChest(chest); }
    for (const f of heroes) { drawSpotlight(f); drawFish(f); }
    drawParticles(2);
  }

  /* ---------- Start and stop ---------- */
  Game.register({
    id: "aquarium", name: "Akvariet", icon: "🐠", color: "#a8dcf5",
    start(r) {
      const keys = ["aqua-hi", "aqua-full", "aqua-all-full", "aqua-food", "aqua-bubbles", "aqua-pearl", "aqua-chest", "aqua-chest-hint", "aqua-all", "aqua-night", "aqua-day",
        "aqua-book", "aqua-missing", "aqua-grows", "aqua-tap-fish", "num-1", "num-2", "num-3", "num-4", "num-5", "praise-4",
        "aqua-egg", "aqua-baby-bubble", "aqua-when-little", "aqua-now-big", "aqua-dig", "aqua-clam",
        ...SPECIES.flatMap(a => ["aqua-name-" + a.id, "aqua-new-" + a.id, "aqua-big-" + a.id, "aqua-baby-" + a.id])];
      Game.preload(keys);
      allImages().forEach(getImg);
      initSprites();
      alive = true; timers = []; T = 0; lastT = performance.now(); timeScale = 1;
      try { fontFam = getComputedStyle(document.body).fontFamily || "sans-serif"; } catch (e) {}
      fish = []; flakes = []; bubbles = []; golds = []; bigs = []; parts = []; ripples = []; sorted = []; decos = null; eggs = [];
      night = false; nightF = 0; dimLocal = 0; dimF = 0; dimT = 0; scene = null; bookOpen = false; pointer = null;
      lastTouch = 0; hintN = 0; helpTimer = 24; awayTimer = 8; nextGold = 3.5; lastGold = -9; inFlight = 0; handShown = false; growHint = false; pearlHint = 0; chestHint = 0; fullSaid = false; allFullT = -99;
      nextAuto = 20; bubbleTimer = 0; qual = 2; frameStat = { n: 0, js: 0, dt: 0, lastJs: 0, lastDt: 0 }; heard = new Set();

      // Deep links (index.html?game=aquarium&deep=...): all, chest, night, book, feed — and for testing: new, new-<species>, trick-<species>
      const deep = Game.deep || "";
      demo = !!deep;
      const g = loadState();
      state = { found: STARTERS.slice(), food: {}, nap: {}, pearls: 0, newIds: [], pearlSaid: 0, babies: [], eggs: [], ready: {} };
      if (g && !demo) {
        state.found = [...new Set([...STARTERS, ...g.found.filter(k => BY_ID[k])])];
        state.food = g.food && typeof g.food === "object" ? g.food : {};
        state.nap = g.nap && typeof g.nap === "object" ? g.nap : {}; // when each fish is hungry again
        state.pearls = clamp(+g.pearls || 0, 0, PEARLS_NEEDED - 1); state.newIds = Array.isArray(g.newIds) ? g.newIds.filter(k => BY_ID[k]) : []; state.pearlSaid = g.pearlSaid || 0;
        const validIds = l => Array.isArray(l) ? [...new Set(l.filter(k => BY_ID[k]))] : [];
        state.babies = validIds(g.babies); state.eggs = validIds(g.eggs).filter(k => !state.babies.includes(k));
        state.ready = g.ready && typeof g.ready === "object" ? g.ready : {};
      }
      if (deep === "all" || deep.startsWith("trick-")) { state.found = SPECIES.map(a => a.id); SPECIES.forEach((a, i) => { state.food[a.id] = i % 2 ? GROW_FLAKES : i % 3; }); }
      if (deep === "chest") state.pearls = PEARLS_NEEDED - 1;
      if (deep === "night") { state.found = STARTERS.concat(["pufferfish", "jellyfish", "anglerfish", "tang", "seahorse"]); state.food = { anglerfish: GROW_FLAKES, jellyfish: GROW_FLAKES, clownfish: GROW_FLAKES }; }
      if (deep === "book") { state.found = SPECIES.slice(0, 9).map(a => a.id); SPECIES.forEach((a, i) => { state.food[a.id] = i % 3 ? i % GROW_FLAKES : GROW_FLAKES; }); state.newIds = ["octopus"]; }
      if (deep === "feed") state.food = { clownfish: GROW_FLAKES - 1, goldfish: 2, crab: 1 };
      // babies: all creatures are adults, some have babies, and eggs + a bubble are ready. egg-soon: clownfish lays an egg next time it's full
      if (deep === "babies") { state.found = SPECIES.map(a => a.id); SPECIES.forEach(a => { state.food[a.id] = GROW_FLAKES; }); state.babies = ["goldfish", "crab", "whale"]; state.eggs = ["clownfish", "dolphin", "starfish"]; }
      if (deep === "egg-soon") { state.food = { clownfish: GROW_FLAKES, goldfish: GROW_FLAKES }; state.ready = { clownfish: EGG_FULLS - 1 }; }
      if (deep.startsWith("new-") && BY_ID[deep.slice(4)]) { const k = deep.slice(4); state.found = SPECIES.map(a => a.id).filter(x => x !== k); }
      if (demo) { handShown = true; pearlHint = 2; growHint = deep !== "feed"; }

      r.innerHTML = `<div class="aq">
        <canvas class="aq-bgc" aria-hidden="true"></canvas><canvas class="aq-cv" aria-label="Akvariet"></canvas>
        <div class="aq-shell aq-top" aria-label="Perler">${'<i class="aq-pearl"></i>'.repeat(PEARLS_NEEDED)}</div>
        <button class="aq-btn aq-nightbtn aq-top" aria-label="Nat">🌙</button>
        <button class="aq-btn aq-bookbtn aq-top${state.newIds.length ? " new" : ""}" aria-label="Akvariebog">📖</button>
        <div class="aq-name"></div>
        <div class="aq-hand"${handShown ? " hidden" : ""}>👆</div>
        <div class="aq-book" hidden><div class="aq-page"><span class="aq-title">Akvariebog</span><div class="aq-grid"></div></div><div class="aq-fact" hidden></div>
          <button class="aq-btn aq-close" aria-label="Luk bogen"><svg viewBox="0 0 24 24" width="48%" height="48%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button></div></div>`;
      root = r.querySelector(".aq");
      bgCv = root.querySelector(".aq-bgc"); bg = bgCv.getContext("2d");
      cv = root.querySelector(".aq-cv"); cx = cv.getContext("2d");
      darkCv = document.createElement("canvas"); darkCtx = darkCv.getContext("2d");
      lightCv = document.createElement("canvas"); lightCtx = lightCv.getContext("2d");
      resize();
      fish = state.found.map(k => createFish(k));
      for (const k of state.babies) { const m = findParent(k); if (m) fish.push(createFish(k, m.x - m.dir * m.w * .7, m.y, m)); }
      for (const k of state.eggs) { const m = findParent(k); if (m) addEgg(k, m); }
      initAway();
      renderPearls();
      digs = []; digTimer = 1.5;
      addDig(); addDig();

      cv.addEventListener("pointerdown", onDown);
      addEventListener("keydown", onKey); keyBuf = "";
      cv.addEventListener("pointermove", onMove);
      addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp);
      addEventListener("resize", resize);
      q(".aq-bookbtn").onclick = () => { Game.sfx.click(); bookOpen ? closeBook() : openBook(); };
      q(".aq-close").onclick = () => { Game.sfx.click(); closeBook(); };
      q(".aq-book").onclick = e => { if (e.target.classList.contains("aq-book")) closeBook(); };
      q(".aq-nightbtn").onclick = () => { if (!scene) setNight(!night); };
      // once images load, update decoration aspect ratios
      allImages().forEach(n => { const i = getImg(n); if (!ready(i)) i.addEventListener("load", () => { if (alive && root && root.isConnected) placeDecors(); }, { once: true }); });

      if (deep === "chest") { nextGold = 1e9; later(() => golds.push({ x: W * .5, y: H * .62, r: S * .3, ph: 0, vy: -S * .1, x0: W * .5, t: 0 }), 300); }
      if (deep === "night") { night = true; nightF = 1; preloadSleepImages(); fish.forEach(f => { if (!f.a.glows) f.sleepA = 1; }); const k = q(".aq-nightbtn"); k.textContent = "☀️"; k.classList.add("night"); nextAuto = 1e9; }
      if (deep === "book") later(openBook, 400);
      if (deep === "feed") {
        nextGold = 1e9;
        const f = findParent("clownfish"); f.x = W * .5; f.y = surfY + S * 1.3; f.z = f.tz = .8; f.dir = 1;
      }
      if (deep === "new" || deep.startsWith("new-")) { nextGold = 1e9; later(() => { state.pearls = PEARLS_NEEDED; renderPearls(); openChest(); }, 600); }
      if (deep.startsWith("trick-") && BY_ID[deep.slice(6)]) {
        nextGold = 1e9; nextAuto = 1e9;
        later(() => { const f = findParent(deep.slice(6)); if (f) showcaseFish(f); }, 700);
      }
      if (deep === "all" || deep === "babies" || deep === "egg-soon") nextAuto = 1e9;
      if (deep === "babies" || deep === "egg-soon") nextGold = 1e9;
      if (!demo) later(() => Game.say("Velkommen i akvariet! Giv fiskene mad! Tryk her oppe ved vandet.", null, ["aqua-hi", "aqua-food"]), 500);
      lastT = performance.now(); raf = requestAnimationFrame(step);
    },
    stop() {
      alive = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf); raf = 0;
      removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp); removeEventListener("resize", resize); removeEventListener("keydown", onKey);
      if (master) { try { master.gain.value = 0; master.disconnect(); } catch (e) {} master = null; }
      fish = []; flakes = []; bubbles = []; golds = []; bigs = []; parts = []; eggs = []; scene = null; pointer = null;
      digs = [];
    }
  });

  // For testing: a snapshot of the aquarium (used by test scripts, not by the game)
  Game.aquariumTest = () => alive ? ({
    W, H, surfY, floorY, S, night, scene: scene && scene.kind, phase: scene && scene.phase, pearls: state.pearls, found: state.found.slice(), book: bookOpen,
    fish: fish.map(f => ({ id: f.id, x: f.x, y: f.y + f.bob, w: f.w, h: f.h, grown: f.grown, food: f.food, trick: !!f.trick, z: f.z, baby: f.baby, full: isFull(f) })),
    eggs: eggs.map(e => ({ id: e.id, x: e.x, y: e.y, r: e.r, bubble: e.bubble })), babies: state.babies.slice(), savedEggs: state.eggs.slice(), ready: { ...state.ready },
    sil: fish.filter(f => isAway(f) && f.out.sil).map(f => ({ id: f.id, x: f.out.sil.x, y: f.out.sil.y, a: f.out.sil.a })),
    golds: golds.map(b => ({ x: b.x, y: b.y, r: b.r })), bigs: bigs.map(b => ({ x: b.x, y: b.y, r: b.r, free: b.free })),
    chest: chest && { x: chest.x, y: chest.by - chest.h / 2 }, flakes: flakes.length,
    digs: digs.map(m => ({ x: m.x, y: m.y, w: m.w, p: m.p, n: m.n, st: m.st })),
    qual, ms: frameStat && { js: frameStat.lastJs, dt: frameStat.lastDt },
  }) : null;
  Game.aquariumTest.lockQual = () => { if (frameStat) frameStat.test = true; };
  Game.aquariumTest.time = f => { timeScale = f; };
  Game.aquariumTest.off = (k, v) => { TEST_OFF[k] = v; };
})();
