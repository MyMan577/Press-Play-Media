/* Obby Builder: how the party's CPU rivals run a course.
 *
 * A small copy of the game's own movement (run, jump, wall jump, springs, ice, wind, barrels, riding platforms) that
 * steps 60 times a second, and a search over it (A*: a press every 8 steps) that finds a way to the goal through the
 * traps, whose positions at any moment gadgets.js gives. `live` then plays that plan the way a person would: a bit
 * early or late on every press, unaware of some traps until it is close, and thinking again when it has gone wrong.
 * What comes out is the track the rival is drawn along, which party.js plays back during your run.
 * No page code: tools/test_obby.js runs all of it in node.
 */
(function (root) {
  'use strict';
  const PPG = root.PPG || (typeof require !== 'undefined' ? require('./gadgets.js') : null);
  const DT = 1 / 60, W = 0.72, H = 0.92, MACRO = 8, E = 1e-6;
  // everyone's moves in a party (index.html getChar returns these through PPParty.char)
  const STATS = { speed: 1.0, jump: 0.95, maxJumps: 2, maxDashes: 0, dashRegen: 0, hp: 1 };
  const MAXV = 9.5 * STATS.speed, JUMP = 14 * STATS.jump, GRAV = 42;

  const KIND = { solid: 'solid', crumble: 'crumble', ice: 'ice', sticky: 'sticky', conveyor: 'conveyor', conveyor_l: 'conveyor_l', breakable: 'solid', drillable: 'solid', cloud: 'cloud', oneWayU: 'cloud',
    half: 'solid', spring: 'spring', bouncer: 'bouncer', trampoline: 'trampoline', mushroom: 'mushroom', angledSpringL: 'aL', angledSpringR: 'aR', spike: 'dead', thorn: 'dead', lava: 'dead', laser: 'dead', beatA: 'beat', beatB: 'beat' };
  const LAUNCH = { spring: 18, bouncer: 24, trampoline: 22, mushroom: 16 };

  // The course as the search sees it. area: { x, y, w, h, killY }, goal: { x, y }
  function Course(tiles, area, goal) {
    const M = 6, gx = area.x - M, gy = area.y - M, gw = area.w + M * 2, gh = area.h + M * 2, cell = new Array(gw * gh).fill(null);
    const env = { get: k => tiles.get(k) }, gad = [], saws = [], wells = [], fans = [], cans = [], rides = [];
    for (const t of tiles.values()) {
      const kind = KIND[t.type] || (PPG.is(t.type) && PPG.defs[t.type].solid ? 'solid' : null);
      if (kind && t.x >= gx && t.x < gx + gw && t.y >= gy && t.y < gy + gh) cell[(t.y - gy) * gw + t.x - gx] = { k: kind, tile: t, half: t.type === 'half' ? (t.halfVariant === 'top' ? 1 : 2) : 0 };
      if (PPG.is(t.type)) { const d = PPG.defs[t.type]; if (d.hz) gad.push(t); if (d.plats) rides.push(t); if (t.type === 'fan') fans.push(t); if (t.type === 'cannon') cans.push(t); }
      if (t.type === 'sawH' || t.type === 'sawV') saws.push(t);
      if ((t.type === 'blackhole' || t.type === 'magnet') && t.v === 2) wells.push(t);
    }
    const at = (x, y) => { x -= gx; y -= gy; return x < 0 || y < 0 || x >= gw || y >= gh ? null : cell[y * gw + x]; };
    // the traps at a step, worked out once and shared by every try
    const shC = [], plC = [];
    const shapes = n => { let a = shC[n]; if (!a) { a = shC[n] = []; const t = n * DT; for (const g of gad) PPG.defs[g.type].hz(g, t, env, a);
      for (const s of saws) { const R = s.sawRange || 3, q = ((t * 1.8 * PPG.spd(s) + (s.off || 0) * R) % (2 * R)), o = q > R ? 2 * R - q : q; a.push({ k: 'r', x: s.x + 0.1 + (s.type === 'sawH' ? o : 0), y: s.y + 0.1 + (s.type === 'sawV' ? o : 0), w: 0.8, h: 0.8, tile: s }); } } return a; };
    const plats = n => { let a = plC[n]; if (!a) { a = plC[n] = []; for (const r of rides) for (const p of PPG.defs[r.type].plats(r, Math.max(0, n) * DT, env)) a.push(p); } return a; };
    // how far every open cell is from the goal, round the walls: the search follows it
    const dist = new Float32Array(gw * gh).fill(1e9), q = [], gi = (goal.y - gy) * gw + goal.x - gx; dist[gi] = 0; q.push(gi);
    for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % gw, cy = (c / gw) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= gw || y >= gh) continue; const n = y * gw + x, b = cell[n];
      if (b && (b.k === 'solid' || b.k === 'ice' || b.k === 'crumble' || b.k === 'sticky' || b.k === 'conveyor' || b.k === 'conveyor_l' || b.k === 'dead')) continue; const d = dist[c] + (dx && dy ? 1.41 : 1) + (y + gy > area.y + area.h - 2 ? 1 : 0); if (d < dist[n] - 0.01) { dist[n] = d; q.push(n); } } }
    const far = (x, y) => { const cx = Math.floor(x) - gx, cy = Math.floor(y) - gy; if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return 999; const d = dist[cy * gw + cx]; if (d < 1e8) return d; return Math.abs(x - goal.x) + Math.abs(y - goal.y) + 6; };
    const linked = (x, y) => dist[(Math.floor(y) - gy) * gw + Math.floor(x) - gx] < 1e8;    // is there any open way at all?
    return { at, shapes, plats, fans, cans, wells, env, area, goal, far, linked };
  }

  const start = sp => ({ x: sp.x - W / 2, y: sp.y - H, vx: 0, vy: 0, g: true, j: 0, wall: 0, lw: 0, surf: 'n', run: 0, can: null, hold: 0, canT: 0, canId: null, pun: 0, ride: -1, dir: 1, dead: null, won: false });
  const copy = s => ({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, g: s.g, j: s.j, wall: s.wall, lw: s.lw, surf: s.surf, run: s.run, can: s.can, hold: s.hold, canT: s.canT, canId: s.canId, pun: s.pun, ride: s.ride, dir: s.dir, dead: null, won: false });
  const inside = (s, x, y) => s.x < x + 0.98 && s.x + W > x + 0.02 && s.y < y + 0.98 && s.y + H > y + 0.02;

  // One step (1/60 s), in the order the game does it. mv: -1 0 1, press: jump pressed on this step.
  // o: { ignore: Set of tiles the runner doesn't see, pad: extra care round traps, crumb: Map (only when really running) }
  function step(C, s, mv, press, n, o) {
    const t = n * DT; if (mv) s.dir = mv; if (s.pun > 0) s.pun -= DT; if (s.canT > 0) s.canT -= DT;
    // running, stopping
    let max = MAXV, fr = s.g ? 55 : 40; if (s.surf === 'ice') fr = s.g ? 1.5 : 0.5; else if (s.surf === 'sticky' && s.g) { fr = 120; max = 4.5 * STATS.speed; }
    const acc = (s.g ? 44 : 26) * STATS.speed;
    if (mv < 0) s.vx = Math.max(s.vx - acc * DT, -max); else if (mv > 0) s.vx = Math.min(s.vx + acc * DT, max);   // (holding a way caps a faster throw, as the game does)
    if (s.g && (s.surf === 'conveyor' || s.surf === 'conveyor_l')) { const d = s.surf === 'conveyor' ? 1 : -1; if (d > 0 ? s.vx < 7 : s.vx > -7) s.vx = d > 0 ? Math.min(s.vx + 1, 7) : Math.max(s.vx - 1, -7); }
    if (!mv) { const m = Math.max(0, Math.abs(s.vx) - fr * DT); s.vx = m < 0.15 ? 0 : m * Math.sign(s.vx); }
    const av = Math.abs(s.vx); if (av > max) s.vx = Math.sign(s.vx) * Math.max(max, av - (s.g ? 18 : 9) * DT);
    s.run = s.g ? (Math.abs(s.vx) >= max * 0.85 ? Math.min(s.run + 1, 10) : Math.max(0, s.run - 2)) : s.run;
    s.vy = Math.min(25, Math.max(-40, s.vy + GRAV * DT));
    // traps, wind, barrels
    const pad = o.pad || 0, b = { x: s.x - pad, y: s.y - pad, w: W + pad * 2, h: H + pad * 2 }, cx = s.x + W / 2, cy = s.y + H / 2;
    for (const w of C.wells) { const f = PPG.well(w, cx, cy); if (!f) continue; if (f.d < 0.42 + pad * 3 && w.type === 'blackhole' && !(o.ignore && o.ignore.has(w))) { s.dead = w; return; } s.vx += f.ax * DT; s.vy += f.ay * DT; }
    for (const h of C.shapes(n)) { if (o.ignore && o.ignore.has(h.tile)) continue; if (!PPG.hit(h, b)) continue; if (h.push) { if (s.pun <= 0) { s.pun = 0.35; if (h.push[0] != null) { s.vx = h.push[0]; s.last = h.tile; } s.vy = h.push[1]; s.g = false; s.can = null; s.ride = -1; } continue; } s.dead = h.tile; return; }
    for (const f of C.fans) { const a = PPG.defs.fan.push(f, cx, cy, C.env); if (a) { s.vx += a[0] * DT; s.vy += a[1] * DT; if (a[1] < 0 && s.vy < -13) s.vy = -13; } }
    if (!s.can) for (const c of C.cans) if (!(s.canT > 0 && s.canId === c) && Math.abs(cx - c.x - 0.5) < 0.62 && Math.abs(cy - c.y - 0.5) < 0.62) { s.can = c; s.hold = PPG.defs.cannon.HOLD; break; }
    if (s.can) { const c = s.can, D = PPG.defs.cannon; s.x = c.x + 0.5 - W / 2; s.y = c.y + 0.5 - H / 2; s.vx = s.vy = 0; s.g = false; s.hold -= DT; if (s.hold <= 0) { const d = D.dir(c); s.vx = d[0] * D.V; s.vy = d[1] * D.V; s.can = null; s.canT = 0.45; s.canId = c; s.j = 1; } }
    if (s.wall && !s.g && s.vy > 0 && mv === -s.wall) s.vy = Math.min(s.vy, 4) * 0.88;
    const ox = s.x, oy = s.y;
    // sideways
    s.x += s.vx * DT; s.wall = 0;
    if (!hitCells(C, s, 'x', ox, oy, t, o)) return;
    const wasG = s.g; s.y += s.vy * DT; s.g = false;
    if (!hitCells(C, s, 'y', ox, oy, t, o)) return;
    // seats and gliders
    if (s.vy >= 0 && !s.g) { const now = C.plats(n), was = n ? C.plats(n - 1) : now, foot = s.y + H; let on = -1; for (let i = 0; i < now.length; i++) { const p = now[i], q = was[i]; if (s.x + W < p.x + 0.06 || s.x > p.x + p.w - 0.06) continue; if (!(s.ride === i && Math.abs(foot - p.y) < 0.4) && !(oy + H <= q.y + 0.14 && foot >= p.y - 0.001)) continue; s.y = p.y - H; s.vy = 0; if (!p.still) s.x += p.x - q.x; land(s, 'n'); on = i; break; } s.ride = on; } else s.ride = -1;
    if (press && !s.can) {
      if (s.wall && !s.g && s.wall !== s.lw) { s.vx = s.wall * 10; s.vy = -JUMP; s.lw = s.wall; s.j = STATS.maxJumps - 1; s.surf = 'n'; s.wall = 0; s.ride = -1; }
      else if (s.j < STATS.maxJumps) { s.vy = -JUMP * (s.run >= 3 ? 1 + s.run / 10 * 0.14 : 1); s.run = 0; s.g = false; s.j++; s.ride = -1; }
    }
    if (s.y > C.area.killY) { s.dead = 'fall'; return; }
    if (s.x < C.goal.x + 1 && s.x + W > C.goal.x && s.y < C.goal.y + 1 && s.y + H > C.goal.y) s.won = true;
  }
  function land(s, surf) { s.g = true; s.vy = 0; s.j = 0; s.lw = 0; s.surf = surf; }
  // false: it died
  function hitCells(C, s, ax, ox, oy, t, o) {
    const x0 = Math.floor(s.x), x1 = Math.floor(s.x + W - E), y0 = Math.floor(s.y), y1 = Math.floor(s.y + H - E);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = C.at(x, y); if (!c) continue; const k = c.k;
      if (s.x + W <= x + E || s.x >= x + 1 - E || s.y + H <= y + E || s.y >= y + 1 - E) continue;    // (moved clear by a cell before this one)
      if (k === 'dead') { if (o.ignore && o.ignore.has(c.tile)) continue; s.dead = c.tile; return false; }
      if (k === 'crumble' && o.crumb) { const g = o.crumb.get(c.tile); if (g !== undefined && t > g + 0.5 && t < g + 3) continue; }
      if (k === 'beat' && (!PPG.beatOn(c.tile, t) || inside({ x: ox, y: oy }, x, y))) continue;
      if (k === 'cloud') { if (ax === 'y' && s.vy > 0 && oy + H <= y + 0.3) { s.y = y - H; land(s, 'n'); } continue; }
      let top = y, bot = y + 1; if (c.half) { if (c.half === 1) bot = y + 0.5; else top = y + 0.5; if (s.y + H <= top + E || s.y >= bot - E) continue; }
      if (k === 'spring' || k === 'bouncer' || k === 'trampoline' || k === 'mushroom' || k === 'aL' || k === 'aR') {
        const r = k[0] === 'a' ? 0 : (c.tile.rot || 0) & 3, F = LAUNCH[k];
        if (r === 1 || r === 3) { if (ax === 'x') { const d = r === 1 ? 1 : -1; if (d > 0 ? (s.vx <= 0 && ox >= x + 0.65) : (s.vx >= 0 && ox + W <= x + 0.35)) { s.x = d > 0 ? x + 1 : x - W; s.vx = d * F; s.vy = Math.min(s.vy, -F * 0.35); s.g = false; s.j = 0; } } }
        else if (r === 2) { if (ax === 'y' && s.vy <= 0 && oy >= y + 0.65) { s.y = y + 1; s.vy = F; } }
        else { const f = s.y + H; if (s.vy >= 0 && f <= y + 0.8 && (k !== 'mushroom' || ax === 'y')) { s.y = y - H; s.vy = F ? -F : -18; if (k === 'aL') s.vx = -18; if (k === 'aR') s.vx = 18; s.g = false; s.j = 0; } }
        continue;
      }
      if (ax === 'x') { if (s.vx > 0) { s.x = x - W; s.wall = s.g ? 0 : -1; } else if (s.vx < 0) { s.x = x + 1; s.wall = s.g ? 0 : 1; } s.vx = 0; }
      else if (s.vy > 0) { s.y = top - H; land(s, k === 'solid' || k === 'crumble' || k === 'beat' ? 'n' : k); if (k === 'crumble' && o.crumb) { const g = o.crumb.get(c.tile); if (g === undefined || t >= g + 3) o.crumb.set(c.tile, t); } }
      else if (s.vy < 0) { s.y = bot; s.vy = 0; }
    }
    return true;
  }

  // ------------------------------------------------------------------ the search
  function Heap() { const a = []; return { get size() { return a.length; },
    push(n) { let i = a.length; a.push(n); while (i) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; } a[i] = n; },
    pop() { const r = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return r; } }; }
  const ACTS = [[1, 0], [1, 1], [0, 0], [-1, 0], [-1, 1], [0, 1]];
  // A generator (yields now and then, so a caller can spread it over frames). Returns { ok, acts: [[mv, press]...], trail, n0, count }
  // o: { from, n0: a body and the step it is at (else the start), ignore, pad: how wide a berth it gives traps, noise, cap, time }
  // A person holds a direction and jumps when needed, so changing one's mind costs: otherwise the shortest way is full of twitches.
  function* plan(C, sp, o) {
    o = o || {}; const cap = o.cap || 26000, n0 = o.n0 || 0, limit = n0 + (o.time || 30) * 60, rnd = o.rnd || Math.random, noise = o.noise || 0, SO = { ignore: o.ignore, pad: o.pad == null ? 0.1 : o.pad };
    const s0 = o.from ? copy(o.from) : start(sp), open = Heap(), seen = new Set(), h = s => C.far(s.x + W / 2, s.y + H / 2) / 9.5 * 1.7;
    const first = { s: s0, n: n0, up: null, a: o.held ? [o.held, 0] : null, c: 0, f: h(s0) }; let best = first, bh = first.f, count = 0; open.push(first);
    while (open.size && count < cap) {
      const N = open.pop(); count++; if (count % 100 === 0) yield count;
      if (N.n > limit) continue;
      for (const a of ACTS) {
        const p = N.s; if (a[1] && !(p.j < STATS.maxJumps || p.wall)) continue; if (p.can && a !== ACTS[2]) continue;
        const s = copy(p); let i = 0; for (; i < MACRO; i++) { step(C, s, a[0], a[1] && i === 0, N.n + i, SO); if (s.dead || s.won) break; }
        if (s.dead) continue; const was = N.a ? N.a[0] : a[0], c = N.c + (a[0] !== was ? (a[0] && was ? 0.16 : 0.06) : 0) + (a[1] ? 0.05 : 0), M = { s, n: N.n + i, up: N, a, c, f: 0 };
        if (s.won) return done(M, true);
        const key = Math.round(s.x * 2) + ',' + Math.round(s.y * 2) + ',' + Math.round(s.vx / 4) + ',' + Math.round(s.vy / 6) + ',' + s.j + (s.g ? 'g' : '') + ',' + ((M.n / 20) | 0);
        if (seen.has(key)) continue; seen.add(key);
        const hh = h(s); M.f = (M.n - n0) * DT + c + hh + (noise ? rnd() * noise : 0); if (hh < bh && (s.g || s.wall)) { bh = hh; best = M; } open.push(M);
      }
    }
    return done(best, false);
    function done(n, ok) { const acts = [], trail = []; for (; n && n.up; n = n.up) { acts.push(n.a); trail.push(n.s); } return { ok, acts: acts.reverse(), trail: trail.reverse(), n0, delay: n0, count }; }
  }

  // Run the inputs through the course as it really is. frames: [x, y, vx, vy, flags] per step
  // (flags: 1 on the ground, 2 facing left, 4 sliding on a wall). end: { won, tick, by (the tile that got it, 'fall', 'time') }
  function perform(C, sp, P, limit) {
    const s = start(sp), frames = [], o = { crumb: new Map() }, max = (limit || 45) * 60; let last = null, lastAt = -999, prize = false;
    const pz = []; for (const t of C.tiles || []) if (t.type === 'prize') pz.push(t);
    for (let n = 0; n < max; n++) {
      let mv = 0, pr = 0; const i = n - P.delay;
      if (i >= 0) { const a = P.acts[(i / MACRO) | 0]; if (a) { mv = a[0]; pr = a[1] && i % MACRO === 0; } else { mv = C.goal.x > s.x ? 1 : -1; pr = i % 26 === 0; if (n > P.delay + P.acts.length * MACRO + 420) return { frames, end: { won: false, tick: n, by: 'time', prize } }; } }
      s.last = null; step(C, s, mv, pr, n, o); if (s.last) { last = s.last; lastAt = n; }
      for (const t of pz) if (!t._bot && Math.abs(s.x + W / 2 - t.x - 0.5) < 0.8 && Math.abs(s.y + H / 2 - t.y - 0.5) < 0.9) prize = true;
      frames.push([s.x, s.y, s.vx, s.vy, (s.g ? 1 : 0) | (s.dir < 0 ? 2 : 0) | (s.wall && !s.g && s.vy > 0 ? 4 : 0)]);
      if (s.dead) return { frames, end: { won: false, tick: n, by: s.dead === 'fall' && n - lastAt < 150 ? last : s.dead, prize } };
      if (s.won) return { frames, end: { won: true, tick: n, by: null, prize } };
    }
    return { frames, end: { won: false, tick: max, by: 'time', prize } };
  }
  // A run the way a person does it. It has a plan, but its thumbs are never exactly on time, so it drifts from the plan,
  // notices a moment later and thinks again from wherever it is by then. Sometimes that is too late.
  // o: { hand: how many steps off its presses are, react: steps to notice something is wrong, ignore: Set of traps it hasn't
  //      noticed, notice: the chance it spots one when it is close and thinks again, pad, noise, delay, cap, rnd, prize: a Course whose goal is the prize }
  function* live(C, sp, o) {
    const rnd = o.rnd || Math.random, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.2, s = start(sp), frames = [], crumb = { crumb: new Map() }, max = (o.limit || 45) * 60, blind = new Set(o.ignore || []);
    const pz = (C.tiles || []).filter(t => t.type === 'prize'); let want = o.prize || null, prize = false, last = null, lastAt = -999, P = null, lag = [], due = -1, thinks = 0, held = 0, ok = false, stuck = 0;
    const late = k => { if (lag[k] === undefined) { const a = P.acts[k], b = P.acts[k - 1]; lag[k] = a && b && (a[1] || a[0] !== b[0]) ? Math.max(-5, Math.min(6, Math.round(gauss() * o.hand))) : 0; } return lag[k]; };
    const end = (won, tick, by) => ({ frames, ok, thinks, end: { won, tick, by, prize } });
    for (let n = 0; n < max; n++) {
      if (n >= o.delay && (!P || n === due) && thinks < 14) {
        if (P) for (const t of [...blind]) if (Math.hypot(t.x - s.x, t.y - s.y) < 6 && rnd() < o.notice) blind.delete(t);
        due = -1; thinks++; const O = { from: s, n0: n, held, ignore: blind, pad: o.pad, noise: o.noise, rnd, cap: thinks > 1 ? o.cap * 0.5 : o.cap };
        let Q = null; if (want) { Q = yield* plan(want, sp, Object.assign({}, O, { cap: o.cap * 0.5 })); if (!Q.ok) { want = null; Q = null; } }
        if (!Q) { Q = yield* plan(C, sp, O); if (!Q.ok && Q.acts.length < 4) { const Z = yield* plan(C, sp, Object.assign({}, O, { pad: 0.02 })); if (Z.ok || Z.acts.length > Q.acts.length) Q = Z; } }
        P = Q; lag = []; ok = ok || P.ok; stuck = P.acts.length ? 0 : stuck + 1;
      }
      let mv = 0, pr = 0;
      if (P) {
        const i = n - P.n0, k = (i / MACRO) | 0, q = i % MACRO;
        if (k < P.acts.length) {
          const L = late(k), N = k + 1 < P.acts.length ? late(k + 1) : 0, a = P.acts[k], z = P.acts[k + 1], b = P.acts[k - 1];
          if (N < 0 && q >= MACRO + N) { mv = z[0]; pr = z[1] && q === MACRO + N; } else if (L > 0 && q < L) mv = b[0]; else { mv = a[0]; pr = a[1] && L >= 0 && q === L; }
          if (q === 0 && k > 0 && due < 0) { const e = P.trail[k - 1], d = Math.abs(e.x - s.x) + Math.abs(e.y - s.y); if (d > 0.5 || (e.g !== s.g && d > 0.25)) due = n + Math.max(2, Math.round(o.react * (0.6 + rnd() * 0.8))); }
        } else if (thinks < 14 && stuck < 3) { if (due < 0) due = n + 1 + (stuck ? 20 : 0); mv = held; }
        else { mv = C.goal.x > s.x ? 1 : -1; pr = i % 26 === 0; if (thinks >= 14 && i > P.acts.length * MACRO + 300) return end(false, n, 'time'); }   // out of ideas: runs at it
      }
      held = mv; s.last = null; step(C, s, mv, pr, n, crumb); if (s.last) { last = s.last; lastAt = n; if (due < 0) due = n + Math.round(o.react * 1.5); }
      if (!prize) for (const t of pz) if (Math.abs(s.x + W / 2 - t.x - 0.5) < 0.8 && Math.abs(s.y + H / 2 - t.y - 0.5) < 0.9) { prize = true; if (want) { want = null; due = n + 4; } }
      frames.push([s.x, s.y, s.vx, s.vy, (s.g ? 1 : 0) | (s.dir < 0 ? 2 : 0) | (s.wall && !s.g && s.vy > 0 ? 4 : 0) | (prize ? 8 : 0)]);
      if (s.dead) return end(false, n, s.dead === 'fall' && n - lastAt < 150 ? last : s.dead);    // (knocked into a pit: the glove's doing)
      if (s.won) return end(true, n, null);
    }
    return end(false, max, 'time');
  }
  const run = gen => { let r; do r = gen.next(); while (!r.done); return r.value; };
  root.PPBot = { STATS, W, H, DT, Course, start, step, plan, perform, live, run };
  if (typeof module !== 'undefined') module.exports = root.PPBot;
})(typeof window !== 'undefined' ? window : globalThis);
