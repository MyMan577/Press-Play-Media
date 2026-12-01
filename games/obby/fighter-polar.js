/* Obby Builder: POLAR, the magnet fighter. Built for Smash.
 *
 * A kid in a lab jumpsuit with a giant horseshoe magnet and hair that stands up with static.
 * She wins by MAGNETIZING foes: most of her hits stick a CHARGE on whoever they land on (up to 3, shown as
 * sparks circling them). Repulse (↓ + S on the ground) and the charged specials cash every charge in for a big hit.
 * Charges fade after a while if they're left alone.
 *
 * MOVEMENT
 *  - MAGNET GRIP: touch a wall in the air and she sticks to it, sliding slowly. Jump to kick off it (a wall jump).
 *
 * 8 MOVES (S / ⚔️ + a direction)
 *  Ground: neutral SPARK JAB (two quick jabs), side LODESTONE YANK (a beam that drags the first foe to her),
 *          up FIELD LIFT (a magnetic column above her), down REPULSE (cashes in every charge around her).
 *  Air:    neutral ORBIT SHARDS (two shards circle her), side RAIL ZIP (zips sideways through foes; once per jump),
 *          up COIL ASCEND (recovery; once per jump), down IRON SPIKE (charged foes are pulled under her as she falls).
 *
 * CHARGED SPECIALS (hold S to full charge): neutral POLE SHIFT (pulls everyone in, then blows them away),
 * side RAILGUN (a long beam through everything), up MAGNETAR (rises inside a spinning field), down GRAVITY WELL
 * (a well on the floor that drags foes in and bursts).
 */
