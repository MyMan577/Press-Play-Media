/* Obby Builder: 🎉 PARTY MODE. Take something from the party box, put it in the course, then everybody runs it. Again.
 *
 * party-rules.js has the stages, the box, the points and how rivals choose; party-bot.js is how rivals run. This file is
 * the screen: menus, placing, the runs and the scoreboard. The run is the real game (its movement and its traps).
 * Rivals, and friends who share the phone and have already run, are recordings drawn beside you: the traps go by a clock
 * that starts at 0 for everyone, so all of them ran the same course at the same moment.
 * index.html calls PPParty: before / after (each frame), draw, scene, die, goal, prize, and char (everyone's moves).
 */
(function () {
  'use strict';
  const R = window.PPRules, B = window.PPBot, PPG = window.PPG, G = () => window.__obby, T = 40;
  const SKINS = [['chicken', 'Chicken', '🐔'], ['moose', 'Moose', '🦌'], ['horse', 'Horse', '🐴'], ['bull', 'Bull', '🐂'], ['kangaroo', 'Kangaroo', '🦘']];
  const COL = ['#ffd34d', '#4dc3ff', '#ff7a90', '#7be07b'], PNAME = { goal: 'Finish', first: 'First', solo: 'Only one', trap: 'Trap', prize: 'Prize', back: 'Comeback' };
  const PCOL = { goal: '#7cc79a', first: '#7fb6e6', solo: '#a99be0', trap: '#e08a86', prize: '#e2c26a', back: '#dfa56b' };
  const KINDS = [['off', 'Nobody'], ['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['friend', 'Friend']];
  const MAXR = 12, LIMIT = 45, rnd = Math.random;
  const PP = window.PPParty = { on: false, skin: false, grid: false, sky: { bgTop: '#6fc3f0', bgBot: '#d9f2c4', starColor: '#fff' }, char: { id: 'party', name: 'Party', emoji: '🎉', color: '#fff', ability: '', description: '', stats: B.STATS } };
  let S = null;    // the party being played
  let cfg = { stage: 'farm', slots: ['normal', 'normal', 'off'], cast: ['bull', 'kangaroo', 'moose'], rules: [], target: 15 };
  try { const c = JSON.parse(localStorage.getItem('obbyParty1') || 'null'); if (c && Array.isArray(c.slots) && c.slots.length === 3) cfg = Object.assign(cfg, c); } catch (e) {}
  if (!cfg.slots.every(k => KINDS.some(q => q[0] === k))) cfg.slots = ['normal', 'normal', 'off'];
  if (!Array.isArray(cfg.cast) || cfg.cast.length !== 3 || new Set(cfg.cast).size !== 3 || !cfg.cast.every(k => R.CAST[k])) cfg.cast = ['bull', 'kangaroo', 'moose']; if (!Array.isArray(cfg.rules)) cfg.rules = [];
  const keep = () => { try { localStorage.setItem('obbyParty1', JSON.stringify(cfg)); } catch (e) {} };
  const tone = (f, o) => { try { if (window.FKit) window.FKit.tone(f, o); } catch (e) {} };
  const tune = (a, d) => a.forEach((f, i) => tone(f, { dur: 0.16, vol: 0.07, delay: i * (d || 0.09) }));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = e => { e.stopPropagation(); fn(b); }; return b; };
  const say = t => { const g = G(); if (g) g.setMessage(t); };

  const css = document.createElement('style'); css.textContent = `
body.pp-party #hud, body.pp-party #ctRoot, body.pp-party #zoomControls, body.pp-party #ppEmoteBtn, body.pp-party #dashBtn, body.pp-party #slashBtn, body.pp-party #abilityBtnGroup, body.pp-party #opBar, body.pp-party #obTurnFab, body.pp-party #tutBanner { display:none !important; }
body.pp-party:not(.pp-run) #mobileControls { display:none !important; }
#pyRoot { position:fixed; inset:0; z-index:9100; pointer-events:none; font-family:system-ui,sans-serif; color:#fff; user-select:none; -webkit-user-select:none; }
.py-full, .py-top, .py-say, .py-acts { --line:rgba(255,255,255,.12); --pick:#7ea6e0; }
#pyRoot button { font:700 14px system-ui,sans-serif; color:#eef1f8; border:1px solid var(--line); background:#2a3047; border-radius:10px; padding:10px 14px; cursor:pointer; touch-action:manipulation; pointer-events:auto; }
#pyRoot button:active { background:#343b56; }
#pyRoot button.go { background:#4f7fc4; border-color:#4f7fc4; color:#fff; } #pyRoot button.go:active { background:#4470b0; }
#pyRoot button:disabled { opacity:.4; }
.py-full { position:absolute; inset:0; pointer-events:auto; overflow:auto; display:flex; background:rgba(10,12,22,.72); padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left)); }
.py-card { margin:auto; width:min(780px,100%); box-sizing:border-box; border-radius:16px; padding:14px 16px 16px; background:#1b2032; border:1px solid var(--line); box-shadow:0 10px 34px rgba(0,0,0,.4); animation:pyIn .16s ease-out; }
.py-card h2 { margin:0; font-size:19px; font-weight:800; } .py-sub { font-size:12.5px; color:#aab2c8; margin:3px 0 10px; line-height:1.4; }
.py-lab { font-size:12px; font-weight:700; color:#aab2c8; margin:14px 0 6px; }
.py-head { display:flex; align-items:center; gap:10px; } .py-head > :first-child { flex:1; }
.py-stages { display:flex; gap:8px; overflow-x:auto; margin:0 -16px; padding:0 16px 4px; scrollbar-width:none; } .py-stages::-webkit-scrollbar { display:none; }
#pyRoot .py-st { flex:0 0 116px; padding:0 0 7px; overflow:hidden; text-align:center; font-size:12px; } #pyRoot .on { border-color:var(--pick); box-shadow:inset 0 0 0 1px var(--pick); }
.py-st canvas { display:block; width:100%; height:55px; margin-bottom:6px; } .py-st .q { height:55px; margin-bottom:6px; display:flex; align-items:center; justify-content:center; font-size:26px; background:#232a42; }
.py-who { display:grid; grid-template-columns:1fr 1fr; gap:8px; } @media (max-width:560px) { .py-who { grid-template-columns:1fr; } }
.py-p { display:flex; align-items:center; gap:10px; padding:7px 8px; border:1px solid var(--line); border-left:4px solid var(--c, #3a415c); border-radius:10px; background:#222840; min-height:46px; box-sizing:border-box; } .py-p .n { flex:1; min-width:0; font-weight:700; font-size:13.5px; } .py-p .n small { display:block; font-weight:500; font-size:11.5px; color:#aab2c8; } #pyRoot .py-p button { padding:8px 10px; font-size:13px; } #pyRoot .py-p .f { width:42px; padding:4px 0; font-size:22px; } #pyRoot .py-p .l { min-width:74px; }
.py-row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; } .py-row .py-sub { margin:0; }
.py-rule { text-align:left; } .py-rules { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; } @media (max-width:560px) { .py-rules { grid-template-columns:1fr; } } #pyRoot .py-rule { padding:8px 10px; font-size:13px; } .py-rule small { display:block; font-weight:500; font-size:11.5px; color:#aab2c8; margin-top:2px; }
@media (max-height:480px) { .py-intro { display:none; } .py-card { padding-top:10px; } .py-lab { margin:9px 0 5px; } .py-st canvas, .py-st .q { height:44px; margin-bottom:5px; } #pyRoot .py-st { flex-basis:98px; } .py-p { min-height:42px; padding:4px 8px; } #pyRoot .py-head button { padding:6px 11px; } }
.py-foot { position:sticky; bottom:-10px; margin:14px -16px -16px; padding:10px 16px 12px; border-top:1px solid var(--line); border-radius:0 0 15px 15px; background:#1b2032; }
.py-top { position:absolute; top:max(8px,env(safe-area-inset-top)); left:max(10px,env(safe-area-inset-left)); right:max(10px,env(safe-area-inset-right)); display:flex; gap:6px; align-items:flex-start; }
.py-chip { display:flex; align-items:center; gap:5px; padding:5px 9px; border-radius:9px; background:rgba(20,24,40,.82); border-bottom:3px solid transparent; font-weight:700; font-size:13px; white-space:nowrap; } .py-chip.out { opacity:.5; } @media (max-width:560px) { .py-chip .nm { display:none; } }
#pyRoot .py-x { margin-left:auto; padding:7px 11px; background:rgba(20,24,40,.82); }
.py-say { position:absolute; top:calc(max(8px,env(safe-area-inset-top)) + 42px); left:50%; transform:translateX(-50%); padding:6px 14px; border-radius:9px; background:rgba(20,24,40,.86); font-weight:700; font-size:13.5px; text-align:center; max-width:80vw; } .py-say:empty { display:none; }
.py-acts { position:absolute; bottom:max(14px,env(safe-area-inset-bottom)); right:max(14px,env(safe-area-inset-right)); display:flex; gap:8px; } #pyRoot .py-acts button { min-width:58px; min-height:52px; font-size:16px; } #pyRoot .py-acts button.go { min-width:104px; }
.py-drag { position:absolute; inset:0; pointer-events:auto; touch-action:none; }
.py-box { margin:auto; width:min(700px,100%); padding:14px; box-sizing:border-box; border-radius:12px; background:#a97c4a; border:5px solid #7a542c; box-shadow:0 10px 34px rgba(0,0,0,.45); color:#2f1c08; animation:pyIn .16s ease-out; }
.py-box h2 { margin:0 0 10px; text-align:center; font-size:17px; }
.py-items { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; }
#pyRoot .py-it { position:relative; width:98px; padding:7px 4px 8px; background:#f3e6cf; color:#2f1c08; border:2px solid #7a542c; font-size:12px; line-height:1.2; } .py-it canvas, .py-it .q { width:58px; height:58px; display:block; margin:0 auto 4px; border-radius:8px; background:#2a3047; } .py-it .q { color:#f3e6cf; font-size:32px; line-height:58px; } .py-it small { display:block; font-weight:500; opacity:.7; }
#pyRoot .py-it.gone { filter:grayscale(.6) brightness(.82); } .py-it b { position:absolute; top:-9px; right:-7px; width:30px; height:30px; line-height:26px; border-radius:50%; border:2px solid #fff; font-size:17px; box-sizing:border-box; }
.py-big { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:min(80px,20vw); text-shadow:0 3px 10px rgba(0,0,0,.45); text-align:center; }
.py-sc { display:grid; grid-template-columns:104px 1fr 34px; gap:8px; align-items:center; margin:7px 0; font-weight:700; font-size:13.5px; } .py-sc span:first-child { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .py-bar { position:relative; height:26px; border-radius:7px; background:rgba(255,255,255,.07); display:flex; overflow:hidden; border-right:3px solid; }
.py-seg { height:100%; box-sizing:border-box; border-right:1px solid rgba(10,12,22,.5); font-size:10px; font-weight:700; color:#141828; display:flex; align-items:center; justify-content:center; overflow:hidden; white-space:nowrap; } .py-seg { container-type:inline-size; } @container (max-width:32px) { .py-seg span { display:none; } } .py-seg.new { width:0 !important; } .py-seg.anim { transition:width .35s ease-out; }
.py-sc em { font-style:normal; font-size:16px; text-align:right; }
.py-sc small { grid-column:2 / 4; font-weight:500; font-size:11.5px; color:#aab2c8; margin-top:-4px; }
.py-pod { display:flex; justify-content:center; align-items:flex-end; gap:16px; margin:12px 0; } .py-pod div { text-align:center; font-weight:700; font-size:13px; } .py-pod i { font-style:normal; font-size:32px; display:block; } .py-pod .w i { font-size:54px; }
.py-aw { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; margin:0 0 14px; } .py-aw div { padding:8px 10px; border-radius:10px; background:#222840; font-size:12.5px; text-align:left; } .py-aw b { display:block; }
@keyframes pyIn { from { opacity:0; transform:translateY(6px); } }`;
  document.head.appendChild(css);

  // ------------------------------------------------------------------ the screen
  let root = null;
  function ui(clear) { if (!root) { root = el('div'); root.id = 'pyRoot'; document.body.appendChild(root); for (const ev of ['keyup', 'pointerdown', 'touchstart']) root.addEventListener(ev, e => e.stopPropagation()); } if (clear !== false) root.textContent = ''; return root; }
  function full(node) { const f = el('div', 'py-full'); f.appendChild(node); ui().appendChild(f); return f; }
  function pic(cells, px, pad) { const c = el('canvas'), k = Math.min(3, window.devicePixelRatio || 1) * 1.0; c.width = c.height = Math.round(px * k); const g = G(); if (g && cells.length) g.drawTiles(c.getContext('2d'), c.width, cells, pad == null ? 0.15 : pad); return c; }
  function itemPic(it, px) { if (it.k !== 'bomb') return pic(it.cells(0), px); const c = el('canvas'); c.width = c.height = px * 2; const x = c.getContext('2d'); x.font = px * 1.3 + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('💣', px, px * 1.06); return c; }
  // a stage in small: its blocks as plain shapes on its sky
  function stagePic(st) {
    const c = el('canvas'); c.width = 260; c.height = 124; const x = c.getContext('2d'), s = Math.min(252 / st.w, 118 / st.h), ox = (260 - st.w * s) / 2, oy = 124 - st.h * s, g = x.createLinearGradient(0, 0, 0, 124); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]); x.fillStyle = g; x.fillRect(0, 0, 260, 124);
    const col = { cloud: '#fff', grass: '#9a6b43', hay: '#e3b94a', brick: '#a84f3d', wood: '#a8733f', sandstone: '#c98f4f', snow: '#8fb4cf', metal: '#8b95ab', candy: '#ff8fbd', lava: '#ff6a2a', crumble: '#a0694a', conveyor: '#f0b44a', conveyor_l: '#f0b44a', trampoline: '#c56be0', mushroom: '#d8403a', swing: '#e58f4a', geyser: '#3fb8d6', stomper: '#e4554a', drawer: '#b98556', ice: '#7fd4ff', sticky: '#8bd43a', ferris: '#ff6fae', buzz: '#c9d2e3' };
    for (const [a, b, w, h, t] of st.blocks) { x.fillStyle = col[t || st.mat] || '#7b86ad'; if (t === 'ferris') { x.strokeStyle = col[t]; x.lineWidth = 3; x.beginPath(); x.arc(ox + (a + 0.5) * s, oy + (b + 0.5) * s, 2.2 * s, 0, 7); x.stroke(); } else x.fillRect(ox + a * s, oy + b * s, w * s, Math.max(h * s, 3)); }
    x.fillStyle = '#ff4d6d'; x.fillRect(ox + st.goal[0] * s, oy + (st.goal[1] - 2.2) * s, 3, 2.2 * s); x.fillRect(ox + st.goal[0] * s, oy + (st.goal[1] - 2.2) * s, 1.5 * s, s); x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(ox + st.start[0] * s + s / 2, oy + (st.start[1] - 0.6) * s, s * 0.7, 0, 7); x.fill();
    return c;
  }

  // ------------------------------------------------------------------ setting up
  function busy() { const g = G(); if (!g) return 'The game is still loading'; if (window._storyMode && window._storyMode.isActive && window._storyMode.isActive()) return 'Finish or leave the story level first'; if (window._gtActive || window._srActive || window._ppOfficialPlay || (window.__obbyNet && window.__obbyNet.role) || (window.__smash && window.__smash.active)) return 'Leave the current mode first'; return ''; }
  function setup() {
    const no = !S && busy(); if (no) { say('🎉 ' + no); return; }
    const card = el('div', 'py-card'), head = el('div', 'py-head'); head.append(el('h2', '', 'Party mode'), btn('', '✕', () => { if (S) leave(); else close(); })); card.append(head, el('div', 'py-sub py-intro', 'Take something from the box, put it in the course, then everybody runs. If everyone finishes, nobody scores.'));
    card.append(el('div', 'py-lab', 'Stage')); const sts = el('div', 'py-stages'), sub = el('div', 'py-sub'); sub.style.margin = '6px 0 0'; card.append(sts, sub);
    const mine = S ? S.mineStage || { no: 'Leave the party to change this' } : ownStage(), list = [...R.STAGES, { id: 'random', icon: '🎲', name: 'Surprise me', desc: 'Any of them.' }, { id: 'mine', icon: '🧱', name: 'My course', desc: mine.no || 'The course in your builder.' + (mine.left > 0 ? ` ${mine.left} block${mine.left > 1 ? 's' : ''} that don't work in a party are left out.` : ''), st: mine.st }];
    // can your own course be done with the plain moves everybody has here? (looked for a little at a time)
    const tryMine = () => { if (mine.gen || mine.fits != null) { if (mine.fits === false) sub.textContent = NOWAY; return; } const c = R.open(mine.st); mine.gen = B.plan(R.course(c), c.start, { cap: 40000 }); const go = () => { const end = performance.now() + 10; let r; do { r = mine.gen.next(); } while (!r.done && performance.now() < end); if (!r.done) { if (sub.isConnected) setTimeout(go, 8); else mine.gen = null; return; } mine.gen = null; mine.fits = r.value.ok; if (!mine.fits && cfg.stage === 'mine') sub.textContent = NOWAY; }; setTimeout(go, 60); };
    const NOWAY = 'The rivals can\'t find a way to the goal here with a run and a double jump. You can still play it, but they won\'t get far.';
    if (!list.some(q => q.id === cfg.stage) || (cfg.stage === 'mine' && !mine.st)) cfg.stage = 'farm';
    for (const st of list) { const b = btn('py-st' + (cfg.stage === st.id ? ' on' : ''), '', () => { sub.textContent = st.desc; if (st.id === 'mine' && !st.st) return; cfg.stage = st.id; for (const q of sts.children) q.classList.toggle('on', q === b); if (st.id === 'mine') tryMine(); }); b.append(st.blocks || st.st ? stagePic(st.st || st) : el('div', 'q', st.icon), st.name); if (cfg.stage === st.id) sub.textContent = st.desc; sts.append(b); }
    card.append(el('div', 'py-lab', 'Players')); const who = el('div', 'py-who'); card.append(who); let start;
    const drawWho = () => {
      who.textContent = ''; const row = (c, face, name, about, btns) => { const d = el('div', 'py-p'), n = el('div', 'n', name); d.style.setProperty('--c', c); n.append(el('small', '', about)); d.append(face, n, ...btns); who.append(d); };
      const f0 = el('span', '', skinIcon(S ? S.stash.char : G().char)); f0.style.cssText = 'width:42px;text-align:center;font-size:22px'; row(COL[0], f0, 'You', 'Your own character', []);
      cfg.slots.forEach((k, i) => {
        const id = cfg.cast[i], sk = SKINS.find(q => q[0] === id), next = () => { cfg.slots[i] = KINDS[(KINDS.findIndex(q => q[0] === k) + 1) % KINDS.length][0]; drawWho(); };
        const face = btn('f', k === 'off' ? '＋' : sk[2], () => { if (k === 'off') { next(); return; } const free = SKINS.map(q => q[0]).filter(q => !cfg.cast.includes(q)), all = SKINS.map(q => q[0]), at = all.indexOf(id); cfg.cast[i] = free.sort((a, b) => ((all.indexOf(a) - at + 9) % all.length) - ((all.indexOf(b) - at + 9) % all.length))[0]; drawWho(); }); face.title = 'Change who it is';
        row(k === 'off' ? '#3a415c' : COL[i + 1], face, k === 'off' ? 'Empty' : k === 'friend' ? 'Friend' : sk[1], k === 'off' ? 'Tap to add a player' : k === 'friend' ? 'Takes turns on this phone' : R.CAST[id].about, [btn('l', KINDS.find(q => q[0] === k)[1], next)]);
      }); if (start) start.disabled = cfg.slots.every(k => k === 'off');
    };
    card.append(el('div', 'py-lab', 'House rules')); const rules = el('div', 'py-rules'); for (const q of R.RULES) { const b = btn('py-rule' + (cfg.rules.includes(q.id) ? ' on' : ''), q.name, () => { cfg.rules = cfg.rules.includes(q.id) ? cfg.rules.filter(z => z !== q.id) : [...cfg.rules, q.id]; b.classList.toggle('on', cfg.rules.includes(q.id)); }); b.append(el('small', '', q.about)); rules.append(b); } card.append(rules);
    const row = el('div', 'py-row py-foot'); row.append(el('span', 'py-sub', 'Play to')); for (const n of [10, 15, 25]) { const b = btn(cfg.target === n ? 'on' : '', String(n), () => { cfg.target = n; for (const q of row.querySelectorAll('button:not(.go)')) q.classList.toggle('on', q === b); }); row.append(b); }
    start = btn('go', 'Start', () => { keep(); begin(); }); start.style.marginLeft = 'auto'; row.append(start); drawWho(); card.append(row); full(card); if (cfg.stage === 'mine') tryMine(); const on = sts.querySelector('.on'); if (on) sts.scrollLeft = on.offsetLeft - sts.clientWidth / 2;
  }
  const skinIcon = id => (SKINS.find(s => s[0] === id) || [0, 0, '⭐'])[2];
  function ownStage() { const w = window._gameWorld; try { return R.fromTiles(w.tiles.values(), w.spawn, w.goal); } catch (e) { return { no: 'Your course can\'t be used here' }; } }
  function close() { if (root) { root.remove(); root = null; } }

  function begin() {
    const g = G(), again = S && S.stash, mineStage = S ? S.mineStage : ownStage(), st = cfg.stage === 'mine' && mineStage && mineStage.st ? mineStage.st : cfg.stage === 'random' ? R.STAGES[(rnd() * R.STAGES.length) | 0] : R.STAGES.find(s => s.id === cfg.stage) || R.STAGES[0];
    let stash = again || null;
    if (!stash) { const no = busy(); if (no) { close(); say('🎉 ' + no); return; } if (g.mode !== 'build') g.setMode('build'); try { stash = { json: g.exportLevel(), imported: !!window._levelIsImported, snap: window._srImportSnapshot, zoom: window._gameZoom || 1, char: g.char, camx: g.cam.x, camy: g.cam.y }; } catch (e) {} if (!stash || !stash.json) { close(); say('❌ Your course could not be put aside, so the party can\'t start'); return; } }
    // you keep your own character's looks. A rival who has your animal swaps with one nobody has
    const used = new Set([stash.char]), players = [{ kind: 'you', name: 'You', skin: stash.char, icon: skinIcon(stash.char) }]; let fr = 1;
    cfg.slots.forEach((k, i) => { if (k === 'off') return; let s = SKINS.find(q => q[0] === cfg.cast[i]); if (used.has(s[0])) s = SKINS.find(q => !used.has(q[0]) && !cfg.cast.some((z, j) => z === q[0] && cfg.slots[j] !== 'off')) || SKINS.find(q => !used.has(q[0])); used.add(s[0]); players.push({ kind: k === 'friend' ? 'friend' : 'cpu', skill: k, cast: s[0], mem: R.newMem(), name: k === 'friend' ? 'Friend ' + fr++ : s[1], skin: s[0], icon: s[2], slot: i + 1 }); });
    players.forEach((p, i) => { p.i = i; p.col = COL[p.slot || 0]; p.total = 0; p.segs = []; p.stat = R.newStat(); });
    S = { stash, mineStage, st, rules: new Set(cfg.rules), bub: [], job: null, c: R.open(st), players, round: 0, mood: 'open', phase: '', paths: [], t: 0, cam: null, ghost: null, runs: [], think: null }; puffs.length = 0;
    window._ppOfficialPlay = true; window._ppPaused = true; document.body.classList.add('pp-official', 'pp-party');
    PP.sky = { bgTop: st.sky[0], bgBot: st.sky[1], starColor: '#fff' }; hills = null;
    if (g.mode !== 'build') g.setMode('build'); if (window._fullDestroyWorld) window._fullDestroyWorld();
    if (g.char !== 'chicken') window.selectedCharacter = 'chicken';    // (the runs have no character's special moves; looks are drawn separately)
    PP.on = true; world(); g.setMode('play'); g.resetPlayer(); park();
    tune([523, 659, 784, 1047]); nextRound();
  }
  function leave() {
    const g = G(), o = S && S.stash; S = null; PP.on = PP.skin = PP.grid = false; close(); document.body.classList.remove('pp-official', 'pp-party', 'pp-run'); window._ppPaused = false;
    if (g && o) {
      g.player.respawnTimer = 0; g.setMode('build'); if (window._fullDestroyWorld) window._fullDestroyWorld(); g.importLevel(o.json); window._levelIsImported = o.imported; window._srImportSnapshot = o.imported ? o.snap : null;
      if (g.char !== o.char) window.selectedCharacter = o.char; window._gameZoom = o.zoom; g.resize(); g.resetPlayer(); g.cam.x = o.camx; g.cam.y = o.camy;
    }
    window._ppOfficialPlay = false; window.dispatchEvent(new Event('resize')); say('🎉 Back to your course');
  }
  function askLeave() {
    if (!S || document.getElementById('pyAsk')) return; const was = window._ppPaused; window._ppPaused = true; S.held = true;
    const f = el('div', 'py-full'), c = el('div', 'py-card'), row = el('div', 'py-row'); f.id = 'pyAsk'; c.style.width = 'min(340px,100%)'; row.style.justifyContent = 'center';
    row.append(btn('', 'Leave', leave), btn('go', 'Keep playing', () => { f.remove(); if (S) S.held = false; window._ppPaused = was; })); c.append(el('h2', '', 'Paused'), el('div', 'py-sub', 'Leaving ends the party. Your own course is safe and comes back.'), row); f.append(c); ui(false).append(f);
  }

  // the party's course into the game's world (fresh for every run: crumbled blocks and taken prizes are back)
  function world() {
    const g = G(), w = window._gameWorld, c = S.c; w.tiles.clear(); g.retile(); g.applyEdits([...c.tiles.entries()], [], { x: c.goal.x, y: c.goal.y, w: 1, h: 1 }, { x: c.start.x, y: c.start.y }, {}); w.checkpoint = null; PPG.ver++;
  }
  function park() { const p = G().player; p.respawnTimer = 1e9; p.vx = p.vy = 0; }

  // ------------------------------------------------------------------ rounds
  function top(extra) {
    const t = el('div', 'py-top'); for (const p of S.players) { const c = el('div', 'py-chip'); c.style.borderColor = p.col; chip(p, c, p.total); t.append(c); } t.append(btn('py-x', '⏸', askLeave)); ui().append(t);
    S.sayEl = el('div', 'py-say', extra || ''); root.append(S.sayEl);
  }
  function chip(p, c, text) { c.textContent = ''; c.append(p.icon, el('span', 'nm', p.name), ' ' + text); p.chip = c; }
  // what somebody says, over a spot in the course (or over whoever says it while they run)
  function talk(p, what, x, y, chance) { if (!S || p.kind !== 'cpu' || rnd() > (chance == null ? 1 : chance)) return; const text = R.line(p, what, rnd); if (!text) return; S.bub = S.bub.filter(b => b.p !== p); S.bub.push({ p, text, x, y, t: 1.7 }); }
  const human = p => p.kind !== 'cpu', humans = () => S.players.filter(human);
  function later(s, fn) { const me = S; me.wait = { t: s, fn }; }    // (counted in before(), so a pause holds it)
  function banner(text, sub) { const b = el('div', 'py-big', text); if (sub) b.append(el('div', 'py-sub', sub)); ui(false).append(b); return b; }

  function nextRound() {
    S.round++; S.phase = 'box'; document.body.classList.remove('pp-run'); PP.grid = false; window._ppPaused = true; view('all');
    S.order = S.players.slice().sort((a, b) => a.total - b.total || (S.round === 1 ? a.i - b.i : rnd() - 0.5)); S.players.forEach(p => { p.picks = []; }); if (S.rules.has('two')) S.order = [...S.order, ...S.order]; S.box = R.box(S.order.length + 2, S.mood, rnd); S.turn = 0; S.bub = [];
    const box = el('div', 'py-box'); S.boxTitle = el('h2'); const its = el('div', 'py-items'); S.boxEls = {};
    for (const id of S.box) { const it = R.item(id), b = btn('py-it', '', () => { const p = S.order[S.turn]; if (S.phase === 'box' && p && human(p) && !S.wait) pickItem(p, id); }); if (S.rules.has('mystery')) b.append(el('div', 'q', '?'), 'Who knows'); else fill(b, it); S.boxEls[id] = b; its.append(b); }
    box.append(S.boxTitle, its); full(box); tune([392, 523, 659]); pickTurn();
  }
  function fill(b, it) { b.textContent = ''; b.append(itemPic(it, 64), it.name, el('small', '', { plat: 'way across', trap: 'trap', mach: 'machine', bomb: 'clears 3 × 3', prize: '+2 if you bring it home' }[it.k])); }
  const taken = id => S.players.some(q => q.picks.includes(id));
  function pickTurn() {
    const p = S.order[S.turn]; if (!p) { S.boxTitle.textContent = 'Now build!'; later(0.5, () => { S.turn = 0; placeTurn(); }); return; }
    S.boxTitle.textContent = `Round ${S.round} · ` + (p.kind === 'you' ? 'Your pick' : p.kind === 'friend' ? `${p.icon} ${p.name}'s pick` : `${p.icon} ${p.name} is choosing`);
    if (!human(p)) later(0.45 + rnd() * 0.7, () => pickItem(p, S.rules.has('mystery') ? S.box.filter(id => !taken(id))[0] : R.choose(S.box.filter(id => !taken(id)), S.mood, rnd, p)));
  }
  function pickItem(p, id) {
    if (taken(id)) return; p.picks.push(id); const b = S.boxEls[id], m = el('b', '', p.icon); fill(b, R.item(id)); m.style.background = p.col; b.classList.add('gone'); b.append(m); tone(600 + 80 * S.turn, { dur: 0.1, vol: 0.07 }); S.turn++;
    later(S.rules.has('mystery') ? 0.7 : 0.25, pickTurn);
  }

  function placeTurn() {
    const p = S.order[S.turn]; if (!p) { runPhase(); return; }
    S.phase = 'place'; PP.grid = true; const it = R.item(p.picks[S.turn < S.players.length ? 0 : 1]), c = S.c; top(); view('all');
    const gh = S.ghost = { it, p, x: Math.round(c.area.x + c.area.w / 2), y: Math.round(c.area.y + c.area.h / 2) - 2, r: 0, why: '', ok: true };
    if (!human(p)) {
      // it looks the course over (the block drifts from place to place) while it makes up its mind
      S.sayEl.textContent = `${p.icon} ${p.name}: ${it.name}`; const A = c.area, L = R.LEVELS[p.skill], look = () => { gh.from = [gh.x, gh.y]; gh.to = { x: Math.round(A.x + A.w * (0.2 + rnd() * 0.6)), y: Math.round(A.y + A.h * (0.25 + rnd() * 0.45)) }; gh.t = 0; }; look(); gh.look = look;
      const t0 = S.t; S.job = { gen: decide(c, it, p, L), fn: s => {
        later(Math.max(0, 0.7 + rnd() * 0.5 - (S.t - t0)), () => {
          if (!s) { S.sayEl.textContent = `${p.icon} ${p.name} throws it away`; S.ghost = null; later(0.6, nextPlace); return; }
          gh.look = null; gh.r = s.r; gh.from = [gh.x, gh.y]; gh.to = s; gh.t = 0; later(0.7 + rnd() * 0.35, () => { gh.x = s.x; gh.y = s.y; talk(p, 'place', s.x + 0.5, s.y - 0.3, 0.45); drop(); }); });
      } }; return;
    }
    // drag anywhere: it moves as your finger does, so the finger isn't in the way. A tap jumps it there.
    const d = el('div', 'py-drag'); root.prepend(d); let from = null;
    const cell = e => { const g = G(), z = window._gameZoom || 1, r = document.getElementById('gameArea').getBoundingClientRect(); return [((e.clientX - r.left) / z + g.cam.x) / T, ((e.clientY - r.top) / z + g.cam.y) / T]; };
    const mid = () => { const q = it.k === 'bomb' ? [{ dx: 0, dy: 0 }] : it.cells(gh.r); return [Math.max(...q.map(a => a.dx)) / 2 + 0.5, Math.max(...q.map(a => a.dy)) / 2 + 0.5]; };
    const move = (x, y) => { const A = c.area; x = Math.max(A.x, Math.min(A.x + A.w - 1, x)); y = Math.max(A.y, Math.min(A.y + A.h - 1, y)); if (x === gh.x && y === gh.y) return; gh.x = x; gh.y = y; check(); };
    const check = () => { gh.why = R.problem(c, it, gh.x, gh.y, gh.r, false); gh.ok = !gh.why; ok.disabled = !gh.ok; S.sayEl.textContent = gh.why || `${p.kind === 'you' ? 'Place your' : p.icon + ' ' + p.name + ', place your'} ${it.name}`; };
    d.onpointerdown = e => { try { d.setPointerCapture(e.pointerId); } catch (x) {} from = { x: e.clientX, y: e.clientY, gx: gh.x, gy: gh.y, far: false }; };
    d.onpointermove = e => { if (!from) return; const z = (window._gameZoom || 1) * T, dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 9) from.far = true; if (from.far) move(Math.round(from.gx + dx / z), Math.round(from.gy + dy / z)); };
    d.onpointerup = e => { if (from && !from.far) { const q = cell(e), m = mid(); move(Math.round(q[0] - m[0]), Math.round(q[1] - m[1])); } from = null; }; d.onpointercancel = () => { from = null; };
    const acts = el('div', 'py-acts'), ok = btn('go', it.k === 'bomb' ? '💣 Boom' : '✓ Place', () => { const why = R.problem(c, it, gh.x, gh.y, gh.r, true); if (why) { gh.why = why; gh.ok = false; ok.disabled = true; S.sayEl.textContent = why; tone(160, { dur: 0.15, vol: 0.08 }); return; } drop(); });
    const turn = btn('', '⟳', () => { gh.r = (gh.r + 1) % it.turns; tone(700, { dur: 0.05, vol: 0.05 }); check(); });
    S.keys = { turn: it.turns > 1 ? () => turn.click() : null, ok: () => { if (!ok.disabled) ok.click(); }, by: (x, y) => move(gh.x + x, gh.y + y) };
    acts.append(btn('', '🗑', () => { S.ghost = null; S.keys = null; S.turn++; placeTurn(); })); if (it.turns > 1) acts.append(turn); acts.append(ok); root.append(acts); check();
  }
  // (in the first round nobody has run yet: they go by the obvious way across)
  function* decide(c, it, p, L) { if (!S.paths.length && !S.first) { const C = R.course(c); S.first = [B.perform(C, c.start, yield* B.plan(C, c.start, { cap: 30000 })).frames]; } return yield* R.spot(c, it, S.paths.length ? R.aims(p, S.players, S.paths) : S.first, rnd, { me: p.i, care: L.care }); }
  function nextPlace() { S.turn++; placeTurn(); }
  function drop() {
    const gh = S.ghost, it = gh.it; S.keys = null; R.place(S.c, it, gh.x, gh.y, gh.r, gh.p.i, S.rules.has('fast')); S.ghost = null; world(); park(); S.pop = it.k === 'bomb' ? null : { t: 0.4, cells: it.cells(gh.r).map(q => [gh.x + q.dx, gh.y + q.dy]), col: gh.p.col };
    if (it.k === 'bomb') { G().shake(12); tone(70, { type: 'sine', dur: 0.4, slide: 35, vol: 0.5 }); S.boom = { t: 0.5, x: gh.x + 0.5, y: gh.y + 0.5 }; } else tune([330, 494], 0.06);
    const a = root.querySelector('.py-acts'); if (a) a.remove(); later(0.45, nextPlace);
  }

  // ------------------------------------------------------------------ the runs
  function runPhase() {
    PP.grid = false; S.ghost = null; S.phase = 'ready'; S.runs = S.players.map(() => null); S.C = R.course(S.c); S.C.tiles.forEach(t => { delete t._bot; });
    const bots = S.players.filter(p => !human(p)); S.think = (function* () { for (const p of bots) S.runs[p.i] = yield* R.rival(S.c, S.C, p, rnd); })();
    S.queue = humans(); S.turn = 0; turnToRun();
  }
  function turnToRun() {
    const p = S.queue[S.turn]; S.runner = p; world(); G().resetPlayer(); park(); view('start'); PPG.clock = 0; window._ppPaused = true; S.phase = 'ready';
    if (humans().length > 1) { const c = el('div', 'py-card'); c.style.width = 'min(340px,100%)'; c.style.textAlign = 'center'; c.append(el('h2', '', `${p.icon} ${p.kind === 'you' ? 'Player 1' : p.name}, your run!`), el('div', 'py-sub', 'Pass the phone over. The others run beside you as you go.')); c.append(btn('go', 'Ready', count)); const f = full(c); f.style.background = 'rgba(8,8,24,.45)'; } else count();
  }
  function count() { top(); S.phase = 'count'; S.count = 3.2; S.shown = 0; document.body.classList.add('pp-run'); }
  function go() {
    const g = G(); g.resetPlayer(); g.player.respawnTimer = 0; PPG.reset(g.player); S.phase = 'run'; S.frames = []; S.end = null; S.dead = new Set(); S.bub = []; window._ppPaused = false; view('run');
    const b = banner('Go'); setTimeout(() => b.remove(), 550); tone(1047, { dur: 0.3, vol: 0.09 });
  }
  const tick = () => Math.round(PPG.clock * 60);
  function finish(won, by) {
    if (!S || S.phase !== 'run' || S.end) return; const p = G().player; S.end = { won, tick: tick(), by, prize: !!p._prize }; S.runs[S.runner.i] = { frames: S.frames, end: S.end }; puff(p.x + 0.36, p.y + 0.46, won ? '#ffd34d' : '#fff'); park();
    if (won) tune([659, 784, 1047, 1319], 0.08); else { G().shake(7); tone(220, { dur: 0.35, slide: 70, vol: 0.12 }); }
    const o = R.ownerOf(by); S.sayEl.textContent = won ? '🏁 Made it!' : by === 'time' ? '⏱ Out of time' : o == null ? '💥 Out!' : o === S.runner.i ? '🤦 Your own trap!' : `💥 ${S.players[o].icon} ${S.players[o].name}'s trap!`; if (!won && o != null && o !== S.runner.i) talk(S.players[o], 'got', p.x + 0.36, p.y - 0.4); S.watch = 0; document.body.classList.remove('pp-run');
    if (S.turn === S.queue.length - 1) { const a = el('div', 'py-acts'); a.append(btn('go', 'Skip', () => { S.watch = 99; })); root.append(a); }
  }
  // which placed trap was it? the one that said so, or the nearest dangerous thing
  function culprit() {
    const p = G().player, L = PPG.lastHit; if (L && L.owner !== undefined) return L; if (L) return L; let best = null, bd = 1.5;
    for (const t of S.C.tiles) { if (!/^(spike|thorn|blackhole|sawH|sawV|lava)$/.test(t.type)) continue; let x = t.x, y = t.y; if (t.type[0] === 's' && t.type[1] === 'a') { const n = (t.sawRange || 3); if (t.type === 'sawH') x = Math.max(t.x, Math.min(t.x + n, p.x)); else y = Math.max(t.y, Math.min(t.y + n, p.y)); } const d = Math.hypot(x + 0.5 - p.x - 0.36, y + 0.5 - p.y - 0.46); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  PP.die = text => { if (!S || S.phase !== 'run' || S.end) return; finish(false, culprit()); };
  PP.goal = () => { if (S && S.phase === 'run' && !S.end) finish(true, null); };
  PP.prize = () => { tune([988, 1319], 0.07); };

  function scoreUp() {
    S.phase = 'score'; window._ppPaused = true; park(); const res = S.runs.map(r => ({ won: r.end.won, tick: r.end.tick, by: R.ownerOf(r.end.by), prize: r.end.prize })), s = R.score(res, S.players.map(p => p.total));
    S.mood = s.why === 'easy' ? 'easy' : s.why === 'none' ? 'hard' : S.round < 2 ? 'open' : 'fair'; S.paths = S.runs.map(r => r.frames);
    const why = res.map((r, i) => r.won ? `Finished in ${(r.tick / 60).toFixed(1)}s` : r.by === i ? 'Caught in their own trap' : r.by != null ? `Caught in ${S.players[r.by].kind === 'you' ? 'your' : S.players[r.by].name + '\'s'} trap` : S.runs[i].end.by === 'time' ? 'Ran out of time' : S.runs[i].end.by === 'fall' ? 'Fell' : 'Didn\'t make it');
    S.players.forEach((p, i) => { const q = res[i], t = p.stat; if (q.won) { t.wins++; if (!t.best || q.tick < t.best) t.best = q.tick; if (q.prize) t.prizes++; } else { t.deaths++; if (q.by === i) t.own++; else if (q.by != null) S.players[q.by].stat.kills++; } if (p.mem) R.learn(p, S.c, S.runs[i]); });
    const card = el('div', 'py-card'), got = s.out.some(l => l.length); card.append(el('h2', '', s.why === 'easy' ? 'Too easy, no points' : s.why === 'none' ? (got ? 'Nobody made it' : 'Nobody made it, no points') : `Round ${S.round}`), el('div', 'py-sub', s.why === 'easy' ? 'Everyone finished. Somebody needs to put a trap in.' : s.why === 'none' ? 'A bomb or a bridge might help.' : `First to ${cfg.target} wins.`));
    const news = []; S.players.forEach((p, i) => { const row = el('div', 'py-sc'), bar = el('div', 'py-bar'), n = el('em', '', String(p.total)); bar.style.borderColor = p.col; row.append(el('span', '', p.icon + ' ' + p.name), bar, n); const seg = (q, isNew) => { const e = el('div', 'py-seg' + (isNew ? ' new' : '')); e.append(el('span', '', PNAME[q[0]])); e.style.width = Math.min(100, q[1] / cfg.target * 100) + '%'; e.style.background = PCOL[q[0]]; bar.append(e); return e; };
      p.segs.forEach(q => seg(q)); s.out[i].forEach(q => { p.segs.push(q); news.push([seg(q, true), p, q, n]); }); row.append(el('small', '', why[i])); row.children[3].style.gridColumn = '2 / 4'; card.append(row); });
    const after = S.players.map((p, i) => p.total + R.sum(s.out[i])), best = Math.max(...after), over = (best >= cfg.target && after.filter(v => v === best).length === 1) || S.round >= MAXR;
    const row = el('div', 'py-row'); row.style.justifyContent = 'flex-end'; const b = btn('go', over ? 'See who won' : 'Next round', () => { while (news.length) reveal(); over ? podium() : nextRound(); }); row.append(b); card.append(row); full(card);
    const reveal = () => { const q = news.shift(); if (!q) return; const [e, p, v, n] = q; e.classList.add('anim'); void e.offsetWidth; e.classList.remove('new'); p.total += v[1]; n.textContent = p.total; tone(500 + p.total * 30, { dur: 0.14, vol: 0.08 }); };
    const step = () => { if (news.length) { reveal(); later(0.38, step); } }; later(0.45, step);
  }
  function podium() {
    S.phase = 'end'; const l = S.players.slice().sort((a, b) => b.total - a.total), w = l[0], tie = l.filter(p => p.total === w.total).length > 1, card = el('div', 'py-card'); card.style.width = 'min(520px,100%)'; card.style.textAlign = 'center'; card.append(el('h2', '', tie ? 'It\'s a draw' : w.kind === 'you' ? 'You win the party!' : `${w.name} wins the party`));
    const pod = el('div', 'py-pod'); for (const p of l) { const d = el('div', p === w ? 'w' : ''); d.append(el('i', '', p.icon), p.name, el('div', 'py-sub', p.total + ' points')); pod.append(d); } card.append(pod); const aw = R.awards(S.players); if (aw.length) { const d = el('div', 'py-aw'); for (const a of aw) { const q = el('div', '', `${S.players[a.i].name}: ${a.text}`); q.prepend(el('b', '', a.icon + ' ' + a.name)); d.append(q); } card.append(d); } const row = el('div', 'py-row'); row.style.justifyContent = 'center'; row.append(btn('', 'Leave', leave), btn('', 'Change setup', setup), btn('go', 'Play again', begin)); card.append(row); full(card); tune([523, 659, 784, 1047, 1319], 0.12);
  }

  // ------------------------------------------------------------------ every frame
  const puffs = [];
  function puff(x, y, col) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; puffs.push({ x, y, vx: Math.cos(a) * (2 + rnd() * 4), vy: Math.sin(a) * (2 + rnd() * 4) - 1, t: 0.5, col }); } }
  function view(kind) {
    const g = G(), A = S.c.area, r = document.getElementById('gameArea'), W = r.clientWidth, H = r.clientHeight, fit = Math.min(W / ((A.w + 2) * T), H / ((A.h + 2.4) * T)); S.view = kind;
    const z = kind === 'run' || kind === 'start' ? Math.min(1.2, Math.max(fit, Math.min(W / (15 * T), H / (12 * T)))) : Math.max(fit, 0.46); if (Math.abs((window._gameZoom || 1) - z) > 0.001 || S.vw !== W || S.vh !== H) { S.vw = W; S.vh = H; window._gameZoom = z; g.resize(); } S.cam = null; look(1);
  }
  function look(k) {
    const g = G(), A = S.c.area, w = g.viewW / T, h = g.viewH / T; let x, y, f = null;
    if (S.view === 'all') f = S.ghost ? [S.ghost.x + 0.5, S.ghost.y + 0.5] : [A.x + A.w / 2, A.y + A.h / 2]; else if (S.phase === 'run' && !S.end) f = [g.player.x + 0.36 + g.player.vx * 0.12, g.player.y + 0.3]; else if (S.phase === 'run') { const q = leader(); f = q ? [q[0], q[1]] : S.cam ? null : [g.player.x, g.player.y]; } else f = [S.c.start.x, S.c.start.y - 1];
    if (!f) return; const lim = (v, a, len, size) => len + 2 <= size ? a + len / 2 - size / 2 : Math.max(a - 1, Math.min(a + len + 1 - size, v - size / 2)); x = lim(f[0], A.x, A.w, w); y = lim(f[1], A.y, A.h + 0.4, h);
    if (!S.cam || k === 1) S.cam = [x, y]; else { S.cam[0] += (x - S.cam[0]) * k; S.cam[1] += (y - S.cam[1]) * k; } g.cam.x = S.cam[0] * T; g.cam.y = S.cam[1] * T;
  }
  // after your run: the rival nearest the flag that is still going
  function leader() { const n = tick(); let b = null, bd = 1e9; for (const r of S.runs) if (r && r.frames && n < r.frames.length) { const q = r.frames[n], d = S.C.far(q[0], q[1]); if (d < bd) { bd = d; b = q; } } return b; }
  PP.before = dt => {
    if (!S || S.held) return; S.t += dt; if (S.pop && (S.pop.t -= dt) <= 0) S.pop = null; if (S.boom && (S.boom.t -= dt) <= 0) S.boom = null;
    for (let i = puffs.length; i--;) { const q = puffs[i]; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 9 * dt; if (q.t <= 0) puffs.splice(i, 1); }
    if (S.ghost && S.ghost.to) { const q = S.ghost; q.t = Math.min(1, q.t + dt / 0.6); const e = 1 - Math.pow(1 - q.t, 3); q.x = Math.round(q.from[0] + (q.to.x - q.from[0]) * e); q.y = Math.round(q.from[1] + (q.to.y - q.from[1]) * e); if (q.t >= 1 && q.look) q.look(); }
    if (window._ppPaused && (S.phase === 'place' || S.phase === 'count')) PPG.clock += S.phase === 'place' ? dt : 0;    // (traps show their moves while you build)
    for (const b of S.bub) b.t -= dt; S.bub = S.bub.filter(b => b.t > 0);
    if (S.job) { const end = performance.now() + 8; let r; do { r = S.job.gen.next(); } while (!r.done && performance.now() < end); if (r.done) { const f = S.job.fn; S.job = null; f(r.value); } }
    if (S.think) { const end = performance.now() + 9; let r; do { r = S.think.next(); } while (!r.done && performance.now() < end); if (r.done) S.think = null; }    // rivals work out their runs a little at a time
    if (S.wait && (S.wait.t -= dt) <= 0) { const f = S.wait.fn; S.wait = null; f(); if (!S) return; }
    if (S.phase === 'count') { S.count -= dt; if (S.count <= 0.2) { if (S.think) S.sayEl.textContent = 'The others are tying their shoes...'; else { S.sayEl.textContent = ''; const o = root.querySelector('.py-big'); if (o) o.remove(); go(); } } else { const n = Math.ceil(S.count - 0.2); if (n !== S.shown) { S.shown = n; const o = root.querySelector('.py-big'); if (o) o.remove(); banner(String(n)); tone(523, { dur: 0.12, vol: 0.07 }); } } }
    const r = document.getElementById('gameArea'); if (r && (r.clientWidth !== S.vw || r.clientHeight !== S.vh)) view(S.view);
    if (window._ppPaused && S) look(0.16);
  };
  PP.after = dt => {
    if (!S || S.phase !== 'run') return; const p = G().player, n = tick();
    if (!S.end) {
      const f = [p.x, p.y, p.vx, p.vy, (p.onGround ? 1 : 0) | (p.dashDir < 0 ? 2 : 0) | (p.isWallSliding ? 4 : 0)]; while (S.frames.length <= n) S.frames.push(f);
      if (p.y > S.c.area.killY) finish(false, PPG.lastHit && PPG.defs.glove && PPG.lastHit.type === 'glove' ? PPG.lastHit : 'fall'); else if (PPG.clock > LIMIT) finish(false, 'time');
    } else {
      park(); S.watch += dt; const more = S.turn < S.queue.length - 1, going = !more && S.runs.some(r => r && r.frames && n < r.frames.length);
      if (S.watch > (more ? 1.3 : going ? 14 : 1.3)) { S.turn++; if (more) turnToRun(); else scoreUp(); if (S) return; }
    }
    for (const q of S.players) if (q !== S.runner && S.runs[q.i] && q.chip) { const r = S.runs[q.i], out = n >= r.frames.length; if (out && !S.dead.has(q.i)) { S.dead.add(q.i); const e = r.frames[r.frames.length - 1]; if (e) puff(e[0] + 0.36, e[1] + 0.46, r.end.won ? '#ffd34d' : q.col); chip(q, q.chip, r.end.won ? '🏁' : '💀'); const ow = R.ownerOf(r.end.by); if (e) { if (r.end.won) talk(q, 'win', e[0] + 0.36, e[1] - 0.5, 0.7); else { talk(q, ow === q.i ? 'own' : 'die', e[0] + 0.36, e[1] - 0.4, 0.8); if (ow != null && ow !== q.i) talk(S.players[ow], 'got', e[0] + 0.36, e[1] - 1.5, 0.7); } } q.chip.classList.toggle('out', !r.end.won); tone(r.end.won ? 880 : 200, { dur: 0.12, vol: 0.04 }); } }
    look(0.14);
  };

  // ------------------------------------------------------------------ drawing
  let hills = null;
  PP.scene = (c, cam, vw, vh) => {    // far hills behind the course, moving slower than it
    if (!S) return; if (!hills) hills = [0, 1, 2].map(k => Array.from({ length: 40 }, (_, i) => Math.sin(i * 1.7 + k * 5) * 0.5 + Math.sin(i * 0.63 + k * 2) * 0.5));
    const dark = parseInt(S.st.sky[0].slice(1, 3), 16) < 80;
    for (let k = 0; k < 3; k++) { const f = 0.12 + k * 0.1, off = cam.x * f, base = vh * (0.62 + k * 0.12) - (cam.y - R.OY * T) * f * 0.5, st = 150; c.fillStyle = dark ? `rgba(10,8,40,${0.2 + k * 0.1})` : `rgba(40,90,90,${0.1 + k * 0.06})`; c.beginPath(); c.moveTo(0, vh); const i0 = Math.floor(off / st) - 1; let px = i0 * st - off, py = base + hills[k][((i0 % 40) + 40) % 40] * 45; c.lineTo(px, py); for (let i = i0 + 1; i * st - off < vw + st * 2; i++) { const x = i * st - off, y = base + hills[k][((i % 40) + 40) % 40] * 45; c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; } c.lineTo(vw + st * 2, vh); c.closePath(); c.fill(); }
  };
  function who(f, p, a) { const g = G(); PP.skin = true; const c = g.ctx; c.save(); c.globalAlpha = a; try { g.drawAs({ x: f[0], y: f[1], w: B.W, h: B.H, vx: f[2], vy: f[3], onGround: !!(f[4] & 1), dashDir: f[4] & 2 ? -1 : 1, isWallSliding: !!(f[4] & 4), isDashing: false, hpInvuln: 0, enemyKnockbackInvuln: 0, gravityFlipped: false, slashTimer: 0, char: p.skin }); } catch (e) {} PP.skin = false; c.restore();
    c.save(); const x = (f[0] + B.W / 2) * T - g.cam.x, y = f[1] * T - g.cam.y - 11; c.fillStyle = p.col; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.globalAlpha = Math.min(1, a + 0.2); c.beginPath(); c.moveTo(x - 7, y - 8); c.lineTo(x + 7, y - 8); c.lineTo(x, y + 2); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  PP.draw = (c, cam) => {
    if (!S) return; const g = G(), A = S.c.area, X = v => v * T - cam.x, Y = v => v * T - cam.y;
    // whose is it: a small coloured dot on everything placed
    if (S.phase !== 'run') { c.save(); for (const t of S.c.tiles.values()) if (t.owner != null) { c.fillStyle = S.players[t.owner].col; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(X(t.x) + 34, Y(t.y) + 6, 4.5, 0, 7); c.fill(); c.stroke(); } c.restore(); }
    c.save(); const ky = Y(A.killY), gr = c.createLinearGradient(0, ky - 50, 0, ky + 30); gr.addColorStop(0, 'rgba(255,60,80,0)'); gr.addColorStop(1, 'rgba(255,60,80,.55)'); c.fillStyle = gr; c.fillRect(0, ky - 50, g.viewW, g.viewH - ky + 60 > 0 ? g.viewH - ky + 60 : 0); c.restore();
    if (S.phase === 'place') { c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.setLineDash([8, 7]); c.strokeRect(X(A.x), Y(A.y), A.w * T, A.h * T); c.setLineDash([]); c.fillStyle = 'rgba(255,90,90,.16)'; const sx = Math.floor(S.c.start.x); c.fillRect(X(sx - 2), Y(S.c.start.y - 3), 5 * T, 3 * T); c.fillRect(X(S.c.goal.x - 1), Y(S.c.goal.y - 1), 3 * T, 2 * T); c.restore(); }
    const n = tick(); if (S.phase === 'run') { for (const p of S.players) { const r = S.runs[p.i]; if (p === S.runner && !S.end) continue; if (!r || !r.frames || !r.frames.length) continue;
        if (n < r.frames.length) { const f = r.frames[n]; who(f, p, S.end ? 1 : 0.72); if (f[4] & 8) PPG.prizeArt(c, X(f[0] + 0.36), Y(f[1] - 0.75), 0.55, S.t); }
        else if (r.end.won) { who([S.c.goal.x + 0.14 + (p.i - 1.5) * 0.55, S.c.goal.y + 1 - B.H - Math.abs(Math.sin(S.t * 5 + p.i)) * 0.45, 0, 0, 1 | (p.i & 1 ? 2 : 0)], p, S.end ? 1 : 0.72); } }
      const P = g.player; if (!S.end) { who([P.x, P.y, P.vx, P.vy, (P.onGround ? 1 : 0) | (P.dashDir < 0 ? 2 : 0) | (P.isWallSliding ? 4 : 0)], S.runner, 1); if (P._prize) PPG.prizeArt(c, X(P.x + 0.36), Y(P.y - 0.75), 0.55, S.t); } }
    else if (S.phase === 'ready' || S.phase === 'count' || S.phase === 'place') S.players.slice().sort((a, b) => (a === S.runner) - (b === S.runner)).forEach(p => { if (p !== S.runner || S.phase === 'place') who([S.c.start.x - B.W / 2 + (p.i - (S.players.length - 1) / 2) * 0.5, S.c.start.y - B.H, 0, 0, 1], p, 0.8); else who([S.c.start.x - B.W / 2, S.c.start.y - B.H, 0, 0, 1], p, 1); });
    const q = S.ghost; if (q) {
      const a = 0.72 + Math.sin(S.t * 7) * 0.14, cells = q.it.k === 'bomb' ? [] : q.it.cells(q.r); c.save(); c.globalAlpha = a; for (const e of cells) { const t = Object.assign({ w: 1, h: 1, t: 0, active: true, id: 'ghost' }, e, { x: q.x + e.dx, y: q.y + e.dy }); g.drawTile(t); const d = PPG.defs[t.type]; if (d && d.fx) { c.save(); c.translate(X(t.x), Y(t.y)); d.fx(c, t, PPG.clock, window._gameWorld.tiles); c.restore(); } }
      c.globalAlpha = 1; c.lineWidth = 3; c.strokeStyle = q.ok ? q.p.col : '#ff4d4d'; for (const e of cells.length ? cells : [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => ({ dx: x, dy: y })))) { c.fillStyle = q.ok ? 'rgba(255,255,255,.08)' : 'rgba(255,60,60,.35)'; c.fillRect(X(q.x + e.dx), Y(q.y + e.dy), T, T); c.strokeRect(X(q.x + e.dx) + 1.5, Y(q.y + e.dy) + 1.5, T - 3, T - 3); } if (!cells.length) { c.font = '30px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💣', X(q.x + 0.5), Y(q.y + 0.5)); } c.restore();
    }
    if (S.pop) { c.save(); const k = S.pop.t / 0.4; c.globalAlpha = k; c.strokeStyle = S.pop.col; c.lineWidth = 5 * k; for (const e of S.pop.cells) { const o = (1 - k) * 14; c.strokeRect(X(e[0]) - o, Y(e[1]) - o, T + o * 2, T + o * 2); } c.restore(); }
    if (S.boom) { c.save(); const k = 1 - S.boom.t / 0.5; c.globalAlpha = 1 - k; c.fillStyle = '#ffb347'; c.beginPath(); c.arc(X(S.boom.x), Y(S.boom.y), 20 + k * 90, 0, 7); c.fill(); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(X(S.boom.x), Y(S.boom.y), 10 + k * 50, 0, 7); c.fill(); c.restore(); }
    c.save(); for (const p of puffs) { c.globalAlpha = Math.min(1, p.t * 3); c.fillStyle = p.col; c.beginPath(); c.arc(X(p.x), Y(p.y), 5, 0, 7); c.fill(); } c.restore(); bubbles(c, X, Y, g);
  };

  function bubbles(c, X, Y, g) {
    c.save(); c.font = '700 13px system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
    for (const b of S.bub) { const t = b.p.icon + ' ' + b.text, w = c.measureText(t).width + 18, x = Math.max(w / 2 + 4, Math.min(g.viewW - w / 2 - 4, X(b.x))), y = Math.max(70, Y(b.y) - 24); c.globalAlpha = Math.min(1, b.t * 4); c.fillStyle = '#f7f8fc'; c.beginPath(); c.roundRect(x - w / 2, y - 13, w, 26, 8); c.fill(); c.beginPath(); c.moveTo(x - 5, y + 12); c.lineTo(x + 5, y + 12); c.lineTo(x, y + 19); c.fill(); c.fillStyle = b.p.col; c.fillRect(x - w / 2 + 6, y + 9, w - 12, 2); c.fillStyle = '#1b2032'; c.fillText(t, x, y - 1); }
    c.restore();
  }

  // ------------------------------------------------------------------ keys, leaving the app, the way in
  window.addEventListener('keydown', e => {
    if (!S || !e.key) return; const k = e.key.toLowerCase();
    if (k === 'escape') { e.stopImmediatePropagation(); e.preventDefault(); askLeave(); return; }
    if (S.phase === 'place' && S.keys && !S.held) { const m = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k]; if (m) S.keys.by(m[0], m[1]); else if (k === 'r' && S.keys.turn) S.keys.turn(); else if (k === 'enter' || k === ' ') S.keys.ok(); else return; e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (k === 'e' || k === 'r' || S.phase !== 'run') e.stopImmediatePropagation();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && (S.phase === 'run' || S.phase === 'count')) askLeave(); });
  function addButtons() {
    const reset = document.getElementById('clearBtn'); if (!reset) { setTimeout(addButtons, 300); return; }
    const b = el('button', '', '🎉 Party mode'); b.type = 'button'; b.id = 'obPartyBtn'; b.onclick = setup;
    reset.insertAdjacentElement('afterend', b);
  }
  addButtons();
  // tell people it is here, until they have opened it once
  setTimeout(() => { const g = G(); try { if (g && g.mode === 'build' && !busy() && !S && !localStorage.getItem('obbyParty1')) say('🎉 NEW: Party mode! Build a trap, run the course, betray your friends. Plus pieces, traps, machines and 🎛️ Tune in the block list.'); } catch (e) {} }, 7000);
  PP.open = setup; PP.leave = leave; PP.__test = () => { world(); top(); go(); };   // (straight into a run on S.c, for tests)
  Object.defineProperty(PP, 'state', { get: () => S });
})();
