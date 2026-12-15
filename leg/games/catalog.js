// Catalog of all games in Legekassen (order and appearance in the menu).
// The menu only loads this small file on startup; each game's own .js file is fetched when the child taps its tile.
// The payload inside Game.catalog([...]) is valid JSON so sw.js can also parse the list directly for offline caching.
Game.catalog([
  { "id": "find-animal", "name": "Find dyret", "icon": "🐄", "color": "var(--meadow-deep)" },
  { "id": "balloon-pop", "name": "Ballon-pop", "icon": "🎈", "color": "var(--sky)" },
  { "id": "rocket", "name": "Raketten", "icon": "🚀", "color": "#c9b8ff" },
  { "id": "dino-egg", "name": "Dino-æg", "icon": "🦖", "color": "#ffd6a5" },
  { "id": "fire-truck", "name": "Brandbilen", "icon": "🚒", "color": "#ffb3a7" },
  { "id": "build-monster", "name": "Byg et monster", "icon": "👾", "color": "#ffb3d9" },
  { "id": "animal-orchestra", "name": "Dyre-orkester", "icon": "🎺", "color": "#ffd6a5" },
  { "id": "bathtub", "name": "Badekarret", "icon": "🛁", "color": "var(--sky)" },
  { "id": "bakery", "name": "Bageriet", "icon": "🧁", "color": "#ffd6e5" },
  { "id": "memory-game", "name": "Vendespil", "icon": "🃏", "color": "#cfe8ff" },
  { "id": "caterpillar", "name": "Larven", "icon": "🐛", "color": "#d6f2b8" },
  { "id": "paint", "name": "Mal", "icon": "🎨", "color": "#a8e6dc" },
  { "id": "shape-sorter", "name": "Puttekassen", "icon": "📦", "color": "#ffe9a8" },
  { "id": "roller-track", "name": "Rullebanen", "icon": "🦔", "color": "#c9e7a7", "files": ["games/roller-track-levels.js", "games/roller-track.js"] },
  { "id": "car-wash", "name": "Bilvasken", "icon": "🧼", "color": "#bfe6fb" },
  { "id": "train", "name": "Toget", "icon": "🚂", "color": "#a9c6f2" },
  { "id": "garbage-truck", "name": "Skraldebilen", "icon": "🚛", "color": "#a8e6a3" },
  { "id": "balance-tower", "name": "Vippetårnet", "icon": "⚖️", "color": "#ffd6bf" },
  { "id": "aquarium", "name": "Akvariet", "icon": "🐠", "color": "#a8dcf5" },
  { "id": "bird", "name": "Fuglen", "icon": "🐦", "color": "#bfe3ff" },
  { "id": "pottery-wheel", "name": "Drejeskiven", "icon": "🏺", "color": "#f7c9a3" },
  { "id": "glider", "name": "Svæveren", "icon": "🦊", "color": "#bfe3ff" },
  { "id": "snowman", "name": "Snemanden", "icon": "☃️", "color": "#cfe8ff" },
  { "id": "vet-clinic", "name": "Dyrlægen", "icon": "🩺", "color": "#c8f0e4" },
  { "id": "flashlight", "name": "Lommelygten", "icon": "🔦", "color": "#b8c4f2" },
  { "id": "flower-garden", "name": "Haven", "icon": "🌷", "color": "#d9f2cc" },
  { "id": "soda-maker", "name": "Sodavand", "icon": "🥤", "color": "#ffe4b5" },
  { "id": "ice-cream-shop", "name": "Isboden", "icon": "🍦", "color": "#ffd6ec" },
  { "id": "unicorn-stable", "name": "Enhjørning", "icon": "🦄", "color": "#f5d0fe" }
]);
