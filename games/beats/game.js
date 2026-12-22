/* Beat Buddies: your songs, their clips, the move maker and the battle screen. The rules are in core.js. */
(function(){
'use strict';
var B = window.Beats, M = B.M, $ = function(id){ return document.getElementById(id); };
var P = (function(){ try { return window.parent && window.parent !== window ? window.parent : null; } catch(e){ return null; } })(), API = P && P.__ppApi;
var MAX = 3, MIN = .4;                                                      // a clip's length in seconds
function lsJ(k, d){ try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch(e){ return d; } }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
function mmss(s){ s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
function cut(s, n){ s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '\u2026' : s; }
function show(id){ document.querySelectorAll('.scr').forEach(function(s){ s.classList.toggle('on', s.id === id); }); }
function busy(t){ $('busy').classList.toggle('on', !!t); $('btxt').textContent = t || ''; }
function ask(html){ $('ovb').innerHTML = html || ''; $('ov').classList.toggle('on', !!html); }
function tell(t){ ask('<b>' + esc(t) + '</b><button class="big" data-close>OK</button>'); }
$('ov').addEventListener('click', function(e){ if (e.target.closest('[data-close]')) ask(); });
function types(ty){ var t = B.TYPE[ty]; return '<span class="ty" style="--c:' + t.c + '"><i>' + t.n[0] + '</i><i>' + t.n[1] + '</i></span>'; }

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
    s.st = B.stats({ hp:rd(s.t.duration || s.c && s.c.d || null), pow:(g('aggressive') + s.a) / 2, grd:(g('electronic') + g('party')) / 2, sol:(Math.max(g('sad'), g('happy')) + rv(s.c && s.c.v)) / 2, spi:(g('relaxed') + g('acoustic')) / 2, spd:bpm });
    s.crit = g('danceable') * 6;
  });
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
  return { L:lines, W:W.filter(function(w){ return w.n; }), plain:!lines.length && !!raw.trim() };
}
function spanOf(ws, text){ return { s:ws[0].t, e:ws[ws.length - 1].e, ts:ws.map(function(w){ return w.t; }), exact:ws.every(function(w){ return w.x; }), text:text || ws.map(function(w){ return w.w; }).join(' ') }; }
function find(ly, q){
  var t = toks(q), W = ly.W, out = [], i, k; if (!t.length || !W.length) return out;
  for (i = 0; i + t.length <= W.length; i++) { for (k = 0; k < t.length; k++) if (k === t.length - 1 ? W[i + k].n.indexOf(t[k]) !== 0 : W[i + k].n !== t[k]) break; if (k === t.length) { out.push(spanOf(W.slice(i, i + k))); i += k - 1; } }
  if (!out.length && t.length > 1) ly.L.map(function(l){ var a = toks(l.text), n = t.filter(function(x){ return a.indexOf(x) >= 0; }).length; return [n / Math.max(t.length, a.length * .6), l]; }).filter(function(x){ return x[0] >= .5; }).sort(function(a, b){ return b[0] - a[0]; }).slice(0, 5).forEach(function(x){ var ws = W.filter(function(w){ return ly.L[w.l] === x[1]; }); if (ws.length) { var s = spanOf(ws, x[1].text); s.near = 1; out.push(s); } });
  return out.slice(0, 12);
}
// the lines worth shouting: short and repeated first, no line twice
function hooks(ly, n){
  var by = {}; ly.L.forEach(function(l, i){ var k = toks(l.text).join(' '); if (!k) return; (by[k] = by[k] || { n:0, i:i, k:k }).n++; });
  return Object.keys(by).map(function(k){ var h = by[k], w = k.split(' ').length; h.s = Math.min(4, h.n) * 1.2 - Math.abs(w - 4) * .35 - (w < 2 ? 1 : 0) + B.hash(k) * .6; return h; }).sort(function(a, b){ return b.s - a.s; }).slice(0, n)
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
function sound(buf){ hush(); try { if (API) API.pause(); } catch(e){} var c = ctx(), n = c.createBufferSource(), g = c.createGain(); n.buffer = buf; n.connect(g); g.connect(out); n.start(); var me = now = { n:n, g:g }; n.onended = function(){ if (now === me) now = null; }; return (c.outputLatency || 0) * 1000; }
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
  if (!got) { var fresh = !so; so = so || await open(t); got = mvs.map(function(q){ return slice(so, q.s, q.e); }); if (fresh && S.b[id]) keep(id, S.b[id].mv, so); }
  return got.map(bufOf);
}

