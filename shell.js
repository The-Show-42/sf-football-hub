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
  const ROOTS = ["", "home", "scores", "rankings", "rosters"];
  const here = () => location.hash.slice(1) || "home";
  let depth = 0;
  function syncBar() {
    const b = $id("mBack"); if (b) b.hidden = ROOTS.includes(here()) || !(depth > 0 || standalone());
    const m = document.querySelector(".mast"); if (m) document.documentElement.style.setProperty("--mh", m.offsetHeight + "px");
  }
  window.addEventListener("hashchange", () => {
    depth++; document.body.classList.remove("m-search");
    document.body.classList.add("m-nav"); setTimeout(() => document.body.classList.remove("m-nav"), 260);
    syncBar();
  });
  window.addEventListener("resize", syncBar);
  document.addEventListener("click", e => {
    const t = e.target;
    if (t.closest("#mBack")) { if (depth > 0) { depth -= 2; history.back(); } else location.hash = "home"; return; }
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
    trades: '<path d="M5 7h14M5 12h14M5 17h9"/>',
    rookies: '<path d="M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6-5.400-3-5.400 3 1.200-6L3.300 9.300l6.100-.700z"/>',
    managers: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>',
    records: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.500 5M17 6h3c0 3-1.500 4.500-3.500 5M12 14v4M8 21h8"/>'
  };
  const QUICK = [["rankings", "Rankings"], ["finder", "Trade Finder"], ["season", "Standings"], ["impact", "League Impact"], ["trades", "Trade Log"], ["rookies", "Rookie Board"], ["managers", "Managers"], ["records", "Record Book"]];
  function scoreCards(y, w, state) {
    return w.games.map(g => {
      const aw = g.ar === "WIN", hw = g.hr === "WIN", fin = g.final;
      const row = (t, s, win, lose) => `<div class="${win ? "w" : lose ? "l" : ""}"><span>${tlabel(y, t)}</span><b>${fin || g.as || g.hs ? pts(s) : "–"}</b></div>`;
      return `<div class="m-sc" role="link" tabindex="0" data-mgo="scores"><small><span>Week ${w.week}</span><i>${state}</i></small>${row(g.a, g.as, aw, fin && hw)}${row(g.h, g.hs, hw, fin && aw)}</div>`;
    }).join("");
  }
  function homeTop() {
    let strip = "";
    try {
      const weeks = D.seasons[CUR].weeks, fin = weeks.filter(w => w.games.length && w.games.every(g => g.final));
      const last = fin[fin.length - 1];
      const live = weeks.find(w => w.games.some(g => !g.final && (g.as || g.hs)) && (!last || w.week > last.week));
      const cards = (live ? scoreCards(CUR, live, "In progress") : "") + (last ? scoreCards(CUR, last, "Final") : "");
      if (cards) strip = `<div class="m-strip-h"><b>Scores</b><span>${live ? `Week ${live.week} in progress` : `Week ${last.week} final`}</span><a href="#scores">Every week ›</a></div><div class="m-strip">${cards}</div>`;
    } catch (err) {}
    const quick = `<nav class="m-quick" aria-label="Shortcuts">${QUICK.map(([k, l]) => `<a href="#${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>${l}</a>`).join("")}</nav>`;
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

  // ---------- Home Screen app: fill the whole screen ----------
  function fitApp() {
    if (!standalone() || !phone()) return;
    const portrait = matchMedia("(orientation: portrait)").matches;
    const full = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    const h = Math.max(innerHeight, document.documentElement.clientHeight, full || 0);
    document.documentElement.style.setProperty("--app-h", h + "px");
  }
  fitApp(); window.addEventListener("resize", fitApp); window.addEventListener("orientationchange", () => setTimeout(fitApp, 300));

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
