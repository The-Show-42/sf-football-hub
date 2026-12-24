/* S&F Football league hub. Layout and page structure follow the S&F baseball hub. */
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const FILES = ["league","seasons","teams","records","drafts","rosters","trades","picks","advanced","version"];
let VP = {};
let D = {}, A, L, P, V, CUR, ROUTE = "home";
const UI = {rkPos: "all", rkOwn: "all", rkQ: "", cmpA: null, cmpB: null, cmpSel: {}, season: null, week: null, draft: null, picks: null, trSeason: "all", trMgr: "all", rvA: null, rvB: null, sort: {}};

const NAVG = [["home","Home",[["home","Home"]]],
  ["teams","Teams",[["rosters","League Rosters"],["power","Power Rankings"]]],
  ["players","Players",[["rankings","S&F Rankings"]]],
  ["trade","Trades",[["trades","Trade Log"],["compare","Trade Compare"],["trade-history","Trade History"],["picks","Draft Picks"]]],
  ["draft","Drafts",[["draft-history","Draft History"]]],
  ["season","Season",[["season","Season Dashboard"],["scores","Scoreboard"]]],
  ["mgrs","Managers",[["managers","Managers"],["rivalries","Rivalries"],["former","Former Managers"]]],
  ["hist","League History",[["league-history","Overview"],["history","Hall of History"],["records","Record Book"]]],
  ["info","League Info",[["rules","Rules"],["methods","How the Numbers Work"]]]];
const PAGE_BLURB = {rankings:"Dynasty values for every player, offense and defense", compare:"Put players and picks on each side and see who wins", rosters:"Every team's roster, record and picks", power:"Who is really the best team right now", trades:"Every trade this season", "trade-history":"Every trade since 2015, by season and manager", picks:"Who owns every future pick", "draft-history":"Every draft since 2009", season:"Luck, schedule strength and versus-all, every season", scores:"Every week's results", managers:"Career pages for every manager", rivalries:"Any two managers, every meeting", former:"Everyone who has run a team", "league-history":"Eighteen seasons at a glance", history:"Champions, distinctions and the ledger", records:"Legacy rankings, head-to-head and records", rules:"Rosters and league setup", methods:"What every number means"};

