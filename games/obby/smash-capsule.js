/* Obby Builder: the SMASH CAPSULE.
 *
 * The fighters that used to be free (Kodiak, Valka, Boiler, Sleight, Fizz, Maul, Masque, M-Man, L-Brother, K-Princess,
 * Gale) now come from here, along with the Protagonist, the newer fighters (Polar, Bramble, Eclipse) and 10 cosmetics of its own. index.html took them out of every roster once and gave
 * everyone 8 free opens (SMASH_CAPSULE_IDS, 'obby_smashcap_free').
 *
 * An open: a new fighter (while any are missing) or a cosmetic, by rarity. Nothing repeats until you have it all;
 * after that a repeat turns into coins.
 * The reveal is its own animation: the capsule shakes, cracks and bursts, then the prize is shown live (the fighter
 * idling, the cosmetic playing on a stand-in).
 *
 * The cosmetics are drawn by hand every frame around you (window.drifterDrawHook), not particle sprays:
 *   🐉 Dragon Wake (trail)  ⛈️ Storm Crown (aura)  🌌 Galaxy Halo (aura)  🦋 Butterfly Swarm (aura)  🟣 Shadow Flame (aura)
 *   🔥 Phoenix Landing (land)  🌸 Sakura Steps (walk)  💠 Neon Afterimages (dash)  💎 Crystal Shatter (death)
 *   🏆 Champion's Spotlight (win)
 * They live in the Wardrobe with the others (on / off there).
 */
