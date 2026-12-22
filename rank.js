/* S&F Football hub: rankings, ranking-system chooser, player pop-ups and league impact.
   Loaded after app.js and shares its helpers. */
"use strict";
Object.assign(UI, {rkSys: "sf", rkMode: "dyn", imYear: null, imTeam: "all", whyMode: null});
let IMP = null, IMPC = {}, IMPN = {};
fetch("data/impact.json?d=" + new Date().toISOString().slice(0, 10)).then(r => r.ok ? r.json() : null).then(d => {
  if (!d) return; IMP = d;
  d.careers.forEach(c => { IMPC[c.id] = c; const k = nkey(c.name); if (!IMPN[k] || c.por > IMPN[k].por) IMPN[k] = c; });
  if (["impact", "ledger", "rookies"].includes(ROUTE)) route(true);
}).catch(() => {});

NAVG.find(g => g[0] === "players")[2].push(["systems", "Compare Rankings"], ["impact", "League Impact"]);
(NAVG.find(g => g[2].some(p => p[0] === "draft-history")) || NAVG.find(g => g[0] === "players"))[2].push(["rookies", "Rookie Board"]);
(NAVG.find(g => g[2].some(p => p[0] === "trade-history")) || NAVG.find(g => g[0] === "players"))[2].push(["ledger", "Trade Ledger"]);
(NAVG.find(g => g[2].some(p => p[0] === "compare")) || NAVG.find(g => g[0] === "players"))[2].push(["finder", "Trade Finder"]);
PAGE_BLURB.finder = "Fair trades that make both lineups better";
UI.tfA = null; UI.tfB = "all";
PAGE_BLURB.ledger = "Who won every trade, measured by what the players went on to do";
UI.lgYear = "all";
PAGE_BLURB.rookies = "Every rookie by NFL draft slot, and what draft picks have really returned";
UI.rbYear = null;
Object.assign(PAGE_BLURB, {rankings: "Dynasty and redraft values for every player, with every outside ranking alongside", systems: "S&F against FantasyPros, FantasyCalc, Roster Audit and DynastyProcess", impact: "What every player did for his S&F team, every season"});

const DEFG = ["DL", "LB", "DB"], OFFG = ["QB", "RB", "WR", "TE"];
const isDef = p => DEFG.includes(p.grp);
const num0 = v => v == null ? "—" : (Number.isInteger(v) ? v.toLocaleString("en-US") : (+v).toFixed(1));
const srcDate = k => { const s = V.sources && V.sources[k]; return s && s.date ? new Date(s.date + "T12:00:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"}) : null; };
const srcLink = k => { const s = V.sources[k]; return `<a class="mlink" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`; };

// ---------- the ranking systems a visitor can choose ----------
const SYSTEMS = {
  sf: {name: "S&F Rankings", short: "S&F", modes: ["dyn", "red"],
       val: (p, m) => m === "dyn" ? p.value : p.red, rank: (p, m) => m === "dyn" ? p.rank : p.rankR, label: m => m === "dyn" ? "Dynasty value" : "Redraft value",
       blurb: m => m === "dyn"
         ? `<b>Our own system.</b> The order inside each position comes from the outside dynasty lists (FantasyPros, FantasyCalc and Roster Audit on offense; FantasyPros on defense). Each spot is then priced by what that positional rank has actually returned in <b>S&amp;F scoring</b> over the next three seasons, above the replacement-level starter in a 12-team, ${L.numStarters}-starter lineup. That puts a linebacker and a receiver on one list. The best player is 100.`
         : `<b>Our own system, this season only.</b> The order inside each position comes from the outside rest-of-season lists. Each spot is priced by what that positional rank scores per game in <b>S&amp;F scoring</b>, minus the replacement-level starter. The best player is 100.`},
  fp: {name: "FantasyPros expert consensus", short: "FantasyPros", modes: ["dyn", "red"], src: "fp", lower: true, split: true,
       val: (p, m) => p.sys[m === "dyn" ? "fpD" : "fpR"], rank: (p, m) => p.sys[m === "dyn" ? "fpD" : "fpR"], label: () => "Expert rank",
       blurb: m => `The average ${m === "dyn" ? "dynasty" : "rest-of-season"} ranking from FantasyPros' panel of experts, published through DynastyProcess open data. FantasyPros keeps offense and defense on separate lists, so pick a side with the Position filter. Built for standard scoring, not ours.`},
  fc: {name: "FantasyCalc trade market", short: "FantasyCalc", modes: ["dyn", "red"], src: "fc", off: true,
       val: (p, m) => p.sys[m === "dyn" ? "fcD" : "fcR"], rank: null, label: () => "Trade value",
       blurb: m => `${m === "dyn" ? "Dynasty" : "Redraft"} values worked out from completed trades in real leagues: 1QB, 12 teams, half-PPR. Offense only. This is what managers are actually paying.`},
  ra: {name: "Roster Audit market", short: "Roster Audit", modes: ["dyn"], src: "ra", off: true,
       val: p => p.sys.raD, rank: null, label: () => "Market value",
       blurb: () => `Roster Audit's 1QB half-PPR dynasty market value, 0 to 10,000. Offense only.`},
  dp: {name: "DynastyProcess values", short: "DynastyProcess", modes: ["dyn"], src: "dp", off: true,
       val: p => p.sys.dpD, rank: null, label: () => "Trade value",
       blurb: () => `DynastyProcess turns the FantasyPros dynasty rankings into a 1QB trade value. Offense only.`},
  pts: {name: `${CUR_() } points scored`, short: "Points", modes: ["red"],
        val: p => p.pts26, rank: null, label: () => "Points",
        blurb: () => `Total fantasy points this season under S&amp;F scoring. No projection, no opinion: what he has done.`},
  ppg: {name: `${CUR_()} points per game`, short: "PPG", modes: ["red"],
        val: p => p.g26 >= 4 ? p.ppg26 : null, rank: null, label: () => "PPG",
        blurb: () => `Fantasy points per game this season under S&amp;F scoring, four games or more.`}};
function CUR_() { return typeof CUR === "undefined" || CUR == null ? new Date().getFullYear() : CUR; }
function sysName(k) { return k === "pts" ? `${CUR} points scored` : k === "ppg" ? `${CUR} points per game` : SYSTEMS[k].name; }
function sysOn(k) { const s = SYSTEMS[k]; return !s.src || (V.sources && V.sources[s.src] && V.sources[s.src].on); }