// ---------------- what a clip sounds like ----------------
function trim(sp, dur){ var s = Math.max(0, sp.s - .06), e = Math.min(dur, sp.e + .18); if (e - s > MAX) e = s + MAX; if (e - s < MIN) e = Math.min(dur, s + MIN); return { s:+s.toFixed(2), e:+e.toFixed(2) }; }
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
  return { f:f, pick:pick, text:sp ? sp.text : '', key:so.t.dbId + '|' + s.toFixed(1), hits:h, type:B.typeOf(ca, cv), ts:ts.map(function(x){ return +x.toFixed(2); }), pk:+(pk * HOP).toFixed(2), s:s, e:e, ear:ear, here:here.ins, hv:here.sing };
}
// The clip, heard by the app's own models: the tagger (instruments, singing, moods, themes) and Sound Search (42 emotions). Whichever are
// on the phone. The clip is looped to about 12 seconds, since the tagger works in two-second steps.
var nets = {}, netT = 0;
function letGo(ms){ clearTimeout(netT); netT = setTimeout(function(){ var n = nets; nets = {}; for (var k in n) try { n[k].release && n[k].release(); } catch(e){} }, ms); }
function wav(x, sr){ var n = x.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = function(o, t){ for (var i = 0; i < t.length; i++) d.setUint8(o + i, t.charCodeAt(i)); }; w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true); for (var i = 0; i < n; i++) d.setInt16(44 + i * 2, B.clamp(x[i], -1, 1) * 32767, true); return b; }
async function listen(so, s, e, inf){
  var x, z = null, c = null, V = P.PPVocals, r = null;
  try { var n = Math.floor((e - s) * 32000), off = new OfflineAudioContext(1, n, 32000), src = off.createBufferSource(); src.buffer = so.buf; src.connect(off.destination); src.start(0, s, e - s); x = new P.Float32Array((await off.startRendering()).getChannelData(0)); } catch(q){ console.warn(q); return null; }
  try { if (P.PPSound && P.PPSound.hearClip && Z) { z = await P.PPSound.hearClip(x); z = z && z.map(function(q, k){ return (q - Z[k][0]) / Z[k][1]; }); } } catch(q){ console.warn('Sound Search could not hear the clip', q); }
  try {
    if (V && V.tagTrack && inf.c && !(V._kit && V._kit.heavy && V._kit.heavy())) {   // a tagged song means the tagger's models are here already
      var k = Math.max(1, Math.ceil(12 * 32000 / x.length)), y = new Float32Array(x.length * k), u; for (var i = 0; i < k; i++) y.set(x, i * x.length);
      u = P.URL.createObjectURL(new P.Blob([wav(y, 32000)], { type:'audio/wav' })); clearTimeout(netT);
      try { r = await V.tagTrack(u, function(){}, null, { cache:nets }); } finally { P.URL.revokeObjectURL(u); letGo(45000); }
      if (r && r.heads && r.inst) { c = { hd:{}, hm:{}, key:inf.c.key }; for (var id in r.heads) { var h = r.heads[id]; if (h.kind === 'binary') c.hd[id] = h.p[h.pos] * 100; } var th = r.heads.theme; if (th) { var a = th.p.map(function(p, i){ return [th.classes[i], p]; }).sort(function(p, q){ return q[1] - p[1]; }); c.hm.theme = a.filter(function(p){ return p[1] >= .05 && p[1] >= a[0][1] * .45; }); } }
    }
  } catch(q){ console.warn('the tagger could not hear the clip', q); }
  if (!c && !z) return null;
  var o = READ(c, z, inf.bpm || null); o.tag = c ? READ(c, null, inf.bpm || null).m : null; o.pick = z ? moods(z) : null; if (c) { o.ins = players((r.inst || []).concat(r.inst2 || []).map(function(q){ return [q[0], q[1] * 100]; })); o.sing = r.voice != null ? r.voice : .5; var gd = r.heads.gender; if (gd && o.sing > .5) { var gi = gd.p.indexOf(Math.max.apply(null, gd.p)); if (gd.p[gi] > .7) o.who = gd.classes[gi]; } }
  return o;
}
function feels(f){ var l = B.MOODS.slice().sort(function(a, b){ return f[b] - f[a]; }).filter(function(k){ return f[k] > .35; }).slice(0, 2).map(function(k){ return B.WHY[k]; }); return l.length ? l.join(' and ') : 'nothing strong'; }
// "Electric guitar, drums, male vocals. Feels angry and tense."
function heard(c){
  var o = [], n = { gtr:1, aco:1, pno:1, str:1, brs:1, syn:1, drm:1, bas:1, bel:1, org:1 }, src = c.ear && c.ear.ins || c.here || {}, l = Object.keys(n).filter(function(k){ return src[k] >= .35; }).sort(function(a, b){ return src[b] - src[a]; }).slice(0, 4).map(function(k){ return B.WHY[k]; });
  var v = c.ear && c.ear.sing != null ? c.ear.sing : c.hv; l.push(v >= .5 ? (c.ear && c.ear.who ? c.ear.who + ' ' : '') + 'vocals' : 'no singing'); var t = l.join(', ');
  return t.charAt(0).toUpperCase() + t.slice(1) + '. Feels ' + feels(c.f) + '.';
}
function spots(so, n, taken){                                               // no lyrics: the moments where the sound jumps up, spread over the song
  var o = [], E = so.env, D = so.dur; for (var k = 0; k < n; k++) { var a = D * (.06 + .86 * k / n), b = D * (.06 + .86 * (k + 1) / n) - 2.6, best = -1, at = a; for (var t = a; t < b; t += .1) { if (taken.some(function(x){ return Math.abs(x - t) < 3; })) continue; var i = Math.floor(t / HOP), u = 0, d = 0, j; for (j = 0; j < 25; j++) { u += E[i + j] || 0; d += E[i - 1 - j] || 0; } var g = u - d * .7; if (g > best) { best = g; at = t; } } o.push({ s:+at.toFixed(2), e:+Math.min(D, at + 2.4).toFixed(2) }); }
  return o;
}
function dress(mv, c, name){ mv.s = c.s; mv.e = c.e; mv.ts = c.ts; mv.pk = c.pk; mv.name = name || M[mv.id].n; delete mv.why; delete mv.by; delete mv.clip; return mv; }
// Five moves out of the song's own hooks. ears: listen to each clip with the models (your Beat); a foe goes by its saved sections, or every fight
// would start with a long wait.
async function autoMoves(so, inf, ears){
  var cl = hooks(lyrics(so.t.dbId), 9).map(function(sp){ var c = trim(sp, so.dur); c.sp = sp; return c; }).filter(function(c){ return c.s < so.dur - 1; }).slice(0, 5);
  spots(so, 5, cl.map(function(c){ return c.s; })).slice(0, 5 - cl.length).forEach(function(c){ cl.push(c); });
  for (var i = 0; i < cl.length; i++) { var c = cl[i], ear = null; if (ears) { busy('Listening to clip ' + (i + 1) + ' of ' + cl.length); ear = await listen(so, c.s, c.e, inf); } cl[i] = describe(so, c.s, c.e, c.sp || null, inf, ear); }
  return B.moveset(cl, inf.type).map(function(mv){ var c = cl[mv.clip]; return dress(mv, c, c.text ? cut(c.text, 34) : ''); });
}

