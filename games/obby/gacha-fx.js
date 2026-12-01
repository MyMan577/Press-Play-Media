/* Obby Builder: GACHA FX. How crates and capsules open, and how a new character is shown off.
 *
 * 1. Every capsule character has a RARITY now, set by how much went into it (how big and deep its moveset is):
 *      COMMON     the one-ability Silver characters
 *      RARE       the Gold characters and the simple Retro ones
 *      EPIC       fighters with a whole moveset (Boiler, Maul, Valka, Sleight, Fizz, Slugger)
 *      LEGENDARY  fighters with forms, gimmicks and a lot of their own art (M-Man, L-Brother, K-Princess, Kodiak,
 *                 Masque, Gale)
 *      MYTHIC     the biggest kits in the game (Chroma: five fighters in one; The Protagonist: three forms,
 *                 levels and a skill tree)
 *      GODLY      Grand Pebble (and any godly / exotic character added later keeps its own tier)
 *    window.charRarity(id) gives it; the capsule roster and reveals show it.
 *
 * 2. GachaFX.open({ rarity, kind: 'crate' | 'capsule', icon }, done): the crate or capsule drops in and opens, and
 *    HOW it opens depends on the rarity of what is inside: a common one just pops; a rare one shakes and rings
 *    blue; epic shakes harder, turns purple and throws light rays; legendary fakes you out (blue, then GOLD),
 *    shakes the screen and showers coins; mythic and up go dark, crack, flare through every colour and blow out
 *    in a shockwave. Tap to skip. `done` runs after.
 *
 * 3. GachaFX.showcase(char, opts): a new CHARACTER gets its own rounded-square window in the middle of the screen,
 *    where it performs: legendary and up do their own SIGNATURE EMOTE (L-Brother cowers, M-Man breaks a block,
 *    Chroma blends in...) and that emote is now yours (emote wheel, Z). Others do a move picked by rarity.
 *    GachaFX.drawChar(...) draws a character doing an emote into any canvas (the Smash Capsule card uses it).
 */
