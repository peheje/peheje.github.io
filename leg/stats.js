// Statistics for adults: which games are opened and how long they are played.
// Hold the menu heading "Hvad vil du spille?" for 1.5 seconds to open it (on desktop: type "voksen").
// Time is only counted while the page is visible and a tap happened within the last 2 minutes
// (so an idle iPad isn't counted). Everything is stored locally on the device (lk-stats).
(function () {
  const KEY = "lk-stats", TICK = 5, PAUSE_AFTER = 120000;
  const dayKey = d => d.toLocaleDateString("sv-SE"); // YYYY-MM-DD in local time

  function loadStats() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.games && d.days) return d;
    } catch (e) {}
    return { games: {}, days: {} };
  }
  let data = loadStats();
  function saveStats() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  const entry = id => (data.games[id] = data.games[id] || { opened: 0, sec: 0, last: 0 });

  /* ---------- Tracking: hooked into game start and stop via Game.onGame ---------- */
  let active = null, lastTouch = Date.now();
  Game.onGame("start", g => {
    active = g; lastTouch = Date.now();
    const p = entry(g.id); p.opened++; p.last = Date.now(); saveStats();
  });
  Game.onGame("stop", () => { active = null; });
  addEventListener("pointerdown", () => { lastTouch = Date.now(); }, true);
  setInterval(() => {
    if (!active || document.hidden || Date.now() - lastTouch > PAUSE_AFTER) return;
    entry(active.id).sec += TICK;
    const day = dayKey(new Date());
    data.days[day] = (data.days[day] || 0) + TICK;
    // Keep only the last 60 days
    const cutoff = dayKey(new Date(Date.now() - 60 * 864e5));
    Object.keys(data.days).forEach(k => { if (k < cutoff) delete data.days[k]; });
    saveStats();
  }, TICK * 1000);

  /* ---------- Adult panel UI (user-facing text stays in Danish) ---------- */
  Game.css("css-stats", `
    .st{position:fixed;inset:0;z-index:60;overflow:auto;background:var(--meadow);color:var(--ink);font-family:var(--display);
      padding:calc(16px + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));
      box-sizing:border-box;-webkit-user-select:text;user-select:text}
    .st-in{max-width:760px;margin:0 auto}
    .st h2{margin:4px 72px 2px 0;font-size:clamp(24px,4.2vh,36px);font-weight:800}
    .st-note{margin:0 72px 18px 0;font:500 15px/1.4 system-ui,-apple-system,sans-serif;opacity:.75}
    .st-close{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));right:max(14px,env(safe-area-inset-right,0px));width:60px;height:60px;
      border-radius:50%;background:var(--card);box-shadow:0 5px 0 rgba(31,58,95,.25);font-size:26px}
    .st-card{background:var(--card);border-radius:22px;padding:16px clamp(14px,3vw,24px);box-shadow:0 6px 0 rgba(31,58,95,.12);margin-bottom:16px}
    .st-card h3{margin:0 0 12px;font-size:20px;font-weight:800}
    .st-week-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px}
    .st-week-top h3{margin:0}
    .st-tabs{display:flex;gap:6px}
    .st-tabs button{padding:6px 12px;border-radius:10px;background:rgba(31,58,95,.08);font:700 13px system-ui,sans-serif;color:var(--ink)}
    .st-tabs button.active{background:#4d96ff;color:#fff}
    .st-week{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:130px}
    .st-week.long{gap:2px}
    .st-week.long b{width:100%;border-radius:4px 4px 2px 2px}
    .st-week.long small{display:none}
    .st-day{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;font:600 13px system-ui,sans-serif}
    .st-day b{display:block;width:70%;min-height:3px;border-radius:8px 8px 3px 3px;background:#7cc6f2}
    .st-day.today b{background:#4d96ff}
    .st-day small{opacity:.7;font-weight:500}
    .st-row{display:grid;grid-template-columns:44px 1fr;gap:4px 12px;align-items:center;padding:8px 0;border-top:1px solid rgba(31,58,95,.1)}
    .st-row:first-of-type{border-top:0}
    .st-ic{font-size:34px;line-height:1;grid-row:span 2;text-align:center}
    .st-name{display:flex;justify-content:space-between;gap:10px;font-weight:800;font-size:18px}
    .st-name span{font:600 15px system-ui,sans-serif;white-space:nowrap}
    .st-bar{height:10px;border-radius:99px;background:rgba(31,58,95,.08);overflow:hidden}
    .st-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#5cc46b,#4d96ff)}
    .st-more{grid-column:2;font:500 13px system-ui,sans-serif;opacity:.7}
    .st-row.none{opacity:.55}
    .st-transfer p{margin:0 0 12px;font:500 15px/1.45 system-ui,-apple-system,sans-serif;opacity:.8}
    .st-btns{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px}
    .st-btns button,.st-btns label{padding:12px 16px;border-radius:14px;background:#fff;box-shadow:0 3px 0 rgba(31,58,95,.18);
      font:700 16px system-ui,sans-serif;color:var(--ink);cursor:pointer;min-height:48px;box-sizing:border-box;display:inline-flex;align-items:center}
    .st-btns input[type=file]{display:none}
    .st-menu-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
    .st-menu-pick button{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:14px;background:#fff;text-align:left;
      box-shadow:0 3px 0 rgba(31,58,95,.18);font:700 15px system-ui,sans-serif;color:var(--ink)}
    .st-menu-pick button span{font-size:22px}
    .st-menu-pick button.off{opacity:.4;box-shadow:none;text-decoration:line-through;background:rgba(255,255,255,.5)}
    .st-transfer textarea{width:100%;box-sizing:border-box;height:110px;border-radius:12px;border:2px solid rgba(31,58,95,.2);padding:10px;
      font:13px ui-monospace,Menlo,Consolas,monospace;background:#fff;color:var(--ink)}
    .st-msg{min-height:1.2em;margin:8px 0 0;font:700 15px system-ui,sans-serif}
    .st-reset{margin-top:8px;padding:12px 18px;border-radius:14px;background:#fff;box-shadow:0 3px 0 rgba(31,58,95,.18);font:600 15px system-ui,sans-serif;color:#b33}
    .st-list{margin:0;padding-left:18px;font:500 15px/1.5 system-ui,-apple-system,sans-serif;opacity:.85}
    .st-list li{margin-bottom:4px}
    .st-about p{margin:0 0 10px;font:500 15px/1.5 system-ui,-apple-system,sans-serif;opacity:.85}
    .st-about p:last-child{margin-bottom:0}
  `);

  function formatDuration(s) {
    const m = Math.round(s / 60);
    if (s > 0 && m < 1) return "under 1 min";
    if (m < 60) return m + " min";
    return Math.floor(m / 60) + " t " + (m % 60) + " min";
  }
  function formatSince(ts) {
    if (!ts) return "";
    const d = Math.round((new Date(dayKey(new Date())) - new Date(dayKey(new Date(ts)))) / 864e5);
    return d <= 0 ? "i dag" : d === 1 ? "i går" : `for ${d} dage siden`;
  }

  function show(numDays = 7) {
    data = loadStats();
    const el = document.createElement("div");
    el.className = "st";
    const renderWeek = n => {
      const days = Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5));
      const maxDay = Math.max(60, ...days.map(d => data.days[dayKey(d)] || 0));
      const sum = days.reduce((s, d) => s + (data.days[dayKey(d)] || 0), 0);
      const weekEl = el.querySelector(".st-week");
      weekEl.style.gridTemplateColumns = `repeat(${n},1fr)`;
      weekEl.classList.toggle("long", n > 7);
      weekEl.innerHTML = days.map((d, i) => {
        const s = data.days[dayKey(d)] || 0;
        const lbl = n <= 7
          ? (i === n - 1 ? "i dag" : d.toLocaleDateString("da-DK", { weekday: "short" }).replace(".", ""))
          : (i === n - 1 ? "i dag" : (i % Math.ceil(n / 6) === 0 ? `${d.getDate()}/${d.getMonth() + 1}` : ""));
        return `<div class="st-day${i === n - 1 ? " today" : ""}" title="${dayKey(d)}: ${formatDuration(s)}"><small>${s ? formatDuration(s).replace("under 1 min", "<1 min") : ""}</small>
          <b style="height:${Math.round(s / maxDay * 100)}%"></b>${lbl}</div>`;
      }).join("");
      el.querySelector(".st-week-title").textContent = `Sidste ${n} dage (${formatDuration(sum)})`;
      el.querySelectorAll(".st-tabs button").forEach(b => b.classList.toggle("active", Number(b.dataset.n) === n));
    };
    // Games sorted by most played first
    const games = Game.games.map(g => ({ g, p: data.games[g.id] || { opened: 0, sec: 0, last: 0 } }))
      .sort((a, b) => b.p.sec - a.p.sec || b.p.opened - a.p.opened);
    const maxSec = Math.max(1, ...games.map(x => x.p.sec));
    const total = games.reduce((s, x) => s + x.p.sec, 0);
    const rows = games.map(({ g, p }) => p.opened ? `
      <div class="st-row"><div class="st-ic">${g.icon}</div>
        <div class="st-name">${g.name}<span>${formatDuration(p.sec)}</span></div>
        <div class="st-bar"><i style="width:${Math.round(p.sec / maxSec * 100)}%"></i></div>
        <div class="st-more">Åbnet ${p.opened} ${p.opened === 1 ? "gang" : "gange"} · sidst ${formatSince(p.last)}</div></div>` : `
      <div class="st-row none"><div class="st-ic">${g.icon}</div>
        <div class="st-name">${g.name}<span>–</span></div>
        <div class="st-more">Ikke prøvet endnu</div></div>`).join("");
    el.innerHTML = `<button class="st-close" aria-label="Luk">✕</button><div class="st-in">
      <h2>Hvad leges der med?</h2>
      <p class="st-note">Kun for voksne (åbnes ved at holde på overskriften eller skrive "voksen"). Gemt på denne enhed. Tid tælles kun, mens der bliver trykket (pause efter 2 min uden tryk). I alt: ${formatDuration(total)}.</p>
      <div class="st-card"><div class="st-week-top"><h3 class="st-week-title"></h3>
        <div class="st-tabs"><button data-n="7">7 dage</button><button data-n="30">30 dage</button><button data-n="60">60 dage</button></div></div>
        <div class="st-week"></div></div>
      <div class="st-card st-menu"><h3>Spil i menuen</h3>
        <p class="st-note" style="margin:0 0 10px">Tryk for at skjule eller vise et spil i barnets menu (gemt på denne enhed).</p>
        <div class="st-menu-pick">${Game.games.map(g => `<button data-id="${g.id}"><span>${g.icon}</span>${g.name}</button>`).join("")}</div></div>
      <div class="st-card"><h3>Spillene</h3>${rows}</div>
      <div class="st-card st-transfer"><h3>Flyt fremskridt til en anden side eller enhed</h3>
        <p>Alt hvad der er låst op (dinoer, akvariet, monstre, tegninger, larven osv.) gemmes kun på denne side i denne browser.
          Gem det her, og hent det på den nye side eller enhed.</p>
        <div class="st-btns"><button class="st-save">📦 Gem som fil</button><button class="st-copy">📋 Kopiér som tekst</button></div>
        <div class="st-btns"><label>📥 Hent fra fil<input type="file" class="st-file" accept=".json,.txt,application/json,text/plain"></label>
          <button class="st-paste">📥 Hent fra indsat tekst</button></div>
        <textarea class="st-text" placeholder="Indsæt teksten her (eller den kopierede tekst vises her)" spellcheck="false"></textarea>
        <p class="st-msg" role="status"></p></div>
      <div class="st-card"><h3>Seneste nyt</h3>
        <ul class="st-list">
          <li><strong>Dino-æg:</strong> Nye illustrerede dinosaurer i stedet for gamle tegninger.</li>
          <li><strong>Haven:</strong> 21 nye oplæste fakta om blomster og små hjælpere.</li>
          <li><strong>Find dyret &amp; Vendespil:</strong> 74 nye dyr, flotte 2D-illustrationer og sjove fakta ved fejring.</li>
          <li><strong>Flere spil:</strong> Skarpere billeder og nye små stemme-detaljer i bl.a. Badekarret, Bilvasken, Snemanden og Dyrlægen.</li>
        </ul></div>
      <div class="st-card st-about"><h3>Om &amp; privatliv</h3>
        <p><strong>Privatliv:</strong> Ingen reklamer, ingen konti og ingen sporing. Alt fremskridt og al statistik gemmes kun lokalt på denne enhed. Skrifttyper og spilfiler hentes lokalt uden eksterne tjenester.</p>
        <p><strong>Tak &amp; licenser:</strong> Three.js (MIT), Grandstander (SIL OFL 1.1), Noto Emoji (Apache 2.0 / OFL 1.1), dyrelyde fra Freesound (CC0), dansk tale genereret med Røst v3 (OpenRAIL) og Gemini TTS.</p></div>
      <div class="st-btns"><button class="st-update">🔄 Opdater app (tøm cache)</button>
        <button class="st-reset" style="margin-top:0">Nulstil statistik</button></div></div>`;
    document.body.appendChild(el);
    const close = () => { el.remove(); removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    addEventListener("keydown", onKey);
    el.querySelector(".st-close").onclick = close;
    renderWeek(numDays);
    el.querySelectorAll(".st-tabs button").forEach(b => { b.onclick = () => renderWeek(Number(b.dataset.n)); });
    setupTransfer(el);
    setupMenuPicker(el);
    el.querySelector(".st-update").onclick = async () => {
      const btn = el.querySelector(".st-update");
      btn.textContent = "⏳ Opdaterer …";
      try {
        if ("serviceWorker" in navigator) {
          const appScope = new URL("./", location.href).href;
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.filter(r => r.scope === appScope).map(r => r.unregister()));
        }
        if ("caches" in window) {
          const ks = await caches.keys();
          await Promise.all(ks.filter(k => k.startsWith("legekassen-")).map(k => caches.delete(k)));
        }
        const ver = window.LK_VERSION ? "?v=" + encodeURIComponent(window.LK_VERSION) : "";
        const gameFiles = [...new Set(Game.games.flatMap(g => g.files || ["games/" + g.id + ".js"]))];
        const coreUrls = ["./", "./index.html", "sw.js", "shared.js" + ver, "games/catalog.js" + ver, "stats.js" + ver];
        await Promise.allSettled([
          ...coreUrls.map(u => fetch(u, { cache: "reload" })),
          ...gameFiles.map(u => fetch(ver && !u.includes("?") ? u + ver : u, { cache: "reload" })),
        ]);
      } catch (e) {}
      location.replace(location.pathname + "?v=" + Date.now());
    };
    el.querySelector(".st-reset").onclick = () => {
      if (!confirm("Slet al statistik på denne enhed?")) return;
      data = { games: {}, days: {} }; saveStats(); close(); show();
    };
  }

  /* ---------- Transfer progress (all lk-* keys) between sites/devices ---------- */
  function exportData() {
    const d = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^lk-/.test(k)) d[k] = localStorage.getItem(k); } } catch (e) {}
    return JSON.stringify({ legekassen: 1, saved: new Date().toISOString(), data: d });
  }
  function importData(text) {
    let o; try { o = JSON.parse(text.trim()); } catch (e) { throw new Error("Teksten kunne ikke læses."); }
    const d = o && o.legekassen && o.data;
    if (!d || typeof d !== "object") throw new Error("Det ligner ikke en Legekassen-fil.");
    const keys = Object.keys(d).filter(k => /^lk-/.test(k) && typeof d[k] === "string");
    if (!keys.length) throw new Error("Der er intet fremskridt i filen.");
    if (!confirm(`Hent ${keys.length} gemte ting? Det overskriver det samme fremskridt på denne side.`)) return false;
    keys.forEach(k => localStorage.setItem(k, d[k]));
    return keys.length;
  }
  function setupTransfer(el) {
    const q = s => el.querySelector(s), textEl = q(".st-text"), msgEl = q(".st-msg");
    const notify = (m, ok) => { msgEl.textContent = m; msgEl.style.color = ok ? "#2a7a3a" : "#b33"; };
    const count = () => Object.keys(JSON.parse(exportData()).data).length;
    q(".st-save").onclick = () => {
      try {
        const url = URL.createObjectURL(new Blob([exportData()], { type: "application/json" }));
        const a = document.createElement("a"); a.href = url; a.download = "legekassen-fremskridt.json";
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
        notify(`Gemt (${count()} ting). Kom filen ikke? Brug "Kopiér som tekst" i stedet.`, true);
      } catch (e) { notify("Kunne ikke gemme som fil her. Brug \"Kopiér som tekst\".", false); }
    };
    q(".st-copy").onclick = async () => {
      const t = exportData(); textEl.value = t;
      try { await navigator.clipboard.writeText(t); notify(`Kopieret (${count()} ting). Indsæt teksten på den nye side.`, true); }
      catch (e) { textEl.focus(); textEl.select(); notify("Teksten står i feltet herunder: markér alt og kopiér den.", true); }
    };
    const handleImport = t => {
      try { const n = importData(t); if (n) { notify(`Hentet ${n} ting! Siden genindlæses …`, true); setTimeout(() => location.reload(), 900); } }
      catch (e) { notify(e.message, false); }
    };
    q(".st-paste").onclick = () => handleImport(textEl.value);
    q(".st-file").onchange = e => { const f = e.target.files[0]; if (f) f.text().then(handleImport, () => notify("Filen kunne ikke læses.", false)); };
  }

  /* ---------- Hide/show games in the menu (lk-menu-hidden, read by the menu in index.html) ---------- */
  function setupMenuPicker(el) {
    const read = () => { try { const v = JSON.parse(localStorage.getItem("lk-menu-hidden")); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    const btns = el.querySelectorAll(".st-menu-pick button");
    const render = () => { const s = read(); btns.forEach(b => b.classList.toggle("off", s.includes(b.dataset.id))); };
    btns.forEach(b => {
      b.onclick = () => {
        const s = read(), id = b.dataset.id;
        const next = s.includes(id) ? s.filter(x => x !== id) : [...s, id];
        if (next.length >= Game.games.length) return; // at least one game must remain visible
        try { localStorage.setItem("lk-menu-hidden", JSON.stringify(next)); } catch (e) {}
        render();
        if (Game.renderMenu) Game.renderMenu();
      };
    });
    render();
  }

  // Hold the menu heading for 1.5 seconds
  const h1 = document.querySelector(".menu h1");
  if (h1) {
    let t = 0;
    const release = () => clearTimeout(t);
    h1.addEventListener("pointerdown", () => { release(); t = setTimeout(() => { Game.sfx.click(); show(); }, 1500); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => h1.addEventListener(ev, release));
  }
  // On desktop: type "voksen" while the menu is open (letters within 2 seconds)
  let typed = "", lastKey = 0;
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const now = Date.now();
    if (now - lastKey > 2000) typed = "";
    lastKey = now;
    typed = (typed + e.key.toLowerCase()).slice(-6);
    const menu = document.getElementById("menu");
    if (typed === "voksen" && menu && !menu.hidden && !document.querySelector(".st")) { typed = ""; show(); }
  });
  Game.showStats = show; // for testing
})();