function vRankingsNew() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  if (!sysOn(UI.rkSys)) UI.rkSys = "sf";
  const S = SYSTEMS[UI.rkSys];
  if (!S.modes.includes(UI.rkMode)) UI.rkMode = S.modes[0];
  const m = UI.rkMode, GR = {off: OFFG, idp: DEFG};
  const q = UI.rkQ.trim().toLowerCase();
  const posOk = p => UI.rkPos === "all" || p.grp === UI.rkPos || (GR[UI.rkPos] || []).includes(p.grp);
  // the order in the chosen system
  let pool = V.players.filter(p => S.val(p, m) != null && (UI.rkSys !== "sf" || S.val(p, m) > 0 || p.team != null));
  let side = "";
  if (S.split) { const defSide = UI.rkPos === "idp" || DEFG.includes(UI.rkPos); pool = pool.filter(p => isDef(p) === defSide && p.grp !== "K"); side = defSide ? "defense" : "offense"; }
  pool.sort((a, b) => S.lower ? S.val(a, m) - S.val(b, m) : S.val(b, m) - S.val(a, m) || a.rank - b.rank);
  const posN = {};
  pool.forEach((p, i) => { p._r = i + 1; posN[p.grp] = (posN[p.grp] || 0) + 1; p._pr = posN[p.grp]; });
  const list = pool.filter(p => posOk(p) && (UI.rkOwn === "all" || (UI.rkOwn === "fa" ? p.team == null : String(p.team) === UI.rkOwn)) && (!q || p.name.toLowerCase().includes(q)));
  const shown = list.slice(0, 400).map(p => ({...p}));
  const sfRank = p => m === "dyn" ? p.rank : p.rankR, sfVal = p => m === "dyn" ? p.value : p.red;
  const cols = [["#", "_r", r => r._r], ["Player", r => r.name.toLowerCase(), r => `<a class="mlink fb-nm" href="#player-${r.slug}">${esc(r.name)}</a>`, 1],
    ["Pos", "grp", r => `${esc(r.pos)}<span class="fb-mini"> ${r.grp}${r._pr}</span>`], ["NFL", r => r.nfl || "", r => esc(r.nfl || "—")], ["Age", "age", r => r.age == null ? "—" : r.age.toFixed(1)],
    ["Manager", r => r.team == null ? "zz" : (person(towner(CUR, r.team)) || {key: ""}).key, r => r.team == null ? `<span class="fb-mini">Free agent</span>` : tag(towner(CUR, r.team)), 1]];
  if (UI.rkSys !== "sf") cols.push([S.short + (S.lower ? " rank" : ""), r => S.val(r, m), r => `<b>${S.lower ? r._r : num0(S.val(r, m))}</b>`]);
  cols.push(["S&F value", r => sfVal(r), r => `<b>${vbtnM(r, m)}</b>`]);
  if (UI.rkSys !== "sf" && !S.split) cols.push(["vs S&F", r => sfRank(r) - r._r, r => { const d = sfRank(r) - r._r; return d === 0 ? "even" : `<span class="${d > 0 ? "dh-dn" : "dh-up"}" title="S&F has him ${ord(sfRank(r))}">${d > 0 ? "S&F " + d + " lower" : "S&F " + (-d) + " higher"}</span>`; }]);
  cols.push(["PPG " + CUR, "ppg26", r => r.ppg26 == null ? "—" : r.ppg26.toFixed(1)], ["Games", "g26", r => r.g26 || "—"], ["PPG " + (CUR - 1), "ppg25", r => r.ppg25 == null ? "—" : r.ppg25.toFixed(1)]);
  const teams = seasonA(CUR).teams.slice().sort((a, b) => a.name.localeCompare(b.name));
  const sysOpts = Object.keys(SYSTEMS).filter(sysOn).map(k => [k, sysName(k)]);
  const modeOpts = [["dyn", "Dynasty (long term)"], ["red", "Redraft (this season)"]].filter(o => S.modes.includes(o[0]));
  const d = S.src && srcDate(S.src);
  const about = `<div class="rk-about"><p><span class="eyebrow">Now showing</span> <b>${esc(sysName(UI.rkSys))}</b>${S.modes.length > 1 ? " · " + (m === "dyn" ? "dynasty" : "redraft") : ""}${side ? " · " + side + " list" : ""}</p><p>${S.blurb(m)}${S.src ? ` Source: ${srcLink(S.src)}${d ? ", read " + d : ""}.` : ""}</p>${UI.rkSys === "sf" ? `<p><button type="button" class="rk-btn" data-method="1">How S&amp;F Rankings are built</button> <a class="mlink" href="#systems">Compare every system side by side →</a></p>` : `<p class="fb-mini">The <b>S&amp;F value</b> column stays on screen so every system can be checked against ours. Tap it to see how it was built.</p>`}</div>`;
  return subnav("rankings") + head("S&F Rankings", `Every player who matters in this league, offense, defense and kickers on one scale, built for a 1QB league with ${L.numStarters} starters. Choose dynasty or redraft, or switch to any outside ranking system.`) +
    `<section class="panel"><div class="fb-pick">${picker("rkSys", "Ranking system", UI.rkSys, sysOpts)}${modeOpts.length > 1 ? picker("rkMode", "View", m, modeOpts) : ""}${picker("rkPos", "Position", UI.rkPos, [["all","All positions"],["off","Offense"],["idp","Defense"],"QB","RB","WR","TE",["DL","DL (EDR, IL)"],"LB",["DB","DB (CB, S)"],"K"])}${picker("rkOwn", "Team", UI.rkOwn, [["all","Everyone"],["fa","Free agents"], ...teams.map(t => [t.team, t.name])])}<label class="sd-pick"><span>Search</span><input type="search" id="rkQ" value="${esc(UI.rkQ)}" placeholder="Player name" autocomplete="off"></label></div>${about}
    ${list.length ? sortable("rank-" + UI.rkSys + m, cols, shown, [0, 1]) : `<p class="empty">No players match. ${S.off && (UI.rkPos === "idp" || DEFG.includes(UI.rkPos)) ? esc(S.short) + " ranks offense only." : ""}</p>`}<p class="foot pad">${list.length > 400 ? `Showing the top 400 of ${list.length}. ` : `${list.length} players. `}Tap a column to sort. Tap a <b>name</b> for his pop-up: three seasons of stats, every ranking and his S&amp;F history. Tap an <b>S&amp;F value</b> to see exactly how it was built. <b>PPG</b> is points per game under this league's scoring. ${CREDIT()}</p></section>`;
}
const vbtnM = (x, m) => `<button type="button" class="hpop" data-why="${x.slug}" data-wm="${m}" title="How this value was built">${fv(m === "red" ? x.red : x.value)}</button>`;

// ---------- pop-up: how one value was built ----------
function whyRows(rows) {
  return `<div class="scroll"><table class="fb-t fb-why"><tbody>${rows.map((w, i) => `<tr${i === rows.length - 1 ? ' class="tot"' : ""}><td class="l"><b>${esc(w[0])}</b><small>${esc(w[2])}</small></td><td class="pct">${typeof w[1] === "number" ? (Number.isInteger(w[1]) && w[1] !== 0 ? w[1] : (+w[1]).toFixed(w[0].startsWith("Points above") ? 2 : 1)) : esc(w[1])}</td></tr>`).join("")}</tbody></table></div>`;
}
function whyBody(x, m) {
  const rows = m === "red" ? x.whyR : x.why, src = m === "red" ? x.srcR : x.src;
  const how = src === "list" ? "Outside rankings set his spot at the position. S&F scoring sets what that spot is worth."
    : src === "moved" ? "The experts file him at a different position than our league plays him, so our own scoring prices him."
    : src === "model" ? "No outside list ranks him, so our own scoring prices him."
    : "Nothing on file to price.";
  return `<div class="why-tabs"><button type="button" data-why="${x.slug}" data-wm="dyn"${m === "dyn" ? ' class="on"' : ""}>Dynasty ${fv(x.value)}</button><button type="button" data-why="${x.slug}" data-wm="red"${m === "red" ? ' class="on"' : ""}>Redraft ${fv(x.red)}</button></div><p class="why-how">${how}</p>${whyRows(rows)}`;
}
function whyPopNew(slug, m) {
  const x = VS[slug]; if (!x) return;
  m = m || (UI.rkMode === "red" ? "red" : "dyn");
  popup(`<h3>${esc(x.name)}</h3><p class="sub">${esc(x.pos)}${x.nfl ? " · " + esc(x.nfl) : ""} · ${m === "dyn" ? `dynasty ${ord(x.rank)} overall, ${x.grp}${x.posRank}` : `redraft ${ord(x.rankR)} overall, ${x.grp}${x.posRankR}`}</p>${whyBody(x, m)}<p class="foot" style="margin:10px 0 0">Read top to bottom: each line feeds the next, and the last line is the value on the board. <button type="button" class="rk-link" data-pl="${x.slug}">His full pop-up →</button> · <button type="button" class="rk-link" data-method="1">How the system works →</button></p>`);
}
window.whyPop = whyPopNew;

