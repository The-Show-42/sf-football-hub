/* S&F Football hub: Game Day, Playoff Picture, Yearbooks and the Weekly Recap.
   Loaded after the other pages and shares their helpers. */
"use strict";
const KIND = {reg: "", playoff: "playoffs", final: "championship", third: "third place", consolation: "consolation"};
NAVG.find(g => g[0] === "season")[2].splice(1, 0, ["gameday", "Game Day"], ["playoffs", "Playoff Picture"], ["recap", "Weekly Recap"]);
NAVG.find(g => g[0] === "hist")[2].splice(2, 0, ["yearbook", "Yearbooks"]);
Object.assign(PAGE_BLURB, {gameday: "Every matchup this week with live scores and win chances", playoffs: "The bracket and each team's shot at the title", recap: "What happened each week, written up", yearbook: "One page for every S&F season since 2009"});
Object.assign(UI, {gd: "", rcY: 0, rcW: 0, ybY: 0});

// ---------- win odds ----------
/* Tested on 851 S&F games from 2016 to 2026, each season graded by a model that never saw it: the favorite won 65%
   of the time, and stated odds matched real results. SLOPE and SPREAD come from those games. */
const SLOPE = 1.155, SPREAD = 41.4, SLOTS20 = 20;
const phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), q = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
// what a team usually scores: its average so far, pulled toward the league average when it has played few games
function form(y, team, before = 99) {
  let s = 0, n = 0, S = 0, N = 0;
  D.seasons[y].weeks.forEach(w => { if (w.week < before) w.games.forEach(g => { if (!g.final) return; S += g.hs + g.as; N += 2; if (g.h === team) { s += g.hs; n++; } else if (g.a === team) { s += g.as; n++; } }); });
  const m = N ? S / N : 0; return (s + 3 * m) / (n + 3);
}
// share of a team's lineup still to score: not started counts whole, playing right now counts half
const toGo = (g, k) => { const l = g[k + "l"] || 0, d = g[k + "d"]; if (d == null) return Math.max(l, .5) / SLOTS20; return Math.min(1, (l + .5 * Math.max(0, SLOTS20 - l - d)) / SLOTS20); };
function chance(y, wk, g) {   // chance the home team wins
  if (g.final) return g.hr === "WIN" ? 1 : g.ar === "WIN" ? 0 : .5;
  const fh = form(y, g.h, wk), fa = form(y, g.a, wk);
  if (!gameOn(g)) return phi(SLOPE * (fh - fa) / SPREAD);
  const rh = toGo(g, "h"), ra = toGo(g, "a"), left = (rh + ra) / 2;
  const edge = g.hs - g.as + fh * rh - fa * ra;
  return left <= 0 ? (edge > 0 ? 1 : edge < 0 ? 0 : .5) : phi(edge / (SPREAD * Math.sqrt(left)));
}
const neutral = (y, a, b, wk) => phi(SLOPE * (form(y, a, wk) - form(y, b, wk)) / SPREAD);
const pc = p => p >= .995 && p < 1 ? ">99%" : p <= .005 && p > 0 ? "<1%" : Math.round(100 * p) + "%";
const HOWODDS = () => `<p class="foot pad"><b>Win chances</b> compare what each team usually scores this season, then follow the live score and how much of each lineup is still to play. Tested on 851 past S&amp;F games: the favorite won 65% of the time, and teams given about a 75% chance won 72%. They don't use Fleaflicker's projection, so the two can disagree.</p>`;
const bar = (a, b, pa) => `<div class="gd-bar" role="img" aria-label="Win chance ${pc(pa)} to ${pc(1 - pa)}"><i style="width:${(100 * pa).toFixed(1)}%;background:${col(a)}"></i><i style="width:${(100 - 100 * pa).toFixed(1)}%;background:${col(b)}"></i></div>`;

