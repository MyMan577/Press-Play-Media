/* Campaign Table tokens: top-down (bird's-eye) pictures for the battle map, drawn in SVG.
   CTTokens.svg(key) -> '<svg viewBox="0 0 100 100">...</svg>'   (facing up: the front of the figure is at the top)
   CTTokens.pick({name, species, cls, type}) -> a key that fits
   CTTokens.gallery -> [[key, label], ...]   every ready-made token, for the picker
   Keys: 'pc:<Species>:<Class>' for heroes, 'm:<kind>' or 'm:dragon:<colour>' for monsters and beasts. */
(function(){
  'use strict';
  var SPECIES = {
    Human:     { skin:'#e0b48c', hair:'#5a3a22' },
    Elf:       { skin:'#efd2b0', hair:'#e8d48a', ears:'elf' },
    Dwarf:     { skin:'#d9a27c', hair:'#9a3d1e', beard:'#9a3d1e', scale:.9, wide:1.1 },
    Halfling:  { skin:'#e6b98f', hair:'#6b4424', scale:.8 },
    Gnome:     { skin:'#efc3a0', hair:'#d8d8d8', scale:.78, ears:'small' },
    Orc:       { skin:'#7c9a4e', hair:'#222', tusks:1, wide:1.08 },
    'Half-Orc':{ skin:'#8ea35a', hair:'#2a2a2a', tusks:1, wide:1.05 },
    Tiefling:  { skin:'#b5475a', hair:'#2a1630', horns:'#3a2a2a' },
    Dragonborn:{ skin:'#4c8a6a', snout:1, scales:'#3a6f54', hair:null },
    Aasimar:   { skin:'#f2dcc4', hair:'#f2e6b0', halo:1 },
    Goliath:   { skin:'#9aa0a6', hair:null, marks:1, scale:1.08, wide:1.12 },
    'Half-Elf':{ skin:'#e8c09a', hair:'#3a2a1a', ears:'small' }
  };
  var CLASSES = {
    Barbarian:{ cloth:'#7a4a2a', trim:'#d9c3a0', fur:1, prop:'axe' },
    Bard:     { cloth:'#b8345a', trim:'#f2c14e', hat:'feather', prop:'lute' },
    Cleric:   { cloth:'#e8e2d0', trim:'#d4a73a', prop:'mace', sym:'sun' },
    Druid:    { cloth:'#4f6b35', trim:'#a7c46b', hat:'antlers', prop:'staffleaf' },
    Fighter:  { cloth:'#6a5040', trim:'#8a7a5a', armor:1, prop:'sword', shield:'#6b4a2a' },
    Monk:     { cloth:'#e07b2c', trim:'#8a3b12', bald:1, prop:'fists' },
    Paladin:  { cloth:'#e2ddd0', trim:'#b8902a', armor:1, prop:'sword', shield:'#2f5aa8', sym:'cross' },
    Ranger:   { cloth:'#3f5a3a', trim:'#7a5a3a', hood:'#35502f', prop:'bow', quiver:1 },
    Rogue:    { cloth:'#2f2f38', trim:'#55555f', hood:'#26262e', prop:'daggers' },
    Sorcerer: { cloth:'#7a2fb0', trim:'#e0b0ff', prop:'orb' },
    Warlock:  { cloth:'#3a1f4a', trim:'#9a6ad0', hood:'#2a1636', prop:'tome' },
    Wizard:   { cloth:'#2f4aa0', trim:'#d4c060', hat:'wizard', prop:'staff' }
  };
  var DRAGON = { red:'#b8302a', blue:'#2f6ec0', green:'#3f8a4a', black:'#2a2a2e', white:'#e4ecf2', gold:'#d9a92a', silver:'#b9c2cc', bronze:'#a8702a', brass:'#c99a3a', copper:'#b86a3a' };

  // Shared paint: ctV is a soft light-from-top-left shading laid over a shape to give it volume.
  var DEFS = '<defs><filter id="ctTokSh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="#000" flood-opacity=".5"/></filter>'
    + '<radialGradient id="ctV" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>'
    + '<radialGradient id="ctGlow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
  function E(cx, cy, rx, ry, fill, st, sw){ return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width="' + (sw || 1) + '"' : '') + '/>'; }
  function Ev(cx, cy, rx, ry){ return E(cx, cy, rx, ry, 'url(#ctV)'); }
  function P(d, fill, st, sw, extra){ return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (st ? ' stroke="' + st + '" stroke-width="' + (sw || 1) + '"' : '') + (extra || '') + '/>'; }
  var RC = ' stroke-linecap="round" stroke-linejoin="round"';
  function f1(n){ return Math.round(n * 10) / 10; }

  // ---------- a person, seen from above (front of the figure at the top) ----------
  function person(o){
    var sc = o.scale || 1, w = o.wide || 1, S = '';
    var cl = o.cloth, cd = shade(cl, -.38), cL = shade(cl, .16), tr = o.trim || cd, sk = o.skin, sd = shade(sk, -.32);
    S += '<g transform="translate(50 52) scale(' + sc + ') translate(-50 -52)">';
    // things on the back (the back is at the bottom)
    if (o.wings){ var wd = shade(o.wings, -.25);
      [-1, 1].forEach(function(s){ for (var i = 0; i < 5; i++){ var a = (-30 + i * 17) * Math.PI / 180, L = 30 - i * 3, x = 50 + s * (12 + Math.cos(a) * L), y = 58 + Math.sin(a) * L;
        S += P('M' + (50 + s * 8) + ' 60Q' + f1(50 + s * (14 + Math.cos(a) * L * .5)) + ' ' + f1(y - 6) + ' ' + f1(x) + ' ' + f1(y) + 'Q' + f1(50 + s * (12 + Math.cos(a) * L * .45)) + ' ' + f1(y + 4) + ' ' + (50 + s * 8) + ' 62z', o.wings, wd, .7, ' opacity=".8"'); } }); }
    if (o.quiver) S += '<g transform="rotate(24 60 72)"><rect x="55" y="60" width="10" height="24" rx="3" fill="#5a3a20" stroke="#2e1d10" stroke-width="1"/><path d="M55 66h10M55 78h10" stroke="#a8803a" stroke-width="1.2"/>'
      + [56.5, 59, 61.5, 64].map(function(x, i){ return P('M' + x + ' 61l-1.3 -6h2.6z', i % 2 ? '#d8d0b8' : '#9a3a2a', '#3a2a1a', .4); }).join('') + '</g>';
    if (o.cloak){ var kd = shade(o.cloak, -.35);
      S += P('M' + f1(50 - 33 * w) + ' 52q-3 30 10 36q12 6 24 4q12 2 24 -4q13 -6 10 -36z', o.cloak, kd, 1);
      S += P('M' + f1(50 - 22 * w) + ' 66q2 12 6 22M' + f1(50 - 8 * w) + ' 70q0 10 1 22M' + f1(50 + 8 * w) + ' 70q0 10 -1 22M' + f1(50 + 22 * w) + ' 66q-2 12 -6 22', '', kd, 1.4, RC + ' opacity=".7"');
      S += Ev(50, 72, 34 * w, 22); }
    if (o.fur){ S += E(50, 60, 35 * w, 23, '#7a6244', '#4a3a26', 1);
      for (var i = 0; i < 26; i++){ var a = Math.PI * 2 * i / 26, x = 50 + Math.cos(a) * 33 * w, y = 60 + Math.sin(a) * 21;
        S += P('M' + f1(50 + Math.cos(a) * 28 * w) + ' ' + f1(60 + Math.sin(a) * 17) + 'L' + f1(x + Math.cos(a) * 4) + ' ' + f1(y + Math.sin(a) * 4), '', i % 2 ? '#b89a72' : '#5a4630', 2, RC); }
      S += Ev(50, 60, 35 * w, 23); }
    // shoulders and back
    S += E(50, 58, 30 * w, 18, cl, cd, 1.2);
    S += P('M' + f1(50 - 26 * w) + ' 62q26 14 ' + f1(52 * w) + ' 0', '', tr, 2.2, ' opacity=".85"');               // hem of the tunic at the back
    S += P('M50 66v10M' + f1(50 - 14 * w) + ' 60q4 6 3 12M' + f1(50 + 14 * w) + ' 60q-4 6 -3 12', '', cd, 1, RC + ' opacity=".6"');   // cloth folds
    if (o.plasma) S += E(50, 60, 18 * w, 10, o.plasma, shade(o.plasma, -.3), .8) + E(46, 57, 6, 3, '#fff', '', 0).replace('/>', ' opacity=".35"/>');
    if (!o.armor && !o.fur && !o.plasma) S += P('M' + f1(50 - 20 * w) + ' 49L' + f1(50 + 18 * w) + ' 71', '', '#3e2a1a', 3.2, RC) + '<rect x="' + f1(50 + 4 * w - 2.5) + '" y="58" width="5" height="4" fill="none" stroke="#c9a85a" stroke-width="1" transform="rotate(32 ' + f1(50 + 4 * w) + ' 60)"/>';
    if (o.sym === 'sun') S += '<circle cx="50" cy="68" r="4.5" fill="none" stroke="' + tr + '" stroke-width="1.6"/>' + P('M50 61v-2M50 75v2M43 68h-2M57 68h2', '', tr, 1.4, RC);
    if (o.sym === 'cross') S += P('M50 61v14M44.5 66h11', '', tr, 2.4);
    S += Ev(50, 58, 30 * w, 18);
    if (o.armor){ var mt = o.armor === 1 ? '#8e959e' : o.armor, md = shade(mt, -.45);
      [-1, 1].forEach(function(s){ var x = 50 + s * 23 * w;
        S += E(x, 54, 10, 12, mt, md, 1.2) + P('M' + (x - 8) + ' 50q8 -5 16 0M' + (x - 8.5) + ' 56q8.5 -5 17 0M' + (x - 8) + ' 62q8 -4 16 0', '', md, 1, ' opacity=".8"')
          + '<circle cx="' + (x - s * 6) + '" cy="48" r=".9" fill="#d8dce2"/><circle cx="' + (x - s * 7) + '" cy="60" r=".9" fill="#d8dce2"/>' + Ev(x, 54, 10, 12); }); }
    // arms reaching forward to the hands
    var hl = f1(50 - 22 * w), hr = f1(50 + 22 * w), ay = 40;
    [[-1, hl], [1, hr]].forEach(function(a){ var sx = f1(50 + a[0] * 25 * w), d = 'M' + sx + ' 56Q' + f1(50 + a[0] * 27.5 * w) + ' 47 ' + a[1] + ' ' + (ay + 3);
      S += P(d, '', cd, 10.5, RC) + P(d, '', o.armor ? '#8e959e' : cl, 8, RC) + P(d, '', o.armor ? '#d0d5db' : cL, 2, RC + ' opacity=".6"'); });
    S += prop(o, hl, hr);
    if (o.prop2) S += prop({ prop: o.prop2 }, hr, hl);
    [hl, hr].forEach(function(x){ S += E(x, ay, 4.6, 4.2, o.gloves || sk, o.gloves ? shade(o.gloves, -.4) : sd, .9) + P('M' + (x - 3) + ' ' + (ay - 2) + 'q3 -2 6 0', '', o.gloves ? shade(o.gloves, -.4) : sd, .7); });
    if (o.prop === 'fists') S += P('M' + (hl - 4) + ' ' + (ay + 1) + 'h8M' + (hr - 4) + ' ' + (ay + 1) + 'h8', '', '#e8e0c8', 1.6);
    if (o.shield){ var sh = o.shield, shd = shade(sh, -.45), x = hl - 3;
      S += E(x, 45, 12.5, 12.5, sh, '#5a5048', 1) + '<circle cx="' + x + '" cy="45" r="11.3" fill="none" stroke="#b8a070" stroke-width="2.2"/>'
        + (o.sym === 'cross' ? P('M' + x + ' 36v18M' + (x - 8) + ' 45h16', '', '#e8e2d0', 2.4) : P('M' + (x - 10) + ' 41h20M' + (x - 11) + ' 49h22', '', shd, .8, ' opacity=".7"'))
        + E(x, 45, 3.2, 3.2, '#c9b27a', '#6a5a3a', .8) + Ev(x, 45, 12.5, 12.5); }
    // head
    S += E(50, 52, 9 * w, 5, 'rgba(0,0,0,.25)');      // the head's shade on the shoulders
    if (o.halo) S += '<circle cx="50" cy="46" r="19" fill="none" stroke="#fff3b0" stroke-width="1.4" opacity=".9"/><circle cx="50" cy="46" r="21" fill="none" stroke="#f6e27a" stroke-width="3" opacity=".25"/>';
    if (o.ears === 'elf') S += P('M38 48l-11 -9q4 0 12 3zM62 48l11 -9q-4 0 -12 3z', sk, sd, .8);
    if (o.ears === 'small') S += E(37.5, 47, 2.6, 3.6, sk, sd, .7) + E(62.5, 47, 2.6, 3.6, sk, sd, .7);
    if (o.bigEars) S += P('M39 45q-12 -6 -13 -17q9 2 15 10zM61 45q12 -6 13 -17q-9 2 -15 10z', o.bigEars, shade(o.bigEars, -.35), .9) + P('M37 42q-5 -4 -7 -10M63 42q5 -4 7 -10', '', shade(o.bigEars, -.35), .8);
    if (o.snout) S += E(50, 32, 7.5, 10, sk, o.scales || sd, 1.2) + E(47.5, 25, 1, 1.4, '#1a1a1a') + E(52.5, 25, 1, 1.4, '#1a1a1a') + Ev(50, 32, 7.5, 10);
    if (o.muzzle) S += E(50, 32, 5.5, 9, o.muzzle, shade(o.muzzle, -.3), .8) + E(50, 24, 2.4, 2, '#1e1e1e') + Ev(50, 32, 5.5, 9);
    if (o.beard){ var bd = shade(o.beard, -.35); S += P('M39 42q0 -10 11 -13q11 3 11 13q-5 -4 -11 -4q-6 0 -11 4z', o.beard, bd, .8) + P('M44 33l-1 -2M48 31v-2M52 31v-2M56 33l1 -2', '', bd, .9, RC); }
    if (o.nose) S += P('M47 37L50 27L53 37z', sk, sd, .8);
    S += E(50, 47, 12, 12.5, sk, sd, 1);
    if (o.plasmaHead) S += E(50, 49, 6.5, 6, o.plasmaHead, '', 0).replace('/>', ' opacity=".75"/>');
    if (o.tusks) S += P('M45.5 36l-1.5 -5M54.5 36l1.5 -5', '', '#efe6cc', 2.4, RC);
    if (o.marks) S += P('M41 44l6 3M53 40l4 6M45 53l6 -2M55 52l3 -3', '', shade(sk, -.45), 1.4, RC);
    if (o.scales && !o.hair) S += P('M43 50l3.5 -3 3.5 3 3.5 -3 3.5 3M43 55l3.5 -3 3.5 3 3.5 -3 3.5 3', '', o.scales, 1.1);
    S += Ev(50, 47, 12, 12.5);
    // hair, hood or hat (the face is at the top edge, so mostly the crown and back of the head show)
    if (o.hood){ var hd = shade(o.hood, -.4), hL = shade(o.hood, .15);
      S += P('M36.5 50q-1 -16 13.5 -16q14.5 0 13.5 16q-1 11 -13.5 14q-12.5 -3 -13.5 -14z', o.hood, hd, 1);
      S += P('M40 38q10 -6 20 0', '', sd, 3.2, RC) + P('M41 38.5q9 -4.5 18 0', '', sk, 1.6, RC);     // the face, deep in the hood
      S += P('M42 44q8 4 16 0M41 52q9 6 18 0M50 56v7', '', hd, 1, RC + ' opacity=".7"') + P('M40 46q2 -7 7 -9', '', hL, 1.2, RC + ' opacity=".7"');
      S += Ev(50, 49, 13.5, 15); }
    else if (!o.bald && o.hair){ var h = o.hair, hd2 = shade(h, -.4), hl2 = shade(h, .3);
      S += P('M38 47q0 -11 12 -12q12 1 12 12q0 9 -5 13q-7 3 -14 0q-5 -4 -5 -13z', h, hd2, .9);
      if (o.hairLong) S += P('M39.5 56q2 14 10.5 16q8.5 -2 10.5 -16', h, hd2, .9);
      S += P('M50 50Q55.3 52.9 61.5 48.0M50 50Q53.5 54.9 60.4 53.5M50 50Q51.0 55.9 57.2 57.9M50 50Q48.4 55.8 52.6 60.3M50 50Q46.0 54.5 47.4 60.3M50 50Q44.5 52.3 42.8 57.9M50 50Q44.0 49.7 39.6 53.5M50 50Q44.7 47.1 38.5 48.0M50 50Q46.5 45.1 39.6 43.0M50 50Q49.0 44.1 42.8 39.0M50 50Q51.6 44.2 47.4 36.8M50 50Q54.0 45.5 52.6 36.8M50 50Q55.5 47.7 57.2 39.0M50 50Q56.0 50.3 60.4 43.0', '', hd2, .55, RC + ' opacity=".5"') + '<circle cx="50" cy="50" r="1.2" fill="' + hd2 + '"/>';
      S += P('M42 42q4 -4 9 -5M41 47q2 -5 5 -7', '', hl2, 1.1, RC + ' opacity=".6"'); }
    else if (o.bald) S += E(46, 43, 4, 2.6, '#fff', '', 0).replace('/>', ' opacity=".22"/>') + (o.hair ? P('M39 52q11 9 22 0', '', o.hair, 2, RC + ' opacity=".7"') : '');
    if (o.stars) S += '<circle cx="45" cy="47" r="1" fill="#fff"/><circle cx="54" cy="52" r=".8" fill="#cfe4ff"/><circle cx="51" cy="43" r=".7" fill="#fff"/><circle cx="57" cy="46" r=".9" fill="#fff"/><circle cx="44" cy="54" r=".6" fill="#cfe4ff"/>';
    if (o.glasses) S += P('M39.5 39h21', '', '#1a1a1a', 3, RC) + P('M41 38.4h6M53 38.4h6', '', '#6ab8e8', .9, RC);
    if (o.crown === 'pineapple'){ S += E(50, 48, 11, 11, '#d9a63a', '#8a6420', 1) + P('M42 43l8 8 8 -8M42 52l8 -8 8 8M40 47.5h20', '', '#9a7424', .8) + Ev(50, 48, 11, 11);
      for (var k = 0; k < 14; k++){ var a2 = 2 * Math.PI * k / 14 + .1, L2 = k % 2 ? 11 : 15.5, ww = .3;
        S += P('M' + f1(50 + Math.cos(a2 - ww) * 3.5) + ' ' + f1(48 + Math.sin(a2 - ww) * 3.5) + 'Q' + f1(50 + Math.cos(a2) * L2 * .6) + ' ' + f1(48 + Math.sin(a2) * L2 * .6 - 1) + ' ' + f1(50 + Math.cos(a2) * L2) + ' ' + f1(48 + Math.sin(a2) * L2) + 'Q' + f1(50 + Math.cos(a2) * L2 * .55) + ' ' + f1(48 + Math.sin(a2) * L2 * .55 + 1) + ' ' + f1(50 + Math.cos(a2 + ww) * 3.5) + ' ' + f1(48 + Math.sin(a2 + ww) * 3.5) + 'z', k % 2 ? '#5f9a3e' : '#3e7a2c', '#26501a', .6); }
      S += E(50, 48, 3.5, 3.5, '#4e8a34', '#26501a', .6); }
    if (o.crown === 'gold') S += P('M38.5 49l1.5 -9 5 4 5 -7 5 7 5 -4 1.5 9z', '#d9b03a', '#7a5a14', 1) + '<circle cx="50" cy="40" r="1.4" fill="#c0303a"/>';
    if (o.horns) S += P('M42.5 40q-9 -4 -8 -14q3 6 10 10zM57.5 40q9 -4 8 -14q-3 6 -10 10z', o.horns, shade(o.horns, -.4), .8) + P('M40 36l-2 -1M39 32l-2 -.5M60 36l2 -1M61 32l2 -.5', '', shade(o.horns, .3), .8);
    if (o.hat === 'wizard'){ var wb = shade(cl, -.15);
      S += E(50, 48, 21, 20, wb, cd, 1) + Ev(50, 48, 21, 20) + E(50, 48, 12, 11.5, cl, cd, .8) + P('M50 48m-8 0a8 7.5 0 1 1 8 7.5a5 5 0 1 1 -3 -8', '', cd, 1, ' opacity=".7"') + E(50, 48, 12, 11.5, 'url(#ctV)') + '<circle cx="51" cy="47" r="1.8" fill="' + tr + '"/>' + P('M37 40l1 2M62 55l1 2M60 38l1.5 1', '', tr, 1, RC); }
    if (o.hat === 'feather') S += E(50, 48, 16.5, 15.5, '#3a2a40', '#1e1424', 1) + Ev(50, 48, 16.5, 15.5) + P('M54 47q14 -5 22 -17q-2 13 -21 19z', '#e8b84a', '#8a6a24', .7) + P('M55 48q10 -7 20 -17', '', '#8a6a24', .6);
    if (o.hat === 'antlers') S += P('M45 41l-6 -9l-1 -6M41.5 36l-6 -1M43 33l-4 -4M55 41l6 -9l1 -6M58.5 36l6 -1M57 33l4 -4', '', '#7a5a3a', 2.4, RC) + '<circle cx="43" cy="56" r="2.4" fill="#6a9a3a"/><circle cx="57" cy="56" r="2.4" fill="#6a9a3a"/>';
    if (o.gnomeHat) S += E(50, 48, 14, 13.5, '#9a2a24', '#5a1410', 1) + P('M50 48m-6 0a6 6 0 1 1 6 6', '', '#5a1410', 1) + Ev(50, 48, 14, 13.5) + '<circle cx="52" cy="47" r="2" fill="#efe6d4"/>';
    S += '</g>';
    return S;
  }
  // things held in the hands; hr is the main hand, hl the other one
  function blade(x, y1, y2, wd, c){ c = c || '#c9d0d8';
    return P('M' + (x - wd) + ' ' + y1 + 'L' + (x - wd) + ' ' + (y2 + wd * 2) + 'L' + x + ' ' + y2 + 'z', shade(c, .3), shade(c, -.5), .5) + P('M' + (x + wd) + ' ' + y1 + 'L' + (x + wd) + ' ' + (y2 + wd * 2) + 'L' + x + ' ' + y2 + 'z', shade(c, -.25), shade(c, -.5), .5); }
  function wood(d, wdt){ return P(d, '', '#3a2614', wdt + 1.4, RC) + P(d, '', '#7a5634', wdt, RC) + P(d, '', '#a8805a', wdt * .3, RC + ' opacity=".7"'); }
  function prop(o, hl, hr){
    var y = 42;
    switch (o.prop){
      case 'sword': return blade(hr, y - 4, 7, 2.4) + P('M' + hr + ' ' + (y - 4) + 'V11', '', '#6a7078', .6) + '<rect x="' + (hr - 7) + '" y="' + (y - 5.5) + '" width="14" height="3" rx="1.2" fill="#b8902a" stroke="#5a4210" stroke-width=".6"/>' + P('M' + hr + ' ' + (y - 2) + 'v8', '', '#3a2416', 3) + '<circle cx="' + hr + '" cy="' + (y + 7) + '" r="2" fill="#b8902a" stroke="#5a4210" stroke-width=".5"/>';
      case 'saber': return P('M' + (hr - 1.6) + ' ' + (y - 3) + 'Q' + (hr + 7) + ' 22 ' + (hr - 1) + ' 8Q' + (hr + 10) + ' 22 ' + (hr + 2) + ' ' + (y - 3) + 'z', '#d8dee6', '#5a6068', .6) + P('M' + (hr + 1) + ' ' + (y - 4) + 'Q' + (hr + 6) + ' 24 ' + (hr) + ' 11', '', '#8a9098', .5) + P('M' + (hr - 5) + ' ' + (y - 2) + 'q5 5 10 0', '', '#b8902a', 1.6, RC) + P('M' + hr + ' ' + (y - 2) + 'v7', '', '#3a2416', 3);
      case 'axe': return wood('M' + hr + ' ' + (y + 8) + 'V12', 3.2) + P('M' + (hr + 1) + ' 14q15 0 15 13q-7 -5 -15 -2z', '#a8b0b8', '#4a5058', .8) + P('M' + (hr + 15) + ' 15q1 7 0 12', '', '#eef2f6', 1.2, RC) + P('M' + (hr - 1) + ' 16q-6 3 -7 9q4 -3 7 -3z', '#8a9098', '#4a5058', .6);
      case 'mace': var m = ''; for (var i = 0; i < 6; i++){ var a = i * Math.PI / 3; m += P('M' + hr + ' 19L' + f1(hr + Math.cos(a) * 9) + ' ' + f1(19 + Math.sin(a) * 9), '', '#5a6068', 3.4, RC); }
        return wood('M' + hr + ' ' + (y + 6) + 'V24', 3) + m + E(hr, 19, 5.5, 5.5, '#9aa0a8', '#4a5058', .8) + Ev(hr, 19, 5.5, 5.5);
      case 'staff': return wood('M' + hr + ' 62V14', 3.4) + E(hr, 11, 9, 9, 'url(#ctGlow)') + P('M' + hr + ' 4l4 4v6l-4 3l-4 -3v-6z', '#8fd0ff', '#2a6a9a', .7) + P('M' + hr + ' 4v13M' + (hr - 4) + ' 8l4 3l4 -3', '', '#d8f0ff', .6) + P('M' + (hr - 3) + ' 16q3 2 6 0', '', '#3a2614', 1.6);
      case 'staffleaf': return wood('M' + hr + ' 62Q' + (hr - 2) + ' 40 ' + hr + ' 30T' + hr + ' 14', 3.4) + P('M' + hr + ' 14q-9 -5 -6 -12q7 2 6 12zM' + hr + ' 14q8 -6 9 -1q-4 4 -9 1zM' + hr + ' 22q-7 1 -9 -4q6 -1 9 4z', '#5a9a3a', '#2e5a1e', .6) + P('M' + hr + ' 14l-4 -8', '', '#2e5a1e', .5);
      case 'qstaff': return P('M' + (hl - 4) + ' 54L' + (hr + 5) + ' 8', '', '#3a3e44', 5, RC) + P('M' + (hl - 4) + ' 54L' + (hr + 5) + ' 8', '', '#8a9098', 3.4, RC) + P('M' + (hl - 3) + ' 52L' + (hr + 4) + ' 9', '', '#d8dce2', .9, RC) + P('M' + (hl - 4) + ' 54l1.6 -4M' + (hr + 5) + ' 8l-1.6 4', '', '#c9a23a', 3, RC);
      case 'bow': var bx = hl - 3; return P('M' + bx + ' 12q-10 6 -11 18q0 6 -1 12q1 6 1 12q1 12 11 18', '', '#3a2614', 4.4, RC) + P('M' + bx + ' 12q-10 6 -11 18q0 6 -1 12q1 6 1 12q1 12 11 18', '', '#8a6038', 3, RC) + P('M' + (bx - 12) + ' 38v8', '', '#d8d0b8', 3.2) + P('M' + bx + ' 12V72', '', '#e8e2d0', .6) + P('M' + (bx - 11) + ' 42H' + (bx + 18), '', '#6a4a2a', 1.2) + P('M' + (bx - 15) + ' 42l4 -2v4z', '#9aa0a8');
      case 'daggers': return blade(hl, y - 4, 26, 1.6) + blade(hr, y - 4, 26, 1.6) + P('M' + (hl - 4) + ' ' + (y - 4) + 'h8M' + (hr - 4) + ' ' + (y - 4) + 'h8', '', '#6a5a4a', 1.6, RC);
      case 'lute': return P('M50 28V8', '', '#3a2416', 4.2) + P('M50 28V9', '', '#6a4424', 3) + P('M48 14h4M48 18h4M48 22h4', '', '#c9b27a', .5) + '<rect x="47" y="4" width="6" height="6" rx="1.2" fill="#4a2e18"/>' + E(50, 40, 10, 12, '#b0783a', '#5a3a1a', 1) + Ev(50, 40, 10, 12) + '<circle cx="50" cy="38" r="3.4" fill="#2a1a0e" stroke="#d8c08a" stroke-width=".6"/>' + P('M49 50V9M51 50V9', '', '#eee', .3);
      case 'orb': return E(hr, 32, 13, 13, 'url(#ctGlow)') + E(hr, 32, 7, 7, '#d8b0ff', '#6a3a9a', .7) + P('M' + (hr - 4) + ' 30q4 -4 8 0q-2 5 -6 4', '', '#fff', .7, ' opacity=".7"') + Ev(hr, 32, 7, 7);
      case 'tome': return '<rect x="' + (hr - 8) + '" y="24" width="16" height="21" rx="1.6" fill="#4a2228" stroke="#1e0c10" stroke-width=".8"/><rect x="' + (hr + 6) + '" y="25" width="2" height="19" fill="#e8e0c8"/>' + P('M' + (hr - 8) + ' 28h16M' + (hr - 8) + ' 41h16', '', '#b8902a', 1) + '<circle cx="' + hr + '" cy="34.5" r="3.2" fill="none" stroke="#9a6ad0" stroke-width="1.1"/><circle cx="' + hr + '" cy="34.5" r="1" fill="#c9a0f0"/>';
      case 'club': return P('M' + hr + ' ' + (y + 6) + 'L' + hr + ' 14', '', '#3a2614', 9, RC) + P('M' + hr + ' ' + (y + 6) + 'L' + hr + ' 14', '', '#6b4a2a', 7, RC) + P('M' + (hr - 2) + ' 20l-2 -1M' + (hr + 2) + ' 28l2 -1M' + (hr - 1) + ' 34l-2 0', '', '#3a2614', 1.4, RC);
      case 'spear': return wood('M' + hr + ' 64V14', 2.6) + P('M' + hr + ' 2q-4.5 7 -3.5 13h7q1 -6 -3.5 -13z', '#c9d0d8', '#4a5058', .7) + P('M' + hr + ' 3v12', '', '#7a8088', .5) + P('M' + (hr - 2) + ' 16h4', '', '#7a5a3a', 2);
      case 'gun': return '<rect x="' + (hr - 2.2) + '" y="18" width="4.4" height="20" rx="1" fill="#4a4e56" stroke="#1e2024" stroke-width=".6"/>' + P('M' + (hr - 1) + ' 19v17', '', '#9aa0a8', .6) + '<rect x="' + (hr - 3.5) + '" y="36" width="7" height="9" rx="2" fill="#6a4424" stroke="#2e1d10" stroke-width=".6"/><circle cx="' + hr + '" cy="18.6" r="1.2" fill="#111"/>';
      case 'cannon': return '<rect x="' + (hr - 5.5) + '" y="12" width="11" height="32" rx="3" fill="#33363c" stroke="#111" stroke-width=".8"/>' + P('M' + (hr - 5.5) + ' 18h11M' + (hr - 5.5) + ' 30h11M' + (hr - 5.5) + ' 40h11', '', '#a8884a', 1.6) + P('M' + (hr - 3) + ' 14v28', '', '#7a8088', 1, RC) + E(hr, 12.5, 3.6, 2, '#000');
      case 'flintlock': return P('M' + hr + ' 50V6', '', '#2e1d10', 6, RC) + P('M' + hr + ' 50V26', '', '#7a5230', 4.6, RC) + '<rect x="' + (hr - 1.6) + '" y="5" width="3.2" height="30" rx="1" fill="#5a5e66" stroke="#1e2024" stroke-width=".5"/>' + P('M' + (hr - 1) + ' 6v28', '', '#b8bec6', .5) + '<rect x="' + (hr + 1.6) + '" y="30" width="3" height="5" fill="#8a8f96"/>' + E(hr, 4, 3.2, 3.2, '#5ac8ff', '', 0).replace('/>', ' opacity=".75"/>');
      case 'wand': return P('M' + hr + ' ' + (y + 2) + 'V22', '', '#2e1d10', 3) + P('M' + hr + ' ' + (y + 2) + 'V22', '', '#7a5634', 1.8) + E(hr, 20, 7, 7, 'url(#ctGlow)') + P('M' + hr + ' 15l1.2 3.8 4 .2 -3.2 2.4 1.2 3.8 -3.2 -2.2 -3.2 2.2 1.2 -3.8 -3.2 -2.4 4 -.2z', '#f6e27a', '#a8882a', .4);
      case 'fists': return '';
      default: return '';
    }
  }
  function spikes(cx, cy, rx, ry, c){
    var s = '';
    for (var i = 0; i < 14; i++){ var a = Math.PI * i / 7, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, x2 = cx + Math.cos(a) * (rx + 5), y2 = cy + Math.sin(a) * (ry + 5);
      s += '<path d="M' + (x - 3) + ' ' + y + 'L' + x2 + ' ' + y2 + 'L' + (x + 3) + ' ' + y + 'z" fill="' + c + '"/>'; }
    return s;
  }
  // ---------- beasts and monsters ----------
  function quad(c, c2, o){   // four legs, from above, facing up
    o = o || {};
    var L = o.len || 1, s = '';
    if (o.tail !== 0) s += '<path d="M50 78q' + (o.tailCurl || 10) + ' 12 0 20" stroke="' + c + '" stroke-width="' + (o.tailW || 6) + '" fill="none" stroke-linecap="round"/>';
    s += '<path d="M36 40l-8-6M64 40l8-6M36 70l-8 6M64 70l8 6" stroke="' + c2 + '" stroke-width="7" stroke-linecap="round"/>';
    s += '<ellipse cx="50" cy="56" rx="' + (o.w || 17) + '" ry="' + 24 * L + '" fill="' + c + '"/>';
    for (var fi = 0; fi < 9; fi++) s += '<path d="M' + (42 + fi * 2) + ' ' + (40 + (fi % 3) * 10) + 'q' + (fi % 2 ? 2 : -2) + ' 5 0 9" stroke="' + c2 + '" stroke-width=".8" fill="none" opacity=".6"/>';
    s += Ev(50, 56, o.w || 17, 24 * L);
    s += '<ellipse cx="50" cy="' + (30 - (L - 1) * 10) + '" rx="' + (o.hw || 11) + '" ry="' + (o.hl || 12) + '" fill="' + c + '" stroke="' + c2 + '" stroke-width="1.5"/>';
    if (o.ears) s += '<path d="M42 ' + (24 - (L - 1) * 10) + 'l-3-9 8 5zM58 ' + (24 - (L - 1) * 10) + 'l3-9 -8 5z" fill="' + c2 + '"/>';
    if (o.round) s += '<circle cx="41" cy="' + (22 - (L - 1) * 10) + '" r="4" fill="' + c2 + '"/><circle cx="59" cy="' + (22 - (L - 1) * 10) + '" r="4" fill="' + c2 + '"/>';
    s += '<ellipse cx="50" cy="' + (20 - (L - 1) * 10) + '" rx="4" ry="5" fill="' + (o.nose || '#2a2a2a') + '"/>';
    s += Ev(50, 30 - (L - 1) * 10, o.hw || 11, o.hl || 12);
    return s;
  }
  var M = {
    wolf: function(){ return quad('#8a8f96', '#5f646b', { ears:1, tailW:7 }); },
    bear: function(){ return quad('#6b4a2e', '#4a321e', { round:1, w:22, hw:13, tail:0 }); },
    rat:  function(){ return '<g transform="translate(50 50) scale(.75) translate(-50 -50)">' + quad('#8a7a6a', '#6a5a4a', { round:1, tailW:3, tailCurl:16, nose:'#e8a0a0' }) + '</g>'; },
    horse:function(){ return quad('#8a5a34', '#5a3a1e', { len:1.2, ears:1, tailW:8 }); },
    cat:  function(){ return quad('#c9a24a', '#8a6a2a', { ears:1, tailW:6, tailCurl:14 }); },
    spider: function(){ var s = ''; for (var i = 0; i < 4; i++){ var y = 38 + i * 8; s += '<path d="M42 ' + y + 'q-16 ' + (i * 6 - 14) + ' -28 ' + (i * 8 - 8) + 'M58 ' + y + 'q16 ' + (i * 6 - 14) + ' 28 ' + (i * 8 - 8) + '" stroke="#2a2a30" stroke-width="4" fill="none" stroke-linecap="round"/>'; }
      return s + '<ellipse cx="50" cy="66" rx="16" ry="19" fill="#3a3a44"/><path d="M50 54v24M42 62h16" stroke="#b8302a" stroke-width="3"/><circle cx="50" cy="40" r="11" fill="#2a2a30"/><circle cx="46" cy="34" r="2" fill="#e84a3a"/><circle cx="54" cy="34" r="2" fill="#e84a3a"/>'; },
    bat: function(){ return '<path d="M50 50q-20 -20 -44 -6q14 2 16 12q8 -4 12 2q6 -6 16 -8zM50 50q20 -20 44 -6q-14 2 -16 12q-8 -4 -12 2q-6 -6 -16 -8z" fill="#3a2f3a"/><ellipse cx="50" cy="52" rx="8" ry="12" fill="#5a4a5a"/><path d="M45 40l-2-7 5 4zM55 40l2-7-5 4z" fill="#5a4a5a"/>'; },
    ooze: function(){ return '<path d="M50 14c18 0 30 12 32 26 6 8 6 20-2 28-4 14-22 20-34 16-14 2-28-6-30-18-8-10-4-24 6-30 4-14 16-22 28-22z" fill="#6fc04a" opacity=".85"/><circle cx="40" cy="40" r="6" fill="#bff09a" opacity=".8"/><circle cx="60" cy="58" r="4" fill="#3f8a2a"/><circle cx="44" cy="64" r="3" fill="#3f8a2a"/>'; },
    ghost: function(){ return '<path d="M50 14c18 0 28 14 28 30v38l-7-6-7 6-7-6-7 6-7-6-7 6-7-6-7 6V44c0-16 10-30 28-30z" fill="#e4ecf4" opacity=".8"/><ellipse cx="42" cy="38" rx="4" ry="6" fill="#2a3a5a"/><ellipse cx="58" cy="38" rx="4" ry="6" fill="#2a3a5a"/>'; },
    snake: function(){ return '<path d="M50 84q-26 -6 -18 -24t26 -12q16 -10 0 -24" stroke="#5a8a3a" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cx="56" cy="22" rx="8" ry="10" fill="#4a7a2e"/><circle cx="53" cy="18" r="1.6" fill="#f2e04a"/><circle cx="59" cy="18" r="1.6" fill="#f2e04a"/>'; },
    eye: function(){ return '<circle cx="50" cy="50" r="30" fill="#8a4a7a"/><circle cx="50" cy="48" r="16" fill="#f2ead6"/><circle cx="50" cy="48" r="8" fill="#2a8a4a"/><circle cx="50" cy="48" r="4" fill="#111"/><path d="M28 30l-8-10M72 30l8-10M50 20V8M36 22l-4-12M64 22l4-12" stroke="#8a4a7a" stroke-width="4" stroke-linecap="round"/>'; },
    elemental: function(){ return '<circle cx="50" cy="50" r="32" fill="#e8742a" opacity=".5"/><circle cx="50" cy="50" r="22" fill="#f2a03a"/><path d="M50 22q10 16 0 28q-10 -12 0 -28z" fill="#f6e27a"/><circle cx="44" cy="52" r="3"/><circle cx="56" cy="52" r="3"/>'; },
    dragon: function(col){ var c = DRAGON[col] || DRAGON.red, d = shade(c, -.35);
      return '<path d="M50 50L8 34q10 18 6 34l36-10zM50 50l42-16q-10 18-6 34L50 58z" fill="' + d + '" opacity=".95"/><path d="M50 74q20 12 4 24" stroke="' + c + '" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="56" rx="14" ry="22" fill="' + c + '"/><path d="M50 38v34" stroke="' + d + '" stroke-width="3" stroke-dasharray="3 4"/><ellipse cx="50" cy="26" rx="9" ry="13" fill="' + c + '" stroke="' + d + '" stroke-width="2"/><path d="M44 20l-6-8M56 20l6-8" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="22" r="1.8" fill="#f6e27a"/><circle cx="54" cy="22" r="1.8" fill="#f6e27a"/>'; },
    mimic: function(){ return '<path d="M24 78l-8 8M76 78l8 8M24 34l-8-6M76 34l8-6" stroke="#6a3a2a" stroke-width="5" stroke-linecap="round"/>'
      + '<path d="M22 30h56l-3 -9h-50z" fill="#2a0a0a"/>'
      + '<path d="M26 30l3 -7 3 7 3 -7 3 7 3 -7 3 7 3 -7 3 7 3 -7 3 7 3 -7 3 7 3 -7 3 7 3 -7 3 7z" fill="#f4eedc" stroke="#c9bfa4" stroke-width=".6"/>'
      + '<path d="M48 24q-4 -12 4 -18q8 4 2 18z" fill="#e0607a" stroke="#a83a52" stroke-width="1.5"/><path d="M51 22l1 -11" stroke="#a83a52" stroke-width="1.2"/>'
      + '<rect x="20" y="28" width="60" height="54" rx="5" fill="#9a6432" stroke="#4a2a12" stroke-width="3"/>'
      + '<path d="M20 41h60M20 55h60M20 69h60" stroke="#6e4220" stroke-width="1.5"/><path d="M30 33q4 1 8 0M58 47q5 1 10 0M28 62q6 1 12 0M54 75q4 1 8 0" stroke="#b8804a" stroke-width="1.2" fill="none"/>'
      + '<path d="M31 28v54M69 28v54" stroke="#5a5f66" stroke-width="6"/><path d="M31 28v54M69 28v54" stroke="#9aa0a8" stroke-width="2" stroke-dasharray="1 9"/>'
      + '<rect x="20" y="28" width="60" height="5" fill="#5a5f66"/><circle cx="50" cy="31" r="4" fill="#d9b03a" stroke="#8a6a1a"/>'
      + '<path d="M32 45q0 -6 7 -6h6q3 0 4 3h2q1 -3 4 -3h6q7 0 7 6q-1 9 -8 9h-4q-6 0 -7 -6h-2q-1 6 -7 6h-4q-7 0 -8 -9z" fill="#141418" stroke="#000" stroke-width="1"/>'
      + '<path d="M36 44l5 -3M60 44l5 -3" stroke="#7ad0ff" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M32 44l-11 -2M68 44l11 -2" stroke="#141418" stroke-width="2.5"/>'; },
    coin: function(){ return '<path d="M28 46l-14 -10M72 46l14 -10M30 70l-12 12M70 70l12 12" stroke="#a8802a" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 3"/>'
      + '<circle cx="32" cy="40" r="11" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="32" cy="40" r="7.5" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M25.4 36.7a7.7 7.7 0 0 1 6.6 -4.4" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="68" cy="40" r="11" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="68" cy="40" r="7.5" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M61.4 36.7a7.7 7.7 0 0 1 6.6 -4.4" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="30" cy="64" r="12" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="30" cy="64" r="8.2" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M22.8 60.4a8.4 8.4 0 0 1 7.2 -4.8" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="70" cy="64" r="12" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="70" cy="64" r="8.2" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M62.8 60.4a8.4 8.4 0 0 1 7.2 -4.8" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="50" cy="74" r="12" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="50" cy="74" r="8.2" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M42.8 70.4a8.4 8.4 0 0 1 7.2 -4.8" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="40" cy="30" r="10" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="40" cy="30" r="6.8" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M34.0 27.0a7.0 7.0 0 0 1 6.0 -4.0" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="60" cy="30" r="10" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="60" cy="30" r="6.8" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M54.0 27.0a7.0 7.0 0 0 1 6.0 -4.0" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<circle cx="50" cy="52" r="20" fill="#e8c04a" stroke="#9a7420" stroke-width="2"/><circle cx="50" cy="52" r="13.6" fill="none" stroke="#c99a2a" stroke-width="1.4"/><path d="M38.0 46.0a14.0 14.0 0 0 1 12.0 -8.0" stroke="#fff4c0" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<path d="M40 47q4 -3 7 0q-3 2 -7 0zM53 47q4 -3 7 0q-3 2 -7 0z" fill="#2a1a04"/><circle cx="44" cy="46.6" r=".9" fill="#fff6c0"/><circle cx="57" cy="46.6" r=".9" fill="#fff6c0"/><path d="M44 58h12" stroke="#6a4a0a" stroke-width="1.2" opacity=".7"/>' + E(50, 52, 20, 20, 'url(#ctV)')
      + '<circle cx="20" cy="26" r="4" fill="#e8c04a" stroke="#9a7420"/><circle cx="82" cy="78" r="3.5" fill="#e8c04a" stroke="#9a7420"/>'; },
    shrub: function(){ return '<circle cx="38" cy="44" r="16" fill="#4f8a3a"/><circle cx="62" cy="44" r="16" fill="#3f7a2e"/><circle cx="50" cy="60" r="18" fill="#5a9a44"/><circle cx="50" cy="40" r="12" fill="#6aaa4e"/><circle cx="44" cy="50" r="2.5" fill="#2a1a0a"/><circle cx="56" cy="50" r="2.5" fill="#2a1a0a"/><circle cx="36" cy="64" r="3" fill="#d94a5a"/><circle cx="64" cy="58" r="3" fill="#d94a5a"/>'; },
    owlbear: function(){ return quad('#7a5a3a', '#4a3420', { round:1, w:22, hw:14, tail:0, nose:'#e8b84a' }) + '<path d="M44 14l6 -8 6 8z" fill="#e8b84a"/><circle cx="44" cy="22" r="3" fill="#f6e27a"/><circle cx="56" cy="22" r="3" fill="#f6e27a"/>'; },
    mirrorowlbear: function(){ return '<g opacity=".95">' + quad('#7a6aa0', '#4a3a6a', { round:1, w:22, hw:14, tail:0, nose:'#c0e8ff' }) + '</g><path d="M44 14l6 -8 6 8z" fill="#c0e8ff"/><circle cx="44" cy="22" r="3" fill="#e0f4ff"/><circle cx="56" cy="22" r="3" fill="#e0f4ff"/><path d="M34 44l10 10M60 60l8 8" stroke="#e0f4ff" stroke-width="2" opacity=".7"/>'; },
    baboon: function(){ return quad('#9a7a4a', '#6a4a2a', { round:1, tailW:5, tailCurl:-14, nose:'#d9556a' }); },
    silhouette: function(){ return person({ skin:'#111', hair:null, cloth:'#1a1a1e', trim:'#000', prop:'fists' }) + '<circle cx="45" cy="44" r="1.5" fill="#fff"/><circle cx="55" cy="44" r="1.5" fill="#fff"/>'; },
    girlsilhouette: function(){ return '<g transform="translate(50 52) scale(.72) translate(-50 -52)">' + person({ skin:'#111', hair:'#000', hairLong:1, cloth:'#1a1a1e', trim:'#000', prop:'fists' }) + '</g>'; },
    armedsilhouette: function(){ return person({ skin:'#111', hair:null, cloth:'#1a1a1e', trim:'#000', prop:'sword', shield:'#222' }) + '<circle cx="45" cy="44" r="1.5" fill="#f33"/><circle cx="55" cy="44" r="1.5" fill="#f33"/>'; },
    jackal: function(){ return person({ skin:'#a8783a', hair:null, muzzle:'#8a5a2a', bigEars:'#7a4a1e', cloth:'#6a1a3a', trim:'#d4a73a', prop:'staff', cloak:'#3a0a1e' }); },
    yugoloth: function(){ return '<path d="M38 40l-16-10M62 40l16-10M38 56l-18 4M62 56l18 4" stroke="#5a2a4a" stroke-width="7" stroke-linecap="round"/><path d="M22 30l-4-8M78 30l4-8" stroke="#c9b27a" stroke-width="3"/>' + '<ellipse cx="50" cy="56" rx="18" ry="24" fill="#7a3a5a"/><path d="M38 48h24M36 58h28M38 68h24" stroke="#5a2a4a" stroke-width="3"/><ellipse cx="50" cy="30" rx="10" ry="11" fill="#7a3a5a"/><circle cx="46" cy="28" r="2" fill="#f6e27a"/><circle cx="54" cy="28" r="2" fill="#f6e27a"/>'; },
    igor: function(v){ return '<path d="M14 54q0 40 36 40q36 0 36 -40q-6 -12 -36 -14q-30 2 -36 14z" fill="#3a1a5a"/>'
      + '<path d="M22 60q10 22 28 24M78 60q-10 22 -28 24" stroke="#2a0e44" stroke-width="2" fill="none"/>'
      + '<ellipse cx="52" cy="70" rx="24" ry="17" fill="#55267f" stroke="#2a0e44" stroke-width="2"/><path d="M34 66q18 -10 36 0" stroke="#7a44a8" stroke-width="3" fill="none" opacity=".7"/>'
      + '<ellipse cx="50" cy="52" rx="28" ry="15" fill="#4a2070" stroke="#c9a0f0" stroke-width="2"/>'
      + '<path d="M20 50l-4 -14" stroke="#6a4a2a" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="50" r="5.5" fill="#d8b89a" stroke="rgba(0,0,0,.3)"/>'
      + (v === 'cards' ? '<g transform="rotate(-12 78 40)"><rect x="70" y="30" width="9" height="13" rx="1.5" fill="#f4eedc" stroke="#6a1a1a" transform="rotate(-24 74 42)"/><rect x="73" y="28" width="9" height="13" rx="1.5" fill="#f4eedc" stroke="#6a1a1a"/><rect x="76" y="30" width="9" height="13" rx="1.5" fill="#f4eedc" stroke="#6a1a1a" transform="rotate(24 80 42)"/><path d="M77 33v6M75 36h5" stroke="#8a1a1a" stroke-width="1.4"/></g>' : '')
      + '<circle cx="78" cy="46" r="5.5" fill="#d8b89a" stroke="rgba(0,0,0,.3)"/>'
      + '<path d="M44.5 34L50 3L55.5 34z" fill="#e2b896" stroke="#7a4a32" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 6L48 30" stroke="#f6dcc2" stroke-width="1.6" stroke-linecap="round"/>'
      + '<ellipse cx="50" cy="42" rx="17" ry="15" fill="#3a1a5a" stroke="#c9a0f0" stroke-width="2"/>'
      + '<path d="M36 36q14 -10 28 0q-2 -6 -14 -8q-12 2 -14 8z" fill="#1a0a2a"/>'
      + '<path d="M40 46q10 -6 20 0M42 52q8 -4 16 0" stroke="#2a0e44" stroke-width="1.6" fill="none"/>'; },
    foxguard: function(k){ return person({ skin:'#d97a2a', hair:null, muzzle:'#f2e6d0', bigEars:'#b85a1a', cloth:'#3a3a5a', trim:'#d4a73a', prop: k === 'ranged' ? 'gun' : k === 'caster' ? 'wand' : 'spear', shield: k === 'melee' || !k ? '#6a1a1a' : null }); },
    blob: function(){ return '<circle cx="50" cy="52" r="30" fill="#6a4a8a"/><path d="M28 40q-10-12-2-22M72 40q10-12 2-22" stroke="#6a4a8a" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="42" cy="44" r="5" fill="#f6e27a"/><circle cx="58" cy="44" r="5" fill="#f6e27a"/><path d="M40 60q10 8 20 0" stroke="#2a1a3a" stroke-width="3" fill="none"/>'; }
  };
  // humanoid foes, from the same figure with their own colours and kit
  var FOES = {
    goblin:   { skin:'#7aa04a', hair:null, ears:'elf', cloth:'#6b5a3a', trim:'#3a2a1a', prop:'daggers', scale:.82 },
    kobold:   { skin:'#b8642a', snout:1, scales:'#8a4a1e', cloth:'#5a4a3a', trim:'#3a2a1a', prop:'spear', scale:.78 },
    orc:      { skin:'#6f8a3e', hair:'#1a1a1a', tusks:1, cloth:'#5a4a3a', trim:'#3a2a1a', prop:'axe', wide:1.1 },
    bandit:   { skin:'#d9a27c', hair:'#3a2a1a', hood:'#8a2a2a', cloth:'#4a3a2e', trim:'#2a1e16', prop:'daggers' },
    guard:    { skin:'#e0b48c', hair:'#5a3a22', armor:1, cloth:'#6a2a2a', trim:'#5a5f69', prop:'spear', shield:'#6b2a2a' },
    knight:   { skin:'#e0b48c', hair:null, hood:'#8e959e', armor:1, cloth:'#2a3a6a', trim:'#d4a73a', prop:'sword', shield:'#2a4a8a' },
    cultist:  { skin:'#d9b08c', hair:null, hood:'#5a1414', cloth:'#7a1a1a', trim:'#2a0a0a', prop:'tome' },
    mage:     { skin:'#e0b48c', hair:'#d8d8d8', cloth:'#4a2a6a', trim:'#c0a0e0', hat:'wizard', prop:'staff' },
    skeleton: { skin:'#e6e0cc', hair:null, cloth:'#cfc8b0', trim:'#8a8470', prop:'sword', skull:1 },
    zombie:   { skin:'#8a9a6a', hair:'#3a3a2a', cloth:'#5a5a4a', trim:'#3a3a2a', prop:'fists', reach:1 },
    ogre:     { skin:'#a88a5a', hair:'#3a2a1a', cloth:'#6b4a2a', trim:'#3a2a1a', prop:'club', scale:1.08, wide:1.2 },
    troll:    { skin:'#5a7a5a', hair:'#2a3a2a', cloth:'#4a5a3a', trim:'#2a3a2a', prop:'fists', wide:1.15, ears:'elf' },
    giant:    { skin:'#c9a07a', hair:'#7a4a2a', beard:'#7a4a2a', cloth:'#7a6a4a', trim:'#4a3a2a', prop:'club', wide:1.2 },
    villager: { skin:'#e0b48c', hair:'#7a5a3a', cloth:'#8a7a5a', trim:'#5a4a3a', prop:'fists' }
  };
  function shade(hex, k){ var n = parseInt(hex.slice(1), 16), r = n >> 16, g2 = n >> 8 & 255, b = n & 255;
    function f(v){ return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); }
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g2) << 8) + f(b)).toString(16).slice(1); }

  // A spec object draws a custom look: {key:'pc:Elf:Ranger', skin, hair, cloth, trim, ...any person option} or {m:'mimic'}.
  function body(key){
    if (key && typeof key === 'object'){
      if (key.m && M[key.m]) return M[key.m](key.v);
      var b = String(key.key || 'pc:Human:Fighter').split(':'), o = Object.assign({}, SPECIES[b[1]] || SPECIES.Human, CLASSES[b[2]] || CLASSES.Fighter);
      for (var k in key) if (k !== 'key') o[k] = key[k];
      return person(o);
    }
    if (typeof key === 'string' && key.charAt(0) === '{'){ try { return body(JSON.parse(key)); } catch(e){} }
    var p = String(key || '').split(':');
    if (p[0] === 'pc'){
      var sp = SPECIES[p[1]] || SPECIES.Human, cl = CLASSES[p[2]] || CLASSES.Fighter;
      var o = Object.assign({}, sp, cl);
      if (p[1] === 'Gnome' && !cl.hat && !cl.hood) o.gnomeHat = 1;
      if (sp.hair === null && !cl.hood) o.hair = null;
      return person(o);
    }
    if (p[0] === 'm'){
      if (FOES[p[1]]){ var f = Object.assign({}, FOES[p[1]]); var s = person(f);
        if (f.skull) s += '<circle cx="45" cy="44" r="3" fill="#2a2a2a"/><circle cx="55" cy="44" r="3" fill="#2a2a2a"/><path d="M46 52h8" stroke="#2a2a2a" stroke-width="2"/>';
        if (f.reach) s = '<path d="M32 44V22M68 44V22" stroke="#8a9a6a" stroke-width="8" stroke-linecap="round"/>' + s;
        return s; }
      if (M[p[1]]) return M[p[1]](p[2]);
    }
    return M.blob();
  }
  function svg(key){ return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + DEFS + '<g filter="url(#ctTokSh)">' + body(key) + '</g></svg>'; }

  // ---------- choosing a token for a character or monster ----------
  var WORDS = [
    [/mimic/, 'mimic'], [/coingle|coin/, 'coin'], [/shrub|bush|treant|blight/, 'shrub'], [/mirror.*owlbear/, 'mirrorowlbear'], [/owlbear/, 'owlbear'], [/baboon|monkey|ape\b/, 'baboon'],
    [/little girl silhouette|child silhouette/, 'girlsilhouette'], [/armed silhouette/, 'armedsilhouette'], [/silhouette/, 'silhouette'], [/arcanaloth|jackal/, 'jackal'], [/dhergoloth|yugoloth|loth\b/, 'yugoloth'],
    [/\bigor\b.*card|card.*\bigor\b/, 'igor:cards'], [/\bigor\b/, 'igor'], [/fox.?hole guard \(ranged\)/, 'foxguard:ranged'], [/fox.?hole guard \(caster\)/, 'foxguard:caster'], [/fox.?hole guard/, 'foxguard:melee'],
    [/dragon|drake|wyrm|wyvern/, 'dragon'], [/wolf|dog|hound|jackal|coyote|worg/, 'wolf'], [/bear|owlbear/, 'bear'], [/\brat|rats|mouse|weasel/, 'rat'],
    [/horse|pony|mule|camel|elk|deer/, 'horse'], [/cat|lion|tiger|panther|leopard/, 'cat'], [/spider|scorpion|centipede|insect|beetle/, 'spider'],
    [/bat\b|bats|stirge|bird|hawk|eagle|owl|raven|vulture/, 'bat'], [/ooze|slime|jelly|pudding|cube/, 'ooze'], [/ghost|specter|spectre|wraith|shadow|banshee|spirit/, 'ghost'],
    [/snake|serpent|naga|crocodile|lizard/, 'snake'], [/elemental|fire|magma|flame|mephit/, 'elemental'], [/goblin|hobgoblin|bugbear/, 'goblin'], [/kobold/, 'kobold'],
    [/orc\b|orcs|half-orc/, 'orc'], [/bandit|thug|thief|assassin|spy|pirate/, 'bandit'], [/guard|soldier|veteran|gladiator|scout/, 'guard'], [/knight|paladin|captain|noble/, 'knight'],
    [/cult|acolyte|priest|fanatic/, 'cultist'], [/mage|wizard|warlock|sorcer|archmage|apprentice|lich/, 'mage'], [/skeleton|bone/, 'skeleton'], [/zombie|ghoul|ghast|mummy|undead/, 'zombie'],
    [/ogre|oni/, 'ogre'], [/troll/, 'troll'], [/giant|ettin|cyclops/, 'giant'], [/commoner|villager|peasant|merchant|townsfolk/, 'villager'], [/eye|spectator|gazer/, 'eye']
  ];
  function pick(o){
    o = o || {};
    if (o.species || o.cls){
      var sp = Object.keys(SPECIES).find(function(k){ return String(o.species || '').toLowerCase().indexOf(k.toLowerCase()) >= 0; }) || 'Human';
      var cl = Object.keys(CLASSES).find(function(k){ return String(o.cls || '').toLowerCase().indexOf(k.toLowerCase()) >= 0; }) || 'Fighter';
      return 'pc:' + sp + ':' + cl;
    }
    var t = (String(o.name || '') + ' ' + String(o.type || '')).toLowerCase();
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i][0].test(t)){
      if (WORDS[i][1] === 'dragon'){ var col = Object.keys(DRAGON).find(function(c){ return t.indexOf(c) >= 0; }) || 'red'; return 'm:dragon:' + col; }
      return 'm:' + WORDS[i][1];
    }
    if (/beast/.test(t)) return 'm:wolf';
    if (/humanoid/.test(t)) return 'm:bandit';
    return 'm:blob';
  }
  var gallery = [];
  Object.keys(CLASSES).forEach(function(c){ gallery.push(['pc:Human:' + c, 'Human ' + c.toLowerCase()]); });
  Object.keys(SPECIES).forEach(function(s){ if (s !== 'Human') gallery.push(['pc:' + s + ':Fighter', s]); });
  Object.keys(FOES).forEach(function(k){ gallery.push(['m:' + k, k.charAt(0).toUpperCase() + k.slice(1)]); });
  ['wolf','bear','rat','horse','cat','spider','bat','snake','ooze','ghost','elemental','eye','blob','mimic','coin','shrub','owlbear','mirrorowlbear','baboon','silhouette','armedsilhouette','girlsilhouette','jackal','yugoloth','igor','igor:cards','foxguard'].forEach(function(k){ gallery.push(['m:' + k, k.charAt(0).toUpperCase() + k.slice(1)]); });
  Object.keys(DRAGON).forEach(function(c){ gallery.push(['m:dragon:' + c, c.charAt(0).toUpperCase() + c.slice(1) + ' dragon']); });

  window.CTTokens = { defs: DEFS, svg: svg, body: body, pick: pick, gallery: gallery, species: Object.keys(SPECIES), classes: Object.keys(CLASSES) };
})();