(function () {
  'use strict';
  const FK = window.FKit; if (!FK) return;
  const ID = 'cb_polar';
  const C_N = '#ff4d5e', C_S = '#4da3ff', C_SUIT = '#2b2f4a', C_SUIT2 = '#1b1e33', C_SILVER = '#d7dde8', C_SKIN = '#f2c7a5', C_HAIR = '#eef3ff', C_FX = '#9fd0ff', C_ARC = '#e6f3ff';
  const P = { hip: 8, torso: 12, neck: -3, head: 8.5, ua: 5, fa: 5, th: 4.2, sh: 4.2 };
  const U = 32, pose = FK.pose, { ex, ey, pcx, pcy } = FK;
  const MARK_MAX = 3, MARK_LIFE = 7;

  const PO = {
    idle:   pose({ y: 0.5, lean: 0.05, aF: [0.9, 0.9], aB: [-0.2, 0.5], lF: [0.25, -0.15], lB: [-0.25, -0.1] }),
    jump:   pose({ aF: [2.0, 0.5], aB: [1.6, 0.6], lF: [0.8, -1.3], lB: [0.2, -0.9] }),
    fall:   pose({ aF: [1.4, 0.4], aB: [-1.2, 0.4], lF: [0.3, -0.5], lB: [-0.3, -0.3] }),
    grip:   pose({ lean: -0.15, aF: [-2.6, 0.2], aB: [-2.3, 0.3], lF: [-0.6, -0.9], lB: [-0.9, -0.6], head: 0.2 }),
    jabA:   pose({ y: 1, lean: 0.25, aF: [1.55, 0.05], aB: [0.5, 1.2], lF: [0.6, -0.3], lB: [-0.5, -0.1] }),
    jabB:   pose({ y: 1, lean: 0.15, aF: [0.7, 1.4], aB: [1.5, 0.05], lF: [0.6, -0.3], lB: [-0.5, -0.1] }),
    aim:    pose({ y: 1.5, lean: 0.2, aF: [1.6, 0.0], aB: [1.4, 0.3], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    pull:   pose({ y: 2, lean: -0.25, aF: [1.2, 0.9], aB: [0.9, 1.2], lF: [0.9, -0.8], lB: [-0.6, -0.2] }),
    lift:   pose({ y: -0.5, lean: -0.1, aF: [3.0, 0.1], aB: [2.7, 0.2], lF: [0.1, -0.2], lB: [-0.2, -0.5] }),
    burst:  pose({ y: 2.5, lean: 0, head: -0.3, aF: [2.2, 0.2], aB: [-2.2, -0.2], lF: [0.7, -0.6], lB: [-0.7, -0.4] }),
    orbit:  pose({ lean: 0.1, aF: [1.6, 0.6], aB: [-1.4, 0.6], lF: [0.6, -1.4], lB: [-0.2, -1.0] }),
    zip:    pose({ lean: 0.9, aF: [1.6, 0.0], aB: [-1.2, 0.3], lF: [-0.4, -0.4], lB: [-0.9, -0.2] }),
    coil:   pose({ lean: 0, aF: [2.95, 0.1], aB: [2.8, 0.2], lF: [0.1, -0.2], lB: [-0.1, -0.3] }),
    spike:  pose({ y: 1, lean: 0.15, aF: [0.2, 0.2], aB: [-0.2, 0.2], lF: [0.5, -1.4], lB: [-0.1, -1.1] }),
  };

  function startSeq(S, kind, o) { S.seq = Object.assign({ kind, t: 0, hits: new Set() }, o || {}); }
  const moveX = FK.moveX;
  function zap(hi) { FK.tone(hi ? 1400 : 900, { type: 'square', dur: 0.06, slide: hi ? 2400 : 400, vol: 0.08 }); FK.noise({ dur: 0.05, cut: 6000, ftype: 'highpass', vol: 0.1 }); }
  function hum(dur, up) { FK.tone(up ? 110 : 220, { type: 'sawtooth', dur, slide: up ? 330 : 70, vol: 0.09 }); }
  function boom(big) { FK.thud(big); FK.tone(big ? 180 : 260, { type: 'square', dur: 0.18, slide: 60, vol: 0.12 }); }

  // ---- charges stuck on foes
  function marks(S) { if (!S.mk) S.mk = new Map(); return S.mk; }
  function markOf(S, e) { const m = marks(S).get(e); return m ? m.n : 0; }
  function addMark(S, e, n) {
    if (!e || e.dead) return;
    const M = marks(S), m = M.get(e) || { n: 0, t: 0 };
    const before = m.n; m.n = Math.min(MARK_MAX, m.n + (n || 1)); m.t = 0; M.set(e, m);
    if (m.n > before) { S.fx.push({ k: 'ring', x: ex(e), y: ey(e), R: 0.5 + 0.15 * m.n, c: m.n >= MARK_MAX ? C_N : C_S, t: 0, life: 0.25 }); if (m.n >= MARK_MAX && before < MARK_MAX) FK.label(S, { x: ex(e) - 0.45, y: e.y, w: 0.9, h: 0.9 }, 'MAX CHARGE', C_N); }
  }
  function takeMarks(S, e) { const n = markOf(S, e); marks(S).delete(e); return n; }
  // hit and stick a charge on
  function zapHit(S, e, dmg, o, add) { FK.hit(S, e, dmg, Object.assign({ c: C_FX }, o)); if (add !== 0) addMark(S, e, add || 1); }
  function arc(S, x0, y0, x1, y1, life) { S.fx.push({ k: 'arc', x0, y0, x1, y1, t: 0, life: life || 0.18, sd: Math.random() * 100 }); }

  const SEQ = {
    jab(p, dt, S, q) {
      const f = q.f, i = q.t < 0.14 ? 0 : 1;
      S.target = i ? PO.jabA : PO.jabB; S.rate = 55;
      if (q.last !== i) {
        q.last = i; zap(i === 1);
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > -0.2 && al < 1.5 && Math.abs(ey(e) - pcy(p)) < 1) zapHit(S, e, i ? 2 : 1, { kx: f * (i ? 5 : 1.5), ky: i ? -4 : -1, stun: i ? 0.4 : 0.25, stop: i ? 0.04 : 0 }, i ? 1 : 0); }
        arc(S, pcx(p) + f * 0.6, pcy(p) - 0.15, pcx(p) + f * 1.5, pcy(p) - 0.1 + (Math.random() - 0.5) * 0.3, 0.12);
      }
      moveX(p, f * 1.0 * dt);
      if (q.t > 0.36) S.seq = null;
    },
    yank(p, dt, S, q) {
      const f = q.f, R = 6;
      S.target = q.got ? PO.pull : PO.aim; S.rate = 45;
      if (!q.snd) { q.snd = 1; hum(0.2, false); }
      if (!q.got) {
        q.len = Math.min(R, q.t / 0.16 * R);
        let best = null, bd = 99;
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > 0.2 && al < q.len + 0.4 && Math.abs(ey(e) - pcy(p)) < 0.9 && al < bd) { bd = al; best = e; } }
        if (best) { q.got = best; q.gt = 0; FK.smack(false); zap(true); }
        else if (q.t > 0.28) { S.seq = null; return; }
      }
      if (q.got) {
        const e = q.got; q.gt += dt;
        if (e.dead) { S.seq = null; return; }
        const goal = pcx(p) + f * 1.05 - (e.w || 0.9) / 2, nx = e.x + (goal - e.x) * Math.min(1, dt * 18);
        if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx;
        e.vx = 0; e.vy = 0; e._held = true; e.stunTimer = Math.max(e.stunTimer || 0, 0.3);
        q.len = Math.max(0.6, (ex(e) - pcx(p)) * f);
        if (q.gt > 0.16 && !q.fin) {
          q.fin = 1; e._held = false;
          const n = markOf(S, e);
          zapHit(S, e, 3 + n, { kx: f * (5 + n), ky: -5 - n, stun: 0.45, big: n >= 2, stop: 0.05 });
        }
        if (q.gt > 0.36) S.seq = null;
      }
    },
    lift(p, dt, S, q) {
      const f = q.f;
      S.target = PO.lift; S.rate = 40;
      if (!q.go) { q.go = 1; hum(0.35, true); S.fx.push({ k: 'column', x: pcx(p), y: p.y + p.h, H: 3.6, t: 0, life: 0.45 }); p.vy = Math.min(p.vy || 0, -4); p.onGround = false; }
      if (q.t < 0.3) for (const e of FK.foes()) {
        if (q.hits.has(e)) continue;
        const dx = Math.abs(ex(e) - pcx(p)), dy = ey(e) - pcy(p);
        if (dx < 1.0 && dy < 0.8 && dy > -3.6) { q.hits.add(e); const n = markOf(S, e); zapHit(S, e, 3 + n, { kx: f * 1.5, ky: -(11 + 2 * n), stun: 0.55, big: n >= 2, stop: 0.07 }); }
      }
      if (q.t > 0.48) S.seq = null;
    },
    repulse(p, dt, S, q) {
      S.target = PO.burst; S.rate = 45;
      if (!q.go && q.t > 0.08) {
        q.go = 1; let best = 0;
        for (const e of FK.foes()) {
          const n = markOf(S, e), R = 1.7 + 0.35 * n, d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p));
          if (d > R) continue;
          takeMarks(S, e); best = Math.max(best, n);
          arc(S, pcx(p), pcy(p), ex(e), ey(e), 0.25);
          FK.hit(S, e, 2 + 2 * n, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * (6 + 3 * n), ky: -5 - 2 * n, stun: 0.5, c: n >= 2 ? C_N : C_FX, big: n >= 2, stop: n >= 3 ? 0.12 : 0.04 });
        }
        S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 1.8 + 0.35 * best, c: best >= 2 ? C_N : C_S, t: 0, life: 0.4 });
        S.fx.push({ k: 'field', x: pcx(p), y: pcy(p), R: 1.8 + 0.35 * best, c: best >= 2 ? C_N : C_S, out: 1, t: 0, life: 0.35 });
        if (best >= 3) { FK.label(S, p, 'FULL REPULSE!', C_N, true); FK.shake(10); }
        boom(best >= 2);
      }
      if (q.t > 0.42) S.seq = null;
    },
    orbit(p, dt, S, q) {
      const R = 1.3;
      S.target = PO.orbit; S.rate = 50; S.spin = q.t * 26;
      p.vy = Math.min(p.vy, 2);
      if (Math.floor(q.t / 0.12) !== q.tick) { q.tick = Math.floor(q.t / 0.12); q.hits = new Set(); if (q.tick % 2 === 0) zap(false); }
      q.marked = q.marked || new Set();
      for (let i = 0; i < 2; i++) {
        const an = q.t * 16 + i * Math.PI, sx = pcx(p) + Math.cos(an) * R, sy = pcy(p) + Math.sin(an) * R;
        for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - sx) < 0.4 + (e.w || 0.9) / 2 && Math.abs(ey(e) - sy) < 0.4 + (e.h || 0.9) / 2) { q.hits.add(e); zapHit(S, e, 1, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -3, stun: 0.3 }, q.marked.has(e) ? 0 : 1); q.marked.add(e); } }
      }
      if (q.t > 0.48) { S.seq = null; S.spin = 0; }
    },
    zip(p, dt, S, q) {
      const f = q.f, D = 0.22;
      S.target = PO.zip; S.rate = 50;
      if (!q.go) { q.go = 1; hum(D, true); FK.whoosh(false, true); q.x0 = pcx(p); }
      if (q.t < D) {
        p.vy = 0; p.vx = 0;
        if (!moveX(p, f * 21 * dt)) q.t = D;
        S.selfMove = true;
        for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 0.9 && Math.abs(ey(e) - pcy(p)) < 1) { q.hits.add(e); zapHit(S, e, 3, { kx: f * 7, ky: -5, stun: 0.45, stop: 0.05 }); FK.smack(true); } }
        if (Math.random() < 0.9) S.fx.push({ k: 'trail', x: pcx(p), y: pcy(p), t: 0, life: 0.25 });
      } else { p.vx = f * 4; if (q.t > D + 0.18) S.seq = null; }
    },
    coil(p, dt, S, q) {
      const f = q.f;
      if (!q.go) { q.go = 1; p.vy = -15; p.onGround = false; hum(0.3, true); zap(true); }
      S.target = PO.coil; S.rate = 40;
      if (Math.random() < 0.9) S.fx.push({ k: 'trail', x: pcx(p) + (Math.random() - 0.5) * 0.5, y: p.y + p.h, t: 0, life: 0.25 });
      if (q.t < 0.3) for (const e of FK.within(pcx(p), p.y - 0.3, 1.3)) { if (q.hits.has(e)) continue; q.hits.add(e); zapHit(S, e, 3, { kx: f * 1.5, ky: -11, stun: 0.45 }); }
      if (q.t > 0.4) S.seq = null;
    },
    spike(p, dt, S, q) {
      const f = q.f;
      S.target = PO.spike; S.rate = 40;
      if (q.t < 0.1) { p.vy = -2; return; }
      p.vy = 24; p.vx = 0;
      // charged foes nearby are dragged in under her as she falls
      for (const e of FK.foes()) {
        const n = markOf(S, e); if (!n || q.hits.has(e)) continue;
        const dx = pcx(p) - ex(e); if (Math.abs(dx) > 4.5 || Math.abs(ey(e) - pcy(p)) > 5) continue;
        const nx = e.x + Math.sign(dx) * Math.min(Math.abs(dx), (5 + 2 * n) * dt);
        if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx;
        if (Math.random() < 0.25) arc(S, pcx(p), pcy(p), ex(e), ey(e), 0.1);
      }
      for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 0.9 && ey(e) > p.y + p.h * 0.4 && ey(e) < p.y + p.h + 0.8) { q.hits.add(e); zapHit(S, e, 4, { kx: f * 2, ky: 14, stun: 0.5, big: true, stop: 0.07 }); } }
      if (p.onGround && q.t > 0.12) {
        for (const e of FK.foes()) if (!q.hits.has(e) && Math.abs(ex(e) - pcx(p)) < 1.6 && Math.abs(ey(e) - (p.y + p.h - 0.5)) < 1.2) zapHit(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 5, ky: -6, stun: 0.45 });
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 1.7, c: C_S, t: 0, life: 0.45 });
        boom(false); FK.shake(6); S.seq = null;
      }
      if (q.t > 1.4) S.seq = null;
    },

    // ---------------- charged specials
    poleshift(p, dt, S, q) {
      const R = 5;
      S.target = q.t < 0.45 ? PO.pull : PO.burst; S.rate = 40;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      if (!q.snd) { q.snd = 1; hum(0.45, false); }
      if (q.t < 0.45) {
        for (const e of FK.foes()) {
          const dx = pcx(p) - ex(e), dy = pcy(p) - ey(e), d = Math.hypot(dx, dy); if (d > R || d < 0.9) continue;
          const sp = (7 + 3 * markOf(S, e)) * dt;
          const nx = e.x + dx / d * sp, ny = e.y + dy / d * sp;
          if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx;
          if (!FK.blocked(e.x, ny, e.w || 0.9, e.h || 0.9)) e.y = ny;
          e.vx = 0; e.vy = 0; e.stunTimer = Math.max(e.stunTimer || 0, 0.2);
          if (Math.random() < 0.2) arc(S, pcx(p), pcy(p), ex(e), ey(e), 0.1);
        }
        if (Math.random() < 0.6) S.fx.push({ k: 'field', x: pcx(p), y: pcy(p), R, c: C_S, out: 0, t: 0, life: 0.3 });
      } else if (!q.go) {
        q.go = 1;
        for (const e of FK.foes()) {
          const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d > 2.6) continue;
          const n = takeMarks(S, e);
          FK.hit(S, e, 4 + 2 * n, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * (9 + 3 * n), ky: -7 - 2 * n, stun: 0.6, c: C_N, big: true, stop: 0.1 });
        }
        S.fx.push({ k: 'field', x: pcx(p), y: pcy(p), R: 2.8, c: C_N, out: 1, t: 0, life: 0.4 });
        S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 1.4, c: '#ffd6dc', t: 0, life: 0.25 });
        boom(true); FK.shake(12);
      }
      if (q.t > 0.75) S.seq = null;
    },
    railgun(p, dt, S, q) {
      const f = q.f, L = 9;
      S.target = PO.aim; S.rate = 45;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      if (q.t < 0.22) { if (!q.snd) { q.snd = 1; FK.tone(300, { type: 'sawtooth', dur: 0.22, slide: 1800, vol: 0.1 }); } return; }
      if (!q.go) {
        q.go = 1; let len = L;
        for (let d = 0.5; d <= L; d += 0.25) if (FK.blocked(pcx(p) + f * d - 0.1, pcy(p) - 0.25, 0.2, 0.2)) { len = d; break; }
        q.len = len;
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > 0 && al < len + 0.4 && Math.abs(ey(e) - (pcy(p) - 0.15)) < 0.8) { const n = takeMarks(S, e); FK.hit(S, e, 6 + 2 * n, { kx: f * (12 + 2 * n), ky: -5 - n, stun: 0.6, c: C_N, big: true, stop: 0.1 }); } }
        S.fx.push({ k: 'rail', x: pcx(p) + f * 0.8, y: pcy(p) - 0.15, f, len: len - 0.8, t: 0, life: 0.35 });
        p.vx = -f * (q.air ? 8 : 5);
        boom(true); FK.shake(9); zap(true);
      }
      if (q.t > 0.55) S.seq = null;
    },
    magnetar(p, dt, S, q) {
      const R = 2.1;
      S.target = PO.coil; S.rate = 40; S.spin = q.t * 30;
      if (!q.go) { q.go = 1; hum(0.6, true); p.onGround = false; }
      if (q.t < 0.5) p.vy = -11;
      if (Math.floor(q.t / 0.1) !== q.tick) { q.tick = Math.floor(q.t / 0.1); q.hits = new Set(); zap(q.tick % 2 === 0); }
      if (q.t < 0.5) for (const e of FK.within(pcx(p), pcy(p), R)) {
        if (q.hits.has(e)) continue; q.hits.add(e);
        const nx = e.x + (pcx(p) - ex(e)) * 0.3; if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx;
        FK.hit(S, e, 1, { kx: 0, ky: -11, stun: 0.3, c: C_FX }); addMark(S, e, 1);
      }
      if (q.t >= 0.5 && !q.fin) {
        q.fin = 1;
        for (const e of FK.within(pcx(p), pcy(p) - 0.4, R + 0.4)) { const n = takeMarks(S, e); FK.hit(S, e, 4 + 2 * n, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 2, ky: -(14 + 2 * n), stun: 0.6, c: C_N, big: true, stop: 0.1 }); }
        S.fx.push({ k: 'field', x: pcx(p), y: pcy(p), R: R + 0.5, c: C_N, out: 1, t: 0, life: 0.4 });
        boom(true);
      }
      if (q.t > 0.7) { S.seq = null; S.spin = 0; }
    },
    well(p, dt, S, q) {
      S.target = PO.burst; S.rate = 40;
      if (q.air) { p.vy = 22; if (!p.onGround && q.t < 1.2) return; }
      if (!q.go) {
        q.go = 1; const fy = p.y + p.h;
        S.wells.push({ x: pcx(p), y: fy - 0.5, t: 0, life: 2.6, tick: 0 });
        if (S.wells.length > 1) S.wells.shift();
        boom(false); FK.shake(5);
      }
      if (q.t > (q.air ? 0.3 : 0.3) && q.go) S.seq = null;
    },
  };

  const MOVES = {
    ground: { neutral: { name: 'Spark Jab', cd: 0.22 }, side: { name: 'Lodestone Yank', cd: 0.5 }, up: { name: 'Field Lift', cd: 0.4 }, down: { name: 'Repulse', cd: 0.45 } },
    air:    { neutral: { name: 'Orbit Shards', cd: 0.35 }, side: { name: 'Rail Zip', cd: 0.35 }, up: { name: 'Coil Ascend', cd: 0.3 }, down: { name: 'Iron Spike', cd: 0.35 } },
  };
  const FD = { windup: 0.02, active: 0.06, endlag: 0.04, root: false };
  const MFD = {}; for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) MFD[st + '_' + d] = FD;

  FK.define({
    id: ID, plug: 'polar',
    def: { name: 'Polar', icon: '🧲', tier: 'gold', color: C_FX, color2: C_N,
      ability: 'Magnet Fighter: hits stick up to 3 CHARGES on foes; Repulse and charged specials cash them in. Magnet Grip clings to walls',
      desc: 'A kid with a giant horseshoe magnet and hair full of static. Most of her hits stick a CHARGE on the foe (up to 3, the sparks circling them); Repulse (↓) and her charged specials spend every charge for a much bigger hit. Touch a wall in the air and Magnet Grip holds her there: jump to kick off. Spark Jab, Lodestone Yank (drags the first foe to her), Field Lift, Repulse; Orbit Shards, Rail Zip, Coil Ascend, Iron Spike (pulls charged foes under her). Hold S for Pole Shift, Railgun, Magnetar and Gravity Well.' },
    stats: { speed: 1.05, jump: 1.05, maxJumps: 2, maxDashes: 1, hp: 3 },
    moves: MOVES, mfd: MFD,
    fresh: () => ({ seq: null, pose: PO.idle, target: PO.idle, rate: 18, run: 0, mk: new Map(), marks: [], wells: [], grip: 0, gripSide: 0, gripT: 0, kick: 0, kickF: 0, airUp: false, airSide: false, spin: 0 }),
    busy: S => !!S.seq,
    charged: {
      neutral: (p, f, S, air) => { startSeq(S, 'poleshift', { f, air }); return 'POLE SHIFT'; },
      side: (p, f, S, air) => { startSeq(S, 'railgun', { f, air }); return 'RAILGUN'; },
      up: (p, f, S, air) => { if (air) S.airUp = true; startSeq(S, 'magnetar', { f, air }); return 'MAGNETAR'; },
      down: (p, f, S, air) => { startSeq(S, 'well', { f, air }); return 'GRAVITY WELL'; },
    },
    can(key, S) { if (key === 'air_up' && S.airUp) return 'Coil Ascend comes back when you land'; if (key === 'air_side' && S.airSide) return 'Rail Zip comes back when you land'; return null; },
    act: {
      ground_neutral: (p, f, pw, S) => startSeq(S, 'jab', { f }),
      ground_side: (p, f, pw, S) => startSeq(S, 'yank', { f }),
      ground_up: (p, f, pw, S) => startSeq(S, 'lift', { f }),
      ground_down: (p, f, pw, S) => startSeq(S, 'repulse', { f }),
      air_neutral: (p, f, pw, S) => startSeq(S, 'orbit', { f }),
      air_side: (p, f, pw, S) => { S.airSide = true; startSeq(S, 'zip', { f }); },
      air_up: (p, f, pw, S) => { S.airUp = true; startSeq(S, 'coil', { f }); },
      air_down: (p, f, pw, S) => startSeq(S, 'spike', { f }),
    },
    onTeleport(p, S) { S.seq = null; S.wells.length = 0; S.grip = 0; S.kick = 0; marks(S).clear(); S.marks.length = 0; },
    step(p, dt, S, k, jumpEdge) {
      if (p.hitstun > 0 && S.seq) { const g = S.seq.got; if (g) g._held = false; S.seq = null; }
      S.rate = 18;
      if (S.seq) { S.seq.t += dt; const fn = SEQ[S.seq.kind]; if (fn) fn(p, dt, S, S.seq); else S.seq = null; }
      if (p.onGround) { S.airUp = false; S.airSide = false; S.grip = 0; S.gripT = 0; }
      // charges fade, and what the other phone needs to draw them
      const M = marks(S); S.marks.length = 0;
      for (const [e, m] of M) { m.t += dt; if (e.dead || m.t > MARK_LIFE) { M.delete(e); continue; } S.marks.push({ x: ex(e), y: ey(e), n: m.n, r: (e.w || 0.9) * 0.6 }); }
      // MAGNET GRIP: stick to a wall in the air, kick off with a jump
      if (S.kick > 0) { S.kick -= dt; p.vx = S.kickF * 9; }
      if (!p.onGround && !S.seq && S.kick <= 0) {
        const side = (k.right && FK.blocked(p.x + p.w + 0.02, p.y + 0.1, 0.06, p.h - 0.2)) ? 1 : (k.left && FK.blocked(p.x - 0.08, p.y + 0.1, 0.06, p.h - 0.2)) ? -1 : 0;
        if (side && S.gripT < 1.6) {
          if (!S.grip) { S.grip = 1; zap(false); S.fx.push({ k: 'ring', x: side > 0 ? p.x + p.w : p.x, y: pcy(p), R: 0.6, c: C_S, t: 0, life: 0.25 }); }
          S.gripSide = side; S.gripT += dt; p.vy = Math.min(p.vy, 1.6); p.lastMoveDir = -side; p.dashDir = -side;
          if (jumpEdge && (S.airT || 0) > 0.06) {
            S.grip = 0; S.kick = 0.16; S.kickF = -side; p.vy = -13; p.vx = -side * 9; S.airUp = false; S.airSide = false;
            FK.label(S, p, 'MAGNET KICK', C_S); zap(true);
            S.fx.push({ k: 'ring', x: side > 0 ? p.x + p.w : p.x, y: pcy(p), R: 0.8, c: C_N, t: 0, life: 0.3 });
          }
        } else S.grip = 0;
      } else if (p.onGround) S.grip = 0;
      // GRAVITY WELL on the floor
      for (let i = S.wells.length - 1; i >= 0; i--) {
        const w = S.wells[i]; w.t += dt;
        for (const e of FK.foes()) {
          const dx = w.x - ex(e), dy = w.y - ey(e), d = Math.hypot(dx, dy); if (d > 3.6 || d < 0.3) continue;
          const nx = e.x + dx / d * 4 * dt; if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx;
        }
        if (Math.floor(w.t / 0.4) !== w.tick) { w.tick = Math.floor(w.t / 0.4); for (const e of FK.within(w.x, w.y, 1.3)) { FK.chip(S, e, 1, C_S); addMark(S, e, 1); } }
        if (w.t >= w.life) {
          for (const e of FK.within(w.x, w.y, 2.2)) { const n = takeMarks(S, e); FK.hit(S, e, 4 + 2 * n, { kx: (Math.sign(ex(e) - w.x) || 1) * 4, ky: -(12 + 2 * n), stun: 0.6, c: C_N, big: true, stop: 0.08 }); }
          S.fx.push({ k: 'field', x: w.x, y: w.y, R: 2.4, c: C_N, out: 1, t: 0, life: 0.4 }); boom(true);
          S.wells.splice(i, 1);
        }
      }
      if (!S.seq) {
        if (S.grip) S.target = PO.grip;
        else if (p.onGround && Math.abs(p.vx || 0) > 0.8) S.target = FK.locomotion(S, p, dt, PO, { aF: [0.9, 0.9] });
        else if (p.onGround) S.target = pose(Object.assign({}, PO.idle, { y: PO.idle.y + 0.35 * Math.sin(performance.now() / 1000 * 3) }));
        else S.target = (p.vy || 0) < 0 ? PO.jump : PO.fall;
      }
      S.pose = FK.lerpPose(S.pose, S.target, 1 - Math.exp(-dt * S.rate));
    },

    // ---------------- drawing: jumpsuit, static-charged hair, the horseshoe magnet
    drawBody(ctx, px, py, pw, ph, t, S, p) {
      const q = S ? S.pose : PO.idle, s = ph / U, cx = px + pw / 2, fy = py + ph;
      const K = FK.skel(P, q, cx, fy, s);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(120,180,255,0.45)';
      FK.limb(ctx, K.lB, 4.4 * s, C_SUIT2, 4.6 * s);
      FK.mitt(ctx, K.lB[2][0] + 0.9 * s, K.lB[2][1] - 0.3 * s, 2.6 * s, '#11131f');
      FK.limb(ctx, K.aB, 4 * s, C_SUIT2, 3.8 * s);
      FK.mitt(ctx, K.aB[2][0], K.aB[2][1], 2.2 * s, C_SILVER);
      // body: jumpsuit with a lightning stripe and a belt battery
      ctx.save(); ctx.translate(K.hip[0], K.hip[1]); ctx.rotate(q.lean);
      const Lt = P.torso * s, W = 12.5 * s;
      FK.blob(ctx, W, Lt, C_SUIT, C_SUIT2, 4.5 * s);
      ctx.shadowBlur = 0;
      ctx.fillStyle = C_S; ctx.beginPath(); ctx.moveTo(W * 0.05, -Lt * 0.95); ctx.lineTo(W * 0.3, -Lt * 0.55); ctx.lineTo(W * 0.08, -Lt * 0.5); ctx.lineTo(W * 0.32, -Lt * 0.05); ctx.lineTo(W * -0.02, -Lt * 0.58); ctx.lineTo(W * 0.18, -Lt * 0.62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a3f5e'; ctx.fillRect(-W / 2, -Lt * 0.18, W, 1.6 * s);
      ctx.fillStyle = C_SILVER; ctx.beginPath(); ctx.roundRect(-W * 0.48, -Lt * 0.26, 3.2 * s, 2.6 * s, 0.6 * s); ctx.fill();
      ctx.fillStyle = C_N; ctx.fillRect(-W * 0.48 + 0.6 * s, -Lt * 0.22, 2 * s, 0.7 * s);
      ctx.restore();
      FK.limb(ctx, K.lF, 4.6 * s, C_SUIT, 4.8 * s);
      FK.mitt(ctx, K.lF[2][0] + 1.0 * s, K.lF[2][1] - 0.3 * s, 2.8 * s, '#11131f');
      // head: white hair standing up in static spikes, goggles on the forehead
      ctx.save(); ctx.translate(K.head[0], K.head[1]); ctx.rotate(q.lean + q.head);
      const hr = K.hr, charged = S && (S.seq || S.grip), jit = charged ? 0.12 : 0.05;
      ctx.fillStyle = C_HAIR; ctx.shadowBlur = charged ? 10 : 4; ctx.shadowColor = C_FX;
      ctx.beginPath();
      for (let i = 0; i <= 9; i++) {
        const an = Math.PI * (0.92 + i * 0.135), r = hr * (i % 2 ? 1.0 : 1.55 + Math.sin(t * 9 + i) * jit * 3);
        ctx.lineTo(-hr * 0.1 + Math.cos(an) * r, -hr * 0.1 + Math.sin(an) * r);
      }
      ctx.lineTo(hr * 0.8, hr * 0.2); ctx.lineTo(-hr * 1.0, hr * 0.5); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = C_SKIN; ctx.beginPath(); ctx.arc(hr * 0.15, hr * 0.08, hr * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C_HAIR; ctx.beginPath(); ctx.moveTo(-hr * 0.6, -hr * 0.45); ctx.quadraticCurveTo(hr * 0.3, -hr * 1.05, hr * 1.0, -hr * 0.3); ctx.quadraticCurveTo(hr * 0.35, -hr * 0.5, -hr * 0.6, -hr * 0.45); ctx.fill();
      // goggles up on the forehead
      ctx.strokeStyle = '#3a3f5e'; ctx.lineWidth = hr * 0.18; ctx.beginPath(); ctx.arc(hr * 0.15, hr * 0.08, hr * 0.88, -2.6, -0.2); ctx.stroke();
      for (const gx of [hr * 0.15, hr * 0.68]) { ctx.fillStyle = '#3a3f5e'; ctx.beginPath(); ctx.arc(gx, -hr * 0.62, hr * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C_S; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(gx, -hr * 0.62, hr * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      FK.eyes(ctx, hr * 0.15, hr * 0.15, hr * 0.2, hr * 0.48, { pupil: '#2a5fb8' });
      ctx.fillStyle = '#ff8fa8'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(hr * 0.75, hr * 0.5, hr * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#7a3442'; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.arc(hr * 0.5, hr * 0.48, hr * 0.14, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.restore();
      // front arm and the horseshoe magnet held out
      FK.limb(ctx, K.aF, 4.2 * s, C_SUIT, 4 * s);
      const hx = K.aF[2][0], hy = K.aF[2][1], an = q.aF[0] + q.aF[1], dx = Math.sin(an), dy = Math.cos(an);
      ctx.save(); ctx.translate(hx + dx * 4 * s, hy + dy * 4 * s); ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2);
      const mr = 3.6 * s, mw = 2.2 * s;
      ctx.lineCap = 'butt'; ctx.lineWidth = mw;
      ctx.strokeStyle = C_N; ctx.beginPath(); ctx.arc(0, 0, mr, Math.PI, Math.PI * 1.5); ctx.lineTo(0, -mr); ctx.stroke();
      ctx.strokeStyle = C_S; ctx.beginPath(); ctx.moveTo(0, -mr); ctx.arc(0, 0, mr, Math.PI * 1.5, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = C_N; ctx.beginPath(); ctx.moveTo(-mr, 0); ctx.lineTo(-mr, mr * 1.1); ctx.stroke();
      ctx.strokeStyle = C_S; ctx.beginPath(); ctx.moveTo(mr, 0); ctx.lineTo(mr, mr * 1.1); ctx.stroke();
      ctx.strokeStyle = C_SILVER; ctx.beginPath(); ctx.moveTo(-mr, mr * 0.75); ctx.lineTo(-mr, mr * 1.25); ctx.moveTo(mr, mr * 0.75); ctx.lineTo(mr, mr * 1.25); ctx.stroke();
      if (S && S.seq) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = C_ARC; ctx.lineWidth = 0.7 * s; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 50); ctx.beginPath(); ctx.moveTo(-mr, mr * 1.3); for (let i = 1; i <= 4; i++) ctx.lineTo(-mr + i * mr / 2, mr * (1.3 + (i % 2 ? 0.35 : 0))); ctx.stroke(); }
      ctx.restore();
      FK.mitt(ctx, hx, hy, 2.3 * s, C_SILVER);
    },
    drawWorld(ctx, V, S) {
      const p = V.p, T = V.T;
      // charges on foes: little sparks circling them
      for (const m of S.marks || []) {
        for (let i = 0; i < m.n; i++) {
          const an = V.now * 5 + i * Math.PI * 2 / m.n, x = V.SX(m.x) + Math.cos(an) * T * m.r, y = V.SY(m.y) + Math.sin(an) * T * m.r * 0.5;
          ctx.beginPath(); ctx.arc(x, y, T * 0.1, 0, Math.PI * 2); FK.glow(ctx, m.n >= MARK_MAX ? C_N : C_S, 0.9); ctx.fill();
          FK.solid(ctx, '#ffffff', 0.9); ctx.font = '900 ' + Math.round(T * 0.16) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', x, y + 0.5);
        }
      }
      for (const w of S.wells || []) {
        const x = V.SX(w.x), y = V.SY(w.y), u = w.t / w.life, R = T * 3.4;
        for (let i = 0; i < 4; i++) { const ph = ((V.now * 0.9 + i / 4) % 1); ctx.beginPath(); ctx.ellipse(x, y, R * (1 - ph), R * (1 - ph) * 0.4, 0, 0, Math.PI * 2); FK.glow(ctx, i % 2 ? C_S : '#b48cff', 0.45 * ph); ctx.lineWidth = 2; ctx.stroke(); }
        const g = ctx.createRadialGradient(x, y, 0, x, y, T * 0.9); g.addColorStop(0, 'rgba(10,8,30,0.95)'); g.addColorStop(1, 'rgba(60,40,140,0)');
        FK.solid(ctx, '#000', 1); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, T * 0.9, T * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        if (u > 0.8) { ctx.beginPath(); ctx.arc(x, y, T * (0.6 + Math.sin(V.now * 40) * 0.1), 0, Math.PI * 2); FK.glow(ctx, C_N, 0.7); ctx.lineWidth = 3; ctx.stroke(); }
      }
      if (S.grip) { const gx = V.SX(S.gripSide > 0 ? p.x + p.w : p.x), gy = V.SY(pcy(p)); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(gx, gy, T * (0.25 + i * 0.15 + (V.now * 2 % 0.15)), 0, Math.PI * 2); FK.glow(ctx, C_S, 0.35); ctx.lineWidth = 1.5; ctx.stroke(); } }
      const q = S.seq;
      if (q && q.kind === 'yank' && q.len) {
        const f = q.f, x0 = V.SX(pcx(p) + f * 0.8), y0 = V.SY(pcy(p) - 0.15), x1 = V.SX(pcx(p) + f * q.len), y1 = y0;
        for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(x0, y0); for (let j = 1; j <= 10; j++) ctx.lineTo(x0 + (x1 - x0) * j / 10, y0 + Math.sin(j * 1.7 + V.now * 40 + i * 2) * T * 0.12); FK.glow(ctx, i ? C_ARC : C_S, 0.8); ctx.lineWidth = i ? 1.5 : 4; ctx.stroke(); }
        for (let j = 0; j < 4; j++) { const xx = x0 + (x1 - x0) * ((V.now * 3 + j / 4) % 1); FK.crescent(ctx, xx, y1, T * 0.3, f > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, f > 0 ? Math.PI * 1.4 : Math.PI * 0.4, T * 0.08, C_S, 0.6); }
      }
      if (q && (q.kind === 'orbit')) for (let i = 0; i < 2; i++) {
        const an = q.t * 16 + i * Math.PI, x = V.SX(pcx(p) + Math.cos(an) * 1.3), y = V.SY(pcy(p) + Math.sin(an) * 1.3);
        FK.crescent(ctx, V.SX(pcx(p)), V.SY(pcy(p)), T * 1.3, an - 1.0, an, T * 0.15, i ? C_N : C_S, 0.45);
        ctx.save(); ctx.translate(x, y); ctx.rotate(an * 2); FK.solid(ctx, i ? C_N : C_S, 1); ctx.beginPath(); ctx.moveTo(0, -T * 0.22); ctx.lineTo(T * 0.13, 0); ctx.lineTo(0, T * 0.22); ctx.lineTo(-T * 0.13, 0); ctx.closePath(); ctx.fill(); FK.solid(ctx, '#ffffff', 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      }
      if (q && q.kind === 'magnetar') for (let i = 0; i < 3; i++) { const an = V.now * 14 + i * Math.PI * 2 / 3; FK.crescent(ctx, V.SX(pcx(p)), V.SY(pcy(p)), T * 2.1, an, an + 1.3, T * 0.3, i % 2 ? C_N : C_S, 0.55); }
      if (q && q.kind === 'railgun' && q.t < 0.22) { const k2 = q.t / 0.22; ctx.beginPath(); ctx.arc(V.SX(pcx(p) + q.f * 1.0), V.SY(pcy(p) - 0.15), T * (0.5 - 0.35 * k2), 0, Math.PI * 2); FK.glow(ctx, C_N, 0.5 + 0.5 * k2); ctx.lineWidth = 3; ctx.stroke(); }
    },
    drawFx(ctx, V, f, u, a) {
      const T = V.T;
      if (f.k === 'arc') {
        const x0 = V.SX(f.x0), y0 = V.SY(f.y0), x1 = V.SX(f.x1), y1 = V.SY(f.y1), n = 7, nx = -(y1 - y0), ny = x1 - x0, d = Math.hypot(nx, ny) || 1;
        for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i < n; i++) { const o = Math.sin(f.sd + i * 2.3 + k * 1.1 + V.now * 30) * T * 0.18; ctx.lineTo(x0 + (x1 - x0) * i / n + nx / d * o, y0 + (y1 - y0) * i / n + ny / d * o); } ctx.lineTo(x1, y1); FK.glow(ctx, k ? '#ffffff' : C_FX, a); ctx.lineWidth = k ? 1.2 : 3; ctx.stroke(); }
        return true;
      }
      if (f.k === 'trail') { ctx.beginPath(); ctx.arc(V.SX(f.x), V.SY(f.y), T * 0.3 * a, 0, Math.PI * 2); FK.glow(ctx, Math.floor(f.x * 3) % 2 ? C_N : C_S, 0.5 * a); ctx.fill(); return true; }
      if (f.k === 'field') {
        const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R;
        for (let i = 0; i < 3; i++) { const ph = f.out ? FK.easeOut(Math.min(1, u * 1.4 + i * 0.12)) : 1 - ((u + i / 3) % 1); ctx.beginPath(); ctx.arc(x, y, R * ph, 0, Math.PI * 2); FK.glow(ctx, f.c, a * 0.6); ctx.lineWidth = 3; ctx.stroke(); }
        for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + u; const r1 = R * (f.out ? 0.3 + u * 0.7 : 1 - u * 0.7), r2 = r1 + T * 0.35; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); FK.glow(ctx, '#ffffff', a * 0.6); ctx.lineWidth = 2; ctx.stroke(); }
        return true;
      }
      if (f.k === 'column') {
        const x = V.SX(f.x), y = V.SY(f.y), H = T * f.H * Math.min(1, u * 4), W = T * 0.9 * (1 - u * 0.4);
        const g = ctx.createLinearGradient(0, y, 0, y - H); g.addColorStop(0, 'rgba(77,163,255,0)'); g.addColorStop(0.3, 'rgba(77,163,255,' + (0.5 * a) + ')'); g.addColorStop(1, 'rgba(255,77,94,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - W / 2, y - H, W, H);
        for (let i = 0; i < 5; i++) { const yy = y - ((V.now * 6 + i / 5) % 1) * H; ctx.beginPath(); ctx.ellipse(x, yy, W * 0.6, W * 0.15, 0, 0, Math.PI * 2); FK.glow(ctx, i % 2 ? C_N : C_S, a * 0.8); ctx.lineWidth = 2; ctx.stroke(); }
        return true;
      }
      if (f.k === 'rail') {
        const x0 = V.SX(f.x), y = V.SY(f.y), x1 = V.SX(f.x + f.f * f.len), w = T * 0.45 * (1 - u);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = C_N; ctx.fillRect(Math.min(x0, x1), y - w, Math.abs(x1 - x0), w * 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.min(x0, x1), y - w * 0.35, Math.abs(x1 - x0), w * 0.7);
        for (let i = 0; i < 6; i++) { const xx = x0 + (x1 - x0) * ((i + u * 3) % 6) / 6; ctx.beginPath(); ctx.ellipse(xx, y, T * 0.12, w * 1.6, 0, 0, Math.PI * 2); FK.glow(ctx, C_S, a * 0.8); ctx.lineWidth = 2; ctx.stroke(); }
        return true;
      }
      return false;
    },
    // Smash CPU: stack charges with quick hits, cash them in up close, yank from mid range
    ai(I) {
      const S = I.S || {};
      if (S.seq) return null;
      let most = 0; for (const m of S.marks || []) most = Math.max(most, m.n);
      if (I.air) {
        if (I.dy > 0.6 && I.adx < 2.5) return { type: 'tap', v: 'down' };
        if (I.dy < -0.8 && I.adx < 1.5 && !S.airUp) return { type: 'tap', v: 'up' };
        if (I.adx > 1.8 && I.adx < 5 && Math.abs(I.dy) < 1 && !S.airSide) return { type: 'tap', v: 'side' };
        if (I.adx < 1.8 && Math.abs(I.dy) < 1.6) return { type: 'tap', v: '' };
        return null;
      }
      if (I.adx < 1.8 && Math.abs(I.dy) < 1.2) {
        if (most >= 2 || (I.killy && most >= 1)) return I.killy && I.r < 0.4 ? { type: 'charge', v: '', hold: 0.85 } : { type: 'tap', v: 'down' };
        return { type: 'tap', v: '' };
      }
      if (I.dy < -1.2 && I.adx < 1.5) return { type: 'tap', v: 'up' };
      if (I.adx < 6 && Math.abs(I.dy) < 0.8) return I.killy && most >= 2 && I.r < 0.5 ? { type: 'charge', v: 'side', hold: 0.85 } : { type: 'tap', v: 'side' };
      return null;
    },
  });
})();
