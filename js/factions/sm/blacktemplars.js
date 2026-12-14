// js/factions/sm/blacktemplars.js
// Warhammer 40,000 (11th Edition) — Black Templars (Codex: Space Marines / Supplement: Black Templars)
// Pulls allowed Adeptus Astartes pools from WH.smCombined (excludes ALL Psyker units — Abhor the Witch!)
// + Righteous Crusaders (Templar Vows), Wrathful Procession (Zealous Litanies) & 11 Black Templars Datasheets.
// TODO(11e-verify): Confirm final 11e Black Templars Faction Pack MFM points & DP costs when published/updated.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/blacktemplars.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/blacktemplars.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var TEMPLAR_VOWS = {
    suffer_not: {
      id: 'suffer_not',
      name: 'Suffer Not The Unclean to Live',
      desc: 'Melee weapons equipped by ADEPTUS ASTARTES models gain [LETHAL HITS].'
    },
    uphold_honour: {
      id: 'uphold_honour',
      name: 'Uphold the Honour of the Emperor',
      desc: 'ADEPTUS ASTARTES models gain Feel No Pain 6+ and improve Leadership by 1 (5+).'
    },
    accept_challenge: {
      id: 'accept_challenge',
      name: 'Accept Any Challenge, No Matter the Odds',
      desc: 'Melee weapons equipped by ADEPTUS ASTARTES models gain [SUSTAINED HITS 1].'
    },
    abhor_witch: {
      id: 'abhor_witch',
      name: 'Abhor the Witch, Destroy the Witch',
      desc: '4+ Invulnerable Save vs Psychic Attacks; melee weapons gain [Anti-Psyker 4+, Devastating Wounds] vs PSYKER units.'
    }
  };

  var ZEALOUS_LITANIES = {
    relentless_hate: {
      id: 'relentless_hate',
      name: 'Chorus of Relentless Hate',
      desc: '+2" Move and +1 to Advance rolls for INFANTRY and MOUNTED units.'
    },
    perfervid_wrath: {
      id: 'perfervid_wrath',
      name: 'Rite of Perfervid Wrath',
      desc: '+1 Strength on melee weapons for INFANTRY and MOUNTED units that charged this turn.'
    },
    deathless_devotion: {
      id: 'deathless_devotion',
      name: 'Chant of Deathless Devotion',
      desc: '5+ Invulnerable Save against ranged attacks for INFANTRY and MOUNTED units.'
    }
  };

  // TODO(11e-verify): Confirm exact October 2026 MFM points for Black Templars supplement datasheets.
  var UNITS = [
    // Epic Heroes & Crusade Characters
    'High Marshal Helbrecht|115|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Chapter Master, Adeptus Astartes, Black Templars|M6 T5 Sv2+ W6 Ld5+ OC2',
    'Chaplain Grimaldus|110|4|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Chaplain, Adeptus Astartes, Black Templars|M6 T5 Sv3+ W4 W1 W1 W1 Ld5+ OC1',
    "The Emperor's Champion|85|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Adeptus Astartes, Black Templars|M7 T5 Sv2+ W5 Ld6+ OC1",
    'Marshal|80|1|Infantry, Character, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Black Templars|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Castellan|65|1|Infantry, Character, Grenades, Imperium, Tacticus, Lieutenant, Adeptus Astartes, Black Templars|M6 T5 Sv3+ W4 Ld6+ OC1',

    // Crusader Battleline & Sword Brethren Veterans
    'Primaris Crusader Squad|150|10|Infantry, Battleline, Grenades, Imperium, Tacticus, Adeptus Astartes, Black Templars|M6 T4 Sv3+ W2 Ld6+ OC2',
    'Crusader Squad|85|5|Infantry, Battleline, Grenades, Imperium, Adeptus Astartes, Black Templars|M6 T4 Sv3+ W2 Ld6+ OC2',
    'Primaris Sword Brethren|135|5|Infantry, Grenades, Imperium, Tacticus, Adeptus Astartes, Black Templars|M6 T4 Sv3+ W3 Ld6+ OC1',

    // Black Templars Multi-Melta Armour & Dedicated Transports
    'Black Templars Impulsor|100|1|Vehicle, Transport, Dedicated Transport, Imperium, Adeptus Astartes, Black Templars|M12 T9 Sv3+ W11 Ld6+ OC2',
    'Black Templars Gladiator Lancer|170|1|Vehicle, Smoke, Imperium, Adeptus Astartes, Black Templars|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Black Templars Repulsor Executioner|280|1|Vehicle, Transport, Smoke, Imperium, Adeptus Astartes, Black Templars|M10 T12 Sv3+ W16 Ld6+ OC5'
  ];

  var WEAPONS = {
    'High Marshal Helbrecht': [
      { n: 'Ferocity', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Anti-Infantry 4+, DW' },
      { n: 'Sword of the High Marshals (Two-handed)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -3, D: '3', kw: '' },
      { n: 'Sword of the High Marshals (One-handed)', t: 'm', R: 0, A: '12', k: 2, S: 6, AP: -3, D: '1', kw: '' }
    ],
    'Chaplain Grimaldus': [
      { n: 'Plasma pistol (Supercharge)', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'HZ PIS' },
      { n: 'Artificer crozius', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    "The Emperor's Champion": [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Black Sword (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -3, D: '3', kw: 'PREC' },
      { n: 'Black Sword (Sweep)', t: 'm', R: 0, A: '10', k: 2, S: 6, AP: -2, D: '1', kw: '' }
    ],
    'Marshal': [
      { n: 'Combi-weapon', t: 'r', R: 24, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'Anti-Infantry 4+, DW, RF 1' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Castellan': [
      { n: 'Combi-weapon', t: 'r', R: 24, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'Anti-Infantry 4+, DW, RF 1' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Primaris Crusader Squad': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '5', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Crusader Squad': [
      { n: 'Boltgun', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: '' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Primaris Sword Brethren': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Black Templars Impulsor': [
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Storm bolter (x2)', t: 'r', R: 24, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 4' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Black Templars Gladiator Lancer': [
      { n: 'Lancer laser destroyer', t: 'r', R: 72, A: '2', k: 3, S: 14, AP: -4, D: 'D6+3', kw: 'HV' },
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Storm bolter (x2)', t: 'r', R: 24, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 4' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Black Templars Repulsor Executioner': [
      { n: 'Heavy laser destroyer', t: 'r', R: 72, A: '2', k: 3, S: 16, AP: -4, D: 'D6+4', kw: 'HV' },
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Heavy onslaught gatling cannon', t: 'r', R: 24, A: '12', k: 3, S: 6, AP: 0, D: '1', kw: 'DW' },
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1, TL' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Repulsor Executioner defensive array', t: 'r', R: 24, A: '10', k: 3, S: 4, AP: 0, D: '1', kw: '' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Primaris Crusader Squad': 2,
    'Primaris Sword Brethren': 2
  };

  var SZ = {
    'Primaris Crusader Squad': [[10, 150], [20, 300]],
    'Primaris Sword Brethren': [[5, 135], [10, 270]]
  };

  var ALT = {
    'Marshal': {
      sq: [
        { n: 'Plasma Pistol & Master-crafted Power Weapon', rep: ['Combi-weapon'], w: ['Plasma pistol (Supercharge)|r|12|1|2|8|-3|2|HZ PIS'] }
      ]
    },
    'Primaris Crusader Squad': {
      md: [
        { g: 'Power fist (2 per 10 models)', cap: 2, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] },
        { g: 'Pyreblaster (2 per 10 models)', cap: 2, o: [{ n: 'Pyreblaster', slot: 'r', w: ['Pyreblaster|r|12|D6|?|5|-1|1|Ignores Cover, Torrent'] }] }
      ]
    },
    'Crusader Squad': {
      md: [
        { g: 'Heavy / Special Weapon (1 per 5 models)', cap: 1, o: [
          { n: 'Lascannon', slot: 'r', w: ['Lascannon|r|48|1|4|12|-3|D6+1|HV'] },
          { n: 'Multi-melta', slot: 'r', w: ['Multi-melta|r|18|2|4|9|-4|D6|HV Melta 2'] }
        ] }
      ]
    },
    'Primaris Sword Brethren': {
      md: [
        { g: 'Thunder hammer (1 per 5 models)', cap: 2, o: [{ n: 'Thunder hammer', slot: 'm', w: ['Thunder hammer|m||3|3|8|-2|2|DW'] }] },
        { g: 'Twin lightning claws (1 per 5 models)', cap: 2, o: [{ n: 'Twin lightning claws', slot: 'm', w: ['Twin lightning claws|m||5|2|5|-2|1|TL'] }] },
        { g: 'Pyre pistol (2 per 5 models)', cap: 4, o: [{ n: 'Pyre pistol', slot: 'r', w: ['Pyre pistol|r|12|D6|?|4|0|1|Ignores Cover, PIS, Torrent'] }] },
        { g: 'Plasma pistol (1 per 5 models)', cap: 2, o: [{ n: 'Plasma pistol', slot: 'r', w: ['Plasma pistol (Supercharge)|r|12|1|3|8|-3|2|HZ PIS'] }] }
      ]
    }
  };

  var INVL = {
    'High Marshal Helbrecht': 4,
    'Chaplain Grimaldus': 4,
    "The Emperor's Champion": 4,
    'Marshal': 4,
    'Black Templars Impulsor': 5
  };

  var CAP = {
    'Black Templars Impulsor': 7,
    'Black Templars Repulsor Executioner': 7
  };

  var FDECK = {
    'Black Templars Impulsor': 6
  };

  var V_DIM = {
    'Black Templars Impulsor': { l: 4.8, w: 3.4 },
    'Black Templars Gladiator Lancer': { l: 4.9, w: 3.6 },
    'Black Templars Repulsor Executioner': { l: 6.3, w: 4.1 }
  };

  var SCOUTS = {
    'Primaris Crusader Squad': 6
  };

  var AB = {
    'High Marshal Helbrecht': [
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'Crusade of Wrath: Melee weapons in led unit gain +1 Strength and score Critical Hits on unmodified 5+!',
      'High Marshal: Start of Fight phase, roll 1D6 against an engaged enemy (2-3: D3 MW, 4-5: 3 MW, 6: D3+3 MW).'
    ],
    'Chaplain Grimaldus': [
      'Litanies of the Devout: Led unit re-rolls melee Hit rolls.',
      'Temple Relics (Command Phase): Select 5+ Feel No Pain, Advance & Fall-Back + Charge, or +1 melee AP until next Command phase.'
    ],
    "The Emperor's Champion": [
      'Skillful Parry (-1 to incoming melee Hit rolls) & Sigismund\'s Heir (+1 to melee Wound rolls vs CHARACTER units & 0 CP Epic Challenge).'
    ],
    'Marshal': [
      'Transhuman Strategist (+1 CP), Strategic Acumen, -1 CP Stratagem discount & Finest Hour (+3 Attacks & [Devastating Wounds] once/battle).'
    ],
    'Castellan': [
      'Tactical Precision: Weapons in led unit gain [Lethal Hits], and unit may Shoot and Charge after Falling Back.'
    ],
    'Primaris Crusader Squad': [
      'Scouts 6" & Righteous Zeal (re-roll Advance and Charge rolls).'
    ],
    'Crusader Squad': [
      'Righteous Zeal: Objective-holding Battleline Initiates with heavy weapon option.'
    ],
    'Primaris Sword Brethren': [
      'Vow-sworn Bladesmen: At the start of the Fight phase, choose +1 Attack OR +1 Damage on melee weapons for this unit (including attached Characters)!'
    ],
    'Black Templars Impulsor': [
      'Assault Vehicle (Shock Disembark), Firing Deck 6, Shield Dome (5+ Invuln) & pintle Multi-melta.'
    ],
    'Black Templars Gladiator Lancer': [
      'Aquilon Optics (re-roll Hit & Wound rolls of 1) + pintle Multi-melta.'
    ],
    'Black Templars Repulsor Executioner': [
      'Heavy Laser Destroyer, pintle Multi-melta & transport capacity 7.'
    ]
  };

  var EPIC = {
    'High Marshal Helbrecht': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Assault Intercessor Squad', 'Intercessor Squad'],
    'Chaplain Grimaldus': ['Primaris Crusader Squad', 'Primaris Sword Brethren', 'Assault Intercessor Squad', 'Infernus Squad'],
    "The Emperor's Champion": ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Assault Intercessor Squad', 'Intercessor Squad', 'Sternguard Veteran Squad'],
    'Marshal': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Assault Intercessor Squad', 'Intercessor Squad', 'Sternguard Veteran Squad', 'Infernus Squad'],
    'Castellan': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Bladeguard Veteran Squad', 'Hellblaster Squad', 'Assault Intercessor Squad', 'Intercessor Squad', 'Sternguard Veteran Squad'],
    'Captain': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Crusader Squad'],
    'Lieutenant': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Crusader Squad'],
    'Chaplain': ['Primaris Sword Brethren', 'Primaris Crusader Squad', 'Crusader Squad'],
    'Judiciar': ['Primaris Sword Brethren', 'Primaris Crusader Squad'],
    'Apothecary': ['Primaris Sword Brethren', 'Primaris Crusader Squad']
  };

  var AI_ROLE = {
    'High Marshal Helbrecht': 'melee',
    'Chaplain Grimaldus': 'melee',
    "The Emperor's Champion": 'melee',
    'Marshal': 'melee',
    'Castellan': 'hybrid',
    'Primaris Crusader Squad': 'melee',
    'Crusader Squad': 'gunline',
    'Primaris Sword Brethren': 'melee',
    'Black Templars Impulsor': 'transport',
    'Black Templars Gladiator Lancer': 'gunline',
    'Black Templars Repulsor Executioner': 'gunline'
  };

  var FALLBACK_PROFILES = {
    'righteous-crusaders': {
      label: 'Righteous Crusaders (Helbrecht Sword Brethren, Grimaldus 20-Crusader Brick & Lancers)',
      preferredDetachments: ['Righteous Crusaders', 'Wrathful Procession'],
      roleWeights: { melee: 1.7, transport: 1.35, gunline: 1.35, hybrid: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.5
    },
    'sword-brethren-armada': {
      label: 'Sword Brethren Impulsor Armada (Helbrecht, Emperor\'s Champion, Marshals & Multi-Melta Impulsors)',
      preferredDetachments: ['Righteous Crusaders', 'Gauntlet Task Force'],
      roleWeights: { melee: 1.75, transport: 1.5, gunline: 1.35, hybrid: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.25,
      objectiveBias: 1.45
    },
    'black-tide-horde': {
      label: 'Eternal Crusade Black Tide (Grimaldus, Triple Primaris Crusader Bricks & Land Raider Crusader)',
      preferredDetachments: ['Righteous Crusaders', 'Wrathful Procession'],
      roleWeights: { melee: 1.75, screen: 1.35, hybrid: 1.3, transport: 1.25, gunline: 1.25, artillery: 0.8, aircraft: 0.8 },
      advanceBias: 1.5,
      stageInCover: 1.25,
      objectiveBias: 1.55
    },
    'sigismund-iron-crusade': {
      label: 'Armoured Crusade Spearhead (BT Lancers, BT Executioners, Redemptors & Techmarines)',
      preferredDetachments: ['Ironstorm Spearhead', 'Wrathful Procession', 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, melee: 1.4, transport: 1.3, hybrid: 1.3, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.45
    },
    'wrathful-terminators': {
      label: 'High Marshal Terminator Crusade (Assault Terminators, Helbrecht Redeemer & Sword Brethren)',
      preferredDetachments: ['Righteous Crusaders', 'Terminator Storm Force'],
      roleWeights: { melee: 1.7, transport: 1.35, gunline: 1.3, hybrid: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45
    }
  };

  function getActiveVow(side) {
    if (!side || !U.hasDet(side, 'Righteous Crusaders')) return null;
    return side.btVow || 'suffer_not';
  }

  function getActiveLitany(side) {
    if (!side || !U.hasDet(side, 'Wrathful Procession')) return null;
    return side.btLitany || 'relentless_hate';
  }

  function onBlackTemplarsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var round = U.roundOf(ctx);

    if (attSide && attSide.f === 'blacktemplars') {
      var vow = getActiveVow(attSide);
      var litany = getActiveLitany(attSide);

      // 1. Righteous Crusaders (2 DP) — Templar Vows
      if (isMelee && vow === 'suffer_not') {
        S.lh = true;
        S.ch.push(['ok', 'Templar Vow (Suffer Not The Unclean to Live): melee [Lethal Hits].']);
      } else if (isMelee && vow === 'accept_challenge') {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Templar Vow (Accept Any Challenge): melee [Sustained Hits 1].']);
      } else if (isMelee && vow === 'abhor_witch' && /\bPsyker\b/i.test(t.kw || '')) {
        S.anti = S.anti ? Math.min(S.anti, 4) : 4;
        S.dw = true;
        S.cw.push(['ok', 'Templar Vow (Abhor the Witch): [Anti-Psyker 4+, Devastating Wounds]!']);
      }

      // 2. Wrathful Procession (1 DP) — Rite of Perfervid Wrath (+1 melee S on charge)
      if (isMelee && litany === 'perfervid_wrath' && u.chg && /\b(Infantry|Mounted)\b/i.test(u.kw || '')) {
        S.S += 1;
        S.cw.push(['ok', 'Rite of Perfervid Wrath (Wrathful Procession): +1 Strength on the charge!']);
      }

      // 3. High Marshal Helbrecht — Crusade of Wrath (+1 melee Strength & Critical Hits on 5+)
      if (isMelee && U.hasUnitOrLeader(u, 'High Marshal Helbrecht')) {
        S.S += 1;
        S.critHit = Math.min(S.critHit || 6, 5);
        S.ch.push(['ok', 'Crusade of Wrath (High Marshal Helbrecht): +1 melee Strength & Critical Hits on 5+!']);
      }

      // 4. Chaplain Grimaldus — Litanies of the Devout (full melee Hit re-rolls) & Temple Relics (+1 AP option)
      if (isMelee && U.hasUnitOrLeader(u, 'Chaplain Grimaldus')) {
        S.rha = true;
        S.ch.push(['ok', 'Litanies of the Devout (Chaplain Grimaldus): re-roll melee Hit rolls!']);
        if (u.grimaldusRelic === 'ap' && u.grimaldusRelicRound === round) {
          S.ap += 1;
          S.cs.push(['bad', 'Banner of Fallen Crusaders (Grimaldus): +1 melee AP!']);
        }
      }

      // 5. The Emperor's Champion — Sigismund's Heir (+1 melee Wound vs CHARACTER units)
      if (isMelee && U.hasUnitOrLeader(u, "The Emperor's Champion") && (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr)) {
        S.wm += 1;
        S.cw.push(['ok', "Sigismund's Heir (The Emperor's Champion): +1 to Wound vs CHARACTER unit!"]);
      }

      // 6. Castellan — Tactical Precision ([Lethal Hits])
      if (U.hasUnitOrLeader(u, 'Castellan')) {
        S.lh = true;
        S.ch.push(['ok', 'Tactical Precision (Castellan): weapons gain [Lethal Hits].']);
      }

      // 7. Primaris Sword Brethren — Vow-sworn Bladesmen (+1 Damage or +1 Attack on all melee weapons in unit, including Leader!)
      if (isMelee && u.name === 'Primaris Sword Brethren') {
        var sbMode = u.swordBrethrenMode || 'damage';
        if (sbMode === 'attacks') {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Vow-sworn Bladesmen (Sword Brethren): +1 Attack on melee weapons!']);
        } else {
          S.dmgMod = (S.dmgMod || 0) + 1;
          S.cw.push(['ok', 'Vow-sworn Bladesmen (Sword Brethren): +1 Damage on melee weapons!']);
        }
      }

      // 8. Black Templars Gladiator Lancer — Aquilon Optics (re-roll Hit 1s & Wound 1s)
      if (isShoot && u.name === 'Black Templars Gladiator Lancer') {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', 'Aquilon Optics (BT Gladiator Lancer): re-roll Hit & Wound rolls of 1.']);
      }
    }

    if (defSide && defSide.f === 'blacktemplars') {
      var defVow = getActiveVow(defSide);
      var defLitany = getActiveLitany(defSide);

      // 1. Abhor the Witch — 4+ Invulnerable Save vs Psychic Attacks
      if (defVow === 'abhor_witch' && /\bPsychic\b/i.test(w.kw || '')) {
        S.inv = Math.min(S.inv || 9, 4);
        S.cs.push(['ok', 'Abhor the Witch: 4+ Invulnerable Save against Psychic Attacks!']);
      }

      // 2. Chant of Deathless Devotion (Wrathful Procession) — 5+ Invulnerable Save vs ranged attacks
      if (isShoot && defLitany === 'deathless_devotion' && /\b(Infantry|Mounted)\b/i.test(t.kw || '')) {
        S.inv = Math.min(S.inv || 9, 5);
        S.cs.push(['ok', 'Chant of Deathless Devotion (Wrathful Procession): 5+ Invulnerable Save vs ranged attacks.']);
      }

      // 3. The Emperor's Champion — Skillful Parry (-1 to incoming melee Hit rolls)
      if (isMelee && U.hasUnitOrLeader(t, "The Emperor's Champion")) {
        S.hm -= 1;
        S.ch.push(['bad', "Skillful Parry (The Emperor's Champion): -1 to incoming melee Hit rolls."]);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'blacktemplars',
    name: 'Black Templars',
    // TODO(11e-verify): Confirm final 11e Black Templars Detachment names & DP costs.
    dets: ['Righteous Crusaders', 'Wrathful Procession'],
    DET: {
      'Righteous Crusaders': 'Templar Vows',
      'Wrathful Procession': 'Zealous Litanies'
    },
    DPC: {
      'Righteous Crusaders': 2,
      'Wrathful Procession': 1
    },
    DB: {
      'Righteous Crusaders': '2 DP (Black Templars): Swear 1 Templar Vow army-wide (Suffer Not: melee [Lethal Hits]; Uphold Honour: 6+ FNP & 5+ Ld; Accept Challenge: melee [Sustained Hits 1]; Abhor the Witch: 4+ Invuln vs Psychic & [Anti-Psyker 4+, Devastating Wounds]).',
      'Wrathful Procession': '1 DP (Black Templars): Chant 1 Zealous Litany each Command Phase for INFANTRY & MOUNTED units (+2" Move & +1 Advance, +1 melee S on charge, or 5+ Invuln vs ranged).'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    SCOUTS_11E: SCOUTS,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['righteous-crusaders'],
    hooks: {
      TEMPLAR_VOWS: TEMPLAR_VOWS,
      ZEALOUS_LITANIES: ZEALOUS_LITANIES,
      getActiveVow: getActiveVow,
      getActiveLitany: getActiveLitany,
      onMoveMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var side = ctx.arm && ctx.arm[u.p];
        if (getActiveLitany(side) === 'relentless_hate' && /\b(Infantry|Mounted)\b/i.test(u.kw || '')) {
          return 2;
        }
        return 0;
      },
      onAdvanceMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var side = ctx.arm && ctx.arm[u.p];
        if (getActiveLitany(side) === 'relentless_hate' && /\b(Infantry|Mounted)\b/i.test(u.kw || '')) {
          return 1;
        }
        return 0;
      },
      canAdvanceReroll: function (u) {
        return !!(u && u.name === 'Primaris Crusader Squad');
      },
      canChargeReroll: function (u) {
        return !!(u && u.name === 'Primaris Crusader Squad');
      },
      canShootAfterFallBack: function (u) {
        return U.hasUnitOrLeader(u, 'Castellan');
      },
      canChargeAfterAdvance: function (u, ctx) {
        if (!u || !ctx) return false;
        return U.hasUnitOrLeader(u, 'Chaplain Grimaldus') && u.grimaldusRelic === 'advance' && u.grimaldusRelicRound === U.roundOf(ctx);
      },
      canChargeAfterFallBack: function (u, ctx) {
        if (!u) return false;
        if (U.hasUnitOrLeader(u, 'Castellan')) return true;
        return !!(ctx && U.hasUnitOrLeader(u, 'Chaplain Grimaldus') && u.grimaldusRelic === 'advance' && u.grimaldusRelicRound === U.roundOf(ctx));
      },
      onTargetLdMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var side = ctx.arm && ctx.arm[u.p];
        if (side && side.f === 'blacktemplars' && getActiveVow(side) === 'uphold_honour') {
          return -1; // Improves Leadership by 1 (6+ -> 5+)
        }
        return 0;
      },
      onFnpMod: function (u, isMW, ctx) {
        if (!u || !ctx) return null;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || side.f !== 'blacktemplars') return null;
        var best = null;
        var round = U.roundOf(ctx);
        if (U.hasUnitOrLeader(u, 'Chaplain Grimaldus') && (!u.grimaldusRelic || (u.grimaldusRelic === 'fnp' && u.grimaldusRelicRound === round))) {
          best = U.minVal(best, 5);
        }
        if (getActiveVow(side) === 'uphold_honour') {
          best = U.minVal(best, 6);
        }
        return best;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (stratId === 'ec' && U.hasUnitOrLeader(u, "The Emperor's Champion")) return 0;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(High Marshal Helbrecht|Marshal)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'blacktemplars',
    chapterKeyword: 'Black Templars',
    addKeywords: 'Imperium, Adeptus Astartes, Black Templars',
    // Abhor the Witch! Black Templars exclude ALL Psyker units from the shared Codex pool.
    exclude: /\bPsyker\b/i,
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onBlackTemplarsAttackMod
  });

  WH.registerFaction('blacktemplars', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
