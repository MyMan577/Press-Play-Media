/* Beat Buddies: the rules. Types, stats, the move pool, which moves a clip can learn, the battle itself and the foe's choices.
   No page and no sound in here, so it also runs in Node (tools/test_beats.js plays thousands of fights with it). */
(function(root){
'use strict';

// ---------------- types: a speed and a mood. Each pair beats the next one round the loop. ----------------
var LOOP = ['ed', 'eb', 'cb', 'cd'];
var TYPE = {
  ed: { n:['Energetic', 'Dark'],   c:'#ff4456' }, eb: { n:['Energetic', 'Bright'], c:'#ffae1f' },
  cb: { n:['Calm', 'Bright'],      c:'#35c98f' }, cd: { n:['Calm', 'Dark'],        c:'#6f86ff' }
};
function eff(mv, foe){ var d = (LOOP.indexOf(foe) - LOOP.indexOf(mv) + 4) % 4; return d === 1 ? 1.5 : d === 3 ? 0.7 : 1; }
function typeOf(a, v){ return (a >= 0.5 ? 'e' : 'c') + (v >= 0.5 ? 'b' : 'd'); }

var STAT = { pow:'Power', grd:'Guard', sol:'Soul', spi:'Spirit', spd:'Speed', acc:'Accuracy' };
var COND = { burn:'Burned', haunt:'Haunted', sleep:'Asleep', skip:'Skipping' };
var STAGE = {
  mosh:  { n:'Mosh Pit',    d:'Energetic moves hit harder', on:'The crowd opens up a mosh pit!',   off:'The mosh pit settles down.' },
  candle:{ n:'Candlelight', d:'Calm moves hit harder',      on:'Everyone holds up a light.',       off:'The candles burn out.' },
  black: { n:'Blackout',    d:'Dark moves hit harder, but moves miss more', on:'The lights go out!', off:'The lights come back on.' },
  sun:   { n:'Golden Hour', d:'Bright moves hit harder and healing is stronger', on:'Golden light fills the stage!', off:'The golden light fades.' }
};

// ---------------- the move pool ----------------
// c: L loud (Power against Guard), S smooth (Soul against Spirit), X no damage. p power, a accuracy (0 never misses), u uses, r priority.
// t: when it lands while the clip plays: end (after it), peak (its loudest moment), words (once per word or beat), tick (all through), rise
//    (each hit bigger), start. A split move shares one move's damage between its hits, so many hits are not worth more than one.
// fx: st condition, up/dn stat of self/foe, sdn own stat down, fl flinch, dr drain, rc recoil, hl heal, sg stage, wl wall. ch: chance in %.
// x: a rule of its own (see use()). f: what the clip has to sound like: moods, shape, and from HEAR the instruments and the voice.
// What the words mean plays no part.
var M = {};
function m(id, n, c, p, a, u, t, fx, f, d, o){ var q = { id:id, n:n, c:c, p:p, a:a, u:u, t:t, fx:fx || [], f:f, d:d, r:0 }; for (var k in o || {}) q[k] = o[k]; M[id] = q; }

// loud
m('swarm','Swarm','L',70,95,15,'words',[],{hits:1.2,rep:1.6,eerie:.4,anger:.3},'One bite for every word.');
m('headbang','Headbang','L',90,90,10,'peak',[{rc:.25}],{anger:1.3,loud:1},'Hits hard, and hurts you a little too.');
m('dropit','The Drop','L',110,80,5,'peak',[],{rise:1.6,peak:1.2,loud:.5},'Silence, then everything at once.');
m('stomp','Stomp','L',65,100,20,'words',[{fl:30}],{might:1,loud:.8,hits:.6},'Heavy steps. May make the foe flinch.');
m('ignite','Ignite','L',75,100,15,'end',[{st:'burn',ch:30}],{anger:1.4,joy:.2},'May burn the foe.');
m('quickstep','Quick Step','L',45,100,25,'start',[],{fast:1.5,play:.6,peak:.3},'Always goes first.',{r:1});
m('sucker','Sucker Punch','L',75,100,5,'start',[],{tense:1,anger:.6,play:.5},'Goes first, but only works if the foe is attacking.',{r:1,x:'sucker'});
m('rampage','Rampage','L',95,95,10,'words',[],{anger:1.5,loud:.8,fast:.5},'Attacks for 2 turns in a row, then leaves you dazed.',{x:'rampage'});
m('meteor','Encore Crash','L',130,85,5,'end',[{sdn:'pow',n:1},{sdn:'grd',n:1}],{might:1.3,loud:1.2},'Enormous, but lowers your Power and Guard.');
m('shatter','Shatter','L',70,95,15,'peak',[{dn:'grd',n:1,ch:50}],{peak:1.2,anger:.7,loud:.4},'May lower the foe\u2019s Guard.');
m('gutpunch','Gut Punch','L',60,100,20,'peak',[],{sad:.8,anger:.8,tense:.4},'Lands critical hits far more often.',{cr:1});
m('crowdsurf','Crowd Surf','L',85,100,10,'end',[],{joy:1.1,might:.6,loud:.4},'Up in the air for a turn, then crashes down.',{x:'fly'});
m('grudge','Comeback','L',60,100,10,'end',[],{sad:.7,anger:.7,tense:.6},'Twice as strong if you were hit this turn. Goes last.',{r:-1,x:'revenge'});
m('rolling','Rolling Beat','L',35,95,20,'rise',[],{rise:.8,rep:1.2,fast:.6,hits:.4},'Grows stronger each turn you keep using it.',{x:'roll'});
m('laststand','Last Stand','L',80,100,5,'rise',[],{might:1,tense:.9,rise:.9},'The less HP you have, the harder it hits.',{x:'low'});
m('facemelt','Face Melter','L',100,90,5,'tick',[{rc:.33}],{loud:1.4,anger:1,peak:.3},'A solid wall of noise. Costs you some HP.');
m('tempo','Tempo Crush','L',0,100,10,'words',[],{fast:1.6,hits:.8,play:.3},'The faster you are than the foe, the harder it hits.',{x:'speed'});
m('tackle','Shoulder Barge','L',80,100,15,'peak',[],{loud:.5,joy:.4,might:.4},'Simple and dependable.');
m('chainsaw','Buzzsaw Riff','L',75,95,15,'tick',[{dn:'grd',n:1,ch:20}],{anger:1,loud:.7,eerie:.5},'Grinds away through the whole clip.');
m('uppercut','Hook','L',70,0,15,'peak',[],{play:.8,joy:.7,rep:.7},'The hook never misses.');
m('showstop','Show Stopper','L',0,25,3,'peak',[],{peak:1.6,rise:.8,might:.8},'Rarely lands. If it does, the song is over.',{x:'ko'});
m('payback','Feedback Loop','L',0,100,10,'end',[],{tense:1.1,anger:.6,eerie:.5},'Goes last. Gives a loud hit back, doubled.',{r:-4,x:'counterL'});
m('frenzy','Double Time','L',72,90,10,'words',[{up:'spd',n:1,ch:30}],{fast:1.2,hits:1.3,joy:.4},'A burst of hits. May raise your Speed.');
m('bully','Kick Them Down','L',65,100,15,'end',[],{anger:1,eerie:.6,play:.2},'Twice as strong if the foe has a condition.',{x:'hex'});

// smooth
m('serenade','Serenade','S',75,100,15,'end',[{dn:'pow',n:1,ch:30}],{tender:1.4,joy:.3},'Sweet enough to lower the foe\u2019s Power.');
m('teardrop','Teardrop','S',70,100,15,'words',[{dn:'spi',n:1,ch:30}],{sad:1.4,tender:.4},'May lower the foe\u2019s Spirit.');
m('heartdrain','Heartstrings','S',65,100,10,'tick',[{dr:.5}],{sad:.9,tender:1,eerie:.2},'Drains HP all through the clip and gives you half.');
m('vampire','Blood Moon','S',80,95,10,'tick',[{dr:.5}],{eerie:1.4,sad:.3,anger:.3},'Feeds on the foe while the clip plays.');
m('ghostnote','Ghost Note','S',70,100,15,'end',[{st:'haunt',ch:30}],{eerie:1.5,sad:.3},'May haunt the foe.');
m('hypno','Hypnotic Loop','S',60,100,15,'words',[{st:'daze',ch:30}],{dream:1.2,rep:1.2},'Round and round. May daze the foe.');
m('dreamwave','Dream Wave','S',90,100,10,'rise',[],{dream:1.5,rise:.5},'Swells up into a wave of sound.');
m('starfall','Starfall','S',60,0,20,'words',[],{dream:1,joy:.7,hits:.5},'Falling notes that never miss.');
m('sunburst','Sunburst','S',120,100,5,'end',[],{joy:1.3,might:.8,rise:.7},'Gathers light for a turn first. No wait in Golden Hour.',{x:'solar'});
m('anthem','Anthem','S',85,100,10,'rise',[{up:'sol',n:1,ch:20}],{might:1.4,joy:.6},'Everyone sings along. May raise your Soul.');
m('opus','Magnum Opus','S',140,90,5,'end',[],{might:1.4,loud:.6,dream:.5},'Overwhelming, but you need a turn to recover.',{x:'recharge'});
m('echo','Echo Chamber','S',55,100,10,'end',[],{dream:.9,eerie:.7,rep:.7},'Hits now, and echoes back next turn.',{x:'echo'});
m('prophecy','Slow Burn','S',120,100,5,'none',[],{tense:1,eerie:.8,calm:.4},'Nothing happens... until two turns later.',{x:'future'});
m('whisper','Whisper','S',50,100,15,'words',[{fl:30}],{tender:.7,eerie:.7,quiet:1.3},'So quiet the foe may flinch.');
m('icechord','Cold Chord','S',80,95,10,'peak',[{dn:'spd',n:1,ch:50}],{calm:.8,sad:.8,eerie:.4},'Chilling. May lower the foe\u2019s Speed.');
m('static','Static Shock','S',70,100,15,'peak',[{st:'skip',ch:30}],{tense:1.2,fast:.6,peak:.5},'May make the foe skip.');
m('acid','Acid Bass','S',70,100,10,'tick',[{dn:'spi',n:1,ch:50}],{eerie:.8,dream:.6,anger:.6},'Eats away at the foe\u2019s Spirit.');
m('storm','Perfect Storm','S',110,70,5,'words',[{st:'daze',ch:30}],{loud:1,might:.8,tense:.6},'Wild and hard to aim. May daze the foe.');
m('softlanding','Soft Touch','S',80,100,15,'end',[],{calm:.7,tender:.5,joy:.2},'Gentle, steady and dependable.');
m('nightmare','Nightmare Fuel','S',100,100,10,'tick',[{hl:.3}],{eerie:1.2,sad:.4,dream:.4},'Only works on a sleeping foe. Heals you too.',{x:'dream'});
m('mirrorball','Mirror Ball','S',0,100,10,'end',[],{play:.9,joy:.7,dream:.5},'Goes last. Gives a smooth hit back, doubled.',{r:-4,x:'counterS'});
m('bittersweet','Bittersweet','S',65,100,10,'end',[{hl:.2}],{sad:.6,joy:.5,tender:.6},'Hits, then heals you a little.');

// no damage
m('lullaby','Lullaby','X',0,70,10,'end',[{st:'sleep'}],{calm:1.5,tender:.9,quiet:.6},'Puts the foe to sleep.');
m('curse','Bad Omen','X',0,75,10,'end',[{st:'haunt'}],{eerie:1.7,tense:.4},'Haunts the foe. It hurts more every turn.');
m('scorch','Diss Track','X',0,90,15,'words',[{st:'burn'}],{anger:1.3,play:.6},'Burns the foe, which halves its Power.');
m('scratch','Record Scratch','X',0,90,15,'peak',[{st:'skip'}],{play:.9,tense:.8,peak:.6},'Makes the foe skip: slower, and sometimes no turn at all.');
m('dizzy','Mind Bender','X',0,95,10,'tick',[{st:'daze'}],{dream:1.5,play:.5},'Dazes the foe. It may hit itself.');
m('pump','Pump Up','X',0,0,15,'rise',[{up:'pow',n:2}],{might:1,joy:.8,rise:.8},'Sharply raises your Power.');
m('soulsearch','Soul Search','X',0,0,15,'end',[{up:'sol',n:2}],{calm:.7,dream:.8,sad:.5},'Sharply raises your Soul.');
m('armor','Thick Skin','X',0,0,15,'end',[{up:'grd',n:2}],{might:.9,calm:.5,tense:.3},'Sharply raises your Guard.');
m('groove','Find the Groove','X',0,0,10,'words',[{up:'pow',n:1},{up:'spd',n:1}],{play:.9,joy:.9,fast:.6},'Raises your Power and Speed.');
m('meditate','Deep Breath','X',0,0,10,'end',[{up:'sol',n:1},{up:'spi',n:1}],{calm:1.5,tender:.3},'Raises your Soul and Spirit.');
m('sprint','Speed Up','X',0,0,15,'rise',[{up:'spd',n:2}],{fast:1.5,joy:.4,rise:.3},'Sharply raises your Speed.');
m('allin','All In','X',0,0,5,'peak',[{up:'pow',n:2},{up:'sol',n:2},{sdn:'grd',n:1},{sdn:'spi',n:1}],{tense:.9,anger:.7,might:.8,rise:.4},'Power and Soul shoot up. Guard and Spirit drop.');
m('glare','Death Stare','X',0,100,15,'end',[{dn:'grd',n:2}],{anger:.8,eerie:.9,tense:.4},'Sharply lowers the foe\u2019s Guard.');
m('sadsong','Pity Party','X',0,100,15,'end',[{dn:'pow',n:1},{dn:'sol',n:1}],{sad:1.6},'Lowers the foe\u2019s Power and Soul.');
m('drag','Slow Jam','X',0,100,15,'end',[{dn:'spd',n:2}],{calm:1,tender:.6,play:.3},'Sharply lowers the foe\u2019s Speed.');
m('fog','Smoke Machine','X',0,100,15,'end',[{dn:'acc',n:1}],{dream:.8,eerie:.6,play:.4},'Lowers the foe\u2019s Accuracy.');
m('recover','Second Wind','X',0,0,8,'tick',[{hl:.4}],{joy:.8,tender:.7,calm:.6},'Heals a good part of your HP while the clip plays.');
m('rest','Fade Out','X',0,0,5,'end',[],{calm:1.2,sad:.5,quiet:1},'Falls asleep for 2 turns, fully healed.',{x:'rest'});
m('shield','Mute Button','X',0,0,8,'start',[],{calm:.7,tense:.7,quiet:.6},'Blocks everything this turn. Less likely to work twice in a row.',{r:4,x:'protect'});
m('cover','Cover Version','X',0,0,8,'end',[],{play:.9,dream:.5,joy:.3},'Pays a quarter of your HP for a stand-in that takes the hits.',{x:'sub'});
m('earworm','Earworm','X',0,90,10,'words',[],{rep:1.5,play:.7,joy:.4,eerie:.2},'Stuck in its head: drains the foe a little every turn.',{x:'leech'});
m('encore','Encore!','X',0,95,5,'end',[],{joy:.9,play:.9,rep:.5},'Makes the foe repeat its last move for 3 turns.',{x:'encore'});
m('silence','Cut the Mic','X',0,95,10,'peak',[],{tense:.9,anger:.4,quiet:.6,play:.3},'The foe can\u2019t use its last move for 4 turns.',{x:'mute'});
m('wallsound','Wall of Sound','X',0,0,10,'rise',[{wl:'L'}],{loud:1.1,might:1,rise:.3},'Halves loud damage for 5 turns.');
m('velvet','Velvet Curtain','X',0,0,10,'end',[{wl:'S'}],{tender:.9,dream:.7,calm:.7},'Halves smooth damage for 5 turns.');
m('moshpit','Mosh Pit','X',0,0,5,'peak',[{sg:'mosh'}],{anger:.8,loud:1,fast:.8},'Energetic moves hit harder for 5 turns.');
m('candles','Candlelight','X',0,0,5,'end',[{sg:'candle'}],{tender:1,calm:1,quiet:.5},'Calm moves hit harder for 5 turns.');
m('blackout','Blackout','X',0,0,5,'peak',[{sg:'black'}],{eerie:1.1,anger:.4,sad:.4},'Dark moves hit harder, and everyone misses more, for 5 turns.');
m('golden','Golden Hour','X',0,0,5,'end',[{sg:'sun'}],{joy:1.2,tender:.5},'Bright moves and healing are stronger for 5 turns.');
m('reset','Remix','X',0,0,10,'words',[],{play:1,dream:.5,hits:.4},'Wipes everyone\u2019s stat changes.',{x:'haze'});
m('steal','Sample','X',0,0,10,'words',[],{play:1.2,rep:.5},'Copies the foe\u2019s stat changes.',{x:'psych'});
m('bridge','Key Change','X',0,0,10,'rise',[],{rise:1.1,might:.6,play:.4},'Switches to this clip\u2019s type and raises Speed.',{x:'type'});
// gtr electric guitar, aco acoustic guitar, pno piano and keys, str strings, brs brass and winds, syn synths, drm drums, bas bass, bel bells
// and mallets, org organ and accordion; voc singing in front, ins hardly any
var HEAR = {
  swarm:{ voc:.5, drm:.4 }, headbang:{ gtr:1, drm:.6 }, dropit:{ syn:.8, bas:.9 }, stomp:{ drm:1.1, bas:.4 }, ignite:{ gtr:1, voc:.3 }, quickstep:{ drm:.8, aco:.3 }, sucker:{ brs:.7, drm:.5 }, rampage:{ gtr:.7, drm:.8, voc:.3 },
  meteor:{ gtr:.6, brs:.6, drm:.6 }, shatter:{ bel:.7, gtr:.5, drm:.4 }, gutpunch:{ bas:.9, drm:.4 }, crowdsurf:{ voc:.6, gtr:.5 }, grudge:{ gtr:.4, str:.5, voc:.4 }, rolling:{ drm:1.1, ins:.4 }, laststand:{ str:.6, brs:.6, voc:.4 }, facemelt:{ gtr:1.4, ins:.5 },
  tempo:{ drm:.9, syn:.5 }, tackle:{ drm:.4, bas:.5, voc:.3 }, chainsaw:{ gtr:1.3, bas:.3 }, uppercut:{ voc:.9 }, showstop:{ brs:.8, drm:.7 }, payback:{ gtr:.9, syn:.5 }, frenzy:{ syn:.5, drm:.9 }, bully:{ bas:.7, voc:.6, drm:.3 },
  serenade:{ voc:.9, aco:.8, str:.4 }, teardrop:{ pno:1.2, voc:.3 }, heartdrain:{ str:1.4, voc:.3 }, vampire:{ org:1.1, str:.6 }, ghostnote:{ pno:.5, bel:.7, ins:.5 }, hypno:{ syn:1.1, bel:.3, ins:.3 }, dreamwave:{ syn:1.2, ins:.3 }, starfall:{ bel:1.4, pno:.5 },
  sunburst:{ brs:.7, syn:.6 }, anthem:{ voc:1.1, drm:.3, brs:.3 }, opus:{ str:1.2, brs:.8, ins:.4 }, echo:{ voc:.7, syn:.5 }, prophecy:{ org:.7, str:.7, ins:.4 }, whisper:{ voc:1.1 }, icechord:{ pno:1, bel:.5, syn:.3 }, static:{ syn:1.1, gtr:.4 }, acid:{ bas:1.2, syn:.7 },
  storm:{ drm:.8, str:.5 }, softlanding:{ aco:.8, pno:.6 }, nightmare:{ org:.8, syn:.6 }, mirrorball:{ syn:.7, bas:.6, bel:.3 }, bittersweet:{ aco:1, voc:.4, pno:.3 },
  lullaby:{ bel:.7, aco:.6, pno:.5 }, curse:{ org:.9, str:.4 }, scorch:{ voc:1.2, drm:.3 }, scratch:{ syn:.6, drm:.6 }, dizzy:{ syn:.8, org:.4 }, pump:{ drm:.9, voc:.4 }, soulsearch:{ pno:.6, org:.6, voc:.4 }, armor:{ bas:1, gtr:.4 }, groove:{ bas:1.2, brs:.5, drm:.4 },
  meditate:{ ins:1, bel:.4, syn:.3 }, sprint:{ drm:.7, syn:.5 }, allin:{ gtr:.6, voc:.6 }, glare:{ gtr:.5, bas:.5 }, sadsong:{ pno:.5, str:.6, voc:.5 }, drag:{ bas:.8, org:.3, brs:.3 }, fog:{ syn:.9, ins:.5 }, recover:{ aco:.8, voc:.4, brs:.2 }, rest:{ pno:.5, ins:.6 },
  shield:{ ins:.6, bas:.4 }, cover:{ brs:.7, pno:.5, voc:.3 }, earworm:{ voc:1.1, bel:.3 }, encore:{ voc:.8, brs:.4, drm:.3 }, silence:{ ins:.9, drm:.4 }, wallsound:{ gtr:1, str:.4, brs:.4 }, velvet:{ brs:.6, pno:.6, str:.5 }, moshpit:{ gtr:.9, drm:.9 },
  candles:{ aco:.9, pno:.6, voc:.3 }, blackout:{ bas:.6, syn:.6, org:.3 }, golden:{ aco:.6, brs:.7, bel:.3 }, reset:{ syn:.9, drm:.4 }, steal:{ syn:.5, bas:.6, drm:.5 }, bridge:{ pno:.6, brs:.4, str:.4, voc:.3 }
};
Object.keys(M).forEach(function(id){ var h = HEAR[id]; for (var k in h) M[id].f[k] = h[k]; });
// what each of them is called when a move says why it was offered
var WHY = { anger:'angry', joy:'joyful', sad:'sad', tender:'tender', eerie:'eerie', might:'mighty', dream:'dreamy', calm:'calm', tense:'tense', play:'playful', loud:'loud', quiet:'quiet', rise:'building up', peak:'a sudden peak', hits:'lots of beats', rep:'repeating', fast:'fast',
  gtr:'electric guitar', aco:'acoustic guitar', pno:'piano', str:'strings', brs:'brass and winds', syn:'synths', drm:'drums', bas:'bass', bel:'bells', org:'organ', voc:'vocals up front', ins:'no singing' };
var HUM = { id:'hum', n:'Hum', c:'L', p:40, a:0, u:99, t:'end', fx:[{rc:.25}], f:{}, d:'Out of moves.', r:0 };
var ALL = Object.keys(M);

// a small extra some attacks pick up from the clip, so the same move learned from two songs is not the same
var TWIST = {
  anger:{ st:'burn', ch:10 }, joy:{ up:'spd', n:1, ch:20 }, sad:{ dn:'spi', n:1, ch:20 }, tender:{ dn:'pow', n:1, ch:20 }, eerie:{ st:'haunt', ch:10 },
  might:{ up:'pow', n:1, ch:15 }, dream:{ st:'daze', ch:10 }, calm:{ dn:'spd', n:1, ch:20 }, tense:{ fl:15 }, play:{ dn:'grd', n:1, ch:20 }
};
var MOODS = Object.keys(TWIST);
function fxText(e){
  var c = e.ch ? e.ch + '% ' : '';
  if (e.st) return c + ({ burn:'burn', haunt:'haunt', sleep:'sleep', skip:'skip', daze:'daze' })[e.st];
  if (e.up) return c + STAT[e.up] + ' +' + e.n;
  if (e.dn) return c + 'foe ' + STAT[e.dn] + ' \u2212' + e.n;
  if (e.fl) return e.fl + '% flinch';
  return '';
}

function hash(s){ var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }

// ---------------- which moves fit a clip ----------------
// clip: { f:{ every key of WHY }, type, key, pick:{ the moods } }. Two judges: the tagger scores a move on everything in f (instruments, voice,
// moods, shape), the mood picker (Sound Search) on the moods it felt, in pick. Without pick the tagger decides alone.
function judge(clip, f, only){
  var l = ALL.map(function(id){
    var q = M[id], s = 0, w = 0, k, by = [];
    for (k in q.f) { if (only && !TWIST[k]) continue; var x = q.f[k] * clamp(f[k] || 0, -1.5, 2.5); s += x; w += q.f[k] * q.f[k]; if (x > .25) by.push([x, k]); }
    by.sort(function(a, b){ return b[0] - a[0]; });
    return { id:id, s:s / Math.sqrt(w || 1) + (hash(id + '|' + clip.key + (only ? '|p' : '')) - .5) * .7, why:by.slice(0, 3).map(function(z){ return WHY[z[1]]; }) };
  }).sort(function(a, b){ return b.s - a.s; });
  var m = l.reduce(function(t, x){ return t + x.s; }, 0) / l.length, sd = Math.sqrt(l.reduce(function(t, x){ return t + (x.s - m) * (x.s - m); }, 0) / l.length) || 1;
  l.forEach(function(x, i){ x.z = (x.s - m) / sd; x.at = i; }); return l;
}
// Every move, best fit first: each judge's opinion counts for half. by: who put it forward ('both', 'tag' or 'pick').
function rank(clip){
  var t = judge(clip, clip.f); if (!clip.pick) return t;
  var p = {}; judge(clip, clip.pick, true).forEach(function(x){ p[x.id] = x; });
  return t.map(function(x){ var y = p[x.id], a = x.at < 10, b = y.at < 10; return { id:x.id, s:(x.z + y.z) / 2, tz:x.z, pz:y.z, by:a && b ? 'both' : x.z >= y.z ? 'tag' : 'pick', why:(x.z >= y.z ? x : y).why.concat((x.z >= y.z ? y : x).why).filter(function(w, i, l){ return l.indexOf(w) === i; }).slice(0, 3) }; })
    .sort(function(a, b){ return b.s - a.s; });
}
// The clip's own version of a move: louder clips hit harder but aim worse, and attacks with nothing extra may pick up a twist.
function make(id, clip){
  var q = M[id], o = { id:id, ty:clip.type, p:q.p, a:q.a }, l = clamp(clip.f.loud || 0, -1, 1);
  if (q.p) { o.p = Math.round(q.p * (1 + .1 * l) / 5) * 5; if (q.a && l > .4 && o.a > 75) o.a -= 5; }
  if (q.c !== 'X' && q.p && !q.x && !q.fx.length) {
    var top = MOODS.slice().sort(function(a, b){ return (clip.f[b] || 0) - (clip.f[a] || 0); })[0];
    if ((clip.f[top] || 0) > .2) o.tw = top;
  }
  o.h = clamp(Math.round(clip.hits || 3), 2, 5);
  return o;
}
// n moves a clip can learn: attacks and tricks both, so there is always a choice. With two judges, first what they agree on, then each
// one's own favourites in turn, so neither can drown out the other.
function learnable(clip, n){
  var r = rank(clip), out = [], X = 0, A = 0, cap = Math.ceil(n * .6);
  if (clip.pick) {
    var both = r.filter(function(x){ return x.by === 'both'; }), T = r.filter(function(x){ return x.by === 'tag'; }).sort(function(a, b){ return b.tz - a.tz; }), K = r.filter(function(x){ return x.by === 'pick'; }).sort(function(a, b){ return b.pz - a.pz; });
    r = both.slice(0, Math.ceil(n / 3)); both = both.slice(r.length);
    while (T.length || K.length || both.length) { if (T.length) r.push(T.shift()); if (K.length) r.push(K.shift()); if (both.length) r.push(both.shift()); }
  }
  r.forEach(function(x){
    if (out.length >= n) return; var trick = M[x.id].c === 'X'; if (trick ? X >= n - Math.floor(n / 2) : A >= cap) return;
    if (trick) X++; else A++;
    var mv = make(x.id, clip); mv.why = x.why; mv.by = x.by; out.push(mv);
  });
  return out;
}
// A whole set from several clips (every foe, and a Beat before you change it): 5 different moves, 3 attacks at least, and one of its own type.
function moveset(clips, own){
  var used = {}, X = 0, out = clips.slice(0, 5).map(function(c, i){
    var r = rank(c), left = Math.min(5, clips.length) - i, atk = i - X, need = 3 - atk;
    for (var k = 0; k < r.length; k++) {
      var q = M[r[k].id], x = q.c === 'X'; if (used[q.id]) continue;
      if (x && (X >= 2 || need >= left)) continue;
      if (!x && (q.x === 'dream' || q.x === 'ko' || /^counter/.test(q.x || ''))) continue;   // useless without the right partner
      used[q.id] = 1; if (x) X++;
      var mv = make(q.id, c); mv.clip = i; return mv;
    }
  }).filter(Boolean);
  if (own && !out.some(function(v){ return v.ty === own && M[v.id].p; })) { var a = out.filter(function(v){ return M[v.id].p; })[0]; if (a) a.ty = own; }
  return out;
}

// ---------------- stats ----------------
// p: where the song stands in the library, 0 to 1, for each stat. Every song gets the same total, only shared out differently.
var KEYS = ['hp', 'pow', 'grd', 'sol', 'spi', 'spd'];
function stats(p){
  var w = KEYS.map(function(k){ return .62 + .76 * clamp(p[k] == null ? .5 : p[k], 0, 1); }), t = w.reduce(function(a, b){ return a + b; }, 0), o = {};
  KEYS.forEach(function(k, i){ o[k] = Math.round(600 * w[i] / t); });
  return o;
}
function buddy(o){                                                        // { name, type, st, moves, crit }
  var hp = Math.round(o.st.hp * 2.2 + 30);
  return { name:o.name, type:o.type, own:o.type, st:o.st, max:hp, hp:hp, crit:o.crit || 0, cond:null, turns:0,
    b:{ pow:0, grd:0, sol:0, spi:0, spd:0, acc:0 }, v:{}, moves:o.moves.map(function(q){ var c = {}; for (var k in q) c[k] = q[k]; c.left = M[q.id].u; return c; }) };
}

// ---------------- the battle ----------------
// turn(i, j) plays one turn and returns what happened, in order, for the page to act out.
function Battle(me, foe, rnd){ this.s = [me, foe]; this.rnd = rnd || Math.random; this.stage = null; this.left = 0; this.n = 0; this.over = null; }
var BP = Battle.prototype;
BP.roll = function(p){ return this.rnd() * 100 < p; };
BP.stat = function(s, k){
  var n = s.b[k], v = s.st[k] * (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
  if (k === 'spd' && s.cond === 'skip') v *= .5;
  if (k === 'pow' && s.cond === 'burn') v *= .5;
  return v;
};
BP.def = function(mv){ return mv.id === 'hum' ? HUM : M[mv.id]; };
BP.can = function(w, i){                                                   // may side w pick move i now?
  var s = this.s[w], q = s.moves[i]; if (!q || q.left <= 0) return false;
  if (s.v.mute && s.v.mute.id === q.id) return false;
  if (s.v.encore && s.v.encore.id !== q.id) return false;
  return true;
};
BP.forced = function(w){ var v = this.s[w].v; return v.charge ? v.charge.mv : v.ramp ? v.ramp.mv : v.tired ? { id:'tired' } : null; };
BP.choices = function(w){ var o = [], k; for (k = 0; k < this.s[w].moves.length; k++) if (this.can(w, k)) o.push(k); return o; };
BP.log = function(e){ this.ev.push(e); };
BP.msg = function(s){ this.ev.push({ t:'msg', s:s }); };
BP.hurt = function(w, d, why){
  var s = this.s[w]; d = Math.max(1, Math.round(d)); d = Math.min(d, s.hp); s.hp -= d;
  this.log({ t:'hurt', w:w, d:d, hp:s.hp, why:why });
};
BP.heal = function(w, f, quiet){
  var s = this.s[w]; if (this.stage === 'sun') f *= 1.33;
  var d = Math.min(s.max - s.hp, Math.max(1, Math.round(s.max * f))); if (d <= 0) { if (!quiet) this.msg(s.name + ' is already at full HP.'); return; }
  s.hp += d; this.log({ t:'heal', w:w, d:d, hp:s.hp });
};
BP.boost = function(w, k, n){
  var s = this.s[w], o = s.b[k]; s.b[k] = clamp(o + n, -6, 6); var d = s.b[k] - o;
  if (!d) return this.msg(s.name + '\u2019s ' + STAT[k] + ' won\u2019t go any ' + (n > 0 ? 'higher.' : 'lower.'));
  this.log({ t:'stat', w:w, k:k, n:d }); this.msg(s.name + '\u2019s ' + STAT[k] + (d > 1 ? ' shot up!' : d > 0 ? ' went up!' : d < -1 ? ' dropped sharply!' : ' went down.'));
};
BP.afflict = function(w, st, sure){
  var s = this.s[w];
  if (st === 'daze') { if (s.v.daze) { if (sure) this.msg(s.name + ' is already dazed.'); return; } s.v.daze = 2 + Math.floor(this.rnd() * 3); this.log({ t:'cond', w:w, c:s.cond, daze:1 }); return this.msg(s.name + ' is dazed!'); }
  if (s.cond) { if (sure) this.msg('But it didn\u2019t work.'); return; }
  s.cond = st; s.turns = st === 'sleep' ? 1 + Math.floor(this.rnd() * 3) : 0;
  this.log({ t:'cond', w:w, c:st, daze:!!s.v.daze });
  this.msg(s.name + ({ burn:' got burned!', haunt:' is being haunted!', sleep:' fell asleep!', skip:' started skipping!' })[st]);
};
BP.power = function(w, mv, q){
  var s = this.s[w], f = this.s[1 - w], p = mv.p != null ? mv.p : q.p;
  if (q.x === 'speed') p = clamp(Math.round(55 * this.stat(s, 'spd') / this.stat(f, 'spd')), 30, 130);
  if (q.x === 'low') p = Math.round(40 + 110 * (1 - s.hp / s.max));
  if (q.x === 'hex' && f.cond) p *= 2;
  if (q.x === 'revenge' && s.v.hitBy) p *= 2;
  if (q.x === 'roll') p *= Math.pow(1.6, Math.min(3, s.v.roll || 0));
  return p;
};
// without luck when avg is set (the foe weighs its moves with it)
BP.damage = function(w, mv, q, avg){
  var s = this.s[w], f = this.s[1 - w], L = q.c === 'L', p = this.power(w, mv, q); if (!p) return { d:0, e:1 };
  var ty = q.id === 'hum' ? null : mv.ty, e = ty ? eff(ty, f.type) : 1;
  var cr = !avg && this.roll((q.cr ? 25 : 5) + s.crit);
  var A = this.stat(s, L ? 'pow' : 'sol'), D = this.stat(f, L ? 'grd' : 'spi');
  if (cr) { A = Math.max(A, s.st[L ? 'pow' : 'sol'] * (L && s.cond === 'burn' ? .5 : 1)); D = Math.min(D, f.st[L ? 'grd' : 'spi']); }
  var d = 22 * p * A / D / 50 + 2;
  d *= e * (ty === s.type ? 1.25 : 1) * (cr ? 1.5 : 1);
  var g = this.stage; if (g && ty) { if (g === 'mosh' && ty[0] === 'e' || g === 'candle' && ty[0] === 'c' || g === 'black' && ty[1] === 'd' || g === 'sun' && ty[1] === 'b') d *= 1.3; }
  if (!cr && f.v['wall' + q.c]) d *= .5;
  if (!avg) d *= .87 + .13 * this.rnd();
  return { d:Math.max(1, d), e:e, cr:cr };
};
var SHARE = { rise:[1, 1.6, 2.4, 3.4, 4.6], words:[1, 1, 1, 1, 1], tick:[1, 1, 1, 1, 1, 1] };
function shares(t, n){
  if (t === 'tick') n = 6; if (t !== 'tick' && t !== 'words' && t !== 'rise') return [1];
  var a = SHARE[t].slice(0, n), s; if (t === 'words') a[n - 1] = 1.6; s = a.reduce(function(x, y){ return x + y; }, 0); return a.map(function(x){ return x / s; });
}
// lands a worked-out damage as one or more hits; returns what was dealt
BP.strike = function(w, r, q, mv){
  var T = 1 - w, f = this.s[T], s = this.s[w], a = shares(q.t, mv.h || 3), n = a.length, all = 0, dr = 0, i, sum = 0, tot = Math.max(n, Math.round(r.d));
  q.fx.forEach(function(e){ if (e.dr) dr = e.dr; });
  for (i = 0; i < n; i++) {
    if (f.hp <= 0) break;
    var upto = i === n - 1 ? tot : Math.round(tot * (sum += a[i])), d = Math.max(1, upto - (this._u || 0)); this._u = upto;
    var e = { t:'hit', w:T, i:i, n:n, e:r.e, cr:r.cr };
    if (f.v.sub) { e.sub = 1; e.d = Math.min(d, f.v.sub); f.v.sub -= e.d; if (f.v.sub <= 0) { delete f.v.sub; e.broke = 1; } e.hp = f.hp; this.log(e); continue; }
    d = Math.min(d, f.hp); f.hp -= d; all += d; e.d = d; e.hp = f.hp;
    if (dr) { var h = Math.min(s.max - s.hp, Math.max(1, Math.round(d * dr))); if (h > 0) { s.hp += h; e.up = h; e.uhp = s.hp; } }
    this.log(e);
  }
  this._u = 0; f.v.hitBy = (f.v.hitBy || 0) + all; f.v.hitC = q.c;
  return all;
};
BP.use = function(w, mv, first){
  var s = this.s[w], T = 1 - w, f = this.s[T], q = this.def(mv), me = this, v = s.v;
  if (s.hp <= 0) return;
  // can it act at all?
  if (v.tired) { delete v.tired; return this.msg(s.name + ' has to catch its breath.'); }
  if (s.cond === 'sleep') {
    if (s.turns-- > 0) { delete v.charge; delete v.ramp; return this.msg(s.name + ' is fast asleep.'); }
    s.cond = null; this.log({ t:'cond', w:w, c:null, daze:!!v.daze }); this.msg(s.name + ' woke up!');
  }
  if (v.flinch) { delete v.charge; return this.msg(s.name + ' flinched!'); }
  if (s.cond === 'skip' && this.roll(25)) { delete v.charge; delete v.ramp; return this.msg(s.name + ' skipped a beat and lost its turn!'); }
  if (v.daze) {
    if (--v.daze <= 0) { delete v.daze; this.log({ t:'cond', w:w, c:s.cond, daze:0 }); this.msg(s.name + ' shook off the daze.'); }
    else if (this.roll(33)) { delete v.charge; delete v.ramp; this.msg(s.name + ' is dazed and hit itself!'); return this.hurt(w, 22 * 40 * this.stat(s, 'pow') / this.stat(s, 'grd') / 50 + 2, 'daze'); }
  }
  var cont = !!v.charge || !!v.ramp;
  if (!cont && mv.left != null) mv.left--;
  v.last = mv.id; if (q.x !== 'roll') v.roll = 0; if (q.x !== 'protect') v.guardN = 0;

  if ((q.x === 'fly' || q.x === 'solar') && !v.charge && !(q.x === 'solar' && this.stage === 'sun')) {
    v.charge = { mv:mv, up:q.x === 'fly' }; this.log({ t:'charge', w:w, mv:mv, up:q.x === 'fly' });
    return this.msg(s.name + (q.x === 'fly' ? ' dives into the crowd and rides up high!' : ' is gathering light...'));
  }
  if (v.charge) { delete v.charge; this.log({ t:'charge', w:w, off:1 }); }

  var use = { t:'use', w:w, mv:mv, tm:q.t, hits:[], ok:true }; this.log(use);
  var fail = function(txt){ use.ok = false; me.log({ t:'end', w:w }); me.msg(txt || 'But nothing happened.'); if (q.x === 'rampage') delete v.ramp; if (q.x === 'roll') v.roll = 0; };
  if (q.x === 'sucker' && !(first && this.plan[T] && this.def(this.plan[T]).c !== 'X' && !f.v.tired)) return fail('The foe wasn\u2019t attacking!');
  if (q.x === 'dream' && f.cond !== 'sleep') return fail('It only works on a sleeping foe.');
  if (/^counter/.test(q.x || '')) {
    if (!v.hitBy || v.hitC !== q.x.slice(-1)) return fail('There was nothing to give back.');
  }
  var aims = q.c !== 'X' || q.fx.some(function(e){ return e.st || e.dn; }) || /^(leech|encore|mute)$/.test(q.x || '');
  if (aims && q.x !== 'future') {
    if (f.v.safe) return fail(f.name + ' blocked it!');
    if (f.v.charge && f.v.charge.up) return fail(f.name + ' is up in the air!');
    var ac = mv.a != null ? mv.a : q.a;
    if (ac) { var n = s.b.acc; ac *= (n >= 0 ? (3 + n) / 3 : 3 / (3 - n)) * (this.stage === 'black' ? .85 : 1); if (!this.roll(ac)) return fail('It missed!'); }
  }

  var dealt = 0, r = null, blockedBySub = !!f.v.sub;
  if (q.x === 'ko') { r = { d:f.hp, e:1 }; dealt = this.strike(w, r, q, mv); this.log({ t:'end', w:w }); if (f.hp <= 0) this.msg('Show over!'); }
  else if (/^counter/.test(q.x || '')) { r = { d:v.hitBy * 2, e:1 }; dealt = this.strike(w, r, q, mv); this.log({ t:'end', w:w }); }
  else if (q.x === 'future') { this.log({ t:'end', w:w }); if (f.v.future) return this.msg('But one is already on its way.'); f.v.future = { n:3, mv:mv, w:w }; return this.msg(s.name + ' set something in motion...'); }
  else if (q.c !== 'X') {
    r = this.damage(w, mv, q); dealt = this.strike(w, r, q, mv); this.log({ t:'end', w:w });
    if (r.cr) this.msg('A critical hit!');
    if (r.e > 1) this.msg('It\u2019s super effective!'); else if (r.e < 1) this.msg('It\u2019s not very effective...');
  } else this.log({ t:'end', w:w });

  // what follows
  var fx = q.fx.concat(mv.tw && TWIST[mv.tw] ? [TWIST[mv.tw]] : []);
  fx.forEach(function(e){
    if (e.ch && !me.roll(e.ch)) return;
    if (e.st || e.dn || e.fl) {
      if (f.hp <= 0) return;
      if (blockedBySub) { if (q.c === 'X') me.msg('The stand-in took it.'); return; }
      if (e.st) me.afflict(T, e.st, q.c === 'X'); else if (e.dn) me.boost(T, e.dn, -e.n); else if (first && me.roll(e.fl)) f.v.flinch = 1;
      return;
    }
    if (e.rc) { if (dealt) { me.hurt(w, Math.max(1, dealt * e.rc), 'recoil'); me.msg(s.name + ' was hurt by its own noise.'); } return; }
    if (s.hp <= 0) return;
    if (e.up) me.boost(w, e.up, e.n);
    if (e.sdn) me.boost(w, e.sdn, -e.n);
    if (e.hl) me.heal(w, e.hl, q.c !== 'X');
    if (e.wl) { if (v['wall' + e.wl]) me.msg('It\u2019s already up.'); else { v['wall' + e.wl] = 5; me.msg((e.wl === 'L' ? 'Loud' : 'Smooth') + ' moves do half damage to ' + s.name + '.'); } }
    if (e.sg) { if (me.stage === e.sg) me.msg('But nothing changed.'); else { me.stage = e.sg; me.left = 5; me.log({ t:'stage', g:e.sg }); me.msg(STAGE[e.sg].on); } }
  });
  switch (q.x) {
    case 'recharge': if (dealt) v.tired = 1; break;
    case 'rampage':
      if (!v.ramp) v.ramp = { mv:mv, n:1 };
      else if (--v.ramp.n <= 0) { delete v.ramp; if (!v.daze) { v.daze = 2 + Math.floor(this.rnd() * 2); this.log({ t:'cond', w:w, c:s.cond, daze:1 }); this.msg(s.name + ' wore itself out and is dazed.'); } }
      break;
    case 'roll': v.roll = (v.roll || 0) + 1; break;
    case 'echo': if (f.hp > 0) f.v.echo = { d:Math.max(1, r.d * .6), n:2 }; break;
    case 'rest': if (s.hp >= s.max) this.msg('It isn\u2019t tired.'); else { s.cond = 'sleep'; s.turns = 2; this.log({ t:'cond', w:w, c:'sleep', daze:!!v.daze }); this.heal(w, 1); this.msg(s.name + ' fades out and sleeps it off.'); } break;
    case 'protect':
      if (this.roll(100 / Math.pow(3, v.guardN || 0))) { v.safe = 1; this.msg(s.name + ' muted everything around it.'); } else this.msg('But it failed.');
      v.guardN = (v.guardN || 0) + 1; break;
    case 'sub': { var c = Math.floor(s.max / 4); if (v.sub) this.msg('A stand-in is already out.'); else if (s.hp <= c) this.msg('Not enough HP left for that.'); else { this.hurt(w, c, 'sub'); v.sub = c; this.log({ t:'sub', w:w }); this.msg('A stand-in takes the stage for ' + s.name + '.'); } break; }
    case 'leech': if (blockedBySub) this.msg('The stand-in took it.'); else if (f.v.leech) this.msg('It\u2019s already stuck in there.'); else { f.v.leech = 1; this.msg('It\u2019s stuck in ' + f.name + '\u2019s head!'); } break;
    case 'encore': { var L = f.v.last && f.moves.filter(function(z){ return z.id === f.v.last && z.left > 0; })[0]; if (!L || f.v.encore) this.msg('But it failed.'); else { f.v.encore = { id:L.id, n:3 }; this.msg('The crowd wants that one again!'); } break; }
    case 'mute': if (!f.v.last || f.v.last === 'hum' || f.v.mute) this.msg('But it failed.'); else { f.v.mute = { id:f.v.last, n:4 }; this.msg(f.name + '\u2019s last move was cut off!'); if (f.v.encore && f.v.encore.id === f.v.last) delete f.v.encore; } break;
    case 'haze': [s, f].forEach(function(z){ for (var k in z.b) z.b[k] = 0; }); this.log({ t:'stat', w:0, k:'', n:0 }); this.msg('All stat changes were wiped.'); break;
    case 'psych': { for (var k in f.b) s.b[k] = f.b[k]; this.log({ t:'stat', w:w, k:'', n:0 }); this.msg(s.name + ' copied the foe\u2019s stat changes.'); break; }
    case 'type': s.type = mv.ty; this.log({ t:'type', w:w, ty:mv.ty }); this.msg(s.name + ' is now ' + TYPE[mv.ty].n.join(' and ') + '!'); this.boost(w, 'spd', 1); break;
  }
  if (r && f.hp > 0 && f.cond === 'sleep' && dealt && q.x !== 'dream' && this.roll(35)) f.turns = 0;    // a hit can shake it awake
};
BP.fall = function(first){                                                // someone out of HP? first: who is checked first (it fell first)
  for (var k = 0; k < 2; k++) { var w = k ? 1 - first : first; if (this.s[w].hp <= 0 && this.over == null) { this.over = 1 - w; this.log({ t:'faint', w:w }); this.msg(this.s[w].name + ' is out!'); } }
  return this.over != null;
};
BP.turn = function(i, j){
  this.ev = []; if (this.over != null) return this.ev;
  this.n++; var me = this, pick = [i, j];
  this.plan = [0, 1].map(function(w){ var f = me.forced(w); if (f) return f.id === 'tired' ? { id:'hum', left:1 } : f; return pick[w] != null && me.can(w, pick[w]) ? me.s[w].moves[pick[w]] : { id:'hum', h:3 }; });
  this.s.forEach(function(s){ delete s.v.flinch; delete s.v.safe; delete s.v.hitBy; delete s.v.hitC; });
  var pr = [0, 1].map(function(w){ return me.def(me.plan[w]).r; }), sp = [0, 1].map(function(w){ return me.stat(me.s[w], 'spd'); });
  var a = pr[0] !== pr[1] ? (pr[0] > pr[1] ? 0 : 1) : sp[0] !== sp[1] ? (sp[0] > sp[1] ? 0 : 1) : (this.rnd() < .5 ? 0 : 1);
  this.use(a, this.plan[a], true); if (this.fall(1 - a)) return this.ev;
  this.use(1 - a, this.plan[1 - a], false); if (this.fall(a)) return this.ev;
  // the end of the turn
  for (var k = 0; k < 2; k++) {
    var w = k ? 1 - a : a, s = this.s[w], v = s.v, o = this.s[1 - w];
    if (v.future && --v.future.n <= 0) { var fu = v.future; delete v.future; this.msg('The slow burn catches up with ' + s.name + '!'); var r = this.damage(fu.w, fu.mv, M.prophecy); this.log({ t:'clip', w:fu.w, mv:fu.mv }); this.hurt(w, r.d, 'future'); if (r.e > 1) this.msg('It\u2019s super effective!'); }
    if (this.fall(w)) return this.ev;
    if (v.echo && --v.echo.n <= 0) { var ec = v.echo; delete v.echo; this.msg('The echo comes back around!'); this.hurt(w, ec.d, 'echo'); }
    if (this.fall(w)) return this.ev;
    if (s.cond === 'burn') { this.hurt(w, s.max / 16, 'burn'); this.msg(s.name + ' is hurt by its burn.'); }
    if (s.cond === 'haunt') { s.turns++; this.hurt(w, s.max * Math.min(8, s.turns) / 20, 'haunt'); this.msg('Something is haunting ' + s.name + '.'); }
    if (this.fall(w)) return this.ev;
    if (v.leech) { var h0 = s.hp; this.hurt(w, s.max / 17, 'leech'); this.msg('It\u2019s still stuck in ' + s.name + '\u2019s head.'); if (o.hp > 0 && o.hp < o.max) this.heal(1 - w, (h0 - s.hp) / o.max, true); }
    if (this.fall(w)) return this.ev;
    ['encore', 'mute'].forEach(function(z){ if (v[z] && --v[z].n <= 0) { delete v[z]; me.msg(z === 'mute' ? s.name + ' got its mic back.' : s.name + '\u2019s encore ended.'); } });
    if (v.encore && !s.moves.some(function(z){ return z.id === v.encore.id && z.left > 0; })) delete v.encore;
    ['wallL', 'wallS'].forEach(function(z){ if (v[z] && --v[z] <= 0) { delete v[z]; me.msg(s.name + '\u2019s ' + (z === 'wallL' ? 'Wall of Sound' : 'Velvet Curtain') + ' came down.'); } });
  }
  if (this.stage && --this.left <= 0) { this.msg(STAGE[this.stage].off); this.stage = null; this.log({ t:'stage', g:null }); }
  if (this.n >= 80 && this.over == null) { this.over = this.s[0].hp / this.s[0].max >= this.s[1].hp / this.s[1].max ? 0 : 1; this.log({ t:'faint', w:1 - this.over }); this.msg('The crowd has decided!'); }
  return this.ev;
};

// ---------------- the foe's choice ----------------
// Scores what each move is worth right now, then picks among the best. skill 0 to 1: how sharply it prefers the best.
BP.choose = function(w, skill){
  var me = this, s = this.s[w], f = this.s[1 - w], o = this.choices(w); if (!o.length) return null;
  var life = s.hp / s.max, his = f.hp / f.max;
  var sc = o.map(function(i){
    var mv = s.moves[i], q = M[mv.id], a = (mv.a || 100) / 100, x = 0, d;
    if (q.c !== 'X') {
      if (q.x === 'ko') return .3; if (q.x === 'dream' && f.cond !== 'sleep') return 0; if (/^counter/.test(q.x || '')) return .35;
      d = me.damage(w, mv, q, true).d / f.hp; x = Math.min(1.15, d) * a; if (d >= 1) x += .5 * a + (q.r > 0 ? .3 : 0);
      if (q.x === 'fly' || q.x === 'solar' && me.stage !== 'sun' || q.x === 'recharge') x *= .65;
      if (q.x === 'future') x = f.v.future ? 0 : x * .7;
      q.fx.forEach(function(e){ if (e.dr) x += (1 - life) * .25; if (e.rc && life < .25) x *= .6; if (e.st && !f.cond) x += .06; });
      return x;
    }
    q.fx.forEach(function(e){
      if (e.st) x += e.st === 'daze' ? (f.v.daze ? 0 : .4) : f.cond || f.v.sub ? 0 : ({ sleep:.6, haunt:.5, burn:.42, skip:.42 })[e.st] * (.4 + his * .6);
      if (e.up) x += s.b[e.up] >= 2 ? .02 : (e.up === 'spd' ? .1 : .19) * e.n * life;
      if (e.dn) x += f.b[e.dn] <= -2 ? .02 : .13 * e.n * his;
      if (e.hl) x += life < .75 ? (1 - life) * 1.05 : 0;
      if (e.wl) x += s.v['wall' + e.wl] ? 0 : .3 * life;
      if (e.sg) x += me.stage === e.sg ? 0 : .26 * life;
    });
    if (q.x === 'rest') x = life < .35 ? .75 : 0;
    if (q.x === 'protect') x = s.v.guardN ? .03 : (f.v.charge ? .8 : .2);
    if (q.x === 'sub') x = s.v.sub || life < .4 ? 0 : .32;
    if (q.x === 'leech') x = f.v.leech || f.v.sub ? 0 : .45 * (.4 + his * .6);
    if (q.x === 'encore') x = f.v.encore || !f.v.last ? 0 : (M[f.v.last] && M[f.v.last].c === 'X' ? .5 : .15);
    if (q.x === 'mute') x = f.v.mute || !f.v.last ? 0 : .3;
    if (q.x === 'haze') { for (var k in f.b) x += (f.b[k] - s.b[k]) * .1; x = Math.max(0, x); }
    if (q.x === 'psych') { for (var z in f.b) x += Math.max(0, f.b[z] - s.b[z]) * .14; }
    if (q.x === 'type') x = s.type === mv.ty ? .05 : .22;
    return x * a;
  });
  var pw = 1.5 + 5 * (skill == null ? .6 : skill), t = 0, k; sc = sc.map(function(x){ x = Math.pow(Math.max(.01, x), pw); t += x; return x; });
  var r = this.rnd() * t; for (k = 0; k < sc.length; k++) { r -= sc[k]; if (r <= 0) return o[k]; }
  return o[o.length - 1];
};

var API = { M:M, HUM:HUM, ALL:ALL, TYPE:TYPE, LOOP:LOOP, STAT:STAT, COND:COND, STAGE:STAGE, TWIST:TWIST, MOODS:MOODS, KEYS:KEYS, eff:eff, typeOf:typeOf, fxText:fxText, hash:hash, clamp:clamp, WHY:WHY,
  rank:rank, make:make, learnable:learnable, moveset:moveset, stats:stats, buddy:buddy, Battle:Battle };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Beats = API;
})(this);