// ---------------- home ----------------
var foe = null;
function numbers(mv){ var q = M[mv.id]; return '<b>' + (mv.p || '\u2013') + '</b><br>' + (mv.a ? mv.a + '%' : 'sure hit'); }
function extra(mv){ return (mv.tw ? ' ' + B.fxText(B.TWIST[mv.tw]) + '.' : ''); }
function kind(q){ return q.c === 'L' ? 'Loud' : q.c === 'S' ? 'Smooth' : 'Trick'; }
function statBars(st){ var N = { hp:'HP', pow:'Power', grd:'Guard', sol:'Soul', spi:'Spirit', spd:'Speed' }; return '<div class="stat">' + B.KEYS.map(function(k){ return '<div><span>' + N[k] + '</span><u><i style="width:' + B.clamp((st[k] - 50) / 1.1, 4, 100) + '%"></i></u></div>'; }).join('') + '</div>'; }
function rollFoe(){ var L = LIB.filter(function(s){ return s.id !== String(S.beat); }); foe = L.length ? L[Math.floor(Math.random() * L.length)] : null; }
function home(){
  show('home'); hush(); $('rec').textContent = S.w + S.l ? S.w + (S.w === 1 ? ' win, ' : ' wins, ') + S.l + (S.l === 1 ? ' loss' : ' losses') + (S.st > 1 ? '. ' + S.st + ' in a row!' : '') : 'Your songs, their covers, your moves';
  var h = $('hbody'), me = S.beat && info(S.beat), b = me && S.b[me.id]; $('go').hidden = !(b && foe && foe.id !== me.id);
  if (!API) { h.innerHTML = '<div class="empty">Beat Buddies fights with your own songs, so it runs inside Press Play.<br>Open it from Games in the app.</div>'; return; }
  if (LIB.length < 2) { h.innerHTML = '<div class="empty">Beat Buddies needs at least two songs it knows the sound of.<br><br>Tag some songs first (Library, AI tagging), or let Sound Search listen to them, then come back.</div>'; return; }
  if (!b) { h.innerHTML = '<div class="empty">Pick one song to be your <b>Beat</b>.<br>Its lyrics become its moves, and the rest of your library fights back.</div><button class="big" data-a="pick">Pick your Beat</button>'; return; }
  if (!foe || foe.id === me.id) { rollFoe(); $('go').hidden = !foe; }
  document.documentElement.style.setProperty('--t', B.TYPE[me.type].c);
  h.innerHTML = '<div class="hero"><div class="cov" id="ca"></div><div class="in"><b class="el">' + esc(me.t.title) + '</b><div class="sub el" style="margin-bottom:6px">' + esc(artist(me.t)) + '</div>' + types(me.type) + '</div><button class="sec" data-a="pick">Change</button></div>' + statBars(me.st) +
    '<h2>Moves</h2>' + b.mv.map(function(mv, i){ var q = M[mv.id]; return '<div class="slot" style="--c:' + B.TYPE[mv.ty].c + '"><button class="pl" data-play="' + i + '" aria-label="Play">\u25B6</button><button class="in" data-edit="' + i + '"><b class="el">' + esc(mv.name) + '</b><small class="el" style="display:block">' + esc(q.n) + ', ' + kind(q).toLowerCase() + '. ' + esc(q.d + extra(mv)) + '</small></button><div class="n">' + numbers(mv) + '</div></div>'; }).join('') +
    '<div class="sub">Tap a move to replace it with a line you choose.</div>' +
    (foe ? '<h2>Next up</h2><div class="hero" style="--t:' + B.TYPE[foe.type].c + '"><div class="cov" id="cb"></div><div class="in"><b class="el">' + esc(foe.t.title) + '</b><div class="sub el" style="margin-bottom:6px">' + esc(artist(foe.t)) + '</div>' + types(foe.type) + '</div><button class="sec" data-a="foe">Another</button></div><div class="seg">' + ['Easy', 'Fair', 'Hard'].map(function(n, i){ return '<button data-lv="' + i + '"' + (S.lv === i ? ' class="on"' : '') + '>' + n + '</button>'; }).join('') + '</div>' : '');
  setArt($('ca'), me.t); if (foe) setArt($('cb'), foe.t);
}
$('hbody').addEventListener('click', function(e){
  var x = e.target.closest('[data-a],[data-play],[data-edit],[data-lv]'); if (!x) return; ctx();
  if (x.dataset.a === 'pick') return pickList();
  if (x.dataset.a === 'foe') { var y = $('hbody').scrollTop; rollFoe(); home(); $('hbody').scrollTop = y; return; }
  if (x.dataset.lv) { S.lv = +x.dataset.lv; save(); x.parentNode.querySelectorAll('button').forEach(function(b){ b.classList.toggle('on', b === x); }); return; }
  var me = info(S.beat), mv = S.b[me.id].mv;
  if (x.dataset.edit) return maker(+x.dataset.edit);
  var i = +x.dataset.play; clipsOf(me.t, [mv[i]]).then(function(b){ sound(b[0]); }, function(){ tell('This song could not be opened. Is the file still there?'); });
});
document.querySelectorAll('[data-to]').forEach(function(b){ b.addEventListener('click', home); });