// ---------- pop-up: how the whole system works ----------
function methodBody() {
  const M = V.model, R = M.replacement, c = M.curves;
  const srcLine = k => { const s = V.sources[k]; return s && s.on ? `<li>${srcLink(k)}${s.via ? " (through " + esc(s.via) + ")" : ""}${srcDate(k) ? ", read " + srcDate(k) : ""}</li>` : ""; };
  const row = (g, n) => `<tr><td class="l"><b>${n}</b></td><td>${R[g].toFixed(1)}</td><td>${c.redraft[g] ? c.redraft[g][0].toFixed(1) : "—"}</td><td>${c.redraft[g] && c.redraft[g][2] != null ? c.redraft[g][2].toFixed(1) : "—"}</td><td>${c.dynasty[g] ? Math.round(c.dynasty[g][0]) : "—"}</td><td>${c.dynasty[g] && c.dynasty[g][2] != null ? Math.round(c.dynasty[g][2]) : "—"}</td><td>${M.repeat[g] != null ? (+M.repeat[g]).toFixed(2) : "—"}</td></tr>`;
  return `<ol class="rk-steps">
    <li><b>Outside rankings set the order inside each position.</b> On offense that is the average positional rank from every source that ranks the player. On defense it is the FantasyPros DL, LB and DB lists. Dynasty lists feed the dynasty value and rest-of-season lists feed the redraft value.<ul>${["fp", "fc", "ra"].map(srcLine).join("")}</ul></li>
    <li><b>Players are grouped the way our league plays them.</b> EDR and IL are our defensive line. An edge rusher the experts list at linebacker cannot use that rank, so our own scoring prices him.</li>
    <li><b>S&amp;F scoring sets what each spot is worth.</b> Every NFL game since 2010 was scored with our rules. For each positional rank the hub looked up what players ranked there in past preseasons went on to do: points per game that season for redraft, and points above replacement over the next three seasons for dynasty, injuries and busts included.</li>
    <li><b>Replacement level puts every position on one list.</b> Twelve teams start ${L.numStarters} players, both flex spots included. The best player who would not start sets the line at each position, and value is what a player adds above it.</li>
    <li><b>Players no list ranks get our own projection.</b> His S&amp;F points per game (70% this season, 30% last) are pulled toward replacement level by how well his position's scoring repeats. He can never pass the last ranked player at his position.</li>
    <li><b>The scale.</b> The best player on the board is 100. Values add, so a roster or a trade package is the sum of its parts.</li></ol>
    <div class="scroll"><table class="fb-t"><thead><tr><th class="l">Position</th><th>Replacement PPG</th><th>No. 1 scores</th><th>No. 12 scores</th><th>No. 1, three-year value</th><th>No. 12, three-year value</th><th>Scoring repeats</th></tr></thead><tbody>${row("QB", "Quarterback")}${row("RB", "Running back")}${row("WR", "Wide receiver")}${row("TE", "Tight end")}${row("LB", "Linebacker")}${row("DL", "Defensive line")}${row("DB", "Defensive back")}</tbody></table></div>
    <p class="foot">Scores are S&amp;F points per game. Three-year value is points above replacement. "Scoring repeats" is how closely one season's points per game predicts the next (1.00 would be perfect).</p>
    <p><b>Why build it this way.</b> Tested on 2021 through 2025, this hybrid put defenders in the right order far better than the experts' published list (0.68 against 0.51, where 1.00 is perfect), because published lists are built for other scoring. Inside a single position the experts beat a stats-only model everywhere, so their order stays. ${M.ranked.dynasty} players are priced from dynasty lists today and ${M.ranked.redraft} from rest-of-season lists.</p>
    <p><b>Picks.</b> A pick is worth what our own league's picks at that draft spot went on to return: three seasons of points over replacement for every S&amp;F pick from ${IMP && IMP.draft ? IMP.draft.classes[0] + " through " + IMP.draft.classes[IMP.draft.classes.length - 1] : "past drafts"}, minus the ${M.pickFloor != null ? M.pickFloor.toFixed(0) + " points" : "amount"} a free-agent pickup returns anyway. Next year's picks use their real slot and later years use the middle of the round, marked down by the same share the trade market marks them down${M.pickYear ? " (" + Object.entries(M.pickYear).filter(e => e[1] < 1).map(e => e[0] + ": " + Math.round(e[1] * 100) + "%").join(", ") + ")" : ""}. Rounds past ${M.pickRounds || 11} carry no value. <a class="mlink" href="#rookies">Rookie Board and draft history →</a></p>`;
}
function methodPop() { popup(`<h3>How S&amp;F Rankings are built</h3><p class="sub">One scale for offense, defense and kickers, in this league's scoring</p>${methodBody()}`); wide(); }
const wide = () => { const p = document.querySelector("#fbDim .pop"); if (p) p.classList.add("wide"); };

