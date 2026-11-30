/* Obby Builder: THE PROTAGONIST, rebuilt from scratch on the fighter kit (fkit.js).
 *
 * A young hero with a sword and the AEGIS, a round shield he can block with or throw. Every move is new; he keeps his
 * original look (blue body, gold belt and cape, big eyes, glowing blade), now posed and animated through every move.
 *
 * MOVES: S + a direction, on the ground and in the air (8 slots), plus his DASH (a 9th slot). Each slot has
 * 4 moves to pick from in Upgrades, and they do different jobs: damage, ranged, movement, control, and in every
 * slot one HEAVY move (a long windup that pays off in damage, reach or distance). Hold S to power any of them up.
 *  - HIT-CANCEL: once a move lands, you can cancel it straight into any other move (or a jump or a dash). Combos
 *    are yours to make. A hit counter shows how long the string is.
 *  - FORMS (F, or the form button, cycles them; Aegis and Blitz are unlocked in the Skill Tree):
 *      🗡️ SWORD  his moveset above (4 choices per slot).
 *      🛡️ AEGIS  slower and heavier shield moves, one of them the Aegis throw (it ricochets off foes and walls and
 *               flies home). ↓ + S is BULWARK, his parry: a hit in its first moment is a PERFECT PARRY (time stops, a
 *               shockwave, he steps behind the attacker and cuts them); after that it blocks, a Guard pip a block.
 *      ⚡ BLITZ  fully melee: every attack charges him forward, and they come out much faster than in the other forms
 *               (any Blitz move cancels into the next).
 *  - HYPE (from Hero Level 5): hits, parries and taking a punch fill it. Full = K (or ⭐) for CLIMAX: a golden
 *    power-up (harder hits, faster windups, free dashes). From Level 10, K again during Climax = FINAL CHAPTER.
 *
 *  - FULL CHARGE: holding S all the way lets loose a special of its own for that direction (ground and air), and each
 *    form has its own 8 (Sword: Star Blade, Legend Rush...; Aegis: Aegis Wall, Titan Throw...; Blitz: Thousand Cuts...).
 *
 * LEVELS 1-30 (XP from beating levels as him, defeating foes, or spending coins): every level gives 2 ⭐ Stars (4 on
 * every 5th) to spend on moves (1 Star, a heavy 2) and in the SKILL TREE (5 branches: Hero, Sword, Aegis, Blitz, Hype).
 */
