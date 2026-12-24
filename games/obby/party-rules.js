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

  // mat: what its ground is made of. blocks: [x, y, w, h, type?, settings?]. start: where feet stand. sky: the two background colours
  const STAGES = [
    { id: 'farm', mat: 'grass', name: 'The Farm', icon: '🌾', desc: 'Two fields and a big gap. The classic.', w: 34, h: 16, start: [2, 11], goal: [31, 9], sky: ['#6fc3f0', '#d9f2c4'],
      blocks: [[0, 11, 9, 5], [15, 12, 3, 1, 'hay'], [24, 10, 10, 6], [11, 8, 1, 1, 'cloud'], [12, 8, 1, 1, 'cloud'], [20, 8, 2, 1, 'cloud']] },
    { id: 'roofs', mat: 'brick', name: 'Rooftops', icon: '🏙️', desc: 'Climb from the street to the highest roof.', w: 30, h: 21, start: [2, 18], goal: [27, 5], sky: ['#2b2350', '#e0785c'],
      blocks: [[0, 18, 6, 3], [9, 15, 4, 6], [16, 12, 4, 9], [23, 9, 2, 12], [25, 6, 5, 15], [5, 13, 2, 1, 'cloud'], [13, 7, 2, 1, 'cloud']] },
    { id: 'canyon', mat: 'sandstone', name: 'Canyon', icon: '🏜️', desc: 'Long jumps over nothing at all.', w: 38, h: 16, start: [2, 8], goal: [35, 8], sky: ['#f6a45c', '#ffe3a8'],
      blocks: [[0, 8, 7, 8], [14, 10, 2, 6], [22, 10, 2, 6], [31, 9, 7, 7]] },
    { id: 'mill', mat: 'wood', name: 'Windmill', icon: '🎡', desc: 'The wheel is the way up. Mind the saw.', w: 34, h: 19, start: [2, 15], goal: [31, 5], sky: ['#88a9e8', '#f3d9ec'],
      blocks: [[0, 15, 8, 4], [12, 15, 2, 4], [25, 6, 9, 3], [18, 11, 1, 1, 'ferris'], [28, 12, 3, 1], [22, 16, 5, 3], [24, 15, 1, 1, 'buzz']] },
    { id: 'tower', mat: 'metal', name: 'Zigzag Tower', icon: '🗼', desc: 'Back and forth, all the way to the top.', w: 22, h: 22, start: [2, 19], goal: [19, 4], sky: ['#1d2b4f', '#5b7fb5'],
      blocks: [[0, 19, 22, 3], [16, 16, 6, 1], [6, 13, 8, 1], [0, 10, 4, 1], [6, 8, 6, 1], [15, 5, 7, 1], [0, 0, 1, 10]] },
    { id: 'ice', mat: 'snow', name: 'Frozen Lake', icon: '🧊', desc: 'Slippery islands and one very sticky one.', w: 36, h: 16, start: [2, 10], goal: [33, 7], sky: ['#9bd8ee', '#eefaff'],
      blocks: [[0, 10, 5, 6], [8, 11, 6, 1, 'ice'], [17, 10, 3, 1, 'sticky'], [23, 11, 5, 1, 'ice'], [30, 8, 6, 8], [15, 6, 2, 1, 'cloud']] },
    { id: 'ship', mat: 'wood', name: 'Pirate Ship', icon: '🏴‍☠️', desc: 'Up the rigging, over the masts and down to the bow.', w: 38, h: 19, start: [2, 14], goal: [35, 11], sky: ['#3f7fae', '#f5cf9a'],
      blocks: [[0, 14, 9, 3], [12, 15, 9, 2], [13, 7, 1, 8], [11, 7, 5, 1, 'cloud'], [23, 6, 1, 9], [21, 6, 5, 1, 'cloud'], [17, 10, 1, 1, 'swing', { rng: 0 }], [21, 15, 5, 2], [30, 12, 8, 3]] },
    { id: 'volcano', mat: 'sandstone', name: 'Volcano', icon: '🌋', desc: 'The floor is lava. All of it.', w: 36, h: 17, start: [2, 9], goal: [33, 6], sky: ['#3a1420', '#e8683a'],
      blocks: [[0, 9, 6, 8], [6, 14, 24, 3], [6, 13, 24, 1, 'lava'], [9, 10, 2, 1], [14, 8, 3, 1, 'crumble'], [20, 10, 2, 1], [18, 12, 1, 1, 'geyser', { rng: 0 }], [25, 8, 2, 1], [30, 7, 6, 10]] },
    { id: 'factory', mat: 'metal', name: 'Factory', icon: '🏭', desc: 'Belts that go the wrong way and a stomper that never stops.', w: 36, h: 17, start: [2, 12], goal: [33, 12], sky: ['#29344c', '#8fa3b8'],
      blocks: [[0, 12, 6, 5], [8, 12, 6, 1, 'conveyor_l', { active: true }], [16, 13, 4, 4], [17, 6, 1, 1, 'stomper', { rng: 2 }], [22, 11, 6, 1, 'conveyor', { active: true }], [30, 13, 6, 4], [10, 7, 4, 1], [23, 6, 1, 1, 'drawer', { rot: 1 }]] },
    { id: 'candy', mat: 'candy', name: 'Sweet Shop', icon: '🍭', desc: 'Bouncy, sticky and bad for you.', w: 34, h: 20, start: [2, 16], goal: [31, 5], sky: ['#ffb3d6', '#fff2c9'],
      blocks: [[0, 16, 7, 4], [9, 17, 2, 3], [9, 16, 2, 1, 'trampoline'], [13, 11, 5, 1], [15, 10, 1, 1, 'mushroom'], [20, 14, 4, 1, 'sticky'], [22, 7, 3, 1, 'cloud'], [28, 6, 6, 4], [27, 12, 3, 1]] }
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
    one('glider', 'plat', 3), one('ferris', 'plat', 2), one('swing', 'plat', 2), one('loop', 'plat', 2), one('drawer', 'plat', 2), piece('tee', 'plat', 1), piece('zig', 'plat', 2), piece('arch', 'plat', 1), piece('steps', 'plat', 2), { id: 'beat4', k: 'plat', w: 2, turns: 2, name: 'Beat Blocks', cells: r => [0, 1, 2, 3].map(i => ({ dx: r % 2 ? 0 : i, dy: r % 2 ? i : 0, type: i < 2 ? 'beatA' : 'beatB' })) },
    one('crossbow', 'trap', 5), one('flamer', 'trap', 4), one('axe', 'trap', 4), one('spinner', 'trap', 4), one('stomper', 'trap', 4), one('glove', 'trap', 5), one('beam', 'trap', 4), one('buzz', 'trap', 4), one('pop', 'trap', 4), one('bees', 'trap', 4), one('tesla', 'trap', 4), one('mortar', 'trap', 4), one('wreck', 'trap', 4),
    piece('spikes3', 'trap', 4), { id: 'saw', k: 'trap', w: 4, turns: 2, name: 'Saw', cells: saw }, { id: 'hole', k: 'trap', w: 2, turns: 1, name: 'Black Hole', cells: () => [{ dx: 0, dy: 0, type: 'blackhole', v: 2 }] },
    { id: 'thorn', k: 'trap', w: 2, turns: 1, name: 'Thorns', cells: () => [{ dx: 0, dy: 0, type: 'thorn' }] },
    launcher('spring', 'Spring', 3), launcher('trampoline', 'Trampoline', 2), named(one('cannon', 'mach', 3), 'Barrel Cannon'), one('fan', 'mach', 3), one('geyser', 'mach', 3), one('jetpack', 'mach', 2),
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
    for (const [x, y, w, h, type, o] of st.blocks) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(tiles, OX + x + i, OY + y + j, Object.assign({ type: type || st.mat || 'solid', fixed: true }, o));
    const goal = { x: OX + st.goal[0], y: OY + st.goal[1] - (!st.exact && st.goal[1] && tiles.has(key(OX + st.goal[0], OY + st.goal[1])) ? 1 : 0) }, start = { x: OX + st.start[0] + 0.5, y: OY + st.start[1] };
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
  function place(c, it, x, y, r, owner, fast) {
    if (it.k === 'bomb') { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = key(x + i, y + j), t = c.tiles.get(k); if (t && !t.fixed) { c.tiles.delete(k); n++; } } PPG.ver++; return n; }
    for (const q of it.cells(r)) { const t = put(c.tiles, x + q.dx, y + q.dy, q, owner); if (fast && it.k === 'trap') { t.spd = 2; } } PPG.ver++; return it.cells(r).length;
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

  // ------------------------------------------------------------------ the rivals
  // slip: how often it doesn't see a moving trap coming. hand: how many steps (60 a second) off its presses are. react:
  // steps before it notices it went wrong. notice: how often it spots a trap once it is close. pad: the room it leaves
  const LEVELS = {
    easy: { slip: 0.42, hand: 2.6, react: 20, notice: 0.35, pad: 0.16, noise: 0.9, late: 40, care: 2 },
    normal: { slip: 0.24, hand: 1.5, react: 13, notice: 0.6, pad: 0.13, noise: 0.45, late: 22, care: 4 },
    hard: { slip: 0.09, hand: 0.7, react: 8, notice: 0.85, pad: 0.11, noise: 0.12, late: 8, care: 6 }
  };
  // Who they are. like: what it takes from the box, pad / late / slip: how it runs, grudge: how much it goes after whoever got it
  const CAST = {
    chicken: { about: 'Nervous. Waits for the gap.', like: { plat: 1.4 }, pad: 0.06, late: 22, slip: 0.8, grudge: 0.6, greed: 0.2,
      say: { place: ['Sorry!', 'Is this okay?', 'Eek, sharp.'], got: ['I didn\'t mean it!', 'Oh no. Oh well.'], die: ['BAWK!', 'I knew it.', 'Nope nope nope'], win: ['I made it?!', 'Never again.'], own: ['...that was mine.'], easy: ['Phew!'] } },
    moose: { about: 'Builder. Bridges first, traps later.', like: { plat: 2.2, mach: 1.6 }, pad: 0.02, late: 8, slip: 1, grudge: 0.8, greed: 0.4,
      say: { place: ['Structurally sound.', 'Measured twice.', 'There. Lovely.'], got: ['Mind the antlers.', 'Load-bearing trap.'], die: ['Hmph.', 'Poor workmanship.', 'Who put that there?'], win: ['Solid.', 'As planned.'], own: ['Back to the drawing board.'], easy: ['Needs more hazards.'] } },
    horse: { about: 'Racer. Hates waiting.', like: { mach: 2, plat: 0.8 }, pad: -0.05, late: -14, slip: 1.25, grudge: 0.8, greed: 0.3,
      say: { place: ['Quick, quick!', 'Done. Go!', 'Whatever, next!'], got: ['Too slow!', 'Eat dust!'], die: ['Neigh!', 'Too fast!', 'Worth it.'], win: ['First! ...right?', 'Easy gallop.'], own: ['Didn\'t brake.'], easy: ['Yawn. Faster!'] } },
    bull: { about: 'Angry. Traps, traps, traps.', like: { trap: 2.4, bomb: 1.3 }, pad: -0.03, late: -6, slip: 1.15, grudge: 2.4, greed: 0.2,
      say: { place: ['Try THIS.', 'Heh heh.', 'For you.'], got: ['HA!', 'Get trampled!', 'Sit down.'], die: ['WHO DID THAT', 'You\'ll pay.', 'GRRR'], win: ['Out of my way!', 'Obviously.'], own: ['Nobody saw that.'], easy: ['More spikes. NOW.'] } },
    kangaroo: { about: 'Greedy. Always after the prize.', like: { prize: 3, mach: 1.5 }, pad: 0, late: 0, slip: 1, grudge: 1, greed: 0.95,
      say: { place: ['Boing!', 'Ooh, shiny.', 'Hop over that.'], got: ['Finders keepers!', 'Oops-a-daisy!'], die: ['Hop... splat.', 'My pouch!', 'Crikey!'], win: ['Bounced it!', 'What did I win?'], own: ['Tripped on my own tail.'], easy: ['Where\'s my prize?'] } }
  };
  const castOf = p => CAST[p && p.cast] || {};
  const line = (p, what, rnd) => { const l = (castOf(p).say || {})[what]; return l ? l[(rnd() * l.length) | 0] : ''; };
  // ids: what is left in the box. p: { cast, mem }
  function choose(ids, mood, rnd, p) {
    const like = { open: { plat: 3, trap: 1.5, mach: 1.5, bomb: 0, prize: 1 }, easy: { plat: 0.3, trap: 3, mach: 1, bomb: 0, prize: 1.5 }, hard: { plat: 2, trap: 0.4, mach: 1, bomb: 3, prize: 0.6 }, fair: { plat: 1, trap: 2.6, mach: 1, bomb: 0.7, prize: 1.4 } }[mood || 'fair'], me = castOf(p).like || {};
    let best = null, bs = -1; for (const id of ids) { const k = item(id).k, v = like[k] * (me[k] || 1) * (0.5 + rnd()); if (v > bs) { bs = v; best = id; } } return best;
  }
  // Where a rival puts it (a generator: it tries the course out before it decides). runs: last round's, [{ f: frames, w }]:
  // w is how much it wants to be in that one's way. Below 0 is its own way, which it would like to keep.
  function* spot(c, it, runs, rnd, o) {
    o = o || {}; runs = (runs || []).map(r => r.f ? r : { f: r, w: 1 }); const pts = [], A = c.area, list = [];
    for (const r of runs) for (let i = 20; i < r.f.length; i += r.w > 1.4 ? 3 : 6) if (r.w > 0) pts.push(r.f[i]);
    const T = new Map(); let C = null; if (it.k === 'trap') { C = Bot.Course(T, A, c.goal); C.env.get = k => T.get(k) || c.tiles.get(k); }
    for (let n = 0; n < 80; n++) {
      if (n % 5 === 4) yield 0;
      const q = pts.length && rnd() < 0.88 ? pts[(rnd() * pts.length) | 0] : [A.x + rnd() * A.w, A.y + 2 + rnd() * (A.h - 3)], sp = it.k === 'trap' ? 3 : 4;
      const x = Math.round(q[0] + (rnd() - 0.5) * sp * 2), y = Math.round(q[1] + (rnd() - 0.4) * sp * 2), r = (rnd() * it.turns) | 0;
      if (problem(c, it, x, y, r, false)) continue;
      let v = rnd() * 2;
      if (it.k === 'bomb') { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = c.tiles.get(key(x + i, y + j)); if (t && !t.fixed) v += (PPG.is(t.type) && !PPG.defs[t.type].plats) || /saw|spike|thorn|black/.test(t.type) ? (t.owner === o.me ? -2 : 3) : -1; } }
      else if (it.k === 'trap') {     // how much of the time would it have been in somebody's way?
        const cells = it.cells(r); T.clear(); for (const e of cells) put(T, x + e.dx, y + e.dy, e, 0); C = Bot.Course(T, A, c.goal); C.env.get = k => T.get(k) || c.tiles.get(k); PPG.ver++;
        for (const p of runs) { let h = 0; for (let i = 20; i < p.f.length && h < 6; i += 4) { const b = { x: p.f[i][0], y: p.f[i][1], w: 0.72, h: 0.92 }; let hit = false; for (const s of C.shapes(i)) if (PPG.hit(s, b)) { hit = true; break; } if (!hit) for (const e of cells) if (Math.abs(b.x + 0.36 - x - e.dx - 0.5) < 0.9 && Math.abs(b.y + 0.46 - y - e.dy - 0.5) < 0.95) hit = true; if (hit) h++; } v += Math.min(h, 4) * p.w; }
      } else { let d = 9; for (const p of pts) d = Math.min(d, Math.abs(p[0] - x - 1) + Math.abs(p[1] + 1 - y)); v -= Math.abs(d - 1.5); let under = 0; for (let j = 1; j < 8; j++) if (c.tiles.has(key(x + 1, y + j))) { under = 1; break; } if (!under) v += 2; }
      list.push({ x, y, r, v });
    }
    list.sort((a, b) => b.v - a.v); let ok = null, tries = 0;
    for (const q of list) {
      if (problem(c, it, q.x, q.y, q.r, true)) { yield 0; continue; } if (!ok) ok = q; if (it.k === 'bomb' || it.k === 'prize' || !o.care) return q;
      // can it still be done? It wants to win too
      const D = { tiles: new Map(c.tiles), area: A, goal: c.goal, start: c.start }; place(D, it, q.x, q.y, q.r, 0); yield 0;
      const P = yield* Bot.plan(course(D), c.start, { cap: 3500, pad: 0.1, rnd }); PPG.ver++; if (P.ok) return q; if (++tries >= o.care) break;
    }
    return ok;
  }
  // The traps a rival doesn't see coming this round. Still ones are easy to spot, moving ones less so, and one it has
  // already met is hard to forget
  function blind(c, L, p, rnd) {
    const s = new Set(), seen = (p.mem && p.mem.seen) || new Map();
    for (const t of c.tiles.values()) { const moving = (PPG.is(t.type) && PPG.defs[t.type].hz) || t.type === 'sawH' || t.type === 'sawV', still = /^(spike|thorn|blackhole)$/.test(t.type); if (!moving && !still) continue; if (rnd() < L.slip * (still ? 0.4 : 1) * (t.owner === p.i ? 0.35 : 1) * Math.pow(0.4, seen.get(t.id) || 0)) s.add(t); }
    return s;
  }
  // a rival's run (a generator, like PPBot.live). p: { i, skill, cast, mem }
  function* rival(c, C, p, rnd) {
    const B = LEVELS[p.skill] || LEVELS.normal, K = castOf(p), L = Object.assign({}, B, { slip: B.slip * (K.slip || 1) });
    const pz = [...c.tiles.values()].filter(t => t.type === 'prize'), go = pz.length && rnd() < (K.greed == null ? 0.4 : K.greed) ? pz[(rnd() * pz.length) | 0] : null; let prize = null;
    if (go) { prize = Bot.Course(c.tiles, c.area, { x: go.x, y: go.y }); prize.shapes = C.shapes; prize.plats = C.plats; }
    return yield* Bot.live(C, c.start, { ignore: blind(c, L, p, rnd), hand: L.hand, react: L.react, notice: L.notice, pad: Math.max(0.04, L.pad + (K.pad || 0)), noise: L.noise, delay: Math.max(4, Math.round(6 + rnd() * L.late + (K.late || 0))), cap: 11000, rnd, limit: 45, prize });
  }
  // what a rival takes away from a round: the traps it met, and who got it
  const newMem = () => ({ seen: new Map(), grudge: null });
  function learn(p, c, run) {
    const m = p.mem || (p.mem = newMem()), by = run.end.by, o = ownerOf(by);
    if (by && by.id) m.seen.set(by.id, (m.seen.get(by.id) || 0) + 2); if (!run.end.won && o != null && o !== p.i) m.grudge = o; else if (run.end.won) m.grudge = null;
    for (const t of c.tiles.values()) if (t.owner != null) for (let i = 0; i < run.frames.length; i += 12) { const f = run.frames[i]; if (Math.abs(f[0] - t.x) + Math.abs(f[1] - t.y) < 4) { m.seen.set(t.id, (m.seen.get(t.id) || 0) + 0.6); break; } }
  }
  // whose way to be in: whoever leads, whoever it holds a grudge against, and not its own
  function aims(p, players, paths) { const top = Math.max(...players.map(q => q.total)), g = p.mem && p.mem.grudge; return paths.map((f, i) => ({ f, w: i === p.i ? -0.7 : 1 + (players[i] && players[i].total === top && top > 0 ? 0.7 : 0) + (g === i ? castOf(p).grudge || 1 : 0) })); }

  // ------------------------------------------------------------------ house rules, and your own course as a stage
  const RULES = [
    { id: 'two', icon: '✌️', name: 'Two each', about: 'Everyone places two things a round.' },
    { id: 'fast', icon: '⚡', name: 'Fast traps', about: 'Every trap placed runs at full speed.' },
    { id: 'mystery', icon: '❓', name: 'Mystery box', about: 'You can\'t see what you are taking.' }
  ];
  const OKTYPE = t => t === 'solid' || t === 'goal' || /^(crumble|ice|sticky|conveyor|conveyor_l|breakable|drillable|cloud|oneWayU|half|spring|bouncer|trampoline|mushroom|angledSpringL|angledSpringR|spike|thorn|lava|sawH|sawV)$/.test(t) || (PPG.is(t) && t !== 'prize');
  // tiles: the builder's blocks. { st } or { no: why it can't be a stage }
  function fromTiles(tiles, spawn, goal) {
    const all = [...tiles].filter(t => t.type), use = all.filter(t => (OKTYPE(t.type) || (t.type === 'blackhole' && t.v === 2)) && t.type !== 'goal'), g = all.find(t => t.type === 'goal') || null;
    if (!g) return { no: 'Put a Goal in your course first' }; if (use.length < 5) return { no: 'Build a bit more first' };
    let x0 = Math.min(g.x, Math.floor(spawn.x)) - 3, y0 = Math.min(g.y, Math.floor(spawn.y)) - 6, x1 = Math.max(g.x, Math.floor(spawn.x)) + 3, y1 = Math.max(g.y, Math.floor(spawn.y)) + 2; for (const t of use) { x0 = Math.min(x0, t.x); y0 = Math.min(y0, t.y - 1); x1 = Math.max(x1, t.x); y1 = Math.max(y1, t.y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w > 90 || h > 42) return { no: 'Your course is too big for a party (90 × 42 at most)' };
    const sx = Math.floor(spawn.x), at = new Set(use.map(t => key(t.x, t.y))); let sy = Math.ceil(spawn.y); while (sy < y1 && !at.has(key(sx, sy))) sy++; if (!at.has(key(sx, sy))) return { no: 'There is no floor under your start' };
    const blocks = use.map(t => { const o = {}; for (const k of ['rot', 'spd', 'rng', 'off', 'v', 'active', 'halfVariant', 'sawRange', 'sawOffset', 'sawDir', 'crumbleState', 'crumbleTimer']) if (t[k] != null) o[k] = t[k]; return [t.x - x0, t.y - y0, 1, 1, t.type, o]; });
    return { st: { id: 'mine', name: 'My course', icon: '🧱', desc: 'The course in your builder.', w, h, start: [sx - x0, sy - y0], goal: [g.x - x0, g.y - y0], sky: ['#17214a', '#46608f'], blocks, exact: true }, left: all.length - use.length - 1 };
  }

  // the little prizes at the end. players: [{ i, name, stat: { kills, deaths, wins, own, prizes, best } }]
  const newStat = () => ({ kills: 0, deaths: 0, wins: 0, own: 0, prizes: 0, best: 0 });
  function awards(players) {
    const out = [], one = (icon, name, val, text, low) => { const l = players.map(p => [p, val(p.stat)]).filter(q => q[1] > 0).sort((a, b) => low ? a[1] - b[1] : b[1] - a[1]); if (l.length && (l.length < 2 || l[0][1] !== l[1][1])) out.push({ i: l[0][0].i, icon, name, text: text(l[0][1]) }); };
    one('😈', 'Menace', s => s.kills, n => `${n} caught in traps`); one('⏱', 'Fastest', s => s.best, n => (n / 60).toFixed(1) + 's run', true); one('🤦', 'Own goal', s => s.own, n => `${n} × own trap`); one('💀', 'Crash dummy', s => s.deaths, n => `${n} deaths`); one('💰', 'Collector', s => s.prizes, n => `${n} brought home`);
    return out.slice(0, 4);
  }
  function ownerOf(by) { return by && typeof by === 'object' && by.owner != null ? by.owner : null; }

  root.PPRules = { STAGES, ITEMS, PTS, LEVELS, OX, OY, item, box, open, course, problem, place, score, sum, choose, spot, blind, rival, ownerOf, CAST, RULES, line, learn, newMem, aims, fromTiles, awards, newStat, key, put };
  if (typeof module !== 'undefined') module.exports = root.PPRules;
})(typeof window !== 'undefined' ? window : globalThis);
