/* S&F Football hub: our own weekly projections for defenders, on Game Day, player pages and the IDP Projections page. */
"use strict";
NAVG.find(g => g[0] === "players")[2].push(["idp", "IDP Projections"]);
PAGE_BLURB.idp = "Our own weekly projections for every defender";
Object.assign(UI, {idG: "all", idW: "all"}); XWANT.idp = XWANT.gameday = ["defproj"]; XWANT.player.push("defproj");
const DGRP = {S: "DB", CB: "DB", DB: "DB", LB: "LB", EDR: "DL", IL: "DL", DL: "DL"};
const shortN = (n, t) => { const w = String(n).toLowerCase().replace(/[^a-z\- ]/g, "").split(" ").filter(x => x && !["jr", "sr", "ii", "iii", "iv", "v"].includes(x)); return w.length ? `${w[0][0]}|${w[w.length - 1]}|${t}` : ""; };
let DPM = null;
function dpFor(id, name, nfl) {
  if (!XD.defproj || XD.defproj.none) return null; if (!DPM) { DPM = {id: {}, s: {}}; XD.defproj.players.forEach(p => { if (p.id != null) DPM.id[p.id] = p; const k = shortN(p.n, p.nfl); DPM.s[k] = k in DPM.s ? null : p; }); }
  return DPM.id[id] || DPM.s[shortN(name, nfl)] || null;
}
// swap in our number for a defender who hasn't kicked off. Fleaflicker still decides who is out: no number or a zero there stays as it is
function sfBox(b, week) {
  if (!b) return null; if (!need("defproj") || XD.defproj.week !== week) return b;
  const f = p => { if (p.length < 9 || !DGRP[p[4]] || !p[7] || ["O", "IR", "D", "PUP", "SUSP"].includes(p[11])) return p; const d = dpFor(p[2], p[3], p[5]); if (!d) return p; const q = p.slice(); q[7] = d.p; return q; };
  return {a: b.a.map(f), h: b.h.map(f)};
}
// where each team is headed: points scored, plus projections still to come
function sfTotal(g, week) { const b = boxFor(g, week); if (!b || !XD.defproj || XD.defproj.none || XD.defproj.week !== week) return null; return ["a", "h"].map(k => Math.round(b[k].filter(p => p[0] === "S" && p.length > 8).reduce((s, p) => s + (p[8] === 2 ? p[6] || 0 : p[8] === 1 ? Math.max(p[6] || 0, p[7] || 0) : p[7] || 0), 0))); }
// seen on the field in the last three weeks of games
const playing = (p, W) => W <= 3 || (p.last || 0) >= W - 3;
function vIdp() {
  if (!need("defproj")) return wait("idp", "IDP Projections"); const X = XD.defproj, W = X.week, T = D.rosters.rosters;
  if (!W) return subnav("idp") + head("IDP Projections", "") + `<p class="empty">Projections come back with the next NFL season.</p>`;
  const L0 = X.players.filter(p => playing(p, W) && (UI.idG === "all" || p.g === UI.idG) && (UI.idW === "all" ? p.team != null || p.pc >= 30 : UI.idW === "fa" ? p.team == null && p.pc >= 30 : String(p.team) === String(UI.idW))).slice(0, 150).map((p, i) => ({...p, i: i + 1, opp: X.opp[p.nfl] || "Bye"}));
  const cols = [["#", "i", r => r.i], ["Player", r => r.n.toLowerCase(), r => `${r.id != null && VP[r.id] ? plink(r.n, r.id) : esc(r.n)} <span class="fb-mini">${r.g} · ${esc(r.nfl)}</span>`, 1], ["Proj", "p", r => `<b>${r.opp === "Bye" ? "—" : f1(r.p)}</b>`], ["Game", "opp", r => esc(r.opp)], ["Average", r => r.avg == null ? -1 : r.avg, r => f1(r.avg)], ["Snaps", "pc", r => r.pc + "%"], ["Team", r => r.team == null ? "~" : tname(CUR, r.team), r => r.team == null ? `<span class="fb-mini">Free agent</span>` : tag(towner(CUR, r.team)), 1]];
  const vs = Object.keys(X.vs || {}).map(Number).sort((a, b) => b - a), sc = vs.length ? fold("Ours against Fleaflicker's", `<div class="scroll"><table class="fb-t"><thead><tr><th>Week</th><th>Players</th><th>Scored</th><th>Ours said</th><th>Theirs said</th><th>Our miss</th><th>Their miss</th></tr></thead><tbody>${vs.map(w => { const v = X.vs[w]; return `<tr><td>${w}</td><td>${v.n}</td><td>${f1(v.act)}</td><td>${f1(v.sf)}</td><td>${f1(v.ff)}</td><td><b>${f1(v.sfMiss)}</b></td><td>${f1(v.ffMiss)}</td></tr>`; }).join("")}</tbody></table></div><p class="foot pad">Averages per defender on an S&amp;F roster. A miss is how far off the projection was, either way.</p>`) : "";
  return subnav("idp") + head("IDP Projections", `What each defender should score in NFL week ${W}, in S&amp;F points.`, `<div class="rc-p">${picker("idG", "Position", UI.idG, [["all", "All"], ["DL", "DL"], ["LB", "LB"], ["DB", "DB"]])}${picker("idW", "Who", UI.idW, [["all", "Everyone"], ["fa", "Free agents"], ...T.map(t => [t.team, t.name])])}</div>`) + `<div class="stack">${fold(`Week ${W}`, L0.length ? sortable("idp", cols, L0, [2, -1]) : `<p class="empty">Nobody fits.</p>`)}${sc}${fold("How it works", `<div class="pad"><p>Fleaflicker projects our defenders at less than half of what they usually score, so the hub works out its own.</p><p><b>Snaps</b> come first: how much he's played lately, with his most recent games counting most. Then <b>tackles</b> and <b>big plays</b> (sacks, interceptions, passes defended, forced fumbles) for every snap he plays. Players with a short record are pulled toward what's normal at their position.</p><p>We tested it on 24,354 games from 2021 to 2026, each one projected using only what came before it. It beat a player's season average and his last three games in every season. When it says 9 to 10 points, those players averaged 9.4.</p><p>The opponent, home field and betting lines were tested too. None of them made it more accurate, so they aren't in it.</p><p>One week is still one week. Defensive scoring swings a lot, and a typical miss is about three points. The projection assumes he plays, so check his injury status first. Anyone who hasn't played in three weeks is left off the list.</p></div>`)}</div>`;
}
const vPlayer1 = vPlayer;
vPlayer = function (slug) { const h = vPlayer1(slug), p = VS[slug]; if (!p || !["DL", "LB", "DB"].includes(p.grp) || !need("defproj")) return h; const d = dpFor(p.id, p.name, p.nfl), W = XD.defproj.week; return d && W && playing(d, W) && XD.defproj.opp[p.nfl] ? h.replace('<div class="mline">', `<div class="mline"><a class="pill gold" href="#idp">Week ${W}: ${f1(d.p)} projected</a>`) : h; };
VIEWS.idp = vIdp;
document.addEventListener("change", e => { const t = e.target; if (t.id === "idG") UI.idG = t.value; else if (t.id === "idW") UI.idW = t.value; else return; route(true); });