(function () {
  'use strict';
  const FK = window.FKit; if (!FK) return;
  const ID = 'cb_protagonist';
  const { ex, ey, pcx, pcy } = FK;
  // his original look: a blue capsule body with a gold belt and cape, a round head with big eyes, short legs, a glowing blade
  const C_BODY = '#5b6fe6', C_BODY2 = '#4352c4', C_TRIM = '#ffd700', C_LEGS = '#33395e', C_SKIN = '#f0c8a0', C_PUPIL = '#1d2133',
    C_BLADE = '#fff4c2', C_GUARD = '#9a9aa8', C_HILT = '#6b5638', C_GOLD = '#ffd166', C_GOLD2 = '#ff9f1c', C_EDGE = '#9fd8ff',
    C_SHIELD = '#3b4fd0', C_SHIELD2 = '#23307e', C_RED = '#ff5d5d', C_BLITZ = '#ffb02e';
  const U = 30, pose = FK.pose;

  // ------------------------------------------------------------------ poses (0 = straight down, + swings forward)
  const PO = {
    idle:   pose({ y: 0.2, lean: 0.05, aF: [0.55, 0.7], aB: [-0.25, 0.5], lF: [0.22, -0.12], lB: [-0.22, -0.08] }),
    jump:   pose({ y: -0.4, lean: -0.05, aF: [1.2, 0.6], aB: [-0.6, 0.6], lF: [0.7, -1.2], lB: [-0.2, -0.5] }),
    fall:   pose({ lean: 0.05, aF: [1.6, 0.4], aB: [-1.0, 0.5], lF: [0.4, -0.5], lB: [-0.4, -0.3] }),
    wind:   pose({ y: 0.6, lean: -0.2, head: -0.1, aF: [-2.5, 0.3], aB: [0.8, 0.6], lF: [0.5, -0.3], lB: [-0.6, -0.1] }),
    cut:    pose({ y: 0.6, lean: 0.35, aF: [1.65, 0.05], aB: [-0.6, 0.6], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    cut2:   pose({ y: 0.6, lean: 0.2, aF: [0.6, 1.2], aB: [-0.5, 0.5], lF: [0.7, -0.3], lB: [-0.6, -0.1] }),
    over:   pose({ y: 0, lean: -0.25, head: -0.2, aF: [3.4, 0.2], aB: [2.2, 0.4], lF: [0.3, -0.2], lB: [-0.4, -0.1] }),
    slam:   pose({ y: 3, lean: 0.7, head: 0.2, aF: [1.0, 0.2], aB: [0.6, 0.5], lF: [1.0, -1.0], lB: [-0.8, -0.3] }),
    rise:   pose({ y: -0.8, lean: -0.2, aF: [3.0, -0.1], aB: [-0.8, 0.5], lF: [0.5, -1.2], lB: [-0.3, -0.3] }),
    thrust: pose({ y: 1, lean: 0.45, aF: [1.57, 0], aB: [-0.9, 0.4], lF: [1.0, -0.5], lB: [-0.9, 0] }),
    crouch: pose({ y: 6, lean: 0.45, aF: [1.4, 0.1], aB: [-0.4, 0.6], lF: [1.4, -2.3], lB: [-0.3, -1.8] }),
    guard:  pose({ y: 1.2, lean: 0.12, aF: [0.3, 1.1], aB: [1.5, 0.9], lF: [0.5, -0.4], lB: [-0.5, -0.2] }),
    throwW: pose({ y: 0.6, lean: -0.25, aF: [0.4, 0.8], aB: [-2.4, 0.6], lF: [0.5, -0.3], lB: [-0.6, -0.1] }),
    throwR: pose({ y: 0.6, lean: 0.4, aF: [0.2, 0.8], aB: [1.8, 0.0], lF: [0.8, -0.4], lB: [-0.7, -0.1] }),
    cast:   pose({ y: 0.6, lean: 0.3, aF: [1.8, -0.1], aB: [-0.6, 0.6], lF: [0.7, -0.3], lB: [-0.6, -0.1] }),
    upCast: pose({ y: 0, lean: -0.1, aF: [2.9, 0], aB: [-0.6, 0.6], lF: [0.3, -0.2], lB: [-0.3, -0.1] }),
    dive:   pose({ y: -1, lean: 0, aF: [0.05, 0], aB: [-0.3, 0.4], lF: [0.2, -0.4], lB: [-0.2, -0.6] }),
    spin:   pose({ y: 0, lean: 0, aF: [1.57, 0], aB: [-1.57, 0], lF: [0.4, -0.5], lB: [-0.4, -0.5] }),
    load:   pose({ y: 3.5, lean: 0.5, aF: [-1.8, 0.5], aB: [1.2, 0.8], lF: [1.0, -1.8], lB: [-0.4, -1.0] }),
    dash:   pose({ y: 0.8, lean: 0.6, aF: [-1.2, 0.2], aB: [-1.0, 0.3], lF: [0.9, -0.6], lB: [-1.1, -0.2] }),
    charge: pose({ y: 1, lean: 0.55, aF: [-0.6, 0.5], aB: [1.6, 0.4], lF: [1.1, -0.8], lB: [-1.0, -0.2] }),
    point:  pose({ y: 0.2, lean: -0.1, aF: [3.1, 0], aB: [-0.5, 0.6], lF: [0.3, -0.2], lB: [-0.3, -0.1] }),
    stagger:pose({ y: 1.5, lean: -0.4, head: -0.3, aF: [0.9, 0.9], aB: [-0.9, 0.8], lF: [0.6, -0.6], lB: [-0.4, -0.3] }),
    hiCut:  pose({ y: 0.2, lean: -0.15, head: -0.1, aF: [2.9, 0.15], aB: [-0.5, 0.6], lF: [0.5, -0.3], lB: [-0.5, -0.1] }),   // blade raised high
    loCut:  pose({ y: 1.2, lean: 0.45, aF: [0.75, 0.25], aB: [-0.8, 0.5], lF: [0.9, -0.5], lB: [-0.8, -0.1] }),       // blade cut down low in front
    hero:   pose({ y: 0, lean: -0.08, head: -0.15, aF: [3.0, 0.1], aB: [-0.4, 0.5], lF: [0.3, -0.1], lB: [-0.35, -0.05] }),
  };

  // the blade's angle in each pose (sw). Standing, running and in the air he holds it upright at his side, as he always did
  const SW = { idle: 3.25, jump: 2.75, fall: 2.3, guard: 1.9, stagger: 2.6, hero: 3.15, throwW: 2.9, throwR: 2.4 };
  for (const k in PO) PO[k].sw = SW[k] != null ? SW[k] : PO[k].aF[0] + PO[k].aF[1];

  // ------------------------------------------------------------------ the move list: 9 slots x 4 choices
  // role: what it is for. Heavy moves have W (their windup in seconds) and pay off big.
  const ROLE = { DMG: ['DAMAGE', '#ff7a59'], RNG: ['RANGED', '#7cdbff'], MOV: ['MOVEMENT', '#8dff8a'], CTL: ['CONTROL', '#d6a8ff'], HVY: ['HEAVY', '#ffd166'] };
  const SLOTS = [
    { k: 'ground_neutral', label: 'Ground · S' }, { k: 'ground_side', label: 'Ground · ← / → + S' },
    { k: 'ground_up', label: 'Ground · ↑ + S' }, { k: 'ground_down', label: 'Ground · ↓ + S' },
    { k: 'air_neutral', label: 'Air · S' }, { k: 'air_side', label: 'Air · ← / → + S' },
    { k: 'air_up', label: 'Air · ↑ + S' }, { k: 'air_down', label: 'Air · ↓ + S' },
    { k: 'dash', label: 'Dash' },
  ];
  const OPT = {
    ground_neutral: [
      { id: 'edge', seq: 'edge', name: 'Edge Rush', icon: '🗡️', role: 'DMG', cost: 0, desc: 'A 3-hit sword string (keep pressing). The third cut lifts them up for an air chase.' },
      { id: 'crescent', seq: 'crescent', name: 'Crescent Wave', icon: '🌙', role: 'RNG', cost: 1, desc: 'Swings a crescent of light that flies 9 tiles and cuts through everyone in its path.' },
      { id: 'riposte', seq: 'riposte', name: 'Riposte', icon: '⚔️', role: 'CTL', cost: 1, desc: 'A counter stance. If anything hits him during it, he slips behind them and cuts them, leaving them dazed.' },
      { id: 'sunder', seq: 'sunder', name: 'Sundering Blade', icon: '🔱', role: 'HVY', cost: 2, W: 0.55, desc: 'Long windup, then a giant overhead cleave 5 tiles long with a fissure past the tip. Huge damage.' },
    ],
    ground_side: [
      { id: 'lunge', seq: 'lunge', name: 'Lunge', icon: '➡️', role: 'MOV', cost: 0, desc: 'A fast forward stab that carries him 3 tiles.' },
      { id: 'hook', seq: 'hook', name: 'Chain Hook', icon: '⛓️', role: 'CTL', cost: 1, lag: 0.3, recharge: 1.2, noCancel: true, desc: 'Throws a chain 7 tiles. Hooks a foe and yanks them to him, or hooks a wall and pulls him there.' },
      { id: 'flash', seq: 'flash', name: 'Flash Step', icon: '⚡', role: 'MOV', cost: 1, desc: 'Blinks 5 tiles straight through foes. A beat later, everyone he passed is cut.' },
      { id: 'meteor', seq: 'meteor', name: 'Meteor Charge', icon: '☄️', role: 'HVY', cost: 2, W: 0.5, desc: 'Long windup, then rockets 10 tiles behind the Aegis, carrying foes. Slamming them into a wall hits even harder.' },
    ],
    ground_up: [
      { id: 'rising', seq: 'rising', name: 'Rising Slash', icon: '⤴️', role: 'DMG', cost: 0, desc: 'An uppercut that launches them and hops him after them.' },
      { id: 'volley', seq: 'volley', name: 'Skyward Volley', icon: '🎇', role: 'RNG', cost: 1, desc: 'Fires three blades of light up in a fan. Anti-air.' },
      { id: 'updraft', seq: 'updraft', name: 'Updraft', icon: '🌀', role: 'MOV', cost: 1, desc: 'A spinning leap, far higher than a jump, cutting everything on the way up.' },
      { id: 'dawn', seq: 'dawn', name: 'Pillar of Dawn', icon: '🌅', role: 'HVY', cost: 2, W: 0.6, desc: 'Long windup, then a pillar of light erupts under the nearest foe up to 8 tiles ahead and launches them.' },
    ],
    ground_down: [
      { id: 'sweep', seq: 'sweep', name: 'Low Sweep', icon: '🦵', role: 'CTL', cost: 0, desc: 'Sweeps their legs: pops them up, dazed, ready for a follow-up.' },
      { id: 'gwave', seq: 'gwave', name: 'Ground Wave', icon: '〰️', role: 'RNG', cost: 1, desc: 'Stabs the floor: a shockwave runs 8 tiles along the ground and pops up what it hits.' },
      { id: 'bladespin', seq: 'bladespin', name: 'Bladespin', icon: '🌪️', role: 'DMG', cost: 1, desc: 'Spins with the sword out: many hits all round, then flings them away.' },
      { id: 'quake', seq: 'quake', name: 'Earthbreaker', icon: '💥', role: 'HVY', cost: 2, W: 0.6, desc: 'Long windup, then a slam that cracks the floor 4.5 tiles each way and stuns everyone on it.' },
    ],
    air_neutral: [
      { id: 'skyspin', seq: 'skyspin', name: 'Sky Spin', icon: '🌀', role: 'DMG', cost: 0, desc: 'A spinning slash all round him, several hits.' },
      { id: 'aircres', seq: 'aircres', name: 'Air Crescent', icon: '🌙', role: 'RNG', cost: 1, desc: 'Fires a crescent down and forward from the air.' },
      { id: 'airstep', seq: 'airstep', name: 'Air Step', icon: '👟', role: 'MOV', cost: 1, once: 'airStep', desc: 'Kicks off the air with a slash under his feet: an extra jump. Once per jump (comes back on a hit).' },
      { id: 'wheel', seq: 'wheel', name: 'Starfall Wheel', icon: '🎡', role: 'HVY', cost: 2, W: 0.4, desc: 'Hangs for a long windup, then rolls forward as a wheel of blades: many hits, a big finish.' },
    ],
    air_side: [
      { id: 'airlunge', seq: 'airlunge', name: 'Air Lunge', icon: '➡️', role: 'MOV', cost: 0, once: 'airSide', desc: 'Dashes 4 tiles across the air, sword first. Once per jump: gets him back over gaps.' },
      { id: 'javelin', seq: 'javelin', name: 'Javelin Edge', icon: '🏹', role: 'RNG', cost: 1, desc: 'Throws a spectral sword 11 tiles. It pins the first foe in place.' },
      { id: 'twinfang', seq: 'twinfang', name: 'Twin Fang', icon: '✂️', role: 'DMG', cost: 1, desc: 'Two quick cuts in front, the second knocks them away.' },
      { id: 'comet', seq: 'comet', name: 'Comet Drive', icon: '☄️', role: 'HVY', cost: 2, W: 0.45, desc: 'Hangs, winds up, then dives 8 tiles forward and down, carrying foes and exploding on landing.' },
    ],
    air_up: [
      { id: 'ascend', seq: 'ascend', name: 'Ascending Edge', icon: '⬆️', role: 'MOV', cost: 0, once: 'airUp', desc: 'A rising slash that lifts him high. His recovery. Once per jump.' },
      { id: 'spears', seq: 'spears', name: 'Heaven Spears', icon: '🗼', role: 'RNG', cost: 1, desc: 'Fires three blades straight up.' },
      { id: 'wing', seq: 'wing', name: 'Wing Step', icon: '🪽', role: 'MOV', cost: 1, once: 'airUp', desc: 'A second jump that floats him for a moment and gives his Air ←/→ move back. Once per jump.' },
      { id: 'sun', seq: 'sun', name: 'Rising Sun', icon: '🌞', role: 'HVY', cost: 2, W: 0.45, once: 'airUp', desc: 'Winds up, then rockets 8 tiles straight up in a column of flame, carrying foes with him.' },
    ],
    air_down: [
      { id: 'plunge', seq: 'plunge', name: 'Plunge', icon: '⬇️', role: 'DMG', cost: 0, desc: 'Dives sword-first: spikes them down and bounces him back up.' },
      { id: 'rain', seq: 'rain', name: 'Blade Rain', icon: '🌧️', role: 'RNG', cost: 1, desc: 'Fires five blades down in a fan.' },
      { id: 'pogo', seq: 'pogo', name: 'Pogo Edge', icon: '🦘', role: 'MOV', cost: 1, desc: 'A short stab down. Hitting a foe or the floor bounces him high and gives his air moves back.' },
      { id: 'cata', seq: 'cata', name: 'Cataclysm Drop', icon: '🌋', role: 'HVY', cost: 2, W: 0.5, desc: 'Rises, winds up, then plummets: spikes everything below and leaves a crater 5 tiles wide.' },
    ],
    dash: [
      { id: 'bdash', seq: 'bdash', name: 'Blade Dash', icon: '💫', role: 'DMG', cost: 0, desc: 'Dashes (↑ / ↓ to aim) and cuts everything he passes.' },
      { id: 'blink', seq: 'blink', name: 'Blink', icon: '✨', role: 'MOV', cost: 1, cd: 0.3, desc: 'Teleports 4.5 tiles (↑ / ↓ to aim). Untouchable for a moment, quick to come back.' },
      { id: 'ghost', seq: 'ghost', name: 'Afterimage', icon: '👥', role: 'CTL', cost: 1, desc: 'Dashes away and leaves an afterimage that bursts a moment later, stunning everyone near it.' },
      { id: 'light', seq: 'light', name: 'Lightspeed', icon: '🌠', role: 'HVY', cost: 2, W: 0.3, cd: 1.0, desc: 'Gathers light, then crosses 11 tiles in an instant. Everyone on the line is cut hard.' },
    ],
  };
  const optList = slot => OPT[slot] || [];
  // ------------------------------------------------------------------ the three forms (F cycles them)
  const FORMS = ['sword', 'aegis', 'blitz'];
  const FORM_INFO = {
    sword: { icon: '🗡️', name: 'SWORD FORM', short: 'SWORD', c: C_EDGE },
    aegis: { icon: '🛡️', name: 'AEGIS FORM', short: 'AEGIS', c: '#7cdbff' },
    blitz: { icon: '⚡', name: 'BLITZ FORM', short: 'BLITZ', c: C_BLITZ },
  };
  const FORM_DESC = {
    sword: 'His moveset: 4 moves to choose from in every slot (Skill Tree → Moves).',
    aegis: 'Slower and heavier shield moves, the Aegis throw among them. ↓ + S is BULWARK, his parry: a hit in its first moment is a PERFECT PARRY, after that it blocks (a Guard pip a block).',
    blitz: 'Lightning. Fully melee and the quickest form: blinks behind foes, leaves afterimages and zapping trails, and any Blitz move cancels into the next. Every hit builds STATIC: at 5, the next move is OVERLOADED and calls a bolt down on everything it hits.',
  };
  // the Aegis and Blitz forms have one fixed move per slot (the dash stays his equipped dash)
  const FORM_MOVES = {
    aegis: {
      ground_neutral: { seq: 'bash', name: 'Aegis Ram', icon: '🛡️', desc: 'Winds up behind the shield and rams forward; the impact sends a shockwave cone on ahead.' },
      ground_side: { seq: 'toss', name: 'Aegis Throw', icon: '🥏', desc: 'Throws the Aegis (↑ / ↓ to aim). It ricochets off foes AND walls, hitting harder and glowing brighter with every bounce, then flies home. Catch it after 3+ bounces for a TRICK SHOT: the next throw starts big. Again to call it back.' },
      ground_up: { seq: 'rguard', name: 'Aegis Geyser', icon: '⛲', desc: 'An uppercut behind the shield as a geyser of blue light erupts above him; blocks on the way up.' },
      ground_down: { seq: 'bulwark', name: 'Bulwark', icon: '🧱', lag: 0.35, noCancel: true, desc: 'His parry. Plants the shield in a barrier dome: a hit in the first moment is a PERFECT PARRY (time stops, a shockwave throws everyone back, and he steps behind the attacker and cuts them); after that it blocks (a Guard pip a block). Then a short recovery.' },
      air_neutral: { seq: 'aspin', name: 'Aegis Orbit', icon: '💫', desc: 'The shield leaves his hand and circles him in a widening ring, hitting all round (and blocking).' },
      air_side: { seq: 'surf', name: 'Shield Surf', icon: '🏄', desc: 'Rides the shield down and forward, carrying foes; the landing sends a wave on ahead.' },
      air_up: { seq: 'canopy', name: 'Canopy', icon: '🚁', once: 'airUp', desc: 'The shield spins overhead like a rotor: lifts him, then floats him down blocking from above. Once per jump.' },
      air_down: { seq: 'ameteor', name: 'Aegis Comet', icon: '☄️', desc: 'A blue comet straight down: spikes what is below, and the landing throws waves out both ways.' },
    },
    blitz: {
      ground_neutral: { seq: 'phantom', name: 'Phantom Strike', icon: '👻', desc: 'Blinks to the nearest foe and comes out BEHIND them with a cut.' },
      ground_side: { seq: 'echo', name: 'Echo Rush', icon: '💨', desc: 'A dash cut, then two afterimages replay it along his path a beat later.' },
      ground_up: { seq: 'chaser', name: 'Lightning Chaser', icon: '⚡', desc: 'An uppercut, then he teleports up beside whoever he launched.' },
      ground_down: { seq: 'staticslide', name: 'Static Slide', icon: '🛷', desc: 'Slides in low and leaves a crackling trail that keeps zapping whoever steps on it.' },
      air_neutral: { seq: 'chainarc', name: 'Chain Arc', icon: '🌩️', desc: 'A crackling spin; its lightning jumps from each foe it hits to two more.' },
      air_side: { seq: 'flashcut', name: 'Flash Cut', icon: '✴️', once: 'airSide', desc: 'Blinks 4 tiles through the air; everyone he passed is cut a moment later. Once per jump.' },
      air_up: { seq: 'boltstep', name: 'Bolt Step', icon: '⤴️', once: 'airUp', desc: 'Teleports up and forward; lightning bursts where he was. Once per jump.' },
      air_down: { seq: 'skyfall', name: 'Skyfall', icon: '🌧️', desc: 'Teleports straight down onto the floor (or a foe) below and strikes with lightning.' },
    },
  };
  // hold S all the way: each direction has its own special, on the ground and in the air, different in every form
  const CHARGED = {
    sword: {
      ground_neutral: { seq: 'starblade', name: 'Star Blade', icon: '🌟', desc: 'A giant sword of light slams down in front of him.' },
      ground_side: { seq: 'legendrush', name: 'Legend Rush', icon: '⚔️', desc: 'Tears 6 tiles forward carrying foes through five cuts, then launches them.' },
      ground_up: { seq: 'skybreaker', name: 'Skybreaker', icon: '🌪️', desc: 'A spinning rise that drags foes up with him, then smashes them back down.' },
      ground_down: { seq: 'oathcircle', name: 'Oath Circle', icon: '⭕', desc: 'Plants the sword: blades of light burst from the floor all round him.' },
      air_neutral: { seq: 'starburst', name: 'Starburst', icon: '✴️', desc: 'Eight blades of light fly out in every direction.' },
      air_side: { seq: 'meteorlance', name: 'Meteor Lance', icon: '🔆', desc: 'A lance of light shoots 10 tiles straight ahead.' },
      air_up: { seq: 'ascension', name: 'Ascension', icon: '🕊️', desc: 'Rises on a column of light that hits everything above and below him.' },
      air_down: { seq: 'judgment', name: 'Judgment', icon: '⚖️', desc: 'Five swords of light rain down in a line ahead.' },
    },
    aegis: {
      ground_neutral: { seq: 'aegiswall', name: 'Aegis Wall', icon: '🧱', desc: 'A wall of light in front for 2.5 s: it shoves foes away and keeps them out.' },
      ground_side: { seq: 'titanthrow', name: 'Titan Throw', icon: '🛡️', desc: 'Hurls a giant Aegis that ploughs through everything and comes back.' },
      ground_up: { seq: 'skyfortress', name: 'Sky Fortress', icon: '🏰', desc: 'A dome of shield overhead blocks everything, then bursts upward.' },
      ground_down: { seq: 'earthseal', name: 'Earth Seal', icon: '🌊', desc: 'Slams the shield: shockwaves run along the floor both ways and stun.' },
      air_neutral: { seq: 'aegisnova', name: 'Aegis Nova', icon: '💥', desc: 'The shield flares: blocks, and blasts away everything near.' },
      air_side: { seq: 'cometshield', name: 'Comet Shield', icon: '☄️', desc: 'Flies 8 tiles shield-first, carrying foes; into a wall hits much harder.' },
      air_up: { seq: 'guardianwings', name: 'Guardian Wings', icon: '🪽', desc: 'Soars up and hovers with the shield overhead, blocking everything.' },
      air_down: { seq: 'aegisimpact', name: 'Aegis Impact', icon: '🌋', desc: 'Plunges shield-first: the landing craters the floor 5 tiles each way.' },
    },
    blitz: {
      ground_neutral: { seq: 'thousandcuts', name: 'Thousand Cuts', icon: '🗡️', desc: 'A blur of a dozen cuts in front, then one that sends them flying.' },
      ground_side: { seq: 'zigzag', name: 'Lightning Dash', icon: '⚡', desc: 'Three zigzag dashes, cutting everything on each line.' },
      ground_up: { seq: 'thunderup', name: 'Thunder Uppercut', icon: '🌩️', desc: 'An uppercut, and a lightning bolt from the sky on whoever is in front.' },
      ground_down: { seq: 'stormspin', name: 'Storm Spin', icon: '🌀', desc: 'A spinning storm of cuts that drags foes in, then throws them out.' },
      air_neutral: { seq: 'voltflurry', name: 'Volt Flurry', icon: '✨', desc: 'Hangs in the air throwing ten quick cuts.' },
      air_side: { seq: 'breaker', name: 'Blitz Breaker', icon: '↔️', desc: 'A lightning dash; hitting someone bounces him into a second dash back through them.' },
      air_up: { seq: 'risingbolt', name: 'Rising Bolt', icon: '⬆️', desc: 'Shoots straight up as a bolt of lightning.' },
      air_down: { seq: 'thunderclap', name: 'Thunderclap Dive', icon: '🌧️', desc: 'Dives down and forward; lightning strikes where he lands.' },
    },
  };
  const optFor = (S, slot) => {
    if (slot !== 'dash' && S.form && FORM_MOVES[S.form]) return FORM_MOVES[S.form][slot];
    const id = S.load && S.load[slot], L = optList(slot); return L.find(o => o.id === id) || L[0];
  };

  // ------------------------------------------------------------------ talents (a pick of 1 of 3 every 2 levels)
  // ------------------------------------------------------------------ the skill tree: 5 branches, each node needs the one before it
  const TREE = [
    { id: 'hero', name: 'Hero', icon: '⭐', c: '#ffd166', nodes: [
      { id: 'vit', icon: '❤️', name: 'Vitality', cost: 1, desc: '+1 max HP.' },
      { id: 'swift', icon: '👟', name: 'Swift', cost: 1, desc: '+10% run speed.' },
      { id: 'sky', icon: '🪽', name: 'Sky Legs', cost: 2, desc: '+1 jump.' },
      { id: 'dashx', icon: '💨', name: 'Second Wind', cost: 2, desc: '+1 dash charge.' },
      { id: 'plot', icon: '📖', name: 'Plot Armor', cost: 3, desc: 'Once per life, a hit that would finish him leaves him standing instead.' } ] },
    { id: 'sword', name: 'Sword', icon: '🗡️', c: C_EDGE, nodes: [
      { id: 'momentum', icon: '🔗', name: 'Momentum', cost: 1, desc: 'Each hit in a combo adds +5% damage (up to +50%).' },
      { id: 'cancel', icon: '⛓️', name: 'Cancel Master', cost: 1, desc: 'Cancel any move into another after 60% of it, even when it misses.' },
      { id: 'exec', icon: '💀', name: 'Executioner', cost: 2, desc: '+40% damage to dazed foes.' },
      { id: 'heavy', icon: '🔨', name: 'Unshakable', cost: 2, desc: 'Heavy moves wind up 30% faster, and nothing knocks him out of the windup.' },
      { id: 'air', icon: '✈️', name: 'Air Ace', cost: 3, desc: 'Landing a hit in the air gives back his once-per-jump air moves.' } ] },
    { id: 'aegis', name: 'Aegis', icon: '🛡️', c: '#7cdbff', nodes: [
      { id: 'aegisform', icon: '🛡️', name: 'Aegis Stance', cost: 1, desc: 'Unlocks the AEGIS FORM (F cycles forms): slower, heavier shield moves, and BULWARK (↓ + S): his parry.' },
      { id: 'bastion', icon: '🏰', name: 'Bastion', cost: 1, desc: '+1 Guard pip, and the perfect-parry window is 50% longer.' },
      { id: 'ricochet', icon: '🥏', name: 'Ricochet', cost: 2, desc: 'The thrown Aegis bounces to 2 more foes.' },
      { id: 'magnet', icon: '🧲', name: 'Magnet Arm', cost: 2, desc: 'The Aegis flies back faster and dazes whatever it passes on the way.' },
      { id: 'reflector', icon: '🪞', name: 'Reflector', cost: 3, desc: 'In Aegis form, every blocked hit dazes the attacker and shoves them back.' } ] },
    { id: 'blitz', name: 'Blitz', icon: '⚡', c: C_BLITZ, nodes: [
      { id: 'blitzform', icon: '⚡', name: 'Blitz Form', cost: 1, desc: 'Unlocks the BLITZ FORM (F cycles forms): fully melee, every attack charges forward, much faster attacks.' },
      { id: 'overdrive', icon: '🏎️', name: 'Overdrive', cost: 1, desc: 'Blitz attacks are 20% faster still.' },
      { id: 'afterburn', icon: '🔥', name: 'Afterburn', cost: 2, desc: 'Every 4 Blitz hits give back a dash charge.' },
      { id: 'leech', icon: '🩸', name: 'Lifeblade', cost: 2, desc: 'Every 10 hits mend him a little.' },
      { id: 'relentless', icon: '🌪️', name: 'Relentless', cost: 3, desc: 'In Blitz form, Hype fills 50% faster.' } ] },
    { id: 'hype', name: 'Hype', icon: '🎬', c: '#ff8ad8', lv: 5, nodes: [
      { id: 'engine', icon: '🔥', name: 'Hype Engine', cost: 1, desc: 'Hype fills 40% faster.' },
      { id: 'encore', icon: '🎬', name: 'Encore', cost: 2, desc: 'Climax lasts 4 seconds longer.' },
      { id: 'training', icon: '📚', name: 'Training Arc', cost: 3, desc: '+30% XP.' } ] },
  ];
  const NODES = {};
  TREE.forEach(b => b.nodes.forEach((n, i) => { n.br = b; n.parent = i ? b.nodes[i - 1].id : null; NODES[n.id] = n; }));
  const tal = (S, id) => (S && S.tal && S.tal[id]) || 0;

  // ------------------------------------------------------------------ progress: level, stars, loadout, talents
  const MAXLV = 30, STORE = 'obby_protag2';
  const need = lv => 25 + 12 * lv;
  const starsAt = lv => 3 * lv + 3 * Math.floor(lv / 5);   // 3 a level, 6 on every 5th: everything (78 Stars) is open by about Lv 25
  const starsAtV3 = lv => 2 * lv + 2 * Math.floor(lv / 5);
  const starsAtV2 = lv => lv + Math.floor(lv / 5);
  const MILESTONES = [
    { lv: 1, icon: '🗡️', name: 'Sword Form', desc: 'His starter moveset. Unlock the Aegis and Blitz forms in the Skill Tree, then F cycles them.' },
    { lv: 5, icon: '⭐', name: 'CLIMAX', desc: 'Hype fills as he fights. Full Hype + K (or ⭐): a golden power-up.' },
    { lv: 10, icon: '📕', name: 'FINAL CHAPTER', desc: 'K again during Climax: a long dash that ends in a cinematic finishing strike, but only on a foe straight ahead, level with him and in reach. Miss and Climax is spent.' },
    { lv: 15, icon: '🥏', name: 'Ricochet Aegis', desc: 'The thrown Aegis bounces to one more foe.' },
    { lv: 20, icon: '❤️', name: 'Heroic Heart', desc: '+1 max HP.' },
    { lv: 25, icon: '🎬', name: 'Long Climax', desc: 'Climax lasts 3 seconds longer.' },
    { lv: 30, icon: '👑', name: 'LEGEND', desc: 'Starts every life with half his Hype.' },
  ];
  function loadProg() {
    let j = null;
    try { j = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) {}
    const base = { v: 3, sv: 2, lv: 1, xp: 0, stars: 0, own: [], equip: {}, tal: {} };
    if (j && j.v === 3) {   // saved under the old 2-a-level Stars: top up to the new rate
      const pr3 = Object.assign(base, j);
      if (!j.sv) { pr3.stars += starsAt(pr3.lv) - starsAtV3(pr3.lv); pr3.sv = 2; saveProg(pr3); }
      return pr3;
    }
    let pr;
    if (j && j.v === 2) {   // the talent cards become tree nodes: owned talents stay (with the path to them), picks and doubles become Stars
      const tl = {}; let refund = 2 * (j.picks || 0);
      for (const k in (j.tal || {})) { const n = j.tal[k] || 0; if (!n) continue; if (NODES[k]) { tl[k] = 1; refund += (n - 1) * NODES[k].cost; } else refund += 2 * n; }
      for (const k of Object.keys(tl)) { let n = NODES[k]; while (n && n.parent) { tl[n.parent] = 1; n = NODES[n.parent]; } }
      pr = Object.assign(base, { lv: j.lv || 1, xp: j.xp || 0, own: j.own || [], equip: j.equip || {}, tal: tl });
      pr.stars = Math.max(0, (j.stars || 0) + starsAt(pr.lv) - starsAtV2(pr.lv) + refund);
    } else {   // the very first run of the new hero: carry the old progress over (old Lv 0-7 becomes 1-15, unspent skill points become Stars)
      let oldLv = 0, oldPts = 0;
      try { oldLv = parseInt(localStorage.getItem('obby_protag_level') || '0', 10) || 0; oldPts = parseInt(localStorage.getItem('obby_protag_skillpoints') || '0', 10) || 0; } catch (e) {}
      const lv = Math.max(1, Math.min(MAXLV, 1 + oldLv * 2));
      pr = Object.assign(base, { lv, stars: starsAt(lv) + Math.max(0, oldPts) });
    }
    saveProg(pr); return pr;
  }
  function saveProg(pr) { try { localStorage.setItem(STORE, JSON.stringify(pr || PROG)); } catch (e) {} }
  const PROG = loadProg();
  const owned = id => PROG.own.indexOf(id) >= 0;

  function addXP(n, why) {
    if (!(n > 0) || PROG.lv >= MAXLV) return;
    n = Math.round(n * (PROG.tal.training ? 1.3 : 1));
    PROG.xp += n;
    let ups = 0;
    while (PROG.lv < MAXLV && PROG.xp >= need(PROG.lv)) {
      PROG.xp -= need(PROG.lv); PROG.lv++; ups++;
      PROG.stars += 3 + (PROG.lv % 5 === 0 ? 3 : 0);
    }
    if (PROG.lv >= MAXLV) PROG.xp = 0;
    saveProg();
    if (ups) {
      const S = liveState(), p = window._gamePlayer;
      if (S) { S.lv = PROG.lv; if (p && S.active) FK.label(S, p, 'LEVEL ' + PROG.lv + '!', C_GOLD, true); }
      [523, 659, 784, 1047].forEach((f, i) => FK.tone(f, { dur: 0.22, vol: 0.12, delay: i * 0.09, type: 'triangle' }));
      const ms = MILESTONES.find(m => m.lv === PROG.lv);
      FK.msg('⭐ Protagonist reached Level ' + PROG.lv + '! +' + (PROG.lv % 5 === 0 ? 6 : 3) + ' Stars for the Skill Tree' + (ms ? ' · ' + ms.icon + ' ' + ms.name + ' unlocked!' : ''));
    } else if (why) FK.msg(why);
    refreshPanel();
  }

  // the player's own state (not a Smash CPU's), with the saved loadout copied in
  function liveState() { return window._fighterPass ? null : H && H.state(); }
  function syncLive() {
    const S = liveState(); if (!S || S.cpu) return;
    S.load = Object.assign({}, PROG.equip); S.tal = Object.assign({}, PROG.tal); S.lv = PROG.lv;
    S.guardMax = 3 + tal(S, 'bastion'); S.guardPips = Math.min(S.guardPips || S.guardMax, S.guardMax);
    if (formsOpen(S).indexOf(S.form) < 0) setForm(S, window._gamePlayer, 'sword', true);
  }

  // ------------------------------------------------------------------ helpers
  function box(p, f, dx, w, h, dy) {
    const x0 = f > 0 ? pcx(p) + dx : pcx(p) - dx - w, y0 = pcy(p) - (dy || 0) - h / 2;
    return FK.foes().filter(e => ex(e) + (e.w || 0.9) / 2 > x0 && ex(e) - (e.w || 0.9) / 2 < x0 + w && ey(e) + (e.h || 0.9) / 2 > y0 && ey(e) - (e.h || 0.9) / 2 < y0 + h);
  }
  function nearestFoe(p, R, f) {
    let best = null, bd = R;
    for (const e of FK.foes()) { const dx = ex(e) - pcx(p); if (f && dx * f < -0.3) continue; const d = Math.hypot(dx, ey(e) - pcy(p)); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  // Final Chapter's target: only a foe straight ahead, level with him (a narrow lane, not a circle), with nothing
  // solid in between. Range: the length of his dash.
  const FINALE_DASH = 18, FINALE_LANE = 0.6;
  function laneFoe(p, f, R) {
    let best = null, bd = R;
    for (const e of FK.foes()) {
      if (e.dead) continue;
      const dx = (ex(e) - pcx(p)) * f, dy = Math.abs(ey(e) - pcy(p));
      if (dx < 0.2 || dx > bd || dy > FINALE_LANE + (e.h || 0.9) * 0.25) continue;
      let clear = true;
      for (let d = 0.25; d < dx; d += 0.25) if (FK.blocked(p.x + f * d, p.y + 0.02, p.w, p.h - 0.04)) { clear = false; break; }
      if (clear) { bd = dx; best = e; }
    }
    return best;
  }
  const climax = S => (S.climaxT || 0) > 0;
  function windMul(S, o) { return (climax(S) ? 0.6 : 1) * (o && o.W && tal(S, 'heavy') ? 0.7 : 1); }
  function gainHype(S, n) {
    if ((S.lv || 1) < 5 || climax(S)) return;
    const was = S.hype || 0;
    S.hype = Math.min(100, was + n * (tal(S, 'engine') ? 1.4 : 1));
    if (was < 100 && S.hype >= 100) { const p = window._gamePlayer; if (p) FK.label(S, p, 'HYPE MAX! (K)', C_GOLD, true); FK.tone(988, { dur: 0.2, vol: 0.12 }); FK.tone(1319, { dur: 0.3, vol: 0.1, delay: 0.08 }); }
  }
  // every hit he lands goes through here: damage boosts, hit-cancel, combo count, Hype, XP for a defeat
  function hit(S, p, e, dmg, o, raw) {
    const was = !!e.dead;
    let d = dmg;
    if (!raw && S.seq) d *= 1 + 0.5 * (S.seq.pw || 0);
    if (climax(S)) d *= 1.4;
    if (!(o && o.fin)) {   // (Final Chapter holds its foe stunned the whole time: these two don't stack on it)
      if (tal(S, 'momentum')) d *= 1 + Math.min(0.5, (S.combo || 0) * 0.05);
      if (tal(S, 'exec') && (e.stunTimer || 0) > 0) d *= 1.4;
    }
    FK.hit(S, e, d, Object.assign({ c: climax(S) ? C_GOLD : FORM_INFO[S.form || 'sword'].c }, o));
    if (S.seq && !raw) S.seq.landed = true;
    S.combo = (S.combo || 0) + 1; S.comboT = 1.4; S.hitN = (S.hitN || 0) + 1;
    gainHype(S, (4 + dmg * 2.5) * (S.form === 'blitz' && tal(S, 'relentless') ? 1.5 : 1));
    if (S.form === 'blitz' && !(S.overT > 0)) S.static = Math.min(5, (S.static || 0) + 1);
    if (S.overT > 0 && !S.overHits.has(e)) {   // OVERLOAD: a bolt from the sky on everything the move hits
      S.overHits.add(e); FK.hit(S, e, 3, { kx: 0, ky: -10, stun: 0.6, c: C_BLITZ, big: true });
      S.fx.push({ k: 'bolt', x0: ex(e) + 0.4, y0: ey(e) - 7, x1: ex(e), y1: ey(e), t: 0, life: 0.3 }); FK.thud(false);
    }
    if (S.form === 'blitz' && tal(S, 'afterburn') && ++S.burn >= 4) { S.burn = 0; if (p.dashCharges < p.maxDashes) { p.dashCharges++; FK.label(S, p, '+DASH', C_BLITZ, false); } }
    if (tal(S, 'leech') && S.hitN % 10 === 0) FK.heal(S, p, 4, C_GOLD);
    if (tal(S, 'air') && !p.onGround) { S.airUp = false; S.airSide = false; S.airStep = false; }
    if (!was && e.dead && !S.cpu && !window._fighterPass && !FK.inSmash()) addXP(3);
  }
  function swing(S, p, f, a0, a1, r, big) {
    S.fx.push({ k: 'arc', x: pcx(p), y: pcy(p) - 0.1, f, a0, a1, r: Math.min(1.5, (r || 1.9) * 0.62), c: climax(S) ? C_GOLD : C_EDGE, t: 0, life: big ? 0.3 : 0.2, big: !!big });
  }
  function shot(S, o) { S.shots.push(Object.assign({ t: 0, hit: new Set(), R: 0.45, pierce: false, o: {} }, o)); }
  // move along a line until a wall: returns how far it got
  function travel(p, dx, dy, dist) {
    let gone = 0;
    for (let i = 0; i < Math.ceil(dist / 0.25); i++) {
      const nx = p.x + dx * 0.25, ny = p.y + dy * 0.25;
      if (FK.blocked(nx, ny + 0.02, p.w, p.h - 0.04)) break;
      p.x = nx; p.y = ny; gone += 0.25;
    }
    return gone;
  }
  function foesOnLine(x0, y0, x1, y1, pad) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    return FK.foes().filter(e => {
      const u = Math.max(0, Math.min(1, ((ex(e) - x0) * (x1 - x0) + (ey(e) - y0) * (y1 - y0)) / (L * L)));
      return Math.hypot(ex(e) - (x0 + (x1 - x0) * u), ey(e) - (y0 + (y1 - y0) * u)) < pad + (e.w || 0.9) / 2;
    });
  }
  function aimDir(k, p, f, airOnlyDown) {
    if (k.up && !k.down) return [f * 0.35, -1];
    if (k.down && !k.up && (!airOnlyDown || !p.onGround)) return [f * 0.5, 0.86];
    return [f, 0];
  }
  const norm = (v) => { const d = Math.hypot(v[0], v[1]) || 1; return [v[0] / d, v[1] / d]; };
  // end lag: the recovery after a move ends before he can act again (heavies the longest, Blitz the shortest)
  function lagFor(S, o) { return o.lag != null ? o.lag : o.W ? 0.4 : S.form === 'blitz' ? 0.05 : S.form === 'aegis' ? 0.2 : 0.12; }
  function startSeq(S, kind, o) {
    S.rot = 0; S.hook = null;
    S.seq = Object.assign({ kind, t: 0, hits: new Set(), n: 0, landed: false, W: 0, pw: 0, k: 1 }, o || {});
  }
  // a move that has landed (or, with Cancel Master, is 60% done) can be cancelled into another
  function canCancel(S) {
    const q = S.seq; if (!q) return true;
    if (q.noCancel) return false;
    if (q.landed && q.t > 0.05) return true;
    if (q.blitz && q.t > (q.hitAt || 0.05)) return true;   // Blitz: once the first cut is out, hit or miss
    return tal(S, 'cancel') && q.dur > 0 && q.t > q.dur * 0.6;
  }
  function chargeTick(S, p, q) {   // heavy windup: a rising hum, gathering light
    S.glow = Math.min(1, q.t / Math.max(0.01, q.W));
    if (Math.floor(q.t * 14) !== q.hum) { q.hum = Math.floor(q.t * 14); FK.tone(200 + S.glow * 500, { dur: 0.06, vol: 0.05, type: 'sawtooth' }); }
    if (Math.random() < 0.5) S.fx.push({ k: 'mote', x: pcx(p) + (Math.random() - 0.5) * 2.4, y: pcy(p) + (Math.random() - 0.5) * 2.4, tx: pcx(p), ty: pcy(p) - 0.4, t: 0, life: 0.25, c: climax(S) ? C_GOLD : '#ffffff' });
  }
  function release(S, p) { S.glow = 0; S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 1.2, c: climax(S) ? C_GOLD : '#ffffff', t: 0, life: 0.18 }); }

  // ------------------------------------------------------------------ the moves
  const SEQ = {
    // ===== GROUND NEUTRAL
    edge(p, dt, S, q) {   // EDGE RUSH: 3 cuts; the third launches
      const st = q.step, A = 0.05, D = [0.2, 0.22, 0.34][st];
      // 1: high to low   2: low back up   3: crouch and launch
      S.target = q.t < A ? (st === 0 ? PO.hiCut : st === 1 ? PO.loCut : PO.crouch) : st === 0 ? PO.loCut : st === 1 ? PO.hiCut : PO.rise; S.rate = q.t < A ? 50 : 38;
      if (p.onGround) p.vx *= 0.6;
      if (!q.done && q.t >= A) {
        q.done = 1; FK.whoosh(st === 2, st === 2); FK.moveX(p, q.f * 0.25);
        if (st === 0) swing(S, p, q.f, -1.4, 1.0); else if (st === 1) swing(S, p, q.f, 1.0, -1.4); else { swing(S, p, q.f, 1.2, -2.0, 1.7, true); p.vy = Math.min(p.vy, -6); p.onGround = false; }
        for (const e of box(p, q.f, -0.2, 2.7, st === 2 ? 2.8 : 1.9, st === 2 ? 0.5 : 0))
          hit(S, p, e, st === 2 ? 3 : 1.5, st === 2 ? { kx: q.f * 5, ky: -12, stun: 0.55, big: true, stop: 0.06 } : { kx: q.f * 3.5, ky: -2.5, stun: 0.35 });
      }
      if (q.t > D) { S.seq = null; S.chain = { k: 'edge', step: st, t: 0.42 }; }
    },
    crescent(p, dt, S, q) {   // CRESCENT WAVE
      S.target = q.t < 0.12 ? PO.wind : PO.cast; S.rate = 45; if (p.onGround) p.vx *= 0.5;
      if (!q.done && q.t >= 0.12) {
        q.done = 1; swing(S, p, q.f, -1.2, 1.1, 2.0); FK.whoosh(false, true); FK.tone(880, { dur: 0.2, vol: 0.08, slide: 1500 });
        shot(S, { k: 'cres', x: pcx(p) + q.f * 0.8, y: pcy(p) - 0.1, vx: q.f * (18 + 6 * q.pw), vy: 0, life: 0.5, dmg: 2 * (1 + 0.5 * q.pw), R: 0.75 + 0.3 * q.pw, pierce: true, o: { kx: q.f * 6, ky: -4, stun: 0.4 } });
      }
      if (q.t > 0.34) S.seq = null;
    },
    riposte(p, dt, S, q) {   // RIPOSTE: a counter stance (the counter itself is in onParry)
      if (q.countered) {
        S.target = q.t - q.countered < 0.08 ? PO.wind : PO.cut; S.rate = 60;
        if (q.t - q.countered > 0.32) S.seq = null;
        return;
      }
      S.target = PO.guard; S.rate = 40; p.vx *= 0.3;
      if (q.t < 0.45) { p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true; if (!q.snd) { q.snd = 1; FK.tone(1400, { dur: 0.08, vol: 0.08 }); } }
      else { p._parryGrab = false; S.target = PO.stagger; }
      if (q.t > 0.62) S.seq = null;
    },
    sunder(p, dt, S, q) {   // SUNDERING BLADE (heavy)
      if (q.t < q.W) { S.target = PO.over; S.rate = 18; p.vx *= 0.3; chargeTick(S, p, q); return; }
      if (!q.done) {
        q.done = 1; release(S, p); S.target = PO.slam; S.rate = 70; FK.thud(true); FK.shake(14);
        swing(S, p, q.f, -2.2, 1.3, 3.2, true);
        for (const e of box(p, q.f, -0.3, 5.0 + q.pw, 2.6, 0.2)) hit(S, p, e, 6, { kx: q.f * 9, ky: -9, stun: 0.8, big: true, stop: 0.12, shake: 14 });
        S.fx.push({ k: 'shock', x: pcx(p) + q.f * 4.5, y: p.y + p.h, R: 1.8, c: C_GOLD, t: 0, life: 0.45 });
        shot(S, { k: 'wave', x: pcx(p) + q.f * 4.8, y: p.y + p.h, vx: q.f * 16, vy: 0, life: 0.22, dmg: 2, R: 0.6, pierce: true, o: { kx: q.f * 3, ky: -10, stun: 0.5 } });
      }
      if (q.t > q.W + 0.45) S.seq = null;
    },
    // ===== GROUND SIDE
    lunge(p, dt, S, q) {   // LUNGE
      S.target = q.t < 0.04 ? PO.wind : PO.thrust; S.rate = 60;
      if (q.t >= 0.04 && q.t < 0.22) {
        if (!q.snd) { q.snd = 1; FK.whoosh(false, false); S.fx.push({ k: 'dust', x: pcx(p), y: p.y + p.h, vx: -q.f * 2, t: 0, life: 0.3 }); }
        FK.moveX(p, q.f * 17 * dt); p.vx = q.f * 4;
        for (const e of box(p, q.f, 0, 1.8, 1.4)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2, { kx: q.f * 6, ky: -3, stun: 0.45 }); FK.smack(false); }
      }
      if (q.t > 0.34) S.seq = null;
    },
    hook(p, dt, S, q) {   // CHAIN HOOK: grabs a foe (yank) or a wall (pull)
      S.target = PO.cast; S.rate = 50;
      if (!q.c) { q.c = { x: pcx(p) + q.f * 0.6, y: pcy(p) - 0.1, d: 0, st: 'out' }; FK.whoosh(false, false); FK.tone(300, { dur: 0.15, vol: 0.08, type: 'square', slide: 160 }); }
      const c = q.c; S.hook = c; if (p.onGround) p.vx *= 0.4;
      if (c.st === 'out') {
        const sp = 30 * dt; c.x += q.f * sp; c.d += sp;
        for (const e of FK.foes()) if (Math.abs(ex(e) - c.x) < 0.5 + (e.w || 0.9) / 2 && Math.abs(ey(e) - c.y) < 0.5 + (e.h || 0.9) / 2) { c.st = 'foe'; c.e = e; c.t = 0; hit(S, p, e, 1, { kx: 0, ky: 0, stun: 0.9 }); FK.smack(true); break; }
        if (c.st === 'out' && FK.blocked(c.x - 0.1, c.y - 0.1, 0.2, 0.2)) { c.st = 'wall'; c.t = 0; FK.tone(500, { dur: 0.08, vol: 0.1, type: 'square' }); }
        if (c.st === 'out' && c.d > 7 + 2 * q.pw) c.st = 'back';
      } else if (c.st === 'foe') {   // yank them in front of him
        c.t += dt; const e = c.e;
        if (!e || e.dead) { S.seq = null; return; }
        const tx = pcx(p) + q.f * 1.1 - (e.w || 0.9) / 2;
        if (!e._noKnockback) { e.x += (tx - e.x) * Math.min(1, dt * 14); e.y += (p.y + p.h - (e.h || 0.9) - e.y) * Math.min(1, dt * 10); e.vx = 0; e.vy = 0; }
        e.stunTimer = Math.max(e.stunTimer || 0, 0.5);
        c.x = ex(e); c.y = ey(e);
        if (c.t > 0.22) { S.seq = null; FK.label(S, p, 'GET OVER HERE', C_EDGE, false); }
      } else if (c.st === 'wall') {   // pull himself to the wall
        c.t += dt; S.selfMove = true; S.target = PO.dash;
        const dx = c.x - pcx(p), dy = c.y - pcy(p), d = Math.hypot(dx, dy) || 1;
        p.vx = dx / d * 22; p.vy = dy / d * 22 - 2; p.onGround = false;
        if (d < 1.1 || c.t > 0.6) { p.vy = -8; p.vx *= 0.3; S.airUp = false; S.airSide = false; S.seq = null; }
      } else { c.x -= q.f * 34 * dt; if ((c.x - pcx(p)) * q.f < 0.6) S.seq = null; }
      if (q.t > 1.4) S.seq = null;
    },
    flash(p, dt, S, q) {   // FLASH STEP
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p);
        travel(p, q.f, 0, 5 + q.pw * 2); S.selfMove = true;
        q.cut = foesOnLine(x0, y0, pcx(p), pcy(p), 0.6);
        S.fx.push({ k: 'line', x0, y0, x1: pcx(p), y1: pcy(p), c: C_EDGE, w: 0.5, t: 0, life: 0.3 });
        S.fx.push({ k: 'ghost', x: x0, y: y0, f: q.f, t: 0, life: 0.3 });
        p.vx = q.f * 6; p._grabInv = Math.max(p._grabInv || 0, 0.25); p.dashInvuln = Math.max(p.dashInvuln || 0, 0.25);
        FK.tone(1600, { dur: 0.1, vol: 0.08, slide: 500 }); FK.noise({ dur: 0.08, cut: 4000, q: 2, vol: 0.12 });
      }
      S.target = PO.cut2; S.rate = 50;
      if (!q.cutDone && q.t > 0.16) { q.cutDone = 1; for (const e of q.cut) if (!e.dead) { hit(S, p, e, 2.5, { kx: q.f * 4, ky: -6, stun: 0.55, stop: 0.04 }); S.fx.push({ k: 'x', x: ex(e), y: ey(e), c: C_EDGE, t: 0, life: 0.25 }); } if (q.cut.length) FK.smack(true); }
      if (q.t > 0.32) S.seq = null;
    },
    meteor(p, dt, S, q) {   // METEOR CHARGE (heavy)
      if (q.t < q.W) { S.target = PO.load; S.rate = 18; p.vx *= 0.3; chargeTick(S, p, q); q.carry = []; return; }
      if (!q.go) { q.go = 1; release(S, p); FK.whoosh(false, true); FK.tone(120, { dur: 0.4, vol: 0.2, type: 'sawtooth', slide: 60 }); }
      S.target = PO.charge; S.rate = 50; S.selfMove = true;
      const moved = FK.moveX(p, q.f * 24 * dt); p.vx = q.f * 6;
      if (Math.random() < 0.6) S.fx.push({ k: 'dust', x: pcx(p) - q.f * 0.4, y: p.y + p.h, vx: -q.f * 3, t: 0, life: 0.35 });
      for (const e of box(p, q.f, 0, 1.4, 1.6)) if (q.carry.indexOf(e) < 0) { q.carry.push(e); hit(S, p, e, 1, { kx: 0, ky: 0, stun: 0.6 }); }
      for (const e of q.carry) if (!e.dead && !e._noKnockback) { e.x = pcx(p) + q.f * 1.0 - (e.w || 0.9) / 2 + (q.f > 0 ? 0 : 0); e.y = p.y + p.h - (e.h || 0.9); e.vx = 0; e.vy = 0; e.stunTimer = Math.max(e.stunTimer || 0, 0.3); }
      const wall = !moved || FK.blocked(p.x + q.f * 1.6, p.y + 0.1, p.w, p.h - 0.2);
      if (wall || q.t > q.W + 0.45 + 0.15 * q.pw) {
        S.fx.push({ k: 'shock', x: pcx(p) + q.f * 1, y: p.y + p.h, R: 2, c: C_GOLD, t: 0, life: 0.4 });
        for (const e of q.carry) if (!e.dead) hit(S, p, e, wall ? 8 : 5, { kx: q.f * (wall ? -6 : 12), ky: -8, stun: 0.8, big: true, stop: 0.12, shake: wall ? 18 : 12 });
        if (wall) { FK.label(S, p, 'WALL SLAM!', C_GOLD, true); FK.thud(true); } else FK.thud(false);
        p.vx = -q.f * 3; S.seq = null;
      }
    },
    // ===== GROUND UP
    rising(p, dt, S, q) {   // RISING SLASH
      S.target = q.t < 0.05 ? PO.crouch : PO.rise; S.rate = 55;
      if (!q.done && q.t >= 0.05) {
        q.done = 1; p.vy = -9; p.onGround = false; swing(S, p, q.f, 1.3, -2.1, 2.1, true); FK.whoosh(true, false);
        for (const e of box(p, q.f, -0.6, 2.2, 3.0, 1.2)) hit(S, p, e, 2.5, { kx: q.f * 1.5, ky: -14, stun: 0.5, big: true, stop: 0.05 });
      }
      if (q.t > 0.34) S.seq = null;
    },
    volley(p, dt, S, q) {   // SKYWARD VOLLEY
      S.target = q.t < 0.1 ? PO.crouch : PO.upCast; S.rate = 50; if (p.onGround) p.vx *= 0.5;
      if (!q.done && q.t >= 0.1) {
        q.done = 1; FK.whoosh(true, false);
        for (const a of [-0.45, 0, 0.45]) { const ang = -Math.PI / 2 + a * q.f; shot(S, { k: 'blade', x: pcx(p), y: p.y, vx: Math.cos(ang) * 19, vy: Math.sin(ang) * 19, life: 0.42, dmg: 1.5 * (1 + 0.5 * q.pw), R: 0.4, o: { kx: Math.cos(ang) * 3, ky: -9, stun: 0.35 } }); }
      }
      if (q.t > 0.32) S.seq = null;
    },
    updraft(p, dt, S, q) {   // UPDRAFT
      if (q.t < 0.06) { S.target = PO.crouch; S.rate = 50; return; }
      if (!q.go) { q.go = 1; p.vy = -15 - 3 * q.pw; p.onGround = false; FK.whoosh(true, true); }
      S.target = PO.spin; S.rate = 60; S.rot = (q.t - 0.06) * 26 * q.f;
      const k = FK.keys(); p.vx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 5;
      if (Math.floor(q.t / 0.08) !== q.n) { q.n = Math.floor(q.t / 0.08); q.hits.clear(); }
      for (const e of FK.within(pcx(p), pcy(p), 1.5)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 0.8, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 2, ky: -10, stun: 0.3 }); }
      if (q.t > 0.42) { S.rot = 0; S.seq = null; }
    },
    dawn(p, dt, S, q) {   // PILLAR OF DAWN (heavy)
      if (q.t < q.W) { S.target = PO.point; S.rate = 18; p.vx *= 0.3; chargeTick(S, p, q); return; }
      if (!q.done) {
        q.done = 1; release(S, p); S.target = PO.slam; S.rate = 50;
        const e = nearestFoe(p, 8 + 2 * q.pw, q.f), x = e ? ex(e) : pcx(p) + q.f * 3, fy = FK.floorAt(x, (e ? ey(e) : pcy(p)) - 0.5, 8);
        S.pillars.push({ x, fy: fy == null ? p.y + p.h : fy, t: 0, life: 0.75, n: 0, hit: new Set(), pw: q.pw });
        FK.tone(660, { dur: 0.6, vol: 0.12, slide: 1320 }); FK.shake(8);
      }
      if (q.t > q.W + 0.4) S.seq = null;
    },
    // ===== GROUND DOWN
    sweep(p, dt, S, q) {   // LOW SWEEP
      S.target = PO.crouch; S.rate = 55; if (p.onGround) p.vx *= 0.3;
      if (!q.done && q.t >= 0.05) {
        q.done = 1; FK.whoosh(false, false); swing(S, p, q.f, 0.3, 1.4, 2.0);
        for (const e of box(p, q.f, -0.3, 2.8, 1.0, -0.6)) hit(S, p, e, 1.5, { kx: q.f * 2, ky: -8, stun: 0.75 });
      }
      if (q.t > 0.3) S.seq = null;
    },
    gwave(p, dt, S, q) {   // GROUND WAVE
      S.target = q.t < 0.12 ? PO.over : PO.slam; S.rate = 50; if (p.onGround) p.vx *= 0.3;
      if (!q.done && q.t >= 0.12) {
        q.done = 1; FK.thud(false); FK.shake(4);
        shot(S, { k: 'wave', x: pcx(p) + q.f * 0.8, y: p.y + p.h, vx: q.f * (14 + 4 * q.pw), vy: 0, life: 0.6, dmg: 2 * (1 + 0.5 * q.pw), R: 0.55, pierce: true, o: { kx: q.f * 2, ky: -10, stun: 0.5 } });
      }
      if (q.t > 0.36) S.seq = null;
    },
    bladespin(p, dt, S, q) {   // BLADESPIN
      const D = 0.5 + 0.15 * q.pw;
      S.target = PO.spin; S.rate = 60; S.rot = q.t * 24 * q.f;
      const k = FK.keys(); p.vx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 3;
      if (Math.floor(q.t / 0.1) !== q.n) { q.n = Math.floor(q.t / 0.1); q.hits.clear(); FK.whoosh(false, false); }
      for (const e of FK.within(pcx(p), pcy(p), 1.9)) if (!q.hits.has(e)) {
        q.hits.add(e); const s = Math.sign(pcx(p) - ex(e)) || 1;
        hit(S, p, e, 0.8, { kx: s * 2, ky: -2, stun: 0.3 });
      }
      if (q.t > D) {
        for (const e of FK.within(pcx(p), pcy(p), 2.1)) hit(S, p, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 9, ky: -6, stun: 0.45, big: true });
        S.rot = 0; S.seq = null;
      }
    },
    quake(p, dt, S, q) {   // EARTHBREAKER (heavy)
      if (q.t < q.W) {
        S.target = PO.over; S.rate = 18; p.vx *= 0.3; chargeTick(S, p, q);
        if (!q.hop) { q.hop = 1; if (p.onGround) { p.vy = -6; p.onGround = false; } }
        else if (!p.onGround) p.vy = Math.min(p.vy, 2);
        return;
      }
      if (!q.down) { q.down = 1; release(S, p); p.vy = 30; }
      S.target = PO.slam; S.rate = 60;
      if ((p.onGround || q.t > q.W + 0.5) && !q.done) {
        q.done = 1; FK.thud(true); FK.shake(16);
        const R = 4.5 + 1.2 * q.pw;
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R, c: C_GOLD, t: 0, life: 0.55 });
        for (const e of FK.foes()) if (Math.abs(ex(e) - pcx(p)) < R && Math.abs(e.y + (e.h || 0.9) - (p.y + p.h)) < 1.6)
          hit(S, p, e, 5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 4, ky: -12, stun: 1.0, big: true, stop: 0.1, shake: 16 });
        q.end = q.t;
      }
      if (q.done && q.t > q.end + 0.4) S.seq = null;
    },
    // ===== AIR NEUTRAL
    skyspin(p, dt, S, q) {   // SKY SPIN
      S.target = PO.spin; S.rate = 60; S.rot = q.t * 26 * q.f; p.vy = Math.min(p.vy, 2);
      if (Math.floor(q.t / 0.1) !== q.n) { q.n = Math.floor(q.t / 0.1); q.hits.clear(); FK.whoosh(false, false); }
      for (const e of FK.within(pcx(p), pcy(p), 1.7)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 4, ky: -4, stun: 0.3 }); }
      if (q.t > 0.32) { S.rot = 0; S.seq = null; }
    },
    aircres(p, dt, S, q) {   // AIR CRESCENT
      S.target = q.t < 0.08 ? PO.wind : PO.cast; S.rate = 50; p.vy = Math.min(p.vy, 1);
      if (!q.done && q.t >= 0.08) {
        q.done = 1; swing(S, p, q.f, -0.8, 1.6, 1.9); FK.whoosh(false, true);
        shot(S, { k: 'cres', x: pcx(p) + q.f * 0.6, y: pcy(p) + 0.2, vx: q.f * 14, vy: 10, life: 0.5, dmg: 2 * (1 + 0.5 * q.pw), R: 0.7, pierce: true, o: { kx: q.f * 4, ky: 6, stun: 0.4 } });
      }
      if (q.t > 0.3) S.seq = null;
    },
    airstep(p, dt, S, q) {   // AIR STEP
      if (!q.go) { q.go = 1; p.vy = -12 - 2 * q.pw; FK.whoosh(true, false); S.fx.push({ k: 'ring', x: pcx(p), y: p.y + p.h, R: 0.9, c: C_EDGE, t: 0, life: 0.25 }); swing(S, p, q.f, 0.4, 2.7, 1.4); }
      S.target = PO.jump; S.rate = 50;
      if (q.t < 0.15) for (const e of FK.within(pcx(p), p.y + p.h, 1.3)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: 7, stun: 0.35 }); }
      if (q.t > 0.22) S.seq = null;
    },
    wheel(p, dt, S, q) {   // STARFALL WHEEL (heavy)
      if (q.t < q.W) { S.target = PO.wind; S.rate = 18; p.vx = 0; p.vy = 0; chargeTick(S, p, q); return; }
      if (!q.go) { q.go = 1; release(S, p); FK.whoosh(false, true); }
      const D = 0.9 + 0.2 * q.pw, u = q.t - q.W;
      S.target = PO.spin; S.rate = 60; S.rot = u * 30 * q.f; S.selfMove = true;
      FK.moveX(p, q.f * 8 * dt); p.vx = q.f * 2; p.vy = 4;
      if (Math.floor(u / 0.09) !== q.n) { q.n = Math.floor(u / 0.09); q.hits.clear(); FK.whoosh(false, false); }
      for (const e of FK.within(pcx(p), pcy(p), 2.1)) if (!q.hits.has(e)) {
        q.hits.add(e); hit(S, p, e, 1, { kx: q.f * 3, ky: -1, stun: 0.3 });
        if (!e._noKnockback) { e.x += (pcx(p) + q.f * 0.8 - ex(e)) * 0.3; e.y += (pcy(p) - ey(e)) * 0.3; }
      }
      if (u > D || (p.onGround && u > 0.15)) {
        for (const e of FK.within(pcx(p), pcy(p), 2.4)) hit(S, p, e, 3.5, { kx: q.f * 11, ky: -8, stun: 0.6, big: true, stop: 0.08 });
        S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 2.4, c: C_GOLD, t: 0, life: 0.3 });
        S.rot = 0; S.seq = null;
      }
    },
    // ===== AIR SIDE
    airlunge(p, dt, S, q) {   // AIR LUNGE
      S.target = PO.thrust; S.rate = 60;
      if (q.t < 0.2) {
        if (!q.snd) { q.snd = 1; FK.whoosh(false, false); }
        FK.moveX(p, q.f * 20 * dt); p.vx = q.f * 5; p.vy = 0; S.selfMove = true;
        for (const e of box(p, q.f, 0, 1.8, 1.4)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2, { kx: q.f * 7, ky: -4, stun: 0.4 }); FK.smack(false); }
      }
      if (q.t > 0.3) S.seq = null;
    },
    javelin(p, dt, S, q) {   // JAVELIN EDGE
      S.target = q.t < 0.1 ? PO.wind : PO.cast; S.rate = 50; p.vy = Math.min(p.vy, 1);
      if (!q.done && q.t >= 0.1) {
        q.done = 1; FK.whoosh(false, true); FK.tone(1200, { dur: 0.12, vol: 0.08, slide: 600 });
        shot(S, { k: 'spear', x: pcx(p) + q.f * 0.6, y: pcy(p) - 0.1, vx: q.f * 26, vy: 0, life: 0.45, dmg: 2.5 * (1 + 0.5 * q.pw), R: 0.4, pin: 1.0, o: { kx: 0, ky: 0, stun: 1.0 } });
      }
      if (q.t > 0.3) S.seq = null;
    },
    twinfang(p, dt, S, q) {   // TWIN FANG
      S.target = q.t < 0.13 ? PO.cut : PO.cut2; S.rate = 60; p.vy = Math.min(p.vy, 1.5);
      for (const [at, i] of [[0.04, 0], [0.16, 1]]) if (q.t >= at && q.n <= i) {
        q.n = i + 1; FK.whoosh(false, i === 1);
        if (i === 0) swing(S, p, q.f, -1.3, 1.0); else swing(S, p, q.f, 1.2, -1.3, 2.1, true);
        for (const e of box(p, q.f, -0.2, 2.4, 2.0)) hit(S, p, e, 2, i ? { kx: q.f * 9, ky: -5, stun: 0.45, big: true } : { kx: q.f * 2, ky: -3, stun: 0.35 });
      }
      if (q.t > 0.32) S.seq = null;
    },
    comet(p, dt, S, q) {   // COMET DRIVE (heavy)
      if (q.t < q.W) { S.target = PO.wind; S.rate = 18; p.vx = 0; p.vy = 0; chargeTick(S, p, q); q.carry = []; return; }
      if (!q.go) { q.go = 1; release(S, p); FK.whoosh(false, true); FK.tone(220, { dur: 0.4, vol: 0.15, type: 'sawtooth', slide: 90 }); }
      S.target = PO.thrust; S.rate = 50; S.rot = 0.6 * q.f; S.selfMove = true;
      FK.moveX(p, q.f * 18 * dt); p.vx = q.f * 4; p.vy = 15;
      for (const e of FK.within(pcx(p) + q.f * 0.6, pcy(p) + 0.3, 1.2)) if (q.carry.indexOf(e) < 0) { q.carry.push(e); hit(S, p, e, 2, { kx: 0, ky: 0, stun: 0.6 }); }
      for (const e of q.carry) if (!e.dead && !e._noKnockback) { e.x = pcx(p) + q.f * 0.9 - (e.w || 0.9) / 2; e.y = pcy(p) + 0.2 - (e.h || 0.9) / 2; e.vx = 0; e.vy = 0; }
      if (p.onGround || q.t > q.W + 0.6) {
        FK.thud(true); FK.shake(12);
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 2.8, c: C_GOLD2, t: 0, life: 0.45 });
        for (const e of FK.within(pcx(p), pcy(p), 2.8 + q.pw)) hit(S, p, e, 4, { kx: (Math.sign(ex(e) - pcx(p)) || q.f) * 8, ky: -10, stun: 0.7, big: true, stop: 0.1 });
        S.rot = 0; S.seq = null;
      }
    },
    // ===== AIR UP
    ascend(p, dt, S, q) {   // ASCENDING EDGE (recovery)
      if (!q.go) { q.go = 1; p.vy = -16 - 3 * q.pw; p.onGround = false; FK.whoosh(true, true); swing(S, p, q.f, 1.4, -2.2, 2.0, true); }
      S.target = PO.rise; S.rate = 55;
      const k = FK.keys(); p.vx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 5;
      if (q.t < 0.25) for (const e of box(p, q.f, -0.8, 2.2, 2.8, 1.2)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2, { kx: q.f * 2, ky: -12, stun: 0.45 }); }
      if (q.t > 0.32) S.seq = null;
    },
    spears(p, dt, S, q) {   // HEAVEN SPEARS
      S.target = PO.upCast; S.rate = 50;
      if (!q.done && q.t >= 0.07) {
        q.done = 1; p.vy = Math.min(p.vy, -4); FK.whoosh(true, false);
        for (const a of [-0.25, 0, 0.25]) { const ang = -Math.PI / 2 + a; shot(S, { k: 'blade', x: pcx(p), y: p.y, vx: Math.cos(ang) * 21, vy: Math.sin(ang) * 21, life: 0.4, dmg: 1.5 * (1 + 0.5 * q.pw), R: 0.4, o: { kx: Math.cos(ang) * 2, ky: -10, stun: 0.35 } }); }
      }
      if (q.t > 0.28) S.seq = null;
    },
    wing(p, dt, S, q) {   // WING STEP
      if (!q.go) { q.go = 1; p.vy = -12; p.onGround = false; S.airSide = false; S.float = 0.6 + 0.3 * q.pw; FK.whoosh(true, false); FK.tone(1046, { dur: 0.15, vol: 0.07 }); S.fx.push({ k: 'wings', x: pcx(p), y: pcy(p), t: 0, life: 0.5 }); }
      S.target = PO.jump; S.rate = 40;
      if (q.t > 0.2) S.seq = null;
    },
    sun(p, dt, S, q) {   // RISING SUN (heavy)
      if (q.t < q.W) { S.target = PO.load; S.rate = 18; p.vx = 0; p.vy = 0; chargeTick(S, p, q); q.carry = []; return; }
      if (!q.go) { q.go = 1; release(S, p); FK.whoosh(true, true); FK.tone(300, { dur: 0.5, vol: 0.14, type: 'sawtooth', slide: 900 }); }
      const u = q.t - q.W;
      S.target = PO.rise; S.rate = 50; p.vy = -22; p.onGround = false;
      const k = FK.keys(); p.vx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 3;
      S.fx.push({ k: 'flame', x: pcx(p) + (Math.random() - 0.5) * 0.8, y: p.y + p.h, t: 0, life: 0.35 });
      if (Math.floor(u / 0.07) !== q.n) { q.n = Math.floor(u / 0.07); q.hits.clear(); }
      for (const e of FK.within(pcx(p), pcy(p) - 0.4, 1.6)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 0.9, { kx: 0, ky: -20, stun: 0.3 }); if (!e._noKnockback) e.x += (pcx(p) - ex(e)) * 0.4; }
      if (u > 0.42 + 0.1 * q.pw) {
        for (const e of FK.within(pcx(p), pcy(p) - 0.6, 2)) hit(S, p, e, 3, { kx: q.f * 3, ky: -17, stun: 0.6, big: true, stop: 0.08 });
        S.fx.push({ k: 'ring', x: pcx(p), y: p.y, R: 2, c: C_GOLD2, t: 0, life: 0.35 });
        p.vy = -4; S.seq = null;
      }
    },
    // ===== AIR DOWN
    plunge(p, dt, S, q) {   // PLUNGE
      S.target = PO.dive; S.rate = 60;
      if (q.t < 0.05) { p.vy = 0; return; }
      p.vy = 22; p.vx *= 0.8;
      for (const e of box(p, 1, -0.6, 1.2, 1.6, -0.9)) if (!q.hits.has(e)) {
        q.hits.add(e); hit(S, p, e, 3, { kx: 0, ky: 12, stun: 0.45, big: true, stop: 0.06 });
        p.vy = -11; S.airUp = false; S.airSide = false; S.airStep = false; FK.smack(true); S.seq = null; return;
      }
      if (p.onGround || q.t > 1) { S.fx.push({ k: 'dust', x: pcx(p), y: p.y + p.h, vx: 0, t: 0, life: 0.3 }); FK.thud(false); S.seq = null; }
    },
    rain(p, dt, S, q) {   // BLADE RAIN
      S.target = PO.dive; S.rate = 50;
      if (!q.done && q.t >= 0.07) {
        q.done = 1; p.vy = Math.min(p.vy, -3); FK.whoosh(false, true);
        for (let i = 0; i < 5; i++) { const ang = Math.PI / 2 + (i - 2) * 0.32; shot(S, { k: 'blade', x: pcx(p), y: p.y + p.h, vx: Math.cos(ang) * 18, vy: Math.sin(ang) * 18, life: 0.45, dmg: 1.2 * (1 + 0.5 * q.pw), R: 0.4, o: { kx: Math.cos(ang) * 3, ky: 6, stun: 0.3 } }); }
      }
      if (q.t > 0.28) S.seq = null;
    },
    pogo(p, dt, S, q) {   // POGO EDGE
      S.target = PO.dive; S.rate = 60;
      p.vy = 14;
      const bounce = () => { p.vy = -13 - 2 * q.pw; p.onGround = false; S.airUp = false; S.airSide = false; S.airStep = false; FK.tone(700, { dur: 0.1, vol: 0.1, type: 'square', slide: 1400 }); S.fx.push({ k: 'ring', x: pcx(p), y: p.y + p.h, R: 0.8, c: C_EDGE, t: 0, life: 0.2 }); S.seq = null; };
      for (const e of box(p, 1, -0.6, 1.2, 1.4, -0.9)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.5, { kx: 0, ky: 7, stun: 0.4 }); bounce(); return; }
      if (p.onGround || FK.blocked(p.x, p.y + p.h, p.w, 0.15)) { bounce(); return; }
      if (q.t > 0.45) S.seq = null;
    },
    cata(p, dt, S, q) {   // CATACLYSM DROP (heavy)
      if (q.t < q.W) { S.target = PO.over; S.rate = 18; p.vx = 0; p.vy = q.t < 0.15 ? -5 : 0; chargeTick(S, p, q); return; }
      if (!q.go) { q.go = 1; release(S, p); FK.whoosh(false, true); }
      S.target = PO.dive; S.rate = 60; p.vy = 34; p.vx = 0;
      for (const e of box(p, 1, -0.7, 1.4, 1.8, -0.9)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 3, { kx: 0, ky: 15, stun: 0.6, big: true }); }
      if (p.onGround || q.t > q.W + 1.2) {
        FK.thud(true); FK.shake(18);
        const R = 5 + 1.2 * q.pw;
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R, c: C_GOLD2, t: 0, life: 0.6 });
        for (const e of FK.foes()) if (Math.abs(ex(e) - pcx(p)) < R && Math.abs(ey(e) - (p.y + p.h)) < 2.2 && !q.hits.has(e)) hit(S, p, e, 5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 6, ky: -12, stun: 1.0, big: true, stop: 0.12, shake: 18 });
        S.seq = null;
      }
    },
    // ===== DASH (started by his dash, not by S)
    bdash(p, dt, S, q) {   // BLADE DASH
      if (!q.go) {
        q.go = 1; p.isDashing = true; p.dashTimer = 0.16; p.dashInvuln = Math.max(p.dashInvuln || 0, 0.22); p.onGround = false;
        if (q.aim === 'up') { p.vx = q.f * 6; p.vy = -20; } else if (q.aim === 'down') { p.vx = 0; p.vy = 26; } else { p.vx = q.f * 22; p.vy = Math.min(p.vy, -1); }
        FK.whoosh(false, false); q.x0 = pcx(p); q.y0 = pcy(p);
      }
      S.target = PO.dash; S.rate = 60;
      for (const e of FK.within(pcx(p), pcy(p), 1.3)) if (!q.hits.has(e)) {
        q.hits.add(e); hit(S, p, e, 2, { kx: q.aim === 'side' ? q.f * 7 : q.f * 3, ky: q.aim === 'down' ? 9 : -5, stun: 0.45 }); FK.smack(false);
        if (climax(S) && p.dashCharges < p.maxDashes) p.dashCharges++;
      }
      if (q.t > 0.24) { S.fx.push({ k: 'line', x0: q.x0, y0: q.y0, x1: pcx(p), y1: pcy(p), c: C_EDGE, w: 0.3, t: 0, life: 0.2 }); S.seq = null; }
    },
    blink(p, dt, S, q) {   // BLINK
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p), d = norm(q.aim === 'up' ? [q.f * 0.3, -1] : q.aim === 'down' ? [q.f * 0.3, 1] : [q.f, 0]);
        S.fx.push({ k: 'ghost', x: x0, y: y0, f: q.f, t: 0, life: 0.35 });
        travel(p, d[0], d[1], 4.5); S.selfMove = true;
        S.fx.push({ k: 'line', x0, y0, x1: pcx(p), y1: pcy(p), c: '#d8f3ff', w: 0.2, t: 0, life: 0.2 });
        p.vx = q.f * 8; p.vy = q.aim === 'up' ? -6 : 0; p._grabInv = Math.max(p._grabInv || 0, 0.3); p.dashInvuln = Math.max(p.dashInvuln || 0, 0.3);
        FK.tone(1800, { dur: 0.08, vol: 0.07, slide: 900 });
      }
      S.target = PO.jump; S.rate = 50;
      if (q.t > 0.12) S.seq = null;
    },
    ghost(p, dt, S, q) {   // AFTERIMAGE
      if (!q.go) {
        q.go = 1; S.ghosts.push({ x: pcx(p), y: pcy(p), f: q.f, t: 0, fuse: 0.55 });
        p.isDashing = true; p.dashTimer = 0.16; p.dashInvuln = Math.max(p.dashInvuln || 0, 0.2); p.onGround = false;
        if (q.aim === 'up') { p.vx = q.f * 6; p.vy = -20; } else if (q.aim === 'down') { p.vx = 0; p.vy = 26; } else { p.vx = q.f * 22; p.vy = Math.min(p.vy, -1); }
        FK.whoosh(false, false);
      }
      S.target = PO.dash; S.rate = 60;
      if (q.t > 0.2) S.seq = null;
    },
    light(p, dt, S, q) {   // LIGHTSPEED (heavy)
      if (q.t < q.W) { S.target = PO.dash; S.rate = 18; p.vx = 0; p.vy = 0; chargeTick(S, p, q); return; }
      if (!q.go) {
        q.go = 1; release(S, p);
        const x0 = pcx(p), y0 = pcy(p), d = norm(q.aim === 'up' ? [q.f * 0.4, -1] : q.aim === 'down' ? [q.f * 0.5, 0.86] : [q.f, 0]);
        travel(p, d[0], d[1], 11); S.selfMove = true;
        q.cut = foesOnLine(x0, y0, pcx(p), pcy(p), 0.9);
        S.fx.push({ k: 'line', x0, y0, x1: pcx(p), y1: pcy(p), c: C_GOLD, w: 1.0, t: 0, life: 0.45 });
        p.vx = q.f * 6; p.vy = 0; p._grabInv = Math.max(p._grabInv || 0, 0.4); p.dashInvuln = Math.max(p.dashInvuln || 0, 0.4);
        FK.noise({ dur: 0.25, cut: 5000, cutEnd: 800, q: 2, vol: 0.2 }); FK.hitstop(0.06);
      }
      S.target = PO.cut2; S.rate = 50;
      if (!q.cutDone && q.t > q.W + 0.18) {
        q.cutDone = 1;
        for (const e of q.cut) if (!e.dead) { hit(S, p, e, 4.5, { kx: q.f * 8, ky: -9, stun: 0.8, big: true, stop: 0.1 }); S.fx.push({ k: 'x', x: ex(e), y: ey(e), c: C_GOLD, t: 0, life: 0.35 }); }
        if (q.cut.length) { FK.smack(true); FK.shake(10); }
      }
      if (q.t > q.W + 0.4) S.seq = null;
    },
    // ===== AEGIS FORM: heavy shield moves, flashier (several block while they're out)
    bash(p, dt, S, q) {   // AEGIS RAM: winds up behind the shield, rams forward, and the impact sends a shockwave cone ahead
      S.target = q.t < 0.12 ? PO.guard : PO.charge; S.rate = 50;
      if (q.t < 0.12) { p.vx *= 0.3; S.glow = q.t / 0.12; return; }
      if (q.t < 0.27) {
        if (!q.snd) { q.snd = 1; FK.whoosh(false, true); S.fx.push({ k: 'dust', x: pcx(p), y: p.y + p.h, vx: -q.f * 3, t: 0, life: 0.35 }); }
        FK.moveX(p, q.f * 17 * dt); p.vx = q.f * 3; S.selfMove = true;
        for (const e of box(p, q.f, 0, 1.7, 1.7)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 3, { kx: q.f * 12, ky: -6, stun: 0.6, big: true, stop: 0.08 }); FK.thud(false); }
        return;
      }
      if (!q.cone) {
        q.cone = 1; S.fx.push({ k: 'cone', x: pcx(p) + q.f * 0.6, y: pcy(p), f: q.f, t: 0, life: 0.35 });
        for (const e of box(p, q.f, 0.4, 3.4, 2.6)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.5, { kx: q.f * 9, ky: -4, stun: 0.5 }); }
        FK.noise({ dur: 0.18, cut: 900, cutEnd: 300, q: 1, vol: 0.2 });
      }
      if (q.t > 0.48) S.seq = null;
    },
    rguard(p, dt, S, q) {   // AEGIS GEYSER: an uppercut behind the shield; a geyser of blue light erupts above him
      S.target = q.t < 0.06 ? PO.crouch : PO.rise; S.rate = 50; S.shieldAt = 'up';
      if (!q.go && q.t >= 0.06) { q.go = 1; p.vy = -11; p.onGround = false; FK.whoosh(true, true); S.fx.push({ k: 'geyser', x: pcx(p), y: p.y + p.h, t: 0, life: 0.5 }); FK.tone(440, { dur: 0.3, vol: 0.1, slide: 880 }); }
      if (q.t < 0.42) { p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true; }
      if (q.go) for (const e of box(p, q.f, -1.1, 2.4, 3.6, 2)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2.5, { kx: q.f * 2, ky: -15, stun: 0.55 }); }
      if (q.t > 0.45) S.seq = null;
    },
    bulwark(p, dt, S, q) {   // BULWARK: plants the shield in a barrier dome. The first moment is a PERFECT PARRY window, then it blocks
      S.target = PO.guard; S.rate = 50; p.vx = 0;
      if (!q.go) {
        q.go = 1; S.guard = { t: 0, plant: true };
        FK.thud(false); S.fx.push({ k: 'dome', x: pcx(p), y: p.y + p.h, t: 0, life: 0.75 }); S.fx.push({ k: 'dust', x: pcx(p) + q.f * 0.6, y: p.y + p.h, vx: 0, t: 0, life: 0.3 });
        FK.tone(520, { dur: 0.25, vol: 0.08, slide: 700 });
      }
      if (!S.guard && q.t > 0.05) { S.seq = null; return; }   // the guard broke (or a perfect parry already ended it)
      if (q.t > 0.7) { aegisUp(S, p); S.seq = null; }
    },
    aspin(p, dt, S, q) {   // AEGIS ORBIT: the shield leaves his hand and circles him in a widening ring (blocks while it's out)
      S.target = PO.spin; S.rate = 50; S.shieldAt = 'orbit'; p.vy = Math.min(p.vy, 1.5);
      p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true;
      const a = q.t * 16 * q.f, r = 1 + Math.min(1.6, q.t * 3.2);
      S.orbit = { x: pcx(p) + Math.cos(a) * r, y: pcy(p) + Math.sin(a) * r * 0.8, r };
      if (Math.floor(q.t / 0.08) !== q.n) { q.n = Math.floor(q.t / 0.08); FK.whoosh(false, false); }
      for (const e of FK.within(S.orbit.x, S.orbit.y, 0.9)) { const last = q.hits.has(e) ? q.last.get(e) : -1; if (q.t - last > 0.15) { q.hits.add(e); (q.last = q.last || new Map()).set(e, q.t); hit(S, p, e, 1.2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 6, ky: -5, stun: 0.35 }); } }
      if (!q.last) q.last = new Map();
      if (q.t > 0.6) { S.orbit = null; S.seq = null; FK.tone(900, { dur: 0.06, vol: 0.06 }); }
    },
    surf(p, dt, S, q) {   // SHIELD SURF: rides the shield down and forward; the landing sends a wave on ahead
      S.shieldAt = 'down'; S.target = PO.crouch; S.rate = 40;
      if (q.t < 0.06) { p.vy = 0; return; }
      if (!q.carry) { q.carry = []; FK.whoosh(false, true); }
      FK.moveX(p, q.f * 14 * dt); p.vx = q.f * 3; p.vy = 9; S.selfMove = true;
      if (Math.random() < 0.7) S.fx.push({ k: 'mote', x: pcx(p) - q.f * 0.4, y: p.y + p.h, tx: pcx(p) - q.f * 1.6, ty: p.y + p.h - 0.4, t: 0, life: 0.3, c: '#7cdbff' });
      for (const e of box(p, q.f, -0.2, 1.6, 1.6, -0.2)) if (q.carry.indexOf(e) < 0) { q.carry.push(e); hit(S, p, e, 2, { kx: q.f * 4, ky: 4, stun: 0.5 }); }
      if (p.onGround || q.t > 0.7) {
        FK.thud(false); S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 1.8, c: '#7cdbff', t: 0, life: 0.35 });
        for (const e of FK.within(pcx(p) + q.f * 0.6, p.y + p.h - 0.4, 1.9)) hit(S, p, e, 2, { kx: q.f * 8, ky: -7, stun: 0.5, big: true });
        if (p.onGround) shot(S, { k: 'wave', x: pcx(p) + q.f * 1, y: p.y + p.h, vx: q.f * 15, vy: 0, life: 0.45, dmg: 2, R: 0.55, pierce: true, o: { kx: q.f * 4, ky: -9, stun: 0.5 } });
        p.vx = q.f * 7; S.seq = null;
      }
    },
    canopy(p, dt, S, q) {   // CANOPY: the shield spins overhead like a rotor: lifts him, then floats him down blocking from above
      S.shieldAt = 'rotor'; S.target = PO.jump; S.rate = 40;
      if (!q.go) { q.go = 1; p.vy = -11; p.onGround = false; S.float = 0.9; FK.whoosh(true, false); }
      if (Math.floor(q.t * 14) !== q.n) { q.n = Math.floor(q.t * 14); FK.noise({ dur: 0.05, cut: 700, q: 3, vol: 0.06 }); }
      if (q.t < 0.75) { p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true; }
      for (const e of box(p, q.f, -1.3, 2.6, 1.8, 1.4)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.8, { kx: q.f * 3, ky: -11, stun: 0.45 }); }
      if (q.t > 0.75) S.seq = null;
    },
    ameteor(p, dt, S, q) {   // AEGIS COMET: a blue comet straight down; the landing throws waves out both ways
      S.shieldAt = 'down'; S.target = PO.dive; S.rate = 60;
      if (q.t < 0.08) { p.vy = 0; p.vx = 0; return; }
      p.vy = 32; p.vx = 0;
      S.fx.push({ k: 'ring', x: pcx(p), y: p.y + p.h, R: 0.45, c: '#7cdbff', t: 0, life: 0.25 });
      for (const e of box(p, 1, -0.7, 1.4, 1.8, -0.9)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2.5, { kx: 0, ky: 13, stun: 0.5, big: true }); }
      if (p.onGround || q.t > 1.2) {
        FK.thud(true); FK.shake(10);
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 3, c: '#7cdbff', t: 0, life: 0.45 }); S.fx.push({ k: 'dome', x: pcx(p), y: p.y + p.h, t: 0, life: 0.35 });
        for (const e of FK.foes()) if (!q.hits.has(e) && Math.abs(ex(e) - pcx(p)) < 2.6 && Math.abs(ey(e) - (p.y + p.h)) < 1.8) hit(S, p, e, 4, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 6, ky: -10, stun: 0.8, big: true, stop: 0.08 });
        if (p.onGround) for (const d of [-1, 1]) shot(S, { k: 'wave', x: pcx(p) + d * 0.9, y: p.y + p.h, vx: d * 14, vy: 0, life: 0.4, dmg: 1.5, R: 0.55, pierce: true, o: { kx: d * 4, ky: -8, stun: 0.5 } });
        S.seq = null;
      }
    },
    // ===== BLITZ FORM: lightning. Teleports, cross-ups and delayed hits: quick, always moving, and hard to read.
    phantom(p, dt, S, q) {   // PHANTOM STRIKE: blinks to the nearest foe and comes out BEHIND them with a cut
      S.rate = 80; q.hitAt = 0.05;
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p), e = nearestFoe(p, 5.5);
        S.fx.push({ k: 'ghost', x: x0, y: y0, f: q.f, t: 0, life: 0.3, c: C_BLITZ });
        if (e) {
          const side = Math.sign(ex(e) - x0) || q.f, nx = ex(e) + side * ((e.w || 0.9) / 2 + p.w / 2 + 0.25) - p.w / 2;
          if (!FK.blocked(nx, p.y + 0.02, p.w, p.h - 0.04)) { p.x = nx; q.f = -side; } else { p.x = ex(e) - side * ((e.w || 0.9) / 2 + p.w / 2 + 0.2) - p.w / 2; q.f = side; }
          p.dashDir = q.f; p.lastMoveDir = q.f; q.e = e;
        } else travel(p, q.f, 0, 2.5);
        S.selfMove = true; p.vx = 0; p._grabInv = Math.max(p._grabInv || 0, 0.12);
        S.fx.push({ k: 'bolt', x0, y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.2 });
        FK.noise({ dur: 0.07, cut: 5000, q: 2, vol: 0.12 });
      }
      S.target = q.t < 0.05 ? PO.hiCut : PO.loCut;
      if (!q.done && q.t >= 0.03) { q.done = 1; swing(S, p, q.f, -1.4, 1.0, 1.5); FK.whoosh(false, false); for (const e of box(p, q.f, -0.4, 2.2, 1.9)) hit(S, p, e, 1.4, { kx: q.f * 1.5, ky: -2, stun: 0.45 }); }
      if (q.done === 1 && q.t >= 0.09 * q.k) { q.done = 2; S.target = PO.hiCut; swing(S, p, q.f, 1.0, -1.4, 1.5); FK.whoosh(false, false); for (const e of box(p, q.f, -0.4, 2.2, 1.9)) hit(S, p, e, 1.6, { kx: q.f * 6, ky: -5, stun: 0.5 }); }   // and a second cut, quick
      if (q.t > 0.15 * q.k) S.seq = null;
    },
    echo(p, dt, S, q) {   // ECHO RUSH: a dash cut, and two afterimages replay it along his path a beat later
      S.target = PO.thrust; S.rate = 80; q.hitAt = 0.05;
      if (!q.x0) { q.x0 = pcx(p); q.y0 = pcy(p); FK.whoosh(false, true); }
      if (q.t < 0.11 * q.k) { FK.moveX(p, q.f * 3 / (0.11 * q.k) * dt); p.vx = q.f * 2; S.selfMove = true; for (const e of box(p, q.f, -0.3, 1.6, 1.6)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.6, { kx: q.f * 2, ky: -3, stun: 0.45 }); } }
      else if (!q.queued) { q.queued = 1; for (const d of [0.16, 0.32]) S.echoes.push({ x0: q.x0, y0: q.y0, x1: pcx(p), y1: pcy(p), f: q.f, t: -d, done: false }); }
      if (q.t > 0.2 * q.k) S.seq = null;
    },
    chaser(p, dt, S, q) {   // LIGHTNING CHASER: an uppercut, then he teleports up beside whoever he launched
      S.rate = 80; q.hitAt = 0.05; S.target = q.t < 0.04 ? PO.crouch : PO.rise;
      if (!q.done && q.t >= 0.04) {
        q.done = 1; p.vy = Math.min(p.vy, -7); p.onGround = false; FK.whoosh(true, false); swing(S, p, q.f, 1.2, -2, 1.5);
        for (const e of box(p, q.f, -0.4, 2.1, 2.6, 1)) { hit(S, p, e, 2, { kx: q.f * 1.5, ky: -15, stun: 0.6 }); if (!q.e) q.e = e; }
      }
      if (q.e && !q.tp && q.t > 0.16) {
        q.tp = 1; const e = q.e; if (!e.dead) {
          const x0 = pcx(p), y0 = pcy(p), nx = ex(e) - q.f * ((e.w || 0.9) / 2 + p.w / 2 + 0.2) - p.w / 2, ny = ey(e) - p.h / 2;
          if (!FK.blocked(nx, ny, p.w, p.h)) { p.x = nx; p.y = ny; S.selfMove = true; p.vy = -2; S.airUp = false; S.airSide = false; S.fx.push({ k: 'bolt', x0, y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.22 }); FK.noise({ dur: 0.06, cut: 5000, q: 2, vol: 0.1 }); FK.label(S, p, 'CHASE!', C_BLITZ, false); }
        }
      }
      if (q.t > (q.e ? 0.26 : 0.2)) S.seq = null;
    },
    staticslide(p, dt, S, q) {   // STATIC SLIDE: slides in low and leaves a crackling trail that zaps whoever steps on it
      S.target = PO.crouch; S.rate = 80; q.hitAt = 0.05;
      if (!q.x0) { q.x0 = pcx(p); FK.noise({ dur: 0.15, cut: 2500, q: 2, vol: 0.1 }); }
      if (q.t < 0.13 * q.k) { FK.moveX(p, q.f * 2.6 / (0.13 * q.k) * dt); p.vx = q.f * 2; S.selfMove = true; for (const e of box(p, q.f, -0.2, 1.8, 1.0, -0.6)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 1.5, { kx: q.f * 2, ky: -8, stun: 0.6 }); } }
      else if (!q.laid) { q.laid = 1; if (p.onGround) S.trails.push({ x0: Math.min(q.x0, pcx(p)), x1: Math.max(q.x0, pcx(p)), fy: p.y + p.h, t: 0, life: 1.6, n: -1 }); }
      if (q.t > 0.2 * q.k) S.seq = null;
    },
    chainarc(p, dt, S, q) {   // CHAIN ARC: a crackling spin; the lightning jumps from each foe it hits to two more
      S.target = PO.spin; S.rate = 80; S.rot = q.t * 30 * q.f; q.hitAt = 0.05; p.vy = Math.min(p.vy, 1);
      if (!q.go) { q.go = 1; FK.noise({ dur: 0.2, cut: 3500, q: 2, vol: 0.12 }); }
      for (const e of FK.within(pcx(p), pcy(p), 1.8)) if (!q.hits.has(e)) {
        q.hits.add(e); hit(S, p, e, 1.6, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 4, ky: -4, stun: 0.4 });
        const near = FK.foes().filter(o => o !== e && !q.hits.has(o) && Math.hypot(ex(o) - ex(e), ey(o) - ey(e)) < 4.5).sort((a, b) => Math.hypot(ex(a) - ex(e), ey(a) - ey(e)) - Math.hypot(ex(b) - ex(e), ey(b) - ey(e))).slice(0, 2);
        for (const o of near) { q.hits.add(o); S.fx.push({ k: 'bolt', x0: ex(e), y0: ey(e), x1: ex(o), y1: ey(o), t: 0, life: 0.25 }); hit(S, p, o, 1.4, { kx: 0, ky: -3, stun: 0.6 }, true); }
      }
      if (q.t > 0.24 * q.k) { S.rot = 0; S.seq = null; }
    },
    flashcut(p, dt, S, q) {   // FLASH CUT: blinks 4 tiles through the air; everyone he passed is cut a moment later
      S.target = PO.cut2; S.rate = 80; q.hitAt = 0.05;
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p);
        S.fx.push({ k: 'ghost', x: x0, y: y0, f: q.f, t: 0, life: 0.3, c: C_BLITZ });
        travel(p, q.f, 0, 4); S.selfMove = true; p.vx = q.f * 5; p.vy = -2; p._grabInv = Math.max(p._grabInv || 0, 0.15);
        q.cut = foesOnLine(x0, y0, pcx(p), pcy(p), 0.7);
        S.fx.push({ k: 'bolt', x0, y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.25 }); FK.noise({ dur: 0.08, cut: 5000, q: 2, vol: 0.12 });
      }
      if (!q.cutDone && q.t > 0.1) { q.cutDone = 1; for (const e of q.cut) if (!e.dead) { hit(S, p, e, 2.4, { kx: q.f * 5, ky: -6, stun: 0.55, stop: 0.04 }); S.fx.push({ k: 'x', x: ex(e), y: ey(e), c: C_BLITZ, t: 0, life: 0.25 }); } if (q.cut.length) FK.smack(true); }
      if (q.t > 0.2) S.seq = null;
    },
    boltstep(p, dt, S, q) {   // BOLT STEP: teleports up and forward; lightning bursts where he was
      S.target = PO.jump; S.rate = 80; q.hitAt = 0.04;
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p), d = norm([q.f * 0.55, -1]);
        travel(p, d[0], d[1], 3.6); S.selfMove = true; p.vy = -3; p.vx = q.f * 3; p.onGround = false;
        S.fx.push({ k: 'bolt', x0, y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.25 }); S.fx.push({ k: 'ring', x: x0, y: y0, R: 1.6, c: C_BLITZ, t: 0, life: 0.3 });
        for (const e of FK.within(x0, y0, 1.7)) hit(S, p, e, 2, { kx: (Math.sign(ex(e) - x0) || 1) * 5, ky: -9, stun: 0.5 });
        FK.noise({ dur: 0.1, cut: 4500, q: 2, vol: 0.14 });
      }
      if (q.t > 0.16) S.seq = null;
    },
    skyfall(p, dt, S, q) {   // SKYFALL: teleports straight down onto the floor (or a foe) below and strikes with lightning
      S.target = PO.slam; S.rate = 80; q.hitAt = 0.05;
      if (!q.go) {
        q.go = 1; const x0 = pcx(p), y0 = pcy(p);
        let land = null, foe = null;
        for (const e of FK.foes()) if (Math.abs(ex(e) - x0) < 0.9 && ey(e) > y0 && ey(e) - y0 < 12 && (!foe || ey(e) < ey(foe))) foe = e;
        const fl = FK.floorAt(x0, p.y + p.h, 12);
        if (foe && (fl == null || foe.y < fl)) land = foe.y - p.h; else if (fl != null) land = fl - p.h;
        if (land != null && land > p.y) { p.y = land; S.selfMove = true; }
        p.vy = foe ? -8 : 0; S.fx.push({ k: 'bolt', x0: x0 + 0.3, y0: y0 - 2, x1: pcx(p), y1: p.y + p.h, t: 0, life: 0.3 });
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 2.2, c: C_BLITZ, t: 0, life: 0.35 });
        if (foe) hit(S, p, foe, 3, { kx: 0, ky: 12, stun: 0.6, big: true, stop: 0.06 });
        for (const e of FK.within(pcx(p), p.y + p.h - 0.4, 2.2)) if (e !== foe) hit(S, p, e, 2, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 6, ky: -8, stun: 0.5 });
        FK.thud(false); FK.noise({ dur: 0.12, cut: 4000, q: 2, vol: 0.15 });
      }
      if (q.t > 0.2) S.seq = null;
    },
    // ===== FULL-CHARGE SPECIALS (hold S all the way): one of their own for every direction, ground and air, in every form
    // --- SWORD: gold light
    starblade(p, dt, S, q) {   // STAR BLADE: a giant sword of light comes down in front of him
      S.target = q.t < 0.08 ? PO.over : PO.slam; S.rate = 50; if (p.onGround) p.vx = 0;
      if (!q.done && q.t >= 0.08) {
        q.done = 1; FK.thud(true); FK.shake(16); FK.hitstop(0.08);
        S.fx.push({ k: 'bigblade', x: pcx(p) + q.f * 3, y: p.y + p.h, f: q.f, t: 0, life: 0.5 });
        S.fx.push({ k: 'shock', x: pcx(p) + q.f * 3, y: p.y + p.h, R: 3, c: C_GOLD, t: 0, life: 0.5 });
        for (const e of box(p, q.f, 0, 6, 3.2, 0.5)) hit(S, p, e, 6.5, { kx: q.f * 10, ky: -12, stun: 0.9, big: true, stop: 0.12, shake: 16 }, true);
      }
      if (q.t > 0.5) S.seq = null;
    },
    legendrush(p, dt, S, q) {   // LEGEND RUSH: tears 6 tiles forward cutting everything it carries five times, then launches them
      S.target = Math.floor(q.t / 0.06) % 2 ? PO.cut : PO.cut2; S.rate = 70; S.selfMove = true;
      if (!q.carry) { q.carry = []; FK.whoosh(false, true); }
      if (q.t < 0.42) {
        FK.moveX(p, q.f * 15 * dt); p.vx = q.f * 3; p.vy = Math.min(p.vy, 0);
        for (const e of box(p, q.f, -0.3, 1.8, 1.8)) if (q.carry.indexOf(e) < 0) q.carry.push(e);
        for (const e of q.carry) if (!e.dead && !e._noKnockback) { e.x = pcx(p) + q.f * 1.0 - (e.w || 0.9) / 2; e.vx = 0; e.vy = 0; }
        if (Math.floor(q.t / 0.08) !== q.n) { q.n = Math.floor(q.t / 0.08); FK.whoosh(false, false); swing(S, p, q.f, q.n % 2 ? 1 : -1.3, q.n % 2 ? -1.3 : 1, 1.6); for (const e of q.carry) if (!e.dead) hit(S, p, e, 0.9, { kx: 0, ky: 0, stun: 0.3 }, true); }
        return;
      }
      if (!q.done) { q.done = 1; S.target = PO.rise; for (const e of q.carry) if (!e.dead) hit(S, p, e, 3, { kx: q.f * 4, ky: -16, stun: 0.7, big: true, stop: 0.1 }, true); FK.label(S, p, 'LEGEND!', C_GOLD, true); }
      if (q.t > 0.6) S.seq = null;
    },
    skybreaker(p, dt, S, q) {   // SKYBREAKER: a spinning rise that drags everything up with him, then smashes it back down
      if (!q.carry) { q.carry = []; p.vy = -19; p.onGround = false; FK.whoosh(true, true); }
      S.target = PO.spin; S.rate = 60; S.rot = q.t * 28 * q.f;
      if (q.t < 0.45) {
        p.vy = Math.min(p.vy, -15);
        for (const e of FK.within(pcx(p), pcy(p), 1.8)) if (q.carry.indexOf(e) < 0) { q.carry.push(e); hit(S, p, e, 1, { kx: 0, ky: -18, stun: 0.5 }, true); }
        for (const e of q.carry) if (!e.dead && !e._noKnockback) { e.x += (pcx(p) - ex(e)) * 0.4; e.y = p.y - 0.6; e.vx = 0; e.vy = p.vy; }
        if (Math.floor(q.t / 0.09) !== q.n) { q.n = Math.floor(q.t / 0.09); for (const e of q.carry) if (!e.dead) hit(S, p, e, 0.8, { kx: 0, ky: -16, stun: 0.3 }, true); }
        return;
      }
      if (!q.done) { q.done = 1; S.rot = 0; for (const e of q.carry) if (!e.dead) hit(S, p, e, 3.5, { kx: q.f * 3, ky: 20, stun: 0.6, big: true, stop: 0.1 }, true); swing(S, p, q.f, -2, 1.4, 1.8, true); FK.thud(true); }
      if (q.t > 0.6) S.seq = null;
    },
    oathcircle(p, dt, S, q) {   // OATH CIRCLE: plants the sword; a ring of light blades bursts out of the floor all round him
      S.target = PO.slam; S.rate = 50; p.vx = 0;
      if (!q.done && q.t >= 0.06) {
        q.done = 1; FK.thud(true); FK.shake(12);
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 4.2, c: C_GOLD, t: 0, life: 0.55 });
        for (let i = 0; i < 8; i++) { const dx = (i - 3.5) * 1.05; S.fx.push({ k: 'spike', x: pcx(p) + dx, y: p.y + p.h, t: 0, life: 0.45, c: C_GOLD }); }
        for (const e of FK.foes()) if (Math.abs(ex(e) - pcx(p)) < 4.2 && Math.abs(ey(e) - pcy(p)) < 2) hit(S, p, e, 4.5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -14, stun: 1.0, big: true, stop: 0.08 }, true);
      }
      if (q.t > 0.45) S.seq = null;
    },
    starburst(p, dt, S, q) {   // STARBURST: eight blades of light fly out in every direction
      S.target = PO.spin; S.rate = 50; S.rot = q.t * 20; p.vy = Math.min(p.vy, 0.5);
      if (!q.done && q.t >= 0.06) {
        q.done = 1; FK.whoosh(false, true); FK.tone(1320, { dur: 0.2, vol: 0.08, slide: 1800 });
        S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 1.4, c: C_GOLD, t: 0, life: 0.2 });
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; shot(S, { k: 'blade', x: pcx(p), y: pcy(p), vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, life: 0.4, dmg: 2.2, R: 0.45, pierce: true, o: { kx: Math.cos(a) * 6, ky: Math.sin(a) * 6 - 3, stun: 0.4 } }); }
      }
      if (q.t > 0.3) { S.rot = 0; S.seq = null; }
    },
    meteorlance(p, dt, S, q) {   // METEOR LANCE: a lance of light shoots 10 tiles straight ahead from his blade
      S.target = PO.thrust; S.rate = 60; p.vy = Math.min(p.vy, 0); p.vx = 0;
      if (!q.done && q.t >= 0.06) {
        q.done = 1; const x0 = pcx(p), y0 = pcy(p) - 0.1; let x1 = x0;
        for (let i = 0; i < 40; i++) { x1 += q.f * 0.25; if (FK.blocked(x1 - 0.05, y0 - 0.05, 0.1, 0.1)) break; }
        S.fx.push({ k: 'line', x0, y0, x1, y1: y0, c: C_GOLD, w: 0.9, t: 0, life: 0.4 });
        for (const e of foesOnLine(x0, y0, x1, y0, 0.7)) { hit(S, p, e, 5, { kx: q.f * 12, ky: -6, stun: 0.7, big: true, stop: 0.08 }, true); S.fx.push({ k: 'x', x: ex(e), y: ey(e), c: C_GOLD, t: 0, life: 0.3 }); }
        FK.noise({ dur: 0.25, cut: 4000, cutEnd: 900, q: 2, vol: 0.18 }); FK.shake(8);
      }
      if (q.t > 0.32) S.seq = null;
    },
    ascension(p, dt, S, q) {   // ASCENSION: rises on a column of light that hits everything above and below him
      S.target = PO.point; S.rate = 50;
      if (!q.done) { q.done = 1; p.vy = -14; p.onGround = false; S.airUp = true; S.pillars.push({ x: pcx(p), fy: p.y + p.h + 2, t: 0, life: 0.75, n: 0, hit: new Set(), pw: 0.6 }); FK.tone(660, { dur: 0.5, vol: 0.12, slide: 1320 }); }
      if (q.t > 0.35) S.seq = null;
    },
    judgment(p, dt, S, q) {   // JUDGMENT: five swords of light rain down in a line in front of him
      S.target = PO.upCast; S.rate = 50; p.vy = Math.min(p.vy, 0.5);
      if (!q.done && q.t >= 0.08) {
        q.done = 1; FK.tone(988, { dur: 0.3, vol: 0.1, slide: 494 });
        for (let i = 0; i < 5; i++) shot(S, { k: 'spear', x: pcx(p) + q.f * (0.8 + i * 1.3), y: p.y - 3 - i * 0.4, vx: 0, vy: 24, life: 0.55, dmg: 2.4, R: 0.5, pierce: true, o: { kx: 0, ky: 12, stun: 0.5 } });
      }
      if (q.t > 0.3) S.seq = null;
    },
    // --- AEGIS: blue, the shield grows huge
    aegiswall(p, dt, S, q) {   // AEGIS WALL: raises a wall of light in front for 2.5 s; it shoves foes away and keeps them out
      S.target = PO.guard; S.rate = 50; S.shieldAt = 'front'; p.vx = 0;
      if (!q.done) { q.done = 1; S.walls.push({ x: pcx(p) + q.f * 1.6, fy: p.y + p.h, f: q.f, t: 0, life: 2.5, hit: new Set() }); FK.thud(false); FK.tone(440, { dur: 0.3, vol: 0.1, slide: 660 }); }
      if (q.t > 0.25) S.seq = null;
    },
    titanthrow(p, dt, S, q) {   // TITAN THROW: hurls a giant Aegis that ploughs through everything and comes back
      S.target = q.t < 0.08 ? PO.throwW : PO.throwR; S.rate = 60;
      if (!q.done && q.t >= 0.08) { q.done = 1; shot(S, { k: 'giant', x: pcx(p) + q.f, y: pcy(p) - 0.1, vx: q.f * 15, vy: 0, life: 1.1, ret: 0.5, dmg: 3.5, R: 0.95, pierce: true, o: { kx: q.f * 9, ky: -6, stun: 0.6 } }); FK.whoosh(false, true); }
      if (q.t > 0.3) S.seq = null;
    },
    skyfortress(p, dt, S, q) {   // SKY FORTRESS: a dome of shield overhead (blocks everything) that bursts upward
      S.target = PO.guard; S.rate = 50; S.shieldAt = 'up'; p.vx = 0;
      p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true;
      if (!q.done) { q.done = 1; S.fx.push({ k: 'dome', x: pcx(p), y: p.y + p.h, t: 0, life: 0.9 }); FK.tone(520, { dur: 0.5, vol: 0.1, slide: 780 }); }
      if (!q.burst && q.t > 0.6) { q.burst = 1; for (const e of FK.within(pcx(p), p.y, 3)) hit(S, p, e, 4, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -17, stun: 0.7, big: true, stop: 0.08 }, true); S.fx.push({ k: 'ring', x: pcx(p), y: p.y, R: 3, c: '#7cdbff', t: 0, life: 0.35 }); FK.thud(false); }
      if (q.t > 0.8) S.seq = null;
    },
    earthseal(p, dt, S, q) {   // EARTH SEAL: slams the shield down; shockwaves run along the floor both ways
      S.target = PO.slam; S.rate = 50; S.shieldAt = 'down'; p.vx = 0;
      if (!q.done && q.t >= 0.06) {
        q.done = 1; FK.thud(true); FK.shake(10);
        for (const d of [-1, 1]) shot(S, { k: 'wave', x: pcx(p) + d * 0.8, y: p.y + p.h, vx: d * 15, vy: 0, life: 0.55, dmg: 3, R: 0.6, pierce: true, o: { kx: d * 3, ky: -9, stun: 1.2 } });
      }
      if (q.t > 0.4) S.seq = null;
    },
    aegisnova(p, dt, S, q) {   // AEGIS NOVA: the shield flares: everything near is blasted away (and blocked while it flares)
      S.target = PO.spin; S.rate = 50; S.shieldAt = 'spin'; p.vy = Math.min(p.vy, 0.5);
      p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true;
      if (!q.done && q.t >= 0.1) { q.done = 1; for (const e of FK.within(pcx(p), pcy(p), 3)) hit(S, p, e, 4, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 13, ky: -7, stun: 0.6, big: true, stop: 0.08 }, true); S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 3, c: '#7cdbff', t: 0, life: 0.35 }); S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 1.6, c: '#bfefff', t: 0, life: 0.2 }); FK.thud(false); }
      if (q.t > 0.4) S.seq = null;
    },
    cometshield(p, dt, S, q) {   // COMET SHIELD: flies 8 tiles sideways shield-first, carrying foes into whatever is ahead
      S.target = PO.charge; S.rate = 50; S.shieldAt = 'front'; S.selfMove = true;
      if (!q.carry) { q.carry = []; FK.whoosh(false, true); }
      const moved = FK.moveX(p, q.f * 22 * dt); p.vx = q.f * 4; p.vy = 0;
      for (const e of box(p, q.f, 0, 1.5, 1.7)) if (q.carry.indexOf(e) < 0) { q.carry.push(e); hit(S, p, e, 1, { kx: 0, ky: 0, stun: 0.6 }, true); }
      for (const e of q.carry) if (!e.dead && !e._noKnockback) { e.x = pcx(p) + q.f * 1.1 - (e.w || 0.9) / 2; e.y = pcy(p) - (e.h || 0.9) / 2; e.vx = 0; e.vy = 0; }
      const wall = !moved;
      if (wall || q.t > 0.38) {
        for (const e of q.carry) if (!e.dead) hit(S, p, e, wall ? 7 : 4, { kx: q.f * (wall ? -5 : 12), ky: -8, stun: 0.8, big: true, stop: 0.1 }, true);
        if (wall) { FK.label(S, p, 'WALL SLAM!', '#7cdbff', true); FK.thud(true); }
        S.seq = null;
      }
    },
    guardianwings(p, dt, S, q) {   // GUARDIAN WINGS: soars up and hovers with the shield overhead (blocks everything): his recovery
      S.target = PO.jump; S.rate = 40; S.shieldAt = 'up';
      if (!q.go) { q.go = 1; p.vy = -17; p.onGround = false; S.airUp = true; S.float = 1.2; S.fx.push({ k: 'wings', x: pcx(p), y: pcy(p), t: 0, life: 0.7 }); FK.whoosh(true, true); }
      if (q.t < 1.0) { p._parryT = Math.max(p._parryT || 0, 0.05); p._parryGrab = true; }
      for (const e of box(p, q.f, -1.2, 2.4, 1.8, 1.4)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2.5, { kx: q.f * 2, ky: -13, stun: 0.5 }, true); }
      if (q.t > 1.0) S.seq = null;
    },
    aegisimpact(p, dt, S, q) {   // AEGIS IMPACT: plunges shield-first; the landing craters the floor 5 tiles each way
      S.target = PO.dive; S.rate = 60; S.shieldAt = 'down';
      if (q.t < 0.06) { p.vy = 0; p.vx = 0; return; }
      p.vy = 36; p.vx = 0;
      for (const e of box(p, 1, -0.7, 1.6, 1.8, -0.9)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 3, { kx: 0, ky: 14, stun: 0.6, big: true }, true); }
      if (p.onGround || q.t > 1.2) {
        FK.thud(true); FK.shake(18);
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 5, c: '#7cdbff', t: 0, life: 0.6 });
        for (const e of FK.foes()) if (!q.hits.has(e) && Math.abs(ex(e) - pcx(p)) < 5 && Math.abs(ey(e) - (p.y + p.h)) < 2.2) hit(S, p, e, 5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 7, ky: -13, stun: 1.0, big: true, stop: 0.12, shake: 18 }, true);
        S.seq = null;
      }
    },
    // --- BLITZ: orange lightning, still fast
    thousandcuts(p, dt, S, q) {   // THOUSAND CUTS: a blur of a dozen cuts in front of him, then a last one that sends them flying
      S.target = Math.floor(q.t / 0.035) % 2 ? PO.hiCut : PO.loCut; S.rate = 90; if (p.onGround) p.vx = 0; else p.vy = Math.min(p.vy, 0.5);
      if (q.t < 0.48 && Math.floor(q.t / 0.04) !== q.n) {
        q.n = Math.floor(q.t / 0.04); FK.noise({ dur: 0.03, cut: 3500, q: 2, vol: 0.08 });
        swing(S, p, q.f, Math.random() * 2 - 1.5, Math.random() * 2 - 0.5, 1.4);
        for (const e of box(p, q.f, -0.3, 2.4, 2.2)) hit(S, p, e, 0.55, { kx: q.f * 0.5, ky: -0.5, stun: 0.3 }, true);
      }
      if (q.t >= 0.5 && !q.done) { q.done = 1; for (const e of box(p, q.f, -0.3, 2.6, 2.4)) hit(S, p, e, 3, { kx: q.f * 12, ky: -8, stun: 0.6, big: true, stop: 0.1 }, true); swing(S, p, q.f, -1.6, 1.4, 1.8, true); FK.smack(true); }
      if (q.t > 0.62) S.seq = null;
    },
    zigzag(p, dt, S, q) {   // LIGHTNING DASH: three zigzag dashes, cutting everything on each line
      S.target = PO.dash; S.rate = 70; S.selfMove = true;
      const leg = Math.floor(q.t / 0.12);
      if (leg < 3 && leg !== q.n) {
        q.n = leg; const x0 = pcx(p), y0 = pcy(p);
        travel(p, q.f * 0.94, leg === 1 ? -0.34 : leg === 2 ? 0.34 : 0, 2.8);
        for (const e of foesOnLine(x0, y0, pcx(p), pcy(p), 0.7)) hit(S, p, e, 2, { kx: q.f * 4, ky: -5, stun: 0.5 }, true);
        S.fx.push({ k: 'bolt', x0, y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.25 });
        FK.noise({ dur: 0.08, cut: 4500, q: 2, vol: 0.14 }); p._grabInv = Math.max(p._grabInv || 0, 0.15);
      }
      p.vx = q.f * 4; p.vy = Math.min(p.vy, 0);
      if (q.t > 0.42) S.seq = null;
    },
    thunderup(p, dt, S, q) {   // THUNDER UPPERCUT: an uppercut, and a lightning bolt from the sky on whoever is in front
      S.target = q.t < 0.05 ? PO.crouch : PO.rise; S.rate = 70;
      if (!q.done && q.t >= 0.05) {
        q.done = 1; p.vy = -9; p.onGround = false; swing(S, p, q.f, 1.2, -2, 1.6, true);
        for (const e of box(p, q.f, -0.4, 2.2, 2.8, 1)) hit(S, p, e, 2.5, { kx: q.f * 2, ky: -14, stun: 0.5 }, true);
        const e = nearestFoe(p, 7, q.f);
        if (e) { S.fx.push({ k: 'bolt', x0: ex(e) + 0.5, y0: ey(e) - 8, x1: ex(e), y1: ey(e), t: 0, life: 0.3 }); hit(S, p, e, 4, { kx: 0, ky: -18, stun: 0.8, big: true, stop: 0.1 }, true); FK.thud(true); }
      }
      if (q.t > 0.3) S.seq = null;
    },
    stormspin(p, dt, S, q) {   // STORM SPIN: a spinning storm of cuts that drags foes in, then throws them out
      S.target = PO.spin; S.rate = 70; S.rot = q.t * 34 * q.f;
      const k = FK.keys(); p.vx = ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 4;
      if (Math.floor(q.t / 0.06) !== q.n) { q.n = Math.floor(q.t / 0.06); q.hits.clear(); }
      for (const e of FK.within(pcx(p), pcy(p), 2.6)) {
        if (!e._noKnockback) e.x += (pcx(p) - ex(e)) * 0.08;
        if (!q.hits.has(e) && Math.hypot(ex(e) - pcx(p), ey(e) - pcy(p)) < 2) { q.hits.add(e); hit(S, p, e, 0.6, { kx: 0, ky: -1, stun: 0.3 }, true); }
      }
      if (q.t > 0.7) { for (const e of FK.within(pcx(p), pcy(p), 2.4)) hit(S, p, e, 3, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 12, ky: -8, stun: 0.6, big: true }, true); S.rot = 0; S.seq = null; }
    },
    voltflurry(p, dt, S, q) {   // VOLT FLURRY: hangs in the air throwing ten quick cuts
      S.target = Math.floor(q.t / 0.04) % 2 ? PO.cut : PO.cut2; S.rate = 90; p.vy = Math.min(p.vy, 0.3); p.vx *= 0.8;
      if (q.t < 0.45 && Math.floor(q.t / 0.045) !== q.n) { q.n = Math.floor(q.t / 0.045); swing(S, p, q.f, Math.random() * 2 - 1.5, Math.random() * 2 - 0.5, 1.3); for (const e of FK.within(pcx(p) + q.f * 0.9, pcy(p), 1.7)) hit(S, p, e, 0.6, { kx: q.f * 0.5, ky: -1, stun: 0.3 }, true); }
      if (q.t >= 0.45 && !q.done) { q.done = 1; for (const e of FK.within(pcx(p) + q.f * 0.9, pcy(p), 2)) hit(S, p, e, 2.5, { kx: q.f * 10, ky: -6, stun: 0.5, big: true }, true); }
      if (q.t > 0.55) S.seq = null;
    },
    breaker(p, dt, S, q) {   // BLITZ BREAKER: a lightning dash across the air; hitting someone bounces him into a second dash back through them
      S.target = PO.thrust; S.rate = 70; S.selfMove = true; p.vy = 0;
      if (!q.dir) { q.dir = q.f; q.leg = 0; q.t0 = 0; FK.noise({ dur: 0.1, cut: 4500, q: 2, vol: 0.14 }); }
      const x0 = pcx(p); FK.moveX(p, q.dir * 26 * dt); p.vx = q.dir * 4;
      S.fx.push({ k: 'bolt', x0, y0: pcy(p), x1: pcx(p), y1: pcy(p), t: 0, life: 0.12 });
      for (const e of box(p, q.dir, -0.3, 1.6, 1.5)) if (!q.hits.has(e)) {
        q.hits.add(e); hit(S, p, e, 3, { kx: q.dir * 6, ky: -5, stun: 0.6 }, true); FK.smack(true);
        if (!q.leg) { q.leg = 1; q.t0 = q.t; q.dir = -q.dir; q.hits.clear(); q.hits.add(e); p.dashDir = q.dir; p.lastMoveDir = q.dir; }
      }
      if (q.t - q.t0 > 0.3) S.seq = null;
    },
    risingbolt(p, dt, S, q) {   // RISING BOLT: shoots straight up as a bolt of lightning, hitting all along the way
      S.target = PO.rise; S.rate = 70; S.selfMove = true;
      if (!q.y0) { q.y0 = pcy(p); S.airUp = true; FK.noise({ dur: 0.2, cut: 3000, cutEnd: 6000, q: 2, vol: 0.16 }); }
      if (q.t < 0.25) { p.vy = -30; p.vx = 0; p.onGround = false; for (const e of FK.within(pcx(p), pcy(p), 1.4)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 3, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 3, ky: -16, stun: 0.6, big: true }, true); } return; }
      if (!q.done) { q.done = 1; p.vy = -4; S.fx.push({ k: 'bolt', x0: pcx(p), y0: q.y0, x1: pcx(p), y1: pcy(p), t: 0, life: 0.35 }); }
      if (q.t > 0.35) S.seq = null;
    },
    thunderclap(p, dt, S, q) {   // THUNDERCLAP DIVE: dives down and forward; lightning strikes where he lands
      S.target = PO.dive; S.rate = 70; S.rot = 0.5 * q.f; S.selfMove = true;
      FK.moveX(p, q.f * 12 * dt); p.vx = q.f * 2; p.vy = 26;
      for (const e of box(p, q.f, -0.4, 1.4, 1.6, -0.6)) if (!q.hits.has(e)) { q.hits.add(e); hit(S, p, e, 2, { kx: q.f * 2, ky: 12, stun: 0.5 }, true); }
      if (p.onGround || q.t > 1) {
        S.rot = 0; FK.thud(true); FK.shake(12);
        S.fx.push({ k: 'bolt', x0: pcx(p) + 0.4, y0: p.y - 8, x1: pcx(p), y1: p.y + p.h, t: 0, life: 0.35 });
        S.fx.push({ k: 'shock', x: pcx(p), y: p.y + p.h, R: 3.5, c: C_BLITZ, t: 0, life: 0.45 });
        for (const e of FK.within(pcx(p), p.y + p.h - 0.5, 3.5)) if (!q.hits.has(e)) hit(S, p, e, 4.5, { kx: (Math.sign(ex(e) - pcx(p)) || 1) * 8, ky: -11, stun: 0.8, big: true, stop: 0.1 }, true);
        S.seq = null;
      }
    },
    // ===== AEGIS THROW
    toss(p, dt, S, q) {
      S.target = q.t < 0.07 ? PO.throwW : PO.throwR; S.rate = 60;
      if (!q.done && q.t >= 0.07) {
        q.done = 1; const d = norm(q.dir);
        const pw0 = S.empower ? 2 : 0; S.empower = false;
        S.aegis = { x: pcx(p) + d[0] * 0.6, y: pcy(p) - 0.2, vx: d[0] * 24, vy: d[1] * 24, t: 0, d: 0, st: 'out', b: 2 + (S.lv >= 15 ? 1 : 0) + 2 * tal(S, 'ricochet'), wb: 3, power: pw0, hits: new Set(), back: new Set(), spin: 0, trail: [] };
        FK.whoosh(false, true); FK.tone(520, { dur: 0.12, vol: 0.08, type: 'triangle', slide: 340 });
        S.fx.push({ k: 'ring', x: pcx(p) + d[0] * 0.6, y: pcy(p) - 0.2, R: 0.8, c: pw0 ? C_GOLD : C_EDGE, t: 0, life: 0.2 });
        if (pw0) FK.label(S, p, 'EMPOWERED THROW', C_GOLD, false);
      }
      if (q.t > 0.24) S.seq = null;
    },
    // ===== FINAL CHAPTER
    finale(p, dt, S, q) {
      S.target = q.t < 0.3 ? PO.hero : PO.cut; S.rate = 40; p.vx = 0; p.vy = 0; p._grabInv = Math.max(p._grabInv || 0, 0.2); p.dashInvuln = Math.max(p.dashInvuln || 0, 0.2);
      S.dark = Math.min(1, q.t / 0.25);
      if (!q.e0) { q.e0 = 1; FK.label(S, p, 'FINAL CHAPTER', C_GOLD, true); [392, 494, 587, 784].forEach((f, i) => FK.tone(f, { dur: 0.5, vol: 0.1, delay: i * 0.06, type: 'sawtooth' })); }
      if (q.t >= 0.3 && !q.dashed) q.e = laneFoe(p, q.f, FINALE_DASH);   // aimed at the moment he dashes: dodge out of the lane and he misses
      let e = q.e && !q.e.dead ? q.e : null;
      if (q.t >= 0.3 && !q.dashed) {
        q.dashed = 1; const x0 = pcx(p), y0 = pcy(p);
        // caught: he stops just past the foe (if that spot is solid, there is no landing it: he dashes on and misses)
        if (e) { p.x = ex(e) + q.f * ((e.w || 0.9) / 2 + 1.2) - p.w / 2; if (FK.blocked(p.x, p.y, p.w, p.h)) { p.x = x0 - p.w / 2; q.e = null; } }
        if (!q.e) { travel(p, q.f, 0, FINALE_DASH); FK.label(S, p, 'MISSED!', '#cfd6e6', false); }
        S.selfMove = true; FK.hitstop(0.15);
        S.fx.push({ k: 'line', x0, y0, x1: pcx(p), y1: pcy(p), c: C_GOLD, w: 1.2, t: 0, life: 0.5 });
      }
      e = q.e && !q.e.dead ? q.e : null;
      // caught: the foe is pinned where he caught it until the finisher, so every cut lands (a cut's push, or a
      // launch in Smash, can't carry it out of reach)
      if (e && !q.lock) q.lock = { x: e.x, y: e.y };
      if (e && q.t < 1.05) { e.x = q.lock.x; e.y = q.lock.y; e.vx = 0; e.vy = 0; }
      if (e && q.t > 0.35 && q.t < 1.0) {   // locked in place while the cuts land
        e.stunTimer = Math.max(e.stunTimer || 0, 0.3);
        if (Math.floor((q.t - 0.35) / 0.09) !== q.n) {   // 7 quick cuts (each does the minimum: 1)
          q.n = Math.floor((q.t - 0.35) / 0.09);
          hit(S, p, e, 0.5, { kx: 0, ky: 0, stun: 0.3, fin: true }, true); FK.smack(false);
          const a = Math.random() * Math.PI; S.fx.push({ k: 'line', x0: ex(e) - Math.cos(a) * 2, y0: ey(e) - Math.sin(a) * 2, x1: ex(e) + Math.cos(a) * 2, y1: ey(e) + Math.sin(a) * 2, c: '#ffffff', w: 0.25, t: 0, life: 0.2 });
        }
      }
      if (q.t >= 1.05 && !q.done) {
        q.done = 1; S.target = PO.rise;
        if (e) { hit(S, p, e, 3, { kx: -q.f * 14, ky: -15, stun: 1.0, big: true, stop: 0.3, shake: 24, fin: true }, true); S.fx.push({ k: 'shock', x: ex(e), y: e.y + (e.h || 0.9), R: 3, c: C_GOLD, t: 0, life: 0.6 }); }
        FK.label(S, p, 'THE END.', '#ffffff', true); FK.thud(true); S.climaxT = 0;
      }
      if (q.t > 1.4) { S.dark = 0; S.seq = null; }
    },
  };

  // ------------------------------------------------------------------ Aegis: guard / perfect parry / throw / recall
  function perfectWin(S) { return (S.guard && S.guard.plant ? 0.22 : 0.17) * (tal(S, 'bastion') ? 1.5 : 1); }
  function aegisUp(S, p) {   // lower the shield (a move, a form change, a hit)
    if (!S || !S.guard) return;
    S.guard = null; if (p) { p._parryT = 0; p._parryGrab = false; }
  }
  function onParry(S, p) {
    const side0 = p._parryDir || FK.face(p);
    if (S.seq && S.seq.kind === 'riposte' && !S.seq.countered) {   // RIPOSTE
      const q = S.seq; q.countered = q.t; p._parryGrab = false;
      counter(S, p, 3.5, 'RIPOSTE!', side0); gainHype(S, 15); return;
    }
    if (!S.guard) return;
    const g = S.guard; g.used = true;
    if (g.t <= perfectWin(S)) {   // PERFECT PARRY
      S.guard = null; p._parryT = 0; p._parryGrab = false;
      FK.hitstop(0.2); FK.shake(12);
      [1319, 1760, 2349].forEach((f, i) => FK.tone(f, { dur: 0.25, vol: 0.12, delay: i * 0.05 })); FK.noise({ dur: 0.3, cut: 6000, cutEnd: 1500, q: 1, vol: 0.15 });
      S.fx.push({ k: 'parry', x: pcx(p), y: pcy(p), t: 0, life: 0.55 });
      for (const e of FK.within(pcx(p), pcy(p), 3.2)) hit(S, p, e, 1.5, { kx: (Math.sign(ex(e) - pcx(p)) || side0) * 11, ky: -7, stun: 0.8 }, true);   // the shockwave
      counter(S, p, 3.5, 'PERFECT PARRY!', side0);
      gainHype(S, 25); S.guardPips = Math.min(S.guardMax, S.guardPips + 1);
      if (S.seq && S.seq.kind === 'bulwark') S.seq = null;   // a perfect parry frees him at once (no recovery)
    } else {   // a block: costs a Guard pip
      S.guardPips--; S.pipT = 0; FK.smack(false); gainHype(S, 4);
      p.vx = g.plant ? 0 : -side0 * 4;
      S.fx.push({ k: 'block', x: pcx(p) + side0 * 0.6, y: pcy(p) - 0.1, f: side0, t: 0, life: 0.35 }); FK.tone(1500, { dur: 0.06, vol: 0.09, type: 'square' });
      if (S.form === 'aegis' && tal(S, 'reflector')) { const e = nearestFoe(p, 3.6); if (e) hit(S, p, e, 1, { kx: (Math.sign(ex(e) - pcx(p)) || side0) * 9, ky: -5, stun: 0.9 }, true); }
      if (S.guardPips <= 0) {
        S.guard = null; p._parryT = 0; p._parryGrab = false; S.guardCD = 2.5; S.brokeT = 0.8; S.guardPips = 0;
        FK.label(S, p, 'GUARD BREAK!', C_RED, true); FK.tone(150, { dur: 0.3, vol: 0.15, type: 'square', slide: 70 });
      } else FK.label(S, p, 'BLOCK', '#cfe8ff', false);
    }
  }
  // step behind the attacker and cut them
  function counter(S, p, dmg, title, side0) {
    const e = nearestFoe(p, 3.6), x0 = pcx(p), y0 = pcy(p);
    let f = side0;
    if (e) {
      const side = Math.sign(ex(e) - pcx(p)) || side0;
      const nx = ex(e) + side * ((e.w || 0.9) / 2 + p.w / 2 + 0.2) - p.w / 2;
      if (!FK.blocked(nx, p.y + 0.02, p.w, p.h - 0.04)) { p.x = nx; S.selfMove = true; }
      f = -side; p.dashDir = f; p.lastMoveDir = f;
      hit(S, p, e, dmg, { kx: f * 9, ky: -8, stun: 0.9, big: true, stop: 0.1 }, true);
      S.fx.push({ k: 'line', x0, y0, x1: pcx(p), y1: pcy(p), c: C_GOLD, w: 0.4, t: 0, life: 0.3 });
      S.fx.push({ k: 'x', x: ex(e), y: ey(e), c: C_GOLD, t: 0, life: 0.35 });
    }
    p._grabInv = Math.max(p._grabInv || 0, 0.3); p.hpInvuln = Math.max(p.hpInvuln || 0, 0.5);
    FK.label(S, p, title, C_GOLD, true); S.counterT = 0.3;
  }

  // ------------------------------------------------------------------ forms (F)
  function formsOpen(S) { return FORMS.filter(f => f === 'sword' || tal(S, f + 'form')); }
  function setForm(S, p, form, quiet) {
    if (!S) return;
    if (S.guard) aegisUp(S, p);
    S.form = form; S.formCD = 0.3; S.seq = null; S.rot = 0; S.burn = 0;
    if (quiet || !p) return;
    const F = FORM_INFO[form];
    FK.label(S, p, F.icon + ' ' + F.name, F.c, true);
    S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 1.7, c: F.c, t: 0, life: 0.3 });
    S.fx.push({ k: 'flash', x: pcx(p), y: pcy(p), R: 0.9, c: F.c, t: 0, life: 0.15 });
    FK.tone(form === 'aegis' ? 330 : form === 'blitz' ? 990 : 660, { dur: 0.12, vol: 0.09, type: 'triangle', slide: form === 'blitz' ? 1600 : form === 'aegis' ? 220 : 880 });
  }
  function cycleForm(S, p) {
    if (!S || !p) return;
    const open = formsOpen(S);
    if (open.length < 2) { FK.msg('🌳 Unlock Aegis Stance or Blitz Form in the Skill Tree (Upgrades), then F cycles his forms'); return; }
    if (S.formCD > 0 || (S.seq && S.seq.kind === 'finale')) return;   // (F cuts through any other move: switching is instant)
    setForm(S, p, open[(open.indexOf(S.form) + 1) % open.length]);
  }

  // ------------------------------------------------------------------ Climax / Final Chapter (K)
  function pressK(S, p) {
    if (!S || !p) return;
    if ((S.lv || 1) < 5) { FK.msg('⭐ CLIMAX unlocks at Hero Level 5 (you are ' + (S.lv || 1) + ')'); return; }
    if (climax(S)) {
      if ((S.lv || 1) < 10) { FK.msg('📕 FINAL CHAPTER unlocks at Hero Level 10'); return; }
      if (S.seq && S.seq.kind === 'finale') return;
      aegisUp(S, p); startSeq(S, 'finale', { f: FK.face(p), noCancel: true });
      return;
    }
    if ((S.hype || 0) < 100) { FK.msg('⭐ Hype ' + Math.floor(S.hype || 0) + '% - land hits, parry, take a punch'); return; }
    S.hype = 0; S.climaxT = 8 + 4 * tal(S, 'encore') + (S.lv >= 25 ? 3 : 0); S.climaxMax = S.climaxT;
    FK.label(S, p, "IT'S MY TURN!", C_GOLD, true); FK.hitstop(0.18); FK.shake(10);
    [523, 659, 784, 1047, 1319].forEach((f, i) => FK.tone(f, { dur: 0.35, vol: 0.11, delay: i * 0.07, type: 'triangle' }));
    S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 3, c: C_GOLD, t: 0, life: 0.5 });
    p.dashCharges = p.maxDashes; FK.heal(S, p, 4, C_GOLD);
  }

  // ------------------------------------------------------------------ world: shots, the Aegis, afterimages, pillars
  function stepWorld(p, dt, S) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const b = S.shots[i]; b.t += dt;
      if (b.k === 'wave') {
        b.x += b.vx * dt;
        const fl = FK.floorAt(b.x, b.y - 0.7, 2);
        if (fl == null || FK.blocked(b.x - 0.1, b.y - 0.9, 0.2, 0.6)) b.t = b.life; else b.y = fl;
      } else {
        if (b.ret && !b.back && b.t > b.ret) { b.back = 1; b.vx = -b.vx; b.hit.clear(); }   // the giant Aegis turns round
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (FK.blocked(b.x - 0.08, b.y - 0.08, 0.16, 0.16)) { if (b.ret && !b.back) { b.back = 1; b.vx = -b.vx; b.hit.clear(); } else b.t = b.life; }
      }
      if (b.t < b.life) for (const e of FK.foes()) {
        if (b.hit.has(e)) continue;
        const cy = b.k === 'wave' ? b.y - 0.5 : b.y;
        if (Math.abs(ex(e) - b.x) < b.R + (e.w || 0.9) / 2 && Math.abs(ey(e) - cy) < b.R + (e.h || 0.9) / 2) {
          b.hit.add(e); hit(S, p, e, b.dmg, b.o, true);
          if (b.pin && !e._noKnockback) { e.vx = 0; e.vy = 0; }
          if (!b.pierce) { b.t = b.life; break; }
        }
      }
      if (b.t >= b.life) { S.fx.push({ k: 'ring', x: b.x, y: b.k === 'wave' ? b.y - 0.3 : b.y, R: 0.5, c: C_EDGE, t: 0, life: 0.15 }); S.shots.splice(i, 1); }
    }
    // the thrown Aegis: ricochets off foes AND walls (each bounce hits harder and glows brighter), then curves home
    const A = S.aegis;
    if (A) {
      A.t += dt; A.spin += dt * (25 + A.power * 6);
      A.trail.push([A.x, A.y]); if (A.trail.length > 12) A.trail.shift();
      if (A.st === 'out' || A.st === 'seek') {
        if (A.st === 'seek') {
          if (!A.tgt || A.tgt.dead) A.st = 'out';
          else { const dx = ex(A.tgt) - A.x, dy = ey(A.tgt) - A.y, d = Math.hypot(dx, dy) || 1, sp = 26 + A.power * 2; A.vx = dx / d * sp; A.vy = dy / d * sp; }
        }
        const nx = A.x + A.vx * dt, ny = A.y + A.vy * dt;
        if (FK.blocked(nx - 0.15, ny - 0.15, 0.3, 0.3)) {   // a wall or floor: bounce off it
          const bx = FK.blocked(nx - 0.15, A.y - 0.15, 0.3, 0.3), by = FK.blocked(A.x - 0.15, ny - 0.15, 0.3, 0.3);
          if (bx || !by) A.vx = -A.vx; if (by || !bx) A.vy = -A.vy;
          A.wb--; A.power++; A.st = 'out';
          S.fx.push({ k: 'ring', x: A.x, y: A.y, R: 0.7 + A.power * 0.1, c: A.power >= 3 ? C_GOLD : C_EDGE, t: 0, life: 0.25 });
          FK.tone(700 + A.power * 140, { dur: 0.07, vol: 0.1, type: 'square' }); FK.hitstop(0.02);
          if (A.wb < 0) A.st = 'back';
        } else { A.x = nx; A.y = ny; }
        A.d += Math.hypot(A.vx, A.vy) * dt;
        if (A.st !== 'back') for (const e of FK.foes()) {
          if (A.hits.has(e) || Math.abs(ex(e) - A.x) > 0.6 + (e.w || 0.9) / 2 || Math.abs(ey(e) - A.y) > 0.6 + (e.h || 0.9) / 2) continue;
          A.hits.add(e); A.power++;
          hit(S, p, e, 2 + A.power, { kx: (Math.sign(A.vx) || 1) * (5 + A.power), ky: -4 - A.power, stun: 0.6, big: A.power >= 3, stop: 0.04 }, true);
          FK.tone(900 + A.power * 160, { dur: 0.08, vol: 0.12, type: 'square' });
          S.fx.push({ k: 'ring', x: A.x, y: A.y, R: 0.9, c: A.power >= 3 ? C_GOLD : C_EDGE, t: 0, life: 0.25 });
          A.b--;
          let next = null, nd = 8;
          if (A.b > 0) for (const o of FK.foes()) { if (A.hits.has(o)) continue; const d = Math.hypot(ex(o) - A.x, ey(o) - A.y); if (d < nd) { nd = d; next = o; } }
          if (next) { A.tgt = next; A.st = 'seek'; } else { A.vx = -A.vx * 0.9; A.vy = -Math.abs(A.vy) - 6; A.st = 'out'; }   // nobody left: it bounces back off them
          if (A.power > 1) FK.label(S, p, 'RICOCHET x' + A.power, A.power >= 3 ? C_GOLD : C_EDGE, A.power >= 3);
          break;
        }
        if (A.t > 2.6 || A.d > 26) A.st = 'back';
      } else {   // flying home on a curve, faster and faster
        const dx = pcx(p) - A.x, dy = pcy(p) - 0.2 - A.y, d = Math.hypot(dx, dy) || 1;
        A.homeT = (A.homeT || 0) + dt;
        const sp = (A.fast || tal(S, 'magnet') ? 36 : 22) + A.homeT * 30;
        if (d < 0.8 || A.t > 6) {
          S.aegis = null; FK.tone(1300, { dur: 0.08, vol: 0.08 });
          if (A.power >= 3) { gainHype(S, 15); S.empower = true; FK.label(S, p, 'TRICK SHOT! x' + A.power, C_GOLD, true); [1046, 1319, 1568].forEach((f, i) => FK.tone(f, { dur: 0.15, vol: 0.09, delay: i * 0.05 })); }
          else { gainHype(S, 6); FK.label(S, p, 'CATCH!', C_EDGE, false); }
          if (A.hits.size) S.guardPips = Math.min(S.guardMax, S.guardPips + 1);
        } else {
          const tx = dx / d * sp, ty = dy / d * sp; A.vx += (tx - A.vx) * Math.min(1, dt * 8); A.vy += (ty - A.vy) * Math.min(1, dt * 8);
          A.x += A.vx * dt; A.y += A.vy * dt;
          if (tal(S, 'magnet')) for (const e of FK.within(A.x, A.y, 0.9)) if (!A.back.has(e)) { A.back.add(e); hit(S, p, e, 1, { kx: Math.sign(A.vx) * 3, ky: -3, stun: 0.9 }, true); }
        }
      }
    }
    // Echo Rush afterimages: each replays the cut along his path a beat later
    for (let i = S.echoes.length - 1; i >= 0; i--) {
      const c = S.echoes[i]; c.t += dt;
      if (c.t >= 0 && !c.done) {
        c.done = true; FK.whoosh(false, false);
        for (const e of foesOnLine(c.x0, c.y0, c.x1, c.y1, 0.7)) hit(S, p, e, 1.3, { kx: c.f * 4, ky: -4, stun: 0.45 }, true);
        S.fx.push({ k: 'ghost', x: c.x1, y: c.y1, f: c.f, t: 0, life: 0.25, c: C_BLITZ }); S.fx.push({ k: 'bolt', x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, t: 0, life: 0.18 });
      }
      if (c.t > 0.3) S.echoes.splice(i, 1);
    }
    // Static Slide trails: zap whoever stands on them
    for (let i = S.trails.length - 1; i >= 0; i--) {
      const tr = S.trails[i]; tr.t += dt;
      if (Math.floor(tr.t / 0.3) !== tr.n) { tr.n = Math.floor(tr.t / 0.3); for (const e of FK.foes()) if (ex(e) > tr.x0 - 0.4 && ex(e) < tr.x1 + 0.4 && Math.abs(e.y + (e.h || 0.9) - tr.fy) < 0.6) { hit(S, p, e, 1, { kx: 0, ky: -4, stun: 0.5 }, true); S.fx.push({ k: 'bolt', x0: ex(e), y0: tr.fy, x1: ex(e) + 0.3, y1: ey(e) - 0.5, t: 0, life: 0.15 }); } }
      if (tr.t > tr.life) S.trails.splice(i, 1);
    }
    // the Aegis wall: shoves foes out and keeps them on the far side
    for (let i = S.walls.length - 1; i >= 0; i--) {
      const w = S.walls[i]; w.t += dt;
      for (const e of FK.foes()) {
        const dx = ex(e) - w.x; if (Math.abs(dx) > 0.5 + (e.w || 0.9) / 2 || ey(e) < w.fy - 2.6 || ey(e) > w.fy + 0.3) continue;
        if (!w.hit.has(e)) { w.hit.add(e); hit(S, p, e, 3, { kx: w.f * 10, ky: -5, stun: 0.6, big: true }, true); }
        if (!e._noKnockback) { e.x = w.x + w.f * (0.5 + (e.w || 0.9) / 2) - (e.w || 0.9) / 2; e.vx = w.f * Math.max(3, Math.abs(e.vx || 0)); }
      }
      if (w.t > w.life) S.walls.splice(i, 1);
    }
    // afterimages: burst after their fuse
    for (let i = S.ghosts.length - 1; i >= 0; i--) {
      const g = S.ghosts[i]; g.t += dt;
      if (g.t >= g.fuse) {
        for (const e of FK.within(g.x, g.y, 2.1)) hit(S, p, e, 2, { kx: (Math.sign(ex(e) - g.x) || 1) * 5, ky: -6, stun: 1.0 }, true);
        S.fx.push({ k: 'ring', x: g.x, y: g.y, R: 2.1, c: '#c9c9ff', t: 0, life: 0.35 }); S.fx.push({ k: 'flash', x: g.x, y: g.y, R: 1.2, c: '#c9c9ff', t: 0, life: 0.2 });
        FK.noise({ dur: 0.15, cut: 1200, q: 1, vol: 0.18 });
        S.ghosts.splice(i, 1);
      }
    }
    // pillars of dawn: three ticks, then a launch
    for (let i = S.pillars.length - 1; i >= 0; i--) {
      const pl = S.pillars[i]; pl.t += dt;
      const tick = Math.floor(pl.t / 0.12);
      if (tick !== pl.n && tick <= 4) {
        pl.n = tick; const last = tick === 4;
        for (const e of FK.foes()) if (Math.abs(ex(e) - pl.x) < 0.8 + (e.w || 0.9) / 2 && ey(e) > pl.fy - 6.5 && ey(e) < pl.fy + 0.5)
          hit(S, p, e, last ? 3 * (1 + 0.5 * pl.pw) : 1, last ? { kx: 0, ky: -18, stun: 0.7, big: true, stop: 0.08 } : { kx: 0, ky: -6, stun: 0.3 }, true);
      }
      if (pl.t > pl.life) S.pillars.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ his dash (called by the game's dash)
  window.__protagDash = function () {
    const p = window._gamePlayer, S = H.state();
    if (!p || !S || (window._gameMode && window._gameMode() !== 'play')) return;
    if (!(p.dashCharges > 0) || p.isDashing || p.dashCooldown > 0) return;
    if ((S.seq && !canCancel(S)) || S.lagT > 0) return;
    if (S.guard) aegisUp(S, p, true);
    const o = optFor(S, 'dash'), k = FK.keys();
    const aim = k.up && !k.down ? 'up' : (k.down && !k.up && !p.onGround) ? 'down' : 'side';
    const f = k.right ? 1 : k.left ? -1 : FK.face(p);
    p.dashDir = f; p.lastMoveDir = f;
    p.dashCharges--; p.dashCooldown = climax(S) ? 0.05 : (o.cd || 0.4);
    if (window._trackDash) { try { window._trackDash(); } catch (e) {} }
    startSeq(S, o.seq, { f, aim, W: (o.W || 0) * windMul(S, o), heavy: !!o.W, dur: 0.3, lag: o.W ? 0.3 : 0.08, noCancel: !!o.W });
    FK.label(S, p, o.name.toUpperCase(), climax(S) ? C_GOLD : C_EDGE, !!o.W);
  };

  // ------------------------------------------------------------------ the fighter
  const MOVES = { ground: {}, air: {} };
  for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) MOVES[st][d] = { name: 'Strike', cd: 0.05 };
  const FD = { windup: 0.02, active: 0.06, endlag: 0.04, root: false };
  const MFD = {}; for (const st of ['ground', 'air']) for (const d of ['neutral', 'side', 'up', 'down']) MFD[st + '_' + d] = FD;
  const ACT = {};
  for (const sl of SLOTS) if (sl.k !== 'dash') ACT[sl.k] = (p, f, pw, S) => {
    const o = optFor(S, sl.k);
    if (S.guard) aegisUp(S, p);
    if (o.seq === 'toss' && S.aegis) { if (S.aegis.st !== 'back') { S.aegis.st = 'back'; S.aegis.fast = true; FK.tone(700, { dur: 0.08, vol: 0.06 }); } return 'RECALL!'; }
    const extra = {};
    if (o.seq === 'toss') { extra.dir = aimDir(FK.keys(), p, f, true); extra.noCancel = true; }
    if (S.form === 'blitz') {   // Blitz: quicker, and every move cancels into the next once its first cut is out
      extra.blitz = true; extra.k = (tal(S, 'overdrive') ? 0.8 : 1) * (climax(S) ? 0.85 : 1);
      if ((S.static || 0) >= 5) { S.static = 0; S.overT = 0.5; S.overHits = new Set(); FK.label(S, p, '⚡ OVERLOAD!', C_BLITZ, true); FK.noise({ dur: 0.25, cut: 5000, cutEnd: 1500, q: 2, vol: 0.18 }); }
      S.fx.push({ k: 'ghost', x: pcx(p), y: pcy(p), f, t: 0, life: 0.22, c: C_BLITZ });
    }
    if (o.seq === 'edge') {   // the string: the next cut follows on from the last one
      const prev = S.seq && S.seq.kind === 'edge' ? S.seq.step : (S.chain && S.chain.k === 'edge' && S.chain.t > 0 ? S.chain.step : -1);
      extra.step = prev >= 0 && prev < 2 ? prev + 1 : 0; S.chain = null;
    }
    if (o.recharge) S.cds[o.seq] = o.recharge;
    startSeq(S, o.seq, Object.assign({ f, pw: pw || 0, W: (o.W || 0) * windMul(S, o), heavy: !!o.W, dur: (o.W || 0) + 0.35, lag: lagFor(S, o), noCancel: !!(o.W || o.noCancel) }, extra));
    if (o.once) S[o.once] = true;
    if (o.W) FK.tone(160, { dur: 0.2, vol: 0.08, type: 'sawtooth', slide: 240 });
    return o.name.toUpperCase() + (extra.step ? ' ' + (extra.step + 1) : '');
  };

  const H = FK.define({
    id: ID, plug: 'protag',
    def: { name: 'The Protagonist', icon: '🗡️', tier: 'retro', color: C_EDGE, color2: C_GOLD,
      ability: 'Main-character energy: 3 forms (Sword, Aegis, Blitz), 36 swappable sword moves, a Skill Tree, Hype and CLIMAX',
      desc: 'A young hero with a sword and the Aegis. S + a direction for his moves, hold S to power one up, and once a move lands, cancel it into the next. F cycles his forms: SWORD (4 moves to choose from in every slot), AEGIS (heavy shield moves, the Bulwark parry, the Aegis throw) and BLITZ (fast melee that charges forward). K at full Hype: CLIMAX.' },
    stats: { speed: 1.1, jump: 1.05, maxJumps: 2, maxDashes: 1, hp: 3 },
    statMod: S => ({
      hp: 3 + tal(S, 'vit') + ((S.lv || 1) >= 20 ? 1 : 0),
      speed: 1.1 * (1 + 0.1 * tal(S, 'swift')) * (climax(S) ? 1.15 : 1) * (S.form === 'aegis' ? 0.8 : S.form === 'blitz' ? 1.2 : 1) * (S.guard && S.guard.plant ? 0.3 : 1),
      maxJumps: 2 + tal(S, 'sky'),
      maxDashes: 1 + tal(S, 'dashx'),
    }),
    moves: MOVES, mfd: MFD,
    fresh: () => ({
      seq: null, pose: PO.idle, target: PO.idle, rate: 18, run: 0, rot: 0, glow: 0, dark: 0,
      load: Object.assign({}, PROG.equip), tal: Object.assign({}, PROG.tal), lv: PROG.lv, cpu: false,
      shots: [], ghosts: [], pillars: [], aegis: null, hook: null, guard: null, guardMax: 3 + (PROG.tal.bastion ? 1 : 0), guardPips: 3 + (PROG.tal.bastion ? 1 : 0),
      guardCD: 0, brokeT: 0, pipT: 0, hype: PROG.lv >= 30 ? 50 : 0, climaxT: 0, climaxMax: 8, combo: 0, comboT: 0, hitN: 0,
      airUp: false, airSide: false, airStep: false, float: 0, chain: null, parrySeen: false, wasStun: false, plotUsed: false, counterT: 0,
      lagT: 0, cds: {},
      form: 'sword', formCD: 0, burn: 0, shieldAt: 'front', walls: [], echoes: [], trails: [], static: 0, overT: 0, overHits: new Set(), orbit: null, empower: false,
    }),
    busy: S => (!!S.seq && !canCancel(S)) || (S.brokeT || 0) > 0 || (S.lagT || 0) > 0,
    pressS(p, S) { if (S.guard && !(S.seq && S.seq.kind === 'bulwark')) aegisUp(S, p); return false; },   // (mashing S can't cut a Bulwark short)
    can(key, S) {
      const o = optFor(S, key);
      if (o && o.once && S[o.once]) return o.name + ' comes back when you land';
      if (o && S.cds[o.seq] > 0) return o.name + ' recharging (' + S.cds[o.seq].toFixed(1) + 's)';
      if (o && S.seq && S.seq.kind === o.seq && o.seq !== 'edge') return 'finish the ' + o.name + ' first';   // no cancelling a move into itself (Edge Rush's 3 cuts are one string)
      return null;
    },
    act: ACT,
    charged: (() => { const c = {}; for (const d of ['neutral', 'side', 'up', 'down']) c[d] = (p, f, S, air) => {
      const m = CHARGED[S.form || 'sword'][(air ? 'air_' : 'ground_') + d];
      if (S.guard) aegisUp(S, p);
      startSeq(S, m.seq, { f, pw: 1, noCancel: true, dur: 0.6, lag: 0.35 });
      S.fx.push({ k: 'ring', x: pcx(p), y: pcy(p), R: 1.4, c: FORM_INFO[S.form || 'sword'].c, t: 0, life: 0.25 });
      return m.icon + ' ' + m.name.toUpperCase();
    }; return c; })(),
    onTeleport(p, S) { S.seq = null; S.shots.length = 0; S.ghosts.length = 0; S.pillars.length = 0; S.walls.length = 0; S.echoes.length = 0; S.trails.length = 0; S.orbit = null; S.aegis = null; S.guard = null; S.rot = 0; S.dark = 0; },
    step(p, dt, S, k, jumpEdge) {
      if (p.onGround) { S.airUp = false; S.airSide = false; S.airStep = false; }
      const stun = p.hitstun > 0;
      if (stun && !S.wasStun) {   // he takes a punch: Hype, and his move is knocked out of him (not during an Unshakable windup)
        gainHype(S, 8);
        const q = S.seq, armored = q && q.W && q.t < q.W && tal(S, 'heavy');
        if (!armored && !(q && q.kind === 'finale')) { S.seq = null; S.rot = 0; S.dark = 0; }
        if (S.guard) aegisUp(S, p, true);
      }
      S.wasStun = stun;
      if (S.chain && S.chain.t > 0) S.chain.t -= dt;
      if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
      if (S.counterT > 0) S.counterT -= dt;
      if (S.climaxT > 0) {
        S.climaxT -= dt;
        if (Math.random() < 0.35) S.fx.push({ k: 'mote', x: pcx(p) + (Math.random() - 0.5) * 1.4, y: p.y + p.h, tx: pcx(p) + (Math.random() - 0.5), ty: p.y - 0.8, t: 0, life: 0.5, c: C_GOLD });
        if (S.climaxT <= 0) { S.climaxT = 0; FK.label(S, p, 'CLIMAX OVER', '#cfd6e6', false); }
      }
      if (S.guardCD > 0) S.guardCD -= dt;
      if (S.brokeT > 0) { S.brokeT -= dt; p.vx *= 0.5; }
      // a parry landed (the kit's or Smash's): perfect parry, block, or a Riposte
      if (p._parried > 0 && !S.parrySeen) { S.parrySeen = true; onParry(S, p); }
      if (!(p._parried > 0)) S.parrySeen = false;
      // guarding: every hit that lands is a parry; he can't be countered by the kit (he does his own)
      if (S.guard) {
        S.guard.t += dt;
        p._parryT = Math.max(p._parryT || 0, 0.06); p._parryGrab = true;
        if (S.guard.auto != null) { S.guard.auto -= dt; if (S.guard.auto <= 0) aegisUp(S, p); }
      } else p._parryGrab = false;
      if (S.guardPips < S.guardMax) { S.pipT += dt; if (S.pipT > 1.6) { S.pipT = 0; S.guardPips++; } }
      if (S.formCD > 0) S.formCD -= dt;
      if (S.overT > 0) S.overT -= dt;
      if (S.form !== 'aegis' || !(S.seq && S.seq.kind === 'aspin')) S.orbit = null;
      S.shieldAt = 'front';
      // Unshakable: armor through a heavy windup
      if (S.seq && S.seq.W && S.seq.t < S.seq.W && tal(S, 'heavy')) p._armorT = Math.max(p._armorT || 0, 0.06);
      S.rate = 18; S.glow = 0;
      if (S.lagT > 0) S.lagT -= dt;
      for (const k in S.cds) if (S.cds[k] > 0) S.cds[k] -= dt;
      if (S.seq) { const had = S.seq; had.t += dt; const fn = SEQ[had.kind]; if (fn) fn(p, dt, S, had); else S.seq = null; if (!S.seq && had.lag) S.lagT = had.lag; }
      if (!S.seq) { S.rot = 0; S.hook = null; S.dark = 0; }
      if (S.seq && S.seq.landed && jumpEdge && !S.seq.noCancel) { S.seq = null; S.rot = 0; }   // jump-cancel a move that hit
      if (S.float > 0) { S.float -= dt; if (!p.onGround) p.vy = Math.min(p.vy, 1.2); }
      stepWorld(p, dt, S);
      if (!S.seq) {
        if (S.guard) S.target = PO.guard;
        else if (S.brokeT > 0) S.target = PO.stagger;
        else S.target = FK.locomotion(S, p, dt, PO, { aF: [0.6 + Math.sin(S.run || 0) * 0.35, 0.7], sw: 3.0 + Math.sin(S.run || 0) * 0.12 });
        if (S.guard || S.brokeT > 0) S.rate = 30;
      }
      S.pose = FK.lerpPose(S.pose, S.target, 1 - Math.exp(-dt * S.rate));
    },

    // ---------------------------------------------------------------- his look
    drawBody(ctx, px, py, pw, ph, t, S, p) {
      const q = S ? S.pose : PO.idle, CL = S && climax(S), G = S ? S.glow || 0 : 0;
      const crouchK = p && p.isCrouching && p._origH && p.h && p._origH > p.h ? p._origH / p.h : 1;   // crouched: the box is shorter, he isn't
      const s = ph * crouchK / U, cx = px + pw / 2, fy = py + ph;
      const Wu = Math.max(18, Math.min(27, pw / s * (crouchK > 1 ? 1 : 1)));   // his width in units (the old drawing was sized from the box)
      const bw = 0.68 * Wu, bh = 21.6, br = 0.16 * Wu, hr = 0.22 * Wu;
      ctx.save();
      if (S && S.rot) { ctx.translate(cx, fy - ph * 0.45); ctx.rotate(S.rot); ctx.translate(-cx, -(fy - ph * 0.45)); }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (CL || G > 0) {   // golden aura in Climax, white light gathering in a heavy windup
        const r = ph * (0.62 + 0.08 * Math.sin(t * 10)), c = CL ? '255,215,0' : '255,255,255', a = CL ? 0.42 : 0.35 * G;
        const ag = ctx.createRadialGradient(cx, fy - ph * 0.45, ph * 0.1, cx, fy - ph * 0.45, r); ag.addColorStop(0, `rgba(${c},${a})`); ag.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(cx, fy - ph * 0.45, r, 0, Math.PI * 2); ctx.fill();
      }
      const vx = p ? p.vx || 0 : 0, vy = p ? p.vy || 0 : 0, air = p && !p.onGround;
      const stretch = air ? Math.min(0.1, Math.abs(vy) * 0.005) : 0;
      const hipX = cx + (q.x || 0) * s, hipY = fy - 5 * s + (q.y || 0) * s * 0.6;
      if (S && S.form === 'blitz') {   // Blitz: crackling orange streaks trailing behind him
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = C_BLITZ; ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round';
        const sp = Math.min(1, Math.abs(vx) / 6) * 0.7 + 0.3;
        for (let i = 0; i < 3; i++) { const yy = fy - (8 + i * 7) * s, j = Math.sin(t * 30 + i * 2) * 2 * s; ctx.globalAlpha = sp * (0.55 - i * 0.12); ctx.beginPath(); ctx.moveTo(cx - 7 * s, yy + j); ctx.lineTo(cx - (15 + 10 * sp) * s, yy - j); ctx.stroke(); }
        ctx.restore();
      }
      // the two short legs, swinging from the hips (+ = toward where he faces)
      const leg = (dx, L) => { ctx.save(); ctx.translate(hipX + dx * s, hipY - 1.5 * s); ctx.rotate(-(L[0] + 0.5 * L[1]) * 0.8); ctx.fillStyle = C_LEGS; ctx.beginPath(); ctx.roundRect(-2 * s, 0, 4 * s, 7.4 * s, 2 * s); ctx.fill(); ctx.restore(); };
      leg(-4.9 * Wu / 23, q.lB); leg(0.8 * Wu / 23, q.lF);
      const guarding = S && S.guard, aegisHome = !S || (!S.aegis && !S.orbit), held = !!(S && aegisHome && (guarding || S.form === 'aegis'));
      ctx.save(); ctx.translate(hipX, hipY); ctx.rotate(q.lean * 0.8); ctx.scale(1 - stretch * 0.5, 1 + stretch);
      if (aegisHome && !held) shield(ctx, -bw * 0.42 * s, -11 * s, 4.6 * s, t, false, CL);   // the Aegis on his back
      // the body: a rounded blue capsule with the gold belt
      ctx.fillStyle = CL ? '#6d80ff' : C_BODY; ctx.beginPath(); ctx.roundRect(-bw / 2 * s, (0.2 - bh) * s, bw * s, bh * s, br * s); ctx.fill();
      ctx.fillStyle = C_BODY2; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.roundRect(-bw / 2 * s, (0.2 - bh) * s, bw * 0.22 * s, bh * s, br * s); ctx.fill(); ctx.globalAlpha = 1;   // a little shade on his back
      ctx.fillStyle = C_TRIM; ctx.beginPath(); ctx.roundRect(-bw / 2 * s, -10 * s, bw * s, 3 * s, 0.05 * Wu * s); ctx.fill();
      // the gold cape off his back, flowing with how fast he moves
      const flow = Math.min(1, Math.abs(vx) / 8 + (air ? 0.3 : 0)), wave = Math.sin(t * 4 + flow * 2) * 3 * s;
      ctx.fillStyle = C_TRIM; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(-bw * 0.47 * s, (0.2 - bh * 0.89) * s);
      ctx.quadraticCurveTo((-bw * 0.97 - 6 * flow) * s, (-bh * 0.42 + 3 * flow) * s + wave, (-bw * 0.6 - 10 * flow) * s, (-0.5 + 1.5 * flow) * s);
      ctx.lineTo(-bw * 0.42 * s, -1.2 * s); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      // the head: round, with his big eyes (they narrow when he means business)
      ctx.save(); ctx.translate(0, -19 * s); ctx.rotate(q.head || 0);
      ctx.fillStyle = C_SKIN; ctx.beginPath(); ctx.arc(0, 0, hr * s, 0, Math.PI * 2); ctx.fill();
      const ex0 = -0.02 * Wu * s, eg = 0.207 * Wu * s, ew = 0.11 * Wu * s, eh = 0.12 * Wu * s, pwd = 0.062 * Wu * s, pht = 0.076 * Wu * s, look = 0.034 * Wu * s;
      const blink = !S || (Math.sin(t * 1.3) > 0.995) ? 0.15 : 1, focus = S && (S.seq || S.guard || CL || G > 0);
      for (const d of [-1, 1]) {
        const x = ex0 + d * eg, y = -0.03 * Wu * s;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, ew, eh * blink, 0, 0, Math.PI * 2); ctx.fill();
        if (blink > 0.5) {
          ctx.fillStyle = CL ? '#8a5a00' : C_PUPIL; ctx.beginPath(); ctx.ellipse(x + look, y + 0.4 * s, pwd, pht, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x + look - 0.65 * s, y - 0.65 * s, 0.6 * s, 0, Math.PI * 2); ctx.fill();
          if (focus) { ctx.fillStyle = C_SKIN; ctx.beginPath(); ctx.ellipse(x, y - eh * 0.75, ew * 1.15, eh * 0.55, d * -0.25, 0, Math.PI * 2); ctx.fill(); }   // determined lids
        }
      }
      ctx.restore();
      // the sword: it floats at his front side as it always did, and sweeps through each move
      const sh = [1.8 * s, -13 * s], A0 = q.aF[0], A1 = A0 + q.aF[1];
      const gx = sh[0] + (Math.sin(A0) * 3.2 + Math.sin(A1) * 3.2) * s, gy = sh[1] + (Math.cos(A0) * 3.2 + Math.cos(A1) * 3.2) * s;
      ctx.save(); ctx.translate(gx + 1.5 * s, gy); ctx.rotate(Math.PI - (q.sw != null ? q.sw : A1)); sword(ctx, s, t, CL, G, S && S.seq, S && S.form === 'blitz'); ctx.restore();
      if (held) {   // the Aegis in his hand: in front (guarding / Aegis form), overhead, under his feet, or spinning round him
        const at = S.shieldAt || 'front', pf = !!guarding && S.guard.t <= perfectWin(S);
        if (at === 'up') shield(ctx, 2 * s, -32 * s, 7 * s, t, true, CL, pf);
        else if (at === 'rotor') { ctx.save(); ctx.translate(2 * s, -31 * s); ctx.scale(Math.abs(Math.cos(t * 24)) * 0.8 + 0.2, 0.45); shield(ctx, 0, 0, 9 * s, t, true, CL, pf); ctx.restore(); }
        else if (at === 'down') shield(ctx, 0, 4 * s, 7 * s, t, true, CL, pf);
        else if (at === 'spin') { const a = t * 16; shield(ctx, Math.cos(a) * 13 * s, -11 * s + Math.sin(a) * 9 * s, 5.5 * s, t, true, CL, pf); }
        else shield(ctx, bw * 0.55 * s, -11 * s, 6 * s, t, true, CL, pf);
      }
      ctx.restore();
      ctx.restore();
    },
    drawWorld(ctx, V, S) {
      const p = V.p, T = V.T;
      if (S.dark > 0) {   // the Final Chapter: the world dims around him
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45 * S.dark; ctx.fillStyle = '#05040c';
        ctx.fillRect(V.SX(pcx(p)) - 2000, V.SY(pcy(p)) - 2000, 4000, 4000); ctx.restore();
      }
      for (const b of S.shots) {
        const x = V.SX(b.x), y = V.SY(b.y), ang = Math.atan2(b.vy, b.vx), fade = Math.min(1, (b.life - b.t) * 6);
        if (b.k === 'giant') { ctx.save(); ctx.translate(x, y); ctx.scale(Math.abs(Math.cos(b.t * 18)) * 0.6 + 0.4, 1); shield(ctx, 0, 0, T * 0.95, V.now, false, climax(S)); ctx.restore(); continue; }
        if (b.k === 'cres') FK.crescent(ctx, x - Math.cos(ang) * T * 0.5, y - Math.sin(ang) * T * 0.5, T * (0.9 + b.R * 0.4), ang - 1.15, ang + 1.15, T * 0.35, climax(S) ? C_GOLD : C_EDGE, 0.9 * fade);
        else if (b.k === 'wave') {
          for (let i = 0; i < 4; i++) { const xx = x - Math.sign(b.vx) * i * T * 0.35, hgt = T * (0.9 - i * 0.18); ctx.beginPath(); ctx.moveTo(xx - T * 0.22, y); ctx.lineTo(xx, y - hgt); ctx.lineTo(xx + T * 0.22, y); ctx.closePath(); FK.glow(ctx, i ? C_EDGE : '#ffffff', 0.85 * fade * (1 - i * 0.2)); ctx.fill(); }
        } else {
          const L = b.k === 'spear' ? 1.4 : 0.8, pts = [];
          for (let j = 0; j <= 5; j++) pts.push([x - Math.cos(ang) * T * L * j / 5, y - Math.sin(ang) * T * L * j / 5]);
          FK.taper(ctx, pts, T * (b.k === 'spear' ? 0.18 : 0.13), b.k === 'spear' ? '#c9ecff' : C_EDGE, 0.95 * fade);
        }
      }
      if (S.aegis) {   // the Aegis spinning through the air: a glowing trail, bigger and golder with every bounce
        const A = S.aegis, x = V.SX(A.x), y = V.SY(A.y), pw = Math.min(5, A.power || 0), col = pw >= 3 ? C_GOLD : C_EDGE, r = T * (0.42 + pw * 0.05);
        (A.trail || []).forEach((q2, j, arr) => { const u = (j + 1) / arr.length; ctx.beginPath(); ctx.arc(V.SX(q2[0]), V.SY(q2[1]), r * 0.8 * u, 0, Math.PI * 2); FK.glow(ctx, col, 0.35 * u); ctx.fill(); });
        ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, Math.PI * 2); FK.glow(ctx, col, 0.25 + pw * 0.08); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.translate(x, y); ctx.rotate(A.spin * 0.15); ctx.scale(Math.abs(Math.cos(A.spin)) * 0.7 + 0.3, 1); shield(ctx, 0, 0, r, V.now, pw >= 3, climax(S) || pw >= 3); ctx.restore();
        if (pw >= 2) FK.star(ctx, x, y, r * 1.6, V.now * 8, '#ffffff', 0.35, 4);
      }
      if (S.orbit) {   // Aegis Orbit: the shield circling him
        const x = V.SX(S.orbit.x), y = V.SY(S.orbit.y);
        ctx.beginPath(); ctx.arc(V.SX(pcx(p)), V.SY(pcy(p)), T * S.orbit.r, 0, Math.PI * 2); FK.glow(ctx, C_EDGE, 0.25); ctx.lineWidth = 3; ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.translate(x, y); ctx.rotate(V.now * 20); shield(ctx, 0, 0, T * 0.45, V.now, true, climax(S)); ctx.restore();
      }
      for (const tr of (S.trails || [])) {   // Static Slide: a crackling strip on the floor
        const x0 = V.SX(tr.x0), x1 = V.SX(tr.x1), y = V.SY(tr.fy), a = tr.life - tr.t < 0.3 ? (tr.life - tr.t) / 0.3 : 1, n = Math.max(3, Math.floor((x1 - x0) / 8));
        ctx.beginPath(); ctx.moveTo(x0, y - 2);
        for (let i = 1; i <= n; i++) ctx.lineTo(x0 + (x1 - x0) * i / n, y - 2 - (Math.sin(V.now * 40 + i * 2.3) > 0 ? 5 : 0));
        FK.glow(ctx, C_BLITZ, 0.8 * a); ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillRect(x0, y - 2, x1 - x0, 2);
      }
      for (const g of S.ghosts) {   // afterimage: a pale copy that flickers faster as it is about to burst
        const x = V.SX(g.x), y = V.SY(g.y), u = g.t / g.fuse, on = Math.sin(g.t * (10 + u * 50)) > -0.3;
        if (!on) continue;
        ctx.beginPath(); ctx.ellipse(x, y, T * 0.4, T * 0.62, 0, 0, Math.PI * 2); FK.glow(ctx, '#c9c9ff', 0.35 + 0.3 * u); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, T * (0.3 + u * 1.6), 0, Math.PI * 2); FK.glow(ctx, '#c9c9ff', 0.3 * u); ctx.lineWidth = 2; ctx.stroke();
      }
      for (const w of (S.walls || [])) {   // the Aegis wall: a pane of blue light with a gold rim
        const x = V.SX(w.x), y = V.SY(w.fy), a = Math.min(1, w.t / 0.1) * (w.life - w.t < 0.4 ? (w.life - w.t) / 0.4 : 1), hgt = T * 2.6;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * a; ctx.fillStyle = '#7cdbff'; ctx.fillRect(x - T * 0.22, y - hgt, T * 0.44, hgt);
        ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = C_GOLD; ctx.lineWidth = 2; ctx.strokeRect(x - T * 0.22, y - hgt, T * 0.44, hgt);
        FK.star(ctx, x, y - hgt * 0.55, T * 0.22, -Math.PI / 2, C_GOLD, a, 5); ctx.restore();
      }
      for (const pl of S.pillars) {   // pillar of dawn: a column of light
        const x = V.SX(pl.x), y = V.SY(pl.fy), u = pl.t / pl.life, w = T * (0.4 + 0.5 * Math.sin(Math.min(1, u * 1.6) * Math.PI)), hgt = T * 6.5 * Math.min(1, u * 4);
        const gr = ctx.createLinearGradient(0, y, 0, y - hgt); gr.addColorStop(0, 'rgba(255,240,180,0.95)'); gr.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - Math.max(0, u - 0.7) / 0.3; ctx.fillStyle = gr; ctx.fillRect(x - w, y - hgt, w * 2, hgt);
        FK.glow(ctx, '#ffffff', 0.8 * (1 - u)); ctx.fillRect(x - w * 0.3, y - hgt, w * 0.6, hgt);
      }
      if (S.hook) {   // the chain
        const h = FK.local(V, p, FK.face(p), 0.6, p.h * 0.55), x = V.SX(S.hook.x), y = V.SY(S.hook.y), n = Math.max(2, Math.floor(Math.hypot(x - h[0], y - h[1]) / 7));
        FK.solid(ctx, '#c9d3e0', 1);
        for (let i = 0; i <= n; i++) { const u = i / n; ctx.beginPath(); ctx.ellipse(h[0] + (x - h[0]) * u, h[1] + (y - h[1]) * u, 3, 2, Math.atan2(y - h[1], x - h[0]) + (i % 2) * 1.57, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + Math.sign(x - h[0]) * 8, y); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
      }
      // over his head: Hype (from Lv 5), the Guard pips while guarding or when not full, the combo count
      const hx = V.SX(pcx(p)), hy = V.SY(p.y) - T * 0.5;
      if ((S.lv || 1) >= 5) {
        const w = T * 1.1, h = 4, full = S.hype >= 100;
        FK.solid(ctx, 'rgba(10,10,20,0.6)', 1); ctx.fillRect(hx - w / 2 - 1, hy - 1, w + 2, h + 2);
        if (climax(S)) { FK.glow(ctx, C_GOLD, 0.95); ctx.fillRect(hx - w / 2, hy, w * (S.climaxT / (S.climaxMax || 8)), h); }
        else { FK.glow(ctx, full ? (Math.sin(V.now * 12) > 0 ? '#ffffff' : C_GOLD) : C_GOLD2, 0.9); ctx.fillRect(hx - w / 2, hy, w * (S.hype || 0) / 100, h); }
        if (full && !climax(S)) { FK.solid(ctx, '#fff', 1); ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('K!', hx + w / 2 + 8, hy + 6); }
      }
      if (S.form === 'blitz') {   // Blitz: the Static pips (5 = the next move is OVERLOADED)
        const st = S.static || 0;
        for (let i = 0; i < 5; i++) { const x = hx + (i - 2) * T * 0.2, y = hy + T * 0.16; ctx.beginPath(); ctx.arc(x, y, T * 0.055, 0, Math.PI * 2); if (i < st) { FK.glow(ctx, st >= 5 && Math.sin(V.now * 20) > 0 ? '#ffffff' : C_BLITZ, 0.95); ctx.fill(); } else { FK.solid(ctx, 'rgba(10,10,20,0.6)', 1); ctx.fill(); } }
      }
      if (S.guard || S.guardPips < S.guardMax || S.guardCD > 0) {
        for (let i = 0; i < S.guardMax; i++) {
          const x = hx + (i - (S.guardMax - 1) / 2) * T * 0.26, y = hy - T * 0.2, on = i < S.guardPips;
          ctx.beginPath(); ctx.arc(x, y, T * 0.075, 0, Math.PI * 2);
          if (on) { FK.glow(ctx, S.guard ? '#ffffff' : C_EDGE, 0.9); ctx.fill(); } else { FK.solid(ctx, S.guardCD > 0 ? C_RED : '#3a4a66', 0.8); ctx.lineWidth = 1.5; ctx.stroke(); }
        }
      }
      if ((S.combo || 0) >= 3) {
        const x = hx + T * 1.0, y = hy - T * 0.4, sc = 1 + Math.max(0, S.comboT - 1.2) * 2;
        ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, S.comboT * 2);
        ctx.font = '900 13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = '#120d1a'; ctx.strokeText(S.combo + ' HITS', 0, 0);
        ctx.fillStyle = S.combo >= 15 ? C_GOLD : S.combo >= 8 ? '#ffb347' : '#ffffff'; ctx.fillText(S.combo + ' HITS', 0, 0); ctx.restore();
      }
    },
    drawFx(ctx, V, f, u, a) {
      const T = V.T;
      if (f.k === 'arc') {   // a sword swing's trail
        const m = an => f.f > 0 ? an : Math.PI - an, a0 = m(f.a0), a1 = m(f.a1);
        FK.crescent(ctx, V.SX(f.x), V.SY(f.y), T * f.r * (0.92 + u * 0.15), Math.min(a0, a1), Math.max(a0, a1), T * (f.big ? 0.55 : 0.38) * (1 - u * 0.6), f.c, a * 0.95);
        return true;
      }
      if (f.k === 'line') {
        const pts = [[V.SX(f.x1), V.SY(f.y1)], [V.SX(f.x0), V.SY(f.y0)]];
        FK.taper(ctx, pts, T * f.w * (1 - u * 0.7), f.c, a);
        return true;
      }
      if (f.k === 'x') {
        const x = V.SX(f.x), y = V.SY(f.y), r = T * (0.6 + u * 0.5);
        FK.glow(ctx, f.c, a); ctx.lineWidth = 4 * a + 1;
        ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
        return true;
      }
      if (f.k === 'ghost') {
        const x = V.SX(f.x), y = V.SY(f.y);
        ctx.beginPath(); ctx.ellipse(x, y, T * 0.38, T * 0.6, 0, 0, Math.PI * 2); FK.glow(ctx, f.c || C_EDGE, a * 0.45); ctx.fill();
        return true;
      }
      if (f.k === 'mote') {
        const x = V.SX(f.x + (f.tx - f.x) * u), y = V.SY(f.y + (f.ty - f.y) * u);
        FK.star(ctx, x, y, T * 0.12 * a + 1, u * 4, f.c, a, 4);
        return true;
      }
      if (f.k === 'flame') {
        const x = V.SX(f.x), y = V.SY(f.y) + u * T * 0.8;
        ctx.beginPath(); ctx.arc(x, y, T * (0.35 - u * 0.25), 0, Math.PI * 2); FK.glow(ctx, u < 0.4 ? '#fff1a8' : C_GOLD2, a * 0.8); ctx.fill();
        return true;
      }
      if (f.k === 'bolt') {   // a jagged bolt of lightning
        const x0 = V.SX(f.x0), y0 = V.SY(f.y0), x1 = V.SX(f.x1), y1 = V.SY(f.y1), n = 7;
        for (const [w, c] of [[6, C_BLITZ], [2, '#ffffff']]) {
          ctx.beginPath(); ctx.moveTo(x0, y0);
          for (let i = 1; i < n; i++) { const u = i / n, j = (Math.sin(i * 12.9 + f.x0 * 3) * 0.5) * T * 0.5; ctx.lineTo(x0 + (x1 - x0) * u + j, y0 + (y1 - y0) * u - j * 0.4); }
          ctx.lineTo(x1, y1); FK.glow(ctx, c, a); ctx.lineWidth = w * a + 1; ctx.stroke();
        }
        return true;
      }
      if (f.k === 'bigblade') {   // STAR BLADE: a huge sword of light, point down
        const x = V.SX(f.x), y = V.SY(f.y), drop = (1 - Math.min(1, u * 5)) * T * 3, L = T * 4.2;
        ctx.save(); ctx.translate(x, y - drop); ctx.rotate(Math.PI); FK.glow(ctx, C_GOLD, a); ctx.fillRect(-T * 0.22, -L * 0.15, T * 0.44, L);
        FK.glow(ctx, '#ffffff', a); ctx.fillRect(-T * 0.08, -L * 0.15, T * 0.16, L); FK.glow(ctx, C_GOLD, a); ctx.fillRect(-T * 0.7, L * 0.82, T * 1.4, T * 0.18); ctx.restore();
        return true;
      }
      if (f.k === 'parry') {   // PERFECT PARRY: a white flash, a gold starburst, two rings
        const x = V.SX(f.x), y = V.SY(f.y);
        ctx.beginPath(); ctx.arc(x, y, T * (0.8 + u * 2.6), 0, Math.PI * 2); FK.glow(ctx, '#ffffff', 0.55 * a * a); ctx.fill();
        for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + u * 0.6, r1 = T * (0.6 + u * 1.2), r2 = T * (1.4 + u * 3.2); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); FK.glow(ctx, i % 2 ? C_GOLD : '#ffffff', a); ctx.lineWidth = 3 * a + 1; ctx.stroke(); }
        for (const k of [1, 1.7]) { ctx.beginPath(); ctx.arc(x, y, T * (0.5 + u * 3.2 * k), 0, Math.PI * 2); FK.glow(ctx, k > 1 ? '#7cdbff' : C_GOLD, a); ctx.lineWidth = 4 * a + 1; ctx.stroke(); }
        FK.star(ctx, x, y, T * (0.9 + u * 0.8), u * 3, C_GOLD, a, 5);
        return true;
      }
      if (f.k === 'block') {   // a block: a blue flash on the shield and shards flying off
        const x = V.SX(f.x), y = V.SY(f.y);
        ctx.beginPath(); ctx.arc(x, y, T * (0.55 + u * 0.4), -Math.PI / 2 - 1, -Math.PI / 2 + 1); ctx.lineTo(x, y); FK.glow(ctx, '#bfefff', 0.6 * a); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, y, T * 0.25 * (1 + u), T * 0.6 * (1 + u), 0, 0, Math.PI * 2); FK.glow(ctx, '#7cdbff', a); ctx.lineWidth = 3; ctx.stroke();
        for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.45, d = T * (0.4 + u * 1.4); ctx.beginPath(); ctx.moveTo(x + f.f * Math.cos(an) * d, y + Math.sin(an) * d); ctx.lineTo(x + f.f * Math.cos(an) * (d + T * 0.18), y + Math.sin(an) * (d + T * 0.18) + 2); ctx.lineTo(x + f.f * Math.cos(an + 0.2) * d, y + Math.sin(an + 0.2) * d); ctx.closePath(); FK.glow(ctx, '#ffffff', a); ctx.fill(); }
        return true;
      }
      if (f.k === 'cone') {   // AEGIS RAM: the shockwave cone
        const x = V.SX(f.x), y = V.SY(f.y), L = T * (1 + u * 3);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + f.f * L, y - L * 0.55); ctx.quadraticCurveTo(x + f.f * L * 1.15, y, x + f.f * L, y + L * 0.55); ctx.closePath();
        FK.glow(ctx, '#7cdbff', 0.35 * a); ctx.fill(); FK.glow(ctx, '#ffffff', 0.7 * a); ctx.lineWidth = 2; ctx.stroke();
        return true;
      }
      if (f.k === 'geyser') {   // AEGIS GEYSER: a column of blue light
        const x = V.SX(f.x), y = V.SY(f.y), hgt = T * 5 * Math.min(1, u * 4), w = T * 0.7 * (1 - u * 0.6);
        const gr = ctx.createLinearGradient(0, y, 0, y - hgt); gr.addColorStop(0, 'rgba(190,240,255,0.9)'); gr.addColorStop(1, 'rgba(124,219,255,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fillRect(x - w, y - hgt, w * 2, hgt);
        return true;
      }
      if (f.k === 'spike') {   // OATH CIRCLE: a blade of light out of the floor
        const x = V.SX(f.x), y = V.SY(f.y), hgt = T * 1.6 * Math.sin(Math.min(1, u * 2.2) * Math.PI);
        ctx.beginPath(); ctx.moveTo(x - T * 0.14, y); ctx.lineTo(x, y - hgt); ctx.lineTo(x + T * 0.14, y); ctx.closePath(); FK.glow(ctx, f.c || C_GOLD, a); ctx.fill();
        return true;
      }
      if (f.k === 'dome') {   // SKY FORTRESS: a dome of shield over him
        const x = V.SX(f.x), y = V.SY(f.y), r = T * 1.9 * Math.min(1, u * 4);
        ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); FK.glow(ctx, '#7cdbff', 0.35 * a); ctx.fill(); FK.glow(ctx, C_GOLD, a); ctx.lineWidth = 2; ctx.stroke();
        return true;
      }
      if (f.k === 'wings') {
        const x = V.SX(f.x), y = V.SY(f.y);
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * T * (0.5 + u * 0.4), y - T * 0.1, T * 0.55, T * 0.22, s * 0.5, 0, Math.PI * 2); FK.glow(ctx, '#e8f6ff', a * 0.7); ctx.fill(); }
        return true;
      }
      return false;
    },
    ai(I) {
      const S = I.S || {};
      if (!S.cpu) rollCpu(S, I.lvl || 2);
      if (S.seq || (S.guard && !S.guard.form) || S.brokeT > 0) return null;
      const lv = I.lvl || 2, now = performance.now(), open = formsOpen(S);
      if (open.length > 1 && now > (S.nextForm || 0)) { const first = !S.nextForm; S.nextForm = now + 5000 + Math.random() * 7000; if (!first) return { type: 'key', key: 'f' }; }   // switch forms now and then
      if (S.hype >= 100 && S.lv >= 5 && !climax(S) && I.adx < 6) return { type: 'key', key: 'k' };
      if (climax(S) && S.lv >= 10 && I.adx < 8 && Math.random() < 0.12) return { type: 'key', key: 'k' };
      if (S.form === 'aegis' && !I.air && I.adx < 2.2 && Math.abs(I.dy) < 1.5 && !S.guardCD && Math.random() < 0.05 * lv) return { type: 'tap', v: 'down' };   // Bulwark (a perfect parry if it's timed right)
      if (I.air) {
        if (I.dy < -1.5 && !S.airUp) return { type: 'tap', v: 'up' };
        if (I.dy > 1 && I.adx < 1.5) return { type: 'tap', v: 'down' };
        if (I.adx < 2 && Math.abs(I.dy) < 1.6) return { type: 'tap', v: '' };
        if (I.adx < 5 && Math.abs(I.dy) < 1.5 && !S.airSide) return { type: 'tap', v: 'side' };
        return null;
      }
      if (I.killy && I.adx < 4) return { type: 'tap', v: Math.random() < 0.5 ? 'down' : '' };   // a heavy (if equipped) to finish
      if (I.dy < -1.5 && I.adx < 2) return { type: 'tap', v: 'up' };
      if (I.adx < 2.3 && Math.abs(I.dy) < 1.3) return { type: 'tap', v: Math.random() < 0.7 ? '' : 'down' };
      if (I.adx < 7 && Math.abs(I.dy) < 1.2) return { type: 'tap', v: 'side' };
      return null;
    },
    keys: {
      k: () => pressK(H.state(), window._gamePlayer),
      f: () => cycleForm(H.state(), window._gamePlayer),
    },
  });

  // a Smash CPU's own hero: its loadout, level and talents by its difficulty
  function rollCpu(S, lvl) {
    S.cpu = true; S.lv = lvl <= 1 ? 3 : lvl === 2 ? 12 : 30;
    S.load = {};
    for (const sl of SLOTS) { const L = optList(sl.k), n = lvl <= 1 ? 1 : lvl === 2 ? 3 : 4; S.load[sl.k] = L[Math.floor(Math.random() * Math.min(n, L.length))].id; }
    S.tal = lvl >= 3 ? { vit: 1, engine: 1, heavy: 1, aegisform: 1, bastion: 1, blitzform: 1, overdrive: 1, afterburn: 1 } : lvl === 2 ? { engine: 1, aegisform: 1, blitzform: 1 } : {};
    S.form = 'sword';
    S.guardMax = 3 + tal(S, 'bastion'); S.guardPips = S.guardMax;
  }

  // ------------------------------------------------------------------ drawing parts
  function sword(ctx, s, t, gold, G, swinging, blitz) {   // his blade, along -y from the grip: hilt, grey guard, a long glowing blade (orange in Blitz)
    const L = 24 * s;
    ctx.save();
    ctx.shadowColor = gold ? C_GOLD : blitz ? C_BLITZ : C_BLADE; ctx.shadowBlur = (gold ? 14 : swinging || blitz ? 8 : 5) * s * 0.8 + G * 12 * s;
    ctx.fillStyle = gold ? '#fffbe6' : blitz ? '#ffe2a8' : C_BLADE; ctx.fillRect(-1.45 * s, -L, 2.9 * s, L + 1.6 * s);
    ctx.beginPath(); ctx.moveTo(-1.45 * s, -L); ctx.lineTo(0, -L - 2.2 * s); ctx.lineTo(1.45 * s, -L); ctx.closePath(); ctx.fill();
    if (G > 0) { ctx.globalAlpha = G; ctx.fillStyle = '#ffffff'; ctx.fillRect(-0.7 * s, -L, 1.4 * s, L); ctx.globalAlpha = 1; }
    ctx.shadowBlur = 0;
    ctx.fillStyle = C_GUARD; ctx.fillRect(-4.9 * s, 0, 9.8 * s, 2.4 * s);
    ctx.fillStyle = C_HILT; ctx.fillRect(-1.6 * s, 2.4 * s, 3.2 * s, 5.7 * s);
    ctx.restore();
  }
  function shield(ctx, x, y, r, t, front, gold, perfect) {   // the Aegis: blue, gold rim, a gold star
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (front) { ctx.shadowBlur = r * (perfect ? 1.2 : 0.5); ctx.shadowColor = perfect ? '#ffffff' : C_EDGE; }
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, gold ? '#6d7ef0' : '#5a6df0'); g.addColorStop(1, C_SHIELD2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = gold ? '#fff3c4' : C_TRIM; ctx.lineWidth = r * 0.18; ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C_SHIELD; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    FK.star(ctx, x, y, r * 0.45, -Math.PI / 2, gold ? '#ffffff' : C_TRIM, 1, 5);
    if (perfect) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 40); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ keys and touch buttons
  const playing = () => window.selectedCharacter === ID && (!window._gameMode || window._gameMode() === 'play') && !window._fighterPass;
  const typing = e => { const t = e.target && e.target.tagName; return t === 'INPUT' || t === 'TEXTAREA' || (e.target && e.target.isContentEditable); };
  window.addEventListener('keydown', e => {
    if (!e.key || e.repeat || !playing() || typing(e) || (window.__smash && window.__smash.active && window.__smash.phase !== 'fight')) return;
    const k = e.key.toLowerCase();
    if (k === 'f') cycleForm(H.state(), window._gamePlayer);
    else if (k === 'k') pressK(H.state(), window._gamePlayer);
  });
  let btnA = null, btnK = null;
  function mkBtn(id, top, html, col) {
    const b = document.createElement('button'); b.id = id;
    b.style.cssText = 'position:absolute;right:16px;top:' + top + 'px;z-index:100;width:54px;height:54px;border-radius:50%;display:none;flex-direction:column;align-items:center;justify-content:center;font-size:20px;line-height:1;color:#fff;border:2px solid ' + col + ';background:radial-gradient(circle at 35% 30%,rgba(255,255,255,0.18),rgba(20,24,48,0.85));box-shadow:0 0 12px ' + col + '66;touch-action:none;user-select:none;-webkit-user-select:none;padding:0';
    b.innerHTML = html; document.body.appendChild(b); return b;
  }
  function syncBtns() {
    if (!btnA) {
      btnA = mkBtn('ptFormBtn', 136, '🗡️<small style="font-size:8px;font-weight:800;margin-top:2px">SWORD</small>', C_EDGE);
      btnK = mkBtn('ptClimaxBtn', 196, '⭐<small style="font-size:8px;font-weight:800;margin-top:2px">0%</small>', C_GOLD);
      const cyc = ev => { ev.preventDefault(); ev.stopPropagation(); if (playing()) cycleForm(H.state(), window._gamePlayer); };
      btnA.addEventListener('touchstart', cyc, { passive: false }); btnA.addEventListener('mousedown', cyc);
      const k = ev => { ev.preventDefault(); ev.stopPropagation(); if (playing()) pressK(H.state(), window._gamePlayer); };
      btnK.addEventListener('touchstart', k, { passive: false }); btnK.addEventListener('mousedown', k);
    }
    const S = playing() ? H.state() : null, on = !!S;
    const dA = on ? 'flex' : 'none', dK = on && S.lv >= 5 ? 'flex' : 'none';
    if (btnA.style.display !== dA) btnA.style.display = dA;
    if (btnK.style.display !== dK) btnK.style.display = dK;
    if (!on) return;
    const F = FORM_INFO[S.form || 'sword'], la = S.form === 'aegis' && S.guardCD > 0 ? 'BROKEN' : F.short, sa = btnA.querySelector('small'), ic = btnA.firstChild;
    if (sa.textContent !== la) sa.textContent = la;
    if (ic && ic.nodeType === 3 && ic.textContent !== F.icon) { ic.textContent = F.icon; btnA.style.borderColor = F.c; btnA.style.boxShadow = '0 0 12px ' + F.c + '66'; }
    const oa = formsOpen(S).length > 1 ? '1' : '0.55';
    if (btnA.style.opacity !== oa) btnA.style.opacity = oa;
    const lk = climax(S) ? (S.lv >= 10 ? 'FINALE' : Math.ceil(S.climaxT) + 's') : S.hype >= 100 ? 'GO!' : Math.floor(S.hype) + '%', sk = btnK.querySelector('small');
    if (sk.textContent !== lk) sk.textContent = lk;
    const op = climax(S) || S.hype >= 100 ? '1' : '0.6';
    if (btnK.style.opacity !== op) btnK.style.opacity = op;
  }
  (window._rafHubTickers = window._rafHubTickers || []).push(() => { try { syncBtns(); } catch (e) {} });
  (window._onPlayerReset = window._onPlayerReset || []).push(() => {
    try { const S = liveState(); if (S) { S.plotUsed = false; S.aegis = null; S.shots.length = 0; S.ghosts.length = 0; S.pillars.length = 0; S.walls.length = 0; S.echoes.length = 0; S.trails.length = 0; S.static = 0; S.guard = null; S.climaxT = 0; S.dark = 0; S.hype = PROG.lv >= 30 ? 50 : 0; } } catch (e) {}
  });

  // ------------------------------------------------------------------ hooks the game calls
  // he beat a level: XP
  window.__protagOnWin = function () { addXP(20 + 3 * PROG.lv, '🗡️ +' + Math.round((20 + 3 * PROG.lv) * (PROG.tal.training ? 1.3 : 1)) + ' Hero XP'); };
  // he is about to lose a heart (main game): Hype, and Plot Armor. true = the hit is cancelled
  window.__protagHurt = function (player) {
    const S = liveState(); if (!S || !S.active) return false;
    gainHype(S, 10);
    if (tal(S, 'plot') && !S.plotUsed && player && player.hp <= 1) {
      S.plotUsed = true; player.hpInvuln = Math.max(player.hpInvuln || 0, 1.5);
      FK.label(S, player, 'PLOT ARMOR!', C_GOLD, true); FK.shake(10); FK.hitstop(0.2);
      [784, 988, 1175].forEach((f, i) => FK.tone(f, { dur: 0.3, vol: 0.1, delay: i * 0.08 }));
      return true;
    }
    return false;
  };

  // ------------------------------------------------------------------ the Upgrades panel and the Skill Tree screen
  let panelEl = null, treeTab = 'tree', treeSel = null;
  function refreshPanel() {
    if (panelEl && document.body.contains(panelEl)) renderPanel(panelEl);
    const ov = document.getElementById('pp2Tree'); if (ov && ov.style.display !== 'none') renderTree();
  }
  function css() {
    if (document.getElementById('pp2Css')) return;
    const st = document.createElement('style'); st.id = 'pp2Css';
    st.textContent = `
.pp2 { display:flex; flex-direction:column; gap:12px; color:#e8ecff; }
.pp2-card { background:rgba(142,162,255,0.08); border:1px solid rgba(142,162,255,0.25); border-radius:12px; padding:10px; }
.pp2-h { font-weight:900; font-size:14px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
.pp2-sub { font-size:11px; opacity:.75; margin-top:2px; }
.pp2-bar { height:8px; border-radius:6px; background:rgba(0,0,0,0.35); overflow:hidden; margin-top:6px; }
.pp2-bar > div { height:100%; background:linear-gradient(90deg,#8ea2ff,#ffd166); }
.pp2-row { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
.pp2-btn { flex:1; min-width:70px; border-radius:8px; border:1px solid rgba(255,209,102,0.5); background:rgba(255,209,102,0.12); color:#ffd166; font-weight:800; font-size:12px; padding:7px 6px; cursor:pointer; }
.pp2-btn:disabled { opacity:.45; cursor:default; }
.pp2-slot { margin-top:10px; }
.pp2-slot-t { font-size:11px; font-weight:800; letter-spacing:.04em; opacity:.85; margin-bottom:4px; }
.pp2-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
.pp2-opt { text-align:left; border-radius:10px; border:1px solid rgba(255,255,255,0.12); background:rgba(0,0,0,0.25); color:#e8ecff; padding:7px; cursor:pointer; font-size:11px; line-height:1.3; }
.pp2-opt.on { border-color:#ffd166; box-shadow:0 0 0 1px #ffd166 inset; background:rgba(255,209,102,0.1); }
.pp2-opt.locked { opacity:.7; }
.pp2-opt b { font-size:12px; display:block; padding-right:40px; }
.pp2-tag { display:inline-block; font-size:9px; font-weight:900; border-radius:4px; padding:1px 4px; margin:2px 4px 2px 0; color:#10121f; }
.pp2-cost { float:right; font-size:10px; font-weight:900; }
.pp2-ms { display:flex; gap:8px; align-items:flex-start; font-size:11px; padding:4px 0; }
.pp2-ms.off { opacity:.45; }
.pp2-ms .i { font-size:16px; width:22px; text-align:center; }
.pp2-tree-btn { width:100%; border-radius:12px; border:1px solid rgba(255,209,102,0.6); background:linear-gradient(135deg,rgba(255,209,102,0.2),rgba(142,162,255,0.15)); color:#fff; font-weight:900; font-size:15px; padding:12px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; }
.pp2-tree-btn small { font-size:11px; font-weight:700; color:#ffd166; }
#pp2Tree { position:fixed; inset:0; z-index:9998; display:none; align-items:center; justify-content:center; background:rgba(4,5,12,0.78); backdrop-filter:blur(4px); }
.pp2-tm { width:min(560px,94vw); max-height:92vh; overflow-y:auto; background:#141827; border:1px solid rgba(142,162,255,0.35); border-radius:16px; padding:12px; color:#e8ecff; box-shadow:0 10px 40px rgba(0,0,0,0.5); box-sizing:border-box; }
.pp2-th { display:flex; align-items:center; gap:8px; font-size:15px; }
.pp2-th b { flex:1; }
.pp2-stars { color:#ffd166; font-weight:900; background:rgba(255,209,102,0.12); border-radius:8px; padding:3px 8px; }
.pp2-x { width:30px; height:30px; border-radius:9px; border:1px solid rgba(255,255,255,0.15); background:rgba(255,255,255,0.06); color:#fff; cursor:pointer; }
.pp2-tabs { display:flex; gap:6px; margin:10px 0; }
.pp2-tabs button { flex:1; border-radius:10px; border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.05); color:#cfd6f5; font-weight:800; font-size:12px; padding:8px; cursor:pointer; }
.pp2-tabs button.on { background:linear-gradient(135deg,rgba(124,219,255,0.25),rgba(142,162,255,0.2)); border-color:rgba(142,162,255,0.6); color:#fff; }
.pp2-tree { --tw:min(400px,86vw); position:relative; width:var(--tw); height:var(--tw); margin:14px auto 10px; }
.pp2-tree svg { position:absolute; inset:0; width:100%; height:100%; }
.pp2-hub { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:calc(var(--tw) * 0.135); height:calc(var(--tw) * 0.135); box-sizing:border-box; border-radius:50%; background:radial-gradient(circle,#5b6fe6,#2b347e); border:2px solid #ffd700; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:20px; box-shadow:0 0 18px rgba(255,215,0,0.35); }
.pp2-hub small { font-size:9px; font-weight:900; color:#ffd166; }
.pp2-node { position:absolute; transform:translate(-50%,-50%); width:calc(var(--tw) * 0.074); height:calc(var(--tw) * 0.074); min-width:0; min-height:0; box-sizing:border-box; overflow:hidden; border-radius:50%; border:2px solid rgba(255,255,255,0.18); background:#1b2033; color:#fff; font-size:13px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:0; cursor:pointer; filter:grayscale(0.7); opacity:.55; line-height:1; }
.pp2-node:active { transform:translate(-50%,-50%) scale(0.92); }
.pp2-node small { font-size:7px; font-weight:900; margin-top:1px; color:#ffd166; }
.pp2-node.can { opacity:1; filter:none; border-color:var(--c); box-shadow:0 0 10px var(--c); }
.pp2-node.own { opacity:1; filter:none; border-color:var(--c); background:radial-gradient(circle, var(--c) -60%, #1b2033 80%); }
.pp2-node.own small { color:#fff; }
.pp2-node.sel { outline:2px solid #fff; outline-offset:2px; }
.pp2-det { margin-top:8px; background:rgba(0,0,0,0.25); border:1px solid rgba(255,255,255,0.1); border-left:3px solid var(--c,#8ea2ff); border-radius:10px; padding:8px; }
.pp2-legend { display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin-top:8px; font-size:11px; font-weight:800; }
@media (max-width: 380px) { .pp2-grid { grid-template-columns:1fr; } }`;
    document.head.appendChild(st);
  }
  // redraw without losing your place: every scrolled box above the element (and the page) keeps its scroll
  function keepScroll(el, draw) {
    const saved = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) if (n.scrollTop) saved.push([n, n.scrollTop]);
    const inner = el.querySelector && el.querySelector('.pp2-tm'), innerTop = inner ? inner.scrollTop : 0, wy = window.scrollY;
    draw();
    for (const [n, t] of saved) n.scrollTop = t;
    const inner2 = el.querySelector && el.querySelector('.pp2-tm'); if (inner2) inner2.scrollTop = innerTop;
    if (window.scrollY !== wy) window.scrollTo(0, wy);
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nodeOpen = n => !n.parent || !!PROG.tal[n.parent];
  const lvOk = n => !n.br.lv || PROG.lv >= n.br.lv;
  const nOwned = () => Object.keys(NODES).filter(k => PROG.tal[k]).length;
  function renderPanel(list) {
    css(); panelEl = list;
    const lv = PROG.lv, maxed = lv >= MAXLV, nd = maxed ? 1 : need(lv), pct = maxed ? 100 : Math.round(PROG.xp / nd * 100);
    const coins = window._mboxGetCoins ? window._mboxGetCoins() : 0;
    let h = '<div class="pp2">';
    h += `<div class="pp2-card"><div class="pp2-h"><span>🗡️ The Protagonist · Level ${lv}${maxed ? ' (MAX)' : ''}</span><span style="color:#ffd166">⭐ ${PROG.stars}</span></div>
      <div class="pp2-bar"><div style="width:${pct}%"></div></div>
      <div class="pp2-sub">${maxed ? 'Max level. A legend.' : `${PROG.xp} / ${nd} XP to Level ${lv + 1}`} · XP: beat levels as him, defeat foes, or spend coins (🪙 ${coins}).</div>
      ${maxed ? '' : `<div class="pp2-row"><button class="pp2-btn" data-xp="10" ${coins >= 1 ? '' : 'disabled'}>🪙 10 → XP</button><button class="pp2-btn" data-xp="50" ${coins >= 1 ? '' : 'disabled'}>🪙 50 → XP</button><button class="pp2-btn" data-xp="${nd - PROG.xp}" ${coins >= 1 ? '' : 'disabled'}>🪙 Fill bar</button></div>`}
      <div class="pp2-sub" style="margin-top:6px">Every level: +3 ⭐ (+6 on every 5th), for moves and the Skill Tree.</div></div>`;
    h += `<button class="pp2-tree-btn" data-tree="tree">🌳 Open Skill Tree<small>${nOwned()} / ${Object.keys(NODES).length} nodes · ⭐ ${PROG.stars} to spend</small></button>`;
    h += '<div class="pp2-card"><div class="pp2-h"><span>🔄 Forms · F (or the form button) cycles them</span></div>';
    for (const f of FORMS) {
      const F = FORM_INFO[f], open = f === 'sword' || !!PROG.tal[f + 'form'];
      h += `<div class="pp2-ms${open ? '' : ' off'}"><span class="i">${F.icon}</span><div><b style="color:${F.c}">${F.name}</b> ${open ? '✓' : '🔒 unlock it in the Skill Tree'}<br>${esc(FORM_DESC[f])}</div></div>`;
    }
    h += '<button class="pp2-btn" style="width:100%;margin-top:6px" data-tree="moves">⚔️ All moves · equip Sword moves</button></div>';
    h += '<div class="pp2-card"><div class="pp2-h"><span>🏆 Milestones</span></div>';
    for (const m of MILESTONES) h += `<div class="pp2-ms${lv >= m.lv ? '' : ' off'}"><span class="i">${m.icon}</span><div><b>Lv ${m.lv} · ${esc(m.name)}</b> ${lv >= m.lv ? '✓' : '🔒'}<br>${esc(m.desc)}</div></div>`;
    h += '</div></div>';
    keepScroll(list, () => { list.innerHTML = h; });
    list.querySelectorAll('[data-xp]').forEach(b => b.addEventListener('click', () => buyXP(parseInt(b.getAttribute('data-xp'), 10))));
    list.querySelectorAll('[data-tree]').forEach(b => b.addEventListener('click', () => openTree(b.getAttribute('data-tree'))));
  }
  function openTree(tab) {
    css();
    let ov = document.getElementById('pp2Tree');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'pp2Tree';
      ov.addEventListener('click', e => { if (e.target === ov) closeTree(); });
      document.body.appendChild(ov);
    }
    if (tab) treeTab = tab;
    ov.style.display = 'flex'; renderTree();
  }
  function closeTree() { const ov = document.getElementById('pp2Tree'); if (ov) ov.style.display = 'none'; }
  // where a node sits: 5 branches round the hub, each growing outward
  function treePos(bi, ni) { const a = (-90 + 72 * bi) * Math.PI / 180, r = 12 + ni * 8; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; }
  function renderTree() {
    const ov = document.getElementById('pp2Tree'); if (!ov) return;
    const total = Object.keys(NODES).length;
    let h = `<div class="pp2-tm"><div class="pp2-th"><b>🌳 The Protagonist · Lv ${PROG.lv}</b><span class="pp2-stars">⭐ ${PROG.stars}</span><button class="pp2-x" data-close="1">✕</button></div>
      <div class="pp2-tabs"><button class="${treeTab === 'tree' ? 'on' : ''}" data-tab="tree">🌳 Skill Tree (${nOwned()}/${total})</button><button class="${treeTab === 'moves' ? 'on' : ''}" data-tab="moves">⚔️ Moves</button></div>`;
    if (treeTab === 'tree') {
      h += '<div class="pp2-tree"><svg viewBox="0 0 100 100" preserveAspectRatio="none">';
      TREE.forEach((b, bi) => { let prev = [50, 50]; b.nodes.forEach((n, ni) => { const q = treePos(bi, ni), own = !!PROG.tal[n.id]; h += `<line x1="${prev[0].toFixed(2)}" y1="${prev[1].toFixed(2)}" x2="${q[0].toFixed(2)}" y2="${q[1].toFixed(2)}" stroke="${own ? b.c : 'rgba(255,255,255,0.16)'}" stroke-width="${own ? 1 : 0.6}"/>`; prev = q; }); });
      h += `</svg><div class="pp2-hub">🗡️<small>LV ${PROG.lv}</small></div>`;
      TREE.forEach((b, bi) => b.nodes.forEach((n, ni) => {
        const q = treePos(bi, ni), own = !!PROG.tal[n.id], can = !own && nodeOpen(n) && lvOk(n);
        h += `<button class="pp2-node${own ? ' own' : can ? ' can' : ''}${treeSel === n.id ? ' sel' : ''}" data-node="${n.id}" style="left:${q[0].toFixed(2)}%;top:${q[1].toFixed(2)}%;--c:${b.c}" title="${esc(n.name)}">${n.icon}<small>${own ? '✓' : '⭐' + n.cost}</small></button>`;
      }));
      h += '</div>';
      const n = treeSel && NODES[treeSel];
      if (n) {
        const own = !!PROG.tal[n.id];
        const why = own ? '' : !lvOk(n) ? `Opens at Hero Level ${n.br.lv}` : !nodeOpen(n) ? `Needs ${NODES[n.parent].icon} ${NODES[n.parent].name} first` : PROG.stars < n.cost ? `Needs ${n.cost} ⭐ (you have ${PROG.stars})` : '';
        h += `<div class="pp2-det" style="--c:${n.br.c}"><div><b>${n.icon} ${esc(n.name)}</b> <span class="pp2-tag" style="background:${n.br.c}">${n.br.name.toUpperCase()}</span></div>
          <div class="pp2-sub" style="opacity:.9;font-size:12px">${esc(n.desc)}</div>
          ${own ? '<div class="pp2-sub" style="opacity:1;color:#9cff9a;font-weight:800">✓ Unlocked</div>' : `<button class="pp2-btn" style="width:100%;margin-top:6px" data-buy="${n.id}" ${why ? 'disabled' : ''}>${why ? esc(why) : 'Unlock for ⭐ ' + n.cost}</button>`}</div>`;
      } else h += '<div class="pp2-det"><div class="pp2-sub" style="font-size:12px;opacity:.9">Tap a node to see it. Each branch grows outward from the hub: a node needs the one before it. Stars come from levelling up (3 a level, 6 on every 5th).</div></div>';
      h += `<div class="pp2-legend">${TREE.map(b => `<span style="color:${b.c}">${b.icon} ${b.name}${b.lv ? ' (Lv ' + b.lv + ')' : ''}</span>`).join('')}</div>`;
      if (nOwned()) h += '<button class="pp2-btn" style="width:100%;margin-top:10px" data-reset="1">↺ Reset the tree (every Star back)</button>';
    } else h += movesHtml();
    h += '</div>';
    keepScroll(ov, () => { ov.innerHTML = h; });
    ov.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeTree));
    ov.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { treeTab = b.getAttribute('data-tab'); renderTree(); const tm = ov.querySelector('.pp2-tm'); if (tm) tm.scrollTop = 0; }));
    ov.querySelectorAll('[data-node]').forEach(b => b.addEventListener('click', () => { treeSel = b.getAttribute('data-node'); renderTree(); }));
    ov.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyNode(b.getAttribute('data-buy'))));
    ov.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', resetTree));
    ov.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => tapOpt(b.getAttribute('data-slot'), b.getAttribute('data-opt'))));
  }
  function movesHtml() {
    let h = `<div class="pp2-slot-t" style="color:${C_EDGE}">🗡️ SWORD FORM · tap to unlock (⭐) or equip</div>
      <div class="pp2-sub">Each slot holds 4 moves with different jobs. A move that lands can be cancelled into the next. Hold S to power any move up.</div>`;
    for (const sl of SLOTS) {
      h += `<div class="pp2-slot"><div class="pp2-slot-t">${esc(sl.label)}${sl.k === 'dash' ? ' (every form)' : ''}</div><div class="pp2-grid">`;
      const cur = (PROG.equip[sl.k] && optList(sl.k).find(o => o.id === PROG.equip[sl.k])) || optList(sl.k)[0];
      for (const o of optList(sl.k)) {
        const have = !o.cost || owned(o.id), on = cur.id === o.id, R = ROLE[o.role];
        h += `<button class="pp2-opt${on ? ' on' : ''}${have ? '' : ' locked'}" data-slot="${sl.k}" data-opt="${o.id}">
          <span class="pp2-cost">${on ? '✓ ON' : have ? 'equip' : (PROG.stars >= o.cost ? '⭐' + o.cost : '🔒⭐' + o.cost)}</span>
          <b>${o.icon} ${esc(o.name)}</b><span class="pp2-tag" style="background:${R[1]}">${R[0]}</span>${o.W ? `<span class="pp2-tag" style="background:#cfd6e6">${o.W}s WINDUP</span>` : ''}<br>${esc(o.desc)}</button>`;
      }
      h += '</div></div>';
    }
    for (const f of FORMS) {   // the full-charge specials
      const F = FORM_INFO[f], open = f === 'sword' || !!PROG.tal[f + 'form'];
      h += `<div class="pp2-slot-t" style="margin-top:14px;color:${F.c}">${F.icon} ${F.name} · FULL CHARGE (hold S all the way)${open ? '' : ' · 🔒'}</div><div class="pp2-grid">`;
      for (const sl of SLOTS) if (sl.k !== 'dash') { const o = CHARGED[f][sl.k]; h += `<div class="pp2-opt" style="cursor:default;${open ? '' : 'opacity:.6'}"><b>${o.icon} ${esc(o.name)}</b><span style="font-size:10px;opacity:.7">${esc(sl.label)}</span><br>${esc(o.desc)}</div>`; }
      h += '</div>';
    }
    for (const f of ['aegis', 'blitz']) {
      const F = FORM_INFO[f], open = !!PROG.tal[f + 'form'];
      h += `<div class="pp2-slot-t" style="margin-top:14px;color:${F.c}">${F.icon} ${F.name}${open ? '' : ' · 🔒 unlock it in the Skill Tree'}</div><div class="pp2-sub" style="margin-bottom:6px">${esc(FORM_DESC[f])}</div><div class="pp2-grid">`;
      for (const sl of SLOTS) if (sl.k !== 'dash') { const o = FORM_MOVES[f][sl.k]; h += `<div class="pp2-opt" style="cursor:default;${open ? '' : 'opacity:.6'}"><b>${o.icon} ${esc(o.name)}</b><span style="font-size:10px;opacity:.7">${esc(sl.label)}</span><br>${esc(o.desc)}</div>`; }
      h += '</div>';
    }
    return h;
  }
  function buyXP(n) {
    if (!(n > 0) || !window._mboxGetCoins || !window._mboxSpendCoins) return;
    const spend = Math.min(n, window._mboxGetCoins()); if (spend <= 0) return;
    window._mboxSpendCoins(spend);
    const tr = PROG.tal.training; PROG.tal.training = 0;   // coins buy exact XP (Training Arc is for earned XP)
    addXP(spend); PROG.tal.training = tr; saveProg(); refreshPanel();
  }
  function buyNode(id) {
    const n = NODES[id]; if (!n || PROG.tal[id] || !nodeOpen(n) || !lvOk(n) || PROG.stars < n.cost) return;
    PROG.stars -= n.cost; PROG.tal[id] = 1; saveProg(); syncLive();
    FK.msg('🌳 ' + n.icon + ' ' + n.name + ' unlocked!' + (/form$/.test(id) ? ' Press F (or the form button) to switch forms.' : ''));
    FK.tone(880, { dur: 0.15, vol: 0.08 }); FK.tone(1320, { dur: 0.2, vol: 0.07, delay: 0.07 });
    refreshPanel();
  }
  function resetTree() {
    let back = 0; for (const k in PROG.tal) if (PROG.tal[k] && NODES[k]) back += NODES[k].cost;
    PROG.tal = {}; PROG.stars += back; saveProg(); syncLive(); treeSel = null;
    FK.msg('🌳 Skill Tree reset: ' + back + ' ⭐ back to spend.'); refreshPanel();
  }
  function tapOpt(slot, id) {
    const o = optList(slot).find(x => x.id === id); if (!o) return;
    if (o.cost && !owned(id)) {
      if (PROG.stars < o.cost) { FK.msg('⭐ ' + o.name + ' needs ' + o.cost + ' Star' + (o.cost > 1 ? 's' : '') + ' (you have ' + PROG.stars + ')'); return; }
      PROG.stars -= o.cost; PROG.own.push(id); FK.msg('⭐ Unlocked ' + o.icon + ' ' + o.name + '!');
    } else FK.msg('🗡️ ' + o.name + ' equipped.');
    PROG.equip[slot] = id; saveProg(); syncLive(); refreshPanel();
  }
  window.__protagTree = openTree;
  window.__protagPanel = renderPanel;
  window.__protagAddXP = addXP;
})();
