/* Obby Builder: BRAMBLE, the gardener. Built for Smash.
 *
 * A forest sprite in a leaf cloak and an acorn cap with a thorny vine for a whip. Bramble plays a trap game:
 * SEEDS. Seed Toss, Root Stomp and a few charged moves plant them in the floor (3 at most; a fourth pulls up the
 * oldest). A seed sprouts, and after a few seconds it BLOOMS: a bloomed seed is a SNAPJAW that bites the first foe
 * to walk over it. Overgrowth (↓ + S on the ground) makes every seed burst into a thorn pillar at once, and a bloomed
 * one bursts bigger.
 *
 * 8 MOVES (S / ⚔️ + a direction)
 *  Ground: neutral THORN WHIP (a long vine lash), side SEED TOSS (an arcing seed that plants where it lands),
 *          up SUNFLOWER SPRING (a flower pops up under her and throws her into the air), down OVERGROWTH.
 *  Air:    neutral PETAL SPIN (petals all round her, slows her fall), side VINE SWING (a vine up and forward: if it
 *          catches a wall or floor she swings to it; once per jump), up DANDELION DRIFT (recovery, then floats;
 *          once per jump), down ROOT STOMP (a spike that plants a seed where she lands).
 *
 * CHARGED SPECIALS (hold S to full charge): neutral BLOOM BURST (every seed blooms now, and a pollen cloud stuns),
 * side BRAMBLE WALL (a row of thorn pillars runs along the floor), up GREAT OAK (a tree trunk carries her up),
 * down ROOT NETWORK (roots run along the floor both ways, root foes in place and plant two seeds).
 */
