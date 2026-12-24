/* S&F Football hub: Draft Pick Value Lab, pick pop-ups, Trade Compare, fold-up rosters and the off-season layout.
   Loaded after app.js and rank.js and shares their helpers. */
"use strict";
let LAB = null, LABS = {}, LABP = {};
fetch("data/draftlab.json?d=" + new Date().toISOString().slice(0, 10)).then(r => r.ok ? r.json() : null).then(d => {
  if (!d) return; LAB = d; d.slots.forEach(s => LABS[s.o] = s); d.picks.forEach(p => (LABP[p.o] = LABP[p.o] || []).push(p));
  if (typeof D !== "undefined" && D.league && ["lab", "compare", "draft-history", "picks", "yearbook"].includes(ROUTE)) route(true);
}).catch(() => {});
NAVG.find(g => g[0] === "draft")[2].splice(1, 0, ["lab", "Pick Value Lab"]);
PAGE_BLURB.lab = "What every S&F draft spot has really returned, and who was taken there";
PAGE_BLURB.compare = "Players and picks on each side, priced from S&F history, with past trades like it";
Object.assign(UI, {labMgr: "", labYahoo: 2009, rosOpen: null});
try { UI.rosOpen = new Set(JSON.parse(localStorage.getItem("sff-ros") || "[]")); } catch (e) { UI.rosOpen = new Set(); }

const widePop = () => { const p = document.querySelector("#fbDim .pop"); if (p) p.classList.add("wide"); };
const p2 = n => String(n).padStart(2, "0");
const spot = o => `${Math.ceil(o / 12)}.${p2((o - 1) % 12 + 1)}`;                       // overall pick in today's 12-team numbering
const labTrade = por => V ? Math.max(0, 100 * (por - V.model.pickFloor) / V.model.topDynasty) : null;   // the same scale Trade Compare uses
const slotBtn = (o, t) => `<button type="button" class="hpop" data-slot="${o}">${t || spot(o)}</button>`;
const roundBtn = (r, t) => `<button type="button" class="hpop" data-round="${r}">${t}</button>`;
const pickBtn = (k, t) => `<button type="button" class="hpop" data-pick="${k.season}|${k.round}|${k.from}">${t}</button>`;
const vpick = (s, r, f) => V && V.picks.find(k => k.season === +s && k.round === +r && String(k.from) === String(f));
const spanY = () => `${LAB.classes[0]} to ${LAB.classes[LAB.classes.length - 1]}`;
const HOWPOR = () => `<b>Return</b> is points over a replacement-level starter that the player gave S&amp;F lineups in his first three seasons, for any S&amp;F team, in today's scoring.`;
const usual = p => p.dev ? `<span class="fb-mini">still developing</span>` : `<span class="${p.v - p.x >= 0 ? "dh-up" : "dh-dn"}">${sgn(p.v - p.x, 0)}</span>`;