(function () {
  'use strict';

  // ------------------------------------------------------------------ rarities
  const RAR = {
    common:    { rank: 0, name: 'COMMON',    c: '#b8c0d0', c2: '#ffffff' },
    rare:      { rank: 1, name: 'RARE',      c: '#4fa8ff', c2: '#a9d6ff' },
    epic:      { rank: 2, name: 'EPIC',      c: '#b45cff', c2: '#e2b8ff' },
    legendary: { rank: 3, name: 'LEGENDARY', c: '#ffbe2e', c2: '#fff0a8' },
    mythic:    { rank: 4, name: 'MYTHIC',    c: '#ff4fb0', c2: '#ffc2e6' },
    godly:     { rank: 5, name: 'GODLY',     c: '#ffd700', c2: '#ffffff' },
    exotic:    { rank: 6, name: 'EXOTIC',    c: '#ff3cff', c2: '#00ffdc' },
  };
  const CHAR_RARITY = {
    // common: one ability each
    cb_phantom: 'common', cb_pyro: 'common', cb_zephyr: 'common', cb_voltaic: 'common', cb_pebble: 'common',
    cb_wisp: 'common', cb_nomad: 'common', cb_wraith: 'common', cb_jolt: 'common',
    // rare: their own tricks
    cb_titan: 'rare', cb_specter: 'rare', cb_archivist: 'rare', cb_sovereign: 'rare', cb_prophet: 'rare',
    cb_brute: 'rare', cb_shade: 'rare', cb_herald: 'rare', cb_trickster: 'rare',
    cb_turbo: 'rare', cb_hopper: 'rare', cb_digby: 'rare',
    // epic: a whole moveset
    cb_slugger: 'epic', cb_boiler: 'epic', cb_maul: 'epic', cb_valka: 'epic', cb_sleight: 'epic', cb_fizz: 'epic',
    cb_polar: 'epic', cb_bramble: 'epic',
    // legendary: forms, gimmicks, lots of art (+ a signature emote)
    cb_mario_ref: 'legendary', cb_luigi_ref: 'legendary', cb_peach_ref: 'legendary', cb_kodiak: 'legendary',
    cb_masque: 'legendary', cb_gale: 'legendary',
    // mythic: the biggest kits
    cb_chameleon: 'mythic', cb_protagonist: 'mythic', cb_eclipse: 'mythic',
    pl_grand_pebble: 'godly',
  };
  const TIER_TO_RARITY = { silver: 'common', gold: 'rare', retro: 'rare', prismatic: 'legendary', godly: 'godly', exotic: 'exotic', transcendent: 'exotic', mythic: 'mythic', legendary: 'legendary', epic: 'epic', rare: 'rare', common: 'common' };
  function charDef(id) {
    const all = [].concat(window.CBOX_CHARS_DEF || [], window.GODLY_CHARS_DEF || []);
    return all.find(c => c.id === id) || null;
  }
  function charRarity(id) {
    if (CHAR_RARITY[id]) return CHAR_RARITY[id];
    const d = charDef(id);
    return (d && TIER_TO_RARITY[String(d.tier || '').toLowerCase()]) || 'common';
  }
  function rar(r) { return RAR[String(r || '').toLowerCase()] || RAR[TIER_TO_RARITY[String(r || '').toLowerCase()]] || RAR.common; }
  window.charRarity = charRarity;
  window.CHAR_RARITY = CHAR_RARITY;

  // a small rarity label for character buttons and the capsule roster (index.html puts it in)
  window.charRarityTag = function (id) { const r = charRarity(id), R = rar(r); return '<span class="gfx-rar gfx-r-' + r + '" style="color:' + R.c + '">' + R.name + '</span>'; };
  setTimeout(() => { try { if (window.injectCboxCharButtons) window.injectCboxCharButtons(); if (window.renderCboxPanel) window.renderCboxPanel(); } catch (e) {} }, 400);

  // ------------------------------------------------------------------ styles
  const css = document.createElement('style');
  css.textContent = `
.gfx-rar { display:block; font-size:7px; font-weight:900; letter-spacing:.12em; margin-top:2px; }
.gfx-rar.gfx-r-mythic, .gfx-rar.gfx-r-godly, .gfx-rar.gfx-r-exotic { background:linear-gradient(90deg,#ff4fb0,#ffd34d,#4ff0ff,#ff4fb0); background-size:300%; -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; animation:gfxShim 2s linear infinite; }
@keyframes gfxShim { to { background-position:300% 0; } }
#gfxOpen { position:fixed; inset:0; z-index:10050; background:#05040c; touch-action:none; cursor:pointer; }
#gfxOpen canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }
#gfxOpen .skip { position:absolute; right:14px; bottom:max(14px, env(safe-area-inset-bottom)); color:rgba(255,255,255,.45); font:700 11px system-ui,sans-serif; letter-spacing:.12em; }
#gfxShow { position:fixed; inset:0; z-index:10040; display:flex; align-items:center; justify-content:center; background:rgba(4,3,12,.72); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
#gfxShow .box { position:relative; width:min(340px, 86vw); aspect-ratio:1/1.18; max-height:88vh; border-radius:28px; padding:14px; box-sizing:border-box; display:flex; flex-direction:column; align-items:center; color:#fff; text-align:center;
  background:linear-gradient(165deg, rgba(30,24,52,.98), rgba(10,9,22,.99)); border:2px solid var(--rc); box-shadow:0 0 44px var(--rcg), inset 0 0 40px rgba(255,255,255,.04); animation:gfxBoxIn .55s cubic-bezier(.2,1.5,.4,1) both; overflow:hidden; font-family:system-ui,sans-serif; }
#gfxShow .box.r-mythic, #gfxShow .box.r-godly, #gfxShow .box.r-exotic { border-color:transparent; background:linear-gradient(165deg, rgba(30,24,52,.98), rgba(10,9,22,.99)) padding-box, linear-gradient(90deg,#ff4fb0,#ffd34d,#4ff0ff,#b45cff,#ff4fb0) border-box; background-size:100%, 300%; animation:gfxBoxIn .55s cubic-bezier(.2,1.5,.4,1) both, gfxShim 3s linear infinite; }
@keyframes gfxBoxIn { from { transform:scale(.3) rotate(-8deg); opacity:0; } to { transform:none; opacity:1; } }
#gfxShow .rb { font-weight:900; font-size:11px; letter-spacing:.22em; padding:3px 12px; border-radius:20px; color:#120d1a; background:var(--rc); }
#gfxShow canvas { width:100%; flex:1; min-height:0; border-radius:18px; margin:8px 0 6px; display:block; }
#gfxShow .nm { font-size:22px; font-weight:900; text-shadow:0 0 14px var(--rc); line-height:1.1; }
#gfxShow .ab { font-size:11px; opacity:.75; margin-top:2px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
#gfxShow .em { margin-top:6px; font-size:11px; font-weight:800; color:#ffe7a0; background:rgba(255,190,40,.14); border:1px solid rgba(255,190,40,.45); padding:4px 10px; border-radius:12px; }
#gfxShow .st { margin-top:6px; font-size:11px; font-weight:900; letter-spacing:.14em; color:var(--rc); }
#gfxShow .st.dup { color:#9aa0b8; }
#gfxShow button { margin-top:8px; width:100%; padding:10px; border-radius:14px; border:none; font:900 14px system-ui,sans-serif; color:#140d1c; background:linear-gradient(135deg, var(--rc), var(--rc2)); cursor:pointer; }
`;
  document.head.appendChild(css);

  // ------------------------------------------------------------------ sound (FKit when it's there)
  function tone(f, o) { try { if (window.FKit && window.FKit.tone) window.FKit.tone(f, o); } catch (e) {} }

  // ------------------------------------------------------------------ the opening
  // timings by rank: [drop, shake, burst, linger]
  const PLAN = [
    { shakes: 1, amp: 4,  dur: 1.15 },
    { shakes: 2, amp: 7,  dur: 1.55 },
    { shakes: 3, amp: 10, dur: 2.05 },
    { shakes: 4, amp: 13, dur: 2.7, fake: 'rare' },
    { shakes: 5, amp: 16, dur: 3.3, fake: 'legendary', dark: true },
    { shakes: 6, amp: 18, dur: 3.6, fake: 'legendary', dark: true },
    { shakes: 6, amp: 20, dur: 3.8, fake: 'mythic', dark: true },
  ];
  let openOv = null, openRaf = 0;
  function open(opts, done) {
    opts = opts || {};
    const R = rar(opts.rarity), rank = Math.min(R.rank, PLAN.length - 1), P = PLAN[rank];
    if (openOv) { cancelAnimationFrame(openRaf); openOv.remove(); }
    const ov = document.createElement('div'); ov.id = 'gfxOpen'; openOv = ov;
    const cv = document.createElement('canvas'); ov.appendChild(cv);
    const sk = document.createElement('div'); sk.className = 'skip'; sk.textContent = 'TAP TO SKIP'; ov.appendChild(sk);
    document.body.appendChild(ov);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    function size() { W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    size();
    const kind = opts.kind === 'crate' ? 'crate' : 'capsule';
    const tDrop = 0.45, tShake = tDrop + P.shakes * 0.32, tBurst = tShake + (P.fake ? 0.35 : 0), tEnd = P.dur;
    const parts = [], rays = rank >= 2, shower = rank >= 3;
    let burstDone = false, finished = false, lastShake = -1, t0 = performance.now();
    const fakeR = P.fake ? rar(P.fake) : null;
    function colAt(t) {   // the glow: the fake-out colour first, then the real one
      if (fakeR && t < tShake + 0.05 && R.rank > fakeR.rank) return t < tDrop + (tShake - tDrop) * 0.55 ? fakeR.c : R.c;
      return R.c;
    }
    function finish() {
      if (finished) return; finished = true;
      cancelAnimationFrame(openRaf); window.removeEventListener('resize', size);
      ov.style.transition = 'opacity .25s'; ov.style.opacity = '0';
      setTimeout(() => { ov.remove(); if (openOv === ov) openOv = null; }, 260);
      try { if (done) done(); } catch (e) { console.error(e); }
    }
    ov.addEventListener('pointerdown', ev => { ev.preventDefault(); finish(); });
    window.addEventListener('resize', size);
    tone(196, { dur: 0.12, vol: 0.06, type: 'triangle' });

    function burst(cx, cy) {
      burstDone = true;
      const n = 20 + rank * 22;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (180 + Math.random() * 380) * (1 + rank * 0.25);
        const hue = rank >= 4 ? Math.random() * 360 : null;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, r: 2 + Math.random() * (3 + rank), life: 0.8 + Math.random() * 0.9, t: 0, c: hue != null ? 'hsl(' + hue + ',100%,65%)' : (Math.random() < 0.5 ? R.c : R.c2), k: 'p' });
      }
      if (shower) for (let i = 0; i < 26 + rank * 8; i++) parts.push({ x: cx + (Math.random() - 0.5) * W * 0.8, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 200, r: 6 + Math.random() * 5, life: 2.4, t: 0, k: 'coin', ph: Math.random() * 6 });
      // the halves / lid
      if (kind === 'capsule') { parts.push({ k: 'half', top: true, x: cx, y: cy, vx: -160 - rank * 40, vy: -420, rot: 0, vr: -5, t: 0, life: 1.6 }); parts.push({ k: 'half', top: false, x: cx, y: cy, vx: 160 + rank * 40, vy: -220, rot: 0, vr: 5, t: 0, life: 1.6 }); }
      else { parts.push({ k: 'lid', x: cx, y: cy - 40, vx: (Math.random() < 0.5 ? -1 : 1) * (120 + rank * 50), vy: -560 - rank * 60, rot: 0, vr: 7, t: 0, life: 1.6 }); for (let i = 0; i < 4 + rank * 2; i++) parts.push({ k: 'plank', x: cx + (Math.random() - 0.5) * 60, y: cy, vx: (Math.random() - 0.5) * 700, vy: -300 - Math.random() * 400, rot: 0, vr: (Math.random() - 0.5) * 16, t: 0, life: 1.6 }); }
      const base = [262, 330, 392, 523, 659, 784, 1047][rank];
      tone(base * 2, { dur: 0.45, vol: 0.11 }); tone(base * 3, { dur: 0.6, vol: 0.08, delay: 0.06 });
      if (rank >= 3) [523, 659, 784, 1047].forEach((f, i) => tone(f * (rank >= 4 ? 1.5 : 1), { dur: 0.22, vol: 0.06, delay: 0.12 + i * 0.09, type: 'triangle' }));
      if (navigator.vibrate) try { navigator.vibrate(rank >= 3 ? [30, 40, 60] : 20); } catch (e) {}
    }

    function drawCrate(x, y, s, glow, crack) {
      ctx.save(); ctx.translate(x, y);
      ctx.shadowBlur = 30 + glow * 40; ctx.shadowColor = colAtNow;
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-s, -s * 0.85, s * 2, s * 1.7);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#a8713a'; for (let i = 0; i < 3; i++) ctx.fillRect(-s + 4, -s * 0.85 + 6 + i * s * 0.56, s * 2 - 8, s * 0.48);
      ctx.strokeStyle = '#4e2f12'; ctx.lineWidth = 5; ctx.strokeRect(-s, -s * 0.85, s * 2, s * 1.7);
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.85); ctx.lineTo(s, s * 0.85); ctx.moveTo(s, -s * 0.85); ctx.lineTo(-s, s * 0.85); ctx.stroke();
      ctx.fillStyle = '#5d3a17'; ctx.fillRect(-s * 1.08, -s * 1.02, s * 2.16, s * 0.3);   // lid
      ctx.fillStyle = colAtNow; ctx.globalAlpha = 0.35 + 0.65 * glow; ctx.fillRect(-s, -s * 0.74, s * 2, 3);   // light leaking out of the seam
      ctx.globalAlpha = 1;
      if (crack > 0) { ctx.strokeStyle = colAtNow; ctx.lineWidth = 3; ctx.shadowBlur = 16; ctx.shadowColor = colAtNow; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.7); ctx.lineTo(0, -s * 0.2); ctx.lineTo(-s * 0.3, s * 0.2); ctx.lineTo(s * 0.1, s * 0.6 * crack); ctx.stroke(); }
      ctx.font = Math.round(s * 0.9) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(opts.icon || '📦', 0, s * 0.05);
      ctx.restore();
    }
    function drawCapsule(x, y, s, glow, crack, split) {
      ctx.save(); ctx.translate(x, y);
      ctx.shadowBlur = 30 + glow * 50; ctx.shadowColor = colAtNow;
      // bottom half (white), top half (the glow colour, see-through)
      ctx.fillStyle = '#f2f2f6'; ctx.beginPath(); ctx.arc(0, split, s, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      const g = ctx.createRadialGradient(-s * 0.35, -s * 0.45 - split, s * 0.1, 0, -split, s);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, colAtNow); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -split, s, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b2b38'; ctx.fillRect(-s, -4 - split * 0.5, s * 2, 8);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#2b2b38'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = colAtNow; ctx.globalAlpha = glow; ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.font = Math.round(s * 0.55) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(opts.icon || '🎁', 0, -s * 0.5 - split);
      if (crack > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.shadowBlur = 14; ctx.shadowColor = colAtNow; ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.6); ctx.lineTo(-s * 0.3, -s * 0.3); ctx.lineTo(-s * 0.45, -s * 0.05); ctx.moveTo(s * 0.5, -s * 0.7 * crack); ctx.lineTo(s * 0.25, -s * 0.35); ctx.lineTo(s * 0.4, -s * 0.1); ctx.stroke(); }
      ctx.restore();
    }

    let colAtNow = R.c, last = t0, upgraded = false;
    function frame(now) {
      try { step(now); } catch (e) { console.warn('[GachaFX]', e); finish(); }
    }
    function step(now) {
      const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (t >= tEnd) { finish(); return; }
      if (finished) return;
      colAtNow = colAt(t);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // background: darker and with a vignette for the big ones; the rarity colour floods in at the burst
      ctx.fillStyle = P.dark ? '#020107' : '#07060f'; ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.5, s = Math.min(W, H) * 0.14;
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
      const flood = burstDone ? Math.max(0, 1 - (t - tBurst) * 0.9) : Math.min(1, Math.max(0, (t - tDrop) / (tShake - tDrop))) * 0.5;
      bg.addColorStop(0, hexA(colAtNow, 0.12 + 0.45 * flood)); bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // screen shake for legendary and up
      let shx = 0, shy = 0;
      if (rank >= 3 && burstDone && t - tBurst < 0.5) { const k = (1 - (t - tBurst) / 0.5) * (6 + rank * 3); shx = (Math.random() - 0.5) * k; shy = (Math.random() - 0.5) * k; }
      ctx.translate(shx, shy);
      // light rays (epic+), spinning; every colour for mythic+
      if (rays && t > tDrop) {
        const k = burstDone ? Math.max(0, 1 - (t - tBurst) / (tEnd - tBurst)) : Math.min(1, (t - tDrop) / (tShake - tDrop)) * 0.6;
        const n = 8 + rank * 2;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.4 + rank * 0.15)); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) {
          const a = i * Math.PI * 2 / n, L = Math.max(W, H) * (0.6 + 0.2 * Math.sin(t * 3 + i));
          ctx.fillStyle = rank >= 4 ? 'hsla(' + ((i * 360 / n + t * 120) % 360) + ',100%,60%,' + 0.22 * k + ')' : hexA(colAtNow, 0.2 * k);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.07) * L, Math.sin(a - 0.07) * L); ctx.lineTo(Math.cos(a + 0.07) * L, Math.sin(a + 0.07) * L); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      // the container
      if (!burstDone) {
        let y = cy, sc = 1, rot = 0, glow = 0, crack = 0;
        if (t < tDrop) { const u = t / tDrop; y = -s * 2 + (cy + s * 2) * (1 - Math.pow(1 - u, 3)); sc = 0.8 + 0.2 * u; }
        else if (t < tShake) {
          const u = (t - tDrop) / (tShake - tDrop), si = Math.floor((t - tDrop) / 0.32), ph = ((t - tDrop) % 0.32) / 0.32;
          if (si !== lastShake) { lastShake = si; tone(220 + si * 60 + rank * 30, { dur: 0.09, vol: 0.05, type: 'square' }); }
          const amp = P.amp * (0.5 + 0.5 * (si + 1) / P.shakes);
          rot = Math.sin(ph * Math.PI * 4) * amp * 0.012 * (ph < 0.6 ? 1 : 0.3); y = cy - Math.sin(ph * Math.PI) * amp * (ph < 0.5 ? 1.4 : 0.4);
          sc = 1 + 0.04 * Math.sin(ph * Math.PI) + u * 0.12; glow = u; crack = rank >= 2 ? Math.max(0, u * 1.4 - 0.4) : 0;
          if (fakeR && colAtNow !== fakeR.c && !upgraded) { upgraded = true; tone(880, { dur: 0.25, vol: 0.09 }); tone(1320, { dur: 0.35, vol: 0.07, delay: 0.05 }); }
        } else if (t < tBurst) { const u = (t - tShake) / (tBurst - tShake); sc = 1.15 + 0.12 * u; glow = 1; crack = 1; rot = (Math.random() - 0.5) * 0.08; }
        else burst(cx, cy);
        if (!burstDone) {
          ctx.save(); ctx.translate(cx, y); ctx.rotate(rot); ctx.scale(sc, sc);
          if (kind === 'crate') drawCrate(0, 0, s, glow, crack); else drawCapsule(0, 0, s, glow, crack, 0);
          ctx.restore();
          // ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(cx, cy + s * 1.15, s * 0.9 * Math.max(0.05, Math.min(1, y / cy)), s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      // the burst: a flash, a shockwave ring (rare+), particles
      if (burstDone) {
        const u = t - tBurst;
        if (u < 0.25) { ctx.fillStyle = 'rgba(255,255,255,' + (rank >= 3 ? 0.9 : 0.5) * (1 - u / 0.25) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
        if (rank >= 1) for (let i = 0; i < (rank >= 4 ? 3 : 1); i++) { const v = u - i * 0.12; if (v > 0 && v < 0.8) { ctx.strokeStyle = rank >= 4 ? 'hsla(' + (i * 120 + t * 200) % 360 + ',100%,65%,' + (1 - v / 0.8) + ')' : hexA(R.c, 1 - v / 0.8); ctx.lineWidth = 6 * (1 - v / 0.8) + 1; ctx.beginPath(); ctx.arc(cx, cy, s * (0.6 + v * 6), 0, Math.PI * 2); ctx.stroke(); } }
        // the rarity name, slammed in (epic+), plain fade for the rest
        const a = Math.min(1, u * 4) * Math.min(1, (tEnd - t) * 3);
        ctx.save(); ctx.translate(cx, cy - s * 1.9); const pop = rank >= 2 ? 1 + Math.max(0, 0.6 - u * 3) : 1; ctx.scale(pop, pop);
        ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 ' + Math.round(Math.min(W, H) * (0.06 + rank * 0.008)) + 'px system-ui,sans-serif';
        if (rank >= 4) { const g = ctx.createLinearGradient(-W * 0.3, 0, W * 0.3, 0); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, 'hsl(' + ((i * 60 + t * 240) % 360) + ',100%,65%)'); ctx.fillStyle = g; }
        else ctx.fillStyle = R.c;
        ctx.shadowBlur = 20; ctx.shadowColor = R.c; ctx.fillText(R.name + (rank >= 3 ? '!' : ''), 0, 0); ctx.restore();
        // a star at the centre where it opened
        const sr = s * (0.5 + rank * 0.15) * Math.max(0, 1 - u * 0.8);
        if (sr > 1) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(u * 3); ctx.fillStyle = '#ffffff'; ctx.shadowBlur = 30; ctx.shadowColor = R.c; ctx.beginPath(); for (let i = 0; i < 16; i++) { const ang = i * Math.PI / 8, rr = i % 2 ? sr * 0.3 : sr; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
        p.vy += (p.k === 'coin' ? 0 : 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
        const a = 1 - p.t / p.life;
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6);
        if (p.k === 'p') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
        else if (p.k === 'coin') { const sq = Math.abs(Math.cos(p.t * 8 + p.ph)); ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#a86b00'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * sq + 0.5, p.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        else if (p.k === 'half') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.top ? R.c : '#f2f2f6'; ctx.beginPath(); ctx.arc(0, 0, s, p.top ? Math.PI : 0, p.top ? Math.PI * 2 : Math.PI); ctx.closePath(); ctx.fill(); }
        else if (p.k === 'lid') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = '#5d3a17'; ctx.fillRect(-s * 1.08, -s * 0.15, s * 2.16, s * 0.3); }
        else if (p.k === 'plank') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = '#a8713a'; ctx.fillRect(-s * 0.4, -s * 0.1, s * 0.8, s * 0.2); }
        ctx.restore();
      }
      if (!finished) openRaf = requestAnimationFrame(frame);
    }
    openRaf = requestAnimationFrame(frame);
  }
  function hexA(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(255,255,255,' + a + ')';
    const v = parseInt(m[1], 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + Math.max(0, Math.min(1, a)) + ')';
  }

  // ------------------------------------------------------------------ a character, performing
  // the move a character does in its showcase: its signature emote (legendary+), else one picked by rarity
  const RANK_MOVE = ['wave', 'cheer', 'flex'];
  function showMove(id) {
    const em = window.PPEmote && window.PPEmote.signature && window.PPEmote.signature(id);
    if (em && rar(charRarity(id)).rank >= 3) return em;
    const list = window.PPEmote ? window.PPEmote.list : [];
    const mid = RANK_MOVE[Math.min(2, rar(charRarity(id)).rank)];
    return list.find(e => e.id === mid) || { id: mid, len: 2.2 };
  }
  // draw character `id` standing with its feet at (cx, feetY), w x h, doing emote `emId` `t` seconds in
  function drawChar(ctx, id, cx, feetY, w, h, emId, t) {
    const x = cx - w / 2, y = feetY - h;
    const keepRem = window.__ppRemoteDraw;
    ctx.save();
    try {
      window.__ppRemoteDraw = { em: null, dashDir: 1 };   // (live move state is left out of menus)
      ctx.translate(x, y);
      const rem = emId ? { id: emId, t, dir: 1 } : null;
      if (rem && window.PPEmote) window.PPEmote.pose(ctx, w, h, rem);
      if (window.cboxCharDraw) window.cboxCharDraw(id, ctx, 0, 0, w, h, performance.now() / 1000);
      if (rem && window.PPEmote) window.PPEmote.hands(ctx, w, h, id, rem);
    } catch (e) {}
    finally { window.__ppRemoteDraw = keepRem; ctx.restore(); }
  }

  // ------------------------------------------------------------------ the unlock card (the Smash Capsule's look, for everything)
  // o: { color, badge, name, desc, notes: [html], status, dup, mount(canvas) -> stop(), again: { label, ok, go }, equip: { label(), go() } }
  const cardCss = document.createElement('style');
  cardCss.textContent = `
#gfxCard { position:fixed; inset:0; z-index:10000; display:flex; align-items:center; justify-content:center; background:radial-gradient(circle at 50% 45%, rgba(40,10,40,0.92), rgba(3,3,10,0.96)); font-family:system-ui,sans-serif; }
#gfxCard .gc { width:min(340px,88vw); max-height:94vh; overflow-y:auto; box-sizing:border-box; border-radius:18px; padding:16px; text-align:center; color:#fff; background:linear-gradient(170deg, rgba(30,22,48,0.97), rgba(12,10,24,0.98)); border:2px solid var(--rc); box-shadow:0 0 40px var(--rc), inset 0 0 30px rgba(255,255,255,0.04); animation:gfxCardIn .5s cubic-bezier(.2,1.6,.4,1) both; }
#gfxCard .gc.rb-mythic, #gfxCard .gc.rb-godly, #gfxCard .gc.rb-exotic { border-color:transparent; background:linear-gradient(170deg, rgba(30,22,48,0.97), rgba(12,10,24,0.98)) padding-box, linear-gradient(90deg,#ff4fb0,#ffd34d,#4ff0ff,#b45cff,#ff4fb0) border-box; background-size:100%, 300%; animation:gfxCardIn .5s cubic-bezier(.2,1.6,.4,1) both, gfxShim 3s linear infinite; }
@keyframes gfxCardIn { from{ transform:scale(.4) translateY(40px); opacity:0 } to{ transform:none; opacity:1 } }
#gfxCard .gr { display:inline-block; font-weight:900; font-size:11px; letter-spacing:.2em; padding:3px 10px; border-radius:20px; color:#120d1a; background:var(--rc); }
#gfxCard .gn { font-size:24px; font-weight:900; margin:8px 0 2px; text-shadow:0 0 14px var(--rc); }
#gfxCard .gd { font-size:12px; opacity:.85; line-height:1.4; margin:6px 0 10px; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
#gfxCard canvas { width:100%; aspect-ratio:16/10; border-radius:12px; background:radial-gradient(circle at 50% 60%, #22264a, #0b0c18); display:block; }
#gfxCard .gs { margin-top:10px; font-weight:900; letter-spacing:.12em; color:var(--rc); }
#gfxCard .gs.dup { color:#9aa0b8; }
#gfxCard .ge { margin-top:8px; font-size:12px; font-weight:800; color:#ffe7a0; }
#gfxCard .gw { display:flex; gap:8px; margin-top:12px; }
#gfxCard button { flex:1; border-radius:10px; padding:10px; font-weight:900; font-size:13px; cursor:pointer; border:1px solid var(--rc); background:rgba(255,255,255,0.06); color:#fff; }
#gfxCard button.go { background:linear-gradient(135deg,#ff5d7a,#ff9a3c); border:none; color:#1a0d14; }
#gfxCard button.eq { width:100%; margin-top:10px; }
#gfxCard button.eq.on { background:var(--rc); color:#120d1a; }
@media (max-height:500px) { #gfxCard .gc { width:min(560px,92vw); padding:10px; } #gfxCard canvas { width:auto; height:34vh; margin:0 auto; } #gfxCard .gn { font-size:18px; margin:4px 0 0; } #gfxCard .gd { margin:4px 0; -webkit-line-clamp:2; } }
`;
  document.head.appendChild(cardCss);
  let cardStop = null;
  function card(o) {
    if (cardStop) { try { cardStop(); } catch (e) {} cardStop = null; }
    const old = document.getElementById('gfxCard'); if (old) old.remove();
    const ov = document.createElement('div'); ov.id = 'gfxCard';
    ov.innerHTML = `<div class="gc rb-${o.rid || ''}" style="--rc:${o.color}">
      <span class="gr">${o.badge}</span>
      <div class="gn">${o.name}</div>
      <canvas width="640" height="400"></canvas>
      <div class="gd">${o.desc || ''}</div>
      ${(o.notes || []).map(n => '<div class="ge">' + n + '</div>').join('')}
      <div class="gs${o.dup ? ' dup' : ''}">${o.status || ''}</div>
      ${o.equip ? '<button class="eq"></button>' : ''}
      <div class="gw">${o.again ? `<button class="go" ${o.again.ok ? '' : 'disabled style="opacity:.5"'}>${o.again.label}</button>` : ''}<button class="x">Close</button></div></div>`;
    document.body.appendChild(ov);
    const stopIt = () => { if (cardStop) { try { cardStop(); } catch (e) {} cardStop = null; } };
    const close = () => { stopIt(); ov.remove(); if (o.onClose) o.onClose(); };
    ov.querySelector('.x').onclick = close;
    if (o.again) ov.querySelector('.go').onclick = () => { if (!o.again.ok) return; stopIt(); ov.remove(); o.again.go(); };
    if (o.equip) { const eb = ov.querySelector('.eq'), sync = () => { const t = o.equip.label(); eb.textContent = t.text; eb.classList.toggle('on', !!t.on); }; sync(); eb.onclick = () => { o.equip.go(); sync(); }; }
    if (o.mount) cardStop = o.mount(ov.querySelector('canvas'));
    return ov;
  }

  // a character on its stage: spotlight, an entrance by rarity, then its move (signature emote for legendary+)
  function charStage(cv, char) {
    const rid = charRarity(char.id), R = rar(rid), em = showMove(char.id);
    const ctx = cv.getContext('2d'), cw = cv.width, ch = cv.height, t0 = performance.now(), len = (em && em.len) || 2.4;
    const enter = R.rank >= 3 ? 0.7 : 0.35;
    let raf = 0;
    const loop = now => {
      const t = (now - t0) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch);
      const bg = ctx.createRadialGradient(cw / 2, ch * 0.62, 0, cw / 2, ch * 0.62, ch * 0.8);
      bg.addColorStop(0, hexA(R.c, 0.32)); bg.addColorStop(1, 'rgba(8,8,20,0)'); ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
      if (R.rank >= 3) { ctx.save(); ctx.translate(cw / 2, ch * 0.6); ctx.rotate(t * 0.35); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillStyle = R.rank >= 4 ? 'hsla(' + ((i * 30 + t * 90) % 360) + ',100%,60%,0.12)' : hexA(R.c, 0.12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.1) * cw, Math.sin(a - 0.1) * cw); ctx.lineTo(Math.cos(a + 0.1) * cw, Math.sin(a + 0.1) * cw); ctx.closePath(); ctx.fill(); } ctx.restore(); }
      const floor = ch * 0.78;
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, floor, cw, ch - floor);
      ctx.fillStyle = hexA(R.c, 0.35); ctx.beginPath(); ctx.ellipse(cw / 2, floor + 2, cw * 0.14, 8, 0, 0, Math.PI * 2); ctx.fill();
      const w = 120, h = 150;
      let feet = floor, sq = 1;
      if (t < enter) { const u = t / enter; if (R.rank >= 3) feet = floor - (1 - u * u) * ch; else sq = 0.3 + 0.7 * (1 - Math.pow(1 - u, 3)); }
      const lt = t - enter;
      if (R.rank >= 3 && lt > 0 && lt < 0.5) {
        const u = lt / 0.5; ctx.strokeStyle = hexA(R.c2, 1 - u); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cw / 2, floor, cw * (0.08 + u * 0.35), 10 + u * 12, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(220,220,240,' + 0.5 * (1 - u) + ')'; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cw / 2 + sd * (w * 0.6 + u * w * (1 + i * 0.4)), floor - 5 - i * 4, 7 + u * 8, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.save(); ctx.translate(cw / 2, feet); ctx.scale(sq, sq); ctx.translate(-cw / 2, -feet);
      drawChar(ctx, char.id, cw / 2, feet, w, h, lt > 0.15 && em ? em.id : null, lt > 0.15 ? (lt - 0.15) % (len + 0.5) : 0);
      ctx.restore();
      if (R.rank >= 4) for (let i = 0; i < 10; i++) { const a = t * 1.2 + i * 0.63, rr = w * (1.1 + 0.15 * Math.sin(t * 3 + i)); ctx.fillStyle = 'hsl(' + ((i * 36 + t * 100) % 360) + ',100%,70%)'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); ctx.beginPath(); ctx.arc(cw / 2 + Math.cos(a) * rr, floor - h * 0.5 + Math.sin(a) * rr * 0.55, 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    if (R.rank >= 3) setTimeout(() => { tone(523, { dur: 0.15, vol: 0.06 }); tone(784, { dur: 0.3, vol: 0.06, delay: 0.1 }); }, enter * 1000);
    return () => cancelAnimationFrame(raf);
  }

  // a crate cosmetic, shown on a stand-in the way its type works (trail behind, aura around, buddy beside...)
  function lootStage(cv, loot, col) {
    const ctx = cv.getContext('2d'), Wd = cv.width, Hd = cv.height, T = 72, t0 = performance.now(), hist = [];
    let raf = 0;
    const loop = now => {
      const t = (now - t0) / 1000, type = loot.type;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, Wd, Hd);
      const bg = ctx.createRadialGradient(Wd / 2, Hd * 0.6, 0, Wd / 2, Hd * 0.6, Hd * 0.8); bg.addColorStop(0, hexA(col, 0.25)); bg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = bg; ctx.fillRect(0, 0, Wd, Hd);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, Hd * 0.78, Wd, Hd * 0.22);
      const moving = type === 'trail', px = Wd / 2 + (moving ? Math.sin(t * 1.3) * Wd * 0.3 : 0), feet = Hd * 0.78, P = { x: px, y: feet - T * 0.46, w: T * 0.72, h: T * 0.92 };
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const icon = (x, y, sz, a) => { ctx.globalAlpha = a; ctx.font = Math.round(sz) + 'px sans-serif'; ctx.fillText(loot.icon, x, y); ctx.globalAlpha = 1; };
      if (type === 'banner') { ctx.save(); ctx.shadowBlur = 30; ctx.shadowColor = col; icon(P.x, P.y - T * 0.3, T * 2.8, 0.85 + 0.15 * Math.sin(t * 2)); ctx.restore(); }
      if (type === 'trail') { const lq = hist[hist.length - 1]; if (!lq || Math.abs(lq[0] - P.x) > T * 0.45) { hist.push([P.x, P.y + T * 0.2, t]); if (hist.length > 7) hist.shift(); } hist.forEach((q, i) => { const age = t - q[2]; if (Math.abs(q[0] - P.x) < T * 0.4) return; const u = Math.max(0, 1 - age / 2.2); icon(q[0], q[1] - age * 14 - Math.sin(t * 6 + i) * 5, T * (0.55 + 0.35 * u), 0.2 + 0.8 * u); }); }
      if (type === 'aura') { for (let i = 0; i < 6; i++) { const a = t * 1.6 + i * Math.PI / 3; const ax = P.x + Math.cos(a) * T * 1.2, ay = P.y + Math.sin(a) * T * 0.55; ctx.fillStyle = hexA(col, 0.35); ctx.beginPath(); ctx.arc(ax, ay, T * 0.38, 0, Math.PI * 2); ctx.fill(); icon(ax, ay, T * 0.6, 1); } ctx.strokeStyle = hexA(col, 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, P.y, T * 1.1, T * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#5b6fe6'; ctx.beginPath(); ctx.roundRect(P.x - P.w / 2, P.y - P.h / 2, P.w, P.h, 10); ctx.fill();
      ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(P.x, P.y - P.h * 0.32, P.w * 0.3, 0, Math.PI * 2); ctx.fill();
      if (type === 'buddy') icon(P.x + T * 1.3 + Math.sin(t * 2) * 8, P.y - T * 0.6 + Math.sin(t * 3) * 10, T * 0.9, 1);
      if (type === 'title') { ctx.font = '900 ' + Math.round(T * 0.42) + 'px system-ui,sans-serif'; ctx.fillStyle = col; ctx.shadowBlur = 12; ctx.shadowColor = col; ctx.fillText(loot.icon + ' ' + loot.name, P.x, P.y - P.h * 0.9); ctx.shadowBlur = 0; }
      if (type === 'emote') { const ph = (t % 1.6) / 1.6; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; icon(P.x + Math.cos(a) * ph * T * 2.6, P.y + Math.sin(a) * ph * T * 1.7, T * 0.6, 1 - ph); } }
      if (type === 'aura' || type === 'banner') { for (let i = 0; i < 6; i++) { const ph = (t * 0.5 + i / 6) % 1; ctx.fillStyle = hexA(col, 1 - ph); ctx.beginPath(); ctx.arc(P.x + Math.sin(i * 7) * T, P.y + T * 0.5 - ph * T * 2, 3, 0, Math.PI * 2); ctx.fill(); } }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }

  // a new character from a capsule
  function charCard(char, opts) {
    opts = opts || {};
    const rid = charRarity(char.id), R = rar(rid), em = showMove(char.id), sig = R.rank >= 3 && em && em.sig ? em : null;
    const coins = window._mboxGetCoins ? window._mboxGetCoins() : 0, tier = opts.tier;
    return card({ rid, color: R.c, badge: R.name + ' CHARACTER', name: (char.icon || '') + ' ' + esc(char.name), desc: esc(char.desc || char.ability || ''),
      notes: sig ? [sig.icon + ' NEW EMOTE: ' + esc(sig.name) + ' (emote wheel, Z)'] : [],
      status: opts.isNew === false ? '↩ ALREADY IN YOUR ROSTER' : '✦ NEW CHARACTER · in your character list ✦', dup: opts.isNew === false,
      mount: cv => charStage(cv, char),
      again: tier ? { label: 'Open again (🪙 ' + tier.cost + ')', ok: coins >= tier.cost, go: () => window.openCharBox && window.openCharBox(tier.id) } : null });
  }
  // a cosmetic from a mystery crate
  function lootCard(tier, loot, isNew) {
    const R = rar(loot.rarity), coins = window._mboxGetCoins ? window._mboxGetCoins() : 0;
    const isOn = () => !!(window.mboxIsActive && window.mboxIsActive(loot.id));
    return card({ rid: loot.rarity, color: R.c, badge: R.name + ' ' + String(loot.type || 'cosmetic').toUpperCase(), name: loot.icon + ' ' + esc(loot.name), desc: esc(loot.desc || ''),
      status: isNew ? '✦ NEW COSMETIC ✦' : '↩ ALREADY COLLECTED', dup: !isNew,
      mount: cv => lootStage(cv, loot, R.c),
      equip: window.mboxToggle ? { label: () => isOn() ? { text: '✓ Equipped (tap to take off)', on: true } : { text: 'Equip', on: false }, go: () => window.mboxToggle(loot.id) } : null,
      again: { label: 'Open again (🪙 ' + tier.cost + ')', ok: coins >= tier.cost, go: () => window.openMysteryBox && window.openMysteryBox(tier.id) } });
  }
  const showcase = (char, opts) => charCard(char, opts);
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch])); }

  window.GachaFX = { open, card, charCard, lootCard, charStage, showcase, drawChar, showMove, rarity: rar, RAR };
})();