// ---------- Game Day ----------
function thisWeek() { const ws = D.seasons[CUR].weeks.filter(w => w.games.length); return ws.find(w => w.games.some(g => !g.final)) || ws[ws.length - 1]; }
const KL = {reg: "", playoff: "Playoffs", final: "Championship", third: "Third-place game", consolation: "Consolation"};
function meetings(oa, ob) {
  const out = []; allSeasons().forEach(y => D.seasons[y].weeks.forEach(w => w.games.forEach(g => { if (!g.final || g.kind === "consolation") return; const h = towner(y, g.h), a = towner(y, g.a); if ((h === oa && a === ob) || (h === ob && a === oa)) out.push({y, w: w.week, k: g.kind, sa: h === oa ? g.hs : g.as, sb: h === oa ? g.as : g.hs, r: (h === oa ? g.hr : g.ar)}); })));
  return out.sort((a, b) => b.y - a.y || b.w - a.w);
}
function topPlayers(team) {
  const r = D.rosters.rosters.find(r => r.team === team); if (!r || !V) return [];
  return r.players.map(p => VP[p.id]).filter(Boolean).map(p => ({p, h: (p.hist || []).find(h => h.y === CUR)})).filter(x => x.h && x.h.g >= 4).sort((a, b) => b.h.ppg - a.h.ppg);
}
function lastFive(y, team, before) { const o = []; D.seasons[y].weeks.forEach(w => { if (w.week < before) w.games.forEach(g => { if (g.final && (g.h === team || g.a === team)) { const h = g.h === team; o.push({w: w.week, s: h ? g.hs : g.as, r: h ? g.hr : g.ar}); } }); }); return o.slice(-5); }
// A lineup spot from the updater: [group, slot, id, name, pos, team, points, projection, state 0 later 1 playing 2 done, game, kickoff, injury, stats]
const SLOTN = {"RB/WR/TE": "FLX", "DB/EDR/IL/LB": "D FLX", "EDR/IL": "DL"};
const kick = t => new Date(t * 1000).toLocaleString("en-US", {weekday: "short", hour: "numeric", minute: "2-digit"});
const boxFor = (g, week) => { const B = window.BOX; return B && B.week === week && B.season === CUR && B.games && g.id ? sfBox(B.games[g.id], week) : null; };
function luCell(p) {
  if (!p) return `<div class="lu-c"></div>`; if (p.length < 4) return `<div class="lu-c none"><b>Empty spot</b><small>No player in this spot</small></div>`;
  const [, , id, name, pos, nfl, act, proj, st, line, ko, inj, stats] = p, shown = st ? f1(act || 0) : proj != null ? f1(proj) : "—";
  return `<div class="lu-c s${st}"><div><b>${plink(name, id)}</b><small>${esc(pos || "")} · ${esc(nfl || "")}${inj ? ` <i class="lu-i">${esc(inj)}</i>` : ""}</small><small>${st === 1 ? `<i class="lv">${esc(line)}</i>` : esc(line)}</small>${!st && ko ? `<small>${kick(ko)}</small>` : ""}${stats ? `<small class="lu-s">${esc(stats)}</small>` : ""}</div><strong${st ? "" : ' class="pj"'}>${shown}</strong></div>`;
}
function lineupHtml(g, week) {
  const b = boxFor(g, week); if (!b) return ""; const pick = (k, G) => b[k].filter(p => p[0] === G), cnt = k => { const s = pick(k, "S"), n = v => s.filter(p => p.length > 3 && p[8] === v).length; return [`${n(1)} playing`, `${n(0)} to go`, `${n(2)} done`].join(" · "); };
  const rows = G => { const A1 = pick("a", G), H1 = pick("h", G); return Array.from({length: Math.max(A1.length, H1.length)}, (_, i) => { const s = (A1[i] || H1[i])[1]; return `<div class="lu-r">${luCell(A1[i])}<span>${esc(SLOTN[s] || s)}</span>${luCell(H1[i])}</div>`; }).join(""); };
  const bench = pick("a", "B").length + pick("h", "B").length, ir = pick("a", "I").length + pick("h", "I").length, hd = `<div class="lu-h"><div>${tag(towner(CUR, g.a))}<small>${cnt("a")}</small></div><div>${tag(towner(CUR, g.h))}<small>${cnt("h")}</small></div></div>`;
  return fold("Lineups", `${hd}<div class="lu">${rows("S")}</div>${bench ? `<h3 class="pad lu-t">Bench</h3><div class="lu dim">${rows("B")}</div>` : ""}${ir ? `<h3 class="pad lu-t">Injured reserve</h3><div class="lu dim">${rows("I")}</div>` : ""}<p class="foot pad">Points are Fleaflicker's. Before a player's game starts, the lighter number is his projection: ours for defenders, Fleaflicker's for everyone else. <a class="mlink" href="#idp">How ours works</a>. Refreshes on its own during games.</p>`);
}
function vGameday() {
  const w = thisWeek(), top = subnav("gameday"); if (!w) return top + head("Game Day", "") + `<p class="empty">The matchups appear here once the season starts.</p>`;
  const gs = w.games.slice(), live = gs.some(gameOn), done = gs.every(g => g.final);
  const g = gs.find(g => `${g.h}` === UI.gd) || gs[0], ph = chance(CUR, w.week, g), pa = 1 - ph, on = gameOn(g);
  const sub = done ? `Week ${w.week} is final.` : live ? `Week ${w.week} is being played. Scores refresh on their own.` : `Week ${w.week} is up next.`;
  const tabs = `<nav class="gd-tabs" aria-label="Matchups">${gs.map(x => { const p = chance(CUR, w.week, x), O = x.final || gameOn(x); return `<button type="button" data-gd="${x.h}"${x === g ? ' aria-pressed="true"' : ""}><small>${gameOn(x) ? `<i class="lv">Live</i>` : x.final ? "Final" : esc(KL[x.kind] || "Up next")}</small><span>${tag(towner(CUR, x.a)).replace(/<a /, "<b ").replace(/<\/a>/, "</b>")}<b>${O ? pts(x.as) : pc(1 - p)}</b></span><span>${tag(towner(CUR, x.h)).replace(/<a /, "<b ").replace(/<\/a>/, "</b>")}<b>${O ? pts(x.hs) : pc(p)}</b></span></button>`; }).join("")}</nav>`;
  const oa = towner(CUR, g.a), oh = towner(CUR, g.h), side = (t, o, k, p) => { const r = trow(CUR, t); return `<div class="gd-t"><img src="${esc((r && r.logo) || CUP)}" alt="" onerror="this.onerror=null;this.src=CUP"><b>${esc(tname(CUR, t))}</b><span>${mlink(o)} · ${r ? rec(r.w, r.l, r.t) : ""}</span>${g.final || on ? `<strong>${pts(g[k + "s"])}</strong>` : ""}${!g.final ? `<em>${pc(p)} to win</em>` : g[k + "r"] === "WIN" ? `<em class="dh-up">Winner</em>` : ""}</div>`; };
  const hero = `<section class="panel gd"><div class="gd-k">${KL[g.kind] ? esc(KL[g.kind]) + " · " : ""}Week ${w.week}${on ? ` · <i class="lv">Live</i>` : g.final ? " · Final" : ""}</div><div class="gd-vs">${side(g.a, oa, "a", pa)}<span class="gd-at">at</span>${side(g.h, oh, "h", ph)}</div>${g.final ? "" : bar(oa, oh, pa)}${!g.final && (sfTotal(g, w.week) || g.ap || g.hp) ? `<dl class="facts">${sfTotal(g, w.week) ? `<div><dt>S&amp;F projection</dt><dd>${sfTotal(g, w.week).map(pts).join(" – ")}</dd></div>` : `<div><dt>Fleaflicker projection</dt><dd>${pts(Math.round(g.ap))} – ${pts(Math.round(g.hp))}</dd></div>`}${g.fw != null ? `<div><dt>Fleaflicker's odds</dt><dd>${pc(1 - g.fw)} – ${pc(g.fw)}</dd></div>` : ""}<div><dt>Yet to play</dt><dd>${g.al} – ${g.hl}</dd></div></dl>` : ""}</section>`;
  const f = (l, a, b, hi = 1) => { const A1 = parseFloat(a), B1 = parseFloat(b); return `<tr><td class="${A1 * hi > B1 * hi ? "gd-w" : ""}">${a}</td><th>${l}</th><td class="${B1 * hi > A1 * hi ? "gd-w" : ""}">${b}</td></tr>`; };
  const ra = trow(CUR, g.a), rh = trow(CUR, g.h), va = V && V.teams.find(t => t.team === g.a), vh = V && V.teams.find(t => t.team === g.h);
  const l5 = t => lastFive(CUR, t, w.week).map(x => `<i class="gd-f ${x.r === "WIN" ? "w" : x.r === "LOSE" ? "l" : ""}" title="Week ${x.w}: ${pts(x.s)}">${pts(x.s)}</i>`).join("");
  const tale = ra && rh ? `<table class="gd-tale"><thead><tr><th>${tag(oa) || esc(ra.name)}</th><th></th><th>${tag(oh) || esc(rh.name)}</th></tr></thead><tbody>${f("Points a game", f1(ra.ppg), f1(rh.ppg))}${f("Best week", pts(ra.hi), pts(rh.hi))}${f("Worst week", pts(ra.lo), pts(rh.lo))}${f("Versus all", f3(ra.vaPct), f3(rh.vaPct))}${va && vh ? f("Win-now rank", "#" + va.nowRank, "#" + vh.nowRank, 0) + f("Dynasty rank", "#" + va.rank, "#" + vh.rank, 0) : ""}<tr><td colspan="3" class="gd-l5"><div>${l5(g.a)}</div><b>Last five</b><div>${l5(g.h)}</div></td></tr></tbody></table>` : "";
  const M = oa && oh ? meetings(oa, oh) : [], W = M.filter(m => m.r === "WIN").length, Ls = M.filter(m => m.r === "LOSE").length, ka = esc((person(oa) || {}).name || ""), kh = esc((person(oh) || {}).name || "");
  const hist = M.length ? `<p class="pad" style="margin:12px 0 0">${W === Ls ? `The series is even at ${W}-${Ls}` : `<b>${W > Ls ? ka : kh}</b> leads the series <b>${Math.max(W, Ls)}-${Math.min(W, Ls)}</b>`}${M.some(m => m.k !== "reg") ? `, with ${plural(M.filter(m => m.k !== "reg").length, "playoff meeting")}` : ""}.</p><div class="scroll"><table class="fb-t"><thead><tr><th class="l">Meeting</th><th>${ka}</th><th>${kh}</th></tr></thead><tbody>${M.slice(0, 6).map(m => `<tr><td class="l">${m.y} week ${m.w}${m.k !== "reg" ? ` <span class="fb-mini">${KIND[m.k]}</span>` : ""}</td><td class="${m.r === "WIN" ? "gd-w" : ""}">${pts(m.sa)}</td><td class="${m.r === "LOSE" ? "gd-w" : ""}">${pts(m.sb)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad"><button type="button" class="hpop" data-h2h="${oa}|${oh}">Every meeting</button> between these two managers. Consolation games are left out.</p>` : `<p class="empty">These two managers have never met.</p>`;
  const pl = t => { const L5 = topPlayers(t).slice(0, 8); return `<div><h3 class="pad" style="margin:12px 0 4px">${tlabel(CUR, t)}</h3><table class="fb-t"><tbody>${L5.map(({p, h}) => `<tr><td class="l">${plink(p.name, p.id)} <span class="fb-mini">${esc(p.pos)} · ${esc(p.nfl || "")}</span></td><td>${f1(h.ppg)}</td><td>${f1(h.wk ? Math.max(...Object.values(h.wk)) : null)}</td></tr>`).join("")}</tbody></table></div>`; };
  const lu = lineupHtml(g, w.week); return top + head("Game Day", sub) + tabs + hero + `<div class="stack">${lu}<div class="grid2">${fold("Tale of the tape", tale)}${fold("The series", hist)}</div>${V && !lu ? fold("Players to watch", `<div class="grid2">${pl(g.a)}${pl(g.h)}</div><p class="foot pad">The highest S&amp;F scorers on each roster this season: points a game, then best week. At least four games played.</p>`) : ""}</div>` + HOWODDS();
}

// ---------- Playoff picture ----------
function bracketOf(y) {
  const s = D.seasons[y], sd = {}; seasonA(y).teams.forEach(t => sd[t.team] = t.place);   // regular-season place; the raw standings hold the final finish
  const wk = s.weeks.filter(w => w.games.some(g => g.kind === "playoff" || g.kind === "final"));
  const rounds = wk.map(w => ({week: w.week, games: w.games.filter(g => ["playoff", "final", "third"].includes(g.kind)).sort((a, b) => (a.kind === "third") - (b.kind === "third") || Math.min(sd[a.h] || 99, sd[a.a] || 99) - Math.min(sd[b.h] || 99, sd[b.a] || 99))}));
  return {rounds, sd};
}
function titleOdds() {
  const {rounds} = bracketOf(CUR), odds = {}; if (!rounds.length) return odds;
  const last = rounds[rounds.length - 1], fin = last.games.find(g => g.kind === "final");
  if (fin) { const p = chance(CUR, last.week, fin); odds[fin.h] = p; odds[fin.a] = 1 - p; return odds; }
  const semi = rounds.length > 1 ? last.games.filter(g => g.kind === "playoff") : [];
  if (semi.length === 2) {
    const S = semi.map(g => { const p = chance(CUR, last.week, g); return [[g.h, p], [g.a, 1 - p]]; });
    S.forEach((me, i) => me.forEach(([t, p]) => { odds[t] = p * S[1 - i].reduce((x, [u, q]) => x + q * neutral(CUR, t, u), 0); }));
    return odds;
  }
  // first round: the top two seeds wait, and seed 1 gets the lowest seed left
  const seeds = seasonA(CUR).teams.slice().sort((a, b) => a.place - b.place).slice(0, 6).map(t => t.team), rk = t => seeds.indexOf(t), q = last.games.filter(g => g.kind === "playoff");
  if (q.length !== 2) return odds; seeds.forEach(t => odds[t] = 0);
  [0, 1].forEach(i => [0, 1].forEach(j => { const a = i ? q[0].a : q[0].h, b = j ? q[1].a : q[1].h, pa = chance(CUR, last.week, q[0]), pb = chance(CUR, last.week, q[1]), pr = (i ? 1 - pa : pa) * (j ? 1 - pb : pb); const lo = rk(a) > rk(b) ? a : b, hi = lo === a ? b : a;
    const G = [[seeds[0], lo], [seeds[1], hi]].map(([x, z]) => { const p = neutral(CUR, x, z); return [[x, p], [z, 1 - p]]; });
    G.forEach((me, k) => me.forEach(([t, p]) => { odds[t] += pr * p * G[1 - k].reduce((s, [u, r]) => s + r * neutral(CUR, t, u), 0); })); }));
  return odds;
}
function bracketHtml(y, odds) {
  const {rounds, sd} = bracketOf(y); if (!rounds.length) return "";
  const names = {3: ["First round", "Semifinals", "Championship"], 2: ["Semifinals", "Championship"], 1: ["Championship"]}, total = y === CUR && !seasonA(y).complete ? 3 : rounds.length;
  const row = (g, k) => { const t = g[k], w = g[k + "r"] === "WIN", o = towner(y, t); return `<div class="${g.final ? (w ? "w" : "l") : ""}"><i>${sd[t] || ""}</i><span>${o ? tag(o) : esc(tname(y, t))} <small>${o ? esc(tname(y, t)) : ""}</small></span><b>${g.final || gameOn(g) ? pts(g[k + "s"]) : odds ? pc(k === "h" ? chance(y, g._w, g) : 1 - chance(y, g._w, g)) : "—"}</b></div>`; };
  const cols = rounds.map((r, i) => `<div class="bk-r"><h3>${(names[total] || [])[i] || "Week " + r.week}<small>Week ${r.week}</small></h3>${i === 0 && total === 3 && rounds[0].games.filter(g => g.kind === "playoff").length === 2 ? seasonA(y).teams.filter(t => !r.games.some(g => g.h === t.team || g.a === t.team) && (rounds[1] ? rounds[1].games.some(g => g.kind === "playoff" && (g.h === t.team || g.a === t.team)) : t.place <= 2)).sort((a, b) => a.place - b.place).map(t => `<div class="bk-g bye"><div><i>${t.place}</i><span>${towner(y, t.team) ? tag(towner(y, t.team)) : ""} <small>${esc(t.name)}</small></span><b>Bye</b></div></div>`).join("") : ""}${r.games.map(g => { g = {...g, _w: r.week}; return `<div class="bk-g${g.kind === "final" ? " fin" : ""}${gameOn(g) ? " on" : ""}">${g.kind === "third" ? `<em>Third place</em>` : gameOn(g) ? `<em class="lv">Live</em>` : ""}${row(g, "a")}${row(g, "h")}</div>`; }).join("")}</div>`);
  if (total === 3 && rounds.length < 3) { const L1 = rounds[rounds.length - 1], P1 = L1.games.filter(g => g.kind === "playoff"); if (rounds.length === 1) cols.push(`<div class="bk-r"><h3>Semifinals<small>Week ${L1.week + 1}</small></h3><div class="bk-g tbd">Set when the first round ends</div></div>`);
    cols.push(`<div class="bk-r"><h3>Championship<small>Week ${L1.week + 3 - rounds.length}</small></h3><div class="bk-g fin tbd">${rounds.length === 2 && P1.length === 2 ? P1.map(g => `<div><span>${tag(towner(y, g.a))} or ${tag(towner(y, g.h))}</span></div>`).join("") : "To be decided"}</div></div>`); }
  return `<div class="scroll"><div class="bk">${cols.join("")}</div></div>`;
}
function vPlayoffs() {
  const s = seasonA(CUR), top = subnav("playoffs"), {rounds} = bracketOf(CUR);
  if (!rounds.length) {
    const T = s.teams.slice().sort((a, b) => a.place - b.place), body = `<p class="pad" style="margin:12px 0 0">If the season ended today, these six teams would be in.</p><div class="scroll"><table class="fb-t"><thead><tr><th>Seed</th><th class="l">Team</th><th>Record</th><th>Points</th><th>Versus all</th></tr></thead><tbody>${T.map((r, i) => `<tr class="${i < 6 ? "sd-po" : ""}"><td>${r.place}</td><td class="l">${tlabel(CUR, r.team)}</td><td><b>${rec(r.w, r.l, r.t)}</b></td><td>${pts(r.pf)}</td><td>${f3(r.vaPct)}</td></tr>`).join("")}</tbody></table></div><p class="foot pad">The top six make it. Seeds 1 and 2 skip the first round.</p>`;
    return top + head("Playoff Picture", "Who's in, who's out and who has work to do.") + `<div class="stack">${fold(`${CUR} seeds today`, body)}${pastTitles()}</div>`;
  }
  const od = titleOdds(), alive = Object.keys(od).map(t => ({t: +t, p: od[t]})).sort((a, b) => b.p - a.p), ch = s.complete && s.champion;
  const oddsBox = ch ? `<section class="panel gd"><div class="gd-k">${CUR} champion</div><div class="gd-ch"><b>${esc(tname(CUR, s.champion))}</b><span>${mlink(towner(CUR, s.champion))}</span></div></section>` : fold("Chance to win the title", `<div class="od">${alive.map(x => `<div><span>${tlabel(CUR, x.t)}</span><div class="sd-bar"><i style="--w:${(100 * x.p).toFixed(1)}%;background:${col(towner(CUR, x.t))}"></i></div><b>${pc(x.p)}</b></div>`).join("")}</div>`);
  return top + head("Playoff Picture", ch ? `The ${CUR} bracket is final.` : "The live bracket, and what each team's chances look like right now.") + `<div class="stack">${oddsBox}${fold(`${CUR} bracket`, bracketHtml(CUR, true), `<a href="#gameday">Game Day ›</a>`)}${pastTitles()}</div>${ch ? "" : HOWODDS()}`;
}
function pastTitles() {
  const n = {}; let g = 0; A.champions.forEach(c => { if (c.place) { n[c.place] = (n[c.place] || 0) + 1; g++; } }); if (!g) return "";
  const mx = Math.max(...Object.values(n)), top = Math.max(6, ...Object.keys(n).map(Number));
  return fold("Where champions finished the regular season", `<div class="od">${Array.from({length: top}, (_, i) => i + 1).map(r => `<div><span>${ord(r)} place</span><div class="sd-bar"><i style="--w:${100 * (n[r] || 0) / mx}%"></i></div><b>${n[r] || 0}</b></div>`).join("")}</div><p class="foot pad">All ${g} S&amp;F champions since ${A.champions[0].season}.</p>`);
}

// ---------- shared story pieces ----------
const allGames = y => D.seasons[y].weeks.flatMap(w => w.games.filter(g => g.final).map(g => ({...g, y: +y, week: w.week})));
const scores = gs => gs.flatMap(g => [{t: g.h, s: g.hs, o: g.a, os: g.as, r: g.hr, g}, {t: g.a, s: g.as, o: g.h, os: g.hs, r: g.ar, g}]);
const nm = (y, t) => { const p = person(towner(y, t)); return `<b>${esc(tname(y, t))}</b>${p ? ` (${mlink(p.id)})` : ""}`; };
const winL = g => g.hr === "WIN" ? [g.h, g.a, g.hs, g.as] : [g.a, g.h, g.as, g.hs];
const rankOf = (v, list) => list.filter(x => x > v).length + 1;

// ---------- Weekly recap ----------
function vRecap() {
  const ys = allSeasons().filter(y => seasonA(y).weekly), y = UI.rcY && ys.includes(+UI.rcY) ? +UI.rcY : CUR;
  const done = D.seasons[y].weeks.filter(w => w.games.length && w.games.every(g => g.final)), wk = done.find(w => w.week === +UI.rcW) || done[done.length - 1];
  const top = subnav("recap") + head("Weekly Recap", wk ? "" : "The first recap lands when week 1 is final.", `<div class="rc-p">${picker("rcY", "Season", y, ys)}${wk ? picker("rcW", "Week", wk.week, done.map(w => [w.week, "Week " + w.week])) : ""}</div>`); if (!wk) return top;
  const gs = wk.games.map(g => ({...g, week: wk.week})), real = gs.filter(g => g.kind !== "consolation"), sc = scores(gs).sort((a, b) => b.s - a.s), reg = wk.games.some(g => g.kind === "reg");
  const every = ys.flatMap(k => scores(allGames(k)).filter(x => k < y || (k === y && x.g.week <= wk.week)).map(x => x.s)), hi = sc[0], lo = sc[sc.length - 1], hr = rankOf(hi.s, every);
  const dec = real.filter(g => g.hr === "WIN" || g.ar === "WIN"), cl = dec.slice().sort((a, b) => Math.abs(a.hs - a.as) - Math.abs(b.hs - b.as))[0], bl = dec.slice().sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as))[0];
  const ups = wk.week > 3 && y >= 2015 ? dec.map(g => { const p = phi(SLOPE * (form(y, g.h, wk.week) - form(y, g.a, wk.week)) / SPREAD); return {g, p: g.hr === "WIN" ? p : 1 - p}; }).sort((a, b) => a.p - b.p)[0] : null;
  const fin = gs.find(g => g.kind === "final"), li = [];
  if (fin) { const [w, l, a, b] = winL(fin), c = A.champions.find(c => c.season === y); li.push(["Champion", `${nm(y, w)} won the ${y} title, beating ${nm(y, l)} ${pts(a)}–${pts(b)}${c ? `. It's title number ${c.nth} for the manager` : ""}.`]); }
  li.push(["High score", `${nm(y, hi.t)} put up <b>${pts(hi.s)}</b>${hi.r === "LOSE" ? " and still lost" : ""}.${hr <= 25 ? ` That was the ${hr === 1 ? "highest" : ord(hr) + "-highest"} score in S&amp;F history at the time, going back to ${ys[ys.length - 1]}.` : ""}`]);
  if (cl) { const [w, l, a, b] = winL(cl), m = Math.abs(a - b); li.push(["Closest game", `${nm(y, w)} ${m > 25 ? "beat" : "got by"} ${nm(y, l)}, ${pts(a)}–${pts(b)}${m ? `, a margin of ${pts(+m.toFixed(2))}` : " on the league's tiebreak"}.`]); }
  if (bl && bl !== cl) { const [w, l, a, b] = winL(bl); li.push(["Biggest blowout", `${nm(y, w)} beat ${nm(y, l)} by ${pts(+Math.abs(a - b).toFixed(2))}, ${pts(a)}–${pts(b)}.`]); }
  if (ups && ups.p < .45) { const [w, l] = winL(ups.g); li.push(["Upset of the week", `${nm(y, w)} had about a ${pc(ups.p)} chance against ${nm(y, l)} going in, and won anyway.`]); }
  if (reg) {
    const lose = sc.filter(x => x.r === "LOSE")[0], win = sc.filter(x => x.r === "WIN").pop();
    if (lose && rankOf(lose.s, sc.map(x => x.s)) <= Math.ceil(sc.length / 3)) li.push(["Tough luck", `${nm(y, lose.t)} scored ${pts(lose.s)}, ${ord(rankOf(lose.s, sc.map(x => x.s)))}-best in the league that week, and lost.`]);
    if (win && rankOf(win.s, sc.map(x => x.s)) > sc.length * 2 / 3) li.push(["Got away with one", `${nm(y, win.t)} won with ${pts(win.s)}, ${ord(rankOf(win.s, sc.map(x => x.s)))} of ${sc.length} teams.`]);
    const st = {}; D.seasons[y].weeks.forEach(w => { if (w.week <= wk.week) w.games.forEach(g => { if (g.kind === "reg" && g.final) [[g.h, g.hr], [g.a, g.ar]].forEach(([t, r]) => { const x = st[t] || (st[t] = {r, n: 0}); if (x.r === r) x.n++; else st[t] = {r, n: 1}; }); }); });
    const ls = (r, n) => Object.keys(st).filter(t => st[t].r === r && st[t].n >= n).sort((a, b) => st[b].n - st[a].n).slice(0, 2), wn = ls("WIN", 3), lx = ls("LOSE", 3);
    if (wn.length) li.push(["Hot", wn.map(t => `${nm(y, +t)} has won ${st[t].n} straight`).join("; ") + "."]); if (lx.length) li.push(["Cold", lx.map(t => `${nm(y, +t)} has lost ${st[t].n} straight`).join("; ") + "."]);
  }
  li.push(["Low score", `${nm(y, lo.t)} had the week's low, ${pts(lo.s)}${lo.r === "WIN" ? ", and won" : ""}.`]);
  const tr = D.trades.filter(t => t.season === y), ps = y === CUR && V && wk === done[done.length - 1] ? V.players.filter(p => p.team != null).map(p => { const h = (p.hist || []).find(h => h.y === CUR); return {p, s: h && h.wk ? h.wk[wk.week] : null}; }).filter(x => x.s != null).sort((a, b) => b.s - a.s) : [];
  const off = ps.filter(x => !["DL", "LB", "DB"].includes(x.p.grp)).slice(0, 5), def = ps.filter(x => ["DL", "LB", "DB"].includes(x.p.grp)).slice(0, 5), tb = (h, l) => `<div><h3 class="pad" style="margin:12px 0 4px">${h}</h3><table class="fb-t"><tbody>${l.map(({p, s}) => `<tr><td class="l">${plink(p.name, p.id)} <span class="fb-mini">${esc(p.pos)}</span></td><td class="l">${tag(towner(CUR, p.team))}</td><td><b>${f1(s)}</b></td></tr>`).join("")}</tbody></table></div>`;
  const lead = fin ? `${esc(tname(y, winL(fin)[0]))} is your ${y} champion` : bl && Math.abs(bl.hs - bl.as) >= 75 ? `${esc(tname(y, winL(bl)[0]))} runs away with it` : cl && Math.abs(cl.hs - cl.as) <= 5 ? `${esc(tname(y, winL(cl)[0]))} survives a close one` : `${esc(tname(y, hi.t))} leads the way with ${pts(hi.s)}`;
  const nx = D.seasons[y].weeks.find(w => w.week === wk.week + 1 && w.games.some(g => !g.final));
  return top + `<article class="panel rc"><div class="gd-k">${y} · Week ${wk.week}${reg ? "" : fin ? " · Championship" : " · Playoffs"}</div><h2>${lead}</h2><dl>${li.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></article><div class="stack">${fold(`Week ${wk.week} scores`, gamesHtml(y, wk.week))}${off.length ? fold("Top performers", `<div class="grid2">${tb("Offense", off)}${tb("Defense", def)}</div><p class="foot pad">S&amp;F points in week ${wk.week} by players on S&amp;F rosters today, whether or not they were in the lineup.</p>`) : ""}${nx ? fold(`Up next: week ${nx.week}`, gamesHtml(y, nx.week), `<a href="#gameday">Game Day ›</a>`) : ""}</div>`;
}

// ---------- Yearbooks ----------
function vYearbook() {
  const ys = allSeasons(), y = UI.ybY && ys.includes(+UI.ybY) ? +UI.ybY : ys.find(k => seasonA(k).complete) , s = seasonA(y), T = s.teams, S = D.seasons[y];
  const top = subnav("yearbook") + head("Yearbooks", "Every S&amp;F season on one page.", picker("ybY", "Season", y, ys)), c = A.champions.find(c => c.season === y), cp = c && person(c.owner);
  const gs = allGames(y), real = gs.filter(g => g.kind !== "consolation" && (g.hr === "WIN" || g.ar === "WIN")), sc = scores(real).sort((a, b) => b.s - a.s), mg = real.slice().sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as)), weekly = s.weekly || S.weeks.some(w => w.games.some(g => g.kind === "reg"));
  const cover = `<section class="panel yb" style="--c:${c ? col(c.owner) : "#0085ca"}"><span class="yb-y">${y}</span><div><small>${esc(s.platform || "Fleaflicker")} · ${T.length} teams${s.complete ? "" : " · in progress"}</small>${c ? `<h2>${esc(c.name)}</h2><p>Champion: <a href="#manager-${cp ? cp.slug : ""}">${esc(cp ? cp.name : c.name)}</a>, ${WORDS[c.nth].toLowerCase()} title. ${rec(c.w, c.l, c.t)}${c.place ? `, ${ord(c.place)} in the regular season` : ""}.${c.score ? ` Beat ${esc(c.ruName)} ${pts(c.score[0])}–${pts(c.score[1])}.` : ""}</p>` : `<h2>Still being written</h2><p>The champion goes here when the final is over.</p>`}</div>${cp && cp.photo ? `<img src="${cp.photo}" alt="">` : `<img class="cup" src="${CUP}" alt="">`}</section>`;
  const aw = [], add = (k, v) => v && aw.push(`<div><dt>${k}</dt><dd>${v}</dd></div>`), by = (k, d = -1) => T.slice().sort((a, b) => d * (a[k] - b[k]))[0];
  const Iy = IMP && IMP.seasons[y], mvp = Iy && Iy.teams.flatMap(t => t.players.map(p => ({...p, team: t.team}))).sort((a, b) => b.por - a.por)[0], cm = Iy && c && (Iy.teams.find(t => t.team === c.team) || {players: []}).players.slice().sort((a, b) => b.por - a.por)[0];
  if (mvp) add("League MVP", `${plink(mvp.name, mvp.id)} <span class="fb-mini">${esc(mvp.pos)} · ${esc(tname(y, mvp.team))} · ${f1(mvp.por)} points over a replacement starter</span>`);
  if (cm && cm.id !== mvp.id) add("Champion's best player", `${plink(cm.name, cm.id)} <span class="fb-mini">${esc(cm.pos)} · ${f1(cm.por)} points over a replacement starter</span>`);
  const best = by("pf"); add("Scoring title", `${tlabel(y, best.team)} <span class="fb-mini">${pts(best.pf)} points</span>`);
  if (s.weekly) { const l = by("luck"), u = by("luck", 1); add("Luckiest", `${tlabel(y, l.team)} <span class="fb-mini">${sgn(l.luck)} wins</span>`); add("Unluckiest", `${tlabel(y, u.team)} <span class="fb-mini">${sgn(u.luck)} wins</span>`); }
  if (weekly && sc.length) { add("Highest score", `${tlabel(y, sc[0].t)} <span class="fb-mini">${pts(sc[0].s)}, week ${sc[0].g.week}</span>`); const L0 = sc.filter(x => x.r === "LOSE")[0]; if (L0) add("Best score in a loss", `${tlabel(y, L0.t)} <span class="fb-mini">${pts(L0.s)}, week ${L0.g.week}</span>`);
    const b = winL(mg[0]); add("Biggest blowout", `${tlabel(y, b[0])} <span class="fb-mini">beat ${esc(tname(y, b[1]))} ${pts(b[2])}–${pts(b[3])}, week ${mg[0].week}</span>`); const n = mg[mg.length - 1], q = winL(n); add("Closest game", `${tlabel(y, q[0])} <span class="fb-mini">beat ${esc(tname(y, q[1]))} ${pts(q[2])}–${pts(q[3])}, week ${n.week}</span>`); }
  const tr = IMP && IMP.trades.filter(t => t.season === y).sort((a, b) => b.edge - a.edge)[0]; if (tr && tr.edge >= 20) { const w = tr.sides.find(x => x.team === tr.winner), got = w.players.map(p => plink(p.name, p.id)).concat(w.picks.map(p => `a ${p.season} round ${p.round} pick`)); add(tr.settled ? "Trade of the year" : "Trade of the year so far", `${tlabel(y, tr.winner)} <span class="fb-mini">got</span> ${got.slice(0, 3).join(", ")}${got.length > 3 ? ` <span class="fb-mini">and ${got.length - 3} more</span>` : ""} <span class="fb-mini">· ahead by ${f1(tr.edge)} points</span>`); }
  if (LAB) { const pk = LAB.picks.filter(p => p.y === y).sort((a, b) => b.v - a.v)[0]; if (pk && pk.v > 0) add(pk.dev ? "Best draft pick so far" : "Best draft pick", `${plink(pk.name, pk.id)} <span class="fb-mini">${esc(pk.pos)} · pick ${pk.r}.${p2(pk.s)} by ${esc(tname(y, pk.team))}</span>`); }
  const first = (D.drafts[y] || []).filter(p => p.r === 1 && p.p).sort((a, b) => a.o - b.o), yahoo = s.platform === "Yahoo";
  const st = `<div class="scroll"><table class="fb-t"><thead><tr><th>#</th><th class="l">Team</th><th>Record</th><th>PF</th><th>PA</th><th class="l">Finish</th></tr></thead><tbody>${T.slice().sort((a, b) => a.place - b.place).map(r => `<tr class="${r.playoff ? "sd-po" : ""}"><td>${r.place}</td><td class="l">${tlabel(y, r.team)}</td><td><b>${rec(r.w, r.l, r.t)}</b></td><td>${pts(r.pf)}</td><td>${pts(r.pa)}</td><td class="l">${r.finish === "Champion" ? `<span class="pill gold">Champion</span>` : esc(r.finish || "")}</td></tr>`).join("")}</tbody></table></div>`;
  return top + cover + `<div class="stack">${fold("Honors", `<dl class="hof-dl">${aw.join("")}</dl>`)}${bracketOf(y).rounds.length ? fold("The bracket", bracketHtml(y)) : ""}${fold("Final standings", st, s.weekly ? `<button type="button" class="hpop" data-goseason="${y}">Season Dashboard ›</button>` : "")}${first.length ? fold("First round of the draft", `<ol class="yb-d">${first.map(p => `<li>${yahoo ? esc(p.p.name) : plink(p.p.name, p.p.id)} <span class="fb-mini">${esc(p.p.pos || "")} · ${esc(tname(y, p.team))}</span></li>`).join("")}</ol>`) : ""}</div>`;
}

Object.assign(VIEWS, {gameday: vGameday, playoffs: vPlayoffs, recap: vRecap, yearbook: vYearbook});
document.addEventListener("click", e => { const b = e.target.closest("[data-gd]"); if (b) { UI.gd = b.dataset.gd; ROUTE === "gameday" ? route(true) : go("gameday"); } });
document.addEventListener("change", e => { const t = e.target; if (t.id === "rcY") { UI.rcY = +t.value; UI.rcW = 0; } else if (t.id === "rcW") UI.rcW = +t.value; else if (t.id === "ybY") UI.ybY = +t.value; else return; route(true); });
if (typeof A !== "undefined" && A && ["gameday", "playoffs", "recap", "yearbook"].includes(ROUTE)) route(true);
