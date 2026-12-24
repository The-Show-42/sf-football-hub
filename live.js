/* S&F Football hub: live scores.
   A small updater saves the league's scoreboard to live.json during games. This lays those scores over the
   saved season data and refreshes Home and Scores in place, without a reload. */
"use strict";
(() => {
  const SRC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "data/live.json" : "https://raw.githubusercontent.com/The-Show-42/sf-football-hub/live/live.json", SLOT = 30000;
  let seen = "", busy = false, quiet = 0, last = 0;
  // Each half minute of a game window has its own file name, so nothing in between can hand back an old copy.
  async function load() {
    if (Date.now() > quiet) { try { const r = await fetch(SRC.replace("live.json", `t/${Math.floor(Date.now() / SLOT)}.json`)); if (r.ok) return r; quiet = Date.now() + 4 * 60000; } catch (err) {} }
    return fetch(SRC + "?t=" + Math.floor(Date.now() / 60000), {cache: "no-store"});
  }
  const ready = () => typeof D === "object" && D.seasons && D.version && D.advanced;
  function lay(doc) {
    const S = D.seasons[doc.season]; if (!S || +doc.season !== +CUR || S.complete || !Array.isArray(doc.weeks)) return false;
    if (last && Date.parse(doc.at) < last) return false; last = Date.parse(doc.at) || last;
    let hit = false; const newer = !D.version.built || Date.parse(doc.at) > Date.parse(D.version.built);
    doc.weeks.forEach(w => {
      const i = S.weeks.findIndex(x => x.week === w.week), old = i < 0 ? null : S.weeks[i];
      if (!w.games || !w.games.length || (old && !newer)) return;   // a full league update is always the last word
      const next = {week: w.week, games: w.games.map(g => { const o = old && old.games.find(x => x.h === g.h && x.a === g.a); return {...(o || {}), ...g}; })};
      if (old && JSON.stringify(old) === JSON.stringify(next)) return;
      if (old) S.weeks[i] = next; else { S.weeks.push(next); S.weeks.sort((a, b) => a.week - b.week); }
      hit = true;
    });
    return hit;
  }
  function repaint() {
    if (!["home", "scores", "season", "gameday", "playoffs"].includes(ROUTE)) return;   // other pages pick it up when opened
    const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && document.getElementById("view").contains(a)) return;
    const v = document.getElementById("view"), y = v.scrollTop, wy = window.scrollY, st = document.querySelector(".m-strip"), x = st ? st.scrollLeft : 0;
    route(true); v.scrollTop = y; window.scrollTo(0, wy); const n = document.querySelector(".m-strip"); if (n) n.scrollLeft = x;
  }
  async function check() {
    if (busy || !ready() || document.visibilityState !== "visible") return; busy = true;
    try {
      const r = await load();
      if (r.ok) { const t = await r.text(); if (t !== seen) { seen = t; if (lay(JSON.parse(t))) repaint(); } }
    } catch (err) {}
    busy = false;
  }
  // lineups for the Game Day page: same half-minute names, read only while that page is open
  let boxSeen = "", boxBusy = false, boxQuiet = 0;
  async function lineups() {
    if (ROUTE !== "gameday" || boxBusy || !ready() || document.visibilityState !== "visible") return; boxBusy = true;
    try {
      const base = SRC.replace("live.json", ""); let r = null;
      if (Date.now() > boxQuiet) { r = await fetch(`${base}b/${Math.floor(Date.now() / SLOT)}.json`).catch(() => null); if (!r || !r.ok) { r = null; boxQuiet = Date.now() + 4 * 60000; } }
      if (!r) r = await fetch(base + "box.json?t=" + Math.floor(Date.now() / 60000), {cache: "no-store"});
      if (r.ok) { const t = await r.text(); if (t !== boxSeen) { const d = JSON.parse(t); if (!window.BOX || Date.parse(d.at) >= Date.parse(BOX.at)) { boxSeen = t; window.BOX = d; if (ROUTE === "gameday") repaint(); } } }
    } catch (err) {}
    boxBusy = false;
  }
  window.gdLoad = lineups; setInterval(lineups, SLOT); window.addEventListener("hashchange", () => setTimeout(lineups, 0)); document.addEventListener("visibilitychange", lineups);
  const first = setInterval(() => { if (ready()) { clearInterval(first); check(); lineups(); } }, 200);
  setInterval(check, SLOT);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);
})();
