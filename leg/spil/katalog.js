// Katalog over alle spil i Legekassen (rækkefølge og udseende i menuen).
// Menuen indlæser kun denne lille fil ved opstart; hvert spils egen .js-fil hentes først, når barnet trykker på flisen.
// Formatet inde i Spil.katalog([...]) er gyldig JSON, så sw.js også kan læse listen direkte til offline-caching.
Spil.katalog([
  { "id": "find-dyret", "navn": "Find dyret", "ikon": "🐄", "farve": "var(--meadow-deep)" },
  { "id": "ballon-pop", "navn": "Ballon-pop", "ikon": "🎈", "farve": "var(--sky)" },
  { "id": "raketten", "navn": "Raketten", "ikon": "🚀", "farve": "#c9b8ff" },
  { "id": "dino-aeg", "navn": "Dino-æg", "ikon": "🦖", "farve": "#ffd6a5" },
  { "id": "brandbilen", "navn": "Brandbilen", "ikon": "🚒", "farve": "#ffb3a7" },
  { "id": "byg-monster", "navn": "Byg et monster", "ikon": "👾", "farve": "#ffb3d9" },
  { "id": "dyre-orkester", "navn": "Dyre-orkester", "ikon": "🎺", "farve": "#ffd6a5" },
  { "id": "badekarret", "navn": "Badekarret", "ikon": "🛁", "farve": "var(--sky)" },
  { "id": "bageriet", "navn": "Bageriet", "ikon": "🧁", "farve": "#ffd6e5" },
  { "id": "vendespil", "navn": "Vendespil", "ikon": "🃏", "farve": "#cfe8ff" },
  { "id": "larven", "navn": "Larven", "ikon": "🐛", "farve": "#d6f2b8" },
  { "id": "mal", "navn": "Mal", "ikon": "🎨", "farve": "#a8e6dc" },
  { "id": "puttekassen", "navn": "Puttekassen", "ikon": "📦", "farve": "#ffe9a8" },
  { "id": "rullebanen", "navn": "Rullebanen", "ikon": "🦔", "farve": "#c9e7a7", "filer": ["spil/rullebanen-baner.js", "spil/rullebanen.js"] },
  { "id": "bilvasken", "navn": "Bilvasken", "ikon": "🧼", "farve": "#bfe6fb" },
  { "id": "toget", "navn": "Toget", "ikon": "🚂", "farve": "#a9c6f2" },
  { "id": "skraldebilen", "navn": "Skraldebilen", "ikon": "🚛", "farve": "#a8e6a3" },
  { "id": "vippetaarn", "navn": "Vippetårnet", "ikon": "⚖️", "farve": "#ffd6bf" },
  { "id": "akvariet", "navn": "Akvariet", "ikon": "🐠", "farve": "#a8dcf5" },
  { "id": "fuglen", "navn": "Fuglen", "ikon": "🐦", "farve": "#bfe3ff" },
  { "id": "drejeskiven", "navn": "Drejeskiven", "ikon": "🏺", "farve": "#f7c9a3" },
  { "id": "svaeveren", "navn": "Svæveren", "ikon": "🦊", "farve": "#bfe3ff" },
  { "id": "snemanden", "navn": "Snemanden", "ikon": "☃️", "farve": "#cfe8ff" },
  { "id": "dyrlaegen", "navn": "Dyrlægen", "ikon": "🩺", "farve": "#c8f0e4" },
  { "id": "lommelygten", "navn": "Lommelygten", "ikon": "🔦", "farve": "#b8c4f2" },
  { "id": "blomsterhaven", "navn": "Haven", "ikon": "🌷", "farve": "#d9f2cc" },
  { "id": "sodavand", "navn": "Sodavand", "ikon": "🥤", "farve": "#ffe4b5" },
  { "id": "isboden", "navn": "Isboden", "ikon": "🍦", "farve": "#ffd6ec" }
]);
