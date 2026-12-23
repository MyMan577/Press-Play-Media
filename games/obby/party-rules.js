/* Obby Builder: PARTY MODE rules. The stages, what is in the party box, where things may go, what a round is worth,
 * and how a CPU rival picks and places. No page code: tools/test_obby.js plays whole parties in node.
 * (party.js is the screen, party-bot.js is how rivals run.)
 *
 * A stage is a small course that can always be finished as it is. Everyone finishing pays nothing, so the
 * course has to get nastier; nobody finishing pays nothing either, so not too nasty.
 */
(function (root) {
  'use strict';
  const node = typeof require !== 'undefined' && typeof module !== 'undefined';
  const PPG = root.PPG || (node ? require('./gadgets.js') : null), Bot = root.PPBot || (node ? require('./party-bot.js') : null);
  const OX = 60, OY = 24;    // where a stage's top-left corner sits in the world

  // blocks: [x, y, w, h, type?, settings?]. start: where feet stand. sky: the two background colours
  const STAGES = [
    { id: 'farm', name: 'The Farm', icon: '🌾', desc: 'Two fields and a big gap. The classic.', w: 34, h: 16, start: [2, 11], goal: [31, 9], sky: ['#6fc3f0', '#d9f2c4'],
      blocks: [[0, 11, 9, 5], [15, 12, 3, 1], [24, 10, 10, 6], [11, 8, 1, 1, 'cloud'], [12, 8, 1, 1, 'cloud'], [20, 8, 2, 1, 'cloud']] },
    { id: 'roofs', name: 'Rooftops', icon: '🏙️', desc: 'Climb from the street to the highest roof.', w: 30, h: 21, start: [2, 18], goal: [27, 5], sky: ['#2b2350', '#e0785c'],
      blocks: [[0, 18, 6, 3], [9, 15, 4, 6], [16, 12, 4, 9], [23, 9, 2, 12], [25, 6, 5, 15], [5, 13, 2, 1, 'cloud'], [13, 7, 2, 1, 'cloud']] },
    { id: 'canyon', name: 'Canyon', icon: '🏜️', desc: 'Long jumps over nothing at all.', w: 38, h: 16, start: [2, 8], goal: [35, 8], sky: ['#f6a45c', '#ffe3a8'],
      blocks: [[0, 8, 7, 8], [14, 10, 2, 6], [22, 10, 2, 6], [31, 9, 7, 7]] },
    { id: 'mill', name: 'Windmill', icon: '🎡', desc: 'The wheel is the way up. Mind the saw.', w: 34, h: 19, start: [2, 15], goal: [31, 5], sky: ['#88a9e8', '#f3d9ec'],
      blocks: [[0, 15, 8, 4], [12, 15, 2, 4], [25, 6, 9, 3], [18, 11, 1, 1, 'ferris'], [28, 12, 3, 1], [22, 16, 5, 3], [24, 15, 1, 1, 'buzz']] },
    { id: 'tower', name: 'Zigzag Tower', icon: '🗼', desc: 'Back and forth, all the way to the top.', w: 22, h: 22, start: [2, 19], goal: [19, 4], sky: ['#1d2b4f', '#5b7fb5'],
      blocks: [[0, 19, 22, 3], [16, 16, 6, 1], [6, 13, 8, 1], [0, 10, 4, 1], [6, 8, 6, 1], [15, 5, 7, 1], [0, 0, 1, 10]] },
    { id: 'ice', name: 'Frozen Lake', icon: '🧊', desc: 'Slippery islands and one very sticky one.', w: 36, h: 16, start: [2, 10], goal: [33, 7], sky: ['#9bd8ee', '#eefaff'],
      blocks: [[0, 10, 5, 6], [8, 11, 6, 1, 'ice'], [17, 10, 3, 1, 'sticky'], [23, 11, 5, 1, 'ice'], [30, 8, 6, 8], [15, 6, 2, 1, 'cloud']] }
  ];

  // ------------------------------------------------------------------ the party box
  // k: what it does for the course. plat: helps people across, trap: gets them, mach: moves them, bomb, prize. w: how often it turns up
  const one = (type, k, w, extra) => { const f = PPG.families[type]; return { id: type, k, w, turns: f ? f.length : 1, name: PPG.defs[type] ? PPG.defs[type].label : '', cells: r => [Object.assign({ dx: 0, dy: 0, type }, extra, f && f[r % f.length].set)] }; };
  const piece = (id, k, w) => ({ id, k, w, turns: 4, name: PPG.pieces[id].label, cells: r => PPG.pieceCells(id, r) });
  const named = (o, name) => { o.name = name; return o; };
  const launcher = (type, name, w) => ({ id: type, k: 'mach', w, turns: 4, name, cells: r => [{ dx: 0, dy: 0, type, rot: r }] });
  const saw = r => [{ dx: 0, dy: 0, type: r % 2 ? 'sawV' : 'sawH', sawOffset: 0, sawDir: 1, sawRange: 3 }];
  const ITEMS = [
    piece('plank3', 'plat', 5), piece('plank5', 'plat', 3), piece('post3', 'plat', 2), piece('ell', 'plat', 2), piece('stairs', 'plat', 2), piece('box2', 'plat', 2), piece('ice4', 'plat', 2),
    piece('crumb3', 'plat', 3), piece('honey3', 'plat', 2), piece('belt3', 'plat', 3), piece('cloud3', 'plat', 3),
    one('glider', 'plat', 3), one('ferris', 'plat', 2), { id: 'beat4', k: 'plat', w: 2, turns: 2, name: 'Beat Blocks', cells: r => [0, 1, 2, 3].map(i => ({ dx: r % 2 ? 0 : i, dy: r % 2 ? i : 0, type: i < 2 ? 'beatA' : 'beatB' })) },
    one('crossbow', 'trap', 5), one('flamer', 'trap', 4), one('axe', 'trap', 4), one('spinner', 'trap', 4), one('stomper', 'trap', 4), one('glove', 'trap', 5), one('beam', 'trap', 4), one('buzz', 'trap', 4),
    piece('spikes3', 'trap', 4), { id: 'saw', k: 'trap', w: 4, turns: 2, name: 'Saw', cells: saw }, { id: 'hole', k: 'trap', w: 2, turns: 1, name: 'Black Hole', cells: () => [{ dx: 0, dy: 0, type: 'blackhole', v: 2 }] },
    { id: 'thorn', k: 'trap', w: 2, turns: 1, name: 'Thorns', cells: () => [{ dx: 0, dy: 0, type: 'thorn' }] },
    launcher('spring', 'Spring', 3), launcher('trampoline', 'Trampoline', 2), named(one('cannon', 'mach', 3), 'Barrel Cannon'), one('fan', 'mach', 3), one('jetpack', 'mach', 2),
    { id: 'bomb', k: 'bomb', w: 4, turns: 1, name: 'Bomb', cells: () => [] }, one('prize', 'prize', 3)
  ];
  const item = id => ITEMS.find(i => i.id === id);

  // n things to choose from. mood: 'open' (first rounds: ways across), 'hard' (nobody made it: bombs and bridges), 'easy' (everybody did: traps)
  function box(n, mood, rnd) {
    const want = { open: { plat: 3, trap: 0.7, mach: 1, bomb: 0, prize: 0.5 }, easy: { plat: 0.4, trap: 2.4, mach: 1, bomb: 0.2, prize: 1 }, hard: { plat: 1.8, trap: 0.4, mach: 1, bomb: 4, prize: 0.3 }, fair: { plat: 1, trap: 1.4, mach: 1, bomb: 0.7, prize: 1 } }[mood || 'fair'];
    const pool = ITEMS.slice(), out = [];
    while (out.length < n && pool.length) { let sum = 0; for (const i of pool) sum += i.w * want[i.k]; let r = rnd() * sum, j = 0; for (; j < pool.length - 1; j++) { r -= pool[j].w * want[pool[j].k]; if (r <= 0) break; } out.push(pool.splice(j, 1)[0].id); }
    return out;
  }

  // ------------------------------------------------------------------ the course being built
  // tiles: a Map like the game's world.tiles. Every placed tile has owner (a player's number); a stage's own have none
  const key = (x, y) => x + ',' + y;
  function put(tiles, x, y, o, owner) { const t = Object.assign({ x, y, w: 1, h: 1, t: 0, active: true, id: key(x, y) }, o); delete t.dx; delete t.dy; if (!t.rot) delete t.rot; if (owner != null) t.owner = owner; tiles.set(t.id, t); return t; }
  function open(st) {
    const tiles = new Map(), area = { x: OX, y: OY, w: st.w, h: st.h, killY: OY + st.h + 1.5 };
    for (const [x, y, w, h, type, o] of st.blocks) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(tiles, OX + x + i, OY + y + j, Object.assign({ type: type || 'solid', fixed: true }, o));
    const goal = { x: OX + st.goal[0], y: OY + st.goal[1] - (st.goal[1] && tiles.has(key(OX + st.goal[0], OY + st.goal[1])) ? 1 : 0) }, start = { x: OX + st.start[0] + 0.5, y: OY + st.start[1] };
    put(tiles, goal.x, goal.y, { type: 'goal', fixed: true });
    return { st, tiles, area, goal, start };
  }
  const course = c => { const C = Bot.Course(c.tiles, c.area, c.goal); C.tiles = [...c.tiles.values()]; return C; };
  const near = (x, y, c) => (x >= Math.floor(c.start.x) - 2 && x <= Math.floor(c.start.x) + 2 && y >= c.start.y - 3 && y < c.start.y) || (Math.abs(x - c.goal.x) <= 1 && y >= c.goal.y - 1 && y <= c.goal.y);
  // Can this go here? '' or why not. deep: also the slower questions (is the start still safe, is there still a way through)
  function problem(c, it, x, y, r, deep) {
    if (it.k === 'bomb') { let any = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = c.tiles.get(key(x + i, y + j)); if (t && !t.fixed) any = true; } return any ? '' : 'Nothing here to blow up'; }
    const cells = it.cells(r);
    for (const q of cells) { const X = x + q.dx, Y = y + q.dy; if (X < c.area.x || Y < c.area.y || X >= c.area.x + c.area.w || Y >= c.area.y + c.area.h) return 'Outside the course'; if (c.tiles.has(key(X, Y))) return 'Something is there already'; if (near(X, Y, c)) return 'Too close to the start or the flag'; }
    if (!deep) return '';
    const T = new Map(c.tiles); for (const q of cells) put(T, x + q.dx, y + q.dy, q, 0);
    PPG.ver++;    // (what stops an arrow is remembered per version of the course)
    const C = Bot.Course(T, c.area, c.goal), sx = c.start.x, sy = c.start.y;
    if (C.far(sx, sy - 0.5) > 200 || !C.linked(sx, sy - 0.5)) { PPG.ver++; return 'That shuts the only way through'; }
    const b = { x: sx - 0.45, y: sy - 0.96, w: 0.9, h: 0.94 }, g = { x: c.goal.x - 0.3, y: c.goal.y, w: 1.6, h: 1 }; let hot = 0, n = 0, bad = '';
    for (let k = 0; k < 420 && !bad; k += 5) { n++; let on = false; for (const s of C.shapes(k)) { if (PPG.hit(s, b)) { bad = 'That would hit the start'; break; } if (!s.push && PPG.hit(s, g)) on = true; } if (on) hot++; }
    if (!bad) for (const w of C.wells) if (PPG.well(w, sx, sy - 0.46)) bad = 'That would reach the start';
    PPG.ver++; if (!bad && hot > n * 0.6) bad = 'Nobody could touch the flag'; return bad;
  }
  function place(c, it, x, y, r, owner) {
    if (it.k === 'bomb') { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(x + i, y + j), t = c.tiles.get(k); if (t && !t.fixed) { c.tiles.delete(k); n++; } } PPG.ver++; return n; }
    for (const q of it.cells(r)) put(c.tiles, x + q.dx, y + q.dy, q, owner); PPG.ver++; return it.cells(r).length;
  }

  // ------------------------------------------------------------------ what a round is worth
  // res: [{ won, tick, by (owner of the trap that got them, or null), prize }] per player. total: points before the round
  const PTS = { goal: 3, first: 1, solo: 2, trap: 1, prize: 2, back: 1 };
  function score(res, total) {
    const n = res.length, won = res.map((r, i) => i).filter(i => res[i].won), out = res.map(() => []), add = (i, k) => out[i].push([k, PTS[k]]);
    if (won.length === n && n > 1) return { why: 'easy', out };    // too easy: no points
    if (won.length) {
      const top = Math.max(...total); let first = won[0]; for (const i of won) if (res[i].tick < res[first].tick) first = i;
      for (const i of won) { add(i, 'goal'); if (won.length === 1) add(i, 'solo'); else if (i === first) add(i, 'first'); if (res[i].prize) add(i, 'prize'); if (top - total[i] >= 5) add(i, 'back'); }
    }
    // a trap pays its owner for everyone else it gets, whether or not anybody finished
    res.forEach((r, i) => { if (!r.won && r.by != null && r.by !== i) add(r.by, 'trap'); });
    return { why: won.length ? '' : 'none', out };
  }
  const sum = l => l.reduce((a, q) => a + q[1], 0);

  // ------------------------------------------------------------------ a rival's turn
  const LEVELS = { easy: { slip: 0.5, noise: 1.2, late: 50 }, normal: { slip: 0.28, noise: 0.6, late: 24 }, hard: { slip: 0.1, noise: 0.15, late: 6 } };
  function choose(ids, mood, rnd) {
    const like = { open: { plat: 3, trap: 1.5, mach: 1.5, bomb: 0, prize: 1 }, easy: { plat: 0.3, trap: 3, mach: 1, bomb: 0, prize: 1.5 }, hard: { plat: 2, trap: 0.4, mach: 1, bomb: 3, prize: 0.6 }, fair: { plat: 1, trap: 2.6, mach: 1, bomb: 0.7, prize: 1.4 } }[mood || 'fair'];
    let best = null, bs = -1; for (const id of ids) { const v = like[item(id).k] * (0.5 + rnd()); if (v > bs) { bs = v; best = id; } } return best;
  }
  // paths: the runs of the last round (lists of [x, y, ...]). Traps go beside where people ran, platforms where they fell
  function spot(c, it, paths, rnd) {
    const pts = []; for (const p of paths || []) for (let i = 20; i < p.length; i += 6) pts.push(p[i]);
    const A = c.area; let best = null, bs = -1e9;
    for (let n = 0; n < 90; n++) {
      const q = pts.length && rnd() < 0.85 ? pts[(rnd() * pts.length) | 0] : [A.x + rnd() * A.w, A.y + 2 + rnd() * (A.h - 3)], sp = it.k === 'trap' ? 3 : 4;
      const x = Math.round(q[0] + (rnd() - 0.5) * sp * 2), y = Math.round(q[1] + (rnd() - 0.4) * sp * 2), r = (rnd() * it.turns) | 0;
      if (problem(c, it, x, y, r, false)) continue;
      let v = rnd() * 2;
      if (it.k === 'bomb') { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = c.tiles.get(key(x + i, y + j)); if (t && !t.fixed) v += PPG.is(t.type) || /saw|spike|thorn|black/.test(t.type) ? 3 : -1; } }
      else if (it.k === 'trap') {     // how much of the time would it have been in somebody's way?
        const T = new Map(), cells = it.cells(r); for (const e of cells) put(T, x + e.dx, y + e.dy, e, 0);
        const C = Bot.Course(T, A, c.goal); C.env.get = k => T.get(k) || c.tiles.get(k); PPG.ver++;
        for (const p of paths || []) { let h = 0; for (let i = 20; i < p.length && h < 6; i += 4) { const b = { x: p[i][0], y: p[i][1], w: 0.72, h: 0.92 }; let hit = false; for (const s of C.shapes(i)) if (PPG.hit(s, b)) { hit = true; break; } if (!hit) for (const e of cells) if (Math.abs(b.x + 0.36 - x - e.dx - 0.5) < 0.9 && Math.abs(b.y + 0.46 - y - e.dy - 0.5) < 0.95) hit = true; if (hit) h++; } v += Math.min(h, 4); }
      } else { let d = 9; for (const p of pts) d = Math.min(d, Math.abs(p[0] - x - 1) + Math.abs(p[1] + 1 - y)); v -= Math.abs(d - 1.5); let under = 0; for (let j = 1; j < 8; j++) if (c.tiles.has(key(x + 1, y + j))) { under = 1; break; } if (!under) v += 2; }
      if (v > bs) { if (problem(c, it, x, y, r, true)) continue; bs = v; best = { x, y, r }; }
    }
    return best;
  }
  // The traps a rival doesn't see coming this round: still ones are easy to spot, moving ones less so
  function blind(c, skill, rnd, me) {
    const L = LEVELS[skill] || LEVELS.normal, s = new Set();
    for (const t of c.tiles.values()) { const moving = (PPG.is(t.type) && PPG.defs[t.type].hz) || t.type === 'sawH' || t.type === 'sawV', still = /^(spike|thorn|blackhole)$/.test(t.type); if (!moving && !still) continue; if (rnd() < L.slip * (still ? 0.4 : 1) * (t.owner === me ? 0.4 : 1)) s.add(t); }
    return s;
  }
  // everything a rival needs for its run (a generator, like PPBot.plan); returns PPBot.perform's result
  function* rival(c, C, skill, me, rnd) {
    const L = LEVELS[skill] || LEVELS.normal, o = { ignore: blind(c, skill, rnd, me), noise: L.noise, delay: (rnd() * L.late) | 0, rnd, cap: 14000 };
    let P = yield* Bot.plan(C, c.start, o); if (!P.ok && o.ignore.size) { const Q = yield* Bot.plan(C, c.start, Object.assign({}, o, { ignore: null, cap: 9000 })); if (Q.ok) P = Q; }
    const r = Bot.perform(C, c.start, P, 45); r.ok = P.ok; return r;
  }
  const ownerOf = by => by && typeof by === 'object' && by.owner != null ? by.owner : null;

  root.PPRules = { STAGES, ITEMS, PTS, LEVELS, OX, OY, item, box, open, course, problem, place, score, sum, choose, spot, blind, rival, ownerOf, key, put };
  if (typeof module !== 'undefined') module.exports = root.PPRules;
})(typeof window !== 'undefined' ? window : globalThis);
