/* Obby Builder: GADGETS. The moving traps and machines, and the look of the classic blocks.
 *
 * Every gadget is ONE placed tile. Where its moving parts are is a pure function of a clock (PPG.clock, seconds since
 * the run began), never of saved state. So a trap's timing is the same on every try and can be learned, the picture
 * and the hitbox can't drift apart, and party.js can plan a rival's run through the very same traps ahead of time.
 *
 *   defs[type].hz(tile, t, env, out)   pushes the shapes that hurt (or push) at time t
 *   defs[type].plats(tile, t)          one-way platforms at time t: [{ x, y, w }]
 *   defs[type].body(c, tile, t, env)   the part that sits in the cell (c is at the cell's top-left, a cell is T wide)
 *   defs[type].fx(c, tile, t, env)     the parts that reach out of the cell, same origin
 *
 * A tile's own settings (the 🎛️ Tune tool): spd 0..2 slow / normal / fast, rng 0..2 short / normal / long,
 * off 0..0.75 how far into its cycle it starts. rot 0 ↑ 1 → 2 ↓ 3 ← unless the gadget says otherwise.
 * Loaded before the game's main script, which reads the lists below. No page code in here: tools/test_obby.js runs it.
 */
(function (root) {
  'use strict';
  const T = 40, PI2 = Math.PI * 2;
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const SPD = [0.6, 1, 1.6];
  const spd = t => SPD[t.spd == null ? 1 : t.spd] || 1;
  const pick = (t, a) => a[t.rng == null ? 1 : t.rng] || a[1];
  const mod1 = v => v - Math.floor(v);
  const cyc = (t, now, per) => mod1(now * spd(t) / per + (t.off || 0)) * per;     // seconds into this cycle (at normal speed)
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ease = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);

  // what an arrow, a beam, a flame or a fan's wind stops at
  const STOPS = new Set(['solid', 'ice', 'crumble', 'breakable', 'sticky', 'conveyor', 'conveyor_l', 'drillable', 'faker', 'bridge', 'half', 'sand', 'oily', 'mirror',
    'slopeUp', 'slopeDown', 'spring', 'bouncer', 'trampoline', 'mushroom', 'angledSpringL', 'angledSpringR', 'bomber']);
  const defs = {};
  const PPG = root.PPG = { T, defs, clock: 0, run: 0, ver: 0, STOPS, lastHit: null };

  // how many free cells there are from a cell in a direction, before something solid
  let rcVer = -1, rcEnv = null, rc = new Map();
  function reach(env, x, y, dx, dy, max) {
    if (rcVer !== PPG.ver || rcEnv !== env) { rc.clear(); rcVer = PPG.ver; rcEnv = env; }
    const k = x + ',' + y + ',' + dx + ',' + dy + ',' + max; let n = rc.get(k);
    if (n === undefined) {
      for (n = 0; n < max; n++) { const t = env.get((x + dx * (n + 1)) + ',' + (y + dy * (n + 1))); if (t && STOPS.has(t.type)) break; }
      rc.set(k, n);
    }
    return n;
  }
  PPG.reach = reach;

  // ------------------------------------------------------------------ shapes: 'r' box, 'c' circle, 's' a thick line
  function circleBox(cx, cy, r, b) { const dx = cx - clamp(cx, b.x, b.x + b.w), dy = cy - clamp(cy, b.y, b.y + b.h); return dx * dx + dy * dy < r * r; }
  PPG.hit = function (s, b) {
    if (s.k === 'r') return s.x < b.x + b.w && s.x + s.w > b.x && s.y < b.y + b.h && s.y + s.h > b.y;
    if (s.k === 'c') return circleBox(s.x, s.y, s.r, b);
    const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), n = Math.max(1, Math.ceil(L / 0.22));
    if (Math.max(s.x1, s.x2) + s.r < b.x || Math.min(s.x1, s.x2) - s.r > b.x + b.w || Math.max(s.y1, s.y2) + s.r < b.y || Math.min(s.y1, s.y2) - s.r > b.y + b.h) return false;
    for (let i = 0; i <= n; i++) { const f = i / n; if (circleBox(s.x1 + (s.x2 - s.x1) * f, s.y1 + (s.y2 - s.y1) * f, s.r, b)) return true; }
    return false;
  };

  // ------------------------------------------------------------------ drawing helpers
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function fillR(c, col, x, y, w, h, r) { c.fillStyle = col; rr(c, x, y, w, h, r || 0); c.fill(); }
  function dot(c, col, x, y, r) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
  function line(c, col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  function poly(c, col, pts) { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); }
  // draw with the cell turned so that "up" is the way it points
  function turned(c, rot, fn) { c.save(); c.translate(T / 2, T / 2); c.rotate(rot * Math.PI / 2); fn(); c.restore(); }
  const INK = '#1d2136';
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // a wooden or metal housing most machines sit in
  function housing(c, a, b, ink) {
    fillR(c, ink || INK, 0, 0, T, T, 9); fillR(c, a, 2, 2, T - 4, T - 4, 7);
    c.fillStyle = b; rr(c, 2, T * 0.55, T - 4, T * 0.45 - 2, [0, 0, 7, 7]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, 5, 4, T - 10, 3, 2); c.fill();
    for (const [x, y] of [[7, 9], [T - 7, 9], [7, T - 7], [T - 7, T - 7]]) dot(c, 'rgba(0,0,0,.35)', x, y, 1.8);
  }
  function blade(c, x, y, r, a, col, teeth) {
    c.save(); c.translate(x, y); c.rotate(a);
    const n = teeth || 10;
    c.fillStyle = INK; c.beginPath();
    for (let i = 0; i < n; i++) { const a0 = i / n * PI2, a1 = (i + 0.62) / n * PI2; c.lineTo(Math.cos(a0) * (r + 1.8), Math.sin(a0) * (r + 1.8)); c.lineTo(Math.cos(a1) * r * 0.76, Math.sin(a1) * r * 0.76); }
    c.closePath(); c.fill();
    c.fillStyle = col || '#d7deea'; c.beginPath();
    for (let i = 0; i < n; i++) { const a0 = i / n * PI2, a1 = (i + 0.62) / n * PI2; c.lineTo(Math.cos(a0) * r * 0.93, Math.sin(a0) * r * 0.93); c.lineTo(Math.cos(a1) * r * 0.68, Math.sin(a1) * r * 0.68); }
    c.closePath(); c.fill();
    dot(c, '#8e99b0', 0, 0, r * 0.42); dot(c, INK, 0, 0, r * 0.18);
    c.restore();
  }
  function chain(c, x1, y1, x2, y2, col) {
    const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / 8));
    line(c, INK, 6, [[x1, y1], [x2, y2]]); line(c, col || '#9aa5bd', 2.6, [[x1, y1], [x2, y2]]);
    for (let i = 1; i < n; i++) dot(c, INK, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 1.6);
  }
  function plank(c, x, y, w, h, col, col2) { fillR(c, INK, x, y, w, h, 5); fillR(c, col, x + 2, y + 2, w - 4, h - 4, 3.5); c.fillStyle = col2; c.fillRect(x + 4, y + h - 5.5, w - 8, 2.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 5, y + 3, w - 10, 1.8); }

  // ------------------------------------------------------------------ the gadgets
  // CROSSBOW: a bolt every couple of seconds
  const XB = { per: 2.2, at: 0.35, v: 13, len: 0.8 };
  function bolts(tile, t, env, fn) {
    const [dx, dy] = DIR[tile.rot & 3 || 0], max = pick(tile, [7, 14, 24]), n = reach(env, tile.x, tile.y, dx, dy, max), P = XB.per / spd(tile);
    const kNow = Math.floor(t / P + (tile.off || 0) - XB.at);
    for (let k = kNow; k >= 0 && k > kNow - 8; k--) {
      const t0 = (k + XB.at - (tile.off || 0)) * P; if (t0 < 0) break;
      const d = (t - t0) * XB.v; if (d > n + 0.35) break;                       // (into the wall it hits, then gone)
      const hx = tile.x + 0.5 + dx * (0.45 + d), hy = tile.y + 0.5 + dy * (0.45 + d), l = Math.min(XB.len, d + 0.1);
      fn(hx, hy, dx, dy, l, k);
    }
  }
  defs.crossbow = {
    label: 'Crossbow', color: '#b9803f', solid: true, tune: ['spd', 'rng', 'off'], die: '🏹 Shot by a crossbow!',
    hz(tile, t, env, out) { bolts(tile, t, env, (x, y, dx, dy, l) => out.push({ k: 's', x1: x - dx * l, y1: y - dy * l, x2: x, y2: y, r: 0.09, tile })); },
    body(c, tile, t) {
      const q = cyc(tile, t, XB.per) / XB.per, load = q < XB.at ? q / XB.at : Math.max(0, 1 - (q - XB.at) * 9);
      housing(c, '#c68b4a', '#a06c34');
      turned(c, tile.rot || 0, () => {
        line(c, INK, 7, [[0, 12], [0, -13]]); line(c, '#7a4e22', 4, [[0, 12], [0, -13]]);
        const by = -9, sy = by + 3 + load * 12;
        line(c, '#f1e3c4', 1.6, [[-14, by + 5], [0, sy], [14, by + 5]]);
        c.strokeStyle = INK; c.lineWidth = 6.5; c.beginPath(); c.moveTo(-14, by + 5); c.quadraticCurveTo(0, by - 9, 14, by + 5); c.stroke();
        c.strokeStyle = '#e8b45c'; c.lineWidth = 3.5; c.stroke();
        if (load > 0.15) { line(c, '#f6f1e4', 2.4, [[0, sy], [0, sy - 15]]); poly(c, '#dfe6f2', [[-3.4, sy - 13], [0, sy - 20], [3.4, sy - 13]]); }
      });
    },
    fx(c, tile, t, env) {
      bolts(tile, t, env, (x, y, dx, dy, l) => {
        c.save(); c.translate((x - tile.x) * T, (y - tile.y) * T); c.rotate(Math.atan2(dy, dx)); const L = l * T;
        line(c, INK, 5, [[-L, 0], [-5, 0]]); line(c, '#f3e2bd', 2.4, [[-L, 0], [-5, 0]]);
        poly(c, INK, [[-9, -6.5], [3, 0], [-9, 6.5]]); poly(c, '#e8eefc', [[-7, -3.8], [0, 0], [-7, 3.8]]);
        poly(c, '#ff6b6b', [[-L - 3, -4.5], [-L + 7, 0], [-L - 3, 4.5], [-L, 0]]);
        c.restore();
      });
    },
  };

  // FLAMETHROWER: a puff of warning, then a tongue of fire
  const FL = { per: 2.8, warn: 1.2, on: 1.55, end: 2.65 };
  function flameLen(tile, t, env) {
    const [dx, dy] = DIR[tile.rot & 3 || 0], n = reach(env, tile.x, tile.y, dx, dy, pick(tile, [2, 3, 5])), s = cyc(tile, t, FL.per);
    if (s < FL.on || s > FL.end) return { s, len: 0, n };
    return { s, n, len: n * Math.min(1, (s - FL.on) / 0.14, (FL.end - s) / 0.12) };
  }
  defs.flamer = {
    label: 'Flame Jet', color: '#ff7a2f', solid: true, tune: ['spd', 'rng', 'off'], die: '🔥 Toasted!',
    hz(tile, t, env, out) {
      const f = flameLen(tile, t, env); if (f.len < 0.3) return;
      const [dx, dy] = DIR[tile.rot & 3 || 0], x = tile.x + 0.5, y = tile.y + 0.5;
      out.push({ k: 's', x1: x + dx * 0.75, y1: y + dy * 0.75, x2: x + dx * (0.3 + f.len), y2: y + dy * (0.3 + f.len), r: 0.24, tile, hot: true });
    },
    body(c, tile, t) {
      const s = cyc(tile, t, FL.per), hot = s > FL.warn ? 1 : s / FL.warn * 0.4;
      housing(c, '#5d6785', '#434b66');
      turned(c, tile.rot || 0, () => {
        fillR(c, INK, -9, -T / 2, 18, 13, 3); fillR(c, '#2b2f45', -6.5, -T / 2 + 2, 13, 9, 2);
        c.globalAlpha = hot; fillR(c, '#ffb347', -5, -T / 2 + 2, 10, 5, 2); c.globalAlpha = 1;
        dot(c, INK, 0, 7, 9.5); dot(c, '#e4483b', 0, 7, 7.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-2.2, 4.4, 2.4, 0, PI2); c.fill();
      });
    },
    fx(c, tile, t, env) {
      const f = flameLen(tile, t, env);
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2);
      if (f.s > FL.warn && f.s < FL.on && f.n) for (let i = 0; i < 3; i++) { const q = mod1(t * 5 + i / 3); dot(c, 'rgba(255,190,90,' + (0.8 - q * 0.8) + ')', Math.sin(t * 30 + i * 2) * 3, -T / 2 - q * 13, 3.4 - q * 2); }
      if (f.len > 0) {
        const L = (f.len - 0.2) * T, y0 = -T / 2 + 3;
        for (const [w, col] of [[13, '#ff4a1f'], [9, '#ff9a2b'], [4.6, '#fff0a8']]) {
          c.fillStyle = col; c.beginPath(); c.moveTo(-w * 0.45, y0);
          const n = 7; for (let i = 1; i <= n; i++) c.lineTo(-w * (0.55 + 0.5 * Math.sin(i / n * 2.6)) - Math.sin(t * 34 + i * 1.9) * 2.4, y0 - L * i / n * (w > 12 ? 1 : w > 8 ? 0.9 : 0.72));
          for (let i = n; i >= 1; i--) c.lineTo(w * (0.55 + 0.5 * Math.sin(i / n * 2.6)) + Math.sin(t * 31 + i * 2.3) * 2.4, y0 - L * i / n * (w > 12 ? 1 : w > 8 ? 0.9 : 0.72));
          c.lineTo(w * 0.45, y0); c.closePath(); c.fill();
        }
      }
      c.restore();
    },
  };

  // SWINGING AXE: hangs from its block
  const axeAng = (tile, t) => { const base = Math.PI / 2 + (tile.rot || 0) * Math.PI / 2; return base + 1.2 * Math.sin((t * spd(tile) / 2.5 + (tile.off || 0)) * PI2); };
  defs.axe = {
    label: 'Swinging Axe', color: '#cfd6e6', solid: true, tune: ['spd', 'rng', 'off'], icons: ['↓', '←', '↑', '→'], die: '🪓 Chopped!',
    len: tile => pick(tile, [2, 3, 4.2]),
    hz(tile, t, env, out) {
      const a = axeAng(tile, t), L = this.len(tile), x = tile.x + 0.5, y = tile.y + 0.5, cx = Math.cos(a), cy = Math.sin(a);
      out.push({ k: 's', x1: x + cx * (L - 0.1) - cy * 0.5, y1: y + cy * (L - 0.1) + cx * 0.5, x2: x + cx * (L - 0.1) + cy * 0.5, y2: y + cy * (L - 0.1) - cx * 0.5, r: 0.24, tile });
    },
    body(c) { housing(c, '#8a93ab', '#6b748d'); dot(c, INK, T / 2, T / 2, 10); dot(c, '#e8b45c', T / 2, T / 2, 7.5); dot(c, INK, T / 2, T / 2, 2.6); },
    fx(c, tile, t) {
      const L = this.len(tile) * T;
      c.save(); c.translate(T / 2, T / 2); c.rotate(axeAng(tile, t) - Math.PI / 2);
      line(c, INK, 7.5, [[0, 0], [0, L - 8]]); line(c, '#9a6a3a', 4.2, [[0, 0], [0, L - 8]]); dot(c, INK, 0, 0, 5); dot(c, '#e8b45c', 0, 0, 3);
      c.fillStyle = INK; c.beginPath(); c.moveTo(-9, L - 19); c.quadraticCurveTo(-27, L - 22, -31, L - 8); c.quadraticCurveTo(0, L + 22, 31, L - 8); c.quadraticCurveTo(27, L - 22, 9, L - 19); c.closePath(); c.fill();
      c.fillStyle = '#c3ccde'; c.beginPath(); c.moveTo(-8, L - 16); c.quadraticCurveTo(-24, L - 18, -27, L - 8); c.quadraticCurveTo(0, L + 17, 27, L - 8); c.quadraticCurveTo(24, L - 18, 8, L - 16); c.closePath(); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-26, L - 7); c.quadraticCurveTo(0, L + 16, 26, L - 7); c.stroke();
      c.restore();
    },
  };

  // SPINNER: two spiked arms round a hub. rot 0 clockwise, 2 the other way
  const spinAng = (tile, t) => ((tile.rot || 0) === 2 ? -1 : 1) * t * spd(tile) * 1.7 + (tile.off || 0) * Math.PI;
  defs.spinner = {
    label: 'Spinner', color: '#ef5da8', solid: true, tune: ['spd', 'rng', 'off'], turns: [0, 2], icons: ['↻', '', '↺'], die: '🌀 Batted by a spinner!',
    len: tile => pick(tile, [1.5, 2.2, 3.2]),
    hz(tile, t, env, out) {
      const a = spinAng(tile, t), L = this.len(tile), x = tile.x + 0.5, y = tile.y + 0.5;
      for (const s of [1, -1]) out.push({ k: 's', x1: x + Math.cos(a) * 0.75 * s, y1: y + Math.sin(a) * 0.75 * s, x2: x + Math.cos(a) * L * s, y2: y + Math.sin(a) * L * s, r: 0.17, tile });
    },
    body(c) { housing(c, '#ef6fb0', '#c44a8b'); },
    fx(c, tile, t) {
      const L = this.len(tile) * T; c.save(); c.translate(T / 2, T / 2); c.rotate(spinAng(tile, t));
      line(c, INK, 12, [[-L, 0], [L, 0]]); line(c, '#f7d046', 8, [[-L, 0], [L, 0]]);
      c.save(); rr(c, -L - 4, -4, L * 2 + 8, 8, 4); c.clip(); c.fillStyle = '#2b2f45'; for (let x = -L - 8; x < L + 8; x += 14) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 6, -4); c.lineTo(x + 12, -4); c.lineTo(x + 6, 4); c.fill(); } c.restore();
      for (const s of [1, -1]) blade(c, L * s, 0, 9, t * 9, '#e9eef8', 8);
      dot(c, INK, 0, 0, 9); dot(c, '#fff', 0, 0, 6.5); dot(c, INK, 0, 0, 2.2); c.restore();
    },
  };

  // STOMPER: a spiked weight that drops
  const ST = { per: 2.6, shake: 1.05, drop: 1.4, down: 1.54, up: 1.95 };
  function stompAt(tile, t, env) {
    const [dx, dy] = DIR[((tile.rot || 0) + 2) & 3], n = Math.max(1, reach(env, tile.x, tile.y, dx, dy, pick(tile, [2, 4, 7]))), s = cyc(tile, t, ST.per), far = Math.max(0, n - 1);
    let d = 0;
    if (s >= ST.drop && s < ST.down) { const q = (s - ST.drop) / (ST.down - ST.drop); d = far * q * q; } else if (s >= ST.down && s < ST.up) d = far; else if (s >= ST.up) d = far * (1 - ease((s - ST.up) / (ST.per - ST.up)));
    return { dx, dy, d, s, open: reach(env, tile.x, tile.y, dx, dy, 1) > 0 };
  }
  defs.stomper = {
    label: 'Stomper', color: '#7d879f', solid: true, tune: ['spd', 'rng', 'off'], icons: ['↓', '←', '↑', '→'], die: '🔨 Flattened!',
    hz(tile, t, env, out) {
      const q = stompAt(tile, t, env); if (!q.open) return;
      out.push({ k: 'r', x: tile.x + q.dx * (1 + q.d) + 0.1, y: tile.y + q.dy * (1 + q.d) + 0.1, w: 0.8, h: 0.8, tile });
    },
    body(c, tile) { housing(c, '#6d7690', '#525a73'); turned(c, tile.rot || 0, () => { fillR(c, INK, -10, 8, 20, 12, 3); fillR(c, '#39405a', -7, 10, 14, 10, 2); }); },
    fx(c, tile, t, env) {
      const q = stompAt(tile, t, env); if (!q.open) return;
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2);
      const j = q.s > ST.shake && q.s < ST.drop ? Math.sin(t * 70) * 1.8 : 0, y = (1 + q.d) * T;
      line(c, INK, 11, [[0, T / 2 - 2], [0, y - 12]]); line(c, '#aab4c8', 6.5, [[0, T / 2 - 2], [0, y - 12]]);
      c.translate(j, y);
      for (let i = -1; i <= 1; i++) { poly(c, INK, [[i * 12 - 7.5, 9], [i * 12, 22], [i * 12 + 7.5, 9]]); poly(c, '#eef2fa', [[i * 12 - 4.6, 9], [i * 12, 17.5], [i * 12 + 4.6, 9]]); }
      fillR(c, INK, -19, -17, 38, 28, 7); fillR(c, '#e4554a', -16.5, -14.5, 33, 23, 5); c.fillStyle = '#b73a35'; rr(c, -16.5, 0, 33, 8.5, [0, 0, 5, 5]); c.fill();
      fillR(c, '#fff', -11, -9, 7, 8, 3); fillR(c, '#fff', 4, -9, 7, 8, 3); dot(c, INK, -7, -4.2, 2); dot(c, INK, 7, -4.2, 2); line(c, INK, 2.4, [[-13, -13], [-4, -9.5]]); line(c, INK, 2.4, [[13, -13], [4, -9.5]]);
      c.restore();
    },
  };

  // BOXING GLOVE: harmless on its own. What it knocks you into isn't
  const GL = { per: 2, wind: 1.1, hit: 1.4, out: 1.5, hold: 1.68, back: 1.95 };
  function gloveAt(tile, t, env) {
    const [dx, dy] = DIR[tile.rot & 3 || 0], n = reach(env, tile.x, tile.y, dx, dy, pick(tile, [1, 2, 3])), s = cyc(tile, t, GL.per);
    const e = s < GL.hit ? 0 : s < GL.out ? (s - GL.hit) / (GL.out - GL.hit) : s < GL.hold ? 1 : s < GL.back ? 1 - (s - GL.hold) / (GL.back - GL.hold) : 0;
    return { dx, dy, s, e: e * n, live: s >= GL.hit && s < GL.hold && n > 0 };
  }
  defs.glove = {
    label: 'Boxing Glove', color: '#e5383b', solid: true, tune: ['spd', 'rng', 'off'],
    hz(tile, t, env, out) {
      const g = gloveAt(tile, t, env); if (!g.live) return;
      const x = tile.x + g.dx * g.e, y = tile.y + g.dy * g.e;
      out.push({ k: 'r', x: x + 0.12, y: y + 0.12, w: 0.76, h: 0.76, tile, push: [g.dx * 19, g.dy ? g.dy * 19 : -7] });
    },
    body(c, tile) { housing(c, '#4d83d6', '#3563ab'); turned(c, tile.rot || 0, () => { fillR(c, INK, -12, -T / 2, 24, 15, 4); fillR(c, '#243250', -9, -T / 2 + 2, 18, 11, 3); }); },
    fx(c, tile, t, env) {
      const g = gloveAt(tile, t, env), w = g.s > GL.wind && g.s < GL.hit ? Math.sin(t * 60) * 1.4 : 0;
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2);
      const y = -g.e * T - 3; if (g.e > 0.05) { const n = Math.max(3, Math.round(g.e * 5)), p = []; for (let i = 0; i <= n; i++) p.push([i % 2 ? 7 : -7, -T / 2 + 6 + (y + 6 + T / 2 - 6) * i / n]); line(c, INK, 5.5, p); line(c, '#d9e0ee', 2.6, p); }
      c.translate(w, y);
      fillR(c, INK, -11, 2, 22, 11, 3); fillR(c, '#fff', -8.5, 4, 17, 6.5, 2);
      c.fillStyle = INK; c.beginPath(); c.ellipse(1, -6, 16.5, 13.5, 0, 0, PI2); c.fill(); dot(c, INK, -12, -2, 7.6);
      c.fillStyle = '#ef3e46'; c.beginPath(); c.ellipse(1, -6, 14, 11, 0, 0, PI2); c.fill(); dot(c, '#ef3e46', -12, -2, 5.2);
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(5, -11, 5.5, 2.8, -0.2, 0, PI2); c.fill();
      c.restore();
    },
  };

  // LASER EMITTER: a beam to the first wall, on and off
  const BM = { per: 3, warn: 1.15, on: 1.55 };
  function beamAt(tile, t, env) { const [dx, dy] = DIR[tile.rot & 3 || 0]; return { dx, dy, n: reach(env, tile.x, tile.y, dx, dy, pick(tile, [4, 9, 20])), s: cyc(tile, t, BM.per) }; }
  defs.beam = {
    label: 'Laser Beam', color: '#ff2e63', solid: true, tune: ['spd', 'rng', 'off'], die: '⚡ Zapped by a laser beam!',
    hz(tile, t, env, out) { const b = beamAt(tile, t, env); if (b.s < BM.on || !b.n) return; const x = tile.x + 0.5, y = tile.y + 0.5; out.push({ k: 's', x1: x + b.dx * 0.5, y1: y + b.dy * 0.5, x2: x + b.dx * (b.n + 0.5), y2: y + b.dy * (b.n + 0.5), r: 0.1, tile, hot: true }); },
    body(c, tile, t) {
      const s = cyc(tile, t, BM.per); housing(c, '#3f4766', '#2f3550');
      turned(c, tile.rot || 0, () => { poly(c, INK, [[-13, -4], [-8, -T / 2], [8, -T / 2], [13, -4]]); poly(c, '#7f8bb0', [[-9.5, -6], [-6, -T / 2 + 2], [6, -T / 2 + 2], [9.5, -6]]); dot(c, INK, 0, 5, 10); dot(c, s > BM.on ? '#ff2e63' : s > BM.warn ? (Math.sin(t * 40) > 0 ? '#ff2e63' : '#5b2140') : '#5b2140', 0, 5, 7.6); dot(c, 'rgba(255,255,255,.55)', -2.4, 2.4, 2); });
    },
    fx(c, tile, t, env) {
      const b = beamAt(tile, t, env); if (b.s < BM.warn || !b.n) return;
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2); const y0 = -T / 2, y1 = -T / 2 - b.n * T;
      if (b.s < BM.on) { c.setLineDash([5, 7]); line(c, 'rgba(255,60,110,.55)', 1.6, [[0, y0], [0, y1]]); c.setLineDash([]); }
      else { const w = 1 + 0.25 * Math.sin(t * 50); line(c, 'rgba(255,46,99,.28)', 15 * w, [[0, y0], [0, y1]]); line(c, '#ff2e63', 7 * w, [[0, y0], [0, y1]]); line(c, '#ffe3ec', 2.6, [[0, y0], [0, y1]]); dot(c, 'rgba(255,190,210,.9)', 0, y1, 6 * w); }
      c.restore();
    },
  };

  // BUZZ BLOCK: a solid block with a saw running round its edge
  function buzzAt(tile, t) { const q = mod1((t * spd(tile) * ((tile.rot || 0) === 2 ? -1 : 1)) / 2.1 + (tile.off || 0)) * 4, s = Math.floor(q), f = q - s; const p = [[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][s]; return [tile.x + p[0], tile.y + p[1]]; }
  defs.buzz = {
    label: 'Buzz Block', color: '#e0a13a', solid: true, tune: ['spd', 'off'], turns: [0, 2], icons: ['↻', '', '↺'], die: '🪚 Buzzed!',
    hz(tile, t, env, out) { const p = buzzAt(tile, t); out.push({ k: 'c', x: p[0], y: p[1], r: 0.36, tile }); },
    body(c) { fillR(c, INK, 0, 0, T, T, 7); fillR(c, '#f0b44a', 2, 2, T - 4, T - 4, 5); fillR(c, INK, 7, 7, T - 14, T - 14, 4); fillR(c, '#c88a2c', 9, 9, T - 18, T - 18, 3); line(c, INK, 3, [[14, 14], [T - 14, T - 14]]); line(c, INK, 3, [[T - 14, 14], [14, T - 14]]); },
    fx(c, tile, t) { const p = buzzAt(tile, t); blade(c, (p[0] - tile.x) * T, (p[1] - tile.y) * T, 14, t * 14, '#e3e9f5', 10); },
  };

  // BARREL CANNON: hop in, and it fires you the way it points (8 ways)
  const D8 = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return [Math.sin(a), -Math.cos(a)]; });
  defs.cannon = {
    label: 'Barrel Cannon', color: '#a0642e', solid: false, dirs: 8, icons: ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'], V: 22, HOLD: 0.3,
    dir: tile => D8[(tile.rot || 0) & 7],
    body(c, tile, t) {
      const boom = tile._boom != null ? clamp(1 - (t - tile._boom) * 5, 0, 1) : 0;
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 4); c.translate(0, boom * 6); c.scale(1 + boom * 0.18, 1 - boom * 0.18);
      c.fillStyle = INK; c.beginPath(); c.moveTo(-15, -20); c.quadraticCurveTo(-22, 0, -14, 19); c.lineTo(14, 19); c.quadraticCurveTo(22, 0, 15, -20); c.closePath(); c.fill();
      c.fillStyle = '#b87436'; c.beginPath(); c.moveTo(-12.6, -17.5); c.quadraticCurveTo(-19, 0, -12, 16.5); c.lineTo(12, 16.5); c.quadraticCurveTo(19, 0, 12.6, -17.5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(60,30,8,.4)'; c.lineWidth = 1.6; for (const x of [-6, 0, 6]) { c.beginPath(); c.moveTo(x, -16); c.quadraticCurveTo(x * 1.6, 0, x, 16); c.stroke(); }
      c.fillStyle = '#6f7a94'; c.fillRect(-15.5, -12, 31, 4.6); c.fillRect(-15, 7, 30, 4.6);
      c.fillStyle = INK; c.beginPath(); c.ellipse(0, -18, 14, 4.6, 0, 0, PI2); c.fill(); c.fillStyle = '#3a2412'; c.beginPath(); c.ellipse(0, -18, 11, 3, 0, 0, PI2); c.fill();
      poly(c, '#ffe66d', [[0, -9], [6.5, 0], [2.6, 0], [2.6, 7], [-2.6, 7], [-2.6, 0], [-6.5, 0]]);
      c.restore();
    },
  };

  // BEAT BLOCKS: red and blue swap on the beat
  const BT = 3.2;
  const beatOn = (tile, t) => { const s = mod1(t * spd(tile) / BT + (tile.off || 0)) * 2; return tile.type === 'beatA' ? s < 1 : s >= 1; };
  function beat(a, b, dark, label, half) {
    return {
      label, color: a, solid: true, beat: true, tune: ['spd', 'off'], half,
      body(c, tile, t) {
        const s = mod1(t * spd(tile) / BT + (tile.off || 0)) * 2, on = beatOn(tile, t), left = (1 - mod1(s)) * BT / 2;
        if (on) {
          const bl = left < 0.45 && Math.sin(t * 45) > 0; const k = clamp((mod1(s) * BT / 2) / 0.12, 0, 1), i = (1 - k) * 5;
          fillR(c, INK, i, i, T - i * 2, T - i * 2, 9); fillR(c, bl ? '#fff' : a, i + 2, i + 2, T - 4 - i * 2, T - 4 - i * 2, 7); c.fillStyle = bl ? a : b; rr(c, i + 6, i + 6, T - 12 - i * 2, T - 12 - i * 2, 5); c.fill();
          c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '900 17px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(half ? '♫' : '♪', T / 2, T / 2 + 1);
        } else {
          c.setLineDash([6, 5]); c.lineWidth = 2.4; c.strokeStyle = a; c.globalAlpha *= left < 0.45 ? 0.9 : 0.5; rr(c, 3, 3, T - 6, T - 6, 7); c.stroke(); c.setLineDash([]);
          if (left < 0.45) { c.globalAlpha *= 0.35; c.fillStyle = a; c.fill(); }
        }
      },
    };
  }
  defs.beatA = beat('#ff5d73', '#d93c55', '', 'Beat Block', 0);
  defs.beatB = beat('#4da3ff', '#2f7ed8', '', 'Beat Block', 1);

  // FERRIS WHEEL: three swings going round
  defs.ferris = {
    label: 'Ferris Wheel', color: '#ffd166', solid: false, tune: ['spd', 'rng', 'off'], turns: [0, 2], icons: ['↻', '', '↺'],
    R: tile => pick(tile, [1.6, 2.2, 3.2]),
    plats(tile, t) {
      const R = this.R(tile), a = ((tile.rot || 0) === 2 ? -1 : 1) * t * spd(tile) * 0.85 + (tile.off || 0) * PI2, out = [];
      for (let i = 0; i < 3; i++) out.push({ x: tile.x + 0.5 + Math.cos(a + i * PI2 / 3) * R - 0.75, y: tile.y + 0.5 + Math.sin(a + i * PI2 / 3) * R, w: 1.5 });
      return out;
    },
    body(c) { dot(c, INK, T / 2, T / 2, 11); dot(c, '#ffd166', T / 2, T / 2, 8.5); dot(c, INK, T / 2, T / 2, 3); },
    fx(c, tile, t) {
      const R = this.R(tile) * T, ps = this.plats(tile, t);
      c.strokeStyle = 'rgba(29,33,54,.9)'; c.lineWidth = 5; c.beginPath(); c.arc(T / 2, T / 2, R, 0, PI2); c.stroke(); c.strokeStyle = '#ef6fb0'; c.lineWidth = 2.2; c.stroke();
      ps.forEach((p, i) => {
        const x = (p.x + 0.75 - tile.x) * T, y = (p.y - tile.y) * T; line(c, INK, 5, [[T / 2, T / 2], [x, y]]); line(c, '#f4f6fb', 2.2, [[T / 2, T / 2], [x, y]]);
      });
      ps.forEach((p, i) => plank(c, (p.x - tile.x) * T, (p.y - tile.y) * T, 1.5 * T, 12, ['#ff6b6b', '#4da3ff', '#5fd38a'][i], 'rgba(0,0,0,.22)'));
      dot(c, INK, T / 2, T / 2, 8); dot(c, '#ffd166', T / 2, T / 2, 5.5);
    },
  };

  // GLIDER: a wide platform that goes there and back
  defs.glider = {
    label: 'Glider', color: '#5fd38a', solid: false, tune: ['spd', 'rng', 'off'], W: 2.4,
    pos(tile, t) { const [dx, dy] = DIR[tile.rot & 3 || 0], L = pick(tile, [3, 5, 8]), f = 0.5 - 0.5 * Math.cos((t * spd(tile) / (1.6 + L * 0.75) + (tile.off || 0)) * PI2); return [tile.x + 0.5 - this.W / 2 + dx * L * f, tile.y + 0.3 + dy * L * f, L]; },
    plats(tile, t) { const p = this.pos(tile, t); return [{ x: p[0], y: p[1], w: this.W }]; },
    fx(c, tile, t) {
      const [dx, dy] = DIR[tile.rot & 3 || 0], p = this.pos(tile, t), L = p[2] * T, y0 = 0.3 * T + 7;
      c.setLineDash([2, 8]); line(c, 'rgba(255,255,255,.35)', 3, [[T / 2, y0], [T / 2 + dx * L, y0 + dy * L]]); c.setLineDash([]);
      dot(c, 'rgba(255,255,255,.4)', T / 2, y0, 4); dot(c, 'rgba(255,255,255,.4)', T / 2 + dx * L, y0 + dy * L, 4);
      const x = (p[0] - tile.x) * T, y = (p[1] - tile.y) * T, w = this.W * T;
      plank(c, x, y, w, 15, '#5fd38a', '#38a566');
      for (const q of [0.18, 0.82]) { c.save(); c.translate(x + w * q, y + 17); dot(c, INK, 0, 0, 6); c.rotate(t * 16); line(c, '#e9eef8', 2.6, [[-9, 0], [9, 0]]); c.restore(); }
    },
    body() {},
  };

  // FAN: a column of wind
  defs.fan = {
    label: 'Fan', color: '#9ad9ff', solid: true, tune: ['rng'],
    len(tile, env) { const [dx, dy] = DIR[tile.rot & 3 || 0]; return reach(env, tile.x, tile.y, dx, dy, pick(tile, [3, 5, 8])); },
    push(tile, bx, by, env) {   // how it speeds up a body whose middle is at bx, by
      const [dx, dy] = DIR[tile.rot & 3 || 0], ox = bx - tile.x - 0.5, oy = by - tile.y - 0.5, along = ox * dx + oy * dy, side = Math.abs(ox * dy) + Math.abs(oy * dx), n = this.len(tile, env);
      if (side > 0.75 || along < 0 || along > n + 0.5) return null;
      const f = (dy < 0 ? 96 : 62) * (1 - along / (pick(tile, [3, 5, 8]) + 2.2)); return [dx * f, dy * f];
    },
    body(c, tile, t) {
      housing(c, '#7fc4ea', '#5a9dc6');
      dot(c, INK, T / 2, T / 2, 15); dot(c, '#2c4a63', T / 2, T / 2, 12.6); c.save(); c.translate(T / 2, T / 2); c.rotate(t * 15);
      for (let i = 0; i < 3; i++) { c.rotate(PI2 / 3); c.fillStyle = '#eaf6ff'; c.beginPath(); c.ellipse(5.5, 0, 6.5, 3.4, 0.5, 0, PI2); c.fill(); } dot(c, INK, 0, 0, 3); c.restore();
    },
    fx(c, tile, t, env) {
      const n = this.len(tile, env); if (!n) return; c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2);
      for (let i = 0; i < 7; i++) { const q = mod1(t * 1.1 + i * 0.37), x = -13 + ((i * 37) % 27), y = -T / 2 - q * n * T; c.globalAlpha = 0.55 * Math.sin(q * Math.PI); line(c, '#e6f6ff', 2.2, [[x, y], [x + Math.sin(q * 9 + i) * 2, y - 13]]); }
      c.restore();
    },
  };

  // JETPACK: hold jump to fly for a couple of seconds
  defs.jetpack = {
    label: 'Jetpack', color: '#ff9f43', solid: false, pickup: 5, FUEL: 1.8,
    body(c, tile, t) {
      const y = Math.sin(t * 3 + tile.x) * 2.5; c.save(); c.translate(0, y); jetArt(c, T / 2, T / 2, 1, t, true); c.restore();
    },
  };
  function jetArt(c, x, y, s, t, on) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const k of [-7, 7]) {
      if (on) { const f = 8 + Math.sin(t * 40 + k) * 3; poly(c, '#ff7a2f', [[k - 4, 11], [k, 13 + f], [k + 4, 11]]); poly(c, '#ffe66d', [[k - 2, 11], [k, 11 + f * 0.6], [k + 2, 11]]); }
      fillR(c, INK, k - 6.5, -14, 13, 25, 6); fillR(c, '#e8edf7', k - 4.5, -12, 9, 21, 4.5); fillR(c, '#ff5d5d', k - 4.5, -12, 9, 7, 4); fillR(c, INK, k - 4.5, 9, 9, 4, 1);
    }
    fillR(c, INK, -6, -5, 12, 9, 2); fillR(c, '#ffd166', -4, -3, 8, 5, 1); c.restore();
  }
  PPG.jetArt = jetArt;

  // PRIZE (party mode): carry it to the goal for extra points
  defs.prize = {
    label: 'Prize', color: '#ffd166', solid: false, pickup: 1e9, hidden: true,
    body(c, tile, t) { prizeArt(c, T / 2, T / 2 + Math.sin(t * 3) * 2.5, 1, t); },
  };
  function prizeArt(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s); const k = Math.cos(t * 3); c.scale(Math.max(0.18, Math.abs(k)), 1);
    dot(c, INK, 0, 0, 14.5); dot(c, '#ffc93c', 0, 0, 12.4); dot(c, '#ffe58a', 0, 0, 9); c.fillStyle = '#b97b08'; c.font = '900 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', 0, 1); c.restore();
  }
  PPG.prizeArt = prizeArt;

  // ---- more traps
  // POP SPIKES: spikes that come out of a block and go back in
  const PS = { per: 2.2, warn: 0.95, on: 1.3, off: 2.05 };
  defs.pop = {
    label: 'Pop Spikes', color: '#c7415a', solid: true, tune: ['spd', 'off'], icons: ['↑', '→', '↓', '←'], up: true, die: '📌 Spiked!',
    hz(tile, t, env, out) { const s = cyc(tile, t, PS.per); if (s < PS.on || s > PS.off) return; const [dx, dy] = DIR[tile.rot & 3 || 0]; out.push({ k: 'r', x: tile.x + 0.16 + dx * 0.6, y: tile.y + 0.16 + dy * 0.6, w: 0.68, h: 0.68, tile }); },
    body(c, tile, t) { housing(c, '#7d5a6a', '#5f4351'); turned(c, tile.rot || 0, () => { for (const x of [-11, 0, 11]) fillR(c, INK, x - 4, -T / 2 + 1, 8, 5, 2); }); },
    fx(c, tile, t) {
      const s = cyc(tile, t, PS.per), e = s < PS.warn ? 0 : s < PS.on ? 0.22 : s < PS.off ? Math.min(1, 0.22 + (s - PS.on) / 0.07) : Math.max(0, 1 - (s - PS.off) / 0.12); if (!e) return;
      c.save(); c.translate(T / 2, T / 2); c.rotate((tile.rot || 0) * Math.PI / 2); const h = 26 * e;
      for (const x of [-11, 0, 11]) { poly(c, INK, [[x - 6, -T / 2 + 2], [x, -T / 2 - h - 3], [x + 6, -T / 2 + 2]]); poly(c, '#eef2fa', [[x - 3.6, -T / 2 + 1], [x, -T / 2 - h + 2], [x + 3.6, -T / 2 + 1]]); }
      c.restore();
    },
  };

  // BEEHIVE: a swarm flying a figure of eight round it
  defs.bees = {
    label: 'Beehive', color: '#f2b632', solid: true, tune: ['spd', 'rng', 'off'], turns: [0], die: '🐝 Stung!',
    at(tile, t) { const a = (t * spd(tile) / 3.4 + (tile.off || 0)) * PI2, R = pick(tile, [1.7, 2.5, 3.5]); return [tile.x + 0.5 + Math.cos(a) * R, tile.y + 0.5 + Math.sin(a * 2) * R * 0.6]; },
    hz(tile, t, env, out) { const p = this.at(tile, t); out.push({ k: 'c', x: p[0], y: p[1], r: 0.36, tile }); },
    body(c) {
      for (const [y, w] of [[4, 20], [11, 32], [19, 37], [27, 32], [34, 20]]) fillR(c, INK, (T - w) / 2 - 1, y - 4, w + 2, 9, 5);
      for (const [y, w] of [[4, 20], [11, 32], [19, 37], [27, 32], [34, 20]]) { fillR(c, '#f2b632', (T - w) / 2 + 1, y - 3, w - 2, 7, 3.5); fillR(c, '#d1932a', (T - w) / 2 + 2, y + 2, w - 4, 1.8, 1); }
      dot(c, INK, T / 2, 22, 5.5);
    },
    fx(c, tile, t) {
      const p = this.at(tile, t), x = (p[0] - tile.x) * T, y = (p[1] - tile.y) * T;
      for (let i = 0; i < 6; i++) { const a = t * (5 + i) + i * 1.9, bx = x + Math.cos(a) * (4 + i * 1.7), by = y + Math.sin(a * 1.3) * (4 + i * 1.5); c.fillStyle = 'rgba(230,245,255,.75)'; c.beginPath(); c.ellipse(bx - 1, by - 4, 3, 2 + Math.sin(t * 60 + i), 0, 0, PI2); c.fill(); fillR(c, INK, bx - 5, by - 3.2, 10, 6.6, 3.3); fillR(c, '#ffd23e', bx - 3.6, by - 2, 3, 4.2, 1); fillR(c, '#ffd23e', bx + 0.8, by - 2, 2.4, 4.2, 1); }
    },
  };

  // TESLA COIL: a crackle, then lightning all round it
  const TS = { per: 3, warn: 1.55, on: 2.2, off: 2.75 };
  defs.tesla = {
    label: 'Tesla Coil', color: '#8f7bff', solid: true, tune: ['spd', 'rng', 'off'], turns: [0], die: '🌩️ Shocked by a tesla coil!',
    R: tile => pick(tile, [1.25, 1.75, 2.5]),
    hz(tile, t, env, out) { const s = cyc(tile, t, TS.per); if (s > TS.on && s < TS.off) out.push({ k: 'c', x: tile.x + 0.5, y: tile.y + 0.5, r: this.R(tile), tile, hot: true }); },
    body(c, tile, t) {
      const s = cyc(tile, t, TS.per), k = s > TS.warn && s < TS.off ? 1 : 0; housing(c, '#4b4f78', '#373a5c');
      for (const y of [30, 25, 20]) { fillR(c, INK, 8, y - 3, 24, 6, 3); fillR(c, '#d98b4a', 10, y - 1.8, 20, 3.4, 1.7); }
      dot(c, INK, T / 2, 11, 9.5); dot(c, k ? '#d9d0ff' : '#8f7bff', T / 2, 11, 7.4); dot(c, 'rgba(255,255,255,.7)', T / 2 - 2.4, 8.6, 2);
    },
    fx(c, tile, t) {
      const s = cyc(tile, t, TS.per), R = this.R(tile) * T; if (s < TS.warn || s > TS.off) return; c.save(); c.translate(T / 2, T / 2);
      if (s < TS.on) { c.setLineDash([4, 8]); c.lineWidth = 2; c.strokeStyle = 'rgba(176,160,255,.65)'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]); }
      else { c.fillStyle = 'rgba(143,123,255,.2)'; c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); const f = Math.floor(t * 18);
        for (let i = 0; i < 7; i++) { const a = i / 7 * PI2 + f * 0.7, p = [[0, 0]]; for (let j = 1; j <= 4; j++) { const q = a + Math.sin(f * 3.1 + i * 7 + j * 5) * 0.28; p.push([Math.cos(q) * R * j / 4, Math.sin(q) * R * j / 4]); } line(c, 'rgba(143,123,255,.7)', 5, p); line(c, '#f3f0ff', 1.8, p); } }
      c.restore();
    },
  };

  // MORTAR: lobs a cannonball over whatever is in front of it
  const MO = { per: 2.6, at: 0.5 }; let moVer = -1, moC = new Map();
  function lob(tile, env) {
    if (moVer !== PPG.ver) { moC.clear(); moVer = PPG.ver; } const k = tile.x + ',' + tile.y + ',' + (tile.rot || 0) + ',' + tile.rng; let p = moC.get(k); if (p) return p;
    p = []; const dx = (tile.rot || 0) === 3 ? -1 : 1, vx = pick(tile, [3.6, 5.4, 7.6]) * dx, x0 = tile.x + 0.5 + dx * 0.35, y0 = tile.y + 0.1;
    for (let i = 0; i < 200; i++) { const q = i / 60, x = x0 + vx * q, y = y0 - 13 * q + 13 * q * q; p.push([x, y]); if (i > 6) { const h = env.get(Math.floor(x) + ',' + Math.floor(y + 0.2)); if (h && STOPS.has(h.type) && !(h.x === tile.x && h.y === tile.y)) break; } }
    moC.set(k, p); return p;
  }
  function shells(tile, t, env, fn) { const P = MO.per / spd(tile), p = lob(tile, env), now = Math.floor(t / P + (tile.off || 0) - MO.at); for (let k = now; k >= 0 && k > now - 3; k--) { const t0 = (k + MO.at - (tile.off || 0)) * P; if (t0 < 0) break; const i = Math.floor((t - t0) * 60 + 1e-6), over = i - p.length; if (over < 14) fn(p[Math.min(i, p.length - 1)], over); } }
  defs.mortar = {
    label: 'Mortar', color: '#59627e', solid: true, tune: ['spd', 'rng', 'off'], turns: [1, 3], die: '💣 Hit by a cannonball!',
    hz(tile, t, env, out) { shells(tile, t, env, (p, over) => { if (over < 8) out.push({ k: 'c', x: p[0], y: p[1], r: over < 0 ? 0.26 : 0.62, tile }); }); },
    body(c, tile, t) {
      const s = mod1(t * spd(tile) / MO.per + (tile.off || 0) - MO.at), k = s < 0.12 ? 1 - s / 0.12 : 0, d = (tile.rot || 0) === 3 ? -1 : 1;
      housing(c, '#6a7490', '#4d5670'); c.save(); c.translate(T / 2, 22); c.scale(d, 1); c.rotate(0.45); c.translate(0, k * 5); fillR(c, INK, -11, -25, 22, 33, 6); fillR(c, '#39405a', -8.6, -22.6, 17.2, 28, 4); fillR(c, INK, -13, -27, 26, 8, 3); fillR(c, '#e8b45c', -10.6, -25, 21.2, 4, 2); c.restore();
    },
    fx(c, tile, t, env) { shells(tile, t, env, (p, over) => { const x = (p[0] - tile.x) * T, y = (p[1] - tile.y) * T; if (over < 0) { dot(c, INK, x, y, 11); dot(c, '#4a5270', x, y, 8.8); dot(c, 'rgba(255,255,255,.5)', x - 3, y - 3.4, 2.4); } else { const q = over / 14; c.save(); c.globalAlpha = 1 - q; dot(c, '#ff8a3a', x, y, 12 + q * 20); dot(c, '#ffe9a8', x, y, 7 + q * 9); c.restore(); } }); },
  };

  // WRECKING BALL: doesn't hurt, but it sends you flying
  const wrA = (tile, t) => 1.3 * Math.sin((t * spd(tile) / 3 + (tile.off || 0)) * PI2);
  defs.wreck = {
    label: 'Wrecking Ball', color: '#6b7289', solid: true, tune: ['spd', 'rng', 'off'], turns: [0], shout: '💥 WHAM!',
    len: tile => pick(tile, [2, 3, 4.2]),
    hz(tile, t, env, out) { const a = wrA(tile, t), L = this.len(tile), d = Math.cos((t * spd(tile) / 3 + (tile.off || 0)) * PI2); out.push({ k: 'c', x: tile.x + 0.5 + Math.sin(a) * L, y: tile.y + 0.5 + Math.cos(a) * L, r: 0.52, tile, push: [d > 0 ? 17 : -17, -9] }); },
    body(c) { housing(c, '#e0a13a', '#b87d22'); dot(c, INK, T / 2, T / 2, 8); dot(c, '#8e99b0', T / 2, T / 2, 5.5); },
    fx(c, tile, t) { const a = wrA(tile, t), L = this.len(tile) * T, x = T / 2 + Math.sin(a) * L, y = T / 2 + Math.cos(a) * L; chain(c, T / 2, T / 2, x, y); dot(c, INK, x, y, 23); dot(c, '#59607a', x, y, 20.4); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(x - 7, y - 8, 6, 4, -0.7, 0, PI2); c.fill(); dot(c, 'rgba(0,0,0,.25)', x + 6, y + 6, 4); },
  };

  // ---- more machines
  // GEYSER: throws up whatever stands on it
  const GY = { per: 2.8, warn: 1.1, on: 1.6, off: 2.3 };
  defs.geyser = {
    label: 'Geyser', color: '#3fb8d6', solid: true, tune: ['spd', 'rng', 'off'], turns: [0], shout: '⛲ Whoosh!',
    len(tile, env) { return reach(env, tile.x, tile.y, 0, -1, pick(tile, [2, 3, 5])); },
    hz(tile, t, env, out) { const s = cyc(tile, t, GY.per), n = this.len(tile, env); if (s < GY.on || s > GY.off || !n) return; out.push({ k: 'r', x: tile.x + 0.2, y: tile.y - n * 0.7, w: 0.6, h: n * 0.7, tile, push: [null, -pick(tile, [16, 20, 25])] }); },
    body(c, tile, t) { housing(c, '#7d8a94', '#5c6872'); fillR(c, INK, 7, -1, T - 14, 9, 4); fillR(c, '#3fb8d6', 10, 1, T - 20, 5, 2.5); dot(c, 'rgba(255,255,255,.5)', 15 + Math.sin(t * 5) * 2, 3.5, 1.6); },
    fx(c, tile, t, env) {
      const s = cyc(tile, t, GY.per), n = this.len(tile, env); if (s < GY.warn || s > GY.off + 0.15 || !n) return;
      if (s < GY.on) { for (let i = 0; i < 4; i++) { const q = mod1(t * 3 + i / 4); dot(c, `rgba(190,240,255,${0.9 - q * 0.8})`, 12 + i * 5.3, -q * 14, 2.6); } return; }
      const k = Math.min(1, (s - GY.on) / 0.1, Math.max(0, (GY.off + 0.15 - s) / 0.15)), H = n * T * k;
      for (const [w, col] of [[24, 'rgba(63,184,214,.75)'], [14, 'rgba(160,232,250,.85)'], [5, '#fff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(T / 2 - w / 2, 2); for (let i = 1; i <= 6; i++) c.lineTo(T / 2 - w / 2 + Math.sin(t * 26 + i * 2) * 2.5, -H * i / 6); for (let i = 6; i >= 1; i--) c.lineTo(T / 2 + w / 2 + Math.sin(t * 24 + i * 2.6) * 2.5, -H * i / 6); c.lineTo(T / 2 + w / 2, 2); c.closePath(); c.fill(); }
      for (let i = 0; i < 5; i++) dot(c, 'rgba(220,248,255,.9)', T / 2 + Math.sin(t * 9 + i * 2.2) * 17, -H - 4 + Math.cos(t * 12 + i) * 7, 3.4);
    },
  };

  // SWING: a seat on two ropes
  defs.swing = {
    label: 'Swing', color: '#e58f4a', solid: false, tune: ['spd', 'rng', 'off'], turns: [0], W: 1.9,
    pos(tile, t) { const L = pick(tile, [2, 3, 4.4]), a = 0.95 * Math.sin((t * spd(tile) / (2.1 + L * 0.35) + (tile.off || 0)) * PI2); return [tile.x + 0.5 + Math.sin(a) * L, tile.y + 0.5 + Math.cos(a) * L]; },
    plats(tile, t) { const p = this.pos(tile, t); return [{ x: p[0] - this.W / 2, y: p[1], w: this.W }]; },
    body(c) { dot(c, INK, T / 2, T / 2, 9); dot(c, '#e8b45c', T / 2, T / 2, 6.6); dot(c, INK, T / 2, T / 2, 2.4); },
    fx(c, tile, t) { const p = this.pos(tile, t), x = (p[0] - tile.x) * T, y = (p[1] - tile.y) * T, w = this.W * T; for (const k of [-1, 1]) { line(c, INK, 5, [[T / 2, T / 2], [x + k * (w / 2 - 6), y]]); line(c, '#e9d3a4', 2.4, [[T / 2, T / 2], [x + k * (w / 2 - 6), y]]); } plank(c, x - w / 2, y, w, 13, '#e58f4a', '#b9652a'); },
  };

  // LOOP LIFT: two platforms going round a square
  defs.loop = {
    label: 'Loop Lift', color: '#59b3f0', solid: false, tune: ['spd', 'rng', 'off'], turns: [0, 2], icons: ['↻', '', '↺'], W: 1.7,
    size: tile => pick(tile, [2, 3, 4.5]),
    plats(tile, t) {
      const L = this.size(tile), q = (tile.rot || 0) === 2 ? -1 : 1, out = [];
      for (const o of [0, 0.5]) { const f = mod1(q * t * spd(tile) / (L * 1.7) + (tile.off || 0) + o) * 4, i = Math.floor(f), e = f - i, p = [[e, 0], [1, e], [1 - e, 1], [0, 1 - e]][i]; out.push({ x: tile.x + 0.5 + (p[0] - 0.5) * L - this.W / 2, y: tile.y + 0.5 + (p[1] - 0.5) * L, w: this.W }); }
      return out;
    },
    body(c) { dot(c, INK, T / 2, T / 2, 10); dot(c, '#59b3f0', T / 2, T / 2, 7.6); dot(c, INK, T / 2, T / 2, 2.6); },
    fx(c, tile, t) { const L = this.size(tile) * T; c.lineWidth = 5; c.strokeStyle = 'rgba(29,33,54,.8)'; c.strokeRect(T / 2 - L / 2, T / 2 - L / 2 + 6, L, L); c.lineWidth = 2; c.strokeStyle = '#9fc6e6'; c.strokeRect(T / 2 - L / 2, T / 2 - L / 2 + 6, L, L); for (const p of this.plats(tile, t)) plank(c, (p.x - tile.x) * T, (p.y - tile.y) * T, p.w * T, 13, '#59b3f0', '#2f7fbd'); },
  };

  // DRAWER: a shelf that slides out of a block and back in
  const DR = { per: 4.2 };
  defs.drawer = {
    label: 'Drawer', color: '#b98556', solid: true, tune: ['spd', 'rng', 'off'], turns: [1, 3],
    ext(tile, t, env) { const s = cyc(tile, t, DR.per) / DR.per, e = s < 0.12 ? ease(s / 0.12) : s < 0.6 ? 1 : s < 0.72 ? 1 - ease((s - 0.6) / 0.12) : 0, d = (tile.rot || 0) === 3 ? -1 : 1; return e * (env ? reach(env, tile.x, tile.y, d, 0, pick(tile, [2, 3, 5])) : pick(tile, [2, 3, 5])); },
    plats(tile, t, env) { const e = this.ext(tile, t, env); if (e < 0.35) return [{ x: -999, y: tile.y, w: 0 }]; return [{ x: (tile.rot || 0) === 3 ? tile.x - e : tile.x + 1, y: tile.y + 0.18, w: e, still: true }]; },
    body(c, tile, t) { housing(c, '#b98556', '#946539'); const d = (tile.rot || 0) === 3; fillR(c, INK, d ? 0 : T - 9, 5, 9, 15, 2); const s = cyc(tile, t, DR.per) / DR.per; dot(c, INK, d ? 26 : 14, 26, 5); dot(c, s > 0.72 && s < 1 ? (s > 0.9 ? '#ffe66d' : '#e4554a') : '#5fd38a', d ? 26 : 14, 26, 3.4); },
    fx(c, tile, t, env) { const e = this.ext(tile, t, env) * T; if (e < 4) return; const x = (tile.rot || 0) === 3 ? -e : T; plank(c, x, 0.18 * T, e, 13, '#dba873', '#a8744a'); },
  };

  // ---- blocks that are only a look: solid like a Block, and joined to their own kind
  function look(label, color, dark, top, lip, mark) {
    return { label, color, solid: true, look: true, body(c, tile, t, env) {
      const n = (dx, dy) => { const q = env && env.get((tile.x + dx) + ',' + (tile.y + dy)); return !!q && q.type === tile.type; }, U = n(0, -1), D = n(0, 1), L = n(-1, 0), R = n(1, 0), r = 8, o = 0.6;
      const x0 = L ? -o : 0, y0 = U ? -o : 0, x1 = T + (R ? o : 0), y1 = T + (D ? o : 0), rad = [!U && !L ? r : 0, !U && !R ? r : 0, !D && !R ? r : 0, !D && !L ? r : 0];
      c.fillStyle = dark; rr(c, x0, y0, x1 - x0, y1 - y0, rad); c.fill(); const a0 = L ? -o : 2, b0 = U ? -o : 2, a1 = R ? T + o : T - 2, b1 = D ? T + o : T - 2;
      c.save(); rr(c, a0, b0, a1 - a0, b1 - b0, rad.map(v => v ? v - 2 : 0)); c.fillStyle = color; c.fill(); c.clip(); mark(c, tile, hash(tile.x, tile.y), U);
      if (!U && top) { c.fillStyle = top; c.fillRect(a0, b0, a1 - a0, lip); if (lip > 7) for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(5 + i * 10, b0 + lip, 5.4, 3 + hash(tile.x * 4 + i, tile.y) * 4, 0, 0, PI2); c.fill(); } c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(a0, b0, a1 - a0, 2.4); }
      c.restore();
    } };
  }
  defs.grass = look('Grass', '#9a6b43', '#3a2a1e', '#6cc04a', 9, (c, t, h) => { dot(c, 'rgba(50,28,12,.22)', 8 + h * 20, 22, 3); dot(c, 'rgba(255,230,190,.18)', 30 - h * 16, 31, 2.4); });
  defs.brick = look('Brick', '#b5533f', '#3d1f1c', '#d98a6e', 4, (c, t) => { c.fillStyle = 'rgba(255,225,205,.35)'; for (const y of [13, 26, 39]) c.fillRect(-1, y, T + 2, 2); for (let i = 0; i < 3; i++) { const o = (i + t.y * 3) % 2 ? 10 : 30; c.fillRect(o, i * 13, 2, 13); } });
  defs.wood = look('Wood', '#b98048', '#3b2512', '#d9a56a', 4, (c, t, h) => { c.fillStyle = 'rgba(70,38,12,.4)'; for (const y of [13, 26, 39]) c.fillRect(-1, y, T + 2, 1.8); c.fillStyle = 'rgba(70,38,12,.45)'; c.beginPath(); c.ellipse(8 + h * 22, 20, 4, 2.2, 0, 0, PI2); c.fill(); dot(c, 'rgba(40,20,6,.6)', 5, 7, 1.5); dot(c, 'rgba(40,20,6,.6)', 35, 33, 1.5); });
  defs.hay = look('Hay', '#e3b94a', '#5c4313', '#f3d57c', 4, (c, t, h) => { for (let i = 0; i < 9; i++) { const x = hash(t.x * 9 + i, t.y) * T, y = hash(t.x, t.y * 9 + i) * T; line(c, i % 2 ? 'rgba(140,98,18,.5)' : 'rgba(255,240,180,.6)', 1.6, [[x, y], [x + 8, y - 3 + h * 6]]); } c.fillStyle = 'rgba(176,72,40,.75)'; c.fillRect(-1, 18, T + 2, 3); });
  defs.sandstone = look('Sandstone', '#dfa765', '#5b3a1e', '#f2cd92', 5, (c, t, h) => { c.fillStyle = 'rgba(140,82,36,.25)'; c.fillRect(-1, 15 + (t.y % 2) * 4, T + 2, 3); c.fillRect(-1, 29, T + 2, 2); if (h > 0.6) dot(c, 'rgba(140,82,36,.3)', 12 + h * 14, 24, 3); });
  defs.snow = look('Snow', '#8fb4cf', '#33475c', '#ffffff', 11, (c, t, h) => { dot(c, 'rgba(255,255,255,.35)', 8 + h * 22, 28, 2.6); line(c, 'rgba(50,80,110,.25)', 1.8, [[6 + h * 14, 20], [14 + h * 14, 27], [11 + h * 14, 35]]); });
  defs.metal = look('Metal', '#8b95ab', '#262c3d', '#c3ccdc', 3, (c, t) => { c.fillStyle = 'rgba(20,26,44,.28)'; c.fillRect(19, -1, 2, T + 2); c.fillRect(-1, 19, T + 2, 2); for (const x of [6, 26]) for (const y of [8, 28]) dot(c, 'rgba(20,26,44,.4)', x + 4, y + 2, 1.7); });
  defs.candy = look('Candy', '#ff9fc6', '#7a2c54', '#fff3f8', 9, (c, t) => { c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(i * 20, T + 1); c.lineTo(i * 20 + 10, T + 1); c.lineTo(i * 20 + 31, -1); c.lineTo(i * 20 + 21, -1); c.fill(); } });

  // Pictures for menus: the whole machine shrunk into one cell. k: scale, o: how many cells along its direction the middle is, t: the moment shown
  const ICON = { crossbow: [0.9, 0, 0.6], flamer: [0.4, 1, 2.1], axe: [0.38, 1.05, 0.2], spinner: [0.34, 0, 0.45], stomper: [0.5, 0.55, 0], glove: [0.56, 0.5, 1.6], beam: [0.55, 0.45, 2.2], buzz: [0.76, 0, 0.32],
    fan: [0.5, 0.6, 0.4], ferris: [0.27, 0, 0.35], glider: [0.42, 0, 0], pop: [0.62, 0.35, 1.6], bees: [0.4, 0, 0.6], tesla: [0.42, 0, 2.4], mortar: [0.5, 0, 1.7], wreck: [0.33, -1.2, 0.12], geyser: [0.36, 1, 1.9], swing: [0.3, -1.4, 0.12], loop: [0.36, 0, 0.6], drawer: [0.32, 1, 1.2] };
  PPG.icon = function (c, tile, env) {
    const d = defs[tile.type], q = ICON[tile.type]; if (!q) { d.body(c, tile, 0, env); return; } if (env && env.get('1,0')) return void d.body(c, tile, q[2], env);   // (part of a piece: only the block)
    const small = Object.assign({}, tile, { rng: 0 }), D = tile.type === 'ferris' || tile.type === 'glider' || tile.type === 'loop' ? [0, 0] : DIR[((tile.rot || 0) + (tile.type === 'axe' || tile.type === 'stomper' ? 2 : 0)) & 3];
    c.translate(T / 2, T / 2); c.scale(q[0], q[0]); c.translate(-T / 2 - D[0] * q[1] * T, -T / 2 - D[1] * q[1] * T);
    d.body(c, small, q[2], env); if (d.fx) d.fx(c, small, q[2], env);
  };

  // ------------------------------------------------------------------ lists the game reads
  for (const k in defs) { defs[k].id = k; if (defs[k].solid && !defs[k].beat) STOPS.add(k); }
  PPG.types = Object.keys(defs);
  PPG.open = PPG.types.filter(k => !defs[k].solid);          // you pass through these
  PPG.walls = PPG.types.filter(k => defs[k].solid);
  PPG.riders = PPG.types.filter(k => defs[k].plats);         // ... and stand on these ones' moving parts
  PPG.busy = PPG.types.filter(k => !defs[k].look);           // everything but the plain looks
  PPG.looks = PPG.types.filter(k => defs[k].look);
  PPG.is = type => Object.prototype.hasOwnProperty.call(defs, type);
  PPG.beatOn = beatOn;
  PPG.spd = spd;
  // how a gadget turns: the directions in order, for the builder's ⟳
  PPG.families = {};
  for (const k of PPG.types) {
    const d = defs[k]; if (d.look || (d.turns && d.turns.length < 2) || ['jetpack', 'prize', 'beatB'].includes(k)) continue;
    if (k === 'beatA') { PPG.families.beat = [{ type: 'beatA', i: '🔴' }, { type: 'beatB', i: '🔵' }]; continue; }
    const rots = d.dirs === 8 ? [1, 2, 3, 4, 5, 6, 7, 0] : d.turns || (d.icons ? [0, 1, 2, 3] : [1, 2, 3, 0]), ic = d.icons || ['↑', '→', '↓', '←'];
    PPG.families[k] = rots.map(r => ({ type: k, set: { rot: r }, i: ic[r] }));
  }

  // black holes and magnets placed from now on (v: 2): a small reach that gets strong close by, instead of the whole screen
  PPG.WELL = { blackhole: { R: [3.5, 5, 7.5], F: 62, kill: 0.42 }, magnet: { R: [4, 6, 9], F: 58, kill: 0 } };
  PPG.well = function (tile, px, py) {
    const W = PPG.WELL[tile.type], R = pick(tile, W.R), dx = tile.x + 0.5 - px, dy = tile.y + 0.5 - py, d = Math.hypot(dx, dy) || 0.01;
    if (d > R) return null; const f = W.F * (0.25 + 0.75 * (1 - d / R)); return { ax: dx / d * f, ay: dy / d * f, dead: W.kill > 0 && d < W.kill, d, R };
  };

  // ------------------------------------------------------------------ in the game
  // Is this beat block out of the way for this body right now? (off, or it came on while you were inside it)
  PPG.passable = function (tile, p, t) {
    if (!defs[tile.type].beat) return false;
    if (!beatOn(tile, t == null ? PPG.clock : t)) return true;
    if (tile._in === PPG.run && tile._inP === p) return true;
    return false;
  };
  PPG.reset = function (p) { PPG.clock = 0; PPG.run++; PPG.lastHit = null; if (p) { p._can = null; p._canT = 0; p._jet = 0; p._plat = null; p._punched = 0; p._prize = false; } };
  PPG.gone = tile => tile._gotRun === PPG.run && PPG.clock - tile._gotAt < defs[tile.type].pickup && PPG.clock >= tile._gotAt;

  // Everything the gadgets do to the player this frame. api: { env, tiles(type), jump, die(text, tile), say, spark, shake, setJumps, isWall }
  PPG.step = function (p, dt, api) {
    const t = PPG.clock, env = api.env, b = { x: p.x, y: p.y, w: p.w, h: p.h }, out = [], cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if (p._punched > 0) p._punched -= dt;
    if (p._canT > 0) p._canT -= dt;
    for (const type of PPG.busy) {
      const d = defs[type], set = api.tiles(type); if (!set.size) continue;
      for (const tile of set) {
        if (d.hz) { out.length = 0; d.hz(tile, t, env, out); for (const s of out) {
          if (!PPG.hit(s, b)) continue;
          if (s.push) { if (!(p._punched > 0)) { p._punched = 0.35; if (s.push[0] != null) p.vx = s.push[0]; p.vy = s.push[1]; p.onGround = false; p._can = null; p._plat = null; if (s.push[0] != null) PPG.lastHit = tile; api.shake(s.push[0] != null ? 6 : 2); api.say(d.shout || '🥊 POW!'); api.spark(cx, cy, '#ef3e46', 12); } continue; }
          if (p.dashInvuln > 0 && !s.hot) continue;
          PPG.lastHit = tile; api.die(d.die, tile); return true;
        } }
        if (d.beat) { const over = b.x < tile.x + 0.98 && b.x + b.w > tile.x + 0.02 && b.y < tile.y + 0.98 && b.y + b.h > tile.y + 0.02;
          if (!beatOn(tile, t)) { if (over) { tile._in = PPG.run; tile._inP = p; } else if (tile._inP === p) tile._inP = null; } else if (tile._inP === p && !over) tile._inP = null; }
        else if (type === 'fan') { const f = d.push(tile, cx, cy, env); if (f) { p.vx += f[0] * dt; p.vy += f[1] * dt; if (f[1] < 0 && p.vy < -13) p.vy = -13; } }
        else if (type === 'cannon') {
          if (!p._can && !(p._canT > 0 && p._canId === tile.id) && Math.abs(cx - tile.x - 0.5) < 0.62 && Math.abs(cy - tile.y - 0.5) < 0.62) { p._can = tile; p._canHold = d.HOLD; api.say('🛢️ In the barrel...'); }
        } else if (d.pickup && !PPG.gone(tile) && Math.abs(cx - tile.x - 0.5) < 0.8 && Math.abs(cy - tile.y - 0.5) < 0.9) {
          tile._gotRun = PPG.run; tile._gotAt = t;
          if (type === 'jetpack') { p._jet = d.FUEL; api.say('🚀 Jetpack! Hold jump to fly'); api.spark(cx, cy, '#ff9f43', 14); }
          else { p._prize = true; if (api.prize) api.prize(tile); api.spark(cx, cy, '#ffd166', 18); }
        }
      }
    }
    if (p._can) {
      const c = p._can, D = defs.cannon.dir(c); p.x = c.x + 0.5 - p.w / 2; p.y = c.y + 0.5 - p.h / 2; p.vx = p.vy = 0; p.onGround = false; p._canHold -= dt;
      if (p._canHold <= 0) { p.vx = D[0] * defs.cannon.V; p.vy = D[1] * defs.cannon.V; p._can = null; p._canT = 0.45; p._canId = c.id; c._boom = t; api.setJumps(1); api.shake(7); api.say('💥 BOOM!'); api.spark(cx, cy, '#ffd166', 16); }
    }
    if (p._jet > 0 && api.jump && !p._can) { p._jet -= dt; p.vy = Math.max(p.vy - 105 * dt, -8.5); p.onGround = false; api.spark(cx - (p.dashDir || 1) * 0.3, p.y + p.h, Math.random() < 0.5 ? '#ff7a2f' : '#ffe66d', 2); }
    return false;
  };

  // Standing on ferris wheel seats and gliders. Called after the body's up/down move; true if it landed.
  PPG.land = function (p, dt, prevFoot, api) {
    if (p.vy < 0) { p._plat = null; return false; }
    const t = PPG.clock, foot = p.y + p.h;
    for (const type of PPG.riders) for (const tile of api.tiles(type)) {
      const now = defs[type].plats(tile, t, api.env), was = defs[type].plats(tile, t - dt, api.env);
      for (let i = 0; i < now.length; i++) {
        const n = now[i], o = was[i]; if (p.x + p.w < n.x + 0.06 || p.x > n.x + n.w - 0.06) continue;
        const key = tile.id + '#' + i, riding = p._plat === key && Math.abs(foot - n.y) < 0.4;
        if (!riding && !(prevFoot <= o.y + 0.14 && foot >= n.y - 0.001)) continue;
        p.y = n.y - p.h; p.vy = 0; p.onGround = true; p._plat = key;
        const nx = p.x + (n.still ? 0 : n.x - o.x); if (!api.blocked || !api.blocked(nx, p.y, p.w, p.h)) p.x = nx;
        return true;
      }
    }
    p._plat = null; return false;
  };

  // ------------------------------------------------------------------ the classic blocks, redrawn
  // Same colours and hitboxes as always. Shop block skins still win (the game asks for these only without one).
  const SOLIDISH = new Set(['solid']);
  const art = PPG.art = {
    // blocks side by side join into one wall with a lit edge along the top
    solid(c, tile, t, env) {
      const n = (dx, dy) => { const q = env.get((tile.x + dx) + ',' + (tile.y + dy)); return !!q && SOLIDISH.has(q.type); };
      const U = n(0, -1), D = n(0, 1), L = n(-1, 0), R = n(1, 0), r = 9, h = hash(tile.x, tile.y);
      const o = 0.6;   // (a hair over the edge where it joins, so no seam shows at any zoom)
      const x0 = L ? -o : 0, y0 = U ? -o : 0, x1 = T + (R ? o : 0), y1 = T + (D ? o : 0), rad = [!U && !L ? r : 0, !U && !R ? r : 0, !D && !R ? r : 0, !D && !L ? r : 0];
      c.fillStyle = '#2f3757'; rr(c, x0, y0, x1 - x0, y1 - y0, rad); c.fill();
      const ix0 = L ? -o : 2, iy0 = U ? -o : 2, ix1 = R ? T + o : T - 2, iy1 = D ? T + o : T - 2;
      c.fillStyle = ['#6b7799', '#707c9f', '#66728f'][Math.floor(h * 3)]; rr(c, ix0, iy0, ix1 - ix0, iy1 - iy0, rad.map(v => v ? v - 2 : 0)); c.fill();
      c.fillStyle = 'rgba(30,36,62,.16)';
      const off = (tile.y & 1) ? 0 : T / 2; c.fillRect(Math.max(ix0, 0), T / 2 - 1, T - (R ? 0 : 2) - Math.max(ix0, 0), 2); c.fillRect(off ? off : 0, U ? 0 : 8, 2, T / 2 - (U ? 1 : 9)); c.fillRect(off ? 0 : T / 2, T / 2, 2, T / 2 - (D ? 0 : 2));
      if (h > 0.72) { c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, 6 + h * 8, 24, 11, 6, 2); c.fill(); }
      if (!U) { c.fillStyle = '#a9b8dd'; rr(c, ix0, iy0, ix1 - ix0, 7, [L ? 0 : 7, R ? 0 : 7, 0, 0]); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(ix0 + (L ? 0 : 5), iy0 + 1, ix1 - ix0 - (L ? 0 : 5) - (R ? 0 : 5), 1.8); }
      if (!D) { c.fillStyle = 'rgba(20,24,46,.28)'; c.fillRect(ix0 + (L ? 0 : 4), iy1 - 5, ix1 - ix0 - (L ? 0 : 4) - (R ? 0 : 4), 5); }
    },
    spike(c) {
      fillR(c, INK, 1, T - 9, T - 2, 9, 3); fillR(c, '#8c3a45', 3, T - 7, T - 6, 5, 2);
      for (let i = 0; i < 3; i++) { const x = 7 + i * 13, h = i === 1 ? 5 : 11; poly(c, INK, [[x - 7, T - 7], [x, h - 3], [x + 7, T - 7]]); poly(c, '#f25f5c', [[x - 4.4, T - 8], [x, h + 3], [x + 4.4, T - 8]]); poly(c, '#ffb3ae', [[x - 4.4, T - 8], [x, h + 3], [x - 0.8, T - 8]]); }
    },
    thorn(c) {
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = 'round'; const vine = () => { c.beginPath(); c.moveTo(4, T - 5); c.bezierCurveTo(8, 4, 20, 34, 22, 14); c.bezierCurveTo(25, 0, 38, 14, T - 5, 5); c.stroke(); c.beginPath(); c.moveTo(12, T - 4); c.quadraticCurveTo(26, 34, T - 6, T - 12); c.stroke(); };
      vine(); c.strokeStyle = '#2fa35a'; c.lineWidth = 5; vine();
      for (const [x, y, a] of [[8, 18, -2.4], [16, 22, 1], [22, 8, -1], [30, 12, 0.8], [26, 32, -1.4], [36, 24, 0.2], [7, 31, 3]]) { c.save(); c.translate(x, y); c.rotate(a); poly(c, INK, [[-1, -5], [11, 0], [-1, 5]]); poly(c, '#e8ffd8', [[0, -2.6], [7.4, 0], [0, 2.6]]); c.restore(); }
    },
    crumble(c, tile) {
      const s = tile.crumbleState === 'shaking'; fillR(c, INK, 0, 0, T, T, 8); fillR(c, '#a9745c', 2, 2, T - 4, T - 4, 6); fillR(c, '#c08d72', 2, 2, T - 4, 9, 5);
      c.fillStyle = '#7b4f3c'; rr(c, 2, T - 10, T - 4, 8, [0, 0, 6, 6]); c.fill();
      line(c, '#4a2c20', s ? 3 : 2, [[9, 2], [14, 13], [8, 21], [15, 30], [12, T - 3]]); line(c, '#4a2c20', s ? 3 : 2, [[T - 9, 3], [25, 14], [31, 22], [24, 31]]); line(c, '#4a2c20', s ? 2.6 : 1.6, [[14, 13], [25, 14]]);
    },
    ice(c, tile, t, env) {
      const same = dx => { const q = env.get((tile.x + dx) + ',' + tile.y); return !!q && q.type === 'ice'; }, L = same(-1), R = same(1);
      fillR(c, '#3c6f9e', L ? -0.5 : 0, 0, T + (L ? 0.5 : 0) + (R ? 0.5 : 0), T, [L ? 0 : 8, R ? 0 : 8, R ? 0 : 8, L ? 0 : 8]); fillR(c, '#8fd0fa', L ? -0.5 : 2, 2, T - (L ? -0.5 : 2) - (R ? -0.5 : 2), T - 4, [L ? 0 : 6, R ? 0 : 6, R ? 0 : 6, L ? 0 : 6]);
      c.fillStyle = '#e9f8ff'; c.fillRect(L ? -0.5 : 4, 2, T - (L ? -0.5 : 4) - (R ? -0.5 : 4), 6); for (let i = 0; i < 3; i++) poly(c, '#e9f8ff', [[5 + i * 13, 7], [14 + i * 11, 7], [9 + i * 12, 14 + (i % 2) * 5]]);
      line(c, 'rgba(255,255,255,.55)', 2.4, [[10, 32], [19, 22]]); line(c, 'rgba(255,255,255,.4)', 2, [[21, 33], [31, 22]]);
    },
    sticky(c, tile, t) {
      fillR(c, INK, 0, 2, T, T - 2, 7); fillR(c, '#6f9f1f', 2, 4, T - 4, T - 6, 5); c.fillStyle = '#b6ef45'; c.beginPath(); c.moveTo(2, 4); for (let i = 0; i < 4; i++) { const x = 2 + i * 9; c.lineTo(x, 13); c.quadraticCurveTo(x + 4.5, 20 + Math.sin(t * 2 + i * 2 + tile.x) * 4, x + 9, 13); } c.lineTo(T - 2, 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, 6, 5.5, T - 12, 2.4, 1.2); c.fill(); dot(c, 'rgba(255,255,255,.35)', 12, 27, 2.6); dot(c, 'rgba(255,255,255,.25)', 27, 31, 3.4);
    },
    spring(c) { launcher(c, '#ff6b6b', '#d94c4c', '#7cdbff', 9, false); },
    bouncer(c) { launcher(c, '#5fd36a', '#3da54a', '#d6ffd2', 5, true); },
    trampoline(c, tile, t) {
      line(c, INK, 6, [[7, 17], [4, T - 3]]); line(c, INK, 6, [[T - 7, 17], [T - 4, T - 3]]); line(c, '#aab4c8', 2.8, [[7, 17], [4, T - 3]]); line(c, '#aab4c8', 2.8, [[T - 7, 17], [T - 4, T - 3]]);
      const s = Math.sin(t * 4 + tile.x) * 1.2; c.fillStyle = INK; c.beginPath(); c.moveTo(0, 7); c.quadraticCurveTo(T / 2, 12 + s, T, 7); c.lineTo(T, 17); c.quadraticCurveTo(T / 2, 25 + s, 0, 17); c.closePath(); c.fill();
      c.fillStyle = '#e879f9'; c.beginPath(); c.moveTo(2, 9.4); c.quadraticCurveTo(T / 2, 14 + s, T - 2, 9.4); c.lineTo(T - 2, 15); c.quadraticCurveTo(T / 2, 22 + s, 2, 15); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(5, 11.5); c.quadraticCurveTo(T / 2, 15.6 + s, T - 5, 11.5); c.stroke();
    },
    mushroom(c) {
      fillR(c, INK, 11, 17, 18, 23, 6); fillR(c, '#f7ecd6', 13, 18, 14, 20, 4); c.fillStyle = INK; c.beginPath(); c.moveTo(0, 23); c.bezierCurveTo(-1, -8, T + 1, -8, T, 23); c.closePath(); c.fill();
      c.fillStyle = '#e2453f'; c.beginPath(); c.moveTo(2.6, 20.6); c.bezierCurveTo(3, -4.5, T - 3, -4.5, T - 2.6, 20.6); c.closePath(); c.fill(); for (const [x, y, r] of [[13, 9, 4], [26, 7, 3], [31, 15.5, 3], [19, 16, 2.4], [7.5, 17, 2]]) dot(c, '#fff', x, y, r);
      line(c, INK, 2, [[16.5, 27], [16.5, 29]]); line(c, INK, 2, [[23.5, 27], [23.5, 29]]);
    },
    mover(c) { fillR(c, INK, 0, 0, T, T, 9); fillR(c, '#ffd166', 2, 2, T - 4, T - 4, 7); c.fillStyle = '#dca63a'; rr(c, 2, T * 0.6, T - 4, T * 0.4 - 2, [0, 0, 7, 7]); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, 6, 4, T - 12, 2.6, 1.3); c.fill(); dot(c, INK, T / 2, T / 2, 10); dot(c, '#fff4d1', T / 2, T / 2, 8); poly(c, INK, [[T / 2, 13], [T / 2 + 6, 21], [T / 2 + 2, 21], [T / 2 + 2, 27], [T / 2 - 2, 27], [T / 2 - 2, 21], [T / 2 - 6, 21]]); },
    conveyor(c, tile, t) { belt(c, tile, t, 1); }, conveyor_l(c, tile, t) { belt(c, tile, t, -1); },
    bumper(c, tile, t) { const p = 1 + 0.05 * Math.sin(t * 5 + tile.x); c.save(); c.translate(T / 2, T / 2); c.scale(p, p); dot(c, INK, 0, 0, 19); dot(c, '#fb923c', 0, 0, 16.6); dot(c, '#fff4e0', 0, 0, 11); dot(c, '#fb923c', 0, 0, 8); poly(c, '#fff', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.6 : 6; return [Math.cos(a) * r, Math.sin(a) * r]; })); c.restore(); },
    blackhole(c, tile, t) {
      c.save(); c.translate(T / 2, T / 2); if (tile.v === 2) { const R = pick(tile, PPG.WELL.blackhole.R) * T; c.strokeStyle = 'rgba(150,130,255,.22)'; c.lineWidth = 2; c.setLineDash([4, 9]); c.beginPath(); c.arc(0, 0, R * (1 - mod1(t * 0.35)), 0, PI2); c.stroke(); c.beginPath(); c.arc(0, 0, R, 0, PI2); c.stroke(); c.setLineDash([]); }
      c.rotate(t * 2.4); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.strokeStyle = i % 2 ? '#a78bfa' : '#6d5dfc'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.arc(4, 0, 14, 0.2, 1.7); c.stroke(); } dot(c, '#0a0818', 0, 0, 11.5); c.strokeStyle = '#e4dcff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 11.5, 0, PI2); c.stroke(); c.restore();
    },
    lava(c, tile, t, env) {
      const up = env.get(tile.x + ',' + (tile.y - 1)), top = !(up && up.type === 'lava'); c.fillStyle = '#c62a0c'; c.fillRect(-0.5, top ? 6 : -0.5, T + 1, T + 1 - (top ? 6 : 0));
      c.fillStyle = '#ff5a1f'; c.beginPath(); c.moveTo(-0.5, T * 0.6); for (let x = 0; x <= T; x += 8) c.lineTo(x, T * 0.6 + Math.sin((x + tile.x * T) * 0.16 + t * 2) * 4); c.lineTo(T + 0.5, T + 0.5); c.lineTo(-0.5, T + 0.5); c.closePath(); c.globalAlpha *= 0.6; c.fill(); c.globalAlpha /= 0.6;
      if (top) { c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(-0.5, 14); for (let x = 0; x <= T; x += 5) c.lineTo(x, 6 + Math.sin((x + tile.x * T) * 0.157 + t * 3) * 3); c.lineTo(T + 0.5, 14); c.closePath(); c.fill(); }
      const q = mod1(t * 0.6 + hash(tile.x, tile.y)); dot(c, 'rgba(255,220,120,' + (0.8 - q * 0.8) + ')', 8 + hash(tile.y, tile.x) * 24, 32 - q * 18, 2 + q * 3);
    },
  };
  function launcher(c, a, b, coil, top, big) {
    fillR(c, INK, 3, T - 11, T - 6, 11, 4); fillR(c, '#58627f', 5, T - 9, T - 10, 6.5, 2); const n = big ? 5 : 4, y0 = T - 11, y1 = top + 9, p = []; for (let i = 0; i <= n; i++) p.push([i % 2 ? T - 12 : 12, y0 + (y1 - y0) * i / n]); line(c, INK, 6, p); line(c, coil, 3, p);
    fillR(c, INK, 1, top - 2, T - 2, 13, 6); fillR(c, a, 3, top, T - 6, 9, 4); fillR(c, b, 3, top + 5.5, T - 6, 3.5, [0, 0, 4, 4]); c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, 7, top + 1.4, T - 14, 2.2, 1.1); c.fill();
  }
  function belt(c, tile, t, d) {
    const on = tile.active !== false, q = on ? mod1(t * 1.6) * 14 * d : 0; fillR(c, INK, 0, 0, T, T, 6); fillR(c, on ? '#f0a92e' : '#6b6f7d', 2, 9, T - 4, T - 11, 4); c.save(); rr(c, 1, 1, T - 2, 10, 5); c.clip(); c.fillStyle = '#3a4059'; c.fillRect(0, 0, T, 11); c.fillStyle = '#8791ad'; for (let x = -28; x < T + 28; x += 14) c.fillRect(x + q, 1.5, 6, 7.5); c.restore();
    for (const x of [11, T - 11]) { dot(c, INK, x, 25, 7.5); dot(c, '#dfe5f1', x, 25, 5); c.save(); c.translate(x, 25); c.rotate(on ? t * 6 * d : 0); line(c, INK, 2, [[-4, 0], [4, 0]]); c.restore(); }
    c.save(); c.translate(T / 2, 25); c.scale(d, 1); poly(c, INK, [[-2.6, -4.5], [3.4, 0], [-2.6, 4.5]]); c.restore();
  }
  art.sawH = art.sawV = function (c, tile, t) {
    const v = tile.type === 'sawV', o = (tile.sawOffset || 0) * T, L = (tile.sawRange || 3) * T; c.save(); c.translate(T / 2, T / 2); if (v) c.rotate(Math.PI / 2);
    line(c, 'rgba(29,33,54,.85)', 7, [[0, 0], [L, 0]]); line(c, '#59637f', 3, [[0, 0], [L, 0]]); dot(c, '#59637f', 0, 0, 4); dot(c, '#59637f', L, 0, 4); blade(c, o, 0, 17, t * 13, '#dfe6f3', 11); c.restore();
  };
  PPG.liveArt = new Set(['sticky', 'lava', 'blackhole']);   // (drawn with the clock: never baked)

  // ------------------------------------------------------------------ PIECES: shapes placed in one go
  const row = (n, type, extra) => Array.from({ length: n }, (_, i) => Object.assign({ dx: i, dy: 0, type }, extra));
  const at = l => l.map(c => ({ dx: c[0], dy: c[1], type: 'solid' }));
  PPG.pieces = {
    plank3: { label: 'Plank', cells: row(3, 'solid') },
    plank5: { label: 'Long Plank', cells: row(5, 'solid') },
    post3: { label: 'Post', cells: [0, 1, 2].map(i => ({ dx: 0, dy: i, type: 'solid' })) },
    ell: { label: 'Corner', cells: [{ dx: 0, dy: 0 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 2, dy: 1 }].map(c => Object.assign(c, { type: 'solid' })) },
    stairs: { label: 'Stairs', cells: [[0, 2], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]].map(c => ({ dx: c[0], dy: c[1], type: 'solid' })) },
    box2: { label: 'Big Box', cells: [[0, 0], [1, 0], [0, 1], [1, 1]].map(c => ({ dx: c[0], dy: c[1], type: 'solid' })) },
    ice4: { label: 'Ice Rink', cells: row(4, 'ice') },
    crumb3: { label: 'Crumbly Bridge', cells: row(3, 'crumble', { crumbleState: 'active', crumbleTimer: 0 }) },
    honey3: { label: 'Sticky Floor', cells: row(3, 'sticky') },
    belt3: { label: 'Conveyor Belt', cells: row(3, 'conveyor', { active: true }), mirror: { conveyor: 'conveyor_l' } },
    spikes3: { label: 'Spike Strip', cells: row(3, 'spike') },
    cloud3: { label: 'Cloud Bank', cells: row(3, 'cloud') },
    tee: { label: 'T Shape', cells: at([[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]]) },
    zig: { label: 'Zigzag', cells: at([[0, 0], [1, 0], [1, 1], [2, 1]]) },
    arch: { label: 'Arch', cells: at([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1], [0, 2], [3, 2]]) },
    steps: { label: 'Stepping Stones', cells: at([[0, 0], [2, 0], [4, 0]]) },
    spring3: { label: 'Spring Row', cells: row(3, 'spring') },
  };
  // a piece's cells after r quarter turns, back at the top-left. Belts only flip, clouds, ice and spikes keep their way up
  PPG.pieceCells = function (id, r) {
    const P = PPG.pieces[id]; r = (r || 0) & 3; let cs = P.cells.map(c => Object.assign({}, c));
    if (P.mirror) { if (r & 1) cs.forEach(c => { c.type = P.mirror[c.type] || c.type; }); return cs; }
    for (let i = 0; i < r; i++) { const h = Math.max(...cs.map(c => c.dy)); cs = cs.map(c => Object.assign({}, c, { dx: h - c.dy, dy: c.dx })); }
    return cs;
  };
  if (typeof module !== 'undefined') module.exports = PPG;
})(typeof window !== 'undefined' ? window : globalThis);