function pickList(){ show('pick'); $('q').value = ''; plist(); }
var shown = 0;
function plist(){
  var q = toks($('q').value).join(' '), box = $('plist'), L = LIB.filter(function(s){ return !q || toks(s.t.title + ' ' + (s.t.artist || '')).join(' ').indexOf(q) >= 0; }), left = songs().length - LIB.length;
  box.innerHTML = L.slice(0, 200).map(function(s){ return '<button class="slot" style="--c:' + B.TYPE[s.type].c + '" data-id="' + esc(s.id) + '"><span class="cov" style="width:48px;height:48px"></span><span class="in"><b class="el">' + esc(s.t.title) + '</b><small class="el" style="display:block">' + esc(artist(s.t)) + '</small></span>' + types(s.type) + '</button>'; }).join('') + (L.length > 200 ? '<div class="empty">Search to see more.</div>' : '') + (left > 0 ? '<div class="empty">' + left + (left === 1 ? ' song is' : ' songs are') + ' not tagged yet, so ' + (left === 1 ? 'it can\u2019t' : 'they can\u2019t') + ' fight.</div>' : '');
  box.querySelectorAll('[data-id]').forEach(function(b, i){ setArt(b.querySelector('.cov'), L[i].t); });
}
$('q').addEventListener('input', plist);
$('plist').addEventListener('click', async function(e){
  var x = e.target.closest('[data-id]'); if (!x) return; var s = info(x.dataset.id); ctx();
  try { if (!S.b[s.id]) { busy('Learning the moves of ' + cut(s.t.title, 40)); var so = await open(s.t), mv = await autoMoves(so, s, true); S.b[s.id] = { mv:mv }; await keep(s.id, mv, so); } S.beat = s.id; save(); if (foe && foe.id === s.id) foe = null; home(); }
  catch(err){ console.warn(err); tell('This song could not be opened. Try another one.'); } finally { busy(); }
});

