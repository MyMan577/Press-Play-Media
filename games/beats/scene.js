/* Beat Buddies: the place a battle happens in. A scene for each song type, drawn on a canvas behind the two covers: a rock stage (Angry),
   a festival at sunset (Joyful), a park (Mellow) and a rooftop at night (Blue). The crowd bobs to the foe's tempo and
   jumps at hits, a spotlight follows whoever is playing its clip, and the four stage moves change the light. */
(function(){
'use strict';
var LOOK = {
  ed:{ sky:['#12040a', '#4a0c1a', '#8f1c2a'], floor:['#4a1620', '#1a080d'], line:'#ff6a70', crowd:['#2a0a12', '#170509'], beam:['#ff3b4e', '#ff9a3c'], bit:'#ff8a4a' },
  eb:{ sky:['#3b1b5c', '#c8486a', '#ffb457'], floor:['#b8702c', '#5a2f18'], line:'#ffd98a', crowd:['#5a2440', '#3a162c'], beam:['#ffd76a', '#ff7ab0'], bit:'#fff' },
  cb:{ sky:['#4aa9cf', '#9adbd6', '#e8f4c4'], floor:['#5fb36a', '#23633f'], line:'#d8f5b0', crowd:['#2f7552', '#235c40'], beam:['#fff7c0', '#c8ffe0'], bit:'#ffd3e4' },
  cd:{ sky:['#070a20', '#1a2258', '#46458f'], floor:['#323a78', '#10142f'], line:'#8f9cff', crowd:['#151a40', '#0c102a'], beam:['#7f93ff', '#c07fff'], bit:'#cfd8ff' },
  // these four stand in one of the places above, in their own light. b: which
  en:{ b:'ed', sky:['#1a0730', '#6a1470', '#ff7a2e'], floor:['#6a2a4a', '#220a20'], line:'#ffb04a', crowd:['#3a1030', '#1e081c'], beam:['#ff8a2b', '#ff3fa0'], bit:'#ffd23f' },
  br:{ b:'eb', sky:['#2f9fe0', '#8fdcf0', '#eaf7b0'], floor:['#7fbf4a', '#35702f'], line:'#f3ffb0', crowd:['#3f7a3a', '#2b5a2c'], beam:['#fff27a', '#8ff0c0'], bit:'#fff' },
  ca:{ b:'cd', sky:['#06283a', '#0f6a80', '#8fdcd8'], floor:['#1f6a7a', '#0a2a38'], line:'#8ff0f5', crowd:['#0f4050', '#092a36'], beam:['#7ff0ff', '#b0a0ff'], bit:'#d8ffff' },
  dk:{ b:'cd', sky:['#0a0412', '#2c1040', '#5a2a5e'], floor:['#3a1f4a', '#120818'], line:'#c98aff', crowd:['#1c0c28', '#0f0618'], beam:['#b86cf0', '#5affa0'], bit:'#b8ffcf' }
};
var CONF = ['#ff4f6d', '#ffd23f', '#3ecf8e', '#5aa9ff', '#c77dff'], still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
var S = null;
function rng(n){ return function(){ n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; }
function rgba(h, a){ var n = parseInt(h.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
function box(el, a){ var x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight; while (el && el !== a) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x:x + w / 2, y:y + h, w:w }; }

function tree(g, x, y, s, c){ g.fillStyle = '#4b3a2c'; g.fillRect(x - s * .05, y - s * .4, s * .1, s * .4); g.fillStyle = c; [[0, -.72, .3], [-.2, -.52, .24], [.2, -.52, .24]].forEach(function(b){ g.beginPath(); g.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 7); g.fill(); }); }
function amp(g, x, y, s){ g.fillStyle = '#0c0608'; g.fillRect(x, y - s, s * .8, s); g.strokeStyle = '#4a2028'; g.lineWidth = 1.5; g.strokeRect(x + 2, y - s + 2, s * .8 - 4, s - 4); g.fillStyle = '#2b1116'; [[.22, .3], [.58, .3], [.22, .7], [.58, .7]].forEach(function(p){ g.beginPath(); g.arc(x + p[0] * s, y - s + p[1] * s, s * .15, 0, 7); g.fill(); }); }

// Everything that does not move, drawn once per size
function paint(){
  var s = S, L = s.look, w = s.w, h = s.h, H = s.hz, c = s.back = document.createElement('canvas'), g, r = rng(s.seed), i, x, k; c.width = w * s.r; c.height = h * s.r; g = c.getContext('2d'); g.scale(s.r, s.r);
  var q = g.createLinearGradient(0, 0, 0, H); L.sky.forEach(function(v, n){ q.addColorStop(n / 2, v); }); g.fillStyle = q; g.fillRect(0, 0, w, H + 1);
  if (s.type === 'cd') {
    for (i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (.25 + r() * .6) + ')'; k = r() * 1.3 + .4; g.fillRect(r() * w, r() * H * .8, k, k); }
    x = w * (.42 + r() * .12); k = H * .13; q = g.createRadialGradient(x, H * .3, k * .5, x, H * .3, k * 3.4); q.addColorStop(0, 'rgba(230,235,255,.45)'); q.addColorStop(1, 'rgba(230,235,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, H); g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(x, H * .3, k, 0, 7); g.fill(); g.fillStyle = '#d3d8f5'; g.beginPath(); g.arc(x - k * .3, H * .27, k * .2, 0, 7); g.arc(x + k * .35, H * .34, k * .14, 0, 7); g.fill();
    for (var row = 0; row < 2; row++) for (x = -10; x < w;) { var bw = 26 + r() * 34, bh = H * (row ? .16 + r() * .28 : .34 + r() * .34); g.fillStyle = row ? '#0d1233' : '#1c2458'; g.fillRect(x, H - bh, bw, bh); for (var wy = H - bh + 7; wy < H - 6; wy += 10) for (var wx = x + 5; wx < x + bw - 6; wx += 9) if (r() < .38) { g.fillStyle = r() < .8 ? 'rgba(255,214,130,.75)' : 'rgba(150,190,255,.7)'; g.fillRect(wx, wy, 4, 5); } x += bw + r() * 5; }
  }
  if (s.type === 'cb') {
    g.fillStyle = 'rgba(255,250,200,.9)'; g.beginPath(); g.arc(w * .56, H * .26, H * .1, 0, 7); g.fill();
    [['#8fcf9f', .34, 1.1], ['#6dbb85', .22, 1.7]].forEach(function(b, n){ g.fillStyle = b[0]; g.beginPath(); g.moveTo(0, H); for (x = 0; x <= w; x += 6) g.lineTo(x, H - H * b[1] * (.7 + .4 * Math.sin(x / w * 6.3 * b[2] + s.seed % 7 + n * 2))); g.lineTo(w, H); g.fill(); });
    for (i = 0; i < 8; i++) tree(g, w * (i + r() * .7) / 7.4, H + 3, H * (.26 + r() * .2), ['#3f9a63', '#4fae6d', '#358a58'][i % 3]);
  }
  if (s.type === 'eb') {
    q = g.createRadialGradient(w * .3, H, 4, w * .3, H, H * .9); q.addColorStop(0, 'rgba(255,240,170,.95)'); q.addColorStop(.25, 'rgba(255,210,120,.5)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(0, 0, w, H);
    for (i = 0; i < 6; i++) { x = w * (i + .2 + r() * .4) / 6; k = H * (.16 + r() * .12); g.fillStyle = CONF[(i + s.seed) % 5]; g.beginPath(); g.moveTo(x, H - k * 1.7); g.lineTo(x + k, H - k * .7); g.lineTo(x + k * .85, H); g.lineTo(x - k * .85, H); g.lineTo(x - k, H - k * .7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(x, H - k * 1.7); g.lineTo(x + k * .3, H - k * .7); g.lineTo(x + k * .25, H); g.lineTo(x - k * .25, H); g.lineTo(x - k * .3, H - k * .7); g.fill(); }
  }
  if (s.type === 'ed') {
    var a = H * .3; [0, 1].forEach(function(e){ for (k = 0; k < 3; k++) for (i = 0; i <= 2 - k; i++) { x = i * a * .8 + (e ? 0 : -a * .2); amp(g, e ? w - x - a * .7 : x, H - k * a, a - 2); } });
    g.strokeStyle = '#0d0508'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H * .05); g.lineTo(w, H * .05); g.moveTo(0, H * .13); g.lineTo(w, H * .13); g.stroke(); g.lineWidth = 1.5; g.beginPath(); for (x = 0; x < w; x += H * .08) { g.moveTo(x, H * .13); g.lineTo(x + H * .04, H * .05); g.lineTo(x + H * .08, H * .13); } g.stroke();
  }
  // the floor, with lines running to the horizon
  q = g.createLinearGradient(0, H, 0, h); q.addColorStop(0, L.floor[0]); q.addColorStop(1, L.floor[1]); g.fillStyle = q; g.fillRect(0, H, w, h - H);
  g.strokeStyle = rgba(L.line, .16); g.lineWidth = 1.5; g.beginPath(); for (i = -9; i <= 9; i++) { g.moveTo(w / 2 + i * w * .07, H); g.lineTo(w / 2 + i * w * .3, h); } for (i = 1; i < 9; i++) { k = H + (h - H) * Math.pow(i / 9, 1.8); g.moveTo(0, k); g.lineTo(w, k); } g.stroke();
  s.people = []; for (i = 0; i < 2; i++) for (x = -6; x < w + 8; x += 13 + r() * 6) s.people.push({ x:x, row:i, s:(i ? 8.5 : 6.5) + r() * 2, p:r() * .5, a:r() < .3 ? 1 : r() < .2 ? 2 : 0, l:r() < .55 });
  s.bits = Array.from({ length:26 }, function(){ return { x:r(), y:r(), v:.03 + r() * .06, s:2 + r() * 3, p:r() * 6.3, c:CONF[Math.floor(r() * 5)] }; });
}
function wheel(g, x, y, R, t){ g.strokeStyle = 'rgba(60,20,50,.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - R * .55, y + R * 1.25); g.moveTo(x, y); g.lineTo(x + R * .55, y + R * 1.25); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); for (var i = 0; i < 10; i++) { var a = t * .18 + i * .6283, u = x + Math.cos(a) * R, v = y + Math.sin(a) * R; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); g.fillStyle = CONF[i % 5]; g.beginPath(); g.arc(u, v + 3, R * .1, 0, 7); g.fill(); } }
// what each fighter stands on: a record in its own colour, turning
function record(g, p, col, t){ var R = p.w * .68, q = R * .27; g.save(); g.translate(p.x, p.y - 7); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 9, R * 1.04, q * 1.04, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(0, 5, R, q, 0, 0, 7); g.fill(); g.fillStyle = '#17130f'; g.beginPath(); g.ellipse(0, 0, R, q, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; [.88, .76, .64, .52].forEach(function(k){ g.beginPath(); g.ellipse(0, 0, R * k, q * k, 0, 0, 7); g.stroke(); }); g.scale(1, .27); g.fillStyle = 'rgba(255,255,255,.13)'; [0, Math.PI].forEach(function(o){ g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .96, t + o, t + o + .45); g.fill(); }); g.fillStyle = col; g.beginPath(); g.arc(0, 0, R * .36, 0, 7); g.fill(); g.restore(); }
function measure(){ var s = S, a = s.el.parentNode, w = a.clientWidth, h = a.clientHeight; if (!w || !h) return false; s.w = w; s.h = h; s.r = Math.min(2, window.devicePixelRatio || 1); s.el.width = w * s.r; s.el.height = h * s.r; s.at = s.els.map(function(e){ e = typeof e === 'string' ? document.getElementById(e) : e; return e && e.offsetWidth ? box(e, a) : null; }); var top = s.at[1] || s.at[3]; if (s.hz == null || !s.fixed) s.hz = Math.round(top ? Math.max(h * .2, Math.min(h * .42, top.y - top.w * .34)) : h * (s.els.length < 2 ? .52 : .36)); s.fixed = !!top; paint(); return true; }
function frame(ms){
  var s = S; if (!s) return; if (!still) s.raf = requestAnimationFrame(frame);
  if ((s.el.parentNode.clientWidth !== s.w || s.el.parentNode.clientHeight !== s.h) && !measure()) return;
  var g = s.el.getContext('2d'), L = s.look, w = s.w, h = s.h, H = s.hz, t = still ? 0 : ms / 1000, dt = Math.min(.05, t - (s.t || t)), beat = t * s.bpm / 60, mosh = s.g === 'mosh', i; s.t = t; s.jump = Math.max(0, s.jump - dt * 2.6); s.flash = Math.max(0, s.flash - dt * 5);
  g.setTransform(s.r, 0, 0, s.r, 0, 0); g.drawImage(s.back, 0, 0, w, h);
  if (s.type === 'eb') { wheel(g, w * .4, H * .5, H * .3, t); g.strokeStyle = 'rgba(50,20,50,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, H * .1); g.quadraticCurveTo(w / 2, H * .34, w, H * .1); g.stroke(); for (i = 1; i < 16; i++) { var u = i / 16, bx = w * u, by = H * (.1 + .48 * u * (1 - u)), sw = Math.sin(t * 2 + i) * 2; g.fillStyle = CONF[i % 5]; g.beginPath(); g.moveTo(bx - 6, by); g.lineTo(bx + 6, by); g.lineTo(bx + sw, by + 12); g.fill(); } }
  if (s.type === 'cb') { g.fillStyle = 'rgba(255,255,255,.75)'; for (i = 0; i < 3; i++) { var cx = ((i * .37 + t * .008 * (1 + i * .3)) % 1.3 - .15) * w, cy = H * (.16 + i * .14), k = H * .06; g.beginPath(); g.arc(cx, cy, k, 0, 7); g.arc(cx + k * 1.1, cy - k * .4, k * 1.2, 0, 7); g.arc(cx + k * 2.3, cy, k * .9, 0, 7); g.fill(); } }
  g.globalCompositeOperation = 'lighter';                                    // stage lights sweeping over the crowd
  var n = s.type === 'ed' || mosh ? 5 : s.type === 'cb' ? 0 : 3; for (i = 0; i < n; i++) { var ox = w * (i + .5) / n, an = Math.sin(t * (mosh ? 2.4 : .7) + i * 1.9) * .5, len = h * .75, tx = ox + Math.sin(an) * len, ty = Math.cos(an) * len, q = g.createLinearGradient(ox, 0, tx, ty), c = L.beam[i % 2]; q.addColorStop(0, rgba(c, .3)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(ox - 3, 0); g.lineTo(ox + 3, 0); g.lineTo(tx + w * .1, ty); g.lineTo(tx - w * .1, ty); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  s.people.forEach(function(p){                                              // the crowd along the back
    var b = Math.abs(Math.sin((beat + p.p) * Math.PI)) * (mosh ? 7 : s.type[0] === 'e' ? 4 : 2) + s.jump * 9 * (.6 + p.p), y = H + (p.row ? 7 : 0) - b, z = p.s; g.fillStyle = L.crowd[p.row]; g.beginPath(); g.arc(p.x, y - z * 1.7, z * .62, 0, 7); g.fill(); g.beginPath(); g.ellipse(p.x, y, z, z * 1.25, 0, 0, 7); g.fill();
    if (p.a && (p.a === 1 || s.jump > .2)) { g.strokeStyle = L.crowd[p.row]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(p.x - z * .7, y - z * .5); g.lineTo(p.x - z * 1.1, y - z * 2.7); if (p.a === 1 || mosh) { g.moveTo(p.x + z * .7, y - z * .5); g.lineTo(p.x + z * 1.1, y - z * 2.7); } g.stroke(); }
  });
  g.fillStyle = L.crowd[1]; g.fillRect(0, H + 9, w, 5);
  var col = s.col; [3, 1, 2, 0].forEach(function(k){ if (s.at[k]) record(g, s.at[k], col[k] || '#888', t * .9); });
  if (s.g === 'black' || s.g === 'candle') { g.fillStyle = s.g === 'black' ? 'rgba(2,2,8,.68)' : 'rgba(24,10,4,.55)'; g.fillRect(0, 0, w, h); }
  if (s.g === 'sun') { var sg = g.createRadialGradient(w * .5, 0, 0, w * .5, 0, h); sg.addColorStop(0, 'rgba(255,226,130,.7)'); sg.addColorStop(1, 'rgba(255,170,60,.12)'); g.fillStyle = sg; g.fillRect(0, 0, w, h); }
  if (s.g === 'candle') s.people.forEach(function(p, j){ if (!p.l) return; var y = H + (p.row ? 7 : 0) - p.s * 3.1, f = .75 + .25 * Math.sin(t * 7 + j * 2); g.fillStyle = 'rgba(255,190,80,' + .28 * f + ')'; g.beginPath(); g.arc(p.x + p.s, y, 8, 0, 7); g.fill(); g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(p.x + p.s, y, 2 * f, 0, 7); g.fill(); });
  if (s.on != null && s.at[s.on]) { var p = s.at[s.on], y1 = p.y - 2, R = p.w * .72, lg = g.createLinearGradient(0, 0, 0, y1); lg.addColorStop(0, 'rgba(255,255,240,.24)'); lg.addColorStop(1, 'rgba(255,255,240,.07)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.beginPath(); g.moveTo(p.x - 8, 0); g.lineTo(p.x + 8, 0); g.lineTo(p.x + R, y1); g.ellipse(p.x, y1, R, R * .27, 0, 0, Math.PI); g.fill(); g.globalCompositeOperation = 'source-over'; }
  s.bits.forEach(function(b){                                                // sparks, confetti, petals, fireflies
    var up = s.type === 'ed' || s.type === 'cd', y = (b.y + (up ? -1 : 1) * t * b.v) % 1; if (y < 0) y++; var x = b.x * w + Math.sin(t * .8 + b.p) * 14; y *= h; g.fillStyle = s.type === 'eb' ? b.c : rgba(s.type === 'cb' ? L.bit : s.type === 'cd' ? '#ffe9a0' : L.bit, s.type === 'cb' ? .85 : .35 + .35 * Math.sin(t * 2 + b.p));
    g.save(); g.translate(x, y); g.rotate(t * b.v * 20 + b.p); if (s.type === 'eb') g.fillRect(-b.s / 2, -b.s, b.s, b.s * 1.7); else { g.beginPath(); g.ellipse(0, 0, b.s * (s.type === 'cb' ? 1 : .55), b.s * .55, 0, 0, 7); g.fill(); } g.restore();
  });
  if (s.flash) { g.fillStyle = 'rgba(255,255,255,' + s.flash * .16 + ')'; g.fillRect(0, 0, w, h); }
}
function redraw(){ if (S && still) frame(0); }
window.BeatScene = {
  start:function(el, o){ this.stop(); S = { el:el, els:o.els || ['s0', 's1', 's2', 's3'], type:LOOK[o.type].b || o.type, look:LOOK[o.type], bpm:Math.max(60, Math.min(180, o.bpm || 100)), seed:(o.seed >>> 0) || 7, col:o.col, g:null, on:null, jump:0, flash:0 }; if (S.bpm > 130) S.bpm /= 2; if (measure()) { if (still) frame(0); else S.raf = requestAnimationFrame(frame); } else S.raf = requestAnimationFrame(frame); },
  stop:function(){ if (S) cancelAnimationFrame(S.raf); S = null; },
  stage:function(g){ if (S) { S.g = g || null; redraw(); } },
  mood:function(t){ if (S && S.type !== t && S.w) { S.type = t; S.look = LOOK[t]; paint(); redraw(); } },   // the whole place changes with a Two-Faced song
  place:function(){ if (S) { measure(); redraw(); } },                       // someone came on stage or left it
  colour:function(w, c){ if (S) { S.col[w] = c; redraw(); } },
  sing:function(w){ if (S) { S.on = w; redraw(); } },
  hit:function(k){ if (S && !still) { S.jump = Math.min(1, S.jump + .35 + k); S.flash = Math.min(1, .4 + k * 2); } }
};
addEventListener('resize', function(){ if (S && still && measure()) frame(0); });
})();