// ---------- pop-ups: one draft spot, one round, one future pick ----------
function slotBody(o) {
  const s = LABS[o], ps = (LABP[o] || []).slice().sort((a, b) => b.y - a.y); if (!ps.length) return `<p class="empty">No S&amp;F draft has reached this pick.</p>`;
  const gr = ps.filter(p => !p.dev).sort((a, b) => b.v - a.v);
  return (s ? `<dl class="stats"><div><dt>Usual return</dt><dd>${s.val.toFixed(0)}</dd></div><div><dt>Average here</dt><dd>${s.avg.toFixed(0)}</dd></div><div><dt>Middle pick</dt><dd>${s.med.toFixed(0)}</dd></div><div><dt>Became starters</dt><dd>${s.hit}%</dd></div><div><dt>Returned nothing</dt><dd>${s.bust}%</dd></div><div><dt>Trade value</dt><dd>${fv(labTrade(s.val))}</dd></div></dl>
    <p class="foot" style="margin:8px 0"><b>Best:</b> ${esc(gr[0].name)} (${gr[0].y}, +${gr[0].v.toFixed(0)}). <b>Worst:</b> ${esc(gr[gr.length - 1].name)} (${gr[gr.length - 1].y}, +${gr[gr.length - 1].v.toFixed(0)}). <b>Taken most:</b> ${s.pos.map(([g, n]) => `${g} ${n}`).join(", ")}.</p>` : "") +
    `<div class="scroll"><table class="fb-t"><thead><tr><th>Year</th><th>Pick</th><th class="l">Player</th><th>Pos</th><th class="l">Drafted by</th><th>Return</th><th>For that team</th><th>vs usual</th></tr></thead><tbody>${ps.map(p => `<tr><td>${p.y}</td><td>${p.r}.${p2(p.s || 0)}</td><td class="l"><b>${plink(p.name, p.id)}</b></td><td>${esc(p.pos)}</td><td class="l">${tlabel(p.y, p.team)}</td><td class="pct"><b>${p.v.toFixed(0)}</b></td><td>${p.t.toFixed(0)}</td><td>${usual(p)}</td></tr>`).join("")}</tbody></table></div>
    <p class="foot">${HOWPOR()} <b>Usual return</b> smooths this spot with the picks around it, because one spot has only ${s ? s.n : 0} graded drafts. ${LAB.classes[0]} to 2018 had 14 teams, so the same overall pick could carry a different round number.</p>`;
}
function slotPop(o) { popup(`<h3>Pick ${spot(o)} <span class="fb-mini">${ord(o)} overall</span></h3>${LAB ? slotBody(o) : `<p class="empty">Loading…</p>`}`); widePop(); }
function roundBody(r) {
  const R = LAB.rounds.find(x => x.r === r); if (!R) return `<p class="empty">Round ${r} has too few S&amp;F picks to grade.</p>`;
  const ps = LAB.picks.filter(p => p.r === r && !p.dev).sort((a, b) => b.v - a.v);
  const pos = Object.entries(R.pos).filter(([g, x]) => x.n >= 4).sort((a, b) => b[1].avg - a[1].avg);
  return `<dl class="stats"><div><dt>Average return</dt><dd>${R.avg.toFixed(0)}</dd></div><div><dt>Middle pick</dt><dd>${R.med.toFixed(0)}</dd></div><div><dt>Became starters</dt><dd>${R.hit}%</dd></div><div><dt>Returned nothing</dt><dd>${R.bust}%</dd></div><div><dt>Picks graded</dt><dd>${R.n}</dd></div></dl>
    <div class="scroll"><table class="fb-t"><thead><tr><th class="l">Position</th><th>Picks</th><th>Average</th><th>Became starters</th></tr></thead><tbody>${pos.map(([g, x]) => `<tr><td class="l"><b>${g}</b></td><td>${x.n}</td><td>${x.avg.toFixed(0)}</td><td>${x.hit}%</td></tr>`).join("")}</tbody></table></div>
    <h4 class="pl-h">Best round ${r} picks</h4><div class="scroll"><table class="fb-t"><tbody>${ps.slice(0, 8).map(p => `<tr><td>${p.y}</td><td>${p.r}.${p2(p.s || 0)}</td><td class="l"><b>${plink(p.name, p.id)}</b> <span class="fb-mini">${esc(p.pos)}</span></td><td class="l">${tlabel(p.y, p.team)}</td><td class="pct"><b>+${p.v.toFixed(0)}</b></td></tr>`).join("")}</tbody></table></div><p class="foot">${HOWPOR()} Classes ${spanY()}.</p>`;
}
function roundPop(r) { popup(`<h3>Round ${r} picks</h3>${LAB ? roundBody(r) : `<p class="empty">Loading…</p>`}`); widePop(); }
function pickPop(key) {
  const [s, r, f] = key.split("|"), k = vpick(s, r, f); if (!k) { roundPop(+r); return; }
  const o = k.slot ? (k.round - 1) * 12 + k.slot : null;
  popup(`<h3>${k.season} ${o ? "pick " + spot(o) : "round " + k.round}</h3><p>${tlabel(CUR, k.owner)} owns it${k.traded ? `, from ${tlabel(CUR, k.from)}` : ""}.</p>
    <dl class="stats"><div><dt>S&amp;F history price</dt><dd>${fv(k.value)}</dd></div><div><dt>Outside market price</dt><dd>${fv(k.marketSf)}</dd></div></dl>
    <p class="foot" style="margin:8px 0">${o ? "The spot uses today's standings and moves until the season ends." : `The spot is not set yet, so this is a middle-of-the-round price, marked down ${Math.round(100 * (1 - (V.model.pickYear[k.season] || 1)))}% for the wait.`}</p>${LAB ? (o ? slotBody(o) : roundBody(k.round)) : ""}`); widePop();
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-slot]"); if (a) { slotPop(+a.dataset.slot); return; }
  const b = e.target.closest("[data-round]"); if (b) { roundPop(+b.dataset.round); return; }
  const c = e.target.closest("[data-pick]"); if (c) { pickPop(c.dataset.pick); return; }
});

