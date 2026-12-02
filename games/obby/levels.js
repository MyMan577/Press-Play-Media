/* Obby Builder: LEVELS. A tab with every saved course, and a real play screen for them.
 *
 * - Info › Save to Levels saves the course you're building (by name: the same name replaces it). Courses live in
 *   IndexedDB (big courses don't fit well in localStorage), with localStorage as a fallback.
 * - The Levels tab is a grid of cards, each with a picture of its course drawn in the game's own colours: your
 *   saved courses, then the built-in story courses. Tap one for its menu: ▶ Play, ✏️ Edit, 🗑️ Delete.
 * - ▶ Play: a short intro (the card zooms up, READY... GO!) and you're in a dedicated play screen: no sidebar, no
 *   build tools, no E to switch to build. A bar on top has the course name, a timer and deaths, and ⏸ for a
 *   pause menu (resume, restart, quit). Reach the goal and a finish card shows your time and your best.
 *   The course you were building is put aside first and comes back, untouched, when you leave.
 * - ✏️ Edit loads the course into the builder.
 */
(function () {
  'use strict';
  const G = () => window.__obby;
  const BUILTIN = [
    { id: 'bi_first_steps', name: 'First Steps', url: 'First_Steps.json' },
    { id: 'bi_flight', name: 'Flight On the Heights', url: 'Flight_On_the_Heights.json' },
    { id: 'bi_fighter_foundation', name: 'The Fighter Foundation', url: 'The_Fighter_Foundation.json' },
    { id: 'bi_trickery', name: 'Trickery Tower', url: 'Trickery_Tower.json' },
    { id: 'bi_myriad', name: 'Myriad Mansion', url: 'Myriad_Mansion.json' },
  ];
  const BEST_KEY = 'obby_lvl_best';
  const esc = v => String(v == null ? '' : v).replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]));
  const msg = t => { if (window._setMessage) window._setMessage(t); };

  // ------------------------------------------------------------------ storage
  const LS_KEY = 'obby_levels_fallback';
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      try {
        const rq = indexedDB.open('obby_levels', 1);
        rq.onupgradeneeded = () => { rq.result.createObjectStore('levels', { keyPath: 'id' }); };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => rej(rq.error);
      } catch (e) { rej(e); }
    });
    return dbP;
  }
  function lsAll() { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; } }
  function lsPut(all) { localStorage.setItem(LS_KEY, JSON.stringify(all)); }
  async function all() {
    try {
      const d = await db();
      return await new Promise((res, rej) => { const rq = d.transaction('levels').objectStore('levels').getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error); });
    } catch (e) { return lsAll(); }
  }
  async function put(rec) {
    try {
      const d = await db();
      await new Promise((res, rej) => { const tx = d.transaction('levels', 'readwrite'); tx.objectStore('levels').put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch (e) { const a = lsAll().filter(r => r.id !== rec.id); a.push(rec); lsPut(a); }
  }
  async function del(id) {
    try {
      const d = await db();
      await new Promise((res, rej) => { const tx = d.transaction('levels', 'readwrite'); tx.objectStore('levels').delete(id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch (e) { lsPut(lsAll().filter(r => r.id !== id)); }
  }
  const bestAll = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch (e) { return {}; } };
  function setBest(id, ms) { const b = bestAll(); if (!b[id] || ms < b[id]) { b[id] = ms; try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {} return true; } return false; }
  const fmt = ms => { const s = ms / 1000, m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(2).padStart(5, '0'); };

  // built-in courses: fetched once, kept
  const biCache = {};
  async function builtinJson(b) {
    if (biCache[b.id]) return biCache[b.id];
    const r = await fetch(b.url); if (!r.ok) throw new Error('HTTP ' + r.status);
    return (biCache[b.id] = await r.text());
  }

  // ------------------------------------------------------------------ thumbnails
  const thumbCache = new Map();
  function thumb(key, json, W, H) {
    const ck = key + '|' + W + 'x' + H;
    if (thumbCache.has(ck)) return thumbCache.get(ck);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b2140'); bg.addColorStop(1, '#0b0e1e'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    let data = null; try { data = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) {}
    const tiles = (data && data.world && data.world.tiles) || [];
    if (tiles.length) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const grow = (x, y, w, h) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); };
      for (const t of tiles) grow(t.x, t.y, t.w || 1, t.h || 1);
      const sp = data.world.spawn, go = data.world.goal;
      if (sp) grow(sp.x, sp.y, 1, 1); if (go) grow(go.x, go.y, go.w || 1, go.h || 1);
      const pad = 2; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      const sc = Math.min(W / (x1 - x0), H / (y1 - y0)), ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
      const P = window._obbyPalette || {};
      const X = x => ox + (x - x0) * sc, Y = y => oy + (y - y0) * sc;
      for (const t of tiles) {
        const ty = String(t.type || 'solid');
        if (ty.startsWith('enemy_')) { c.fillStyle = '#ff5d5d'; c.beginPath(); c.arc(X(t.x + 0.5), Y(t.y + 0.5), Math.max(1.2, sc * 0.45), 0, Math.PI * 2); c.fill(); continue; }
        c.fillStyle = P[ty] || '#6f7b9b';
        c.fillRect(X(t.x), Y(t.y), Math.max(1, (t.w || 1) * sc), Math.max(1, (t.h || 1) * sc));
      }
      if (go) { c.fillStyle = '#ffe66d'; c.shadowBlur = 6; c.shadowColor = '#ffe66d'; c.fillRect(X(go.x), Y(go.y), Math.max(3, sc), Math.max(3, sc)); c.shadowBlur = 0; }
      if (sp) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X(sp.x + 0.5), Y(sp.y + 0.5), Math.max(2, sc * 0.6), 0, Math.PI * 2); c.fill(); }
    } else { c.fillStyle = 'rgba(255,255,255,0.35)'; c.font = '700 12px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('empty course', W / 2, H / 2 + 4); }
    const url = cv.toDataURL('image/png');
    thumbCache.set(ck, url);
    return url;
  }

  // ------------------------------------------------------------------ styles
  const st = document.createElement('style');
  st.textContent = `
.lvl-grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-top:10px; }
.lvl-head { grid-column:1 / -1; font-size:10px; letter-spacing:.12em; font-weight:800; color:var(--muted); margin-top:6px; }
.lvl-card { position:relative; border-radius:12px; overflow:hidden; background:rgba(0,0,0,.3); border:1px solid rgba(255,255,255,.1); cursor:pointer; padding:0; text-align:left; color:var(--text); display:block; width:100%; }
.lvl-card:active { transform:scale(.97); }
.lvl-card img { display:block; width:100%; aspect-ratio:16/9; object-fit:cover; background:#111427; }
.lvl-card .nm { font-size:11px; font-weight:800; padding:5px 7px 1px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.lvl-card .mt { font-size:9px; color:var(--muted); padding:0 7px 6px; }
.lvl-card .bi { position:absolute; top:5px; left:5px; font-size:8px; font-weight:900; letter-spacing:.1em; padding:2px 6px; border-radius:8px; background:rgba(124,219,255,.85); color:#0b1020; }
.lvl-empty { grid-column:1 / -1; font-size:11px; color:var(--muted); padding:10px; text-align:center; border:1px dashed rgba(255,255,255,.15); border-radius:12px; }
#lvlNameInput { width:100%; box-sizing:border-box; padding:9px 10px; border-radius:10px; border:1px solid rgba(255,255,255,.14); background:rgba(0,0,0,.3); color:var(--text); font-size:13px; margin-bottom:8px; }
#lvlSaveBtn { width:100%; padding:11px; font-weight:800; background:linear-gradient(135deg, rgba(124,219,255,.35), rgba(156,255,154,.3)); }
#lvlMenu { position:fixed; inset:0; z-index:10020; display:flex; align-items:center; justify-content:center; background:rgba(4,4,14,.7); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
#lvlMenu .card { width:min(340px, 88vw); border-radius:24px; padding:14px; background:linear-gradient(165deg, rgba(26,30,56,.98), rgba(10,11,24,.99)); border:1px solid rgba(124,219,255,.35); box-shadow:0 20px 60px rgba(0,0,0,.6); color:#fff; font-family:system-ui,sans-serif; animation:lvlPop .3s cubic-bezier(.2,1.5,.4,1) both; }
@keyframes lvlPop { from { transform:scale(.7); opacity:0; } to { transform:none; opacity:1; } }
#lvlMenu img { width:100%; border-radius:14px; display:block; aspect-ratio:16/9; }
#lvlMenu .nm { font-size:19px; font-weight:900; margin:10px 0 2px; }
#lvlMenu .mt { font-size:11px; opacity:.7; margin-bottom:10px; }
#lvlMenu .lk.on { font-size:12px; font-weight:800; margin:-4px 0 10px; color:#ffd166; }
#lvlMenu .row { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; }
#lvlMenu button { padding:12px 4px; border-radius:14px; font-weight:900; font-size:13px; border:1px solid rgba(255,255,255,.15); background:rgba(255,255,255,.07); color:#fff; cursor:pointer; }
#lvlMenu button.play { background:linear-gradient(135deg,#7cdbff,#9cff9a); color:#0b1020; border:none; }
#lvlMenu button.del { color:#ff8a8a; border-color:rgba(255,110,110,.35); }
#lvlMenu button:disabled { opacity:.35; }
#lvlMenu button.ow { grid-column:1 / -1; font-size:12px; }
#lvlMenu button.x { grid-column:1 / -1; padding:8px; font-size:12px; opacity:.8; }
#lvlMenu .card { max-height:calc(100dvh - 24px); overflow-y:auto; box-sizing:border-box; }
/* a short screen (a phone held sideways): picture on the left, the rest on the right, so Play stays on screen */
@media (max-height: 560px) {
  #lvlMenu .card { width:min(700px, 94vw); display:grid; grid-template-columns:minmax(0, 40%) minmax(0, 1fr); column-gap:14px; align-items:start; padding:12px; }
  #lvlMenu .card > img { grid-row:1 / span 4; align-self:center; }
  #lvlMenu .nm { margin-top:0; font-size:17px; }
  #lvlMenu .mt { margin-bottom:6px; }
  #lvlMenu .lk.on { margin:0 0 8px; }
  #lvlMenu .cl-sprites { gap:3px; }
  #lvlMenu .cl-sp { width:24px; height:24px; border-radius:6px; }
  #lvlMenu .cl-sp img { width:22px; height:22px; }
  #lvlMenu button { padding:10px 4px; }
}
/* the play screen: nothing of the builder is left */
body.pp-official #sidebar, body.pp-official #menuToggle, body.pp-official #qbRoot, body.pp-official #cameraControls,
body.pp-official #message, body.pp-official #srTimer, body.pp-official #srEchoHud { display:none !important; }
body.pp-official #wrap { grid-template-columns:1fr !important; }
body.pp-official #gameArea { grid-column:1 !important; }
#opBar { position:fixed; top:max(6px, env(safe-area-inset-top)); left:50%; transform:translateX(-50%); z-index:9000; display:none; align-items:center; gap:10px; padding:6px 8px 6px 14px; border-radius:16px; background:rgba(8,10,24,.78); border:1px solid rgba(124,219,255,.3); color:#fff; font:800 12px system-ui,sans-serif; box-shadow:0 6px 20px rgba(0,0,0,.4); white-space:nowrap; max-width:calc(100vw - 150px); }
body.pp-official #opBar { display:flex; }
#opBar .nm { overflow:hidden; text-overflow:ellipsis; max-width:34vw; color:#7cdbff; }
#opBar .tm { font-variant-numeric:tabular-nums; }
#opBar button { width:32px; height:32px; border-radius:10px; border:1px solid rgba(255,255,255,.2); background:rgba(255,255,255,.08); color:#fff; font-size:14px; padding:0; cursor:pointer; }
#opOv { position:fixed; inset:0; z-index:10030; display:flex; align-items:center; justify-content:center; background:rgba(4,4,14,.72); backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px); font-family:system-ui,sans-serif; color:#fff; }
#opOv .card { width:min(320px, 86vw); border-radius:24px; padding:18px; text-align:center; background:linear-gradient(165deg, rgba(26,30,56,.98), rgba(10,11,24,.99)); border:1px solid rgba(124,219,255,.35); animation:lvlPop .3s cubic-bezier(.2,1.5,.4,1) both; }
#opOv h2 { margin:0 0 4px; font-size:22px; }
#opOv .big { font-size:34px; font-weight:900; font-variant-numeric:tabular-nums; margin:6px 0; }
#opOv .sub2 { font-size:12px; opacity:.75; margin-bottom:12px; }
#opOv button { display:block; width:100%; margin-top:8px; padding:12px; border-radius:14px; font-weight:900; font-size:14px; border:1px solid rgba(255,255,255,.15); background:rgba(255,255,255,.07); color:#fff; cursor:pointer; }
#opOv button.main { background:linear-gradient(135deg,#7cdbff,#9cff9a); color:#0b1020; border:none; }
#opIntro { position:fixed; inset:0; z-index:10040; display:flex; align-items:center; justify-content:center; flex-direction:column; background:radial-gradient(circle at 50% 50%, rgba(30,40,90,.95), rgba(3,4,12,1)); color:#fff; font-family:system-ui,sans-serif; pointer-events:none; }
#opIntro img { width:min(300px, 70vw); border-radius:16px; box-shadow:0 0 40px rgba(124,219,255,.55); animation:opZoom 1.7s cubic-bezier(.3,1.3,.5,1) both; }
#opIntro .nm { font-size:24px; font-weight:900; margin-top:14px; animation:opFade 1.7s both; text-shadow:0 0 16px rgba(124,219,255,.7); }
#opIntro .go { position:absolute; font-size:64px; font-weight:900; letter-spacing:.05em; color:#9cff9a; text-shadow:0 0 30px #9cff9a; opacity:0; }
#opIntro.out { animation:opOut .45s ease-in forwards; }
@keyframes opZoom { 0% { transform:scale(.2) rotate(-6deg); opacity:0; } 35% { transform:scale(1.05); opacity:1; } 75% { transform:scale(1); opacity:1; } 100% { transform:scale(2.6); opacity:0; } }
@keyframes opFade { 0%,15% { opacity:0; transform:translateY(14px); } 35%,75% { opacity:1; transform:none; } 100% { opacity:0; } }
@keyframes opGo { 0% { opacity:0; transform:scale(2.4); } 40% { opacity:1; transform:scale(1); } 100% { opacity:0; transform:scale(.9); } }
@keyframes opOut { to { opacity:0; transform:scale(1.15); } }
`;
  document.head.appendChild(st);

  // ------------------------------------------------------------------ the Levels tab
  let rendering = 0;
  async function render() {
    const grid = document.getElementById('lvlGrid'); if (!grid) return;
    const my = ++rendering;
    const saved = (await all()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    if (my !== rendering) return;
    const best = bestAll();
    let h = '<div class="lvl-head">YOUR LEVELS</div>';
    if (!saved.length) h += '<div class="lvl-empty">Nothing saved yet. Build a course, then Info › 💾 Save to Levels.</div>';
    for (const r of saved) h += card(r.id, r.name, thumb(r.id + '@' + r.savedAt, r.json, 320, 180), (r.blocks || 0) + ' blocks' + (best[r.id] ? ' · 🏁 ' + fmt(best[r.id]) : ''), false);
    h += '<div class="lvl-head">BUILT-IN</div>';
    for (const b of BUILTIN) h += card(b.id, b.name, biCache[b.id] ? thumb(b.id, biCache[b.id], 320, 180) : '', best[b.id] ? '🏁 ' + fmt(best[b.id]) : 'Story course', true);
    grid.innerHTML = h;
    for (const el of grid.querySelectorAll('.lvl-card')) el.onclick = () => menu(el.dataset.id);
    // the built-in pictures come in as their courses load
    for (const b of BUILTIN) if (!biCache[b.id]) builtinJson(b).then(j => { const img = grid.querySelector('.lvl-card[data-id="' + b.id + '"] img'); if (img) img.src = thumb(b.id, j, 320, 180); }).catch(() => {});
  }
  function card(id, name, src, meta, bi) {
    return '<button class="lvl-card" data-id="' + esc(id) + '">' + (bi ? '<span class="bi">BUILT-IN</span>' : '') +
      '<img alt="" src="' + (src || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=') + '"><div class="nm">' + esc(name) + '</div><div class="mt">' + esc(meta) + '</div></button>';
  }
  async function find(id) {
    const b = BUILTIN.find(x => x.id === id);
    if (b) return { id: b.id, name: b.name, builtin: true, json: await builtinJson(b) };
    return (await all()).find(r => r.id === id) || null;
  }

  // who may play a course: its own Character Lock, or for a built-in story course, the story's lock
  function lockOf(rec, w) {
    const b = rec.storyUrl ? { url: rec.storyUrl } : rec.builtin && BUILTIN.find(x => x.id === rec.id);
    if (b && window._ppStoryLockForUrl) {
      if (!w) { try { const t = JSON.parse(rec.json).world.tiles || []; w = { tiles: new Map(t.map((x, i) => [i, x])) }; } catch (e) {} }
      const l = window._ppStoryLockForUrl(b.url, w); if (l) return l;
    }
    try { return JSON.parse(rec.json).world.charLock; } catch (e) { return null; }
  }
  // the menu for one course: play, edit, delete
  async function menu(id) {
    let rec; try { rec = await find(id); } catch (e) { msg('❌ That course could not be loaded'); return; }
    if (!rec) return;
    const old = document.getElementById('lvlMenu'); if (old) old.remove();
    const best = bestAll()[id];
    let blocks = rec.blocks; if (blocks == null) { try { blocks = JSON.parse(rec.json).world.tiles.length; } catch (e) { blocks = 0; } }
    const ov = document.createElement('div'); ov.id = 'lvlMenu';
    ov.innerHTML = `<div class="card"><img alt="" src="${thumb(rec.id + '@' + (rec.savedAt || 0), rec.json, 640, 360)}">
      <div class="nm">${esc(rec.name)}</div>
      <div class="mt">${blocks} blocks${rec.savedAt ? ' · saved ' + new Date(rec.savedAt).toLocaleDateString() : ' · built-in'}${best ? ' · 🏁 best ' + fmt(best) : ''}</div>
      <div class="lk"></div>
      <div class="row"><button class="play">▶ Play</button><button class="edit">✏️ Edit</button><button class="del" ${rec.builtin ? 'disabled' : ''}>🗑️ Delete</button>
      <button class="ow" ${rec.builtin ? 'disabled' : ''} title="Replace this saved course with the course in the builder">💾 Overwrite</button>
      <button class="x">Close</button></div></div>`;
    document.body.appendChild(ov);
    // a locked course: who may play it, as small sprites
    try {
      const lk = lockOf(rec);
      if (Array.isArray(lk) && lk.length && window._ppCharRow) {
        const box = ov.querySelector('.lk'); box.className = 'lk on';
        const row = window._ppCharRow(lk, 0), n = row.querySelectorAll('.cl-sp:not(.cl-more)').length;
        box.textContent = '🔒 For ' + (n === 1 ? 'one character' : n + ' characters') + ':';
        box.appendChild(row);
      }
    } catch (e) {}
    const close = () => ov.remove();
    ov.addEventListener('pointerdown', ev => { if (ev.target === ov) close(); });
    ov.querySelector('.x').onclick = close;
    ov.querySelector('.play').onclick = () => { close(); play(rec); };
    ov.querySelector('.edit').onclick = () => { close(); edit(rec); };
    ov.querySelector('.ow').onclick = async () => { if (await overwrite(rec)) { close(); render(); } };
    ov.querySelector('.del').onclick = async () => {
      if (rec.builtin) return;
      if (!confirm('Delete "' + rec.name + '"? This cannot be undone.')) return;
      await del(rec.id); close(); render(); msg('🗑️ Deleted ' + rec.name);
    };
  }

  // ------------------------------------------------------------------ saving
  async function saveCurrent() {
    const g = G(); if (!g || !g.exportLevel) return;
    if (window._ppOfficialPlay) return;
    const inp = document.getElementById('lvlNameInput'), hint = document.getElementById('lvlSaveHint');
    const name = (inp.value || '').trim().slice(0, 40) || 'My Course';
    let data; try { data = JSON.parse(g.exportLevel()); } catch (e) { return; }
    if (!data.world.tiles.length) { hint.textContent = '❌ The course is empty: build something first.'; return; }
    const saved = await all(), same = saved.find(r => (r.name || '').toLowerCase() === name.toLowerCase());
    if (same && !confirm('Replace the saved course "' + same.name + '"?')) return;
    data.name = name;
    const rec = { id: same ? same.id : 'lv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, savedAt: Date.now(), blocks: data.world.tiles.length, json: JSON.stringify(data) };
    await put(rec);
    hint.textContent = '✅ Saved "' + name + '" to Levels (' + rec.blocks + ' blocks).';
    msg('💾 Saved "' + name + '" to the Levels tab');
    render();
  }

  // the course in the builder saved over a saved course (keeps its name and its place)
  async function overwrite(rec) {
    const g = G(); if (!g || !g.exportLevel || rec.builtin) return false;
    if (window._ppOfficialPlay) { msg('Leave the level first'); return false; }
    let data; try { data = JSON.parse(g.exportLevel()); } catch (e) { return false; }
    if (!data.world.tiles.length) { msg('❌ The builder is empty: build something first.'); return false; }
    if (!confirm('Overwrite "' + rec.name + '" with the course in the builder (' + data.world.tiles.length + ' blocks)? This cannot be undone.')) return false;
    data.name = rec.name;
    await put({ id: rec.id, name: rec.name, savedAt: Date.now(), blocks: data.world.tiles.length, json: JSON.stringify(data) });
    msg('💾 Overwrote "' + rec.name + '" with your build');
    return true;
  }
  // ------------------------------------------------------------------ edit
  function edit(rec) {
    const g = G(); if (!g) return;
    if (window._ppOfficialPlay) exitPlay(true);
    try { const w = window._gameWorld; if (w && w.tiles.size && !confirm('Load "' + rec.name + '" into the builder? The course you are building now is replaced (save it to Levels first if you want to keep it).')) return; } catch (e) {}
    if (g.mode !== 'build') g.setMode('build');
    if (g.importLevel(rec.json)) {
      window._levelIsImported = false; window._srImportSnapshot = null;
      const inp = document.getElementById('lvlNameInput'); if (inp && !rec.builtin) inp.value = rec.name;
      if (window._obbyAutosave) window._obbyAutosave.save();
      const tab = document.querySelector('.stab[data-stab="build"]'); if (tab) tab.click();
      msg('✏️ Editing ' + rec.name + '. Save it again from Info › Save to Levels.');
    }
  }

  // ------------------------------------------------------------------ the play screen
  let OP = null;   // { rec, stash, time, deaths, wasWon, done }
  function bar() {
    let b = document.getElementById('opBar');
    if (!b) {
      b = document.createElement('div'); b.id = 'opBar';
      b.innerHTML = '<span class="nm"></span><span class="tm">⏱ 0:00.00</span><span class="dt">💀 0</span><button title="Pause (Esc)">⏸</button>';
      b.querySelector('button').onclick = () => pause();
      document.body.appendChild(b);
    }
    return b;
  }
  function play(rec) {
    const g = G(); if (!g || !g.importLevel) return;
    if (window._storyMode && window._storyMode.isActive && window._storyMode.isActive()) { msg('Finish or leave the story level first'); return; }
    if (window._gtActive || window._srActive || (window.__obbyNet && window.__obbyNet.role)) { msg('Leave the current mode first'); return; }
    const restart = OP && OP.rec.id === rec.id;
    if (!OP) {
      let stash = null; try { if (g.mode !== 'build') g.setMode('build'); stash = { json: g.exportLevel(), imported: !!window._levelIsImported, snap: window._srImportSnapshot }; } catch (e) {}
      OP = { rec, stash };
    }
    OP.rec = rec; OP.time = 0; OP.deaths = 0; OP.wasWon = false; OP.done = false; OP.started = false;
    window._ppOfficialPlay = true; window._ppPaused = true;
    const intro = document.createElement('div'); intro.id = 'opIntro';
    intro.innerHTML = '<img alt="" src="' + thumb(rec.id + '@' + (rec.savedAt || 0), rec.json, 640, 360) + '"><div class="nm">' + esc(rec.name) + '</div><div class="go">GO!</div>';
    if (restart) intro.querySelector('img').style.animationDuration = '0.9s';
    document.body.appendChild(intro);
    // under the intro: load the course, hide the builder, go to play
    setTimeout(() => {
      if (g.mode !== 'build') g.setMode('build');
      if (window._fullDestroyWorld) window._fullDestroyWorld();
      if (!g.importLevel(rec.json)) { intro.remove(); exitPlay(true); msg('❌ That course could not be loaded'); return; }
      document.body.classList.add('pp-official');
      if ((rec.builtin || rec.storyUrl) && window._charLock && window._charLock.setLock) { const l = lockOf(rec, window._gameWorld); if (l) window._charLock.setLock(l); }
      const b = bar(); b.querySelector('.nm').textContent = rec.name; tick(0);
      window.dispatchEvent(new Event('resize'));
      g.setMode('play');
      if (g.resetPlayer) g.resetPlayer();
    }, 250);
    const goAt = restart ? 700 : 1350;
    if (rec.onStart) setTimeout(() => { if (OP && OP.rec === rec) try { rec.onStart(); } catch (e) {} }, goAt + 400);   // (a story level's tips)
    setTimeout(() => { const go = intro.querySelector('.go'); if (go) go.style.animation = 'opGo .6s ease-out forwards'; try { if (window.FKit) { window.FKit.tone(523, { dur: 0.12, vol: 0.06 }); window.FKit.tone(784, { dur: 0.25, vol: 0.07, delay: 0.1 }); } } catch (e) {} }, goAt);
    setTimeout(() => { intro.classList.add('out'); window._ppPaused = false; setTimeout(() => intro.remove(), 460); }, goAt + 350);
  }
  function tick(dt) {
    if (!OP) return;
    if (!window._ppPaused && !OP.done && OP.started) OP.time += dt * 1000;   // (from your first move, not from GO!)
    const b = document.getElementById('opBar'); if (!b) return;
    b.querySelector('.tm').textContent = '⏱ ' + fmt(OP.time);
    b.querySelector('.dt').textContent = '💀 ' + OP.deaths;
  }
  (window._rafHubTickers = window._rafHubTickers || []).push(dt => {
    if (!OP || !window._ppOfficialPlay) return;
    const g = G(); if (!g) return;
    if (g.mode !== 'play' && !window._ppPaused && !OP.done) g.setMode('play');   // no switching to build here
    tick(dt);
    const won = !!g.won;
    if (won && !OP.wasWon && !OP.done) finish();
    OP.wasWon = won;
  });
  const _prevDeath = window.cosmeticOnDeath;
  window.cosmeticOnDeath = function () { if (_prevDeath) _prevDeath.apply(this, arguments); if (OP && window._ppOfficialPlay && !OP.done) OP.deaths++; };

  function overlay(html) {
    const old = document.getElementById('opOv'); if (old) old.remove();
    const ov = document.createElement('div'); ov.id = 'opOv'; ov.innerHTML = '<div class="card">' + html + '</div>';
    document.body.appendChild(ov); return ov;
  }
  function pause() {
    if (!OP || OP.done) return;
    window._ppPaused = true;
    const ov = overlay('<h2>⏸ Paused</h2><div class="sub2">' + esc(OP.rec.name) + ' · ⏱ ' + fmt(OP.time) + ' · 💀 ' + OP.deaths + '</div>' +
      '<button class="main r">▶ Resume</button><button class="rs">↻ Restart</button><button class="q">✕ Quit to Levels</button>');
    ov.querySelector('.r').onclick = () => { ov.remove(); window._ppPaused = false; };
    ov.querySelector('.rs').onclick = () => { ov.remove(); play(OP.rec); };
    ov.querySelector('.q').onclick = () => { ov.remove(); exitPlay(); };
  }
  function finish() {
    OP.done = true;
    const ms = Math.round(OP.time), isBest = setBest(OP.rec.id, ms), best = bestAll()[OP.rec.id];
    try { if (OP.rec.onWin) OP.rec.onWin(ms); } catch (e) {}   // (a story level: marks it done, unlocks the next)
    setTimeout(() => {
      if (!OP) return;
      const nx = OP.rec.next ? OP.rec.next() : null;
      window._ppPaused = true;
      const ov = overlay('<h2>🏁 Course complete!</h2><div class="sub2">' + esc(OP.rec.name) + '</div><div class="big">' + fmt(ms) + '</div>' +
        '<div class="sub2">' + (isBest ? '🥇 NEW BEST!' : '🏁 Best ' + fmt(best)) + ' · 💀 ' + OP.deaths + ' death' + (OP.deaths === 1 ? '' : 's') + '</div>' +
        (nx ? '<button class="main n">▶ Next: ' + esc(nx.title) + '</button><button class="a">↻ Play again</button>' : '<button class="main a">↻ Play again</button>') +
        '<button class="q">' + (OP.rec.backTab === 'story' ? '📜 Back to Story' : '🗂️ Back to Levels') + '</button>');
      ov.querySelector('.a').onclick = () => { ov.remove(); play(OP.rec); };
      if (nx) ov.querySelector('.n').onclick = () => { ov.remove(); nx.go(); };
      ov.querySelector('.q').onclick = () => { ov.remove(); exitPlay(); };
    }, 900);
  }
  function exitPlay(silent) {
    const g = G(); const o = OP; OP = null;
    window._ppPaused = false;
    document.body.classList.remove('pp-official');
    const ov = document.getElementById('opOv'); if (ov) ov.remove();
    if (g) {
      if (g.mode !== 'build') g.setMode('build');
      if (o && o.stash && o.stash.json) {
        if (window._fullDestroyWorld) window._fullDestroyWorld();
        g.importLevel(o.stash.json);
        window._levelIsImported = o.stash.imported; window._srImportSnapshot = o.stash.imported ? o.stash.snap : null;
      }
    }
    window._ppOfficialPlay = false;
    window.dispatchEvent(new Event('resize'));
    try { if (o && o.rec.onExit) o.rec.onExit(); } catch (e) {}
    if (!silent) {
      msg('🗂️ Back to your course');
      const tab = document.querySelector('.stab[data-stab="' + (o && o.rec.backTab || 'levels') + '"]'); if (tab) tab.click();
      render();
    }
  }
  // keys on the play screen: E (build) does nothing, Esc pauses
  window.addEventListener('keydown', e => {
    if (!window._ppOfficialPlay || !e.key) return;
    const k = e.key.toLowerCase();
    if (k === 'e') { e.stopImmediatePropagation(); e.preventDefault(); }
    else if (k === 'escape') {
      e.stopImmediatePropagation(); e.preventDefault();
      const ov = document.getElementById('opOv');
      if (ov) { if (OP && !OP.done) { ov.remove(); window._ppPaused = false; } } else pause();
    }
  }, true);
  // the timer starts on your first move: a key, or a touch on the controls or the course
  const firstMove = e => {
    if (!OP || OP.started || OP.done || window._ppPaused || document.getElementById('opIntro')) return;
    if (e.type === 'keydown') { if (!e.key || /^(Shift|Control|Alt|Meta|Escape|Tab|Unidentified)$/.test(e.key) || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; }
    else if (!(e.target && e.target.closest && e.target.closest('#mobileControls, #abilityBtnGroup, #gameArea canvas, #smGuard, [id$="Btn"]'))) return;
    if (e.target && e.target.closest && e.target.closest('#opBar, #opOv, #ctRoot, #sidebar, #menuToggle, #zoomControls, #ppEmoteBtn')) return;
    OP.started = true;
  };
  window.addEventListener('keydown', firstMove, true);
  window.addEventListener('pointerdown', firstMove, true);
  window.addEventListener('touchstart', firstMove, { capture: true, passive: true });
  // leaving the app mid-run pauses it
  document.addEventListener('visibilitychange', () => { if (document.hidden && OP && !OP.done && !window._ppPaused) pause(); });

  // ------------------------------------------------------------------ wiring
  function boot() {
    const btn = document.getElementById('lvlSaveBtn'); if (!btn) { setTimeout(boot, 200); return; }
    btn.onclick = () => saveCurrent();
    const inp = document.getElementById('lvlNameInput');
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') saveCurrent(); });
    inp.addEventListener('keyup', e => e.stopPropagation());
    // on a phone held sideways the keyboard's full-screen text box typed this one in reverse: a phone opens its own
    // text box instead, and Enter / OK there saves, as Enter did here
    if (!document.documentElement.classList.contains('is-desktop')) {
      inp.readOnly = true;
      inp.addEventListener('click', () => {
        const v = window.prompt('Name your course', inp.value || '');
        if (v != null && v.trim()) { inp.value = v.trim().slice(0, 40); saveCurrent(); }
      });
    }
    const tab = document.querySelector('.stab[data-stab="levels"]'); if (tab) tab.addEventListener('click', () => render());
    render();
  }
  boot();
  window.PPLevels = { render, play, edit, exitPlay, save: saveCurrent, all };
})();