(function () {
  'use strict';
  const IDS = window.SMASH_CAPSULE_IDS || [];
  const COST = 300, DUP_COINS = 120;
  const FIGHTERS = {
    cb_kodiak: { name: 'Kodiak', icon: '🐻', c: '#c98a4b', desc: 'A bear of a grappler: grabs, hugs and slams.' },
    cb_valka: { name: 'Valka', icon: '🔱', c: '#7cc7ff', desc: 'A spear fighter whose hits land hardest at the tip.' },
    cb_boiler: { name: 'Boiler', icon: '♨️', c: '#ff8a4c', desc: 'A steam-powered brawler who builds pressure.' },
    cb_sleight: { name: 'Sleight', icon: '🎩', c: '#c59bff', desc: 'A magician of cards, canes and tricks.' },
    cb_fizz: { name: 'Fizz', icon: '🫧', c: '#7ff0ff', desc: 'Bubbles: traps, floats and pops.' },
    cb_maul: { name: 'Maul', icon: '🔨', c: '#d9a35b', desc: 'A huge hammer and huge hits.' },
    cb_masque: { name: 'Masque', icon: '🎭', c: '#c59bff', desc: 'Swaps masks for different fighters.' },
    cb_mario_ref: { name: 'M-Man', icon: '🔧', c: '#ff4a3a', desc: 'A plumber-ish hero with power-up forms.' },
    cb_luigi_ref: { name: 'L-Brother', icon: '🪠', c: '#3cc457', desc: 'Scared of everything, and that is his strength.' },
    cb_peach_ref: { name: 'K-Princess', icon: '🪁', c: '#ff8ad8', desc: 'A princess with ribbons, floats and royal power.' },
    cb_gale: { name: 'Gale', icon: '🪁', c: '#5ee6c8', desc: 'A wind runner and her long-range kite.' },
    cb_polar: { name: 'Polar', icon: '🧲', c: '#4da3ff', desc: 'A magnet kid: hits stick charges on foes, then she cashes them in.' },
    cb_bramble: { name: 'Bramble', icon: '🌱', c: '#9be86a', desc: 'A gardener: plants seeds that bloom into snapping traps.' },
    cb_eclipse: { name: 'Eclipse', icon: '🌘', c: '#ff7ad9', desc: 'Two souls, Sun and Moon: brand foes with one, detonate with the other, then ECLIPSE and CORONA.' },
    cb_protagonist: { name: 'The Protagonist', icon: '🗡️', c: '#8ea2ff', desc: 'A young hero with a sword and the Aegis: three forms, a skill tree, Hype and CLIMAX.' },
  };
  const RAR = { rare: { name: 'RARE', c: '#5ec8ff', w: 55 }, epic: { name: 'EPIC', c: '#c47bff', w: 32 }, legendary: { name: 'LEGENDARY', c: '#ffcf3a', w: 13 } };
  const COSM = [
    { id: 'sc_dragon', name: 'Dragon Wake', icon: '🐉', rar: 'legendary', category: 'trail', desc: 'A dragon of golden light follows your path, scales shimmering; it coils round you when you stand still.' },
    { id: 'sc_storm', name: 'Storm Crown', icon: '⛈️', rar: 'epic', category: 'aura', desc: 'A little storm cloud rides above your head, raining, and now and then lightning cracks down beside you.' },
    { id: 'sc_galaxy', name: 'Galaxy Halo', icon: '🌌', rar: 'legendary', category: 'aura', desc: 'A spiral galaxy turns slowly behind you, its arms full of stars.' },
    { id: 'sc_butterfly', name: 'Butterfly Swarm', icon: '🦋', rar: 'rare', category: 'aura', desc: 'Five glowing butterflies flutter round you, wings beating.' },
    { id: 'sc_shadow', name: 'Shadow Flame', icon: '🟣', rar: 'epic', category: 'aura', desc: 'Violet-black flames lick up around you and dark embers drift off.' },
    { id: 'sc_phoenix', name: 'Phoenix Landing', icon: '🔥', rar: 'epic', category: 'land', desc: 'Land and a pair of burning phoenix wings unfold from you, shedding embers.' },
    { id: 'sc_sakura', name: 'Sakura Steps', icon: '🌸', rar: 'rare', category: 'trail', desc: 'Cherry petals swirl up from your steps and drift down, turning as they fall.' },
    { id: 'sc_neon', name: 'Neon Afterimages', icon: '💠', rar: 'rare', category: 'trail', desc: 'Dash and you leave a string of neon afterimages, pink and cyan.' },
    { id: 'sc_crystal', name: 'Crystal Shatter', icon: '💎', rar: 'epic', category: 'death', desc: 'Fall and you burst into tumbling crystal shards that catch the light.' },
    { id: 'sc_spotlight', name: "Champion's Spotlight", icon: '🏆', rar: 'legendary', category: 'win', desc: 'Win and spotlights sweep the sky, confetti ribbons fall and a golden CHAMPION banner shines.' },
  ];
  // into the Wardrobe with the others (shown only once owned: they're never bought)
  const W = window._WARDROBE_COSMETICS;
  if (W) for (const c of COSM) if (!W.find(x => x.id === c.id)) W.push({ id: c.id, name: c.name, icon: c.icon, cost: 0, category: c.category, _cap: true, desc: '🥊 Smash Capsule · ' + RAR[c.rar].name + ' · ' + c.desc });
  setTimeout(() => { if (window._cosmRender) window._cosmRender(); }, 0);

  // ------------------------------------------------------------------ owning things
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const ownedChars = () => { try { return JSON.parse(ls('obby_cbox_owned', '[]')); } catch (e) { return []; } };
  const hasChar = id => ownedChars().indexOf(id) >= 0;
  const hasCosm = id => window._cosmHas ? window._cosmHas(id) : false;
  const on = id => window._cosmActive ? window._cosmActive(id) : false;
  const freeOpens = () => Math.max(0, parseInt(ls('obby_smashcap_free', '0'), 10) || 0);
  function setFree(n) { try { localStorage.setItem('obby_smashcap_free', String(Math.max(0, n))); } catch (e) {} }
  function grantChar(id) {
    try { const a = ownedChars(); if (a.indexOf(id) < 0) { a.push(id); localStorage.setItem('obby_cbox_owned', JSON.stringify(a)); } } catch (e) {}
    if (window.cboxOwnedChars) window.cboxOwnedChars.add(id);
    if (window.injectCboxCharButtons) window.injectCboxCharButtons();
  }

  // one open: a missing fighter (40% while any are missing), else a cosmetic by rarity; repeats become coins
  function roll() {
    const missF = IDS.filter(id => FIGHTERS[id] && !hasChar(id)), missC = COSM.filter(c => !hasCosm(c.id));
    if (missF.length && (Math.random() < 0.4 || !missC.length)) { const id = missF[Math.floor(Math.random() * missF.length)]; return { kind: 'char', id }; }
    const r = Math.random() * 100, rar = r < RAR.legendary.w ? 'legendary' : r < RAR.legendary.w + RAR.epic.w ? 'epic' : 'rare';
    const pool = COSM.filter(c => c.rar === rar);
    const c = pool[Math.floor(Math.random() * pool.length)];
    if (!hasCosm(c.id)) return { kind: 'cosm', id: c.id };
    // already have that one: another of the same rarity you're missing, else any you're missing; a repeat only once you have them all
    const sameR = missC.filter(x => x.rar === rar), alt = sameR.length ? sameR : missC;
    if (alt.length) return { kind: 'cosm', id: alt[Math.floor(Math.random() * alt.length)].id };
    if (missF.length) return { kind: 'char', id: missF[Math.floor(Math.random() * missF.length)] };
    return { kind: 'dup', id: c.id };
  }
  function open(free) {
    let f = freeOpens();
    const coins = window._mboxGetCoins ? window._mboxGetCoins() : 0;
    if (!free && !f && coins < COST) { if (window._mboxSetMsg) window._mboxSetMsg('❌ The Smash Capsule costs 🪙 ' + COST); return; }
    if (!free) { if (f > 0) setFree(--f); else if (window._mboxSpendCoins) window._mboxSpendCoins(COST); }
    const r = roll();
    if (r.kind === 'char') grantChar(r.id);
    else if (r.kind === 'cosm' && window._cosmGrant) window._cosmGrant(r.id);
    else if (r.kind === 'dup' && window._mboxSpendCoins) window._mboxSpendCoins(-DUP_COINS);
    try { const o = JSON.parse(ls('obby_cbox_opened', '{}')); o.cb_smash = (o.cb_smash || 0) + 1; localStorage.setItem('obby_cbox_opened', JSON.stringify(o)); } catch (e) {}
    if (window.renderCboxPanel) window.renderCboxPanel();
    reveal(r);
  }
  window.__smashCap = { open, free: freeOpens };

  // ------------------------------------------------------------------ the reveal
  function css() {
    if (document.getElementById('scapCss')) return;
    const st = document.createElement('style'); st.id = 'scapCss';
    st.textContent = `
#scapOv { position:fixed; inset:0; z-index:10000; display:flex; align-items:center; justify-content:center; background:radial-gradient(circle at 50% 45%, rgba(40,10,40,0.92), rgba(3,3,10,0.96)); }
#scapOv .scap-cap { font-size:92px; filter:drop-shadow(0 0 24px #ff5d7a); animation:scapShake .9s ease-in both; }
@keyframes scapShake { 0%{transform:scale(.6) rotate(0)} 20%{transform:scale(1) rotate(-8deg)} 35%{transform:rotate(9deg)} 50%{transform:rotate(-11deg) scale(1.05)} 65%{transform:rotate(12deg) scale(1.1)} 80%{transform:rotate(-14deg) scale(1.18)} 100%{transform:rotate(0) scale(1.35); filter:drop-shadow(0 0 60px #fff) brightness(3)} }
#scapOv .scap-burst { position:absolute; width:20px; height:20px; border-radius:50%; background:#fff; animation:scapBurst .7s ease-out forwards; }
@keyframes scapBurst { from{ transform:scale(0); opacity:1 } to{ transform:scale(60); opacity:0 } }
#scapOv .scap-card { width:min(340px,88vw); border-radius:18px; padding:16px; text-align:center; color:#fff; background:linear-gradient(170deg, rgba(30,22,48,0.97), rgba(12,10,24,0.98)); border:2px solid var(--rc); box-shadow:0 0 40px var(--rc), inset 0 0 30px rgba(255,255,255,0.04); animation:scapIn .5s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes scapIn { from{ transform:scale(.4) translateY(40px); opacity:0 } to{ transform:none; opacity:1 } }
#scapOv .scap-rar { display:inline-block; font-weight:900; font-size:11px; letter-spacing:.2em; padding:3px 10px; border-radius:20px; color:#120d1a; background:var(--rc); }
#scapOv .scap-name { font-size:24px; font-weight:900; margin:8px 0 2px; text-shadow:0 0 14px var(--rc); }
#scapOv .scap-desc { font-size:12px; opacity:.85; line-height:1.4; margin:6px 0 10px; }
#scapOv canvas { width:100%; aspect-ratio:16/10; border-radius:12px; background:radial-gradient(circle at 50% 60%, #22264a, #0b0c18); display:block; }
#scapOv .scap-new { margin-top:10px; font-weight:900; letter-spacing:.12em; color:var(--rc); }
#scapOv .scap-row { display:flex; gap:8px; margin-top:12px; }
#scapOv button { flex:1; border-radius:10px; padding:10px; font-weight:900; font-size:13px; cursor:pointer; border:1px solid var(--rc); background:rgba(255,255,255,0.06); color:#fff; }
#scapOv .scap-card { max-height:94vh; overflow-y:auto; }
@media (max-height:500px) { #scapOv .scap-card { width:min(560px,92vw); padding:10px; } #scapOv canvas { width:auto; height:34vh; aspect-ratio:16/10; margin:0 auto; } #scapOv .scap-name { font-size:18px; margin:4px 0 0; } #scapOv .scap-desc { margin:4px 0; } }
#scapOv button.go { background:linear-gradient(135deg,#ff5d7a,#ff9a3c); border:none; color:#1a0d14; }`;
    document.head.appendChild(st);
  }
  let previewRaf = 0;
  function reveal(r) {
    css(); cancelAnimationFrame(previewRaf);
    let ov = document.getElementById('scapOv'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'scapOv'; document.body.appendChild(ov);
    const isChar = r.kind === 'char', F = isChar ? FIGHTERS[r.id] : null, C = isChar ? null : COSM.find(c => c.id === r.id);
    // the capsule opens by the rarity of the prize (gacha-fx.js); a fighter's rarity comes from how big its kit is
    const rid = isChar ? (window.charRarity ? window.charRarity(r.id) : 'epic') : C.rar;   // (a repeat opens as what it rolled)
    const GR = window.GachaFX ? window.GachaFX.rarity(rid) : null;
    const rc = GR ? GR.c : isChar ? '#ff5d7a' : RAR[C.rar].c;
    const mv = isChar && window.GachaFX ? window.GachaFX.showMove(r.id) : null, sig = mv && mv.sig && GR && GR.rank >= 3 ? mv : null;
    ov.style.display = 'none';
    const card = () => {
      ov.style.display = '';
      const f = freeOpens(), coins = window._mboxGetCoins ? window._mboxGetCoins() : 0, again = f > 0 || coins >= COST;
      ov.innerHTML = `<div class="scap-card" style="--rc:${rc}">
        <span class="scap-rar">${isChar ? (GR ? GR.name + ' ' : '') + 'FIGHTER' : RAR[C.rar].name}</span>
        <div class="scap-name">${isChar ? F.icon + ' ' + F.name : C.icon + ' ' + C.name}</div>
        <canvas width="640" height="400"></canvas>
        <div class="scap-desc">${isChar ? F.desc : C.desc}</div>
        ${sig ? '<div class="scap-new" style="color:#ffe7a0">' + sig.icon + ' NEW EMOTE: ' + sig.name + ' (emote wheel, Z)</div>' : ''}
        <div class="scap-new">${r.kind === 'dup' ? '↩ ALREADY YOURS · +' + DUP_COINS + ' 🪙' : isChar ? '✦ NEW FIGHTER · in your character list ✦' : '✦ NEW COSMETIC · on now (Wardrobe) ✦'}</div>
        <div class="scap-row"><button class="go" ${again ? '' : 'disabled style="opacity:.5"'}>${f > 0 ? 'Open again (🎁 ' + f + ' free)' : 'Open again (🪙 ' + COST + ')'}</button><button class="x">Close</button></div></div>`;
      // a fighter gets the same stage as every capsule character (gacha-fx.js); a cosmetic plays on a stand-in
      let stopStage = null;
      const stop = () => { cancelAnimationFrame(previewRaf); if (stopStage) stopStage(); };
      ov.querySelector('.x').onclick = () => { stop(); ov.remove(); };
      ov.querySelector('.go').onclick = () => { if (again) { stop(); open(false); } };
      if (isChar && window.GachaFX && window.GachaFX.charStage) stopStage = window.GachaFX.charStage(ov.querySelector('canvas'), { id: r.id });
      else preview(ov.querySelector('canvas'), r, mv);
    };
    if (window.GachaFX) window.GachaFX.open({ rarity: rid, kind: 'capsule', icon: '🥊' }, card); else card();
  }
  // the prize, live: the fighter idling, or the cosmetic playing round a stand-in
  function preview(cv, r, mv) {
    const ctx = cv.getContext('2d'), Wd = cv.width, Hd = cv.height, T = 60;
    const st = fresh(), t0 = performance.now();
    let last = t0, ev = 0;
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, Wd, Hd);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, Hd * 0.78, Wd, Hd * 0.22);
      if (r.kind === 'char') {
        const w = 120, h = 150, x = Wd / 2 - w / 2, y = Hd * 0.78 - h;
        // the fighter performs in the card: its signature emote (legendary+), else a move by rarity
        if (mv && window.GachaFX) { const L = (mv.len || 2.4) + 0.6; window.GachaFX.drawChar(ctx, r.id, Wd / 2, Hd * 0.78, w, h, t % L < L - 0.6 ? mv.id : null, t % L); }
        else { ctx.save(); try { if (window.cboxCharDraw) window.cboxCharDraw(r.id, ctx, x, y, w, h, t); } catch (e) {} ctx.restore(); }
      } else {
        const C = COSM.find(c => c.id === r.id);
        // a stand-in pacing left and right (moving cosmetics need movement)
        const moving = C.category === 'trail', px = Wd / 2 + (moving ? Math.sin(t * 1.3) * Wd * 0.3 : 0), feet = Hd * 0.78, P = { x: px, y: feet - T * 0.46, w: T * 0.72, h: T * 0.92, f: moving && Math.cos(t * 1.3) < 0 ? -1 : 1, vx: moving ? Math.cos(t * 1.3) * 6 : 0, onGround: true };
        if (t - ev > 1.6 && (C.category === 'land' || C.category === 'death' || C.category === 'win')) { ev = t; trigger(st, C.category, P, T, t); }
        if (C.id === 'sc_neon' && Math.sin(t * 2.6) > 0.6) st.neonDash = 0.12;
        drawCosm(ctx, C.id, st, P, T, t, dt, true);
        if (!(C.category === 'death' && t - ev < 1.2)) { ctx.fillStyle = '#5b6fe6'; ctx.beginPath(); ctx.roundRect(P.x - P.w / 2, P.y - P.h / 2, P.w, P.h, 10); ctx.fill(); ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(P.x, P.y - P.h * 0.32, P.w * 0.3, 0, Math.PI * 2); ctx.fill(); }
        drawCosm(ctx, C.id, st, P, T, t, dt, false);
      }
      previewRaf = requestAnimationFrame(loop);
    };
    previewRaf = requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ the cosmetics (screen space: X, Y = his centre, T = a tile)
  function fresh() { return { hist: [], fx: [], neonDash: 0, stepT: 0, boltT: 2 }; }
  const R = Math.random;
  function trigger(st, kind, P, T, t) {
    if (kind === 'land') st.fx.push({ k: 'phoenix', x: P.x, y: P.y + P.h / 2, t0: t, life: 0.9 });
    if (kind === 'death') { const sh = []; for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, sp = (3 + R() * 6) * T; sh.push({ x: P.x, y: P.y, vx: Math.cos(a) * sp * 0.6, vy: Math.sin(a) * sp * 0.6 - T * 3, r: (0.12 + R() * 0.2) * T, rot: R() * 6, vr: (R() - 0.5) * 12, hue: 180 + R() * 120 }); } st.fx.push({ k: 'crystal', t0: t, life: 1.3, sh }); }
    if (kind === 'win') { const cf = []; for (let i = 0; i < 46; i++) cf.push({ x: P.x + (R() - 0.5) * T * 10, y: P.y - T * (3 + R() * 4), vy: T * (1.5 + R() * 2), w: R() * 6, hue: R() * 360, ph: R() * 6 }); st.fx.push({ k: 'champ', x: P.x, y: P.y, t0: t, life: 2.6, cf }); }
  }
  // behind = drawn before the body (halos, flames, wings), else on top (crowns, butterflies, shards)
  function drawCosm(ctx, id, st, P, T, t, dt, behind) {
    ctx.save();
    if (id === 'sc_dragon') {
      if (behind) {
        const H = st.hist; H.push([P.x - P.f * T * 0.3, P.y - T * 0.1]); if (H.length > 46) H.shift();
        const spread = H.length > 2 ? Math.hypot(H[H.length - 1][0] - H[0][0], H[H.length - 1][1] - H[0][1]) : 0;
        const pts = spread > T * 1.2 ? H.map((q, i) => [q[0], q[1] + Math.sin(t * 7 + i * 0.45) * T * 0.18 * (i / H.length)]).reverse()
          : Array.from({ length: 30 }, (_, i) => { const a = t * 2.2 + i * 0.22; return [P.x + Math.cos(a) * T * (0.9 - i * 0.012), P.y + Math.sin(a) * T * 0.42 - T * 0.1]; });
        for (let i = pts.length - 1; i > 0; i--) {   // the body: thick at the head, scales glinting
          const u = 1 - i / pts.length, w = T * (0.06 + 0.2 * Math.pow(u, 0.6));
          ctx.strokeStyle = `hsla(${38 - i * 0.6},100%,${55 + 10 * Math.sin(t * 8 - i * 0.6)}%,${0.25 + 0.75 * u})`; ctx.lineWidth = w; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i - 1][0], pts[i - 1][1]); ctx.stroke();
          if (i % 3 === 0) { ctx.fillStyle = `rgba(255,240,190,${0.5 * u})`; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1] - w * 0.2, w * 0.25, 0, Math.PI * 2); ctx.fill(); }
        }
        const h = pts[0], h2 = pts[3] || pts[1], a = Math.atan2(h[1] - h2[1], h[0] - h2[0]);   // the head
        ctx.translate(h[0], h[1]); ctx.rotate(a);
        ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.moveTo(T * 0.32, 0); ctx.lineTo(-T * 0.12, -T * 0.18); ctx.lineTo(-T * 0.22, 0); ctx.lineTo(-T * 0.12, T * 0.18); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff3b2f'; ctx.beginPath(); ctx.arc(T * 0.06, -T * 0.06, T * 0.04, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(T * 0.2, s * T * 0.05); ctx.quadraticCurveTo(T * 0.4, s * T * (0.2 + 0.08 * Math.sin(t * 6)), T * 0.6, s * T * 0.12); ctx.stroke(); }
      }
    } else if (id === 'sc_storm') {
      if (!behind) {
        const cx = P.x, cy = P.y - P.h * 0.5 - T * 0.75 + Math.sin(t * 2) * 3;
        ctx.fillStyle = 'rgba(120,200,255,0.55)';   // rain
        for (let i = 0; i < 10; i++) { const x = cx + ((i * 37) % 80 - 40) / 80 * T * 1.1, y = cy + T * 0.2 + ((t * 300 + i * 53) % (T * 1.2)); ctx.fillRect(x, y, 1.5, 6); }
        for (const [dx, dy, r, c] of [[-0.32, 0.05, 0.28, '#4c556b'], [0.3, 0.06, 0.26, '#4c556b'], [0, -0.08, 0.34, '#5d6782'], [-0.12, 0.08, 0.26, '#6b7590'], [0.14, 0.1, 0.24, '#6b7590']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx + dx * T, cy + dy * T, r * T, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(cx - T * 0.08, cy - T * 0.2, T * 0.16, 0, Math.PI * 2); ctx.fill();
        st.boltT -= dt;
        if (st.boltT < 0) { st.boltT = 1.4 + R() * 1.4; st.bolt = { t: 0, dx: (R() < 0.5 ? -1 : 1) * T * (0.55 + R() * 0.4), seed: R() * 99 }; }
        if (st.bolt && st.bolt.t < 0.22) {
          const b = st.bolt; b.t += dt; const x0 = cx + b.dx * 0.2, y0 = cy + T * 0.2, x1 = P.x + b.dx, y1 = P.y + P.h / 2, a = 1 - b.t / 0.22;
          for (const [w, col] of [[5, `rgba(160,210,255,${a})`], [2, `rgba(255,255,255,${a})`]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i < 6; i++) { const u = i / 6; ctx.lineTo(x0 + (x1 - x0) * u + Math.sin(b.seed + i * 7) * T * 0.18, y0 + (y1 - y0) * u); } ctx.lineTo(x1, y1); ctx.stroke(); }
          ctx.fillStyle = `rgba(200,230,255,${0.4 * a})`; ctx.beginPath(); ctx.ellipse(x1, y1, T * 0.5 * (1 + b.t * 3), T * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (id === 'sc_galaxy') {
      if (behind) {
        const cx = P.x, cy = P.y - T * 0.15; ctx.translate(cx, cy); ctx.scale(1, 0.42);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, T * 1.6); g.addColorStop(0, 'rgba(255,230,255,0.55)'); g.addColorStop(0.3, 'rgba(150,90,255,0.25)'); g.addColorStop(1, 'rgba(30,10,80,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, T * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 26; i++) {
          const u = i / 26, a = t * 0.6 + arm * Math.PI * 2 / 3 + u * 4.2, r = T * (0.2 + u * 1.45), s = 1.2 + (1 - u) * 2.2;
          ctx.fillStyle = `hsla(${250 + u * 80 + arm * 20},100%,${70 + 20 * Math.sin(t * 3 + i)}%,${0.85 - u * 0.5})`;
          ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (id === 'sc_butterfly') {
      if (!behind) for (let i = 0; i < 5; i++) {
        const a = t * (0.9 + i * 0.13) + i * 1.3, x = P.x + Math.cos(a) * T * (0.8 + 0.2 * Math.sin(t + i)), y = P.y - T * 0.2 + Math.sin(a * 1.7) * T * 0.55, flap = Math.abs(Math.sin(t * 14 + i * 2));
        const hue = [300, 190, 50, 140, 260][i];
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(a) * 0.4);
        ctx.shadowBlur = 10; ctx.shadowColor = `hsl(${hue},100%,70%)`;
        for (const s of [-1, 1]) { ctx.fillStyle = `hsla(${hue},100%,70%,0.9)`; ctx.beginPath(); ctx.ellipse(s * T * 0.09 * flap, -T * 0.04, T * 0.1 * flap + 1, T * 0.08, s * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = `hsla(${hue + 30},100%,80%,0.8)`; ctx.beginPath(); ctx.ellipse(s * T * 0.06 * flap, T * 0.06, T * 0.06 * flap + 1, T * 0.05, -s * 0.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.shadowBlur = 0; ctx.fillStyle = '#2a1a3a'; ctx.fillRect(-1, -T * 0.08, 2, T * 0.16); ctx.restore();
      }
    } else if (id === 'sc_shadow') {
      if (behind) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) {
          const u = i / 6, x = P.x + (u - 0.5) * P.w * 1.3, base = P.y + P.h / 2, hgt = T * (0.7 + 0.45 * Math.sin(t * 7 + i * 1.9) + (i % 3 === 1 ? 0.3 : 0)), sway = Math.sin(t * 5 + i) * T * 0.12;
          const g = ctx.createLinearGradient(0, base, 0, base - hgt); g.addColorStop(0, 'rgba(150,40,255,0.75)'); g.addColorStop(0.6, 'rgba(90,0,170,0.4)'); g.addColorStop(1, 'rgba(20,0,40,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - T * 0.16, base); ctx.quadraticCurveTo(x - T * 0.2 + sway, base - hgt * 0.5, x + sway * 2, base - hgt); ctx.quadraticCurveTo(x + T * 0.2 + sway, base - hgt * 0.5, x + T * 0.16, base); ctx.closePath(); ctx.fill();
        }
        for (let i = 0; i < 5; i++) { const ph = (t * 0.7 + i / 5) % 1, x = P.x + Math.sin(i * 9 + t) * P.w * 0.6, y = P.y + P.h / 2 - ph * T * 1.8; ctx.fillStyle = `rgba(200,120,255,${(1 - ph) * 0.8})`; ctx.fillRect(x, y, 2.5, 2.5); }
      }
    } else if (id === 'sc_sakura') {
      if (behind) {
        st.stepT -= dt;
        if (P.onGround && Math.abs(P.vx) > 1 && st.stepT < 0) { st.stepT = 0.07; st.fx.push({ k: 'petal', x: P.x - P.f * P.w * 0.3, y: P.y + P.h / 2, vx: (R() - 0.5) * T * 0.8 - P.f * T * 0.4, vy: -T * (1 + R() * 1.2), t0: t, life: 1.6, rot: R() * 6 }); }
      }
    } else if (id === 'sc_neon') {
      if (behind) {
        if (st.neonDash > 0) { st.neonDash -= dt; if (!st.lastGhost || t - st.lastGhost > 0.035) { st.lastGhost = t; st.fx.push({ k: 'ghost', x: P.x, y: P.y, w: P.w, h: P.h, t0: t, life: 0.4, c: (st.gn = (st.gn || 0) + 1) % 2 ? '#ff4fd8' : '#4ff0ff' }); } }
      }
    }
    // the timed ones (landings, deaths, wins, petals, afterimages)
    for (let i = st.fx.length - 1; i >= 0; i--) {
      const f = st.fx[i], u = (t - f.t0) / f.life;
      if (u >= 1 || u < 0) { if (u >= 1 && behind) st.fx.splice(i, 1); continue; }
      const a = 1 - u;
      if (f.k === 'phoenix' && behind) {   // two burning wings unfolding up from where he landed
        const open = Math.min(1, u * 3), x = f.x, y = f.y - T * 0.5;
        for (const s of [-1, 1]) {
          const g = ctx.createLinearGradient(x, y, x + s * T * 1.8, y - T * 1.4); g.addColorStop(0, `rgba(255,240,150,${a})`); g.addColorStop(0.5, `rgba(255,120,30,${a * 0.9})`); g.addColorStop(1, `rgba(200,20,0,0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + s * T * 0.6 * open, y - T * 1.6 * open, x + s * T * 1.9 * open, y - T * 1.5 * open, x + s * T * 2.1 * open, y - T * 0.6 * open);
          for (let k = 3; k >= 0; k--) ctx.lineTo(x + s * T * (0.5 + k * 0.45) * open, y + T * (0.1 + 0.25 * (k % 2)) * open);
          ctx.closePath(); ctx.fill();
        }
        for (let k = 0; k < 8; k++) { const ph = (u * 1.5 + k / 8) % 1; ctx.fillStyle = `rgba(255,${150 + k * 10},60,${a * (1 - ph)})`; ctx.beginPath(); ctx.arc(x + Math.sin(k * 7) * T * 1.4 * open, y - ph * T * 1.6, 2.2, 0, Math.PI * 2); ctx.fill(); }
      } else if (f.k === 'crystal' && !behind) {   // shards: tumbling, with a glint
        const tt = u * f.life;
        for (const s of f.sh) {
          const x = s.x + s.vx * tt, y = s.y + s.vy * tt + 0.5 * 14 * T * tt * tt, rot = s.rot + s.vr * tt;
          ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
          const g = ctx.createLinearGradient(-s.r, -s.r, s.r, s.r); g.addColorStop(0, `hsl(${s.hue},100%,85%)`); g.addColorStop(1, `hsl(${s.hue + 40},90%,55%)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -s.r * 1.4); ctx.lineTo(s.r * 0.7, 0); ctx.lineTo(0, s.r * 1.4); ctx.lineTo(-s.r * 0.7, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-1, -s.r, 2, s.r * 0.8); ctx.restore();
        }
      } else if (f.k === 'champ' && !behind) {   // spotlights, ribbons of confetti, the banner
        const tt = u * f.life;
        ctx.globalCompositeOperation = 'lighter';
        for (const s of [-1, 1]) { const ang = -Math.PI / 2 + s * (0.5 + 0.35 * Math.sin(tt * 2.2 + s)), bx = f.x + s * T * 4, by = f.y + T * 2; const g = ctx.createLinearGradient(bx, by, bx + Math.cos(ang) * T * 9, by + Math.sin(ang) * T * 9); g.addColorStop(0, `rgba(255,240,180,${0.5 * a})`); g.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(ang - 0.12) * T * 9, by + Math.sin(ang - 0.12) * T * 9); ctx.lineTo(bx + Math.cos(ang + 0.12) * T * 9, by + Math.sin(ang + 0.12) * T * 9); ctx.closePath(); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
        for (const c of f.cf) { const y = c.y + c.vy * tt, x = c.x + Math.sin(tt * 3 + c.ph) * T * 0.3, wv = Math.cos(tt * 9 + c.ph); ctx.fillStyle = `hsla(${c.hue},100%,60%,${a})`; ctx.fillRect(x, y, 4 + c.w, 9 * Math.abs(wv) + 1); }
        const s2 = Math.min(1, tt * 4), by2 = f.y - P.h - T * 1.1;
        ctx.save(); ctx.translate(f.x, by2); ctx.scale(s2, s2); ctx.globalAlpha = a;
        const g2 = ctx.createLinearGradient(-T * 1.8, 0, T * 1.8, 0); g2.addColorStop(0, '#b8860b'); g2.addColorStop((tt * 0.6) % 1, '#fff7c2'); g2.addColorStop(1, '#ffcf3a');
        ctx.fillStyle = 'rgba(40,20,0,0.65)'; ctx.beginPath(); ctx.roundRect(-T * 1.9, -T * 0.38, T * 3.8, T * 0.76, 10); ctx.fill();
        ctx.font = `900 ${Math.round(T * 0.48)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = g2; ctx.fillText('🏆 CHAMPION', 0, 2); ctx.restore();
      } else if (f.k === 'petal' && !behind) {   // a falling, turning cherry petal
        const tt = u * f.life, x = f.x + f.vx * tt + Math.sin(tt * 4 + f.rot) * T * 0.25, y = f.y + f.vy * tt + 0.5 * 2.4 * T * tt * tt, rot = f.rot + tt * 4;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.abs(Math.cos(tt * 5)) * 0.7 + 0.3); ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.fillStyle = '#ffb7d5'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(5, -2, 0, 6); ctx.quadraticCurveTo(-5, -2, 0, -5); ctx.fill();
        ctx.fillStyle = '#ff7fb0'; ctx.fillRect(-0.6, -3, 1.2, 5); ctx.restore();
      } else if (f.k === 'ghost' && behind) {   // a neon afterimage
        ctx.strokeStyle = f.c; ctx.lineWidth = 2.5; ctx.globalAlpha = a; ctx.shadowBlur = 12; ctx.shadowColor = f.c;
        ctx.beginPath(); ctx.roundRect(f.x - f.w / 2, f.y - f.h / 2, f.w, f.h, 8); ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------ in the game: around you, every frame
  const LIVE = fresh(); let wasGround = true, airT = 0, wasDash = false;
  (window._rafHubTickers = window._rafHubTickers || []).push(dt => {
    const p = window._gamePlayer; if (!p || window._fighterPass) return;
    LIVE.dt = dt;
    if (!p.onGround) airT += dt;
    if (p.onGround && !wasGround && airT > 0.15) LIVE.landing = true;
    if (p.onGround) airT = 0;
    wasGround = !!p.onGround;
    if (p.isDashing && !wasDash) LIVE.dashing = 0.18;
    wasDash = !!p.isDashing;
  });
  const _prevDeath = window.cosmeticOnDeath, _prevWin = window.cosmeticOnWin;
  window.cosmeticOnDeath = function (px, py) { if (_prevDeath) _prevDeath.apply(this, arguments); LIVE.death = true; };
  window.cosmeticOnWin = function (px, py) { if (_prevWin) _prevWin.apply(this, arguments); LIVE.win = true; };
  const _prevHook = window.drifterDrawHook;
  window.drifterDrawHook = function (ctx, now2, cam) {
    if (_prevHook) _prevHook(ctx, now2, cam);
    const p = window._gamePlayer; if (!p || !window._cosmActive) return;
    if (window._gameMode && window._gameMode() !== 'play') return;
    const active = COSM.filter(c => on(c.id)); if (!active.length) return;
    const T = window._TILE || 40, cx0 = cam ? cam.x : 0, cy0 = cam ? cam.y : 0, t = performance.now() / 1000;
    const P = { x: (p.x + p.w / 2) * T - cx0, y: (p.y + p.h / 2) * T - cy0, w: p.w * T, h: p.h * T, f: (p.dashDir || p.lastMoveDir || 1) >= 0 ? 1 : -1, vx: p.vx || 0, onGround: !!p.onGround };
    if (LIVE.landing) { LIVE.landing = false; if (on('sc_phoenix')) trigger(LIVE, 'land', P, T, t); }
    if (LIVE.death) { LIVE.death = false; if (on('sc_crystal')) trigger(LIVE, 'death', P, T, t); }
    if (LIVE.win) { LIVE.win = false; if (on('sc_spotlight')) trigger(LIVE, 'win', P, T, t); }
    if (LIVE.dashing > 0) { LIVE.dashing -= LIVE.dt || 0.016; if (on('sc_neon')) LIVE.neonDash = 0.1; }
    const dead = (p.respawnTimer || 0) > 0;
    for (const pass of [true, false]) for (const c of active) {
      if (dead && (c.category === 'aura' || c.category === 'trail') && c.id !== 'sc_dragon') continue;
      drawCosm(ctx, c.id, LIVE, P, T, t, LIVE.dt || 0.016, pass);
    }
  };

  // new fighters in the capsule: everyone gets 2 free opens to go after them, once
  try {
    if (localStorage.getItem('obby_smashcap_new_pb') !== '1') {
      const fresh = localStorage.getItem('obby_smashcap_notice') === '1';   // (a brand-new player is told about the capsule anyway)
      setFree(freeOpens() + 2);
      localStorage.setItem('obby_smashcap_new_pb', '1');
      if (!fresh) setTimeout(() => { if (window._setMessage) window._setMessage('🥊 NEW FIGHTERS: 🧲 Polar and 🌱 Bramble are in the Smash Capsule! Here are 🎁 2 free opens (Capsules tab).'); }, 2600);
    }
  } catch (e) {}
  try {
    if (localStorage.getItem('obby_smashcap_new_ecl') !== '1') {
      const fresh = localStorage.getItem('obby_smashcap_notice') === '1';
      setFree(freeOpens() + 2);
      localStorage.setItem('obby_smashcap_new_ecl', '1');
      if (!fresh) setTimeout(() => { if (window._setMessage) window._setMessage('🌘 NEW MYTHIC: Eclipse, the twin-souled duelist, is in the Smash Capsule! Here are 🎁 2 free opens (Capsules tab).'); }, 6000);
    }
  } catch (e) {}
  // the first time after the change: say where the fighters went
  setTimeout(() => {
    if (ls('obby_smashcap_notice', '0') !== '1') return;
    try { localStorage.removeItem('obby_smashcap_notice'); } catch (e) {}
    if (window._setMessage) window._setMessage('🥊 NEW: the Smash Capsule! Kodiak, Valka, Gale, M-Man and the other fighters live there now, with 10 new cosmetics. You have 🎁 ' + freeOpens() + ' free opens (Capsules tab).');
  }, 2500);
})();