// ---------------- the move maker ----------------
var E = null;
async function maker(i){
  var me = info(S.beat), mv = S.b[me.id].mv[i]; busy('Opening ' + cut(me.t.title, 40));
  try { E = { me:me, slot:i, so:await open(me.t), ly:lyrics(me.id), sp:null, s:mv.s, e:mv.e }; } catch(err){ console.warn(err); tell('This song could not be opened. Is the file still there?'); return; } finally { busy(); }
  $('msong').textContent = me.t.title + ', replacing \u201C' + mv.name + '\u201D'; $('line').value = ''; $('offer').innerHTML = ''; show('make');
  var hk = hooks(E.ly, 6); E.hk = hk; note(); E.view = null; draw();
}
function note(t){
  var W = E.ly.W, ex = W.some(function(w){ return w.x; });
  $('lnote').textContent = t || (E.ly.plain ? 'These lyrics have no times, so the line can\u2019t be found by itself. Tap the song below to place the clip, or get timed lyrics first.' : !W.length ? 'This song has no lyrics saved. Tap the song below to place the clip.' : !ex ? 'These lyrics only have a time for each line. Check the clip by ear, or run Time the words first.' : 'Or start from one of these:');
  if (!t) chips(E.hk.map(function(h){ return { t:cut(h.text, 32), sp:h }; }));
}
function chips(l){ E.ch = l; $('found').innerHTML = l.map(function(c, i){ return '<button class="chip" data-i="' + i + '">' + esc(c.t) + '</button>'; }).join(''); }
function take(sp, k){ E.sp = sp; var c = trim(sp, E.so.dur); E.s = c.s; E.e = c.e; E.view = null; moved(); $('found').querySelectorAll('.chip').forEach(function(b, i){ b.classList.toggle('on', i === k); }); }
function moved(){ hush(); $('offer').innerHTML = ''; E.of = null; draw(); }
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
    var a = 0, b = D; if (q[0] === 'zoom') { if (!E.view) { var m = (E.s + E.e) / 2; a = B.clamp(m - 3, 0, Math.max(0, D - 6)); E.view = [a, Math.min(D, a + 6)]; } a = E.view[0]; b = E.view[1]; }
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
addEventListener('resize', function(){ if ($('make').classList.contains('on')) draw(); });
$('hear').addEventListener('click', async function(){
  hush(); var me = E, s = E.s, e = E.e; busy('Listening to the clip'); var z = await listen(E.so, s, e, E.me); busy(); if (E !== me) return;
  var sp = E.sp && E.sp.s < e && E.sp.e > s ? E.sp : null;
  if (!sp) { var ws = E.ly.W.filter(function(w){ return w.t >= s - .1 && w.t < e - .1; }); if (ws.length) sp = spanOf(ws); }
  E.c = describe(E.so, s, e, sp, E.me, z); E.of = []; E.skip = 0; E.ear = !!z; more();
});
function more(){
  var used = S.b[E.me.id].mv.filter(function(_, i){ return i !== E.slot; }).map(function(q){ return q.id; }), have = E.of.map(function(q){ return q.id; });
  B.learnable(E.c, 40).filter(function(q){ return used.indexOf(q.id) < 0 && have.indexOf(q.id) < 0; }).slice(0, 6).forEach(function(q){ E.of.push(q); }); E.on = E.on != null && E.of.length > 6 ? E.on : -1; offer();
}
function offer(){
  $('offer').innerHTML = '<h2>What this clip can do ' + types(E.c.type) + '</h2>' + '<div class="sub" style="margin-bottom:8px"><b>' + (!E.ear ? 'From the song\u2019s tags' : E.c.ear.tag || !E.c.ear.pick ? 'Sound tagger' : 'Mood picker') + ':</b> ' + esc(heard(E.c)) + (E.c.pick ? '<br><b>Mood picker:</b> feels ' + esc(feels(E.c.pick)) + '.' : '') + '</div>' +
    E.of.map(function(mv, i){ var q = M[mv.id]; return '<button class="mv' + (E.on === i ? ' on' : '') + '" data-i="' + i + '" style="--c:' + B.TYPE[mv.ty].c + '"><span class="h"><b>' + esc(q.n) + '</b><span>' + kind(q) + (mv.p ? ', power ' + mv.p : '') + ', ' + (mv.a ? mv.a + '%' : 'sure hit') + ', ' + q.u + ' uses</span></span><p>' + esc(q.d + extra(mv)) + '</p>' + (mv.why.length ? '<em>' + (mv.by ? { both:'Both agree', tag:'Sound tagger', pick:'Mood picker' }[mv.by] + ': ' : '') + esc(mv.why.join(', ')) + '</em>' : '') + '</button>'; }).join('') +
    (E.of.length < 18 ? '<button class="sec" id="mr" style="width:100%;margin-bottom:10px">Show more</button>' : '') + (E.on >= 0 ? '<h2>Name it</h2><input class="inp" id="nm" maxlength="40" autocomplete="off" value="' + esc(cut(E.name != null ? E.name : E.c.text || M[E.of[E.on].id].n, 40)) + '"><button class="big" id="teach" style="margin-top:10px">Teach this move</button>' : '');
}
$('offer').addEventListener('click', async function(e){
  if (e.target.closest('#mr')) return more();
  if (e.target.closest('#teach')) { var mv = dress(E.of[E.on], E.c, $('nm').value.trim()), L = S.b[E.me.id].mv, me = E; L[E.slot] = mv; save(); await keep(E.me.id, L, me.so); try { PPHub.event('move'); } catch(x){} E = null; return home(); }
  var x = e.target.closest('.mv'); if (x) { if ($('nm') && $('nm').value !== E.def) E.name = $('nm').value; E.on = +x.dataset.i; E.name = E.c.text ? E.name : null; offer(); E.def = $('nm').value; $('teach').scrollIntoView({ block:'end', behavior:'smooth' }); }
});
$('mback').addEventListener('click', function(){ E = null; home(); });

