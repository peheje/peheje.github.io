// Physics & simulation engine for Gravemaskinen (excavator).
// Hybrid 2D falling-sand cellular automaton + ballistic grain transfer +
// 2-bone damped IK hydraulics + spring suspension + rigid-body boulders/treasures + dump truck.
(function () {
  "use strict";

  const W = 340;
  const H = 192;
  const SURFACE_Y = 96;
  const BEDROCK_Y = 182;
  const LEFT_PAD_END = 58;
  const TRUCK_LEDGE_X = 248;

  // Material IDs
  const MAT = {
    EMPTY: 0,
    SAND: 1,
    WET_SAND: 2,
    DIRT: 3,
    GRAVEL: 4,
    CLAY: 5,
    WATER: 6,
    BEDROCK: 7,
    GRASS: 8
  };

  // Base RGB colors for each material (with per-grain shade variation applied when rendering)
  const MAT_RGB = {
    [MAT.SAND]:     [238, 198, 114],
    [MAT.WET_SAND]: [184, 141, 74],
    [MAT.DIRT]:     [148, 97, 58],
    [MAT.GRAVEL]:   [146, 150, 156],
    [MAT.CLAY]:     [192, 116, 76],
    [MAT.WATER]:    [76, 178, 238],
    [MAT.BEDROCK]:  [96, 102, 114],
    [MAT.GRASS]:    [108, 178, 78]
  };

  // Digging resistance & weight per material
  const MAT_DRAG = [0, 0.42, 0.72, 0.65, 1.15, 0.92, 0.12, 99, 0.55];
  const MAT_MASS = [0, 0.95, 1.25, 1.0, 1.45, 1.3, 0.75, 99, 0.85];

  const SITES = [
    {
      id: "construction",
      name: "Byggeplads",
      voiceKey: "exc-site-construction",
      skyTop: "#7ec8f2",
      skyBot: "#dff3ff",
      hillFar: "#b9dfa9",
      hillNear: "#92c97e",
      treasures: [
        { type: "duck",  r: 5.5, mass: 0.35, voiceKey: "exc-found-duck",  name: "Gummiand" },
        { type: "coin",  r: 4.8, mass: 0.45, voiceKey: "exc-found-coin",  name: "Guldmønt" },
        { type: "mole",  r: 6.2, mass: 0.5,  voiceKey: "exc-found-mole",  name: "Muldvarp" },
        { type: "gear",  r: 5.6, mass: 0.7,  voiceKey: "exc-found-gear",  name: "Tandhjul" }
      ]
    },
    {
      id: "beach",
      name: "Stranden",
      voiceKey: "exc-site-beach",
      skyTop: "#64b8f0",
      skyBot: "#fff4d6",
      hillFar: "#8bd0e8",
      hillNear: "#f2d694",
      treasures: [
        { type: "chest",    r: 6.5, mass: 0.95, voiceKey: "exc-found-chest",    name: "Skattekiste" },
        { type: "shell",    r: 5.5, mass: 0.4,  voiceKey: "exc-found-shell",    name: "Musling" },
        { type: "starfish", r: 5.5, mass: 0.35, voiceKey: "exc-found-starfish", name: "Søstjerne" },
        { type: "bottle",   r: 5.2, mass: 0.4,  voiceKey: "exc-found-bottle",   name: "Flaskepost" }
      ]
    },
    {
      id: "dino",
      name: "Dino-udgravning",
      voiceKey: "exc-site-dino",
      skyTop: "#89c4e8",
      skyBot: "#f7e3c6",
      hillFar: "#d6a97a",
      hillNear: "#c28f5f",
      treasures: [
        { type: "skull",    r: 6.8, mass: 0.9,  voiceKey: "exc-found-skull",    name: "Dinokranium" },
        { type: "ammonite", r: 5.8, mass: 0.7,  voiceKey: "exc-found-ammonite", name: "Fossil" },
        { type: "egg",      r: 5.8, mass: 0.65, voiceKey: "exc-found-egg",      name: "Dino-æg" },
        { type: "amber",    r: 5.2, mass: 0.5,  voiceKey: "exc-found-amber",    name: "Rav" }
      ]
    }
  ];

  // Fast deterministic-ish PRNG for texture & CA jitter
  let rngState = 0x9e3779b9;
  function rand() {
    rngState ^= rngState << 13;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5;
    return ((rngState >>> 0) / 4294967296);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // Little-endian RGBA -> Uint32 ABGR helper (checks endianness once)
  const IS_LE = new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44;
  function packRGBA(r, g, b, a) {
    if (IS_LE) return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
    return ((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255);
  }

  // Precompute 256-entry color lookup table per material for ultra-fast pixel writes
  const COLOR_LUT = {};
  for (const key of Object.keys(MAT_RGB)) {
    const id = Number(key);
    const [br, bg, bb] = MAT_RGB[id];
    const lut = new Uint32Array(256);
    for (let s = 0; s < 256; s++) {
      const d = (s - 128) * (id === MAT.GRAVEL ? 0.34 : id === MAT.WATER ? 0.16 : 0.22);
      const r = clamp(Math.round(br + d), 0, 255);
      const g = clamp(Math.round(bg + d), 0, 255);
      const b = clamp(Math.round(bb + d), 0, 255);
      const a = id === MAT.WATER ? 205 : 255;
      lut[s] = packRGBA(r, g, b, a);
    }
    COLOR_LUT[id] = lut;
  }

  function createSim(callbacks) {
    const cb = callbacks || {};
    const grid = new Uint8Array(W * H);
    const shade = new Uint8Array(W * H);
    const stamp = new Uint8Array(W * H);
    const initialSurfY = new Uint16Array(W);
    let stepTick = 1;
    let siteIndex = 0;

    // Free-flying ballistic particles (pool for zero GC churn)
    const MAX_PARTICLES = 950;
    const pActive = new Uint8Array(MAX_PARTICLES);
    const px = new Float32Array(MAX_PARTICLES);
    const py = new Float32Array(MAX_PARTICLES);
    const pvx = new Float32Array(MAX_PARTICLES);
    const pvy = new Float32Array(MAX_PARTICLES);
    const pMat = new Uint8Array(MAX_PARTICLES);
    const pShade = new Uint8Array(MAX_PARTICLES);
    const pAge = new Float32Array(MAX_PARTICLES);
    let pCursor = 0;
    let activeParticleCount = 0;

    // Decorative puffs (dust, water splash, exhaust)
    const puffs = [];

    // Excavator state
    const exc = {
      x: 72,
      y: SURFACE_Y,
      vx: 0,
      driveInput: 0,      // -1, 0, +1
      suspY: 0,
      suspVy: 0,
      pitch: 0,
      pitchV: 0,
      trackPhase: 0,
      // Arm geometry
      boomPivotOx: 11,
      boomPivotOy: -14,
      L1: 50,             // boom length
      L2: 44,             // stick length
      boomAngle: -0.78,
      boomVel: 0,
      stickAngle: 1.55,   // relative to boom
      stickVel: 0,
      bucketAngle: 0.35,  // world angle of bucket (0 = flat/level holding, >0.8 = tipping down/forward, <-0.5 = curled up)
      bucketVel: 0,
      // Computed joint positions in world space
      pivotX: 83, pivotY: 82,
      elbowX: 115, elbowY: 50,
      wristX: 142, wristY: 78,
      tipX: 152, tipY: 86,
      prevTipX: 152, prevTipY: 86,
      tipVx: 0, tipVy: 0,
      // Controls
      targetX: 148,
      targetY: 84,
      dragging: false,
      dumpHeld: false,
      autoDumpTimer: 0,
      // Bucket contents
      grains: [],         // array of { mat, shade }
      maxGrains: 145,
      loadRatio: 0,
      loadMass: 0,
      digResistance: 0,
      scrapeIntensity: 0,
      hydraulicSpeed: 0,
      clunkCooldown: 0,
      bigScoopSpoken: false,
      vibeX: 0,
      vibeY: 0
    };

    // Dump truck state (parked on right platform x>=248, facing LEFT toward excavator;
    // cab at x=250..274, open tipper bed at x=274..314, tailgate & dump chute at x=314..340)
    const BED_W = 40;
    const BED_H = 22;
    const truck = {
      x: 298,
      y: SURFACE_Y,
      baseX: 298,
      // Bed pivot at back-right of bed (310, 82) so clockwise +tipAngle lifts front of bed and dumps right
      bedPivotOx: 12,
      bedPivotOy: -14,
      bedW: BED_W,
      bedH: BED_H,
      bedGrid: new Uint8Array(BED_W * BED_H),
      bedShade: new Uint8Array(BED_W * BED_H),
      grainCount: 0,
      capacity: 420,
      loadRatio: 0,
      suspY: 0,
      suspVy: 0,
      tilt: 0,
      tiltV: 0,
      tipping: false,
      tipPhase: "idle", // "idle" | "raising" | "holding" | "lowering"
      tipAngle: 0,
      tipTimer: 0,
      fullSpoken: false,
      loadsDumped: 0,
      honkTimer: 0,
      gateAngle: 0
    };

    // Rigid bodies (boulders + buried treasures)
    let bodies = [];
    let nextBodyId = 1;

    // Watering / raincloud state
    let rainActive = false;
    let rainTimer = 0;
    let rainX = 148;

    // Telemetry / activity counters for audio & feedback
    let movedGrainsThisTick = 0;
    let fallingGrainsThisTick = 0;
    let waterSplashThisTick = 0;
    let siteTime = 0;

    function idx(x, y) { return y * W + x; }
    function inBounds(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }

    function setCell(x, y, mat, sh) {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = y * W + x;
      grid[i] = mat;
      shade[i] = sh !== undefined ? sh : ((rand() * 256) | 0);
    }

    function spawnPuff(x, y, vx, vy, r, color, life) {
      if (puffs.length > 90) puffs.shift();
      puffs.push({ x, y, vx, vy, r, color, life, maxLife: life });
    }

    function spawnParticle(x, y, vx, vy, mat, sh) {
      for (let tries = 0; tries < MAX_PARTICLES; tries++) {
        const i = pCursor;
        pCursor = (pCursor + 1) % MAX_PARTICLES;
        if (!pActive[i]) {
          pActive[i] = 1;
          px[i] = x;
          py[i] = y;
          pvx[i] = vx;
          pvy[i] = vy;
          pMat[i] = mat;
          pShade[i] = sh !== undefined ? sh : ((rand() * 256) | 0);
          pAge[i] = 0;
          activeParticleCount++;
          return;
        }
      }
      // Overwrite oldest slot if full
      const i = pCursor;
      pCursor = (pCursor + 1) % MAX_PARTICLES;
      px[i] = x; py[i] = y; pvx[i] = vx; pvy[i] = vy;
      pMat[i] = mat; pShade[i] = sh !== undefined ? sh : 128; pAge[i] = 0;
    }

    // Generate terrain & buried items for the selected site
    function buildSite(index, announce) {
      siteIndex = ((index % SITES.length) + SITES.length) % SITES.length;
      const site = SITES[siteIndex];
      grid.fill(MAT.EMPTY);
      shade.fill(128);
      stamp.fill(0);
      pActive.fill(0);
      activeParticleCount = 0;
      puffs.length = 0;
      exc.grains.length = 0;
      exc.bigScoopSpoken = false;
      truck.bedGrid.fill(MAT.EMPTY);
      truck.bedShade.fill(128);
      truck.grainCount = 0;
      truck.loadRatio = 0;
      truck.tipping = false;
      truck.tipPhase = "idle";
      truck.tipAngle = 0;
      truck.gateAngle = 0;
      truck.fullSpoken = false;
      bodies = [];
      rainActive = false;
      siteTime = 0;

      // Build bedrock floor, underground side walls, and firm ledges on far-left & truck platform
      for (let x = 0; x < W; x++) {
        let surf = SURFACE_Y;
        if (x > LEFT_PAD_END + 8 && x < TRUCK_LEDGE_X - 8) {
          const t = (x - (LEFT_PAD_END + 8)) / ((TRUCK_LEDGE_X - 8) - (LEFT_PAD_END + 8));
          surf = SURFACE_Y - Math.round(Math.sin(t * Math.PI * 2.3) * 6 + Math.sin(t * Math.PI) * 3);
        }
        initialSurfY[x] = surf;
      }

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          // Bedrock floor (wavy top) & underground side walls ONLY below surface (keep sky clear!)
          const rockTop = BEDROCK_Y + Math.round(Math.sin(x * 0.08) * 2.5 + Math.cos(x * 0.19) * 1.5);
          if (y >= rockTop || (y >= SURFACE_Y && (x <= 1 || x >= W - 2))) {
            grid[i] = MAT.BEDROCK;
            shade[i] = (80 + rand() * 110) | 0;
            continue;
          }
          // Right platform roadbed under dump truck (x >= TRUCK_LEDGE_X, y >= SURFACE_Y)
          if (x >= TRUCK_LEDGE_X && y >= SURFACE_Y) {
            grid[i] = MAT.BEDROCK;
            shade[i] = (y < SURFACE_Y + 4) ? ((150 + rand() * 40) | 0) : ((90 + rand() * 80) | 0);
            continue;
          }
          // Left firm start pad (x <= LEFT_PAD_END, y >= SURFACE_Y + 6) so excavator always has a solid home ramp
          if (x <= LEFT_PAD_END && y >= SURFACE_Y + 6) {
            grid[i] = MAT.BEDROCK;
            shade[i] = (95 + rand() * 75) | 0;
            continue;
          }

          const surf = initialSurfY[x];
          if (y < surf) continue;

          const depth = y - surf;
          const n = Math.sin(x * 0.06 + y * 0.04) * 5 + Math.cos(x * 0.13 - y * 0.09) * 3;

          if (site.id === "construction") {
            if (depth < 3 && x > 1 && x < TRUCK_LEDGE_X - 2) {
              grid[i] = MAT.GRASS;
            } else if (depth + n < 24) {
              grid[i] = MAT.DIRT;
            } else if (depth + n < 52) {
              grid[i] = (rand() < 0.78) ? MAT.SAND : MAT.DIRT;
            } else if (depth + n < 72) {
              grid[i] = (rand() < 0.65) ? MAT.GRAVEL : MAT.CLAY;
            } else {
              grid[i] = MAT.GRAVEL;
            }
          } else if (site.id === "beach") {
            if (depth + n < 34) {
              grid[i] = MAT.SAND;
            } else if (depth + n < 60) {
              grid[i] = (rand() < 0.85) ? MAT.WET_SAND : MAT.SAND;
            } else {
              grid[i] = (rand() < 0.6) ? MAT.GRAVEL : MAT.WET_SAND;
            }
          } else {
            // Dino excavation
            if (depth + n < 18) {
              grid[i] = MAT.SAND;
            } else if (depth + n < 46) {
              grid[i] = MAT.CLAY;
            } else if (depth + n < 68) {
              grid[i] = (rand() < 0.65) ? MAT.DIRT : MAT.GRAVEL;
            } else {
              grid[i] = MAT.GRAVEL;
            }
          }
          shade[i] = (30 + rand() * 195) | 0;
        }
      }

      // Add a small natural water puddle pocket on the beach site!
      if (site.id === "beach") {
        for (let y = SURFACE_Y - 1; y < SURFACE_Y + 12; y++) {
          for (let x = 180; x < 214; x++) {
            const dx = (x - 197) / 17;
            const dy = (y - (SURFACE_Y + 2)) / 10;
            if (dx * dx + dy * dy < 1) {
              grid[idx(x, y)] = (y >= SURFACE_Y + 3) ? MAT.WATER : MAT.EMPTY;
              shade[idx(x, y)] = (90 + rand() * 90) | 0;
            }
          }
        }
        // Lower initialSurfY over the puddle so the sky shows cleanly above the water!
        for (let x = 180; x < 214; x++) {
          initialSurfY[x] = Math.max(initialSurfY[x], SURFACE_Y + 3);
        }
      }

      // Place buried treasures spaced nicely in the dig pit (x = 96 .. 232, y = 114 .. 166)
      const tCount = site.treasures.length;
      for (let i = 0; i < tCount; i++) {
        const tmpl = site.treasures[i];
        const slotW = (232 - 96) / tCount;
        const bx = 102 + i * slotW + rand() * (slotW - 14);
        const by = 118 + (i % 2) * 20 + rand() * 18;
        bodies.push({
          id: nextBodyId++,
          kind: "treasure",
          type: tmpl.type,
          name: tmpl.name,
          voiceKey: tmpl.voiceKey,
          x: bx, y: by,
          vx: 0, vy: 0,
          r: tmpl.r,
          angle: (rand() - 0.5) * 0.4,
          av: 0,
          mass: tmpl.mass,
          buried: true,
          sleeping: false,
          sleepTimer: 0,
          discovered: false,
          inBucket: false,
          inTruck: false,
          truckOx: 0, truckOy: 0,
          waveTimer: 0
        });
      }

      // Place 4 heavy physical boulders in the dig pit
      const boulderXs = [108, 146, 186, 224];
      for (let i = 0; i < boulderXs.length; i++) {
        const r = 5.4 + rand() * 2.2;
        const bx = boulderXs[i] + (rand() - 0.5) * 10;
        const by = 110 + (i % 2) * 24 + rand() * 16;
        const verts = [];
        const nVerts = 7;
        for (let v = 0; v < nVerts; v++) {
          const a = (v / nVerts) * Math.PI * 2;
          verts.push({ a, d: r * (0.82 + rand() * 0.28) });
        }
        bodies.push({
          id: nextBodyId++,
          kind: "boulder",
          type: "boulder",
          name: "Sten",
          voiceKey: "exc-found-boulder",
          x: bx, y: by,
          vx: 0, vy: 0,
          r,
          verts,
          angle: rand() * Math.PI * 2,
          av: 0,
          mass: 0.65 + (r - 5) * 0.25,
          buried: true,
          sleeping: false,
          sleepTimer: 0,
          discovered: false,
          inBucket: false,
          inTruck: false,
          truckOx: 0, truckOy: 0
        });
      }

      // Reset excavator position neatly on left ledge
      exc.x = 84;
      exc.y = sampleGroundY(exc.x);
      exc.vx = 0;
      exc.suspY = 0;
      exc.suspVy = 0;
      exc.pitch = 0;
      exc.pitchV = 0;
      exc.boomAngle = -0.82;
      exc.boomVel = 0;
      exc.stickAngle = 1.62;
      exc.stickVel = 0;
      exc.bucketAngle = 0.2;
      exc.bucketVel = 0;
      exc.targetX = exc.x + 68;
      exc.targetY = SURFACE_Y - 14;
      updateExcavatorKinematics();
      exc.prevTipX = exc.tipX;
      exc.prevTipY = exc.tipY;

      if (announce && cb.onSiteChange) cb.onSiteChange(site);
    }

    // Pour a playful fresh mound of sand from the sky without resetting treasures
    function dropFreshSand() {
      const site = SITES[siteIndex];
      const mat = site.id === "beach" ? MAT.SAND : (site.id === "dino" ? MAT.CLAY : MAT.SAND);
      for (let i = 0; i < 260; i++) {
        const sx = 118 + rand() * 96;
        const sy = 10 + rand() * 24;
        spawnParticle(sx, sy, (rand() - 0.5) * 18, 12 + rand() * 20, rand() < 0.25 ? MAT.GRAVEL : mat, (40 + rand() * 180) | 0);
      }
    }

    // Sample solid terrain surface height at x (for excavator track support)
    function sampleGroundY(x) {
      const ix = clamp(Math.round(x), 4, W - 5);
      for (let y = 52; y < BEDROCK_Y; y++) {
        const m = grid[idx(ix, y)];
        if (m !== MAT.EMPTY && m !== MAT.WATER) {
          return y;
        }
      }
      return BEDROCK_Y;
    }

    // Check if cell is solid (blocks sand/bodies)
    function isSolid(x, y) {
      if (x < 0 || x >= W || y >= H) return true;
      if (y < 0) return false;
      const m = grid[idx(x, y)];
      return m !== MAT.EMPTY && m !== MAT.WATER;
    }

    // Step the 2D falling-sand cellular automaton (1 tick)
    function stepSandCA() {
      stepTick = (stepTick + 1) & 255;
      if (stepTick === 0) stepTick = 1;
      movedGrainsThisTick = 0;
      fallingGrainsThisTick = 0;

      const flipDir = (stepTick & 1) === 0;

      for (let y = H - 2; y >= 1; y--) {
        const xStart = flipDir ? 1 : W - 2;
        const xEnd = flipDir ? W - 1 : 0;
        const xStep = flipDir ? 1 : -1;

        for (let x = xStart; x !== xEnd; x += xStep) {
          const i = y * W + x;
          const m = grid[i];
          if (m === MAT.EMPTY || m === MAT.BEDROCK || stamp[i] === stepTick) continue;

          // Grass stays anchored unless nothing is underneath it
          if (m === MAT.GRASS) {
            const below = grid[i + W];
            if (below === MAT.EMPTY || below === MAT.WATER) {
              grid[i] = MAT.DIRT; // uprooted grass becomes dirt and falls
            } else {
              continue;
            }
          }

          const curM = grid[i];
          const curS = shade[i];

          // WATER behavior
          if (curM === MAT.WATER) {
            const bi = i + W;
            const bm = grid[bi];
            if (bm === MAT.EMPTY) {
              grid[bi] = MAT.WATER; shade[bi] = curS; stamp[bi] = stepTick;
              grid[i] = MAT.EMPTY;
              movedGrainsThisTick++; fallingGrainsThisTick++;
              continue;
            }
            // Wet dry sand below on contact (small probability so puddles persist)
            if (bm === MAT.SAND && rand() < 0.045) {
              grid[bi] = MAT.WET_SAND;
              if (rand() < 0.35) {
                grid[i] = MAT.EMPTY; // soaked into sand
                continue;
              }
            }
            // Diagonal flow
            const d1 = rand() < 0.5 ? -1 : 1;
            const d2 = -d1;
            if (x + d1 > 0 && x + d1 < W - 1 && grid[bi + d1] === MAT.EMPTY) {
              grid[bi + d1] = MAT.WATER; shade[bi + d1] = curS; stamp[bi + d1] = stepTick;
              grid[i] = MAT.EMPTY;
              movedGrainsThisTick++;
              continue;
            }
            if (x + d2 > 0 && x + d2 < W - 1 && grid[bi + d2] === MAT.EMPTY) {
              grid[bi + d2] = MAT.WATER; shade[bi + d2] = curS; stamp[bi + d2] = stepTick;
              grid[i] = MAT.EMPTY;
              movedGrainsThisTick++;
              continue;
            }
            // Horizontal dispersion (up to 4 cells)
            let flowed = false;
            for (let dist = 1; dist <= 4; dist++) {
              const nx = x + d1 * dist;
              if (nx <= 1 || nx >= W - 2) break;
              const ni = y * W + nx;
              if (grid[ni] === MAT.EMPTY) {
                grid[ni] = MAT.WATER; shade[ni] = curS; stamp[ni] = stepTick;
                grid[i] = MAT.EMPTY;
                movedGrainsThisTick++;
                flowed = true;
                break;
              } else if (grid[ni] !== MAT.WATER) {
                if (grid[ni] === MAT.SAND && rand() < 0.025) grid[ni] = MAT.WET_SAND;
                break;
              }
            }
            if (!flowed) {
              for (let dist = 1; dist <= 4; dist++) {
                const nx = x + d2 * dist;
                if (nx <= 1 || nx >= W - 2) break;
                const ni = y * W + nx;
                if (grid[ni] === MAT.EMPTY) {
                  grid[ni] = MAT.WATER; shade[ni] = curS; stamp[ni] = stepTick;
                  grid[i] = MAT.EMPTY;
                  movedGrainsThisTick++;
                  break;
                } else if (grid[ni] !== MAT.WATER) {
                  break;
                }
              }
            }
            continue;
          }

          // GRANULAR SOLIDS: SAND, WET_SAND, DIRT, GRAVEL, CLAY
          const bi = i + W;
          const bm = grid[bi];

          // Direct fall into empty space or sink through water
          if (bm === MAT.EMPTY) {
            grid[bi] = curM; shade[bi] = curS; stamp[bi] = stepTick;
            grid[i] = MAT.EMPTY;
            movedGrainsThisTick++; fallingGrainsThisTick++;
            continue;
          }
          if (bm === MAT.WATER) {
            // Sink through water (gravel fast, sand medium)
            const sinkProb = curM === MAT.GRAVEL ? 0.85 : 0.45;
            if (rand() < sinkProb) {
              const ws = shade[bi];
              grid[bi] = (curM === MAT.SAND) ? MAT.WET_SAND : curM;
              shade[bi] = curS; stamp[bi] = stepTick;
              grid[i] = MAT.WATER; shade[i] = ws; stamp[i] = stepTick;
              movedGrainsThisTick++;
              continue;
            }
          }

          // Angle of repose / diagonal slide probability per material
          let slideProb = 0.88;
          let extraSpread = false;
          if (curM === MAT.SAND) { slideProb = 0.9; extraSpread = true; }
          else if (curM === MAT.GRAVEL) { slideProb = 0.94; extraSpread = true; }
          else if (curM === MAT.DIRT) { slideProb = 0.52; }
          else if (curM === MAT.WET_SAND) { slideProb = 0.34; }
          else if (curM === MAT.CLAY) { slideProb = 0.22; }

          if (rand() < slideProb) {
            const d1 = rand() < 0.5 ? -1 : 1;
            const d2 = -d1;
            // For steeper cohesion (clay/wet sand/dirt), require 2 empty spaces vertically or steep cliff
            const steepCheck = (curM === MAT.CLAY || curM === MAT.WET_SAND)
              ? (y + 2 < H && grid[bi + W + d1] === MAT.EMPTY)
              : true;

            if (x + d1 > 1 && x + d1 < W - 2 && steepCheck && (grid[bi + d1] === MAT.EMPTY || grid[bi + d1] === MAT.WATER)) {
              const swapM = grid[bi + d1];
              const swapS = shade[bi + d1];
              grid[bi + d1] = (swapM === MAT.WATER && curM === MAT.SAND) ? MAT.WET_SAND : curM;
              shade[bi + d1] = curS; stamp[bi + d1] = stepTick;
              grid[i] = swapM; shade[i] = swapS;
              movedGrainsThisTick++;
              continue;
            }
            const steepCheck2 = (curM === MAT.CLAY || curM === MAT.WET_SAND)
              ? (y + 2 < H && grid[bi + W + d2] === MAT.EMPTY)
              : true;
            if (x + d2 > 1 && x + d2 < W - 2 && steepCheck2 && (grid[bi + d2] === MAT.EMPTY || grid[bi + d2] === MAT.WATER)) {
              const swapM = grid[bi + d2];
              const swapS = shade[bi + d2];
              grid[bi + d2] = (swapM === MAT.WATER && curM === MAT.SAND) ? MAT.WET_SAND : curM;
              shade[bi + d2] = curS; stamp[bi + d2] = stepTick;
              grid[i] = swapM; shade[i] = swapS;
              movedGrainsThisTick++;
              continue;
            }
            // Extra gentle 2-cell roll for dry sand & gravel to get realistic ~35 deg slopes
            if (extraSpread && rand() < (curM === MAT.GRAVEL ? 0.42 : 0.28)) {
              const nx = x + d1 * 2;
              if (nx > 1 && nx < W - 2 && grid[i + d1] === MAT.EMPTY && grid[bi + d1 * 2] === MAT.EMPTY) {
                grid[bi + d1 * 2] = curM; shade[bi + d1 * 2] = curS; stamp[bi + d1 * 2] = stepTick;
                grid[i] = MAT.EMPTY;
                movedGrainsThisTick++;
                continue;
              }
            }
          }
        }
      }
    }

    // Step the dump truck's internal 40x22 falling-sand bed!
    function stepTruckBedCA() {
      const bg = truck.bedGrid;
      const bs = truck.bedShade;
      const flip = (stepTick & 1) === 0;
      for (let y = BED_H - 2; y >= 0; y--) {
        const xs = flip ? 0 : BED_W - 1;
        const xe = flip ? BED_W : -1;
        const st = flip ? 1 : -1;
        for (let x = xs; x !== xe; x += st) {
          const i = y * BED_W + x;
          const m = bg[i];
          if (m === MAT.EMPTY) continue;
          const bi = i + BED_W;
          if (bg[bi] === MAT.EMPTY) {
            bg[bi] = m; bs[bi] = bs[i];
            bg[i] = MAT.EMPTY;
            continue;
          }
          const d = rand() < 0.5 ? -1 : 1;
          if (x + d >= 0 && x + d < BED_W && bg[bi + d] === MAT.EMPTY) {
            bg[bi + d] = m; bs[bi + d] = bs[i];
            bg[i] = MAT.EMPTY;
          } else if (x - d >= 0 && x - d < BED_W && bg[bi - d] === MAT.EMPTY) {
            bg[bi - d] = m; bs[bi - d] = bs[i];
            bg[i] = MAT.EMPTY;
          }
        }
      }
    }

    // Helper: convert world point to dump truck bed local grid coords
    function worldToTruckBed(wx, wy) {
      const pivX = truck.x + truck.bedPivotOx;
      const pivY = truck.y + truck.suspY + truck.bedPivotOy;
      const dx = wx - pivX;
      const dy = wy - pivY;
      const c = Math.cos(-(truck.tipAngle + truck.tilt));
      const s = Math.sin(-(truck.tipAngle + truck.tilt));
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      // Bed spans local x in [-BED_W + 4, 4], local y in [-BED_H, 0]
      const gx = Math.floor(lx + (BED_W - 4));
      const gy = Math.floor(ly + BED_H);
      return { gx, gy, lx, ly };
    }

    function truckBedToWorld(gx, gy) {
      const pivX = truck.x + truck.bedPivotOx;
      const pivY = truck.y + truck.suspY + truck.bedPivotOy;
      const lx = gx - (BED_W - 4) + 0.5;
      const ly = gy - BED_H + 0.5;
      const ang = truck.tipAngle + truck.tilt;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      return {
        x: pivX + lx * c - ly * s,
        y: pivY + lx * s + ly * c
      };
    }

    // Deposit a grain into the dump truck bed
    function depositInTruckBed(gx, gy, mat, sh) {
      if (mat === MAT.WATER) return false;
      const cx = clamp(gx, 1, BED_W - 2);
      // Drop into column from top available slot
      for (let y = Math.min(BED_H - 1, Math.max(0, gy)); y >= 0; y--) {
        const i = y * BED_W + cx;
        if (truck.bedGrid[i] === MAT.EMPTY) {
          truck.bedGrid[i] = mat;
          truck.bedShade[i] = sh;
          truck.grainCount++;
          truck.suspVy += 0.35 * MAT_MASS[mat];
          truck.tiltV += (cx - BED_W * 0.5) * 0.00045;
          return true;
        }
      }
      // Try neighboring columns if this one is heaped to the rim
      for (let off = 1; off <= 4; off++) {
        for (const dir of [-1, 1]) {
          const nx = cx + dir * off;
          if (nx < 1 || nx > BED_W - 2) continue;
          for (let y = BED_H - 1; y >= 0; y--) {
            const i = y * BED_W + nx;
            if (truck.bedGrid[i] === MAT.EMPTY) {
              truck.bedGrid[i] = mat;
              truck.bedShade[i] = sh;
              truck.grainCount++;
              truck.suspVy += 0.3 * MAT_MASS[mat];
              return true;
            }
          }
        }
      }
      return false;
    }

    // Deposit a ballistic particle back into the main world grid
    function depositInGrid(wx, wy, mat, sh) {
      let ix = clamp(Math.round(wx), 2, W - 3);
      let iy = clamp(Math.round(wy), 2, H - 2);
      if (grid[idx(ix, iy)] === MAT.EMPTY) {
        setCell(ix, iy, mat, sh);
        return true;
      }
      // Spiral search upward/outward for nearest empty cell
      for (let rad = 1; rad <= 5; rad++) {
        for (let dy = -rad; dy <= 1; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = ix + dx, ny = iy + dy;
            if (nx > 1 && nx < W - 2 && ny > 2 && ny < H - 1 && grid[idx(nx, ny)] === MAT.EMPTY) {
              setCell(nx, ny, mat, sh);
              return true;
            }
          }
        }
      }
      return false;
    }

    // Step ballistic particles
    function stepParticles(dt) {
      const GRAV = 185;
      waterSplashThisTick = 0;

      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (!pActive[i]) continue;
        pAge[i] += dt;
        pvy[i] += GRAV * dt;
        pvx[i] *= (1 - 0.35 * dt);
        pvy[i] *= (1 - 0.12 * dt);

        const nx = px[i] + pvx[i] * dt;
        const ny = py[i] + pvy[i] * dt;

        // Off-screen right chute (dumped from truck!)
        if (nx > W + 8 || ny > H + 8 || nx < -8 || pAge[i] > 5) {
          pActive[i] = 0;
          activeParticleCount--;
          continue;
        }

        // Check capture into dump truck bed when truck is not tipping
        if (!truck.tipping && pvy[i] > 0 && nx > truck.x - 30 && nx < truck.x + 20 && ny > truck.y - 46 && ny < truck.y - 8) {
          const local = worldToTruckBed(nx, ny);
          if (local.gx >= -1 && local.gx <= BED_W && local.gy >= -5 && local.gy < BED_H) {
            if (depositInTruckBed(clamp(local.gx, 1, BED_W - 2), Math.max(0, local.gy), pMat[i], pShade[i])) {
              pActive[i] = 0;
              activeParticleCount--;
              continue;
            }
          }
        }

        // Check collision with world sand grid
        const gx = Math.round(nx);
        const gy = Math.round(ny);
        if (gx >= 2 && gx < W - 2 && gy >= 2 && gy < H - 1) {
          const hit = grid[idx(gx, gy)];
          if (hit !== MAT.EMPTY) {
            if (hit === MAT.WATER && pMat[i] !== MAT.WATER) {
              waterSplashThisTick++;
              // Slow down and sink into water
              depositInGrid(px[i], py[i], pMat[i] === MAT.SAND ? MAT.WET_SAND : pMat[i], pShade[i]);
              pActive[i] = 0;
              activeParticleCount--;
              continue;
            }
            if (pMat[i] === MAT.WATER && hit === MAT.WATER) {
              depositInGrid(px[i], py[i], MAT.WATER, pShade[i]);
              pActive[i] = 0;
              activeParticleCount--;
              continue;
            }
            // Gravel bounces slightly if moving fast
            if (pMat[i] === MAT.GRAVEL && Math.abs(pvy[i]) > 55 && pAge[i] < 0.8) {
              pvy[i] = -pvy[i] * 0.25;
              pvx[i] = pvx[i] * 0.45 + (rand() - 0.5) * 18;
              px[i] = px[i];
              py[i] = py[i] - 1;
              continue;
            }
            // Deposit back into sand CA!
            depositInGrid(px[i], py[i], pMat[i], pShade[i]);
            pActive[i] = 0;
            activeParticleCount--;
            continue;
          }
        }

        px[i] = nx;
        py[i] = ny;
      }
    }

    // Forward kinematics of excavator arm
    function updateExcavatorKinematics() {
      const c = Math.cos(exc.pitch);
      const s = Math.sin(exc.pitch);
      const baseY = exc.y + exc.suspY;
      exc.pivotX = exc.x + exc.boomPivotOx * c - exc.boomPivotOy * s;
      exc.pivotY = baseY + exc.boomPivotOx * s + exc.boomPivotOy * c;

      const worldBoom = exc.boomAngle + exc.pitch;
      exc.elbowX = exc.pivotX + Math.cos(worldBoom) * exc.L1;
      exc.elbowY = exc.pivotY + Math.sin(worldBoom) * exc.L1;

      const worldStick = worldBoom + exc.stickAngle;
      exc.wristX = exc.elbowX + Math.cos(worldStick) * exc.L2;
      exc.wristY = exc.elbowY + Math.sin(worldStick) * exc.L2;

      // Bucket tip (teeth) offset from wrist
      const tipDist = 11.5;
      const tipAng = exc.bucketAngle + 0.35;
      exc.tipX = exc.wristX + Math.cos(tipAng) * tipDist;
      exc.tipY = exc.wristY + Math.sin(tipAng) * tipDist;
    }

    // 2-bone analytical IK for boom & stick
    function solveArmIK(tx, ty) {
      // Aim wrist slightly behind target so the bucket teeth reach the finger!
      const dx0 = tx - exc.pivotX;
      const dy0 = ty - exc.pivotY;
      const d0 = Math.hypot(dx0, dy0) || 1;
      const maxReach = exc.L1 + exc.L2 - 1.5;
      const minReach = Math.abs(exc.L1 - exc.L2) + 8;
      const d = clamp(d0, minReach, maxReach);
      const ux = dx0 / d0;
      const uy = dy0 / d0;

      // Keep target in front/overhead of excavator (prevent arm folding back through cab)
      const relX = ux * d;
      const relY = uy * d;
      const clampedX = Math.max(-6, relX);
      const cd = clamp(Math.hypot(clampedX, relY), minReach, maxReach);
      const baseAng = Math.atan2(relY, clampedX);

      // Law of cosines (elbow-up configuration: boom bends upward, stick bends down)
      const cosBoomOff = clamp((exc.L1 * exc.L1 + cd * cd - exc.L2 * exc.L2) / (2 * exc.L1 * cd), -1, 1);
      const boomOff = Math.acos(cosBoomOff);
      const worldBoom = baseAng - boomOff;

      const cosStick = clamp((exc.L1 * exc.L1 + exc.L2 * exc.L2 - cd * cd) / (2 * exc.L1 * exc.L2), -1, 1);
      const stickRel = Math.PI - Math.acos(cosStick);

      // Convert to chassis-relative with realistic hydraulic joint limits
      const targetBoom = clamp(worldBoom - exc.pitch, -1.75, 0.35);
      const targetStick = clamp(stickRel, 0.45, 2.55);
      return { targetBoom, targetStick };
    }

    // Step excavator driving, suspension, hydraulics, scooping & dumping
    function stepExcavator(dt) {
      if (exc.clunkCooldown > 0) exc.clunkCooldown -= dt;

      // 1. Track driving with momentum & bulldozing
      const maxSpeed = 38;
      const accel = 115;
      const friction = 130;
      const prevVx = exc.vx;

      if (exc.driveInput !== 0) {
        exc.vx = clamp(exc.vx + exc.driveInput * accel * dt, -maxSpeed, maxSpeed);
      } else {
        if (Math.abs(exc.vx) <= friction * dt) exc.vx = 0;
        else exc.vx -= Math.sign(exc.vx) * friction * dt;
      }

      const nextX = clamp(exc.x + exc.vx * dt, 30, 220);
      if (nextX !== exc.x + exc.vx * dt) {
        // Gentle bumper bounce at pit boundaries or near dump truck
        exc.vx = -exc.vx * 0.25;
      }
      const movedX = nextX - exc.x;
      exc.x = nextX;
      exc.trackPhase += movedX * 0.42;

      // Keep drag target moving smoothly with excavator when driving without dragging
      if (!exc.dragging) {
        exc.targetX = clamp(exc.targetX + movedX, 30, W - 8);
      }

      // Bulldoze loose sand right in front/rear of tracks so treads glide smoothly over piles
      if (Math.abs(exc.vx) > 3) {
        const dir = Math.sign(exc.vx);
        const frontX = Math.round(exc.x + dir * 20);
        const baseGround = Math.round(exc.y);
        for (let y = baseGround - 12; y < baseGround - 2; y++) {
          for (let dx = -2; dx <= 2; dx++) {
            const sx = frontX + dx;
            if (sx > 2 && sx < W - 2 && y > 4 && y < H - 2) {
              const m = grid[idx(sx, y)];
              if (m !== MAT.EMPTY && m !== MAT.BEDROCK && m !== MAT.WATER) {
                const sh = shade[idx(sx, y)];
                grid[idx(sx, y)] = MAT.EMPTY;
                spawnParticle(sx, y - 1, dir * (16 + rand() * 18), -18 - rand() * 20, m === MAT.GRASS ? MAT.DIRT : m, sh);
              }
            }
          }
        }
        if (rand() < 0.35) {
          spawnPuff(exc.x - dir * 16, exc.y - 2, -dir * (6 + rand() * 8), -6 - rand() * 8, 2.5 + rand() * 2, "rgba(180,155,120,0.45)", 0.45);
        }
      }

      // 2. Terrain height & slope under left and right treads
      const gRear = clamp(sampleGroundY(exc.x - 14), SURFACE_Y - 16, SURFACE_Y + 26);
      const gFront = clamp(sampleGroundY(exc.x + 14), SURFACE_Y - 16, SURFACE_Y + 26);
      const targetGroundY = (gRear + gFront) * 0.5;
      const targetSlope = clamp(Math.atan2(gFront - gRear, 28), -0.24, 0.24);

      // Smoothly settle chassis vertical base toward terrain
      const dyGround = targetGroundY - exc.y;
      exc.y += clamp(dyGround, -35 * dt, 45 * dt);

      // 3. Calculate current bucket load weight (grains + boulders/treasures)
      let massSum = 0;
      for (let i = 0; i < exc.grains.length; i++) {
        massSum += MAT_MASS[exc.grains[i].mat];
      }
      for (let i = 0; i < bodies.length; i++) {
        if (bodies[i].inBucket) massSum += bodies[i].mass * 55;
      }
      exc.loadMass = clamp(massSum / 140, 0, 1.85);
      exc.loadRatio = clamp(exc.grains.length / exc.maxGrains + (bodies.some(b => b.inBucket) ? 0.35 : 0), 0, 1);

      // 4. Solve 2-bone IK + damped hydraulic spring physics
      const { targetBoom, targetStick } = solveArmIK(exc.targetX, exc.targetY);

      // Inertia increases with bucket load & digging resistance!
      const inertia = 1 + exc.loadMass * 0.72 + exc.digResistance * 1.1;
      const stiff = 68 / inertia;
      const damp = 12.5 / Math.sqrt(inertia);

      const boomErr = wrapAngle(targetBoom - exc.boomAngle);
      const stickErr = wrapAngle(targetStick - exc.stickAngle);
      const boomAcc = clamp(boomErr * stiff - exc.boomVel * damp, -22, 22);
      const stickAcc = clamp(stickErr * (stiff * 1.15) - exc.stickVel * damp, -26, 26);

      exc.boomVel = clamp(exc.boomVel + boomAcc * dt, -3.6 / Math.sqrt(inertia), 3.6 / Math.sqrt(inertia));
      exc.stickVel = clamp(exc.stickVel + stickAcc * dt, -4.4 / Math.sqrt(inertia), 4.4 / Math.sqrt(inertia));

      exc.boomAngle = clamp(exc.boomAngle + exc.boomVel * dt, -1.78, 0.42);
      exc.stickAngle = clamp(exc.stickAngle + exc.stickVel * dt, 0.42, 2.58);
      exc.hydraulicSpeed = Math.abs(exc.boomVel) + Math.abs(exc.stickVel);

      // 5. Smart bucket angle + manual dump override
      const overTruck = (
        !truck.tipping &&
        exc.wristX > truck.x - 26 && exc.wristX < truck.x + 18 &&
        exc.wristY > truck.y - 72 && exc.wristY < truck.y - 16
      );
      if (overTruck && exc.loadRatio > 0.04) {
        exc.autoDumpTimer += dt;
      } else {
        exc.autoDumpTimer = Math.max(0, exc.autoDumpTimer - dt * 3);
      }

      let targetBucketAng;
      if (exc.dumpHeld || exc.autoDumpTimer > 0.24) {
        // Tip bucket forward/down to pour!
        targetBucketAng = 1.65;
      } else if (exc.dragging && exc.tipVy > 8 && exc.wristY > SURFACE_Y - 12) {
        // Moving down into sand -> angle teeth down to bite!
        targetBucketAng = 0.72;
      } else if (exc.dragging && exc.tipVx < -8 && exc.wristY > SURFACE_Y - 10) {
        // Pulling back toward excavator -> curl bucket to scoop!
        targetBucketAng = -0.35;
      } else if (exc.loadRatio > 0.05) {
        // Carrying a load -> keep level/slightly curled up so sand rides nicely
        targetBucketAng = -0.18;
      } else {
        // Neutral ready-to-dig posture
        targetBucketAng = 0.28;
      }

      const bErr = wrapAngle(targetBucketAng - exc.bucketAngle);
      const bStiff = exc.dumpHeld ? 95 : 58;
      exc.bucketVel += (bErr * bStiff - exc.bucketVel * 11) * dt;
      exc.bucketAngle = clamp(exc.bucketAngle + exc.bucketVel * dt, -0.75, 1.9);

      // 6. Chassis suspension & counterweight pitch from arm lever + load + drive accel!
      const driveAcc = (exc.vx - prevVx) / Math.max(dt, 0.001);
      const leverArm = (exc.wristX - exc.x) / 70; // ~0.3 to 1.35
      const loadTorque = leverArm * (0.045 + exc.loadMass * 0.145);
      const accelTorque = -driveAcc * 0.00055 - boomAcc * 0.0045;
      const desiredPitch = clamp(targetSlope + loadTorque + accelTorque, -0.22, 0.25);

      exc.pitchV += ((desiredPitch - exc.pitch) * 42 - exc.pitchV * 7.5) * dt;
      exc.pitch = clamp(exc.pitch + exc.pitchV * dt, -0.25, 0.28);

      // Vertical spring suspension bounce
      const loadSquat = exc.loadMass * 1.8;
      exc.suspVy += ((loadSquat - exc.suspY) * 65 - exc.suspVy * 8.5) * dt;
      exc.suspY = clamp(exc.suspY + exc.suspVy * dt, -4.5, 4.5);

      // 7. Recompute forward kinematics & bucket tip velocity
      exc.prevTipX = exc.tipX;
      exc.prevTipY = exc.tipY;
      updateExcavatorKinematics();
      exc.tipVx = (exc.tipX - exc.prevTipX) / Math.max(dt, 0.001);
      exc.tipVy = (exc.tipY - exc.prevTipY) / Math.max(dt, 0.001);

      // 8. Bucket <-> Sand interaction (carve, scoop, bulldoze, spill/dump!)
      interactBucketWithSand(dt);

      // Subtle engine/digging vibration (renderer checks reducedMotion)
      const vibeMag = Math.min(1.4, exc.scrapeIntensity * 1.1);
      exc.vibeX = (rand() - 0.5) * vibeMag;
      exc.vibeY = (rand() - 0.5) * vibeMag;
    }

    function interactBucketWithSand(dt) {
      const tipSpeed = Math.hypot(exc.tipVx, exc.tipVy);
      const isTipping = exc.bucketAngle > 0.92;
      const bucketCx = (exc.wristX + exc.tipX) * 0.5;
      const bucketCy = (exc.wristY + exc.tipY) * 0.5 + 2;
      const scoopRadius = 9.5;

      let carvedCount = 0;
      let dragAccum = 0;
      let hitBedrock = false;

      // Carve / scoop cells inside bucket sweep volume (always when moving or pushing into sand)
      const minX = clamp(Math.floor(bucketCx - scoopRadius), 2, W - 3);
      const maxX = clamp(Math.ceil(bucketCx + scoopRadius), 2, W - 3);
      const minY = clamp(Math.floor(bucketCy - scoopRadius), 2, H - 2);
      const maxY = clamp(Math.ceil(bucketCy + scoopRadius), 2, H - 2);

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dx = x - bucketCx;
          const dy = y - bucketCy;
          if (dx * dx + dy * dy > scoopRadius * scoopRadius) continue;

          const i = idx(x, y);
          const m = grid[i];
          if (m === MAT.EMPTY) continue;
          if (m === MAT.BEDROCK) {
            hitBedrock = true;
            continue;
          }

          const sh = shade[i];
          const storedMat = (m === MAT.GRASS) ? MAT.DIRT : m;
          grid[i] = MAT.EMPTY;
          carvedCount++;
          dragAccum += MAT_DRAG[m];

          // Water splashes excitedly!
          if (m === MAT.WATER) {
            waterSplashThisTick++;
            if (rand() < 0.65) {
              spawnParticle(x, y - 1, exc.tipVx * 0.45 + (rand() - 0.5) * 32, exc.tipVy * 0.4 - 14 - rand() * 24, MAT.WATER, sh);
            } else if (!isTipping && exc.grains.length < exc.maxGrains) {
              exc.grains.push({ mat: MAT.WATER, shade: sh });
            }
            continue;
          }

          // Scoop into bucket if not tipping and space remains, otherwise displace with momentum!
          if (!isTipping && exc.grains.length < exc.maxGrains && rand() < 0.86) {
            exc.grains.push({ mat: storedMat, shade: sh });
          } else {
            // Displaced / bulldozed grains fly off with bucket momentum
            const flingX = exc.tipVx * 0.55 + (rand() - 0.5) * 28;
            const flingY = Math.min(-8, exc.tipVy * 0.45 - 12 - rand() * 22);
            spawnParticle(x, y - 1, flingX, flingY, storedMat, sh);
          }
        }
      }

      if (hitBedrock && tipSpeed > 18 && exc.clunkCooldown <= 0) {
        exc.clunkCooldown = 0.35;
        exc.boomVel *= -0.35;
        exc.stickVel *= -0.35;
        exc.suspVy += 5;
        if (cb.onClunk) cb.onClunk(0.7);
      }

      // Smooth resistance & scrape feedback
      const targetRes = clamp(dragAccum / 24, 0, 1.5);
      exc.digResistance = lerp(exc.digResistance, targetRes, Math.min(1, dt * 14));
      exc.scrapeIntensity = lerp(exc.scrapeIntensity, clamp(carvedCount / 14, 0, 1.2), Math.min(1, dt * 16));

      if (carvedCount > 5 && rand() < 0.45) {
        spawnPuff(exc.tipX, exc.tipY, exc.tipVx * 0.2 + (rand() - 0.5) * 14, -10 - rand() * 14, 2.5 + rand() * 2.5, "rgba(190,155,105,0.4)", 0.45);
      }

      // Big scoop celebration trigger (once per big load!)
      if (exc.grains.length > 95 && !exc.bigScoopSpoken && exc.wristY < SURFACE_Y - 12) {
        exc.bigScoopSpoken = true;
        if (cb.onBigScoop) cb.onBigScoop();
      }
      if (exc.grains.length < 18) {
        exc.bigScoopSpoken = false;
      }

      // Pouring / spilling from bucket based on tilt angle!
      // Allowed capacity drops smoothly from maxGrains (at angle <= 0.45) to 0 (at angle >= 1.25)
      const spillT = clamp((exc.bucketAngle - 0.45) / 0.8, 0, 1);
      const allowed = Math.round(exc.maxGrains * (1 - spillT));
      const excess = exc.grains.length - allowed;

      if (excess > 0) {
        // Pour rate scales with how far open the bucket is
        const pourPerTick = Math.min(excess, Math.max(2, Math.ceil((2 + spillT * 11) * (dt * 60))));
        // Release held rigid bodies when tilted open!
        if (spillT > 0.45) {
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.inBucket) {
              b.inBucket = false;
              b.x = exc.tipX;
              b.y = exc.tipY + 2;
              b.vx = exc.tipVx * 0.65 + Math.cos(exc.bucketAngle) * 12;
              b.vy = exc.tipVy * 0.55 + 8;
              b.av = (rand() - 0.5) * 5;
            }
          }
        }

        for (let k = 0; k < pourPerTick; k++) {
          const g = exc.grains.pop();
          if (!g) break;
          // Pour from bucket lip with REAL bucket momentum!
          const lipX = exc.tipX + (rand() - 0.5) * 4.5;
          const lipY = exc.tipY + (rand() - 0.5) * 3.5;
          const vx = exc.tipVx * 0.62 + (rand() - 0.5) * 16 + Math.cos(exc.bucketAngle) * 8;
          const vy = exc.tipVy * 0.52 + 6 + rand() * 14;
          spawnParticle(lipX, lipY, vx, vy, g.mat, g.shade);
        }
      }
    }

    // Sample the sand surface height at column x, starting from startY downward
    function findSurfaceBelow(x, startY) {
      const ix = clamp(Math.round(x), 2, W - 3);
      const y0 = clamp(Math.round(startY), 2, BEDROCK_Y);
      // If startY itself is inside solid sand, scan slightly upward to find the local top surface
      if (isSolid(ix, y0)) {
        for (let y = y0; y >= Math.max(2, y0 - 10); y--) {
          if (!isSolid(ix, y)) return y + 1;
        }
        return y0;
      }
      for (let y = y0; y <= BEDROCK_Y; y++) {
        if (isSolid(ix, y)) return y;
      }
      return BEDROCK_Y;
    }

    // Measure ground floor & slope right beneath a rigid body
    function sampleBodyFloor(b) {
      const span = b.r * 0.55;
      const startY = b.y + b.r * 0.25;
      const yL = findSurfaceBelow(b.x - span, startY);
      const yC = findSurfaceBelow(b.x, startY);
      const yR = findSurfaceBelow(b.x + span, startY);
      // Use the median/firmest support height so a single stray grain doesn't jitter the body
      const sorted = [yL, yC, yR].sort((a, c) => a - c);
      const floorY = (sorted[0] + sorted[1]) * 0.5;
      const slope = (yR - yL) / Math.max(2, span * 2);
      return { floorY, slope, yL, yC, yR };
    }

    // Step rigid bodies (boulders & buried treasures) — calm floor-clamped settling (zero jitter/bouncing!)
    function stepBodies(dt) {
      const bucketCx = (exc.wristX + exc.tipX) * 0.5;
      const bucketCy = (exc.wristY + exc.tipY) * 0.5 + 2;
      const canScoopBody = exc.bucketAngle < 0.85;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];

        // Mole happy wiggle when discovered
        if (b.type === "mole" && b.discovered) {
          b.waveTimer += dt;
        }

        // Riding inside excavator bucket
        if (b.inBucket) {
          b.sleeping = false;
          b.sleepTimer = 0;
          b.x = lerp(b.x, bucketCx, Math.min(1, dt * 24));
          b.y = lerp(b.y, bucketCy - 1, Math.min(1, dt * 24));
          b.vx = exc.tipVx;
          b.vy = exc.tipVy;
          b.angle = lerp(b.angle, exc.bucketAngle * 0.5, Math.min(1, dt * 12));
          continue;
        }

        // Riding inside dump truck bed
        if (b.inTruck) {
          b.sleeping = false;
          b.sleepTimer = 0;
          if (truck.tipping && truck.tipAngle > 0.35) {
            b.inTruck = false;
            const wp = truckBedToWorld(b.truckOx, b.truckOy);
            b.x = wp.x;
            b.y = wp.y;
            b.vx = 38 + rand() * 20;
            b.vy = -6 + rand() * 14;
            b.av = 4 + rand() * 4;
          } else {
            const wp = truckBedToWorld(b.truckOx, b.truckOy);
            b.x = wp.x;
            b.y = wp.y;
            b.angle = truck.tipAngle + truck.tilt;
          }
          continue;
        }

        const distBucket = Math.hypot(b.x - bucketCx, b.y - bucketCy);

        // Embedded underground check
        if (b.buried) {
          let coverCount = 0;
          const sampleR = b.r + 2;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            if (isSolid(Math.round(b.x + Math.cos(ang) * sampleR), Math.round(b.y + Math.sin(ang) * sampleR))) coverCount++;
          }
          let topCover = 0;
          for (let dx = -Math.round(b.r); dx <= Math.round(b.r); dx += 2) {
            if (isSolid(Math.round(b.x + dx), Math.round(b.y - b.r - 1))) topCover++;
          }
          if (topCover <= 1 || coverCount <= 4 || distBucket < b.r + 9) {
            b.buried = false;
            b.sleeping = false;
            b.sleepTimer = 0;
            b.vx = 0;
            b.vy = -8;
            // Gently clear sand overlapping the body itself so it unsticks cleanly without catapulting!
            const cr = Math.ceil(b.r);
            for (let dy = -cr; dy <= Math.floor(b.r * 0.5); dy++) {
              for (let dx = -cr; dx <= cr; dx++) {
                if (dx * dx + dy * dy <= b.r * b.r) {
                  const gx = Math.round(b.x + dx), gy = Math.round(b.y + dy);
                  if (gx > 1 && gx < W - 2 && gy > 1 && gy < H - 1 && grid[idx(gx, gy)] !== MAT.BEDROCK) {
                    grid[idx(gx, gy)] = MAT.EMPTY;
                  }
                }
              }
            }
            if (!b.discovered) {
              b.discovered = true;
              if (b.kind === "treasure" && cb.onTreasureFound) {
                cb.onTreasureFound(b);
              } else if (b.kind === "boulder" && cb.onClunk) {
                cb.onClunk(0.55);
              }
            }
          } else {
            continue;
          }
        }

        // Bucket scooping / nudging wakes sleeping bodies immediately
        if (distBucket < b.r + 9.5) {
          b.sleeping = false;
          b.sleepTimer = 0;
          const alreadyHolding = bodies.filter(x => x.inBucket).length;
          if (canScoopBody && alreadyHolding < 2 && distBucket < b.r + 7.2 && exc.bucketAngle < 0.72) {
            b.inBucket = true;
            exc.suspVy += b.mass * 4;
            if (cb.onClunk) cb.onClunk(0.5);
            continue;
          } else if (distBucket > 0.1) {
            const nx = (b.x - bucketCx) / distBucket;
            const ny = (b.y - bucketCy) / distBucket;
            const push = 12 / Math.max(0.55, b.mass);
            b.vx = clamp(lerp(b.vx, exc.tipVx * 0.38 + nx * push, 0.35), -58, 58);
            b.vy = clamp(lerp(b.vy, exc.tipVy * 0.32 + ny * push - 3, 0.35), -52, 72);
            b.av = clamp(b.av + (rand() - 0.5) * 1.5, -4, 4);
            if (exc.clunkCooldown <= 0) {
              exc.clunkCooldown = 0.32;
              if (cb.onClunk) cb.onClunk(0.6);
            }
          }
        }

        // Sleeping bodies stay 100% rock-steady unless sand directly underneath drops >= 2 cells!
        if (b.sleeping) {
          if (b.type === "mole") b.angle = lerp(b.angle, 0, Math.min(1, dt * 8));
          const { floorY } = sampleBodyFloor(b);
          if (floorY < (b.restFloorY || floorY) + 2.0) {
            continue;
          }
          b.sleeping = false;
          b.sleepTimer = 0;
        }

        // Check landing inside dump truck bed!
        if (!truck.tipping && b.vy > -5 && b.x > truck.x - 28 && b.x < truck.x + 18 && b.y > truck.y - 44 && b.y < truck.y - 8) {
          const loc = worldToTruckBed(b.x, b.y);
          if (loc.gx >= 2 && loc.gx < BED_W - 2 && loc.gy >= -3 && loc.gy < BED_H) {
            b.inTruck = true;
            b.truckOx = clamp(loc.gx, 5, BED_W - 6);
            b.truckOy = clamp(BED_H - 6 - (truck.loadRatio * 10), 4, BED_H - 5);
            truck.suspVy += b.mass * 12;
            truck.tiltV += (b.truckOx - BED_W * 0.5) * 0.008;
            truck.grainCount = Math.min(truck.capacity + 40, truck.grainCount + Math.round(b.mass * 45));
            if (cb.onClunk) cb.onClunk(0.9);
            continue;
          }
        }

        // Gravity & air drag
        b.vy += 175 * dt;
        b.vx *= (1 - 1.8 * dt);
        b.av *= (1 - 4.0 * dt);

        // Horizontal movement with clean side-wall stop (no wall bouncing!)
        const nextX = b.x + b.vx * dt;
        if (Math.abs(b.vx) > 0.2) {
          const sideX = Math.round(nextX + Math.sign(b.vx) * b.r);
          if (isSolid(sideX, Math.round(b.y)) && isSolid(sideX, Math.round(b.y - b.r * 0.35))) {
            b.vx = 0;
          } else {
            b.x = nextX;
          }
        }
        b.y += b.vy * dt;
        b.angle += b.av * dt;

        // World boundary clamps
        if (b.x > W + 14 || b.y > H + 14) {
          if (b.kind === "boulder") {
            b.x = -100; b.y = -100; b.vx = 0; b.vy = 0; b.sleeping = true;
          } else {
            b.x = 165; b.y = 40; b.vx = -10; b.vy = 0;
          }
          continue;
        }
        if (b.x < b.r + 3) { b.x = b.r + 3; b.vx = 0; }

        // Clean floor-clamped landing on sand (NEVER catapults upward!)
        const { floorY, slope } = sampleBodyFloor(b);
        const targetY = floorY - b.r + 0.6; // nestle 0.6 cell naturally into soft sand!
        const onGround = b.y >= targetY - 0.5;

        if (b.y >= targetY) {
          if (b.vy > 68) {
            if (cb.onClunk) cb.onClunk(clamp(b.vy / 150, 0.25, 0.7));
            b.y = targetY;
            b.vy = -b.vy * 0.14; // Single small damped thud only on big drops
          } else {
            b.y = targetY;
            b.vy = 0; // Completely inelastic settling — ZERO micro-bouncing!
          }

          // Only slide on genuinely steep slopes (> ~38 deg); otherwise dig into sand and stop!
          if (Math.abs(slope) > 0.78) {
            b.vx += Math.sign(slope) * 45 * dt;
            b.vx *= 0.92;
            b.av = lerp(b.av, b.vx / Math.max(3, b.r), 0.25);
          } else {
            b.vx *= 0.72;
            b.av *= 0.68;
            if (Math.abs(b.vx) < 2.5) b.vx = 0;
            if (Math.abs(b.av) < 0.3) b.av = 0;
          }
          // Mole happily rights itself when resting on sand
          if (b.type === "mole") b.angle = lerp(b.angle, 0, Math.min(1, dt * 8));
        }

        // Fast, rock-solid sleep once resting on sand!
        if (onGround && Math.abs(b.vx) < 2.2 && Math.abs(b.vy) < 2.2) {
          b.sleepTimer += dt;
          if (b.sleepTimer > 0.12) {
            b.vx = 0; b.vy = 0; b.av = 0;
            b.y = targetY;
            b.restFloorY = floorY;
            b.sleeping = true;
          }
        } else {
          b.sleepTimer = 0;
        }
      }

      // Soft horizontal separation between awake bodies (never pushes upward into bouncing!)
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.buried || a.inBucket || a.inTruck || a.x < -20) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (b.buried || b.inBucket || b.inTruck || b.x < -20) continue;
          if (a.sleeping && b.sleeping) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const minD = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const sep = (minD - d) * 0.28;
            if (!a.sleeping) a.x -= nx * sep;
            if (!b.sleeping) b.x += nx * sep;
          }
        }
      }
    }

    // Step dump truck suspension, load tracking, and hydraulic tipping
    function stepTruck(dt) {
      truck.loadRatio = clamp(truck.grainCount / truck.capacity, 0, 1);

      if (truck.honkTimer > 0) truck.honkTimer = Math.max(0, truck.honkTimer - dt);

      // Announce when truck reaches ~85%+ full
      if (truck.loadRatio >= 0.85 && !truck.fullSpoken && !truck.tipping) {
        truck.fullSpoken = true;
        if (cb.onTruckFull) cb.onTruckFull();
      }
      if (truck.loadRatio < 0.25) {
        truck.fullSpoken = false;
      }

      // Spring-damper suspension (sags realistically with heavy load!)
      const targetSusp = truck.loadRatio * 4.4;
      truck.suspVy += ((targetSusp - truck.suspY) * 58 - truck.suspVy * 7.2) * dt;
      truck.suspY = clamp(truck.suspY + truck.suspVy * dt, -3, 6.5);

      const targetTilt = truck.loadRatio * 0.055;
      truck.tiltV += ((targetTilt - truck.tilt) * 48 - truck.tiltV * 7) * dt;
      truck.tilt = clamp(truck.tilt + truck.tiltV * dt, -0.1, 0.14);

      if (!truck.tipping) {
        stepTruckBedCA();
        truck.gateAngle = lerp(truck.gateAngle, 0, Math.min(1, dt * 10));
        return;
      }

      // Tipping sequence!
      if (truck.tipPhase === "raising") {
        truck.tipAngle = Math.min(0.88, truck.tipAngle + 1.15 * dt);
        truck.gateAngle = Math.min(1.15, truck.tipAngle * 1.45);
        pourTruckBed(dt);
        if (truck.tipAngle >= 0.88) {
          truck.tipPhase = "holding";
          truck.tipTimer = 0.75;
        }
      } else if (truck.tipPhase === "holding") {
        pourTruckBed(dt);
        truck.tipTimer -= dt;
        if (truck.tipTimer <= 0 && truck.grainCount <= 0) {
          truck.tipPhase = "lowering";
        } else if (truck.tipTimer < -1.1) {
          // Safety flush any remaining stuck grains
          truck.bedGrid.fill(MAT.EMPTY);
          truck.grainCount = 0;
          truck.tipPhase = "lowering";
        }
      } else if (truck.tipPhase === "lowering") {
        truck.tipAngle = Math.max(0, truck.tipAngle - 1.35 * dt);
        truck.gateAngle = Math.max(0, truck.tipAngle * 1.2);
        if (truck.tipAngle <= 0.001) {
          truck.tipAngle = 0;
          truck.gateAngle = 0;
          truck.tipping = false;
          truck.tipPhase = "idle";
          truck.suspVy += 6.5; // Satisfying rebound clunk!
          if (cb.onClunk) cb.onClunk(0.5);
        }
      }
    }

    // Pour real sand grains out of the raised dump truck bed into the right dump chute!
    function pourTruckBed(dt) {
      if (truck.tipAngle < 0.25) return;
      let toPour = Math.ceil((10 + truck.tipAngle * 24) * (dt * 60));
      const bg = truck.bedGrid;
      const bs = truck.bedShade;

      // Scan from right-most columns (tailgate side) first so the load slides cleanly out!
      for (let x = BED_W - 1; x >= 0 && toPour > 0; x--) {
        for (let y = 0; y < BED_H && toPour > 0; y++) {
          const i = y * BED_W + x;
          const m = bg[i];
          if (m === MAT.EMPTY) continue;
          bg[i] = MAT.EMPTY;
          truck.grainCount = Math.max(0, truck.grainCount - 1);
          const wp = truckBedToWorld(x, y);
          // Slide out right with momentum down the dump chute!
          const speed = 28 + truck.tipAngle * 42 + rand() * 20;
          spawnParticle(wp.x + 2, wp.y, Math.cos(truck.tipAngle) * speed, Math.sin(truck.tipAngle) * speed * 0.45 + 6, m, bs[i]);
          toPour--;
        }
      }
    }

    function triggerTruckTip() {
      if (truck.tipping) return false;
      const hadBigLoad = truck.loadRatio >= 0.45;
      truck.tipping = true;
      truck.tipPhase = "raising";
      truck.honkTimer = 0.5;
      if (hadBigLoad) truck.loadsDumped++;
      if (cb.onTruckTip) cb.onTruckTip(hadBigLoad, truck.loadsDumped);
      return true;
    }

    // Step raincloud / water hose
    function stepRain(dt) {
      if (!rainActive) return;
      rainTimer -= dt;
      if (rainTimer <= 0) {
        rainActive = false;
        return;
      }
      // Drift raincloud playfully across the pit
      rainX = 156 + Math.sin(siteTime * 1.1) * 48;
      const drops = Math.ceil(6 * dt * 60);
      for (let i = 0; i < drops; i++) {
        const dx = rainX + (rand() - 0.5) * 34;
        const dy = 20 + rand() * 6;
        spawnParticle(dx, dy, (rand() - 0.5) * 8, 42 + rand() * 18, MAT.WATER, (85 + rand() * 110) | 0);
      }
    }

    // Step decorative puffs
    function stepPuffs(dt) {
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 4.5 * dt;
        p.life -= dt;
        if (p.life <= 0) puffs.splice(i, 1);
      }
    }

    // Main fixed-timestep simulation tick
    function step(dt) {
      siteTime += dt;
      stepRain(dt);
      stepExcavator(dt);
      stepParticles(dt);
      stepSandCA();
      stepBodies(dt);
      stepTruck(dt);
      stepPuffs(dt);

      // Periodic gentle exhaust puff from excavator stack
      if (rand() < (Math.abs(exc.vx) > 2 || exc.hydraulicSpeed > 0.6 ? 0.16 : 0.04)) {
        const c = Math.cos(exc.pitch), s = Math.sin(exc.pitch);
        const ex = exc.x - 16 * c - (-26) * s;
        const ey = exc.y + exc.suspY - 16 * s + (-26) * c;
        spawnPuff(ex, ey, -5 + (rand() - 0.5) * 5, -14 - rand() * 8, 1.8, "rgba(235,240,245,0.45)", 0.7);
      }
    }

    // Write sand CA grid into a 32-bit pixel buffer (Uint32Array of size W * H)
    function renderSandToBuffer(buf32) {
      const len = W * H;
      for (let i = 0; i < len; i++) {
        const m = grid[i];
        if (m === MAT.EMPTY) {
          buf32[i] = 0;
        } else {
          buf32[i] = COLOR_LUT[m][shade[i]];
        }
      }
    }

    // Tap directly on an uncovered treasure to celebrate / pop it
    function tapWorld(wx, wy) {
      // Check dump truck tap (cab + bed)
      if (wx >= truck.x - 50 && wx <= truck.x + 22 && wy >= truck.y - 38 && wy <= truck.y + 4) {
        triggerTruckTip();
        return { hit: "truck" };
      }
      // Check uncovered treasure tap
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.kind === "treasure" && !b.buried && Math.hypot(wx - b.x, wy - b.y) < b.r + 9) {
          b.sleeping = false;
          b.sleepTimer = 0;
          b.vy = -42;
          b.vx = (rand() - 0.5) * 20;
          b.av = (rand() - 0.5) * 5;
          if (!b.discovered) b.discovered = true;
          if (cb.onTreasureTap) cb.onTreasureTap(b);
          return { hit: "treasure", body: b };
        }
      }
      return { hit: null };
    }

    // Initialize default site
    buildSite(0, false);

    return {
      W, H, SURFACE_Y, BEDROCK_Y, LEFT_PAD_END, TRUCK_LEDGE_X, MAT, MAT_RGB, COLOR_LUT, SITES,
      BED_W, BED_H,
      grid, shade, initialSurfY,
      exc, truck, puffs,
      // Particle arrays exposed for fast canvas drawing
      particles: {
        max: MAX_PARTICLES,
        active: pActive,
        x: px, y: py, mat: pMat, shade: pShade
      },
      getBodies: () => bodies,
      getSite: () => SITES[siteIndex],
      getSiteIndex: () => siteIndex,
      getRain: () => ({ active: rainActive, x: rainX }),
      toggleRain: () => {
        if (rainActive) { rainActive = false; }
        else { rainActive = true; rainTimer = 6.5; }
        return rainActive;
      },
      getStats: () => ({
        movedGrains: movedGrainsThisTick,
        fallingGrains: fallingGrainsThisTick,
        waterSplash: waterSplashThisTick,
        activeParticles: activeParticleCount
      }),
      buildSite,
      dropFreshSand,
      triggerTruckTip,
      tapWorld,
      truckBedToWorld,
      step,
      renderSandToBuffer
    };
  }

  window.ExcavatorSim = { create: createSim, W, H, MAT, MAT_RGB, SITES };
})();
