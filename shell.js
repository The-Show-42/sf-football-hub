// S&F Football app shell: opening logo, Home Screen install, offline copy, and the phone layout's extra pieces.
// Loaded after app.js and rank.js.
(function () {
  const $id = id => document.getElementById(id);
  const phone = () => matchMedia("(max-width:700px)").matches;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const T0 = performance.now();

  // ---------- opening logo ----------
  let splashDone = false;
  function hideSplash() {
    if (splashDone) return; splashDone = true;
    const s = $id("splash"); if (!s) return;
    const wait = Math.max(0, 1100 - (performance.now() - T0));
    setTimeout(() => { s.classList.add("out"); setTimeout(() => s.remove(), 600); }, wait);
  }
  setTimeout(hideSplash, 6000);

  // ---------- phone app bar ----------
  const ROOTS = ["", "home", "scores", "rookies", "rankings", "rosters"];
  const here = () => location.hash.slice(1) || "home";
  // every page visit gets a number in the browser's history, so Back knows if there's a page to return to, even after a refresh
  let at = (history.state && history.state.i) || 0; const spots = {};
  const spot = () => [window.scrollY, ($id("view") || {}).scrollTop || 0];
  history.replaceState({i: at}, "");
  document.addEventListener("scroll", () => { spots[at] = spot(); }, {passive: true, capture: true});
  function syncBar() {
    const b = $id("mBack"); if (b) b.hidden = phone() ? ROOTS.includes(here()) || !(at > 0 || standalone()) : !(at > 0 || (standalone() && here() !== "home"));
    const m = document.querySelector(".mast"); if (m) document.documentElement.style.setProperty("--mh", m.offsetHeight + "px");
  }
  window.addEventListener("hashchange", () => {
    const seen = history.state && history.state.i != null;       // a page we've been to: put it back where it was
    if (seen) { at = history.state.i; const p = spots[at]; if (p) setTimeout(() => { window.scrollTo(0, p[0]); const v = $id("view"); if (v) v.scrollTop = p[1]; }, 0); } else { at++; history.replaceState({i: at}, ""); }
    document.body.classList.remove("m-search");
    document.body.classList.add("m-nav"); setTimeout(() => document.body.classList.remove("m-nav"), 260);
    syncBar();
  });
  window.addEventListener("resize", syncBar);
  document.addEventListener("click", e => {
    const t = e.target;
    if (t.closest("#mBack")) { if (at > 0) history.back(); else location.hash = "home"; return; }
    if (t.closest("#mSearch")) { const on = document.body.classList.toggle("m-search"); if (on) { const q = $id("gq"); q && q.focus(); } return; }
    if (t.closest("#gres button")) document.body.classList.remove("m-search");
    if (t.closest("[data-mtheme]")) { $id("themeBtn").click(); const b = t.closest("[data-mtheme]"); b.textContent = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode"; return; }
    const mg = t.closest("[data-mgo]"); if (mg) { location.hash = mg.dataset.mgo; return; }
    const ab = t.closest(".rk-about:not(.open)"); if (ab && phone() && !t.closest("button,a")) { ab.classList.add("open"); return; }
    if (t.closest("[data-mrefresh]")) { location.reload(); return; }
    if (t.closest("[data-minstall]")) { doInstall(); return; }
    if (t.closest("[data-minstx]")) { try { localStorage.setItem("sff-inst-x", "1"); } catch (err) {} const c = document.querySelector(".m-inst"); if (c) c.remove(); return; }
  });
  if (history.length <= 1) depth = 0;

  // ---------- phone home: score strip and quick tiles ----------
  const ICON = {
    rankings: '<path d="M4 6h2M4 12h2M4 18h2M10 6h10M10 12h7M10 18h4"/>',
    finder: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    season: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    impact: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    prospects: '<path d="M12 4L2 9l10 5 10-5zM6 11.500V16c3 2.500 9 2.500 12 0v-4.500M22 9v6"/>',
    mock: '<path d="M5 4h14v17H5zM9 4V2.500h6V4M8.500 13l2.500 2.500 4.500-5"/>',
    gameday: '<path d="M3 12c3-6 6-8 9-8s6 2 9 8c-3 6-6 8-9 8s-6-2-9-8zM8 12h8M10 10v4M12 10v4M14 10v4"/>',
    playoffs: '<path d="M4 5h5v6h5M4 17h5v-6M14 11h6"/>',
    trades: '<path d="M5 7h14M5 12h14M5 17h9"/>',
    rookies: '<path d="M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6-5.400-3-5.400 3 1.200-6L3.300 9.300l6.100-.700z"/>',
    compare: '<path d="M12 4v16M5 20h14M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z"/>',
    lab: '<path d="M3 5c4 9 9 12 18 13M3 20h18"/>',
    picks: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4M8.500 10h7M8.500 14h7"/>',
    managers: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>',
    records: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.500 5M17 6h3c0 3-1.500 4.500-3.500 5M12 14v4M8 21h8"/>'
  };
  const QUICK = [["rankings", "Rankings"], ["finder", "Trade Finder"], ["gameday", "Game Day"], ["playoffs", "Playoffs"], ["trades", "Trade Log"], ["rookies", "Rookie Board"], ["managers", "Managers"], ["records", "Record Book"]];
  function scoreCards(y, w) {
    return w.games.map(g => {
      const on = !g.final && !!(g.as || g.hs), state = g.final ? "Final" : on ? "Live" : "Up next";
      const aw = g.ar === "WIN", hw = g.hr === "WIN", fin = g.final;
      const row = (t, s, win, lose) => `<div class="${win ? "w" : lose ? "l" : ""}"><span>${tlabel(y, t)}</span><b>${fin || on ? pts(s) : "–"}</b></div>`;
      return `<div class="m-sc" role="link" tabindex="0" ${w.week === (thisWeek() || {}).week ? `data-gd="${g.h}"` : `data-mgo="scores"`}><small><span>Week ${w.week}</span><i class="${on ? "lv" : ""}">${state}</i></small>${row(g.a, g.as, aw, fin && hw)}${row(g.h, g.hs, hw, fin && aw)}</div>`;
    }).join("");
  }
  function homeTop() {
    let strip = "";
    try {
      const weeks = D.seasons[CUR].weeks, fin = weeks.filter(w => w.games.length && w.games.every(g => g.final));
      const last = fin[fin.length - 1];
      const open = weeks.find(w => w.games.some(g => !g.final) && (!last || w.week > last.week)), live = open && open.games.some(g => g.final || g.as || g.hs) ? open : null, next = open && !live ? open : null;
      const cards = (live ? scoreCards(CUR, live) : "") + (last ? scoreCards(CUR, last) : "") + (next ? scoreCards(CUR, next) : "");
      if (cards) strip = `<div class="m-strip-h"><b>Scores</b><span>${live ? `Week ${live.week} · live` : `Week ${last.week} final${next ? ` · week ${next.week} up next` : ""}`}</span><a href="#scores">Every week ›</a></div><div class="m-strip">${cards}</div>`;
    } catch (err) {}
    const off = window.offSeason && offSeason(); if (off) strip = "";
    const Q = off ? [["finder", "Trade Finder"], ["compare", "Trade Compare"], ["rookies", "Rookie Board"], ["prospects", "College Prospects"], ["mock", "Mock Draft"], ["lab", "Pick Values"], ["picks", "Draft Picks"], ["rankings", "Rankings"]] : QUICK;
    const quick = `<nav class="m-quick" aria-label="Shortcuts">${Q.map(([k, l]) => `<a href="#${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>${l}</a>`).join("")}</nav>`;
    return `<div class="m-only m-top">${installCard()}${strip}${quick}</div>`;
  }
  if (typeof VIEWS === "object" && VIEWS.home) { const base = VIEWS.home; VIEWS.home = () => homeTop() + base(); }

  // ---------- Home Screen install ----------
  let deferred = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const IOS_HOW = `Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.`;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; if (here() === "home" && typeof route === "function" && !document.querySelector(".m-inst")) route(true); });
  window.addEventListener("appinstalled", () => { deferred = null; const c = document.querySelector(".m-inst"); if (c) c.remove(); });
  function installCard() {
    let off = false; try { off = localStorage.getItem("sff-inst-x") === "1"; } catch (err) {}
    if (off || standalone() || !(deferred || isIOS)) return "";
    return `<div class="m-inst"><img src="img/app-192.png?v=4" alt=""><p><b>Get the S&amp;F Football app</b>${deferred ? "Add it to your Home Screen. It opens full screen, like any other app." : IOS_HOW}</p>${deferred ? `<button type="button" data-minstall="1">Install</button>` : ""}<button type="button" class="x" data-minstx="1" aria-label="Hide this">×</button></div>`;
  }
  async function doInstall() { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (err) {} deferred = null; const c = document.querySelector(".m-inst"); if (c) c.remove(); }

  // More sheet: app tools on top
  const sheet = $id("bsheet");
  if (sheet) new MutationObserver(() => {
    if (!sheet.classList.contains("open") || sheet.querySelector(".m-tools")) return;
    const dark = document.documentElement.dataset.theme === "dark";
    const how = !standalone() && isIOS && !deferred ? `<p class="m-how"><b>Add to Home Screen:</b> ${IOS_HOW}</p>` : "";
    sheet.insertAdjacentHTML("afterbegin", `<div class="grab"></div><div class="m-tools">${!standalone() && deferred ? `<button type="button" class="pri" data-minstall="1">Install the S&amp;F Football app</button>` : ""}<button type="button" data-mtheme="1">${dark ? "Light mode" : "Dark mode"}</button><button type="button" data-mrefresh="1">Refresh data</button></div>${how}`);
  }).observe(sheet, {childList: true, attributes: true, attributeFilter: ["class"]});

  // ---------- first paint ----------
  const view = $id("view");
  if (view) new MutationObserver(() => { if (!view.querySelector(":scope > p.empty:only-child") || /didn't load/.test(view.textContent)) hideSplash(); syncBar(); const cur = view.querySelector('.subnav a[aria-current="page"]'), sn = cur && cur.parentNode; if (sn && sn.scrollWidth > sn.clientWidth) sn.scrollLeft = cur.offsetLeft - (sn.clientWidth - cur.offsetWidth) / 2; }).observe(view, {childList: true});
  syncBar();

  // ---------- stay fresh: a newer build shows a tap-to-update pill ----------
  let lastCheck = Date.now(), toast = null;
  async function checkFresh() {
    if (toast || Date.now() - lastCheck < 5 * 60 * 1000) return; lastCheck = Date.now();
    try {
      const v = await fetch("data/version.json?t=" + Date.now(), {cache: "no-store"}).then(r => r.json());
      if (v.built && typeof D === "object" && D.version && D.version.built && v.built !== D.version.built) {
        toast = document.createElement("div"); toast.className = "m-toast"; toast.setAttribute("role", "status");
        toast.innerHTML = `New league data is in<button type="button" data-mrefresh="1">Update</button>`; document.body.appendChild(toast);
      }
    } catch (err) {}
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkFresh(); });

  // ---------- offline copy ----------
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(reg => {
        const urls = [location.origin + location.pathname].concat(performance.getEntriesByType("resource").map(r => r.name).filter(u => /^https?:/.test(u) && !/version\.json/.test(u)));
        setTimeout(() => reg.active && reg.active.postMessage({type: "warm", urls: Array.from(new Set(urls))}), 2500);
      }).catch(() => {});
    });
  }
})();