// ---------------- the battle ----------------
var F = null, G = null, skip = null;
function wait(ms){ var g = G; return new Promise(function(res, rej){ var done = function(){ clearTimeout(t); if (skip === done) skip = null; if (g !== G) rej(0); else res(); }, t = setTimeout(done, ms); skip = done; }); }
$('arena').addEventListener('pointerdown', function(e){ if (e.target.closest('#quit')) return; if (skip) skip(); });
$('say').addEventListener('pointerdown', function(){ if (skip) skip(); });
async function fight(){
  var me = info(S.beat), bm = S.b[me.id], tries = 0, fm = null, fb = null, mb; ctx(); hush();
  try { busy('Warming up ' + cut(me.t.title, 40)); mb = await clipsOf(me.t, bm.mv); } catch(err){ console.warn(err); busy(); return tell('Your Beat\u2019s song could not be opened. Is the file still there?'); }
  while (!fb && tries++ < 4) { try { busy(cut(foe.t.title, 40) + ' is getting ready'); var so = await open(foe.t); fm = await autoMoves(so, foe); fb = await clipsOf(foe.t, fm, so); } catch(err){ console.warn(err); rollFoe(); } }
  busy(); if (!fb) { home(); return tell('None of the songs I tried could be opened.'); }
  var k = [.86, 1, 1.12][S.lv], st = {}; B.KEYS.forEach(function(x){ st[x] = Math.round(foe.st[x] * k); });
  F = new B.Battle(B.buddy({ name:cut(me.t.title, 24), type:me.type, st:me.st, moves:bm.mv, crit:me.crit }), B.buddy({ name:cut(foe.t.title, 24), type:foe.type, st:st, moves:fm, crit:foe.crit }));
  var g = G = { bufs:[mb, fb], mv:[bm.mv, fm], hp:[F.s[0].hp, F.s[1].hp] };
  [me, foe].forEach(function(x, w){ var el = $('s' + w); el.className = 'side'; el.style.setProperty('--c', B.TYPE[x.type].c); el.style.setProperty('--bt', (60 / (x.bpm || 100)).toFixed(3) + 's'); setArt(el.firstChild, x.t); panel(w); });
  var u = art(foe.t); $('bgd').style.backgroundImage = u ? 'url("' + String(u).replace(/"/g, '%22') + '")' : ''; $('fight').className = 'scr on'; show('fight'); $('mvs').innerHTML = ''; $('dock').classList.add('wait'); $('cap').className = '';
  buttons(); try { await say(F.s[1].name + ' wants to battle!', 1300); } catch(x){ return; } choose();
}
function say(t, ms){ $('say').textContent = t; return wait(ms || Math.max(750, 380 + t.length * 17)); }
function panel(w){
  var s = F.s[w], hp = G.hp[w], r = hp / s.max, tags = s.cond ? '<i class="b">' + B.COND[s.cond] + '</i>' : ''; if (s.v.daze) tags += '<i class="b">Dazed</i>';
  for (var k in s.b) if (s.b[k]) tags += '<i class="' + (s.b[k] > 0 ? 'g' : 'b') + '">' + B.STAT[k] + ' ' + (s.b[k] > 0 ? '+' : '\u2212') + Math.abs(s.b[k]) + '</i>';
  $('i' + w).style.setProperty('--c', B.TYPE[s.type].c); $('i' + w).innerHTML = '<div class="n"><b class="el">' + esc(s.name) + '</b><span>' + hp + '/' + s.max + '</span></div><div class="hp"><i style="width:' + r * 100 + '%;background:' + (r > .5 ? '#55d66b' : r > .2 ? '#ffc63a' : '#ff5548') + '"></i></div>' + types(s.type) + '<div class="tags">' + tags + '</div>'; $('s' + w).classList.toggle('sleep', s.cond === 'sleep');
}
function setHp(w, hp){ G.hp[w] = hp; var r = hp / F.s[w].max, p = $('i' + w), b = p.querySelector('.hp i'); b.style.width = r * 100 + '%'; b.style.background = r > .5 ? '#55d66b' : r > .2 ? '#ffc63a' : '#ff5548'; p.querySelector('.n span').textContent = hp + '/' + F.s[w].max; }
function buttons(){
  $('mvs').innerHTML = F.s[0].moves.map(function(mv, i){ var q = M[mv.id], e = mv.p || q.x === 'speed' ? B.eff(mv.ty, F.s[1].type) : 1; return '<button class="bm" data-i="' + i + '" style="--c:' + B.TYPE[mv.ty].c + '"' + (F.can(0, i) ? '' : ' disabled') + '><b class="el">' + esc(mv.name) + '</b><small><span class="el">' + esc(q.n) + (mv.p ? ' ' + mv.p : '') + '</span><span>' + mv.left + '/' + q.u + '</span></small><p>' + (e > 1 ? '<span class="g">Strong.</span> ' : e < 1 ? '<span class="w">Weak.</span> ' : '') + esc(q.d + extra(mv)) + '</p></button>'; }).join('');
}
function choose(){
  buttons(); if (F.forced(0)) return go(null);
  if (!F.choices(0).length) return go(null);
  $('say').textContent = 'What will ' + F.s[0].name + ' do?'; $('dock').classList.remove('wait');
}
$('mvs').addEventListener('click', function(e){ var b = e.target.closest('.bm'); if (b && !b.disabled && !$('dock').classList.contains('wait')) go(+b.dataset.i); });
async function go(i){
  var g = G; $('dock').classList.add('wait'); var ev = F.turn(i, F.choose(1, [.1, .55, 1][S.lv]));
  try { await act(ev); if (F.over != null) return done(); choose(); } catch(x){ if (g === G && x) { console.error(x); choose(); } }
}
function pop(w, t, cls, col){ var a = $('arena').getBoundingClientRect(), r = $('s' + w).firstChild.getBoundingClientRect(), n = document.createElement('div'); n.className = 'num ' + (cls || ''); n.textContent = t; n.style.left = r.left - a.left + r.width * (.35 + Math.random() * .3) + 'px'; n.style.top = r.top - a.top + r.height * .4 + 'px'; $('arena').appendChild(n); setTimeout(function(){ n.remove(); }, 850);
  if (col) { var o = document.createElement('div'); o.className = 'ring'; o.style.cssText = '--mc:' + col + ';left:' + (r.left - a.left + r.width / 2) + 'px;top:' + (r.top - a.top + r.height / 2) + 'px'; $('arena').appendChild(o); setTimeout(function(){ o.remove(); }, 460); } }