(function () {
  'use strict';
  const FK = window.FKit; if (!FK) return;
  const ID = 'cb_bramble';
  const C_LEAF = '#5cc96a', C_LEAF2 = '#2f8a45', C_BARK = '#8a5a35', C_BARK2 = '#5e3b20', C_PETAL = '#ff8fc2', C_SUN = '#ffd34d', C_SKIN = '#f6d2b0', C_HAIR = '#c66b3d', C_FX = '#9be86a', C_THORN = '#3f6b2a';
  const P = { hip: 7.5, torso: 11.5, neck: -3, head: 8.5, ua: 4.8, fa: 4.8, th: 4, sh: 4 };
  const U = 31, pose = FK.pose, { ex, ey, pcx, pcy } = FK;
  const SEED_MAX = 3, GROW = 2.6, SEED_LIFE = 16;

  const PO = {
    idle:   pose({ y: 0.5, lean: 0.04, aF: [0.5, 0.8], aB: [-0.25, 0.5], lF: [0.25, -0.15], lB: [-0.25, -0.1] }),
    jump:   pose({ aF: [2.1, 0.5], aB: [1.7, 0.6], lF: [0.8, -1.3], lB: [0.2, -0.9] }),
    fall:   pose({ aF: [1.5, 0.4], aB: [-1.3, 0.4], lF: [0.3, -0.5], lB: [-0.3, -0.3] }),
    wind:   pose({ y: 1, lean: -0.2, aF: [-2.4, -0.4], aB: [0.4, 0.8], lF: [0.5, -0.3], lB: [-0.6, -0.1] }),
    lash:   pose({ y: 1.5, lean: 0.35, aF: [1.7, 0.0], aB: [-0.8, 0.5], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    toss:   pose({ y: 1, lean: 0.25, aF: [2.3, 0.2], aB: [-0.6, 0.5], lF: [0.7, -0.3], lB: [-0.6, -0.1] }),
    spring: pose({ y: -0.5, lean: -0.05, aF: [2.9, 0.1], aB: [2.6, 0.2], lF: [0.15, -0.1], lB: [-0.15, -0.3] }),
    plant:  pose({ y: 5, lean: 0.6, head: 0.2, aF: [0.3, 0.2], aB: [0.1, 0.3], lF: [1.1, -2.0], lB: [-0.4, -1.6] }),
    spin:   pose({ lean: 0, aF: [1.57, 0.1], aB: [-1.57, 0.1], lF: [0.5, -1.2], lB: [-0.4, -1.0] }),
    swing:  pose({ lean: 0.3, aF: [2.5, 0.0], aB: [-0.6, 0.5], lF: [0.6, -0.9], lB: [-0.3, -0.6] }),
    drift:  pose({ y: 0, lean: -0.05, aF: [2.9, 0.15], aB: [-0.4, 0.4], lF: [0.3, -0.6], lB: [-0.2, -0.4] }),
    stomp:  pose({ y: 1, lean: 0.1, aF: [2.4, 0.8], aB: [2.2, 0.9], lF: [0.1, -0.2], lB: [-0.4, -1.3] }),
  };

  function startSeq(S, kind, o) { S.seq = Object.assign({ kind, t: 0, hits: new Set() }, o || {}); }
  const moveX = FK.moveX;
  function rustle(big) { FK.noise({ dur: big ? 0.3 : 0.16, cut: 3200, cutEnd: 1200, q: 1.2, vol: big ? 0.2 : 0.12 }); }
  function crack() { FK.noise({ dur: 0.05, cut: 2400, q: 2, vol: 0.25 }); FK.tone(300, { type: 'triangle', dur: 0.06, slide: 120, vol: 0.12 }); }
  function pop(hi) { FK.tone(hi ? 880 : 520, { type: 'sine', dur: 0.12, slide: hi ? 1400 : 900, vol: 0.14 }); }
  function boom(big) { FK.thud(big); rustle(true); }
  function petals(S, x, y, n, sp) { for (let i = 0; i < n; i++) { const an = Math.random() * Math.PI * 2, v = (sp || 3) * (0.5 + Math.random()); S.fx.push({ k: 'petal', x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 1, rot: Math.random() * 6, t: 0, life: 0.6 + Math.random() * 0.4, c: i % 3 ? C_PETAL : C_SUN }); } }

  // ---- seeds in the floor
  // the floor below (x, y): solid ground or the top of a cloud platform (FK.floorAt skips one-way clouds)
  function floorAt(x, y, n) {
    const wd = window._gameWorld, tl = wd && wd.tiles;
    for (let i = 0; i <= (n || 6) * 4; i++) {
      const yy = y + i * 0.25; if (FK.blocked(x - 0.05, yy, 0.1, 0.1)) return Math.floor(yy);
      const t = tl && tl.get(Math.floor(x) + ',' + Math.floor(yy)); if (t && t.type === 'cloud' && Math.floor(yy) >= y) return Math.floor(yy);
    }
    return null;
  }
  function plant(S, x, y, grown) {
    const fy = floorAt(x, y - 0.3, 6); if (fy == null) return false;
    if (FK.blocked(x - 0.05, fy - 0.3, 0.1, 0.2)) return false;
    for (const s of S.seeds) if (Math.abs(s.x - x) < 0.6 && Math.abs(s.fy - fy) < 0.5) { s.t = Math.max(s.t, grown ? GROW : 0); return true; }
    S.seeds.push({ x, fy, t: grown ? GROW : 0, age: 0 });
    while (S.seeds.length > SEED_MAX) S.seeds.shift();
    S.fx.push({ k: 'dust', x, y: fy - 0.1, vx: 0, t: 0, life: 0.4, c: '#a07a50' });
    pop(false);
    return true;
  }
  function foeNear(x, fy, rx, ry) { for (const e of FK.foes()) if (Math.abs(ex(e) - x) < rx + (e.w || 0.9) / 2 && Math.abs((e.y + (e.h || 0.9)) - fy) < ry) return e; return null; }
  // a thorn pillar out of the floor
  function pillar(S, x, fy, H, dmg, ky) {
    S.fx.push({ k: 'pillar', x, y: fy, H, t: 0, life: 0.55 });
    for (const e of FK.foes()) if (Math.abs(ex(e) - x) < 0.7 + (e.w || 0.9) / 2 && ey(e) < fy + 0.3 && ey(e) > fy - H - 0.4) FK.hit(S, e, dmg, { kx: (Math.sign(ex(e) - x) || 1) * 2, ky, stun: 0.55, c: C_FX, big: dmg >= 4, stop: dmg >= 4 ? 0.07 : 0.03 });
  }

  const SEQ = {
    whip(p, dt, S, q) {
      const f = q.f;
      if (q.t < 0.1) { S.target = PO.wind; S.rate = 45; return; }
      S.target = PO.lash; S.rate = 50;
      if (!q.snd) { q.snd = 1; FK.whoosh(false, false); }
      if (q.t < 0.24) for (const e of FK.foes()) {
        if (q.hits.has(e)) continue;
        const al = (ex(e) - pcx(p)) * f;
        if (al > -0.2 && al < 2.5 && Math.abs(ey(e) - pcy(p)) < 0.9) { q.hits.add(e); const tip = al > 1.8; FK.hit(S, e, tip ? 4 : 3, { kx: f * (tip ? 8 : 5), ky: tip ? -6 : -4, stun: 0.45, c: C_FX, big: tip, stop: tip ? 0.06 : 0.03 }); crack(); }
      }
      if (q.t > 0.42) S.seq = null;
    },
    toss(p, dt, S, q) {
      const f = q.f;
      S.target = PO.toss; S.rate = 45;
      if (!q.go && q.t > 0.06) { q.go = 1; S.shots.push({ x: pcx(p) + f * 0.5, y: p.y + 0.1, vx: f * 8.5, vy: -6.5, t: 0, f }); FK.whoosh(true, false); }
      if (q.t > 0.3) S.seq = null;
    },
    spring(p, dt, S, q) {
      const f = q.f;
      if (!q.go) {
        q.go = 1; p.vy = -15.5; p.onGround = false; pop(true); rustle(false);
        S.fx.push({ k: 'flower', x: pcx(p), y: p.y + p.h, t: 0, life: 0.7 });
        for (const e of FK.foes()) { const dx = Math.abs(ex(e) - pcx(p)), dy = ey(e) - pcy(p); if (dx < 1.2 && dy < 0.8 && dy > -1.6) FK.hit(S, e, 3, { kx: f * 2, ky: -12, stun: 0.5, c: C_SUN }); }
      }
      S.target = PO.spring; S.rate = 40;
      if (q.t < 0.32) for (const e of FK.within(pcx(p), p.y - 0.2, 1.2)) { if (q.hits.has(e)) continue; q.hits.add(e); FK.hit(S, e, 2, { kx: f * 1.5, ky: -10, stun: 0.4, c: C_SUN }); }
      if (q.t > 0.36) S.seq = null;
    },
    overgrow(p, dt, S, q) {
      S.target = PO.plant; S.rate = 40;
      if (!q.go && q.t > 0.1) {
        q.go = 1;
        if (!S.seeds.length) {
          // nothing planted: a ring of thorns around her, and a seed goes in
          for (const e of FK.foes()) { const d = Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)); if (d < 1.5) FK.hit(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 5, ky: -5, stun: 0.4, c: C_FX }); }
          S.fx.push({ k: 'thorns', x: pcx(p), y: p.y + p.h, R: 1.5, t: 0, life: 0.4 });
          plant(S, pcx(p), p.y + p.h - 0.2, false); rustle(true);
        } else {
          let big = 0;
          for (const s of S.seeds) { const b = s.t >= GROW; big += b; pillar(S, s.x, s.fy, b ? 3.6 : 2.4, b ? 5 : 3, b ? -14 : -11); }
          S.seeds.length = 0;
          if (big) FK.label(S, p, 'FULL BLOOM!', C_PETAL, true);
          boom(big > 0); FK.shake(4 + 3 * big);
        }
      }
      if (q.t > 0.45) S.seq = null;
    },
    pspin(p, dt, S, q) {
      const R = 1.35;
      S.target = PO.spin; S.rate = 50; S.spin = q.t * 26;
      p.vy = Math.min(p.vy, 1.2);
      if (Math.floor(q.t / 0.13) !== q.tick) { q.tick = Math.floor(q.t / 0.13); q.hits = new Set(); rustle(false); }
      for (const e of FK.within(pcx(p), pcy(p), R)) { if (q.hits.has(e)) continue; q.hits.add(e); FK.hit(S, e, 1, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -3.5, stun: 0.3, c: C_PETAL }); }
      if (Math.random() < 0.8) { const an = Math.random() * Math.PI * 2; S.fx.push({ k: 'petal', x: pcx(p) + Math.cos(an) * R, y: pcy(p) + Math.sin(an) * R, vx: Math.cos(an + 1.6) * 4, vy: Math.sin(an + 1.6) * 4, rot: an, t: 0, life: 0.45, c: Math.random() < 0.7 ? C_PETAL : C_SUN }); }
      if (q.t > 0.5) { S.seq = null; S.spin = 0; }
    },
    swing(p, dt, S, q) {
      const f = q.f, R = 5.5, ax = 0.72 * f, ay = -0.7;   // up and forward
      S.target = PO.swing; S.rate = 45;
      if (!q.cast) {
        q.cast = 1; FK.whoosh(true, false);
        let hit = null, foe = null, len = R;
        for (let d = 0.6; d <= R; d += 0.2) {
          const x = pcx(p) + ax * d, y = pcy(p) - 0.2 + ay * d;
          for (const e of FK.foes()) if (Math.abs(ex(e) - x) < 0.6 && Math.abs(ey(e) - y) < 0.6) { foe = e; break; }
          if (foe) { len = d; break; }
          if (FK.blocked(x - 0.1, y - 0.1, 0.2, 0.2)) { hit = [x, y]; len = d; break; }
        }
        q.len = len; q.foe = foe; q.anchor = hit;
        if (foe) { FK.hit(S, foe, 3, { kx: -f * 4, ky: -3, stun: 0.5, c: C_FX }); crack(); }
        if (hit) { crack(); FK.label(S, p, 'GOT IT', C_LEAF); }
      }
      if (q.anchor) {
        const dx = q.anchor[0] - pcx(p), dy = q.anchor[1] - pcy(p), d = Math.hypot(dx, dy);
        q.len = d;
        if (d > 1.0 && q.t < 0.5) { p.vx = dx / d * 17; p.vy = dy / d * 17; S.selfMove = true; }
        else { p.vy = Math.min(p.vy, -7); p.vx = f * 4; S.seq = null; }
      } else if (q.t > 0.3) S.seq = null;
      else p.vy = Math.min(p.vy, 1.5);
    },
    drift(p, dt, S, q) {
      const f = q.f;
      if (!q.go) { q.go = 1; p.vy = -13; p.onGround = false; FK.whoosh(true, false); petals(S, pcx(p), p.y + p.h, 6, 3); }
      S.target = PO.drift; S.rate = 30;
      if (q.t < 0.28) for (const e of FK.within(pcx(p), p.y - 0.3, 1.2)) { if (q.hits.has(e)) continue; q.hits.add(e); FK.hit(S, e, 3, { kx: f * 1.5, ky: -10, stun: 0.45, c: C_SUN }); }
      if (q.t > 0.3) S.float = 1.3;
      if (q.t > 0.35) S.seq = null;
    },
    stomp(p, dt, S, q) {
      const f = q.f;
      S.target = PO.stomp; S.rate = 40;
      if (q.t < 0.1) { p.vy = -2; return; }
      p.vy = 22; p.vx = 0;
      for (const e of FK.foes()) { if (q.hits.has(e)) continue; if (Math.abs(ex(e) - pcx(p)) < 0.85 && ey(e) > p.y + p.h * 0.4 && ey(e) < p.y + p.h + 0.8) { q.hits.add(e); FK.hit(S, e, 4, { kx: f * 2, ky: 13, stun: 0.5, c: C_FX, big: true, stop: 0.07 }); } }
      if (p.onGround && q.t > 0.12) {
        for (const e of FK.foes()) if (!q.hits.has(e) && Math.abs(ex(e) - pcx(p)) < 1.4 && Math.abs(ey(e) - (p.y + p.h - 0.5)) < 1.2) FK.hit(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 5, ky: -5, stun: 0.4, c: C_FX });
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 1.5, c: C_LEAF, t: 0, life: 0.45 });
        plant(S, pcx(p), p.y + p.h - 0.2, false);
        boom(false); FK.shake(5); S.seq = null;
      }
      if (q.t > 1.4) S.seq = null;
    },

    // ---------------- charged specials
    bloom(p, dt, S, q) {
      S.target = q.t < 0.2 ? PO.plant : PO.spring; S.rate = 40;
      if (q.air) p.vy = Math.min(p.vy, 0.8);
      if (!q.go && q.t > 0.15) {
        q.go = 1; let n = 0;
        for (const s of S.seeds) if (s.t < GROW) { s.t = GROW; n++; S.fx.push({ k: 'flower', x: s.x, y: s.fy, t: 0, life: 0.6 }); }
        pop(true); if (n) FK.label(S, p, n + ' IN BLOOM', C_PETAL);
        S.fx.push({ k: 'pollen', x: pcx(p), y: pcy(p), R: 2.5, t: 0, life: 0.9 });
      }
      if (q.go && Math.floor((q.t - 0.15) / 0.18) !== q.tick && q.t < 0.75) {
        q.tick = Math.floor((q.t - 0.15) / 0.18);
        for (const e of FK.within(pcx(p), pcy(p), 2.5)) FK.hit(S, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 1.5, ky: -2, stun: 0.7, c: C_SUN });
        rustle(false);
      }
      if (q.t > 0.85) S.seq = null;
    },
    wall(p, dt, S, q) {
      const f = q.f;
      S.target = PO.plant; S.rate = 40;
      if (q.air) { p.vy = Math.min(p.vy, 0.5); }
      const fy0 = q.fy != null ? q.fy : (q.fy = floorAt(pcx(p), p.y + p.h - 0.2, q.air ? 6 : 1));
      if (fy0 == null) { if (q.t > 0.3) S.seq = null; return; }
      const n = Math.floor((q.t - 0.08) / 0.1);
      if (n >= 0 && n < 4 && n !== q.last) {
        q.last = n;
        const x = pcx(p) + f * (1.2 + n * 1.25), fy = floorAt(x, fy0 - 1.5, 3);
        if (fy != null) { pillar(S, x, fy, 2.6 + n * 0.3, 4, -10 - n); crack(); FK.shake(3); }
      }
      if (q.t > 0.6) S.seq = null;
    },
    oak(p, dt, S, q) {
      const f = q.f;
      S.target = PO.spring; S.rate = 40;
      if (!q.go) {
        q.go = 1; q.fy = p.y + p.h; q.x = pcx(p); p.onGround = false; boom(true);
        S.oak = { x: q.x, fy: q.fy, H: 0, t: 0 };
        for (const e of FK.foes()) { const dx = Math.abs(ex(e) - q.x), dy = ey(e) - pcy(p); if (dx < 1.4 && dy < 1 && dy > -2.5) FK.hit(S, e, 6, { kx: f * 2, ky: -15, stun: 0.6, c: C_LEAF, big: true, stop: 0.1 }); }
      }
      if (q.t < 0.32) { p.vy = -16; if (S.oak) S.oak.H = Math.max(0.5, q.fy - (p.y + p.h)); }
      else if (!q.fin) { q.fin = 1; plant(S, q.x, q.fy - 0.2, false); petals(S, pcx(p), pcy(p), 10, 4); }
      if (q.t > 0.45) S.seq = null;
    },
    roots(p, dt, S, q) {
      S.target = PO.plant; S.rate = 40;
      if (q.air) { p.vy = 22; if (!p.onGround && q.t < 1.2) return; }
      if (!q.go) {
        q.go = 1; q.fy = p.y + p.h; boom(true); FK.shake(6);
        S.fx.push({ k: 'roots', x: pcx(p), y: q.fy, R: 6, t: 0, life: 0.7 });
        for (const e of FK.foes()) if (Math.abs(ex(e) - pcx(p)) < 6 && Math.abs((e.y + (e.h || 0.9)) - q.fy) < 0.6) { FK.hit(S, e, 3, { kx: 0, ky: -2, stun: 1.2, c: C_LEAF2 }); S.fx.push({ k: 'thorns', x: ex(e), y: q.fy, R: 0.8, t: 0, life: 0.9 }); }
        plant(S, pcx(p) - 2.5, q.fy - 0.2, false); plant(S, pcx(p) + 2.5, q.fy - 0.2, false);
      }
      if (q.t > 0.4 && q.go) S.seq = null;
    },
  };

  const MOVES = {
    ground: { neutral: { name: 'Thorn Whip', cd: 0.3 }, side: { name: 'Seed Toss', cd: 0.4 }, up: { name: 'Sunflower Spring', cd: 0.45 }, down: { name: 'Overgrowth', cd: 0.5 } },
    air:    { neutral: { name: 'Petal Spin', cd: 0.35 }, side: { name: 'Vine Swing', cd: 0.35 }, up: { name: 'Dandelion Drift', cd: 0.3 }, down: { name: 'Root Stomp', cd: 0.35 } },
  };
  const FD = { windup: 0.02, active: 0.06, endlag: 0.04, root: false };
  const MFD = {}; for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) MFD[st + '_' + d] = FD;

  FK.define({
    id: ID, plug: 'bramble',
    def: { name: 'Bramble', icon: '🌱', tier: 'gold', color: C_FX, color2: C_PETAL,
      ability: 'Gardener: plants up to 3 SEEDS that bloom into Snapjaw traps; Overgrowth bursts them all into thorn pillars',
      desc: 'A forest sprite in a leaf cloak with a thorny vine whip. Seed Toss and Root Stomp plant seeds in the floor (3 at most). After a few seconds a seed blooms into a Snapjaw that bites the first foe to step on it, and Overgrowth (↓) bursts every seed into a thorn pillar at once (bloomed ones burst bigger). Thorn Whip (hits hardest at the tip), Seed Toss, Sunflower Spring, Overgrowth; Petal Spin, Vine Swing (swing to a wall), Dandelion Drift (float down), Root Stomp. Hold S for Bloom Burst, Bramble Wall, Great Oak and Root Network.' },
    stats: { speed: 1.0, jump: 1.05, maxJumps: 2, maxDashes: 1, hp: 3 },
    moves: MOVES, mfd: MFD,
    fresh: () => ({ seq: null, pose: PO.idle, target: PO.idle, rate: 18, run: 0, seeds: [], shots: [], oak: null, float: 0, airUp: false, airSide: false, spin: 0 }),
    busy: S => !!S.seq,
    charged: {
      neutral: (p, f, S, air) => { startSeq(S, 'bloom', { f, air }); return 'BLOOM BURST'; },
      side: (p, f, S, air) => { startSeq(S, 'wall', { f, air }); return 'BRAMBLE WALL'; },
      up: (p, f, S, air) => { if (air) S.airUp = true; startSeq(S, 'oak', { f, air }); return 'GREAT OAK'; },
      down: (p, f, S, air) => { startSeq(S, 'roots', { f, air }); return 'ROOT NETWORK'; },
    },
    can(key, S) { if (key === 'air_up' && S.airUp) return 'Dandelion Drift comes back when you land'; if (key === 'air_side' && S.airSide) return 'Vine Swing comes back when you land'; return null; },
    act: {
      ground_neutral: (p, f, pw, S) => startSeq(S, 'whip', { f }),
      ground_side: (p, f, pw, S) => startSeq(S, 'toss', { f }),
      ground_up: (p, f, pw, S) => startSeq(S, 'spring', { f }),
      ground_down: (p, f, pw, S) => startSeq(S, 'overgrow', { f }),
      air_neutral: (p, f, pw, S) => startSeq(S, 'pspin', { f }),
      air_side: (p, f, pw, S) => { S.airSide = true; startSeq(S, 'swing', { f }); },
      air_up: (p, f, pw, S) => { S.airUp = true; startSeq(S, 'drift', { f }); },
      air_down: (p, f, pw, S) => startSeq(S, 'stomp', { f }),
    },
    onTeleport(p, S) { S.seq = null; S.seeds.length = 0; S.shots.length = 0; S.oak = null; S.float = 0; },
    step(p, dt, S, k) {
      if (p.hitstun > 0 && S.seq) S.seq = null;
      S.rate = 18;
      if (S.seq) { S.seq.t += dt; const fn = SEQ[S.seq.kind]; if (fn) fn(p, dt, S, S.seq); else S.seq = null; }
      if (p.onGround) { S.airUp = false; S.airSide = false; S.float = 0; }
      // DANDELION DRIFT: a slow float down for a while (↓ drops out of it)
      if (S.float > 0 && !S.seq) { S.float -= dt; if (!k.down && p.vy > 2.2) p.vy = 2.2; if (Math.random() < dt * 8) S.fx.push({ k: 'petal', x: pcx(p) + (Math.random() - 0.5), y: p.y, vx: (Math.random() - 0.5), vy: 1, rot: 0, t: 0, life: 0.8, c: '#ffffff' }); }
      if (S.oak) { S.oak.t += dt; if (S.oak.t > 1.6) S.oak = null; }
      // seeds in flight
      for (let i = S.shots.length - 1; i >= 0; i--) {
        const b = S.shots[i]; b.t += dt; b.vy += 22 * dt;
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        let done = false;
        for (const e of FK.foes()) if (Math.abs(ex(e) - nx) < 0.3 + (e.w || 0.9) / 2 && Math.abs(ey(e) - ny) < 0.3 + (e.h || 0.9) / 2) { FK.hit(S, e, 2, { kx: b.f * 3, ky: -3, stun: 0.35, c: C_FX }); plant(S, ex(e), e.y + (e.h || 0.9) - 0.2, false); done = true; break; }
        if (!done && b.vy > 0 && Math.floor(ny) > Math.floor(b.y)) { const tl = window._gameWorld && window._gameWorld.tiles, c = tl && tl.get(Math.floor(nx) + ',' + Math.floor(ny)); if (c && c.type === 'cloud') { plant(S, nx, Math.floor(ny) - 0.2, false); done = true; } }   // lands on a cloud platform
        if (!done && FK.blocked(nx - 0.1, ny - 0.1, 0.2, 0.2)) { if (!FK.blocked(b.x - 0.1, ny - 0.1, 0.2, 0.2) && b.vy > 0) plant(S, b.x, ny - 0.2, false); else plant(S, b.x, b.y, false); done = true; }
        if (!done && b.t > 2) done = true;
        if (done) S.shots.splice(i, 1); else { b.x = nx; b.y = ny; }
      }
      // seeds in the floor: grow, bloom, and bite (a SNAPJAW)
      for (let i = S.seeds.length - 1; i >= 0; i--) {
        const s = S.seeds[i], was = s.t >= GROW; s.t += dt; s.age += dt;
        if (!was && s.t >= GROW) { pop(true); S.fx.push({ k: 'flower', x: s.x, y: s.fy, t: 0, life: 0.5 }); }
        if (s.age > SEED_LIFE) { S.seeds.splice(i, 1); continue; }
        if (s.t >= GROW) {
          const e = foeNear(s.x, s.fy, 0.35, 0.7);
          if (e) { FK.hit(S, e, 3, { kx: 0, ky: -8, stun: 0.8, c: C_PETAL, big: true, stop: 0.05 }); S.fx.push({ k: 'snap', x: s.x, y: s.fy, t: 0, life: 0.45 }); crack(); FK.label(S, { x: s.x - 0.45, y: s.fy - 1.2, w: 0.9, h: 0.9 }, 'SNAPJAW', C_PETAL); S.seeds.splice(i, 1); }
        }
      }
      if (!S.seq) S.target = FK.locomotion(S, p, dt, PO);
      S.pose = FK.lerpPose(S.pose, S.target, 1 - Math.exp(-dt * S.rate));
    },

    // ---------------- drawing: a leaf cloak, an acorn cap, freckles and the vine whip
    drawBody(ctx, px, py, pw, ph, t, S, p) {
      const q = S ? S.pose : PO.idle, s = ph / U, cx = px + pw / 2, fy = py + ph;
      const K = FK.skel(P, q, cx, fy, s);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowBlur = 7; ctx.shadowColor = 'rgba(155,232,106,0.45)';
      FK.limb(ctx, K.lB, 4.2 * s, C_BARK2, 4.4 * s);
      FK.mitt(ctx, K.lB[2][0] + 0.8 * s, K.lB[2][1] - 0.3 * s, 2.5 * s, C_BARK2);
      FK.limb(ctx, K.aB, 3.8 * s, C_LEAF2, 3.6 * s);
      FK.mitt(ctx, K.aB[2][0], K.aB[2][1], 2.2 * s, '#e0b060');
      // the cloak: overlapping leaves in a bell shape that flutters
      ctx.save(); ctx.translate(K.hip[0], K.hip[1]); ctx.rotate(q.lean);
      const Lt = P.torso * s, W = 13 * s;
      ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.roundRect(-W * 0.32, -Lt, W * 0.64, Lt + 2 * s, 3 * s); ctx.fill();
      ctx.shadowBlur = 0;
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        const lx = -W * 0.42 + i * W * 0.28 + (row % 2) * W * 0.12, ly = -Lt * (0.95 - row * 0.36) + Math.sin(t * 4 + i + row) * 0.3 * s, rot = 0.4 * (i - 1.5) / 1.5 + Math.sin(t * 3 + i) * 0.08;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
        ctx.fillStyle = (i + row) % 2 ? C_LEAF : C_LEAF2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3.2 * s, 2.5 * s, 0, 6.2 * s); ctx.quadraticCurveTo(-3.2 * s, 2.5 * s, 0, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(20,60,20,0.5)'; ctx.lineWidth = 0.4 * s; ctx.beginPath(); ctx.moveTo(0, 0.5 * s); ctx.lineTo(0, 5.6 * s); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      FK.limb(ctx, K.lF, 4.4 * s, C_BARK, 4.6 * s);
      FK.mitt(ctx, K.lF[2][0] + 0.9 * s, K.lF[2][1] - 0.3 * s, 2.7 * s, C_BARK2);
      // head: red-brown hair, freckles, an acorn cap with a sprout on it
      ctx.save(); ctx.translate(K.head[0], K.head[1]); ctx.rotate(q.lean + q.head);
      const hr = K.hr;
      ctx.fillStyle = C_HAIR; ctx.beginPath(); ctx.arc(-hr * 0.15, hr * 0.05, hr * 1.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-hr * 0.9, hr * 0.2); ctx.quadraticCurveTo(-hr * 1.5, hr * 0.9 + Math.sin(t * 4) * s, -hr * 1.0, hr * 1.2); ctx.quadraticCurveTo(-hr * 0.7, hr * 0.8, -hr * 0.5, hr * 0.6); ctx.fill();
      ctx.fillStyle = C_SKIN; ctx.beginPath(); ctx.arc(hr * 0.15, hr * 0.12, hr * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C_HAIR; ctx.beginPath(); ctx.moveTo(-hr * 0.55, -hr * 0.35); ctx.quadraticCurveTo(hr * 0.35, -hr * 0.75, hr * 1.0, -hr * 0.15); ctx.quadraticCurveTo(hr * 0.4, -hr * 0.3, hr * 0.15, -hr * 0.05); ctx.quadraticCurveTo(-hr * 0.1, -hr * 0.3, -hr * 0.55, -hr * 0.35); ctx.fill();
      // acorn cap
      ctx.fillStyle = C_BARK; ctx.beginPath(); ctx.ellipse(-hr * 0.05, -hr * 0.62, hr * 1.12, hr * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C_BARK2; ctx.beginPath(); ctx.ellipse(-hr * 0.05, -hr * 0.62, hr * 1.14, hr * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,35,15,0.6)'; ctx.lineWidth = 0.4 * s; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-hr * 0.05 + i * hr * 0.35, -hr * 0.7); ctx.lineTo(-hr * 0.05 + i * hr * 0.25, -hr * 1.05); ctx.stroke(); }
      ctx.strokeStyle = C_LEAF2; ctx.lineWidth = 0.9 * s; ctx.beginPath(); ctx.moveTo(-hr * 0.05, -hr * 1.15); ctx.quadraticCurveTo(hr * 0.1, -hr * 1.5, hr * 0.3, -hr * 1.55); ctx.stroke();
      ctx.fillStyle = C_LEAF; ctx.save(); ctx.translate(hr * 0.3, -hr * 1.55); ctx.rotate(-0.4 + Math.sin(t * 3) * 0.2); ctx.beginPath(); ctx.ellipse(hr * 0.25, 0, hr * 0.3, hr * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      FK.eyes(ctx, hr * 0.15, hr * 0.15, hr * 0.2, hr * 0.48, { pupil: '#2f7a3a' });
      ctx.fillStyle = 'rgba(170,90,50,0.6)'; for (const [fx2, fy2] of [[0.0, 0.55], [0.15, 0.62], [0.68, 0.58], [0.82, 0.52]]) { ctx.beginPath(); ctx.arc(hr * fx2, hr * fy2, hr * 0.045, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#7a3442'; ctx.lineWidth = hr * 0.08; ctx.beginPath(); ctx.arc(hr * 0.42, hr * 0.5, hr * 0.15, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.restore();
      // front arm and the coiled vine whip in her hand (the lash itself is drawn in the world)
      FK.limb(ctx, K.aF, 4 * s, C_LEAF, 3.8 * s);
      const hx = K.aF[2][0], hy = K.aF[2][1];
      const lashing = S && S.seq && (S.seq.kind === 'whip' || S.seq.kind === 'swing');
      if (!lashing) {
        ctx.strokeStyle = C_LEAF2; ctx.lineWidth = 1.1 * s;
        ctx.beginPath(); for (let i = 0; i <= 24; i++) { const an = i / 24 * Math.PI * 4, r = 1.4 * s + i * 0.06 * s; ctx.lineTo(hx + Math.cos(an) * r, hy + 2.2 * s + Math.sin(an) * r * 0.6); } ctx.stroke();
        ctx.fillStyle = C_THORN; for (let i = 0; i < 4; i++) { const an = i * 1.7; ctx.beginPath(); ctx.arc(hx + Math.cos(an) * 2.4 * s, hy + 2.2 * s + Math.sin(an) * 1.4 * s, 0.4 * s, 0, Math.PI * 2); ctx.fill(); }
      }
      FK.mitt(ctx, hx, hy, 2.3 * s, '#e0b060');
    },
    drawWorld(ctx, V, S) {
      const p = V.p, T = V.T;
      // seeds in the floor: a sprout that grows, then a snapjaw flower
      for (const s of S.seeds || []) {
        const x = V.SX(s.x), y = V.SY(s.fy), g = Math.min(1, s.t / GROW);
        FK.solid(ctx, '#6b4a2a', 1); ctx.beginPath(); ctx.ellipse(x, y, T * 0.22, T * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        if (g < 1) {
          const h = T * (0.12 + 0.35 * g); FK.solid(ctx, C_LEAF2, 1); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(V.now * 3) * 2, y - h * 0.6, x, y - h); ctx.stroke();
          FK.solid(ctx, C_LEAF, 1); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sd * T * 0.08 * (0.5 + g), y - h, T * 0.09 * (0.5 + g), T * 0.04 * (0.5 + g), sd * 0.5, 0, Math.PI * 2); ctx.fill(); }
          // a ring that fills as it grows
          ctx.beginPath(); ctx.arc(x, y - T * 0.65, T * 0.1, -Math.PI / 2, -Math.PI / 2 + g * Math.PI * 2); FK.glow(ctx, C_FX, 0.7); ctx.lineWidth = 2; ctx.stroke();
        } else {
          const bob = Math.sin(V.now * 4 + s.x) * 2, h = T * 0.5;
          FK.solid(ctx, C_LEAF2, 1); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h + bob); ctx.stroke();
          ctx.save(); ctx.translate(x, y - h + bob);
          const op = 0.35 + 0.15 * Math.sin(V.now * 6 + s.x);
          for (const sd of [-1, 1]) {
            ctx.save(); ctx.rotate(sd * op); FK.solid(ctx, sd > 0 ? C_PETAL : '#e46aa6', 1);
            ctx.beginPath(); ctx.ellipse(0, sd * T * -0.0, T * 0.26, T * 0.15, 0, sd > 0 ? Math.PI : 0, sd > 0 ? Math.PI * 2 : Math.PI); ctx.fill();
            FK.solid(ctx, '#ffffff', 1); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * T * 0.08 - T * 0.03, 0); ctx.lineTo(i * T * 0.08, -sd * T * 0.07); ctx.lineTo(i * T * 0.08 + T * 0.03, 0); ctx.fill(); }
            ctx.restore();
          }
          ctx.restore();
          ctx.beginPath(); ctx.arc(x, y - h + bob, T * 0.42, 0, Math.PI * 2); FK.glow(ctx, C_PETAL, 0.12 + 0.08 * Math.sin(V.now * 5)); ctx.fill();
        }
      }
      for (const b of S.shots || []) {
        const x = V.SX(b.x), y = V.SY(b.y);
        ctx.save(); ctx.translate(x, y); ctx.rotate(b.t * 12); FK.solid(ctx, C_BARK, 1); ctx.beginPath(); ctx.ellipse(0, 0, T * 0.12, T * 0.16, 0, 0, Math.PI * 2); ctx.fill(); FK.solid(ctx, C_BARK2, 1); ctx.beginPath(); ctx.ellipse(0, -T * 0.1, T * 0.13, T * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.beginPath(); ctx.arc(x, y, T * 0.22, 0, Math.PI * 2); FK.glow(ctx, C_FX, 0.25); ctx.fill();
      }
      if (S.oak) {
        const o = S.oak, x = V.SX(o.x), y = V.SY(o.fy), H = T * o.H, a = Math.max(0, Math.min(1, (1.6 - o.t) / 0.4)), W = T * 0.75;
        FK.solid(ctx, C_BARK, a); ctx.beginPath(); ctx.moveTo(x - W * 0.7, y); ctx.lineTo(x - W * 0.45, y - H); ctx.lineTo(x + W * 0.45, y - H); ctx.lineTo(x + W * 0.7, y); ctx.closePath(); ctx.fill();
        FK.solid(ctx, C_BARK2, a); ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - W * 0.3 + i * W * 0.3, y); ctx.lineTo(x - W * 0.2 + i * W * 0.2, y - H); ctx.stroke(); }
        for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + V.now * 0.5; FK.solid(ctx, i % 2 ? C_LEAF : C_LEAF2, a * 0.95); ctx.beginPath(); ctx.arc(x + Math.cos(an) * T * 0.7, y - H - T * 0.2 + Math.sin(an) * T * 0.35, T * 0.45, 0, Math.PI * 2); ctx.fill(); }
      }
      const q = S.seq;
      // the vine whip lash
      if (q && q.kind === 'whip') {
        const f = q.f, x0 = V.SX(pcx(p) + f * 0.5), y0 = V.SY(pcy(p) - 0.1);
        const ext = q.t < 0.1 ? 0.3 : Math.min(1, (q.t - 0.1) / 0.1) * (q.t > 0.3 ? Math.max(0, 1 - (q.t - 0.3) / 0.12) : 1), L = T * 2.4 * ext;
        if (L > 2) vine(ctx, x0, y0, x0 + f * L, y0 + Math.sin(q.t * 30) * T * 0.15, T, V.now, 1);
        if (q.t > 0.1 && q.t < 0.26) FK.crescent(ctx, x0, y0 + T * 0.2, L * 0.95, f > 0 ? -0.8 : Math.PI - 0.3, f > 0 ? 0.3 : Math.PI + 0.8, T * 0.2, C_FX, 0.45);
      }
      if (q && q.kind === 'swing' && q.len) {
        const f = q.f, x0 = V.SX(pcx(p)), y0 = V.SY(pcy(p) - 0.2), tx = q.anchor ? V.SX(q.anchor[0]) : x0 + f * 0.72 * q.len * T, ty = q.anchor ? V.SY(q.anchor[1]) : y0 - 0.7 * q.len * T;
        vine(ctx, x0, y0, tx, ty, T, V.now, 1);
        if (q.anchor) { FK.solid(ctx, C_LEAF, 1); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(tx + Math.cos(i * 2.1) * T * 0.15, ty + Math.sin(i * 2.1) * T * 0.15, T * 0.14, T * 0.06, i * 2.1, 0, Math.PI * 2); ctx.fill(); } }
      }
      if (q && q.kind === 'pspin') for (let i = 0; i < 3; i++) { const an = V.now * 18 + i * Math.PI * 2 / 3; FK.crescent(ctx, V.SX(pcx(p)), V.SY(pcy(p)), T * 1.35, an, an + 1.1, T * 0.22, i % 2 ? C_SUN : C_PETAL, 0.5); }
      if (S.float > 0 && p && !p.onGround) {
        const x = V.SX(pcx(p)), y = V.SY(p.y) - T * 0.15;
        FK.solid(ctx, '#d8d8c8', 0.9); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + T * 0.3); ctx.lineTo(x, y - T * 0.5); ctx.stroke();
        for (let i = 0; i < 12; i++) { const an = -Math.PI + i / 11 * Math.PI; ctx.beginPath(); ctx.moveTo(x, y - T * 0.5); ctx.lineTo(x + Math.cos(an) * T * 0.45, y - T * 0.5 + Math.sin(an) * T * 0.45); FK.glow(ctx, '#ffffff', 0.7); ctx.lineWidth = 1; ctx.stroke(); }
      }
    },
    drawFx(ctx, V, f, u, a) {
      const T = V.T;
      if (f.k === 'petal') {
        const x = V.SX(f.x + f.vx * f.t), y = V.SY(f.y + f.vy * f.t + f.t * f.t * 2);
        ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot + f.t * 6); FK.solid(ctx, f.c, a); ctx.beginPath(); ctx.ellipse(0, 0, T * 0.1, T * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        return true;
      }
      if (f.k === 'pillar') {
        const x = V.SX(f.x), y = V.SY(f.y), up = FK.easeOut(Math.min(1, u * 5)), H = T * f.H * up * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1), W = T * 0.55;
        FK.solid(ctx, C_LEAF2, 1); ctx.beginPath(); ctx.moveTo(x - W, y); ctx.quadraticCurveTo(x - W * 0.3, y - H * 0.5, x, y - H); ctx.quadraticCurveTo(x + W * 0.3, y - H * 0.5, x + W, y); ctx.closePath(); ctx.fill();
        FK.solid(ctx, C_LEAF, 1); ctx.beginPath(); ctx.moveTo(x - W * 0.5, y); ctx.quadraticCurveTo(x - W * 0.1, y - H * 0.5, x, y - H * 0.95); ctx.quadraticCurveTo(x + W * 0.05, y - H * 0.4, x + W * 0.2, y); ctx.closePath(); ctx.fill();
        FK.solid(ctx, '#e8f5d0', 1); for (let i = 1; i < 6; i++) { const hy = y - H * i / 6, wd = W * (1 - i / 6) * 0.8, sd = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x + sd * wd, hy); ctx.lineTo(x + sd * (wd + T * 0.2), hy - T * 0.1); ctx.lineTo(x + sd * wd, hy - T * 0.12); ctx.fill(); }
        if (u < 0.2) { ctx.beginPath(); ctx.ellipse(x, y, W * 1.6, W * 0.35, 0, 0, Math.PI * 2); FK.glow(ctx, C_FX, (0.2 - u) * 4); ctx.lineWidth = 3; ctx.stroke(); }
        return true;
      }
      if (f.k === 'flower') {
        const x = V.SX(f.x), y = V.SY(f.y), r = T * 0.55 * FK.easeOut(Math.min(1, u * 3)) * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
        for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + u; FK.solid(ctx, C_SUN, 1); ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * r * 0.7, y - r * 0.4 + Math.sin(an) * r * 0.35, r * 0.35, r * 0.15, an, 0, Math.PI * 2); ctx.fill(); }
        FK.solid(ctx, '#7a4a20', 1); ctx.beginPath(); ctx.ellipse(x, y - r * 0.4, r * 0.32, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
        return true;
      }
      if (f.k === 'thorns') {
        const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R, k = FK.easeOut(Math.min(1, u * 4)) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1);
        for (let i = 0; i < 7; i++) { const dx = (i / 6 - 0.5) * 2 * R, h = T * (0.5 + 0.4 * ((i * 0.37) % 1)) * k; FK.solid(ctx, i % 2 ? C_THORN : C_LEAF2, 1); ctx.beginPath(); ctx.moveTo(x + dx - T * 0.12, y); ctx.lineTo(x + dx + (i - 3) * T * 0.04, y - h); ctx.lineTo(x + dx + T * 0.12, y); ctx.closePath(); ctx.fill(); }
        return true;
      }
      if (f.k === 'snap') {
        const x = V.SX(f.x), y = V.SY(f.y) - T * 0.6, cl = Math.min(1, u * 5);
        for (const sd of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(sd * (1 - cl) * 0.9); FK.solid(ctx, C_PETAL, a); ctx.beginPath(); ctx.ellipse(0, -sd * T * 0.08, T * 0.4, T * 0.22, 0, sd > 0 ? Math.PI : 0, sd > 0 ? Math.PI * 2 : Math.PI); ctx.fill(); ctx.restore(); }
        FK.star(ctx, x, y, T * 0.6 * (0.5 + u), u * 3, '#ffffff', a, 5);
        return true;
      }
      if (f.k === 'pollen') {
        const x = V.SX(f.x), y = V.SY(f.y), R = T * f.R * FK.easeOut(Math.min(1, u * 2.5));
        for (let i = 0; i < 26; i++) { const an = i * 2.4 + u * 2, rr = R * ((i * 0.618) % 1); ctx.beginPath(); ctx.arc(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.8, T * 0.07, 0, Math.PI * 2); FK.glow(ctx, i % 3 ? C_SUN : '#fff6c0', a * 0.85); ctx.fill(); }
        ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); FK.glow(ctx, C_SUN, a * 0.15); ctx.fill();
        return true;
      }
      if (f.k === 'roots') {
        const x = V.SX(f.x), y = V.SY(f.y), L = T * f.R * FK.easeOut(Math.min(1, u * 3));
        for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.moveTo(x, y); for (let i = 1; i <= 12; i++) ctx.lineTo(x + sd * L * i / 12, y - T * 0.08 + Math.sin(i * 1.3 + j * 2) * T * 0.1); FK.solid(ctx, j ? C_BARK2 : C_BARK, a); ctx.lineWidth = j ? 2 : 4; ctx.stroke(); }
        return true;
      }
      return false;
    },
    // Smash CPU: lay seeds from range, whip up close, burst them when you stand on one
    ai(I) {
      const S = I.S || {}, seeds = S.seeds || [];
      if (S.seq) return null;
      if (I.air) {
        if (I.dy > 0.6 && I.adx < 1.4) return { type: 'tap', v: 'down' };
        if (I.dy < -0.8 && I.adx < 1.5 && !S.airUp) return { type: 'tap', v: 'up' };
        if (I.adx < 1.8 && Math.abs(I.dy) < 1.6) return { type: 'tap', v: '' };
        return null;
      }
      if (seeds.length >= 2 && I.adx < 5 && Math.random() < 0.35) return { type: 'tap', v: 'down' };            // Overgrowth
      if (I.adx < 2.4 && Math.abs(I.dy) < 1.1) return I.killy && I.r < 0.35 ? { type: 'charge', v: 'side', hold: 0.85 } : { type: 'tap', v: '' };
      if (I.dy < -1.4 && I.adx < 1.5) return { type: 'tap', v: 'up' };
      if (I.adx > 2.5 && I.adx < 7 && seeds.length < 3 && I.r < 0.7) return { type: 'tap', v: 'side' };          // Seed Toss
      if (I.adx < 6 && Math.abs(I.dy) < 0.8 && I.r < 0.15) return { type: 'charge', v: 'down', hold: 0.85 };       // Root Network
      return null;
    },
  });

  // a thorny vine from (x0, y0) to (x1, y1), in screen space
  function vine(ctx, x0, y0, x1, y1, T, now, a) {
    const n = 14, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * T * 0.15 + Math.sin(u * 9 + now * 12) * T * 0.04]); }
    FK.solid(ctx, C_LEAF2, a); ctx.lineWidth = T * 0.1; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.stroke();
    FK.solid(ctx, C_LEAF, a); ctx.lineWidth = T * 0.04; ctx.stroke();
    FK.solid(ctx, C_THORN, a);
    for (let i = 1; i < n; i += 2) { const q = pts[i], r = pts[i + 1], an = Math.atan2(r[1] - q[1], r[0] - q[0]) + (i % 4 === 1 ? -1.6 : 1.6); ctx.beginPath(); ctx.moveTo(q[0] - Math.cos(an + 1.57) * T * 0.04, q[1] - Math.sin(an + 1.57) * T * 0.04); ctx.lineTo(q[0] + Math.cos(an) * T * 0.12, q[1] + Math.sin(an) * T * 0.12); ctx.lineTo(q[0] + Math.cos(an + 1.57) * T * 0.04, q[1] + Math.sin(an + 1.57) * T * 0.04); ctx.fill(); }
    FK.solid(ctx, C_LEAF, a); ctx.beginPath(); ctx.ellipse(x1, y1, T * 0.14, T * 0.07, Math.atan2(y1 - y0, x1 - x0), 0, Math.PI * 2); ctx.fill();
  }
})();
