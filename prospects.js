/* S&F Football hub: College Prospect Board and Mock Draft Room.
   Loaded after the other pages and shares their helpers. */
"use strict";
let PR = null, PRI = {}, MOCK = null;
fetch("data/prospects.json?d=" + new Date().toISOString().slice(0, 10)).then(r => r.ok ? r.json() : null).then(d => {
  if (!d) return; PR = d; ["o", "d"].forEach(s => d.players.filter(p => p.side === s).forEach((p, i) => { p.rk = i + 1; })); d.players.forEach((p, i) => { p.id = i; PRI[i] = p; });
  if (typeof D !== "undefined" && D.league && ["prospects", "mock"].includes(ROUTE)) route(true);
}).catch(() => {});
NAVG.find(g => g[0] === "draft")[2].splice(2, 0, ["prospects", "College Prospects"], ["mock", "Mock Draft Room"]);
Object.assign(PAGE_BLURB, {prospects: "The top 25 on offense and defense in the next draft class, graded for S&F", mock: "Run the next S&F rookie draft in its real pick order"});
Object.assign(UI, {prSide: "o"});
const PLUR = {RB: "Running backs", WR: "Wide receivers", QB: "Quarterbacks", TE: "Tight ends", LB: "Linebackers", DL: "Defensive linemen", DB: "Defensive backs"};
const prDate = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", {month: "long", day: "numeric"});
const prRound = a => a <= 32 ? 1 : a <= 64 ? 2 : a <= 100 ? 3 : a <= 140 ? 4 : 5;
const prBtn = p => `<button type="button" class="hpop" data-pros="${p.id}">${esc(p.name)}</button>`;
const gradeBar = p => `<span class="pr-g" style="--g:${p.grade}"><b>${p.grade}</b></span>`;
const HOWPR = () => `<p class="foot pad"><b>How the grade works.</b> Half is the player's average spot on ${PR.boards.length} published draft boards. Half is what an NFL pick at that spot, at his position, has returned in S&amp;F scoring over its first three seasons. That is why running backs and linebackers grade higher here than on an NFL board, and quarterbacks grade lower in a one-quarterback league. The best player on each side is set to 99. Boards read ${prDate(PR.asOf)}: ${PR.boards.map(b => `<a class="mlink" href="${b.url}" target="_blank" rel="noopener">${esc(b.name)}</a>`).join(", ")}.</p>`;