// ---------- formatting ----------
const f3 = x => x == null ? "—" : (x >= 1 ? "1.000" : x.toFixed(3).replace(/^0/, ""));
const f1 = x => x == null ? "—" : (+x).toFixed(1);
const fi = x => x == null ? "—" : Math.round(x).toLocaleString("en-US");
const fv = x => x == null ? "—" : (+x).toFixed(1);
const nkey = s => String(s || "").toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, "").replace(/[^a-z]/g, "");
let VN = {}, VS = {};
// a player's name as a link to his page, when the hub has one
const plink = (name, id) => { const x = (id != null && VP[id]) || VN[nkey(name)]; return x ? `<a class="mlink" href="#player-${x.slug}">${esc(name)}</a>` : esc(name); };
const vbtn = x => x ? `<button type="button" class="hpop" data-why="${x.slug}" title="How this value was built">${fv(x.value)}</button>` : "—";
const pts = x => x == null ? "—" : (Number.isInteger(x) ? x.toLocaleString("en-US") : x.toLocaleString("en-US", {minimumFractionDigits: 1, maximumFractionDigits: 2}));
const rec = (w, l, t) => `${w}-${l}${t ? "-" + t : ""}`;
const sgn = (x, d = 1) => x == null ? "—" : (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d);
const sgnCls = x => x > 0.049 ? "dh-up" : x < -0.049 ? "dh-dn" : "";
const ord = n => n + (["th","st","nd","rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
const WORDS = ["","First","Second","Third","Fourth","Fifth","Sixth","Seventh","Eighth","Ninth","Tenth","Eleventh","Twelfth","Thirteenth","Fourteenth","Fifteenth","Sixteenth","Seventeenth","Eighteenth","Nineteenth","Twentieth","Twenty-first","Twenty-second"];
const CARD = ["Zero","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen","Twenty","Twenty-one","Twenty-two"];
const yrs = a => a.join(", ");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const CUP = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52"><path d="M15 6h22v10c0 8-4.500 13-11 13S15 24 15 16z" fill="#bfc0bf" stroke="#0085ca" stroke-width="2"/><path d="M15 9H7c0 8 3 12 9 13M37 9h8c0 8-3 12-9 13" fill="none" stroke="#bfc0bf" stroke-width="3"/><path d="M23 29h6v8h-6z" fill="#8f979f"/><path d="M16 37h20v6H16z" fill="#0085ca"/><path d="M13 43h26v4H13z" fill="#bfc0bf"/></svg>');

// ---------- people and teams ----------
const person = o => o && P[o] || null;
const col = o => (person(o) || {}).color || "#555";
const tag = o => { const p = person(o); if (!p) return ""; return `<a class="tag" style="--team:${p.color}" href="#${p.active ? "team-" : "manager-"}${p.slug}">${esc(p.key)}</a>`; };
const mlink = o => { const p = person(o); return p ? `<a class="mlink" href="#manager-${p.slug}">${esc(p.name)}</a>` : ""; };
const seasonA = y => A.seasons[y];
const trow = (y, t) => (seasonA(y) ? seasonA(y).teams : []).find(r => r.team == t);
const tname = (y, t) => { const r = trow(y, t); return r ? r.name : ((D.teams[y] || {})[t] || {}).name || "Unknown team"; };
const towner = (y, t) => { const r = trow(y, t); return r ? r.owner : null; };
// "TAG Team name" for a team in a given season
const tlabel = (y, t, opt = {}) => { const o = towner(y, t); return `${o ? tag(o) + " " : ""}<span class="fb-nm">${esc(tname(y, t))}</span>${opt.mgr && o ? ` <span class="fb-mini">${mlink(o)}</span>` : ""}`; };
const olabel = o => o ? `${tag(o)} ${mlink(o)}` : "";
const allSeasons = () => L.allSeasons.slice().sort((a, b) => b - a);
const weeklySeasons = () => allSeasons().filter(y => seasonA(y).weekly);
const lastWeek = y => { const s = seasonA(y); return s.regWeeks.length ? s.regWeeks[s.regWeeks.length - 1] : null; };
const fold = (title, body, hint = "", id = "") => `<section class="panel"${id ? ` id="${id}"` : ""}><h2 class="panel-h fold-h">${title}${hint ? ` <span class="hint">${hint}</span>` : ""}<button type="button" class="fold-b" aria-label="Fold or open this section" aria-expanded="true"><i></i></button></h2>${body}</section>`;
const FOLDALL = `<p class="fold-all"><button type="button" data-fold="shut">Collapse all</button><button type="button" data-fold="open">Expand all</button></p>`;
const subnav = active => { const g = NAVG.find(g => g[2].some(p => p[0] === active)); if (!g || g[2].length < 2) return ""; return `<nav class="subnav" aria-label="${esc(g[1])} pages">${g[2].map(([k, l]) => `<a href="#${k}"${k === active ? ' aria-current="page"' : ""}>${esc(l)}</a>`).join("")}</nav>`; };
const head = (h, p, extra = "") => `<div class="sec-head"><div><h1>${h}</h1>${p ? `<p>${p}</p>` : ""}</div>${extra}</div>`;
const picker = (id, label, val, opts) => `<label class="sd-pick"><span>${label}</span><select id="${id}">${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(t)}</option>`; }).join("")}</select></label>`;
const grade = g => { if (g == null) return "—"; const L_ = g >= 75 ? "A" : g >= 58 ? "B" : g >= 40 ? "C" : g >= 28 ? "D" : "F"; return `<span class="fb-grade fb-g${L_}">${L_} ${g}</span>`; };
const yahooNote = "The Yahoo years, 2009 to 2014, count toward a manager's career only where his Yahoo team has been matched to him.";

// ---------- sortable tables ----------
function sortable(id, cols, rows, def) {
  // cols: [label, key or fn(row) => sort value, fn(row) => html, left?]; def: [colIndex, dir]
  const st = UI.sort[id] || (UI.sort[id] = {c: def[0], d: def[1]});
  const val = (r, i) => typeof cols[i][1] === "function" ? cols[i][1](r) : r[cols[i][1]];
  const sorted = rows.slice().sort((a, b) => { const x = val(a, st.c), y = val(b, st.c); const c = (typeof x === "string" || typeof y === "string") ? String(x).localeCompare(String(y)) : (x == null ? -1e9 : x) - (y == null ? -1e9 : y); return c * st.d; });
  return `<div class="scroll"><table class="sd-tab sd-sort fb-t" data-sort="${id}"><thead><tr>${cols.map((c, i) => `<th${c[3] ? ' class="l"' : ""}><button type="button" class="fb-s" data-col="${i}">${c[0]}${st.c === i ? (st.d > 0 ? " ▲" : " ▼") : ""}</button></th>`).join("")}</tr></thead><tbody>${sorted.map((r, n) => `<tr${r._cls ? ` class="${r._cls}"` : ""}>${cols.map(c => `<td${c[3] ? ' class="l"' : ""}>${c[2](r, n)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

// ---------- Home ----------
function vHome() {
  const s = seasonA(CUR), lw = lastWeek(CUR);
  const champ = A.champions[A.champions.length - 1], cp = person(champ.owner);
  const done = L.allSeasons.filter(y => seasonA(y).complete).length;
  const rostered = D.rosters.rosters.reduce((n, r) => n + r.players.length, 0);
  const trNow = D.trades.filter(t => t.season === CUR).length;
  const regTotal = Math.max(...D.seasons[CUR].weeks.filter(w => w.games.some(g => g.kind === "reg")).map(w => w.week));
  const left = regTotal - (lw || 0);
  const state = s.complete ? `The ${CUR} season is in the books.` : left > 0 ? `Week ${lw} is final. ${plural(left, "week")} of the regular season ${left === 1 ? "is" : "are"} left before the six-team playoff bracket is set.` : `The regular season is over and the playoff bracket is set.`;
  const leader = s.teams[0];
  const hero = `<div class="hero"><section class="panel hx"><div class="hx-top"><div class="hx-txt"><span class="hx-eye">${done} seasons in the books</span><h1>The ${CUR} season</h1>
    <p style="color:#d5dbe3">${state} Standings, rosters, every trade, manager careers and the advanced numbers, all built from the league's Fleaflicker data.</p></div>
    <a class="hx-ch" href="#manager-${cp ? cp.slug : ""}">${cp && cp.photo ? `<img src="${cp.photo}" alt="">` : `<img src="${CUP}" alt="" style="object-fit:contain;background:#101820">`}<span class="hx-k">${champ.season} champion</span><b>${esc(cp ? cp.name : champ.name)}</b><span>${esc(champ.name)} · ${WORDS[champ.nth].toLowerCase()} title</span></a></div>
    ${!s.complete && left > 0 ? `<div class="hx-clock"><b>${left}</b><span>regular-season ${left === 1 ? "week" : "weeks"} to go · ${tname(CUR, leader.team)} leads at ${rec(leader.w, leader.l, leader.t)}</span></div>` : ""}
    <dl class="hx-facts"><div><dt>Rostered players</dt><dd>${rostered}</dd></div><div><dt>Trades in ${CUR}</dt><dd>${trNow}</dd></div><div><dt>Trades since 2015</dt><dd>${D.trades.length}</dd></div></dl>
    <div class="hx-links"><a href="https://www.fleaflicker.com/nfl/leagues/${L.leagueId}" target="_blank" rel="noopener">Fleaflicker league ↗</a></div></section></div>`;
  const hwk = D.seasons[CUR].weeks.filter(w => w.games.some(g => g.final || gameOn(g))).pop(), hw = hwk ? hwk.week : null, hOn = !!hwk && hwk.games.some(g => !g.final), wk = hw ? gamesHtml(CUR, hw) : "";
  const top = s.teams.slice().sort((a, b) => b.vaPct - a.vaPct).slice(0, 5);
  const power = `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Team</th><th>Record</th><th>Versus all</th><th>Pct</th><th>Luck</th></tr></thead><tbody>${top.map((r, i) => `<tr><td>${i + 1}</td><td class="l">${tlabel(CUR, r.team)}</td><td><b>${rec(r.w, r.l, r.t)}</b></td><td>${rec(r.vaW, r.vaL, r.vaT)}</td><td class="pct">${f3(r.vaPct)}</td><td class="${sgnCls(r.luck)}">${sgn(r.luck)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad"><a class="mlink" href="#power">All ${s.teams.length} teams →</a></p>`;
  const pages = NAVG.slice(1).flatMap(g => g[2]).map(([k, l]) => `<a href="#${k}"><b>${esc(l)}</b><span>${esc(PAGE_BLURB[k] || "")}</span></a>`).join("");
  const lg = A.legacy.slice(0, 5).map((r, i) => `<tr><td>${i + 1}</td><td class="l">${olabel(r.id)}</td><td class="pct">${r.legacy}</td><td>${r.titles || "—"}</td><td>${r.playoffs || "—"}</td><td>${rec(r.w, r.l, r.t)}</td></tr>`).join("");
  const tr = D.trades.slice(0, 3).map(tradeHtml).join("");
  return hero + `<div class="stack" style="margin-top:12px">
    ${hw ? fold(hOn ? `Week ${hw} results so far` : `Week ${hw} results`, wk, `<a href="#scores">Every week ›</a>`, "hmWeek") : ""}
    ${fold(`${CUR} standings`, standingsMini(CUR), `<a href="#season">Season Dashboard ›</a>`)}
    ${fold(`Power rankings · the top five`, power, "by versus-all record: every team against the whole league, every week")}
    ${fold("Latest trades", tr || `<p class="empty">No trades yet this season.</p>`, `<a href="#trades">Trade Log ›</a>`)}
    ${fold("Legacy rankings · the top five", `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Manager</th><th>Legacy pts</th><th>Titles</th><th>Playoffs</th><th>Record</th></tr></thead><tbody>${lg}</tbody></table></div><p class="foot pad"><a class="mlink" href="#records">The full all-time ranking →</a></p>`)}
    <section class="panel hm-pages"><h2 class="panel-h">Pages</h2><nav class="jump pad" style="padding-bottom:14px">${pages}</nav></section></div>`;
}
function standingsMini(y) {
  const s = seasonA(y), inProg = !s.complete;
  const rows = s.teams.map((r, i) => `<tr${i < 6 ? ' class="sd-po"' : ""}><td>${r.place}</td><td class="l">${tlabel(y, r.team)}</td><td><b>${rec(r.w, r.l, r.t)}</b></td><td>${f3(r.pct)}</td><td>${pts(r.pf)}</td><td>${pts(r.pa)}</td>${s.weekly ? `<td>${f1(r.xW)}</td><td class="${sgnCls(r.luck)}">${sgn(r.luck)}</td>` : ""}</tr>`).join("");
  return `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Team</th><th>Record</th><th>Pct</th><th>PF</th><th>PA</th>${s.weekly ? "<th>Expected W</th><th>Luck</th>" : ""}</tr></thead><tbody>${rows}</tbody></table></div><p class="foot pad">${inProg ? "Shaded rows hold the six playoff spots today. " : "Shaded rows are the top six in the regular season. "}Regular season only.</p>`;
}
const gameOn = g => !g.final && !!(g.hs || g.as), leftNote = (g, k) => !g.final && g[k + "p"] ? `<em>${gameOn(g) ? `${g[k + "l"]} left to play · ` : ""}projected ${pts(Math.round(g[k + "p"]))}</em>` : "";
function gamesHtml(y, wk) {
  const w = D.seasons[y].weeks.find(w => w.week === wk); if (!w) return `<p class="empty">No games.</p>`;
  const KIND = {final: "Championship", third: "Third place", playoff: "Playoffs", consolation: "Consolation"};
  return `<div class="fb-games">${w.games.map(g => { const hw = g.hr === "WIN", aw = g.ar === "WIN", on = !g.final && gameOn(g), sc = v => g.final || on ? pts(v) : "—"; return `<div class="fb-game${on ? " on" : ""}">${g.kind !== "reg" || !g.final ? `<small>${[g.kind !== "reg" ? (g.round && g.kind === "playoff" ? esc(g.round) : KIND[g.kind]) : "", on ? `<i class="lv">Live</i>` : g.final ? "" : "Up next"].filter(Boolean).join(" · ")}</small>` : ""}<div class="${aw ? "w" : ""}"><span>${tlabel(y, g.a)}</span><b>${sc(g.as)}</b>${leftNote(g, "a")}</div><div class="${hw ? "w" : ""}"><span>${tlabel(y, g.h)}</span><b>${sc(g.hs)}</b>${leftNote(g, "h")}</div></div>`; }).join("")}</div>`;
}

// ---------- Teams ----------
const POS_ORDER = ["QB","RB","WR","TE","K","EDR","IL","DL","LB","CB","S","DB","P","D/ST"];
const posIdx = p => { const i = POS_ORDER.indexOf(p); return i < 0 ? 50 : i; };
function rosterTable(r) { return `<table>${r.players.slice().sort((a, b) => posIdx(a.pos) - posIdx(b.pos) || a.name.localeCompare(b.name)).map(p => `<tr><td>${esc(p.pos || "")}</td><td class="l">${plink(p.name, p.id)}</td><td style="color:var(--muted)">${esc(p.nfl || "")}</td></tr>`).join("")}</table>`; }
function vRosters() {
  const s = seasonA(CUR);
  return subnav("rosters") + head("League Rosters", `All ${s.teams.length} teams, in standings order. Tap a tag for the full team page.`) +
    `<div class="fb-ros">${s.teams.map(t => { const r = D.rosters.rosters.find(r => r.team === t.team); return `<section class="panel fb-ros"><h2 class="panel-h" style="display:block">${tlabel(CUR, t.team)} <span class="hint">${rec(t.w, t.l, t.t)} · ${ord(t.place)}</span></h2>${r ? rosterTable(r) : `<p class="empty">No roster on file.</p>`}</section>`; }).join("")}</div>`;
}
function vPower() {
  const s = seasonA(CUR);
  const rows = s.teams.slice().sort((a, b) => b.vaPct - a.vaPct).map((r, i) => ({...r, pr: i + 1, _cls: ""}));
  const cols = [["#", "pr", r => r.pr], ["Team", r => r.name.toLowerCase(), r => tlabel(CUR, r.team, {mgr: 1}), 1], ["Record", r => r.pct, r => `<b>${rec(r.w, r.l, r.t)}</b>`], ["Standings", "place", r => ord(r.place)],
    ["Versus all", r => r.vaPct, r => rec(r.vaW, r.vaL, r.vaT)], ["VA pct", "vaPct", r => f3(r.vaPct)], ["Points / game", "ppg", r => f1(r.ppg)], ["High", "hi", r => pts(r.hi)], ["Low", "lo", r => pts(r.lo)], ["Top-score weeks", "tops", r => r.tops || "—"], ["Luck", "luck", r => `<span class="${sgnCls(r.luck)}">${sgn(r.luck)}</span>`]];
  return subnav("power") + head(`${CUR} Power Rankings`, `The standings say who won. This says who has been best: every team's score measured against all ${s.teams.length - 1} other teams, every week, through week ${lastWeek(CUR)}.`) +
    `<section class="panel">${sortable("power", cols, rows, [0, 1])}<p class="foot pad">Tap a column to sort. <b>Versus all</b> is a team's record if it had played the whole league every week. <b>Luck</b> is real wins minus the wins that play earned. A team ranked higher here than in the standings has been better than its record.</p></section>${V ? dynastyPower() : ""}`;
}
function dynastyPower() {
  const mx = Math.max(...V.teams.map(t => t.total));
  const rows = V.teams.map(t => `<tr><td>${t.rank}</td><td class="l">${tlabel(CUR, t.team)}</td><td class="pct">${t.index}</td><td>${fv(t.total)}</td><td>${fv(t.offense)}</td><td>${fv(t.idp)}</td><td>${fv(t.picks)}</td><td>${t.age == null ? "—" : t.age.toFixed(1)}</td><td class="l" style="min-width:160px"><div class="fb-stack" title="Offense, defense, picks"><i style="width:${(100 * t.offense / mx).toFixed(1)}%;background:var(--gold)"></i><i style="width:${(100 * (t.idp + t.kicker) / mx).toFixed(1)}%;background:var(--navy-2)"></i><i style="width:${(100 * t.picks / mx).toFixed(1)}%;background:var(--navy-muted)"></i></div></td></tr>`).join("");
  return `<section class="panel" style="margin-top:12px"><h2 class="panel-h">Dynasty power rankings <span class="hint">every player's S&amp;F dynasty value, picks included</span></h2><div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Team</th><th>Strength</th><th>Total value</th><th>Offense</th><th>Defense</th><th>Picks</th><th>Avg age</th><th class="l">Offense · defense · picks</th></tr></thead><tbody>${rows}</tbody></table></div><p class="foot pad"><b>Strength</b> is each roster's total value as a share of the league's best roster, which is 100. Total value adds up every player and future pick a team owns; one player runs from 0 to 100. Average age is weighted by value, so it is the age of the players who matter. ${CREDIT()}</p></section>`;
}
const CREDIT = () => V ? `Order inside each position from FantasyPros, FantasyCalc and <a class="mlink" href="${esc(V.credit.url)}" target="_blank" rel="noopener">RosterAudit.com</a>; priced in S&amp;F scoring. Picks are priced by what S&amp;F drafts have returned.` : "";

// ---------- Players ----------
function vRankings() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const GR = {off: ["QB","RB","WR","TE"], idp: ["DL","LB","DB"]};
  const q = UI.rkQ.trim().toLowerCase();
  let list = V.players.filter(p => (UI.rkPos === "all" || p.grp === UI.rkPos || (GR[UI.rkPos] || []).includes(p.grp)) && (UI.rkOwn === "all" || (UI.rkOwn === "fa" ? p.team == null : String(p.team) === UI.rkOwn)) && (!q || p.name.toLowerCase().includes(q)));
  const shown = list.slice(0, 400).map(p => ({...p}));
  const cols = [["#", "rank", r => r.rank], ["Player", r => r.name.toLowerCase(), r => `<a class="mlink fb-nm" href="#player-${r.slug}">${esc(r.name)}</a>`, 1], ["Pos", "grp", r => `${esc(r.pos)}<span class="fb-mini"> ${r.grp}${r.posRank}</span>`], ["NFL", r => r.nfl || "", r => esc(r.nfl || "—")], ["Age", "age", r => r.age == null ? "—" : r.age.toFixed(1)], ["Manager", r => r.team == null ? "zz" : (person(towner(CUR, r.team)) || {key: ""}).key, r => r.team == null ? `<span class="fb-mini">Free agent</span>` : tag(towner(CUR, r.team)), 1],
    ["Value", "value", r => `<b>${vbtn(r)}</b>`], ["PPG " + CUR, "ppg26", r => r.ppg26 == null ? "—" : r.ppg26.toFixed(1)], ["Games", "g26", r => r.g26 || "—"], ["PPG " + (CUR - 1), "ppg25", r => r.ppg25 == null ? "—" : r.ppg25.toFixed(1)], ["30-day", r => r.trend30 == null ? -1e8 : r.trend30, r => r.trend30 == null ? "" : `<span class="${r.trend30 > 0 ? "dh-up" : r.trend30 < 0 ? "dh-dn" : ""}">${r.trend30 > 0 ? "+" : r.trend30 < 0 ? "−" : ""}${Math.abs(r.trend30) ? fv(Math.abs(r.trend30) / 100) : "—"}</span>`]];
  const teams = seasonA(CUR).teams.slice().sort((a, b) => a.name.localeCompare(b.name));
  return subnav("rankings") + head("S&F Rankings", `Dynasty trade value for every player who matters in this league: offense, defense and kickers on one scale, built for a 1QB league with ${L.numStarters} starters.`) +
    `<section class="panel"><div class="fb-pick">${picker("rkPos", "Position", UI.rkPos, [["all","All positions"],["off","Offense"],["idp","Defense"],"QB","RB","WR","TE",["DL","DL (EDR, IL)"],"LB",["DB","DB (CB, S)"],"K"])}${picker("rkOwn", "Team", UI.rkOwn, [["all","Everyone"],["fa","Free agents"], ...teams.map(t => [t.team, t.name])])}<label class="sd-pick"><span>Search</span><input type="search" id="rkQ" value="${esc(UI.rkQ)}" placeholder="Player name" autocomplete="off"></label></div>
    ${sortable("rank", cols, shown, [0, 1])}<p class="foot pad">${list.length > 400 ? `Showing the top 400 of ${list.length}. ` : `${list.length} players. `}Tap a column to sort. <b>Value</b> runs from 0 to 100; tap one to see how it was built. Tap a name for the player's page. <b>PPG</b> is points per game under this league's scoring. <b>30-day</b> is the market's move over the last month. ${CREDIT()} <a class="mlink" href="#methods">How the values work →</a></p></section>`;
}

function whyTable(x) {
  return `<div class="scroll"><table class="fb-t fb-why"><tbody>${x.why.map((w, i) => `<tr${i === x.why.length - 1 ? ' class="tot"' : ""}><td class="l"><b>${esc(w[0])}</b><small>${w[2]}</small></td><td class="pct">${typeof w[1] === "number" ? (Number.isInteger(w[1]) && w[1] !== 0 ? w[1] : (+w[1]).toFixed(w[0].startsWith("Points above") ? 2 : 1)) : esc(w[1])}</td></tr>`).join("")}</tbody></table></div>`;
}
function whyPop(slug) {
  const x = VS[slug]; if (!x) return;
  popup(`<h3>${esc(x.name)}</h3><p class="sub">${esc(x.pos)}${x.nfl ? " · " + esc(x.nfl) : ""} · S&amp;F value ${fv(x.value)} · ${ord(x.rank)} overall, ${x.grp}${x.posRank}</p>${whyTable(x)}<p class="foot" style="margin:10px 0 0">${x.src === "market" ? `Offense is priced by the market. <a class="mlink" href="${esc(V.credit.url)}" target="_blank" rel="noopener">${esc(V.credit.text)}</a>.` : "Defense and kickers are priced by the hub's own model."} <a class="mlink" href="#player-${x.slug}">Player page →</a> · <a class="mlink" href="#methods">How the values work →</a></p>`);
}
const STATCOLS = {
  QB: [["Cmp","cmp"],["Att","att"],["Pass yds","pyd"],["Pass TD","ptd"],["Int","int"],["Rush","car"],["Rush yds","ryd"],["Rush TD","rtd"],["Fum lost","fum"]],
  RB: [["Rush","car"],["Rush yds","ryd"],["Rush TD","rtd"],["Tgt","tgt"],["Rec","rec"],["Rec yds","cyd"],["Rec TD","ctd"],["Fum lost","fum"]],
  WR: [["Tgt","tgt"],["Rec","rec"],["Rec yds","cyd"],["Rec TD","ctd"],["Rush","car"],["Rush yds","ryd"],["Rush TD","rtd"],["Fum lost","fum"]],
  K: [["FG made","fgm"],["FG att","fga"],["50+","fg50"],["XP made","xpm"],["XP att","xpa"]],
  IDP: [["Solo","solo"],["Ast","ast"],["TFL","tfl"],["Sacks","sack"],["QB hits","qbh"],["Int","dint"],["Pass def","pd"],["FF","ff"],["FR","fr"],["TD","dtd"]]};
function vPlayer(slug) {
  const x = V && VS[slug]; if (!x) return vRankings();
  const o = x.team != null ? towner(CUR, x.team) : null, op = person(o);
  const cols = STATCOLS[x.grp] || (x.grp === "TE" ? STATCOLS.WR : STATCOLS.IDP);
  const num = v => v == null ? "—" : (Number.isInteger(v) ? v.toLocaleString("en-US") : v.toFixed(1));
  const stats = x.hist.length ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th>Team</th><th>G</th>${cols.map(c => `<th>${c[0]}</th>`).join("")}<th>Points</th><th>PPG</th></tr></thead><tbody>${x.hist.map(h => `<tr><td class="l"><b>${h.y}</b></td><td>${esc(h.team || "")}</td><td>${h.g}</td>${cols.map(c => `<td>${num(h.st[c[1]])}</td>`).join("")}<td>${pts(h.pts)}</td><td class="pct">${h.ppg.toFixed(1)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad">Regular season. Points and PPG use this league's scoring. NFL stats from nflverse.</p>` : `<p class="empty">No NFL games on file for 2024 to ${CUR}.</p>`;
  const cur = x.hist.find(h => h.y === CUR && h.wk);
  let weekly = "";
  if (cur) { const ws = Object.keys(cur.wk).map(Number).sort((a, b) => a - b), mx = Math.max(...ws.map(w => cur.wk[w]), 1);
    weekly = fold(`${CUR} week by week`, `<div class="sd-luck">${ws.map(w => `<div><span><b style="text-align:left">Week ${w}</b></span><div class="sd-bar"><i style="--w:${Math.max(0, 100 * cur.wk[w] / mx).toFixed(1)}%"></i></div><b>${pts(cur.wk[w])}</b></div>`).join("")}</div><p class="foot pad">Fantasy points each week under this league's scoring. Weeks he did not play are left out.</p>`); }
  const img = x.img ? `<img src="${esc(x.img)}" alt="" onerror="this.remove();this.closest('.mhead')&&this.closest('.mhead').classList.add('nophoto')">` : "";
  return subnav("rankings") + `<div class="mhead${x.img ? "" : " nophoto"}" style="--team:${op ? op.color : "var(--gold)"}">${img}<div class="body"><p class="eyebrow">${esc(x.pos)}${x.nfl ? " · " + esc(x.nfl) : ""}${x.age ? " · age " + x.age.toFixed(1) : ""}${x.exp != null && x.exp !== "" ? " · " + (+x.exp === 0 ? "rookie" : "year " + (+x.exp + 1)) : ""}</p><h1>${esc(x.name)}</h1>
    <div class="mline"><span class="pill gold">S&amp;F value ${fv(x.value)}</span><span class="pill">${ord(x.rank)} overall</span><span class="pill">${x.grp}${x.posRank}</span>${x.sys && x.sys.fcT ? `<span class="pill">Trade price ${x.sys.fcT > 0 ? "+" : "−"}${Math.abs(x.sys.fcT).toLocaleString("en-US")} in 30 days</span>` : ""}${o ? ` ${tag(o)} <span class="fb-mini">${esc(tname(CUR, x.team))}</span>` : `<span class="pill">Free agent</span>`}</div>
    <div class="mlinks"><a href="#rankings">S&amp;F Rankings</a>${op ? `<a href="#team-${op.slug}">${esc(tname(CUR, x.team))}</a>` : ""}<a href="#compare">Trade Compare</a></div></div></div>
    ${FOLDALL}<div class="stack">
    <section class="panel"><dl class="stats"><div><dt>S&amp;F value</dt><dd>${fv(x.value)}</dd></div><div><dt>Overall rank</dt><dd>${x.rank}</dd></div><div><dt>Position rank</dt><dd>${x.grp}${x.posRank}</dd></div><div><dt>PPG ${CUR}</dt><dd>${x.ppg26 == null ? "—" : x.ppg26.toFixed(1)}</dd></div><div><dt>Games ${CUR}</dt><dd>${x.g26 || "—"}</dd></div><div><dt>PPG ${CUR - 1}</dt><dd>${x.ppg25 == null ? "—" : x.ppg25.toFixed(1)}</dd></div></dl></section>
    ${fold("How this value was built", whyTable(x) + `<p class="foot pad">${CREDIT()} <a class="mlink" href="#methods">How the values work →</a></p>`)}
    ${fold("Three seasons", stats)}${weekly}</div>`;
}

// ---------- Trade Compare ----------
function vCompare() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const teams = seasonA(CUR).teams.slice().sort((a, b) => a.name.localeCompare(b.name));
  const mine = Object.values(P).find(p => p.id === "720259");
  const a = UI.cmpA && teams.some(t => String(t.team) === String(UI.cmpA)) ? +UI.cmpA : (mine && mine.team) || teams[0].team;
  const b = UI.cmpB && String(UI.cmpB) !== String(a) && teams.some(t => String(t.team) === String(UI.cmpB)) ? +UI.cmpB : teams.find(t => t.team !== a).team;
  const assets = t => [...V.players.filter(p => p.team === t).map(p => ({k: "p|" + p.name + "|" + p.pos, label: p.name, sub: `${p.pos}${p.nfl ? " · " + p.nfl : ""}${p.age ? " · " + p.age.toFixed(0) : ""}`, v: p.value})),
    ...V.picks.filter(k => k.owner === t && k.round <= 5).sort((x, y) => x.season - y.season || x.round - y.round).map(k => ({k: `k|${k.season}|${k.round}|${k.from}`, label: `${k.season} round ${k.round}`, sub: `${k.season === Math.min(...D.picks.seasons) && k.tier ? k.tier + " · " : ""}${k.traded ? "from " + k.fromName : "own pick"}`, v: k.value, pick: 1}))];
  const side = (t, key) => { const as = assets(t), sel = UI.cmpSel[key + t] || (UI.cmpSel[key + t] = {}); const chosen = as.filter(x => sel[x.k]); const tot = chosen.reduce((n, x) => n + x.v, 0);
    return {t, as, chosen, tot, html: `<div><h3 class="pad" style="margin:12px 0 6px">${tlabel(CUR, t)} gives <span class="fb-mini">${chosen.length} picked · ${fv(tot)}</span></h3><div class="fb-cmp">${as.map(x => `<label${x.pick ? ' class="pk"' : ""}><input type="checkbox" data-cmp="${key + t}" value="${esc(x.k)}"${sel[x.k] ? " checked" : ""}><span><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></span><i>${fv(x.v)}</i></label>`).join("")}</div></div>`}; };
  const A1 = side(a, "a"), B1 = side(b, "b");
  let verdict = `<p class="empty">Tick the players and picks each team gives up.</p>`;
  if (A1.chosen.length || B1.chosen.length) {
    const big = Math.max(A1.tot, B1.tot), diff = Math.abs(A1.tot - B1.tot), pctd = big ? diff / big : 0;
    const win = A1.tot === B1.tot ? null : (A1.tot > B1.tot ? b : a);   // the team receiving more value
    const word = pctd <= 0.05 ? "An even trade." : pctd <= 0.15 ? "A slight edge." : pctd <= 0.30 ? "A clear win." : "A lopsided trade.";
    const best = [...A1.chosen, ...B1.chosen].sort((x, y) => y.v - x.v)[0];
    verdict = `<dl class="stats"><div><dt>${esc(tname(CUR, a))} gives</dt><dd>${fv(A1.tot)}</dd></div><div><dt>${esc(tname(CUR, b))} gives</dt><dd>${fv(B1.tot)}</dd></div><div><dt>Gap</dt><dd>${fv(diff)}</dd></div><div><dt>Gap, share of the bigger side</dt><dd>${(100 * pctd).toFixed(0)}%</dd></div></dl>
      <p class="pad" style="margin:10px 0 12px;font-size:16px"><b>${word}</b> ${win && pctd > 0.05 ? `${tlabel(CUR, win)} comes out ahead by ${fv(diff)}.` : ""} ${best ? `The best piece in the deal is <b>${esc(best.label)}</b> (${fv(best.v)}).` : ""}</p>`;
  }
  const opt = teams.map(t => [t.team, t.name]);
  return subnav("compare") + head("Trade Compare", "Tick what each team gives up. The hub adds up the dynasty value on each side.") + `<div class="stack">
    <section class="panel"><h2 class="panel-h">The trade <button type="button" class="yr-b" id="cmpClear" style="margin-left:auto">Clear</button></h2><div class="fb-pick">${picker("cmpA", "Team", a, opt)}${picker("cmpB", "Trading with", b, opt.filter(o => o[0] !== a))}</div>${verdict}</section>
    <section class="panel"><div class="grid2">${A1.html}${B1.html}</div><p class="foot pad">Values are added up as they stand. Within 5% is even, within 15% a slight edge, within 30% a clear win. One star is usually worth more than two lesser players with the same total, so weigh the best piece in the deal. Picks cover rounds 1 to 5. ${CREDIT()}</p></section></div>`;
}
function vTeam(slug) {
  const p = Object.values(P).find(p => p.slug === slug && p.active); if (!p) return vRosters();
  const y = CUR, r = trow(y, p.team), c = A.careers[p.id], ros = D.rosters.rosters.find(x => x.team === p.team);
  const tv = V && V.teams.find(t => t.team === p.team);
  const grid = (seasonA(y).grid || {})[p.team] || [];
  const sched = grid.map(g => `<tr><td>${g.wk}</td><td class="l">${tlabel(y, g.opp)}</td><td><b class="${g.res === "W" ? "dh-up" : g.res === "L" ? "dh-dn" : ""}" style="margin:0">${g.res}</b></td><td>${pts(g.pts)}–${pts(g.oppPts)}</td><td>${g.beat} of ${g.of}</td></tr>`).join("");
  const mine = D.picks.picks.filter(k => k.owner === p.team);
  const byYear = {}; mine.forEach(k => (byYear[k.season] = byYear[k.season] || []).push(k));
  const picks = Object.keys(byYear).sort().map(yy => `<tr><td class="l"><b>${yy}</b></td><td class="l">${byYear[yy].sort((a, b) => a.round - b.round).map(k => pickBtn(k, `Rd ${k.round}${k.traded ? " · " + esc(k.fromName) : ""}`)).join(" ")}</td><td>${byYear[yy].length}</td></tr>`).join("");
  const tr = D.trades.filter(t => t.season === y && t.sides.some(s => s.team === p.team)).map(tradeHtml).join("");
  return subnav("rosters") + `<div class="mhead${p.photo ? "" : " nophoto"}" style="--team:${p.color}">${p.photo ? `<img src="${p.photo}" alt="">` : ""}<div class="body"><p class="eyebrow">${esc(p.name)}${p.known && p.username ? " · " + esc(p.username) : ""}</p><h1>${esc(r.name)}</h1>
    <div class="mline"><span class="pill gold">${rec(r.w, r.l, r.t)} · ${ord(r.place)}</span><span class="pill">${pts(r.pf)} points for</span><span class="pill">Versus all ${rec(r.vaW, r.vaL, r.vaT)}</span><span class="pill">Luck ${sgn(r.luck)}</span>${tv ? `<span class="pill">Roster value ${fv(tv.total)} · ${ord(tv.rank)}</span>` : ""}</div>
    <div class="mlinks"><a href="#manager-${p.slug}">Career page</a>${V ? `<a href="#compare">Trade Compare</a>` : ""}<a href="#rosters">All rosters</a><a href="https://www.fleaflicker.com/nfl/leagues/${L.leagueId}/teams/${p.team}" target="_blank" rel="noopener">On Fleaflicker ↗</a></div></div></div>
    ${FOLDALL}<div class="stack">
    <section class="panel"><dl class="stats"><div><dt>Record</dt><dd>${rec(r.w, r.l, r.t)}</dd></div><div><dt>Points / game</dt><dd>${f1(r.ppg)}</dd></div><div><dt>Expected wins</dt><dd>${f1(r.xW)}</dd></div><div><dt>Luck</dt><dd>${sgn(r.luck)}</dd></div><div><dt>Schedule</dt><dd>${f3(r.sos)}</dd></div><div><dt>Career titles</dt><dd>${c.titles.length}</dd></div></dl></section>
    ${fold("Roster", ros ? `<div class="grid2 pad" style="padding-top:10px;padding-bottom:12px"><div><table>${rosterRows(ros, 0)}</table></div><div><table>${rosterRows(ros, 1)}</table></div></div>${V ? `<p class="foot pad">Sorted by dynasty value, on a 0 to 100 scale. Tap a value to see how it was built. ${CREDIT()}</p>` : ""}` : `<p class="empty">No roster on file.</p>`, `${ros ? ros.players.length : 0} players`)}
    ${fold(`${y} week by week`, `<div class="scroll"><table class="fb-t"><thead><tr><th>Wk</th><th class="l">Opponent</th><th></th><th>Score</th><th>Teams beaten</th></tr></thead><tbody>${sched}</tbody></table></div><p class="foot pad">Teams beaten is how many of the other ${seasonA(y).teams.length - 1} teams this score would have beaten that week.</p>`)}
    ${fold("Draft picks owned", picks ? `<div class="scroll"><table><thead><tr><th class="l">Draft</th><th class="l">Rounds</th><th>Picks</th></tr></thead><tbody>${picks}</tbody></table></div><p class="foot pad">A team name on a pick means it came in a trade. Tap any pick for its price and history.</p>` : `<p class="empty">No picks on file.</p>`)}
    ${fold(`Trades in ${y}`, tr || `<p class="empty">No trades this season.</p>`)}</div>`;
}
function rosterRows(ros, half) {
  const off = ["QB","RB","WR","TE","K","P","D/ST"]; const ps = ros.players.filter(p => off.includes(p.pos) === (half === 0)).sort((a, b) => posIdx(a.pos) - posIdx(b.pos) || a.name.localeCompare(b.name));
  const val = p => { const x = VP[p.id]; return x ? x.value : 0; };
  if (V) ps.sort((a, b) => val(b) - val(a));
  return `<thead><tr><th class="l" colspan="3">${half === 0 ? "Offense and kicker" : "Defense"} · ${ps.length}</th>${V ? "<th>Value</th>" : ""}</tr></thead><tbody>${ps.map(p => `<tr><td class="l" style="width:44px;color:var(--muted)"><b>${esc(p.pos || "")}</b></td><td class="l">${plink(p.name, p.id)}</td><td style="color:var(--muted)">${esc(p.nfl || "")}</td>${V ? `<td class="pct">${vbtn(VP[p.id])}</td>` : ""}</tr>`).join("")}</tbody>`;
}

// ---------- Trades ----------
function tradeHtml(t) {
  const d = new Date(t.date + "T12:00:00Z").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"});
  return `<div class="fb-tr"><h3>${d}</h3><div class="sides">${t.sides.map(s => { const o = towner(t.season, s.team); return `<div>${o ? tag(o) + " " : ""}<b>${esc(s.name)}</b> <span class="fb-mini">received</span><ul>${s.get.map(g => g.kind === "pick" ? `<li>${roundBtn(g.round, `${g.season} round ${g.round} pick`)}</li>` : `<li>${plink(g.name, g.id)} <span class="fb-mini">${esc(g.pos || "")}${g.nfl ? " · " + esc(g.nfl) : ""}</span></li>`).join("") || "<li>Nothing listed</li>"}</ul></div>`; }).join("")}</div></div>`;
}
function vTrades() {
  const list = D.trades.filter(t => t.season === CUR);
  return subnav("trades") + head("Trade Log", `Every trade of the ${CUR} season, newest first.`) + `<section class="panel">${list.map(tradeHtml).join("") || `<p class="empty">No trades yet this season.</p>`}</section>`;
}
function vTradeHist() {
  const ys = [...new Set(D.trades.map(t => t.season))].sort((a, b) => b - a);
  const owners = {}; D.trades.forEach(t => t.sides.forEach(s => { const o = towner(t.season, s.team); if (o) owners[o] = (owners[o] || 0) + 1; }));
  const ol = Object.keys(owners).sort((a, b) => owners[b] - owners[a]);
  const list = D.trades.filter(t => (UI.trSeason === "all" || t.season == UI.trSeason) && (UI.trMgr === "all" || t.sides.some(s => towner(t.season, s.team) === UI.trMgr)));
  const perYear = ys.slice().reverse().map(y => [y, D.trades.filter(t => t.season === y).length]); const mx = Math.max(...perYear.map(x => x[1]));
  const bars = `<div class="sd-luck">${perYear.map(([y, n]) => `<div><span><b style="text-align:left">${y}</b></span><div class="sd-bar"><i style="--w:${(100 * n / mx).toFixed(1)}%"></i></div><b>${n}</b></div>`).join("")}</div>`;
  const most = `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Manager</th><th>Trades</th><th>Seasons</th><th>Per season</th></tr></thead><tbody>${ol.map((o, i) => { const n = A.careers[o].rows.filter(r => r.season >= 2015).length; return `<tr><td>${i + 1}</td><td class="l">${olabel(o)}</td><td class="pct">${owners[o]}</td><td>${n}</td><td>${(owners[o] / n).toFixed(1)}</td></tr>`; }).join("")}</tbody></table></div>`;
  return subnav("trade-history") + head("Trade History", `All ${D.trades.length} trades on Fleaflicker, 2015 to ${CUR}.`) + FOLDALL + `<div class="stack">
    <div class="grid2">${fold("Trades by season", bars)}${fold("Most active traders", most)}</div>
    <section class="panel"><h2 class="panel-h">Every trade <span class="hint">${list.length} shown</span></h2><div class="fb-pick">${picker("trSeason", "Season", UI.trSeason, [["all", "All seasons"], ...ys])}${picker("trMgr", "Manager", UI.trMgr, [["all", "All managers"], ...ol.map(o => [o, P[o].name])])}</div>${list.map(tradeHtml).join("") || `<p class="empty">No trades match.</p>`}</section></div>`;
}
function vPicks() {
  const ys = D.picks.seasons; const y = UI.picks && ys.includes(+UI.picks) ? +UI.picks : ys[0];
  const ps = D.picks.picks.filter(p => p.season === y), traded = ps.filter(p => p.traded);
  const tm = seasonA(CUR).teams;
  const sum = tm.map(t => { const mine = ps.filter(p => p.owner === t.team); return [t, mine]; }).sort((a, b) => b[1].length - a[1].length)
    .map(([t, mine]) => `<tr><td class="l">${tlabel(CUR, t.team)}</td><td>${mine.filter(p => p.round <= 3).length}</td><td class="pct">${mine.length}</td><td class="l">${mine.filter(p => p.traded).sort((a, b) => a.round - b.round).map(p => pickBtn(p, `Rd ${p.round} · ${esc(p.fromName)}`)).join(" ") || `<span class="fb-mini">None</span>`}</td></tr>`).join("");
  const tr = traded.sort((a, b) => a.round - b.round).map(p => `<tr><td>${pickBtn(p, p.round)}</td><td class="l">${tlabel(CUR, p.from)}</td><td class="l">${tlabel(CUR, p.owner)}</td></tr>`).join("");
  return subnav("picks") + head("Draft Picks", "Who owns every pick in the coming drafts, and which ones have changed hands.", picker("pickYear", "Draft", y, ys)) + FOLDALL + `<div class="stack">
    ${fold(`Picks owned · ${y} draft`, `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Team</th><th>Rounds 1 to 3</th><th>All picks</th><th class="l">Picks from trades</th></tr></thead><tbody>${sum}</tbody></table></div>`)}
    ${fold(`Traded picks · ${y} draft`, traded.length ? `<div class="scroll"><table class="fb-t"><thead><tr><th>Round</th><th class="l">Original team</th><th class="l">Now owned by</th></tr></thead><tbody>${tr}</tbody></table></div>` : `<p class="empty">No picks in this draft have changed hands.</p>`, `${traded.length} of ${ps.length}`)}</div>`;
}

// ---------- Drafts ----------
function vDraftHist() {
  const ys = Object.keys(D.drafts).map(Number).sort((a, b) => b - a); const y = UI.draft && D.drafts[UI.draft] ? +UI.draft : ys[0];
  const yahoo = seasonA(y).platform === "Yahoo";
  const made = D.drafts[y].filter(p => p.o != null && p.p);
  const rows = made.map(p => `<tr><td>${p.r}.${String(p.s).padStart(2, "0")}</td><td>${p.o}</td><td class="l"><b>${p.p ? plink(p.p.name, p.p.id) : "—"}</b></td><td>${p.p ? esc(p.p.pos || "") : ""}</td><td>${p.p ? esc(p.p.nfl || "") : ""}</td><td class="l">${tlabel(y, p.team)}</td></tr>`).join("");
  return subnav("draft-history") + head("Draft History", `Every draft on file, 2009 to ${ys[0]}.`, picker("draftYear", "Draft", y, ys)) +
    `<section class="panel"><h2 class="panel-h">${y} draft <span class="hint">${made.length} picks</span></h2><div class="scroll"><table class="fb-t"><thead><tr><th>Pick</th><th>Overall</th><th class="l">Player</th><th>Pos</th><th>NFL</th><th class="l">Team</th></tr></thead><tbody>${rows}</tbody></table></div>${yahoo ? `<p class="foot pad">A Yahoo draft. The early rounds are on file.</p>` : ""}</section>`;
}

// ---------- Season ----------
function vSeason() {
  const opts = [["career", "Career · all seasons"], ...allSeasons()];
  const y = UI.season || CUR;
  const top = subnav("season") + head("Season Dashboard", "Who is good, who is lucky and who has had it rough: every team measured against the whole league, week by week.", picker("sdYear", "Season", y, opts));
  if (y === "career") return top + seasonCareer();
  const s = seasonA(y);
  if (!s.weekly) return top + `<p class="sd-note"><b>${y} was played on Yahoo.</b> Final standings and the playoff bracket are on file. Weekly scores are not, so the luck and schedule numbers start in 2015.</p><div class="stack">${fold(`${y} standings`, standingsMini(y))}${fold(`${y} playoffs`, D.seasons[y].weeks.map(w => `<h3 class="pad" style="margin:12px 0 0;font-family:var(--font-display);text-transform:uppercase;font-size:14px;color:var(--muted)">Week ${w.week}</h3>${gamesHtml(y, w.week)}`).join(""))}</div>`;
  const T = s.teams, n = T.length, by = (k, d = -1) => T.slice().sort((a, b) => d * (a[k] - b[k]))[0];
  const bv = by("vaPct"), lk = by("luck"), ul = by("luck", 1), ts = by("sos");
  const facts = `<dl class="facts sd-facts"><div><dt>Best versus all</dt><dd>${tag(bv.owner) || esc(bv.name)}</dd><small>${f3(bv.vaPct)}</small></div><div><dt>Luckiest</dt><dd>${tag(lk.owner) || esc(lk.name)}</dd><small>${sgn(lk.luck)} wins</small></div><div><dt>Unluckiest</dt><dd>${tag(ul.owner) || esc(ul.name)}</dd><small>${sgn(ul.luck)} wins</small></div><div><dt>Toughest schedule</dt><dd>${tag(ts.owner) || esc(ts.name)}</dd><small>opponents ${f3(ts.sos)}</small></div></dl>`;
  const note = s.complete ? "" : `<p class="sd-note"><b>${y} is in progress.</b> Through week ${lastWeek(y)} of the regular season.</p>`;
  const rows = T.map(r => ({...r, _cls: r.playoff || (!s.complete && r.place <= 6) ? "sd-po" : ""}));
  const cols = [["#", "place", r => r.place], ["Team", r => r.name.toLowerCase(), r => tlabel(y, r.team), 1], ["Record", r => r.pct, r => `<b>${rec(r.w, r.l, r.t)}</b>`], ["Pct", "pct", r => f3(r.pct)], ["PF", "pf", r => pts(r.pf)], ["PA", "pa", r => pts(r.pa)], ["PPG", "ppg", r => f1(r.ppg)],
    ["Expected", "xW", r => `${f1(r.xW)}-${f1(r.gp - r.xW)}`], ["Luck", "luck", r => `<span class="${sgnCls(r.luck)}">${sgn(r.luck)}</span>`], ["Versus all", r => r.vaPct, r => rec(r.vaW, r.vaL, r.vaT)], ["VA pct", "vaPct", r => f3(r.vaPct)], ["Schedule", "sos", r => f3(r.sos)], ["Top scores", "tops", r => r.tops || "—"]];
  if (s.complete) cols.push(["Finish", r => ["Champion","Runner-up","Third place","Fourth place","Lost in first round","Missed playoffs"].indexOf(r.finish), r => r.finish === "Champion" ? `<span class="pill gold">Champion</span>` : esc(r.finish)]);
  const standings = sortable("sd" + y, cols, rows, [0, 1]) + `<p class="foot pad">Tap a column to sort. <b>Expected</b> is the record a team would have if it played an average opponent every week: its share of the league beaten, summed. <b>Luck</b> is real wins minus expected wins. <b>Versus all</b> is its record against every other team's score every week. <b>Schedule</b> is how good its opponents were in the weeks they met; .500 is average. Shaded rows ${s.complete ? "made the playoffs" : "hold the six playoff spots today"}.</p>`;
  const mx = Math.max(...T.map(r => Math.abs(r.luck)), 0.1);
  const luck = `<div class="sd-luck">${T.slice().sort((a, b) => b.luck - a.luck).map(r => `<div><span>${tag(r.owner) || esc(r.name)}</span><div class="sd-axis"><i class="${r.luck >= 0 ? "up" : "dn"}" style="--w:${(50 * Math.abs(r.luck) / mx).toFixed(1)}%"></i></div><b class="${sgnCls(r.luck)}">${sgn(r.luck)}</b></div>`).join("")}</div><p class="foot pad">Right of the line: won more games than its scoring earned. Left: lost more than it deserved.</p>`;
  const sos = `<div class="sd-luck">${T.slice().sort((a, b) => b.sos - a.sos).map(r => `<div><span>${tag(r.owner) || esc(r.name)}</span><div class="sd-bar"><i style="--w:${(100 * r.sos).toFixed(1)}%"></i></div><b>${f3(r.sos)}</b></div>`).join("")}</div><p class="foot pad">Average versus-all percentage of the opponent each week; .500 is an average opponent.</p>`;
  // schedule swap
  let gain = null, drop = null;
  const pc = v => (v[0] + .5 * v[2]) / (v[0] + v[1] + v[2]);
  const sw = T.map(a => `<tr><td class="l">${tag(a.owner) || esc(a.name)}</td>${T.map(b => { const v = s.swap[a.team][b.team], own = a.team === b.team, d = pc(v) - pc(s.swap[a.team][a.team]);
    if (!own) { if (!gain || d > gain.d) gain = {a, b, v, d}; if (!drop || d < drop.d) drop = {a, b, v, d}; }
    return `<td class="${own ? "own" : d > 0.0001 ? "up" : d < -0.0001 ? "dn" : ""}">${rec(v[0], v[1], v[2])}</td>`; }).join("")}</tr>`).join("");
  const short = r => { const p = person(r.owner); return p ? esc(p.key) : esc(r.name); };
  const swap = `<p class="pad" style="margin:10px 0 0">Biggest gain: ${tag(gain.a.owner) || esc(gain.a.name)} went <b>${rec(gain.a.w, gain.a.l, gain.a.t)}</b>; with ${short(gain.b)}'s schedule, <b>${rec(...gain.v)}</b>. Biggest drop: ${tag(drop.a.owner) || esc(drop.a.name)} went <b>${rec(drop.a.w, drop.a.l, drop.a.t)}</b>; with ${short(drop.b)}'s schedule, <b>${rec(...drop.v)}</b>.</p>
    <div class="scroll"><table class="x-grid fb-t"><thead><tr><th class="l">Manager</th>${T.map(b => `<th>${short(b)}</th>`).join("")}</tr></thead><tbody>${sw}</tbody></table></div><p class="foot pad">Read across: the row manager's record if he had played the column manager's schedule. Outlined is his real schedule; green is better than real, red is worse. When the borrowed schedule has him facing himself, he plays that schedule's owner instead. Swapped games are decided on points alone.</p>`;
  const wks = s.regWeeks;
  const va = `<div class="scroll"><table class="sd-grid"><thead><tr><th class="l">Team</th>${wks.map(w => `<th>${w}</th>`).join("")}</tr></thead><tbody>${T.slice().sort((a, b) => b.vaPct - a.vaPct).map(r => `<tr><td class="l">${tag(r.owner) || esc(r.name)}</td>${s.grid[r.team].map(g => `<td style="--h:${(g.beat / g.of).toFixed(3)}" class="sd-${g.res}" title="Week ${g.wk}: beat ${g.beat} of ${g.of} teams. Real game ${g.res === "W" ? "won" : g.res === "L" ? "lost" : "tied"} ${pts(g.pts)}-${pts(g.oppPts)} vs ${esc(tname(y, g.opp))}">${g.beat}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="foot pad">Each square is how many of the other ${n - 1} teams that score would have beaten that week; darker is better. The line under a square shows the real result: green for a win, red for a loss.</p>`;
  const so = by("sos", 1), tp = by("tops"), pf = by("pf");
  const aw = (k, r, txt) => `<div><dt>${k}</dt><dd>${tlabel(y, r.team)} <span class="fb-mini">· ${txt}</span></dd></div>`;
  const awards = `<dl class="hof-dl">${aw("Best team on paper", bv, `versus-all ${rec(bv.vaW, bv.vaL, bv.vaT)}, ${f3(bv.vaPct)}`)}${aw("Scoring title", pf, `${pts(pf.pf)} points, ${f1(pf.ppg)} a game`)}${aw("Smoke and Mirrors", lk, `${sgn(lk.luck)} wins more than the scoring earned`)}${aw("Black Cat Award", ul, `${sgn(ul.luck)} wins against what the scoring earned`)}${aw("Murderers' Row", ts, `toughest schedule, opponents played ${f3(ts.sos)} ball`)}${aw("Cupcake Tour", so, `softest schedule, opponents played ${f3(so.sos)} ball`)}${tp.tops ? aw("Weekly high scores", tp, `top score in the league ${plural(tp.tops, "time")}`) : ""}</dl>`;
  const wk = UI.week && D.seasons[y].weeks.some(w => w.week == UI.week) ? +UI.week : (s.complete ? Math.max(...D.seasons[y].weeks.map(w => w.week)) : lastWeek(y));
  return top + `<div id="sdBody">${note}${facts}${FOLDALL}<div class="stack">
    ${fold("Standings · real record vs. expected", standings)}
    ${fold(`Season awards · ${y}`, awards)}
    <div class="grid2">${fold("Luck scale · wins above or below expected", luck)}${fold("Strength of schedule · toughest first", sos)}</div>
    ${fold("Schedule swap · his record with someone else's schedule", swap)}
    ${fold("Versus all · teams beaten each week", va)}
    ${fold(`Week ${wk} scoreboard`, gamesHtml(y, wk), `<a href="#scores">Every week ›</a>`)}</div></div>`;
}
function seasonCareer() {
  const rows = Object.values(A.careers).filter(c => c.wkGames > 0).map(c => { const rs = c.rows.filter(r => r.xW != null); const w = rs.reduce((n, r) => n + r.w, 0), l = rs.reduce((n, r) => n + r.l, 0), t = rs.reduce((n, r) => n + r.t, 0); return {...c, sw: w, sl: l, st: t, spct: (w + .5 * t) / (w + l + t), ns: rs.length}; });
  const cols = [["Manager", r => P[r.id].name.toLowerCase(), r => olabel(r.id), 1], ["Seasons", "ns", r => r.ns], ["Record", r => r.spct, r => `<b>${rec(r.sw, r.sl, r.st)}</b>`], ["Pct", "spct", r => f3(r.spct)], ["Expected W", "xW", r => f1(r.xW)], ["Luck", "luck", r => `<span class="${sgnCls(r.luck)}">${sgn(r.luck)}</span>`], ["Luck / season", r => r.luck / r.ns, r => sgn(r.luck / r.ns, 2)], ["Versus all", r => r.vaPct, r => rec(r.vaW, r.vaL, r.vaT)], ["VA pct", "vaPct", r => f3(r.vaPct)], ["Schedule", "sos", r => f3(r.sos)], ["PPG", "ppg", r => f1(r.ppg)], ["Top scores", "tops", r => r.tops || "—"]];
  return `<p class="sd-note"><b>Career, ${Math.min(...weeklySeasons())} to ${CUR}.</b> Regular-season games, Yahoo and Fleaflicker, every weekly score on file.</p><section class="panel">${sortable("sdcareer", cols, rows, [8, -1])}<p class="foot pad">Tap a column to sort. Luck is real wins minus the wins a manager's scoring earned; over a career it should drift toward zero.</p></section>`;
}
function vScores() {
  const y = UI.season && UI.season !== "career" ? +UI.season : CUR; const ws = D.seasons[y].weeks.filter(w => w.games.length), started = ws.filter(w => w.games.some(g => g.final || gameOn(g)));
  const wk = UI.week && ws.some(w => w.week == UI.week) ? +UI.week : (started.length ? started[started.length - 1].week : null);
  return subnav("scores") + head("Scoreboard", "Every game on file, by season and week.", `<div style="display:flex;gap:10px">${picker("scYear", "Season", y, allSeasons())}${ws.length ? picker("scWeek", "Week", wk, ws.map(w => [w.week, "Week " + w.week])) : ""}</div>`) +
    `<section class="panel"><h2 class="panel-h">${y} · week ${wk}</h2>${wk ? gamesHtml(y, wk) : `<p class="empty">No games on file.</p>`}${seasonA(y).weekly ? "" : `<p class="foot pad">Only the playoff weeks are on file for the Yahoo years.</p>`}</section>`;
}

// ---------- Managers ----------
function bio(p, c) {
  const s = [], n = c.seasons, span = p.first === p.last ? `${p.first}` : `${p.first} to ${p.active ? "today" : p.last}`;
  if (p.id === "720259") s.push("The Commissioner, and the man the league is named for.");
  s.push(`Has ${plural(n, "season")} on file, ${span}.`);
  if (c.titles.length) s.push(`${c.titles.length === 1 ? "Champion" : WORDS[c.titles.length] ? c.titles.length + "-time champion" : "Champion"} (${yrs(c.titles)}).`);
  else if (c.runnerUps.length) s.push(`Reached the final in ${yrs(c.runnerUps)} and is still chasing a first title.`);
  if (c.playoffs.length) s.push(`Made the championship bracket ${plural(c.playoffs.length, "time")}${c.regFirsts.length ? ` and finished first in the regular season ${plural(c.regFirsts.length, "time")}` : ""}.`);
  if (c.bestW && c.bestW.n >= 6) s.push(`Once won ${c.bestW.n} straight, from week ${c.bestW.from[1]} of ${c.bestW.from[0]} to week ${c.bestW.to[1]} of ${c.bestW.to[0]}.`);
  if (c.wkGames >= 26 && Math.abs(c.luck) >= 3) s.push(c.luck > 0 ? `The schedule has been kind: ${f1(c.luck)} more wins than his scoring earned.` : `The schedule has not been kind: ${f1(-c.luck)} fewer wins than his scoring earned.`);
  return s.join(" ");
}
const prec = c => `${c.pw}-${c.pl}`;
function vManagers() {
  const act = Object.values(P).filter(p => p.active).sort((a, b) => (a.id === "720259" ? -1 : b.id === "720259" ? 1 : a.first - b.first || a.name.localeCompare(b.name)));
  const cards = act.map(p => { const c = A.careers[p.id]; return `<article class="mcard" style="--team:${p.color}">${p.photo ? `<img src="${p.photo}" alt="" loading="lazy">` : `<img src="${CUP}" alt="" style="object-fit:contain;padding:22px;opacity:.5">`}<div class="body"><h2><a href="#manager-${p.slug}">${esc(p.name)}</a></h2><p class="team">${esc(p.teamName)} · ${esc(p.key)}</p><p class="bio">${esc(bio(p, c))}</p><div class="mline">${c.titles.length ? `<span class="pill gold">${c.titles.length}× Champ</span>` : ""}<span class="pill">${plural(c.playoffs.length, "playoff trip")}</span><span class="pill">${rec(c.w, c.l, c.t)}</span></div><div class="mlinks"><a href="#manager-${p.slug}">Career stats</a><a href="#team-${p.slug}">Roster</a></div></div></article>`; }).join("");
  const former = Object.values(P).filter(p => !p.active && !p.orphan).sort((a, b) => b.last - a.last || a.name.localeCompare(b.name));
  return subnav("managers") + head("Managers", `The ${act.length} managers of Showler &amp; Friends football. Tap a name for the full career page.`) + `<div class="mgrid">${cards}</div>
    <div class="stack" style="margin-top:14px">${fold("Former managers", `<div class="former">${former.map(p => { const c = A.careers[p.id]; return `<div><b><a class="mlink" href="#manager-${p.slug}">${esc(p.name)}</a></b><span>${p.first === p.last ? p.first : p.first + " to " + p.last} · ${rec(c.w, c.l, c.t)}${c.titles.length ? ` · champion ${yrs(c.titles)}` : ""}</span></div>`; }).join("")}</div><p class="foot pad"><a href="#former">Every former manager's record →</a></p>`)}</div>`;
}
function vFormer() {
  const rows = Object.values(P).filter(p => !p.active).map(p => ({...A.careers[p.id], p}));
  const cols = [["Manager", r => r.p.name.toLowerCase(), r => r.p.orphan ? `<span class="fb-nm">${esc(r.p.name)}</span> <span class="fb-mini">no manager on file</span>` : `<a class="mlink" href="#manager-${r.p.slug}">${esc(r.p.name)}</a>`, 1], ["Years", r => r.p.last, r => r.p.first === r.p.last ? r.p.first : `${r.p.first}–${r.p.last}`], ["Seasons", "seasons", r => r.seasons], ["Record", r => r.pct, r => `<b>${rec(r.w, r.l, r.t)}</b>`], ["Pct", "pct", r => f3(r.pct)], ["Playoff trips", r => r.playoffs.length, r => r.playoffs.length || "—"], ["Playoff record", r => r.pw - r.pl, r => r.pw + r.pl ? prec(r) : "—"], ["Titles", r => r.titles.length, r => r.titles.length ? `<span class="pill gold">${yrs(r.titles)}</span>` : "—"], ["Legacy pts", "legacy", r => r.legacy]];
  return subnav("former") + head("Former Managers", "Everyone on file who has run a team and since moved on.") + `<section class="panel">${sortable("former", cols, rows, [1, -1])}<p class="foot pad">Three 2018 teams have no manager on file at Fleaflicker and are listed under their team names.</p></section>`;
}
function vManager(slug) {
  const p = Object.values(P).find(p => p.slug === slug); if (!p) return vManagers();
  const c = A.careers[p.id];
  const pills = [c.titles.length ? `<span class="pill gold">${c.titles.length}× Champion: ${yrs(c.titles)}</span>` : "", `<span class="pill">${plural(c.playoffs.length, "playoff appearance")}</span>`, c.regFirsts.length ? `<span class="pill gold">${c.regFirsts.length}× first in the regular season</span>` : ""].join("");
  const headHtml = `<div class="mhead${p.photo ? "" : " nophoto"}" style="--team:${p.color}">${p.photo ? `<img src="${p.photo}" alt="">` : ""}<div class="body"><p class="eyebrow">${p.active ? esc(p.teamName) : "Former manager"}${p.known && p.username ? " · " + esc(p.username) + " on Fleaflicker" : ""}</p><h1>${esc(p.name)}</h1><p>${esc(bio(p, c))}</p><div class="mline">${pills}</div><div class="mlinks">${p.active ? `<a href="#team-${p.slug}">Current roster &amp; picks</a>` : ""}<a href="#managers">All managers</a></div></div></div>`;
  const stats = `<section class="panel"><dl class="stats"><div><dt>Seasons</dt><dd>${c.seasons}</dd></div><div><dt>Regular season</dt><dd>${rec(c.w, c.l, c.t)}</dd></div><div><dt>Win %</dt><dd>${f3(c.pct)}</dd></div><div><dt>Playoff trips</dt><dd>${c.playoffs.length}</dd></div><div><dt>Playoff record</dt><dd>${prec(c)}</dd></div><div><dt>Titles</dt><dd>${c.titles.length}</dd></div></dl></section>`;
  const hon = (n, label, list) => list.length ? `<div class="tc-hi"><span class="tc-ic"><img src="${CUP}" alt="" width="34" height="34">${list.length > 1 ? `<i class="tc-x">${list.length}</i>` : ""}</span><span class="tc-ht"><b>${label}</b><small>${yrs(list)}</small></span></div>` : "";
  const honors = hon(0, "Runner-up", c.runnerUps) + hon(0, "Third place", c.thirds) + hon(0, "First in the standings", c.regFirsts);
  const trophy = `<div class="pad" style="padding-top:12px;padding-bottom:12px"><div class="tc-case" style="--team:${p.color}"><div class="tc-h"><span class="eyebrow">S&amp;F Football · trophy case</span><b>${esc(p.name)}</b><small>${p.active ? esc(p.teamName) + " · " : ""}${plural(c.seasons, "season")}, ${p.first}–${p.last}</small></div>
    ${c.titles.length ? `<div class="tc-lab">${c.titles.length}× champion</div><div class="tc-shelf">${c.titles.map(y => `<div class="tc-cup"><img src="${CUP}" alt=""><b>${y}</b></div>`).join("")}</div>` : `<div class="tc-lab">No titles yet</div>`}
    ${honors ? `<div class="tc-lab">Honors</div><div class="tc-hon">${honors}</div>` : ""}
    <div class="tc-sum"><span><b>${c.titles.length}</b> Titles</span><span><b>${c.titles.length + c.runnerUps.length}</b> Finals</span><span><b>${c.regFirsts.length}</b> First in the standings</span><span><b>${c.playoffs.length}</b> Playoff trips</span></div></div></div>`;
  const rows = c.rows.slice().reverse().map(r => { const sA = seasonA(r.season), live = !sA.complete; return `<tr><td class="l"><button type="button" class="yr-b" data-goseason="${r.season}">${r.season}</button></td><td class="l">${esc(r.name)}</td><td>${r.w}</td><td>${r.l}</td><td>${r.t}</td><td class="pct">${f3(r.pct)}</td><td>${r.place}</td><td>${pts(r.pf)}</td><td>${f1(r.ppg)}</td><td>${f1(r.xW)}</td><td class="${r.luck == null ? "" : sgnCls(r.luck)}">${sgn(r.luck)}</td><td>${f3(r.vaPct)}</td><td>${f3(r.sos)}</td><td>${r.playoff ? `${r.pw}-${r.pl}` : "—"}</td><td>${live ? `<span class="fb-mini">In progress</span>` : r.finish === "Champion" ? `<span class="pill gold">Champion</span>` : esc(r.finish || "—")}</td><td>${grade(r.grade)}</td></tr>`; }).join("");
  const sbs = `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th class="l">Team</th><th>W</th><th>L</th><th>T</th><th>Win %</th><th>Place</th><th>PF</th><th>PPG</th><th>Exp. W</th><th>Luck</th><th>VA pct</th><th>Schedule</th><th>Playoffs</th><th>Finish</th><th>Grade</th></tr></thead><tbody>${rows}</tbody></table></div><p class="foot pad">Tap a year for that season's dashboard. Place is the regular-season finish. Expected wins, luck, versus-all and schedule start in 2015, when weekly scores went on file. Grade is the results grade explained in How the Numbers Work.</p>`;
  const g = x => x ? `<b>${pts(x.pts)}</b> in week ${x.week} of ${x.season}${x.opp ? `, ${x.pts > x.oppPts ? "a win over" : "a loss to"} ${esc(P[x.opp].name)} (${pts(x.oppPts)})` : ""}` : "—";
  const st = x => x ? `<b>${x.n}</b>, week ${x.from[1]} of ${x.from[0]} to week ${x.to[1]} of ${x.to[0]}${x.live ? " and still going" : ""}` : "—";
  const best = c.bestSeason && c.rows.find(r => r.season === c.bestSeason), worst = c.worstSeason && c.rows.find(r => r.season === c.worstSeason);
  const nums = `<dl class="hof-dl">${best ? `<div><dt>Best season</dt><dd><b>${best.season}</b>, ${rec(best.w, best.l, best.t)} with ${esc(best.name)}${best.finish ? " · " + best.finish.toLowerCase() : ""}</dd></div>` : ""}${worst ? `<div><dt>Toughest season</dt><dd><b>${worst.season}</b>, ${rec(worst.w, worst.l, worst.t)} with ${esc(worst.name)}</dd></div>` : ""}
    ${c.high ? `<div><dt>Highest score</dt><dd>${g(c.high)}</dd></div><div><dt>Lowest score</dt><dd>${g(c.low)}</dd></div>` : ""}<div><dt>Longest win streak</dt><dd>${st(c.bestW)}</dd></div><div><dt>Longest losing streak</dt><dd>${st(c.bestL)}</dd></div>
    ${c.wkGames ? `<div><dt>Versus all</dt><dd><b>${rec(c.vaW, c.vaL, c.vaT)}</b>, ${f3(c.vaPct)} against the whole league every week</dd></div><div><dt>Career luck</dt><dd><b class="${sgnCls(c.luck)}" style="margin:0">${sgn(c.luck)}</b> wins against the ${f1(c.xW)} his scoring earned</dd></div><div><dt>Weekly high scores</dt><dd><b>${c.tops}</b> weeks as the league's top scorer${c.bottoms ? `, ${c.bottoms} as its lowest` : ""}</dd></div><div><dt>Points per game</dt><dd><b>${f1(c.ppg)}</b> across ${c.wkGames} regular-season games</dd></div>` : ""}
    <div><dt>Trades</dt><dd><b>${c.trades}</b> since 2015</dd></div><div><dt>Legacy points</dt><dd><b>${c.legacy}</b>, ${ord(A.legacy.findIndex(r => r.id === p.id) + 1)} all-time</dd></div><div><dt>Results grade</dt><dd>${grade(c.grade)} career average</dd></div></dl>`;
  const names = []; c.rows.forEach(r => { const l = names[names.length - 1]; if (l && l.name === r.name) l.to = r.season; else names.push({name: r.name, from: r.season, to: r.season}); });
  const nm = `<p class="pad" style="padding-top:12px;padding-bottom:12px;margin:0;line-height:2">${names.map(n => `<span class="pill">${esc(n.name)} · ${n.from === n.to ? n.from : n.from + "–" + n.to}</span>`).join(" ")}</p>`;
  const h2h = c.h2h.filter(h => !P[h.opp].orphan).map(h => { const o = P[h.opp], n = h.rw + h.rl + h.rt; return `<tr><td class="l">${olabel(h.opp)}${o.active ? "" : ` <span class="fb-mini">former</span>`}</td><td><b><button type="button" class="hpop" data-h2h="${p.id}|${h.opp}" title="Every meeting">${n ? rec(h.rw, h.rl, h.rt) : "—"}</button></b></td><td class="pct">${f3(h.rpct)}</td><td>${n ? f1(h.rpf / n) : "—"}</td><td>${n ? f1(h.rpa / n) : "—"}</td><td class="${n ? sgnCls((h.rpf - h.rpa) / n) : ""}">${n ? sgn((h.rpf - h.rpa) / n) : "—"}</td><td>${h.pw + h.pl ? `${h.pw}-${h.pl}` : "—"}</td></tr>`; }).join("");
  const hh = `<div class="scroll"><table class="h2h-m fb-t"><thead><tr><th class="l" rowspan="2">Opponent</th><th colspan="5" class="grp">Regular season</th><th class="grp">Playoffs</th></tr><tr><th>Record</th><th>Win %</th><th>Avg for</th><th>Avg against</th><th>Avg margin</th><th>Record</th></tr></thead><tbody>${h2h}</tbody></table></div><p class="foot pad">Tap a record for every meeting. Regular season and playoffs cover every season on file, Yahoo years included. Playoffs are championship-bracket games${false ? "" : ""}; consolation games never count.</p>`;
  return subnav("managers") + headHtml + FOLDALL + `<div class="stack">${stats}${fold("Trophy case", trophy)}${fold(`Season by season · ${p.first}–${p.last}`, sbs, "tap a year for the season dashboard")}${fold("By the numbers", nums)}${fold("Team names", nm)}${fold("Head to head", hh)}</div>`;
}
function h2hPop(a, b) {
  const h = A.careers[a].h2h.find(h => h.opp === b); if (!h) return;
  const KIND = {reg: "", playoff: "Playoffs", final: "Championship", third: "Third place"};
  const rows = h.g.slice().reverse().map(g => `<tr><td class="l">${g[0]}</td><td>${g[1]}</td><td><b class="${g[2] === "W" ? "dh-up" : g[2] === "L" ? "dh-dn" : ""}" style="margin:0">${g[2]}</b></td><td>${pts(g[3])}–${pts(g[4])}</td><td class="l fb-mini">${KIND[g[5]] || ""}</td></tr>`).join("");
  popup(`<h3>${esc(P[a].name)} vs ${esc(P[b].name)}</h3><p class="sub">Regular season ${rec(h.rw, h.rl, h.rt)}${h.pw + h.pl ? ` · playoffs ${h.pw}-${h.pl}` : ""} · ${h.g.length} meetings, newest first</p><div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th>Wk</th><th></th><th>Score</th><th class="l"></th></tr></thead><tbody>${rows}</tbody></table></div>`);
}
function popup(html) { closePop(); const d = document.createElement("div"); d.className = "fb-dim"; d.id = "fbDim"; d.innerHTML = `<div class="pop" role="dialog" aria-modal="true"><button type="button" class="fb-x" aria-label="Close" data-close="1">×</button>${html}</div>`; document.body.appendChild(d); d.querySelector(".fb-x").focus(); }
function closePop() { const d = $("fbDim"); if (d) d.remove(); }

// ---------- Rivalries ----------
function rvList(list, fmt) { return `<div class="fb-rv">${list.map(p => `<div>${tag(p.a)}<b><button type="button" class="hpop" data-h2h="${p.a}|${p.b}" title="Every meeting">${fmt(p)}</button></b>${tag(p.b)}<small>${plural(p.n, "meeting")}${p.pn ? ` · playoffs ${p.pw}-${p.pl}` : ""}</small></div>`).join("") || `<p class="empty">None yet.</p>`}</div>`; }
function vRivalries() {
  const R = A.rivalries, act = Object.values(P).filter(p => p.active).sort((a, b) => a.name.localeCompare(b.name));
  const a = UI.rvA && P[UI.rvA] ? UI.rvA : "720259", b = UI.rvB && P[UI.rvB] && UI.rvB !== a ? UI.rvB : act.find(p => p.id !== a).id;
  const h = A.careers[a].h2h.find(h => h.opp === b);
  let detail = `<p class="empty">These two have not met.</p>`;
  if (h) { const n = h.rw + h.rl + h.rt, last = h.g.slice(-5).reverse(); let k = h.g[h.g.length - 1][2], run = 0; for (let i = h.g.length - 1; i >= 0 && h.g[i][2] === k; i--) run++;
    detail = `<dl class="stats"><div><dt>Regular season</dt><dd>${rec(h.rw, h.rl, h.rt)}</dd></div><div><dt>Win %</dt><dd>${f3(h.rpct)}</dd></div><div><dt>Playoffs</dt><dd>${h.pw + h.pl ? h.pw + "-" + h.pl : "—"}</dd></div><div><dt>Avg score</dt><dd>${n ? f1(h.rpf / n) + "–" + f1(h.rpa / n) : "—"}</dd></div><div><dt>Meetings</dt><dd>${h.g.length}</dd></div><div><dt>Streak</dt><dd>${k === "T" ? "Tied" : esc(P[k === "W" ? a : b].key) + " " + run}</dd></div></dl>
      <div class="scroll"><table class="fb-t"><thead><tr><th class="l">Last five</th><th>Wk</th><th class="l">Winner</th><th>Score</th></tr></thead><tbody>${last.map(g => `<tr><td class="l">${g[0]}${g[5] !== "reg" ? ` <span class="fb-mini">playoffs</span>` : ""}</td><td>${g[1]}</td><td class="l">${g[2] === "T" ? "Tie" : tag(g[2] === "W" ? a : b)}</td><td>${pts(Math.max(g[3], g[4]))}–${pts(Math.min(g[3], g[4]))}</td></tr>`).join("")}</tbody></table></div><p class="foot pad"><button type="button" class="hpop" data-h2h="${a}|${b}">Every meeting ›</button></p>`; }
  const opt = act.map(p => [p.id, p.name]);
  return subnav("rivalries") + head("Rivalries", "Any two managers, every time they have met: the all-time record, the playoffs, the streak and the last five meetings.") + FOLDALL + `<div class="stack">
    <section class="panel"><h2 class="panel-h">Pick a rivalry</h2><div class="fb-pick">${picker("rvA", "Manager", a, opt)}${picker("rvB", "Versus", b, opt.filter(o => o[0] !== a))}</div>${detail}</section>
    ${fold("Around the league", `<div class="grid2"><div><h3 class="pad" style="margin:12px 0 0">Closest · ${R.min.closest}+ meetings</h3>${rvList(R.closest, p => rec(p.w, p.l, p.t))}</div><div><h3 class="pad" style="margin:12px 0 0">Most lopsided · ${R.min.lopsided}+ meetings</h3>${rvList(R.lopsided, p => rec(p.w, p.l, p.t))}</div><div><h3 class="pad" style="margin:12px 0 0">Most played</h3>${rvList(R.most, p => rec(p.w, p.l, p.t))}</div><div><h3 class="pad" style="margin:12px 0 0">Most playoff meetings · playoff record</h3>${rvList(R.playoff, p => `${p.pw}-${p.pl}`)}</div></div><p class="foot pad">The record reads from the manager on the left. Regular-season meetings between current managers, 2015 on. Playoff meetings are championship-bracket games.</p>`, "tap a record for every meeting")}</div>`;
}

// ---------- League History ----------
function vLeagueHistory() {
  const lg = A.legacy[0], champs = A.champions, last = champs[champs.length - 1], n = L.allSeasons.length;
  const tc = {}; champs.forEach(c => { const k = c.owner || "t:" + c.name; tc[k] = (tc[k] || 0) + 1; });
  const topK = Object.keys(tc).sort((a, b) => tc[b] - tc[a])[0];
  const hs = D.records.highScore[0], ws = A.book.winStreaks[0];
  const card = (href, k, b, t) => `<a class="lh-c" href="#${href}"><span class="lh-k">${k}</span><b>${b}</b><span>${t}</span></a>`;
  return subnav("league-history") + head("League History", `${CARD[n] || n} seasons of S&amp;F football at a glance. Tap any card for the full story.`) + `<div class="lh-g">
    ${card("history", "Champions", `${esc(P[topK] ? P[topK].name : topK)}, ${tc[topK]} titles`, `${champs.length} champions crowned since ${champs[0].season}. Reigning: ${esc(last.owner ? P[last.owner].name : last.name)}, ${last.season}.`)}
    ${card("records", "Legacy rankings", `${esc(P[lg.id].name)}, ${lg.legacy} points`, "The all-time manager power ranking: titles, finals, playoff trips and first-place finishes.")}
    ${card("records", "Record Book", `${pts(hs.pts)} points`, `The highest score on file: ${esc(tname(hs.season, hs.team))}, week ${hs.week} of ${hs.season}. Plus streaks, blowouts and the luckiest seasons.`)}
    ${card("records", "Longest win streak", `${esc(P[ws.owner].name)}, ${ws.n} straight`, `From week ${ws.from[1]} of ${ws.from[0]} to week ${ws.to[1]} of ${ws.to[0]}.`)}
    ${card("managers", "Managers", `${Object.values(P).filter(p => !p.orphan).length} career pages`, `${Object.values(P).filter(p => p.active).length} current managers and everyone who came before, each with a trophy case and head-to-head record.`)}
    ${card("season", "Season Dashboards", `${weeklySeasons().length} seasons of weekly numbers`, "Expected wins, luck, strength of schedule and schedule swaps for every season since ${Math.min(...weeklySeasons())}.")}
    ${card("trade-history", "Trade History", `${D.trades.length} trades`, "Every trade since 2015, by season and by manager.")}
    ${card("draft-history", "Draft History", `${Object.keys(D.drafts).length} drafts`, "Every pick on file back to 2009.")}</div>`;
}
function vHistory() {
  const ch = A.champions.slice().reverse();
  const plaques = `<div class="plaques">${ch.map(c => `<button type="button" class="plaque" data-goseason="${c.season}" style="--team:${col(c.owner)}" aria-label="${c.season} champion ${esc(c.owner ? P[c.owner].name : c.name)}"><span class="py">${c.season}</span><span class="pc">Champion</span><b>${esc(c.owner ? P[c.owner].name : c.name)}</b><span class="pn">${c.owner ? esc(c.name) + " · " : ""}${WORDS[c.nth]} title</span></button>`).join("")}</div><p class="foot pad">Tap a plaque for that season.${ch.some(c => !c.owner) ? " A team name alone means a Yahoo-era champion whose manager has not been matched yet." : ""}</p>`;
  const tc = {}; A.champions.forEach(c => { if (c.owner) (tc[c.owner] = tc[c.owner] || []).push(c.season); });
  const owners = Object.keys(tc).sort((a, b) => tc[b].length - tc[a].length || tc[a][0] - tc[b][0]);
  let run = null; A.champions.forEach((c, i) => { if (!c.owner) return; let n = 1; while (A.champions[i + n] && A.champions[i + n].owner === c.owner && A.champions[i + n].season === c.season + n) n++; if (!run || n > run.n) run = {o: c.owner, n, from: c.season, to: c.season + n - 1}; });
  const ru = {}; Object.values(A.careers).forEach(c => { if (c.runnerUps.length) ru[c.id] = c.runnerUps.length; });
  const ruTop = Object.keys(ru).sort((a, b) => ru[b] - ru[a]); const ruMax = ru[ruTop[0]], ruTie = ruTop.filter(o => ru[o] === ruMax);
  const dist = `<dl class="hof-dl"><div><dt>Most championships</dt><dd><b>${esc(P[owners[0]].name)}</b>, ${tc[owners[0]].length} titles.${owners[1] ? ` Next: ${owners.slice(1).filter(o => tc[o].length === tc[owners[1]].length).map(o => esc(P[o].name)).join(", ")}, ${tc[owners[1]].length}.` : ""}</dd></div>
    <div><dt>Longest title run</dt><dd><b>${esc(P[run.o].name)}</b>, ${run.n} straight (${run.from}–${run.to}).</dd></div>
    <div><dt>The trophy's owners</dt><dd>${owners.map(o => `<span class="pill gold">${esc(P[o].name)} ×${tc[o].length}</span>`).join(" ")}</dd></div>
    <div><dt>So close</dt><dd>${ruTie.map(o => `<b>${esc(P[o].name)}</b>`).join(" and ")} ${ruTie.length > 1 ? "have each" : "has"} finished runner-up ${plural(ruMax, "time")}, the most on record.</dd></div>
    <div><dt>First champion</dt><dd><b>${esc(A.champions[0].owner ? P[A.champions[0].owner].name : A.champions[0].name)}</b>, ${A.champions[0].season}</dd></div></dl><p class="foot pad">${yahooNote}</p>`;
  const act = Object.values(P).filter(p => p.active).map(p => A.careers[p.id]).sort((a, b) => b.titles.length - a.titles.length || b.pct - a.pct);
  const ledger = `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Manager</th><th>Seasons</th><th>Regular season</th><th>Win %</th><th>Playoff trips</th><th>Playoff record</th><th>Titles</th></tr></thead><tbody>${act.map(c => `<tr><td class="l">${tag(c.id)} <a href="#manager-${P[c.id].slug}" style="font-weight:600">${esc(P[c.id].name)}</a></td><td>${c.seasons} <small style="color:var(--muted)">(${P[c.id].first}–${P[c.id].last})</small></td><td>${rec(c.w, c.l, c.t)}</td><td class="pct">${f3(c.pct)}</td><td>${c.playoffs.length}</td><td>${prec(c)}</td><td class="pct">${c.titles.length}</td></tr>`).join("")}</tbody></table></div>`;
  const who = (y, t) => { if (t == null) return "—"; const o = towner(y, t); return o ? `${tag(o)} ${esc(P[o].name)} <span class="fb-mini">${esc(tname(y, t))}</span>` : esc(tname(y, t)); };
  const sbs = `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th class="l">Champion</th><th>Final</th><th class="l">Runner-up</th><th class="l">Third place</th><th class="l">Best regular season</th><th>Teams</th></tr></thead><tbody>${ch.map(c => { const s = seasonA(c.season), f = s.teams[0]; return `<tr><td class="l"><button type="button" class="yr-b" data-goseason="${c.season}">${c.season}</button></td><td class="l">${who(c.season, s.champion)}</td><td>${c.score ? pts(c.score[0]) + "–" + pts(c.score[1]) : "—"}</td><td class="l">${who(c.season, s.runnerUp)}</td><td class="l">${who(c.season, s.third)}</td><td class="l">${who(c.season, f.team)} <span class="fb-mini">${rec(f.w, f.l, f.t)}</span></td><td>${s.teams.length}</td></tr>`; }).join("")}</tbody></table></div>`;
  return subnav("history") + `<section class="panel prose hof-prose"><p class="dropcap">In 2009 a group of friends opened a Yahoo league and put a name on it: Showler &amp; Friends. The football league ran on Yahoo for six seasons, then moved to Fleaflicker in 2015 and became what it is today, a dynasty league with full defensive lineups, where a roster is built for years and not for one fall.</p><p>Twelve teams play a fourteen-week regular season. Six reach the championship bracket, the top two rest through the first round, and the final is played in week 17. Everything since the move is on file here week by week; the Yahoo years survive as final standings and playoff brackets.</p></section>
    ${FOLDALL}<div class="stack" style="margin-top:12px">${fold("The Champions' Gallery", plaques, "tap a plaque for the season")}${fold("Distinctions", dist)}${fold("The Ledger · career records of active managers", ledger)}${fold("Season by season", sbs, "tap a year for the season dashboard")}</div>`;
}
function vRecords() {
  const lg = `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Manager</th><th>Legacy pts</th><th>Per season</th><th>Titles</th><th>Runner-up</th><th>Playoffs</th><th>1st in reg. season</th><th>W-L-T</th><th>Win %</th></tr></thead><tbody>${A.legacy.filter(r => !P[r.id].orphan).map((r, i) => `<tr><td>${i + 1}</td><td class="l">${olabel(r.id)}${P[r.id].active ? "" : ` <span class="fb-mini">former</span>`}</td><td class="pct">${r.legacy}</td><td>${r.perSeason.toFixed(2)}</td><td>${r.titles || "—"}</td><td>${r.runnerUps || "—"}</td><td>${r.playoffs || "—"}</td><td>${r.regFirsts || "—"}</td><td>${rec(r.w, r.l, r.t)}</td><td>${f3(r.pct)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad">Legacy points: title 10, runner-up 5, playoff trip 2, regular-season first place 3. ${yahooNote}</p>`;
  const ys = allSeasons().filter(y => seasonA(y).complete).reverse();
  const gm = Object.values(A.careers).filter(c => !P[c.id].orphan && c.grade != null).sort((a, b) => (P[b.id].active - P[a.id].active) || b.grade - a.grade);
  const cards = `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Manager</th><th>Career</th>${ys.map(y => `<th>${String(y).slice(2)}</th>`).join("")}</tr></thead><tbody>${gm.map(c => `<tr><td class="l">${olabel(c.id)}</td><td>${grade(c.grade)}</td>${ys.map(y => { const r = c.rows.find(r => r.season === y); return `<td>${r && r.grade != null ? grade(r.grade).replace(/ \d+</, "<") : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div><p class="foot pad">A results grade for each finished season, from 0 to 100: winning percentage, versus-all percentage and how far the team went in the bracket. A is 75 or better, B 58, C 40, D 28; an even record that misses the playoffs lands at 40. Career is the average of a manager's seasons. Current managers first.</p>`;
  const act = Object.values(P).filter(p => p.active).sort((a, b) => A.careers[b.id].pct - A.careers[a.id].pct);
  const mx = `<div class="scroll"><table class="fb-h2h"><thead><tr><th class="l">vs</th>${act.map(p => `<th>${tag(p.id)}</th>`).join("")}</tr></thead><tbody>${act.map(a => `<tr><td class="l">${tag(a.id)}</td>${act.map(b => { if (a.id === b.id) return "<td>—</td>"; const h = A.careers[a.id].h2h.find(h => h.opp === b.id); if (!h || !(h.rw + h.rl + h.rt)) return "<td></td>"; return `<td class="${h.rpct > .5 ? "up" : h.rpct < .5 ? "dn" : ""}"><button type="button" class="hpop" data-h2h="${a.id}|${b.id}"><b>${f3(h.rpct)}</b></button><small>${rec(h.rw, h.rl, h.rt)}</small></td>`; }).join("")}</tr>`).join("")}</tbody></table></div><p class="foot pad">Row manager against column manager, regular season, 2015 on. Green is winning, red is losing. Tap a square for every meeting.</p>`;
  const stk = (list) => `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Manager</th><th>Games</th><th class="l">From</th><th class="l">To</th></tr></thead><tbody>${list.filter(s => !P[s.owner].orphan).map((s, i) => `<tr><td>${i + 1}</td><td class="l">${olabel(s.owner)}</td><td class="pct">${s.n}</td><td class="l">Week ${s.from[1]}, ${s.from[0]}</td><td class="l">${s.live ? "Still going" : `Week ${s.to[1]}, ${s.to[0]}`}</td></tr>`).join("")}</tbody></table></div>`;
  const KIND = {playoff: "playoffs", final: "final", third: "3rd place"};
  const gt = (list, f) => `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th>Wk</th><th class="l">Team</th><th>${f}</th><th class="l">Opponent</th></tr></thead><tbody>${list.map(r => `<tr><td class="l">${r.season}${r.kind !== "reg" ? ` <span class="fb-mini">${KIND[r.kind] || ""}</span>` : ""}</td><td>${r.week}</td><td class="l">${tlabel(r.season, r.team)}</td><td class="pct">${pts(f === "Margin" ? r.margin : r.pts)}</td><td class="l">${tlabel(r.season, r.opp)} <span class="fb-mini">${pts(r.oppPts)}</span></td></tr>`).join("")}</tbody></table></div>`;
  const sn = (list, f, k) => `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th class="l">Team</th><th>Record</th><th>${f}</th></tr></thead><tbody>${list.map(r => `<tr><td class="l">${r.season}</td><td class="l">${tlabel(r.season, r.team)}</td><td>${rec(r.w, r.l, r.t)}</td><td class="pct">${k(r)}</td></tr>`).join("")}</tbody></table></div>`;
  const R = D.records, B = A.book;
  return subnav("records") + head("Record Book", `${CARD[L.allSeasons.length] || L.allSeasons.length} seasons of Showler &amp; Friends football: legacies, streaks, head-to-head and every record worth arguing about.`) + FOLDALL + `<div class="stack">
    ${fold("Legacy rankings · all-time manager power ranking", lg)}
    ${fold("Season report cards", cards)}
    ${fold("Head to head · row manager vs column manager", mx, "tap a square for every meeting")}
    <div class="grid2">${fold("Longest winning streaks", stk(B.winStreaks))}${fold("Longest losing streaks", stk(B.loseStreaks))}</div>
    <div class="grid2">${fold("Highest scores", gt(R.highScore, "Points"))}${fold("Lowest scores", gt(R.lowScore, "Points"))}</div>
    <div class="grid2">${fold("Most lopsided weeks", gt(R.blowouts, "Margin"))}${fold("Closest games", gt(R.closest, "Margin"))}</div>
    <div class="grid2">${fold("Best regular seasons", sn(R.bestRecord, "Pct", r => f3((r.w + .5 * r.t) / (r.w + r.l + r.t))))}${fold("Most points in a season", sn(R.mostPoints, "Points", r => pts(r.pf)))}</div>
    <div class="grid2">${fold("Best teams on paper · versus-all", sn(B.bestVA, "VA pct", r => f3(r.vaPct)))}${fold("Highest scoring average", sn(B.bestPpg, "PPG", r => f1(r.ppg)))}</div>
    <div class="grid2">${fold("Luckiest seasons", sn(B.luckiest, "Luck", r => sgn(r.luck)))}${fold("Unluckiest seasons", sn(B.unluckiest, "Luck", r => sgn(r.luck)))}</div>
    <div class="grid2">${fold("Toughest schedules", sn(B.toughest, "Opponents", r => f3(r.sos)))}${fold("Softest schedules", sn(B.softest, "Opponents", r => f3(r.sos)))}</div></div>
    <p class="foot">Streaks count regular-season and championship-bracket games. Single-game records leave out consolation games. Luck, versus-all and schedule records cover 2015 on.</p>`;
}

// ---------- League Info ----------
function vRules() {
  const pos = L.positions.filter(p => p.start).map(p => `<tr><td class="l">${esc(p.label)}</td><td>${p.start}</td></tr>`).join("");
  const sc = (L.scoring || []).map(g => `<div><dt>${esc(g.label)}</dt><dd><ul style="margin:0;padding-left:18px">${g.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul></dd></div>`).join("");
  const s = seasonA(CUR);
  return subnav("rules") + head("Rules", "How the league is set up on Fleaflicker.") + FOLDALL + `<div class="stack">
    ${fold("The format", `<dl class="hof-dl"><div><dt>League</dt><dd>${esc(L.name)}, a dynasty league with individual defensive players. Founded ${L.founded}, on Fleaflicker since 2015.</dd></div><div><dt>Teams</dt><dd>${s.teams.length}</dd></div><div><dt>Regular season</dt><dd>Weeks 1 to 14</dd></div><div><dt>Playoffs</dt><dd>Six teams, weeks 15 to 17. The top two seeds rest in week 15 and the final is in week 17.</dd></div><div><dt>Rosters</dt><dd>${L.numStarters} starters and ${L.numBench} bench spots, ${L.maxRosterSize} players in all.</dd></div></dl>`)}
    ${fold("Starting lineup", `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Position</th><th>Starters</th></tr></thead><tbody>${pos}</tbody></table></div><p class="foot pad">EDR is edge rusher and IL is interior lineman. A slash means any of those positions can fill the spot. IR holds injured players and does not count as a starter.</p>`)}
    ${sc ? fold("Scoring", `<dl class="hof-dl">${sc}</dl>`) : ""}</div>`;
}
function vMethods() {
  const it = (k, t) => `<div><dt>${k}</dt><dd>${t}</dd></div>`;
  return subnav("methods") + head("How the Numbers Work", "Every number on the hub, in plain words.") + `<div class="stack">
    ${fold("The weekly numbers", `<dl class="hof-dl">${it("Versus all", "Each week a team's score is compared with every other team's score, as if it had played the whole league. Beat 9 of the other 11 and the week goes down as 9-2.")}${it("Expected wins", "The share of the league a team beat each week, added up. Beating 9 of 11 is worth 0.82 of a win. It is the record a team would expect against an average schedule.")}${it("Luck", "Real wins minus expected wins, with a tie counting as half a win. Above zero means the schedule handed out wins the scoring did not earn.")}${it("Strength of schedule", "How well a team's opponents played in the weeks they met, measured by versus-all percentage. An average opponent is .500.")}${it("Schedule swap", "A team's own scores replayed against another team's opponents, week by week. When the borrowed schedule has a team facing itself, it plays that schedule's owner. Swapped games are decided on points alone.")}${it("Power rankings", "Teams ranked by versus-all percentage for the season so far.")}</dl><p class="foot pad">Weekly numbers cover 2015 on, the seasons with every score on file.</p>`)}
    ${V && typeof methodBody === "function" ? fold("S&amp;F Rankings: how they are built", `<div class="pad">${methodBody()}</div>`) + fold("League Impact: how it works", `<div class="pad">${impactText()}</div>`) : ""}${false ? fold("Player and pick values", `<dl class="hof-dl">${it("The scale", "Every player and pick is priced from 0 to 100 so that offense, defense, kickers and picks can be added up and compared.")}${it("Offense", `Quarterbacks, running backs, receivers and tight ends carry the 1QB dynasty market value from <a class="mlink" href="${esc(V.credit.url)}" target="_blank" rel="noopener">RosterAudit.com</a>, used as published.`)}${it("Defense", `No free market prices defensive players, so the hub prices them. Every NFL player's ${CUR - 1} and ${CUR} games are scored with this league's rules. A player's points per game is 70% this season and 30% last. What counts is how far that sits above replacement level: the best player who would not start in a 12-team league with this lineup (${V.model.replacement.DL} a game on the line, ${V.model.replacement.LB} at linebacker, ${V.model.replacement.DB} in the secondary). Each point above replacement is priced at ${fv(V.model.rate)}, the rate the market pays for the same edge from an offensive player aged 25 to 28.`)}${it("Reliability", `Defensive scoring carries over from one season to the next less reliably than offensive scoring, so each group is marked down by the measured difference: linemen keep ${Math.round(100 * V.model.reliability.DL)}% of the price, linebackers ${Math.round(100 * V.model.reliability.LB)}% and defensive backs ${Math.round(100 * V.model.reliability.DB)}%.`)}${it("Age", "A dynasty roster is held for years, so defenders 26 and younger carry a premium of 10 to 15%, and the price falls each year from 29 on.")}${it("Kickers", "Priced the same way from points above a replacement kicker, capped at 4.0.")}${it("Picks", "Rounds 1 to 5 carry RosterAudit.com's rookie-pick values. Next year's picks are early, mid or late by Fleaflicker's projected draft order; later years are priced as mid picks. Rounds 6 and later carry a token value.")}${it("Trade Compare", "Adds up each side as it stands. Within 5% is even, within 15% a slight edge, within 30% a clear win.")}</dl>`) : ""}
    ${fold("Careers and history", `<dl class="hof-dl">${it("Records", "Regular-season records come from the league's own results. Two 2015 games that finished level on points were decided by the league's tiebreak, and those results stand.")}${it("Playoffs", "Only championship-bracket games count: first round, semifinals, the final and the third-place game. Consolation games never count toward records, streaks or head-to-head.")}${it("Legacy points", "Title 10, runner-up 5, playoff trip 2, regular-season first place 3.")}${it("Results grade", "For a finished season: 55 points for winning percentage, 25 for versus-all percentage (winning percentage again in the Yahoo years), plus a bracket bonus of 20 for a title, 15 for runner-up, 12 for third, 10 for fourth and 6 for a first-round exit. A is 75 or better, B 58, C 40, D 28, so an even record that misses the playoffs is a low C.")}${it("Streaks", "Consecutive wins or losses across regular-season and championship-bracket games, carried from one season into the next.")}${it("The Yahoo years", yahooNote)}${it("Manager names", "A manager appears under his real name where his Fleaflicker account has been matched to him, and under his Fleaflicker username otherwise.")}</dl>`)}</div>`;
}

// ---------- shell ----------
const VIEWS = {home: vHome, rosters: vRosters, power: vPower, rankings: vRankings, compare: vCompare, trades: vTrades, "trade-history": vTradeHist, picks: vPicks, "draft-history": vDraftHist, season: vSeason, scores: vScores, managers: vManagers, rivalries: vRivalries, former: vFormer, "league-history": vLeagueHistory, history: vHistory, records: vRecords, rules: vRules, methods: vMethods};
function route(keepScroll) {
  const h = ROUTE; let html, active = h;
  if (h.startsWith("team-")) { html = vTeam(h.slice(5)); active = "rosters"; }
  else if (h.startsWith("manager-")) { html = vManager(h.slice(8)); active = "managers"; }
  else if (h.startsWith("player-")) { html = vPlayer(h.slice(7)); active = "rankings"; }
  else { html = (VIEWS[h] || vHome)(); if (!VIEWS[h]) active = "home"; }
  $("view").innerHTML = html;
  const g = (NAVG.find(g => g[2].some(p => p[0] === active)) || NAVG[0])[0];
  $("nav").innerHTML = NAVG.map(([k, l, pg]) => `<a href="#${pg[0][0]}" data-g="${k}"${k === g ? ' aria-current="page"' : ""}>${k === "hist" ? '<span class="lg">League </span>History' : esc(l)}</a>`).join("");
  document.querySelectorAll("#btab [data-bt]").forEach(a => a.classList.toggle("on", a.dataset.bt === g || (a.dataset.bt === "more" && !["home","teams","season","players"].includes(g))));
  if (!keepScroll) { window.scrollTo(0, 0); const sv = document.getElementById("view"); if (sv) sv.scrollTop = 0; }
  if (window.afterRoute) window.afterRoute(h, g);
  document.title = (h === "home" ? "" : ((document.querySelector("#view h1") || {}).textContent || "") + " · ") + "S&F Football";
}
function go(h) { if (location.hash.slice(1) === h) { ROUTE = h; route(); } else location.hash = h; }
window.addEventListener("hashchange", () => { ROUTE = location.hash.slice(1) || "home"; closeSheet(); closePop(); route(); });
function closeSheet() { $("bsheet").classList.remove("open"); $("bsdim").classList.remove("open"); $("btMore").setAttribute("aria-expanded", "false"); }
function openSheet() { $("bsheet").innerHTML = NAVG.slice(1).map(([k, l, pg]) => `<h3>${esc(l)}</h3><nav class="jump" style="margin-bottom:14px">${pg.map(([p, t]) => `<a href="#${p}"><b>${esc(t)}</b></a>`).join("")}</nav>`).join(""); $("bsheet").classList.add("open"); $("bsdim").classList.add("open"); $("btMore").setAttribute("aria-expanded", "true"); }

document.addEventListener("click", e => {
  const t = e.target;
  const fb = t.closest(".fold-b"); if (fb) { const s = fb.closest("section.panel"); const shut = s.classList.toggle("folded"); fb.setAttribute("aria-expanded", String(!shut)); return; }
  const fa = t.closest("[data-fold]"); if (fa) { const shut = fa.dataset.fold === "shut"; document.querySelectorAll("#view section.panel").forEach(s => { if (s.querySelector(":scope > .fold-h")) { s.classList.toggle("folded", shut); s.querySelector(".fold-b").setAttribute("aria-expanded", String(!shut)); } }); return; }
  const sb = t.closest("button.fb-s"); if (sb) { const id = sb.closest("table").dataset.sort, st = UI.sort[id], c = +sb.dataset.col; if (st.c === c) st.d = -st.d; else { st.c = c; st.d = c <= 1 ? 1 : -1; } route(true); return; }
  const wy = t.closest("[data-why]"); if (wy) { whyPop(wy.dataset.why); return; }
  const hp = t.closest("[data-h2h]"); if (hp) { const [a, b] = hp.dataset.h2h.split("|"); h2hPop(a, b); return; }
  const gs = t.closest("[data-goseason]"); if (gs) { UI.season = +gs.dataset.goseason; UI.week = null; go("season"); return; }
  if (t.closest("[data-close]") || t.id === "fbDim") { closePop(); return; }
  if (t.closest("#btMore")) { $("bsheet").classList.contains("open") ? closeSheet() : openSheet(); return; }
  if (t.id === "bsdim") { closeSheet(); return; }
  if (t.closest("#cmpClear")) { UI.cmpSel = {}; route(true); return; }
  if (t.closest("#themeBtn")) { setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true); return; }
  const sr = t.closest("#gres button"); if (sr) { $("gres").hidden = true; $("gq").value = ""; go(sr.dataset.go); return; }
  if (!t.closest(".gsearch")) $("gres").hidden = true;
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); closeSheet(); $("gres").hidden = true; } });
document.addEventListener("change", e => {
  const t = e.target, v = t.value;
  const M = {sdYear: () => { UI.season = v === "career" ? "career" : +v; UI.week = null; }, scYear: () => { UI.season = +v; UI.week = null; }, scWeek: () => { UI.week = +v; }, draftYear: () => { UI.draft = +v; }, pickYear: () => { UI.picks = +v; }, rkPos: () => { UI.rkPos = v; }, rkOwn: () => { UI.rkOwn = v; }, cmpA: () => { UI.cmpA = v; }, cmpB: () => { UI.cmpB = v; }, trSeason: () => { UI.trSeason = v; }, trMgr: () => { UI.trMgr = v; }, rvA: () => { UI.rvA = v; }, rvB: () => { UI.rvB = v; }};
  if (M[t.id]) { M[t.id](); route(true); return; }
  if (t.dataset && t.dataset.cmp) { (UI.cmpSel[t.dataset.cmp] || (UI.cmpSel[t.dataset.cmp] = {}))[t.value] = t.checked; route(true); }
});
let rkTimer = null;
document.addEventListener("input", e => { if (e.target.id !== "rkQ") return; UI.rkQ = e.target.value; clearTimeout(rkTimer); rkTimer = setTimeout(() => { route(true); const i = $("rkQ"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
function setTheme(th, save) { document.documentElement.dataset.theme = th; $("themeBtn").textContent = th === "dark" ? "Light" : "Dark"; if (save) { try { localStorage.setItem("sff-theme", th); } catch (err) {} } }

// ---------- search ----------
let SIDX = null;
function buildSearch() {
  SIDX = [];
  NAVG.forEach(g => g[2].forEach(([k, l]) => SIDX.push({k: "Pages", t: l, s: g[1], go: k})));
  Object.values(P).filter(p => !p.orphan).forEach(p => { SIDX.push({k: "Managers", t: p.name, s: p.active ? p.teamName : "Former manager", go: "manager-" + p.slug, x: (p.username || "") + " " + p.key}); if (p.active) SIDX.push({k: "Teams", t: p.teamName, s: p.name, go: "team-" + p.slug}); });
  D.rosters.rosters.forEach(r => { const o = towner(CUR, r.team), p = person(o); r.players.forEach(pl => { if (!V || !VP[pl.id]) SIDX.push({k: "Players", t: pl.name, s: `${pl.pos || ""} · ${r.name}`, go: p ? "team-" + p.slug : "rosters"}); }); });
  if (V) V.players.forEach(pl => SIDX.push({k: "Players", t: pl.name, s: `${pl.pos}${pl.nfl ? " · " + pl.nfl : ""} · ${pl.team != null ? tname(CUR, pl.team) : "Free agent"}`, go: "player-" + pl.slug}));
}
$("gq").addEventListener("input", e => {
  const q = e.target.value.trim().toLowerCase(), box = $("gres"); if (q.length < 2) { box.hidden = true; return; }
  if (!SIDX) buildSearch();
  const hits = SIDX.filter(i => (i.t + " " + (i.x || "")).toLowerCase().includes(q)).slice(0, 24);
  let last = ""; box.innerHTML = hits.length ? hits.map(i => `${i.k !== last ? `<li class="h">${last = i.k}</li>` : ""}<li><button type="button" data-go="${i.go}"><span>${esc(i.t)}</span><small>${esc(i.s || "")}</small></button></li>`).join("") : `<li class="none">Nothing found.</li>`;
  box.hidden = false;
});

// ---------- boot ----------
(async function boot() {
  let th = "light"; try { th = localStorage.getItem("sff-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); } catch (err) {}
  setTheme(th, false);
  try {
    const v = await fetch("data/version.json?t=" + Date.now()).then(r => r.json()).catch(() => ({}));
    const q = "?v=" + encodeURIComponent(v.built || Date.now());
    const got = await Promise.all(FILES.map(f => f === "version" ? v : fetch(`data/${f}.json${q}`).then(r => { if (!r.ok) throw new Error(f); return r.json(); })));
    FILES.forEach((f, i) => D[f] = got[i]);
    A = D.advanced; L = D.league; P = A.people; CUR = L.current;
    V = await fetch(`data/values.json${q}`).then(r => r.ok ? r.json() : null).catch(() => null);
    if (V) V.players.forEach(p => { if (p.id != null) VP[p.id] = p; VS[p.slug] = p; const k = nkey(p.name); if (!VN[k] || p.team != null) VN[k] = p; });
    $("statusText").textContent = v.built ? "Updated " + new Date(v.built).toLocaleDateString("en-US", {month: "short", day: "numeric"}) : "League data loaded";
    $("dot").classList.add("ok");
    ROUTE = location.hash.slice(1) || "home"; route();
  } catch (err) {
    $("view").innerHTML = `<p class="empty">The page didn't load. Check your connection and refresh.</p>`; $("statusText").textContent = "Offline";
  }
})();