// ---------- the lab ----------
function curveSvg() {
  const ph = innerWidth < 700, W = ph ? 360 : 920, H = ph ? 230 : 300, l = 36, r = 10, t = 14, b = 30, N = 120, mx = Math.ceil(Math.max(...LAB.slots.map(s => s.avg)) / 50) * 50;
  const x = o => l + (o - 1) / (N - 1) * (W - l - r), y = v => t + (1 - v / mx) * (H - t - b);
  const grid = []; for (let v = 0; v <= mx; v += 50) grid.push(`<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
  const rd = []; for (let k = 0; k < 10; k++) rd.push(`${k ? `<line x1="${x(k * 12 + .5)}" x2="${x(k * 12 + .5)}" y1="${t}" y2="${H - b}" stroke="var(--line)" stroke-dasharray="3 4"/>` : ""}<text x="${x(k * 12 + 6.5)}" y="${H - 10}" text-anchor="middle">${ph ? k + 1 : "Rd " + (k + 1)}</text>`);
  const pts_ = LAB.slots.filter(s => s.o <= N);
  return `<div class="pad"><svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Average three-season return by draft pick, falling from about ${LAB.curve[0].toFixed(0)} at the first pick to about ${LAB.curve[N - 1].toFixed(0)} at the ${N}th">${grid.join("")}${rd.join("")}
    ${pts_.map(s => `<circle data-slot="${s.o}" cx="${x(s.o).toFixed(1)}" cy="${y(s.avg).toFixed(1)}" r="${ph ? 2.6 : 3.6}"><title>Pick ${spot(s.o)}: average ${s.avg.toFixed(0)}</title></circle>`).join("")}
    <path d="${pts_.map((s, i) => `${i ? "L" : "M"}${x(s.o).toFixed(1)} ${y(s.val).toFixed(1)}`).join("")}"/></svg></div>`;
}
function mgrDrafts() {
  const M = {}; LAB.picks.filter(p => !p.dev).forEach(p => { const o = towner(p.y, p.team); if (!o || !P[o]) return; (M[o] = M[o] || []).push(p); });
  return Object.entries(M).map(([id, ps]) => { const v = ps.reduce((n, p) => n + p.v, 0), x = ps.reduce((n, p) => n + p.x, 0), by = ps.slice().sort((a, b) => (b.v - b.x) - (a.v - a.x)); return {id, ps, n: ps.length, v, x, d: v - x, per: (v - x) / ps.length, hit: 100 * ps.filter(p => p.v >= LAB.hitLine).length / ps.length, r1: ps.filter(p => p.r === 1).length, best: by[0], worst: by[by.length - 1], by}; });
}
function vLab() {
  const H = head("Pick Value Lab", "What each spot in an S&F draft has really returned, who was taken there, and what that makes a pick worth in a trade.");
  if (!LAB) return subnav("lab") + H + `<p class="empty">Loading draft history…</p>`;
  const c = LAB.curve, avg = (a, b) => c.slice(a - 1, b).reduce((n, v) => n + v, 0) / (b - a + 1), tv = (a, b) => fv(labTrade(avg(a, b)));
  const tier = [["Early 1st", 1, 4], ["Middle 1st", 5, 8], ["Late 1st", 9, 12], ["Early 2nd", 13, 16], ["Late 2nd", 21, 24], ["3rd", 25, 36], ["4th", 37, 48], ["5th", 49, 60]];
  const tiers = `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Pick</th><th>Usual return</th><th>Trade value</th><th>Became starters</th></tr></thead><tbody>${tier.map(([n, a, b]) => { const ps = LAB.picks.filter(p => !p.dev && p.o >= a && p.o <= b); return `<tr><td class="l"><b>${n}</b> <span class="fb-mini">${spot(a)} to ${spot(b)}</span></td><td>${avg(a, b).toFixed(0)}</td><td class="pct"><b>${tv(a, b)}</b></td><td>${Math.round(100 * ps.filter(p => p.v >= LAB.hitLine).length / ps.length)}%</td></tr>`; }).join("")}</tbody></table></div>`;
  const cols = [["Pick", "o", r => slotBtn(r.o)], ["Usual return", "val", r => `<b>${r.val.toFixed(0)}</b>`], ["Trade value", "val", r => fv(labTrade(r.val))], ["Average", "avg", r => r.avg.toFixed(0)], ["Middle", "med", r => r.med.toFixed(0)], ["Starters", "hit", r => r.hit + "%"], ["Nothing", "bust", r => r.bust + "%"],
    ["Best pick ever", r => r.b.v, r => `${plink(r.b.name, r.b.id)} <span class="fb-mini">${r.b.y} · +${r.b.v.toFixed(0)}</span>`, 1], ["Worst", r => r.w.v, r => `${esc(r.w.name)} <span class="fb-mini">${r.w.y} · +${r.w.v.toFixed(0)}</span>`, 1], ["Taken most", r => r.pos[0][0], r => r.pos.map(([g, n]) => `${g} ${n}`).join(", "), 1]];
  const slots = LAB.slots.filter(s => s.o <= 120 && s.n >= 5).map(s => { const g = LABP[s.o].filter(p => !p.dev).sort((a, b) => b.v - a.v); return {...s, b: g[0], w: g[g.length - 1]}; });
  const G = ["QB", "RB", "WR", "TE", "DL", "LB", "DB", "K"];
  const rp = `<div class="scroll"><table class="fb-t"><thead><tr><th>Round</th><th>All</th><th>Starters</th>${G.map(g => `<th>${g}</th>`).join("")}</tr></thead><tbody>${LAB.rounds.map(r => { const top = Math.max(...G.map(g => r.pos[g] && r.pos[g].n >= 4 ? r.pos[g].avg : -1)); return `<tr><td>${roundBtn(r.r, "Round " + r.r)}</td><td class="pct"><b>${r.avg.toFixed(0)}</b></td><td>${r.hit}%</td>${G.map(g => { const x = r.pos[g]; return `<td${x && x.n >= 4 && x.avg === top ? ' class="lab-top"' : ""}>${x ? `${x.n >= 4 ? x.avg.toFixed(0) : "·"}<span class="fb-mini"> (${x.n})</span>` : "—"}</td>`; }).join("")}</tr>`; }).join("")}</tbody></table></div><p class="foot pad">Average return, with the number of picks in brackets. The best position in each round is shaded. A dot means fewer than four picks, too few to average.</p>`;
  const M = mgrDrafts(), mc = [["Manager", r => P[r.id].name.toLowerCase(), r => olabel(r.id), 1], ["Picks", "n", r => r.n], ["1st-rounders", "r1", r => r.r1], ["Total return", "v", r => r.v.toFixed(0)], ["Usual for those spots", "x", r => r.x.toFixed(0)], ["Above usual", "d", r => `<b class="${r.d >= 0 ? "dh-up" : "dh-dn"}">${sgn(r.d, 0)}</b>`], ["Per pick", "per", r => sgn(r.per)], ["Starters", "hit", r => Math.round(r.hit) + "%"], ["Best value", r => r.best.v - r.best.x, r => `${esc(r.best.name)} <span class="fb-mini">${r.best.y} · ${r.best.r}.${p2(r.best.s)}</span>`, 1], ["Biggest miss", r => r.worst.v - r.worst.x, r => `${esc(r.worst.name)} <span class="fb-mini">${r.worst.y} · ${r.worst.r}.${p2(r.worst.s)}</span>`, 1]];
  const ms = M.slice().sort((a, b) => b.d - a.d); if (!ms.some(m => m.id === UI.labMgr)) UI.labMgr = ms[0].id;
  const m = ms.find(m => m.id === UI.labMgr), row = p => `<tr><td>${p.y}</td><td>${p.r}.${p2(p.s)}</td><td class="l"><b>${plink(p.name, p.id)}</b> <span class="fb-mini">${esc(p.pos)}</span></td><td>${p.v.toFixed(0)}</td><td>${usual(p)}</td></tr>`;
  const th = `<thead><tr><th>Year</th><th>Pick</th><th class="l">Player</th><th>Return</th><th>vs usual</th></tr></thead>`;
  const rr = [...new Set(m.ps.map(p => p.r))].sort((a, b) => a - b).filter(r => r <= 11).map(r => { const q = m.ps.filter(p => p.r === r), v = q.reduce((n, p) => n + p.v, 0), x = q.reduce((n, p) => n + p.x, 0); return `<tr><td>${r}</td><td>${q.length}</td><td>${(v / q.length).toFixed(0)}</td><td class="${v >= x ? "dh-up" : "dh-dn"}">${sgn((v - x) / q.length, 0)}</td><td>${Math.round(100 * q.filter(p => p.v >= LAB.hitLine).length / q.length)}%</td></tr>`; }).join("");
  const one = `<div class="fb-pick">${picker("labMgr", "Manager", UI.labMgr, ms.map(x => [x.id, P[x.id].name]))}</div><div class="grid2"><div><h3 class="pl-h pad">Best value picks</h3><div class="scroll"><table class="fb-t">${th}<tbody>${m.by.slice(0, 6).map(row).join("")}</tbody></table></div></div><div><h3 class="pl-h pad">Biggest misses</h3><div class="scroll"><table class="fb-t">${th}<tbody>${m.by.slice(-6).reverse().map(row).join("")}</tbody></table></div></div></div><h3 class="pl-h pad">Round by round</h3><div class="scroll"><table class="fb-t"><thead><tr><th>Round</th><th>Picks</th><th>Average</th><th>vs usual, per pick</th><th>Starters</th></tr></thead><tbody>${rr}</tbody></table></div>`;
  const dv = LAB.picks.filter(p => p.dev && p.v > 0).sort((a, b) => b.v - a.v).slice(0, 15);
  const dev = `<div class="scroll"><table class="fb-t"><thead><tr><th>Draft</th><th>Pick</th><th class="l">Player</th><th class="l">Drafted by</th><th>Return so far</th></tr></thead><tbody>${dv.map(p => `<tr><td>${p.y}</td><td>${slotBtn(p.o, p.r + "." + p2(p.s))}</td><td class="l"><b>${plink(p.name, p.id)}</b> <span class="fb-mini">${esc(p.pos)}</span></td><td class="l">${tlabel(p.y, p.team)}</td><td class="pct"><b>${p.v.toFixed(0)}</b></td></tr>`).join("")}</tbody></table></div><p class="foot pad">These classes have not had three full seasons, so they are not in any average on this page.</p>`;
  const yh = []; Object.keys(D.drafts).filter(y => seasonA(y).platform === "Yahoo").forEach(y => D.drafts[y].forEach(p => { if (p.rk && p.r >= 8 && p.p.pos !== "K") yh.push({y: +y, ...p}); }));
  yh.sort((a, b) => a.rk - b.rk || b.pts - a.pts);
  const yT = `<div class="scroll"><table class="fb-t"><thead><tr><th>Draft</th><th>Pick</th><th class="l">Player</th><th class="l">Drafted by</th><th>That season</th><th>Finish</th></tr></thead><tbody>${yh.slice(0, 15).map(p => `<tr><td><button type="button" class="hpop" data-godraft="${p.y}">${p.y}</button></td><td>${p.r}.${p2(p.s)}</td><td class="l"><b>${esc(p.p.name)}</b> <span class="fb-mini">${p.p.pos}</span></td><td class="l">${tlabel(p.y, p.team)}</td><td>${p.pts.toFixed(0)} pts</td><td class="pct"><b>${p.p.pos}${p.rk}</b></td></tr>`).join("")}</tbody></table></div><p class="foot pad">Picks from round 8 on that finished highest at their position, in today's S&amp;F scoring. The Yahoo drafts started from scratch, so they are kept out of the pick values. Tap a year for the whole draft.</p>`;
  return subnav("lab") + H + FOLDALL + `<div class="stack">
    ${fold("What a pick is worth", curveSvg() + `<p class="foot pad">The line is the usual three-season return at each pick. Each dot is that exact spot's own average; tap one to see everyone taken there. Classes ${spanY()}: ${LAB.picks.filter(p => !p.dev).length.toLocaleString("en-US")} picks.</p>` + tiers + `<p class="foot pad">${HOWPOR()} <b>Trade value</b> is on the same 0 to 100 scale as player values, after taking out what a free-agent pickup returns. <b>Starters</b> means a return of ${LAB.hitLine} or more. Next year's picks are at full price; later years are marked down in Trade Compare.</p>`)}
    ${fold("Every pick slot", sortable("labslots", cols, slots, [0, 1]), "tap a pick for everyone taken there")}
    ${fold("By round and position", rp)}
    ${fold("Manager draft records", sortable("labmgr", mc, M, [5, -1]) + `<p class="foot pad"><b>Above usual</b> compares what a manager's picks returned with what those same spots usually return, so drafting early is not an advantage.</p>`)}
    ${fold("One manager's drafts", one)}
    ${fold(`Still developing: ${Math.min(...LAB.picks.filter(p => p.dev).map(p => p.y))} to ${Math.max(...LAB.picks.filter(p => p.dev).map(p => p.y))}`, dev)}
    ${fold("The Yahoo drafts: best late-round finds", yT, "2009 to 2014")}</div>`;
}
VIEWS.lab = vLab;
document.addEventListener("click", e => { const g = e.target.closest("[data-godraft]"); if (g) { UI.draft = +g.dataset.godraft; go("draft-history"); } });

// ---------- Draft History, with what each pick returned ----------
VIEWS["draft-history"] = function () {
  const ys = Object.keys(D.drafts).map(Number).sort((a, b) => b - a), y = UI.draft && D.drafts[UI.draft] ? +UI.draft : ys[0], yahoo = seasonA(y).platform === "Yahoo";
  const made = D.drafts[y].filter(p => p.o != null && p.p), L_ = {}; if (LAB) LAB.picks.filter(p => p.y === y).forEach(p => L_[p.o] = p);
  const dev = LAB && !LAB.classes.includes(y);
  const rows = made.map(p => { const x = L_[p.o]; return `<tr><td>${!yahoo && LAB ? slotBtn(p.o, p.r + "." + p2(p.s)) : p.r + "." + p2(p.s)}</td><td>${p.o}</td><td class="l"><b>${yahoo ? esc(p.p.name) : plink(p.p.name, p.p.id)}</b></td><td>${esc(p.p.pos || "")}</td><td>${esc(p.p.nfl || "")}</td><td class="l">${tlabel(y, p.team)}</td>${yahoo ? `<td>${p.pts != null ? p.pts.toFixed(0) : "—"}</td><td>${p.rk ? p.p.pos + p.rk : "—"}</td>` : LAB ? `<td class="pct">${x ? x.v.toFixed(0) : "—"}</td>${dev ? "" : `<td>${x ? usual(x) : "—"}</td>`}` : ""}</tr>`; }).join("");
  return subnav("draft-history") + head("Draft History", `Every draft since 2009, every pick.`, picker("draftYear", "Draft", y, ys)) +
    `<section class="panel"><h2 class="panel-h">${y} draft <span class="hint">${made.length} picks${yahoo ? " · Yahoo" : ""}</span></h2><div class="scroll"><table class="fb-t"><thead><tr><th>Pick</th><th>Overall</th><th class="l">Player</th><th>Pos</th><th>NFL</th><th class="l">Team</th>${yahoo ? "<th>Points that season</th><th>Finish</th>" : LAB ? `<th>${dev ? "Return so far" : "Three-season return"}</th>${dev ? "" : "<th>vs usual</th>"}` : ""}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="foot pad">${yahoo ? "Points and position finish are for that season, in today's S&amp;F scoring. A dash means he had no NFL stats that year, or shares his name with another player." : `${LAB ? HOWPOR() : ""} Tap a pick to see everyone ever taken there. More in the <a class="mlink" href="#lab">Pick Value Lab</a>.`}</p></section>`;
};

// ---------- Trade Compare ----------
const shape = it => it.map(x => x.pick ? "R" + Math.min(x.round, 6) : x.grp).sort();
function likeness(a, b) { const c = b.slice(); let m = 0; a.forEach(k => { const i = c.indexOf(k); if (i >= 0) { m++; c.splice(i, 1); } }); return a.length + b.length ? 2 * m / (a.length + b.length) : 0; }
const GRPOF = p => ({EDR: "DL", IL: "DL", "EDR/IL": "DL", CB: "DB", S: "DB", "WR/CB": "DB"})[p] || p;
function similarTrades(A, B) {   // A, B: shapes of what each side gives
  if (!IMP || !A.length || !B.length) return [];
  return (IMP.trades || []).filter(t => t.settled).map(t => { const s = t.sides.map(z => [...z.players.map(p => GRPOF(p.pos)), ...z.picks.map(k => "R" + Math.min(k.round, 6))].sort()); const x = Math.min(likeness(A, s[0]), likeness(B, s[1])), y = Math.min(likeness(A, s[1]), likeness(B, s[0])); return {t, m: Math.max(x, y)}; }).filter(z => z.m >= .5).sort((a, b) => b.m - a.m || (a.t.date < b.t.date ? 1 : -1)).slice(0, 6);
}
VIEWS.compare = function () {
  if (!V) return `<p class="empty">Values are not loaded.</p>`;
  const teams = seasonA(CUR).teams.slice().sort((a, b) => a.name.localeCompare(b.name)), me = window.MYTEAM && MYTEAM(), mine = me ? {team: me} : Object.values(P).find(p => p.id === "720259"), ok = v => v && teams.some(t => String(t.team) === String(v));
  const a = ok(UI.cmpA) ? +UI.cmpA : (mine && mine.team) || teams[0].team, b = ok(UI.cmpB) && String(UI.cmpB) !== String(a) ? +UI.cmpB : teams.find(t => t.team !== a).team;
  const assets = t => [...V.players.filter(p => p.team === t).sort((x, y) => y.value - x.value).map(p => ({k: "p|" + p.name + "|" + p.pos, label: p.name, sub: `${p.pos}${p.nfl ? " · " + p.nfl : ""}${p.age ? " · " + p.age.toFixed(0) : ""}`, v: p.value, now: p.red, grp: p.grp, p})),
    ...V.picks.filter(k => k.owner === t && k.round <= 8).sort((x, y) => x.season - y.season || x.round - y.round).map(k => { const o = k.slot ? (k.round - 1) * 12 + k.slot : null; return {k: `k|${k.season}|${k.round}|${k.from}`, label: `${k.season} ${o ? "pick " + spot(o) : "round " + k.round}`, sub: k.traded ? "from " + k.fromName : "own pick", v: k.value, now: 0, mk: k.marketSf, pick: k, round: k.round, o}; })];
  const side = (t, key) => { const as = assets(t), sel = UI.cmpSel[key + t] || (UI.cmpSel[key + t] = {}), ch = as.filter(x => sel[x.k]), sum = (l, f) => l.reduce((n, x) => n + (f(x) || 0), 0), pl = ch.filter(x => !x.pick), pk = ch.filter(x => x.pick);
    const S = {t, ch, pl, pk, tot: sum(ch, x => x.v), plV: sum(pl, x => x.v), pkV: sum(pk, x => x.v), pkM: sum(pk, x => x.mk), now: sum(pl, x => x.now)};
    S.html = `<div><h3 class="pad" style="margin:12px 0 6px">${tlabel(CUR, t)} gives <span class="fb-mini">${ch.length} picked · ${fv(S.tot)}</span></h3><div class="fb-cmp">${as.map(x => `<label${x.pick ? ' class="pk"' : ""}><input type="checkbox" data-cmp="${key + t}" value="${esc(x.k)}"${sel[x.k] ? " checked" : ""}><span><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></span><i>${fv(x.v)}</i></label>`).join("")}</div></div>`; return S; };
  const A1 = side(a, "a"), B1 = side(b, "b"), any = A1.ch.length || B1.ch.length;
  let verdict = `<p class="empty">Tick the players and picks each team gives up.</p>`, more = "";
  if (any) {
    const big = Math.max(A1.tot, B1.tot), diff = Math.abs(A1.tot - B1.tot), pc = big ? diff / big : 0, win = A1.tot === B1.tot ? null : (A1.tot > B1.tot ? b : a);
    const word = pc <= .05 ? "An even trade." : pc <= .15 ? "A slight edge." : pc <= .30 ? "A clear win." : "A lopsided trade.", best = [...A1.ch, ...B1.ch].sort((x, y) => y.v - x.v)[0];
    const ros = t => V.players.filter(p => p.team === t), aft = (t, out, inn) => tfLineup(ros(t).filter(p => !out.some(x => x.p === p)).concat(inn.map(x => x.p))) - tfLineup(ros(t));
    const la = aft(a, A1.pl, B1.pl), lb = aft(b, B1.pl, A1.pl), L_ = v => `<span class="${v > .05 ? "dh-up" : v < -.05 ? "dh-dn" : ""}">${sgn(v)}</span>`;
    verdict = `<p class="pad" style="margin:10px 0;font-size:16px"><b>${word}</b> ${win && pc > .05 ? `${tlabel(CUR, win)} comes out ahead by ${fv(diff)} (${(100 * pc).toFixed(0)}%).` : ""} ${best ? `The best piece in the deal is <b>${esc(best.label)}</b> (${fv(best.v)}).` : ""}</p>
      <div class="scroll"><table class="fb-t cmp-t"><thead><tr><th class="l"></th><th>${tag(towner(CUR, a))} gives</th><th>${tag(towner(CUR, b))} gives</th></tr></thead><tbody>
      <tr><td class="l"><b>Total dynasty value</b></td><td class="pct"><b>${fv(A1.tot)}</b></td><td class="pct"><b>${fv(B1.tot)}</b></td></tr>
      <tr><td class="l">Players, dynasty value</td><td>${fv(A1.plV)}</td><td>${fv(B1.plV)}</td></tr><tr><td class="l">Players, win-now value</td><td>${fv(A1.now)}</td><td>${fv(B1.now)}</td></tr>
      <tr><td class="l">Picks, S&amp;F history price</td><td>${fv(A1.pkV)}</td><td>${fv(B1.pkV)}</td></tr><tr><td class="l">Picks, outside market price</td><td>${fv(A1.pkM)}</td><td>${fv(B1.pkM)}</td></tr>
      <tr><td class="l">Starting lineup after the trade</td><td>${L_(la)}</td><td>${L_(lb)}</td></tr></tbody></table></div><p class="foot pad">The total uses the S&amp;F history price for picks. The outside market price is what Roster Audit's dynasty market pays for the same pick. <b>Starting lineup</b> is the change in each team's best lineup this season, in win-now value.</p>`;
    const pks = [...A1.pk.map(x => [a, x]), ...B1.pk.map(x => [b, x])];
    if (pks.length && LAB) more += `<section class="panel"><h2 class="panel-h">Who has been taken there</h2><div class="scroll"><table class="fb-t"><thead><tr><th class="l">Pick</th><th>Usual return</th><th>Starters</th><th class="l">Taken there before</th></tr></thead><tbody>${pks.map(([t, x]) => { const R = LAB.rounds.find(r => r.r === x.round), s = x.o && LABS[x.o]; const hist = x.o ? (LABP[x.o] || []).slice().sort((p, q) => q.y - p.y) : LAB.picks.filter(p => p.r === x.round && !p.dev).sort((p, q) => q.v - p.v).slice(0, 5); return `<tr><td class="l">${pickBtn(x.pick, esc(x.label))}<br>${tag(towner(CUR, t))}</td><td>${s ? s.val.toFixed(0) : R ? R.avg.toFixed(0) : "—"}</td><td>${s ? s.hit + "%" : R ? R.hit + "%" : "—"}</td><td class="l lab-wrap">${x.o ? "" : "Best of the round: "}${hist.map(p => `${esc(p.name)} <span class="fb-mini">${p.y}, ${p.dev ? "so far " : ""}+${p.v.toFixed(0)}</span>`).join(" · ")}</td></tr>`; }).join("")}</tbody></table></div><p class="foot pad">${HOWPOR()}</p></section>`;
    const sim = similarTrades(shape(A1.ch), shape(B1.ch));
    if (sim.length) more += `<section class="panel"><h2 class="panel-h">Past S&amp;F trades like this one <span class="hint">same mix of positions and pick rounds</span></h2>${sim.map(({t}) => `<div class="fb-tr"><h3>${new Date(t.date + "T12:00:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"})} · ${t.edge < 25 ? "a push" : `${tag(towner(t.season, t.winner))} won by ${t.edge.toFixed(0)}`}</h3><div class="sides">${t.sides.map(s => `<div>${tag(towner(t.season, s.team))} <span class="fb-mini">got ${sgn(s.por, 0)}</span><ul>${s.players.map(p => `<li>${plink(p.name, p.id)} <span class="fb-mini">${esc(p.pos)} · ${sgn(p.por, 0)}</span></li>`).join("")}${s.picks.map(k => `<li>${roundBtn(k.round, `${k.season} round ${k.round} pick`)}</li>`).join("")}</ul></div>`).join("")}</div></div>`).join("")}<p class="foot pad">Scores are points over replacement each side's new pieces gave its lineups after the trade. Only trades at least two seasons old are listed.</p></section>`;
    else if (A1.ch.length && B1.ch.length && IMP) more += `<section class="panel"><p class="empty">No past S&amp;F trade has a similar mix of positions and pick rounds.</p></section>`;
  }
  const opt = teams.map(t => [t.team, t.name]);
  return subnav("compare") + head("Trade Compare", "Tick what each team gives up. Players are priced by S&F value, picks by what S&F drafts have returned.") + `<div class="stack">
    <section class="panel"><h2 class="panel-h">The trade <button type="button" class="yr-b" id="cmpClear" style="margin-left:auto">Clear</button></h2><div class="fb-pick">${picker("cmpA", "Team", a, opt)}${picker("cmpB", "Trading with", b, opt.filter(o => o[0] !== a))}</div>${verdict}${window.cmpOffer ? cmpOffer(A1, B1) : ""}</section>
    <section class="panel"><div class="grid2">${A1.html}${B1.html}</div><p class="foot pad">Within 5% is even, within 15% a slight edge, within 30% a clear win. One star is usually worth more than two lesser players with the same total. Picks cover rounds 1 to 8. ${CREDIT()}</p></section>${more}</div>`;
};