function vProspects() {
  const top = subnav("prospects") + head("College Prospects", PR ? `The top 25 on each side of the ball for the ${PR.cls} S&amp;F rookie draft.` : "Loading…"); if (!PR) return top;
  const list = PR.players.filter(p => p.side === UI.prSide), t25 = list.slice(0, 25), rest = list.slice(25), s = PR.players.filter(p => p.side === UI.prSide)[0];
  const sw = `<div class="pr-sw" role="group" aria-label="Side of the ball"><button type="button" data-prs="o"${UI.prSide === "o" ? ' aria-pressed="true"' : ""}>Offense</button><button type="button" data-prs="d"${UI.prSide === "d" ? ' aria-pressed="true"' : ""}>Defense</button></div>`;
  const row = p => `<tr><td>${p.rk}</td><td class="l">${prBtn(p)} <span class="fb-mini">${esc(p.pos)} · ${esc(p.school)}</span></td><td>${gradeBar(p)}</td><td>${f1(p.avg)}</td><td>${f1(labTrade(p.ret))}</td></tr>`;
  const tb = l => `<div class="scroll"><table class="fb-t pr-t"><thead><tr><th>#</th><th class="l">Prospect</th><th>Grade</th><th>Board avg</th><th>S&amp;F value</th></tr></thead><tbody>${l.map(row).join("")}</tbody></table></div>`;
  const spot = `<section class="panel gd pr-spot"><div class="gd-k">Prospect spotlight</div><h2>${esc(s.name)}</h2><p>${esc(s.pos)} · ${esc(s.school)} · ${esc(s.ht)}, ${s.wt} lb${s.cls ? ` · ${esc(s.cls)}` : ""}</p><p>${spotText(s)}</p><button type="button" class="t-btn" data-pros="${s.id}">Full card</button></section>`;
  return top + sw + spot + `<div class="stack">${fold(`Top 25 ${UI.prSide === "o" ? "offense" : "defense"}`, tb(t25) + `<p class="foot pad"><b>Board avg</b> is his average spot across the boards, all positions counted. <b>S&amp;F value</b> is on the same scale as the S&amp;F Rankings, so it can be compared with veterans and picks. Tap a name for his card.</p>`)}${rest.length ? fold("Next in line", tb(rest)) : ""}</div>` + HOWPR() + `<p class="foot pad">Underclassmen can still return to school. The deadline to declare for the draft is in January, and anyone who stays comes off this board.</p>`;
}
function spotText(p) {
  const on = p.ranks.map((r, i) => r ? {r, b: PR.boards[i].name.replace(/ \(.*/, "")} : null).filter(Boolean).sort((a, b) => a.r - b.r), h = V && V.model.draftHit && V.model.draftHit[p.grp], r = prRound(p.avg);
  const lo = on[on.length - 1]; return `${lo.r === on[0].r ? `Ranked <b>#${lo.r}</b> on all ${on.length} boards` : `Ranked as high as <b>#${on[0].r}</b> (${esc(on[0].b)}) and as low as <b>#${lo.r}</b> (${esc(lo.b)})`}. That averages out to a round ${r} NFL pick${h && h[r] != null ? `. ${PLUR[p.grp]} taken in that round have become S&amp;F hits <b>${Math.round(h[r])}%</b> of the time` : ""}.`;
}
function prosPop(id) {
  const p = PRI[id]; if (!p) return; const past = LAB ? LAB.picks.filter(x => x.grp === p.grp && x.r <= 2 && !x.dev).sort((a, b) => b.v - a.v) : [], hit = past.filter(x => x.v >= LAB.hitLine).length;
  popup(`<h3>${esc(p.name)}</h3><p class="fb-mini" style="margin:0 0 10px">${esc(p.pos)} · ${esc(p.school)} · ${esc(p.ht)}, ${p.wt} lb${p.cls ? ` · ${esc(p.cls)}` : ""}</p>
    <dl class="facts"><div><dt>S&amp;F grade</dt><dd>${p.grade}</dd><small>#${p.rk} on ${p.side === "o" ? "offense" : "defense"}</small></div><div><dt>S&amp;F value</dt><dd>${f1(labTrade(p.ret))}</dd><small>Rankings scale</small></div><div><dt>Projected</dt><dd>Round ${prRound(p.avg)}</dd><small>NFL draft</small></div></dl>
    <p>${spotText(p)}</p><h4>What makes the grade</h4><div class="od"><div><span>Prospect caliber</span><div class="sd-bar"><i style="--w:${p.cal}%"></i></div><b>${p.cal}</b></div><div><span>S&amp;F payoff</span><div class="sd-bar"><i style="--w:${p.fit}%"></i></div><b>${p.fit}</b></div></div>
    ${typeof need === "function" && need("combine") && XD.combine.prospects[p.name] ? `<h4>Combine numbers</h4>${combHtml(XD.combine.prospects[p.name])}` : ""}<h4>Where the boards have him</h4><table class="fb-t pr-b"><tbody>${PR.boards.map((b, i) => `<tr><td class="l">${esc(b.name)} <span class="fb-mini">${prDate(b.date)}</span></td><td><b>${p.ranks[i] ? "#" + p.ranks[i] : `<span class="fb-mini">not in top ${b.n}</span>`}</b></td></tr>`).join("")}</tbody></table>
    ${past.length ? `<h4>S&amp;F history with ${esc(PLUR[p.grp].toLowerCase())}</h4><p>S&amp;F teams have used ${past.length} picks in rounds 1 and 2 on this position since ${LAB.classes[0]}, not counting classes still developing. <b>${hit}</b> of them hit${past[0] ? `, led by ${plink(past[0].name, past[0].id)} (${past[0].y})` : ""}.</p>` : ""}`); widePop();
}

// ---------- Mock Draft Room ----------
/* Each team takes the prospect with the most S&F value, nudged up to 20% by where its roster is thin. Any pick can be changed; later picks redo themselves. */
const MKEY = "sff-mock"; let MOV = {}; try { MOV = JSON.parse(localStorage.getItem(MKEY) || "{}"); } catch (e) {}
function needOf(team, grp) { const T = V.teams.slice().sort((a, b) => (b.byPos[grp] || 0) - (a.byPos[grp] || 0)), i = T.findIndex(t => t.team === team); return i < 0 ? .5 : i / (T.length - 1); }
function runMock() {
  const order = V.picks.filter(p => p.season === PR.cls && p.round <= 3).sort((a, b) => a.round - b.round || a.slot - b.slot), left = new Set(PR.players.map(p => p.id)), got = {}, reserved = new Set(), out = [];
  order.forEach((k, i) => { const m = MOV[i]; if (m != null && PRI[m] && PRI[m].name) reserved.add(+m); });
  order.forEach((k, i) => {
    const mine = got[k.owner] || (got[k.owner] = []); let p = null;
    if (MOV[i] != null && left.has(+MOV[i])) p = PRI[MOV[i]];
    else [...left].forEach(id => { const x = PRI[id]; if (reserved.has(id)) return; const n = needOf(k.owner, x.grp), same = mine.filter(g => g === x.grp).length; x._s = x.ret * (x.grp === "QB" ? .6 : 1) * (1 + .2 * n) * Math.pow(.8, same); if (!p || x._s > p._s) p = x; });
    if (!p) return; left.delete(p.id); mine.push(p.grp); out.push({i, k, p, set: MOV[i] != null && +MOV[i] === p.id, need: needOf(k.owner, p.grp)});
  });
  return {out, left: [...left].map(i => PRI[i]).sort((a, b) => b.ret - a.ret)};
}
function vMock() {
  const top = subnav("mock"); if (!PR || !V) return top + head("Mock Draft Room", "Loading…");
  MOCK = runMock(); const {out, left} = MOCK, own = Object.keys(MOV).length, by = {}; out.forEach(o => (by[o.k.owner] = by[o.k.owner] || []).push(o));
  const row = o => `<tr><td><b>${o.k.round}.${p2(o.k.slot)}</b></td><td class="l">${tlabel(CUR, o.k.owner)}${o.k.from !== o.k.owner ? ` <span class="fb-mini">from ${esc(o.k.fromName || tname(CUR, o.k.from))}</span>` : ""}</td><td class="l">${prBtn(o.p)} <span class="fb-mini">${esc(o.p.pos)} · ${esc(o.p.school)}</span>${o.set ? ` <span class="pill">Your pick</span>` : ""}</td><td>${o.p.grade}</td><td><button type="button" class="mk-c" data-mk="${o.i}" aria-label="Change pick ${o.k.round}.${p2(o.k.slot)}">Change</button></td></tr>`;
  const rd = r => fold(`Round ${r}`, `<div class="scroll"><table class="fb-t mk"><thead><tr><th>Pick</th><th class="l">Team</th><th class="l">Prospect</th><th>Grade</th><th></th></tr></thead><tbody>${out.filter(o => o.k.round === r).map(row).join("")}</tbody></table></div>`);
  const cls = Object.keys(by).map(t => ({t: +t, l: by[t], v: by[t].reduce((s, o) => s + o.p.ret, 0)})).sort((a, b) => b.v - a.v);
  return top + head("Mock Draft Room", `The first three rounds of the ${PR.cls} S&amp;F rookie draft, in today's pick order with every trade counted.`) +
    `<p class="mk-bar"><span>Tap <b>Change</b> to make a pick yourself. The rest of the draft redoes itself around you.</span><button type="button" class="t-btn" data-mk="reset"${own ? "" : " disabled"}>Start over</button></p><div class="stack">${rd(1)}${rd(2)}${rd(3)}${fold("Haul by team", `<div class="scroll"><table class="fb-t"><thead><tr><th class="l">Team</th><th class="l">Picks</th><th>S&amp;F value</th></tr></thead><tbody>${cls.map(c => `<tr><td class="l">${tlabel(CUR, c.t)}</td><td class="l">${c.l.map(o => prBtn(o.p)).join(", ")}</td><td>${f1(labTrade(c.v))}</td></tr>`).join("")}</tbody></table></div>`)}${left.length ? fold("Best left on the board", `<p class="pad" style="margin:12px 0">${left.slice(0, 10).map(p => `${prBtn(p)} <span class="fb-mini">${esc(p.pos)}</span>`).join(", ")}</p>`) : ""}</div>
    <p class="foot pad"><b>How teams pick.</b> Each team takes the prospect worth the most in S&amp;F scoring, with up to 20% extra for a position where its roster ranks near the bottom of the league and less for a second player at the same spot. Quarterbacks slide, as they do in real S&amp;F drafts, because each team starts one. Only college prospects are in this mock. Real S&amp;F drafts include free agents too. Your picks are saved on this device. ${V.picks.some(p => p.season === PR.cls && p.traded) ? `Pick order and owners come from the <a class="mlink" href="#picks">Draft Picks</a> page.` : ""}</p>`;
}
function mockPop(i) {
  const o = MOCK.out.find(o => o.i === i); if (!o) return; const gone = new Set(MOCK.out.filter(x => x.i < i).map(x => x.p.id)), l = PR.players.filter(p => !gone.has(p.id)).sort((a, b) => b.ret - a.ret);
  popup(`<h3>Pick ${o.k.round}.${p2(o.k.slot)}</h3><p class="fb-mini" style="margin:0 0 10px">${esc(tname(CUR, o.k.owner))} is on the clock</p><div class="mk-l">${l.map(p => `<button type="button" data-mkp="${i}|${p.id}"${p.id === o.p.id ? ' aria-pressed="true"' : ""}><b>${esc(p.name)}</b><span>${esc(p.pos)} · ${esc(p.school)}</span><i>${p.grade}</i></button>`).join("")}</div>`);
}
const mkSave = () => { try { localStorage.setItem(MKEY, JSON.stringify(MOV)); } catch (e) {} };
Object.assign(VIEWS, {prospects: vProspects, mock: vMock});
document.addEventListener("click", e => {
  const t = e.target, a = t.closest("[data-pros]"), s = t.closest("[data-prs]"), m = t.closest("[data-mk]"), p = t.closest("[data-mkp]");
  if (a) prosPop(+a.dataset.pros); else if (s) { UI.prSide = s.dataset.prs; route(true); }
  else if (m) { if (m.dataset.mk === "reset") { MOV = {}; mkSave(); route(true); } else mockPop(+m.dataset.mk); }
  else if (p) { const [i, id] = p.dataset.mkp.split("|").map(Number); Object.keys(MOV).forEach(k => { if (+MOV[k] === id || +k > i && MOV[k] === id) delete MOV[k]; }); MOV[i] = id; mkSave(); closePop(); route(true); }
});