function shake(w){ var c = $('s' + w); c.classList.remove('hitv'); void c.offsetWidth; c.classList.add('hitv'); try { if (navigator.vibrate) navigator.vibrate(18); } catch(e){} }
function lunge(w){ var c = $('s' + w); c.classList.remove('lunge'); void c.offsetWidth; c.classList.add('lunge'); }
function onHit(e, col){ lunge(1 - e.w); setHp(e.w, e.hp); shake(e.w); pop(e.w, e.d, e.cr ? 'cr' : '', col); if (e.up) { setHp(1 - e.w, e.uhp); pop(1 - e.w, '+' + e.up, 'up'); } if (e.broke) $('s' + e.w).classList.remove('sub'); }
function times(e, n){                                                       // when each hit lands, in seconds into the clip
  var mv = e.mv, d = mv.e - mv.s, t = e.tm; if (n === 1) return [t === 'start' ? .06 : t === 'peak' ? mv.pk : d];
  if (t === 'words' && mv.ts.length >= n) return mv.ts.slice(0, n); return Array.from({ length:n }, function(_, k){ return d * (k + .7) / n; });
}
async function act(ev){
  for (var i = 0; i < ev.length; i++) {
    var e = ev[i];
    if (e.t === 'msg') await say(e.s);
    else if (e.t === 'use') {
      var hits = [], j = i + 1; for (; ev[j].t !== 'end'; j++) hits.push(ev[j]); i = j;
      var mv = e.mv, k = G.mv[e.w].findIndex(function(q){ return q.id === mv.id; }), nm = mv.name || M[mv.id] && M[mv.id].n || 'Hum', col = mv.ty ? B.TYPE[mv.ty].c : '#aaa', el = $('s' + e.w), d = k < 0 ? .5 : mv.e - mv.s;
      $('say').textContent = F.s[e.w].name + ' used ' + nm + (/[!?.\u2026]$/.test(nm) ? '' : '!'); $('cap').innerHTML = esc(nm) + (M[mv.id] && M[mv.id].n !== nm ? '<small>' + M[mv.id].n + '</small>' : ''); $('cap').style.color = col; $('cap').className = 'on'; el.style.setProperty('--mc', col); el.classList.add('sing');
      var lat = k < 0 ? 0 : sound(G.bufs[e.w][k]), t0 = performance.now(), T = k < 0 ? hits.map(function(){ return .4; }) : times(e, hits.length), fast = false, at = async function(s){ var left = t0 + lat + s * 1000 - performance.now(); if (fast || left <= 0) return; var t1 = performance.now(); await wait(left); if (performance.now() - t1 < left - 40) { fast = true; hush(); } };
      try { for (var h = 0; h < hits.length; h++) { await at(T[h]); onHit(hits[h], col); if (fast) await wait(70); } await at(e.ok ? d : Math.min(d, 1.4)); if (!e.ok) hush(); } finally { el.classList.remove('sing'); $('cap').className = ''; }
      await wait(hits.length ? 260 : 60);
    }
    else if (e.t === 'clip') { var q = G.mv[e.w].findIndex(function(x){ return x.id === e.mv.id; }); if (q >= 0) { sound(G.bufs[e.w][q]); await wait((e.mv.e - e.mv.s) * 1000); } }
    else if (e.t === 'hurt') { setHp(e.w, e.hp); shake(e.w); pop(e.w, e.d); await wait(300); }
    else if (e.t === 'heal') { setHp(e.w, e.hp); pop(e.w, '+' + e.d, 'up'); await wait(350); }
    else if (e.t === 'cond' || e.t === 'stat' || e.t === 'type') { panel(0); panel(1); $('s0').style.setProperty('--c', B.TYPE[F.s[0].type].c); $('s1').style.setProperty('--c', B.TYPE[F.s[1].type].c); }
    else if (e.t === 'stage') { $('fight').className = 'scr on ' + (e.g || ''); }
    else if (e.t === 'charge') { $('s' + e.w).classList.toggle('up', !e.off && !!e.up); }
    else if (e.t === 'sub') { $('s' + e.w).classList.add('sub'); }
    else if (e.t === 'faint') { $('s' + e.w).classList.add('out'); await wait(500); }
  }
  panel(0); panel(1); [0, 1].forEach(function(w){ if (!F.s[w].v.sub) $('s' + w).classList.remove('sub'); });
}
function done(){
  var won = F.over === 0; if (won) { S.w++; S.st++; } else { S.l++; S.st = 0; } save();
  try { PPHub.event('battle'); if (won) PPHub.event('win'); if (won && S.lv === 2) PPHub.event('hard'); PPHub.best('streak', S.st); } catch(e){}
  ask('<h1>' + (won ? 'You win!' : 'You lose') + '</h1><p class="sub">' + esc(won ? F.s[1].name + ' is out after ' + F.n + (F.n === 1 ? ' turn.' : ' turns.') + (S.st > 1 ? ' That\u2019s ' + S.st + ' in a row.' : '') : F.s[1].name + ' had ' + F.s[1].hp + ' HP left. Try another move, or another Beat.') + '</p><button class="big" data-r="next">Fight another song</button><button class="sec" data-r="again">Fight this one again</button><button class="sec" data-r="home">Back to my Beat</button>');
}
function leave(){ G = null; F = null; if (skip) skip(); hush(); ask(); }
$('ovb').addEventListener('click', function(e){ var x = e.target.closest('[data-r]'); if (!x) return; var r = x.dataset.r; if (r === 'stay') return ask(); leave(); if (r === 'next') rollFoe(); if (r === 'home') { rollFoe(); home(); } else fight(); });
$('quit').addEventListener('click', function(){ if (F && F.over != null) return; ask('<b>Leave this fight?</b><p class="sub">It won\u2019t count as a loss.</p><button class="big" data-r="stay">Keep fighting</button><button class="sec" data-r="home">Leave</button>'); });
$('go').addEventListener('click', fight);

(async function(){ if (API) { busy('Meeting your songs'); try { await study(); } catch(e){ console.error(e); LIB = []; } busy(); } else LIB = []; home(); })();
})();
