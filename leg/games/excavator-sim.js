// Procedural underground world & digging simulation for Gravemaskinen (I Dig It style).
// Exposes window.ExcavatorSim.
(function () {
  "use strict";

  const WORLD_W = 2200;
  const WORLD_H = 3600;     // 0 = surface, 3600 = 150 m deep (24 px = 1 m)
  const PX_PER_METER = 24;
  const CHUNK_SIZE = 256;   // World pixels per chunk
  const CELL = 4;           // Logical grid cell size in world pixels
  const GRID_N = CHUNK_SIZE / CELL; // 64x64 cells per chunk
  const CHUNKS_X = Math.ceil(WORLD_W / CHUNK_SIZE);
  const CHUNKS_Y = Math.ceil(WORLD_H / CHUNK_SIZE);

  // Cell material IDs
  const MAT = {
    EMPTY: 0,
    TOPSOIL: 1,
    CLAY: 2,
    SANDSTONE: 3,
    CRYSTAL_ROCK: 4,
    BASALT: 5,
    BOULDER: 6,
    BEDROCK: 7
  };

  const BIOMES = [
    {
      id: "garden",
      name: "Haven",
      voiceKey: "exc-biome-garden",
      minY: 0, maxY: 600,
      mat: MAT.TOPSOIL,
      hardness: 1.0,
      soilA: "#8b5a34", soilB: "#734625", strata: "#5c361b",
      backA: "#452917", backB: "#382012",
      particleColors: ["#8b5a34", "#a97142", "#684023", "#6cb24e"]
    },
    {
      id: "clay",
      name: "Ler & Rør",
      voiceKey: "exc-biome-clay",
      minY: 600, maxY: 1320,
      mat: MAT.CLAY,
      hardness: 1.55,
      soilA: "#b86b43", soilB: "#9e5432", strata: "#cf8558",
      backA: "#5c3220", backB: "#472517",
      particleColors: ["#b86b43", "#cf8558", "#8d492a", "#d9a066"]
    },
    {
      id: "fossil",
      name: "Fossil-laget",
      voiceKey: "exc-biome-fossil",
      minY: 1320, maxY: 2160,
      mat: MAT.SANDSTONE,
      hardness: 2.25,
      soilA: "#9b8568", soilB: "#826e54", strata: "#b59d7b",
      backA: "#4d4234", backB: "#3d3328",
      particleColors: ["#b59d7b", "#8c775c", "#c8b393", "#6e5d48"]
    },
    {
      id: "crystal",
      name: "Krystal-hulerne",
      voiceKey: "exc-biome-crystal",
      minY: 2160, maxY: 3060,
      mat: MAT.CRYSTAL_ROCK,
      hardness: 2.9,
      soilA: "#4a4e78", soilB: "#3a3d61", strata: "#62689c",
      backA: "#22243b", backB: "#191b2e",
      particleColors: ["#62689c", "#4a4e78", "#7bf1a8", "#64dfdf"]
    },
    {
      id: "chamber",
      name: "Skattekammeret",
      voiceKey: "exc-biome-chamber",
      minY: 3060, maxY: WORLD_H,
      mat: MAT.BASALT,
      hardness: 3.4,
      soilA: "#3d354b", soilB: "#2d2638", strata: "#d4a038",
      backA: "#1d1826", backB: "#15111c",
      particleColors: ["#514663", "#f4c430", "#ff9f1c", "#3d354b"]
    }
  ];

  // Authentic underground treasure catalog (24 unique items in images/excavator/*.webp)
  const TREASURES = {
    // Layer 1: Haven
    carrot:      { type: "carrot",      name: "Gulerod",         voiceKey: "exc-found-carrot",      r: 20, value: 1, glow: "#fb923c" },
    acorn:       { type: "acorn",       name: "Guld-agern",      voiceKey: "exc-found-acorn",       r: 19, value: 1, glow: "#f59e0b" },
    marble:      { type: "marble",      name: "Glaskugle",       voiceKey: "exc-found-marble",      r: 18, value: 1, glow: "#60a5fa" },
    horseshoe:   { type: "horseshoe",   name: "Hestesko",        voiceKey: "exc-found-horseshoe",   r: 20, value: 1, glow: "#cbd5e1" },
    truffle:     { type: "truffle",     name: "Trøffel",         voiceKey: "exc-found-truffle",     r: 19, value: 1, glow: "#d6b896" },
    coin:        { type: "coin",        name: "Guldmønt",        voiceKey: "exc-found-coin",        r: 18, value: 1, glow: "#ffe066" },
    // Layer 2: Ler & Rør
    pot:         { type: "pot",         name: "Lerkrukke",       voiceKey: "exc-found-pot",         r: 21, value: 1, glow: "#f4a261" },
    key:         { type: "key",         name: "Gammel nøgle",    voiceKey: "exc-found-key",         r: 20, value: 1, glow: "#fde047" },
    pocketwatch: { type: "pocketwatch", name: "Lommeur",         voiceKey: "exc-found-pocketwatch", r: 21, value: 2, glow: "#fcd34d" },
    ring:        { type: "ring",        name: "Guldring",        voiceKey: "exc-found-ring",        r: 19, value: 2, glow: "#fb7185" },
    // Layer 3: Fossil-laget
    amber:       { type: "amber",       name: "Rav",             voiceKey: "exc-found-amber",       r: 19, value: 2, glow: "#ffb703" },
    dinotooth:   { type: "dinotooth",   name: "Dinotand",        voiceKey: "exc-found-dinotooth",   r: 21, value: 2, glow: "#fde68a" },
    trilobite:   { type: "trilobite",   name: "Trilobit",        voiceKey: "exc-found-trilobite",   r: 22, value: 2, glow: "#d6ccc2" },
    ammonite:    { type: "ammonite",    name: "Fossil",          voiceKey: "exc-found-ammonite",    r: 22, value: 2, glow: "#e9c46a" },
    egg:         { type: "egg",         name: "Dino-æg",         voiceKey: "exc-found-egg",         r: 22, value: 2, glow: "#a7f3d0" },
    skull:       { type: "skull",       name: "Dinokranium",     voiceKey: "exc-found-skull",       r: 24, value: 3, glow: "#fde68a" },
    // Layer 4: Krystal-hulerne
    geode:       { type: "geode",       name: "Krystalsten",     voiceKey: "exc-found-geode",       r: 22, value: 2, glow: "#c084fc" },
    emerald:     { type: "emerald",     name: "Smaragd",         voiceKey: "exc-found-emerald",     r: 21, value: 3, glow: "#34d399" },
    ruby:        { type: "ruby",        name: "Rubin",           voiceKey: "exc-found-ruby",        r: 21, value: 3, glow: "#f43f5e" },
    diamond:     { type: "diamond",     name: "Diamant",         voiceKey: "exc-found-diamond",     r: 22, value: 3, glow: "#67e8f9" },
    // Layer 5: Skattekammeret
    goldnugget:  { type: "goldnugget",  name: "Guldklump",       voiceKey: "exc-found-goldnugget",  r: 22, value: 3, glow: "#facc15" },
    chalice:     { type: "chalice",     name: "Guldbæger",       voiceKey: "exc-found-chalice",     r: 23, value: 3, glow: "#fbbf24" },
    crown:       { type: "crown",       name: "Kongekrone",      voiceKey: "exc-found-crown",       r: 25, value: 4, glow: "#ffd43b" },
    chest:       { type: "chest",       name: "Skattekiste",     voiceKey: "exc-found-chest",       r: 25, value: 3, glow: "#ffd43b" }
  };

  // 5 Upgrade levels — 1 per biome layer (paced ~1 trip -> 2 trips -> 3 trips -> 4 trips!)
  const UPGRADES = [
    { level: 1, need: 0,  name: "Start-bor",   drillPower: 1.25, digSpeed: 122, airSpeed: 215, lightR: 255, cargoCap: 5,  canSmashBoulder: false },
    { level: 2, need: 5,  name: "Ler-bor",     drillPower: 1.75, digSpeed: 148, airSpeed: 235, lightR: 300, cargoCap: 7,  canSmashBoulder: false },
    { level: 3, need: 18, name: "Turbo-bor",   drillPower: 2.45, digSpeed: 176, airSpeed: 255, lightR: 350, cargoCap: 9,  canSmashBoulder: false },
    { level: 4, need: 42, name: "Diamant-bor", drillPower: 3.35, digSpeed: 208, airSpeed: 280, lightR: 410, cargoCap: 11, canSmashBoulder: true  },
    { level: 5, need: 76, name: "Guld-graver", drillPower: 4.5,  digSpeed: 245, airSpeed: 310, lightR: 480, cargoCap: 12, canSmashBoulder: true  }
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // Mulberry32 deterministic PRNG
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoise2D(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }

  function getBiomeIndexAtY(y) {
    for (let i = 0; i < BIOMES.length; i++) {
      if (y < BIOMES[i].maxY) return i;
    }
    return BIOMES.length - 1;
  }

  function getBiomeAtY(y) {
    return BIOMES[getBiomeIndexAtY(y)];
  }

  function createSim(callbacks) {
    const cb = callbacks || {};
    let seed = ((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0) || 1337;
    let rng = makeRng(seed);

    // Sparse chunk map: key = cy * CHUNKS_X + cx
    const chunks = new Map();

    // World procedural entities
    let caverns = [];     // { id, x, y, rx, ry, kind: "mole"|"crystal"|"chamber"|"water"|"vault"|"subway"|"mushroom", discovered, color, pingTimer }
    let boulders = [];    // { id, x, y, r, hp, maxHp, broken, verts, shade }
    let items = [];       // { id, type, name, voiceKey, r, value, glow, x, y, collected, mega, pingTimer }
    let critters = [];    // { id, kind: "worm"|"mole"|"firefly"|"geyser"|"fish"|"train"|"mushroom", ... }
    let crystals = [];    // { x, y, ang, size, color, chimed }
    let pipes = [];       // { x, y, len, vert } decorative pipes in clay biome
    let particles = [];   // { x, y, vx, vy, r, color, life, maxLife, kind }
    let flyingItems = []; // { type, x, y, sx, sy, tx, ty, t, dur, value }
    let collectPops = []; // { type, x, y, glow, mega, r, age, dur } visual pop so you ALWAYS see what you found!
    let sonarWaves = [];  // { x, y, r, maxR, age, dur }

    // Surface basecamp landmarks
    const SURFACE_TRUCK_X = WORLD_W * 0.5 + 165;
    const SURFACE_SHED_X = WORLD_W * 0.5 - 175;
    const SURFACE_BADGER_X = WORLD_W * 0.5 - 92;
    const SURFACE_MUSEUM_X = WORLD_W * 0.5 - 322;
    const SURFACE_SHAFT_X = WORLD_W * 0.5;

    // 3 Heartwarming Quests!
    const quests = {
      mole:   { state: "idle", momX: 0, momY: 0, dadX: 0, dadY: 0 }, // idle -> carrying -> done
      fish:   { state: "idle", poolId: 0, poolX: 0, poolY: 0, ringId: 0 }, // idle -> seeking -> returning -> done
      badger: { state: "idle", hasFossil: false } // idle -> seeking -> done
    };
    const FOSSIL_TYPES = new Set(["dinotooth", "trilobite", "ammonite", "egg", "skull"]);

    // Digger state
    const digger = {
      x: SURFACE_SHAFT_X,
      y: -18,
      vx: 0,
      vy: 0,
      angle: Math.PI * 0.5, // Facing down ready to dig!
      drillSpin: 0,
      treadPhase: 0,
      digging: false,
      hittingRock: false,
      hardnessUnder: 0,
      inCavern: false,
      inWater: false,
      winching: false,
      level: 1,
      totalDelivered: 0,
      maxDepthMeters: 0,
      cargo: [],            // array of { type, value, name }
      fullNotified: false,
      unloadTimer: 0,
      celebrateTimer: 0,
      rumbleX: 0,
      rumbleY: 0
    };

    // Dump truck at surface basecamp
    const truck = {
      x: SURFACE_TRUCK_X,
      y: 0,
      bounceY: 0,
      bounceVy: 0,
      pileCount: 0,
      tipping: false,
      tipAngle: 0,
      tipTimer: 0
    };

    // Steering input
    const input = {
      active: false,
      targetX: SURFACE_SHAFT_X,
      targetY: 80,
      keyX: 0,
      keyY: 0
    };

    let worldTime = 0;
    let visitedBiomes = new Set([0]);
    let clankCooldown = 0;
    let particleSoundLevel = 0;
    let crystalChimeCooldown = 0;
    let chamberReached = false;

    function getUpgrade() {
      return UPGRADES[clamp(digger.level - 1, 0, UPGRADES.length - 1)];
    }

    function getNextUpgrade() {
      return digger.level < UPGRADES.length ? UPGRADES[digger.level] : null;
    }

    function chunkKey(cx, cy) {
      return cy * CHUNKS_X + cx;
    }

    function isInsideCavern(wx, wy) {
      for (let i = 0; i < caverns.length; i++) {
        const cv = caverns[i];
        const dx = (wx - cv.x) / cv.rx;
        const dy = (wy - cv.y) / cv.ry;
        if (dx * dx + dy * dy < 1.0) return cv;
      }
      return null;
    }

    function getChunk(cx, cy) {
      if (cx < 0 || cx >= CHUNKS_X || cy < 0 || cy >= CHUNKS_Y) return null;
      const key = chunkKey(cx, cy);
      let ch = chunks.get(key);
      if (ch) return ch;

      // Lazily generate logical grid for this chunk
      const grid = new Uint8Array(GRID_N * GRID_N);
      const baseWx = cx * CHUNK_SIZE;
      const baseWy = cy * CHUNK_SIZE;

      // Pre-filter caverns and boulders intersecting this chunk
      const localCaverns = caverns.filter(cv =>
        cv.x + cv.rx + 12 >= baseWx && cv.x - cv.rx - 12 <= baseWx + CHUNK_SIZE &&
        cv.y + cv.ry + 12 >= baseWy && cv.y - cv.ry - 12 <= baseWy + CHUNK_SIZE
      );
      const localBoulders = boulders.filter(b =>
        !b.broken &&
        b.x + b.r + 6 >= baseWx && b.x - b.r - 6 <= baseWx + CHUNK_SIZE &&
        b.y + b.r + 6 >= baseWy && b.y - b.r - 6 <= baseWy + CHUNK_SIZE
      );

      for (let gy = 0; gy < GRID_N; gy++) {
        const wy = baseWy + gy * CELL + CELL * 0.5;
        const warp = (valueNoise2D(baseWx * 0.008, wy * 0.008, seed) - 0.5) * 48;
        const biome = getBiomeAtY(wy + warp);
        const rowOff = gy * GRID_N;

        for (let gx = 0; gx < GRID_N; gx++) {
          const wx = baseWx + gx * CELL + CELL * 0.5;

          // World borders / bedrock floor
          if (wx < 22 || wx > WORLD_W - 22 || wy > WORLD_H - 36) {
            grid[rowOff + gx] = MAT.BEDROCK;
            continue;
          }

          // Starting entrance shaft right under basecamp so the child sees an inviting dip
          const dxShaft = wx - SURFACE_SHAFT_X;
          if (wy < 42 && dxShaft * dxShaft + (wy * 1.1) * (wy * 1.1) < 38 * 38) {
            grid[rowOff + gx] = MAT.EMPTY;
            continue;
          }

          // Check open caverns
          let carved = false;
          for (let c = 0; c < localCaverns.length; c++) {
            const cv = localCaverns[c];
            const n = (valueNoise2D(wx * 0.025, wy * 0.025, seed + cv.id * 17) - 0.5) * 0.28;
            const dx = (wx - cv.x) / cv.rx;
            const dy = (wy - cv.y) / cv.ry;
            if (dx * dx + dy * dy < 1.0 + n) {
              carved = true;
              break;
            }
          }
          if (carved) {
            grid[rowOff + gx] = MAT.EMPTY;
            continue;
          }

          // Check boulders
          let mat = biome.mat;
          for (let b = 0; b < localBoulders.length; b++) {
            const bl = localBoulders[b];
            const dx = wx - bl.x, dy = wy - bl.y;
            if (dx * dx + dy * dy < bl.r * bl.r) {
              mat = MAT.BOULDER;
              break;
            }
          }

          grid[rowOff + gx] = mat;
        }
      }

      ch = {
        cx, cy,
        wx: baseWx, wy: baseWy,
        grid,
        carves: [],     // Pending smooth carve stamps { x, y, r } for renderer
        canvas: null,   // Owned by renderer
        needsBuild: true
      };
      chunks.set(key, ch);
      return ch;
    }

    function getCellMat(wx, wy) {
      if (wy < 0) return MAT.EMPTY;
      if (wx < 0 || wx >= WORLD_W || wy >= WORLD_H) return MAT.BEDROCK;
      const cx = Math.floor(wx / CHUNK_SIZE);
      const cy = Math.floor(wy / CHUNK_SIZE);
      const ch = getChunk(cx, cy);
      if (!ch) return MAT.BEDROCK;
      const gx = clamp(Math.floor((wx - ch.wx) / CELL), 0, GRID_N - 1);
      const gy = clamp(Math.floor((wy - ch.wy) / CELL), 0, GRID_N - 1);
      return ch.grid[gy * GRID_N + gx];
    }

    // Carve a smooth circle in world space across any overlapping chunks
    function carveCircle(wx, wy, r, drillLevel) {
      if (wy + r < 0) return { carved: 0, hardnessSum: 0, hitRock: false, hitBedrock: false, lockedLevel: 0 };

      const minCx = clamp(Math.floor((wx - r) / CHUNK_SIZE), 0, CHUNKS_X - 1);
      const maxCx = clamp(Math.floor((wx + r) / CHUNK_SIZE), 0, CHUNKS_X - 1);
      const minCy = clamp(Math.floor(Math.max(0, wy - r) / CHUNK_SIZE), 0, CHUNKS_Y - 1);
      const maxCy = clamp(Math.floor((wy + r) / CHUNK_SIZE), 0, CHUNKS_Y - 1);

      const canSmashBoulder = drillLevel >= 4;
      let carved = 0;
      let hardnessSum = 0;
      let hitRock = false;
      let hitBedrock = false;
      let lockedLevel = 0;
      const r2 = r * r;

      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const ch = getChunk(cx, cy);
          if (!ch) continue;

          const lx0 = clamp(Math.floor((wx - r - ch.wx) / CELL), 0, GRID_N - 1);
          const lx1 = clamp(Math.ceil((wx + r - ch.wx) / CELL), 0, GRID_N - 1);
          const ly0 = clamp(Math.floor((wy - r - ch.wy) / CELL), 0, GRID_N - 1);
          const ly1 = clamp(Math.ceil((wy + r - ch.wy) / CELL), 0, GRID_N - 1);

          let chunkCarved = false;
          for (let gy = ly0; gy <= ly1; gy++) {
            const cyw = ch.wy + gy * CELL + CELL * 0.5;
            const dy = cyw - wy;
            const rowOff = gy * GRID_N;
            for (let gx = lx0; gx <= lx1; gx++) {
              const cxw = ch.wx + gx * CELL + CELL * 0.5;
              const dx = cxw - wx;
              if (dx * dx + dy * dy > r2) continue;

              const m = ch.grid[rowOff + gx];
              if (m === MAT.EMPTY) continue;
              if (m === MAT.BEDROCK) {
                hitBedrock = true;
                continue;
              }
              if (m === MAT.CLAY && drillLevel < 2) {
                hitRock = true; lockedLevel = Math.max(lockedLevel, 2); continue;
              }
              if (m === MAT.SANDSTONE && drillLevel < 3) {
                hitRock = true; lockedLevel = Math.max(lockedLevel, 3); continue;
              }
              if (m === MAT.CRYSTAL_ROCK && drillLevel < 4) {
                hitRock = true; lockedLevel = Math.max(lockedLevel, 4); continue;
              }
              if (m === MAT.BASALT && drillLevel < 5) {
                hitRock = true; lockedLevel = Math.max(lockedLevel, 5); continue;
              }
              if (m === MAT.BOULDER && !canSmashBoulder) {
                hitRock = true;
                continue;
              }

              ch.grid[rowOff + gx] = MAT.EMPTY;
              carved++;
              chunkCarved = true;
              hardnessSum += (m === MAT.BOULDER) ? 3.2 : (
                m === MAT.TOPSOIL ? 1.0 :
                m === MAT.CLAY ? 1.55 :
                m === MAT.SANDSTONE ? 2.25 :
                m === MAT.CRYSTAL_ROCK ? 2.9 : 3.4
              );
            }
          }

          if (chunkCarved) {
            ch.carves.push({ x: wx - ch.wx, y: wy - ch.wy, r: r + 1.5 });
          }
        }
      }

      return { carved, hardnessSum, hitRock, hitBedrock, lockedLevel };
    }

    function spawnParticle(x, y, vx, vy, r, color, life, kind) {
      if (particles.length > 260) particles.shift();
      particles.push({ x, y, vx, vy, r, color, life, maxLife: life, kind: kind || "dirt" });
    }

    function makeBoulderVerts(r, localRng) {
      const n = 9;
      const verts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const d = r * (0.82 + localRng() * 0.24);
        verts.push({ a, d });
      }
      return verts;
    }

    // Procedurally generate a fresh underground world!
    function generateWorld(newSeed, keepUpgrades) {
      seed = newSeed || (((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0) || 4242);
      rng = makeRng(seed);
      chunks.clear();
      caverns = [];
      boulders = [];
      items = [];
      critters = [];
      crystals = [];
      pipes = [];
      particles = [];
      flyingItems = [];
      collectPops = [];
      sonarWaves = [];
      visitedBiomes = new Set([0]);
      chamberReached = false;
      quests.mole.state = "idle";
      quests.fish.state = "idle";
      quests.fish.ringId = 0;
      quests.badger.state = "idle";
      quests.badger.hasFossil = false;

      if (!keepUpgrades) {
        digger.level = 1;
        digger.totalDelivered = 0;
        digger.maxDepthMeters = 0;
        truck.pileCount = 0;
      }

      digger.x = SURFACE_SHAFT_X;
      digger.y = -18;
      digger.vx = 0;
      digger.vy = 0;
      digger.angle = Math.PI * 0.5;
      digger.winching = false;
      digger.cargo = [];
      digger.fullNotified = false;
      digger.unloadTimer = 0;

      let nextId = 1;

      // 1. Generate Caverns
      // 1a. Unique Cozy Animal Burrows (fewer duplicates, each friend feels special!)
      // Quest 1a: Mor Muldvarp burrow in Haven (reachable on Lv.1!)
      {
        const mx = clamp(SURFACE_SHAFT_X + (rng() < 0.5 ? -240 : 240) + (rng() - 0.5) * 90, 260, WORLD_W - 260);
        const my = 310 + rng() * 140;
        caverns.push({ id: nextId++, x: mx, y: my, rx: 64, ry: 40, kind: "mom-mole", discovered: false, color: "#f87171" });
        quests.mole.momX = mx; quests.mole.momY = my;
        critters.push({
          id: nextId++, kind: "mom-mole",
          x: mx, y: my + 8, vx: 0, vy: 0,
          phase: 0, awake: false, greeted: false, r: 28, hidden: false
        });
      }
      // Quest 1b: Far Muldvarp burrow in Ler & Rør (reachable on Lv.2!)
      {
        const dx = clamp(SURFACE_SHAFT_X + (quests.mole.momX < SURFACE_SHAFT_X ? 280 : -280) + (rng() - 0.5) * 140, 260, WORLD_W - 260);
        const dy = 860 + rng() * 260;
        caverns.push({ id: nextId++, x: dx, y: dy, rx: 68, ry: 42, kind: "dad-mole", discovered: false, color: "#fbbf24" });
        quests.mole.dadX = dx; quests.mole.dadY = dy;
        critters.push({
          id: nextId++, kind: "dad-mole",
          x: dx, y: dy + 8, vx: 0, vy: 0,
          phase: 1.5, awake: false, greeted: false, r: 28
        });
      }
      // 1 Cozy Field Mouse burrow in Haven
      {
        let cx = 280 + rng() * (WORLD_W - 560);
        const cy = 360 + rng() * 150;
        for (let t = 0; t < 20; t++) {
          if (Math.abs(cx - SURFACE_SHAFT_X) > 150 && !caverns.some(c => Math.hypot(c.x - cx, c.y - cy) < c.rx + 150)) break;
          cx = 280 + rng() * (WORLD_W - 560);
        }
        caverns.push({ id: nextId++, x: cx, y: cy, rx: 56, ry: 36, kind: "mouse", discovered: false, color: "#fde68a" });
        critters.push({
          id: nextId++, kind: "mouse",
          x: cx, y: cy + 8, vx: 0, vy: 0,
          phase: rng() * 6, awake: false, greeted: false, r: 24
        });
      }
      // 1 Cozy Hedgehog burrow in Fossil-laget
      {
        let cx = 280 + rng() * (WORLD_W - 560);
        const cy = 1520 + rng() * 300;
        for (let t = 0; t < 20; t++) {
          if (!caverns.some(c => Math.hypot(c.x - cx, c.y - cy) < c.rx + 150)) break;
          cx = 280 + rng() * (WORLD_W - 560);
        }
        caverns.push({ id: nextId++, x: cx, y: cy, rx: 58, ry: 38, kind: "hedgehog", discovered: false, color: "#d6b896" });
        critters.push({
          id: nextId++, kind: "hedgehog",
          x: cx, y: cy + 8, vx: 0, vy: 0,
          phase: rng() * 6, awake: false, greeted: false, r: 24
        });
      }

      // 1b. Crystal Caverns in Krystal-hulerne (y: 2220..2980)
      const crystalPalette = ["#64dfdf", "#ff70a6", "#7bf1a8", "#b388ff", "#ffd166"];
      for (let i = 0; i < 5; i++) {
        const cx = 260 + rng() * (WORLD_W - 520);
        const cy = 2270 + i * 150 + (rng() - 0.5) * 45;
        const rx = 105 + rng() * 50;
        const ry = 64 + rng() * 26;
        const col = crystalPalette[i % crystalPalette.length];
        const cv = { id: nextId++, x: cx, y: cy, rx, ry, kind: "crystal", discovered: false, color: col };
        caverns.push(cv);

        // Crystal clusters along cavern floor & ceiling
        const numCrystals = 5 + Math.floor(rng() * 4);
        for (let k = 0; k < numCrystals; k++) {
          const ang = (k / numCrystals) * Math.PI * 2 + rng() * 0.4;
          const px = cx + Math.cos(ang) * (rx * 0.88);
          const py = cy + Math.sin(ang) * (ry * 0.86);
          crystals.push({
            x: px, y: py,
            ang: ang + Math.PI,
            size: 14 + rng() * 14,
            color: crystalPalette[(i + k) % crystalPalette.length],
            chimed: false
          });
        }

        // Fireflies drifting in the cavern
        for (let f = 0; f < 5; f++) {
          critters.push({
            id: nextId++, kind: "firefly",
            x: cx + (rng() - 0.5) * rx * 1.1,
            y: cy + (rng() - 0.5) * ry * 1.1,
            homeX: cx, homeY: cy,
            vx: 0, vy: 0, phase: rng() * 6.28,
            color: col, r: 5
          });
        }

        // Occasional bubble geyser on the cavern floor
        if (i % 2 === 0) {
          critters.push({
            id: nextId++, kind: "geyser",
            x: cx + (rng() - 0.5) * rx * 0.5,
            y: cy + ry * 0.72,
            phase: rng() * 6, r: 28, color: "#72efdd"
          });
        }
      }

      // 1c. Underground Water Pockets (first one in Ler & Rør hosts Quest 2: The Fish & the Lost Gold Ring!)
      for (let i = 0; i < 3; i++) {
        let wx, wy, ok = false;
        for (let tries = 0; tries < 25; tries++) {
          wx = 260 + rng() * (WORLD_W - 520);
          wy = (i === 0 ? 920 : 1480 + (i - 1) * 420) + (rng() - 0.5) * 110;
          if (!caverns.some(c => Math.hypot(c.x - wx, c.y - wy) < c.rx + 160)) { ok = true; break; }
        }
        if (!ok) continue;
        const rx = i === 0 ? 102 : (84 + rng() * 28);
        const ry = i === 0 ? 54 : (46 + rng() * 16);
        const cv = { id: nextId++, x: wx, y: wy, rx, ry, kind: "water", discovered: false, color: "#38bdf8", isQuestPool: i === 0 };
        caverns.push(cv);
        if (i === 0) {
          quests.fish.poolId = cv.id;
          quests.fish.poolX = wx;
          quests.fish.poolY = wy;
        }
        // Cute magical pond fish swimming inside!
        critters.push({
          id: nextId++, kind: "fish",
          x: wx, y: wy + 8,
          minX: wx - rx * 0.58, maxX: wx + rx * 0.58,
          vx: (i % 2 === 0 ? 1 : -1) * 30,
          vy: 0, phase: rng() * 6.28,
          isQuestFish: i === 0, r: 22
        });
      }

      // 1d. Secret Room #1: Glowing Musical Mushroom Grotto in Layer 2 (Ler & Rør, y: 900..1180)!
      const mushSide = rng() < 0.5 ? -1 : 1;
      {
        let mx = clamp(WORLD_W * 0.5 + mushSide * (360 + rng() * 260), 260, WORLD_W - 260);
        let my = 920 + rng() * 240;
        for (let tries = 0; tries < 25; tries++) {
          if (!caverns.some(c => Math.hypot(c.x - mx, c.y - my) < c.rx + 185)) break;
          mx = clamp(WORLD_W * 0.5 + mushSide * (280 + rng() * 380), 260, WORLD_W - 260);
          my = 900 + rng() * 270;
        }
        const rx = 108, ry = 58;
        const grotto = { id: nextId++, x: mx, y: my, rx, ry, kind: "mushroom", discovered: false, color: "#f472b6" };
        caverns.push(grotto);
        const mushColors = ["#f472b6", "#a78bfa", "#34d399", "#fbbf24", "#60a5fa"];
        for (let m = 0; m < 5; m++) {
          const ox = -68 + m * 34;
          critters.push({
            id: nextId++, kind: "mushroom",
            x: mx + ox, y: my + ry * 0.62,
            r: 18 + (m % 2) * 5,
            color: mushColors[m],
            noteIdx: m,
            boing: 0,
            boingCd: 0,
            phase: m * 1.1
          });
        }
      }

      // 1e. Secret Room #2: Hidden Underground Mini-Train Tunnel in Layer 3 (Fossil-laget, opposite side!)
      {
        const trainSide = -mushSide;
        const sx = clamp(WORLD_W * 0.5 + trainSide * (280 + rng() * 260), 340, WORLD_W - 340);
        const sy = 1660 + rng() * 260;
        const rx = 215, ry = 44;
        const sub = { id: nextId++, x: sx, y: sy, rx, ry, kind: "subway", discovered: false, color: "#fbbf24" };
        caverns.push(sub);
        critters.push({
          id: nextId++, kind: "train",
          x: sx - 80, y: sy + ry * 0.42,
          minX: sx - rx * 0.72, maxX: sx + rx * 0.72,
          vx: 62, vy: 0, phase: 0, r: 22, color: "#ef4444"
        });
      }

      // 1e-2. Secret Room #3: Ancient Stone Treasure Vault in Layer 4 (Krystal-hulerne, opposite side from train!)
      {
        const vaultSide = mushSide;
        const vx = clamp(WORLD_W * 0.5 + vaultSide * (320 + rng() * 280), 260, WORLD_W - 260);
        const vy = 2440 + rng() * 340;
        const rx = 105, ry = 62;
        const vault = { id: nextId++, x: vx, y: vy, rx, ry, kind: "vault", discovered: false, color: "#ffd43b" };
        caverns.push(vault);
        // Guardian boulders along the vault roof (Lv.4 diamond drill can bust straight through, or dig around!)
        [-55, 0, 55].forEach(ox => {
          const br = 26;
          boulders.push({
            id: nextId++,
            x: vx + ox, y: vy - ry - 18, r: br,
            hp: 1.0, maxHp: 1.0, broken: false,
            verts: makeBoulderVerts(br, rng),
            shade: rng()
          });
        });
      }

      // 1f. Grand Golden Treasure Chamber at the bottom (Skattekammeret)
      const chX = WORLD_W * 0.5 + (rng() - 0.5) * 320;
      const chY = 3350;
      const chamber = { id: nextId++, x: chX, y: chY, rx: 195, ry: 110, kind: "chamber", discovered: false, color: "#ffd43b" };
      caverns.push(chamber);
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        crystals.push({
          x: chX + Math.cos(ang) * 172,
          y: chY + Math.sin(ang) * 95,
          ang: ang + Math.PI,
          size: 18 + rng() * 14,
          color: k % 2 === 0 ? "#ffd43b" : "#64dfdf",
          chimed: false
        });
      }
      for (let f = 0; f < 10; f++) {
        critters.push({
          id: nextId++, kind: "firefly",
          x: chX + (rng() - 0.5) * 260,
          y: chY + (rng() - 0.5) * 130,
          homeX: chX, homeY: chY,
          vx: 0, vy: 0, phase: rng() * 6.28,
          color: "#ffe066", r: 6
        });
      }

      // 2. Decorative buried pipes in Ler & Rør
      for (let i = 0; i < 8; i++) {
        pipes.push({
          x: 160 + rng() * (WORLD_W - 320),
          y: 660 + rng() * 580,
          len: 70 + rng() * 90,
          vert: rng() < 0.35
        });
      }

      // 3. Hard Boulders (from 460px down, avoiding caverns and starting shaft)
      for (let i = 0; i < 56; i++) {
        const bx = 110 + rng() * (WORLD_W - 220);
        const by = 460 + rng() * (WORLD_H - 720);
        const br = 24 + rng() * 20;
        if (Math.abs(bx - SURFACE_SHAFT_X) < 90 && by < 650) continue;
        if (isInsideCavern(bx, by)) continue;
        // Avoid overlapping another boulder
        if (boulders.some(o => Math.hypot(o.x - bx, o.y - by) < o.r + br + 28)) continue;
        boulders.push({
          id: nextId++,
          x: bx, y: by, r: br,
          hp: 1.0, maxHp: 1.0, broken: false,
          verts: makeBoulderVerts(br, rng),
          shade: rng()
        });
      }

      // 4. Friendly Earthworms in Haven (toned down to 4 cute painted worms)
      for (let i = 0; i < 4; i++) {
        const vx = (rng() < 0.5 ? -1 : 1) * 16;
        critters.push({
          id: nextId++, kind: "worm",
          x: 160 + rng() * (WORLD_W - 320),
          y: 120 + rng() * 430,
          vx, vy: 0, facing: vx >= 0 ? 1 : -1,
          phase: rng() * 6.28,
          scared: 0,
          r: 14, color: "#f4978e"
        });
      }

      // 5. Place Buried Treasures across all 5 biomes (spaced out & never overlapping burrows/caverns!)
      function placeItems(pool, count, minY, maxY, nearShaftCount) {
        for (let i = 0; i < count; i++) {
          const def = TREASURES[pool[i % pool.length]];
          let ix, iy, ok = false;
          for (let tries = 0; tries < 35; tries++) {
            if (i < (nearShaftCount || 0)) {
              // One inviting early find below the starting shaft
              ix = SURFACE_SHAFT_X + (rng() - 0.5) * 200;
              iy = minY + 95 + rng() * 140;
            } else {
              ix = 120 + rng() * (WORLD_W - 240);
              iy = minY + 40 + rng() * (maxY - minY - 80);
            }
            if (caverns.some(c => {
              const dx = (ix - c.x) / (c.rx + 36);
              const dy = (iy - c.y) / (c.ry + 36);
              return dx * dx + dy * dy < 1.0;
            })) continue;
            if (boulders.some(b => Math.hypot(b.x - ix, b.y - iy) < b.r + def.r + 18)) continue;
            if (items.some(o => Math.hypot(o.x - ix, o.y - iy) < o.r + def.r + 105)) continue;
            ok = true;
            break;
          }
          if (!ok) continue;
          items.push({
            id: nextId++,
            type: def.type, name: def.name, voiceKey: def.voiceKey,
            r: def.r, value: def.value, glow: def.glow,
            x: ix, y: iy, collected: false, mega: false,
            bobPhase: rng() * 6.28
          });
        }
      }

      placeItems(["carrot", "acorn", "marble", "horseshoe", "truffle", "coin"], 10, 85, 565, 1);
      placeItems(["pot", "key", "pocketwatch", "ring", "coin"], 13, 635, 1285, 0);
      placeItems(["dinotooth", "trilobite", "ammonite", "egg", "skull", "amber"], 14, 1355, 2125, 0);
      placeItems(["geode", "emerald", "ruby", "diamond", "goldnugget"], 13, 2200, 3025, 0);

      // Put a guaranteed treasure inside each crystal cavern & secret room!
      caverns.forEach(cv => {
        if (cv.kind === "crystal") {
          const pool = [TREASURES.diamond, TREASURES.ruby, TREASURES.emerald, TREASURES.geode];
          const def = pool[(rng() * pool.length) | 0];
          items.push({
            id: nextId++,
            type: def.type, name: def.name, voiceKey: def.voiceKey,
            r: def.r, value: def.value, glow: def.glow,
            x: cv.x, y: cv.y + cv.ry * 0.25,
            collected: false, mega: false, bobPhase: rng() * 6.28
          });
        } else if (cv.kind === "vault") {
          // Vault royal treasure: crown or chalice + 3 gleaming coins!
          const chDef = rng() < 0.5 ? TREASURES.crown : TREASURES.chalice;
          items.push({
            id: nextId++,
            type: chDef.type, name: chDef.name, voiceKey: chDef.voiceKey,
            r: chDef.r, value: chDef.value, glow: chDef.glow,
            x: cv.x, y: cv.y + 18, collected: false, mega: false, bobPhase: 0
          });
          [-54, 0, 54].forEach((ox, idx) => {
            const cDef = idx === 1 ? TREASURES.goldnugget : TREASURES.coin;
            items.push({
              id: nextId++,
              type: cDef.type, name: cDef.name, voiceKey: cDef.voiceKey,
              r: cDef.r, value: cDef.value, glow: cDef.glow,
              x: cv.x + ox, y: cv.y - 12 + (idx === 1 ? -10 : 0),
              collected: false, mega: false, bobPhase: idx
            });
          });
        } else if (cv.kind === "water") {
          const wDef = rng() < 0.5 ? TREASURES.marble : TREASURES.geode;
          items.push({
            id: nextId++,
            type: wDef.type, name: wDef.name, voiceKey: wDef.voiceKey,
            r: wDef.r, value: wDef.value, glow: wDef.glow,
            x: cv.x, y: cv.y + cv.ry * 0.45,
            collected: false, mega: false, bobPhase: rng() * 6
          });
        }
      });

      // Grand Mega-Chest in Skattekammeret + ring of royal treasures!
      items.push({
        id: nextId++,
        type: "chest", name: "Kæmpe skattekiste", voiceKey: "exc-found-chest",
        r: 36, value: 6, glow: "#ffd43b",
        x: chX, y: chY + 18,
        collected: false, mega: true, bobPhase: 0
      });
      const royalRing = [TREASURES.crown, TREASURES.chalice, TREASURES.diamond, TREASURES.goldnugget, TREASURES.ruby, TREASURES.emerald];
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const rDef = royalRing[k];
        items.push({
          id: nextId++,
          type: rDef.type, name: rDef.name, voiceKey: rDef.voiceKey,
          r: rDef.r, value: rDef.value, glow: rDef.glow,
          x: chX + Math.cos(ang) * 98,
          y: chY + Math.sin(ang) * 44,
          collected: false, mega: false, bobPhase: k
        });
      }
    }

    function triggerSonar() {
      if (sonarWaves.length >= 2) return false;
      const upg = getUpgrade();
      sonarWaves.push({
        x: digger.x, y: digger.y,
        r: 16, maxR: upg.lightR * 1.85,
        age: 0, dur: 1.15
      });
      if (cb.onSonarPing) cb.onSonarPing();
      return true;
    }

    function triggerTruckTip() {
      if (truck.tipping) return false;
      truck.tipping = true;
      truck.tipTimer = 1.15;
      truck.bounceVy = 70;
      for (let k = 0; k < 12; k++) {
        spawnParticle(
          truck.x + 15 + (Math.random() - 0.5) * 30, -34,
          35 + Math.random() * 55, -55 - Math.random() * 65,
          3.5 + Math.random() * 2.5, "#ffd166", 0.75, "dirt"
        );
      }
      if (cb.onTruckHonk) cb.onTruckHonk();
      return true;
    }

    function talkToBadger() {
      if (quests.badger.state === "idle") {
        quests.badger.state = "seeking";
        if (cb.onQuestEvent) cb.onQuestEvent("badger-start");
      } else if (quests.badger.state === "seeking") {
        if (cb.onQuestEvent) cb.onQuestEvent("badger-remind");
      } else {
        if (cb.onQuestEvent) cb.onQuestEvent("badger-happy");
      }
    }

    function spawnFishLostRing() {
      if (quests.fish.ringId) return;
      const side = quests.fish.poolX < WORLD_W * 0.5 ? 1 : -1;
      const rx = clamp(quests.fish.poolX + side * (175 + rng() * 75), 140, WORLD_W - 140);
      const ry = clamp(quests.fish.poolY + (rng() - 0.5) * 140, 680, 1250);
      const rDef = TREASURES.ring;
      const rid = 88001;
      quests.fish.ringId = rid;
      items.push({
        id: rid,
        type: rDef.type, name: "Fiskens guldring", voiceKey: rDef.voiceKey,
        r: 22, value: 2, glow: "#ffd43b",
        x: rx, y: ry, collected: false, mega: false, questRing: true,
        bobPhase: 0, pingTimer: 6
      });
    }

    function triggerWinch() {
      if (digger.y <= 8) return false;
      digger.winching = true;
      digger.vx = 0;
      digger.vy = -420;
      if (cb.onWinchStart) cb.onWinchStart();
      return true;
    }

    function checkUpgrade() {
      let next = getNextUpgrade();
      while (next && digger.totalDelivered >= next.need) {
        digger.level = next.level;
        digger.celebrateTimer = 2.6;
        if (cb.onUpgrade) cb.onUpgrade(next);
        next = getNextUpgrade();
      }
    }

    function stepDigger(dt) {
      const upg = getUpgrade();
      if (clankCooldown > 0) clankCooldown -= dt;
      if (crystalChimeCooldown > 0) crystalChimeCooldown -= dt;
      if (digger.celebrateTimer > 0) digger.celebrateTimer = Math.max(0, digger.celebrateTimer - dt);

      // 1. Winch straight back to surface!
      if (digger.winching) {
        const dx = SURFACE_SHAFT_X - digger.x;
        const dy = -18 - digger.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 560;
        digger.vx = (dx / dist) * speed;
        digger.vy = (dy / dist) * speed;
        digger.x += digger.vx * dt;
        digger.y += digger.vy * dt;
        digger.angle = lerp(digger.angle, -Math.PI * 0.5, Math.min(1, dt * 10));
        digger.drillSpin += dt * 10;
        digger.digging = false;
        digger.hittingRock = false;

        // Carve a tidy narrow exit trail if winching through dirt so it looks natural
        if (digger.y > 0) {
          carveCircle(digger.x, digger.y, 24, digger.level);
        }
        if (Math.random() < 0.45) {
          spawnParticle(digger.x + (Math.random() - 0.5) * 16, digger.y + 18, (Math.random() - 0.5) * 30, 50 + Math.random() * 40, 4 + Math.random() * 4, "rgba(255,255,255,0.75)", 0.45, "puff");
        }

        if (digger.y <= -14) {
          digger.y = -18;
          digger.vx = 0;
          digger.vy = 0;
          digger.winching = false;
          digger.angle = 0; // Face right toward truck
        }
        return;
      }

      // 2. Determine desired steering vector
      let steerX = 0, steerY = 0;
      let hasSteer = false;

      if (input.keyX !== 0 || input.keyY !== 0) {
        const len = Math.hypot(input.keyX, input.keyY) || 1;
        steerX = input.keyX / len;
        steerY = input.keyY / len;
        hasSteer = true;
      } else if (input.active) {
        const dx = input.targetX - digger.x;
        const dy = input.targetY - digger.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          steerX = dx / d;
          steerY = dy / d;
          hasSteer = true;
        }
      }

      // Surface driving (above y = 0)
      const onSurface = digger.y <= -6;
      if (onSurface) {
        if (hasSteer) {
          // Allow steering down into the ground anywhere near the meadow, or driving left/right along surface
          if (steerY > 0.32 && digger.x > 80 && digger.x < WORLD_W - 80) {
            // Dive underground!
            const targetAng = Math.atan2(steerY, steerX);
            digger.angle = wrapAngle(digger.angle + wrapAngle(targetAng - digger.angle) * Math.min(1, dt * 11));
            digger.vx = lerp(digger.vx, steerX * upg.airSpeed * 0.85, Math.min(1, dt * 8));
            digger.vy = lerp(digger.vy, steerY * upg.airSpeed * 0.85, Math.min(1, dt * 8));
          } else {
            // Cruise along the sunny surface
            const targetAng = steerX >= 0 ? 0 : Math.PI;
            digger.angle = wrapAngle(digger.angle + wrapAngle(targetAng - digger.angle) * Math.min(1, dt * 12));
            digger.vx = lerp(digger.vx, steerX * upg.airSpeed, Math.min(1, dt * 9));
            digger.vy = lerp(digger.vy, (-18 - digger.y) * 8, Math.min(1, dt * 10));
          }
        } else {
          digger.vx *= Math.max(0, 1 - dt * 9);
          digger.vy = lerp(digger.vy, (-18 - digger.y) * 8, Math.min(1, dt * 10));
        }

        digger.x = clamp(digger.x + digger.vx * dt, 70, WORLD_W - 70);
        digger.y = Math.max(-22, digger.y + digger.vy * dt);
        digger.treadPhase += digger.vx * dt * 0.25;
        digger.drillSpin += dt * (hasSteer ? 11 : 2.5);
        digger.digging = false;
        digger.hittingRock = false;
        digger.rumbleX = 0;
        digger.rumbleY = 0;

        // Professor Grævling appears on the surface once Lv.3 (Fossil-laget) is unlocked!
        if (digger.level >= 3) {
          if (quests.badger.state !== "done" && quests.badger.hasFossil) {
            quests.badger.state = "done";
            digger.totalDelivered += 4;
            truck.pileCount += 2;
            checkUpgrade();
            if (cb.onQuestEvent) cb.onQuestEvent("badger-done");
          }
          if (quests.badger.state === "idle" && Math.abs(digger.x - SURFACE_BADGER_X) < 75) {
            talkToBadger();
          }
        }

        // Unload cargo to surface dump truck!
        if (digger.cargo.length > 0) {
          digger.unloadTimer -= dt;
          if (digger.unloadTimer <= 0) {
            digger.unloadTimer = 0.16;
            const item = digger.cargo.pop();
            flyingItems.push({
              type: item.type,
              value: item.value,
              sx: digger.x, sy: digger.y - 12,
              tx: truck.x + (Math.random() - 0.5) * 28,
              ty: -28,
              x: digger.x, y: digger.y - 12,
              t: 0, dur: 0.45
            });
            if (cb.onUnloadItem) cb.onUnloadItem(item);
          }
        } else {
          digger.fullNotified = false;
        }
        return;
      }

      // 3. Underground movement & drilling!
      if (hasSteer) {
        const targetAng = Math.atan2(steerY, steerX);
        digger.angle = wrapAngle(digger.angle + wrapAngle(targetAng - digger.angle) * Math.min(1, dt * 11));
      }

      const noseX = digger.x + Math.cos(digger.angle) * 22;
      const noseY = digger.y + Math.sin(digger.angle) * 22;

      let speedMult = 1.0;
      let carvedCount = 0;
      let hitRock = false;
      let hitBedrock = false;
      let lockedLevel = 0;

      if (hasSteer) {
        const res = carveCircle(noseX, noseY, 24, digger.level);
        carvedCount = res.carved;
        hitRock = res.hitRock;
        hitBedrock = res.hitBedrock;
        lockedLevel = res.lockedLevel;

        // Also gently clear around the digger body so it never snags on corners
        const bodyRes = carveCircle(digger.x, digger.y, 19, digger.level);
        carvedCount += bodyRes.carved;
        lockedLevel = Math.max(lockedLevel, bodyRes.lockedLevel);

        if (carvedCount > 0) {
          const avgHard = (res.hardnessSum + bodyRes.hardnessSum) / Math.max(1, carvedCount);
          digger.hardnessUnder = avgHard;
          const ratio = clamp(upg.drillPower / Math.max(0.6, avgHard), 0.32, 1.15);
          speedMult = ratio;
        } else {
          digger.hardnessUnder = 0;
        }
      }

      digger.digging = hasSteer && carvedCount > 0;
      digger.hittingRock = hasSteer && (hitRock || hitBedrock);
      particleSoundLevel = lerp(particleSoundLevel, digger.digging ? 1 : (digger.hittingRock ? 0.6 : 0), Math.min(1, dt * 12));

      // Check boulder collisions (either deflect gently on Lv 1-2 or shatter on Lv 3-4!)
      let pushX = 0, pushY = 0;
      for (let i = 0; i < boulders.length; i++) {
        const b = boulders[i];
        if (b.broken) continue;
        const dx = digger.x - b.x;
        const dy = digger.y - b.y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = b.r + 22;
        if (dist < minDist) {
          if (upg.canSmashBoulder && hasSteer) {
            b.hp -= dt * 3.4;
            digger.hittingRock = true;
            if (Math.random() < 0.55) {
              spawnParticle(b.x + (dx / dist) * b.r, b.y + (dy / dist) * b.r, (Math.random() - 0.5) * 140, -40 - Math.random() * 80, 3.5, "#ffd166", 0.35, "spark");
            }
            if (b.hp <= 0) {
              b.broken = true;
              carveCircle(b.x, b.y, b.r + 4, digger.level);
              for (let k = 0; k < 14; k++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 60 + Math.random() * 110;
                spawnParticle(b.x, b.y, Math.cos(a) * sp, Math.sin(a) * sp - 30, 4 + Math.random() * 5, "#8b93a1", 0.65, "dirt");
              }
              // Rare bonus coin from shattered boulders (45% chance)
              if (Math.random() < 0.45) {
                items.push({
                  id: 90000 + b.id,
                  type: "coin", name: "Guldmønt", voiceKey: "exc-found-coin",
                  r: 18, value: 1, glow: "#ffe066",
                  x: b.x, y: b.y, collected: false, mega: false, bobPhase: 0
                });
              }
              if (cb.onBoulderSmash) cb.onBoulderSmash(b);
            } else {
              pushX += (dx / dist) * (minDist - dist) * 6;
              pushY += (dy / dist) * (minDist - dist) * 6;
            }
          } else {
            // Smoothly slide around hard boulder on Lv 1-2!
            pushX += (dx / dist) * (minDist - dist) * 10;
            pushY += (dy / dist) * (minDist - dist) * 10;
            digger.hittingRock = true;
            if (clankCooldown <= 0 && hasSteer) {
              clankCooldown = 0.45;
              if (cb.onRockClank) cb.onRockClank();
            }
            if (hasSteer && Math.random() < 0.45) {
              spawnParticle(noseX, noseY, (Math.random() - 0.5) * 120, -30 - Math.random() * 60, 2.8, "#ffe066", 0.28, "spark");
            }
          }
        }
      }

      if (hasSteer) {
        const baseSpeed = digger.digging ? upg.digSpeed * speedMult : upg.airSpeed;
        const tx = steerX * baseSpeed + pushX;
        const ty = steerY * baseSpeed + pushY;
        digger.vx = lerp(digger.vx, tx, Math.min(1, dt * 9));
        digger.vy = lerp(digger.vy, ty, Math.min(1, dt * 9));
      } else {
        digger.vx = lerp(digger.vx, pushX, Math.min(1, dt * 10));
        digger.vy = lerp(digger.vy, pushY, Math.min(1, dt * 10));
      }

      // Gate each biome layer until the corresponding drill tier is unlocked!
      // Lv.1: Haven (0..600), Lv.2: Ler (..1320), Lv.3: Fossil (..2160), Lv.4: Crystal (..3060), Lv.5: Chamber (..3600)
      const maxAllowedY = digger.level < BIOMES.length
        ? (BIOMES[digger.level].minY - 22)
        : (WORLD_H - 58);

      digger.x = clamp(digger.x + digger.vx * dt, 44, WORLD_W - 44);
      const rawNextY = digger.y + digger.vy * dt;
      if (rawNextY > maxAllowedY && digger.level < BIOMES.length) {
        digger.y = maxAllowedY;
        if (digger.vy > 0) digger.vy = 0;
        digger.hittingRock = true;
        if (hasSteer && Math.random() < 0.45) {
          spawnParticle(noseX, noseY, (Math.random() - 0.5) * 130, -35 - Math.random() * 65, 2.8, "#ffe066", 0.28, "spark");
        }
        if (clankCooldown <= 0 && hasSteer) {
          clankCooldown = 0.75;
          if (cb.onLayerLocked) cb.onLayerLocked(digger.level + 1);
        }
      } else {
        digger.y = clamp(rawNextY, -20, WORLD_H - 58);
      }

      const moveSpeed = Math.hypot(digger.vx, digger.vy);
      digger.treadPhase += moveSpeed * dt * 0.22;
      digger.drillSpin += dt * (digger.digging ? 24 : (hasSteer ? 14 : 3));

      // Subtle digger rumble when chewing earth
      if (digger.digging || digger.hittingRock) {
        const mag = digger.hittingRock ? 2.1 : 1.1;
        digger.rumbleX = (Math.random() - 0.5) * mag;
        digger.rumbleY = (Math.random() - 0.5) * mag;
      } else {
        digger.rumbleX = 0;
        digger.rumbleY = 0;
      }

      // Spawn flying dirt clods & sparks while drilling
      if (digger.digging && Math.random() < 0.72) {
        const biome = getBiomeAtY(noseY);
        const cols = biome.particleColors;
        const count = Math.min(4, Math.ceil(carvedCount / 5));
        for (let k = 0; k < count; k++) {
          const backAng = digger.angle + Math.PI + (Math.random() - 0.5) * 1.4;
          const sp = 45 + Math.random() * 85;
          spawnParticle(
            noseX + (Math.random() - 0.5) * 12,
            noseY + (Math.random() - 0.5) * 12,
            Math.cos(backAng) * sp,
            Math.sin(backAng) * sp - 25,
            3 + Math.random() * 4.5,
            cols[(Math.random() * cols.length) | 0],
            0.42 + Math.random() * 0.25,
            "dirt"
          );
        }
        // Sparks when drilling sandstone or deeper
        if (digger.hardnessUnder >= 2.1 && Math.random() < 0.35) {
          spawnParticle(noseX, noseY, (Math.random() - 0.5) * 130, -30 - Math.random() * 70, 2.5, "#ffe066", 0.25, "spark");
        }
      }

      // Thruster puff when climbing upward in open tunnel
      if (hasSteer && !digger.digging && digger.vy < -60 && Math.random() < 0.4) {
        spawnParticle(
          digger.x - Math.cos(digger.angle) * 20,
          digger.y - Math.sin(digger.angle) * 20,
          (Math.random() - 0.5) * 25, 45 + Math.random() * 35,
          4 + Math.random() * 3, "rgba(255,245,210,0.65)", 0.35, "puff"
        );
      }

      // Lv.5 Golden Master Digger sparkle trail!
      if (digger.level >= 5 && hasSteer && Math.random() < 0.38) {
        spawnParticle(
          digger.x - Math.cos(digger.angle) * 20 + (Math.random() - 0.5) * 14,
          digger.y - Math.sin(digger.angle) * 20 + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24,
          2.6 + Math.random() * 2, "#ffe066", 0.45, "spark"
        );
      }

      // Track max depth & biome discovery announcements
      const depthM = Math.max(0, Math.floor(digger.y / PX_PER_METER));
      if (depthM > digger.maxDepthMeters) digger.maxDepthMeters = depthM;

      const bIdx = getBiomeIndexAtY(digger.y);
      if (!visitedBiomes.has(bIdx)) {
        visitedBiomes.add(bIdx);
        if (cb.onBiomeEnter) cb.onBiomeEnter(BIOMES[bIdx]);
      }

      // Check cavern discovery & water pocket physics!
      const cv = isInsideCavern(digger.x, digger.y);
      const wasInWater = digger.inWater;
      digger.inCavern = !!cv;
      digger.inWater = !!(cv && cv.kind === "water");

      if (digger.inWater) {
        // Playful splash on entry!
        if (!wasInWater) {
          for (let k = 0; k < 14; k++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 55 + Math.random() * 95;
            spawnParticle(digger.x, digger.y, Math.cos(a) * sp, Math.sin(a) * sp - 35, 3.5 + Math.random() * 3, "#7dd3fc", 0.55, "dirt");
          }
          if (cb.onWaterSplash) cb.onWaterSplash(cv);
        }
        // Quest 2: Fish & Lost Gold Ring!
        if (cv.isQuestPool) {
          if (quests.fish.state === "idle") {
            quests.fish.state = "seeking";
            spawnFishLostRing();
            if (cb.onQuestEvent) cb.onQuestEvent("fish-start", cv);
          } else if (quests.fish.state === "returning") {
            quests.fish.state = "done";
            digger.totalDelivered += 3;
            truck.pileCount += 2;
            checkUpgrade();
            for (let k = 0; k < 18; k++) {
              const a = Math.random() * Math.PI * 2;
              spawnParticle(cv.x, cv.y, Math.cos(a) * 90, Math.sin(a) * 90, 4, "#ffd43b", 0.75, "bubble");
            }
            if (cb.onQuestEvent) cb.onQuestEvent("fish-done", cv);
          }
        }
        // Gentle water buoyancy + trailing bubbles!
        digger.vy -= 42 * dt;
        digger.vx *= (1 - 1.2 * dt);
        if (Math.random() < 0.35) {
          spawnParticle(
            digger.x + (Math.random() - 0.5) * 20,
            digger.y + (Math.random() - 0.5) * 16,
            (Math.random() - 0.5) * 18, -35 - Math.random() * 35,
            2.5 + Math.random() * 3, "rgba(186, 230, 253, 0.78)", 0.7, "bubble"
          );
        }
      }

      if (cv && !cv.discovered) {
        cv.discovered = true;
        if (cv.kind === "chamber" && !chamberReached) {
          chamberReached = true;
          if (cb.onChamberFound) cb.onChamberFound(cv);
        } else if (cv.kind === "vault" || cv.kind === "subway" || cv.kind === "mushroom") {
          if (cb.onSecretRoomFound) cb.onSecretRoomFound(cv);
        } else if (cv.kind === "crystal") {
          if (cb.onCavernFound) cb.onCavernFound(cv);
        }
      }
    }

    function stepItemsAndEncounters(dt) {
      const upg = getUpgrade();

      // Collect treasures on contact (tighter radius so you see the sprite emerge before collecting!)
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.collected) continue;
        const d = Math.hypot(digger.x - it.x, digger.y - it.y);
        if (d < it.r + 18) {
          it.collected = true;
          if (it.questRing) {
            quests.fish.state = "returning";
            collectPops.push({
              type: it.type, x: it.x, y: it.y,
              glow: it.glow, mega: true, r: it.r, age: 0, dur: 0.95
            });
            if (cb.onQuestEvent) cb.onQuestEvent("fish-found-ring", it);
            continue;
          }
          if (FOSSIL_TYPES.has(it.type)) {
            quests.badger.hasFossil = true;
          }
          const isFullBefore = digger.cargo.length >= upg.cargoCap;
          if (!isFullBefore) {
            digger.cargo.push({ type: it.type, value: it.value, name: it.name });
          } else {
            // Kid-friendly graceful overflow: still counts toward total so child is NEVER blocked!
            digger.totalDelivered += it.value;
            truck.pileCount++;
            checkUpgrade();
          }

          // Juicy pop-up animation so you ALWAYS clearly see the item you just found!
          collectPops.push({
            type: it.type, x: it.x, y: it.y,
            glow: it.glow, mega: it.mega, r: it.r,
            age: 0, dur: it.mega ? 1.15 : 0.78
          });

          for (let k = 0; k < (it.mega ? 22 : 10); k++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 110;
            spawnParticle(it.x, it.y, Math.cos(a) * sp, Math.sin(a) * sp, 3.5 + Math.random() * 3, it.glow, 0.55, "spark");
          }

          if (cb.onItemCollect) cb.onItemCollect(it, !isFullBefore);

          if (digger.cargo.length >= upg.cargoCap && !digger.fullNotified) {
            digger.fullNotified = true;
            if (cb.onCargoFull) cb.onCargoFull();
          }
        }
      }

      // Crystal chimes when passing near glowing crystals
      for (let i = 0; i < crystals.length; i++) {
        const cr = crystals[i];
        if (!cr.chimed && Math.hypot(digger.x - cr.x, digger.y - cr.y) < 58) {
          cr.chimed = true;
          for (let k = 0; k < 6; k++) {
            const a = Math.random() * Math.PI * 2;
            spawnParticle(cr.x, cr.y, Math.cos(a) * 65, Math.sin(a) * 65, 3, cr.color, 0.5, "spark");
          }
          if (crystalChimeCooldown <= 0) {
            crystalChimeCooldown = 0.22;
            if (cb.onCrystalChime) cb.onCrystalChime(cr);
          }
        }
      }

      // Living critters (worms, moles, fireflies, bubble geysers)
      for (let i = 0; i < critters.length; i++) {
        const cr = critters[i];
        cr.phase += dt * 4;

        if (cr.kind === "worm") {
          const d = Math.hypot(digger.x - cr.x, digger.y - cr.y);
          if (d < 110) {
            cr.scared = 1.5;
            if (!cr.greeted) {
              cr.greeted = true;
              if (cb.onWormGreet) cb.onWormGreet(cr);
            }
            const away = Math.atan2(cr.y - digger.y, cr.x - digger.x);
            cr.vx = Math.cos(away) * 58;
            cr.vy = Math.sin(away) * 28;
          } else if (cr.scared > 0) {
            cr.scared = Math.max(0, cr.scared - dt);
            cr.vx *= 0.96;
            cr.vy *= 0.96;
          } else {
            cr.vx = Math.cos(cr.phase * 0.25) * 14;
            cr.vy = Math.sin(cr.phase * 0.4) * 6;
          }
          cr.x = clamp(cr.x + cr.vx * dt, 60, WORLD_W - 60);
          cr.y = clamp(cr.y + cr.vy * dt, 70, 560);
          const wantFace = cr.vx >= 0 ? 1 : -1;
          cr.facing = lerp(cr.facing !== undefined ? cr.facing : wantFace, wantFace, Math.min(1, dt * 8));
        } else if (cr.kind === "mom-mole") {
          if (cr.hidden) continue;
          const d = Math.hypot(digger.x - cr.x, digger.y - cr.y);
          if (d < 130) {
            cr.awake = true;
            if (quests.mole.state === "idle") {
              quests.mole.state = "carrying";
              if (cb.onQuestEvent) cb.onQuestEvent("mole-start", cr);
            }
          }
        } else if (cr.kind === "dad-mole") {
          const d = Math.hypot(digger.x - cr.x, digger.y - cr.y);
          if (d < 130) {
            cr.awake = true;
            if (quests.mole.state === "carrying") {
              quests.mole.state = "done";
              // Reunite Mor Muldvarp right next to Far Muldvarp!
              const mom = critters.find(x => x.kind === "mom-mole");
              if (mom) { mom.x = cr.x - 36; mom.y = cr.y; mom.awake = true; }
              digger.totalDelivered += 3;
              truck.pileCount += 2;
              checkUpgrade();
              if (cb.onQuestEvent) cb.onQuestEvent("mole-done", cr);
            } else if (quests.mole.state === "idle" && !cr.greeted) {
              cr.greeted = true;
              if (cb.onQuestEvent) cb.onQuestEvent("mole-dad-wait", cr);
            }
          }
        } else if (cr.kind === "mouse") {
          const d = Math.hypot(digger.x - cr.x, digger.y - cr.y);
          if (d < 130) {
            cr.awake = true;
            if (!cr.greeted) {
              cr.greeted = true;
              if (cb.onMouseGreet) cb.onMouseGreet(cr);
            }
          }
        } else if (cr.kind === "hedgehog") {
          const d = Math.hypot(digger.x - cr.x, digger.y - cr.y);
          if (d < 130) {
            cr.awake = true;
            if (!cr.greeted) {
              cr.greeted = true;
              if (cb.onHedgehogGreet) cb.onHedgehogGreet(cr);
            }
          }
        } else if (cr.kind === "firefly") {
          const tx = cr.homeX + Math.cos(cr.phase * 0.35 + cr.id) * 65;
          const ty = cr.homeY + Math.sin(cr.phase * 0.5 + cr.id * 1.3) * 38;
          cr.x = lerp(cr.x, tx, Math.min(1, dt * 1.4));
          cr.y = lerp(cr.y, ty, Math.min(1, dt * 1.4));
        } else if (cr.kind === "geyser") {
          if (Math.random() < 0.25) {
            spawnParticle(cr.x + (Math.random() - 0.5) * 20, cr.y, (Math.random() - 0.5) * 14, -70 - Math.random() * 50, 3 + Math.random() * 4, "rgba(155,246,255,0.7)", 0.9, "bubble");
          }
          if (!digger.winching && Math.abs(digger.x - cr.x) < 34 && digger.y < cr.y + 10 && digger.y > cr.y - 130) {
            digger.vy = Math.min(digger.vy, -135);
          }
        } else if (cr.kind === "fish") {
          cr.x += cr.vx * dt;
          cr.y += Math.sin(cr.phase * 0.9) * 12 * dt;
          if (cr.x < cr.minX) { cr.x = cr.minX; cr.vx = Math.abs(cr.vx); }
          if (cr.x > cr.maxX) { cr.x = cr.maxX; cr.vx = -Math.abs(cr.vx); }
          const wantFace = cr.vx >= 0 ? 1 : -1;
          cr.facing = lerp(cr.facing !== undefined ? cr.facing : wantFace, wantFace, Math.min(1, dt * 8));
        } else if (cr.kind === "train") {
          cr.x += cr.vx * dt;
          if (cr.x < cr.minX) { cr.x = cr.minX; cr.vx = Math.abs(cr.vx); }
          if (cr.x > cr.maxX) { cr.x = cr.maxX; cr.vx = -Math.abs(cr.vx); }
          if (Math.random() < 0.14) {
            spawnParticle(cr.x + (cr.vx > 0 ? 16 : -16), cr.y - 18, -cr.vx * 0.15, -24 - Math.random() * 14, 4 + Math.random() * 3, "rgba(255,255,255,0.65)", 0.55, "puff");
          }
        } else if (cr.kind === "mushroom") {
          if (cr.boing > 0) cr.boing = Math.max(0, cr.boing - dt * 3.8);
          if (cr.boingCd > 0) cr.boingCd = Math.max(0, cr.boingCd - dt);
          const d = Math.hypot(digger.x - cr.x, digger.y - (cr.y - 10));
          if (d < cr.r + 24 && cr.boingCd <= 0) {
            cr.boing = 1.0;
            cr.boingCd = 0.42;
            digger.vy = Math.min(digger.vy, -145);
            for (let k = 0; k < 8; k++) {
              const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
              spawnParticle(cr.x, cr.y - 14, Math.cos(a) * (45 + Math.random() * 55), Math.sin(a) * (45 + Math.random() * 55), 3.2, cr.color, 0.75, "bubble");
            }
            if (cb.onMushroomBoing) cb.onMushroomBoing(cr);
          }
        }
      }

      // Flying cargo items arcing into surface dump truck
      for (let i = flyingItems.length - 1; i >= 0; i--) {
        const fi = flyingItems[i];
        fi.t += dt / fi.dur;
        if (fi.t >= 1) {
          flyingItems.splice(i, 1);
          digger.totalDelivered += fi.value;
          truck.pileCount++;
          truck.bounceVy = 65;
          if (cb.onTruckCatch) cb.onTruckCatch(fi);
          checkUpgrade();
        } else {
          const u = fi.t;
          fi.x = lerp(fi.sx, fi.tx, u);
          fi.y = lerp(fi.sy, fi.ty, u) - Math.sin(u * Math.PI) * 95;
        }
      }

      // Step sonar waves & reveal pinged items / secret caverns!
      for (let i = sonarWaves.length - 1; i >= 0; i--) {
        const sw = sonarWaves[i];
        sw.age += dt;
        if (sw.age >= sw.dur) {
          sonarWaves.splice(i, 1);
          continue;
        }
        const prevR = sw.r;
        sw.r = lerp(16, sw.maxR, sw.age / sw.dur);
        for (let k = 0; k < items.length; k++) {
          const it = items[k];
          if (it.collected) continue;
          const d = Math.hypot(it.x - sw.x, it.y - sw.y);
          if (d >= prevR - 14 && d <= sw.r + 14) it.pingTimer = 2.8;
        }
        for (let k = 0; k < caverns.length; k++) {
          const cv = caverns[k];
          const d = Math.hypot(cv.x - sw.x, cv.y - sw.y);
          if (d >= prevR - cv.rx && d <= sw.r + cv.rx) cv.pingTimer = 3.2;
        }
      }
      for (let i = 0; i < items.length; i++) {
        if (items[i].pingTimer > 0) items[i].pingTimer = Math.max(0, items[i].pingTimer - dt);
      }
      for (let i = 0; i < caverns.length; i++) {
        if (caverns[i].pingTimer > 0) caverns[i].pingTimer = Math.max(0, caverns[i].pingTimer - dt);
      }

      // Surface dump truck spring bounce & playful tip animation
      if (truck.tipping) {
        truck.tipTimer -= dt;
        const phase = truck.tipTimer / 1.15;
        truck.tipAngle = phase > 0.5 ? (1 - phase) * 2 * 0.62 : Math.max(0, phase * 2 * 0.62);
        if (truck.tipTimer <= 0) { truck.tipping = false; truck.tipAngle = 0; }
      }
      truck.bounceVy += (-truck.bounceY * 140 - truck.bounceVy * 11) * dt;
      truck.bounceY = clamp(truck.bounceY + truck.bounceVy * dt, -6, 8);

      // Step juicy item-collection popups (rise & shine, then zip into digger!)
      for (let i = collectPops.length - 1; i >= 0; i--) {
        const cp = collectPops[i];
        cp.age += dt;
        if (cp.age >= cp.dur) {
          collectPops.splice(i, 1);
          continue;
        }
        const t = cp.age / cp.dur;
        if (t < 0.62) {
          // Rise gently & hover so child clearly sees what they dug up
          cp.y -= (1 - t / 0.62) * 58 * dt;
        } else {
          // Zip smoothly into digger's cargo basket!
          const z = (t - 0.62) / 0.38;
          cp.x = lerp(cp.x, digger.x, Math.min(1, z * 0.42 + dt * 10));
          cp.y = lerp(cp.y, digger.y, Math.min(1, z * 0.42 + dt * 10));
        }
      }

      // Step particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === "dirt") p.vy += 320 * dt;
        else if (p.kind === "spark") p.vy += 120 * dt;
        else if (p.kind === "bubble") p.vy -= 25 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    function step(dt) {
      worldTime += dt;
      stepDigger(dt);
      stepItemsAndEncounters(dt);
    }

    generateWorld(seed, false);

    return {
      WORLD_W, WORLD_H, PX_PER_METER, CHUNK_SIZE, CELL, GRID_N, CHUNKS_X, CHUNKS_Y,
      SURFACE_TRUCK_X, SURFACE_SHED_X, SURFACE_BADGER_X, SURFACE_MUSEUM_X, SURFACE_SHAFT_X,
      MAT, BIOMES, TREASURES, UPGRADES,
      digger, truck, input, quests,
      getSeed: () => seed,
      getTime: () => worldTime,
      getUpgrade,
      getNextUpgrade,
      getBiomeAtY,
      getBiomeIndexAtY,
      getChunk,
      getCellMat,
      getCaverns: () => caverns,
      getBoulders: () => boulders,
      getItems: () => items,
      getCritters: () => critters,
      getCrystals: () => crystals,
      getPipes: () => pipes,
      getParticles: () => particles,
      getFlyingItems: () => flyingItems,
      getCollectPops: () => collectPops,
      getSonarWaves: () => sonarWaves,
      getParticleSoundLevel: () => particleSoundLevel,
      generateWorld,
      triggerWinch,
      triggerSonar,
      triggerTruckTip,
      talkToBadger,
      step,
      noise2D: valueNoise2D,
      hash2
    };
  }

  window.ExcavatorSim = {
    create: createSim,
    WORLD_W, WORLD_H, PX_PER_METER, CHUNK_SIZE, CELL, GRID_N,
    MAT, BIOMES, TREASURES, UPGRADES
  };
})();
