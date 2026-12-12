// Levels for Roller Track. Each level is pure data so new levels can be added here without touching the engine.
//
// World is 100 wide by 160 tall; x goes right, y goes DOWN. The hedgehog has radius 5.
// Fields:
//   id        unique key (used to remember apples)           theme  "over" (sunshine) or "under" (underground)
//   start     [x, y] where the hedgehog starts (ignored if there is a sling)
//   elements  list of items on the level (see below)         decor  pure decoration (sun, tree, flower, mushroom, crystal)
//   help      solution: [{type:"cut", from:[x,y], to:[x,y]}] or [{type:"launch", pull:[dx,dy]}]
//             Used by the helper hand AND by the automated test that verifies every level is solvable.
//             Sequential actions can specify a timestamp: {..., t: 1.2} (seconds after start).
//   line      (optional) audio key spoken on start; otherwise "roll-cut" or "roll-launch" is chosen automatically
//
// Elements:
//   {type:"ground", points:[[x,y],...], fill:"down"|"up"|"none", thick:1, hidden:false}
//       a polyline the hedgehog can roll on. "down" = ground below the line, "up" = ceiling above the line,
//       "none" = a thick wall/root. If the line touches x<=0 or x>=100, ground extends to the screen edge.
//       hidden:true = invisible wall. Vertical walls at x=0/x=100 are drawn as thick wooden posts at the edge.
//   {type:"plank", from:[x,y], to:[x,y]}              a wooden plank
//   {type:"trampoline", from:[x,y], to:[x,y], bounce:175}  bounces hedgehog perpendicular to plank; bounce = min speed
//   {type:"rope", anchor:[x,y], slack:1}              rope from anchor to hedgehog; swipe across to cut
//   {type:"sling", x, y}                              leaf/mushroom cap the hedgehog rests on and can be launched from
//   {type:"apple", x, y}                              optional bonus
//   {type:"burrow", x, y, r:8}                        the goal
//
// Check new levels: open the game in a browser and run in the console
//   ROLLER_TRACK_LEVELS.map(b => [b.id, Game.rollerTrack.simulate(b)])
// Every level should return result "home" with its help (and ideally all apples), and "timeout" with no actions.
window.ROLLER_TRACK_LEVELS = [
  {
    id: "cut-1", theme: "over",
    start: [26, 58],
    elements: [
      { type: "ground", fill: "down", points: [[0, 104], [22, 110], [60, 126], [100, 134]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 134], [100, 90]] },
      { type: "rope", anchor: [26, 16] },
      { type: "apple", x: 26, y: 86 },
      { type: "apple", x: 50, y: 114 },
      { type: "burrow", x: 86, y: 124, r: 8 },
    ],
    decor: [{ type: "sun", x: 80, y: 20 }, { type: "tree", x: 8, y: 106 }, { type: "flower", x: 40, y: 117 }, { type: "flower", x: 70, y: 129, color: "#ffd84a" }],
    help: [{ type: "cut", from: [16, 36], to: [36, 36] }],
  },
  {
    id: "launch-1", theme: "over",
    start: [16, 100],
    elements: [
      { type: "ground", fill: "down", points: [[0, 112], [26, 112], [34, 150], [60, 150], [66, 110], [100, 110]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 110], [100, 60]] },
      { type: "sling", x: 16, y: 106 },
      { type: "apple", x: 50, y: 74 },
      { type: "burrow", x: 86, y: 101, r: 8 },
    ],
    decor: [{ type: "sun", x: 18, y: 22 }, { type: "flower", x: 46, y: 150 }, { type: "flower", x: 52, y: 150, color: "#b48cf0" }, { type: "tree", x: 74, y: 110 }],
    help: [{ type: "launch", pull: [-17, 17] }],
  },
  {
    id: "cut-2", theme: "over",
    start: [50, 56],
    elements: [
      { type: "ground", fill: "down", points: [[0, 96], [38, 134], [44, 140], [56, 140], [62, 134], [100, 96]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[0, 96], [0, 6]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 96], [100, 6]] },
      { type: "rope", anchor: [26, 18] },
      { type: "rope", anchor: [74, 18] },
      { type: "apple", x: 74, y: 116 },
      { type: "apple", x: 78, y: 70 },
      { type: "burrow", x: 50, y: 132, r: 8 },
    ],
    decor: [{ type: "sun", x: 50, y: 14 }, { type: "flower", x: 14, y: 106 }, { type: "flower", x: 88, y: 106, color: "#ffd84a" }],
    help: [{ type: "cut", from: [28, 30], to: [44, 40] }, { type: "cut", from: [58, 28], to: [98, 28], t: 1.4 }],
  },
  // First level with a plank: cut the rope and the hedgehog rolls down the ramp
  {
    id: "plank-1", theme: "over",
    start: [30, 52],
    elements: [
      { type: "ground", fill: "down", points: [[0, 150], [100, 150]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 150], [100, 100]] },
      { type: "plank", from: [14, 100], to: [62, 118] },
      { type: "rope", anchor: [30, 12] },
      { type: "apple", x: 30, y: 82 },
      { type: "apple", x: 70, y: 114 },
      { type: "burrow", x: 88, y: 142, r: 8 },
    ],
    decor: [{ type: "sun", x: 80, y: 22 }, { type: "tree", x: 8, y: 150 }, { type: "flower", x: 50, y: 150 }, { type: "flower", x: 94, y: 150, color: "#ffd84a" }],
    help: [{ type: "cut", from: [20, 30], to: [40, 30] }],
  },
  // Zigzag: cut the rope and the hedgehog rolls back and forth down three planks
  {
    id: "zigzag-1", theme: "over",
    start: [20, 32],
    elements: [
      { type: "ground", fill: "down", points: [[0, 150], [100, 150]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[0, 150], [0, 20]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 150], [100, 20]] },
      { type: "plank", from: [8, 48], to: [74, 72] },
      { type: "plank", from: [94, 84], to: [28, 108] },
      { type: "plank", from: [6, 118], to: [62, 136] },
      { type: "rope", anchor: [22, 14] },
      { type: "apple", x: 56, y: 59 },
      { type: "apple", x: 44, y: 95 },
      { type: "burrow", x: 84, y: 142, r: 8 },
    ],
    decor: [{ type: "sun", x: 82, y: 20 }, { type: "flower", x: 30, y: 150 }, { type: "tree", x: 8, y: 150 }, { type: "flower", x: 66, y: 150, color: "#ffd84a" }],
    help: [{ type: "cut", from: [12, 22], to: [32, 22] }],
  },
  // ---- Slightly harder above ground: no invisible borders, you can undershoot or overshoot ----
  {
    id: "launch-3", theme: "over",
    start: [14, 120],
    elements: [
      { type: "ground", fill: "down", points: [[0, 134], [24, 134], [30, 170]] },
      { type: "ground", fill: "down", points: [[48, 170], [52, 112], [100, 112]] },
      { type: "sling", x: 14, y: 130 },
      { type: "apple", x: 48, y: 98 },
      { type: "burrow", x: 84, y: 102, r: 10 },
    ],
    decor: [{ type: "sun", x: 82, y: 22 }, { type: "flower", x: 6, y: 134 }, { type: "tree", x: 64, y: 112 }, { type: "flower", x: 96, y: 112, color: "#ffd84a" }],
    help: [{ type: "launch", pull: [-15, 21] }],
  },
  // Cut the rope and let the trampoline bounce the hedgehog up onto the hill
  {
    id: "cut-5", theme: "over",
    start: [24, 50],
    elements: [
      { type: "ground", fill: "down", points: [[0, 150], [46, 150]] },
      { type: "ground", fill: "down", points: [[46, 150], [46, 96], [100, 96]] },
      { type: "trampoline", from: [12, 104], to: [40, 108], bounce: 175 },
      { type: "rope", anchor: [24, 10] },
      { type: "apple", x: 36, y: 62 },
      { type: "burrow", x: 86, y: 87, r: 10 },
    ],
    decor: [{ type: "sun", x: 82, y: 24 }, { type: "flower", x: 30, y: 150 }, { type: "tree", x: 98, y: 96 }],
    help: [{ type: "cut", from: [14, 30], to: [34, 30] }],
  },
  {
    id: "launch-4", theme: "over",
    start: [14, 120],
    elements: [
      { type: "ground", fill: "down", points: [[0, 132], [100, 132]] },
      { type: "ground", fill: "none", thick: 3, points: [[50, 132], [50, 110]] },
      { type: "sling", x: 14, y: 128 },
      { type: "apple", x: 46, y: 84 },
      { type: "burrow", x: 80, y: 122, r: 10 },
    ],
    decor: [{ type: "sun", x: 20, y: 22 }, { type: "flower", x: 34, y: 132, color: "#b48cf0" }, { type: "flower", x: 92, y: 132 }],
    help: [{ type: "launch", pull: [-10, 23] }],
  },
  // Launch over the hill
  {
    id: "launch-5", theme: "over",
    start: [14, 124],
    elements: [
      { type: "ground", fill: "down", points: [[0, 128], [24, 128], [38, 106], [52, 128], [100, 128]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 128], [100, 70]] },
      { type: "sling", x: 14, y: 124 },
      { type: "apple", x: 40, y: 92 },
      { type: "burrow", x: 70, y: 119, r: 10 },
    ],
    decor: [{ type: "sun", x: 80, y: 22 }, { type: "flower", x: 6, y: 128 }, { type: "flower", x: 60, y: 128, color: "#b48cf0" }, { type: "tree", x: 92, y: 128 }],
    help: [{ type: "launch", pull: [-16, 15] }],
  },
  // Launch onto the trampoline so it bounces over the root and down to the burrow
  {
    id: "launch-6", theme: "over",
    start: [14, 120],
    elements: [
      { type: "ground", fill: "down", points: [[0, 130], [100, 130]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 130], [100, 60]] },
      { type: "trampoline", from: [30, 127], to: [54, 127] },
      { type: "ground", fill: "none", thick: 3, points: [[64, 130], [64, 96]] },
      { type: "sling", x: 14, y: 126 },
      { type: "apple", x: 56, y: 76 },
      { type: "burrow", x: 84, y: 121, r: 10 },
    ],
    decor: [{ type: "sun", x: 20, y: 22 }, { type: "flower", x: 6, y: 130 }, { type: "flower", x: 74, y: 130, color: "#b48cf0" }, { type: "tree", x: 96, y: 130 }],
    help: [{ type: "launch", pull: [-10, 10] }],
  },
  // Chain reaction: cut rope, trampoline bounces hedgehog to plank, rolls back to burrow
  {
    id: "cut-7", theme: "over",
    start: [16, 40],
    elements: [
      { type: "ground", fill: "down", points: [[0, 150], [100, 150]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 150], [100, 40]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[0, 150], [0, 40]] },
      { type: "trampoline", from: [4, 106], to: [30, 114], bounce: 150 },
      { type: "plank", from: [98, 96], to: [58, 114] },
      { type: "rope", anchor: [18, 16] },
      { type: "apple", x: 46, y: 72 },
      { type: "apple", x: 76, y: 66 },
      { type: "burrow", x: 40, y: 142, r: 9 },
    ],
    decor: [{ type: "sun", x: 82, y: 20 }, { type: "flower", x: 20, y: 150 }, { type: "flower", x: 72, y: 150, color: "#b48cf0" }, { type: "tree", x: 60, y: 150 }],
    help: [{ type: "cut", from: [7, 26], to: [27, 26] }],
  },
  // Tricky: second cut needs timing (~1/3 s window), so placed last among sunshine levels
  {
    id: "cut-3", theme: "over",
    start: [24, 60],
    elements: [
      { type: "ground", fill: "down", points: [[58, 170], [60, 118], [100, 118]] },
      { type: "rope", anchor: [8, 12] },
      { type: "rope", anchor: [62, 12] },
      { type: "apple", x: 64, y: 88 },
      { type: "burrow", x: 86, y: 108, r: 10 },
    ],
    decor: [{ type: "sun", x: 84, y: 24 }, { type: "flower", x: 72, y: 118 }, { type: "tree", x: 98, y: 118 }],
    // Cut left rope, let hedgehog swing, then cut right rope on the upswing to the right
    help: [{ type: "cut", from: [1, 15], to: [15, 15], t: 0.3 }, { type: "cut", from: [55, 15], to: [69, 15], t: 0.8 }],
  },
  {
    id: "under-1", theme: "under",
    start: [20, 42],
    elements: [
      { type: "ground", fill: "up", points: [[0, 10], [100, 10]] },
      { type: "ground", fill: "down", points: [[0, 142], [55, 142]] },
      { type: "ground", fill: "none", thick: 2, points: [[55, 142], [55, 106]] },
      { type: "ground", fill: "down", points: [[55, 106], [100, 106]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 106], [100, 10]] },
      { type: "trampoline", from: [8, 128], to: [32, 136] },
      { type: "rope", anchor: [20, 10] },
      { type: "apple", x: 20, y: 100 },
      { type: "apple", x: 58, y: 86 },
      { type: "burrow", x: 86, y: 97, r: 8 },
    ],
    decor: [{ type: "mushroom", x: 40, y: 142 }, { type: "mushroom", x: 66, y: 106, s: .8 }, { type: "crystal", x: 4, y: 142 }, { type: "crystal", x: 94, y: 106, color: "#7fe3ff" }],
    help: [{ type: "cut", from: [12, 24], to: [28, 24] }],
    line: "roll-cut",
  },
  {
    id: "under-2", theme: "under",
    start: [16, 130],
    elements: [
      { type: "ground", fill: "up", points: [[0, 24], [100, 24]] },
      { type: "ground", fill: "down", points: [[0, 140], [100, 140]] },
      { type: "ground", fill: "none", thick: 3, points: [[50, 140], [50, 112]] },
      { type: "sling", x: 16, y: 136 },
      { type: "apple", x: 48, y: 98 },
      { type: "burrow", x: 84, y: 131, r: 8 },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 140], [100, 60]] },
    ],
    decor: [{ type: "mushroom", x: 30, y: 140 }, { type: "mushroom", x: 66, y: 140, s: 1.2 }, { type: "crystal", x: 92, y: 140, color: "#ff9fd0" }],
    help: [{ type: "launch", pull: [-15, 21] }],
  },
  // Ramp leads left: the burrow is on the left this time
  {
    id: "under-5", theme: "under",
    start: [60, 64],
    elements: [
      { type: "ground", fill: "up", points: [[0, 22], [100, 22]] },
      { type: "ground", fill: "down", points: [[0, 144], [100, 144]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 144], [100, 60]] },
      { type: "plank", from: [92, 96], to: [34, 122] },
      { type: "rope", anchor: [60, 22] },
      { type: "apple", x: 46, y: 108 },
      { type: "apple", x: 25, y: 120 },
      { type: "burrow", x: 12, y: 135, r: 8 },
    ],
    decor: [{ type: "mushroom", x: 80, y: 144 }, { type: "crystal", x: 70, y: 144, color: "#ff9fd0" }, { type: "mushroom", x: 40, y: 144, s: 1.2 }],
    help: [{ type: "cut", from: [50, 40], to: [70, 40] }],
  },
  // Underground: zigzag down through the caverns
  {
    id: "under-7", theme: "under",
    start: [80, 36],
    elements: [
      { type: "ground", fill: "up", points: [[0, 12], [100, 12]] },
      { type: "ground", fill: "down", points: [[0, 148], [100, 148]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[0, 148], [0, 12]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 148], [100, 12]] },
      { type: "plank", from: [94, 58], to: [30, 76] },
      { type: "plank", from: [6, 92], to: [72, 110] },
      { type: "apple", x: 44, y: 64 },
      { type: "apple", x: 56, y: 98 },
      { type: "rope", anchor: [80, 12] },
      { type: "burrow", x: 86, y: 139, r: 9 },
    ],
    decor: [{ type: "mushroom", x: 50, y: 148 }, { type: "crystal", x: 94, y: 148, color: "#7fe3ff" }, { type: "mushroom", x: 76, y: 148, s: .8 }],
    help: [{ type: "cut", from: [70, 24], to: [90, 24] }],
  },
  // ---- Slightly harder underground ----
  {
    id: "under-4", theme: "under",
    start: [14, 132],
    elements: [
      { type: "ground", fill: "up", points: [[0, 22], [100, 22]] },
      { type: "ground", fill: "none", thick: 3, points: [[46, 22], [46, 84]] },
      { type: "ground", fill: "down", points: [[0, 140], [30, 140], [33, 170]] },
      { type: "ground", fill: "down", points: [[62, 170], [64, 130], [100, 130]] },
      { type: "sling", x: 14, y: 136 },
      { type: "apple", x: 46, y: 112 },
      { type: "burrow", x: 88, y: 120, r: 10 },
    ],
    decor: [{ type: "mushroom", x: 24, y: 140 }, { type: "crystal", x: 72, y: 130, color: "#7fe3ff" }, { type: "mushroom", x: 80, y: 130, s: .8 }],
    help: [{ type: "launch", pull: [-22, 13] }],
  },
  {
    id: "under-3", theme: "under",
    start: [14, 132],
    elements: [
      { type: "ground", fill: "up", points: [[0, 22], [100, 22]] },
      { type: "ground", fill: "down", points: [[0, 140], [36, 140], [40, 170]] },
      { type: "trampoline", from: [46, 150], to: [64, 150] },
      { type: "ground", fill: "down", points: [[70, 170], [72, 100], [100, 100]] },
      { type: "sling", x: 14, y: 136 },
      { type: "apple", x: 56, y: 110 },
      { type: "burrow", x: 86, y: 90, r: 10 },
    ],
    decor: [{ type: "mushroom", x: 28, y: 140 }, { type: "crystal", x: 4, y: 140, color: "#ff9fd0" }, { type: "mushroom", x: 78, y: 100, s: 1.1 }],
    help: [{ type: "launch", pull: [-7, 13] }],
  },
  // First launch to the LEFT: pull the hedgehog right so it flies left
  {
    id: "under-6", theme: "under",
    start: [80, 146],
    elements: [
      { type: "ground", fill: "up", points: [[0, 22], [100, 22]] },
      { type: "ground", fill: "down", points: [[100, 150], [46, 150]] },
      { type: "ground", fill: "down", points: [[46, 150], [46, 134], [0, 134]] },
      { type: "sling", x: 80, y: 146 },
      { type: "apple", x: 62, y: 118 },
      { type: "burrow", x: 20, y: 125, r: 10 },
    ],
    decor: [{ type: "mushroom", x: 62, y: 150 }, { type: "crystal", x: 96, y: 150, color: "#7fe3ff" }, { type: "mushroom", x: 6, y: 134, s: .8 }],
    help: [{ type: "launch", pull: [11, 20] }],
  },
  // Low ceiling: launch flat across the pit
  {
    id: "under-8", theme: "under",
    start: [14, 132],
    elements: [
      { type: "ground", fill: "up", points: [[0, 96], [100, 96]] },
      { type: "ground", fill: "down", points: [[0, 140], [30, 140], [32, 170]] },
      { type: "ground", fill: "down", points: [[58, 170], [60, 140], [100, 140]] },
      { type: "ground", fill: "none", thick: 1.2, points: [[100, 140], [100, 96]] },
      { type: "sling", x: 14, y: 136 },
      { type: "apple", x: 45, y: 118 },
      { type: "burrow", x: 84, y: 131, r: 10 },
    ],
    decor: [{ type: "mushroom", x: 24, y: 140 }, { type: "crystal", x: 70, y: 140, color: "#ff9fd0" }, { type: "mushroom", x: 94, y: 140, s: .8 }],
    help: [{ type: "launch", pull: [-21, 9] }],
  },
  // Two ropes: cut the right one, swing left, and cut the other so the hedgehog lands on the ledge
  {
    id: "under-9", theme: "under",
    start: [70, 70],
    elements: [
      { type: "ground", fill: "up", points: [[0, 12], [100, 12]] },
      { type: "ground", fill: "down", points: [[0, 104], [36, 104], [40, 170]] },
      { type: "rope", anchor: [92, 12] },
      { type: "rope", anchor: [40, 12] },
      { type: "apple", x: 48, y: 79 },
      { type: "burrow", x: 14, y: 95, r: 10 },
    ],
    decor: [{ type: "mushroom", x: 28, y: 104 }, { type: "crystal", x: 4, y: 104, color: "#7fe3ff" }],
    // Wait until the hedgehog has swung across (at least ~0.6 s) before cutting the second rope
    help: [{ type: "cut", from: [85, 15], to: [99, 15], t: 0.3 }, { type: "cut", from: [33, 15], to: [47, 15], t: 1.3 }],
  },
];
