// Game: Find the animal — the voice asks for an animal, the child taps the right one.
// 2 animals at first, 3 after 5 stars, 4 after 10. After 15 stars, the animals hide every other round
// behind a bush, a box, a cloud, or a tree so only part of them is visible. Balloon party every 5 stars.
(function () {
  const ANIMALS = [
    // Original 18 (pre-recorded Røst v3 audio + 17 real animal sounds)
    { emoji: "🐄", id: "cow", def: "koen", name: "ko", sound: "muh" },
    { emoji: "🐈", id: "cat", def: "katten", name: "kat", sound: "miav" },
    { emoji: "🐕", id: "dog", def: "hunden", name: "hund", sound: "vov vov" },
    { emoji: "🐖", id: "pig", def: "grisen", name: "gris", sound: "øf øf" },
    { emoji: "🦆", id: "duck", def: "anden", name: "and", sound: "rap rap" },
    { emoji: "🐑", id: "sheep", def: "fåret", name: "får", sound: "mææh" },
    { emoji: "🐎", id: "horse", def: "hesten", name: "hest", sound: "ihahaha" },
    { emoji: "🦁", id: "lion", def: "løven", name: "løve", sound: "roaaar" },
    { emoji: "🐸", id: "frog", def: "frøen", name: "frø", sound: "kvæk kvæk" },
    { emoji: "🦉", id: "owl", def: "uglen", name: "ugle", sound: "uhu" },
    { emoji: "🐔", id: "hen", def: "hønen", name: "høne", sound: "gok gok" },
    { emoji: "🐭", id: "mouse", def: "musen", name: "mus", sound: "pip pip" },
    { emoji: "🐘", id: "elephant", def: "elefanten", name: "elefant", sound: "trut" },
    { emoji: "🐒", id: "monkey", def: "aben", name: "abe", sound: "uh uh ah ah" },
    { emoji: "🐟", id: "fish", def: "fisken", name: "fisk", sound: "blub blub" },
    { emoji: "🐝", id: "bee", def: "bien", name: "bi", sound: "bzzz" },
    { emoji: "🐻", id: "bear", def: "bjørnen", name: "bjørn", sound: "brum" },
    { emoji: "🐍", id: "snake", def: "slangen", name: "slange", sound: "sssss" },
    // Additional animals from Noto Emoji 2D (Danish TTS fallback until Røst v3 mp3s are generated — see TODO.md)
    { emoji: "🐇", id: "rabbit", def: "kaninen", name: "kanin" },
    { emoji: "🐹", id: "hamster", def: "hamsteren", name: "hamster" },
    { emoji: "🦊", id: "fox", def: "ræven", name: "ræv" },
    { emoji: "🐺", id: "wolf", def: "ulven", name: "ulv" },
    { emoji: "🦝", id: "raccoon", def: "vaskebjørnen", name: "vaskebjørn" },
    { emoji: "🐼", id: "panda", def: "pandaen", name: "panda" },
    { emoji: "🐨", id: "koala", def: "koalaen", name: "koala" },
    { emoji: "🐻‍❄️", id: "polar-bear", def: "isbjørnen", name: "isbjørn" },
    { emoji: "🐅", id: "tiger", def: "tigeren", name: "tiger" },
    { emoji: "🐆", id: "leopard", def: "leoparden", name: "leopard" },
    { emoji: "🦓", id: "zebra", def: "zebraen", name: "zebra" },
    { emoji: "🦒", id: "giraffe", def: "giraffen", name: "giraf" },
    { emoji: "🦏", id: "rhino", def: "næsehornet", name: "næsehorn" },
    { emoji: "🦛", id: "hippo", def: "flodhesten", name: "flodhest" },
    { emoji: "🦌", id: "deer", def: "rådyret", name: "rådyr" },
    { emoji: "🫎", id: "moose", def: "elgen", name: "elg" },
    { emoji: "🦬", id: "bison", def: "bisonen", name: "bison" },
    { emoji: "🐗", id: "boar", def: "vildsvinet", name: "vildsvin" },
    { emoji: "🐐", id: "goat", def: "geden", name: "ged" },
    { emoji: "🫏", id: "donkey", def: "æslet", name: "æsel" },
    { emoji: "🐫", id: "camel", def: "kamelen", name: "kamel" },
    { emoji: "🦙", id: "llama", def: "lamaen", name: "lama" },
    { emoji: "🦣", id: "mammoth", def: "mammutten", name: "mammut" },
    { emoji: "🦘", id: "kangaroo", def: "kænguruen", name: "kænguru" },
    { emoji: "🦥", id: "sloth", def: "dovendyret", name: "dovendyr" },
    { emoji: "🦦", id: "otter", def: "odderen", name: "odder" },
    { emoji: "🦫", id: "beaver", def: "bæveren", name: "bæver" },
    { emoji: "🐿️", id: "squirrel", def: "egernet", name: "egern" },
    { emoji: "🦔", id: "hedgehog", def: "pindsvinet", name: "pindsvin" },
    { emoji: "🦨", id: "skunk", def: "stinkdyret", name: "stinkdyr" },
    { emoji: "🦡", id: "badger", def: "grævlingen", name: "grævling" },
    { emoji: "🦇", id: "bat", def: "flagermusen", name: "flagermus" },
    { emoji: "🦍", id: "gorilla", def: "gorillaen", name: "gorilla" },
    { emoji: "🦧", id: "orangutan", def: "orangutangen", name: "orangutang" },
    { emoji: "🦄", id: "unicorn", def: "enhjørningen", name: "enhjørning" },
    { emoji: "🐧", id: "penguin", def: "pingvinen", name: "pingvin" },
    { emoji: "🦜", id: "parrot", def: "papegøjen", name: "papegøje" },
    { emoji: "🦩", id: "flamingo", def: "flamingoen", name: "flamingo" },
    { emoji: "🦚", id: "peacock", def: "påfuglen", name: "påfugl" },
    { emoji: "🦢", id: "swan", def: "svanen", name: "svane" },
    { emoji: "🦅", id: "eagle", def: "ørnen", name: "ørn" },
    { emoji: "🕊️", id: "dove", def: "duen", name: "due" },
    { emoji: "🦃", id: "turkey", def: "kalkunen", name: "kalkun" },
    { emoji: "🪿", id: "goose", def: "gåsen", name: "gås" },
    { emoji: "🐤", id: "chick", def: "kyllingen", name: "kylling" },
    { emoji: "🦤", id: "dodo", def: "dronten", name: "dronte" },
    { emoji: "🐊", id: "crocodile", def: "krokodillen", name: "krokodille" },
    { emoji: "🐢", id: "turtle", def: "skildpadden", name: "skildpadde" },
    { emoji: "🦎", id: "lizard", def: "firbenet", name: "firben" },
    { emoji: "🐉", id: "dragon", def: "dragen", name: "drage" },
    { emoji: "🦕", id: "dinosaur", def: "dinosauren", name: "dinosaur" },
    { emoji: "🦖", id: "trex", def: "T-Rex'en", name: "T-Rex" },
    { emoji: "🐳", id: "whale", def: "hvalen", name: "hval" },
    { emoji: "🐬", id: "dolphin", def: "delfinen", name: "delfin" },
    { emoji: "🦭", id: "seal", def: "sælen", name: "sæl" },
    { emoji: "🦈", id: "shark", def: "hajen", name: "haj" },
    { emoji: "🐙", id: "octopus", def: "blæksprutten", name: "blæksprutte" },
    { emoji: "🦀", id: "crab", def: "krabben", name: "krabbe" },
    { emoji: "🦞", id: "lobster", def: "hummeren", name: "hummer" },
    { emoji: "🦐", id: "shrimp", def: "rejen", name: "reje" },
    { emoji: "🪼", id: "jellyfish", def: "vandmanden", name: "vandmand" },
    { emoji: "🐡", id: "blowfish", def: "kuglefisken", name: "kuglefisk" },
    { emoji: "🦋", id: "butterfly", def: "sommerfuglen", name: "sommerfugl" },
    { emoji: "🐞", id: "ladybug", def: "mariehønen", name: "mariehøne" },
    { emoji: "🐌", id: "snail", def: "sneglen", name: "snegl" },
    { emoji: "🐛", id: "caterpillar", def: "larven", name: "larve" },
    { emoji: "🐜", id: "ant", def: "myren", name: "myre" },
    { emoji: "🪲", id: "beetle", def: "billen", name: "bille" },
    { emoji: "🕷️", id: "spider", def: "edderkoppen", name: "edderkop" },
    { emoji: "🪱", id: "worm", def: "ormen", name: "orm" },
    { emoji: "🦗", id: "grasshopper", def: "græshoppen", name: "græshoppe" },
    { emoji: "🦂", id: "scorpion", def: "skorpionen", name: "skorpion" },
    { emoji: "🪰", id: "fly", def: "fluen", name: "flue" },
    { emoji: "🦟", id: "mosquito", def: "myggen", name: "myg" }
  ];
  // Animals with pre-recorded find-*/yes-*/is-* mp3 files (others fall back straight to Danish TTS without 404s)
  const RECORDED = new Set(["cow", "cat", "dog", "pig", "duck", "sheep", "horse", "lion", "frog",
    "owl", "hen", "mouse", "elephant", "monkey", "fish", "bee", "bear", "snake"]);
  const PRAISE = ["Super!", "Flot klaret!", "Sejt!", "Du er god til det!", "Wow!"];
  // 8 animals already have pre-recorded Røst v3 facts in audio/flash-fact-<id>.mp3 (from Lommelygten)
  const FLASH_FACTS = new Set(["cat", "sheep", "hen", "owl", "frog", "hedgehog", "sloth", "tiger"]);
  // Short toddler-friendly Danish fun facts (fact-<id> in audio-tools/build_audio.py; TTS fallback until generated)
  const FACTS = {
    cow: "Koen har fire maver og giver os dejlig mælk.",
    cat: "Katten bruger sine knurhår til at mærke sig frem i mørket.",
    dog: "Hunden kan lugte ting, som mennesker slet ikke kan.",
    pig: "Grisen elsker at rulle sig i mudder for at køle sig ned.",
    duck: "Andens fjer er vandtætte, så den aldrig bliver våd ind til huden.",
    sheep: "Fåret har tyk, varm uld, som man kan strikke en trøje af.",
    horse: "Hesten kan faktisk sove, mens den står op!",
    lion: "Løvens brøl kan høres rigtig, rigtig langt væk.",
    frog: "Frøen kan både svømme under vand og hoppe højt på land.",
    owl: "Uglen er vågen om natten, og den kan se rigtig godt i mørke.",
    hen: "Hønen lægger æg inde i hønsehuset!",
    mouse: "Musens tænder bliver ved med at vokse hele livet.",
    elephant: "Elefanten bruger sin lange snabel som både næse og hånd!",
    monkey: "Aben er super god til at klatre og svinge sig i træerne.",
    fish: "Fisken trækker vejret under vandet med sine gæller.",
    bee: "Bien laver sød honning af blomsternes nektar.",
    bear: "Bjørnen elsker at spise bær og honning og sover hele vinteren.",
    snake: "Slangen lugter med sin lange, delte tunge!",
    rabbit: "Kaninen har lange ører, så den kan høre den mindste lyd.",
    hamster: "Hamsteren gemmer mad i sine store, bløde kinder!",
    fox: "Ræven bruger sin store, buskede hale som dyne om vinteren.",
    wolf: "Ulve hyler op mod månen for at tale med hinanden.",
    raccoon: "Vaskebjørnen dypper tit sin mad i vand, før den spiser den.",
    panda: "Pandaen elsker bambus og spiser det næsten hele dagen.",
    koala: "Koalaen sover næsten hele dagen oppe i et træ!",
    "polar-bear": "Isbjørnens tykke pels holder den varm ude i is og sne.",
    tiger: "Ingen tigre har helt ens striber — hver tiger har sit eget mønster!",
    leopard: "Leoparden er super stærk og kan klatre højt op i træer.",
    zebra: "Hver zebra har sine helt egne sorte og hvide striber.",
    giraffe: "Giraffen er verdens højeste dyr og har en lang, blå tunge!",
    rhino: "Næsehornets horn sidder helt ude på næsen.",
    hippo: "Flodhesten elsker at ligge i vand næsten hele dagen.",
    deer: "Rådyret er super hurtigt og kan hoppe langt gennem skoven.",
    moose: "Elgen er en kæmpe stor hjort med et bredt gevir.",
    bison: "Bisonen har en tyk, varm pels og et stort, stærkt hoved.",
    boar: "Vildsvinet bruger sin snude til at grave efter rødder og nødder.",
    goat: "Geden er en rigtig dygtig klatrer på stejle klipper.",
    donkey: "Æslet har lange ører og siger ih-ah!",
    camel: "Kamelen har to pukler, hvor den gemmer energi til ørkenen.",
    llama: "Lamaen har blød uld og bor højt oppe i bjergene.",
    mammoth: "Mammutten levede i istiden og havde en lang, lodden pels.",
    kangaroo: "Kænguruen hopper langt på sine stærke bagben og har en pose på maven!",
    sloth: "Dovendyret hænger på hovedet og bevæger sig helt vildt langsomt.",
    otter: "Odderne holder i pote, når de sover på ryggen i vandet!",
    beaver: "Bæveren bygger store hytter af grene ude i vandet.",
    squirrel: "Egernet gemmer nødder til vinteren og bruger halen til at holde balance.",
    hedgehog: "Pindsvinet kan rulle sig sammen til en lille kugle med pigge.",
    skunk: "Stinkdyret kan sende en rigtig prutte-lugt ud, hvis det bliver forskrækket.",
    badger: "Grævlingen har fine sorte og hvide striber i ansigtet.",
    bat: "Flagermusen sover med hovedet nedad og flyver om natten.",
    gorilla: "Gorillaen bygger en ny, blød rede af blade hver eneste nat.",
    orangutan: "Orangutangen elsker frugt og bor højt oppe i regnskovens træer.",
    unicorn: "Enhjørningen er et magisk eventyrdyr med et glimtende horn i panden!",
    penguin: "Pingvinen kan ikke flyve, men den svømmer som en raket!",
    parrot: "Papegøjen kan lære at sige ord, ligesom et menneske!",
    flamingo: "Flamingoen får sin lyserøde farve af den mad, den spiser.",
    peacock: "Påfuglen har en kæmpe, flot hale fyldt med farverige øjne.",
    swan: "Svanen svømmer stille og elegant og er Danmarks nationalfugl!",
    eagle: "Ørnen kan se rigtig skarpt højt oppe fra luften.",
    dove: "Duen flyver hurtigt og kan altid finde vejen hjem igen.",
    turkey: "Kalkunen kan brede sin store hale ud som en fin vifte.",
    goose: "Gåsen kan flyve langt sammen med sin familie i et V på himlen.",
    chick: "Den lille kylling kommer ud af et æg og er helt dunet og blød.",
    dodo: "Dronten var en rund, sjov fugl, der levede for mange år siden.",
    crocodile: "Krokodillen kan ligge helt stille i vandet som en træstamme.",
    turtle: "Skildpadden bærer sit eget hårde hus med sig på ryggen!",
    lizard: "Firbenet elsker at ligge og varme sig i solen på en sten.",
    dragon: "Dragen er et sejt eventyrdyr, der kan flyve i historier.",
    dinosaur: "Den lange dinosaur kunne nå de højeste blade oppe i træerne!",
    trex: "T-Rex var en kæmpe dinosaur med meget små arme.",
    whale: "Hvalen er verdens største dyr og puster vand op gennem ryggen!",
    dolphin: "Delfinen er klog, elsker at lege og snakker med klik og fløjt.",
    seal: "Sælen er en dygtig svømmer og elsker at sole sig på stenene.",
    shark: "Hajen har mange skarpe tænder og svømmer gennem havet hele tiden.",
    octopus: "Blæksprutten har otte arme og tre hjerter!",
    crab: "Krabben går sidelæns og har to stærke kløer.",
    lobster: "Hummeren bor på havets bund og kan svømme baglæns.",
    shrimp: "Rejen er lille, gennemsigtig og svømmer hurtigt i vandet.",
    jellyfish: "Vandmanden har ingen hjerne og flyder stille med bølgerne.",
    blowfish: "Kuglefisken kan puste sig op som en rund bold med pigge!",
    butterfly: "Sommerfuglen var først en lille larve, før den fik sine flotte vinger!",
    ladybug: "Mariehønen har små prikker og elsker at spise bladlus i haven.",
    snail: "Sneglen tager sit fine sneglehus med overalt, hvor den kravler.",
    caterpillar: "Larven spiser masser af blade, så den kan blive til en sommerfugl.",
    ant: "Myren er bitte lille, men den kan bære ting, der er meget tungere end den selv!",
    beetle: "Billen har en hård, skinnende skal, der beskytter dens vinger.",
    spider: "Edderkoppen kan spinde et smukt spind af stærk silke.",
    worm: "Ormen graver tunneller i jorden og gør jorden god for planterne.",
    grasshopper: "Græshoppen kan hoppe rigtig langt med sine lange bagben!",
    scorpion: "Skorpionen har to kløer og en krøllet hale med en brod.",
    fly: "Fluen kan gå på hovedet oppe i loftet uden at falde ned!",
    mosquito: "Myggen summer med sine små vinger og kan næsten ikke veje noget."
  };
  const NEUTER = ["sheep", "bee", "rhino", "deer", "boar", "donkey", "sloth", "squirrel", "hedgehog", "skunk", "lizard"];
  // How an animal hides on the card, and which props fit each side
  const HIDE_SIDES = { "v-top": ["bush", "bush", "box", "cloud"], "v-bottom": ["box", "cloud"], "v-left": ["tree", "bush"], "v-right": ["tree", "bush"] };
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // Hiding props are drawn as SVG in the prop's box (in % of the card: 108×62 / 108×50 / 62×108).
  // "d" is distance from the open edge (the side where the animal peeks out), "x" is along the edge.
  const BOX = { "v-top": [108, 62], "v-bottom": [108, 50], "v-left": [62, 108], "v-right": [62, 108] };
  function drawHide(hide, side) {
    const [W, H] = BOX[side];
    const P = (x, d) => side === "v-top" ? [x, d] : side === "v-bottom" ? [x, H - d] : side === "v-left" ? [d, x] : [W - d, x];
    const C = (x, d, r, f) => { const [cx, cy] = P(x, d); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"/>`; };
    const R = (d0, f) => { // fills everything from distance d0 inward
      const [x0, y0] = P(-10, d0), [x1, y1] = P(118, 140);
      return `<rect x="${Math.min(x0, x1)}" y="${Math.min(y0, y1)}" width="${Math.abs(x1 - x0)}" height="${Math.abs(y1 - y0)}" fill="${f}"/>`;
    };
    let g = "";
    if (hide === "bush") {
      const top = [[2, 22, 15], [20, 14, 17], [40, 9, 18], [60, 11, 18], [80, 9, 17], [98, 15, 16], [112, 22, 14]];
      g = R(20, "#3f8a3b") + top.map(([x, d, r]) => C(x, d + 2, r, "#3f8a3b")).join("")
        + top.map(([x, d, r]) => C(x, d, r - 2, "#5fae50")).join("")
        + top.map(([x, d, r]) => C(x - r * .3, d - r * .3, r * .45, "#8fd07a")).join("")
        + [[16, 36, 11], [46, 34, 12], [76, 36, 11], [100, 40, 10], [30, 50, 9], [62, 50, 10], [90, 54, 9]].map(([x, d, r]) => C(x, d, r, "#529f47")).join("")
        + [[28, 26], [70, 24], [52, 42], [92, 30]].map(([x, d]) => C(x, d, 2.6, "#e9506b")).join("");
    } else if (hide === "cloud") {
      const top = [[4, 24, 16], [22, 16, 18], [44, 10, 21], [68, 12, 20], [90, 17, 18], [108, 24, 16]];
      g = R(20, "#b9d2ea") + top.map(([x, d, r]) => C(x, d, r + 1.6, "#b9d2ea")).join("")
        + R(22, "#fff") + top.map(([x, d, r]) => C(x, d, r, "#fff")).join("");
    } else if (hide === "box") {
      // Cardboard box: the open edge has flaps, and a tape strip runs down the middle
      const [bx0, by0] = P(4, 8), [bx1, by1] = P(104, 140);
      const box = `<rect x="${Math.min(bx0, bx1)}" y="${Math.min(by0, by1)}" width="${Math.abs(bx1 - bx0)}" height="${Math.abs(by1 - by0)}" rx="3" fill="#d39a5e"/>`;
      const poly = (pts, f) => `<polygon points="${pts.map(([x, d]) => P(x, d).join(",")).join(" ")}" fill="${f}"/>`;
      g = (side === "v-top" ? poly([[6, 8], [0, 1], [40, 3], [52, 8]], "#e2b07a") + poly([[56, 8], [68, 2], [108, 1], [102, 8]], "#e2b07a") : "")
        + box + poly([[4, 8], [104, 8], [104, 15], [4, 15]], "#b97f45")
        + poly([[47, 15], [61, 15], [61, 140], [47, 140]], "#ecc998")
        + poly([[14, 26], [36, 26], [36, 30], [14, 30]], "#b97f45") + poly([[72, 26], [94, 26], [94, 30], [72, 30]], "#b97f45");
    } else { // tree: trunk with bark, a knothole, and a leafy canopy at the top
      const bark = [16, 26, 38, 50].map(x => { const [a] = P(0, 4 + x * .9); return `<path d="M${a} 18 q3 20 0 40 t0 50" stroke="#7a4c24" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; }).join("");
      const [kx] = P(0, 30), [sx0] = P(0, 6), [sx1] = P(0, 62);
      const canopy = [[4, 16, 13], [22, 6, 15], [42, 2, 15], [60, 6, 14], [14, 28, 11], [36, 22, 13], [56, 24, 12]];
      g = `<rect x="${Math.min(sx0, sx1)}" y="-10" width="${Math.abs(sx1 - sx0)}" height="130" fill="#9b6334"/>`
        + `<rect x="${side === "v-left" ? 50 : 0}" y="-10" width="12" height="130" fill="#87532a"/>` + bark
        + `<ellipse cx="${kx}" cy="64" rx="7" ry="9" fill="#7a4c24"/><ellipse cx="${kx}" cy="65" rx="4.5" ry="6.5" fill="#4a2c12"/>`
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d); return `<circle cx="${cx}" cy="${y + 2}" r="${r}" fill="#3f8a3b"/>`; }).join("")
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d); return `<circle cx="${cx}" cy="${y}" r="${r - 2}" fill="#5fae50"/>`; }).join("")
        + canopy.map(([d, y, r]) => { const [cx] = P(0, d - r * .3); return `<circle cx="${cx}" cy="${y - r * .3}" r="${r * .42}" fill="#8fd07a"/>`; }).join("");
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`;
  }

  Game.css("css-find-animal", `
    .fa{height:100%;display:flex;flex-direction:column;gap:2vh;box-sizing:border-box;padding-block:2vh 3vh;
      padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
      position:relative;overflow:hidden;
      background:
        radial-gradient(120% 60% at 50% 110%,var(--meadow-deep) 0 45%,transparent 46%),
        radial-gradient(70% 34% at 8% 84%,#cdebb4 0 60%,transparent 61%),radial-gradient(70% 30% at 95% 86%,#cdebb4 0 60%,transparent 61%),
        linear-gradient(#a9dcf7,#d4eefb 30%,var(--meadow) 52%)}
    /* Drifting clouds in two layers (far and near) */
    .fa-cloud{position:absolute;height:clamp(24px,4.6vh,44px);border-radius:99px;background:#fff;opacity:.88;pointer-events:none;z-index:0;
      filter:drop-shadow(0 4px 6px rgba(31,58,95,.08));animation:fa-drift linear infinite}
    .fa-cloud::before,.fa-cloud::after{content:"";position:absolute;background:#fff;border-radius:50%}
    .fa-cloud::before{width:46%;aspect-ratio:1;left:14%;bottom:30%}
    .fa-cloud::after{width:34%;aspect-ratio:1;right:16%;bottom:36%}
    .fa-cloud.far{opacity:.62;transform:scale(.82)}
    @keyframes fa-drift{from{translate:-32vw 0}to{translate:132vw 0}}
    /* Swaying flowers and grass tufts along the meadow */
    .fa-flora{position:absolute;left:0;right:0;bottom:1.1vh;display:flex;justify-content:space-evenly;align-items:flex-end;
      pointer-events:none;z-index:0;padding-inline:4vw}
    .fa-fl{display:inline-block;font-size:clamp(18px,min(4vh,7vw),36px);transform-origin:50% 90%;
      animation:fa-sway 4.4s ease-in-out infinite alternate}
    .fa-fl:nth-child(2n){animation-duration:5.2s;animation-delay:-1.7s}
    .fa-fl:nth-child(3n){animation-duration:3.8s;animation-delay:-2.9s}
    .fa-tuft{width:clamp(18px,3.2vh,32px);height:clamp(12px,2.2vh,22px);transform-origin:50% 100%;
      animation:fa-sway 4s ease-in-out infinite alternate}
    @keyframes fa-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
    .fa-top{display:flex;align-items:center;justify-content:center;gap:12px;min-height:clamp(56px,9vh,84px);position:relative;z-index:1}
    .fa-stars{display:flex;gap:6px;font-size:clamp(22px,min(4.5vh,6vw),44px)}
    .fa-stars span{opacity:.75;filter:grayscale(1) brightness(1.9) drop-shadow(0 2px 0 rgba(31,58,95,.25));transition:transform .3s,opacity .3s,filter .3s}
    .fa-stars span.on{opacity:1;filter:drop-shadow(0 2px 0 rgba(150,100,0,.35));transform:scale(1.15)}
    .fa-speak{position:absolute;top:calc(2vh + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));z-index:2;
      width:clamp(56px,9vh,84px);aspect-ratio:1;border-radius:50%;padding:0;line-height:1;display:flex;align-items:center;justify-content:center;font-family:var(--emoji);background:var(--sun);box-shadow:0 6px 0 #d9a21a,0 10px 16px rgba(31,58,95,.14);font-size:clamp(26px,4.5vh,40px)}
    .fa-speak:active{transform:translateY(4px);box-shadow:0 2px 0 #d9a21a}
    .fa-prompt{text-align:center;font-weight:800;font-size:clamp(34px,min(7vh,13vw),72px);line-height:1.05;text-wrap:balance;min-height:1.1em;position:relative;z-index:1}
    .fa-grid{position:relative;z-index:1;flex:1;min-height:0;display:grid;gap:clamp(12px,2.5vh,28px);align-content:center;justify-content:center}
    .fa-card{background:var(--card);border-radius:28px;box-shadow:0 8px 0 var(--shadow);display:grid;place-items:center;
      font-size:clamp(70px,16vh,170px);line-height:1.3;aspect-ratio:1;width:100%;max-width:100%;transition:transform .15s,opacity .3s;
      overflow:visible;padding:0;animation:fa-bob 2.4s ease-in-out infinite alternate}
    .fa-card:nth-child(2n){animation-delay:-1.2s}.fa-card:nth-child(3n){animation-delay:-.6s}
    .fa-card:nth-child(4n+1){background:#fff8e6}.fa-card:nth-child(4n+2){background:#eefaff}.fa-card:nth-child(4n+3){background:#fff0f6}.fa-card:nth-child(4n){background:#f1ffe9}
    @keyframes fa-bob{to{transform:translateY(-6px)}}
    .fa-card:active{transform:scale(.95)}
    .fa-card.wrong{animation:fa-shake .45s}
    .fa-card.right{animation:fa-hop .7s;background:#fff3c4!important;box-shadow:0 8px 0 #e3b630}
    .fa-card.dim{opacity:.35}
    @keyframes fa-shake{20%,60%{transform:translateX(-12px) rotate(-4deg)}40%,80%{transform:translateX(12px) rotate(4deg)}}
    @keyframes fa-hop{30%{transform:translateY(-30px) scale(1.12)}60%{transform:translateY(0) scale(.96)}}
    .fa-party{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:clamp(8px,2vh,18px);padding:calc(clamp(56px,8vh,76px) + env(safe-area-inset-top,0px)) max(18px,env(safe-area-inset-right,0px)) calc(clamp(16px,3vh,28px) + env(safe-area-inset-bottom,0px)) max(18px,env(safe-area-inset-left,0px));
      box-sizing:border-box;text-align:center;overflow:hidden;
      background:
        radial-gradient(120% 55% at 50% 108%,var(--meadow-deep) 0 46%,transparent 47%),
        linear-gradient(#8ed6fb,#d4eefb 42%,var(--meadow) 78%);
      animation:fa-popin .35s ease-out}
    .fa-party.out{opacity:0;transition:opacity .25s ease-in}
    @keyframes fa-popin{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}}
    .fa-p-stars{display:flex;gap:8px;font-size:clamp(26px,min(5vh,8vw),46px);position:relative;z-index:1}
    .fa-p-stars span{display:inline-block;filter:drop-shadow(0 3px 0 rgba(150,100,0,.35));animation:fa-starwave .6s ease-out backwards}
    .fa-p-stars span:nth-child(2){animation-delay:.07s}.fa-p-stars span:nth-child(3){animation-delay:.14s}
    .fa-p-stars span:nth-child(4){animation-delay:.21s}.fa-p-stars span:nth-child(5){animation-delay:.28s}
    @keyframes fa-starwave{0%{transform:scale(0) rotate(-25deg)}65%{transform:scale(1.25) rotate(6deg)}100%{transform:scale(1)}}
    .fa-p-title{margin:0;font-weight:800;font-size:clamp(30px,min(6vh,10vw),56px);line-height:1.05;color:var(--ink);position:relative;z-index:1}
    .fa-hero{position:relative;z-index:1;box-sizing:border-box;width:clamp(150px,min(34vh,52vw),280px);height:clamp(150px,min(34vh,52vw),280px);padding:clamp(16px,3vmin,28px);
      border-radius:36px;background:var(--card);box-shadow:0 10px 0 #e3b630,0 16px 28px rgba(31,58,95,.16);
      display:grid;place-items:center;animation:fa-dance 1.1s ease-in-out infinite alternate}
    .fa-hero img{width:100%;height:100%;object-fit:contain;pointer-events:none}
    .fa-hero.hop{animation:fa-hop .55s}
    .fa-hero:active{transform:scale(.95)}
    @keyframes fa-dance{from{transform:rotate(-3deg) translateY(0)}to{transform:rotate(3deg) translateY(-8px)}}
    .fa-fact{margin:0;max-width:min(540px,92vw);padding:clamp(10px,1.6vh,14px) clamp(16px,3vw,24px);border-radius:20px;
      background:rgba(255,253,247,.9);box-shadow:0 4px 0 rgba(31,58,95,.1);font-weight:600;
      font-size:clamp(17px,min(2.8vh,4.5vw),24px);line-height:1.3;color:var(--ink);position:relative;z-index:1}
    .fa-row{display:flex;gap:clamp(10px,2.4vw,18px);justify-content:center;flex-wrap:wrap;position:relative;z-index:1}
    .fa-mini{box-sizing:border-box;flex-shrink:0;width:clamp(60px,min(11vh,17vw),88px);height:clamp(60px,min(11vh,17vw),88px);padding:clamp(8px,1.4vmin,12px);border-radius:22px;
      background:var(--card);box-shadow:0 5px 0 var(--shadow);display:grid;place-items:center;transition:transform .12s}
    .fa-mini img{width:100%;height:100%;object-fit:contain;pointer-events:none}
    .fa-mini.hop{animation:fa-hop .5s}
    .fa-mini:active{transform:scale(.93)}
    .fa-next{position:relative;z-index:1;margin-top:clamp(2px,1vh,8px);min-width:clamp(120px,26vw,170px);height:clamp(60px,9vh,76px);
      padding-inline:28px;border-radius:999px;background:#4ec25b;color:#fff;font-weight:800;font-size:clamp(26px,4.5vh,36px);
      box-shadow:0 7px 0 #31943d,0 12px 18px rgba(31,58,95,.16);display:flex;align-items:center;justify-content:center}
    .fa-next:active{transform:translateY(4px);box-shadow:0 3px 0 #31943d}
    /* Animal vector sprite (Noto Emoji SVG in images/find-animal/, falls back to emoji if missing) */
    .fa-a{display:grid;place-items:center;width:72%;height:72%;line-height:1;transition:clip-path .45s ease-out}
    .fa-img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-select:none;user-select:none}
    /* Hidden animals: only half of the animal is visible, the rest is covered by a prop that moves away on the right answer */
    .fa-card.hidden{position:relative;overflow:hidden}
    .fa-hide{position:absolute;transition:transform .5s ease-in,opacity .25s ease-in .25s;filter:drop-shadow(0 6px 8px rgba(31,58,95,.2))}
    /* Living props: bush and tree rustle gently, cloud floats lightly */
    .fa-hide.bush,.fa-hide.tree{animation:fa-rustle 4.2s ease-in-out infinite alternate;transform-origin:50% 90%}
    .fa-hide.cloud{animation:fa-float 3.6s ease-in-out infinite alternate}
    @keyframes fa-rustle{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
    @keyframes fa-float{from{transform:translateY(-2px)}to{transform:translateY(2px)}}
    .v-top .fa-a{clip-path:inset(0 0 50% 0)}
    .v-top .fa-hide{top:44%;left:-4%;right:-4%;bottom:-6%}
    .v-bottom .fa-a{clip-path:inset(50% 0 0 0)}
    .v-bottom .fa-hide{top:-6%;bottom:44%;left:-4%;right:-4%}
    .v-left .fa-a{clip-path:inset(0 50% 0 0)}
    .v-left .fa-hide{top:-4%;bottom:-4%;left:44%;right:-6%}
    .v-right .fa-a{clip-path:inset(0 0 0 50%)}
    .v-right .fa-hide{top:-4%;bottom:-4%;left:-6%;right:44%}
    .fa-hide svg{display:block;width:100%;height:100%;overflow:visible}
    .fa-card.reveal .fa-a{clip-path:inset(0 0 0 0)}
    .fa-card.reveal .fa-hide{transform:translateY(90%) rotate(-12deg) scale(.7);opacity:0;animation:none}
    @media (prefers-reduced-motion:reduce){.fa-card,.fa-card.right,.fa-card.wrong,.fa-cloud,.fa-fl,.fa-tuft,.fa-hide.bush,.fa-hide.tree,.fa-hide.cloud,.fa-party,.fa-p-stars span,.fa-hero,.fa-hero.hop,.fa-mini.hop{animation:none}.fa-a,.fa-hide,.fa-party.out{transition:none}}
  `);

  let root, score, target, busy, last, alive, timers, rounds, warned, hideTest, queued, streak;
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const q = sel => root.querySelector(sel);
  // Don't interrupt while "Ja! ..." is speaking: a new say would cancel the callback and the next round wouldn't start
  const ask = () => target && !busy && Game.say(`Find ${target.def}!`, null, RECORDED.has(target.id) ? `find-${target.id}` : null);

  function drawStars() {
    const on = score % 5 === 0 && score > 0 && busy ? 5 : score % 5;
    q(".fa-stars").innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < on ? "on" : ""}">⭐</span>`).join("");
  }
  const countFor = s => s < 5 ? 2 : s < 10 ? 3 : 4;
  const count = () => countFor(score);
  const hidingFor = (s, r) => s >= 15 && r % 2 === 0;
  const hiding = () => hidingFor(score, rounds);

  function pickRound(s, r) {
    const hideRound = hidingFor(s, r), n = hideRound ? 3 : countFor(s);
    const opts = Game.shuffle(ANIMALS.filter(a => !last.includes(a))).slice(0, n);
    const tgt = opts[Math.random() * n | 0];
    return { hideRound, opts, target: tgt };
  }

  function preloadNext() {
    queued = pickRound(score + 1, rounds + 1);
    queued.opts.forEach(a => { const im = new Image(); im.src = `images/find-animal/${a.id}.svg`; });
  }

  function round() {
    if (!alive) return;
    busy = false; drawStars(); rounds++;
    const hideRound = hiding(), n = hideRound ? 3 : count();
    const qd = queued && queued.hideRound === hideRound && queued.opts.length === n && !last.includes(queued.target)
      ? queued : pickRound(score, rounds);
    queued = null;
    const { opts } = qd;
    target = qd.target; last = [target];
    q(".fa-prompt").textContent = `Find ${target.def}!`;
    const g = q(".fa-grid"); g.innerHTML = "";
    opts.forEach(a => {
      const b = document.createElement("button"); b.className = "fa-card";
      const animalHtml = `<span class="fa-a"><img class="fa-img" src="images/find-animal/${a.id}.svg" alt="" draggable="false"></span>`;
      if (hideRound) {
        const sides = Object.keys(HIDE_SIDES).filter(k => !hideTest || HIDE_SIDES[k].includes(hideTest)), side = sides[Math.random() * sides.length | 0];
        const hide = hideTest || HIDE_SIDES[side][Math.random() * HIDE_SIDES[side].length | 0];
        b.classList.add("hidden", side);
        b.innerHTML = `${animalHtml}<i class="fa-hide ${hide}">${drawHide(hide, side)}</i>`;
      } else b.innerHTML = animalHtml;
      b.querySelector("img").onerror = function () { this.parentNode.textContent = a.emoji; };
      b.setAttribute("aria-label", a.name); b.onclick = () => choose(b, a); g.appendChild(b);
    });
    layout();
    preloadNext();
    if (hideRound && !warned) { warned = true; Game.say(`Nu gemmer dyrene sig! Find ${target.def}!`, null, RECORDED.has(target.id) ? ["find-hiding", `find-${target.id}`] : null); }
    else ask();
  }

  function choose(btn, a) {
    if (busy) return;
    if (a === target) {
      busy = true; score++; streak.push(a); btn.classList.add("right", "reveal");
      [...q(".fa-grid").children].forEach(c => c !== btn && c.classList.add("dim"));
      Game.sfx.right(); Game.burstAt(btn); drawStars();
      // Wait until the voice finishes + a short pause before the next animal
      const yesText = target.id === "bear" || !target.sound
        ? `Ja! Det er ${NEUTER.includes(target.id) ? "et" : "en"} ${target.name}!`
        : `Ja! ${cap(target.def)} siger ${target.sound}!`;
      Game.say(yesText, () => later(() => score % 5 === 0 ? celebrate() : round(), 700), RECORDED.has(target.id) ? Game.yesAnimal(target.id) : null);
    } else {
      btn.classList.remove("wrong"); void btn.offsetWidth; btn.classList.add("wrong"); Game.sfx.wrong();
      const wrongKeys = (a.id === "unicorn" || RECORDED.has(a.id)) && RECORDED.has(target.id) ? [`is-${a.id}`, `find-${target.id}`] : null;
      Game.say(`Det er ${NEUTER.includes(a.id) ? "et" : "en"} ${a.name}. Find ${target.def}!`, null, wrongKeys);
    }
  }

  const imgHtml = a => `<img src="images/find-animal/${a.id}.svg" alt="" draggable="false">`;
  const hop = el => { el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); };
  const factKey = id => FLASH_FACTS.has(id) ? `flash-fact-${id}` : null;

  function celebrate() {
    if (!alive) return;
    const found = streak.slice(-5); streak = [];
    const hero = found[found.length - 1] || ANIMALS[0];
    const others = found.slice(0, -1);
    const pi = Math.random() * PRAISE.length | 0;
    const praise = PRAISE[pi];
    const fact = FACTS[hero.id] || "";
    const p = document.createElement("div"); p.className = "fa-party";
    p.innerHTML = `<div class="fa-cloud far" style="top:12%;width:clamp(80px,14vw,150px);animation-duration:72s;animation-delay:-18s"></div>
      <div class="fa-cloud" style="top:20%;width:clamp(100px,18vw,190px);animation-duration:54s;animation-delay:-35s"></div>
      <div class="fa-p-stars" aria-label="Fem stjerner"><span>⭐</span><span>⭐</span><span>⭐</span><span>⭐</span><span>⭐</span></div>
      <p class="fa-p-title">${praise}</p>
      <button class="fa-hero" aria-label="${hero.name}">${imgHtml(hero)}</button>
      ${fact ? `<p class="fa-fact">${fact}</p>` : ""}
      ${others.length ? `<div class="fa-row">${others.map((a, i) => `<button class="fa-mini" data-i="${i}" aria-label="${a.name}">${imgHtml(a)}</button>`).join("")}</div>` : ""}
      <button class="fa-next" aria-label="Videre">▶</button>`;
    p.querySelectorAll("img").forEach((im, idx) => {
      const a = idx === 0 ? hero : others[idx - 1];
      im.onerror = function () { this.parentNode.textContent = a.emoji; };
    });
    root.appendChild(p);
    Game.sfx.fanfare();
    Game.burstAt(p.querySelector(".fa-hero"), ["⭐", "🎉", "✨", "🌟", "💛"]);

    let over = false, autoTid = 0;
    const arm = ms => { clearTimeout(autoTid); autoTid = setTimeout(() => alive && end(), ms); timers.push(autoTid); };
    const end = () => {
      if (over) return;
      over = true; clearTimeout(autoTid); Game.stopTalking();
      p.classList.add("out");
      later(() => { p.remove(); round(); }, 250);
    };
    const sayFact = () => {
      if (!fact) return;
      Game.say(fact, () => arm(4500), factKey(hero.id));
    };

    const heroBtn = p.querySelector(".fa-hero");
    heroBtn.onclick = () => { hop(heroBtn); Game.sfx.click(); Game.burstAt(heroBtn); arm(9000); sayFact(); };
    p.querySelectorAll(".fa-mini").forEach(b => {
      const a = others[+b.dataset.i];
      b.onclick = () => {
        hop(b); Game.sfx.click(); arm(9000);
        const text = `Det er ${NEUTER.includes(a.id) ? "et" : "en"} ${a.name}!`;
        const keys = RECORDED.has(a.id) ? (a.id === "bear" ? [`is-${a.id}`] : [`is-${a.id}`, `animal-${a.id}`]) : null;
        Game.say(text, null, keys);
      };
    });
    p.querySelector(".fa-next").onclick = () => { Game.sfx.click(); end(); };

    arm(22000); // safety fallback so the celebration always advances
    const openKeys = FLASH_FACTS.has(hero.id) ? [`praise-${pi}`, `flash-fact-${hero.id}`] : null;
    Game.say(fact ? `${praise} ${fact}` : praise, () => arm(4500), openKeys);
  }

  function layout() {
    if (!alive) return;
    const g = q(".fa-grid"), n = g.children.length; if (!n) return;
    // Choose the column count that yields the largest cards in the space the grid actually has
    g.style.gridTemplateColumns = ""; const gap = parseFloat(getComputedStyle(g).rowGap) || 16;
    const W = Math.min(g.clientWidth, innerWidth - 40), H = Math.min(g.clientHeight - innerHeight * .06, innerHeight * .6); // room for shadow and flowers
    let cols = 1, size = 0, best = 0;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), s = Math.min((W - (c - 1) * gap) / c, (H - (r - 1) * gap) / r);
      const v = r * c > n ? s * .85 : s; // a hole in the grid looks lopsided, so only if cards get much larger
      if (v > best) { best = v; size = s; cols = c; }
    }
    g.style.gridTemplateColumns = `repeat(${cols},${Math.floor(size)}px)`;
    [...g.children].forEach(b => b.style.fontSize = Math.floor(size * .56) + "px"); // animal fills the card without clipping
  }

  Game.register({
    id: "find-animal", name: "Find dyret", icon: "🐄", color: "var(--meadow-deep)",
    start(r) {
      Game.preload(["find-hiding", ...PRAISE.map((_, i) => `praise-${i}`), ...ANIMALS.filter(a => RECORDED.has(a.id)).flatMap(a => ["find-", "is-"].map(p => p + a.id).concat(Game.yesAnimal(a.id)))]);
      ANIMALS.filter(a => RECORDED.has(a.id)).forEach(a => { const im = new Image(); im.src = `images/find-animal/${a.id}.svg`; });
      root = r; score = 0; target = null; busy = false; last = []; alive = true; timers = []; rounds = 0; warned = false; hideTest = ""; queued = null; streak = [];
      // Deep links for testing (index.html?game=find-animal&deep=...): "three" / "four" = 3 or 4 animals,
      // "hide" = animals hiding, "hide-bush" / "hide-box" / "hide-cloud" / "hide-tree" = only that prop, "party" = celebration screen
      const deep = Game.deep || "";
      if (deep === "three") score = 5;
      if (deep === "four") score = 10;
      if (deep.startsWith("hide")) { score = 15; rounds = 1; hideTest = ["bush", "box", "cloud", "tree"].find(k => deep === "hide-" + k) || ""; }
      if (deep === "party") score = 5;
      const tuft = `<svg class="fa-tuft" viewBox="0 0 36 22" aria-hidden="true"><path d="M6 21 Q2 10 9 4 Q12 12 16 20 M16 21 Q17 7 22 2 Q22 12 22 21 M23 21 Q28 11 33 6 Q30 14 27 21" fill="none" stroke="#5aa94f" stroke-width="3.2" stroke-linecap="round"/></svg>`;
      root.innerHTML = `<div class="fa">
        <div class="fa-cloud far" style="top:14%;width:clamp(76px,13vw,140px);animation-duration:76s;animation-delay:-22s"></div>
        <div class="fa-cloud" style="top:23%;width:clamp(92px,16vw,175px);animation-duration:56s;animation-delay:-40s"></div>
        <div class="fa-flora" aria-hidden="true">
          ${tuft}<span class="fa-fl">🌼</span>${tuft}<span class="fa-fl">🌷</span><span class="fa-fl">🌼</span>${tuft}<span class="fa-fl">🌸</span><span class="fa-fl">🌼</span>${tuft}
        </div>
        <div class="fa-top"><div class="fa-stars" aria-label="Stjerner"></div></div>
        <button class="fa-speak" aria-label="Sig det igen">🔊</button>
        <div class="fa-prompt"></div>
        <div class="fa-grid"></div></div>`;
      q(".fa-speak").onclick = ask; q(".fa-prompt").onclick = ask;
      addEventListener("resize", layout);
      if (deep === "party") {
        streak = ["cow", "dog", "duck", "elephant", "cat"].map(id => ANIMALS.find(a => a.id === id));
        drawStars(); preloadNext(); celebrate();
      } else round();
    },
    stop() { alive = false; queued = null; timers.forEach(clearTimeout); removeEventListener("resize", layout); }
  });
})();