// ---------- League Rosters: fold-up teams ----------
const rosSave = () => { try { localStorage.setItem("sff-ros", JSON.stringify([...UI.rosOpen])); } catch (e) {} };
VIEWS.rosters = function () {
  const s = seasonA(CUR), me = window.MYTEAM && MYTEAM(), ts = s.teams.slice(); if (me) ts.sort((a, b) => (b.team === me) - (a.team === me));
  const mk = t => { const r = D.rosters.rosters.find(r => r.team === t.team), tv = V && V.teams.find(x => x.team === t.team), op = UI.rosOpen.has(String(t.team));
    return `<section class="panel ros-t${op ? " open" : ""}" id="ros-${t.team}"><div class="ros-h"><button type="button" class="ros-b" data-ros="${t.team}" aria-expanded="${op}"><span class="ros-n">${tag(towner(CUR, t.team)).replace(/^<a /, "<span ").replace(/<\/a>$/, "</span>").replace(/ href="[^"]*"/, "")} <b>${esc(t.name)}</b></span><span class="ros-s">${rec(t.w, t.l, t.t)} · ${ord(t.place)}${tv ? ` · dynasty ${ord(tv.rank)}` : ""}</span><i class="ros-c" aria-hidden="true"></i></button></div>${op ? `<div class="ros-body">${r ? `<div class="grid2 pad"><div><table>${rosterRows(r, 0)}</table></div><div><table>${rosterRows(r, 1)}</table></div></div>` : `<p class="empty">No roster on file.</p>`}<p class="foot pad"><a class="mlink" href="#team-${person(towner(CUR, t.team)).slug}">Full team page →</a></p></div>` : ""}</section>`; };
  return subnav("rosters") + head("League Rosters", `All ${s.teams.length} teams. Tap a team to open or close it.`) +
    `<div class="ros-jump" role="group" aria-label="Jump to a team">${ts.map(t => { const p = person(towner(CUR, t.team)); return `<button type="button" data-rosgo="${t.team}" style="--team:${p.color}">${esc(p.key || p.name)}</button>`; }).join("")}</div>
    <p class="fold-all"><button type="button" data-rosall="0">Close all</button><button type="button" data-rosall="1">Open all</button></p><div class="ros-list">${ts.map(mk).join("")}</div>`;
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ros]"); if (b) { const k = b.dataset.ros; UI.rosOpen.has(k) ? UI.rosOpen.delete(k) : UI.rosOpen.add(k); rosSave(); const v = $("view"), y = v.scrollTop; route(true); v.scrollTop = y; return; }
  const all = e.target.closest("[data-rosall]"); if (all) { UI.rosOpen = new Set(all.dataset.rosall === "1" ? seasonA(CUR).teams.map(t => String(t.team)) : []); rosSave(); route(true); return; }
  const g = e.target.closest("[data-rosgo]"); if (g) { UI.rosOpen.add(g.dataset.rosgo); rosSave(); route(true); const s = $("ros-" + g.dataset.rosgo); if (s) s.scrollIntoView({block: "start"}); }
});
document.addEventListener("change", e => { if (e.target.id === "labMgr") { UI.labMgr = e.target.value; route(true); } });

// ---------- off-season layout: from the S&F championship until the next season's first game is played ----------
window.offSeason = () => { try { if (/[?&]season=off/.test(location.search)) return true; const s = seasonA(CUR); return !!s.complete || !s.regWeeks.length; } catch (e) { return false; } };
const BT_ICON = {scores: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M6.500 10v4M16.500 10h2v2h-2v2h2"/>', rookies: '<path d="M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6-5.400-3-5.400 3 1.200-6L3.300 9.300l6.100-.700z"/>'};
window.afterRoute = function (h, g) {
  const b = document.querySelector("#btab a:nth-of-type(2)"); if (!b) return; const off = offSeason(), k = off ? "rookies" : "scores";
  if (b.dataset.kind !== k) { b.dataset.kind = k; b.href = "#" + k; b.dataset.bt = off ? "draft" : "season"; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BT_ICON[k]}</svg>${off ? "Rookies" : "Scores"}`; }
  document.querySelectorAll("#btab [data-bt]").forEach(a => a.classList.toggle("on", a.dataset.bt === g || (a.dataset.bt === "more" && !["home", "teams", "players", off ? "draft" : "season"].includes(g))));
  if (window.teamAfterRoute) teamAfterRoute(h, g);
};
