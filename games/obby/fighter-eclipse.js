/* Obby Builder: ECLIPSE, the twin-souled duelist. A Mythic fighter, built for Smash.
 *
 * Two souls in one body, swapped with F (or the ☀️/🌙 button):
 *  - SUN: close range. Twin burning blades, an armored rush, fire that lingers.
 *  - MOON: range and tricks. Crescents that come back, blinks to her own crescents, a parry, things that pull.
 *
 * BRANDS: a hit leaves a brand of the form that landed it (☀ Sunbrand / ☾ Moonbrand, up to 3 each on a foe).
 * Switching form DETONATES the brands of the form you leave: Sunbrands burst (SOLAR FLARE: damage and a launch),
 * Moonbrands pull the foe in and hold them (LUNAR TIDE). So the game is weaving: hit in one form, switch, hit in the other.
 * Switching right after a hit also cancels the move you're in (TWIN CANCEL), for combos across both forms.
 *
 * TOTALITY: detonations (and hits) fill it. At 100%, K starts ECLIPSE: for 8 seconds the sky darkens, both souls fuse,
 * every hit is stronger and brands both, and full brands burst on their own. When it ends (or K again) she lets loose
 * CORONA: the frame stops, she crosses the stage to the nearest foe, six cuts of sun and moon and a final blast.
 *
 * 16 MOVES (S / ⚔️ + direction, ground and air, per form) and 8 CHARGED SPECIALS (hold S):
 *  Sun  ground: Solar Edge (3-hit chain) / Flare Rush / Sunrise / Scorch Ring;  air: Halo Spin / Comet Slash / Ascension / Sunfall
 *       charged: Supernova / Solar Lance / Zenith / Meteor Brand
 *  Moon ground: Crescent Toss (comes back) / Moonstep (blink to your crescent) / Moonrise / Tide Parry;
 *       air: New Moon / Lunar Glide / Moonlift / Tidefall
 *       charged: Full Moon / Waning Volley / Starfall / Gravity Tide
 */
