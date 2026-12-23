/* Beat Buddies: the rules. Types, stats, the move pool, which moves a clip can learn, the battle itself and the enemy's choices.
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
m('swarm','Swarm','L',75,95,15,'words',[],{hits:1.2,rep:1.6,eerie:.4,anger:.3},'Gets past blocks, stand-ins and walls.',{x:'pierce'});
m('headbang','Headbang','L',100,100,10,'peak',[],{anger:1.3,loud:1},'Very strong, but you can\u2019t use it twice in a row.',{x:'once'});
m('dropit','The Drop','L',120,75,5,'peak',[],{rise:1.6,peak:1.2,loud:.5},'One huge hit at the loudest moment, if it lands.');
m('stomp','Stomp','L',70,100,20,'words',[{fl:30}],{might:1,loud:.8,hits:.6},'May make the enemy flinch.');
m('ignite','Ignite','L',75,100,15,'end',[{st:'burn',ch:30}],{anger:1.4,joy:.2},'May burn the enemy.');
m('quickstep','Quick Step','L',60,100,25,'start',[],{fast:1.5,play:.6,peak:.3},'Always goes first.',{r:1});
m('sucker','Sucker Punch','L',45,100,5,'start',[],{tense:1,anger:.6,play:.5},'Goes first. Twice as strong if the enemy is about to attack.',{r:1,x:'sucker'});
m('rampage','Rampage','L',130,95,10,'words',[],{anger:1.5,loud:.8,fast:.5},'Attacks for 2 turns in a row, then you\u2019re dazed and hit yourself.',{x:'rampage'});
m('meteor','Encore Crash','L',125,90,5,'end',[{sdn:'pow',n:1}],{might:1.3,loud:1.2},'Enormous, but lowers your Power.');
m('shatter','Shatter','L',75,95,15,'peak',[{dn:'grd',n:1,ch:50}],{peak:1.2,anger:.7,loud:.4},'May lower the enemy\u2019s Guard.');
m('gutpunch','Gut Punch','L',75,100,20,'peak',[],{sad:.8,anger:.8,tense:.4},'Lands critical hits far more often.',{cr:1});
m('crowdsurf','Crowd Surf','L',100,100,10,'end',[],{joy:1.1,might:.6,loud:.4},'Spends a turn up in the air first, where almost nothing can hit you.',{x:'fly'});
m('grudge','Comeback','L',55,100,10,'end',[],{sad:.7,anger:.7,tense:.6},'Twice as strong if you were hit this turn. Goes last.',{r:-1,x:'revenge'});
m('rolling','Rolling Beat','L',35,95,20,'rise',[],{rise:.8,rep:1.2,fast:.6,hits:.4},'Grows stronger each turn you keep using it.',{x:'roll'});
m('laststand','Last Stand','L',40,100,5,'rise',[],{might:1,tense:.9,rise:.9},'The less HP you have, the harder it hits.',{x:'low'});
m('facemelt','Face Melter','L',115,95,10,'tick',[{rc:.25}],{loud:1.4,anger:1,peak:.3},'Hits all through the clip. A quarter of the damage comes back at you.');
m('tempo','Tempo Crush','L',0,100,10,'words',[],{fast:1.6,hits:.8,play:.3},'The faster you are than the enemy, the harder it hits.',{x:'speed'});
m('tackle','Shoulder Barge','L',85,100,15,'peak',[],{loud:.5,joy:.4,might:.4},'Simple and dependable.');
m('chainsaw','Buzzsaw Riff','L',120,95,10,'tick',[],{anger:1,loud:.7,eerie:.5},'The more HP the enemy has left, the harder it hits.',{x:'fresh'});
m('uppercut','Hook','L',80,0,15,'peak',[],{play:.8,joy:.7,rep:.7},'Never misses.');
m('showstop','Show Stopper','L',0,15,3,'peak',[],{peak:1.6,rise:.8,might:.8},'Rarely lands. If it does, the enemy is out.',{x:'ko'});
m('payback','Feedback Loop','L',0,100,10,'end',[],{tense:1.1,anger:.6,eerie:.5},'Goes last. Gives back what you took this turn, and more.',{r:-4,x:'counterL'});
m('frenzy','Double Time','L',65,100,10,'words',[{up:'spd',n:1}],{fast:1.2,hits:1.3,joy:.4},'Several quick hits. Raises your Speed.');
m('bully','Kick Them Down','L',65,100,15,'end',[],{anger:1,eerie:.6,play:.2},'Twice as strong if the enemy has a condition.',{x:'hex'});

// smooth
m('serenade','Serenade','S',70,100,15,'end',[{dn:'pow',n:1,ch:50}],{tender:1.4,joy:.3},'May lower the enemy\u2019s Power.');
m('teardrop','Teardrop','S',65,100,15,'words',[],{sad:1.4,tender:.4},'Twice as strong while you have a condition yourself.',{x:'facade'});
m('heartdrain','Heartstrings','S',60,100,10,'tick',[{dr:.5}],{sad:.9,tender:1,eerie:.2},'Drains HP all through the clip and gives you half.');
m('vampire','Blood Moon','S',75,95,10,'tick',[],{eerie:1.4,sad:.3,anger:.3},'Steals the enemy\u2019s raised stats, then hits.',{x:'thief'});
m('ghostnote','Ghost Note','S',70,100,15,'end',[{st:'haunt',ch:30}],{eerie:1.5,sad:.3},'May haunt the enemy.');
m('hypno','Hypnotic Loop','S',70,100,15,'words',[{st:'daze',ch:30}],{dream:1.2,rep:1.2},'May daze the enemy.');
m('dreamwave','Dream Wave','S',75,100,10,'rise',[],{dream:1.5,rise:.5},'Every hit is bigger than the last. Hits the enemy\u2019s Guard, not its Spirit.',{x:'other'});
m('starfall','Starfall','S',80,0,15,'words',[],{dream:1,joy:.7,hits:.5},'Several hits that never miss.');
m('sunburst','Sunburst','S',165,100,5,'end',[],{joy:1.3,might:.8,rise:.7},'Charges for a turn first, unless golden light fills the stage.',{x:'solar'});
m('anthem','Anthem','S',75,100,10,'rise',[{up:'sol',n:1,ch:40}],{might:1.4,joy:.6},'Every hit is bigger than the last. May raise your Soul.');
m('opus','Magnum Opus','S',140,90,5,'end',[],{might:1.4,loud:.6,dream:.5},'Enormous, but you rest the next turn.',{x:'recharge'});
m('echo','Echo Chamber','S',60,100,10,'end',[],{dream:.9,eerie:.7,rep:.7},'Hits now, and again next turn.',{x:'echo'});
m('prophecy','Slow Burn','S',130,100,5,'none',[],{tense:1,eerie:.8,calm:.4},'Lands two turns later.',{x:'future'});
m('whisper','Whisper','S',70,100,15,'words',[{fl:30}],{tender:.7,eerie:.7,quiet:1.3},'May make the enemy flinch.');
m('icechord','Cold Chord','S',75,95,10,'peak',[{dn:'spd',n:1,ch:50}],{calm:.8,sad:.8,eerie:.4},'May lower the enemy\u2019s Speed.');
m('static','Static Shock','S',70,100,15,'peak',[{st:'skip',ch:30}],{tense:1.2,fast:.6,peak:.5},'May make the enemy skip.');
m('acid','Acid Bass','S',70,100,10,'tick',[{dn:'spi',n:1,ch:50}],{eerie:.8,dream:.6,anger:.6},'Hits all through the clip. May lower the enemy\u2019s Spirit.');
m('storm','Perfect Storm','S',110,70,5,'words',[{st:'daze',ch:30}],{loud:1,might:.8,tense:.6},'Strong, but often misses. May daze the enemy.');
m('softlanding','Soft Touch','S',85,100,15,'end',[],{calm:.7,tender:.5,joy:.2},'Simple and dependable.');
m('nightmare','Nightmare Fuel','S',55,100,10,'tick',[{hl:.3}],{eerie:1.2,sad:.4,dream:.4},'Heals you too. Twice as strong on a sleeping enemy.',{x:'dream'});
m('mirrorball','Mirror Ball','S',0,100,10,'end',[],{play:.9,joy:.7,dream:.5},'Goes last. Gives back what you took this turn, and more.',{r:-4,x:'counterS'});
m('bittersweet','Bittersweet','S',75,100,10,'end',[{cl:1}],{sad:.6,joy:.5,tender:.6},'Hits, and cures you of any condition.');

// no damage
m('lullaby','Lullaby','X',0,100,10,'end',[{st:'sleep'}],{calm:1.5,tender:.9,quiet:.6},'Puts the enemy to sleep.');
m('curse','Bad Omen','X',0,75,10,'end',[{st:'haunt'}],{eerie:1.7,tense:.4},'Haunts the enemy. It hurts more every turn.');
m('scorch','Diss Track','X',0,90,15,'words',[{st:'burn'}],{anger:1.3,play:.6},'Burns the enemy, which halves its Power.');
m('scratch','Record Scratch','X',0,90,15,'peak',[{st:'skip'}],{play:.9,tense:.8,peak:.6},'Makes the enemy skip: slower, and sometimes no turn at all.');
m('dizzy','Mind Bender','X',0,100,10,'tick',[{st:'daze'}],{dream:1.5,play:.5},'Dazes the enemy. It may hit itself.');
m('pump','Pump Up','X',0,0,15,'rise',[{up:'pow',n:2}],{might:1,joy:.8,rise:.8},'Sharply raises your Power.');
m('soulsearch','Soul Search','X',0,0,15,'end',[{up:'sol',n:2}],{calm:.7,dream:.8,sad:.5},'Sharply raises your Soul.');
m('armor','Thick Skin','X',0,0,15,'end',[{up:'grd',n:2}],{might:.9,calm:.5,tense:.3},'Sharply raises your Guard.');
m('groove','Find the Groove','X',0,0,10,'words',[{up:'pow',n:1},{up:'spd',n:1}],{play:.9,joy:.9,fast:.6},'Raises your Power and Speed.');
m('meditate','Deep Breath','X',0,0,10,'end',[{up:'sol',n:1},{up:'spi',n:1}],{calm:1.5,tender:.3},'Raises your Soul and Spirit.');
m('sprint','Speed Up','X',0,0,15,'rise',[{up:'spd',n:2}],{fast:1.5,joy:.4,rise:.3},'Sharply raises your Speed.');
m('allin','All In','X',0,0,5,'peak',[{up:'pow',n:2},{up:'sol',n:2},{sdn:'grd',n:1}],{tense:.9,anger:.7,might:.8,rise:.4},'Power and Soul shoot up. Guard drops.');
m('glare','Death Stare','X',0,100,15,'end',[{dn:'grd',n:2}],{anger:.8,eerie:.9,tense:.4},'Sharply lowers the enemy\u2019s Guard.');
m('sadsong','Pity Party','X',0,100,15,'end',[{dn:'pow',n:1},{dn:'sol',n:1}],{sad:1.6},'Lowers the enemy\u2019s Power and Soul.');
m('drag','Slow Jam','X',0,100,15,'end',[{dn:'spd',n:2}],{calm:1,tender:.6,play:.3},'Sharply lowers the enemy\u2019s Speed.');
m('fog','Smoke Machine','X',0,100,15,'end',[{dn:'acc',n:1}],{dream:.8,eerie:.6,play:.4},'Lowers the enemy\u2019s Accuracy.');
m('recover','Second Wind','X',0,0,8,'tick',[{hl:.28}],{joy:.8,tender:.7,calm:.6},'Heals a good part of your HP while the clip plays.');
m('rest','Fade Out','X',0,0,5,'end',[],{calm:1.2,sad:.5,quiet:1},'You sleep for 2 turns and heal most of your HP.',{x:'rest'});
m('shield','Mute Button','X',0,0,8,'start',[],{calm:.7,tense:.7,quiet:.6},'Blocks everything this turn. Used twice in a row, it only halves the damage.',{r:4,x:'protect'});
m('cover','Cover Version','X',0,0,8,'end',[],{play:.9,dream:.5,joy:.3},'Pays a fifth of your HP for a bigger stand-in that takes the hits.',{x:'sub'});
m('earworm','Earworm','X',0,90,10,'words',[],{rep:1.5,play:.7,joy:.4,eerie:.2},'Drains the enemy a little every turn.',{x:'leech'});
m('encore','Encore!','X',0,95,5,'end',[],{joy:.9,play:.9,rep:.5},'Makes the enemy repeat its last move for 2 turns.',{x:'encore'});
m('silence','Cut the Mic','X',0,95,10,'peak',[],{tense:.9,anger:.4,quiet:.6,play:.3},'The enemy can\u2019t use its last move for 2 turns.',{x:'mute'});
m('wallsound','Wall of Sound','X',0,0,10,'rise',[{wl:'L'}],{loud:1.1,might:1,rise:.3},'Halves loud damage for 5 turns.');
m('velvet','Velvet Curtain','X',0,0,10,'end',[{wl:'S'}],{tender:.9,dream:.7,calm:.7},'Halves smooth damage for 5 turns.');
m('moshpit','Mosh Pit','X',0,0,5,'peak',[{sg:'mosh'}],{anger:.8,loud:1,fast:.8},'Energetic moves hit harder for 5 turns.');
m('candles','Candlelight','X',0,0,5,'end',[{sg:'candle'}],{tender:1,calm:1,quiet:.5},'Calm moves hit harder for 5 turns.');
m('blackout','Blackout','X',0,0,5,'peak',[{sg:'black'}],{eerie:1.1,anger:.4,sad:.4},'Dark moves hit harder, and everyone misses more, for 5 turns.');
m('golden','Golden Hour','X',0,0,5,'end',[{sg:'sun'}],{joy:1.2,tender:.5},'Bright moves and healing are stronger for 5 turns.');
m('reset','Remix','X',0,0,10,'words',[],{play:1,dream:.5,hits:.4},'Wipes everyone\u2019s stat changes.',{x:'haze'});
m('steal','Sample','X',0,0,10,'words',[],{play:1.2,rep:.5},'Copies the enemy\u2019s stat changes.',{x:'psych'});
m('bridge','Key Change','X',0,0,10,'rise',[],{rise:1.1,might:.6,play:.4},'Switches to this clip\u2019s type and raises Speed.',{x:'type'});
// hits that lean on another stat than the usual one. use: the stat it hits with; also 'best' (Power or Soul, the higher) and 'foe' (the enemy's own Power)
m('bodyweight','Dead Weight','L',80,100,10,'peak',[],{might:.9,calm:.5,loud:.4,bas:1.1},'Hits with your Guard instead of your Power.',{use:'grd'});
m('halo','Halo','S',80,100,10,'end',[],{calm:1,tender:.5,might:.3,org:1,voc:.4},'Hits with your Spirit instead of your Soul.',{use:'spi'});
m('fastlane','Fast Lane','S',80,100,10,'words',[],{fast:1.5,dream:.5,joy:.3,syn:.8},'Hits with your Speed instead of your Soul.',{use:'spd'});
m('dragrace','Drag Race','L',80,100,10,'words',[],{fast:1.4,tense:.5,play:.3,drm:.8},'Hits with your Speed instead of your Power.',{use:'spd'});
m('bestfoot','Best Foot Forward','L',80,100,15,'end',[],{joy:.7,might:.6,play:.4,brs:.7,voc:.4},'Hits with your Power or your Soul, whichever is higher.',{use:'best'});
m('borrowed','Borrowed Anger','L',80,100,10,'end',[],{eerie:.8,tense:.7,play:.5,bas:.6,str:.4},'Hits the enemy with its own Power.',{use:'foe'});
m('weakspot','Weak Spot','S',75,100,10,'peak',[],{tense:1,play:.5,peak:.7,pno:.7,bel:.4},'Hits the enemy\u2019s Guard or Spirit, whichever is lower.',{x:'weak'});
// loud
m('smash','Smash the Set','L',75,100,10,'peak',[],{anger:.9,peak:1,loud:.7,gtr:.9,drm:.5},'Tears down walls and stand-ins, then hits.',{x:'smash'});
m('finisher','Last Chorus','L',65,100,10,'end',[],{might:1,rise:.7,anger:.4,voc:.7,gtr:.4},'Twice as strong on an enemy below half its HP.',{x:'brine'});
m('firstnote','First Note','L',50,100,10,'start',[{fl:100}],{peak:1.1,loud:.6,play:.6,brs:.7,drm:.4},'Only as the first thing you do. Before everything else, and makes the enemy flinch.',{r:3,x:'fake'});
m('dice','Wild Card','L',95,100,10,'peak',[],{play:1.3,joy:.4,hits:.4,drm:.6,syn:.4},'Could be tiny, could be huge.',{x:'dice'});
m('undertow','Undertow','L',70,100,15,'tick',[{dn:'spd',n:1}],{calm:.5,sad:.6,eerie:.3,bas:1.3},'Hits all through the clip and lowers the enemy\u2019s Speed.');
m('ironclad','Ironclad','L',65,100,10,'end',[{up:'grd',n:1}],{might:1,tense:.4,loud:.4,gtr:.7,brs:.5},'Raises your Guard.');
m('bassbite','Bass Bite','L',60,100,10,'tick',[{dr:.5}],{anger:.7,eerie:.6,bas:1.2,gtr:.4},'Drains HP all through the clip and gives you half.');
m('solo','Solo','L',60,100,10,'rise',[],{might:.6,loud:.6,peak:.5,sad:.3,gtr:1.2,ins:.8},'Every hit is bigger than the last. Far stronger when nobody is left behind you.',{x:'solo'});
m('hangback','Hang Back','L',55,100,15,'end',[],{calm:.5,anger:.5,tense:.6,rep:.4,bas:.8},'Twice as strong if the enemy has already moved.',{x:'late'});
// smooth
m('crescendo','Crescendo','S',50,100,10,'rise',[],{rise:1.6,might:.6,dream:.4,str:1,ins:.4},'Every hit is bigger than the last. Stronger for each raise your stats have.',{x:'stored'});
m('medley','Medley','S',50,100,15,'words',[],{play:.9,joy:.7,rep:.3,hits:.4,pno:.8,voc:.4},'Stronger for each different move you have used before it.',{x:'medley'});
m('headstart','Head Start','S',60,100,15,'start',[],{fast:1,joy:.6,play:.5,aco:.8,bel:.4},'Twice as strong if you move before the enemy.',{x:'early'});
m('fullvoice','Full Voice','S',115,100,5,'end',[],{might:.9,joy:.6,loud:.5,voc:1.3},'The more HP you have left, the harder it hits.',{x:'full'});
m('lockgroove','Locked Groove','S',50,95,10,'words',[],{rep:1.5,eerie:.4,tense:.4,syn:.7,drm:.3},'Hits, then hurts the enemy for 3 more turns.',{x:'bind'});
m('perfectpitch','Perfect Pitch','S',60,100,10,'peak',[],{peak:.9,tender:.5,calm:.4,bel:.9,voc:.7},'Always a critical hit.',{x:'sure'});
m('strobe','Strobe','S',65,100,15,'words',[{st:'burn',ch:15},{st:'skip',ch:15},{st:'daze',ch:15}],{tense:.7,dream:.6,hits:.9,fast:.4,syn:1},'May burn the enemy, make it skip or daze it.');
m('warmglow','Warm Glow','S',60,100,10,'end',[{up:'spi',n:1}],{tender:1,joy:.6,calm:.4,aco:.7,pno:.4},'Raises your Spirit.');
m('duet','Duet','S',75,100,10,'end',[],{tender:.8,joy:.6,voc:1.1,pno:.4},'Stronger for each song waiting behind you.',{x:'duet'});
// no damage
m('fanclub','Fan Club','X',0,0,10,'end',[{up:'grd',n:1},{up:'spi',n:1}],{joy:.6,calm:.6,tender:.6,voc:.7,str:.3},'Raises your Guard and Spirit.');
m('heckle','Heckle','X',0,100,10,'words',[],{play:1,anger:.7,voc:1,rep:.3},'The enemy can only attack for 3 turns.',{x:'taunt'});
m('windup','Wind Up','X',0,0,10,'rise',[],{rise:1.3,tense:.9,might:.3,drm:.6,syn:.3},'Your next attack can\u2019t miss, and does two and a half times the damage.',{x:'aim'});
m('barbed','Barbed Wire','X',0,0,8,'end',[],{anger:.8,tense:.7,eerie:.3,gtr:.9},'For 5 turns, anyone who hits you takes a third of it back.',{x:'spike'});
m('evenout','Even Out','X',0,100,3,'end',[],{sad:.9,calm:.6,tense:.4,str:.6,org:.5},'Adds up your HP and the enemy\u2019s, and splits it between you.',{x:'even'});
m('longnote','Long Note','X',0,0,5,'end',[],{tender:.7,calm:.8,dream:.6,str:.6,voc:.6},'Heals a lot of your HP at the end of the next turn.',{x:'wish'});
m('shuffle','Shuffle','X',0,0,15,'words',[],{play:1.1,fast:.4,hits:.5,joy:.3,drm:.4,pno:.4},'Sharply raises one of your stats at random, and another a little.',{x:'shuffle'});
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
['crowdsurf', 'storm', 'anthem', 'facemelt', 'starfall', 'swarm', 'dreamwave'].forEach(function(id){ M[id].all = 1; });     // hit both when two are out
Object.keys(M).forEach(function(id){ var h = HEAR[id]; for (var k in h) M[id].f[k] = h[k]; });
// what each of them is called when a move says why it was offered
var WHY = { anger:'angry', joy:'joyful', sad:'sad', tender:'tender', eerie:'eerie', might:'mighty', dream:'dreamy', calm:'calm', tense:'tense', play:'playful', loud:'loud', quiet:'quiet', rise:'building up', peak:'a sudden peak', hits:'lots of beats', rep:'repeating', fast:'fast',
  gtr:'electric guitar', aco:'acoustic guitar', pno:'piano', str:'strings', brs:'brass and winds', syn:'synths', drm:'drums', bas:'bass', bel:'bells', org:'organ', voc:'vocals up front', ins:'no singing' };
var HUM = { id:'hum', n:'Hum', c:'L', p:40, a:0, u:99, t:'end', fx:[{rc:.25}], f:{}, d:'Out of moves.', r:0 };
var ALL = Object.keys(M);

// ---------------- Showtime: a pool of its own ----------------
// Unlocked for a song, made like any other move, used once a fight when the hype is full. Never misses, can't be blocked, and does several things.
// More effects: end (survives the next knockout), cl (cures itself), rs (wipes the enemy's raised stats), sb (a stand-in for free), lc (drains every
// turn), wild (three strong effects at random).
var SHOWS = [];
function show(id, c, p, t, fx, f, x){ M[id] = { id:id, n:id, c:c, p:Math.round(p * .34) * 5, a:0, u:1, t:t, fx:fx, f:f, r:0, sh:1 }; if (x) M[id].x = x; M[id].d = showText(M[id]); SHOWS.push(id); }
var WHENT = { words:'Hits on every beat.', peak:'One hit at the loudest moment.', tick:'Hits all through the clip.', rise:'Every hit is bigger than the last.', end:'One hit as the clip ends.' };
function showText(q){
  var o = [], n = function(e){ return e.n > 1 ? 'sharply ' : ''; }, up = [], dn = [], hard = false;
  q.fx.forEach(function(e){
    if (e.st) o.push({ burn:'burns the enemy', haunt:'haunts the enemy', sleep:'puts the enemy to sleep', skip:'makes the enemy skip', daze:'dazes the enemy' }[e.st]);
    if (e.up) up.push(STAT[e.up]), hard = hard || e.n > 1; if (e.dn) dn.push(STAT[e.dn]);
    if (e.fl) o.push('makes the enemy flinch'); if (e.dr) o.push('gives you ' + Math.round(e.dr * 100) + '% of the damage as HP'); if (e.hl) o.push('heals ' + Math.round(e.hl * 100) + '% of your HP'); if (e.rc) o.push('hurts you a little');
    if (e.sg) o.push({ mosh:'makes Energetic moves stronger', candle:'makes Calm moves stronger', black:'makes Dark moves stronger', sun:'makes Bright moves stronger' }[e.sg] + ' for 5 turns');
    if (e.wl) o.push('halves ' + (e.wl === 'L' ? 'loud' : 'smooth') + ' damage to you for 5 turns'); if (e.end) o.push('lets you survive the next knockout'); if (e.cl) o.push('cures you'); if (e.rs) o.push('wipes the enemy\u2019s raised stats'); if (e.sb) o.push('leaves a stand-in to take hits for you'); if (e.lc) o.push('drains the enemy every turn after');
  });
  var list = function(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]; };
  if (up.length) o.push((hard ? 'sharply ' : '') + 'raises your ' + list(up)); if (dn.length) o.push('lowers the enemy\u2019s ' + list(dn)); if (q.x === 'wild') o.push('three strong effects at random');
  var t = list(o); return t.charAt(0).toUpperCase() + t.slice(1) + '.' + (q.x === 'low' ? ' Stronger the less HP you have.' : '') + ' ' + WHENT[q.t];
}
show('s_anger1','L',115,'words',[{st:'burn'},{up:'pow',n:1},{sg:'mosh'}],{anger:1.5,hits:.6,loud:.6,gtr:.8,drm:.6});
show('s_anger2','L',140,'peak',[{dn:'grd',n:2},{fl:100},{rc:.12}],{anger:1.3,loud:1.1,peak:.7,gtr:.6,voc:.5});
show('s_anger3','L',110,'tick',[{dr:.3},{st:'burn'},{up:'spd',n:1}],{anger:1.3,fast:.9,gtr:1.1,bas:.4});
show('s_joy1','S',115,'end',[{sg:'sun'},{hl:.25},{up:'sol',n:1}],{joy:1.5,might:.4,brs:.8,voc:.4});
show('s_joy2','L',115,'words',[{up:'spd',n:2},{up:'pow',n:1},{cl:1}],{joy:1.3,fast:.9,drm:.7,hits:.5});
show('s_joy3','S',125,'rise',[{sg:'sun'},{cl:1},{up:'spi',n:1}],{joy:1.2,rise:1,syn:.7,voc:.4});
show('s_sad1','S',100,'rise',[{dr:.4},{end:1},{dn:'pow',n:1}],{sad:1.5,tense:.4,str:.9,voc:.5},'low');
show('s_sad2','S',110,'words',[{dn:'pow',n:1},{dn:'sol',n:1},{dn:'spi',n:1},{st:'haunt'}],{sad:1.5,eerie:.4,pno:.9,voc:.5});
show('s_sad3','S',110,'end',[{st:'sleep'},{hl:.2},{up:'spi',n:1}],{sad:1.2,calm:.6,quiet:.6,pno:.7,aco:.5});
show('s_tender1','S',110,'tick',[{dr:.45},{dn:'pow',n:1},{cl:1}],{tender:1.5,str:1,voc:.5});
show('s_tender2','S',110,'end',[{hl:.3},{up:'spi',n:1},{wl:'S'}],{tender:1.4,calm:.5,aco:.9,voc:.4});
show('s_tender3','S',115,'rise',[{hl:.15},{cl:1},{sb:1}],{tender:1.2,rise:.8,pno:.7,voc:.6});
show('s_eerie1','S',115,'end',[{st:'haunt'},{sg:'black'},{dn:'spi',n:1}],{eerie:1.5,org:.9,bas:.5});
show('s_eerie2','S',100,'tick',[{dr:.4},{st:'daze'},{lc:1}],{eerie:1.4,dream:.4,syn:.8,str:.4});
show('s_eerie3','S',115,'words',[{st:'haunt'},{fl:100},{dn:'acc',n:1}],{eerie:1.3,quiet:.6,voc:1,hits:.4});
show('s_might1','L',130,'rise',[{up:'pow',n:1},{up:'grd',n:1},{cl:1}],{might:1.5,loud:.7,drm:.7,brs:.6});
show('s_might2','S',130,'rise',[{up:'sol',n:1},{up:'spi',n:1},{hl:.15}],{might:1.4,rise:.8,voc:.9,str:.5});
show('s_might3','L',135,'end',[{dn:'grd',n:1},{dn:'spi',n:1},{end:1}],{might:1.4,peak:.8,brs:.8,gtr:.5});
show('s_dream1','S',115,'rise',[{st:'daze'},{up:'sol',n:2},{cl:1}],{dream:1.5,rise:.6,syn:1});
show('s_dream2','S',115,'words',[{sg:'candle'},{up:'spi',n:1},{hl:.2}],{dream:1.2,calm:.6,bel:1.1,pno:.4});
show('s_dream3','S',110,'end',[{st:'sleep'},{up:'sol',n:1},{rs:1}],{dream:1.3,quiet:.5,syn:.6,ins:.6});
show('s_calm1','S',105,'end',[{hl:.35},{cl:1},{wl:'L'}],{calm:1.5,aco:.7,ins:.5});
show('s_calm2','S',115,'end',[{sg:'candle'},{dn:'spd',n:2},{up:'spi',n:1}],{calm:1.4,quiet:.7,pno:.8});
show('s_calm3','S',105,'rise',[{hl:.2},{wl:'L'},{wl:'S'}],{calm:1.2,rise:.8,syn:.5,org:.6});
show('s_tense1','L',120,'peak',[{st:'skip'},{fl:100},{up:'spd',n:1}],{tense:1.5,peak:.8,drm:.6,syn:.5});
show('s_tense2','L',125,'words',[{dn:'grd',n:1},{rs:1},{up:'pow',n:1}],{tense:1.3,anger:.5,hits:.7,gtr:.6});
show('s_tense3','L',120,'peak',[{st:'skip'},{dn:'spd',n:1},{sb:1}],{tense:1.3,eerie:.4,str:.7,bas:.6});
show('s_play1','L',115,'peak',[],{play:1.5,peak:.4,brs:.5,syn:.5},'wild');
show('s_play2','L',120,'words',[{rs:1},{up:'pow',n:1},{up:'spd',n:1}],{play:1.4,fast:.6,bas:1,drm:.5});
show('s_play3','S',110,'words',[{st:'daze'},{dn:'acc',n:1},{lc:1}],{play:1.4,rep:1,voc:.8,bel:.4});
var WILD = [{st:'burn'},{st:'haunt'},{st:'daze'},{up:'pow',n:2},{up:'sol',n:2},{up:'spd',n:2},{hl:.3},{dn:'grd',n:2},{dn:'spi',n:2},{end:1},{sb:1},{lc:1}];

// ---------------- Two-Faced: a song that switches into its other half ----------------
// The switch is its only Showtime. From then on, until the fight ends, it has the other half's type, higher stats and five moves from this pool,
// which no other song can learn. poison, mercy, mirror, cut, swap and coin are rules of their own (see use()).
var FACES = [], TURN = 1.26;
function face(id, c, p, a, u, t, fx, f, d, o){ id = 't_' + id; m(id, id, c, p, a, u, t, fx, f, d, o); M[id].tf = 1; FACES.push(id); }
face('unmasked','L',90,95,10,'peak',[{dn:'grd',n:2}],{anger:1.5,loud:.9,gtr:.8},'Sharply lowers the enemy\u2019s Guard.');
face('snap','L',80,100,10,'start',[],{anger:1.3,peak:.8,drm:.7},'Goes first, and lands critical hits far more often.',{r:1,cr:1});
face('badblood','L',75,100,10,'words',[{st:'burn'}],{anger:1.2,sad:.5,bas:.7,voc:.4},'Burns the enemy. Twice as strong if it already has a condition.',{x:'hex'});
face('nomercy','L',65,100,10,'end',[],{anger:1.2,might:.5,loud:.6,drm:.7},'The less HP the enemy has left, the harder it hits.',{x:'mercy'});
face('burnbridge','L',135,90,5,'end',[{st:'burn'},{rc:.3}],{anger:1.4,loud:1,gtr:.9},'Enormous, and burns the enemy. A third of the damage comes back at you.');
face('grin','L',90,100,10,'words',[{st:'daze',ch:50}],{joy:1.2,play:.5,eerie:.4,voc:.6},'Often dazes the enemy.');
face('sugar','L',80,100,10,'words',[{up:'spd',n:1},{up:'pow',n:1,ch:50}],{joy:1.3,fast:1,syn:.6,drm:.5},'Raises your Speed, and often your Power.');
face('blinding','S',95,95,10,'peak',[{dn:'acc',n:1}],{joy:1.3,peak:.6,brs:.7},'Lowers the enemy\u2019s Accuracy.');
face('secondsun','S',105,100,5,'rise',[{sg:'sun'}],{joy:1.3,rise:1,brs:.6,syn:.4},'Every hit is bigger than the last. Makes Bright moves and healing stronger for 5 turns.');
face('laughlast','L',85,100,10,'end',[],{joy:1.1,play:.6,tense:.3,voc:.7},'Goes last. Twice as strong if you were hit this turn.',{r:-1,x:'revenge'});
face('hollow','S',85,100,10,'tick',[{dr:.6}],{sad:1.4,quiet:.5,str:1},'Drains HP all through the clip and gives you more than half.');
face('crocodile','S',85,100,10,'end',[{hl:.12},{dn:'pow',n:1}],{sad:1.2,play:.3,pno:.8,voc:.4},'Heals you a little and lowers the enemy\u2019s Power.');
face('oldwounds','S',55,100,5,'words',[],{sad:1.3,anger:.4,voc:.8},'The less HP you have, the harder it hits.',{x:'low'});
face('raincheck','S',175,100,5,'none',[],{sad:1,calm:.6,pno:.8,ins:.4},'Lands two turns later, and lands hard.',{x:'future'});
face('leftbehind','S',80,100,10,'end',[{st:'haunt'}],{sad:1.3,eerie:.6,str:.7},'Haunts the enemy.');
face('poison','X',0,95,8,'end',[],{tender:1.4,eerie:.5,aco:.7,voc:.4},'Heals the enemy a little, then drains far more every turn for 4 turns.',{x:'poison'});
face('kisstell','S',85,100,10,'end',[{rs:1},{up:'sol',n:1}],{tender:1.2,play:.5,voc:1},'Wipes the enemy\u2019s raised stats and raises your Soul.');
face('velvetknife','S',90,0,10,'peak',[],{tender:1.2,tense:.5,peak:.5,str:.7},'Never misses, and lands critical hits far more often.',{cr:1});
face('promise','X',0,0,5,'end',[{hl:.3},{dn:'pow',n:1},{dn:'sol',n:1}],{tender:1.3,sad:.4,aco:.8},'Heals you and lowers the enemy\u2019s Power and Soul.');
face('holdunder','S',70,100,10,'tick',[{dr:.4},{lc:1}],{tender:1,dream:.5,syn:.7,bas:.5},'Drains HP all through the clip, and keeps draining every turn after.');
face('othervoice','S',90,100,10,'words',[{fl:40},{st:'haunt',ch:40}],{eerie:1.4,voc:1.1},'May make the enemy flinch, and may haunt it.');
face('mirrorself','S',90,100,5,'peak',[],{eerie:1.1,tense:.5,syn:.8,ins:.4},'Uses the enemy\u2019s own strongest move against it, only stronger.',{x:'mirror'});
face('shadowverse','S',75,100,10,'end',[],{eerie:1.3,quiet:.5,org:.8,bas:.4},'Hits now, and again next turn.',{x:'echo'});
face('behindyou','L',60,100,5,'start',[],{eerie:1.1,peak:.8,drm:.6,str:.4},'Goes first. Twice as strong if the enemy is about to attack.',{r:1,x:'sucker'});
face('nightshift','X',0,0,5,'end',[{sg:'black'},{up:'sol',n:1},{up:'pow',n:1},{up:'spd',n:1}],{eerie:1.2,dream:.4,bas:.9},'Makes Dark moves stronger for 5 turns, and raises your Power, Soul and Speed.');
face('trueform','X',0,0,3,'rise',[{up:'pow',n:1},{up:'sol',n:1},{up:'grd',n:1},{up:'spi',n:1},{up:'spd',n:1}],{might:1.4,rise:.9,brs:.6},'Raises all your stats.');
face('throne','L',95,95,10,'end',[{rs:1},{dn:'grd',n:1}],{might:1.3,anger:.5,brs:.8},'Wipes the enemy\u2019s raised stats and lowers its Guard.');
face('overlord','L',105,100,5,'rise',[{wl:'L'}],{might:1.4,loud:.8,org:.6,gtr:.4},'Every hit is bigger than the last. Halves loud damage to you for 5 turns.');
face('riseagain','X',0,0,3,'rise',[{hl:.35},{end:1},{cl:1}],{might:1.1,joy:.4,rise:.7,voc:.8},'Heals and cures you, and lets you survive the next knockout.');
face('colossus','L',185,90,5,'end',[],{might:1.5,loud:1,drm:.9},'Enormous, but you rest the next turn.',{x:'recharge'});
face('sleepwalker','S',95,100,10,'rise',[{st:'daze',ch:40}],{dream:1.4,rise:.4,syn:.8},'Every hit is bigger than the last. May daze the enemy.');
face('parallel','X',0,0,5,'end',[{sb:1},{up:'sol',n:1}],{dream:1.2,eerie:.3,bel:.8,syn:.4},'Leaves a stand-in to take hits for you, and raises your Soul.');
face('fever','S',95,95,10,'tick',[{st:'sleep',ch:30}],{dream:1.2,tense:.4,anger:.3,bas:.7},'Hits all through the clip. May put the enemy to sleep.');
face('drift','S',85,100,10,'end',[{dn:'spd',n:1},{dn:'spi',n:1}],{dream:1.2,sad:.5,pno:.7,ins:.4},'Lowers the enemy\u2019s Speed and Spirit.');
face('glass','S',140,100,5,'peak',[{sdn:'spi',n:1}],{dream:1.1,peak:.8,bel:1.2},'Enormous, but lowers your Spirit.',{all:1});
face('eyestorm','S',90,100,10,'end',[{wl:'S'}],{calm:1.3,tense:.4,ins:.7},'Halves smooth damage to you for 5 turns.');
face('coldshoulder','S',90,100,10,'end',[{dn:'pow',n:1,ch:60},{dn:'spd',n:1}],{calm:1.2,sad:.4,quiet:.6,pno:.8},'Lowers the enemy\u2019s Speed, and often its Power.');
face('flatline','S',10,90,5,'end',[],{calm:1.1,eerie:.5,syn:.8,ins:.6},'Takes away 40% of the HP the enemy has left.',{x:'cut'});
face('deadair','X',0,95,8,'peak',[{dn:'pow',n:1},{dn:'sol',n:1}],{calm:1,quiet:1.1,ins:1},'Lowers the enemy\u2019s Power and Soul, and it can\u2019t use its last move for 2 turns.',{x:'mute'});
face('quietrage','X',0,0,5,'end',[{up:'pow',n:2},{up:'sol',n:2}],{calm:1.1,anger:.6,quiet:.6,bas:.7},'Sharply raises your Power and Soul.');
face('doublecross','L',90,100,5,'peak',[],{tense:1.3,anger:.4,brs:.6,bas:.6},'Swaps your stat changes with the enemy\u2019s, then hits.',{x:'swap'});
face('trapdoor','L',85,95,10,'end',[{st:'skip'}],{tense:1.2,play:.4,peak:.5,drm:.8},'Makes the enemy skip.');
face('hairtrigger','L',75,100,10,'start',[{fl:40}],{tense:1.3,fast:.6,gtr:.8},'Goes first, before other quick moves. May make the enemy flinch.',{r:2});
face('splitsecond','L',80,100,10,'words',[{up:'spd',n:1,ch:50}],{tense:1.1,fast:1.1,syn:.7,drm:.5},'Goes first. May raise your Speed.',{r:1});
face('warning','X',0,100,8,'rise',[{dn:'grd',n:2},{dn:'spi',n:2}],{tense:1.2,rise:.8,str:.8},'Sharply lowers the enemy\u2019s Guard and Spirit.');
face('twocan','L',0,100,10,'end',[],{play:1.2,tense:.5,voc:.7},'Goes last. Gives back what you took this turn, and more.',{r:-4,x:'counterL'});
face('bait','L',80,100,5,'words',[{sb:1}],{play:1.3,eerie:.3,bas:.7,drm:.4},'Hits, then leaves a stand-in to take hits for you.');
face('coin','L',65,100,8,'peak',[],{play:1.3,joy:.4,bel:.8},'Heads, it does triple damage. Tails, no damage, but Power, Soul and Speed shoot up.',{x:'coin'});
face('costume','S',90,100,10,'end',[],{play:1.2,joy:.4,brs:.7,syn:.4},'Hits, then switches you to this clip\u2019s type and raises your Speed.',{x:'type'});
face('prank','L',80,100,5,'end',[],{play:1.3,rep:.8,voc:.8},'Hits, and makes the enemy repeat its last move for 2 turns.',{x:'encore'});
M.turn = { id:'turn', n:'turn', c:'X', p:0, a:0, u:1, t:'end', fx:[], f:{}, r:0, sh:1, x:'turn', d:'Turns into its other half until the fight ends: new type, higher stats, five new moves.' };

// Does a song have two sides? sc: the tagger's sections, [from, to, name, singing %, energy %, instruments, genre, mood, voice]. Sorts them into the
// two groups that differ most and says how much. Two long parts that each stay together count for more than a chorus that keeps coming back.
var MD = { happy:[.6, 1], party:[1, .9], aggressive:[1, -1], relaxed:[-1, .3], sad:[-.6, -1] };
function apart(x, y){
  var u = x.ins.concat(y.ins.filter(function(k){ return x.ins.indexOf(k) < 0; })), same = x.ins.filter(function(k){ return y.ins.indexOf(k) >= 0; }).length, p = MD[x.md], q = MD[y.md];
  return Math.abs(x.en - y.en) * .7 + Math.abs(x.voc - y.voc) * .6 + (u.length ? 1 - same / u.length : 0) * .8 + (x.gen && y.gen && x.gen !== y.gen ? .5 : 0) + (p && q ? Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2)) / 2.5 : x.md !== y.md ? .25 : 0) * .9 + (x.vg && y.vg && x.vg !== y.vg ? .3 : 0);
}
function split(sc){
  var L = (sc || []).filter(function(q){ return q[1] - q[0] >= 4; }).map(function(q){ return { a:+q[0], b:+q[1], n:q[1] - q[0], voc:(+q[3] || 0) / 100, en:(+q[4] || 0) / 100, ins:String(q[5] || '').split('+').filter(function(k){ return k && k !== 'vocals'; }), gen:q[6] || '', md:q[7] || '', vg:String(q[8] || '').split(':')[0] }; });
  var N = L.length, all = L.reduce(function(t, q){ return t + q.n; }, 0), best = null, D; if (N < 2 || all < 60) return null; D = L.map(function(x){ return L.map(function(y){ return apart(x, y); }); });
  for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
    var g = L.map(function(_, k){ return k === i ? 0 : k === j ? 1 : D[k][i] <= D[k][j] ? 0 : 1; }), len = [0, 0], X = 0, xw = 0, W = 0, ww = 0, sw = 0;
    for (var a = 0; a < N; a++) { len[g[a]] += L[a].n; if (a && g[a] !== g[a - 1]) sw++; for (var b = a + 1; b < N; b++) { var z = L[a].n * L[b].n; if (g[a] === g[b]) { W += D[a][b] * z; ww += z; } else { X += D[a][b] * z; xw += z; } } }
    var few = Math.min(len[0], len[1]), v = (X / xw - .6 * (ww ? W / ww : 0) + .35 * (N > 2 ? 1 - (sw - 1) / (N - 2) : 1)) * clamp(few / all / .25, 0, 1);
    if (!best || v > best.s) best = { s:v, g:g, len:len, few:few };
  }
  var o = best.len[1] > best.len[0] ? 0 : 1, sum = function(k){ var l = L.filter(function(_, n){ return best.g[n] === k; }), t = l.reduce(function(a, q){ return a + q.n; }, 0), w = function(f){ return l.reduce(function(a, q){ return a + f(q) * q.n; }, 0) / t; }; return { en:w(function(q){ return q.en; }), voc:w(function(q){ return q.voc; }), e:w(function(q){ return (MD[q.md] || [0, 0])[0]; }), v:w(function(q){ return (MD[q.md] || [0, 0])[1]; }), at:l.map(function(q){ return [q.a, q.b]; }) }; };
  return { s:best.s, ok:best.s >= 1.1 && best.few >= 25 && best.few / all >= .2, one:sum(1 - o), two:sum(o) };     // two: the shorter side, the one it turns into
}

// What sort of move it is, in a word or two: this stands where another game would have the move's name.
function kind(mv){
  var q = M[mv.id]; if (!q) return 'Weak hit'; if (q.x === 'turn') return 'Two-Faced'; if (q.sh) return 'Showtime'; var has = function(k){ return q.fx.some(function(e){ return e[k]; }); };
  if (q.c === 'X') return has('sg') ? 'Stage' : has('wl') || has('sb') || /^(protect|sub)$/.test(q.x || '') || q.x === 'spike' ? 'Defence' : has('hl') || /^(rest|wish)$/.test(q.x || '') ? 'Heal' : has('st') || /^(leech|poison)$/.test(q.x || '') ? 'Condition' : has('up') || /^(type|aim|shuffle)$/.test(q.x || '') ? 'Boost' : has('dn') ? 'Weaken' : 'Trick';
  if (q.x === 'ko') return 'Long shot'; if (q.x === 'coin') return 'Gamble'; if (q.x === 'mirror') return 'Copy'; if (/^counter/.test(q.x || '')) return 'Counter'; if (q.x === 'future') return 'Delayed hit'; if (/^(fly|solar)$/.test(q.x || '')) return 'Charged hit'; if (q.r > 0) return 'Quick hit'; if (has('dr')) return 'Drain';
  var n = parts(mv, q).length; if (!mv.at && q.t === 'rise') return 'Build-up'; return n > 1 ? 'Multi-hit' : q.p >= 90 ? 'Heavy hit' : 'Hit';
}

// ---------------- perks: what a tour adds to your Beat ----------------
var PERKS = {
  opener:{ n:'Strong opener', d:'Your first attack in each fight is a critical hit.' }, loud:{ n:'Turn it up', d:'Loud moves hit 15% harder.' }, smooth:{ n:'Studio polish', d:'Smooth moves hit 15% harder.' },
  multi:{ n:'On a roll', d:'Moves with more than one hit do 20% more.' }, cond:{ n:'Kick while down', d:'25% more damage to an enemy with a condition.' }, low:{ n:'Backs to the wall', d:'Under a third of your HP, you hit 35% harder.' },
  strong:{ n:'Home crowd', d:'Hits that are strong against the enemy do 20% more.' }, guard:{ n:'Security', d:'You take 12% less damage.' }, sturdy:{ n:'Stage dive', d:'Once a fight, you survive a knockout with 1 HP.' },
  leech:{ n:'Feed off the crowd', d:'Heal 12% of the damage you deal.' }, thorns:{ n:'Feedback', d:'Enemies take 20% of the damage they deal you.' }, regen:{ n:'Slow burn', d:'Heal 3% of your HP every turn.' },
  luck:{ n:'Lucky charm', d:'Side effects happen twice as often.' }, first:{ n:'Head start', d:'You always go first on the first turn.' }, hype:{ n:'Warm-up act', d:'Start each fight with 40 hype.', show:1 }, taps:{ n:'Perfect timing', d:'Taps in time give twice the hype.', show:1 },
  twice:{ n:'One more time', d:'Use your Showtime twice in a fight.', show:1 }, stage:{ n:'Own light show', d:'Every fight starts with the stage set for your type.' }, bighp:{ n:'Big lungs', d:'15% more HP.' }, quick:{ n:'Coffee', d:'40% more Speed.' },
  encore:{ n:'After-party', d:'Heal another 12% after every win.' }, tips:{ n:'Merch table', d:'Half again as many tips.' }
};
function perked(st, pk){ var o = {}; KEYS.forEach(function(k){ o[k] = st[k]; }); if (pk && pk.quick) o.spd = Math.round(o.spd * 1.4); return o; }


// a small extra some attacks pick up from the clip, so the same move learned from two songs is not the same
var TWIST = {
  anger:{ st:'burn', ch:10 }, joy:{ up:'spd', n:1, ch:20 }, sad:{ dn:'spi', n:1, ch:20 }, tender:{ dn:'pow', n:1, ch:20 }, eerie:{ st:'haunt', ch:10 },
  might:{ up:'pow', n:1, ch:15 }, dream:{ st:'daze', ch:10 }, calm:{ dn:'spd', n:1, ch:20 }, tense:{ fl:15 }, play:{ dn:'grd', n:1, ch:20 }
};
var MOODS = Object.keys(TWIST);
function fxText(e){                                                         // an added side effect, as a sentence without its full stop
  var c = (e.ch || e.fl) && (e.ch || e.fl) < 100 ? (e.ch || e.fl) + '% chance to ' : '', cap = function(t){ t = c + t; return t.charAt(0).toUpperCase() + t.slice(1); };
  if (e.st) return cap({ burn:'burn', haunt:'haunt', sleep:'put to sleep', skip:'make it skip', daze:'daze' }[e.st]);
  if (e.up) return cap('raise your ' + STAT[e.up]); if (e.dn) return cap('lower the enemy\u2019s ' + STAT[e.dn]);
  return e.fl ? cap('make it flinch') : '';
}

function hash(s){ var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }

// ---------------- moves and stats that go together ----------------
function uses(q){ return q.use === 'best' || q.use === 'foe' ? '' : q.use || (q.c === 'L' ? 'pow' : q.c === 'S' ? 'sol' : ''); }
// How well a move suits a song's stats, about -1 to 1: attacks that hit with what it is good at, raises for the stat it attacks with, and moves
// that need to be fast, or slow.
function suits(q, st){
  if (!st) return 0; var top = Math.max(st.pow, st.sol), k = uses(q), x = 0, d = clamp((st.pow - st.sol) / 25, -1, 1), v = clamp((st.spd - 100) / 25, -1, 1);
  if (k === 'pow') x = d; else if (k === 'sol') x = -d; else if (k) x = clamp((st[k] - top) / 20 + .3, -1, 1);
  if (q.x === 'speed') x = v; if (q.x === 'early') x = x * .6 + v * .6; if (q.x === 'late' || q.x === 'revenge') x = x * .6 - v * .5;
  q.fx.forEach(function(e){ if (q.c === 'X' && (e.up === 'pow' || e.up === 'sol') && q.fx.length < 4) x += (e.up === 'pow' ? d : -d) * .8 / q.fx.filter(function(z){ return z.up; }).length; if (e.up === 'grd' || e.up === 'spi') x += clamp((st[e.up] - 100) / 40, -.4, .4); });
  return clamp(x, -1, 1);
}
// What a song does most, it does best: when its attacks mostly use the lower of Power and Soul (moves the player made can be anything), the two trade places.
function geared(st, moves){
  var a = 0, b = 0, o = {}; (moves || []).forEach(function(z){ var q = M[z.id], k = q && uses(q); if (k === 'pow') a += q.p || 60; if (k === 'sol') b += q.p || 60; });
  for (var k in st) o[k] = st[k]; if (a > b && st.pow < st.sol || b > a && st.sol < st.pow) { o.pow = st.sol; o.sol = st.pow; } return o;
}

// ---------------- which moves fit a clip ----------------
// clip: { f:{ every key of WHY }, type, key, pick:{ the moods }, st: the song's stats, when moves should suit them }. Two judges: the tagger scores a move on everything in f (instruments, voice,
// moods, shape), the mood picker (Sound Search) on the moods it felt, in pick. Without pick the tagger decides alone.
function judge(clip, f, only, pool){
  var l = (pool || ALL).map(function(id){
    var q = M[id], s = 0, w = 0, k, by = [];
    for (k in q.f) { if (only && !TWIST[k]) continue; var x = q.f[k] * clamp(f[k] || 0, -1.5, 2.5); s += x; w += q.f[k] * q.f[k]; if (x > .25) by.push([x, k]); }
    by.sort(function(a, b){ return b[0] - a[0]; });
    return { id:id, s:s / Math.sqrt(w || 1) + (hash(id + '|' + clip.key + (only ? '|p' : '')) - .5) * .7, why:by.slice(0, 3).map(function(z){ return WHY[z[1]]; }) };
  }).sort(function(a, b){ return b.s - a.s; });
  var m = l.reduce(function(t, x){ return t + x.s; }, 0) / l.length, sd = Math.sqrt(l.reduce(function(t, x){ return t + (x.s - m) * (x.s - m); }, 0) / l.length) || 1;
  l.forEach(function(x){ x.z = (x.s - m) / sd + .9 * suits(M[x.id], clip.st); x.s = x.z; }); l.sort(function(a, b){ return b.z - a.z; }).forEach(function(x, i){ x.at = i; }); return l;
}
// Every move, best fit first: each judge's opinion counts for half. by: who put it forward ('both', 'tag' or 'pick').
function rank(clip, pool){
  var t = judge(clip, clip.f, false, pool); if (!clip.pick) return t;
  var p = {}; judge(clip, clip.pick, true, pool).forEach(function(x){ p[x.id] = x; });
  return t.map(function(x){ var y = p[x.id], a = x.at < 10, b = y.at < 10; return { id:x.id, s:(x.z + y.z) / 2, tz:x.z, pz:y.z, by:a && b ? 'both' : x.z >= y.z ? 'tag' : 'pick', why:(x.z >= y.z ? x : y).why.concat((x.z >= y.z ? y : x).why).filter(function(w, i, l){ return l.indexOf(w) === i; }).slice(0, 3) }; })
    .sort(function(a, b){ return b.s - a.s; });
}
// The clip's own version of a move. Every song's version is equally strong; attacks with nothing extra may pick up a twist from the clip.
function make(id, clip){
  var q = M[id], o = { id:id, ty:clip.type, p:q.p, a:q.a };
  if (q.c !== 'X' && q.p && !q.x && !q.use && !q.fx.length) {
    var top = MOODS.slice().sort(function(a, b){ return (clip.f[b] || 0) - (clip.f[a] || 0); })[0];
    if ((clip.f[top] || 0) > .2) o.tw = top;
  }
  o.h = clamp(Math.round(clip.hits || 3), 2, 5);
  return o;
}
// n moves a clip can learn: attacks and tricks both, so there is always a choice. With two judges, first what they agree on, then each
// one's own favourites in turn, so neither can drown out the other.
function learnable(clip, n, pool){
  var r = rank(clip, pool), out = [], X = 0, A = 0, cap = Math.ceil(n * .6);
  if (clip.pick) {
    var both = r.filter(function(x){ return x.by === 'both'; }), T = r.filter(function(x){ return x.by === 'tag'; }).sort(function(a, b){ return b.tz - a.tz; }), K = r.filter(function(x){ return x.by === 'pick'; }).sort(function(a, b){ return b.pz - a.pz; });
    r = both.slice(0, Math.ceil(n / 3)); both = both.slice(r.length);
    while (T.length || K.length || both.length) { if (T.length) r.push(T.shift()); if (K.length) r.push(K.shift()); if (both.length) r.push(both.shift()); }
  }
  r.forEach(function(x){
    if (out.length >= n) return; var trick = M[x.id].c === 'X'; if (pool !== SHOWS && !(pool && pool.length < 2)) if (trick ? X >= n - Math.floor(n / 2) : A >= cap) return;
    if (trick) X++; else A++;
    var mv = make(x.id, clip); mv.why = x.why; mv.by = x.by; out.push(mv);
  });
  return out;
}
// A whole set from several clips (every foe, and a Beat before you change it): 5 different moves, 3 attacks at least, and one of its own type.
function moveset(clips, own, pool){
  var used = {}, X = 0, out = clips.slice(0, 5).map(function(c, i){
    var r = rank(c, pool), left = Math.min(5, clips.length) - i, atk = i - X, need = 3 - atk;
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
// p: where the song stands in the library, 0 to 1, for each stat. Every song gets as much as the next, only shared out differently: a point
// of attack is worth more in a fight than one of defence, so COST makes up for that.
var KEYS = ['hp', 'pow', 'grd', 'sol', 'spi', 'spd'], COST = [1.1, 1.25, .7, 1.15, .75, 1.05];
function stats(p){
  var w = KEYS.map(function(k){ return .62 + .76 * clamp(p[k] == null ? .5 : p[k], 0, 1); }), t = w.reduce(function(a, b, i){ return a + b * COST[i]; }, 0), o = {};
  KEYS.forEach(function(k, i){ o[k] = Math.round(600 * w[i] / t); });
  return o;
}
// { id, name, type, st, moves, crit, show (its Showtime), face ({ type, mv }: the other half of a Two-Faced song, whose show is 'turn'), pk (the tour's perks), at (HP to start with, 0 to 1) }
function buddy(o){
  o.st = geared(o.st, o.moves); var hp = Math.round((o.st.hp * 2.2 + 30) * (o.pk && o.pk.bighp ? 1.15 : 1));
  var b = { id:o.id, name:o.name, type:o.type, own:o.type, st:o.st, max:hp, hp:o.at == null ? hp : o.at <= 0 ? 0 : Math.max(1, Math.round(hp * Math.min(1, o.at))), crit:o.crit || 0, cond:null, turns:0, pos:null, pk:o.pk || {},
    b:{ pow:0, grd:0, sol:0, spi:0, spd:0, acc:0 }, v:{}, moves:o.moves.map(function(q, i){ var c = {}; for (var k in q) c[k] = q[k]; c.p = M[q.id].p; c.a = M[q.id].a; c.left = M[q.id].u; c.k = i; return c; }), shows:o.show ? o.pk && o.pk.twice && o.show.id !== 'turn' ? 2 : 1 : 0, show:null, face:null };
  if (o.show) { b.show = {}; for (var k in o.show) b.show[k] = o.show[k]; b.show.k = b.moves.length; b.show.p = M[o.show.id].p; b.show.a = M[o.show.id].a; }
  if (o.show && o.face) b.face = { type:o.face.type, moves:o.face.mv.map(function(q, i){ var c = {}; for (var k in q) c[k] = q[k]; c.p = M[q.id].p; c.a = M[q.id].a; c.left = M[q.id].u; c.k = b.moves.length + 1 + i; return c; }) }; return b;
}

// ---------------- the battle ----------------
// Two bands. Places on stage: 0 and 2 are mine, 1 and 3 the other side's; 2 and 3 are only used when that side has two songs out.
// turn({ place: { m: a move's number or 'show', t: the place it aims at } | { sw: a song of the band } | { cat: a place to catch } }) works out a whole
// turn and returns what happened, in order. The page plays that back.
// o: { out:[how many each side sends out], wild: can be caught, grit: how hard to catch, 1 is normal }
var DMG = +(typeof process !== 'undefined' && process.env.DMG) || 20;
function Battle(mine, theirs, rnd, o){
  o = o || {}; this.team = [mine, theirs]; this.s = [null, null, null, null]; this.rnd = rnd || Math.random; this.wild = !!o.wild; this.grit = o.grit || 1; this.stage = null; this.left = 0; this.n = 0; this.over = null; this.caught = null; this.ev = []; this.acted = {}; this.plan = [];
  this.hype = [mine[0].pk.hype ? 40 : 0, 0]; var me = this; this.out = (o.out || [1, 1]).slice();
  [0, 1].forEach(function(d){ me.bench(d).slice(0, me.out[d]).forEach(function(f, k){ me.put(d + 2 * k, f); }); });
  [1, 0].forEach(function(d){ var f = me.s[d]; if (f && f.pk.stage) { me.stage = { ed:'mosh', eb:'sun', cb:'candle', cd:'black' }[f.type]; me.left = 5; } });
}
var BP = Battle.prototype;
BP.put = function(w, f){ this.s[w] = f; f.pos = w; f.v = {}; f.type = f.own; for (var k in f.b) f.b[k] = 0; f.seen = f.seen || {}; };
BP.off = function(w){ var f = this.s[w]; if (f) { f.pos = null; f.v = {}; } this.s[w] = null; };
BP.bench = function(d){ return this.team[d].filter(function(f){ return f.hp > 0 && f.pos == null; }); };
BP.live = function(d){ var s = this.s; return [d, d + 2].filter(function(w){ return s[w] && s[w].hp > 0; }); };
BP.foes = function(w){ return this.live(1 - w % 2); };
BP.pal = function(w){ var k = this.live(w % 2).filter(function(x){ return x !== w; }); return k.length ? this.s[k[0]] : null; };
BP.aim = function(w, t){ var l = this.foes(w); return l.indexOf(t) >= 0 ? t : l.length ? l[0] : null; };
BP.roll = function(p){ return this.rnd() * 100 < p; };
BP.stat = function(s, k){
  var n = s.b[k], v = s.st[k] * (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));
  if (k === 'spd' && s.cond === 'skip') v *= .5;
  if (k === 'pow' && s.cond === 'burn') v *= .5;
  return v;
};
// Hype, 0 to 100, shared by a band: it grows with hits given and taken, and with taps in time (cheer). Full, it lets a song use its Showtime.
BP.cheer = function(d, n){ return this.hype[d % 2] = clamp(this.hype[d % 2] + n, 0, 100); };
BP.canShow = function(w){ var s = this.s[w]; return !!s && !!s.show && s.shows > 0 && !(s.show.id === 'turn' && (s.turned || !s.face)) && this.hype[w % 2] >= 100; };
BP.def = function(mv){ return mv.id === 'hum' ? HUM : M[mv.id]; };
BP.can = function(w, i){
  var s = this.s[w], q = s && s.moves[i]; if (!q || q.left <= 0) return false;
  if (s.v.mute && s.v.mute.id === q.id) return false;
  if (s.v.encore && s.v.encore.id !== q.id) return false;
  if (s.v.last === q.id && !s.v.encore && M[q.id].x === 'once' || M[q.id].x === 'fake' && s.v.did) return false;
  if (s.v.taunt && M[q.id].c === 'X') return false;
  return true;
};
BP.forced = function(w){ var v = this.s[w].v; return v.charge || v.ramp || (v.tired ? { mv:{ id:'hum' }, tired:1 } : null); };
BP.choices = function(w){ var o = [], k; for (k = 0; k < this.s[w].moves.length; k++) if (this.can(w, k)) o.push(k); return o; };
BP.log = function(e){ this.ev.push(e); };
BP.msg = function(s){ this.ev.push({ t:'msg', s:s }); };
BP.hold = function(s, d){                                                  // what may keep it from being knocked out this turn
  if (d < s.hp) return d; if (s.v.held !== this.n) { if (s.v.endure) delete s.v.endure; else if (s.pk.sturdy && !s.dived) s.dived = 1; else return d; s.v.held = this.n; s.v.say = 1; } return s.hp - 1;
};
BP.hurt = function(s, d, why){ d = this.hold(s, Math.min(s.hp, Math.max(1, Math.round(d)))); if (!d) return; s.hp -= d; this.log({ t:'hurt', w:s.pos, d:d, hp:s.hp, why:why }); };
BP.heal = function(s, f, quiet){
  if (this.stage === 'sun') f *= 1.33;
  var d = Math.min(s.max - s.hp, Math.max(1, Math.round(s.max * f))); if (d <= 0) { if (!quiet) this.msg(s.name + ' is already at full HP.'); return; }
  s.hp += d; this.log({ t:'heal', w:s.pos, d:d, hp:s.hp });
};
BP.boost = function(s, k, n){
  var o = s.b[k]; s.b[k] = clamp(o + n, -6, 6); var d = s.b[k] - o;
  if (!d) return this.msg(s.name + '\u2019s ' + STAT[k] + ' won\u2019t go any ' + (n > 0 ? 'higher.' : 'lower.'));
  this.log({ t:'stat', w:s.pos, k:k, n:d }); this.msg(s.name + '\u2019s ' + STAT[k] + (d > 1 ? ' shot up!' : d > 0 ? ' went up!' : d < -1 ? ' dropped sharply!' : ' went down.'));
};
// A song that just lost a turn, or just woke up, is safe from losing the next one: nothing may lock it out for good.
BP.afflict = function(s, st, sure){
  if (st === 'daze') { if (s.v.daze) { if (sure) this.msg(s.name + ' is already dazed.'); return; } s.v.daze = 2 + Math.floor(this.rnd() * 3); this.log({ t:'cond', w:s.pos }); return this.msg(s.name + ' is dazed!'); }
  if (s.cond) { if (sure) this.msg('But it didn\u2019t work.'); return; }
  if (st === 'sleep' && s.v.awake > this.n) { if (sure) this.msg(s.name + ' is wide awake.'); return; }
  s.cond = st; s.turns = st === 'sleep' ? this.roll(75) ? 2 : 1 : 0; this.log({ t:'cond', w:s.pos });
  this.msg(s.name + ({ burn:' got burned!', haunt:' is being haunted!', sleep:' fell asleep!', skip:' started skipping!' })[st]);
};
BP.wake = function(s){ s.cond = null; s.v.awake = this.n + 3; this.log({ t:'cond', w:s.pos }); };
BP.power = function(s, f, mv, q){
  var p = (mv.p != null ? mv.p : q.p) * (1 + .15 * (mv.up || 0)), hit = s.v.hit;
  if (q.x === 'speed') p = clamp(Math.round(55 * this.stat(s, 'spd') / this.stat(f, 'spd')), 30, 130) * (1 + .15 * (mv.up || 0));
  if (q.x === 'low') p *= q.sh ? .5 + 1.4 * (1 - s.hp / s.max) : 1 + 2.8 * (1 - s.hp / s.max);
  if (q.x === 'hex' && (f.cond || f.v.daze)) p *= 2;
  if (q.x === 'revenge' && hit) p *= 2;
  if (q.x === 'sucker') p *= this.first(f) ? 2 : 1;
  if (q.x === 'fresh') p *= .4 + .6 * f.hp / f.max;
  if (q.x === 'facade' && (s.cond || s.v.daze)) p *= 2;
  if (q.x === 'mercy') p *= 1 + 1.3 * (1 - f.hp / f.max);
  if (q.x === 'coin') p *= 3;
  if (q.x === 'brine' && f.hp <= f.max / 2) p *= 2;
  if (q.x === 'early' && !this.after(s, f) || q.x === 'late' && this.after(s, f)) p *= 2;
  if (q.x === 'full') p *= .4 + .6 * s.hp / s.max;
  if (q.x === 'solo' && !this.pal(s.pos) && !this.bench(s.pos % 2).length) p *= 1.4;
  if (q.x === 'duet') p *= 1 + .2 * Math.min(3, this.bench(s.pos % 2).length);
  if (q.x === 'stored') { var up = 0; for (var k in s.b) up += Math.max(0, s.b[k]); p += 20 * Math.min(6, up); }
  if (q.x === 'medley') { var did = 0; for (var z in s.v.used) if (z !== mv.id) did++; p += 20 * Math.min(4, did); }
  if (q.x === 'dream') p *= f.cond === 'sleep' ? 2 : 1;
  if (/^counter/.test(q.x || '')) p = 45;
  if (q.x === 'roll') p *= Math.pow(1.6, Math.min(3, s.v.roll || 0));
  return p;
};
BP.best = function(f, mv){ var b = f.moves.filter(function(z){ return M[z.id].p && z.p; }).sort(function(x, y){ return y.p - x.p; })[0]; return b ? { mv:{ p:b.p * 1.15, ty:b.ty, up:mv.up }, q:{ id:b.id, c:M[b.id].c, p:b.p, t:'peak', fx:[] } } : null; };
BP.after = function(s, f){ return this.busy ? !!this.acted[f.pos] : this.stat(s, 'spd') < this.stat(f, 'spd'); };       // has the other one moved already? Between turns: will it?
BP.first = function(f){ var p = this.plan[f.pos]; return !this.acted[f.pos] && !!p && !!p.mv && !p.tired && this.def(p.mv).c !== 'X'; };   // is it about to attack?
// without luck when avg is set (the foe weighs its moves with it)
BP.damage = function(s, f, mv, q, avg){
  if (q.x === 'cut') return { d:Math.max(1, f.hp * .4), e:1 }; if (q.x === 'mirror') { var z = this.best(f, mv); if (z) { mv = z.mv; q = z.q; } }
  var L = q.c === 'L', p = this.power(s, f, mv, q); if (!p) return { d:0, e:1 };
  var ty = q.id === 'hum' ? null : mv.ty, e = ty ? eff(ty, f.type) : 1;
  var cr = q.x === 'sure' || !avg && (this.roll((q.cr ? 25 : 5) + s.crit) || !!(s.pk.opener && !s.opened));
  var dk = L || q.x === 'other' ? 'grd' : 'spi', by = q.use === 'foe' ? f : s, ak = q.use === 'foe' ? 'pow' : q.use === 'best' ? this.stat(s, 'pow') >= this.stat(s, 'sol') ? 'pow' : 'sol' : uses(q) || 'pow'; if (q.x === 'weak') dk = this.stat(f, 'grd') < this.stat(f, 'spi') ? 'grd' : 'spi'; var A = this.stat(by, ak), D = this.stat(f, dk), thru = q.x === 'pierce';
  if (cr) { A = Math.max(A, by.st[ak] * (ak === 'pow' && by.cond === 'burn' ? .5 : 1)); D = Math.min(D, f.st[dk]); }
  var d = DMG * p * A / D / 50 + 2;
  d *= e * (ty === s.type ? 1.25 : 1) * (cr ? 1.5 : 1);
  var g = this.stage; if (g && ty) { if (g === 'mosh' && ty[0] === 'e' || g === 'candle' && ty[0] === 'c' || g === 'black' && ty[1] === 'd' || g === 'sun' && ty[1] === 'b') d *= 1.5; }
  if (!cr && !thru && f.v['wall' + q.c]) d *= .5; if (f.v.safe === .5 && !thru) d *= .5; if (s.v.rage) d *= 1.25; if (s.v.aim && !q.sh) d *= 2.5; if (q.x === 'dice' && !avg) d *= [.4, .7, 1, 1.3, 1.6][Math.floor(this.rnd() * 5)];
  var k = s.pk; if (k[L ? 'loud' : 'smooth']) d *= 1.15; if (k.multi && parts(mv, q).length > 1) d *= 1.2; if (k.cond && (f.cond || f.v.daze)) d *= 1.25; if (k.low && s.hp < s.max / 3) d *= 1.35; if (k.strong && e > 1) d *= 1.2; if (f.pk.guard) d *= .88;
  if (!avg) d *= .87 + .13 * this.rnd();
  return { d:Math.max(1, d), e:e, cr:cr };
};
var SHARE = { rise:[1, 1.6, 2.4, 3.4, 4.6], words:[1, 1, 1, 1, 1], tick:[1, 1, 1, 1, 1, 1] };
function shares(t, n){
  if (t === 'tick') n = 6; if (t !== 'tick' && t !== 'words' && t !== 'rise') return [1];
  var a = SHARE[t].slice(0, n), s; if (t === 'words') a[n - 1] = 1.6; s = a.reduce(function(x, y){ return x + y; }, 0); return a.map(function(x){ return x / s; });
}
// How a move's damage is split over its hits. The player may set both: mv.at (when each hit lands, in seconds into the clip) and mv.how
// (which hits are the big ones). The total stays the same, so it is a matter of taste and never makes a move stronger.
var HOW = { even:function(){ return 1; }, rise:function(k, n){ return 1 + 2.5 * k / Math.max(1, n - 1); }, first:function(k, n){ return k ? 1 : n + 1; }, last:function(k, n){ return k === n - 1 ? n + 1 : 1; } }, MAXHITS = 6;
function parts(mv, q){
  if (!mv.at || !mv.at.length) return shares(q.t, mv.h || 3);
  var a = mv.at.slice(0, MAXHITS).map(function(_, k, l){ return (HOW[mv.how] || HOW.even)(k, l.length); }), s = a.reduce(function(x, y){ return x + y; }, 0); return a.map(function(x){ return x / s; });
}
// lands a worked-out damage as one or more hits; returns what was dealt
BP.strike = function(s, f, r, q, mv){
  var a = parts(mv, q), n = a.length, all = 0, dr = 0, i, sum = 0, was = 0, tot = Math.max(n, Math.round(r.d));
  q.fx.forEach(function(e){ if (e.dr) dr = e.dr; });
  for (i = 0; i < n; i++) {
    if (f.hp <= 0) break;
    var upto = i === n - 1 ? tot : Math.round(tot * (sum += a[i])), d = Math.max(1, upto - was); was = upto;
    var e = { t:'hit', w:f.pos, by:s.pos, i:i, n:n, e:r.e, cr:r.cr };
    if (f.v.sub && q.x !== 'pierce') { e.sub = 1; e.d = Math.min(d, f.v.sub); f.v.sub -= e.d; if (f.v.sub <= 0) { delete f.v.sub; e.broke = 1; } e.hp = f.hp; this.log(e); continue; }
    d = this.hold(f, Math.min(d, f.hp)); if (!d) continue; f.hp -= d; all += d; e.d = d; e.hp = f.hp;
    if (dr) { var h = Math.min(s.max - s.hp, Math.max(1, Math.round(d * dr))); if (h > 0) { s.hp += h; e.up = h; e.uhp = s.hp; } }
    this.log(e);
  }
  this.cheer(s.pos, 85 * all / f.max + (r.e > 1 ? 6 : 0)); this.cheer(f.pos, 105 * all / f.max);
  if (all) f.v.hit = { d:(f.v.hit ? f.v.hit.d : 0) + all, by:s };
  return all;
};
// can it act at all? Never two lost turns in a row.
BP.ready = function(s, act){
  var v = s.v, me = this, lost = function(t){ delete v.charge; delete v.ramp; delete v.worn; v.lost = me.n; if (t) me.msg(t); return false; }, safe = v.lost === this.n - 1;
  if (act.tired) { delete v.tired; this.msg(s.name + ' has to catch its breath.'); return false; }
  if (s.cond === 'sleep') { if (s.turns-- > 0) return lost(s.name + ' is fast asleep.'); this.wake(s); this.msg(s.name + ' woke up!'); }
  if (v.flinch && !safe) return lost(s.name + ' flinched!');
  if (s.cond === 'skip' && !safe && this.roll(25)) return lost(s.name + ' skipped a beat and lost its turn!');
  if (v.daze) {
    if (--v.daze <= 0) { delete v.daze; delete v.worn; this.log({ t:'cond', w:s.pos }); this.msg(s.name + ' shook off the daze.'); }
    else if (!safe && (v.worn || this.roll(40))) { delete v.worn; lost(s.name + ' is dazed and hit itself!'); this.hurt(s, DMG * 40 * this.stat(s, 'pow') / this.stat(s, 'grd') / 50 + 2, 'daze'); return false; }
  }
  return true;
};
BP.use = function(s, act){
  var w = s.pos, v = s.v, me = this, mv = act.mv, q = this.def(mv); if (!this.ready(s, act)) return;
  var T = this.aim(w, act.t), f = T == null ? null : this.s[T], cont = !!v.charge || !!v.ramp; if (!f) return;
  if (!cont && mv.left != null) mv.left--; if (!cont && q.x === 'fake' && v.did) { this.log({ t:'use', w:w, mv:mv, tm:q.t, to:[T], ok:false }); this.log({ t:'end', w:w }); return this.msg('Too late for that.'); } v.did = 1;
  if (!q.sh) v.last = mv.id; if (q.x !== 'roll') v.roll = 0; if (q.x !== 'protect') v.guardN = 0; if (mv.k != null) s.seen[mv.k] = 1;
  var big = !!q.sh; if (big) { this.hype[w % 2] = 0; s.shows--; }
  if ((q.x === 'fly' || q.x === 'solar') && !v.charge && !(q.x === 'solar' && this.stage === 'sun')) {
    v.charge = { mv:mv, t:T, up:q.x === 'fly' }; this.log({ t:'charge', w:w, mv:mv, up:q.x === 'fly' });
    return this.msg(s.name + (q.x === 'fly' ? ' dives into the crowd and rides up high!' : ' is gathering light...'));
  }
  if (v.charge) { delete v.charge; this.log({ t:'charge', w:w, off:1 }); }
  var many = q.all && this.foes(w).length > 1, to = many ? this.foes(w) : [T], use = { t:'use', w:w, mv:mv, tm:q.t, to:to, ok:true, big:big }; this.log(use);
  // the end of two attacks in a row, landed or not: dazed, and sure to lose the next turn to it
  var worn = function(){ delete v.ramp; if (v.daze) v.daze = Math.max(v.daze, 2); else v.daze = 2; v.worn = 1; me.log({ t:'cond', w:w }); me.msg(s.name + ' wore itself out and is dazed.'); };
  var fail = function(txt){ use.ok = false; me.log({ t:'end', w:w }); me.msg(txt || 'But nothing happened.'); if (q.x === 'rampage' && v.ramp) worn(); if (q.x === 'roll') v.roll = 0; };
  if (/^counter/.test(q.x || '') && v.hit && v.hit.by.pos != null && v.hit.by.hp > 0) { f = v.hit.by; T = f.pos; use.to = to = [T]; }
  var aims = q.c !== 'X' || q.fx.some(function(e){ return e.st || e.dn; }) || /^(leech|encore|mute|poison|taunt|even)$/.test(q.x || '');
  if (aims && q.x !== 'future' && !big) {
    if (!many && f.v.safe === 1 && q.x !== 'pierce') return fail(f.name + ' blocked it!');
    if (!many && f.v.charge && f.v.charge.up) return fail(f.name + ' is up in the air!');
    var ac = v.aim && q.c !== 'X' ? 0 : mv.a != null ? mv.a : q.a;
    if (ac) { var n = s.b.acc; ac *= (n >= 0 ? (3 + n) / 3 : 3 / (3 - n)) * (this.stage === 'black' ? .85 : 1); if (!this.roll(ac)) return fail('It missed!'); }
  }
  var dealt = 0, r = null, had = !!f.v.sub, first = !this.acted[T], combo = false;
  if (q.x === 'future') { this.log({ t:'end', w:w }); if (f.v.future) return this.msg('But one is already on its way.'); f.v.future = { n:3, mv:mv, by:s }; return this.msg(s.name + ' set something in motion...'); }
  if (q.x === 'swap' && !had) { for (var y in f.b) { var h = f.b[y]; f.b[y] = s.b[y]; s.b[y] = h; } }
  var took = false; if (q.x === 'thief' && !had) for (var t0 in f.b) if (f.b[t0] > 0) { s.b[t0] = clamp(s.b[t0] + f.b[t0], -6, 6); f.b[t0] = 0; took = true; }
  var tails = q.x === 'coin' && this.rnd() < .5; if (tails) { this.log({ t:'end', w:w }); this.msg('Tails!'); ['pow', 'sol', 'spd'].forEach(function(k){ me.boost(s, k, 2); }); return; }
  if (q.x === 'smash') { delete f.v.sub; had = false; var wl = f.v.wallL || f.v.wallS; delete f.v.wallL; delete f.v.wallS; }
  if (q.c !== 'X') {
    to.forEach(function(x){
      var g = me.s[x]; if (many && (g.v.safe === 1 || g.v.charge && g.v.charge.up)) return; var one;
      if (q.x === 'ko') one = { d:g.hp, e:1 }; else { one = me.damage(s, g, mv, q); if (/^counter/.test(q.x || '') && v.hit) one.d = Math.max(one.d, v.hit.d * 1.15 * (1 + .15 * (mv.up || 0))); }
      if (many) one.d *= .75; if (v.with === x) { one.d *= 1.2; combo = true; }
      dealt += me.strike(s, g, one, q, mv); if (!r || one.e > r.e) r = one;
    });
    this.log({ t:'end', w:w }); if (!r) return this.msg('It was blocked!');
    if (combo) this.msg('Combo!'); if (q.x === 'coin') this.msg('Heads!'); if (q.x === 'swap' && !had) { this.log({ t:'stat', w:w }); this.msg('They swapped stat changes.'); } if (took) { this.log({ t:'stat', w:w }); this.msg(s.name + ' stole ' + f.name + '\u2019s raised stats.'); } if (r.cr) this.msg('A critical hit!');
    if (wl) this.msg(f.name + '\u2019s walls came down!'); if (!q.sh) delete v.aim;
    if (r.e > 1) this.msg('It\u2019s super effective!'); else if (r.e < 1) this.msg('It\u2019s not very effective...');
    var pal = this.pal(w); if (pal && dealt) pal.v.with = T;                  // the partner's hit on the same song becomes a combo
  } else this.log({ t:'end', w:w });

  if (dealt) { s.opened = 1; if (s.pk.leech) this.heal(s, dealt * .12 / s.max, true); if (f.pk.thorns && s.hp > 0) this.hurt(s, dealt * .2, 'thorns'); if (f.v.spike && s.hp > 0) { this.hurt(s, dealt / 3, 'thorns'); this.msg(s.name + ' got cut on the barbed wire.'); } }
  (v.used = v.used || {})[mv.id] = 1;
  // what follows
  var fx = (q.x === 'wild' ? WILD.map(function(e){ return [me.rnd(), e]; }).sort(function(a, b){ return a[0] - b[0]; }).slice(0, 3).map(function(x){ return x[1]; }) : q.fx).concat(mv.tw && TWIST[mv.tw] ? [TWIST[mv.tw]] : []), with2 = this.pal(w);
  fx.forEach(function(e){
    if (e.ch && !me.roll(e.ch * (s.pk.luck ? 2 : 1))) return;
    if (e.st || e.dn || e.fl || e.rs || e.lc) {
      if (f.hp <= 0) return;
      if (had) { if (q.c === 'X') me.msg('The stand-in took it.'); return; }
      if (e.rs) { for (var z in f.b) f.b[z] = Math.min(0, f.b[z]); me.log({ t:'stat', w:T }); return me.msg(f.name + '\u2019s raised stats are gone.'); }
      if (e.lc) { if (!f.v.leech) { f.v.leech = 1; me.msg('It\u2019s stuck in ' + f.name + '\u2019s head!'); } return; }
      if (e.st) me.afflict(f, e.st, q.c === 'X'); else if (e.dn) me.boost(f, e.dn, -e.n); else if (first && me.roll(e.fl)) f.v.flinch = 1;
      return;
    }
    if (e.rc) { if (dealt) { me.hurt(s, Math.max(1, dealt * e.rc), 'recoil'); me.msg(s.name + ' was hurt by its own noise.'); } return; }
    if (s.hp <= 0) return;
    if (e.end) { v.endure = 1; me.msg(s.name + ' won\u2019t go down easily.'); }
    if (e.cl && (s.cond || v.daze)) { s.cond = null; delete v.daze; me.log({ t:'cond', w:w }); me.msg(s.name + ' shook everything off.'); }
    if (e.sb && !v.sub) { v.sub = Math.floor(s.max / 5); me.log({ t:'sub', w:w }); me.msg('A stand-in takes the stage for ' + s.name + '.'); }
    if (e.up) me.boost(s, e.up, e.n);
    if (e.sdn) me.boost(s, e.sdn, -e.n);
    if (e.hl) { me.heal(s, e.hl, q.c !== 'X'); if (with2 && q.c === 'X') me.heal(with2, e.hl / 2, true); }
    if (e.wl) { if (v['wall' + e.wl]) me.msg('It\u2019s already up.'); else { v['wall' + e.wl] = 5; if (with2) with2.v['wall' + e.wl] = 5; me.msg((e.wl === 'L' ? 'Loud' : 'Smooth') + ' moves do half damage to ' + s.name + (with2 ? ' and ' + with2.name : '') + '.'); } }
    if (e.sg) { if (me.stage === e.sg) me.msg('But nothing changed.'); else { me.stage = e.sg; me.left = 5; me.log({ t:'stage', g:e.sg }); me.msg(STAGE[e.sg].on); } }
  });
  switch (q.x) {
    case 'recharge': if (dealt) v.tired = 1; break;
    case 'rampage':
      if (!v.ramp) v.ramp = { mv:mv, t:T, n:1 };
      else if (--v.ramp.n <= 0) worn();
      break;
    case 'roll': v.roll = (v.roll || 0) + 1; break;
    case 'echo': if (f.hp > 0) f.v.echo = { d:Math.max(1, r.d * .6), n:2 }; break;
    case 'rest': if (s.hp >= s.max) this.msg('It isn\u2019t tired.'); else { s.cond = 'sleep'; s.turns = 2; this.log({ t:'cond', w:w }); this.heal(s, .55); this.msg(s.name + ' fades out and sleeps it off.'); } break;
    case 'protect': v.safe = v.guardN ? .5 : 1; this.msg(s.name + (v.guardN ? ' is still braced: hits do half.' : ' muted everything around it.')); v.guardN = (v.guardN || 0) + 1; break;
    case 'sub': { var c = Math.floor(s.max / 5); if (v.sub) this.msg('A stand-in is already out.'); else if (s.hp <= c) this.msg('Not enough HP left for that.'); else { this.hurt(s, c, 'sub'); v.sub = Math.floor(s.max / 3.5); this.log({ t:'sub', w:w }); this.msg('A stand-in takes the stage for ' + s.name + '.'); } break; }
    case 'leech': if (had) this.msg('The stand-in took it.'); else if (f.v.leech) this.msg('It\u2019s already stuck in there.'); else { f.v.leech = 1; this.msg('It\u2019s stuck in ' + f.name + '\u2019s head!'); } break;
    // Repeating holds for 2 turns and can't be renewed until 3 turns after it ended, so it never locks anyone up. On a song that has not
    // played anything yet, both of these go for the move it is about to use.
    case 'encore': case 'mute': {
      if (f.hp <= 0 || had && q.c !== 'X') break;
      var soon = this.plan[T], id = v0(f.v.last, soon), L = id && f.moves.filter(function(z){ return z.id === id && z.left > 0; })[0], K = q.x;
      if (!L || f.v[K] || f.v['no' + K] >= this.n || (K === 'encore' ? f.v.mute : f.v.encore) || f.moves.filter(function(z){ return z.left > 0; }).length < 2) this.msg('But ' + f.name + ' won\u2019t fall for it.');
      else { f.v[K] = { id:id, n:3 }; this.msg(K === 'encore' ? 'The crowd wants that one again! ' + f.name + ' has to repeat it.' : f.name + '\u2019s last move was cut off!'); } break;
    }
    case 'poison': if (had) this.msg('The stand-in took it.'); else if (f.v.poison) this.msg('It has already swallowed that one.'); else { this.heal(f, .06, true); f.v.poison = { n:4, by:s }; this.msg('So sweet. ' + f.name + ' doesn\u2019t notice a thing.'); } break;
    case 'turn': if (s.face && !s.turned) {
      s.turned = 1; s.type = s.own = s.face.type; s.moves = s.face.moves; var t = {}; KEYS.forEach(function(k){ t[k] = k === 'hp' ? s.st.hp : Math.round(s.st[k] * TURN); }); s.st = geared(t, s.moves); s.cond = null;
      ['daze', 'mute', 'encore', 'ramp', 'charge', 'tired', 'last', 'roll', 'leech', 'poison'].forEach(function(k){ delete v[k]; }); for (var z2 in s.b) s.b[z2] = Math.max(0, s.b[z2]);
      this.log({ t:'turn', w:w, ty:s.type }); this.msg(s.name + ' shows its other face!'); this.heal(s, .25, true);
    } break;
    case 'bind': if (dealt && !had && f.hp > 0 && !f.v.bind) { f.v.bind = 3; this.msg(f.name + ' is caught in the loop!'); } break;
    case 'taunt': if (had) this.msg('The stand-in took it.'); else if (f.v.taunt || f.v.notaunt >= this.n) this.msg('But ' + f.name + ' won\u2019t fall for it.'); else { f.v.taunt = { n:3 }; this.msg(f.name + ' is too angry to do anything but attack!'); } break;
    case 'aim': if (v.aim) this.msg('It\u2019s already wound up.'); else { v.aim = 1; this.msg(s.name + ' is winding up for something big...'); } break;
    case 'spike': if (v.spike) this.msg('It\u2019s already up.'); else { v.spike = 5; this.msg(s.name + ' wraps itself in barbed wire.'); } break;
    case 'even': if (had) this.msg('The stand-in took it.'); else { var mid = (s.hp + f.hp) / 2, up2 = mid - s.hp, dn2 = f.hp - Math.max(1, mid); this.msg('They split what they have left.'); if (dn2 >= 1) this.hurt(f, dn2, 'even'); else if (dn2 <= -1) this.heal(f, -dn2 / f.max, true); if (up2 >= 1) this.heal(s, up2 / s.max, true); else if (up2 <= -1) this.hurt(s, -up2, 'even'); } break;
    case 'wish': if (v.wish) this.msg('One is already ringing.'); else { v.wish = 2; this.msg(s.name + ' lets a note ring out...'); } break;
    case 'shuffle': { var sh = ['pow', 'grd', 'sol', 'spi', 'spd'], a1 = sh.splice(Math.floor(this.rnd() * 5), 1)[0]; this.boost(s, a1, 2); this.boost(s, sh[Math.floor(this.rnd() * 4)], 1); break; }
    case 'haze': [0, 1, 2, 3].forEach(function(x){ var z = me.s[x]; if (z) for (var k in z.b) z.b[k] = 0; }); this.log({ t:'stat', w:0 }); this.msg('All stat changes were wiped.'); break;
    case 'psych': { for (var k in f.b) s.b[k] = f.b[k]; this.log({ t:'stat', w:w }); this.msg(s.name + ' copied the enemy\u2019s stat changes.'); break; }
    case 'type': s.type = mv.ty; this.log({ t:'type', w:w, ty:mv.ty }); this.msg(s.name + ' is now ' + TYPE[mv.ty].n.join(' and ') + '!'); this.boost(s, 'spd', 1); break;
  }
  if (r && f.hp > 0 && f.cond === 'sleep' && dealt && q.x !== 'dream' && this.roll(35)) f.turns = 0;    // a hit can shake it awake
};
function v0(last, soon){ return last && last !== 'hum' ? last : soon && soon.mv && soon.mv.id !== 'hum' && !M[soon.mv.id].sh ? soon.mv.id : null; }
// anyone out of HP leaves the stage; true when the battle is over
BP.fall = function(){
  var me = this; [0, 1, 2, 3].forEach(function(w){ var s = me.s[w]; if (!s) return; if (s.v.say) { delete s.v.say; me.msg(s.name + ' refuses to go down!'); } if (s.hp > 0) return; me.log({ t:'faint', w:w }); me.msg(s.name + ' is out!'); me.off(w); });
  if (this.over == null) [0, 1].forEach(function(d){ if (me.over == null && !me.team[d].some(function(f){ return f.hp > 0; })) me.over = 1 - d; });
  return this.over != null;
};
BP.enter = function(w, f, back){ if (this.s[w]) { this.log({ t:'out', w:w }); this.off(w); } this.put(w, f); this.log({ t:'in', w:w, f:f, hp:f.hp, back:!!back }); };
// Catching: a song on its own that is worn down. The lower its HP the better, and a condition helps.
BP.catchable = function(w){ var f = this.s[w]; return this.wild && this.over == null && w % 2 === 1 && !!f && f.hp > 0 && this.live(1).length === 1 && !this.bench(1).length; };
BP.odds = function(w){ var f = this.s[w], h = f.hp / f.max; return clamp((.08 + .82 * Math.pow(1 - h, 1.25)) * (f.cond === 'sleep' ? 1.5 : f.cond || f.v.daze ? 1.25 : 1) / this.grit, .04, .95); };
BP.act = function(w, a){                                                    // what a place will really do this turn
  var f = this.forced(w); if (f) return { mv:f.mv, t:f.t, tired:f.tired, f:1 }; a = a || {}; var s = this.s[w];
  if (a.sw && this.bench(w % 2).indexOf(a.sw) >= 0) return { sw:a.sw }; if (a.cat != null && w % 2 === 0 && this.catchable(a.cat)) return { cat:a.cat };
  if (a.m === 'show' && this.canShow(w)) return { mv:s.show, t:a.t }; if (a.m != null && this.can(w, a.m)) return { mv:s.moves[a.m], t:a.t };
  return { mv:{ id:'hum', h:3 }, t:a.t };
};
BP.turn = function(acts){
  this.busy = 1; try { return this.play(acts); } finally { this.busy = 0; }
};
BP.play = function(acts){
  this.ev = []; if (this.over != null) return this.ev; this.n++; this.acted = {}; var me = this, P = this.plan = [], who = [];
  [0, 1, 2, 3].forEach(function(w){ var s = me.s[w]; if (!s) return; ['flinch', 'safe', 'hit', 'with'].forEach(function(k){ delete s.v[k]; }); who.push(w); P[w] = me.act(w, acts[w]); });
  if (P[0] && P[2] && P[0].sw && P[0].sw === P[2].sw) P[2] = { mv:{ id:'hum', h:3 } };
  if (P[1] && P[3] && P[1].sw && P[1].sw === P[3].sw) P[3] = { mv:{ id:'hum', h:3 } };
  if (P[0] && P[2] && P[0].cat != null && P[2].cat != null) P[2] = { mv:{ id:'hum', h:3 } };
  var pr = {}, sp = {}, jit = {}; who.forEach(function(w){
    var a = P[w], s = me.s[w], r = 0; if (a.sw) r = 100; else if (a.cat != null) r = 90; else { r = me.def(a.mv).r + (a.mv.up && me.def(a.mv).c === 'X' ? 1 : 0); if (r < 0) r = -1; if (me.n === 1 && s.pk.first) r += 9; }
    pr[w] = r; sp[w] = me.stat(s, 'spd') * (r < 0 ? -1 : 1); jit[w] = me.rnd();                 // among moves that go last, the faster song gets to be the last one
  });
  who.sort(function(a, b){ return pr[b] - pr[a] || sp[b] - sp[a] || jit[a] - jit[b]; });
  for (var i = 0; i < who.length; i++) {
    var w = who[i], s = this.s[w], a = P[w]; if (!s || s.hp <= 0) continue;
    if (a.sw) { this.enter(w, a.sw, true); this.acted[w] = 1; continue; }
    if (a.cat != null) {
      this.acted[w] = 1; if (!this.catchable(a.cat)) continue; var c = this.s[a.cat], p = this.odds(a.cat), ok = this.rnd() < p; this.log({ t:'catch', w:a.cat, by:w, ok:ok, p:p });
      if (ok) { this.caught = c; this.over = 0; this.msg(c.name + ' joins your band!'); return this.ev; }
      this.msg(c.name + (p > .6 ? ' only just got away!' : p > .3 ? ' broke free!' : ' shrugged it off.')); c.v.rage = 2; this.log({ t:'cond', w:a.cat }); continue;
    }
    this.use(s, a); this.acted[w] = 1; if (this.fall()) return this.ev;
  }
  // the end of the turn
  who = [0, 1, 2, 3].filter(function(w){ return me.s[w]; });
  for (var k = 0; k < who.length; k++) {
    s = this.s[who[k]]; if (!s) continue; var v = s.v, other = this.foes(who[k])[0], o = other == null ? null : this.s[other];
    if (v.future && --v.future.n <= 0) { var fu = v.future; delete v.future; this.msg('The delayed hit lands on ' + s.name + '!'); var r = this.damage(fu.by, s, fu.mv, M.prophecy); this.log({ t:'clip', id:fu.by.id, mv:fu.mv }); this.hurt(s, r.d, 'future'); if (r.e > 1) this.msg('It\u2019s super effective!'); }
    if (s.hp > 0 && v.echo && --v.echo.n <= 0) { var ec = v.echo; delete v.echo; this.msg('It comes back around!'); this.hurt(s, ec.d, 'echo'); }
    if (s.hp > 0 && s.cond === 'burn') { this.hurt(s, s.max / 22, 'burn'); this.msg(s.name + ' is hurt by its burn.'); }
    if (s.hp > 0 && s.cond === 'haunt') { s.turns++; this.hurt(s, s.max * Math.min(5, s.turns) / 36, 'haunt'); this.msg('Something is haunting ' + s.name + '.'); }
    if (s.hp > 0 && v.leech) { var h0 = s.hp; this.hurt(s, s.max / 32, 'leech'); this.msg('It\u2019s still stuck in ' + s.name + '\u2019s head.'); if (o && o.hp > 0 && o.hp < o.max) this.heal(o, (h0 - s.hp) / o.max, true); }
    if (s.hp > 0 && v.poison) { var h1 = s.hp, by = v.poison.by; this.hurt(s, s.max / 11, 'poison'); this.msg('Something sweet turns sour inside ' + s.name + '.'); if (by.hp > 0 && by.pos != null && by.hp < by.max) this.heal(by, (h1 - s.hp) / by.max * .6, true); if (--v.poison.n <= 0) delete v.poison; }
    if (s.hp > 0 && v.bind) { this.hurt(s, s.max / 12, 'bind'); this.msg(s.name + ' is stuck in the loop.'); if (--v.bind <= 0) delete v.bind; }
    if (s.hp > 0 && v.wish && --v.wish <= 0) { delete v.wish; this.msg('The long note comes home.'); this.heal(s, .42, true); }
    if (this.fall()) return this.ev; if (!s.hp) continue; if (v.spike && --v.spike <= 0) { delete v.spike; this.msg(s.name + '\u2019s barbed wire falls off.'); }
    if (s.pk.regen && s.hp < s.max) this.heal(s, .03, true); if (v.rage) v.rage--;
    ['encore', 'mute', 'taunt'].forEach(function(z){ if (v[z] && --v[z].n <= 0) { delete v[z]; v['no' + z] = me.n + 3; me.msg(z === 'taunt' ? s.name + ' calmed down.' : z === 'mute' ? s.name + ' can use every move again.' : s.name + ' may choose again.'); } });
    if (v.encore && !s.moves.some(function(z){ return z.id === v.encore.id && z.left > 0; })) delete v.encore;
    ['wallL', 'wallS'].forEach(function(z){ if (v[z] && --v[z] <= 0) { delete v[z]; me.msg((z === 'wallL' ? 'Loud' : 'Smooth') + ' moves do full damage to ' + s.name + ' again.'); } });
  }
  if (this.stage && --this.left <= 0) { this.msg(STAGE[this.stage].off); this.stage = null; this.log({ t:'stage', g:null }); }
  this.open(1).forEach(function(w){ var f = me.next(w); if (f) me.enter(w, f); });
  if (this.n >= 100) { var sum = function(d){ return me.team[d].reduce(function(t, f){ return t + f.hp / f.max; }, 0); }; this.over = sum(0) >= sum(1) ? 0 : 1; this.msg('The crowd has decided!'); }
  return this.ev;
};
// places that need someone new, and sending a song there (after a knockout, no turn lost)
BP.open = function(d){ var n = Math.min(this.out[d], this.live(d).length + this.bench(d).length) - this.live(d).length, me = this, l = []; [d, d + 2].forEach(function(w){ if (l.length < n && !me.s[w] && (w < 2 || me.out[d] > 1)) l.push(w); }); return l; };
BP.send = function(w, f){ this.ev = []; if (this.over == null && !this.s[w] && this.bench(w % 2).indexOf(f) >= 0) this.enter(w, f); return this.ev; };

// ---------------- the other side's choices ----------------
BP.fit = function(f, w){ var me = this, l = this.foes(w); return l.reduce(function(t, x){ var o = me.s[x]; return t + eff(f.own, o.type) - eff(o.own, f.own); }, 0) / (l.length || 1) + f.hp / f.max * .5; };
BP.next = function(w){ var me = this; return this.bench(w % 2).sort(function(a, b){ return (a.wait || 0) - (b.wait || 0) || me.fit(b, w) - me.fit(a, w); })[0] || null; };
// What each move on each target is worth right now, then one of the best. skill 0 to 1: how sharply it prefers the best. swap: may it change songs?
BP.choose = function(w, skill, swap){
  var me = this, s = this.s[w], foes = this.foes(w); if (!s || !foes.length || this.forced(w)) return {};
  if (swap && !s.v.charge) { var b = this.next(w); if (b && !b.wait && s.hp > s.max * .25 && this.fit(b, w) - this.fit(s, w) > .75 && this.roll(20 + 45 * skill) && !(s.v.came > this.n - 3)) return { sw:b }; }
  var life = s.hp / s.max, show = this.canShow(w) && this.roll(75), o = [];
  (show ? ['show'] : this.choices(w)).forEach(function(i){ (foes.length > 1 && !(i !== 'show' && M[s.moves[i].id].all) ? foes : [foes[0]]).forEach(function(t){ o.push([i, t]); }); }); if (!o.length) return {};
  var sc = o.map(function(c){
    var mv = c[0] === 'show' ? s.show : s.moves[c[0]], f = me.s[c[1]], q = M[mv.id], a = (mv.a || 100) / 100, x = 0, d, his = f.hp / f.max;
    if (q.c !== 'X') {
      if (q.x === 'ko') return .3; if (/^counter/.test(q.x || '')) return .35;
      d = me.damage(s, f, mv, q, true).d / f.hp; if (q.x === 'revenge') d *= 1.6; if (q.x === 'coin') d *= .6; x = Math.min(1.15, d) * a; if (d >= 1) x += .5 * a + (q.r > 0 ? .3 : 0); if (q.all && foes.length > 1) x *= 1.5;
      if (q.x === 'fly' || q.x === 'solar' && me.stage !== 'sun' || q.x === 'recharge') x *= .65;
      if (q.x === 'future') x = f.v.future ? 0 : x * .7;
      q.fx.forEach(function(e){ if (e.dr) x += (1 - life) * .25; if (e.rc && life < .25) x *= .6; if (e.st && !f.cond) x += .06; });
      return x;
    }
    q.fx.forEach(function(e){
      if (e.st) x += e.st === 'daze' ? (f.v.daze ? 0 : .3) : f.cond || f.v.sub ? 0 : ({ sleep:.45, haunt:.4, burn:.32, skip:.32 })[e.st] * (.4 + his * .6);
      if (e.up) x += s.b[e.up] >= 2 ? .02 : (e.up === 'spd' ? .07 : .14) * e.n * life;
      if (e.dn) x += f.b[e.dn] <= -2 ? .02 : .1 * e.n * his;
      if (e.hl) x += life < .7 ? (1 - life) * .8 : 0;
      if (e.sb) x += s.v.sub ? 0 : .22; if (e.end) x += life < .5 ? .15 : 0;
      if (e.wl) x += s.v['wall' + e.wl] ? 0 : .22 * life;
      if (e.sg) x += me.stage === e.sg ? 0 : .2 * life;
    });
    if (q.x === 'rest') x = life < .35 ? .6 : 0;
    if (q.x === 'protect') x = s.v.guardN ? .03 : (f.v.charge ? .8 : .12);
    if (q.x === 'sub') x = s.v.sub || life < .4 ? 0 : .22;
    if (q.x === 'leech') x = f.v.leech || f.v.sub ? 0 : .35 * (.4 + his * .6);
    if (q.x === 'poison') x = f.v.poison || f.v.sub ? 0 : .6 * (.4 + his * .6);
    if (q.x === 'encore') x = f.v.encore || f.v.noencore >= me.n || !f.v.last ? 0 : (M[f.v.last] && M[f.v.last].c === 'X' ? .35 : .1);
    if (q.x === 'mute') x = f.v.mute || f.v.nomute >= me.n || !f.v.last ? 0 : .2 + (q.fx.length ? .12 * his : 0);
    if (q.x === 'haze') { for (var k in f.b) x += (f.b[k] - s.b[k]) * .1; x = Math.max(0, x); }
    if (q.x === 'psych') { for (var z in f.b) x += Math.max(0, f.b[z] - s.b[z]) * .14; }
    if (q.x === 'type') x = s.type === mv.ty ? .05 : .15;
    if (q.x === 'taunt') x = f.v.taunt || f.v.notaunt >= me.n || f.v.sub ? 0 : f.moves.filter(function(z){ return s.seen && M[z.id].c === 'X'; }).length * .1 * his;
    if (q.x === 'aim') x = s.v.aim ? 0 : .34 * life; if (q.x === 'spike') x = s.v.spike ? 0 : .3 * life; if (q.x === 'shuffle') x = .24 * life;
    if (q.x === 'even') x = f.v.sub ? 0 : Math.max(0, (f.hp - s.hp) / 2 / s.max + (f.hp - s.hp) / 2 / f.max); if (q.x === 'wish') x = s.v.wish || life > .75 ? 0 : .3;
    return x * a;
  });
  var pw = 1.5 + 5 * (skill == null ? .6 : skill), t = 0, k; sc = sc.map(function(x){ x = Math.pow(Math.max(.01, x), pw); t += x; return x; });
  var r = this.rnd() * t; for (k = 0; k < sc.length; k++) { r -= sc[k]; if (r <= 0) break; } var c = o[Math.min(k, o.length - 1)]; return { m:c[0], t:c[1] };
};

var API = { SHOWS:SHOWS, FACES:FACES, split:split, PERKS:PERKS, perked:perked, kind:kind, parts:parts, HOW:HOW, MAXHITS:MAXHITS, M:M, HUM:HUM, ALL:ALL, TYPE:TYPE, LOOP:LOOP, STAT:STAT, COND:COND, STAGE:STAGE, TWIST:TWIST, MOODS:MOODS, KEYS:KEYS, eff:eff, typeOf:typeOf, fxText:fxText, hash:hash, clamp:clamp, WHY:WHY,
  WHENT:WHENT, rank:rank, make:make, learnable:learnable, moveset:moveset, stats:stats, suits:suits, geared:geared, uses:uses, buddy:buddy, Battle:Battle };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Beats = API;
})(this);
