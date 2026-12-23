/* Beat Buddies: the Tour, a run of eight stops. The map, how strong each foe is, the rewards, the shop and the way through the places in places.js.
   No page in here, so tools/test_beats.js can play whole tours. A run is plain data and is saved as it is. */
(function(root){
'use strict';
var B = root.Beats || require('./core.js'), PL = root.BeatPlaces || require('./places.js');
var ROWS = 8, MAXMV = 5, START = 3, BAND = 4;
// st: the enemies' stats from the first stop to the last; skill: how well they choose; show: which stops may use a Showtime of their own;
// band: how many songs a rival has early, late, and at the last stop; grit: how hard songs are to catch
var TOURS = [
  { n:'Easy',   st:[.71, .97], skill:[0, .3],  show:[],                  band:[2, 2, 3], grit:.85, pay:1 },
  { n:'Normal', st:[.725, .985], skill:[.15, .6], show:['boss'],           band:[2, 3, 3], grit:1,   pay:1.5 },
  { n:'Hard',   st:[.77, .985], skill:[.3, .9], show:['boss', 'rival'],   band:[2, 3, 4], grit:1.15, pay:2 }
];
var PLAN = [['fight'], ['fight', 'fight', 'mystery'], ['fight', 'rival', 'shop', 'mystery'], ['fight', 'mystery', 'mystery'], ['rest', 'shop', 'rival'], ['fight', 'mystery', 'rival'], ['rest', 'shop'], ['boss']];
function pick(a, r){ return a[Math.floor(r() * a.length)]; }
function shuffle(a, r){ a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// o: { songs:[{ id, type }] that may be enemies, tour, lead:{ id, mv:[moves to start with] } }
function start(o, r){
  var bag = [], next = function(){ if (!bag.length) bag = shuffle(o.songs, r); return bag.pop(); }, map = [], T = TOURS[o.tour], ev = shuffle(PL.OUT, r);
  var crew = function(n){                                                   // a rival's songs lean one way: loud, calm, dark or bright
    var a = next(), k = r() < .5 ? 0 : 1, L = [a.id], like = shuffle(o.songs.filter(function(s){ return s.type[k] === a.type[k] && s.id !== a.id; }), r), any = shuffle(o.songs, r);
    while (L.length < n) { var s = (r() < .75 && like.length ? like : any).pop() || like.pop(); if (!s) { L.push(next().id); continue; } if (L.indexOf(s.id) < 0) L.push(s.id); else if (o.songs.length <= L.length) L.push(s.id); } return L;
  };
  for (var y = 0; y < ROWS; y++) {
    var kinds = shuffle(PLAN[y], r), n = y === ROWS - 1 ? 1 : y === 0 ? 2 : kinds.length < 3 ? 2 : r() < .55 ? 3 : 2, row = [];
    for (var i = 0; i < n; i++) {
      var t = kinds[i % kinds.length], nd = { t:t, x:n === 1 ? .5 : (i + .5) / n + (r() - .5) * .12, to:[] };
      if (t === 'fight') { nd.foe = [next().id]; if (y > 1 && r() < .3) { nd.foe.push(next().id); nd.two = 1; } }
      if (t === 'rival' || t === 'boss') { nd.foe = crew(T.band[t === 'boss' ? 2 : y < 4 ? 0 : 1]); if (r() < .45) nd.two = 1; }
      if (t === 'mystery') nd.ev = ev.pop(); row.push(nd);
    }
    map.push(row);
  }
  for (y = 0; y < ROWS - 1; y++) {                                          // paths: to the nearest stops above, and nobody left without a way in
    var a = map[y], b = map[y + 1]; a.forEach(function(p){ var near = b.map(function(q, k){ return [Math.abs(q.x - p.x), k]; }).sort(function(u, v){ return u[0] - v[0]; }); p.to.push(near[0][1]); if (near[1] && near[1][0] < .45 && r() < .75) p.to.push(near[1][1]); });
    b.forEach(function(q, k){ if (a.some(function(p){ return p.to.indexOf(k) >= 0; })) return; a.slice().sort(function(u, v){ return Math.abs(u.x - q.x) - Math.abs(v.x - q.x); })[0].to.push(k); });
  }
  return { tour:o.tour, map:map, y:-1, x:0, path:[], band:[{ id:o.lead.id, hp:1, mv:o.lead.mv.slice(0, MAXMV) }], pk:{}, tips:20, chance:1, won:0, got:[], over:null };
}
// the map you are on: the tour's, or that of the area you are in. here(): the stop you stand on, or who jumped at you there
function lvl(run){ return run.sub || run; }
function open(run){ var L = lvl(run); return L.y < 0 ? L.map[0].map(function(_, k){ return k; }) : L.y >= L.map.length - 1 ? [] : L.map[L.y][L.x].to.slice(); }
function step(run, k){ if (open(run).indexOf(k) < 0) return null; var L = lvl(run); L.y++; L.x = k; L.path.push(k); return L.map[L.y][k]; }
function here(run){ var L = lvl(run); return run.mob || (L.y < 0 ? null : L.map[L.y][L.x]); }
function alive(run){ return run.band.filter(function(b){ return b.hp > 0; }); }
function has(run, id){ return run.band.some(function(b){ return b.id === id; }); }
// who is really there: no song of your own band, and a second one at once only when you have two to send out. ids: every song there is
function foes(run, nd, ids, r){
  var free = shuffle(ids.filter(function(i){ return !has(run, i) && nd.foe.indexOf(i) < 0; }), r), two = !!nd.two && alive(run).length > 1, L = nd.foe.map(function(i){ return has(run, i) && free.length ? free.pop() : i; });
  var wild = nd.t === 'fight' || nd.t === 'guard'; if (wild && !two) L = L.slice(0, 1); return { ids:L, out:[two ? 2 : 1, two ? 2 : 1], wild:wild };
}
function power(run, nd){                                                   // how the enemies at this stop play
  var T = TOURS[run.tour], k = Math.max(0, run.y) / (ROWS - 1);
  return { st:T.st[0] + (T.st[1] - T.st[0]) * k + (nd.t === 'fight' ? 0 : nd.t === 'guard' ? .05 : -.06), skill:T.skill[0] + (T.skill[1] - T.skill[0]) * k, show:T.show.indexOf(nd.t) >= 0, moves:run.y < 2 ? 4 : 5, grit:T.grit };
}
function scaled(st, k){ var o = {}; B.KEYS.forEach(function(x){ o[x] = Math.round(st[x] * k); }); return o; }
function heal(run, f, wake){ run.band.forEach(function(b){ if (b.hp > 0 || wake) b.hp = Math.min(1, b.hp + f); }); }
function rest(run){ heal(run, .5, true); }                                  // knocked-out songs come back too
function win(run, nd, r){
  run.mob = null; if (nd.then) arrive(run, nd.then); run.won++; var t = nd.t === 'boss' ? 0 : Math.round((nd.t === 'rival' ? 38 : nd.t === 'guard' ? 30 : 20) + r() * 8); if (run.pk.tips) t = Math.round(t * 1.5); run.tips += t; heal(run, .12 + (run.pk.encore ? .12 : 0)); return t;
}
function again(run){ if (run.chance < 1) return false; run.chance--; run.band.forEach(function(b){ b.hp = .6; }); return true; }   // the one second chance of a tour
function join(run, m, out){                                                 // a song joins; out: who leaves when the band is full
  if (run.band.length < BAND) run.band.push(m); else if (out != null && run.band[out]) run.band[out] = m; else return false; run.got.push(m.id); return true;
}
function prize(run){ return Math.round((run.won * 2 + (run.over === 'won' ? 15 : 0)) * TOURS[run.tour].pay); }   // Press Play Points at the end

// ---------------- rewards ----------------
// A card: { k:'perk', id } | { k:'move', b, mv } | { k:'up', b, i } | { k:'heal', f }; b: which song of the band
function perks(run, r, n){ return shuffle(Object.keys(B.PERKS).filter(function(id){ return !run.pk[id] && !(id === 'twice' && !run.show); }), r).slice(0, n).map(function(id){ return { k:'perk', id:id }; }); }
function ups(run, r){ var l = []; run.band.forEach(function(b, n){ b.mv.forEach(function(q, i){ if ((q.up || 0) < (B.M[q.id].c === 'X' ? 1 : 3)) l.push({ k:'up', b:n, i:i }); }); }); return shuffle(l, r); }
// own: { song id: all the moves it has }
function news(run, own, r){ var l = []; run.band.forEach(function(b, n){ var ids = b.mv.map(function(q){ return q.id; }); if (b.mv.length < MAXMV) (own[b.id] || []).forEach(function(q){ if (ids.indexOf(q.id) < 0) l.push({ k:'move', b:n, mv:q }); }); }); return shuffle(l, r); }
function cards(run, own, big, r){
  var N = news(run, own, r), P = perks(run, r, 3), U = ups(run, r), out = []; if (N.length) out.push(N.shift()); if (big && P.length) out.push(P.shift());
  var bag = shuffle([P, P, N, U], r); while (out.length < 3 && bag.some(function(l){ return l.length; })) { var l = bag.shift(); if (l.length) out.push(l.shift()); bag.push(l); }
  while (out.length < 3) out.push({ k:'heal', f:.3 });
  return shuffle(out, r);
}
function take(run, c){
  if (c.k === 'perk') run.pk[c.id] = 1; else if (c.k === 'heal') heal(run, c.f, true); else { var b = run.band[c.b]; if (!b) return false; if (c.k === 'up') { var q = b.mv[c.i]; if (!q) return false; q.up = (q.up || 0) + 1; } else { if (b.mv.length >= MAXMV) return false; b.mv.push(JSON.parse(JSON.stringify(c.mv))); } }
  return true;
}
function shop(run, own, r){
  var o = [{ c:{ k:'heal', f:.35 }, p:25 }], U = ups(run, r)[0], N = news(run, own, r)[0];
  perks(run, r, 2).forEach(function(c){ o.push({ c:c, p:45 + Math.floor(r() * 3) * 5 }); }); if (U) o.push({ c:U, p:30 }); if (N) o.push({ c:N, p:35 }); return o;
}
// ---------------- places (places.js) ----------------
// run.at: where you are in one: { p, s: scene, used: what has been touched, say: what just happened, done }. run.sub: the area you are in, a small
// map of its own; run.mob: who jumped at you there.
function place(n){ return typeof n.ev === 'number' ? PL.OUT[n.ev % PL.OUT.length] : n.ev; }
function arrive(run, p){ return run.at = { p:p, s:'a', used:[], as:{} }; }
function look(run){ return PL.ALL[run.at.p][run.at.s]; }
function touch(run, i, ids, r){                                            // returns what happened, with the card it brought
  var a = run.at, it = look(run).it[i]; if (!it || a.done || a.used.indexOf(i) >= 0) return null; if (it.o[0].pay && run.tips < it.o[0].pay) return { say:'You have nothing to give.', none:1 };
  var L = it.o, W = L.map(function(o){ return (o.w || 1) * (o.sub ? 2.2 : 1); }), z = r() * W.reduce(function(t, w){ return t + w; }, 0), k = 0, o; while (k < L.length - 1 && (z -= W[k]) > 0) k++; o = L[k]; var got = { say:o.say, foe:!!(o.foe || o.guard), sub:o.sub, go:o.go };
  if (o.as) a.as[i] = o.as; a.used.push(i);
  if (o.hp) { got.hp = o.hp; run.band.forEach(function(b){ if (b.hp > 0) b.hp = Math.max(.05, Math.min(1, b.hp + o.hp)); }); } if (o.tips) { got.tips = o.tips; run.tips = Math.max(0, run.tips + o.tips); }
  var c = o.perk ? perks(run, r, 1)[0] : o.up ? ups(run, r)[0] : null; if ((o.perk || o.up) && !c) { got.tips = (got.tips || 0) + 25; run.tips += 25; } if (c) { got.card = c; got.was = c.k === 'up' ? run.band[c.b].mv[c.i].up || 0 : 0; take(run, c); }
  a.say = o.say; if (o.foe || o.guard) { var f = shuffle(ids.filter(function(x){ return !has(run, x); }), r)[0] || ids[0]; run.mob = { t:o.guard ? 'guard' : 'fight', foe:[f] }; }
  if (o.sub) run.sub = area(o.sub, ids, r); if (o.go) a.next = o.go; else if (o.sub || !o.stay) a.done = 1; return got;
}
function on(run){                                                          // what comes after: 'scene' (more to see here) or null (back to the map)
  var a = run.at; if (!a) return null; if (a.next) { run.at = { p:a.p, s:a.next, used:[], as:{} }; return 'scene'; } if (a.done) { run.at = null; return null; } return 'scene';
}
function area(id, ids, r){                                                 // three rooms deep, with a guard at the end and what it guards behind it
  var S = PL.SUBS[id], bag = shuffle(S.in, r), foe = shuffle(ids, r), room = function(t){ return t === 'fight' ? { t:t, foe:[foe.pop() || ids[0]] } : { t:t, ev:t === 'chest' ? 'loot' : bag.pop() }; }, a = r() < .5;
  var map = [[room('fight'), room('mystery')], [room(a ? 'mystery' : 'chest'), room('fight')], [{ t:'guard', foe:[foe.pop() || ids[0]], then:'hoard' }]];
  map.forEach(function(row, y){ if (r() < .5) row.reverse(); row.forEach(function(n, k){ n.x = row.length < 2 ? .5 : .27 + k * .46 + (r() - .5) * .1; n.to = y === 2 ? [] : y === 1 ? [0] : [0, 1]; }); }); return { id:id, map:map, y:-1, x:0, path:[] };
}
function back(run){ if (run.sub && run.sub.y >= run.sub.map.length - 1) run.sub = null; }   // the end of an area leads out again
var API = { PLACES:PL.ALL, ROWS:ROWS, MAXMV:MAXMV, START:START, BAND:BAND, TOURS:TOURS, SUBS:PL.SUBS, lvl:lvl, place:place, arrive:arrive, look:look, touch:touch, on:on, back:back, start:start, open:open, step:step, here:here, alive:alive, foes:foes, power:power, scaled:scaled, heal:heal, rest:rest, again:again, join:join, win:win, prize:prize, cards:cards, take:take, shop:shop, shuffle:shuffle };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BeatRun = API;
})(typeof self !== 'undefined' ? self : this);