(function () {
  'use strict';
  const FK = window.FKit; if (!FK) return;
  const ID = 'cb_eclipse';
  const C_SUN = '#ffb43a', C_SUN2 = '#ff6a1a', C_GOLD = '#ffe08a', C_MOON = '#b9c8ff', C_MOON2 = '#6f7fe0', C_SILVER = '#eef2ff',
        C_CLOAK = '#2a2350', C_CLOAK2 = '#17132f', C_SKIN = '#f0c9a8', C_VOID = '#0b0820', C_ECL = '#ff7ad9';
  const P = { hip: 8.5, torso: 13, neck: -3, head: 8.5, ua: 5.4, fa: 5.4, th: 4.6, sh: 4.6 };
  const U = 34, pose = FK.pose, { ex, ey, pcx, pcy } = FK;
  const BR_MAX = 3, BR_LIFE = 8, ECL_T = 8, SW_CD = 0.45;
  const FORM = { sun: { name: 'SUN', icon: '☀️', c: C_SUN }, moon: { name: 'MOON', icon: '🌙', c: C_MOON } };

  const PO = {
    idle:   pose({ y: 0.5, lean: 0.06, aF: [0.6, 0.9], aB: [-0.3, 0.6], lF: [0.3, -0.15], lB: [-0.3, -0.1] }),
    jump:   pose({ aF: [2.0, 0.5], aB: [1.7, 0.6], lF: [0.8, -1.3], lB: [0.2, -0.9] }),
    fall:   pose({ aF: [1.5, 0.4], aB: [-1.3, 0.4], lF: [0.3, -0.5], lB: [-0.3, -0.3] }),
    cutA:   pose({ y: 1.5, lean: 0.35, aF: [2.6, 0.2], aB: [-0.6, 0.6], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    cutB:   pose({ y: 1.5, lean: 0.4, aF: [0.6, 0.1], aB: [1.6, 0.0], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    cutC:   pose({ y: 2.5, lean: 0.55, aF: [1.6, 0.0], aB: [1.4, 0.1], lF: [1.0, -0.5], lB: [-0.9, -0.1] }),
    rush:   pose({ y: 2, lean: 0.85, head: -0.3, aF: [1.6, 0.0], aB: [-1.3, 0.3], lF: [0.9, -0.8], lB: [-0.9, -0.3] }),
    rise:   pose({ y: -0.5, lean: -0.1, aF: [3.05, 0.1], aB: [-0.5, 0.7], lF: [0.15, -0.2], lB: [-0.3, -0.9] }),
    ring:   pose({ y: 3, lean: 0, head: -0.3, aF: [2.0, 0.2], aB: [-2.0, -0.2], lF: [0.8, -0.7], lB: [-0.8, -0.5] }),
    spin:   pose({ lean: 0, aF: [1.57, 0], aB: [-1.57, 0], lF: [0.5, -1.2], lB: [-0.4, -1.0] }),
    dive:   pose({ y: 1, lean: 0.2, aF: [0.3, 0.1], aB: [-0.3, 0.1], lF: [0.5, -1.5], lB: [-0.1, -1.2] }),
    throw:  pose({ y: 1, lean: 0.3, aF: [1.8, 0.1], aB: [-0.8, 0.6], lF: [0.7, -0.3], lB: [-0.6, -0.1] }),
    wind:   pose({ y: 1, lean: -0.15, aF: [-2.2, -0.3], aB: [0.5, 0.8], lF: [0.5, -0.3], lB: [-0.6, -0.1] }),
    parry:  pose({ y: 2, lean: -0.1, aF: [1.9, 1.2], aB: [1.4, 1.5], lF: [0.7, -0.6], lB: [-0.6, -0.3] }),
    cast:   pose({ y: 0.5, lean: -0.05, aF: [2.9, 0.2], aB: [2.6, 0.3], lF: [0.2, -0.3], lB: [-0.2, -0.4] }),
    float:  pose({ lean: 0, aF: [2.3, 0.5], aB: [-2.3, -0.5], lF: [0.3, -0.9], lB: [-0.2, -0.6] }),
    corona: pose({ y: 1.5, lean: 0.9, aF: [1.6, 0.0], aB: [-1.6, 0.2], lF: [1.0, -0.4], lB: [-1.2, -0.2] }),
  };

  // ------------------------------------------------------------------ helpers
  function startSeq(S, kind, o) { S.seq = Object.assign({ kind, t: 0, hits: new Set() }, o || {}); }
  const moveX = FK.moveX;
  const ecl = S => S.ecl > 0;
  const formC = S => ecl(S) ? C_ECL : FORM[S.form].c;
  function chime(hi) { FK.tone(hi ? 1320 : 990, { type: 'sine', dur: 0.25, vol: 0.08 }); FK.tone(hi ? 1760 : 1320, { type: 'sine', dur: 0.3, vol: 0.06, delay: 0.05 }); }
  function burn() { FK.noise({ dur: 0.22, cut: 900, cutEnd: 300, q: 0.8, vol: 0.2 }); }
  function slash(big) { FK.whoosh(false, big); FK.tone(big ? 660 : 880, { type: 'triangle', dur: 0.07, slide: 300, vol: 0.08 }); }
  function boom(big) { FK.thud(big); burn(); }
  function gain(S, n) {
    if (ecl(S) || S.corona) return;
    if (starOn(S, 'lyra')) n *= 1.3;
    const was = S.tot; S.tot = Math.min(100, S.tot + n);
    if (was < 100 && S.tot >= 100) { S.totReady = 1; chime(true); }
  }

  // brands on foes
  function brands(S) { if (!S.br) S.br = new Map(); return S.br; }
  function brandOf(S, e) { return brands(S).get(e) || null; }
  function addBrand(S, e, form, n) {
    if (!e || e.dead) return;
    const M = brands(S), b = M.get(e) || { sun: 0, moon: 0, t: 0 };
    if (ecl(S)) { b.sun = Math.min(BR_MAX, b.sun + (n || 1)); b.moon = Math.min(BR_MAX, b.moon + (n || 1)); }
    else b[form] = Math.min(BR_MAX, b[form] + (n || 1));
    b.t = 0; M.set(e, b);
    // in ECLIPSE full brands burst on their own (a little Corona)
    if (ecl(S) && b.sun >= BR_MAX && b.moon >= BR_MAX) {
      M.delete(e);
      FK.hit(S, e, 3, { kx: (Math.sign(ex(e) - S.px) || 1) * 7, ky: -8, stun: 0.5, c: C_ECL, big: true, stop: 0.06 });
      S.fx.push({ k: 'corona', x: ex(e), y: ey(e), R: 1.4, t: 0, life: 0.45 });
      chime(false);
    }
  }
  // a hit by Eclipse: stronger in ECLIPSE, leaves a brand, fills Totality
  function hitB(S, e, dmg, o, form) {
    const fm = form || S.form;
    let m = ecl(S) ? 1.2 : 1;
    if (fm === 'sun' && tal(S, 'sun5')) m *= 1.1;
    if (starOn(S, 'draco')) m *= 1.1;
    if (fm === 'moon' && starOn(S, 'orion')) dmg += 1;
    if (starOn(S, 'scorpius') && !S.psn.has(e)) poison(S, e, 1.5);
    FK.hit(S, e, dmg * m, Object.assign({ c: ecl(S) ? C_ECL : FORM[form || S.form].c }, o));
    if (o && o.noBrand) return;
    addBrand(S, e, form || S.form, 1);
    S.lastHit = 0; gain(S, 2.5);
  }
  // switch soul: detonate what the form you leave has branded
  function detonate(S, p, form) {
    let any = 0;
    for (const [e, b] of brands(S)) {
      const n = b[form]; if (!n || e.dead) continue;
      b[form] = 0; any += n;
      if (form === 'sun') {
        const fb = tal(S, 'sun2') ? 1 : 0;
        FK.hit(S, e, 1 + (1.5 + 0.5 * fb) * n, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * (4 + 2 * n), ky: -6 - (2.5 + 1.5 * fb) * n, stun: 0.5, c: C_SUN2, big: n >= 2, stop: n >= 3 ? 0.1 : 0.04 });
        S.fx.push({ k: 'flare', x: ex(e), y: ey(e), R: 0.9 + 0.35 * n, t: 0, life: 0.5 });
      } else {
        // pulled toward her and held a moment
        const goal = pcx(p) + (Math.sign(ex(e) - pcx(p)) || 1) * 1.2, dx = goal - ex(e), deep = tal(S, 'moon2') ? 1.5 : 1, step = Math.sign(dx) * Math.min(Math.abs(dx), (1.2 + 0.9 * n) * deep);
        for (let k = 8; k >= 1; k--) { const nx = e.x + step * k / 8; if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) { e.x = nx; break; } }
        FK.hit(S, e, Math.max(1, n - 1), { kx: -Math.sign(step) * 1, ky: -2, stun: (0.45 + 0.2 * n) * deep, c: C_MOON, big: n >= 3 });
        S.fx.push({ k: 'tide', x: ex(e), y: ey(e), R: 0.9 + 0.3 * n, t: 0, life: 0.5 });
      }
      if (!b.sun && !b.moon) brands(S).delete(e);
    }
    if (any) {
      gain(S, 11 * any);
      if (!S.cpu) { track(S, 'det', any); addXP(2 * any); }
      FK.label(S, p, form === 'sun' ? 'SOLAR FLARE ×' + any : 'LUNAR TIDE ×' + any, form === 'sun' ? C_SUN : C_MOON, any >= 3);
      if (form === 'sun') boom(any >= 3); else { chime(false); FK.tone(220, { type: 'sine', dur: 0.4, slide: 110, vol: 0.12 }); }
      if (any >= 3) FK.shake(8);
    }
    return any;
  }
  function switchForm(S, p) {
    if (!S || !p || S.corona) return;
    if (S.swCD > 0) return;
    const hitConfirm = S.lastHit < 0.35;
    if (S.seq && !hitConfirm) { S.swQ = 0.5; return; }   // only a hit lets her cancel a move: otherwise the switch waits for the move to end
    const from = S.form;
    S.swQ = 0; S.form = from === 'sun' ? 'moon' : 'sun'; S.swCD = tal(S, 'ecl1') ? 0.3 : SW_CD; S.swFx = 0.35; syncMoves(S);
    if (S.seq && hitConfirm) { S.seq = null; FK.label(S, p, 'TWIN CANCEL', C_ECL); }
    if (!ecl(S)) detonate(S, p, from);
    else if (tal(S, 'ecl6')) { const a = detonate(S, p, 'sun') + detonate(S, p, 'moon'); if (a) FK.label(S, p, 'SYZYGY', C_ECL, true); }
    S.fx.push({ k: 'swap', x: pcx(p), y: pcy(p), to: S.form, t: 0, life: 0.35 });
    FK.tone(S.form === 'sun' ? 520 : 780, { type: 'triangle', dur: 0.12, slide: S.form === 'sun' ? 380 : 1100, vol: 0.1 });
  }
  function pressK(S, p) {
    if (!S || !p) return;
    if (S.corona) return;
    if (ecl(S)) { startCorona(S, p); return; }
    if (S.tot < 100) { FK.label(S, p, 'TOTALITY ' + Math.floor(S.tot) + '%', C_ECL); return; }
    S.tot = 0; S.totReady = 0; S.eclMax = tal(S, 'ecl3') ? 10 : ECL_T; S.ecl = S.eclMax; S.seq = null;
    FK.label(S, p, 'ECLIPSE', C_ECL, true); FK.shake(10); FK.hitstop(0.15);
    S.fx.push({ k: 'corona', x: pcx(p), y: pcy(p), R: 3.2, t: 0, life: 0.8 });
    [196, 247, 294, 392].forEach((f, i) => FK.tone(f, { type: 'sawtooth', dur: 0.9, vol: 0.05, delay: i * 0.06 }));
    chime(true);
  }
  function startCorona(S, p) {
    S.ecl = 0; S.seq = null; S.fx = S.fx.filter(f => f.k === 'pop');   // a clean frame for the title card
    let best = null, bd = 9.5;
    for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < bd) { bd = d; best = e; } }
    S.corona = { t: 0, tgt: best, x0: pcx(p), y0: p.y, f: best ? (ex(best) >= pcx(p) ? 1 : -1) : FK.face(p), cuts: 0, done: 0 };
    FK.hitstop(0.12); FK.shake(6);
    FK.tone(110, { type: 'sawtooth', dur: 0.6, slide: 55, vol: 0.12 });
  }
  function coronaStep(p, dt, S) {
    const C = S.corona; C.t += dt;
    p._armorT = 0.1; p.hpInvuln = Math.max(p.hpInvuln || 0, 0.1);
    S.target = C.t < 0.55 ? PO.cast : PO.corona; S.rate = 40;
    if (C.t < 0.55) { p.vx = 0; p.vy = Math.min(p.vy, 0) * 0.5; if (!C.snd) { C.snd = 1; FK.tone(55, { type: 'sine', dur: 0.6, vol: 0.2 }); } return; }   // the frame holds: the title card
    const e = C.tgt && !C.tgt.dead ? C.tgt : null;
    const END = tal(S, 'ecl5') ? 1.6 : 1.35;
    if (C.t < END) {
      if (e) {
        // cross to them, then cut around them
        const side = C.cuts % 2 ? 1 : -1, gx = ex(e) + side * 0.9 - p.w / 2, gy = e.y + (e.h || 0.9) - p.h;
        p.x += (gx - p.x) * Math.min(1, dt * 22); p.y += (gy - p.y) * Math.min(1, dt * 22); p.vx = 0; p.vy = 0; S.selfMove = true;
        p.dashDir = p.lastMoveDir = -side;
        e.vx = 0; e.vy = 0; e._held = true; e.stunTimer = Math.max(e.stunTimer || 0, 0.4);
      } else { p.vx = 0; p.vy = 0; }
      const n = Math.floor((C.t - 0.55) / 0.13);
      const CUTS = tal(S, 'ecl5') ? 8 : 6;
      if (n > C.cuts - 1 && C.cuts < CUTS) {
        C.cuts++;
        const sun = C.cuts % 2 === 1;
        if (e) { FK.hit(S, e, 1, { kx: 0, ky: 0, stun: 0.4, c: sun ? C_SUN : C_MOON, stop: 0.03 }); }
        S.fx.push({ k: 'cut', x: e ? ex(e) : pcx(p) + C.f, y: e ? ey(e) : pcy(p), a: C.cuts * 1.9, sun, t: 0, life: 0.3 });
        slash(C.cuts >= 5); if (sun) burn(); else FK.tone(1100, { dur: 0.08, slide: 1600, vol: 0.06 });
      }
    } else if (!C.done) {
      C.done = 1; if (e) e._held = false;
      const cx = e ? ex(e) : pcx(p) + C.f * 1.2, cy = e ? ey(e) : pcy(p);
      for (const f of FK.foes()) { const d = Math.hypot(ex(f) - cx, ey(f) - cy); if (d < 2.8) { brands(S).delete(f); FK.hit(S, f, (f === e ? 12 : 6) + (tal(S, 'ecl5') ? 3 : 0), { kx: (Math.sign(ex(f) - pcx(p)) || C.f) * 13, ky: -16, stun: 0.9, c: C_ECL, big: true, stop: 0.2, shake: 16 }); } }
      S.fx.push({ k: 'corona', x: cx, y: cy, R: 3.4, t: 0, life: 0.9 });
      S.fx.push({ k: 'flash', x: cx, y: cy, R: 2.4, c: '#fff4f0', t: 0, life: 0.35 });
      FK.label(S, p, 'CORONA', C_ECL, true); boom(true); chime(true); FK.shake(16);
      if (e && !S.cpu) { track(S, 'corona', 1); addXP(15, '🌘 CORONA landed: +15 XP'); }
    }
    if (C.t > END + 0.4) { S.corona = null; p.vy = -6; }
  }

  // crescents, moons and stars in flight
  function shot(S, o) { S.shots.push(Object.assign({ t: 0, hs: new Set(), life: 1 }, o)); }

  // ------------------------------------------------------------------ the moves
  const SEQ = {
    // ---------------- SUN, ground
    edge(p, dt, S, q) {   // SOLAR EDGE: three cuts
      const f = q.f, i = Math.min(2, Math.floor(q.t / 0.14));
      S.target = [PO.cutA, PO.cutB, PO.cutC][i]; S.rate = 55;
      if (q.last !== i) {
        q.last = i; slash(i === 2);
        const R = i === 2 ? 1.9 : 1.6;
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > -0.3 && al < R && Math.abs(ey(e) - pcy(p)) < 1.1) hitB(S, e, i === 2 ? 3 : 1, { kx: f * (i === 2 ? 6 : 1.5), ky: i === 2 ? -5 : -1.5, stun: i === 2 ? 0.45 : 0.3, stop: i === 2 ? 0.05 : 0.02 }, 'sun'); }
        S.fx.push({ k: 'arcS', x: pcx(p) + f * 0.6, y: pcy(p) - 0.1, f, R: R, a: i, sun: 1, t: 0, life: 0.18 });
      }
      moveX(p, f * 1.3 * dt);
      if (q.t > 0.56) S.seq = null;
    },
    rush(p, dt, S, q) {   // FLARE RUSH
      const f = q.f, D = 0.3;
      S.target = PO.rush; S.rate = 45;
      if (q.t < D) {
        if (!moveX(p, f * 15 * dt)) q.t = D; S.selfMove = true;
        p._armorT = 0.08;
        if (Math.random() < 0.9) S.fx.push({ k: 'ember', x: pcx(p) - f * 0.4, y: pcy(p) + (Math.random() - 0.5) * 0.6, vx: -f * 2, vy: -1.5, t: 0, life: 0.4 });
        if (Math.floor(q.t / 0.1) !== q.tick) { q.tick = Math.floor(q.t / 0.1); q.hits = new Set(); }
        for (const e of FK.foes()) { if (q.hits.has(e)) continue; const al = (ex(e) - pcx(p)) * f; if (al > -0.3 && al < 1.3 && Math.abs(ey(e) - pcy(p)) < 1) { q.hits.add(e); hitB(S, e, 2, { kx: f * 7, ky: -3, stun: 0.35 }, 'sun'); } }
        if (!q.snd) { q.snd = 1; burn(); FK.whoosh(false, true); }
      } else if (q.t > D + 0.2) S.seq = null;
    },
    sunrise(p, dt, S, q) {
      const f = q.f;
      if (q.t < 0.08) { S.target = PO.cutC; S.rate = 40; return; }
      if (!q.go) { q.go = 1; p.vy = -11; p.onGround = false; slash(true); burn(); }
      S.target = PO.rise; S.rate = 45;
      if (q.t < 0.32) for (const e of FK.foes()) { if (q.hits.has(e)) continue; const al = (ex(e) - pcx(p)) * f, dy = ey(e) - pcy(p); if (al > -0.6 && al < 1.6 && dy < 1.6 && dy > -2.8) { q.hits.add(e); hitB(S, e, 4, { kx: f * 2, ky: -13, stun: 0.55, big: true, stop: 0.07 }, 'sun'); } }
      if (Math.random() < 0.8) S.fx.push({ k: 'ember', x: pcx(p) + f * 0.6, y: pcy(p), vx: 0, vy: 2, t: 0, life: 0.35 });
      if (q.t > 0.48) S.seq = null;
    },
    scorch(p, dt, S, q) {
      S.target = PO.ring; S.rate = 40;
      if (!q.go && q.t > 0.07) {
        q.go = 1;
        for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < 1.9) hitB(S, e, 3, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 6, ky: -6, stun: 0.45, stop: 0.04 }, 'sun'); }
        S.fx.push({ k: 'firering', x: pcx(p), y: p.y + p.h, R: 1.9, t: 0, life: 0.5 });
        boom(false);
      }
      if (q.t > 0.42) S.seq = null;
    },
    // ---------------- SUN, air
    halo(p, dt, S, q) {
      const R = 1.45;
      S.target = PO.spin; S.rate = 50; S.spin = q.t * 28;
      p.vy = Math.min(p.vy, 1.5);
      if (Math.floor(q.t / 0.12) !== q.tick) { q.tick = Math.floor(q.t / 0.12); q.hits = new Set(); if (q.tick % 2 === 0) slash(false); }
      for (const e of FK.within(pcx(p), pcy(p), R)) { if (q.hits.has(e)) continue; q.hits.add(e); hitB(S, e, 1, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -4, stun: 0.3 }, 'sun'); }
      if (q.t > 0.46) { S.seq = null; S.spin = 0; }
    },
    comet(p, dt, S, q) {   // COMET SLASH: down-forward... no: forward and a little up, gets her back
      const f = q.f, D = 0.24;
      S.target = PO.rush; S.rate = 50;
      if (!q.go) { q.go = 1; slash(true); burn(); }
      if (q.t < D) {
        p.vx = f * 17; p.vy = -4; S.selfMove = true;
        for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 1.0 && Math.abs(ey(e) - pcy(p)) < 1.0) { q.hits.add(e); hitB(S, e, 4, { kx: f * 8, ky: -6, stun: 0.5, big: true, stop: 0.06 }, 'sun'); } }
        S.fx.push({ k: 'ember', x: pcx(p), y: pcy(p), vx: -f * 3, vy: 0, t: 0, life: 0.3 });
      } else { p.vx = f * 4; if (q.t > D + 0.15) S.seq = null; }
    },
    ascend(p, dt, S, q) {
      const f = q.f;
      if (!q.go) { q.go = 1; p.vy = -15; p.onGround = false; burn(); slash(true); }
      S.target = PO.rise; S.rate = 40; S.spin = q.t * 20;
      if (q.t < 0.32) for (const e of FK.within(pcx(p), p.y - 0.2, 1.3)) { if (q.hits.has(e)) continue; q.hits.add(e); hitB(S, e, 3, { kx: f * 1.5, ky: -11, stun: 0.45 }, 'sun'); }
      S.fx.push({ k: 'ember', x: pcx(p) + (Math.random() - 0.5) * 0.6, y: p.y + p.h, vx: 0, vy: 3, t: 0, life: 0.35 });
      if (q.t > 0.42) { S.seq = null; S.spin = 0; }
    },
    sunfall(p, dt, S, q) {
      const f = q.f;
      S.target = PO.dive; S.rate = 40;
      if (q.t < 0.1) { p.vy = -2; return; }
      p.vy = 25; p.vx = f * 2;
      for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 0.9 && ey(e) > p.y + p.h * 0.4 && ey(e) < p.y + p.h + 0.8) { q.hits.add(e); hitB(S, e, 4, { kx: f * 2, ky: 14, stun: 0.5, big: true, stop: 0.07 }, 'sun'); } }
      if (Math.random() < 0.9) S.fx.push({ k: 'ember', x: pcx(p), y: p.y, vx: 0, vy: -3, t: 0, life: 0.3 });
      if (p.onGround && q.t > 0.12) {
        for (const e of FK.foes()) if (!q.hits.has(e) && Math.abs(ex(e) - pcx(p)) < 1.7 && Math.abs(ey(e) - (p.y + p.h - 0.5)) < 1.2) hitB(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 5, ky: -6, stun: 0.45 }, 'sun');
        S.fx.push({ k: 'firering', x: pcx(p), y: p.y + p.h, R: 1.7, t: 0, life: 0.45 });
        boom(false); FK.shake(6); S.seq = null;
      }
      if (q.t > 1.4) S.seq = null;
    },
    // ---------------- SUN, charged
    supernova(p, dt, S, q) {
      S.target = q.t < 0.3 ? PO.cast : PO.ring; S.rate = 40;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      if (q.t < 0.3) { if (Math.random() < 0.8) { const an = Math.random() * 6.28; S.fx.push({ k: 'ember', x: pcx(p) + Math.cos(an) * 2.2, y: pcy(p) + Math.sin(an) * 2.2, vx: -Math.cos(an) * 6, vy: -Math.sin(an) * 6, t: 0, life: 0.3 }); } return; }
      if (!q.go) {
        q.go = 1;
        for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < 2.7) hitB(S, e, 7, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 11, ky: -10, stun: 0.6, big: true, stop: 0.12 }, 'sun'); }
        S.fx.push({ k: 'flare', x: pcx(p), y: pcy(p), R: 2.8, t: 0, life: 0.6 });
        S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 1.8, c: '#fff0c0', t: 0, life: 0.3 });
        boom(true); FK.shake(12);
      }
      if (q.t > 0.65) S.seq = null;
    },
    lance(p, dt, S, q) {
      const f = q.f;
      S.target = q.t < 0.18 ? PO.wind : PO.cutC; S.rate = 50;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      if (q.t < 0.18) return;
      if (!q.go) {
        q.go = 1; let len = 6.5;
        for (let d = 0.5; d <= len; d += 0.25) if (FK.blocked(pcx(p) + f * d - 0.1, pcy(p) - 0.2, 0.2, 0.2)) { len = d; break; }
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > 0 && al < len + 0.4 && Math.abs(ey(e) - pcy(p)) < 0.8) hitB(S, e, 6, { kx: f * 12, ky: -5, stun: 0.6, big: true, stop: 0.1 }, 'sun'); }
        S.fx.push({ k: 'lance', x: pcx(p) + f * 0.7, y: pcy(p) - 0.1, f, len: len - 0.7, t: 0, life: 0.35 });
        moveX(p, f * 0.6); slash(true); boom(true); FK.shake(8);
      }
      if (q.t > 0.55) S.seq = null;
    },
    zenith(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cast; S.rate = 40;
      if (!q.go) { q.go = 1; S.fx.push({ k: 'pillar', x: pcx(p) + f * 0.9, y: p.y + p.h, H: 5, t: 0, life: 0.7 }); burn(); boom(false); if (q.air) p.vy = -6; }
      const n = Math.floor(q.t / 0.12);
      if (n !== q.tick && n < 4) {
        q.tick = n; q.hits = new Set();
        for (const e of FK.foes()) { const dx = Math.abs(ex(e) - (pcx(p) + f * 0.9)), dy = ey(e) - (p.y + p.h); if (dx < 1.0 && dy < 0.3 && dy > -5) hitB(S, e, n === 3 ? 5 : 1, { kx: f, ky: n === 3 ? -16 : -6, stun: 0.5, big: n === 3, stop: n === 3 ? 0.08 : 0 }, 'sun'); }
      }
      if (q.t > 0.6) S.seq = null;
    },
    meteorbrand(p, dt, S, q) {
      const f = q.f;
      S.target = q.air && !p.onGround ? PO.dive : PO.ring; S.rate = 40;
      if (q.air && !p.onGround && q.t < 1.2) { p.vy = 24; return; }
      if (!q.go) {
        q.go = 1; const fy = p.y + p.h;
        for (const e of FK.foes()) if (Math.abs(ex(e) - pcx(p)) < 2 && Math.abs(ey(e) - (fy - 0.5)) < 1.3) hitB(S, e, 5, { kx: (Math.sign(ex(e) - pcx(p)) || f) * 6, ky: -9, stun: 0.5, big: true, stop: 0.08 }, 'sun');
        S.fields.push({ x: pcx(p), fy, t: 0, life: 2.4, tick: 0 }); if (S.fields.length > 2) S.fields.shift();
        S.fx.push({ k: 'firering', x: pcx(p), y: fy, R: 2.2, t: 0, life: 0.5 });
        boom(true); FK.shake(9);
      }
      if (q.t > 0.4 || (q.go && q.t > 0.25)) S.seq = null;
    },

    // ---------------- MOON, ground
    toss(p, dt, S, q) {   // CRESCENT TOSS: out, and back
      const f = q.f;
      S.target = q.t < 0.08 ? PO.wind : PO.throw; S.rate = 50;
      if (!q.go && q.t > 0.08) { q.go = 1; shot(S, { k: 'cres', x: pcx(p) + f * 0.6, y: pcy(p) - 0.15, vx: f * 13, vy: 0, f, life: 1.3, back: 0.38, dmg: 2 }); FK.whoosh(false, false); }
      if (q.t > 0.3) S.seq = null;
    },
    moonstep(p, dt, S, q) {   // MOONSTEP: blink to your newest crescent, else forward
      const f = q.f;
      S.target = PO.float; S.rate = 50;
      if (!q.go) {
        q.go = 1;
        const c = S.shots.slice().reverse().find(s => s.k === 'cres' || s.k === 'moon');
        const ox = pcx(p), oy = pcy(p);
        let tx = null, ty = null;
        if (c) { tx = c.x - p.w / 2; ty = c.y - p.h / 2; if (FK.blocked(tx, ty, p.w, p.h)) tx = null; }
        if (tx == null) { tx = p.x; ty = p.y; for (let d = 0.25; d <= 3.4; d += 0.25) { if (FK.blocked(p.x + f * d, p.y, p.w, p.h - 0.05)) break; tx = p.x + f * d; } }
        p.x = tx; p.y = ty; p.vx = 0; p.vy = Math.min(p.vy, 0); S.selfMove = true; S.lastPX = p.x; S.lastPY = p.y;
        // where she left, a cut hangs in the air
        S.fx.push({ k: 'cut', x: ox, y: oy, a: 0.6, sun: 0, t: 0, life: 0.3 });
        S.fx.push({ k: 'blink', x0: ox, y0: oy, x1: pcx(p), y1: pcy(p), t: 0, life: 0.3 });
        for (const e of FK.foes()) {
          // anyone on the line she crossed
          const ax = ox, ay = oy, bx = pcx(p), by = pcy(p), L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
          const u = Math.max(0, Math.min(1, ((ex(e) - ax) * (bx - ax) + (ey(e) - ay) * (by - ay)) / L2)), d = Math.hypot(ex(e) - (ax + u * (bx - ax)), ey(e) - (ay + u * (by - ay)));
          if (d < 0.8) hitB(S, e, 3, { kx: f * 4, ky: -5, stun: 0.45 }, 'moon');
        }
        chime(false);
        if (c) c.t = c.life;   // she took the crescent's place
      }
      if (q.t > 0.25) S.seq = null;
    },
    moonrise(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cast; S.rate = 45;
      if (!q.go && q.t > 0.06) { q.go = 1; shot(S, { k: 'cres', x: pcx(p) + f * 0.3, y: p.y - 0.2, vx: f * 2, vy: -12, f, life: 0.7, dmg: 3, up: 1 }); FK.whoosh(true, false); }
      if (q.t > 0.32) S.seq = null;
    },
    parry(p, dt, S, q) {   // TIDE PARRY: a still moment; a hit is countered (and Totality jumps)
      S.target = PO.parry; S.rate = 50;
      if (!q.go) { q.go = 1; p._parryT = tal(S, 'moon4') ? 0.42 : 0.32; FK.tone(1500, { type: 'sine', dur: 0.15, vol: 0.06 }); }
      p.vx = 0;
      if (q.t > 0.45) S.seq = null;
    },
    // ---------------- MOON, air
    newmoon(p, dt, S, q) {
      S.target = PO.float; S.rate = 45;
      p.vy = Math.min(p.vy, 1.2);
      if (!q.go && q.t > 0.08) {
        q.go = 1;
        for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < 1.7) hitB(S, e, 3, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 5, ky: -4, stun: 0.45 }, 'moon'); }
        S.fx.push({ k: 'tide', x: pcx(p), y: pcy(p), R: 1.7, t: 0, life: 0.45 });
        FK.tone(330, { type: 'sine', dur: 0.3, slide: 165, vol: 0.12 });
      }
      if (q.t > 0.4) S.seq = null;
    },
    glide(p, dt, S, q) {   // LUNAR GLIDE: a blink forward in the air (gets her back)
      const f = q.f;
      S.target = PO.float; S.rate = 50;
      if (!q.go) {
        q.go = 1; const ox = pcx(p), oy = pcy(p);
        for (let d = 0.25; d <= 3.8; d += 0.25) { if (FK.blocked(p.x + f * 0.25, p.y - 0.12, p.w, p.h - 0.05)) break; p.x += f * 0.25; p.y -= 0.12; }
        p.vx = f * 3; p.vy = -3; S.selfMove = true; S.lastPX = p.x; S.lastPY = p.y;
        S.fx.push({ k: 'blink', x0: ox, y0: oy, x1: pcx(p), y1: pcy(p), t: 0, life: 0.3 });
        for (const e of FK.foes()) if (Math.abs(ey(e) - (oy + pcy(p)) / 2) < 1 && (ex(e) - Math.min(ox, pcx(p))) * (ex(e) - Math.max(ox, pcx(p))) < 0) hitB(S, e, 3, { kx: f * 5, ky: -5, stun: 0.45 }, 'moon');
        chime(false);
      }
      if (q.t > 0.22) S.seq = null;
    },
    moonlift(p, dt, S, q) {
      const f = q.f;
      if (!q.go) { q.go = 1; p.vy = -13; p.onGround = false; shot(S, { k: 'cres', x: pcx(p), y: p.y - 0.4, vx: 0, vy: -10, f, life: 0.45, dmg: 2, up: 1 }); chime(false); }
      S.target = PO.cast; S.rate = 35;
      if (q.t > 0.3) { S.drift = 0.9; S.seq = null; }
    },
    tidefall(p, dt, S, q) {
      const f = q.f;
      S.target = PO.float; S.rate = 45;
      if (!q.go) { q.go = 1; p.vy = -3; shot(S, { k: 'cres', x: pcx(p), y: p.y + p.h, vx: 0, vy: 15, f, life: 0.6, dmg: 3, down: 1 }); FK.whoosh(false, false); }
      p.vy = Math.min(p.vy, 1);
      if (q.t > 0.3) S.seq = null;
    },
    // ---------------- MOON, charged
    fullmoon(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cast; S.rate = 40;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      if (!q.go && q.t > 0.15) { q.go = 1; shot(S, { k: 'moon', x: pcx(p) + f * 1.0, y: pcy(p) - 0.4, vx: f * 3.2, vy: 0, f, life: 2.2, dmg: 1, tick: 0 }); chime(true); }
      if (q.t > 0.4) S.seq = null;
    },
    volley(p, dt, S, q) {
      const f = q.f;
      S.target = PO.throw; S.rate = 50;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      const n = Math.floor((q.t - 0.05) / 0.08);
      if (n >= 0 && n < 3 && n !== q.last) { q.last = n; const an = (n - 1) * 0.28; shot(S, { k: 'cres', x: pcx(p) + f * 0.6, y: pcy(p) - 0.15, vx: f * 14 * Math.cos(an), vy: 14 * Math.sin(an), f, life: 0.9, dmg: 3, big: 1 }); FK.whoosh(false, false); }
      if (q.t > 0.45) S.seq = null;
    },
    starfall(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cast; S.rate = 40;
      if (q.air) p.vy = Math.min(p.vy, 0.5);
      const n = Math.floor((q.t - 0.1) / 0.07);
      if (n >= 0 && n < 7 && n !== q.last) { q.last = n; const x = pcx(p) + f * (1 + n * 0.85) + (Math.random() - 0.5) * 0.4; shot(S, { k: 'star', x, y: p.y - 6, vx: f * 1.5, vy: 17, f, life: 0.9, dmg: 2, down: 1 }); if (n % 2 === 0) chime(false); }
      if (q.t > 0.7) S.seq = null;
    },
    gtide(p, dt, S, q) {
      S.target = PO.parry; S.rate = 40;
      if (q.air && !p.onGround && q.t < 1.2) { p.vy = 20; return; }
      if (!q.go) {
        q.go = 1; const fy = p.y + p.h;
        for (const sd of [-1, 1]) shot(S, { k: 'wave', x: pcx(p) + sd * 0.4, y: fy - 0.45, vx: sd * 11, vy: 0, f: sd, life: 0.6, dmg: 3, fy });
        S.fx.push({ k: 'tide', x: pcx(p), y: fy - 0.3, R: 2, t: 0, life: 0.5 });
        FK.tone(140, { type: 'sine', dur: 0.6, slide: 70, vol: 0.18 }); FK.shake(6);
      }
      if (q.t > 0.35) S.seq = null;
    },
  };

  // ------------------------------------------------------------------ the move lists
  const NAME = {
    edge: 'Solar Edge', rush: 'Flare Rush', sunrise: 'Sunrise', scorch: 'Scorch Ring', halo: 'Halo Spin', comet: 'Comet Slash', ascend: 'Ascension', sunfall: 'Sunfall',
    toss: 'Crescent Toss', moonstep: 'Moonstep', moonrise: 'Moonrise', parry: 'Tide Parry', newmoon: 'New Moon', glide: 'Lunar Glide', moonlift: 'Moonlift', tidefall: 'Tidefall',
    // Skill Tree alternatives
    cleave: 'Dawn Cleave', wheel: 'Helio Wheel', twin: 'Twin Crescents', phase: 'Phase Swap',
    // constellation moves
    pounce: "Lion's Pounce", roar: 'Mane Roar', stinger: 'Stinger Dive', taillash: 'Tail Lash', swan: 'Swan Glide', wingbeat: 'Wingbeat',
    arrow: "Hunter's Arrow", belt: 'Belt Strike', chord: 'Harp Chord', lullaby: 'Lullaby', breath: "Dragon's Breath", serpent: 'Serpent Rise',
  };
  const CD = { edge: 0.2, rush: 0.4, sunrise: 0.35, scorch: 0.4, halo: 0.3, comet: 0.35, ascend: 0.3, sunfall: 0.35, toss: 0.35, moonstep: 0.4, moonrise: 0.35, parry: 0.5,
    newmoon: 0.35, glide: 0.35, moonlift: 0.3, tidefall: 0.4, cleave: 0.45, wheel: 0.35, twin: 0.35, phase: 0.6, pounce: 0.45, roar: 0.6, stinger: 0.35, taillash: 0.5,
    swan: 0.4, wingbeat: 0.15, arrow: 0.3, belt: 0.45, chord: 0.55, lullaby: 0.45, breath: 0.5, serpent: 0.45 };
  const KIND = {
    sun:  { ground_neutral: 'edge', ground_side: 'rush', ground_up: 'sunrise', ground_down: 'scorch', air_neutral: 'halo', air_side: 'comet', air_up: 'ascend', air_down: 'sunfall' },
    moon: { ground_neutral: 'toss', ground_side: 'moonstep', ground_up: 'moonrise', ground_down: 'parry', air_neutral: 'newmoon', air_side: 'glide', air_up: 'moonlift', air_down: 'tidefall' },
  };
  const CHG = {
    sun:  { neutral: ['supernova', 'SUPERNOVA'], side: ['lance', 'SOLAR LANCE'], up: ['zenith', 'ZENITH'], down: ['meteorbrand', 'METEOR BRAND'] },
    moon: { neutral: ['fullmoon', 'FULL MOON'], side: ['volley', 'WANING VOLLEY'], up: ['starfall', 'STARFALL'], down: ['gtide', 'GRAVITY TIDE'] },
  };
  // slots with a choice (picked in the Skill Tree's Moves tab once the node that teaches the other is bought)
  const LOAD = {
    'sun.ground_neutral':  [{ id: 'edge' }, { id: 'cleave', node: 'sun1', desc: 'One slow, huge two-handed cleave. Brands twice.' }],
    'sun.air_neutral':     [{ id: 'halo' }, { id: 'wheel', node: 'sun3', desc: 'She rolls forward as a wheel of fire, hitting all the way.' }],
    'moon.ground_neutral': [{ id: 'toss' }, { id: 'twin', node: 'moon1', desc: 'Two crescents at once, one high and one low. They do not come back.' }],
    'moon.ground_side':    [{ id: 'moonstep' }, { id: 'phase', node: 'moon3', desc: 'Swap places with the nearest foe (6 tiles) and leave them dazed.' }],
  };

  // ------------------------------------------------------------------ CONSTELLATIONS: mini-forms (G, or the ✦ button)
  // Each swaps one move in each soul and adds a passive for a while. They're earned in different ways.
  // pts: the star figure in unit space (x right, y down), lines: pairs of indexes
  const CONS = {
    leo: { name: 'Leo', glyph: '♌', c: '#ffcf5a', how: 'Reach Level 5', moves: { 'sun.ground_side': 'pounce', 'moon.ground_neutral': 'roar' }, passive: '+12% speed',
      pts: [[-1, -0.6], [-0.6, -1], [-0.1, -0.9], [0.1, -0.4], [-0.3, 0], [0.6, 0.1], [1.1, 0.3], [0.9, 0.9], [0.2, 0.7]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [5, 6], [6, 7], [5, 8], [8, 4]] },
    scorpius: { name: 'Scorpius', glyph: '♏', c: '#ff6a6a', how: 'Land 3 CORONAs', moves: { 'sun.air_down': 'stinger', 'moon.ground_side': 'taillash' }, passive: 'Hits poison (a little damage over time)',
      pts: [[-1.1, -0.9], [-0.8, -0.6], [-0.5, -0.3], [-0.2, 0.1], [0.1, 0.5], [0.5, 0.8], [0.9, 0.7], [1.1, 0.3], [0.95, 0.0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
    cygnus: { name: 'Cygnus', glyph: '🦢', c: '#bfe6ff', how: 'Beat a level 3 CPU in Smash as Eclipse', moves: { 'moon.air_side': 'swan', 'sun.air_up': 'wingbeat' }, passive: 'A third jump',
      pts: [[0, -1.1], [0, -0.5], [0, 0], [0, 0.6], [0, 1.1], [-1.1, -0.2], [-0.55, -0.1], [0.55, -0.1], [1.1, -0.2]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 2], [2, 7], [7, 8]] },
    orion: { name: 'Orion', glyph: '🏹', c: '#9fc4ff', how: 'Detonate 60 brands', moves: { 'moon.ground_neutral': 'arrow', 'sun.ground_up': 'belt' }, passive: 'Moon hits +1 damage',
      pts: [[-0.6, -1.1], [0.7, -1], [-0.25, 0], [0, 0.05], [0.25, 0.1], [-0.7, 1.1], [0.8, 1], [0.1, -1.4]], lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [7, 1]] },
    lyra: { name: 'Lyra', glyph: '🎵', c: '#e0a8ff', how: 'Play as Eclipse for 60 s while a song plays in Press Play', moves: { 'sun.ground_down': 'chord', 'moon.air_neutral': 'lullaby' }, passive: 'Totality fills 30% faster',
      pts: [[0, -1.1], [-0.35, -0.4], [0.35, -0.4], [-0.45, 0.6], [0.45, 0.6]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
    draco: { name: 'Draco', glyph: '🐉', c: '#7cf0b0', how: 'Earn the other five constellations', moves: { 'sun.ground_neutral': 'breath', 'moon.ground_up': 'serpent' }, passive: 'All hits +10% damage',
      pts: [[-1.1, -0.9], [-0.7, -1.1], [-0.5, -0.7], [-0.9, -0.6], [-0.2, -0.2], [0.3, 0.1], [0.1, 0.6], [0.6, 0.9], [1.1, 0.6], [0.9, 0.1]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
  };
  const CONS_IDS = Object.keys(CONS);

  // ------------------------------------------------------------------ levels, Stars (✦) and the Skill Tree
  const STORE = 'obby_eclipse_prog', MAXLV = 30;
  const need = lv => 40 + lv * 15;
  const NODES = {
    // SUN
    sun1: { br: 'sun', lv: 2, cost: 2, icon: '🌅', name: 'Dawn Cleave', desc: 'Teaches Dawn Cleave: a choice for Sun\'s ground neutral (Moves tab).' },
    sun2: { br: 'sun', lv: 4, cost: 2, icon: '💥', name: 'Flare Burst', parent: 'sun1', desc: 'Solar Flares hit harder and launch higher.' },
    sun3: { br: 'sun', lv: 8, cost: 3, icon: '🎡', name: 'Helio Wheel', parent: 'sun2', desc: 'Teaches Helio Wheel: a choice for Sun\'s air neutral.' },
    sun4: { br: 'sun', lv: 12, cost: 3, icon: '🔥', name: 'Smoulder', parent: 'sun3', desc: 'Sunbrands burn: a foe carrying them takes 1 damage every 2 s.' },
    sun5: { br: 'sun', lv: 20, cost: 4, icon: '👑', name: 'Solar Crown', parent: 'sun4', desc: 'Every Sun hit does +10% damage.' },
    // MOON
    moon1: { br: 'moon', lv: 2, cost: 2, icon: '🌗', name: 'Twin Crescents', desc: 'Teaches Twin Crescents: a choice for Moon\'s ground neutral.' },
    moon2: { br: 'moon', lv: 4, cost: 2, icon: '🌊', name: 'Deep Tide', parent: 'moon1', desc: 'Lunar Tides pull farther and hold 50% longer.' },
    moon3: { br: 'moon', lv: 8, cost: 3, icon: '🔁', name: 'Phase Swap', parent: 'moon2', desc: 'Teaches Phase Swap: a choice for Moon\'s ground side.' },
    moon4: { br: 'moon', lv: 12, cost: 3, icon: '🪞', name: 'Moonlit Counter', parent: 'moon3', desc: 'Tide Parry stays up longer, and a counter gives +35% Totality.' },
    moon5: { br: 'moon', lv: 20, cost: 4, icon: '🥈', name: 'Silver Return', parent: 'moon4', desc: 'Crescents brand twice, and hit twice as hard on the way back.' },
    // ECLIPSE
    ecl1: { br: 'ecl', lv: 3, cost: 2, icon: '🌆', name: 'Twilight Step', desc: 'Switching souls is faster (cooldown 0.45 → 0.3 s).' },
    ecl2: { br: 'ecl', lv: 6, cost: 2, icon: '🌑', name: 'Umbra', parent: 'ecl1', desc: 'Start every fight with 25% Totality.' },
    ecl3: { br: 'ecl', lv: 10, cost: 3, icon: '🌘', name: 'Penumbra', parent: 'ecl2', desc: 'ECLIPSE lasts 10 s instead of 8.' },
    ecl4: { br: 'ecl', lv: 15, cost: 3, icon: '✨', name: 'Starlit', parent: 'ecl3', desc: 'Constellations last 50% longer and come back 5 s sooner.' },
    ecl5: { br: 'ecl', lv: 18, cost: 3, icon: '☀️', name: 'Corona Crown', parent: 'ecl4', desc: 'CORONA cuts 8 times and its blast hits harder.' },
    ecl6: { br: 'ecl', lv: 25, cost: 4, icon: '🪐', name: 'Syzygy', parent: 'ecl5', desc: 'In ECLIPSE, switching souls detonates both kinds of brand at once.' },
  };
  const BRANCH = { sun: { name: 'Sun', c: C_SUN }, moon: { name: 'Moon', c: C_MOON }, ecl: { name: 'Eclipse', c: C_ECL } };
  function loadProg() {
    let j = null; try { j = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) {}
    const d = { lv: 1, xp: 0, stars: 0, tal: {}, load: {}, cons: [], equip: null, st: { det: 0, corona: 0, win3: 0, song: 0 } };
    if (!j || typeof j !== 'object') return d;
    return Object.assign(d, j, { tal: j.tal || {}, load: j.load || {}, cons: j.cons || [], st: Object.assign(d.st, j.st || {}) });
  }
  const PROG = loadProg();
  function saveProg() { try { localStorage.setItem(STORE, JSON.stringify(PROG)); } catch (e) {} }
  let liveS = null;   // the player's own state (the CPU's has S.cpu)
  // what a state has: the player's progress, or a CPU's own roll
  const tal = (S, id) => S && S.cpu ? !!(S.tal && S.tal[id]) : !!PROG.tal[id];
  const conOwned = (S, id) => S && S.cpu ? S.cons === id : PROG.cons.indexOf(id) >= 0;
  function addXP(n, why) {
    if (!(n > 0) || PROG.lv >= MAXLV) return;
    PROG.xp += Math.round(n); let ups = 0;
    while (PROG.lv < MAXLV && PROG.xp >= need(PROG.lv)) { PROG.xp -= need(PROG.lv); PROG.lv++; ups++; PROG.stars += 2 + (PROG.lv % 5 === 0 ? 2 : 0); }
    if (PROG.lv >= MAXLV) PROG.xp = 0;
    saveProg();
    if (ups) {
      const p = window._gamePlayer;
      if (liveS && liveS.active && p && window.selectedCharacter === ID && !window._fighterPass) FK.label(liveS, p, 'LEVEL ' + PROG.lv + '!', C_GOLD, true);
      [523, 659, 784, 1047].forEach((f, i) => FK.tone(f, { dur: 0.22, vol: 0.1, delay: i * 0.09, type: 'triangle' }));
      FK.msg('🌘 Eclipse reached Level ' + PROG.lv + '! +' + (PROG.lv % 5 === 0 ? 4 : 2) + ' ✦ for the Skill Tree');
      checkCons();
    } else if (why) FK.msg(why);
    refreshPanel();
  }
  // progress for the player's own Eclipse only (not a CPU's)
  function track(S, key, n) { if (!S || S.cpu) return; PROG.st[key] = (PROG.st[key] || 0) + n; if (key !== 'song' || PROG.st.song % 10 === 0) saveProg(); checkCons(); }
  function checkCons() {
    const has = id => PROG.cons.indexOf(id) >= 0, got = [];
    const want = { leo: PROG.lv >= 5, scorpius: PROG.st.corona >= 3, cygnus: PROG.st.win3 >= 1, orion: PROG.st.det >= 60, lyra: PROG.st.song >= 60 };
    for (const id in want) if (want[id] && !has(id)) { PROG.cons.push(id); got.push(id); }
    if (!has('draco') && ['leo', 'scorpius', 'cygnus', 'orion', 'lyra'].every(has)) { PROG.cons.push('draco'); got.push('draco'); }
    if (!got.length) return;
    if (!PROG.equip) PROG.equip = got[0];
    saveProg();
    const C = CONS[got[0]], p = window._gamePlayer;
    FK.msg('✦ NEW CONSTELLATION: ' + C.glyph + ' ' + C.name + '! Equip it in Upgrades, then G (or ✦) in a fight.');
    if (liveS && liveS.active && p && window.selectedCharacter === ID) { FK.label(liveS, p, '✦ ' + C.name.toUpperCase(), C.c, true); liveS.fx.push({ k: 'conshow', id: got[0], x: pcx(p), y: pcy(p) - 1.5, t: 0, life: 2.2 }); }
    [784, 988, 1175, 1568].forEach((f, i) => FK.tone(f, { type: 'sine', dur: 0.4, vol: 0.08, delay: i * 0.12 }));
    refreshPanel();
  }
  // the move in a slot right now: a constellation's, else the one chosen in the loadout, else the base
  function kindFor(S, key) {
    const slot = S.form + '.' + key;
    if (S.star && S.star.t > 0) { const m = CONS[S.star.id].moves[slot]; if (m) return m; }
    const L = LOAD[slot]; if (L) { const pick = S.cpu ? (S.load || {})[slot] : PROG.load[slot]; const o = L.find(x => x.id === pick); if (o && (!o.node || tal(S, o.node))) return o.id; }
    return KIND[S.form][key];
  }
  const starOn = (S, id) => !!(S.star && S.star.t > 0 && (!id || S.star.id === id));
  const STAR_T = S => tal(S, 'ecl4') ? 18 : 12, STAR_CD = S => tal(S, 'ecl4') ? 13 : 18;
  function pressG(S, p) {
    if (!S || !p || S.corona) return;
    const id = S.cpu ? S.cons : PROG.equip;
    if (!id || !conOwned(S, id)) { FK.label(S, p, PROG.cons.length ? 'EQUIP A CONSTELLATION (Upgrades)' : 'NO CONSTELLATION YET', '#cfd6ff'); return; }
    if (starOn(S)) return;
    if (S.starCD > 0) { FK.label(S, p, CONS[id].name.toUpperCase() + ' ' + Math.ceil(S.starCD) + 's', '#cfd6ff'); return; }
    S.star = { id, t: STAR_T(S) };
    const C = CONS[id];
    FK.label(S, p, C.glyph + ' ' + C.name.toUpperCase(), C.c, true);
    S.fx.push({ k: 'conshow', id, x: pcx(p), y: pcy(p) - 1.2, t: 0, life: 1.2 });
    [659, 880, 1175].forEach((f, i) => FK.tone(f, { type: 'sine', dur: 0.35, vol: 0.08, delay: i * 0.07 }));
  }

  // ------------------------------------------------------------------ the extra moves (Skill Tree and constellations)
  Object.assign(SEQ, {
    cleave(p, dt, S, q) {   // DAWN CLEAVE
      const f = q.f;
      if (q.t < 0.2) { S.target = PO.wind; S.rate = 30; return; }
      S.target = PO.cutC; S.rate = 50;
      if (!q.go) {
        q.go = 1; slash(true); burn();
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > -0.4 && al < 2.2 && Math.abs(ey(e) - pcy(p)) < 1.3) { hitB(S, e, 5, { kx: f * 9, ky: -6, stun: 0.55, big: true, stop: 0.09 }, 'sun'); addBrand(S, e, 'sun', 1); } }
        S.fx.push({ k: 'arcS', x: pcx(p) + f * 0.6, y: pcy(p) - 0.1, f, R: 2.2, a: 2, sun: 1, t: 0, life: 0.3 });
        FK.shake(5);
      }
      if (q.t > 0.55) S.seq = null;
    },
    wheel(p, dt, S, q) {   // HELIO WHEEL
      const f = q.f;
      S.target = PO.spin; S.rate = 50; S.spin = q.t * 34;
      p.vx = f * 9; p.vy = Math.min(p.vy, 3); S.selfMove = true;
      if (Math.floor(q.t / 0.11) !== q.tick) { q.tick = Math.floor(q.t / 0.11); q.hits = new Set(); burn(); }
      for (const e of FK.within(pcx(p), pcy(p), 1.2)) { if (q.hits.has(e)) continue; q.hits.add(e); hitB(S, e, 1, { kx: f * 4, ky: -4, stun: 0.3 }, 'sun'); }
      S.fx.push({ k: 'ember', x: pcx(p), y: pcy(p) + 0.3, vx: -f * 2, vy: -1, t: 0, life: 0.35 });
      if (q.t > 0.42) { S.seq = null; S.spin = 0; }
    },
    twin(p, dt, S, q) {   // TWIN CRESCENTS
      const f = q.f;
      S.target = q.t < 0.07 ? PO.wind : PO.throw; S.rate = 50;
      if (!q.go && q.t > 0.07) { q.go = 1; for (const a of [-0.22, 0.22]) shot(S, { k: 'cres', x: pcx(p) + f * 0.6, y: pcy(p) - 0.15, vx: f * 14 * Math.cos(a), vy: 14 * Math.sin(a), f, life: 0.7, dmg: 2 }); FK.whoosh(false, false); }
      if (q.t > 0.28) S.seq = null;
    },
    phase(p, dt, S, q) {   // PHASE SWAP
      S.target = PO.float; S.rate = 50;
      if (!q.go) {
        q.go = 1; let best = null, bd = 6;
        for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < bd) { bd = d; best = e; } }
        if (!best) { FK.label(S, p, 'NO ONE TO SWAP', C_MOON); S.seq = null; return; }
        const px0 = p.x, py0 = p.y, ex0 = best.x, ey0 = best.y;
        if (FK.blocked(ex0, ey0 + (best.h || 0.9) - p.h, p.w, p.h - 0.05) || FK.blocked(px0, py0 + p.h - (best.h || 0.9), best.w || 0.9, (best.h || 0.9) - 0.05)) { S.seq = null; return; }
        p.x = ex0 + ((best.w || 0.9) - p.w) / 2; p.y = ey0 + (best.h || 0.9) - p.h; best.x = px0 + (p.w - (best.w || 0.9)) / 2; best.y = py0 + p.h - (best.h || 0.9);
        p.vx = 0; p.vy = 0; S.selfMove = true; S.lastPX = p.x; S.lastPY = p.y;
        S.fx.push({ k: 'blink', x0: ex(best), y0: ey(best), x1: pcx(p), y1: pcy(p), t: 0, life: 0.35 });
        hitB(S, best, 3, { kx: 0, ky: -3, stun: 0.7 }, 'moon'); chime(true);
      }
      if (q.t > 0.3) S.seq = null;
    },
    // ---- LEO
    pounce(p, dt, S, q) {
      const f = q.f;
      S.target = q.t < 0.32 ? PO.rush : PO.cutC; S.rate = 45;
      if (!q.go) { q.go = 1; p.vy = -8; p.vx = f * 12; p.onGround = false; FK.whoosh(true, true); FK.tone(130, { type: 'sawtooth', dur: 0.25, slide: 90, vol: 0.12 }); }
      if (q.t < 0.45) { p.vx = f * 12; S.selfMove = true; for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 1.0 && Math.abs(ey(e) - pcy(p)) < 1.0) { q.hits.add(e); hitB(S, e, 4, { kx: f * 7, ky: -7, stun: 0.5, big: true, stop: 0.07 }, 'sun'); S.fx.push({ k: 'claw', x: ex(e), y: ey(e), f, t: 0, life: 0.3 }); slash(true); } } }
      if ((p.onGround && q.t > 0.12) || q.t > 0.7) S.seq = null;
    },
    roar(p, dt, S, q) {
      const f = q.f;
      S.target = PO.ring; S.rate = 40;
      if (!q.go && q.t > 0.08) {
        q.go = 1;
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f, dy = Math.abs(ey(e) - pcy(p)); if (al > -0.3 && al < 3.2 && dy < 0.6 + al * 0.45) hitB(S, e, 2, { kx: f * 5, ky: -3, stun: 0.95 }, 'moon'); }
        S.fx.push({ k: 'roar', x: pcx(p) + f * 0.5, y: pcy(p) - 0.2, f, t: 0, life: 0.45 });
        FK.tone(90, { type: 'sawtooth', dur: 0.45, slide: 60, vol: 0.18 }); FK.noise({ dur: 0.4, cut: 500, q: 0.7, vol: 0.25 }); FK.shake(5);
      }
      if (q.t > 0.5) S.seq = null;
    },
    // ---- SCORPIUS
    stinger(p, dt, S, q) {
      const f = q.f;
      S.target = PO.dive; S.rate = 40;
      if (q.t < 0.08) { p.vy = -2; return; }
      p.vy = 27; p.vx = f * 4;
      for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 0.9 && ey(e) > p.y + p.h * 0.3 && ey(e) < p.y + p.h + 0.9) { q.hits.add(e); hitB(S, e, 4, { kx: f * 2, ky: 13, stun: 0.5, big: true, stop: 0.07 }, 'sun'); poison(S, e, 3); } }
      if (p.onGround && q.t > 0.1) { S.fx.push({ k: 'ring', x: pcx(p), y: p.y + p.h, R: 1.2, c: '#ff6a6a', t: 0, life: 0.3 }); FK.thud(false); S.seq = null; }
      if (q.t > 1.3) S.seq = null;
    },
    taillash(p, dt, S, q) {
      const f = q.f;
      S.target = q.got ? PO.parry : PO.throw; S.rate = 45;
      if (!q.go) {
        q.go = 1; let best = null, bd = 4;
        for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f; if (al > 0.2 && al < bd && Math.abs(ey(e) - pcy(p)) < 1.1) { bd = al; best = e; } }
        q.len = best ? bd : 3.8; q.got = best;
        if (best) { hitB(S, best, 3, { kx: -f * 2, ky: -3, stun: 0.6 }, 'moon'); poison(S, best, 2.5); FK.smack(true); }
        FK.whoosh(false, false);
      }
      if (q.got && !q.got.dead && q.t < 0.2) { const e = q.got, goal = pcx(p) + f * 1.0 - (e.w || 0.9) / 2, nx = e.x + (goal - e.x) * Math.min(1, dt * 16); if (!FK.blocked(nx, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx; q.len = Math.max(0.6, (ex(e) - pcx(p)) * f); }
      if (q.t > 0.35) S.seq = null;
    },
    // ---- CYGNUS
    swan(p, dt, S, q) {
      const f = q.f;
      S.target = PO.float; S.rate = 40;
      if (!q.go) { q.go = 1; FK.whoosh(false, true); chime(false); }
      if (q.t < 0.8) {
        p.vx = f * 11; p.vy = Math.min(1.2, (p.vy || 0)); S.selfMove = true;
        if (Math.floor(q.t / 0.16) !== q.tick) { q.tick = Math.floor(q.t / 0.16); q.hits = new Set(); }
        for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 1.1 && Math.abs(ey(e) - pcy(p)) < 1.0) { q.hits.add(e); hitB(S, e, 2, { kx: f * 5, ky: -4, stun: 0.35 }, 'moon'); } }
        if (Math.random() < 0.6) S.fx.push({ k: 'feather', x: pcx(p) - f * 0.5, y: pcy(p), vx: -f, vy: 0.8, rot: Math.random() * 6, t: 0, life: 0.8 });
      } else S.seq = null;
    },
    wingbeat(p, dt, S, q) {
      if (!q.go) {
        q.go = 1; S.wings = (S.wings || 0) + 1; if (S.wings < 2) S.airUp = false;   // twice per jump
        p.vy = -13.5; p.onGround = false; FK.whoosh(true, false);
        for (let i = 0; i < 5; i++) S.fx.push({ k: 'feather', x: pcx(p) + (Math.random() - 0.5), y: p.y + p.h, vx: (Math.random() - 0.5) * 2, vy: 1.5, rot: Math.random() * 6, t: 0, life: 0.8 });
        for (const e of FK.within(pcx(p), p.y, 1.2)) hitB(S, e, 2, { kx: q.f * 1.5, ky: -9, stun: 0.4 }, 'sun');
      }
      S.target = PO.jump; S.rate = 40;
      if (q.t > 0.15) S.seq = null;
    },
    // ---- ORION
    arrow(p, dt, S, q) {
      const f = q.f;
      S.target = q.t < 0.12 ? PO.wind : PO.throw; S.rate = 50;
      if (!q.go && q.t > 0.12) { q.go = 1; shot(S, { k: 'arrow', x: pcx(p) + f * 0.6, y: pcy(p) - 0.15, vx: f * 26, vy: 0, f, life: 0.42, dmg: 3 }); FK.tone(1800, { type: 'triangle', dur: 0.08, slide: 700, vol: 0.08 }); FK.whoosh(false, false); }
      if (q.t > 0.3) S.seq = null;
    },
    belt(p, dt, S, q) {
      const f = q.f, n = Math.floor(q.t / 0.11);
      S.target = PO.rise; S.rate = 45;
      if (n !== q.last && n < 3) {
        q.last = n; const x = pcx(p) + f * 0.9, y = pcy(p) - 0.5 - n * 0.9;
        S.fx.push({ k: 'beltstar', x, y, t: 0, life: 0.35 }); chime(n === 2);
        for (const e of FK.foes()) if (Math.abs(ex(e) - x) < 0.9 && Math.abs(ey(e) - y) < 0.9) hitB(S, e, n === 2 ? 4 : 2, { kx: f, ky: n === 2 ? -14 : -7, stun: 0.45, big: n === 2, stop: n === 2 ? 0.07 : 0 }, 'sun');
      }
      if (q.t > 0.45) S.seq = null;
    },
    // ---- LYRA
    chord(p, dt, S, q) {
      S.target = PO.cast; S.rate = 40;
      const n = Math.floor(q.t / 0.15);
      if (n !== q.last && n < 3) {
        q.last = n; const R = 1.2 + n * 0.8;
        S.fx.push({ k: 'chord', x: pcx(p), y: pcy(p), R, t: 0, life: 0.4 });
        FK.tone([523, 659, 784][n], { type: 'triangle', dur: 0.5, vol: 0.12 });
        for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < R + 0.3 && d > R - 1.1) hitB(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * (3 + n), ky: -4 - n, stun: 0.4 }, 'sun'); }
      }
      if (q.t > 0.55) S.seq = null;
    },
    lullaby(p, dt, S, q) {
      S.target = PO.float; S.rate = 40;
      p.vy = Math.min(p.vy, 1.2);
      if (Math.floor(q.t / 0.15) !== q.tick) { q.tick = Math.floor(q.t / 0.15); q.hits = new Set(); FK.tone([784, 659, 587, 523][q.tick % 4], { type: 'sine', dur: 0.2, vol: 0.07 }); }
      for (let i = 0; i < 3; i++) { const an = q.t * 9 + i * 2.09, x = pcx(p) + Math.cos(an) * 1.3, y = pcy(p) + Math.sin(an) * 1.0; for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - x) < 0.7 && Math.abs(ey(e) - y) < 0.7) { q.hits.add(e); hitB(S, e, 1, { kx: 0, ky: -2, stun: 0.9 }, 'moon'); } } }
      if (q.t > 0.6) S.seq = null;
    },
    // ---- DRACO
    breath(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cutC; S.rate = 45;
      if (q.t < 0.55) {
        if (Math.floor(q.t / 0.1) !== q.tick) { q.tick = Math.floor(q.t / 0.1); burn(); for (const e of FK.foes()) { const al = (ex(e) - pcx(p)) * f, dy = Math.abs(ey(e) - pcy(p)); if (al > 0 && al < 3 && dy < 0.4 + al * 0.35) hitB(S, e, 1, { kx: f * 2.5, ky: -1.5, stun: 0.25 }, 'sun'); } }
        for (let i = 0; i < 2; i++) { const a = (Math.random() - 0.5) * 0.6; S.fx.push({ k: 'ember', x: pcx(p) + f * 0.6, y: pcy(p) - 0.2, vx: f * 7 * Math.cos(a), vy: 7 * Math.sin(a), t: 0, life: 0.4 }); }
      } else if (q.t > 0.7) S.seq = null;
    },
    serpent(p, dt, S, q) {
      const f = q.f;
      S.target = PO.cast; S.rate = 45;
      if (!q.go && q.t > 0.08) { q.go = 1; shot(S, { k: 'serpent', x: pcx(p) + f * 0.4, y: pcy(p), vx: f * 4, vy: -11, f, life: 0.7, dmg: 4, up: 1, big: 1, x0: pcx(p) }); FK.tone(220, { type: 'sawtooth', dur: 0.4, slide: 660, vol: 0.1 }); }
      if (q.t > 0.35) S.seq = null;
    },
  });
  // Scorpius' poison: a little damage over time (no knockback)
  function poison(S, e, secs) { const P2 = S.psn || (S.psn = new Map()); P2.set(e, { t: secs, tick: 0 }); }

  // the move list FKit shows follows her soul, constellation and loadout
  const LIVE_MOVES = { ground: {}, air: {} };
  function syncMoves(S) {
    for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) {
      const kind = S ? kindFor(S, st + '_' + d) : KIND.sun[st + '_' + d];
      const o = LIVE_MOVES[st][d] || (LIVE_MOVES[st][d] = {}); o.name = NAME[kind]; o.cd = CD[kind] || 0.3;
    }
  }
  syncMoves(null);
  const FD = { windup: 0.02, active: 0.06, endlag: 0.04, root: false };
  const MFD = {}; for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) MFD[st + '_' + d] = FD;
  const act = {};
  for (const key of Object.keys(KIND.sun)) act[key] = (p, f, pw, S) => {
    const kind = kindFor(S, key);
    if (key === 'air_up') S.airUp = true;
    if (key === 'air_side') S.airSide = true;
    startSeq(S, kind, { f });
    const con = S.star && S.star.t > 0 && CONS[S.star.id].moves[S.form + '.' + key] === kind;
    return con ? CONS[S.star.id].glyph + ' ' + NAME[kind].toUpperCase() : ecl(S) ? NAME[kind].toUpperCase() + ' ✦' : null;
  };
  const charged = {};
  for (const d of ['neutral', 'side', 'up', 'down']) charged[d] = (p, f, S, air) => { if (air && d === 'up') S.airUp = true; const c = CHG[S.form][d]; startSeq(S, c[0], { f, air }); return c[1]; };

  const H = FK.define({
    id: ID, plug: 'eclipse',
    def: { name: 'Eclipse', icon: '🌘', tier: 'mythic', color: C_SUN, color2: C_ECL,
      ability: 'Twin Souls: F swaps Sun (close range) and Moon (range, tricks). Hits brand foes; switching detonates the brands. Fill Totality, K for ECLIPSE and the CORONA finisher',
      desc: 'A duelist with two souls. F (or the ☀️/🌙 button) swaps them: SUN fights up close with twin burning blades, MOON fights from range with crescents that come back, blinks and a parry. Every hit brands the foe with the soul that landed it; switching DETONATES the brands of the soul you leave (Sunbrands burst and launch, Moonbrands pull the foe in and hold them), and switching right after a hit cancels your move (Twin Cancel). Detonations fill TOTALITY. At 100%, K starts ECLIPSE: 8 seconds with both souls fused, stronger hits that brand both ways and burst on their own, ending in CORONA, six cuts and a blast. 16 moves and 8 charged specials.' },
    stats: { speed: 1.08, jump: 1.08, maxJumps: 2, maxDashes: 1, hp: 3 },
    moves: LIVE_MOVES, mfd: MFD,
    fresh: () => ({ seq: null, pose: PO.idle, target: PO.idle, rate: 18, run: 0, form: 'sun', tot: 0, totReady: 0, ecl: 0, corona: null, swCD: 0, swFx: 0, swQ: 0, lastHit: 9, br: new Map(), brandList: [], shots: [], fields: [], drift: 0, airUp: false, airSide: false, spin: 0, px: 0, star: null, starCD: 0, wings: 0, psn: new Map(), init: 0, eclMax: ECL_T }),
    statMod: S => { const o = {}; if (starOn(S, 'leo')) o.speed = 1.08 * 1.12; if (starOn(S, 'cygnus')) o.maxJumps = 3; return o; },
    busy: S => !!S.seq || !!S.corona,
    charged,
    can(key, S) {
      if (S.corona) return '...';
      if (key === 'air_up' && S.airUp) return NAME[kindFor(S, key)] + ' comes back when you land';
      if (key === 'air_side' && S.airSide) return NAME[kindFor(S, key)] + ' comes back when you land';
      return null;
    },
    act,
    onTeleport(p, S) { if (S.selfMove) return; S.seq = null; S.shots.length = 0; S.fields.length = 0; S.corona = null; brands(S).clear(); },
    step(p, dt, S, k) {
      if (!S.cpu && !window._fighterPass) liveS = S;
      if (!S.init) { S.init = 1; if (tal(S, 'ecl2')) S.tot = Math.max(S.tot, 25); }
      // the constellation mini-form
      if (S.star) { S.star.t -= dt; if (S.star.t <= 0) { S.star = null; S.starCD = STAR_CD(S); FK.label(S, p, 'THE STARS FADE', '#cfd6ff'); } }
      else if (S.starCD > 0) S.starCD -= dt;
      if (p.onGround) S.wings = 0;
      // poison (Scorpius) and burning Sunbrands (Smoulder)
      for (const [e, v] of S.psn) { v.t -= dt; v.tick += dt; if (e.dead || v.t <= 0) { S.psn.delete(e); continue; } if (v.tick >= 0.6) { v.tick = 0; FK.chip(S, e, 1, '#c86aff'); } }
      if (tal(S, 'sun4')) { S.smT = (S.smT || 0) + dt; if (S.smT >= 2) { S.smT = 0; for (const [e, b] of brands(S)) if (b.sun > 0 && !e.dead) FK.chip(S, e, 1, C_SUN2); } }
      // Lyra: time played while a song plays in Press Play
      if (!S.cpu && !window._fighterPass) { S.songT = (S.songT || 0) + dt; if (S.songT >= 1) { S.songT = 0; let sg = null; try { sg = window.PPHub && window.PPHub.song(); } catch (e) {} if (sg && sg.playing) track(S, 'song', 1); } }
      syncMoves(S);
      S.px = pcx(p);
      if (S.swCD > 0) S.swCD -= dt; if (S.swFx > 0) S.swFx -= dt;
      S.lastHit += dt;
      if (p.hitstun > 0 && (S.seq || S.corona)) { if (S.corona && S.corona.tgt) S.corona.tgt._held = false; S.seq = null; S.corona = null; }
      S.rate = 18;
      if (S.corona) coronaStep(p, dt, S);
      else if (S.seq) { S.seq.t += dt; const fn = SEQ[S.seq.kind]; if (fn) fn(p, dt, S, S.seq); else S.seq = null; }
      if (p.onGround) { S.airUp = false; S.airSide = false; S.drift = 0; }
      if (S.swQ > 0) { S.swQ -= dt; if (!S.seq && !S.corona) switchForm(S, p); }   // a switch pressed mid-move
      // a parry that landed: Totality jumps
      if (p._parried > 0 && !S._parriedSeen) { S._parriedSeen = 1; gain(S, tal(S, 'moon4') ? 35 : 20); if (!S.cpu) addXP(4); FK.label(S, p, 'MOONLIT COUNTER', C_MOON, true); chime(true); }
      if (!(p._parried > 0)) S._parriedSeen = 0;
      // ECLIPSE runs out into CORONA
      if (S.ecl > 0) { S.ecl -= dt; if (S.ecl <= 0 && !S.corona) startCorona(S, p); if (Math.random() < dt * 20) S.fx.push({ k: 'ember', x: pcx(p) + (Math.random() - 0.5) * 1.2, y: pcy(p) + (Math.random() - 0.5) * 1.4, vx: 0, vy: -1.2, t: 0, life: 0.5, moon: Math.random() < 0.5 }); }
      // MOONLIFT drift: a slow fall for a while
      if (S.drift > 0 && !S.seq) { S.drift -= dt; if (!k.down && p.vy > 2.5) p.vy = 2.5; }
      // brands fade, and a plain copy to draw (and send to the other phone)
      const M = brands(S); S.brandList.length = 0;
      for (const [e, b] of M) { b.t += dt; if (e.dead || b.t > BR_LIFE) { M.delete(e); continue; } S.brandList.push({ x: ex(e), y: ey(e), s: b.sun, m: b.moon, r: (e.w || 0.9) * 0.62 }); }
      // the Sun's burning ground
      for (let i = S.fields.length - 1; i >= 0; i--) {
        const F = S.fields[i]; F.t += dt;
        if (Math.floor(F.t / 0.35) !== F.tick) { F.tick = Math.floor(F.t / 0.35); for (const e of FK.foes()) if (Math.abs(ex(e) - F.x) < 1.7 && Math.abs((e.y + (e.h || 0.9)) - F.fy) < 0.8) { FK.chip(S, e, 1, C_SUN2); addBrand(S, e, 'sun', 1); } }
        if (F.t > F.life) S.fields.splice(i, 1);
      }
      // things in flight
      for (let i = S.shots.length - 1; i >= 0; i--) {
        const b = S.shots[i]; b.t += dt;
        if (b.back && b.t > b.back) {   // the crescent comes home
          const dx = pcx(p) - b.x, dy = pcy(p) - 0.15 - b.y, d = Math.hypot(dx, dy) || 1;
          if (!b.turned) { b.turned = 1; b.hs = new Set(); }
          b.vx = dx / d * 15; b.vy = dy / d * 15;
          if (d < 0.6) { S.shots.splice(i, 1); continue; }
        }
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        if (b.k !== 'moon' && !b.back && FK.blocked(nx - 0.12, ny - 0.12, 0.24, 0.24)) { S.fx.push({ k: 'ring', x: b.x, y: b.y, R: 0.5, c: C_MOON, t: 0, life: 0.2 }); S.shots.splice(i, 1); continue; }
        if (b.k === 'wave') { const fy = b.fy; b.x = nx; if (FK.blocked(b.x - 0.1, fy - 0.6, 0.2, 0.4) || !FK.blocked(b.x - 0.05, fy + 0.05, 0.1, 0.1)) b.t = b.life; }
        else { b.x = nx; b.y = ny; }
        const R = b.k === 'moon' ? 0.75 : b.k === 'wave' ? 0.6 : 0.45;
        if (b.k === 'moon') {
          for (const e of FK.foes()) { const dx = b.x - ex(e), dy = b.y - ey(e), d = Math.hypot(dx, dy); if (d < 2.6 && d > 0.4) { const nx2 = e.x + dx / d * 3.2 * dt; if (!FK.blocked(nx2, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx2; } }
          if (Math.floor(b.t / 0.25) !== b.tick) { b.tick = Math.floor(b.t / 0.25); for (const e of FK.within(b.x, b.y, 1.0)) hitB(S, e, 1, { kx: 0, ky: -1, stun: 0.3 }, 'moon'); }
          if (b.t >= b.life) { for (const e of FK.within(b.x, b.y, 1.8)) hitB(S, e, 5, { kx: (Math.sign(ex(e) - b.x) || 1) * 7, ky: -9, stun: 0.55, big: true, stop: 0.08 }, 'moon'); S.fx.push({ k: 'tide', x: b.x, y: b.y, R: 1.9, t: 0, life: 0.5 }); chime(true); FK.shake(6); }
        } else {
          for (const e of FK.foes()) {
            if (b.hs.has(e)) continue;
            if (Math.abs(ex(e) - b.x) < R + (e.w || 0.9) / 2 && Math.abs(ey(e) - b.y) < R + (e.h || 0.9) / 2) {
              b.hs.add(e);
              const silver = b.turned && tal(S, 'moon5');
              if (b.k === 'cres' && tal(S, 'moon5')) addBrand(S, e, 'moon', 1);
              hitB(S, e, b.dmg * (silver ? 2 : 1), { kx: b.down ? b.f * 1 : (b.up ? b.f * 1 : (b.vx >= 0 ? 1 : -1) * 4), ky: b.down ? 10 : b.up ? -11 : -4, stun: 0.4, big: !!b.big || b.dmg >= 3 }, b.k === 'star' ? 'moon' : 'moon');
              if (b.k === 'wave') { const nx2 = e.x - b.f * 0.6; if (!FK.blocked(nx2, e.y, e.w || 0.9, e.h || 0.9)) e.x = nx2; }
              if (b.k === 'star') { b.t = b.life; S.fx.push({ k: 'ring', x: b.x, y: b.y, R: 0.7, c: C_SILVER, t: 0, life: 0.25 }); }
            }
          }
        }
        if (b.t >= b.life) S.shots.splice(i, 1);
      }
      if (!S.seq && !S.corona) S.target = FK.locomotion(S, p, dt, PO, S.form === 'moon' ? { aF: [0.9, 0.6] } : null);
      S.pose = FK.lerpPose(S.pose, S.target, 1 - Math.exp(-dt * S.rate));
    },

    // ------------------------------------------------------------------ drawing
    drawBody(ctx, px, py, pw, ph, t, S, p) {
      const q = S && S.pose ? S.pose : PO.idle, s = ph / U, cx = px + pw / 2, fy = py + ph;
      const K = FK.skel(P, q, cx, fy, s);
      const form = S && S.form ? S.form : 'sun', E = S && S.ecl > 0, sun = form === 'sun';
      const glow = E ? C_ECL : sun ? C_SUN : C_MOON;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowBlur = E ? 16 : 9; ctx.shadowColor = glow;
      // back leg and arm
      FK.limb(ctx, K.lB, 4.4 * s, C_CLOAK2, 4.6 * s);
      FK.mitt(ctx, K.lB[2][0] + 0.9 * s, K.lB[2][1] - 0.3 * s, 2.6 * s, '#0e0b1f');
      FK.limb(ctx, K.aB, 4 * s, C_CLOAK2, 3.8 * s);
      if (sun || E) blade(ctx, K.aB, q.aB, s, t, E ? C_ECL : C_SUN, true);
      FK.mitt(ctx, K.aB[2][0], K.aB[2][1], 2.2 * s, C_SKIN);
      // body: a long two-toned coat, gold on one side and silver on the other, a sash
      ctx.save(); ctx.translate(K.hip[0], K.hip[1]); ctx.rotate(q.lean);
      const Lt = P.torso * s, W = 13 * s, sw = Math.sin(t * 4) * s * 0.7;
      const g = ctx.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, C_CLOAK2); g.addColorStop(0.6, C_CLOAK); g.addColorStop(1, '#3c3270');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-W * 0.38, -Lt); ctx.lineTo(W * 0.38, -Lt);
      ctx.quadraticCurveTo(W * 0.55, -Lt * 0.2, W * 0.58 + sw, 4.5 * s); ctx.lineTo(-W * 0.62 + sw * 1.4, 5 * s); ctx.quadraticCurveTo(-W * 0.55, -Lt * 0.2, -W * 0.38, -Lt); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = C_GOLD; ctx.beginPath(); ctx.moveTo(W * 0.04, -Lt); ctx.lineTo(W * 0.38, -Lt); ctx.quadraticCurveTo(W * 0.55, -Lt * 0.2, W * 0.58 + sw, 4.5 * s); ctx.lineTo(W * 0.45 + sw, 4.5 * s); ctx.quadraticCurveTo(W * 0.4, -Lt * 0.3, W * 0.04, -Lt * 0.85); ctx.closePath(); ctx.globalAlpha = sun || E ? 0.9 : 0.35; ctx.fill();
      ctx.fillStyle = C_SILVER; ctx.globalAlpha = !sun || E ? 0.9 : 0.35; ctx.beginPath(); ctx.moveTo(-W * 0.04, -Lt); ctx.lineTo(-W * 0.38, -Lt); ctx.quadraticCurveTo(-W * 0.55, -Lt * 0.2, -W * 0.62 + sw * 1.4, 5 * s); ctx.lineTo(-W * 0.5 + sw, 5 * s); ctx.quadraticCurveTo(-W * 0.42, -Lt * 0.3, -W * 0.04, -Lt * 0.85); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = E ? C_ECL : sun ? C_SUN2 : C_MOON2; ctx.fillRect(-W * 0.45, -Lt * 0.38, W * 0.9, 1.6 * s);
      // the emblem: a sun and a moon overlapping, the eclipse
      const ey2 = -Lt * 0.66, er = 2.3 * s;
      ctx.fillStyle = C_GOLD; ctx.beginPath(); ctx.arc(W * 0.02, ey2, er, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C_CLOAK2; ctx.beginPath(); ctx.arc(W * 0.02 + er * (E ? 0 : sun ? 0.75 : 0.35), ey2 - er * 0.1, er * 0.9, 0, Math.PI * 2); ctx.fill();
      if (E) { ctx.strokeStyle = C_ECL; ctx.lineWidth = 0.7 * s; ctx.beginPath(); ctx.arc(W * 0.02, ey2, er * 1.2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
      FK.limb(ctx, K.lF, 4.6 * s, C_CLOAK, 4.8 * s);
      FK.mitt(ctx, K.lF[2][0] + 1.0 * s, K.lF[2][1] - 0.3 * s, 2.8 * s, '#0e0b1f');
      // head: hair split gold and silver, a circlet with a crescent, calm eyes
      ctx.save(); ctx.translate(K.head[0], K.head[1]); ctx.rotate(q.lean + q.head);
      const hr = K.hr, wave = Math.sin(t * 3) * s;
      ctx.shadowBlur = E ? 14 : 6; ctx.shadowColor = glow;
      ctx.fillStyle = '#f3d27a'; ctx.beginPath(); ctx.moveTo(-hr * 0.2, -hr * 1.0); ctx.quadraticCurveTo(-hr * 1.6, -hr * 0.6, -hr * 1.6 + wave, hr * 1.9); ctx.quadraticCurveTo(-hr * 1.0, hr * 1.2, -hr * 0.5, hr * 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dfe5ff'; ctx.beginPath(); ctx.moveTo(-hr * 0.4, -hr * 0.9); ctx.quadraticCurveTo(-hr * 1.25, -hr * 0.2, -hr * 1.05 + wave * 1.4, hr * 2.2); ctx.quadraticCurveTo(-hr * 0.6, hr * 1.3, -hr * 0.2, hr * 0.5); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = C_SKIN; ctx.beginPath(); ctx.arc(hr * 0.15, hr * 0.1, hr * 0.86, 0, Math.PI * 2); ctx.fill();
      // fringe: gold on the left, silver on the right
      ctx.fillStyle = '#f3d27a'; ctx.beginPath(); ctx.moveTo(-hr * 0.65, -hr * 0.3); ctx.quadraticCurveTo(-hr * 0.1, -hr * 1.15, hr * 0.35, -hr * 0.75); ctx.quadraticCurveTo(hr * 0.1, -hr * 0.3, -hr * 0.65, -hr * 0.3); ctx.fill();
      ctx.fillStyle = '#dfe5ff'; ctx.beginPath(); ctx.moveTo(hr * 0.25, -hr * 0.78); ctx.quadraticCurveTo(hr * 0.8, -hr * 1.0, hr * 1.05, -hr * 0.2); ctx.quadraticCurveTo(hr * 0.6, -hr * 0.45, hr * 0.25, -hr * 0.78); ctx.fill();
      ctx.strokeStyle = C_GOLD; ctx.lineWidth = hr * 0.12; ctx.beginPath(); ctx.arc(hr * 0.15, hr * 0.1, hr * 0.9, -2.5, -0.5); ctx.stroke();
      ctx.save(); ctx.translate(hr * 0.2, -hr * 0.85); ctx.fillStyle = E ? C_ECL : sun ? C_SUN : C_SILVER; ctx.beginPath(); ctx.arc(0, 0, hr * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C_SKIN; ctx.globalAlpha = sun && !E ? 0 : 1; ctx.beginPath(); ctx.arc(hr * 0.1, -hr * 0.05, hr * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
      FK.eyes(ctx, hr * 0.15, hr * 0.18, hr * 0.19, hr * 0.48, { pupil: sun && !E ? '#b0620f' : E ? '#b02a8a' : '#3a4fb8', lid: 'rgba(240,201,168,0.9)' });
      ctx.strokeStyle = '#7a3442'; ctx.lineWidth = hr * 0.07; ctx.beginPath(); ctx.moveTo(hr * 0.38, hr * 0.55); ctx.lineTo(hr * 0.62, hr * 0.53); ctx.stroke();
      ctx.restore();
      // front arm: a sun blade, or the moon's crescent chakram
      FK.limb(ctx, K.aF, 4.2 * s, C_CLOAK, 4 * s);
      if (sun && !E) blade(ctx, K.aF, q.aF, s, t, C_SUN, false);
      else if (!sun && !E) chakram(ctx, K.aF[2][0], K.aF[2][1], 4.2 * s, t, S && S.seq ? 1 : 0);
      else { blade(ctx, K.aF, q.aF, s, t, C_GOLD, false); chakram(ctx, K.aF[2][0], K.aF[2][1], 3.4 * s, t, 1); }
      FK.mitt(ctx, K.aF[2][0], K.aF[2][1], 2.3 * s, C_SKIN);
    },
    drawWorld(ctx, V, S) {
      const p = V.p, T = V.T;
      // ECLIPSE: the sky darkens around her, a corona behind her
      if (S.ecl > 0 || (S.corona && S.corona.t < 1.5)) {
        const cv = ctx.canvas, x = V.SX(pcx(p)), y = V.SY(pcy(p)), k = S.corona ? Math.min(1, S.corona.t / 0.2) : Math.max(0, Math.min(1, ((S.eclMax || ECL_T) - S.ecl) / 0.4));
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        const sc = (cv.width / (cv.clientWidth || cv.width)) || 1, R = Math.max(cv.width, cv.height);
        const g = ctx.createRadialGradient(x * sc, y * sc, T * 1.6 * sc, x * sc, y * sc, R * 0.7);
        g.addColorStop(0, 'rgba(10,6,30,0)'); g.addColorStop(0.35, 'rgba(10,6,30,' + (0.35 * k) + ')'); g.addColorStop(1, 'rgba(10,6,30,' + (0.75 * k) + ')');
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.restore();
        for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + V.now * 0.6, r1 = T * 1.1, r2 = T * (1.6 + 0.3 * Math.sin(V.now * 5 + i)); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); FK.glow(ctx, i % 2 ? C_GOLD : C_ECL, 0.45 * k); ctx.lineWidth = 3; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x, y, T * 1.05, 0, Math.PI * 2); FK.glow(ctx, C_ECL, 0.5 * k); ctx.lineWidth = 2.5; ctx.stroke();
      }
      // brands on foes: little suns and moons circling them
      for (const b of S.brandList || []) {
        const n = b.s + b.m; let i = 0;
        for (const kind of ['s', 'm']) for (let j = 0; j < b[kind]; j++, i++) {
          const an = V.now * 4 + i * Math.PI * 2 / n, x = V.SX(b.x) + Math.cos(an) * T * b.r, y = V.SY(b.y) + Math.sin(an) * T * b.r * 0.45;
          if (kind === 's') { FK.star(ctx, x, y, T * 0.13, V.now * 3, C_SUN, 0.95, 6); ctx.beginPath(); ctx.arc(x, y, T * 0.06, 0, Math.PI * 2); FK.glow(ctx, '#fff2c0', 1); ctx.fill(); }
          else { FK.solid(ctx, C_SILVER, 0.95); ctx.beginPath(); ctx.arc(x, y, T * 0.1, 0, Math.PI * 2); ctx.fill(); FK.solid(ctx, '#20193f', 1); ctx.beginPath(); ctx.arc(x + T * 0.05, y - T * 0.02, T * 0.08, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      for (const F of S.fields || []) {
        const x = V.SX(F.x), y = V.SY(F.fy), a = Math.min(1, (F.life - F.t) / 0.4);
        for (let i = 0; i < 9; i++) { const dx = (i / 8 - 0.5) * T * 3.4, h = T * (0.35 + 0.25 * Math.sin(V.now * 12 + i * 1.7)); const pts = [[x + dx, y], [x + dx + Math.sin(V.now * 9 + i) * 3, y - h * 0.6], [x + dx, y - h]]; FK.taper(ctx, pts, T * 0.12, i % 2 ? C_SUN : C_SUN2, a * 0.8, false); }
      }
      for (const b of S.shots || []) {
        const x = V.SX(b.x), y = V.SY(b.y);
        if (b.k === 'cres') { crescent(ctx, x, y, T * (b.big ? 0.42 : 0.34), b.t * 18 * (b.f || 1), C_MOON); }
        else if (b.k === 'moon') {
          const r = T * 0.65 * Math.min(1, b.t * 4);
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, T * 2.4 * (1 - ((V.now * 1.5 + i / 3) % 1)), 0, Math.PI * 2); FK.glow(ctx, C_MOON2, 0.25); ctx.lineWidth = 2; ctx.stroke(); }
          const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#9aa8e8');
          FK.solid(ctx, '#fff', 1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          FK.solid(ctx, 'rgba(90,100,170,0.35)', 1); for (const [cx2, cy2, cr] of [[-0.3, 0.1, 0.18], [0.25, -0.25, 0.12], [0.2, 0.35, 0.1]]) { ctx.beginPath(); ctx.arc(x + cx2 * r, y + cy2 * r, cr * r, 0, Math.PI * 2); ctx.fill(); }
          ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); FK.glow(ctx, C_MOON, 0.25); ctx.fill();
        }
        else if (b.k === 'star') { const pts = []; for (let j = 0; j <= 6; j++) pts.push([x - (b.vx || 0) * j * 0.02 * T / 4, y - j * T * 0.25]); FK.taper(ctx, pts, T * 0.12, C_MOON, 0.7, false); FK.star(ctx, x, y, T * 0.3, V.now * 6, '#ffffff', 1, 5); }
        else if (b.k === 'arrow') { const pts = []; for (let j = 0; j <= 6; j++) pts.push([x - b.f * j * T * 0.3, y]); FK.taper(ctx, pts, T * 0.1, '#9fc4ff', 0.8); FK.solid(ctx, '#ffffff', 1); ctx.beginPath(); ctx.moveTo(x + b.f * T * 0.3, y); ctx.lineTo(x - b.f * T * 0.05, y - T * 0.12); ctx.lineTo(x - b.f * T * 0.05, y + T * 0.12); ctx.closePath(); ctx.fill(); }
        else if (b.k === 'serpent') { const pts = []; for (let j = 0; j <= 10; j++) { const tt = Math.max(0, b.t - j * 0.025); pts.push([V.SX(b.x0 + b.vx * tt + Math.sin(tt * 18) * 0.5), V.SY(b.y - b.vy * (b.t - tt))]); } FK.taper(ctx, pts, T * 0.3, '#7cf0b0', 0.85); FK.solid(ctx, '#0b3a22', 1); ctx.beginPath(); ctx.arc(pts[0][0] + b.f * T * 0.08, pts[0][1] - T * 0.05, T * 0.05, 0, Math.PI * 2); ctx.fill(); }
        else if (b.k === 'wave') { const h = T * 0.9 * (1 - b.t / b.life * 0.5); ctx.beginPath(); ctx.moveTo(x - b.f * T * 0.8, V.SY(b.fy)); ctx.quadraticCurveTo(x, V.SY(b.fy) - h * 1.4, x + b.f * T * 0.3, V.SY(b.fy)); FK.glow(ctx, C_MOON, 0.7); ctx.fill(); FK.glow(ctx, '#ffffff', 0.8); ctx.lineWidth = 2; ctx.stroke(); }
      }
      // the constellation: its stars and lines behind her, and poison on foes
      if (S.star && S.star.t > 0) drawCons(ctx, S.star.id, V.SX(pcx(p)), V.SY(pcy(p)) - T * 0.3, T * 1.25, V.now, Math.min(1, S.star.t / 0.6), true);
      for (const [e] of S.psn || []) { if (e.dead) continue; for (let i = 0; i < 3; i++) { const yy = V.SY(e.y) - ((V.now * 1.3 + i / 3) % 1) * T * 0.6; ctx.beginPath(); ctx.arc(V.SX(ex(e)) + Math.sin(V.now * 4 + i * 2) * T * 0.2, yy, T * 0.06, 0, Math.PI * 2); FK.glow(ctx, '#c86aff', 0.8); ctx.fill(); } }
      const q = S.seq;
      if (q && q.kind === 'taillash' && q.len && q.t < 0.3) { const f = q.f, x0 = V.SX(pcx(p) + f * 0.5), y0 = V.SY(pcy(p) - 0.1), x1 = V.SX(pcx(p) + f * q.len), pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push([x0 + (x1 - x0) * u, y0 - Math.sin(u * Math.PI) * T * 0.8]); } FK.taper(ctx, pts.reverse(), T * 0.12, '#ff6a6a', 0.85); FK.star(ctx, x1, y0, T * 0.25, V.now * 8, '#ffb0b0', 1, 3); }
      if (q && q.kind === 'breath' && q.t < 0.55) { const f = q.f, x = V.SX(pcx(p) + f * 0.6), y = V.SY(pcy(p) - 0.2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + f * T * 3, y - T * 1.1); ctx.lineTo(x + f * T * 3, y + T * 1.1); ctx.closePath(); const g = ctx.createLinearGradient(x, 0, x + f * T * 3, 0); g.addColorStop(0, 'rgba(255,240,200,0.8)'); g.addColorStop(0.4, 'rgba(255,140,40,0.55)'); g.addColorStop(1, 'rgba(124,240,176,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fill(); }
      if (q && q.kind === 'lullaby') for (let i = 0; i < 3; i++) { const an = q.t * 9 + i * 2.09, x = V.SX(pcx(p) + Math.cos(an) * 1.3), y = V.SY(pcy(p) + Math.sin(an) * 1.0); FK.solid(ctx, '#e0a8ff', 1); ctx.font = '900 ' + Math.round(T * 0.5) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i % 2 ? '♪' : '♫', x, y); }
      if (q && q.kind === 'wheel') { const x = V.SX(pcx(p)), y = V.SY(pcy(p)); ctx.beginPath(); ctx.arc(x, y, T * 0.95, 0, Math.PI * 2); FK.glow(ctx, C_SUN2, 0.35); ctx.fill(); for (let i = 0; i < 8; i++) { const an = q.t * 30 + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * T * 0.5, y + Math.sin(an) * T * 0.5); ctx.lineTo(x + Math.cos(an) * T * 1.15, y + Math.sin(an) * T * 1.15); FK.glow(ctx, C_GOLD, 0.8); ctx.lineWidth = 3; ctx.stroke(); } }
      if (q && q.kind === 'halo' || q && q.kind === 'ascend') for (let i = 0; i < 2; i++) { const an = V.now * 20 + i * Math.PI; FK.crescent(ctx, V.SX(pcx(p)), V.SY(pcy(p)), T * 1.45, an, an + 1.4, T * 0.3, i ? C_GOLD : C_SUN2, 0.6); }
      if (q && q.kind === 'rush' && q.t < 0.3) { const f = q.f; for (let i = -1; i <= 1; i++) { const pts = []; for (let j = 0; j <= 8; j++) pts.push([V.SX(pcx(p)) - f * j * T * 0.4, V.SY(pcy(p)) + i * T * 0.28]); FK.taper(ctx, pts, T * 0.13, i ? C_SUN : C_SUN2, 0.6); } }
      if (q && q.kind === 'sunrise' && q.t > 0.08 && q.t < 0.3) FK.crescent(ctx, V.SX(pcx(p)), V.SY(pcy(p)), T * 1.6, -Math.PI / 2 - 1.2, -Math.PI / 2 + 0.8, T * 0.4, C_SUN, 0.7);
      if (q && q.kind === 'parry') { const x = V.SX(pcx(p) + FK.face(p) * 0.5), y = V.SY(pcy(p)); crescent(ctx, x, y, T * 0.9, -Math.PI / 2, C_SILVER); ctx.beginPath(); ctx.arc(x, y, T * (0.7 + 0.1 * Math.sin(V.now * 30)), 0, Math.PI * 2); FK.glow(ctx, C_MOON, 0.4); ctx.lineWidth = 2; ctx.stroke(); }
      if (q && (q.kind === 'supernova') && q.t < 0.3) { ctx.beginPath(); ctx.arc(V.SX(pcx(p)), V.SY(pcy(p)), T * (2.6 - 7 * q.t), 0, Math.PI * 2); FK.glow(ctx, C_SUN, 0.6); ctx.lineWidth = 3; ctx.stroke(); }
      // the swap: a quick ring in the new soul's colour
      if (S.swFx > 0) { const u = 1 - S.swFx / 0.35; ctx.beginPath(); ctx.arc(V.SX(pcx(p)), V.SY(pcy(p)), T * (0.5 + u * 1.2), 0, Math.PI * 2); FK.glow(ctx, S.form === 'sun' ? C_SUN : C_MOON, 1 - u); ctx.lineWidth = 4; ctx.stroke(); }
      // the Totality meter under her feet (and the ECLIPSE timer)
      const bx = V.SX(pcx(p)) - T * 0.55, by = V.SY(p.y + p.h) + 7, bw = T * 1.1, k2 = S.ecl > 0 ? S.ecl / (S.eclMax || ECL_T) : S.tot / 100;
      if (k2 > 0 || S.ecl > 0) {
        FK.solid(ctx, '#000000', 0.45); ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
        FK.solid(ctx, S.ecl > 0 || S.tot >= 100 ? C_ECL : S.form === 'sun' ? C_SUN : C_MOON, 1); ctx.fillRect(bx, by, bw * k2, 3);
        if (S.tot >= 100 && !(S.ecl > 0)) { ctx.beginPath(); ctx.arc(V.SX(pcx(p)), by + 1.5, T * (0.7 + 0.1 * Math.sin(V.now * 8)), Math.PI * 1.1, Math.PI * 1.9); FK.glow(ctx, C_ECL, 0.6); ctx.lineWidth = 2; ctx.stroke(); }
      }
      // CORONA's title card while the frame holds
      if (S.corona && S.corona.t < 0.7) {
        const u = S.corona.t / 0.55, cv = ctx.canvas;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        const W = cv.width, Hh = cv.height, band = Hh * 0.16 * Math.min(1, u * 3);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, (0.7 - S.corona.t) * 6);
        ctx.fillStyle = 'rgba(8,4,24,0.85)'; ctx.fillRect(0, Hh * 0.42 - band / 2, W, band);
        ctx.fillStyle = C_ECL; ctx.fillRect(0, Hh * 0.42 - band / 2, W, 2); ctx.fillRect(0, Hh * 0.42 + band / 2 - 2, W, 2);
        const fs = Math.round(Math.min(W, Hh) * 0.09);
        ctx.font = '900 ' + fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tx = W / 2 + (1 - Math.min(1, u * 2)) * W * 0.3;
        ctx.lineWidth = fs * 0.14; ctx.strokeStyle = C_VOID; ctx.strokeText('CORONA', tx, Hh * 0.42);
        const lg = ctx.createLinearGradient(tx - fs * 2, 0, tx + fs * 2, 0); lg.addColorStop(0, C_GOLD); lg.addColorStop(0.5, '#ffffff'); lg.addColorStop(1, C_MOON);
        ctx.fillStyle = lg; ctx.fillText('CORONA', tx, Hh * 0.42);
        ctx.font = '800 ' + Math.round(fs * 0.28) + 'px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('☀  TWIN SOULS, ONE LIGHT  ☾', tx, Hh * 0.42 + fs * 0.62);
        ctx.restore();
      }
    },
    drawFx(ctx, V, f, u, a) {
      const T = V.T;
      if (f.k === 'ember') { const x = V.SX(f.x + (f.vx || 0) * f.t), y = V.SY(f.y + (f.vy || 0) * f.t); ctx.beginPath(); ctx.arc(x, y, T * 0.08 * a + 1, 0, Math.PI * 2); FK.glow(ctx, f.moon ? C_MOON : (u < 0.4 ? C_GOLD : C_SUN2), a); ctx.fill(); return true; }
      if (f.k === 'arcS') { const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R, a0 = f.a === 1 ? 0.9 : -1.0, a1 = f.a === 1 ? -0.8 : 0.9; const s0 = f.f > 0 ? a0 : Math.PI - a0, s1 = f.f > 0 ? a1 : Math.PI - a1; FK.crescent(ctx, x - f.f * R * 0.3, y, R, Math.min(s0, s1), Math.max(s0, s1), T * (f.a === 2 ? 0.4 : 0.28), f.a === 2 ? C_GOLD : C_SUN, a); return true; }
      if (f.k === 'flare') { const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R * (0.4 + 0.8 * FK.easeOut(u)); FK.star(ctx, x, y, R, u * 2, C_GOLD, a, 8); ctx.beginPath(); ctx.arc(x, y, R * 0.7, 0, Math.PI * 2); FK.glow(ctx, C_SUN2, a * 0.6); ctx.fill(); return true; }
      if (f.k === 'tide') { const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R; for (let i = 0; i < 3; i++) { const r = R * (1 - ((u + i / 3) % 1)); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); FK.glow(ctx, i % 2 ? C_MOON : C_MOON2, a * 0.7); ctx.lineWidth = 2.5; ctx.stroke(); } crescent(ctx, x, y, R * 0.45, u * 6, C_SILVER, a); return true; }
      if (f.k === 'firering') { const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R * (0.3 + 0.7 * FK.easeOut(u * 1.5)); for (let i = 0; i < 14; i++) { const dx = (i / 13 - 0.5) * 2 * R, h = T * (0.6 + 0.4 * Math.sin(i * 2.1)) * (1 - u); FK.taper(ctx, [[x + dx, y], [x + dx + Math.sin(i) * 3, y - h * 0.6], [x + dx, y - h]], T * 0.14, i % 2 ? C_SUN : C_SUN2, a, false); } ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.2, 0, 0, Math.PI * 2); FK.glow(ctx, C_GOLD, a); ctx.lineWidth = 3; ctx.stroke(); return true; }
      if (f.k === 'pillar') { const x = V.SX(f.x), y = V.SY(f.y), H = T * f.H * FK.easeOut(Math.min(1, u * 4)), W = T * 0.9 * (1 - u * 0.5); const g = ctx.createLinearGradient(0, y, 0, y - H); g.addColorStop(0, 'rgba(255,106,26,' + a + ')'); g.addColorStop(0.6, 'rgba(255,224,138,' + (0.8 * a) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - W / 2, y - H, W, H); for (let i = 0; i < 4; i++) { const yy = y - ((V.now * 3 + i / 4) % 1) * H; ctx.beginPath(); ctx.ellipse(x, yy, W * 0.7, W * 0.15, 0, 0, Math.PI * 2); FK.glow(ctx, C_GOLD, a); ctx.lineWidth = 2; ctx.stroke(); } return true; }
      if (f.k === 'lance') { const x0 = V.SX(f.x), y = V.SY(f.y), x1 = V.SX(f.x + f.f * f.len), w = T * 0.35 * (1 - u); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = C_SUN2; ctx.beginPath(); ctx.moveTo(x0, y - w); ctx.lineTo(x1, y - w * 0.2); ctx.lineTo(x1 + f.f * T * 0.5, y); ctx.lineTo(x1, y + w * 0.2); ctx.lineTo(x0, y + w); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff6d8'; ctx.fillRect(Math.min(x0, x1), y - w * 0.25, Math.abs(x1 - x0), w * 0.5); return true; }
      if (f.k === 'cut') { const x = V.SX(f.x), y = V.SY(f.y), L = T * 1.6 * FK.easeOut(Math.min(1, u * 4)), an = f.a; ctx.save(); ctx.translate(x, y); ctx.rotate(an); FK.taper(ctx, [[-L, 0], [-L * 0.3, -T * 0.05], [L * 0.4, -T * 0.02], [L, 0]], T * 0.16, f.sun ? C_SUN : C_MOON, a); ctx.restore(); return true; }
      if (f.k === 'blink') { const x0 = V.SX(f.x0), y0 = V.SY(f.y0), x1 = V.SX(f.x1), y1 = V.SY(f.y1); for (let i = 0; i < 5; i++) { const k = i / 4; ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, T * 0.3 * (1 - k * 0.5) * a, 0, Math.PI * 2); FK.glow(ctx, C_MOON, a * 0.4); ctx.fill(); } ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); FK.glow(ctx, C_SILVER, a); ctx.lineWidth = 2; ctx.stroke(); return true; }
      if (f.k === 'swap') return true;
      if (f.k === 'conshow') { const k = Math.min(1, u * 4) * (u > 0.7 ? (1 - u) / 0.3 : 1); drawCons(ctx, f.id, V.SX(f.x), V.SY(f.y), T * (1.6 + u * 0.6), V.now, k, false); return true; }
      if (f.k === 'claw') { const x = V.SX(f.x), y = V.SY(f.y); for (let i = -1; i <= 1; i++) { ctx.save(); ctx.translate(x + i * T * 0.22, y); ctx.rotate(0.5 * f.f); FK.taper(ctx, [[0, -T * 0.6], [0, 0], [0, T * 0.6]], T * 0.08, C_GOLD, a); ctx.restore(); } return true; }
      if (f.k === 'roar') { const x = V.SX(f.x), y = V.SY(f.y); for (let i = 0; i < 3; i++) { const r = T * (0.6 + (u + i * 0.25) * 3); ctx.beginPath(); ctx.arc(x, y, r, f.f > 0 ? -0.6 : Math.PI - 0.6, f.f > 0 ? 0.6 : Math.PI + 0.6); FK.glow(ctx, '#ffcf5a', a * (1 - i * 0.25)); ctx.lineWidth = 4; ctx.stroke(); } return true; }
      if (f.k === 'feather') { const x = V.SX(f.x + f.vx * f.t), y = V.SY(f.y + f.vy * f.t); ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot + Math.sin(f.t * 6) * 0.6); FK.solid(ctx, '#ffffff', a); ctx.beginPath(); ctx.ellipse(0, 0, T * 0.16, T * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return true; }
      if (f.k === 'beltstar') { FK.star(ctx, V.SX(f.x), V.SY(f.y), T * (0.4 + u * 0.4), u * 3, '#ffffff', a, 4); ctx.beginPath(); ctx.arc(V.SX(f.x), V.SY(f.y), T * 0.7 * (0.5 + u), 0, Math.PI * 2); FK.glow(ctx, '#9fc4ff', a); ctx.lineWidth = 3; ctx.stroke(); return true; }
      if (f.k === 'chord') { const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R * (0.6 + 0.4 * FK.easeOut(u)); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x, y, R - i * 3, 0, Math.PI * 2); FK.glow(ctx, i % 2 ? '#e0a8ff' : '#ffffff', a * 0.6); ctx.lineWidth = 1.5; ctx.stroke(); } FK.solid(ctx, '#e0a8ff', a); ctx.font = '900 ' + Math.round(T * 0.45) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + u; ctx.fillText('♪', x + Math.cos(an) * R, y + Math.sin(an) * R); } return true; }
      if (f.k === 'corona') {
        const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R * (0.3 + 0.7 * FK.easeOut(u));
        ctx.beginPath(); ctx.arc(x, y, R * 0.45, 0, Math.PI * 2); FK.solid(ctx, C_VOID, a * 0.9); ctx.fill();
        for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8 + u, r1 = R * 0.5, r2 = R * (0.85 + 0.25 * Math.sin(i * 3.1)); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); FK.glow(ctx, i % 2 ? C_GOLD : C_ECL, a); ctx.lineWidth = 3; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(x, y, R * 0.5, 0, Math.PI * 2); FK.glow(ctx, '#ffffff', a); ctx.lineWidth = 2.5; ctx.stroke();
        return true;
      }
      return false;
    },
    // Smash CPU: weave the two souls, detonate what's branded, save ECLIPSE for kill range
    ai(I) {
      const S = I.S || {};
      if (!S.cpu && I.S) rollCpu(S, I.lvl || 2);
      if (S.seq || S.corona) return null;
      if (S.cons && !starOn(S) && !(S.starCD > 0) && I.adx < 5 && Math.random() < 0.3) return { type: 'key', key: 'g' };   // its constellation
      let mine = 0; for (const b of S.brandList || []) mine = Math.max(mine, S.form === 'sun' ? b.s : b.m);
      if (S.ecl > 0 && (I.killy || S.ecl < 1.5) && I.adx < 8) return { type: 'key', key: 'k' };      // CORONA now
      if (S.tot >= 100 && I.adx < 6) return { type: 'key', key: 'k' };                                    // ECLIPSE
      if (mine >= 2 && I.adx < 4 && !(S.swCD > 0)) return { type: 'key', key: 'f' };                       // detonate by switching
      const sun = S.form === 'sun';
      if (I.air) {
        if (I.dy > 0.6 && I.adx < (sun ? 1.4 : 2)) return { type: 'tap', v: 'down' };
        if (I.dy < -0.8 && I.adx < 1.6 && !S.airUp) return { type: 'tap', v: 'up' };
        if (I.adx > 1.6 && I.adx < 5 && Math.abs(I.dy) < 1.2 && !S.airSide) return { type: 'tap', v: 'side' };
        if (I.adx < 1.8 && Math.abs(I.dy) < 1.6) return { type: 'tap', v: '' };
        return null;
      }
      if (sun) {
        if (I.adx > 5 && Math.random() < 0.4 && !(S.swCD > 0)) return { type: 'key', key: 'f' };           // too far: Moon
        if (I.adx < 2 && Math.abs(I.dy) < 1.2) return I.killy && I.r < 0.35 ? { type: 'charge', v: Math.random() < 0.5 ? '' : 'up', hold: 0.85 } : { type: 'tap', v: Math.random() < 0.75 ? '' : 'down' };
        if (I.dy < -1.3 && I.adx < 1.6) return { type: 'tap', v: 'up' };
        if (I.adx < 4.5 && Math.abs(I.dy) < 1) return I.killy && I.r < 0.3 ? { type: 'charge', v: 'side', hold: 0.85 } : { type: 'tap', v: 'side' };
        return null;
      }
      if (I.adx < 1.6 && Math.abs(I.dy) < 1.2) return Math.random() < 0.35 ? { type: 'tap', v: 'down' } : !(S.swCD > 0) && Math.random() < 0.5 ? { type: 'key', key: 'f' } : { type: 'tap', v: 'side' };
      if (I.dy < -1.5 && I.adx < 2.5) return { type: 'tap', v: 'up' };
      if (I.adx < 9 && Math.abs(I.dy) < 1) return I.r < 0.15 ? { type: 'charge', v: Math.random() < 0.5 ? '' : 'side', hold: 0.85 } : I.r < 0.3 && (S.shots || []).length ? { type: 'tap', v: 'side' } : { type: 'tap', v: '' };
      if (I.adx < 7 && I.r < 0.2) return { type: 'charge', v: 'up', hold: 0.85 };
      return null;
    },
    keys: {
      g: () => pressG(H.state(), window._gamePlayer),
      f: () => switchForm(H.state(), window._gamePlayer),
      k: () => pressK(H.state(), window._gamePlayer),
    },
  });

  // a Smash CPU's own Eclipse: level, talents, loadout and a constellation by its difficulty
  function rollCpu(S, lvl) {
    S.cpu = true; S.tal = {}; S.load = {};
    const ids = Object.keys(NODES), lv = lvl <= 1 ? 3 : lvl === 2 ? 10 : 20;
    for (const id of ids) if (NODES[id].lv <= lv && Math.random() < (lvl >= 3 ? 0.75 : 0.5)) S.tal[id] = 1;
    for (const slot in LOAD) { const ok = LOAD[slot].filter(o => !o.node || S.tal[o.node]); S.load[slot] = ok[Math.floor(Math.random() * ok.length)].id; }
    S.cons = lvl >= 2 ? CONS_IDS[Math.floor(Math.random() * CONS_IDS.length)] : null;
    if (S.tal.ecl2) S.tot = Math.max(S.tot || 0, 25);
  }

  // ------------------------------------------------------------------ drawing parts
  function blade(ctx, arm, ang, s, t, col, back) {   // a curved burning blade from the hand
    const hx = arm[2][0], hy = arm[2][1], an = ang[0] + ang[1];
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(-an + Math.PI);
    const L = (back ? 11 : 14) * s;
    ctx.shadowBlur = 10 * s; ctx.shadowColor = col;
    const g = ctx.createLinearGradient(0, 0, 0, L); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-1.1 * s, 0); ctx.quadraticCurveTo(-2.6 * s, L * 0.6, 0.6 * s, L); ctx.quadraticCurveTo(1.6 * s, L * 0.5, 1.1 * s, 0); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#4a3a20'; ctx.fillRect(-2.4 * s, -0.6 * s, 4.8 * s, 1.4 * s);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 20); ctx.fillStyle = C_SUN2;
    for (let i = 0; i < 3; i++) { const yy = L * (0.3 + i * 0.25); ctx.beginPath(); ctx.arc(-1.6 * s + Math.sin(t * 14 + i) * s, yy, 0.9 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function chakram(ctx, x, y, r, t, spin) {   // the moon's crescent ring
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * (spin ? 14 : 1.2));
    ctx.shadowBlur = r * 0.8; ctx.shadowColor = C_MOON;
    ctx.fillStyle = C_SILVER; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.arc(r * 0.35, -r * 0.1, r * 0.82, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.shadowBlur = 0; ctx.strokeStyle = C_MOON2; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // a constellation's figure: lines between stars, the stars twinkling
  function drawCons(ctx, id, x, y, R, now, a, small) {
    const C = CONS[id]; if (!C) return;
    const pt = i => [x + C.pts[i][0] * R, y + C.pts[i][1] * R];
    for (const [i, j] of C.lines) { const A = pt(i), B = pt(j); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); FK.glow(ctx, C.c, 0.45 * a); ctx.lineWidth = small ? 1.5 : 2.5; ctx.stroke(); }
    C.pts.forEach((q, i) => { const P2 = pt(i), tw = 0.75 + 0.25 * Math.sin(now * 5 + i * 1.7); FK.star(ctx, P2[0], P2[1], R * (small ? 0.12 : 0.16) * tw, now + i, '#ffffff', a, 4); ctx.beginPath(); ctx.arc(P2[0], P2[1], R * 0.07, 0, Math.PI * 2); FK.glow(ctx, C.c, a); ctx.fill(); });
  }
  function crescent(ctx, x, y, r, rot, col, a) {   // a flying crescent (screen space)
    a = a == null ? 1 : a;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.35; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.arc(r * 0.42, 0, r * 0.85, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, r * 0.12); ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------------------------ keys and touch buttons
  const playing = () => window.selectedCharacter === ID && (!window._gameMode || window._gameMode() === 'play') && !window._fighterPass;
  const typing = e => { const t = e.target && e.target.tagName; return t === 'INPUT' || t === 'TEXTAREA' || (e.target && e.target.isContentEditable); };
  window.addEventListener('keydown', e => {
    if (!e.key || e.repeat || !playing() || typing(e) || (window.__smash && window.__smash.active && window.__smash.phase !== 'fight')) return;
    const k = e.key.toLowerCase();
    if (k === 'f') switchForm(H.state(), window._gamePlayer);
    else if (k === 'k') pressK(H.state(), window._gamePlayer);
    else if (k === 'g') pressG(H.state(), window._gamePlayer);
  });
  let btnF = null, btnK = null, btnG = null;
  // a short screen (a phone held sideways): the three buttons go in a row along the top, clear of the attack buttons
  (function () {
    const st = document.createElement('style');
    st.textContent = '@media (max-height: 560px) { #ecFormBtn { top:66px !important; right:16px !important; } #ecTotBtn { top:66px !important; right:76px !important; } #ecStarBtn { top:66px !important; right:136px !important; } }';
    document.head.appendChild(st);
  })();
  function mkBtn(id, top, html, col) {
    const b = document.createElement('button'); b.id = id;
    b.style.cssText = 'position:absolute;right:16px;top:' + top + 'px;z-index:100;width:54px;height:54px;border-radius:50%;display:none;flex-direction:column;align-items:center;justify-content:center;font-size:20px;line-height:1;color:#fff;border:2px solid ' + col + ';background:rgba(16,12,40,0.78);box-shadow:0 0 12px ' + col + '66;touch-action:none;-webkit-user-select:none;user-select:none;padding:0;';
    b.innerHTML = html; document.body.appendChild(b); return b;
  }
  function syncBtns() {
    if (!btnF) {
      btnF = mkBtn('ecFormBtn', 136, '☀️<small style="font-size:8px;font-weight:800;margin-top:2px">SUN</small>', C_SUN);
      btnK = mkBtn('ecTotBtn', 196, '🌘<small style="font-size:8px;font-weight:800;margin-top:2px">0%</small>', C_ECL);
      const sw = ev => { ev.preventDefault(); ev.stopPropagation(); if (playing()) switchForm(H.state(), window._gamePlayer); };
      btnF.addEventListener('touchstart', sw, { passive: false }); btnF.addEventListener('mousedown', sw);
      const k = ev => { ev.preventDefault(); ev.stopPropagation(); if (playing()) pressK(H.state(), window._gamePlayer); };
      btnK.addEventListener('touchstart', k, { passive: false }); btnK.addEventListener('mousedown', k);
      btnG = mkBtn('ecStarBtn', 256, '✦<small style="font-size:8px;font-weight:800;margin-top:2px">STARS</small>', '#cfd6ff');
      const g = ev => { ev.preventDefault(); ev.stopPropagation(); if (playing()) pressG(H.state(), window._gamePlayer); };
      btnG.addEventListener('touchstart', g, { passive: false }); btnG.addEventListener('mousedown', g);
    }
    const S = playing() ? H.state() : null, on = !!(S && S.active), d = on ? 'flex' : 'none';
    if (btnF.style.display !== d) btnF.style.display = d;
    if (btnK.style.display !== d) btnK.style.display = d;
    const dg = on && PROG.equip ? 'flex' : 'none'; if (btnG.style.display !== dg) btnG.style.display = dg;
    if (!on) return;
    if (PROG.equip) {
      const C = CONS[PROG.equip], ig = btnG.firstChild, sg = btnG.querySelector('small'), lg = starOn(S) ? Math.ceil(S.star.t) + 's' : S.starCD > 0 ? Math.ceil(S.starCD) + 's' : C.name.toUpperCase();
      if (ig && ig.nodeType === 3 && ig.textContent !== C.glyph) { ig.textContent = C.glyph; btnG.style.borderColor = C.c; btnG.style.boxShadow = '0 0 12px ' + C.c + '66'; }
      if (sg.textContent !== lg) sg.textContent = lg;
      const og = starOn(S) || !(S.starCD > 0) ? '1' : '0.55'; if (btnG.style.opacity !== og) btnG.style.opacity = og;
    }
    const F = FORM[S.form], sf = btnF.querySelector('small'), ic = btnF.firstChild, lab = S.ecl > 0 ? 'FUSED' : F.name;
    if (sf.textContent !== lab) sf.textContent = lab;
    if (ic && ic.nodeType === 3 && ic.textContent !== F.icon) { ic.textContent = F.icon; btnF.style.borderColor = F.c; btnF.style.boxShadow = '0 0 12px ' + F.c + '66'; }
    const of = S.swCD > 0 ? '0.55' : '1'; if (btnF.style.opacity !== of) btnF.style.opacity = of;
    const lk = S.corona ? '...' : S.ecl > 0 ? 'CORONA' : S.tot >= 100 ? 'GO!' : Math.floor(S.tot) + '%', sk = btnK.querySelector('small');
    if (sk.textContent !== lk) sk.textContent = lk;
    const ok = S.ecl > 0 || S.tot >= 100 ? '1' : '0.6'; if (btnK.style.opacity !== ok) btnK.style.opacity = ok;
  }
  (window._rafHubTickers = window._rafHubTickers || []).push(() => { try { syncBtns(); } catch (e) {} });

  // ------------------------------------------------------------------ XP from winning
  // a level beaten as her (index.html calls this)
  window.__eclipseOnWin = function () { addXP(20 + 3 * PROG.lv, '🌘 +' + (20 + 3 * PROG.lv) + ' Eclipse XP'); };
  // a Smash match won as her: XP, and Cygnus for beating a level 3 CPU
  let smashSeen = false;
  (window._rafHubTickers = window._rafHubTickers || []).push(() => {
    const SM = window.__smash; if (!SM) return;
    if (SM.active && SM.phase === 'over' && SM.cfg && SM.cfg.char === ID && !SM.cfg.online) {
      if (smashSeen) return; smashSeen = true;
      if (SM.over === 'me') { const lv = SM.cfg.cpu || 0; addXP(25 + 15 * lv, '🌘 Smash win: +' + (25 + 15 * lv) + ' Eclipse XP'); if (lv >= 3) { PROG.st.win3 = (PROG.st.win3 || 0) + 1; saveProg(); checkCons(); } }
    } else smashSeen = false;
  });

  // ------------------------------------------------------------------ the Upgrades panel and the Skill Tree
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let panelEl = null, tab = 'tree';
  function refreshPanel() {
    if (panelEl && document.body.contains(panelEl)) renderPanel(panelEl);
    const ov = document.getElementById('ecTree'); if (ov && ov.style.display !== 'none') renderTree();
  }
  function css() {
    if (document.getElementById('ecCss')) return;
    const st = document.createElement('style'); st.id = 'ecCss';
    st.textContent = `
.ec { display:flex; flex-direction:column; gap:12px; color:#eee8ff; }
.ec-card { background:rgba(255,122,217,0.07); border:1px solid rgba(255,122,217,0.25); border-radius:12px; padding:10px; }
.ec-h { font-weight:900; font-size:14px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
.ec-sub { font-size:11px; opacity:.78; margin-top:3px; line-height:1.35; }
.ec-bar { height:8px; border-radius:6px; background:rgba(0,0,0,0.35); overflow:hidden; margin-top:6px; }
.ec-bar > div { height:100%; background:linear-gradient(90deg,#ffb43a,#ff7ad9,#b9c8ff); }
.ec-row { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
.ec-btn { flex:1; min-width:70px; border-radius:8px; border:1px solid rgba(255,122,217,0.5); background:rgba(255,122,217,0.12); color:#ffc3ec; font-weight:800; font-size:12px; padding:8px 6px; cursor:pointer; }
.ec-btn:disabled { opacity:.45; cursor:default; }
.ec-big { width:100%; border-radius:12px; border:1px solid rgba(255,122,217,0.6); background:linear-gradient(135deg,rgba(255,180,58,0.18),rgba(255,122,217,0.18),rgba(185,200,255,0.18)); color:#fff; font-weight:900; font-size:14px; padding:12px; cursor:pointer; display:flex; flex-direction:column; gap:2px; }
.ec-big small { font-weight:700; font-size:11px; opacity:.8; }
.ec-con { display:flex; gap:8px; align-items:flex-start; padding:7px; border-radius:10px; border:1px solid rgba(255,255,255,0.1); margin-top:6px; background:rgba(0,0,0,0.2); font-size:11px; line-height:1.35; }
.ec-con.on { border-color:#ffe08a; box-shadow:0 0 0 1px #ffe08a inset; }
.ec-con.off { opacity:.55; }
.ec-con .g { font-size:22px; width:28px; text-align:center; }
.ec-con button { margin-left:auto; }
#ecTree { position:fixed; inset:0; z-index:9000; background:rgba(6,4,18,0.88); display:none; align-items:center; justify-content:center; padding:12px; }
#ecTree .box { width:min(560px,100%); max-height:92vh; overflow:auto; background:#120e2a; border:1px solid rgba(255,122,217,0.35); border-radius:16px; padding:12px; color:#eee8ff; box-sizing:border-box; }
#ecTree .tabs { display:flex; gap:6px; margin:8px 0; }
#ecTree .tabs button { flex:1; border-radius:8px; border:1px solid rgba(255,255,255,0.15); background:rgba(255,255,255,0.05); color:#eee8ff; font-weight:800; padding:8px 4px; font-size:12px; cursor:pointer; }
#ecTree .tabs button.on { border-color:#ff7ad9; background:rgba(255,122,217,0.18); }
.ec-br { margin-top:10px; }
.ec-br-t { font-weight:900; font-size:12px; letter-spacing:.05em; margin-bottom:4px; }
.ec-node { display:flex; gap:8px; align-items:center; padding:8px; border-radius:10px; border:1px solid rgba(255,255,255,0.12); background:rgba(0,0,0,0.25); margin-top:5px; font-size:11px; line-height:1.35; position:relative; }
.ec-node .i { font-size:20px; width:26px; text-align:center; }
.ec-node.own { border-color:currentColor; }
.ec-node.lock { opacity:.5; }
.ec-node + .ec-node::before { content:''; position:absolute; left:20px; top:-7px; height:7px; border-left:2px solid rgba(255,255,255,0.2); }
.ec-node button { margin-left:auto; white-space:nowrap; }
.ec-opt { display:block; width:100%; text-align:left; border-radius:10px; border:1px solid rgba(255,255,255,0.12); background:rgba(0,0,0,0.25); color:#eee8ff; padding:8px; cursor:pointer; font-size:11px; line-height:1.3; margin-top:5px; }
.ec-opt.on { border-color:#ffe08a; box-shadow:0 0 0 1px #ffe08a inset; }
.ec-opt:disabled { opacity:.5; cursor:default; }
.ec-x { float:right; border:none; background:none; color:#fff; font-size:20px; cursor:pointer; }`;
    document.head.appendChild(st);
  }
  function keepScroll(el, draw) { const y = el.scrollTop, py = el.parentElement ? el.parentElement.scrollTop : 0; draw(); el.scrollTop = y; if (el.parentElement) el.parentElement.scrollTop = py; }
  function renderPanel(list) {
    css(); panelEl = list;
    const lv = PROG.lv, maxed = lv >= MAXLV, nd = need(lv), pct = maxed ? 100 : Math.round(PROG.xp / nd * 100), coins = window._mboxGetCoins ? window._mboxGetCoins() : 0;
    const owned = Object.keys(NODES).filter(k => PROG.tal[k]).length;
    let h = '<div class="ec">';
    h += `<div class="ec-card"><div class="ec-h"><span>🌘 Eclipse · Level ${lv}${maxed ? ' (MAX)' : ''}</span><span style="color:#ffe08a">✦ ${PROG.stars}</span></div>
      <div class="ec-bar"><div style="width:${pct}%"></div></div>
      <div class="ec-sub">${maxed ? 'Max level.' : `${PROG.xp} / ${nd} XP to Level ${lv + 1}`} · XP: detonate brands, land CORONA, win Smash matches and beat levels as her, or spend coins (🪙 ${coins}).</div>
      ${maxed ? '' : `<div class="ec-row"><button class="ec-btn" data-xp="10" ${coins >= 1 ? '' : 'disabled'}>🪙 10 → XP</button><button class="ec-btn" data-xp="50" ${coins >= 1 ? '' : 'disabled'}>🪙 50 → XP</button><button class="ec-btn" data-xp="200" ${coins >= 1 ? '' : 'disabled'}>🪙 200 → XP</button></div>`}
      <div class="ec-sub">Every level: +2 ✦ (+4 on every 5th) for the Skill Tree.</div></div>`;
    h += `<button class="ec-big" data-tree="tree">🌳 Skill Tree · Moves · Constellations<small>${owned} / ${Object.keys(NODES).length} nodes · ✦ ${PROG.stars} to spend · ${PROG.cons.length} / ${CONS_IDS.length} constellations</small></button>`;
    h += '<div class="ec-card"><div class="ec-h"><span>✦ Constellation · G (or ✦) in a fight</span></div>';
    for (const id of CONS_IDS) {
      const C = CONS[id], has = PROG.cons.indexOf(id) >= 0, eq = PROG.equip === id;
      h += `<div class="ec-con${eq ? ' on' : ''}${has ? '' : ' off'}"><span class="g">${C.glyph}</span><div><b style="color:${C.c}">${C.name}</b> ${has ? '' : '🔒 ' + esc(C.how)}<br>${esc(swapText(id))} · ${esc(C.passive)}</div>${has ? `<button class="ec-btn" style="flex:0" data-eq="${id}">${eq ? 'Equipped' : 'Equip'}</button>` : ''}</div>`;
    }
    h += '</div></div>';
    keepScroll(list, () => { list.innerHTML = h; });
    list.querySelectorAll('[data-xp]').forEach(b => b.addEventListener('click', () => buyXP(parseInt(b.getAttribute('data-xp'), 10))));
    list.querySelectorAll('[data-tree]').forEach(b => b.addEventListener('click', () => openTree(b.getAttribute('data-tree'))));
    list.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { PROG.equip = b.getAttribute('data-eq'); saveProg(); refreshPanel(); }));
  }
  function swapText(id) { const C = CONS[id]; return Object.keys(C.moves).map(slot => { const [f, key] = slot.split('.'); const [st, d] = key.split('_'); return (f === 'sun' ? '☀️ ' : '🌙 ') + (st === 'air' ? 'air ' : '') + d + ' → ' + NAME[C.moves[slot]]; }).join(', '); }
  function buyXP(n) {
    if (!(n > 0) || !window._mboxGetCoins || !window._mboxSpendCoins) return;
    const spend = Math.min(n, window._mboxGetCoins()); if (spend <= 0) return;
    window._mboxSpendCoins(spend); addXP(spend); refreshPanel();
  }
  const nodeOpen = id => { const n = NODES[id]; return (!n.parent || !!PROG.tal[n.parent]) && PROG.lv >= n.lv; };
  function buyNode(id) {
    const n = NODES[id]; if (!n || PROG.tal[id] || !nodeOpen(id) || PROG.stars < n.cost) return;
    PROG.stars -= n.cost; PROG.tal[id] = 1;
    const L = Object.keys(LOAD).find(k => LOAD[k].some(o => o.node === id)); if (L) PROG.load[L] = LOAD[L].find(o => o.node === id).id;   // a new move is equipped straight away
    saveProg(); FK.tone(880, { type: 'triangle', dur: 0.2, vol: 0.1 }); FK.tone(1320, { type: 'triangle', dur: 0.25, vol: 0.08, delay: 0.08 });
    refreshPanel();
  }
  function openTree(t) {
    css();
    let ov = document.getElementById('ecTree');
    if (!ov) { ov = document.createElement('div'); ov.id = 'ecTree'; ov.addEventListener('click', e => { if (e.target === ov) ov.style.display = 'none'; }); document.body.appendChild(ov); }
    if (t) tab = t;
    ov.style.display = 'flex'; renderTree();
  }
  function renderTree() {
    const ov = document.getElementById('ecTree'); if (!ov) return;
    let h = `<div class="box"><button class="ec-x" data-close>✕</button><div class="ec-h"><span>🌘 Eclipse · Lv ${PROG.lv}</span><span style="color:#ffe08a">✦ ${PROG.stars}</span></div>
      <div class="tabs"><button data-tab="tree" class="${tab === 'tree' ? 'on' : ''}">🌳 Skill Tree</button><button data-tab="moves" class="${tab === 'moves' ? 'on' : ''}">⚔️ Moves</button><button data-tab="stars" class="${tab === 'stars' ? 'on' : ''}">✦ Constellations</button></div>`;
    if (tab === 'tree') {
      for (const br of ['sun', 'moon', 'ecl']) {
        const B = BRANCH[br];
        h += `<div class="ec-br"><div class="ec-br-t" style="color:${B.c}">${br === 'sun' ? '☀️' : br === 'moon' ? '🌙' : '🌘'} ${B.name.toUpperCase()}</div>`;
        for (const id of Object.keys(NODES).filter(k => NODES[k].br === br)) {
          const n = NODES[id], own = !!PROG.tal[id], open = nodeOpen(id), can = !own && open && PROG.stars >= n.cost;
          const why = own ? '✓ Learned' : PROG.lv < n.lv ? '🔒 Level ' + n.lv : n.parent && !PROG.tal[n.parent] ? '🔒 Learn ' + NODES[n.parent].name + ' first' : '';
          h += `<div class="ec-node${own ? ' own' : ''}${open || own ? '' : ' lock'}" style="color:${own ? B.c : 'inherit'}"><span class="i">${n.icon}</span><div style="color:#eee8ff"><b>${esc(n.name)}</b> <span style="opacity:.7">· Lv ${n.lv}</span><br>${esc(n.desc)}${why ? '<br><i style="opacity:.75">' + why + '</i>' : ''}</div>${own ? '' : `<button class="ec-btn" style="flex:0" data-buy="${id}" ${can ? '' : 'disabled'}>✦ ${n.cost}</button>`}</div>`;
        }
        h += '</div>';
      }
    } else if (tab === 'moves') {
      h += '<div class="ec-sub">Slots with a choice. A new move is learned in the Skill Tree.</div>';
      for (const slot in LOAD) {
        const [f, key] = slot.split('.'), [st, d] = key.split('_');
        h += `<div class="ec-br"><div class="ec-br-t" style="color:${f === 'sun' ? C_SUN : C_MOON}">${f === 'sun' ? '☀️ SUN' : '🌙 MOON'} · ${st.toUpperCase()} ${d.toUpperCase()}</div>`;
        const cur = PROG.load[slot] && LOAD[slot].some(o => o.id === PROG.load[slot] && (!o.node || PROG.tal[o.node])) ? PROG.load[slot] : LOAD[slot][0].id;
        for (const o of LOAD[slot]) {
          const ok = !o.node || PROG.tal[o.node];
          h += `<button class="ec-opt${cur === o.id ? ' on' : ''}" data-slot="${slot}" data-pick="${o.id}" ${ok ? '' : 'disabled'}><b>${esc(NAME[o.id])}</b>${ok ? '' : ' 🔒 ' + esc(NODES[o.node].name) + ' (Skill Tree)'}<br>${esc(o.desc || 'Her first move for this slot.')}</button>`;
        }
        h += '</div>';
      }
    } else {
      h += '<div class="ec-sub">Mini-forms: press G (or ✦) in a fight. For a while each one swaps a move in each soul and adds a passive. Then it rests. Equip one at a time.</div>';
      for (const id of CONS_IDS) {
        const C = CONS[id], has = PROG.cons.indexOf(id) >= 0, eq = PROG.equip === id;
        h += `<div class="ec-con${eq ? ' on' : ''}${has ? '' : ' off'}"><canvas data-cv="${id}" width="64" height="64" style="width:48px;height:48px;flex:0 0 auto"></canvas><div><b style="color:${C.c}">${C.glyph} ${C.name}</b><br>${esc(swapText(id))}<br>${esc(C.passive)}<br><i style="opacity:.8">${has ? '✓ Earned' : '🔒 ' + esc(C.how) + progText(id)}</i></div>${has ? `<button class="ec-btn" style="flex:0" data-eq="${id}">${eq ? 'Equipped' : 'Equip'}</button>` : ''}</div>`;
      }
    }
    h += '</div>';
    const box = ov.querySelector('.box'), y = box ? box.scrollTop : 0;
    ov.innerHTML = h; const nb = ov.querySelector('.box'); if (nb) nb.scrollTop = y;
    ov.querySelector('[data-close]').addEventListener('click', () => { ov.style.display = 'none'; });
    ov.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.getAttribute('data-tab'); renderTree(); }));
    ov.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyNode(b.getAttribute('data-buy'))));
    ov.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { PROG.load[b.getAttribute('data-slot')] = b.getAttribute('data-pick'); saveProg(); refreshPanel(); }));
    ov.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { PROG.equip = b.getAttribute('data-eq'); saveProg(); refreshPanel(); }));
    ov.querySelectorAll('[data-cv]').forEach(cv => { const c2 = cv.getContext('2d'), has = PROG.cons.indexOf(cv.getAttribute('data-cv')) >= 0; c2.fillStyle = '#0b0820'; c2.fillRect(0, 0, 64, 64); c2.save(); drawCons(c2, cv.getAttribute('data-cv'), 32, 32, 22, 1, has ? 1 : 0.35, true); c2.restore(); });
  }
  function progText(id) {
    const st = PROG.st;
    if (id === 'leo') return ' (Lv ' + PROG.lv + ' / 5)';
    if (id === 'scorpius') return ' (' + (st.corona || 0) + ' / 3)';
    if (id === 'orion') return ' (' + (st.det || 0) + ' / 60)';
    if (id === 'lyra') return ' (' + Math.floor(st.song || 0) + ' / 60 s)';
    if (id === 'draco') return ' (' + PROG.cons.filter(x => x !== 'draco').length + ' / 5)';
    return '';
  }
  window.__eclipsePanel = renderPanel;
  setTimeout(checkCons, 1500);   // anything earned while away (e.g. a level reached on another build)
})();