// ---------- the player pop-up ----------
function playerBody(x, full) {
  const o = x.team != null ? towner(CUR, x.team) : null, op = person(o);
  const cols = STATCOLS[x.grp] || (x.grp === "TE" ? STATCOLS.WR : STATCOLS.IDP);
  const stats = x.hist.length ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th>Team</th><th>G</th>${cols.map(c => `<th>${c[0]}</th>`).join("")}<th>Points</th><th>PPG</th></tr></thead><tbody>${x.hist.map(h => `<tr><td class="l"><b>${h.y}</b></td><td>${esc(h.team || "")}</td><td>${h.g}</td>${cols.map(c => `<td>${num0(h.st[c[1]])}</td>`).join("")}<td>${pts(h.pts)}</td><td class="pct">${h.ppg.toFixed(1)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad">Regular season. Points and PPG use S&amp;F scoring. NFL stats from nflverse.</p>` : `<p class="empty">No NFL games on file for ${CUR - 2} to ${CUR}.</p>`;
  const weekly = x.hist.filter(h => h.wk).map(h => { const ws = Object.keys(h.wk).map(Number).sort((a, b) => a - b), mx = Math.max(...ws.map(w => h.wk[w]), 1);
    return `<h4 class="pl-h">${h.y} week by week</h4><div class="pl-weeks">${ws.map(w => `<div title="Week ${w}: ${pts(h.wk[w])}"><i style="height:${Math.max(3, 100 * Math.max(0, h.wk[w]) / mx).toFixed(0)}%"></i><b>${Math.round(h.wk[w])}</b><span>${w}</span></div>`).join("")}</div>`; }).join("");
  const s = x.sys || {}, sysRow = (k, lab, v, r, note) => v == null && r == null ? "" : `<tr><td class="l"><b>${lab}</b><small>${note}</small></td><td>${v == null ? "—" : v}</td><td>${r == null ? "—" : r}</td></tr>`;
  const others = `<div class="scroll"><table class="fb-t pl-sys"><thead><tr><th class="l">System</th><th>Value</th><th>Rank</th></tr></thead><tbody>
    <tr><td class="l"><b>S&amp;F dynasty</b><small>Three seasons above replacement, S&amp;F scoring</small></td><td>${vbtnM(x, "dyn")}</td><td>${x.rank} · ${x.grp}${x.posRank}</td></tr>
    <tr><td class="l"><b>S&amp;F redraft</b><small>Points per game above replacement, this season</small></td><td>${vbtnM(x, "red")}</td><td>${x.rankR} · ${x.grp}${x.posRankR}</td></tr>
    ${sysRow("fp", "FantasyPros dynasty", null, s.fpD == null ? null : s.fpD + (s.fpDp ? ` · ${x.grp}${s.fpDp}` : ""), isDef(x) ? "Expert consensus, defensive list" : "Expert consensus, offensive list")}
    ${sysRow("fp", "FantasyPros rest of season", null, s.fpR == null ? null : s.fpR + (s.fpRp ? ` · ${x.grp}${s.fpRp}` : ""), "Expert consensus")}
    ${sysRow("fc", "FantasyCalc dynasty", s.fcD == null ? null : num0(s.fcD), s.fcDr, "From completed trades")}
    ${sysRow("fc", "FantasyCalc redraft", s.fcR == null ? null : num0(s.fcR), null, "From completed trades")}
    ${sysRow("ra", "Roster Audit", s.raD == null ? null : num0(s.raD), s.raDr, "1QB half-PPR market value")}
    ${sysRow("dp", "DynastyProcess", s.dpD == null ? null : num0(s.dpD), s.dpDr, "Trade value from expert ranks")}
    </tbody></table></div><p class="foot pad">Tap either S&amp;F value to see how it was built. Outside ranks are overall within that source's own list.</p>`;
  const car = (x.id != null && IMPC[x.id]) || IMPN[nkey(x.name)];
  const league = car ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Season</th><th class="l">S&amp;F team</th><th>Weeks in lineup</th><th>Points</th><th>Over replacement</th><th>Share of team</th><th>Wins added</th></tr></thead><tbody>${car.rows.slice().reverse().map(r => `<tr><td class="l"><b>${r.y}</b></td><td class="l">${tlabel(r.y, r.team)}</td><td>${r.st}</td><td>${pts(r.pts)}</td><td class="pct"><b>${sgn(r.por)}</b></td><td>${r.share.toFixed(1)}%</td><td>${r.wins ? sgn(r.wins, r.wins % 1 ? 1 : 0) : "—"}</td></tr>`).join("")}<tr class="pl-tot"><td class="l" colspan="2"><b>S&amp;F career</b></td><td>${car.st}</td><td></td><td class="pct"><b>${sgn(car.por)}</b></td><td></td><td>${car.wins ? sgn(car.wins, car.wins % 1 ? 1 : 0) : "—"}</td></tr></tbody></table></div><p class="foot pad">What he did for the S&amp;F team that held him, in the weeks he made its best lineup. <a class="mlink" href="#impact">League Impact →</a></p>` : `<p class="empty">${IMP ? "He has not cracked an S&amp;F lineup since 2015." : "Loading league history…"}</p>`;
  const img = x.img ? `<img class="pl-img" src="${esc(x.img)}" alt="" onerror="this.remove()">` : "";
  const headHtml = `<div class="pl-head" style="--team:${op ? op.color : "var(--gold)"}">${img}<div><p class="eyebrow">${esc(x.pos)}${x.nfl ? " · " + esc(x.nfl) : ""}${x.age ? " · age " + x.age.toFixed(1) : ""}${x.exp != null && x.exp !== "" ? " · " + (+x.exp === 0 ? "rookie" : "year " + (+x.exp + 1)) : ""}</p><h3>${esc(x.name)}</h3>
    <div class="mline"><span class="pill gold">Dynasty ${fv(x.value)} · ${ord(x.rank)}</span><span class="pill">Redraft ${fv(x.red)} · ${ord(x.rankR)}</span><span class="pill">${x.grp}${x.posRank}</span>${o ? ` ${tag(o)} <span class="fb-mini">${esc(tname(CUR, x.team))}</span>` : `<span class="pill">Free agent</span>`}</div></div></div>`;
  const sec = (t, b) => full ? fold(t, b) : `<h4 class="pl-h">${t}</h4>${b}`;
  return headHtml + (full ? FOLDALL + `<div class="stack">` : "") + sec("Last three seasons", stats + weekly) + sec("Every ranking", others) + sec("S&amp;F history", league) + sec("How his dynasty value was built", whyRows(x.why)) + sec("How his redraft value was built", whyRows(x.whyR)) + (full ? "</div>" : `<p class="foot" style="margin:12px 0 0"><a class="mlink" href="#player-${x.slug}" data-full="1">Open as a full page →</a> · <a class="mlink" href="#compare">Trade Compare →</a></p>`);
}
function playerPop(slug) { const x = V && VS[slug]; if (!x) return false; popup(playerBody(x, false)); wide(); return true; }
window.vPlayer = function (slug) { const x = V && VS[slug]; if (!x) return vRankingsNew(); return subnav("rankings") + `<div class="pl-page">${playerBody(x, true)}</div>`; };

// ---------- Compare Rankings: every system side by side ----------
function vSystems() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const side = UI.rkPos === "idp" || DEFG.includes(UI.rkPos) ? "idp" : "off";
  const base = V.players.filter(p => p.grp !== "K" && (side === "idp" ? isDef(p) : !isDef(p)) && (UI.rkPos === "all" || UI.rkPos === "off" || UI.rkPos === "idp" || p.grp === UI.rkPos));
  const rk = (key, lower) => { const m = {}; base.filter(p => p.sys[key] != null).sort((a, b) => lower ? a.sys[key] - b.sys[key] : b.sys[key] - a.sys[key]).forEach((p, i) => m[p.slug] = i + 1); return m; };
  const on = k => V.sources[k] && V.sources[k].on;
  const R = {fp: rk("fpD", true), fc: on("fc") ? rk("fcD") : {}, ra: rk("raD"), dp: on("dp") ? rk("dpD") : {}};
  const sf = {}; base.slice().sort((a, b) => a.rank - b.rank).forEach((p, i) => sf[p.slug] = i + 1);
  const use = side === "idp" ? ["fp"] : ["fp", "fc", "ra", "dp"].filter(k => Object.keys(R[k]).length);
  const rows = base.filter(p => sf[p.slug] <= 250).map(p => { const o = use.map(k => R[k][p.slug]).filter(v => v != null); const avg = o.length ? o.reduce((a, b) => a + b, 0) / o.length : null; return {...p, _sf: sf[p.slug], _avg: avg, _gap: avg == null ? null : Math.round(avg - sf[p.slug]), _o: Object.fromEntries(use.map(k => [k, R[k][p.slug]]))}; });
  const NM = {fp: "FantasyPros", fc: "FantasyCalc", ra: "Roster Audit", dp: "DynastyProcess"};
  const cols = [["S&F", "_sf", r => `<b>${r._sf}</b>`], ["Player", r => r.name.toLowerCase(), r => `<a class="mlink fb-nm" href="#player-${r.slug}">${esc(r.name)}</a>`, 1], ["Pos", "grp", r => `${r.grp}${r.posRank}`], ["Age", "age", r => r.age == null ? "—" : r.age.toFixed(1)],
    ["Manager", r => r.team == null ? "zz" : (person(towner(CUR, r.team)) || {key: ""}).key, r => r.team == null ? `<span class="fb-mini">FA</span>` : tag(towner(CUR, r.team)), 1],
    ["S&F value", "value", r => vbtnM(r, "dyn")], ...use.map(k => [NM[k], r => r._o[k] == null ? 9999 : r._o[k], r => r._o[k] == null ? "—" : r._o[k]]),
    ["Outside avg", r => r._avg == null ? 9999 : r._avg, r => r._avg == null ? "—" : r._avg.toFixed(1)],
    ["S&F vs outside", r => r._gap == null ? 0 : r._gap, r => r._gap == null || r._gap === 0 ? "even" : `<span class="${r._gap > 0 ? "dh-up" : "dh-dn"}">${r._gap > 0 ? r._gap + " higher" : (-r._gap) + " lower"}</span>`]];
  const gaps = rows.filter(r => r._gap != null && r._sf <= 150);
  const li = r => `<li><button type="button" class="rk-link" data-pl="${r.slug}">${esc(r.name)}</button> <span class="fb-mini">${r.grp} · S&amp;F ${r._sf}, outside ${r._avg.toFixed(0)}</span></li>`;
  const hi = gaps.slice().sort((a, b) => b._gap - a._gap).slice(0, 8), lo = gaps.slice().sort((a, b) => a._gap - b._gap).slice(0, 8);
  return subnav("systems") + head("Compare Rankings", "Our dynasty ranking beside every outside system, same players, same page. Where S&F and the outside world disagree is where trades get made.") +
    `<section class="panel"><div class="fb-pick">${picker("rkPos", "Position", UI.rkPos, [["all","Offense"],["idp","Defense"],"QB","RB","WR","TE",["DL","DL (EDR, IL)"],"LB",["DB","DB (CB, S)"]])}</div>
    <div class="grid2 pad"><div><h3 class="pl-h">S&amp;F likes them more</h3><ol class="rk-list">${hi.map(li).join("")}</ol></div><div><h3 class="pl-h">S&amp;F likes them less</h3><ol class="rk-list">${lo.map(li).join("")}</ol></div></div>
    ${sortable("sys-" + side, cols, rows, [0, 1])}<p class="foot pad">Ranks are within this ${side === "idp" ? "defensive" : "offensive"} player pool, so every column counts the same players. <b>Outside avg</b> is the average of the outside ranks. Sources: ${use.map(srcLink).join(", ")}. ${side === "idp" ? "FantasyPros is the only free source that ranks defenders." : ""} Tap an S&amp;F value to see how it was built.</p></section>`;
}

// ---------- League Impact ----------
function vImpact() {
  if (!IMP) return subnav("impact") + head("League Impact", "Loading…") + `<p class="empty">Loading league history…</p>`;
  const years = Object.keys(IMP.seasons).map(Number).sort((a, b) => b - a);
  if (UI.imYear == null) UI.imYear = years[0];
  const y = UI.imYear, wn = w => w ? sgn(w, w % 1 ? 1 : 0) : "—";
  const yearPick = picker("imYear", "Season", y, [...years.map(v => [v, String(v)]), ["all", "All time"]]);
  const intro = "What every player did for the S&F team that held him: points above a replacement-level starter in the weeks he made that team's best lineup, his share of the team's total, and the matchups he swung.";
  const foot = `<p class="foot pad"><b>Over replacement</b> is his S&amp;F points minus what the replacement-level starter at his position scored, in the weeks he made his team's best lineup. <b>Share</b> is his part of the team's total. <b>Wins added</b> counts real matchups the team won by less than his edge over a replacement, minus the ones it lost by less than his shortfall. Fleaflicker does not publish old lineups, so a player counts in the weeks he was one of his team's best at his position. Every season is measured with today's scoring. Seasons before 2019 use that era's lineup: four defensive linemen and one defensive flex. <button type="button" class="rk-link" data-impmethod="1">How it works →</button></p>`;
  if (y === "all") {
    const cc = [["#", (r, n) => 0, (r, n) => n + 1], ["Player", r => r.name.toLowerCase(), r => plink(r.name, r.id), 1], ["Pos", "pos", r => esc(r.pos)], ["Seasons", "seasons", r => r.seasons], ["Weeks in lineup", "st", r => r.st], ["Over replacement", "por", r => `<b>${sgn(r.por)}</b>`], ["Wins added", "wins", r => wn(r.wins)]];
    const sc = [["Season", "y", r => r.y], ["Player", r => r.name.toLowerCase(), r => plink(r.name, r.id), 1], ["Team", r => tname(r.y, r.team).toLowerCase(), r => tlabel(r.y, r.team), 1], ["Weeks", "st", r => r.st], ["Points", "pts", r => pts(r.pts)], ["Over replacement", "por", r => `<b>${sgn(r.por)}</b>`], ["Share", "share", r => r.share.toFixed(1) + "%"], ["Wins added", "wins", r => wn(r.wins)]];
    return subnav("impact") + head("League Impact", intro) + `<section class="panel"><div class="fb-pick">${yearPick}</div></section>
      ${fold("Most valuable careers in S&amp;F", sortable("imCar", cc, IMP.careers.slice(0, 100), [5, -1]), "since " + IMP.from)}${fold("Best single seasons", sortable("imSingle", sc, IMP.single, [5, -1]))}<section class="panel">${foot}</section>`;
  }
  const S = IMP.seasons[y];
  const teamOpts = [["all", "All teams"], ...S.teams.slice().sort((a, b) => a.name.localeCompare(b.name)).map(t => [t.team, t.name])];
  if (UI.imTeam !== "all" && !S.teams.some(t => String(t.team) === String(UI.imTeam))) UI.imTeam = "all";
  const pick = `<section class="panel"><div class="fb-pick">${yearPick}${picker("imTeam", "Team", UI.imTeam, teamOpts)}</div></section>`;
  const pc = team => [["Player", r => r.name.toLowerCase(), r => plink(r.name, r.id), 1], ...(team ? [] : [["Team", r => tname(y, r.team).toLowerCase(), r => tlabel(y, r.team), 1]]), ["Pos", "pos", r => esc(r.pos)], ["Weeks in lineup", "st", r => r.st], ["Points", "pts", r => pts(r.pts)], ["Best week", "best", r => pts(r.best)], ["Over replacement", "por", r => `<b>${sgn(r.por)}</b>`], ["Share of team", "share", r => `<span class="im-bar"><i style="width:${Math.min(100, r.share * 2.5).toFixed(0)}%"></i></span>${r.share.toFixed(1)}%`], ["Wins added", "wins", r => wn(r.wins)]];
  if (UI.imTeam !== "all") {
    const t = S.teams.find(t => String(t.team) === String(UI.imTeam));
    const top = t.players[0];
    return subnav("impact") + head("League Impact", intro) + pick + `<section class="panel"><h2 class="panel-h">${tlabel(y, t.team, {mgr: 1})} <span class="hint">${y} · ${rec(t.w, t.l, t.t)}</span></h2>
      <dl class="stats"><div><dt>Most valuable</dt><dd>${top ? esc(top.name) : "—"}</dd></div><div><dt>His share</dt><dd>${top ? top.share.toFixed(1) + "%" : "—"}</dd></div><div><dt>Top three share</dt><dd>${t.players.slice(0, 3).reduce((a, r) => a + r.share, 0).toFixed(1)}%</dd></div><div><dt>Lineup points banked</dt><dd>${t.bestLineup ? Math.round(100 * t.actual / t.bestLineup) + "%" : "—"}</dd></div></dl>
      ${sortable("imT" + y, pc(true), t.players, [5, -1])}<p class="foot pad"><b>Lineup points banked</b> is the team's actual scoring as a share of its best possible lineups.</p></section><section class="panel">${foot}</section>`;
  }
  const cards = S.teams.slice().sort((a, b) => b.por - a.por).map(t => `<tr><td class="l">${tlabel(y, t.team)}</td><td>${rec(t.w, t.l, t.t)}</td><td class="l">${t.players.slice(0, 3).map(r => `${plink(r.name, r.id)} <span class="fb-mini">${r.share.toFixed(0)}%</span>`).join(" · ")}</td><td>${t.players.slice(0, 3).reduce((a, r) => a + r.share, 0).toFixed(0)}%</td></tr>`).join("");
  return subnav("impact") + head("League Impact", intro) + pick +
    fold(`${y} most valuable players`, sortable("imM" + y, pc(false), S.mvp, [6, -1]), S.weeks + " weeks") +
    fold("Who carried each team", `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Team</th><th>Record</th><th class="l">Top three and their share</th><th>Top-three share</th></tr></thead><tbody>${cards}</tbody></table></div><p class="foot pad">A high top-three share is a team riding its stars. Pick a team above for its full list.</p>`) +
    fold("Most matchups swung", sortable("imC" + y, pc(false), S.clutch, [8, -1])) + `<section class="panel">${foot}</section>`;
}
function impactText() {
  return `<ol class="rk-steps">
    <li><b>Who held him, week by week.</b> Every add, drop, claim, draft pick and trade on Fleaflicker is on file. Starting from each season's final rosters and walking the log backwards rebuilds every team's roster for every week.</li>
    <li><b>What he scored.</b> Every NFL game is scored with S&amp;F rules.</li>
    <li><b>Was he in the lineup?</b> Old lineups are not published, so each week the hub sets a team's best legal lineup from the players it held. A player is credited in the weeks he made it.</li>
    <li><b>Over replacement.</b> His points in those weeks minus what the best non-starter at his position averaged that season. A replacement is who the team would have played without him.</li>
    <li><b>Share of team.</b> His total as a share of everything his team's players put up over replacement.</li>
    <li><b>Wins added.</b> Each real matchup is checked against the final margin. If the team won by less than his edge over a replacement, that win is his. If it lost by less than his shortfall, that loss is his.</li></ol>
    <p>Seasons run from ${IMP ? IMP.from : 2015} on, when the league moved to Fleaflicker. Every season is measured with today's scoring. Seasons before 2019 use that era's lineup: four defensive linemen and one defensive flex.</p>`;
}
function impactMethodPop() { popup(`<h3>How League Impact works</h3><p class="sub">What a player did for the S&amp;F team that held him</p>${impactText()}`); wide(); }

// ---------- wiring ----------
VIEWS.rankings = vRankingsNew; VIEWS.systems = vSystems; VIEWS.impact = vImpact;
document.addEventListener("click", e => {
  const t = e.target;
  const a = t.closest('a[href^="#player-"]');
  if (a && !a.dataset.full && !e.metaKey && !e.ctrlKey) { if (playerPop(a.getAttribute("href").slice(8))) { e.preventDefault(); e.stopPropagation(); } return; }
  const wy = t.closest("[data-why]"); if (wy) { e.stopPropagation(); whyPopNew(wy.dataset.why, wy.dataset.wm); return; }
  const pl = t.closest("[data-pl]"); if (pl) { e.stopPropagation(); playerPop(pl.dataset.pl); return; }
  if (t.closest("[data-method]")) { e.stopPropagation(); methodPop(); return; }
  if (t.closest("[data-impmethod]")) { e.stopPropagation(); impactMethodPop(); return; }
}, true);
document.addEventListener("change", e => {
  const t = e.target, v = t.value;
  const M = {rkSys: () => { UI.rkSys = v; }, rkMode: () => { UI.rkMode = v; }, imYear: () => { UI.imYear = v === "all" ? "all" : +v; }, imTeam: () => { UI.imTeam = v; }};
  if (M[t.id]) { M[t.id](); route(true); }
});

// ---------- Rookie Board and draft value ----------
function vRookies() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const M = V.model, top = M.topDynasty, sc = v => v == null ? "—" : (100 * v / top).toFixed(1);
  const years = [...new Set(V.players.filter(p => p.dr).map(p => p.dr.y))].sort((a, b) => b - a);
  if (!years.length) return subnav("rookies") + head("Rookie Board", "NFL draft results are not on file yet.");
  if (UI.rbYear == null || !years.includes(UI.rbYear)) UI.rbYear = years[0];
  const y = UI.rbYear, q = V.players.filter(p => p.dr && p.dr.y === y && (UI.rkPos === "all" || p.grp === UI.rkPos || (UI.rkPos === "off" && OFFG.includes(p.grp)) || (UI.rkPos === "idp" && DEFG.includes(p.grp))));
  const cols = [["NFL pick", r => r.dr.p, r => `<b>${r.dr.p}</b><span class="fb-mini"> · round ${r.dr.r}</span>`], ["Player", r => r.name.toLowerCase(), r => `<a class="mlink fb-nm" href="#player-${r.slug}">${esc(r.name)}</a>`, 1], ["Pos", "grp", r => `${esc(r.pos)}`], ["Drafted by", r => r.dr.t, r => esc(r.dr.t)],
    ["Manager", r => r.team == null ? "zz" : (person(towner(CUR, r.team)) || {key: ""}).key, r => r.team == null ? `<span class="fb-mini">Free agent</span>` : tag(towner(CUR, r.team)), 1],
    ["Slot value", r => r.dr.v == null ? -1 : r.dr.v, r => r.dr.v == null ? "—" : fv(r.dr.v)], ["S&F value now", "value", r => `<b>${vbtnM(r, "dyn")}</b>`],
    ["Now vs slot", r => r.dr.v == null ? 0 : r.value - r.dr.v, r => { if (r.dr.v == null) return "—"; const d = r.value - r.dr.v; return `<span class="${d >= 0 ? "dh-up" : "dh-dn"}">${sgn(d)}</span>`; }],
    ["PPG " + CUR, "ppg26", r => r.ppg26 == null ? "—" : r.ppg26.toFixed(1)], ["Games", "g26", r => r.g26 || "—"]];
  const picks = [1, 5, 10, 16, 32, 48, 64, 100, 140, 200], NMG = {RB: "Running back", WR: "Wide receiver", QB: "Quarterback", TE: "Tight end", LB: "Linebacker", DL: "Defensive line", DB: "Defensive back"};
  const slotT = M.draftSlots ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Position</th>${picks.map(p => `<th>Pick ${p}</th>`).join("")}</tr></thead><tbody>${Object.keys(NMG).filter(g => M.draftSlots[g]).map(g => `<tr><td class="l"><b>${NMG[g]}</b></td>${M.draftSlots[g].map(v => `<td>${sc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="foot pad">S&amp;F dynasty value an NFL pick at that spot has averaged: points above replacement over a player's first three seasons in S&amp;F scoring, every NFL draft class from 2010 through 2023, on the same 0 to 100 scale as the rankings.</p>` : "";
  const hitT = M.draftHit ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Position</th>${[1, 2, 3, 4, 5, 6, 7].map(r => `<th>Round ${r}</th>`).join("")}<th>Players</th></tr></thead><tbody>${Object.keys(NMG).filter(g => M.draftHit[g]).map(g => `<tr><td class="l"><b>${NMG[g]}</b></td>${[1, 2, 3, 4, 5, 6, 7].map(r => `<td>${M.draftHit[g][r] == null ? "—" : M.draftHit[g][r] + "%"}</td>`).join("")}<td>${M.draftN[g]}</td></tr>`).join("")}</tbody></table></div><p class="foot pad">Share of NFL picks who returned 60 or more points above replacement in S&amp;F scoring over their first three seasons, about one season as a solid starter. NFL rounds, classes 2010 to 2023.</p>` : "";
  const D = IMP && IMP.draft;
  const ownT = D ? `<div class="scroll"><table class="fb-t"><thead><tr><th>S&amp;F round</th><th>Picks</th><th>Average return</th><th>Typical pick</th><th>Hits</th><th>Nothing</th><th class="l">Best pick</th></tr></thead><tbody>${D.rounds.map(r => `<tr><td><b>${r.r}</b></td><td>${r.n}</td><td class="pct"><b>${r.avg.toFixed(1)}</b></td><td>${r.med.toFixed(1)}</td><td>${r.hit}%</td><td>${r.bust}%</td><td class="l">${esc(r.best.name)} <span class="fb-mini">${r.best.y} · ${tname(r.best.y, r.best.team) ? esc(tname(r.best.y, r.best.team)) + " · " : ""}+${r.best.v.toFixed(0)}</span></td></tr>`).join("")}</tbody></table></div><p class="foot pad">Every pick in our own drafts from ${D.classes[0]} through ${D.classes[D.classes.length - 1]}: points over replacement the player went on to produce in S&amp;F lineups over the next three seasons, for any team. <b>Typical pick</b> is the median. <b>Hits</b> returned 60 or more. <b>Nothing</b> never produced above replacement. This table sets the pick values on the hub.</p>` : `<p class="empty">Loading league draft history…</p>`;
  const bestT = D ? `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Player</th><th>Draft</th><th>Pick</th><th class="l">Drafted by</th><th>Three-season return</th></tr></thead><tbody>${D.best.map((p, i) => `<tr><td>${i + 1}</td><td class="l"><b>${esc(p.name)}</b> <span class="fb-mini">${esc(p.pos || "")}</span></td><td>${p.y}</td><td>${p.r}.${String(p.s || "").padStart(2, "0")}</td><td class="l">${tlabel(p.y, p.team)}</td><td class="pct"><b>+${p.v.toFixed(0)}</b></td></tr>`).join("")}</tbody></table></div>` : "";
  return subnav("rookies") + head("Rookie Board", "Where a player was picked in the NFL Draft is the best single predictor a rookie has. The board sets every rookie's starting value from his draft slot and position, then shows what S&F says he is worth now.") +
    `<section class="panel"><div class="fb-pick">${picker("rbYear", "Draft class", y, years.map(v => [v, String(v)]))}${picker("rkPos", "Position", UI.rkPos, [["all","All positions"],["off","Offense"],["idp","Defense"],"QB","RB","WR","TE",["DL","DL (EDR, IL)"],"LB",["DB","DB (CB, S)"]])}</div>
    ${q.length ? sortable("rook" + y, cols, q, [0, 1]) : `<p class="empty">No players from this class match.</p>`}<p class="foot pad"><b>Slot value</b> is what NFL picks at that spot and position have averaged in S&amp;F scoring. <b>S&amp;F value now</b> is his current dynasty value. A big gap either way is the story: green has outrun his draft slot, red is behind it. Players with no ranking and no NFL games are left off.</p></section>` +
    fold("What an NFL draft slot is worth, by position", slotT) + fold("How often each NFL round hits", hitT) + fold("What our own draft rounds have returned", ownT) + fold("Best picks in league history", bestT);
}
VIEWS.rookies = vRookies;
document.addEventListener("change", e => { if (e.target.id === "rbYear") { UI.rbYear = +e.target.value; route(true); } });

// ---------- Trade Ledger ----------
function vLedger() {
  if (!IMP) return subnav("ledger") + head("Trade Ledger", "Loading…") + `<p class="empty">Loading league history…</p>`;
  const L = IMP.trades || [], years = [...new Set(L.map(t => t.season))].sort((a, b) => b - a);
  const list = L.filter(t => UI.lgYear === "all" || t.season === +UI.lgYear);
  const item = s => [...s.players.map(p => `${plink(p.name, p.id)} <span class="fb-mini">${p.wk ? sgn(p.por) + " in " + p.wk + " wk" : "never started"}</span>`), ...s.picks.map(k => `${k.season} round ${k.round} pick <span class="fb-mini">+${k.por.toFixed(0)} avg</span>`)].join("<br>");
  const res = t => !t.settled ? `<span class="fb-mini">Still playing out</span>` : t.edge < 25 ? `<span class="pill">Push</span>` : `${tag(towner(t.season, t.winner))} <b>by ${t.edge.toFixed(0)}</b>`;
  const rows = list.map(t => `<tr><td class="l"><b>${new Date(t.date + "T12:00:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"})}</b></td>${t.sides.map(s => `<td class="l lg-side${t.settled && t.edge >= 25 && t.winner === s.team ? " win" : ""}"><div class="lg-h">${tag(towner(t.season, s.team))} <b>${sgn(s.por)}</b></div>${item(s)}</td>`).join("")}<td>${res(t)}</td></tr>`).join("");
  const agg = {}; (IMP.tradeTeams || []).forEach(m => { const o = towner(m.season, m.team); if (!o) return; const a = agg[o] = agg[o] || {id: o, n: 0, w: 0, l: 0, net: 0}; a.n += m.n; a.w += m.w; a.l += m.l; a.net += m.net; });
  const mcols = [["Manager", r => P[r.id].name.toLowerCase(), r => olabel(r.id), 1], ["Graded trades", "n", r => r.n], ["Won", "w", r => r.w], ["Lost", "l", r => r.l], ["Pushes", r => r.n - r.w - r.l, r => r.n - r.w - r.l], ["Net gained", "net", r => `<b class="${r.net >= 0 ? "dh-up" : "dh-dn"}">${sgn(r.net)}</b>`], ["Per trade", r => r.n ? r.net / r.n : 0, r => r.n ? sgn(r.net / r.n) : "—"]];
  const big = L.filter(t => t.settled).sort((a, b) => b.edge - a.edge).slice(0, 12);
  const bigT = `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Date</th><th class="l">Winner got</th><th class="l">Other side got</th><th>Margin</th></tr></thead><tbody>${big.map((t, i) => { const w = t.sides.find(s => s.team === t.winner), o = t.sides.find(s => s.team !== t.winner); return `<tr><td>${i + 1}</td><td class="l">${t.date.slice(0, 4)}</td><td class="l">${tag(towner(t.season, w.team))} ${item(w).replace(/<br>/g, ", ")}</td><td class="l">${tag(towner(t.season, o.team))} ${item(o).replace(/<br>/g, ", ")}</td><td class="pct"><b>+${t.edge.toFixed(0)}</b></td></tr>`; }).join("")}</tbody></table></div>`;
  return subnav("ledger") + head("Trade Ledger", "Every trade since 2015, graded by what happened next: the points over replacement each side's new players produced in its lineups after the deal.") +
    fold("Manager trade records", sortable("lgMgr", mcols, Object.values(agg), [5, -1]) + `<p class="foot pad">Trades at least two seasons old. A margin under 25 points is a push.</p>`) + fold("Biggest wins", bigT) +
    `<section class="panel"><div class="fb-pick">${picker("lgYear", "Season", UI.lgYear, [["all", "All seasons"], ...years.map(y => [y, String(y)])])}</div><div class="scroll"><table class="fb-t lg-t"><thead><tr><th class="l">Date</th><th class="l">One side got</th><th class="l">Other side got</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="foot pad">A player counts for what he produced over replacement in his new team's best lineups after the trade, for as long as that team kept him. A draft pick counts at the average three-season return of its round in our own drafts. Trades are graded once they are two seasons old. Method and limits are the same as <a class="mlink" href="#impact">League Impact</a>.</p></section>`;
}
VIEWS.ledger = vLedger;
document.addEventListener("change", e => { if (e.target.id === "lgYear") { UI.lgYear = e.target.value; route(true); } });

// ---------- Trade Finder ----------
const TF_START = {QB: 1, RB: 2, WR: 3, TE: 1, K: 1, DL: 3, LB: 2, DB: 4};
function tfLineup(ps) {
  const by = {}; ps.slice().sort((a, b) => b.red - a.red).forEach(p => (by[p.grp] = by[p.grp] || []).push(p));
  let tot = 0; const rest = {o: [], d: []};
  Object.keys(TF_START).forEach(g => { const l = by[g] || []; l.slice(0, TF_START[g]).forEach(p => tot += p.red); l.slice(TF_START[g]).forEach(p => { if (OFFG.includes(g) && g !== "QB") rest.o.push(p.red); if (DEFG.includes(g)) rest.d.push(p.red); }); });
  rest.o.sort((a, b) => b - a); rest.d.sort((a, b) => b - a);
  return tot + (rest.o[0] || 0) + (rest.d[0] || 0) + (rest.d[1] || 0);
}
function tfDeals(A, B) {
  const ra = V.players.filter(p => p.team === A), rb = V.players.filter(p => p.team === B);
  const la = tfLineup(ra), lb = tfLineup(rb), out = [];
  const ca = ra.filter(p => p.value >= 3).slice(0, 28), cb = rb.filter(p => p.value >= 3).slice(0, 28);
  ca.forEach(a => cb.forEach(b => {
    if (a.grp === b.grp) return;
    const hi = Math.max(a.value, b.value); if (Math.abs(a.value - b.value) > Math.max(2.5, 0.12 * hi)) return;
    const ga = tfLineup(ra.filter(p => p !== a).concat(b)) - la, gb = tfLineup(rb.filter(p => p !== b).concat(a)) - lb;
    if (ga > 0.5 && gb > 0.5) out.push({a, b, ga, gb, A, B, score: Math.min(ga, gb)});
  }));
  return out;
}
function vFinder() {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const teams = seasonA(CUR).teams.slice().sort((a, b) => a.name.localeCompare(b.name));
  if (UI.tfA == null || !teams.some(t => String(t.team) === String(UI.tfA))) UI.tfA = teams[0].team;
  const A = +UI.tfA, others = teams.filter(t => t.team !== A && (UI.tfB === "all" || String(t.team) === String(UI.tfB)));
  let deals = []; others.forEach(t => deals = deals.concat(tfDeals(A, t.team)));
  const onB = p => window.onBlock && onBlock(p) ? 1 : 0; deals.sort((x, y) => (onB(y.a) + onB(y.b)) - (onB(x.a) + onB(x.b)) || y.score - x.score);
  const seen = {}; deals = deals.filter(d => { const k = d.a.slug; seen[k] = (seen[k] || 0) + 1; return seen[k] <= 3; }).slice(0, 25);
  const pl = p => `<a class="mlink fb-nm" href="#player-${p.slug}">${esc(p.name)}</a> <span class="fb-mini">${p.grp}${p.posRank} · ${fv(p.value)}</span>${onB(p) ? ` <a class="pill gold" href="#block">On the block</a>` : ""}`;
  const rows = deals.map(d => `<tr><td class="l">${pl(d.a)}</td><td class="l">${tag(towner(CUR, d.B))} ${pl(d.b)}</td><td>${sgn(d.b.value - d.a.value)}</td><td class="pct"><b class="dh-up">${sgn(d.ga)}</b></td><td><span class="dh-up">${sgn(d.gb)}</span></td></tr>`).join("");
  const mine = V.players.filter(p => p.team === A), need = Object.keys(TF_START).filter(g => g !== "K").map(g => { const l = mine.filter(p => p.grp === g).sort((a, b) => b.red - a.red).slice(0, TF_START[g]); const me = l.reduce((s, p) => s + p.red, 0); const lg = teams.map(t => V.players.filter(p => p.team === t.team && p.grp === g).sort((a, b) => b.red - a.red).slice(0, TF_START[g]).reduce((s, p) => s + p.red, 0)).sort((a, b) => b - a); return {g, me, rank: lg.findIndex(v => v <= me + 1e-9) + 1}; });
  const needT = `<dl class="stats">${need.map(n => `<div><dt>${n.g} starters</dt><dd>${ord(n.rank)}</dd></div>`).join("")}</dl>`;
  return subnav("finder") + head("Trade Finder", "One-for-one trades that are even in dynasty value and make both starting lineups better right now. Pick a team to see what is out there.") +
    `<section class="panel"><div class="fb-pick">${picker("tfA", "Your team", A, teams.map(t => [t.team, t.name]))}${picker("tfB", "Trade partner", UI.tfB, [["all", "Any team"], ...teams.filter(t => t.team !== A).map(t => [t.team, t.name])])}</div>
    <h2 class="panel-h">Where ${esc(tname(CUR, A))} ranks <span class="hint">starting lineup strength by position, of ${teams.length}</span></h2>${needT}
    ${rows ? `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">You give</th><th class="l">You get</th><th>Dynasty value gap</th><th>Your lineup</th><th>Their lineup</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="empty">No even one-for-one trade improves both lineups. Try another partner.</p>`}
    <p class="foot pad">A trade is listed when the two players are within 12% in S&amp;F dynasty value and each team's best starting lineup gets stronger this season by redraft value. <b>Your lineup</b> and <b>Their lineup</b> show that gain. Each of your players appears at most three times. Players on the Trading Block are listed first. Check any pair in <a class="mlink" href="#compare">Trade Compare</a>.</p></section>`;
}
VIEWS.finder = vFinder;
document.addEventListener("change", e => { const M = {tfA: v => { UI.tfA = +v; UI.tfB = "all"; }, tfB: v => { UI.tfB = v; }}; if (M[e.target.id]) { M[e.target.id](e.target.value); route(true); } });
