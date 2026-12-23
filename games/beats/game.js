/* Beat Buddies: your songs, their clips, the move maker, the tour's screens and the fight. The rules are in core.js, the tour's in run.js. */
(function(){
'use strict';
var B = window.Beats, R = window.BeatRun, M = B.M, $ = function(id){ return document.getElementById(id); };
var P = (function(){ try { return window.parent && window.parent !== window ? window.parent : null; } catch(e){ return null; } })(), API = P && P.__ppApi;
var MAX = 5, MIN = .4;                                                      // a clip's length in seconds
function lsJ(k, d){ try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch(e){ return d; } }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
function mmss(s){ s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
function cut(s, n){ s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '\u2026' : s; }
function show(id){ document.querySelectorAll('.scr').forEach(function(s){ s.classList.toggle('on', s.id === id); }); }
function busy(t){ $('busy').classList.toggle('on', !!t); $('btxt').textContent = t || ''; }
function ask(html){ $('ovb').innerHTML = html || ''; $('ov').classList.toggle('on', !!html); }
function tell(t){ ask('<b>' + esc(t) + '</b><button class="big" data-close>OK</button>'); }
$('ov').addEventListener('click', function(e){ if (e.target.closest('[data-close]')) ask(); });
function types(ty, st){ var t = B.TYPE[ty]; return '<span class="ty" data-ty="' + ty + '" style="--c:' + t.c + '"><i>' + t.n + '</i>' + (st ? '<i class="sty">' + B.STYLE[st].n + '</i>' : '') + '</span>'; }
// The ring of types with one of them picked out: green is what it is strong against, red what it is weak to
document.addEventListener('click', function(e){ var x = e.target.closest('.who .ty, .stw .ty'); if (x) sheet(ring(x.dataset.ty)); });
function ring(ty){
  return '<div class="mring">' + B.LOOP.map(function(k, i){ var a = (135 + i * -45) * Math.PI / 180, e = B.eff(ty, k), T = B.TYPE[k]; return '<i class="' + (k === ty ? 'me' : e > 1 ? 'g' : e < 1 ? 'b' : '') + '" style="--c:' + T.c + ';left:' + (50 + 38 * Math.cos(a)).toFixed(1) + '%;top:' + (50 - 40 * Math.sin(a)).toFixed(1) + '%">' + T.n + '</i>'; }).join('') + '</div><p class="sub"><span class="g">Green</span>: ' + B.TYPE[ty].n + ' moves hit it harder. <span class="w">Red</span>: they do less.</p>';
}

// ---------------- the save ----------------
var KEY = 'ppBeatBuddies1', S = lsJ(KEY, null) || {}; S.b = S.b || {}; S.w = S.w || 0; S.l = S.l || 0; S.st = S.st || 0; S.lv = S.lv == null ? 1 : S.lv;
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){ tell('This phone\u2019s storage for the app is full, so the change could not be saved.'); } }

// ---------------- songs ----------------
function songs(){ return API ? API.tracks().filter(function(t){ return t && !t.stem && t.kind !== 'video' && t.dbId != null && t.url && !t.remoteUrl && !t.cueOf && t.cueStart == null && !(t.duration > 900); }) : []; }
function byId(id){ return songs().filter(function(t){ return String(t.dbId) === String(id); })[0] || null; }
function art(t){ try { return P.__ppThumbSrc ? P.__ppThumbSrc(t) : t.artUrl; } catch(e){ return t.artUrl || null; } }
function setArt(el, t){ var u = t && art(t); el.style.backgroundImage = u ? 'url("' + String(u).replace(/"/g, '%22') + '")' : ''; el.textContent = u ? '' : '\u266A'; }
function artist(t){ return t.artist && t.artist !== '-' ? t.artist : ''; }

// What each song is: from its tags, and from Sound Search's 42 emotion scores where it has heard the song. Everything is measured
// against the rest of the library, or a library of one style would be all one type.
var EMO = { anger:[2, 28], joy:[15, 21], sad:[33, 29, 18], tender:[0, 23, 38], eerie:[19], might:[4, 39, 31], dream:[25, 30, 27], calm:[32, 10], tense:[13], play:[1, 37] }, AR = 40, VA = 41;
var THEME = { anger:/heavy|action/, joy:/happy|fun|upbeat|summer|positive/, sad:/sad|melanchol|emotional/, tender:/love|romantic|soft|ballad/, eerie:/dark|deep/, might:/epic|powerful|trailer|uplifting/, dream:/dream|space|soundscape/, calm:/calm|relax|meditat/, tense:/drama/, play:/funny|groovy|game|children|sexy/ };
// instruments, by the names the tagger's two models give them
var INS = { gtr:/^(electric ?guitar|guitar)$|distort/i, aco:/(acoustic|classical|steel) ?guitar|banjo|ukulele|mandolin|sitar|strum|plucked/i, pno:/piano|keyboard|rhodes|harpsichord|clavinet/i, str:/string section|^strings|violin|viola|cello|orchestra|double ?bass|pizzicato/i, brs:/brass|horn|trumpet|trombone|sax|clarinet|flute|oboe|wind instr/i,
  syn:/synth|sampler|computer|^pad$|drum ?machine|theremin|scratching/i, drm:/drum|percussion|^beat$|bongo|cymbal|snare|hi-hat|tabla|tambourine|timpani|rimshot|maraca/i, bas:/^(acoustic ?)?bass( ?guitar)?$/i, bel:/bell|chime|glocken|vibraphone|marimba|mallet|gong|^harp$|singing bowl|steelpan/i, org:/organ|accordion|harmonica|bagpipe/i };
function players(l){ var o = {}; for (var k in INS) { o[k] = 0; l.forEach(function(x){ if (INS[k].test(x[0])) o[k] = Math.max(o[k], x[1] / 100); }); } return o; }
var LIB = null, Z = null, READ = null, IB = null;
function pct(list){ var a = list.filter(function(x){ return x != null; }).sort(function(x, y){ return x - y; }); return function(x){ if (x == null || a.length < 2) return .5; var lo = 0, eq = 0; a.forEach(function(y){ if (y < x) lo++; else if (y === x) eq++; }); return (lo + eq / 2) / a.length; }; }
function mean(a){ return a.reduce(function(x, y){ return x + y; }, 0) / (a.length || 1); }
async function study(){
  var tags = {}, emo = {}; try { tags = P.PPVocals.loadTags() || {}; } catch(e){} try { if (P.PPSound && P.PPSound.emotions) emo = await P.PPSound.emotions(); } catch(e){}
  var L = songs().map(function(t){ return { t:t, id:String(t.dbId), c:tags[t.dbId] || null, h:emo[t.dbId] || null }; }).filter(function(s){ return s.c && (s.c.bpm || s.c.hd) || s.h; });
  var H = L.filter(function(s){ return s.h; }); Z = null;
  if (H.length) Z = H[0].h.map(function(_, k){ if (H.length < 8) return [.3, .3]; var a = H.map(function(s){ return s.h[k]; }), m = mean(a); return [m, Math.sqrt(mean(a.map(function(x){ return (x - m) * (x - m); }))) || 1]; });
  var hd = function(s, k){ return s.c && s.c.hd && s.c.hd[k] != null ? s.c.hd[k] : null; };
  var R = {}; ['happy', 'sad', 'relaxed', 'aggressive', 'party', 'acoustic', 'electronic', 'danceable'].forEach(function(k){ R[k] = pct(L.map(function(s){ return hd(s, k); })); });
  var rb = pct(L.map(function(s){ return s.c && s.c.bpm; })), rd = pct(L.map(function(s){ return s.t.duration || s.c && s.c.d || null; })), rv = pct(L.map(function(s){ return s.c && s.c.v; }));
  R.bpm = rb; READ = function(c, z, bpm){                                    // tags and emotion scores (either may be missing) -> energy, brightness, moods
    var hv = function(k){ return c && c.hd && c.hd[k] != null ? c.hd[k] : null; }, g = function(k){ return R[k](hv(k)); }, abs = function(k){ var x = hv(k); return x == null ? .5 : x / 100; }, mn = c && c.key ? (/minor/i.test(c.key) ? -.05 : .05) : 0;
    var a = .5 + ((g('aggressive') + g('party') + g('danceable') * .5 + rb(bpm) * .8 - g('relaxed') * 1.2) - 1.05) * .3 + (abs('party') + abs('aggressive') - 2 * abs('relaxed')) * .1;
    var v = .5 + (g('happy') - g('sad')) * .33 + (abs('happy') - abs('sad')) * .17 + mn - (g('aggressive') - .5) * .3 - Math.max(0, abs('aggressive') - .5) * .2;   // angry is dark too, not only sad
    ((c && c.hm || {}).theme || []).slice(0, 3).forEach(function(x){ if (/dark|sad|melanchol|heavy|drama/.test(x[0])) v -= .05; else if (/happy|summer|fun|upbeat|positive|children|uplifting|hopeful/.test(x[0])) v += .05; });
    if (z) { var za = 1 / (1 + Math.exp(-1.4 * z[AR])), zv = 1 / (1 + Math.exp(-1.4 * z[VA])); a = c ? (a + za) / 2 : za; v = c ? (v + zv) / 2 : zv; }
    var q = function(k){ return (g(k) - .5) * 3; }, m = { anger:q('aggressive'), joy:q('happy') * .7 + q('party') * .4, sad:q('sad'), tender:(q('relaxed') + q('acoustic')) / 2, eerie:-q('happy') * .4, might:0, dream:q('electronic') * .2 + q('relaxed') * .3, calm:q('relaxed'), tense:q('aggressive') * .4 - q('relaxed') * .3, play:q('party') * .5 + q('danceable') * .4 };
    ((c && c.hm || {}).theme || []).slice(0, 4).forEach(function(x){ for (var k in THEME) if (THEME[k].test(x[0])) m[k] += .7; });
    if (z) { var mz = moods(z); B.MOODS.forEach(function(k){ m[k] = c ? m[k] * .4 + mz[k] * .8 : mz[k]; }); }
    return { a:a, v:v, m:m };
  };
  IB = {}; var T = L.filter(function(s){ return s.c && s.c.in && s.c.in.length; }).map(function(s){ return players(s.c.in); });
  for (var gk in INS) IB[gk] = T.length ? mean(T.map(function(o){ return o[gk]; })) : .3;   // how common each instrument is here: drums in every song say nothing
  L.forEach(function(s){
    var g = function(k){ return R[k](hd(s, k)); }, bpm = rb(s.c && s.c.bpm), z = s.h && Z ? s.h.map(function(x, k){ return (x - Z[k][0]) / Z[k][1]; }) : null, rd1 = READ(s.c, z, s.c && s.c.bpm), a = rd1.a, v = rd1.v, m = rd1.m; s.z = z;
    s.a = B.clamp(a, 0, 1); s.v = B.clamp(v, 0, 1); s.type = B.typeOf(s.a, s.v);
    s.m = m; s.tag = s.c ? READ(s.c, null, s.c.bpm).m : null; s.pick = z ? moods(z) : null; s.bpm = s.c && s.c.bpm || 0;
    s.raw = { hp:rd(s.t.duration || s.c && s.c.d || null), pow:(g('aggressive') + s.a) / 2, grd:(g('electronic') + g('party')) / 2, sol:(Math.max(g('sad'), g('happy')) + rv(s.c && s.c.v)) / 2, spi:(g('relaxed') + g('acoustic')) / 2, spd:bpm }; s.st = B.stats(s.raw);
    s.crit = g('danceable') * 6;
  });
  var stl = B.styles(L); L.forEach(function(s, i){ var b = S.b[s.id]; if (b && !b.sty) b.sty = stl[i]; s.style = b && B.STYLE[b.sty] ? b.sty : stl[i]; s.st = B.stats(s.raw, s.style); });   // a song that has been played keeps its style as the library grows
  LIB = L; return L;
}
function moods(z){ var o = {}; for (var k in EMO) o[k] = mean(EMO[k].map(function(i){ return z[i]; })); return o; }
function info(id){ return LIB && LIB.filter(function(s){ return s.id === String(id); })[0] || null; }

// ---------------- lyrics ----------------
function toks(s){ return String(s).toLowerCase().replace(/[\u2019']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean); }
// Every word with when it is sung. x: 1 when that word was timed itself, 0 when it is spread out over its line.
function lyrics(id){
  var raw = String(lsJ('playerLyricsV1', {})[id] || ''), sub = lsJ('playerSubtitles', {})[id], lines = [], off = 0, m;
  if ((m = /\[offset:\s*([-+]?\d+)\s*\]/i.exec(raw))) off = m[1] / 1000;
  var sec = function(a, b, c){ return Math.max(0, +a * 60 + +b + (c ? +('0.' + c) : 0) - off); };
  raw.split(/\r?\n/).forEach(function(l){
    var re = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g, at = [], k; while ((k = re.exec(l))) at.push(sec(k[1], k[2], k[3])); if (!at.length) return;
    var body = l.replace(re, '').trim(), ws = [], end = null;
    if (/<\d+:\d+/.test(body)) { var t = null; body.split(/(<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>)/).forEach(function(p){ var g = /^<(\d+):(\d+)(?:[.:](\d+))?>$/.exec(p); if (g) { t = sec(g[1], g[2], g[3]); end = t; return; } p.trim().split(/\s+/).filter(Boolean).forEach(function(w, i){ ws.push([w, i ? null : t]); end = null; }); }); body = ws.map(function(w){ return w[0]; }).join(' '); }
    if (body) at.forEach(function(s, i){ lines.push({ s:s, e:i || end == null ? null : end, text:body, w:i || !ws.length ? null : ws }); });
  });
  if (lines.length < 2 && sub) { var c = Array.isArray(sub) ? sub.map(function(x){ return [x.start, x.end, x.text]; }) : sub.c || []; lines = c.map(function(q){ return { s:+q[0], e:+q[1], text:String(q[2] || '').trim(), w:null }; }).filter(function(q){ return q.text && isFinite(q.s); }); }
  lines.sort(function(a, b){ return a.s - b.s; });
  var W = []; lines.forEach(function(l, i){
    var nx = lines[i + 1] ? lines[i + 1].s : l.s + 6, ws = l.w || l.text.split(/\s+/).map(function(w){ return [w, null]; }), sz = ws.map(function(w){ return w[0].length + 2; }), tot = mean(sz) * sz.length;
    var e = l.e != null && l.e > l.s ? l.e : Math.min(nx > l.s ? nx : l.s + 6, l.s + .25 + tot * .085), pos = 0; l.e = e; l.i0 = W.length;
    ws.forEach(function(w, k){ var est = l.s + (e - l.s) * pos / tot; pos += sz[k]; W.push({ w:w[0], n:toks(w[0]).join(''), t:w[1] != null ? w[1] : est, x:w[1] != null ? 1 : 0, l:i }); });
    l.i1 = W.length;
    for (var k = l.i0; k < l.i1; k++) W[k].e = k + 1 < l.i1 ? Math.max(W[k].t + .08, W[k + 1].t) : Math.max(W[k].t + .15, Math.min(e, W[k].t + .9));
  });
  W.forEach(function(w, i){ w.nx = W[i + 1] ? W[i + 1].t : Infinity; });
  return { L:lines, W:W.filter(function(w){ return w.n; }), plain:!lines.length && !!raw.trim() };
}
function spanOf(ws, text){ return { s:ws[0].t, e:ws[ws.length - 1].e, nx:ws[ws.length - 1].nx, sure:ws[ws.length - 1].x, ts:ws.map(function(w){ return w.t; }), exact:ws.every(function(w){ return w.x; }), text:text || ws.map(function(w){ return w.w; }).join(' ') }; }
function find(ly, q){
  var t = toks(q), W = ly.W, out = [], i, k; if (!t.length || !W.length) return out;
  for (i = 0; i + t.length <= W.length; i++) { for (k = 0; k < t.length; k++) if (k === t.length - 1 ? W[i + k].n.indexOf(t[k]) !== 0 : W[i + k].n !== t[k]) break; if (k === t.length) { out.push(spanOf(W.slice(i, i + k))); i += k - 1; } }
  if (!out.length && t.length > 1) ly.L.map(function(l){ var a = toks(l.text), n = t.filter(function(x){ return a.indexOf(x) >= 0; }).length; return [n / Math.max(t.length, a.length * .6), l]; }).filter(function(x){ return x[0] >= .5; }).sort(function(a, b){ return b[0] - a[0]; }).slice(0, 5).forEach(function(x){ var ws = W.filter(function(w){ return ly.L[w.l] === x[1]; }); if (ws.length) { var s = spanOf(ws, x[1].text); s.near = 1; out.push(s); } });
  return out.slice(0, 12);
}
// the lines worth shouting: short and repeated first, no line twice
function hooks(ly, n, parts){
  var by = {}; ly.L.forEach(function(l, i){ var k = toks(l.text).join(' '); if (!k) return; (by[k] = by[k] || { n:0, i:i, k:k }).n++; });
  return Object.keys(by).map(function(k){ var h = by[k], w = k.split(' ').length; h.s = Math.min(4, h.n) * 1.2 - Math.abs(w - 4) * .35 - (w < 2 ? 1 : 0) + B.hash(k) * .6; if (parts) ly.L.some(function(l, i){ if (toks(l.text).join(' ') !== k || !within(parts, l.s)) return false; h.i = i; h.s += 50; return true; }); return h; }).sort(function(a, b){ return b.s - a.s; }).slice(0, n)
    .map(function(h){ var W = ly.W.filter(function(w){ return w.l === h.i; }); return W.length ? spanOf(W, ly.L[h.i].text) : null; }).filter(Boolean);
}

// ---------------- sound ----------------
var cx = null, out = null, now = null;
function ctx(){ if (!cx) { cx = new (window.AudioContext || window.webkitAudioContext)(); out = cx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(cx.destination); } if (cx.state === 'suspended') cx.resume(); return cx; }
var HOP = .02;
async function open(t){                                                     // the whole song decoded, with its loudness every 20 ms
  var ab = await (await fetch(t.url)).arrayBuffer(), buf = await ctx().decodeAudioData(ab), sr = buf.sampleRate, n = Math.floor(buf.duration / HOP), h = Math.round(sr * HOP), a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a, env = new Float32Array(n);
  for (var i = 0; i < n; i++) { var s = 0, c = 0; for (var j = i * h, z = Math.min(a.length, j + h); j < z; j += 4) { var x = (a[j] + b[j]) / 2; s += x * x; c++; } env[i] = Math.sqrt(s / (c || 1)); }
  var tot = Math.sqrt(mean(Array.from(env, function(x){ return x * x; }))) || 1e-4;
  if (!(buf.duration > 1) || tot < 1e-4) throw new Error('There is no sound in this file.');
  return { t:t, buf:buf, env:env, rms:tot, dur:buf.duration };
}
function slice(so, s, e){                                                   // a clip, cut out with soft edges and brought to an even loudness
  var sr = so.buf.sampleRate, i0 = Math.max(0, Math.floor(s * sr)), n = Math.min(so.buf.length - i0, Math.ceil((e - s) * sr)), nc = Math.min(2, so.buf.numberOfChannels), r = 0, ch = [];
  for (var c = 0; c < nc; c++) { var d = so.buf.getChannelData(c).slice(i0, i0 + n), fi = Math.floor(sr * .008), fo = Math.floor(sr * .05), i; for (i = 0; i < fi && i < n; i++) d[i] *= i / fi; for (i = 0; i < fo && i < n; i++) d[n - 1 - i] *= i / fo; for (i = 0; i < n; i += 8) r += d[i] * d[i]; ch.push(d); }
  r = Math.sqrt(r / (nc * n / 8)) || .01; var g = B.clamp(.17 / r, .4, 3);
  return { sr:sr, ch:ch.map(function(d){ var o = new Int16Array(n); for (var i = 0; i < n; i++) o[i] = B.clamp(d[i] * g, -1, 1) * 32767; return o; }) };
}
function bufOf(cl){ var b = ctx().createBuffer(cl.ch.length, cl.ch[0].length, cl.sr); cl.ch.forEach(function(d, c){ var f = b.getChannelData(c); for (var i = 0; i < f.length; i++) f[i] = d[i] / 32767; }); return b; }
function hush(){ if (now) { try { now.g.gain.setTargetAtTime(0, cx.currentTime, .03); now.n.stop(cx.currentTime + .15); } catch(e){} now = null; } }
function sound(buf){ hush(); try { if (API) API.pause(); } catch(e){} var c = ctx(), n = c.createBufferSource(), g = c.createGain(); n.buffer = buf; n.connect(g); g.connect(out); n.start(); var me = now = { n:n, g:g }; n.onended = function(){ if (now === me) now = null; }; var l = c.outputLatency; return l > 0 && l < .6 ? l * 1000 : 0; }   // some phones report a delay of minutes, and the move would sit there in silence
document.addEventListener('visibilitychange', function(){ if (document.hidden) hush(); });

// saved clips, so your Beat is ready without decoding its song again
var dbp = null;
function db(){ return dbp || (dbp = new Promise(function(res, rej){ var r = indexedDB.open('ppBeats', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('clips'); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ dbp = null; rej(r.error); }; })); }
function store(mode, fn){ return db().then(function(d){ return new Promise(function(res, rej){ var tx = d.transaction('clips', mode), r = fn(tx.objectStore('clips')); tx.oncomplete = function(){ res(r && r.result); }; tx.onerror = tx.onabort = function(){ rej(tx.error); }; }); }); }
function ck(id, mv){ return id + '|' + mv.s.toFixed(2) + '|' + mv.e.toFixed(2); }
async function keep(id, mvs, so){
  try {
    var want = mvs.map(function(q){ return ck(id, q); }), have = await store('readonly', function(o){ return o.getAllKeys(IDBKeyRange.bound(id + '|', id + '|\uffff')); });
    await store('readwrite', function(o){ have.forEach(function(k){ if (want.indexOf(k) < 0) o.delete(k); }); mvs.forEach(function(q, i){ if (have.indexOf(want[i]) < 0) o.put(slice(so, q.s, q.e), want[i]); }); });
  } catch(e){ console.warn('clips not saved', e); }                         // they are cut from the song again when needed
}
async function clipsOf(t, mvs, so){
  var id = String(t.dbId), got = null;
  if (!so) { try { got = []; for (var i = 0; i < mvs.length; i++) got.push(await store('readonly', (function(k){ return function(o){ return o.get(k); }; })(ck(id, mvs[i])))); if (got.some(function(x){ return !x || !x.ch; })) got = null; } catch(e){ got = null; } }
  if (!got) { var fresh = !so; so = so || await open(t); got = mvs.map(function(q){ return slice(so, q.s, q.e); }); if (fresh && S.b[id]) keep(id, all(id), so); }
  return got.map(bufOf);
}

// ---------------- what a clip sounds like ----------------
// Where the last word really ends. Its time in the lyrics is often only a guess, and too early for a held note: so listen on until the sound
// drops away or the next word is close, whichever is first.
function tail(sp, so){
  var E = so.env, top = Math.min(so.dur, sp.e + (sp.sure ? 1.2 : 2), sp.nx == null ? 1 / 0 : Math.max(sp.e, sp.nx - .04)), a = Math.floor(sp.s / HOP), z = Math.floor(sp.e / HOP), lv = mean(Array.from(E.subarray(a, Math.max(a + 5, z))));
  for (var i = z; i * HOP < top; i++) if (((E[i] || 0) + (E[i + 1] || 0) + (E[i + 2] || 0) + (E[i + 3] || 0)) / 4 < lv * .4) return Math.min(top, i * HOP + .12);
  return top;
}
function trim(sp, so){ var dur = so.dur, s = Math.max(0, sp.s - .06), e = Math.min(dur, Math.max(sp.e + .18, tail(sp, so) + .06)); if (e - s > MAX) e = s + MAX; if (e - s < MIN) e = Math.min(dur, s + MIN); return { s:+s.toFixed(2), e:+e.toFixed(2) }; }
function db10(x){ return 20 * Math.log10(Math.max(1e-5, x)); }
// What the tagging already knows about this moment: the section it is in, with its instruments, singing and mood.
function sectionAt(inf, t){
  var c = inf.c, x = c && c.sc && c.sc.filter(function(q){ return t >= q[0] - .5 && t < q[1]; })[0], all = players(c && c.in || []), o = { ins:all, sing:c && c.v != null ? c.v / 100 : .5, md:null };
  if (x) { var here = players(String(x[5] || '').split('+').map(function(n){ return [n, 85]; })); for (var k in all) o.ins[k] = here[k] || all[k] * .45; o.sing = x[3] / 100; o.md = x[7]; }
  return o;
}
// ear: what the models heard in the clip itself (listen()), or null: then the section stands in
function describe(so, s, e, sp, inf, ear){
  var a = Array.from(so.env.subarray(Math.floor(s / HOP), Math.ceil(e / HOP))), n = a.length, r = Math.sqrt(mean(a.map(function(x){ return x * x; }))), half = n >> 1, hi = 0, pk = 0, i;
  for (i = 1; i < n - 1; i++) { var y = (a[i - 1] + a[i] + a[i + 1]) / 3; if (y > hi) { hi = y; pk = i; } }
  var on = []; for (i = 3; i < n - 2; i++) { var d = a[i] + a[i + 1] - a[i - 2] - a[i - 3]; if (d > hi * .22) { var last = on[on.length - 1]; if (last && i - last[0] < 9) { if (d > last[1]) on[on.length - 1] = [i, d]; } else on.push([i, d]); } }
  var ws = sp ? sp.ts.filter(function(t){ return t >= s - .08 && t < e - .05; }).map(function(t){ return Math.max(0, t - s); }) : [], ts = ws.length > 1 && sp.exact ? ws : on.map(function(x){ return x[0] * HOP; });
  var h = B.clamp(ws.length || ts.length, 2, 5);
  if (!(sp && sp.exact) && on.length > h) ts = on.slice().sort(function(x, y){ return y[1] - x[1]; }).slice(0, h).map(function(x){ return x[0] * HOP; }).sort(function(x, y){ return x - y; });
  if (ts.length > h) ts = Array.from({ length:h }, function(_, k){ return ts[Math.round(k * (ts.length - 1) / (h - 1))]; });
  if (ts.length < h) ts = Array.from({ length:h }, function(_, k){ return (e - s) * (k + .4) / h; });
  var f = {}, tk = sp ? toks(sp.text) : [], ld = B.clamp((db10(r) - db10(so.rms)) / 4, -2, 2), m = inf.m;
  var here = ear && ear.ins ? ear : sectionAt(inf, (s + e) / 2);
  var pk0 = ear ? ear.pick : inf.pick, tg = ear ? ear.tag || ear.m : inf.tag || m, pick = pk0 && (ear ? ear.tag : inf.tag) ? {} : null;   // both judges, or just the one that is here
  B.MOODS.forEach(function(k){ f[k] = ear ? tg[k] * .85 + m[k] * .2 : tg[k]; if (pick) pick[k] = ear ? pk0[k] * .85 + m[k] * .2 : pk0[k]; });
  for (var g in INS) f[g] = B.clamp((here.ins[g] - IB[g]) * 2.6, -1.2, 2);
  f.voc = B.clamp((here.sing - .5) * 2.4, -1.4, 1.4); f.ins = -f.voc;
  if (!ear && here.md) { var id = { aggressive:'anger', happy:'joy', party:'play', sad:'sad', relaxed:'calm' }[here.md]; if (id) f[id] += .7; }
  if (!ear) [f, pick].forEach(function(o){ if (o) { o.anger += ld * .4; o.might += ld * .4; o.tender -= ld * .4; o.calm -= ld * .4; o.sad -= ld * .15; } });
  f.loud = ld; f.quiet = -ld; f.rise = B.clamp((db10(mean(a.slice(half))) - db10(mean(a.slice(0, half)))) / 4, -1.5, 2.5); f.peak = B.clamp((db10(hi) - db10(r) - 3) / 2, -1.5, 2.5);
  f.hits = B.clamp(((ws.length || on.length) - 3.5) / 1.5, -1.5, 2); f.rep = tk.length > 1 ? B.clamp((1 - new Set(tk).size / tk.length) * 3.6 - .4, -.4, 2.2) : -.3; f.fast = B.clamp(((inf.bpm || 112) - 112) / 28, -1.5, 2) + (ws.length ? B.clamp(ws.length / (e - s) - 2.5, -1, 1) * .4 : 0);
  var ca = ear ? inf.a * .3 + ear.a * .7 + ld * .05 : inf.a + ld * .14, cv = ear ? inf.v * .3 + ear.v * .7 : inf.v;
  return { f:f, pick:pick, text:sp ? sp.text : '', key:so.t.dbId + '|' + s.toFixed(1), hits:h, st:inf.st, style:inf.style, type:B.typeOf(ca, cv), ts:ts.map(function(x){ return +x.toFixed(2); }), pk:+(pk * HOP).toFixed(2), s:s, e:e, ear:ear, here:here.ins, hv:here.sing };
}
// The clip, heard by the app's own models: the tagger (instruments, singing, moods, themes) and Sound Search (42 emotions). Whichever are
// on the phone. The clip is looped to about 12 seconds, since the tagger works in two-second steps.
var nets = {}, netT = 0;
function letGo(ms){ clearTimeout(netT); netT = setTimeout(function(){ var n = nets; nets = {}; for (var k in n) try { n[k].release && n[k].release(); } catch(e){} }, ms); }
function wav(x, sr){ var n = x.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = function(o, t){ for (var i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); }; w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true); for (var i = 0; i < n; i++) d.setInt16(44 + i * 2, B.clamp(x[i], -1, 1) * 32767, true); return b; }
var HEADS = ['happy', 'sad', 'relaxed', 'aggressive', 'party', 'acoustic', 'electronic', 'danceable', 'theme', 'gender'];
function canHear(inf){ var V = P && P.PPVocals; return !!(V && V.tagTrack && inf.c && !(V._kit && V._kit.heavy && V._kit.heavy())); }   // a tagged song means the tagger's models are here already
// What the models found, as the judges want it. r: the tagger's answer for a clip, z: Sound Search's
function earOf(r, z, inf){
  var c = null; if (r && r.heads && r.inst) { c = { hd:{}, hm:{}, key:inf.c.key }; for (var id in r.heads) { var h = r.heads[id]; if (h.kind === 'binary') c.hd[id] = h.p[h.pos] * 100; } var th = r.heads.theme; if (th) { var a = th.p.map(function(p, i){ return [th.classes[i], p]; }).sort(function(p, q){ return q[1] - p[1]; }); c.hm.theme = a.filter(function(p){ return p[1] >= .05 && p[1] >= a[0][1] * .45; }); } }
  if (!c && !z) return null;
  var o = READ(c, z, inf.bpm || null); o.tag = c ? READ(c, null, inf.bpm || null).m : null; o.pick = z ? moods(z) : null; if (c) { o.ins = players((r.inst || []).concat(r.inst2 || []).map(function(q){ return [q[0], q[1] * 100]; })); o.sing = r.voice != null ? r.voice : .5; var gd = r.heads.gender; if (gd && o.sing > .5) { var gi = gd.p.indexOf(Math.max.apply(null, gd.p)); if (gd.p[gi] > .7) o.who = gd.classes[gi]; } }
  return o;
}
async function mono(so, s, e){ var n = Math.max(1, Math.floor((e - s) * 32000)), off = new OfflineAudioContext(1, n, 32000), src = off.createBufferSource(); src.buffer = so.buf; src.connect(off.destination); src.start(0, s, e - s); return (await off.startRendering()).getChannelData(0); }
// All of a song's clips in one go: each is repeated to six seconds, they are put one after the other, and the tagger hears them as one file. The
// mood picker's side is what it found for the whole song. Returns one ear per clip, or null: then the song's own tags stand in.
async function listenAll(so, cl, inf){
  var V = P.PPVocals, L = 6 * 32000, u = null; if (!cl.length || !canHear(inf) || !V.tagParts) return null;
  try {
    var y = new P.Float32Array(L * cl.length); for (var i = 0; i < cl.length; i++) { var x = await mono(so, cl[i].s, cl[i].e); for (var o = 0; o < L; o += x.length) y.set(x.subarray(0, Math.min(x.length, L - o)), i * L + o); }
    u = P.URL.createObjectURL(new P.Blob([wav(y, 32000)], { type:'audio/wav' })); clearTimeout(netT);
    var r = await V.tagTrack(u, function(){}, null, { cache:nets, parts:cl.map(function(_, k){ return [k * 6, k * 6 + 6]; }), heads:HEADS });
    return r && r.parts ? r.parts.map(function(q){ var ear = earOf(q, null, inf); if (ear && inf.pick) ear.pick = inf.pick; return ear; }) : null;
  } catch(q){ console.warn('the tagger could not hear the clips', q); return null; } finally { if (u) P.URL.revokeObjectURL(u); letGo(45000); }
}
async function listen(so, s, e, inf){
  var x, z = null, V = P.PPVocals, r = null;
  try { x = new P.Float32Array(await mono(so, s, e)); } catch(q){ console.warn(q); return null; }
  try { if (P.PPSound && P.PPSound.hearClip && Z) { z = await P.PPSound.hearClip(x); z = z && z.map(function(q, k){ return (q - Z[k][0]) / Z[k][1]; }); } } catch(q){ console.warn('Sound Search could not hear the clip', q); }
  try {
    if (canHear(inf)) {
      var k = Math.max(1, Math.ceil(12 * 32000 / x.length)), y = new Float32Array(x.length * k), u; for (var i = 0; i < k; i++) y.set(x, i * x.length);
      u = P.URL.createObjectURL(new P.Blob([wav(y, 32000)], { type:'audio/wav' })); clearTimeout(netT);
      try { r = await V.tagTrack(u, function(){}, null, { cache:nets }); } finally { P.URL.revokeObjectURL(u); letGo(45000); }
    }
  } catch(q){ console.warn('the tagger could not hear the clip', q); }
  return earOf(r, z, inf);
}
function feels(f){ var l = B.MOODS.slice().sort(function(a, b){ return f[b] - f[a]; }).filter(function(k){ return f[k] > .35; }).slice(0, 2).map(function(k){ return B.WHY[k]; }); return l.length ? l.join(' and ') : 'nothing strong'; }
// "Electric guitar, drums, male vocals. Feels angry and tense."
function heard(c){
  var o = [], n = { gtr:1, aco:1, pno:1, str:1, brs:1, syn:1, drm:1, bas:1, bel:1, org:1 }, src = c.ear && c.ear.ins || c.here || {}, l = Object.keys(n).filter(function(k){ return src[k] >= .35; }).sort(function(a, b){ return src[b] - src[a]; }).slice(0, 4).map(function(k){ return B.WHY[k]; });
  var v = c.ear && c.ear.sing != null ? c.ear.sing : c.hv; l.push(v >= .5 ? (c.ear && c.ear.who ? c.ear.who + ' ' : '') + 'vocals' : 'no singing'); var t = l.join(', ');
  return t.charAt(0).toUpperCase() + t.slice(1) + '. Feels ' + feels(c.f) + '.';
}
function spots(so, n, taken, parts){ if (parts) { var l = spots(so, 24, taken).filter(function(c){ return within(parts, c.s); }), k = Math.max(1, l.length / n); if (l.length) { l = l.filter(function(_, i){ return Math.floor(i / k) !== Math.floor((i - 1) / k); }); return l.concat(spots(so, n, taken.concat(l.map(function(c){ return c.s; })))).slice(0, Math.max(n, l.length)); } }
                                                // no lyrics: the moments where the sound jumps up, spread over the song
  var o = [], E = so.env, D = so.dur; for (var k = 0; k < n; k++) { var a = D * (.06 + .86 * k / n), b = D * (.06 + .86 * (k + 1) / n) - 3.2, best = -1, at = a; for (var t = a; t < b; t += .1) { if (taken.some(function(x){ return Math.abs(x - t) < 3; })) continue; var i = Math.floor(t / HOP), u = 0, d = 0, j; for (j = 0; j < 25; j++) { u += E[i + j] || 0; d += E[i - 1 - j] || 0; } var g = u - d * .7; if (g > best) { best = g; at = t; } } o.push({ s:+at.toFixed(2), e:+Math.min(D, at + 3).toFixed(2) }); }
  return o;
}
// The instruments heard in a clip, the most telling first: strong here, and not in every other song of the library too. The voice comes last,
// since nearly every clip with words has one. The first is how the move looks, unless the player picks another.
function noticed(ins, sing){ var l = Object.keys(INS).filter(function(k){ return ins && ins[k] >= .35; }).sort(function(a, b){ return ins[b] - IB[b] * .5 - ins[a] + IB[a] * .5; }).slice(0, 5); if (sing >= .5 || !l.length) l.push('voc'); return l; }
function noticedIn(c){ return noticed(c.ear && c.ear.ins || c.here, c.ear && c.ear.sing != null ? c.ear.sing : c.hv); }
function looks(mvs, inf){                                                  // moves without a look yet: the best one the others don't have
  var used = mvs.map(function(q){ return q.look; }); mvs.forEach(function(q, i){ if (q.look) return; if (!q.ins) { var x = sectionAt(inf, (q.s + q.e) / 2); q.ins = noticed(x.ins, x.sing); } q.look = q.ins.filter(function(k){ return used.indexOf(k) < 0; })[0] || q.ins[0]; used[i] = q.look; }); return mvs;
}
function dress(mv, c, name){ mv.ins = noticedIn(c); if (mv.look && mv.ins.indexOf(mv.look) < 0) delete mv.look; mv.s = c.s; mv.e = c.e; mv.ts = c.ts; mv.pk = c.pk; mv.name = name || plain(mv); delete mv.why; delete mv.by; delete mv.clip; return mv; }
// Five moves out of the song's own hooks. ears: listen to the clips with the models, in one go; without it the song's saved sections stand in, so a fight
// never waits for a listen. The scan does the listening ahead of time for every song.
function autoClips(so, parts){
  var cl = hooks(lyrics(so.t.dbId), 9, parts).map(function(sp){ var c = trim(sp, so); c.sp = sp; return c; }).filter(function(c){ return c.s < so.dur - 1; }).slice(0, 5);
  spots(so, 5, cl.map(function(c){ return c.s; }), parts).slice(0, 5 - cl.length).forEach(function(c){ cl.push(c); }); return cl;
}
async function autoMoves(so, inf, ears){
  var cl = autoClips(so);
  var hr = ears ? await listenAll(so, cl, inf) : null; cl = cl.map(function(c, i){ return describe(so, c.s, c.e, c.sp || null, inf, hr && hr[i]); });
  return looks(B.moveset(cl, inf.type).map(function(mv){ var c = cl[mv.clip]; return dress(mv, c, c.text ? cut(c.text, 34) : ''); }), inf);
}
// ---- Two-Faced: the other half of a song ----
// What the song is in its other half, in the same form as info(): from the tagger's sections when they show two sides (B.split), or else the
// type closest to its own. ok: it really has two sides, which only the most divided songs of a library do. at: where that half is.
var MIX = { happy:'joy', party:'play', aggressive:'anger', relaxed:'calm', sad:'sad' }, TOP = null;
function half(s){
  if (s.h2) return s.h2; var q = s.q2 === undefined ? s.q2 = B.split(s.c && s.c.sc) : s.q2, o = {}, k, a = s.a, v = s.v;
  if (TOP == null) { var l = LIB.map(function(x){ if (x.q2 === undefined) x.q2 = B.split(x.c && x.c.sc); return x.q2 ? x.q2.s : 0; }).sort(function(x, y){ return y - x; }); TOP = l.length < 20 ? 0 : l[Math.floor(l.length * .15)]; }
  for (k in s) o[k] = s[k]; o.m = {}; for (k in s.m) o.m[k] = s.m[k]; delete o.h2; o.at = null; o.ok = !!(q && q.ok && q.s >= TOP);
  if (q) { a += (q.two.en - q.one.en) * .5 + (q.two.e - q.one.e) * .25; v += (q.two.v - q.one.v) * .35; if (q.ok) o.at = q.two.at; s.c.sc.forEach(function(x){ var w = MIX[x[7]], z; if (!w) return; z = q.two.at.some(function(t){ return t[0] === x[0]; }); o.m[w] += (z ? .8 : -.6) * (x[1] - x[0]) / 60; }); }
  if (B.near(B.typeOf(a, v), s.type) < 2) { var up = Math.abs(a - s.a) + Math.abs(v - s.v) > .08 ? Math.abs(a - s.a) >= Math.abs(v - s.v) : Math.abs(s.a - .5) >= Math.abs(s.v - .5); if (up) a = s.a >= .5 ? .15 : .85; else v = s.v >= .5 ? .15 : .85; if (B.near(B.typeOf(a, v), s.type) < 2) { a = 1 - s.a; v = 1 - s.v; } }   // really the other way round the ring
  o.a = B.clamp(a, 0, 1); o.v = B.clamp(v, 0, 1); o.type = B.typeOf(o.a, o.v); if (o.tag) o.tag = o.m; return s.h2 = o;
}
function within(at, t){ return !at || at.some(function(p){ return t >= p[0] - .5 && t < p[1] - 1; }); }
// Its five moves and the clip it switches with, ready to use. The player can change every one of them.
async function autoFace(so, s){
  var H = half(s), cl = autoClips(so, H.at), hr = await listenAll(so, cl, H), long = H.at && H.at.slice().sort(function(a, b){ return b[1] - b[0] - a[1] + a[0]; })[0], h = hooks(lyrics(s.id), 9, H.at).map(function(sp){ var c = trim(sp, so); c.sp = sp; return c; }).filter(function(c){ return within(long && [long], c.s) && cl.every(function(x){ return Math.abs(x.s - c.s) > 1; }); })[0], c = h || (long ? { s:long[0], e:Math.min(so.dur, long[0] + 4) } : { s:cl[0].s, e:cl[0].e, sp:cl[0].sp });
  cl = cl.map(function(c, i){ return describe(so, c.s, c.e, c.sp || null, H, hr && hr[i]); }); var d = describe(so, c.s, c.e, c.sp || null, H, null), t = B.make('turn', d); t.ty = H.type; dress(t, d, d.text ? cut(d.text, 34) : '');
  return { type:H.type, turn:looks([t], H)[0], mv:looks(B.moveset(cl, H.type, B.FACES).map(function(mv){ var c = cl[mv.clip]; return dress(mv, c, c.text ? cut(c.text, 34) : ''); }), H) };
}

// Moves made when clips stopped at 3 seconds: give each one the rest of its line, once.
async function longer(s){
  var b = s && S.b[s.id]; if (!b || b.five) return; var ly = lyrics(s.id);
  try { busy('Giving your clips more room'); var so = await open(s.t);
    b.mv.forEach(function(mv){
      var sp = find(ly, mv.name).filter(function(x){ return !x.near && Math.abs(x.s - .06 - mv.s) < .15; })[0], ws = sp ? null : ly.W.filter(function(w){ return w.t >= mv.s - .1 && w.t < mv.e - .15; });
      if (!sp && ws.length) sp = spanOf(ws); if (!sp) return; var e = Math.min(mv.s + MAX, trim(sp, so).e); if (e > mv.e + .05) mv.e = +e.toFixed(2);
    });
    b.five = 1; save(); await keep(s.id, all(s.id), so);
  } catch(e){ console.warn('clips not lengthened', e); } finally { busy(); }
}

// ---------------- what a move is, in words ----------------
// Moves have no names of their own: the player's line is the name, and this says what it does.
function descr(mv){ var q = M[mv.id], n = mv.at ? mv.at.length : 0, s = q.d; if (n && q.sh && B.WHENT[q.t]) s = s.replace(' ' + B.WHENT[q.t], ''); if (n && q.c !== 'X' && !q.sh) s = s.replace(/^(Several|One) (quick |big )?hits?[^.]*\.\s*/, ''); return s + (mv.tw ? ' ' + B.fxText(B.TWIST[mv.tw]) + '.' : '') + (q.all && q.c !== 'X' ? ' Hits both when two are out.' : ''); }
function pow(mv){ var p = M[mv.id] ? M[mv.id].p : mv.p; return p ? Math.round(p * (1 + .15 * (mv.up || 0))) : 0; }
// how hard it hits, as a bar: a number would only mean something next to the others
function bar(mv){ var p = pow(mv); return p ? '<span class="pw" role="img" aria-label="Power ' + p + '"><i style="width:' + B.clamp(p / 1.8, 8, 100) + '%"></i></span>' : ''; }
function sound2(q){ return q.c === 'L' ? 'Loud' : q.c === 'S' ? 'Smooth' : 'Trick'; }
function facts(mv, left){ var q = M[mv.id]; if (q.x === 'turn') return ''; return sound2(q) + ', ' + (q.a ? q.a + '% to land' : 'never misses') + (q.sh ? '' : ', ' + (left != null ? left + ' of ' : '') + q.u + ' uses'); }
function plain(mv){ var k = mv.look || mv.ins && mv.ins[0] || 'voc'; k = k === 'voc' ? 'Voice' : B.WHY[k].charAt(0).toUpperCase() + B.WHY[k].slice(1); return k + ', ' + mmss(mv.s); }
// every clip a song has; its Showtime as it is set now; and its other half, when that is what the Showtime is
function all(id){ var b = S.b[id]; return b ? b.mv.concat(b.show ? [b.show] : [], b.two ? [b.two.turn].concat(b.two.mv) : []) : []; }
function shw(id){ var b = S.b[id]; return !b ? null : b.tf && b.two ? b.two.turn : b.show || null; }
function faced(id){ var b = S.b[id]; return b && b.tf && b.two ? b.two : null; }
function statBars(st){ var N = { hp:'HP', pow:'Power', grd:'Guard', sol:'Soul', spi:'Spirit', spd:'Speed' }; return '<div class="stat">' + B.KEYS.map(function(k){ return '<div><span>' + N[k] + '</span><u><i style="width:' + B.clamp((st[k] - 50) / 1.1, 4, 100) + '%"></i></u></div>'; }).join('') + '</div>'; }
function col(id){ var s = info(id); return s ? B.TYPE[s.type].c : '#888'; }
function sheet(html){ ask('<div class="sheet">' + html + '<button class="sec" data-close>Close</button></div>'); }
function cover(id, cls){ return '<span class="cov ' + (cls || '') + (faced(id) ? ' half' : '') + '" data-art="' + esc(id) + '"></span>'; }
function arts(box){ box.querySelectorAll('[data-art]').forEach(function(e){ var s = info(e.dataset.art); setArt(e, s && s.t); }); }
function lost(){ tell('This song could not be opened. Is the file still there?'); }
function play1(id, mv){ var s = info(id); if (s) clipsOf(s.t, [mv]).then(function(b){ sound(b[0]); }, lost); }
function moveCard(mv, a, extra){ var q = M[mv.id]; return '<div class="mcard' + (q.sh ? ' star' : '') + (q.x === 'turn' ? ' turnc' : '') + '" style="--c:' + B.TYPE[mv.ty].c + '"><button class="pl" data-play="' + a + '" aria-label="Play">\u25B6</button><button class="in" data-edit="' + a + '"><b class="el">' + esc(mv.name) + '</b><small>' + esc(descr(mv)) + '</small>' + bar(mv) + '</button>' + (extra || '') + '</div>'; }

// ---------------- title ----------------
function lead(){ var s = S.beat && info(S.beat); return s && S.b[s.id] ? s : null; }
function home(){
  show('home'); hush(); var me = lead(), h = $('hbody'), run = S.run; BeatScene.stop();
  if (!API) { h.innerHTML = '<div class="empty">Beat Buddies fights with your own songs, so it runs inside Press Play.<br>Open it from Games in the app.</div>'; return; }
  if (LIB.length < 4) { h.innerHTML = '<div class="empty">Beat Buddies needs at least four songs it knows the sound of.<br><br>Tag some songs first (Library, AI tagging), or let Sound Search listen to them, then come back.</div>'; return; }
  if (!me) { h.innerHTML = '<div class="empty">Pick the song that opens your first tour.<br>Its lyrics become its moves, and you catch the rest of your band on the road.</div><button class="big" data-a="songs">Pick a song</button>'; return; }
  document.documentElement.style.setProperty('--t', B.TYPE[me.type].c);
  h.innerHTML = '<div class="marq"><canvas id="hscene"></canvas><div class="cov' + (faced(me.id) ? ' half' : '') + '" id="hcov"></div></div><div class="who"><b class="el">' + esc(me.t.title) + '</b><span class="el">' + esc(artist(me.t)) + '</span>' + types(me.type, me.style) + '</div>' +
    (run ? '<button class="big" data-a="on">Back on tour<small>' + R.TOURS[run.tour].n + ', stop ' + Math.max(1, run.y + 1) + ' of ' + R.ROWS + '</small></button>' : '<div class="tix">' + R.TOURS.map(function(T, i){ return '<button data-tour="' + i + '"' + (S.lv === i ? ' class="on"' : '') + '>' + T.n + '</button>'; }).join('') + '</div><button class="big" data-a="tour">Start the tour</button>') +
    '<div class="two"><button class="sec" data-a="moves">Moves</button><button class="sec" data-a="songs">Songs</button></div>' + (run ? '<button class="link" data-a="stop">End this tour</button>' : '');
  setArt($('hcov'), me.t); BeatScene.start($('hscene'), { els:['hcov'], type:me.type, bpm:me.bpm, seed:B.hash(me.id) * 1e9, col:[B.TYPE[me.type].c] }); BeatScene.sing(0);
}
$('hbody').addEventListener('click', function(e){
  var x = e.target.closest('[data-a],[data-tour]'); if (!x) return; ctx(); var a = x.dataset.a;
  if (x.dataset.tour) { S.lv = +x.dataset.tour; save(); x.parentNode.querySelectorAll('button').forEach(function(b){ b.classList.toggle('on', b === x); }); return; }
  if (a === 'songs') return songList(); if (a === 'moves') return moves(); if (a === 'on') return proceed(); if (a === 'tour') return begin();
  if (a === 'stop') ask('<b>End this tour?</b><p class="sub">You keep every song you caught.</p><button class="big" data-close>Keep going</button><button class="sec" data-r="end">End it</button>');
});
document.querySelectorAll('[data-to]').forEach(function(b){ b.addEventListener('click', home); });

// ---------------- your songs ----------------
function songList(){ scanKeys().then(scanBar); show('pick'); BeatScene.stop(); $('q').value = ''; plist(); }
function plist(){
  var q = toks($('q').value).join(' '), box = $('plist'), C = S.col, L = LIB.filter(function(s){ return !q || toks(s.t.title + ' ' + (s.t.artist || '')).join(' ').indexOf(q) >= 0; }).sort(function(a, b){ return (b.id === S.beat) - (a.id === S.beat) || !!C[b.id] - !!C[a.id] || !!S.b[b.id] - !!S.b[a.id]; }), left = songs().length - LIB.length;
  $('cc').textContent = Object.keys(C).filter(info).length + ' of ' + LIB.length + ' caught. Any song can open a tour.';
  box.innerHTML = '<div class="grid">' + L.slice(0, 150).map(function(s){ return '<button class="tile' + (C[s.id] ? ' got' : '') + (s.id === S.beat ? ' on' : '') + '" style="--c:' + B.TYPE[s.type].c + '" data-id="' + esc(s.id) + '">' + cover(s.id, half(s).ok && !faced(s.id) ? 'half' : '') + '<b class="el">' + esc(s.t.title) + '</b></button>'; }).join('') + '</div>' + (L.length > 150 ? '<div class="empty">Search to see more.</div>' : '') + (left > 0 ? '<div class="empty">' + left + (left === 1 ? ' song is' : ' songs are') + ' not tagged yet, so ' + (left === 1 ? 'it' : 'they') + ' can\u2019t fight.</div>' : ''); arts(box);
}
$('q').addEventListener('input', plist);
$('plist').addEventListener('click', async function(e){
  var x = e.target.closest('[data-id]'); if (!x) return; var s = info(x.dataset.id); ctx(); if (S.run) return tell('Finish or end your tour first. Then this song can open the next one.');
  try { if (!S.b[s.id]) { busy('Learning the moves of ' + cut(s.t.title, 40)); hold1(true); await line.catch(function(){}); var mv = await scanned(s.id), so = null; if (!mv) { so = await open(s.t); mv = await autoMoves(so, s, true); } S.b[s.id] = { mv:mv, five:1, sty:s.style, fit:s.style }; if (so) await keep(s.id, mv, so); } else await longer(s); S.beat = s.id; save(); home(); }
  catch(err){ console.warn(err); tell('This song could not be opened. Try another one.'); } finally { busy(); hold1(false); }
});

// ---- scanning every song ahead of time ----
// Finds each song's moves and listens to its clips, one song after the other, and keeps the moves (not the sound: that would fill the phone). It
// goes on where it stopped, waits while you fight or make a move, and stops when the game is closed.
var scan = { on:false, wait:false, done:null, ms:[], bad:{}, now:'' };
function mk0(id){ return 'moves|' + id; }
function scanned(id){ return store('readonly', function(o){ return o.get(mk0(id)); }).then(function(x){ if (!x || !x.mv || !x.mv.length) return null; var s = info(id); return !s || x.sty === s.style ? x.mv : looks(B.refit(x.mv, s.type, s.st, s.style, s.id), s); }, function(){ return null; }); }
function hold1(x){ scan.wait = x; }
async function scanKeys(){ if (scan.done) return scan.done; var o = {}; try { (await store('readonly', function(z){ return z.getAllKeys(IDBKeyRange.bound('moves|', 'moves|\uffff')); })).forEach(function(k){ o[k.slice(6)] = 1; }); } catch(e){} return scan.done = o; }
function left(){ return LIB.filter(function(s){ return !S.b[s.id] && !(scan.done || {})[s.id] && !scan.bad[s.id]; }); }
function scanBar(){
  var b = $('scan'); if (!scan.done || LIB.length < 4) { b.hidden = true; return; } var n = left().length, t = scan.ms.length ? mean(scan.ms) * n / 60000 : 0, bad = Object.keys(scan.bad).length; b.hidden = false;
  b.innerHTML = !n ? '<span>Every song is scanned' + (bad ? ', except ' + bad + ' that couldn\u2019t be opened' : '') + '.</span>' : '<span>' + (scan.on ? '<b class="el">' + esc(scan.now || 'Starting') + '</b>' : '') + (LIB.length - n - bad) + ' of ' + LIB.length + ' scanned' + (scan.on && t ? '. About ' + (t < 1.5 ? 'a minute' : t < 90 ? Math.round(t) + ' minutes' : Math.round(t / 60) + ' hours') + ' left' : scan.on ? '' : '. Scanned songs are ready right away.') + '</span><button class="sec" data-scan>' + (scan.on ? 'Pause' : 'Scan all') + '</button>';
}
function idle(){ return !scan.wait && !document.hidden && !$('make').classList.contains('on') && !$('busy').classList.contains('on') && !$('fight').classList.contains('on') && !(P.PPVocals && P.PPVocals._kit && P.PPVocals._kit.heavy && P.PPVocals._kit.heavy()); }
async function scanAll(){
  if (scan.on) { scan.on = false; return scanBar(); } scan.on = true; await scanKeys(); scanBar(); var me = scan.run = {}, wl = null; try { wl = await navigator.wakeLock.request('screen'); } catch(e){}
  while (scan.on && scan.run === me) {
    if (!idle()) { await new Promise(function(r){ setTimeout(r, 500); }); continue; } var s = left()[0]; if (!s) break; scan.now = s.t.title; scanBar(); var t0 = performance.now();
    var job = line.catch(function(){}).then(async function(){ var so = await open(s.t), mv = await autoMoves(so, s, true); await store('readwrite', function(o){ o.put({ mv:mv, sty:s.style }, mk0(s.id)); }); }); line = job;
    try { await job; scan.done[s.id] = 1; scan.ms.push(performance.now() - t0); if (scan.ms.length > 12) scan.ms.shift(); } catch(e){ console.warn('not scanned', s.t.title, e); if (e && e.name === 'QuotaExceededError') { tell('The phone is out of space for this, so the scan stopped.'); break; } scan.bad[s.id] = 1; }
    scanBar(); await new Promise(function(r){ setTimeout(r, 60); });
  }
  if (scan.run === me) scan.on = false; try { if (wl) wl.release(); } catch(e){} scanBar();
}
$('scan').addEventListener('click', function(e){ if (e.target.closest('[data-scan]')) { ctx(); scanAll(); } });

// ---------------- its moves ----------------
var PRICE = 150, TWO = [900, 300];                                            // Two-Faced: any song, and one that has two sides already
function setl(b){ var l = (b.set || [0, 1, 2]).filter(function(i){ return b.mv[i]; }); for (var i = 0; l.length < R.START && i < b.mv.length; i++) if (l.indexOf(i) < 0) l.push(i); return l; }
function moves(){
  show('moves'); BeatScene.stop(); hush(); var me = lead(), b = S.b[me.id], L = setl(b), pts = PPHub.points(), can = b.sh || !S.free;
  $('mvn').textContent = me.t.title;
  $('mlist').innerHTML = '<p class="sub">The three with a star start the tour. The rest are earned on the way.</p>' + (b.fit === me.style ? '' : '<button class="sec" data-a="fit" style="width:100%;margin-bottom:10px">Pick moves for a ' + B.STYLE[me.style].n + '</button>') + b.mv.map(function(mv, i){ return moveCard(mv, i, '<button class="st' + (L.indexOf(i) >= 0 ? ' on' : '') + '" data-star="' + i + '" aria-label="Start with this move">\u2605</button>'); }).join('') +
    (b.two ? '<div class="seg"><button data-tf="0"' + (b.tf ? '' : ' class="on"') + '>Showtime</button><button data-tf="1"' + (b.tf ? ' class="on"' : '') + '>Two-Faced</button></div>' : '') +
    (b.tf && b.two ? moveCard(b.two.turn, 'turn') + b.two.mv.map(function(mv, i){ return moveCard(mv, 'f' + i); }).join('') : (b.show ? moveCard(b.show, 'show') : '<button class="shot" data-a="show"><b>' + (can ? 'Make its Showtime' : 'Unlock its Showtime') + '</b><span>One huge move, once a fight, when the hype is full.</span><u>' + (b.sh ? 'Unlocked' : !S.free ? 'Your first one is free' : pts == null ? 'Needs a newer Press Play' : PRICE + ' points. You have ' + pts + '.') + '</u></button>') + (b.two ? '' : twoCard(me, pts))) + '<div class="stw" style="--t:' + B.TYPE[b.tf && b.two ? b.two.type : me.type].c + '">' + types(b.tf && b.two ? b.two.type : me.type, me.style) + '<p class="sub">' + B.STYLE[me.style].d + '</p>' + statBars(B.geared(me.st, b.tf && b.two ? b.two.mv : b.mv)) + '</div>'; arts($('mlist'));
}
function twoCard(me, pts){ var ok = half(me).ok; return '<button class="shot two2" data-a="two">' + cover(me.id, 'half') + '<span><b>Two-Faced</b>Swap its Showtime for a switch into its other half, with a new type and five stronger moves.<u>' + (PPHub.has('two' + me.id) ? 'Unlocked' : pts == null ? 'Needs a newer Press Play' : (ok ? 'This song has two sides: ' : '') + TWO[ok ? 1 : 0] + ' points') + '</u></span></button>'; }
$('mlist').addEventListener('click', function(e){
  var x = e.target.closest('[data-play],[data-edit],[data-star],[data-a],[data-tf]'); if (!x) return; ctx(); var me = lead(), b = S.b[me.id], of = function(k){ return at(b, k); };
  if (x.dataset.play) return play1(me.id, of(x.dataset.play)); if (x.dataset.edit) return maker(/^\d/.test(x.dataset.edit) ? +x.dataset.edit : x.dataset.edit);
  if (x.dataset.tf) { b.tf = +x.dataset.tf; save(); var y0 = $('mlist').scrollTop; moves(); $('mlist').scrollTop = y0; return; }
  if (x.dataset.star) { var i = +x.dataset.star, L = setl(b), y = $('mlist').scrollTop; if (L.indexOf(i) >= 0) return; L.push(i); b.set = L.slice(-R.START); save(); moves(); $('mlist').scrollTop = y; return; }
  if (x.dataset.a === 'fit') return ask('<b>Pick five new moves?</b><p class="sub">They use the clips you have now, but do what a ' + B.STYLE[me.style].n + ' needs. The old ones are replaced.</p><button class="big" data-r="fit">Pick them</button><button class="sec" data-close>Keep mine</button>');
  if (x.dataset.a === 'two') return twoAsk(me);
  if (b.sh || !S.free) { if (!b.sh) { b.sh = 1; S.free = 1; save(); } return maker('show'); }
  var pts = PPHub.points(); if (PPHub.has('show' + me.id)) { b.sh = 1; save(); return moves(); }
  if (pts == null) return tell('Update Press Play to unlock more Showtimes.'); if (pts < PRICE) return tell('You need ' + (PRICE - pts) + ' more points. Every tour pays some.');
  ask('<b>Unlock Showtime for ' + esc(cut(me.t.title, 40)) + '?</b><p class="sub">' + PRICE + ' points. It stays unlocked for good.</p><button class="big" data-r="buy">Unlock</button><button class="sec" data-close>Not now</button>');
});
function fitAll(){ var me = lead(), b = S.b[me.id]; ask(); b.mv = looks(B.refit(b.mv, me.type, me.st, me.style, me.id), me); b.fit = me.style; b.set = [0, 1, 2]; delete prepped[me.id]; delete prepped[me.id + '*']; save(); moves(); }
function buy(){ var me = lead(), b = S.b[me.id]; ask(); if (!PPHub.spend('show' + me.id, PRICE, 'Showtime for ' + cut(me.t.title, 40))) return tell('That didn\u2019t go through. Nothing was spent.'); b.sh = 1; save(); maker('show'); }

function twoAsk(me){
  var pts = PPHub.points(), ok = half(me).ok, n = TWO[ok ? 1 : 0]; if (PPHub.has('two' + me.id)) return twoMake(me);
  if (pts == null) return tell('Update Press Play to unlock this.'); if (pts < n) return tell('That takes ' + n + ' points. You have ' + pts + '.');
  ask(cover(me.id, 'mid half') + '<b>Make ' + esc(cut(me.t.title, 40)) + ' Two-Faced?</b><p class="sub">' + n + ' points. It stays unlocked for good, and you can switch back to its Showtime any time.</p><button class="big" data-r="two">Unlock</button><button class="sec" data-close>Not now</button>'); arts($('ovb'));
}
function buyTwo(){ var me = lead(), n = TWO[half(me).ok ? 1 : 0]; ask(); if (!PPHub.spend('two' + me.id, n, 'Two-Faced ' + cut(me.t.title, 40))) return tell('That didn\u2019t go through. Nothing was spent.'); twoMake(me); }
async function twoMake(me){
  busy('Finding the other half of ' + cut(me.t.title, 34)); hold1(true);
  try { await line.catch(function(){}); var so = await open(me.t), b = S.b[me.id]; b.two = await autoFace(so, me); b.tf = 1; delete prepped[me.id]; delete prepped[me.id + '*']; save(); await keep(me.id, all(me.id), so); moves(); var c = $('mlist').querySelector('.seg'); if (c) c.scrollIntoView({ block:'start' }); }
  catch(err){ console.warn(err); tell('This song could not be opened. It stays unlocked, so you can try again.'); } finally { busy(); hold1(false); }
}
// a slot: a number is one of the regular moves, 'show' the Showtime, 'turn' the switch, 'f0' to 'f4' the other half's moves
function at(b, k){ return k === 'show' ? b.show : k === 'turn' ? b.two.turn : String(k)[0] === 'f' ? b.two.mv[+k.slice(1)] : b.mv[+k]; }
function poolOf(k){ return k === 'show' ? B.SHOWS : k === 'turn' ? ['turn'] : String(k)[0] === 'f' ? B.FACES : null; }

// ---------------- the move maker ----------------
var E = null;
// i: which move, or 'show' for the Showtime, which has its own pool
function slotted(){ var b = S.b[E.me.id]; return at(b, E.slot); }
function settle(mv){ var b = S.b[E.me.id]; if (E.slot === 'show') b.show = mv; else if (E.slot === 'turn') b.two.turn = mv; else if (String(E.slot)[0] === 'f') b.two.mv[+E.slot.slice(1)] = mv; else b.mv[E.slot] = mv; delete prepped[E.me.id]; delete prepped[E.me.id + '*']; save(); }
async function maker(i){
  var me = info(S.beat), star = i === 'show', two = i === 'turn' || String(i)[0] === 'f', mv = at(S.b[me.id], i); if (two) me = half(me); BeatScene.stop(); busy('Opening ' + cut(me.t.title, 40));
  try { E = { me:me, slot:i, so:await open(me.t), ly:lyrics(me.id), sp:null, s:mv ? mv.s : 0, e:mv ? mv.e : 3 }; if (!mv) { var h0 = hooks(E.ly, 1)[0], c0 = h0 ? trim(h0, E.so) : spots(E.so, 1, [])[0]; E.s = c0.s; E.e = c0.e; E.sp = h0 || null; } } catch(err){ console.warn(err); tell('This song could not be opened. Is the file still there?'); return; } finally { busy(); }
  $('msong').textContent = me.t.title + (mv ? ', replacing \u201C' + mv.name + '\u201D' : ''); $('mkh').textContent = star ? 'Make its Showtime' : i === 'turn' ? 'The switch' : 'Make a move'; $('line').value = ''; $('offer').innerHTML = ''; show('make');
  var hk = hooks(E.ly, 6, two ? me.at : null); E.hk = hk; note(); E.view = null; draw(); if (mv) keepOffer(mv);
}
function note(t){
  var W = E.ly.W, ex = W.some(function(w){ return w.x; });
  $('lnote').textContent = t || (E.ly.plain ? 'These lyrics have no times, so the line can\u2019t be found by itself. Tap the song below to place the clip, or get timed lyrics first.' : !W.length ? 'This song has no lyrics saved. Tap the song below to place the clip.' : !ex ? 'These lyrics only have a time for each line. Check the clip by ear, or run Time the words first.' : 'Or start from one of these:');
  if (!t) chips(E.hk.map(function(h){ return { t:cut(h.text, 32), sp:h }; }));
}
function chips(l){ E.ch = l; $('found').innerHTML = l.map(function(c, i){ return '<button class="chip" data-i="' + i + '">' + esc(c.t) + '</button>'; }).join(''); }
function take(sp, k){ E.sp = sp; var c = trim(sp, E.so); E.s = c.s; E.e = c.e; E.view = null; moved(); $('found').querySelectorAll('.chip').forEach(function(b, i){ b.classList.toggle('on', i === k); }); }
function moved(){ hush(); $('offer').innerHTML = ''; E.of = null; E.tune = null; E.keep = false; draw(); }
function hearClip(){ sound(bufOf(slice(E.so, E.s, E.e))); }
$('line').addEventListener('input', function(){
  var v = this.value.trim(); if (!v) { E.sp = null; return note(); }
  var r = find(E.ly, v); if (!E.ly.W.length) return;
  note(!r.length ? 'That line isn\u2019t in the lyrics. Try fewer words, or place the clip yourself below.' : r[0].near ? 'No exact match. Did you mean:' : r.length > 1 ? 'Sung ' + r.length + ' times. Tap one to hear it:' : 'Found it:');
  chips(r.map(function(x){ return { t:r[0].near ? cut(x.text, 30) + ' ' + mmss(x.s) : mmss(x.s), sp:x }; })); if (r.length && !r[0].near) { r.forEach(function(x){ x.text = v; }); take(r[0], 0); }
});
$('line').addEventListener('keydown', function(e){ if (e.key === 'Enter') { this.blur(); if (E.sp) hearClip(); } });
$('found').addEventListener('click', function(e){ var x = e.target.closest('.chip'); if (!x) return; take(E.ch[x.dataset.i].sp, +x.dataset.i); hearClip(); });
$('play').addEventListener('click', function(){ if (now) hush(); else hearClip(); });
document.querySelectorAll('[data-n]').forEach(function(b){ b.addEventListener('click', function(){ var n = b.dataset.n, d = n[1] === '+' ? .05 : -.05; if (n[0] === 's') setClip(E.s + d, E.e); else setClip(E.s, E.e + d, 1); hearClip(); }); });
function setClip(s, e, end){ var D = E.so.dur; s = B.clamp(s, 0, D - MIN); e = B.clamp(e, MIN, D); if (e - s > MAX) { if (end) s = e - MAX; else e = s + MAX; } if (e - s < MIN) { if (end) e = s + MIN; else s = e - MIN; } E.s = +s.toFixed(2); E.e = +e.toFixed(2); moved(); }
function draw(){
  if (!E) return; var col = getComputedStyle(document.documentElement).getPropertyValue('--t'), env = E.so.env, D = E.so.dur, top = E.so.rms * 3;
  [['ovw', 0, D], ['zoom', 0, 0]].forEach(function(q){
    var c = $(q[0]), w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!w) return; c.width = w * r; c.height = h * r; var g = c.getContext('2d'); g.scale(r, r);
    var a = 0, b = D; if (q[0] === 'zoom') { if (!E.view) { var m = (E.s + E.e) / 2; a = B.clamp(m - 4, 0, Math.max(0, D - 8)); E.view = [a, Math.min(D, a + 8)]; } a = E.view[0]; b = E.view[1]; }
    var X = function(t){ return (t - a) / (b - a) * w; };
    for (var x = 0; x < w; x += 3) { var i0 = Math.floor((a + (b - a) * x / w) / HOP), i1 = Math.max(i0 + 1, Math.floor((a + (b - a) * (x + 3) / w) / HOP)), v = 0; for (var i = i0; i < i1; i++) v = Math.max(v, env[i] || 0); var y = Math.max(1, Math.min(1, v / top) * (h - 12) / 2), t = a + (b - a) * x / w; g.fillStyle = t >= E.s && t <= E.e ? col : '#6d5e54'; g.fillRect(x, h / 2 - y, 2, y * 2); }
    if (q[0] === 'ovw') { g.fillStyle = '#fff'; g.fillRect(X((E.s + E.e) / 2) - 1, 0, 2, h); return; }
    g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(X(E.s), 0, X(E.e) - X(E.s), h); g.fillStyle = '#fff'; [E.s, E.e].forEach(function(t){ g.fillRect(X(t) - 1.5, 0, 3, h); g.beginPath(); g.arc(X(t), h / 2, 8, 0, 7); g.fill(); });
    g.font = '700 11px system-ui'; g.fillStyle = '#e8dccf'; var end = -9; E.ly.W.forEach(function(k){ var x = X(k.t); if (k.t >= a && k.t < b && x > end) { g.fillText(k.w, x, h - 4); end = x + g.measureText(k.w).width + 4; } }); g.fillText((E.e - E.s).toFixed(2) + ' s', 6, 13);
  });
}
$('ovw').addEventListener('pointerdown', function(e){ var t = e.offsetX / this.clientWidth * E.so.dur, n = E.e - E.s; E.sp = null; E.view = null; setClip(t, t + Math.max(1.5, n)); hearClip(); });
(function(){ var c = $('zoom'), g = null;
  c.addEventListener('pointerdown', function(e){ var a = E.view[0], k = (E.view[1] - a) / c.clientWidth, t = a + e.offsetX * k, ds = Math.abs(t - E.s), de = Math.abs(t - E.e), near = 24 * k; g = { w:Math.min(ds, de) < near ? (ds < de ? 's' : 'e') : 'm', t:t, s:E.s, e:E.e }; try { c.setPointerCapture(e.pointerId); } catch(x){} });
  c.addEventListener('pointermove', function(e){ if (!g) return; var k = (E.view[1] - E.view[0]) / c.clientWidth, d = E.view[0] + e.offsetX * k - g.t; if (g.w === 's') setClip(Math.max(g.s + d, g.e - MAX), g.e); else if (g.w === 'e') setClip(g.s, Math.min(g.e + d, g.s + MAX), 1); else { var n = g.e - g.s, s = B.clamp(g.s + d, 0, E.so.dur - n); setClip(s, s + n); } });
  var up = function(){ if (!g) return; g = null; hearClip(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', function(){ g = null; });
})();
addEventListener('resize', function(){ if ($('make').classList.contains('on')) { draw(); drawHits(); } });
$('hear').addEventListener('click', async function(){
  hush(); var me = E, s = E.s, e = E.e; busy('Listening to the clip'); var z = await listen(E.so, s, e, E.me); busy(); if (E !== me) return;
  var sp = E.sp && E.sp.s < e && E.sp.e > s ? E.sp : null;
  if (!sp) { var ws = E.ly.W.filter(function(w){ return w.t >= s - .1 && w.t < e - .1; }); if (ws.length) sp = spanOf(ws); }
  E.c = describe(E.so, s, e, sp, E.me, z); E.name = null; E.of = []; E.skip = 0; E.keep = false; E.ear = !!z; more();
});
function more(){
  var b = S.b[E.me.id], F2 = String(E.slot)[0] === 'f', used = poolOf(E.slot) && !F2 ? [] : (F2 ? b.two.mv : b.mv).filter(function(_, i){ return i !== (F2 ? +E.slot.slice(1) : E.slot); }).map(function(q){ return q.id; }), have = E.of.map(function(q){ return q.id; });
  B.learnable(E.c, 40, poolOf(E.slot)).filter(function(q){ return used.indexOf(q.id) < 0 && have.indexOf(q.id) < 0; }).slice(0, 6).forEach(function(q){ E.of.push(q); }); if (E.slot === 'turn') { E.of[0].ty = E.me.type; E.of[0].why = []; } E.on = E.on != null && E.of.length > 6 ? E.on : E.slot === 'turn' ? 0 : -1; offer();
}
function offer(){
  $('offer').innerHTML = '<div class="sub" style="margin:14px 0 8px">' + types(E.c.type) + '<br><b>' + (!E.ear ? 'From the song\u2019s tags' : E.c.ear.tag || !E.c.ear.pick ? 'Sound tagger' : 'Mood picker') + ':</b> ' + esc(heard(E.c)) + (E.c.pick ? '<br><b>Mood picker:</b> feels ' + esc(feels(E.c.pick)) + '.' : '') + '</div>' +
    E.of.map(function(mv, i){ var q = M[mv.id]; return '<button class="mv' + (E.on === i ? ' on' : '') + '" data-i="' + i + '" style="--c:' + B.TYPE[mv.ty].c + '"><b>' + esc(descr(mv)) + '</b>' + bar(mv) + '<small>' + esc(facts(mv)) + '</small>' + (mv.why.length ? '<em>' + (mv.by ? { both:'Both agree', tag:'Sound tagger', pick:'Mood picker' }[mv.by] + ': ' : '') + esc(mv.why.join(', ')) + '</em>' : '') + '</button>'; }).join('') +
    (E.of.length < 18 && E.slot !== 'turn' ? '<button class="sec" id="mr" style="width:100%;margin-bottom:10px">Show more</button>' : '') + (E.on >= 0 ? '<div id="tune"></div><div id="look"></div><h2>Name it</h2><input class="inp" id="nm" maxlength="40" autocomplete="off" value="' + esc(cut(E.name != null ? E.name : E.c.text || plain(E.of[E.on]), 40)) + '"><button class="big" id="teach" style="margin-top:10px">' + (E.slot === 'show' ? 'Make this its Showtime' : E.slot === 'turn' ? 'Switch with this clip' : 'Teach this move') + '</button>' : '');
  tuner(E.on >= 0 ? E.of[E.on] : null);
}
// ---- when and how it hits ----
// The move that is already here, as it is: its hits and its name can be changed without making it again.
function keepOffer(mv){ $('offer').innerHTML = '<button class="sec" id="kp" style="width:100%">Keep \u201C' + esc(cut(mv.name, 26)) + '\u201D, change its hits or look</button>'; }
function keepIt(){
  var mv = JSON.parse(JSON.stringify(slotted())); E.keep = true; E.of = [mv]; E.on = 0;
  $('offer').innerHTML = '<div style="margin:14px 0 8px">' + types(mv.ty) + '<p style="margin:6px 0">' + esc(descr(mv)) + '</p>' + bar(mv) + '</div><div id="tune"></div><div id="look"></div><h2>Name</h2><input class="inp" id="nm" maxlength="40" autocomplete="off" value="' + esc(mv.name) + '"><button class="big" id="teach" style="margin-top:10px">Save</button>'; tuner(mv);
  $('tune').scrollIntoView({ block:'start', behavior:'smooth' });
}
var WHEN = [['own', 'As it comes'], ['peak', 'Loudest moment'], ['words', 'Each word'], ['tick', 'All through'], ['end', 'After the clip']], HOWS = [['even', 'All the same'], ['rise', 'Building up'], ['first', 'Big start'], ['last', 'Big finish']];
function r2(x){ return +x.toFixed(2); }
function ownAt(mv){ var n = B.parts({ h:mv.h }, M[mv.id]).length; return when(mv, M[mv.id].t, n).map(r2); }
function tuner(mv){
  var el = $('tune'); E.tune = null; E.fx = null; if (!el || !mv) return; var q = M[mv.id];
  if (!E.keep) { mv.s = E.c.s; mv.e = E.c.e; mv.ts = E.c.ts; mv.pk = E.c.pk; mv.ins = noticedIn(E.c); if (mv.ins.indexOf(mv.look) < 0) mv.look = mv.ins[0]; } else looks([mv], E.me);
  looker(mv);
  if (q.c === 'X' || q.t === 'none') { el.innerHTML = '<h2>When it hits</h2><div class="sub">' + (q.c === 'X' ? 'This one is a trick, so it has no hits to place. It works as soon as the clip ends.' : 'This one lands two turns later, so there is nothing to place.') + '</div>'; return; }
  E.tune = { mv:mv, at:(mv.at || ownAt(mv)).slice(), how:mv.how || 'even', pre:mv.at ? '' : 'own', lit:{}, head:null };
  el.innerHTML = '<h2>When it hits</h2><div class="chips" id="wh"></div><canvas id="hits" style="height:96px"></canvas><div class="sub" id="hn"></div><h2>How it hits</h2><div class="chips" id="hw"></div><button class="sec" id="tryit" style="width:100%">\u25B6 Try it</button>';
  pads($('hits')); tuned();
}
// the look: any instrument that was heard in the clip, tried out on a small stage
var FXT = 0;
function looker(mv){
  $('look').innerHTML = '<h2>How it looks</h2><div class="chips">' + mv.ins.map(function(k){ return '<button class="chip' + (k === mv.look ? ' on' : '') + '" data-look="' + k + '">' + esc(k === 'voc' ? 'Voice' : B.WHY[k].charAt(0).toUpperCase() + B.WHY[k].slice(1)) + ': ' + BeatFx.NAMES[k].toLowerCase() + '</button>'; }).join('') + '</div><canvas id="mini" style="height:150px"></canvas>';
  var c = $('mini'), im = new Image(), u = art(E.me.t), col = B.TYPE[mv.ty].c, at = function(){ var w = c.clientWidth; return [{ x:Math.max(56, w * .2), y:98, w:66 }, { x:w - Math.max(56, w * .2), y:56, w:58 }]; };
  var st = E.fx = { mv:mv, col:col, stage:new BeatFx.Stage(c, at, function(g){ at().forEach(function(p, i){ g.fillStyle = i ? '#4b3f38' : col; g.beginPath(); g.roundRect(p.x - p.w / 2 - 3, p.y - p.w / 2 - 3, p.w + 6, p.w + 6, 10); g.fill(); if (!i && im.complete && im.naturalWidth) g.drawImage(im, p.x - p.w / 2, p.y - p.w / 2, p.w, p.w); }); }) };
  im.onload = function(){ st.stage.wake(); }; if (u) im.src = u; st.stage.wake();
}
function aims(mv){ var q = M[mv.id]; return q && (q.c !== 'X' || q.fx.some(function(e){ return e.st || e.dn || e.cu; }) || /^(leech|encore|mute|poison|taunt|even|spread|flip|mix)$/.test(q.x || '')); }   // does it do something to the other side?
function lookGo(){ var x = E.fx; if (!x) return; x.stage.clear(true); x.stage.play({ from:0, kind:x.mv.look, col:x.col, t0:performance.now(), d:.9, hits:aims(x.mv) ? [.5] : [] }); clearTimeout(FXT); FXT = setTimeout(function(){ if (E && E.fx === x) x.stage.burst(aims(x.mv) ? 1 : 0, x.mv.look, x.col, .5); }, 500); }
function tuned(){
  var T = E.tune, mv = T.mv; if (T.pre === 'own') { delete mv.at; delete mv.how; } else { mv.at = T.at.slice(); mv.how = T.how; }
  $('wh').innerHTML = WHEN.map(function(w){ return '<button class="chip' + (T.pre === w[0] ? ' on' : '') + '" data-w="' + w[0] + '">' + w[1] + '</button>'; }).join('') + (T.pre ? '' : '<span class="chip on">Your own</span>');
  $('hw').innerHTML = HOWS.map(function(w){ return '<button class="chip' + (T.pre !== 'own' && T.how === w[0] ? ' on' : '') + '" data-h="' + w[0] + '"' + (T.at.length < 2 ? ' disabled' : '') + '>' + w[1] + '</button>'; }).join('');
  $('hn').textContent = (T.at.length === 1 ? '1 hit' : T.at.length + ' hits') + '. Tap to add one, drag to move it, tap a hit to take it away. The total damage stays the same.'; drawHits();
}
function drawHits(){
  var T = E && E.tune, c = $('hits'); if (!T || !c || !c.clientWidth) return; var w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio || 1), g, mv = T.mv, d = mv.e - mv.s, env = E.so.env, top = E.so.rms * 3, col = B.TYPE[mv.ty].c, x;
  c.width = w * r; c.height = h * r; g = c.getContext('2d'); g.scale(r, r); var X = function(t){ return HP + t / d * (w - HP * 2); };
  g.fillStyle = '#6d5e54'; for (x = HP; x < w - HP; x += 3) { var i0 = Math.floor((mv.s + (x - HP) / (w - HP * 2) * d) / HOP), v = Math.max(env[i0] || 0, env[i0 + 1] || 0), y = Math.max(1, Math.min(1, v / top) * (h - 34) / 2); g.fillRect(x, h / 2 + 6 - y, 2, y * 2); }
  g.font = '700 11px system-ui'; g.fillStyle = '#e8dccf'; var end = -9; E.ly.W.forEach(function(k){ var p = X(k.t - mv.s); if (k.t >= mv.s - .05 && k.t < mv.e && p > end) { g.fillText(k.w, p, h - 4); end = p + g.measureText(k.w).width + 4; } });
  var P0 = B.parts(mv, M[mv.id]), mx = Math.max.apply(null, P0); T.at.forEach(function(t, k){ var p = X(t), R = 7 + 7 * (P0[k] || 0) / mx, lit = T.lit[k] > performance.now(); g.fillStyle = lit ? '#fff' : col; g.fillRect(p - 1.5, 16, 3, h - 32); g.beginPath(); g.arc(p, 17, lit ? R + 3 : R, 0, 7); g.fill(); });
  if (T.head != null) { g.fillStyle = '#fff'; g.fillRect(X(T.head) - 1, 0, 2, h); }
}
var HP = 18;
function pads(c){
  var o = null, at = function(e){ var T = E.tune, d = T.mv.e - T.mv.s; return B.clamp((e.offsetX - HP) / (c.clientWidth - HP * 2), 0, 1) * d; };
  c.addEventListener('pointerdown', function(e){ var T = E.tune; if (!T) return; var t = at(e), reach = 20 / (c.clientWidth - HP * 2) * (T.mv.e - T.mv.s), k = -1; T.at.forEach(function(x, i){ if (Math.abs(x - t) < reach && (k < 0 || Math.abs(x - t) < Math.abs(T.at[k] - t))) k = i; }); hush(); o = { k:k, x:e.offsetX, moved:false };
    if (k < 0) { if (T.at.length >= B.MAXHITS) { o = null; $('hn').textContent = B.MAXHITS + ' hits is the most. Tap one to take it away first.'; return; } T.at.push(r2(t)); T.at.sort(function(a, b){ return a - b; }); o.k = T.at.indexOf(r2(t)); o.fresh = true; T.pre = ''; tuned(); }
    try { c.setPointerCapture(e.pointerId); } catch(x){} });
  c.addEventListener('pointermove', function(e){ var T = E && E.tune; if (!o || !T) return; if (!o.moved && Math.abs(e.offsetX - o.x) < 5) return; o.moved = true; var lo = o.k ? T.at[o.k - 1] + .06 : 0, hi = o.k < T.at.length - 1 ? T.at[o.k + 1] - .06 : T.mv.e - T.mv.s; if (hi < lo) return; T.at[o.k] = r2(B.clamp(at(e), lo, hi)); T.pre = ''; tuned(); });
  c.addEventListener('pointerup', function(){ var T = E && E.tune; if (o && T && !o.moved && !o.fresh && T.at.length > 1) { T.at.splice(o.k, 1); T.pre = ''; tuned(); } o = null; });
  c.addEventListener('pointercancel', function(){ o = null; });
}
function tryIt(){                                                            // plays the clip with its hits lighting up
  var T = E.tune, mv = T.mv, d = mv.e - mv.s; hush(); var lat = sound(bufOf(slice(E.so, mv.s, mv.e))) || 0, t0 = performance.now() + lat, k = 0, me = T.run = {}, X = E.fx; clearTimeout(FXT); if (X) { X.stage.clear(true); X.stage.play({ from:0, kind:mv.look, col:X.col, t0:t0, d:d, hits:T.at }); }
  (function step(){ if (!E || E.tune !== T || T.run !== me) return; var t = (performance.now() - t0) / 1000; while (k < T.at.length && T.at[k] <= t) { T.lit[k] = performance.now() + 160; if (X) X.stage.burst(1, mv.look, X.col, .3); k++; try { if (navigator.vibrate) navigator.vibrate(18); } catch(x){} } T.head = t < d ? Math.max(0, t) : null; drawHits(); if (t < d + .4) requestAnimationFrame(step); })();
}
$('offer').addEventListener('click', async function(e){
  if (e.target.closest('#kp')) return keepIt();
  if (e.target.closest('#tryit')) return tryIt();
  var lk = e.target.closest('[data-look]'); if (lk) { hush(); if (E.tune) E.tune.run = null; E.fx.mv.look = lk.dataset.look; lk.parentNode.querySelectorAll('.chip').forEach(function(b){ b.classList.toggle('on', b === lk); }); return lookGo(); }
  var hc = e.target.closest('[data-w],[data-h]');
  if (hc) { var T = E.tune; hush(); T.run = null; T.head = null; if (hc.dataset.w) { T.pre = hc.dataset.w; T.at = T.pre === 'own' ? ownAt(T.mv) : when(T.mv, T.pre, T.pre === 'words' ? T.mv.ts.length : T.pre === 'tick' ? 6 : 1).map(r2); if (T.pre === 'own') T.how = 'even'; } else { T.how = hc.dataset.h; if (T.pre === 'own') T.pre = ''; } return tuned(); }
  if (e.target.closest('#mr')) return more();
  if (e.target.closest('#teach')) { if (E.keep) { var kv = E.of[0]; kv.name = $('nm').value.trim() || plain(kv); settle(kv); hush(); E = null; return moves(); } var mv = dress(E.of[E.on], E.c, $('nm').value.trim()), me = E; settle(mv); await keep(me.me.id, all(me.me.id), me.so); try { PPHub.event('move'); } catch(x){} E = null; return moves(); }
  var x = e.target.closest('.mv'); if (x) { if ($('nm') && $('nm').value !== E.def) E.name = $('nm').value; E.on = +x.dataset.i; E.name = E.c.text ? E.name : null; offer(); E.def = $('nm').value; $('teach').scrollIntoView({ block:'end', behavior:'smooth' }); }
});
$('mback').addEventListener('click', function(){ hush(); E = null; moves(); });

// ---------------- the tour ----------------
var ICON = { fight:'', rival:'<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/>', rest:'<path d="M19 14.5A8 8 0 1 1 10 4.6a6.5 6.5 0 0 0 9 9.9z"/>', shop:'<path d="M4 9h16l-1.4 11H5.4zM8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>', chest:'<path d="M4 11V9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M4 11h16v8H4zM10.5 11h3v3.5h-3z"/>', guard:'<path d="M12 3a8 8 0 0 0-8 8c0 3 1.500 4.500 3 5.500V20h10v-3.500c1.500-1 3-2.500 3-5.500a8 8 0 0 0-8-8zM9 11v1.200M15 11v1.200M10.500 20v-2.500M13.500 20v-2.500"/>', mystery:'<path d="M8.5 9a3.6 3.6 0 1 1 5 3.3c-1.1.5-1.5 1.1-1.5 2.4M12 18.6v.2"/>', boss:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>' };
function icon(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>'; }
var rnd = Math.random, RIVAL = 'Opposing Press Player';
function pool(run){ return LIB.map(function(s){ return s.id; }); }
function begin(){
  var me = lead(), b = S.b[me.id]; prepped = {};
  S.run = R.start({ songs:LIB.filter(function(s){ return s.id !== me.id; }).map(function(s){ return { id:s.id, type:s.type }; }), tour:S.lv, show:0, lead:{ id:me.id, mv:JSON.parse(JSON.stringify(setl(b).map(function(i){ return b.mv[i]; }))) } }, rnd); if (b.show && !faced(me.id)) S.run.show = 1;
  save(); ev('run'); map();
}
function ev(k, v){ try { PPHub.event(k, v); } catch(e){} }
function lose(){ S.run = null; save(); prepped = {}; }
// where the tour stands: in the middle of a stop, or at the map
function proceed(){
  var run = S.run; if (!run) return home(); run.band = run.band.filter(function(b){ return info(b.id); });
  if (!run.band.length) { lose(); home(); return tell('The songs of this tour are no longer in your library.'); }
  var p = run.pend; if (!p) return onward(); if (p.k === 'cards') return prizes(); if (p.k === 'won') return next(); if (p.k === 'full') return fullUp(); if (p.k === 'steal') return steal(); if (p.k === 'over') return finale(); return stop();
}
function bandBar(run, tap){ return '<div class="band">' + run.band.map(function(b, i){ return '<button class="bm1' + (b.hp > 0 ? '' : ' ko') + '" style="--c:' + col(b.id) + '" data-' + (tap || 'mem') + '="' + i + '">' + cover(b.id) + '<span class="hp"><i style="width:' + b.hp * 100 + '%;background:' + hpc(b.hp) + '"></i></span></button>'; }).join('') + Array(R.BAND - run.band.length).fill('<span class="bm1 none"></span>').join('') + '</div>'; }
function hpc(r){ return r > .5 ? '#55d66b' : r > .2 ? '#ffc63a' : '#ff5548'; }
function map(){
  var run = S.run; show('map'); BeatScene.stop(); hush(); if (skip) skip(); G = F = null; R.back(run); var L = R.lvl(run), A = run.sub && R.SUBS[run.sub.id], o = R.open(run), W = 100, RH = A ? 170 : 104, H = RH * L.map.length + 40, Y = function(y){ return H - 62 - y * RH; };
  $('mtop').innerHTML = '<button class="back" data-go="home" aria-label="Back">\u2039</button><h1>' + (A ? A.n : R.TOURS[run.tour].n) + '</h1><span class="tip">' + run.tips + ' tips</span>';
  var s = '<svg viewBox="0 0 100 ' + H + '" preserveAspectRatio="none">'; $('map').className = 'scr on' + (A ? ' deep' : ''); if (A) { $('map').style.setProperty('--f', A.c[0]); $('map').style.setProperty('--l', A.c[1]); } L.map.forEach(function(row, y){ row.forEach(function(n, k){ n.to.forEach(function(q){ var m = L.map[y + 1][q], was = L.path[y] === k && L.path[y + 1] === q, next = y === L.y && k === L.x; s += '<path class="' + (was ? 'was' : next ? 'next' : '') + '" d="M' + n.x * W + ' ' + Y(y) + 'C' + n.x * W + ' ' + (Y(y) - RH / 2) + ' ' + m.x * W + ' ' + (Y(y + 1) + RH / 2) + ' ' + m.x * W + ' ' + Y(y + 1) + '"/>'; }); }); }); s += '</svg>';
  L.map.forEach(function(row, y){ row.forEach(function(n, k){ var can = y === L.y + 1 && o.indexOf(k) >= 0, was = L.path[y] === k; s += '<button class="nd ' + n.t + (can ? ' can' : '') + (was ? ' was' : '') + (y === L.y && k === L.x ? ' me' : '') + '" style="left:' + n.x * 100 + '%;top:' + Y(y) + 'px' + (n.t === 'fight' ? ';--c:' + col(n.foe[0]) : '') + '" ' + (can ? 'data-n="' + k + '"' : 'disabled') + ' aria-label="' + n.t + '">' + (n.t === 'fight' ? cover(n.foe[0]) : icon(n.t)) + '</button>'; }); });
  $('mapb').innerHTML = '<div class="road" style="height:' + H + 'px">' + s + '</div>'; arts($('mapb')); $('mbar').innerHTML = bandBar(run) + (A ? '<button class="sec" data-go="out">Way out</button>' : ''); $('mbar').innerHTML += (Object.keys(run.pk).length ? '<button class="sec" data-go="perks">Perks<b>' + Object.keys(run.pk).length + '</b></button>' : ''); arts($('mbar'));
  $('mapb').scrollTop = Y(L.y + 1) - $('mapb').clientHeight * .62;
  prefetch(run, o);
}
$('map').addEventListener('click', function(e){
  var x = e.target.closest('[data-go],[data-n],[data-mem]'), run = S.run; if (!x || !run) return; ctx();
  if (x.dataset.go === 'home') return home(); if (x.dataset.go === 'out') { run.sub = null; return onward(); } if (x.dataset.go === 'perks') return sheet(Object.keys(run.pk).map(function(k){ return '<div class="pk"><b>' + B.PERKS[k].n + '</b><span>' + B.PERKS[k].d + '</span></div>'; }).join(''));
  if (x.dataset.mem) return member(+x.dataset.mem);
  if (held) { held = null; return; } go1(+x.dataset.n);
});
function match(run, f){ var g = [], b = []; run.band.forEach(function(m){ if (m.hp <= 0) return; var s = info(m.id), x = B.eff(s.type, f.type) - B.eff(f.type, s.type); if (x > .3) g.push(s.t.title); else if (x < -.3) b.push(s.t.title); }); return (g.length ? '<p class="sub"><span class="g">Good match:</span> ' + esc(g.map(function(t){ return cut(t, 26); }).join(', ')) + '</p>' : '') + (b.length ? '<p class="sub"><span class="w">Bad match:</span> ' + esc(b.map(function(t){ return cut(t, 26); }).join(', ')) + '</p>' : ''); }
function member(i){
  var run = S.run, b = run.band[i], s = info(b.id); sheet(cover(b.id, 'mid') + '<b>' + esc(s.t.title) + '</b><p>' + types(s.type, s.style) + '</p><p class="sub">' + B.STYLE[s.style].d + '</p>' + b.mv.map(function(mv){ return '<div class="pk" style="--c:' + B.TYPE[mv.ty].c + '"><b>' + esc(mv.name) + (mv.up ? ' <em>+' + mv.up + '</em>' : '') + '</b><span>' + esc(descr(mv)) + '</span>' + bar(mv) + '</div>'; }).join('') + (shw(b.id) ? '<div class="pk star"><b>' + esc(shw(b.id).name) + '</b><span>' + esc(descr(shw(b.id))) + '</span></div>' : '') + (i ? '<button class="big" data-r="first" data-k="' + i + '">Send out first</button>' : '')); arts($('ovb'));
}

// ---------------- getting songs ready ----------------
// A song's moves and clips, decoded once and kept for this tour. One at a time: a decoded song is large.
var prepped = {}, line = Promise.resolve();
function prep(id, star){
  var key = id + (star ? '*' : ''); if (prepped[key]) return prepped[key];
  var p = prepped[key] = line.catch(function(){}).then(function(){ return Promise.race([work(), new Promise(function(_, no){ setTimeout(function(){ no(new Error('took too long')); }, 60000); })]); }); line = p; p.catch(function(){ delete prepped[key]; }); return p;   // one that never opens must not hold up the rest
  async function work(){
    var s = info(id), b = S.b[id], so, mv, sh; if (!s) throw new Error('gone'); if (b) { mv = b.mv; sh = b.show || null; if (mv.some(function(q){ return !q.look; })) looks(mv, s); if (!star || sh) return { mv:mv, show:sh, bufs:await clipsOf(s.t, mv.concat(sh ? [sh] : [])) }; }
    mv = mv || await scanned(id); so = await open(s.t); mv = mv || await autoMoves(so, s); if (star && !sh) sh = autoShow(so, s, mv); return { mv:mv, show:sh, bufs:mv.concat(sh ? [sh] : []).map(function(q){ return bufOf(slice(so, q.s, q.e)); }) };
  }
}
function autoShow(so, s, mv){ var m = mv.slice().sort(function(a, b){ return (b.p || 0) - (a.p || 0); })[0], c = describe(so, m.s, m.e, null, s, null), q = B.learnable(c, 6, B.SHOWS)[0]; dress(q, c, m.name); return looks([q], s)[0]; }
function prefetch(run, o){                                                  // the next stops, while you look at the map
  var keepIds = {}; run.band.forEach(function(b){ keepIds[b.id] = 1; }); o.forEach(function(k){ (R.lvl(run).map[R.lvl(run).y + 1][k].foe || []).forEach(function(i){ keepIds[i] = 1; }); }); Object.keys(prepped).forEach(function(k){ if (!keepIds[k.replace('*', '')]) delete prepped[k]; });
  o.forEach(function(k){ var L = R.lvl(run), n = L.map[L.y + 1][k]; if (n.foe && info(n.foe[0])) prep(n.foe[0], R.power({ tour:run.tour, y:run.y + (run.sub ? 0 : 1) }, n).show).catch(function(){}); });
}

// ---------------- stops ----------------
function go1(k){ var run = S.run, n = R.step(run, k); if (!n) return; run.pend = { k:'stop' }; save(); try { PPHub.best('stop', run.y + 1); } catch(e){} stop(); }
function stop(){
  var run = S.run, n = R.here(run); if (run.at && !run.mob) return run.at.next || run.at.done ? onward() : scene(); if (n.foe) return fight();
  if (n.t === 'rest') { R.rest(run); clear(); return deal('A night off', 'Everyone is rested.', [], '<button class="big" data-d="map">Back on the road</button>', 1); }
  if (n.t === 'shop') { if (!run.pend.o) { run.pend = { k:'stop', o:R.shop(run, own(run), rnd) }; save(); } return shop(); }
  R.arrive(run, R.place(n)); save(); scene();
}
// on with it: more to see at this place, or back to the map
function onward(){ var run = S.run; if (R.on(run)) { run.pend = { k:'stop' }; save(); return scene(); } run.pend = null; save(); map(); }
// a place is a picture: touch something in it and it happens
var later1 = 0;
function scene(){
  var run = S.run, c = R.look(run), a = run.at; clearTimeout(later1); show('place'); BeatScene.stop(); hush(); G = F = null; $('pbg').innerHTML = BeatPlaceArt.back(c.bg); $('pcard').innerHTML = '';
  $('pit').innerHTML = c.it.map(function(q, i){ return '<button class="prop' + (a.used.indexOf(i) >= 0 ? ' used' : '') + '" data-i="' + i + '" aria-label="' + esc(q.n) + '" style="left:' + q.x + '%;top:' + q.y + '%;--s:' + q.s + ';--i:' + i + '">' + BeatPlaceArt.prop(a.as[i] || q.p) + '</button>'; }).join('');
  words(a.say || c.d); $('place').className = 'scr on'; pbars();
}
// a tap just beside something thin still counts
function near(e){ var best = null, d = 1e9; if (!e.target.closest('#pst')) return null; $('pit').querySelectorAll('.prop:not(.used)').forEach(function(p){ var r = p.getBoundingClientRect(), m = 6, z; if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return; z = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2) / r.width; if (z < d) { d = z; best = p; } }); return best; }
function words(t){ var p = $('pcap').firstChild; p.textContent = t; again(p, 'new'); }
function pbars(){ $('ptip').textContent = S.run.tips + ' tips'; $('pbar').innerHTML = bandBar(S.run); arts($('pbar')); }
$('place').addEventListener('click', function(e){
  var x = e.target.closest('.prop,#pgo,[data-mem]') || near(e), run = S.run, a = run && run.at; if (!a) return; if (a.done || a.next || run.mob) { ctx(); clearTimeout(later1); return run.mob ? stop() : onward(); } if (!x) return; ctx();
  if (x.dataset.mem) return member(+x.dataset.mem); if (x.id === 'pgo') { run.at = null; return onward(); }
  var i = +x.dataset.i, o = R.touch(run, i, pool(run), rnd), t = []; if (!o) return; save(); again(x, 'hit'); buzz(20); words(o.say); if (o.none) return;
  if (run.mob) prep(run.mob.foe[0], false).catch(function(){}); setTimeout(function(){ x.innerHTML = BeatPlaceArt.prop(a.as[i] || R.PLACES[a.p][a.s].it[i].p); }, 160); x.classList.add('used');
  if (o.tips) t.push([(o.tips > 0 ? '+' : '\u2212') + Math.abs(o.tips) + ' tips', o.tips > 0]); if (o.hp) t.push([(o.hp > 0 ? '+' : '\u2212') + Math.round(Math.abs(o.hp) * 100) + '% HP', o.hp > 0]);
  t.forEach(function(q, n){ var p = document.createElement('span'); p.className = 'ppop' + (q[1] ? '' : ' bad'); p.textContent = q[0]; p.style.cssText = 'left:' + x.style.left + ';top:calc(' + x.style.top + ' - ' + (18 + n * 7) + '%)'; $('pit').appendChild(p); });
  if (o.card) { var c = o.card, b; if (c.k === 'up') { b = run.band[c.b].mv[c.i]; b.up--; } var f = face(c); if (b) b.up++; $('pcard').innerHTML = cardHtml(f, 0); arts($('pcard')); }
  if (o.hp < 0) again($('pst'), 'shake'); pbars(); if (o.foe) $('place').classList.add('foe'); if (a.done || a.next) $('place').classList.add('over'); if (o.foe || o.sub || o.go) later1 = setTimeout(function(){ if (S.run === run && $('place').classList.contains('on')) { if (run.mob) stop(); else onward(); } }, o.card ? 3200 : 1700 + o.say.length * 12);
});
function own(run){ var o = {}; run.band.forEach(function(b){ if (S.b[b.id]) o[b.id] = S.b[b.id].mv; }); return o; }
function clear(){ S.run.pend = null; save(); }
function face(c){                                                           // what is on a card: { c: colour, a: song, k: small line, n: title, d: text }
  var run = S.run, b = c.b != null && run.band[c.b], q = c.k === 'up' && b.mv[c.i];
  if (c.k === 'perk') return { c:'#ffd84a', k:'Perk', n:B.PERKS[c.id].n, d:B.PERKS[c.id].d }; if (c.k === 'heal') return { c:'#55d66b', k:'Rest', n:'Heal ' + Math.round(c.f * 100) + '%', d:'For the whole band. Knocked-out songs come back.' };
  if (c.k === 'up') return { c:B.TYPE[q.ty].c, a:b.id, k:'Upgrade', n:q.name, d:M[q.id].c === 'X' ? 'Goes before other moves.' : q.p ? 'Power ' + pow(q) + ' becomes ' + Math.round(M[q.id].p * (1 + .15 * ((q.up || 0) + 1))) + '.' : '15% stronger.' };
  return { c:B.TYPE[c.mv.ty].c, a:b.id, k:'New move', n:c.mv.name, d:descr(c.mv) };
}
function cardHtml(f, i, foot){ return '<button class="card" style="--c:' + f.c + ';--i:' + i + '" data-c="' + i + '"><span class="flip"><span class="bk"></span><span class="fr">' + (f.a ? cover(f.a) : '<span class="cov pkc">' + (f.k === 'Perk' ? '\u2605' : '+') + '</span>') + '<i>' + esc(f.k) + '</i><b>' + esc(f.n) + '</b><small>' + esc(f.d) + '</small>' + (foot || '') + '</span></span></button>'; }
function deal(t, sub, cards, foot, bar){ show('deal'); BeatScene.stop(); $('dt').textContent = t; $('ds').textContent = sub || ''; $('dc').innerHTML = cards.join(''); $('dc').className = 'cards n' + cards.length; $('df').innerHTML = foot || ''; $('db').innerHTML = bar && S.run ? bandBar(S.run) : ''; arts($('deal')); $('dw').scrollTop = 0; }
function prizes(){ var p = S.run.pend; deal('Pick one', p.t ? '+' + p.t + ' tips' : '', p.c.map(function(c, i){ return cardHtml(face(c), i); }), '', 1); }
function shop(){ var run = S.run, o = run.pend.o; deal('Merch table', run.tips + ' tips', o.map(function(x, i){ return x.sold ? '' : cardHtml(face(x.c), i, '<u' + (run.tips < x.p ? ' class="no"' : '') + '>' + x.p + ' tips</u>'); }), '<button class="big" data-d="map">Back on the road</button>', 1); }
function songCard(id, i){ var s = info(id); return cardHtml({ c:B.TYPE[s.type].c, a:id, k:B.TYPE[s.type].n + ' ' + B.STYLE[s.style].n, n:s.t.title, d:artist(s.t) }, i); }
function steal(){ var p = S.run.pend; deal('Take one with you', S.run.over ? 'It stays in your collection.' : '', p.ids.map(songCard), '<button class="sec" data-d="nosteal">None of them</button>', !S.run.over); }
function fullUp(){ var p = S.run.pend, s = info(p.m.id); deal('Your band is full', 'Who makes room for ' + cut(s.t.title, 30) + '?', S.run.band.map(function(b, i){ return songCard(b.id, i); }), '<button class="sec" data-d="stay">Nobody. It waits at home.</button>'); }
function next(){                                                            // after a win: the new song, then a rival's, then the cards
  var run = S.run, p = run.pend, q = p.q; if (p.m) { if (R.join(run, p.m)) delete p.m; else { run.pend = { k:'full', m:p.m, q:q }; save(); return fullUp(); } }
  if (q.ids) { run.pend = { k:'steal', ids:q.ids, q:{ t:q.t, big:q.big } }; save(); return steal(); }
  if (run.over) { run.pend = { k:'over' }; save(); return finale(); }
  run.pend = { k:'cards', t:q.t, c:R.cards(run, own(run), q.big, rnd) }; save(); prizes();
}
$('deal').addEventListener('click', async function(e){
  var x = e.target.closest('[data-d],[data-c],[data-mem]'), run = S.run; if (!x) return; ctx(); if (x.dataset.mem) return member(+x.dataset.mem); var d = x.dataset.d, p = run && run.pend;
  if (d === 'map') return onward(); if (d === 'home') return home();
  if (d === 'nosteal' || d === 'stay') { run.pend = { k:'won', q:p.q }; return next(); }
  if (x.dataset.c == null || x.classList.contains('used')) return; if (!p) return run && onward(); var i = +x.dataset.c;
  if (p.k === 'cards') { x.classList.add('used', 'took'); R.take(run, p.c[i]); clear(); setTimeout(function(){ if (S.run === run && $('deal').classList.contains('on')) onward(); }, 420); return; }
  if (p.k === 'stop') { var it = p.o[i]; if (run.tips < it.p) return; run.tips -= it.p; R.take(run, it.c); it.sold = 1; p.o.forEach(function(z){ if (!z.sold && (z.c.k === 'move' || z.c.k === 'up') && !still(run, z.c)) z.sold = 1; }); save(); return shop(); }
  if (p.k === 'full') { R.join(run, p.m, i); run.pend = { k:'won', q:p.q }; return next(); }
  if (p.k === 'steal') { x.classList.add('used'); var id = p.ids[i]; try { busy(cut(info(id).t.title, 40) + ' is packing'); await adopt(id); } catch(err){ console.warn(err); busy(); return lost(); } busy(); run.pend = { k:'won', q:p.q }; if (run.over) run.last = [id]; else run.pend.m = { id:id, hp:.6, mv:copy3(id) }; save(); return next(); }
});
function still(run, c){ var b = run.band[c.b]; return c.k === 'up' ? (b.mv[c.i].up || 0) < (M[b.mv[c.i].id].c === 'X' ? 1 : 3) : b.mv.length < R.MAXMV && !b.mv.some(function(q){ return q.id === c.mv.id; }); }
function copy3(id){ var b = S.b[id]; return JSON.parse(JSON.stringify(setl(b).map(function(i){ return b.mv[i]; }))); }
async function adopt(id){ var k = await (prepped[id + '*'] || prep(id)); if (!S.b[id]) S.b[id] = { mv:JSON.parse(JSON.stringify(k.mv)), five:1, sty:info(id).style, fit:info(id).style }; if (!S.col[id]) ev('catch'); S.col[id] = 1; delete prepped[id]; delete prepped[id + '*']; prepped[id] = Promise.resolve({ mv:S.b[id].mv, show:S.b[id].show || null, bufs:k.bufs.slice(0, k.mv.length) }); save(); }
function finale(){
  var run = S.run, won = run.over === 'won', n = R.prize(run), k = PPHub.points() != null, f = run.beat || []; if (won) { S.tw++; S.done = S.done || {}; S.done[run.tour] = 1; ev('tour'); if (run.tour === 2) ev('stadium'); } if (k && n) PPHub.pay(n, won ? 'finished a tour on ' + R.TOURS[run.tour].n : 'tour of ' + run.won + (run.won === 1 ? ' win' : ' wins'));
  var hint = ''; if (!won && f.length) { var c = {}; f.forEach(function(id){ var s = info(id); if (s) B.LOOP.forEach(function(t){ c[t] = (c[t] || 0) + B.eff(t, s.type) - B.eff(s.type, t); }); }); var t = B.LOOP.slice().sort(function(a, b){ return c[b] - c[a]; })[0]; hint = '<p class="hint">' + types(t) + '<span>would have been a better match.</span></p>'; }
  var got = run.got.concat(run.last || []).filter(function(i, j, l){ return info(i) && l.indexOf(i) === j; }); lose();
  deal(won ? 'Tour finished!' : 'The tour is over', R.TOURS[run.tour].n + '. ' + run.won + (run.won === 1 ? ' win' : ' wins') + (won ? '' : ', stop ' + (run.y + 1) + ' of ' + R.ROWS) + (k && n ? '. +' + n + ' points' : ''), got.map(songCard), hint + '<button class="big" data-d="home">Done</button>');
  $('dc').querySelectorAll('.card').forEach(function(b){ b.classList.add('used'); });
}

// ---------------- the fight ----------------
var F = null, G = null, skip = null, FX = null;
function wait(ms){ var g = G; return new Promise(function(res, rej){ var done = function(){ clearTimeout(t); if (skip === done) skip = null; if (g !== G) rej(0); else res(); }, t = setTimeout(done, ms); skip = done; }); }
$('say').addEventListener('pointerdown', function(){ if (skip) skip(); });
function name(id){ var s = info(id); return cut(s ? s.t.title : '?', 24); }
async function fight(){
  var run = S.run, nd = R.here(run), P0 = R.power(run, nd), ids = pool(run), W = R.foes(run, nd, ids, rnd), rival = nd.t === 'rival' || nd.t === 'boss', bufs = {}, foes = [], mine = []; ctx(); hush(); var id, k, i;
  W.ids = W.ids.filter(info);
  try { for (i = 0; i < run.band.length; i++) { if (run.band[i].hp <= 0) continue; id = run.band[i].id; busy(name(id) + ' is warming up'); await clipsFor(run.band[i], bufs); } } catch(err){ console.warn(err); busy(); map(); return tell(name(id) + ' could not be opened. Is the file still there?'); }
  var add = function(id, k){ var s = info(id), mv = k.mv.slice(0, P0.moves), sh = P0.show ? k.show : null; bufs[id] = k.bufs.slice(0, mv.length).concat(sh ? [k.bufs[k.mv.length]] : []); return B.buddy({ id:id, name:cut(s.t.title, 24), style:s.style, type:s.type, st:R.scaled(s.st, P0.st), moves:mv, crit:s.crit, show:sh }); };
  var later = [], tries = 0; busy(rival ? RIVAL + ' is on the way' : 'Something is coming');
  while (foes.length < W.out[1] && tries++ < 6) { id = W.ids.shift() || ids[Math.floor(rnd() * ids.length)]; if (run.band.some(function(b){ return b.id === id; }) && ids.length > run.band.length || foes.some(function(f){ return f.id === id; })) continue; try { foes.push(add(id, await prep(id, P0.show))); } catch(err){ console.warn(err); } }
  busy(); if (!foes.length) { run.mob = null; onward(); return tell('None of the songs I tried could be opened, so this stop is skipped.'); }
  W.out[1] = Math.min(W.out[1], foes.length); if (W.out[1] < 2) W.out[0] = 1;
  run.band.forEach(function(b){ var s = info(b.id), sh = shw(b.id), fc = faced(b.id); mine.push(B.buddy({ id:b.id, name:cut(s.t.title, 24), style:s.style, type:s.type, st:B.perked(s.st, run.pk), moves:b.mv, crit:s.crit, show:sh && bufs[b.id] && bufs[b.id][b.mv.length] ? sh : null, face:fc, pk:run.pk, at:b.hp })); });
  // the rest of a rival's band gets ready while the first song fights
  var rest = W.ids.map(function(id){ var s = info(id), f = B.buddy({ id:id, name:cut(s.t.title, 24), style:s.style, type:s.type, st:R.scaled(s.st, P0.st), moves:[], crit:s.crit }); f.wait = 1; foes.push(f); return prep(id, P0.show).then(function(k){ if (!f.wait) return; f.wait = 0; var z = add(id, k); f.moves = z.moves; f.show = z.show; f.shows = z.shows; }, function(err){ console.warn(err); f.wait = 0; if (f.pos == null) f.hp = 0; }); });
  F = new B.Battle(mine, foes, rnd, { out:W.out, wild:W.wild, grit:P0.grit }); var g = G = { bufs:bufs, on:[null, null, null, null], hp:{}, hy:F.hype[0], ready:Promise.all(rest), rival:rival, nd:nd, big:F.out[1] > 1 || F.out[0] > 1 };
  show('fight'); $('fight').classList.toggle('duo', g.big); FX = new BeatFx.Stage($('fx'), spotsNow); $('dock').classList.add('wait'); $('acts').innerHTML = ''; $('mvs').innerHTML = ''; $('say').textContent = ''; $('cap').className = ''; [0, 1, 2, 3].forEach(function(w){ $('s' + w).className = 'side off'; $('i' + w).className = 'info off'; });
  var f0 = foes[0], s0 = info(f0.id); BeatScene.start($('scene'), { type:s0.type, bpm:s0.bpm, seed:B.hash(f0.id) * 1e9, col:[0, 1, 2, 3].map(function(w){ return F.s[w] ? B.TYPE[F.s[w].type].c : '#888'; }) }); hype(); buttons();
  try {
    var v = $('vs'); v.innerHTML = rival ? '<b>' + RIVAL + '</b><span>challenges you!</span>' : cover(f0.id) + '<b>' + esc(f0.name) + '</b>'; v.style.setProperty('--c', B.TYPE[f0.type].c); arts(v); v.className = 'on' + (rival ? ' riv' : ''); await wait(rival ? 1900 : 1300); v.className = '';
    for (k = 0; k < 4; k++) { i = [1, 3, 0, 2][k]; if (F.s[i]) { enter(i, F.s[i]); await wait(k > 1 ? 350 : 500); } }
  } catch(x){ return; } finally { $('vs').className = ''; }
  choose();
}
async function clipsFor(b, bufs){
  var s = info(b.id), sh = shw(b.id), fc = faced(b.id), want, k = null, l; looks(b.mv, s); want = b.mv.concat(sh ? [sh] : [], fc ? fc.mv : []);
  if (prepped[b.id]) try { k = await prepped[b.id]; l = want.map(function(q){ var i = k.mv.concat(k.show ? [k.show] : []).findIndex(function(z){ return z.s === q.s && z.e === q.e; }); return k.bufs[i]; }); if (l.every(Boolean)) { bufs[b.id] = l; return; } } catch(e){}   // it was just caught: its clips are here
  bufs[b.id] = await clipsOf(s.t, want);
}
function edge(el, on){ var c = el.firstChild, n = parseInt(getComputedStyle(el).getPropertyValue('--c').trim().slice(1), 16); if (on) c.style.setProperty('--c', '#' + (0xffffff - n).toString(16).padStart(6, '0')); else c.style.removeProperty('--c'); }   // the cover of a switched song is inverted, frame and all
function enter(w, f, hp){ var s = info(f.id), el = $('s' + w); G.on[w] = f; G.hp[f.id] = hp == null ? f.hp : hp; el.className = 'side in' + (f.turned ? ' two' : ''); el.style.setProperty('--c', B.TYPE[f.type].c); edge(el, f.turned); el.style.setProperty('--bt', (60 / (s && s.bpm || 100)).toFixed(3) + 's'); setArt(el.firstChild, s && s.t); $('i' + w).className = 'info'; panel(w); BeatScene.colour(w, B.TYPE[f.type].c); BeatScene.place(); void el.offsetWidth; el.classList.remove('in'); }
function gone(w, how){ var el = $('s' + w); el.classList.add(how || 'out'); $('i' + w).classList.add('off'); setTimeout(function(){ if (G && !G.on[w]) { el.className = 'side off'; BeatScene.place(); } }, 420); G.on[w] = null; }
function say(t, ms){ $('say').textContent = t; return wait(ms || Math.max(700, 340 + t.length * 16)); }
function hpBar(r){ return '<i style="width:' + r * 100 + '%;background:' + hpc(r) + '"></i>'; }
function panel(w){
  var s = G.on[w]; if (!s) return; var hp = G.hp[s.id], tags = s.cond ? '<i class="b">' + B.COND[s.cond] + '</i>' : ''; if (s.v.daze) tags += '<i class="b">Dazed</i>'; if (s.v.rage || s.v.taunt) tags += '<i class="b">Angry</i>'; if (s.v.aim) tags += '<i class="g">Wound up</i>'; if (s.v.spike) tags += '<i class="g">Barbed</i>'; var v = s.v; if (v.nrg) tags += '<i class="g">Energy ' + v.nrg + '</i>'; if (v.chain) tags += '<i class="g">Chain ' + v.chain + '</i>'; if (v.curse) tags += '<i class="b">Curse ' + v.curse + '</i>'; if (v.mix) tags += '<i class="b">Mixed up</i>';
  if (s.v.bind) tags += '<i class="b">In a loop</i>';
  for (var k in s.b) if (s.b[k]) tags += '<i class="' + (s.b[k] > 0 ? 'g' : 'b') + '">' + B.STAT[k] + ' ' + (s.b[k] > 0 ? '+' : '\u2212') + Math.abs(s.b[k]) + '</i>';
  var p = $('i' + w); p.style.setProperty('--c', B.TYPE[s.type].c); p.innerHTML = '<div class="n"><b class="el">' + esc(s.name) + '</b>' + (w % 2 ? '' : '<span>' + hp + '/' + s.max + '</span>') + '</div><div class="hp">' + hpBar(hp / s.max) + '</div>' + types(s.type, s.style) + '<div class="tags">' + tags + '</div>'; $('s' + w).classList.toggle('sleep', s.cond === 'sleep'); $('s' + w).classList.toggle('sub', !!s.v.sub);
}
function setHp(w, hp){ var s = G.on[w]; if (!s) return; G.hp[s.id] = hp; var r = hp / s.max, p = $('i' + w), b = p.querySelector('.hp i'), n = p.querySelector('.n span'); b.style.width = r * 100 + '%'; b.style.background = hpc(r); if (n) n.textContent = hp + '/' + s.max; }
function hype(v){ if (v != null) G.hy = B.clamp(v, 0, 100); $('hype').firstChild.style.width = G.hy + '%'; $('hype').classList.toggle('full', G.hy >= 100); }

// ---- choosing ----
// One song at a time: a move (and who it is for, when two are out), someone else from the band, or a try at catching.
function choose(){ if (!F) return; G.acts = {}; G.q = F.live(0).filter(function(w){ return !F.forced(w); }); G.at = 0; hype(F.hype[0]); ask1(); }
function ask1(){ if (G.at >= G.q.length) return go(G.acts); G.w = G.q[G.at]; G.mode = null; G.pend = null; aimAt(); buttons(); $('say').textContent = 'What will ' + F.s[G.w].name + ' do?'; $('dock').classList.remove('wait'); [0, 2].forEach(function(w){ $('s' + w).classList.toggle('turn', G.q.length > 1 && w === G.w); }); }
function buttons(){
  var w = G.w == null ? F.live(0)[0] : G.w, s = F.s[w]; if (!s) return; var foes = F.live(1), one = foes.length === 1 ? F.s[foes[0]] : null, used = Object.keys(G.acts || {}).map(function(k){ return G.acts[k]; }), bench = F.bench(0).filter(function(f){ return !used.some(function(a){ return a.sw === f; }); });
  if (G.mode === 'swap') { $('mvs').innerHTML = benchCards(bench); arts($('mvs')); $('acts').innerHTML = '<button data-x="back">Back</button>'; return; }
  if (G.mode === 'aim') { $('mvs').innerHTML = ''; $('acts').innerHTML = '<button data-x="back">Back</button>'; return; }
  $('mvs').innerHTML = s.moves.map(function(mv, i){ var q = M[mv.id], e = one && q.c !== 'X' ? B.eff(mv.ty, one.type) : 1; return '<button class="bm" data-i="' + i + '" style="--c:' + B.TYPE[mv.ty].c + '"' + (F.can(w, i) ? '' : ' disabled') + '><b>' + esc(mv.name) + '</b>' + bar(mv) + '<small>' + esc(B.kind(mv)) + (e > 1 ? ' <span class="g">Strong</span>' : e < 1 ? ' <span class="w">Weak</span>' : '') + '</small></button>'; }).join('') + (F.choices(w).length ? '' : '<button class="bm" data-i="hum" style="--c:#aaa"><b>Hum along</b><small>Weak hit</small></button>');
  var c = foes.filter(function(x){ return F.catchable(x); })[0], a = '';
  if (s.show) a += '<button class="show" data-x="show"' + (F.canShow(w) && !used.some(function(z){ return z.m === 'show'; }) ? '' : ' disabled') + '>' + (s.shows > 0 ? s.show.id === 'turn' ? 'Two-Faced' : 'Showtime' : 'Used') + '</button>';
  if (bench.length) a += '<button data-x="swap">Swap</button>'; if (c != null && !used.some(function(z){ return z.cat != null; })) a += '<button class="cat" data-x="catch">Catch ' + Math.round(F.odds(c) * 100) + '%</button>'; if (G.at) a += '<button data-x="undo">Back</button>'; $('acts').innerHTML = a;
}
function benchCards(l){ return l.map(function(f){ var o = F.foes(0).map(function(x){ return F.s[x]; }), e = o.reduce(function(t, x){ return t + B.eff(f.own, x.type) - B.eff(x.own, f.own); }, 0); return '<button class="bm bn" data-b="' + F.team[0].indexOf(f) + '" style="--c:' + B.TYPE[f.own].c + '">' + cover(f.id) + '<span><b class="el">' + esc(f.name) + '</b><span class="hp">' + hpBar(f.hp / f.max) + '</span><small>' + (e > .3 ? '<span class="g">Good match</span>' : e < -.3 ? '<span class="w">Bad match</span>' : B.TYPE[f.own].n.join(' and ')) + '</small></span></button>'; }).join(''); }
function aimAt(l){ [1, 3].forEach(function(w){ $('s' + w).classList.toggle('aim', !!l && l.indexOf(w) >= 0); }); }
function set1(a){ aimAt(); G.acts[G.w] = a; G.at++; ask1(); }
function chose(m){ var s = F.s[G.w], mv = m === 'show' ? s.show : s.moves[m], l = F.live(1); if (l.length > 1 && mv && aims(mv) && !M[mv.id].all) { G.pend = m; G.mode = 'aim'; buttons(); aimAt(l); $('say').textContent = 'Who gets it?'; return; } set1({ m:m, t:l[0] }); }
var held = null;
function hold(box, sel, f){                                                 // hold for details, tap to use
  var t = 0; box.addEventListener('pointerdown', function(e){ var x = e.target.closest(sel); held = null; clearTimeout(t); if (x) t = setTimeout(function(){ if ((G || box.id === 'mapb') && f(x)) held = x; }, 380); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(n){ box.addEventListener(n, function(){ clearTimeout(t); }); });
}
function moveSheet(mv, left){ sheet('<b>' + esc(mv.name) + '</b><p>' + types(mv.ty) + '</p><p>' + esc(descr(mv)) + '</p>' + bar(mv) + '<p class="sub">' + esc(facts(mv, left)) + '</p>'); return true; }
hold($('mapb'), '.nd.can.fight', function(x){ var L = R.lvl(S.run), f = info(L.map[L.y + 1][+x.dataset.n].foe[0]); if (!f) return; sheet(cover(f.id, 'mid') + '<b>' + esc(f.t.title) + '</b><p>' + types(f.type, f.style) + '</p>' + match(S.run, f)); arts($('ovb')); return true; });
hold($('mvs'), '.bm[data-i]', function(x){ var mv = F.s[G.w == null ? 0 : G.w]; mv = mv && mv.moves[+x.dataset.i]; return mv && moveSheet(mv, mv.left); });
hold($('acts'), '.show', function(){ var s = F.s[G.w]; return s && s.show && moveSheet(s.show); });
hold($('arena'), '.side', function(x){ var w = +x.id[1], s = G.on[w]; if (!s || $('dock').classList.contains('wait')) return; var mv = w % 2 ? s.moves.filter(function(q){ return s.seen[q.k]; }) : s.moves; sheet('<b>' + esc(info(s.id).t.title) + '</b><p>' + types(s.type) + '</p>' + (mv.length ? mv.map(function(q){ return '<div class="pk" style="--c:' + B.TYPE[q.ty].c + '"><b>' + esc(q.name) + '</b><span>' + esc(descr(q)) + '</span>' + bar(q) + '</div>'; }).join('') : '<p class="sub">It hasn\u2019t used any moves yet.</p>')); return true; });
$('mvs').addEventListener('click', function(e){ var b = e.target.closest('.bm'); if (held || !b || b.disabled || $('dock').classList.contains('wait')) { held = null; return; } if (b.dataset.b) { var f = F.team[0][+b.dataset.b]; if (G.need != null) return G.send(f); return set1({ sw:f }); } if (b.dataset.i === 'hum') return set1({}); chose(+b.dataset.i); });
$('acts').addEventListener('click', function(e){
  var b = e.target.closest('[data-x]'); if (held || !b || b.disabled || $('dock').classList.contains('wait')) { held = null; return; } var x = b.dataset.x;
  if (x === 'back') { G.mode = null; aimAt(); buttons(); $('say').textContent = 'What will ' + F.s[G.w].name + ' do?'; } if (x === 'undo') { G.at--; delete G.acts[G.q[G.at]]; ask1(); } if (x === 'swap') { G.mode = 'swap'; buttons(); $('say').textContent = 'Who comes in?'; }
  if (x === 'show') chose('show'); if (x === 'catch') set1({ cat:F.live(1)[0] });
});
$('arena').addEventListener('click', function(e){ var s = e.target.closest('.side'); if (held) { held = null; return; } if (G && s && G.mode === 'aim' && s.classList.contains('aim')) set1({ m:G.pend, t:+s.id[1] }); });
// The other side's next song has to be ready before a turn that could bring it in. Says so when that takes a moment, and goes on without the
// slow ones after 20 seconds.
async function backup(g){
  var t = performance.now(), l = function(){ return F.bench(1).filter(function(f){ return f.wait; }); }, need = function(){ return l().length && F.bench(1).length - l().length < F.live(1).length; };
  while (g === G && need()) { if (performance.now() - t > 20000) { l().forEach(function(f){ f.wait = 0; f.hp = 0; }); return; } if (performance.now() - t > 500) $('say').textContent = RIVAL + ' is calling the next song\u2026'; await new Promise(function(r){ setTimeout(r, 120); }); }
}
async function go(acts){
  var g = G; $('dock').classList.add('wait'); aimAt(); [0, 2].forEach(function(w){ $('s' + w).classList.remove('turn'); });
  try {
    await backup(g); if (g !== G) return; var P0 = R.power(S.run, g.nd); F.live(1).forEach(function(w){ acts[w] = F.choose(w, P0.skill, true); });
    var was = F.hype[0], evs = F.turn(acts); if (evs.some(function(e){ return e.big && e.w % 2 === 0; })) ev('show'); g.gain = Math.max(0, F.hype[0] - was); await act(evs); if (F.over != null) return done();
    var o = F.open(0); for (var i = 0; i < o.length; i++) { var f = F.bench(0); f = f.length === 1 ? f[0] : await pickNext(f); await act(F.send(o[i], f)); } choose();
  } catch(x){ if (g === G && x) { console.error(x); if (F.over != null) done(); else choose(); } }
}
function pickNext(l){ return new Promise(function(res){ G.need = 1; G.mode = 'swap'; $('mvs').innerHTML = benchCards(l); arts($('mvs')); $('acts').innerHTML = ''; $('say').textContent = 'Who comes in?'; $('dock').classList.remove('wait'); G.send = function(f){ G.need = null; G.mode = null; $('dock').classList.add('wait'); res(f); }; }); }

// ---- playing a turn back ----
function pop(w, t, cls){ var a = $('arena').getBoundingClientRect(), r = $('s' + w).firstChild.getBoundingClientRect(), n = document.createElement('div'); n.className = 'num ' + (cls || ''); n.textContent = t; n.style.left = r.left - a.left + r.width * (.35 + Math.random() * .3) + 'px'; n.style.top = r.top - a.top + r.height * .4 + 'px'; $('arena').appendChild(n); setTimeout(function(){ n.remove(); }, 850); }
function buzz(n){ try { if (navigator.vibrate) navigator.vibrate(n); } catch(e){} }
function again(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
function spotsNow(){ var a = $('arena'), r = a.getBoundingClientRect(); return r.width ? [0, 1, 2, 3].map(function(w){ var s = $('s' + w), c = s.firstChild; return c.offsetWidth ? { x:s.offsetLeft + c.offsetLeft + c.offsetWidth / 2, y:s.offsetTop + c.offsetTop + c.offsetHeight / 2, w:c.offsetWidth } : null; }) : null; }
function onHit(e, c, look, big){ var s = G.on[e.w]; if (!s) return; FX.burst(e.w, look, c, e.d / s.max * 3); if (look === 'bas' || big) again($('arena'), 'quake'); again($('s' + e.by), 'lunge'); BeatScene.hit(Math.min(.6, e.d / s.max * 2)); setHp(e.w, e.hp); again($('s' + e.w), 'hitv'); buzz(18); pop(e.w, e.d, e.cr ? 'cr' : ''); if (e.up) { setHp(e.by, e.uhp); pop(e.by, '+' + e.up, 'up'); } if (e.broke) $('s' + e.w).classList.remove('sub'); }
function when(mv, t, n){                                                  // when each of n hits lands, in seconds into the clip
  var d = mv.e - mv.s; if (n === 1) return [t === 'start' ? .06 : t === 'peak' ? mv.pk : d];
  if (t === 'words' && mv.ts.length >= n) return mv.ts.slice(0, n); return Array.from({ length:n }, function(_, k){ return d * (k + .7) / n; });
}
function times(e, n){ return e.mv.at && e.mv.at.length ? e.mv.at : when(e.mv, e.tm, n); }   // n is every hit of the move: the target may be out before the last one
// Tapping in time with a hit fills the hype: each hit counts once, and a tap that is nowhere near one uses up the next.
var beat = null;
$('arena').addEventListener('pointerdown', function(e){
  if (e.target.closest('#quit') || !beat || !G) return; var t = performance.now(), i = 0, b = beat; while (i < b.at.length && (b.done[i] || b.at[i] < t - 190)) i++; if (i >= b.at.length || b.at[i] > t + 900) return; b.done[i] = 1;
  if (Math.abs(b.at[i] - t) > 190) return; var n = (b.mine ? 8 : 6) * (S.run && S.run.pk.taps ? 2 : 1); F.cheer(0, n); hype(G.hy + n); again($('hype'), 'hit'); buzz(10); var o = document.createElement('div'), r = this.getBoundingClientRect(); o.className = 'ring'; o.style.left = e.clientX - r.left + 'px'; o.style.top = e.clientY - r.top + 'px'; this.appendChild(o); setTimeout(function(){ o.remove(); }, 460);
});
async function act(evs){
  for (var i = 0; i < evs.length; i++) {
    var e = evs[i];
    if (e.t === 'msg') await say(e.s);
    else if (e.t === 'use') {
      var hits = [], j = i + 1; for (; evs[j].t !== 'end'; j++) hits.push(evs[j]); i = j;
      var f = G.on[e.w]; if (!f) continue; var mv = e.mv, buf = (G.bufs[f.id] || [])[mv.k], hum = !buf, nm = mv.name || 'Hum along', c = mv.ty ? B.TYPE[mv.ty].c : '#aaa', el = $('s' + e.w), d = hum ? .5 : mv.e - mv.s, look = hum ? 'voc' : mv.look || 'voc';
      if (e.big) { $('big').innerHTML = '<b>' + (mv.id === 'turn' ? 'Two-Faced' : 'Showtime') + '</b>'; $('big').style.setProperty('--c', c); again($('big'), 'on'); buzz([30, 40, 60]); await wait(1000); $('big').className = ''; if (e.w % 2 === 0) hype(0); }
      $('say').textContent = f.name + ' used ' + nm + (/[!?.\u2026]$/.test(nm) ? '' : '!'); $('cap').textContent = nm; $('cap').style.color = c; $('cap').className = 'on' + (e.big ? ' huge' : ''); el.style.setProperty('--mc', c); el.classList.add('sing'); BeatScene.sing(e.w);
      var lat = hum ? 0 : sound(buf), t0 = performance.now() + lat, n = hits.length ? hits[0].n : 1, T = hum ? [.4] : times(e, n), fast = false, soft = !hits.length && e.ok && aims(mv), to = e.to || [1 - e.w % 2], step = {}, at = async function(s){ var left = t0 + s * 1000 - performance.now(); if (fast || left <= 0) return; var t1 = performance.now(); await wait(left); if (performance.now() - t1 < left - 40) { fast = true; beat = null; hush(); FX.clear(); } };
      FX.play({ from:e.w, to:to, kind:look, col:c, t0:t0, d:d, hits:hits.length ? T : soft ? [d] : e.ok ? [] : [Math.min(d, 1.4)], miss:!e.ok, cue:!!hits.length });
      if (hits.length) beat = { at:T.map(function(x){ return t0 + x * 1000; }), done:{}, mine:e.w % 2 === 0 };
      hits.forEach(function(h){ (step[h.i] = step[h.i] || []).push(h); });
      try { for (var h in step) { await at(T[h]); step[h].forEach(function(x){ onHit(x, c, look, e.big); }); if (fast) await wait(70); } await at(e.ok ? d : Math.min(d, 1.4)); if (!e.ok) hush(); if (soft) to.forEach(function(x){ FX.burst(x, look, c, .1); }); else if (!hits.length && e.ok) FX.burst(e.w, look, c, .1); } finally { el.classList.remove('sing'); BeatScene.sing(null); $('cap').className = ''; }
      await wait(hits.length ? 240 : 60); beat = null;                       // a tap just after the last hit still counts
    }
    else if (e.t === 'clip') { var b2 = (G.bufs[e.id] || [])[e.mv.k]; if (b2) { sound(b2); await wait((e.mv.e - e.mv.s) * 1000); } }
    else if (e.t === 'hurt') { setHp(e.w, e.hp); again($('s' + e.w), 'hitv'); pop(e.w, e.d); await wait(300); }
    else if (e.t === 'heal') { setHp(e.w, e.hp); pop(e.w, '+' + e.d, 'up'); await wait(320); }
    else if (e.t === 'cond' || e.t === 'stat' || e.t === 'type') [0, 1, 2, 3].forEach(function(w){ var s = G.on[w]; if (!s) return; panel(w); $('s' + w).style.setProperty('--c', B.TYPE[s.type].c); BeatScene.colour(w, B.TYPE[s.type].c); });
    else if (e.t === 'turn') { var tw = $('s' + e.w), tc = B.TYPE[e.ty].c; again(tw, 'spin'); buzz([20, 30, 60]); await wait(260); tw.classList.add('two'); tw.style.setProperty('--c', tc); edge(tw, true); BeatScene.colour(e.w, tc); BeatScene.mood(e.ty); BeatScene.hit(.6); panel(e.w); await wait(420); tw.classList.remove('spin'); if (e.w % 2 === 0) ev('two'); }
    else if (e.t === 'stage') BeatScene.stage(e.g);
    else if (e.t === 'charge') $('s' + e.w).classList.toggle('up', !e.off && !!e.up);
    else if (e.t === 'sub') $('s' + e.w).classList.add('sub');
    else if (e.t === 'faint') { gone(e.w); await wait(480); }
    else if (e.t === 'out') { gone(e.w, 'back'); await wait(300); }
    else if (e.t === 'in') { $('say').textContent = e.w % 2 ? (G.rival ? RIVAL + ' sends out ' : '') + e.f.name + (G.rival ? '.' : ' joins in.') : 'Go, ' + e.f.name + '!'; await wait(200); enter(e.w, e.f, e.hp); await wait(650); }
    else if (e.t === 'catch') { var cs = $('s' + e.w), shakes = e.ok ? 3 : Math.min(3, 1 + Math.floor(e.p * 3)); $('say').textContent = ''; cs.classList.add('disc'); await wait(450); for (var q = 0; q < shakes; q++) { again(cs, 'wob'); buzz(25); await wait(520); } cs.classList.remove('wob'); if (e.ok) { cs.classList.add('kept'); await wait(500); } else { cs.classList.remove('disc'); await wait(250); } }
  }
  [0, 1, 2, 3].forEach(function(w){ var s = G.on[w]; if (s) { G.hp[s.id] = s.hp; panel(w); } }); hype(F.hype[0]);
}
async function done(){
  var run = S.run, g = G, n = R.here(run), won = F.over === 0, caught = F.caught, foes = F.team[1].map(function(f){ return f.id; }); ev('battle');
  if (!won) {
    if (R.again(run)) { save(); leave(); return ask('<h1>Not over yet</h1><p class="sub">The whole band is back at 60% HP. This happens once a tour.</p><button class="big" data-r="retry">Play it again</button>'); }
    S.l++; run.over = 'lost'; run.beat = foes; run.pend = { k:'over' }; save(); leave(); return finale();
  }
  S.w++; ev('win'); if (g.rival) ev('rival'); run.band.forEach(function(b, i){ var f = F.team[0][i]; b.hp = f.hp / f.max; }); var hp = caught && caught.hp / caught.max, t = R.win(run, n, rnd), q = { t:t, big:g.rival || n.t === 'guard' }; leave();
  if (n.t === 'boss') run.over = 'won'; if (g.rival) q.ids = foes.filter(function(id, i, l){ return info(id) && l.indexOf(id) === i && !run.band.some(function(b){ return b.id === id; }); }); if (q.ids && !q.ids.length) delete q.ids;
  run.pend = { k:'won', q:q }; if (caught && !run.band.some(function(b){ return b.id === caught.id; })) { try { await adopt(caught.id); run.pend.m = { id:caught.id, hp:Math.max(.1, hp), mv:copy3(caught.id) }; } catch(err){ console.warn(err); } }
  next();
}
function leave(){ BeatScene.stop(); if (FX) FX.clear(true); G = null; F = null; beat = null; if (skip) skip(); hush(); ask(); }
$('ovb').addEventListener('click', function(e){
  var x = e.target.closest('[data-r]'); if (!x) return; var r = x.dataset.r, run = S.run; ctx(); if (r === 'buy') return buy(); if (r === 'two') return buyTwo(); if (r === 'fit') return fitAll(); ask();
  if (r === 'go') go1(+x.dataset.k); if (r === 'first') { run.band.unshift(run.band.splice(+x.dataset.k, 1)[0]); save(); if ($('map').classList.contains('on')) map(); else proceed(); } if (r === 'end') { run.over = 'lost'; run.pend = { k:'over' }; save(); finale(); } if (r === 'retry') fight(); if (r === 'out') { leave(); home(); }
});
$('quit').addEventListener('click', function(){ if (F && F.over != null) return; ask('<b>Leave this fight?</b><p class="sub">Your tour is saved. This fight starts over when you come back.</p><button class="big" data-close>Keep fighting</button><button class="sec" data-r="out">Leave</button>'); });

(async function(){
  S.col = S.col || {}; S.tw = S.tw || 0; if (API) { busy('Meeting your songs'); try { await study(); } catch(e){ console.error(e); LIB = []; } busy(); await longer(info(S.beat)); } else LIB = [];
  for (var id in S.b) { var s = info(id); if (s) looks(S.b[id].mv, s); S.b[id].mv.forEach(function(q){ if (!q.name || M[q.id] && q.name === M[q.id].n) q.name = plain(q); }); } home();
})();
})();
