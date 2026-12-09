/* Campaign Table overworld art: painted regions, their textures and landmark stamps, in the style of a hand-drawn map.
   CTWorld.defs()      -> <pattern> and <filter> defs (ids wdt-<biome>, wdPaper, wdInk, wdVig)
   CTWorld.biomes      -> [{k, n, c}]   c: base colour
   CTWorld.stamps      -> [{k, n, cat, name?}]   name: suggested label (campaign places)
   CTWorld.svg(k)      -> inner SVG for a stamp, drawn in a 100 by 100 box standing on y = 88 */
(function(){
  'use strict';
  var K = '#3b2a1c', RC = ' stroke-linecap="round" stroke-linejoin="round"';
  function P(d, f, s, w, x){ return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 1) + '"' + RC : '') + (x || '') + '/>'; }
  function E(cx, cy, rx, ry, f, s, w, x){ return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 1) + '"' : '') + (x || '') + '/>'; }
  function R(x, y, w, h, f, s, sw, x2){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 1) + '"' + RC : '') + (x2 || '') + '/>'; }
  function rnd(seed){ var s = seed; return function(){ s = (s * 16807) % 2147483647; return (s % 10000) / 10000; }; }
  function scatter(seed, n, size, fn){ var r = rnd(seed), s = ''; for (var i = 0; i < n; i++) s += fn(r() * size, r() * size, r(), r()); return s; }
  function f1(v){ return Math.round(v * 10) / 10; }

  // ---------- painted ground ----------
  var biomes = [
    { k: 'grass', n: 'Grassland', c: '#a9bd72' },
    { k: 'farm', n: 'Farmland', c: '#c9bf6e' },
    { k: 'forest', n: 'Forest', c: '#5d8a45' },
    { k: 'pine', n: 'Pine forest', c: '#3f6b4a' },
    { k: 'blight', n: 'Blighted wood', c: '#4d4a44' },
    { k: 'swamp', n: 'Swamp', c: '#6f7d4e' },
    { k: 'hills', n: 'Hills', c: '#b4a86c' },
    { k: 'rock', n: 'Mountains', c: '#a09584' },
    { k: 'desert', n: 'Desert', c: '#e2c98b' },
    { k: 'beach', n: 'Beach', c: '#efe0ae' },
    { k: 'snow', n: 'Snow', c: '#eef2f2' },
    { k: 'shallow', n: 'Shallows', c: '#86bccb' },
    { k: 'sea', n: 'Sea / lake', c: '#5a8fae' },
    { k: 'lava', n: 'Lava', c: '#b5401c' },
    { k: 'void', n: 'Void', c: '#2c2640' },
    { k: 'parch', n: 'Blank parchment', c: '#e9dcb8' }
  ];
  var tex = {
    grass: function(){ return scatter(3, 16, 120, function(x, y, a){ return P('M' + f1(x) + ' ' + f1(y) + 'l2 -6l2 6m2 0l2 -4', '', '#6f8a45', 1.2, ' opacity=".7"'); }); },
    farm: function(){ var s = ''; for (var i = 0; i < 4; i++){ var x = (i % 2) * 60, y = Math.floor(i / 2) * 60, v = i % 3 === 0;
      for (var j = 6; j < 60; j += 8) s += P(v ? 'M' + (x + j) + ' ' + (y + 3) + 'v54' : 'M' + (x + 3) + ' ' + (y + j) + 'h54', '', i % 2 ? '#a89a4c' : '#b9ad58', 2, ' opacity=".7"');
      s += R(x + .5, y + .5, 59, 59, 'none', '#8a7c3c', 1, ' opacity=".5"'); } return s; },
    forest: function(){ return scatter(7, 30, 120, function(x, y, a){ var r = 7 + a * 5; return E(f1(x), f1(y + 2), r, r * .8, '#2f4d24', '', 0, ' opacity=".5"') + E(f1(x), f1(y), r, r * .85, a > .5 ? '#4f7d3a' : '#456f33', K, .8) + E(f1(x - r * .3), f1(y - r * .3), r * .45, r * .35, '#7aa65a', '', 0, ' opacity=".7"'); }); },
    pine: function(){ return scatter(17, 28, 120, function(x, y, a){ var h = 12 + a * 6; x = f1(x); y = f1(y); return P('M' + x + ' ' + (y - h) + 'l' + f1(h * .45) + ' ' + h + 'h' + f1(-h * .9) + 'z', a > .5 ? '#2f5a3c' : '#28503a', K, .8) + P('M' + x + ' ' + (y - h) + 'l' + f1(h * .45) + ' ' + h + 'h' + f1(-h * .45) + 'z', '#1d3d2a', '', 0, ' opacity=".5"'); }); },
    blight: function(){ return scatter(19, 16, 120, function(x, y, a){ x = f1(x); y = f1(y); return P('M' + x + ' ' + y + 'v-14m0 5l-5 -5m5 1l4 -6m-4 10l6 -2', '', '#24211d', 1.4) + E(x, y + 1, 5, 1.5, '#6a5a7a', '', 0, ' opacity=".5"'); })
      + scatter(23, 30, 120, function(x, y){ return E(f1(x), f1(y), 1.2, 1.2, '#8a7aa0', '', 0, ' opacity=".6"'); }); },
    swamp: function(){ return scatter(29, 14, 120, function(x, y, a){ x = f1(x); y = f1(y); return a > .5 ? E(x, y, 9, 3, '#4f6f6a', '', 0, ' opacity=".7"') : P('M' + x + ' ' + y + 'l-3 -7m3 7v-9m0 9l3 -7m-9 7h12', '', '#3d4a2a', 1.1); }); },
    hills: function(){ return scatter(31, 12, 120, function(x, y){ x = f1(x); y = f1(y); return P('M' + (x - 12) + ' ' + y + 'q12 -14 24 0', '', '#7d7144', 1.6) + P('M' + (x + 2) + ' ' + (y - 4) + 'l4 4', '', '#7d7144', 1); }); },
    rock: function(){ return scatter(37, 14, 120, function(x, y){ x = f1(x); y = f1(y); return P('M' + (x - 9) + ' ' + (y + 6) + 'L' + x + ' ' + (y - 8) + 'L' + (x + 9) + ' ' + (y + 6), '', '#5d5446', 1.4) + P('M' + x + ' ' + (y - 8) + 'l2 6m1 3l2 4', '', '#5d5446', 1, ' opacity=".6"'); }); },
    desert: function(){ return scatter(41, 10, 120, function(x, y){ x = f1(x); y = f1(y); return P('M' + (x - 14) + ' ' + y + 'q14 -8 28 0', '', '#c4a465', 1.6) + P('M' + (x - 8) + ' ' + (y + 4) + 'q8 -4 16 0', '', '#c4a465', 1, ' opacity=".6"'); }); },
    beach: function(){ return scatter(43, 40, 120, function(x, y, a){ return E(f1(x), f1(y), .9, .9, a > .5 ? '#c9b27a' : '#fff6d8'); }); },
    snow: function(){ return scatter(47, 26, 120, function(x, y, a){ return a > .7 ? P('M' + f1(x - 6) + ' ' + f1(y) + 'q6 -4 12 0', '', '#b9cad3', 1.2) : E(f1(x), f1(y), 1, 1, '#c8d8e0'); }); },
    shallow: function(){ return scatter(53, 9, 120, function(x, y){ x = f1(x); y = f1(y); return P('M' + x + ' ' + y + 'q4 -3 8 0t8 0', '', '#d6eef2', 1.2, ' opacity=".8"'); }); },
    sea: function(){ return scatter(59, 9, 120, function(x, y){ x = f1(x); y = f1(y); return P('M' + x + ' ' + y + 'q5 -4 10 0t10 0', '', '#9cc3d8', 1.4, ' opacity=".8"'); }); },
    lava: function(){ return scatter(61, 10, 120, function(x, y, a){ x = f1(x); y = f1(y); return P('M' + x + ' ' + y + 'l' + f1(8 + a * 8) + ' 4l6 -6l8 3', '', '#ffd45a', 1.6) + E(x, y, 3, 2, '#ff9a2a'); }); },
    void: function(){ return scatter(67, 24, 120, function(x, y, a){ return a > .85 ? P('M' + f1(x) + ' ' + f1(y - 3) + 'v6M' + f1(x - 3) + ' ' + f1(y) + 'h6', '', '#f4ecff', .9) : E(f1(x), f1(y), .9, .9, '#cfc4ff', '', 0, ' opacity="' + (.4 + a * .5).toFixed(2) + '"'); }); },
    parch: function(){ return scatter(71, 20, 120, function(x, y){ return E(f1(x), f1(y), 3, 2, '#c9b88a', '', 0, ' opacity=".25"'); }); }
  };
  function defs(){
    var s = '';
    biomes.forEach(function(b){ s += '<pattern id="wdt-' + b.k + '" width="120" height="120" patternUnits="userSpaceOnUse">' + tex[b.k]() + '</pattern>'; });
    s += '<filter id="wdPaper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .16  0 0 0 .5 -.12"/></filter>';
    s += '<filter id="wdInk" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#2a1d10" flood-opacity=".35"/></filter>';
    s += '<radialGradient id="wdVig" cx=".5" cy=".5" r=".72"><stop offset=".62" stop-color="#3b2a1c" stop-opacity="0"/><stop offset="1" stop-color="#3b2a1c" stop-opacity=".5"/></radialGradient>';
    return s;
  }

  // ---------- stamp pieces ----------
  function peak(cx, by, w, h, snow, col){
    var l = cx - w / 2, r = cx + w / 2, t = by - h, s = '';
    s += P('M' + l + ' ' + by + 'L' + cx + ' ' + t + 'L' + r + ' ' + by + 'Z', col || '#b3a68e', K, 2.2);
    s += P('M' + cx + ' ' + t + 'L' + r + ' ' + by + 'H' + f1(cx + w * .08) + 'L' + f1(cx + w * .12) + ' ' + f1(by - h * .4) + 'L' + f1(cx + w * .03) + ' ' + f1(by - h * .62) + 'Z', '#857864', '', 0, ' opacity=".85"');
    for (var i = 1; i < 4; i++) s += P('M' + f1(cx + w * (.12 + i * .08)) + ' ' + f1(by - h * (.5 - i * .1)) + 'l' + f1(w * .06) + ' ' + f1(h * .14), '', K, 1, ' opacity=".45"');
    if (snow) s += P('M' + cx + ' ' + t + 'L' + f1(cx + w * .16) + ' ' + f1(t + h * .3) + 'L' + f1(cx + w * .06) + ' ' + f1(t + h * .24) + 'L' + f1(cx - w * .01) + ' ' + f1(t + h * .34) + 'L' + f1(cx - w * .08) + ' ' + f1(t + h * .24) + 'L' + f1(cx - w * .16) + ' ' + f1(t + h * .3) + 'Z', '#f7f4ee', K, 1.3);
    return s;
  }
  function tree(cx, by, r, col){ return E(cx, by, r * .9, r * .25, '#000', '', 0, ' opacity=".18"') + R(cx - 1.6, by - r * .9, 3.2, r * .9, '#6b4a2b', K, 1) + E(cx, by - r * 1.4, r, r * .95, col || '#5b8a40', K, 1.8) + E(cx - r * .35, by - r * 1.65, r * .4, r * .3, '#8ab765', '', 0, ' opacity=".8"') + P('M' + f1(cx + r * .2) + ' ' + f1(by - r * 1.0) + 'q' + f1(r * .4) + ' ' + f1(-r * .1) + ' ' + f1(r * .6) + ' ' + f1(-r * .5), '', K, .9, ' opacity=".5"'); }
  function pine(cx, by, h, col){ var w = h * .42; return E(cx, by, w * .8, h * .08, '#000', '', 0, ' opacity=".18"') + R(cx - 1.5, by - h * .2, 3, h * .2, '#6b4a2b', K, .9)
    + P('M' + cx + ' ' + f1(by - h) + 'L' + f1(cx + w * .6) + ' ' + f1(by - h * .55) + 'H' + f1(cx + w * .3) + 'L' + f1(cx + w) + ' ' + f1(by - h * .18) + 'H' + f1(cx - w) + 'L' + f1(cx - w * .3) + ' ' + f1(by - h * .55) + 'H' + f1(cx - w * .6) + 'Z', col || '#2f5f40', K, 1.6)
    + P('M' + cx + ' ' + f1(by - h) + 'L' + f1(cx + w * .6) + ' ' + f1(by - h * .55) + 'H' + f1(cx + w * .3) + 'L' + f1(cx + w) + ' ' + f1(by - h * .18) + 'H' + cx + 'Z', '#1e3f2b', '', 0, ' opacity=".45"'); }
  function dead(cx, by, h){ return E(cx, by, h * .4, h * .08, '#6a5a7a', '', 0, ' opacity=".45"') + P('M' + cx + ' ' + by + 'q-3 ' + f1(-h * .5) + ' 2 ' + f1(-h * .7) + 'q4 ' + f1(-h * .15) + ' 0 ' + f1(-h * .3) + 'M' + f1(cx + 1) + ' ' + f1(by - h * .55) + 'q' + f1(h * .25) + ' -6 ' + f1(h * .3) + ' ' + f1(-h * .25) + 'M' + f1(cx) + ' ' + f1(by - h * .4) + 'q' + f1(-h * .25) + ' -4 ' + f1(-h * .3) + ' ' + f1(-h * .25) + 'm' + f1(h * .12) + ' ' + f1(h * .07) + 'l' + f1(-h * .1) + ' ' + f1(-h * .02), '', '#2a241f', 3.2) + P('M' + f1(cx + 2) + ' ' + f1(by - h * .7) + 'l' + f1(h * .1) + ' ' + f1(-h * .12), '', '#2a241f', 2); }
  function house(x, by, w, h, roof, wall){ var rh = h * .7, s = '';
    s += R(x, by - h, w, h, wall || '#eadfc4', K, 1.6) + R(x + w * .62, by - h, w * .38, h, '#000', '', 0, ' opacity=".12"');
    s += P('M' + f1(x - 3) + ' ' + f1(by - h) + 'L' + f1(x + w / 2) + ' ' + f1(by - h - rh) + 'L' + f1(x + w + 3) + ' ' + f1(by - h) + 'Z', roof || '#a8432f', K, 1.6);
    s += P('M' + f1(x + w / 2) + ' ' + f1(by - h - rh) + 'L' + f1(x + w + 3) + ' ' + f1(by - h) + 'H' + f1(x + w / 2) + 'Z', '#000', '', 0, ' opacity=".18"');
    s += R(f1(x + w * .38), f1(by - h * .55), f1(w * .24), f1(h * .55), '#5a3a22', K, 1) + R(f1(x + w * .12), f1(by - h * .8), f1(w * .18), f1(h * .2), '#f2c45a', K, .8);
    return s; }
  function tower(cx, by, w, h, roof){ return R(cx - w / 2, by - h, w, h, '#d6ccb4', K, 1.8) + R(cx + w * .1, by - h, w * .4, h, '#000', '', 0, ' opacity=".14"')
    + P('M' + f1(cx - w / 2 - 3) + ' ' + f1(by - h) + 'L' + cx + ' ' + f1(by - h - w * 1.3) + 'L' + f1(cx + w / 2 + 3) + ' ' + f1(by - h) + 'Z', roof || '#5a6a9a', K, 1.6)
    + R(f1(cx - w * .14), f1(by - h * .75), f1(w * .28), f1(h * .14), '#2a2018', K, .8); }
  function crenel(x, y, w, h){ var s = R(x, y, w, h, '#cfc4aa', K, 1.8) + R(x, y, w, h * .3, '#000', '', 0, ' opacity=".08"'); for (var i = x; i < x + w - 4; i += 9) s += R(i, y - 5, 5, 5, '#cfc4aa', K, 1.2); return s; }
  function flag(x, y, c){ return P('M' + x + ' ' + y + 'v-14', '', K, 1.4) + P('M' + x + ' ' + (y - 14) + 'l11 3l-11 4z', c || '#c23a2a', K, 1); }
  function shadow(w){ return E(50, 88, w || 38, 6, '#2a1d10', '', 0, ' opacity=".22"'); }

  var S = {
    mountain: function(){ return shadow(40) + peak(50, 88, 80, 70, 1); },
    mountains: function(){ return shadow(46) + peak(26, 82, 48, 44, 0) + peak(76, 84, 46, 50, 0) + peak(50, 90, 62, 74, 1); },
    hills: function(){ return shadow(44) + P('M6 86Q28 50 54 86Z', '#bdb071', K, 2) + P('M40 88Q66 44 94 88Z', '#c2b677', K, 2) + P('M66 60q12 6 18 22M24 66q8 4 14 16', '', K, 1, ' opacity=".5"'); },
    trees: function(){ return tree(30, 84, 15) + tree(68, 82, 16, '#4f7e38') + tree(48, 92, 18, '#5f9044'); },
    pines: function(){ return pine(26, 84, 44) + pine(72, 84, 48, '#2a5a3c') + pine(48, 92, 56); },
    deadwood: function(){ return E(50, 86, 44, 9, '#5a4f6a', '', 0, ' opacity=".35"') + dead(26, 84, 46) + dead(72, 82, 50) + dead(50, 92, 62); },
    village: function(){ return shadow(36) + house(18, 86, 26, 18) + house(54, 88, 30, 22, '#8a5a32'); },
    town: function(){ return shadow(44) + house(8, 80, 24, 18, '#8a5a32') + tower(52, 82, 14, 40, '#7a3a2a') + house(64, 84, 26, 20) + house(24, 92, 30, 22, '#b0503a'); },
    city: function(){ return shadow(48) + house(14, 56, 20, 16) + house(40, 52, 22, 18, '#8a5a32') + house(64, 56, 20, 16) + tower(52, 58, 14, 30, '#a8432f') + crenel(6, 66, 88, 22) + tower(10, 90, 14, 36, '#5a6a9a') + tower(90, 90, 14, 36, '#5a6a9a') + R(43, 74, 14, 14, '#3a2818', K, 1.4); },
    castle: function(){ return shadow(44) + crenel(30, 36, 40, 40) + flag(50, 31) + crenel(14, 62, 72, 26) + tower(14, 90, 16, 44, '#5a6a9a') + tower(86, 90, 16, 44, '#5a6a9a') + P('M43 88v-12q7 -8 14 0v12z', '#3a2818', K, 1.4); },
    tower: function(){ return shadow(18) + tower(50, 88, 22, 56, '#4a3a7a') + E(50, 28, 4, 4, '#f6e27a', '', 0, ' opacity=".9"'); },
    ruins: function(){ var s = shadow(42); [[16, 40], [34, 26], [58, 46], [78, 20]].forEach(function(c){ s += R(c[0], 88 - c[1], 10, c[1], '#cfc6b0', K, 1.6) + P('M' + c[0] + ' ' + (88 - c[1]) + 'l4 -5l6 5', '#cfc6b0', K, 1.4); });
      return s + P('M8 88q14 -6 24 0M48 88q10 -5 20 0', '#b5ab95', K, 1.4) + R(40, 82, 12, 6, '#b5ab95', K, 1.2); },
    temple: function(){ var s = shadow(42) + R(12, 80, 76, 8, '#d9d0bc', K, 1.6) + R(18, 74, 64, 6, '#e3dbc8', K, 1.4); for (var i = 0; i < 5; i++) s += R(22 + i * 13, 44, 7, 30, '#efe8d6', K, 1.4);
      return s + R(16, 38, 68, 6, '#e3dbc8', K, 1.4) + P('M14 38L50 18L86 38Z', '#d9d0bc', K, 1.6) + E(50, 30, 4, 3, '#c9a24a', K, 1); },
    inn: function(){ return shadow(34) + house(26, 88, 44, 28, '#7a4a2a') + P('M72 60h12v6', '', K, 1.4) + R(78, 66, 12, 10, '#e9d79a', K, 1.2) + P('M81 69h5v5h-5zM86 70h2v3h-2', '#c8862a', K, .8); },
    tavern: function(){ return shadow(36) + house(22, 88, 48, 30, '#5a3a2a', '#e6d2a8') + P('M72 56h12v6', '', K, 1.4) + R(76, 62, 16, 13, '#3a2418', K, 1.2) + P('M80 65h7v8h-7zM87 67h2v4h-2', '#f2c45a', '', 0) + E(14, 84, 6, 5, '#7a4e2a', K, 1.2) + P('M8 82h12M8 86h12', '', K, .8); },
    cave: function(){ return shadow(42) + P('M6 88Q12 50 40 42Q66 34 86 56Q96 70 94 88Z', '#9a8e7c', K, 2) + P('M60 40Q84 46 94 88H70Z', '#7a6f60', '', 0, ' opacity=".7"') + P('M34 88Q36 64 50 62Q64 64 66 88Z', '#1c1612', K, 1.8) + P('M20 60l6 4M76 56l-4 6', '', K, 1, ' opacity=".5"'); },
    mine: function(){ return shadow(42) + P('M4 88Q18 44 50 40Q82 44 96 88Z', '#a3956f', K, 2) + R(36, 58, 28, 30, '#1c1612', K, 1.6) + R(33, 56, 4, 32, '#7a5430', K, 1.2) + R(63, 56, 4, 32, '#7a5430', K, 1.2) + R(31, 53, 38, 5, '#7a5430', K, 1.2) + P('M68 88l6 -6h12l4 6', '#6a6a72', K, 1.2) + E(73, 88, 3, 3, K) + E(85, 88, 3, 3, K); },
    camp: function(){ return shadow(40) + P('M8 86L28 54L48 86Z', '#c9b48a', K, 1.8) + P('M28 54L48 86H34Z', '#000', '', 0, ' opacity=".15"') + P('M24 86l4 -12l4 12', '#3a2818') + P('M52 86L70 58L88 86Z', '#8a9a6a', K, 1.8) + P('M70 58L88 86H76Z', '#000', '', 0, ' opacity=".15"')
      + P('M40 92l10 -4l10 4', '', '#5a3a22', 2.4) + P('M50 88q-6 -8 0 -16q2 6 5 4q3 6 -5 12Z', '#f29a2a', '#b8441a', 1) + P('M50 87q-2 -4 0 -8q3 4 0 8Z', '#ffe27a'); },
    port: function(){ return P('M4 84Q50 72 96 84Q90 98 50 98Q10 98 4 84Z', '#6a9ab6') + P('M10 86q6 -3 12 0M60 92q6 -3 12 0', '', '#cfe6f0', 1.2) + house(6, 72, 22, 16) + house(32, 70, 24, 20, '#8a5a32') + R(56, 70, 34, 5, '#8a6038', K, 1.4) + R(62, 75, 3, 10, '#6a4a2a', K, 1) + R(82, 75, 3, 10, '#6a4a2a', K, 1)
      + P('M64 94q14 6 28 0l-3 -6h-22z', '#7a4e2a', K, 1.4) + P('M78 88v-26', '', K, 1.4) + P('M79 64l12 18h-12z', '#f2ead6', K, 1.2); },
    lighthouse: function(){ return shadow(22) + P('M38 88l5 -58h14l5 58z', '#efe8d8', K, 1.8) + P('M41 66h18l1 10h-20zM43 44h14l1 10h-16z', '#c23a2a') + R(40, 22, 20, 9, '#3a3a42', K, 1.4) + E(50, 26, 5, 3.5, '#ffe27a') + P('M38 22L50 12L62 22Z', '#c23a2a', K, 1.4) + P('M62 26l22 -8v16z', '#ffe27a', '', 0, ' opacity=".5"'); },
    bridge: function(){ return P('M2 72Q50 62 98 72Q92 97 50 97Q8 97 2 72Z', '#6a9ab6', '', 0, ' opacity=".9"') + P('M4 64H96V76H84Q78 62 66 62Q56 62 50 76Q44 62 34 62Q22 62 16 76H4Z', '#bdb39c', K, 1.8) + P('M4 60h92', '', K, 2) + P('M10 88q6 -3 12 0M70 90q6 -3 12 0', '', '#cfe6f0', 1.2); },
    volcano: function(){ return shadow(44) + P('M6 88L38 24H62L94 88Z', '#6a5a52', K, 2.2) + P('M50 24H62L94 88H62Z', '#4a3e38', '', 0, ' opacity=".7"') + P('M38 24q12 6 24 0', '#e2521a', K, 1.4) + P('M46 26q-2 16 -10 28q8 -6 10 4q2 -12 6 -6q-2 -16 0 -26', '#f08a2a', '#b8441a', 1)
      + E(44, 14, 9, 6, '#8a8480', '', 0, ' opacity=".7"') + E(56, 6, 11, 6, '#a29c98', '', 0, ' opacity=".6"'); },
    wreck: function(){ return P('M4 82Q50 70 96 82Q90 98 50 98Q10 98 4 82Z', '#6a9ab6') + P('M14 84L22 64L82 58L86 76Z', '#6a4428', K, 1.8) + P('M22 64L82 58l-2 6L24 70Z', '#000', '', 0, ' opacity=".2"') + P('M52 60L40 18', '', K, 2) + P('M44 30l18 8l-14 10z', '#d8ceb4', K, 1.2) + P('M10 90q6 -3 12 0M70 88q6 -3 12 0', '', '#cfe6f0', 1.2); },
    stones: function(){ var s = shadow(42) + E(50, 80, 40, 10, '#9aa66a', '', 0, ' opacity=".5"'); [[14, 78, 22], [32, 74, 28], [56, 74, 30], [78, 78, 24], [24, 90, 20], [66, 92, 22]].forEach(function(c){ s += P('M' + (c[0] - 5) + ' ' + c[1] + 'l1 ' + (-c[2]) + 'q4 -3 8 0l1 ' + c[2] + 'z', '#a8a294', K, 1.6) + P('M' + (c[0] + 2) + ' ' + (c[1] - c[2] + 2) + 'l2 ' + (c[2] - 2) + 'h2l-1 ' + (-c[2] + 2) + 'z', '#000', '', 0, ' opacity=".18"'); }); return s; },
    skull: function(){ return shadow(26) + P('M30 62Q30 26 50 26Q70 26 70 62L64 66V78H36V66Z', '#efe8d8', K, 2) + E(42, 52, 6, 7, K) + E(58, 52, 6, 7, K) + P('M50 60l-3 7h6z', K) + P('M42 70v8M48 70v8M54 70v8', '', K, 1.4) + P('M20 88l60 -12M20 76l60 12', '', K, 4); },
    star: function(){ return P('M36 52l28 28M64 52L36 80', '', '#b8241a', 7) + P('M36 52l28 28M64 52L36 80', '', '#e2523a', 3.5); },
    pin: function(){ return E(50, 88, 10, 3, '#000', '', 0, ' opacity=".25"') + P('M50 88Q34 62 34 50A16 16 0 1 1 66 50Q66 62 50 88Z', '#c23a2a', K, 2) + E(50, 50, 6, 6, '#f2ead6', K, 1.2); },
    // places from The Mystery of the Mirrored Plane
    dome: function(){ return shadow(46) + R(8, 78, 84, 10, '#b8b2a6', K, 1.8) + P('M14 78A36 36 0 0 1 86 78Z', '#bfe3f0', K, 2, ' opacity=".9"') + P('M14 78A36 36 0 0 1 86 78M50 42V78M26 52Q50 62 74 52M18 66Q50 74 82 66', '', '#5a8aa0', 1.2) + P('M26 58Q32 46 44 44', '', '#fff', 3, ' opacity=".8"') + E(50, 66, 10, 6, '#f2e6a6', '', 0, ' opacity=".6"'); },
    foxhole: function(){ return shadow(44) + R(12, 52, 76, 36, '#4a2a3a', K, 1.8) + P('M8 52L22 30L36 46L50 28L64 46L78 30L92 52Z', '#c8642a', K, 1.8) + P('M22 30l-4 -10l9 6M78 30l4 -10l-9 6', '#c8642a', K, 1.4)
      + R(40, 66, 20, 22, '#f2c45a', K, 1.4) + P('M50 66v22', '', K, 1) + R(18, 60, 14, 10, '#f6d87a', K, 1) + R(68, 60, 14, 10, '#f6d87a', K, 1) + P('M44 40l6 -6l6 6l-6 4z', '#f2ead6', K, 1) + E(48, 39, 1, 1, K) + E(52, 39, 1, 1, K); },
    beachspot: function(){ return E(50, 82, 46, 12, '#efe0ae', '#c9b27a', 1.2) + P('M8 92Q50 84 92 92Q80 99 50 99Q20 99 8 92Z', '#6a9ab6') + P('M24 82q-2 -22 6 -40', '', '#7a5430', 3) + P('M30 42q-14 -4 -22 6M30 42q-6 -12 -18 -10M30 42q10 -10 22 -4M30 42q14 2 18 12', '', '#3f7a3a', 3.4)
      + P('M66 84V58', '', K, 1.6) + P('M50 60Q66 44 82 60Z', '#e2523a', K, 1.4) + P('M58 60Q66 46 74 60', '#f2ead6', '', 0) + R(70, 78, 16, 5, '#5aa0c8', K, 1) + E(40, 84, 3, 3, '#f2c45a', K, .8); },
    portal: function(){ return shadow(22) + E(50, 52, 20, 32, '#8a6a2a', K, 2) + E(50, 52, 15, 27, '#bfd8e8', K, 1.2) + P('M42 36Q48 30 56 34M40 50Q44 40 52 40', '', '#fff', 2.4, ' opacity=".8"') + P('M44 84h12l2 4h-16z', '#8a6a2a', K, 1.2) + R(48, 82, 4, 4, '#8a6a2a'); },
    prism: function(){ return shadow(28) + P('M34 88L42 34L50 24L58 36L64 88Z', '#d8eef6', K, 1.8) + P('M50 24L58 36L64 88H50Z', '#a8c8e0', '', 0, ' opacity=".8"') + P('M22 88l6 -26l6 -6l4 32z', '#e8dcf6', K, 1.4) + P('M66 88l4 -22l6 -4l4 26z', '#f6e6d8', K, 1.4)
      + P('M64 52l30 -6M64 56l30 2M64 60l30 10', '', '#e2523a', 1.6, ' opacity=".7"') + P('M64 54l30 -2', '', '#f2c45a', 1.6, ' opacity=".7"'); }
  };
  var stamps = [
    ['Nature', 'mountain', 'Mountain'], ['Nature', 'mountains', 'Mountain range'], ['Nature', 'hills', 'Hills'], ['Nature', 'trees', 'Trees'], ['Nature', 'pines', 'Pines'], ['Nature', 'deadwood', 'Dead trees'], ['Nature', 'volcano', 'Volcano'], ['Nature', 'cave', 'Cave'],
    ['Places', 'city', 'City'], ['Places', 'town', 'Town'], ['Places', 'village', 'Village'], ['Places', 'castle', 'Castle'], ['Places', 'tower', 'Tower'], ['Places', 'temple', 'Temple'], ['Places', 'inn', 'Inn'], ['Places', 'port', 'Port'], ['Places', 'lighthouse', 'Lighthouse'], ['Places', 'bridge', 'Bridge'], ['Places', 'mine', 'Mine'], ['Places', 'camp', 'Camp'],
    ['Danger', 'ruins', 'Ruins'], ['Danger', 'stones', 'Standing stones'], ['Danger', 'wreck', 'Shipwreck'], ['Danger', 'skull', 'Danger'], ['Danger', 'star', 'X marks the spot'], ['Danger', 'pin', 'Pin'],
    ['Campaign', 'town', 'Finasswa', 'Finasswa'], ['Campaign', 'deadwood', 'Blightwind Woods', 'Blightwind Woods'], ['Campaign', 'dome', 'The Dome', 'The Dome'], ['Campaign', 'foxhole', 'Fox-Hole', 'Fox-Hole'],
    ['Campaign', 'beachspot', 'Mohrfare Beach', 'Mohrfare Beach'], ['Campaign', 'tavern', 'Bella Merda', 'Bella Merda'], ['Campaign', 'portal', 'Mirror', 'The Mirror'], ['Campaign', 'prism', 'Prism', 'The Prism']
  ].map(function(a){ return { cat: a[0], k: a[1], n: a[2], name: a[3] || '' }; });
  function svg(k){ var f = S[k] || S.pin; return f(); }
  window.CTWorld = { defs: defs, biomes: biomes, stamps: stamps, svg: svg, has: function(k){ return !!S[k]; } };
})();
