// js/factions/sm/deathwatch.js
// Warhammer 40,000 (11th Edition) — Deathwatch (Codex: Space Marines / Faction Pack: Deathwatch)
// Pulls allowed Adeptus Astartes pools from WH.smCombined (excludes Scout Squad, Terminator Squad, Terminator Assault Squad)
// + Black Spear Task Force (3 DP Doctrine-linked Mission Tactics) & all 11 Deathwatch Datasheets.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/deathwatch.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/deathwatch.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var SIA_AMMO = {
    hellfire: {
      id: 'hellfire',
      name: 'Hellfire Rounds',
      desc: 'Kill Team ranged weapons (excluding Devastating Wounds) wound non-Vehicle targets on 4+ ([Anti-Non-Vehicle 4+]).'
    },
    kraken: {
      id: 'kraken',
      name: 'Kraken Rounds',
      desc: 'Improve AP by 1 (+1 AP) on Kill Team ranged weapons this phase.'
    },
    dragonfire: {
      id: 'dragonfire',
      name: 'Dragonfire Rounds',
      desc: 'Kill Team ranged weapons gain [ASSAULT] and [IGNORES COVER] this phase.'
    }
  };

  var UNITS = [
    // Ordo Xenos Characters & Epic Heroes
    'Watch Master|105|1|Infantry, Character, Grenades, Imperium, Captain, Kill Team, Adeptus Astartes, Deathwatch|M6 T5 Sv2+ W5 Ld6+ OC1',
    'Watch Captain Artemis|75|1|Infantry, Character, Epic Hero, Grenades, Imperium, Captain, Kill Team, Adeptus Astartes, Deathwatch|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Kill Team Cassius|220|11|Infantry, Character, Epic Hero, Psyker, Grenades, Imperium, Kill Team, Adeptus Astartes, Deathwatch|M6 T5 Sv3+ W4 W3 W3 W2 W2 W2 W2 W2 W2 W2 W2 Ld6+ OC1',

    // Deathwatch Battleline Kill Teams
    'Deathwatch Veterans|115|5|Infantry, Battleline, Grenades, Imperium, Kill Team, Adeptus Astartes, Deathwatch|M6 T4 Sv3+ W2 Ld6+ OC2',
    'Decimus Kill Team|110|5|Infantry, Battleline, Grenades, Imperium, Tacticus, Kill Team, Adeptus Astartes, Deathwatch|M6 T5 Sv3+ W2 Ld6+ OC2',

    // Specialized Mixed-Armour Kill Teams & Corvus Blackstar
    'Deathwatch Terminator Squad|190|5|Infantry, Imperium, Terminator, Kill Team, Adeptus Astartes, Deathwatch|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Fortis Kill Team|210|10|Infantry, Grenades, Imperium, Tacticus, Kill Team, Adeptus Astartes, Deathwatch|M6 T5 Sv3+ W2 Ld6+ OC2',
    'Indomitor Kill Team|255|10|Infantry, Grenades, Imperium, Gravis, Kill Team, Adeptus Astartes, Deathwatch|M5 T6 Sv3+ W3 Ld6+ OC2',
    'Spectrus Kill Team|185|10|Infantry, Grenades, Smoke, Imperium, Phobos, Kill Team, Adeptus Astartes, Deathwatch|M6 T4 Sv3+ W2 Ld6+ OC1',
    'Talonstrike Kill Team|280|10|Infantry, Jump Pack, Fly, Grenades, Imperium, Tacticus, Kill Team, Adeptus Astartes, Deathwatch|M12 T5 Sv3+ W2 Ld6+ OC1',
    'Corvus Blackstar|180|1|Vehicle, Aircraft, Transport, Fly, Hover, Smoke, Imperium, Adeptus Astartes, Deathwatch|M20 T10 Sv3+ W14 Ld6+ OC0'
  ];

  var WEAPONS = {
    'Watch Master': [
      { n: 'Vigil spear (Ranged)', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Assault' },
      { n: 'Vigil spear (Melee)', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: 'D3', kw: 'LANCE' }
    ],
    'Watch Captain Artemis': [
      { n: 'Hellfire Extremis', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: -1, D: '1', kw: 'Anti-Infantry 4+, DW, Ignores Cover, Torrent' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Kill Team Cassius': [
      { n: 'Deathwatch boltgun & Special-issue firearms', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'DW' },
      { n: 'Kill Team power & force weapons', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: 'LH Psychic' }
    ],
    'Deathwatch Veterans': [
      { n: 'Deathwatch boltgun', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'LH' },
      { n: 'Power weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Decimus Kill Team': [
      { n: 'Deathwatch marksman carbine & Stalker rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'HV LH' },
      { n: 'Special-issue bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'PIS PREC' },
      { n: 'Knives, fists & power weapons', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Deathwatch Terminator Squad': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Power fist', t: 'm', R: 0, A: '3', k: 3, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Fortis Kill Team': [
      { n: 'Deathwatch bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, HV, LH' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Knives and fists', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Indomitor Kill Team': [
      { n: 'Deathwatch heavy bolt rifle', t: 'r', R: 30, A: '2', k: 3, S: 5, AP: -1, D: '2', kw: 'Assault, HV, LH' },
      { n: 'Ceramite fists', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Spectrus Kill Team': [
      { n: 'Deathwatch marksman bolt carbine', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: 'HV LH' },
      { n: 'Combat knife', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Talonstrike Kill Team': [
      { n: 'Heavy bolt pistol & Assault bolters', t: 'r', R: 18, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, PIS, SH1' },
      { n: 'Astartes chainsword & Close combat weapons', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Corvus Blackstar': [
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: 0, D: '1', kw: 'DW, Ignores Cover, TL' },
      { n: 'Blackstar rocket launcher (x2)', t: 'r', R: 30, A: '2D6+2', k: 3, S: 5, AP: -1, D: '1', kw: 'BL, Ignores Cover' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Deathwatch Veterans': 2,
    'Decimus Kill Team': 2,
    'Deathwatch Terminator Squad': 2
  };

  var SZ = {
    'Deathwatch Veterans': [[5, 115], [10, 220]],
    'Decimus Kill Team': [[5, 110], [10, 210]],
    'Deathwatch Terminator Squad': [[5, 190], [10, 380]]
  };

  var ALT = {
    'Deathwatch Veterans': {
      md: [
        { g: 'Deathwatch thunder hammer (2 per 5 models)', cap: 4, o: [{ n: 'Deathwatch thunder hammer', slot: 'm', w: ['Deathwatch thunder hammer|m||3|4|10|-2|3|DW'] }] },
        { g: 'Frag cannon (1 per 5 models)', cap: 2, o: [{ n: 'Frag cannon', slot: 'r', w: ['Frag cannon|r|18|2D3|3|7|-1|2|BL HV RF 2'] }] },
        { g: 'Infernus heavy bolter (1 per 5 models)', cap: 2, o: [{ n: 'Infernus heavy bolter', slot: 'r', w: ['Infernus heavy bolter|r|36|3|3|5|-1|2|HV SH1'] }] },
        { g: 'Xenophase blade (Sergeant)', cap: 1, o: [{ n: 'Xenophase blade', slot: 'm', w: ['Xenophase blade|m||4|3|5|-2|1|DW'] }] }
      ]
    },
    'Decimus Kill Team': {
      md: [
        { g: 'Gravis Frag Cannon / Infernus Heavy Bolter (1 per 5)', cap: 2, o: [
          { n: 'Infernus heavy bolter', slot: 'r', w: ['Infernus heavy bolter|r|36|3|3|5|-1|2|HV SH1'] },
          { n: 'Frag cannon', slot: 'r', w: ['Frag cannon|r|18|2D3|3|7|-1|2|BL HV RF 2'] }
        ] },
        { g: 'Heavy thunder hammer (1 per 5)', cap: 2, o: [{ n: 'Heavy thunder hammer', slot: 'm', w: ['Deathwatch thunder hammer|m||3|4|10|-2|3|DW'] }] },
        { g: 'Plasma incinerator (1 per 5)', cap: 2, o: [{ n: 'Plasma incinerator', slot: 'r', w: ['Plasma incinerator (Supercharge)|r|24|2|3|8|-3|2|Assault, HV, HZ'] }] }
      ]
    },
    'Deathwatch Terminator Squad': {
      sq: [
        { n: 'Thunder Hammers & Storm Shields (+1 W)', rep: ['Storm bolter', 'Power fist'], w: ['Thunder hammer|m||3|4|8|-2|2|DW'] }
      ],
      md: [
        { g: 'Heavy Weapons (up to 3 per 5 models!)', cap: 6, o: [
          { n: 'Cyclone missile launcher (Krak)', slot: 'r', w: ['Cyclone missile launcher (Krak)|r|36|2|3|9|-2|D6|'] },
          { n: 'Assault cannon', slot: 'r', w: ['Assault cannon|r|24|6|3|6|0|1|DW'] },
          { n: 'Plasma cannon (Supercharge)', slot: 'r', w: ['Plasma cannon (Supercharge)|r|36|D3|3|8|-3|2|BL HZ'] }
        ] }
      ]
    },
    'Fortis Kill Team': {
      md: [
        { g: 'Pyreblasters (up to 2)', cap: 2, o: [{ n: 'Pyreblaster', slot: 'r', w: ['Pyreblaster|r|12|D6|?|5|-1|1|Ignores Cover, Torrent'] }] },
        { g: 'Superkrak / Vengor Launcher (up to 2)', cap: 2, o: [
          { n: 'Superkrak rocket launcher', slot: 'r', w: ['Superkrak rocket launcher|r|48|1|4|10|-2|D3+3|HV'] },
          { n: 'Vengor launcher', slot: 'r', w: ['Vengor launcher|r|48|4|2|7|-2|3|BL HV IND'] }
        ] },
        { g: 'Plasma incinerators (up to 2)', cap: 2, o: [{ n: 'Plasma incinerator', slot: 'r', w: ['Plasma incinerator (Supercharge)|r|24|2|3|8|-3|2|Assault, HV, HZ'] }] },
        { g: 'Sergeant Power Fist', cap: 1, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Indomitor Kill Team': {
      md: [
        { g: 'Deathwatch heavy bolters (up to 2)', cap: 2, o: [{ n: 'Deathwatch heavy bolter', slot: 'r', w: ['Deathwatch heavy bolter|r|36|3|3|5|-1|2|Assault, HV, LH, SH1'] }] },
        { g: 'Multi-melta & Melta rifles (up to 3)', cap: 3, o: [
          { n: 'Multi-melta', slot: 'r', w: ['Multi-melta|r|18|2|4|9|-4|D6|HV Melta 2'] },
          { n: 'Melta rifle', slot: 'r', w: ['Melta rifle|r|18|1|3|9|-4|D6|Assault, HV, Melta 2'] }
        ] },
        { g: 'Aggressor Power Fists & Gauntlets (up to 3)', cap: 3, o: [{ n: 'Power fists (Twin-linked)', slot: 'm', w: ['Power fists|m||3|3|8|-2|2|TL'] }] }
      ]
    },
    'Spectrus Kill Team': {
      md: [
        { g: 'Eliminator Las Fusils (up to 2)', cap: 2, o: [{ n: 'Las fusil', slot: 'r', w: ['Las fusil|r|36|1|3|9|-3|D6|HV'] }] },
        { g: 'Infiltrator Helix Gauntlet (6+ FNP)', cap: 1, o: [{ n: 'Helix Gauntlet', slot: 'x', w: [] }] }
      ]
    },
    'Talonstrike Kill Team': {
      md: [
        { g: 'Inceptor Plasma Exterminators (up to 5)', cap: 5, o: [{ n: 'Plasma exterminators (Supercharge)', slot: 'r', w: ['Plasma exterminators (Supercharge)|r|18|2|3|8|-3|2|Assault, HZ, PIS, TL'] }] },
        { g: 'Sergeant Power Fist', cap: 1, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Corvus Blackstar': {
      sq: [
        { n: 'Twin Lascannon, Stormstrike Missiles & Hurricane Bolter', rep: ['Twin assault cannon', 'Blackstar rocket launcher (x2)'], w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|Ignores Cover, TL', 'Stormstrike missile launcher (x2)|r|48|2|3|10|-2|3|Ignores Cover', 'Hurricane bolter|r|24|6|3|4|0|1|Ignores Cover, RF 6, TL'] }
      ]
    }
  };

  var INVL = {
    'Watch Master': 4,
    'Watch Captain Artemis': 4,
    'Kill Team Cassius': 4,
    'Deathwatch Veterans': 4,
    'Decimus Kill Team': 4,
    'Deathwatch Terminator Squad': 4
  };

  var FNP = {
    'Watch Captain Artemis': 6
  };

  var CAP = {
    'Corvus Blackstar': 12
  };

  var DEEP_STRIKE = [
    'Deathwatch Terminator Squad',
    'Talonstrike Kill Team'
  ];

  var INFILTRATORS = [
    'Spectrus Kill Team'
  ];

  var SCOUTS = {
    'Spectrus Kill Team': 6
  };

  var AB = {
    'Watch Master': [
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'Strategic Knowledge (11e): Led unit\'s ranged weapons gain [ASSAULT], and it may Shoot and Charge after Advancing or Falling Back!',
      'Watch Master & Purgatus Quarry: Select 1 enemy Hunted unit (re-pick on kill) for Wound 1s re-rolls; re-roll Hit 1s & Wound 1s vs CHARACTERS.'
    ],
    'Watch Captain Artemis': [
      'Feel No Pain 6+, Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'Tactical Instinct (11e): Weapons equipped by models in this unit gain [Sustained Hits 1]!',
      'Unstoppable Champion (once/battle): When destroyed, roll 1D6: on 2+, stand back up unengaged with 3 Wounds remaining!'
    ],
    'Kill Team Cassius': [
      'Psyker, Feel No Pain / 4+ Invuln Heroes, Catechism of Death (melee [Lethal Hits]) & Unflinching Brotherhood (4+ melee fight-on-death).'
    ],
    'Deathwatch Veterans': [
      'Astartes Shields (4+ Invuln) & Death to the Alien (11e): Re-roll Hit rolls of 1, or re-roll ALL Hit rolls against non-IMPERIUM / non-CHAOS (Xenos) targets!'
    ],
    'Decimus Kill Team': [
      'Storm Shield (4+ Invuln) & Death to the Alien (11e): Re-roll Hit rolls of 1, or re-roll ALL Hit rolls against non-IMPERIUM / non-CHAOS (Xenos) targets!'
    ],
    'Deathwatch Terminator Squad': [
      'Deep Strike & Terminatus Assault (11e): Re-roll Charge rolls, and engaged enemies test Battle-shock after a Charge (-1 if Xenos)! Up to 3 Heavy Weapons per 5 models.'
    ],
    'Fortis Kill Team': [
      'Fortis Doctrines (11e): +1 to Hit rolls against targets Below Starting Strength, and +1 to Hit & +1 to Wound rolls against targets at or Below Half-strength!'
    ],
    'Indomitor Kill Team': [
      'Indomitor Doctrines (11e): Ranged attacks targeting the closest eligible enemy gain +1 Strength; melee attacks gain +1 Strength on the charge!'
    ],
    'Spectrus Kill Team': [
      'Infiltrators, Scouts 6", Stealth (-1 to incoming ranged Hit rolls) & Spectrus Doctrines (end of opponent\'s turn: relocate unengaged unit to Strategic Reserves).'
    ],
    'Talonstrike Kill Team': [
      'Deep Strike & Talonstrike Doctrines (11e): On a turn this unit arrives from Reserves or Charges, its weapons gain +1 AP and melee weapons gain [LANCE]!'
    ],
    'Corvus Blackstar': [
      'Hover, Stealth (-1 to incoming ranged Hit), Auspex Array (all ranged weapons Ignore Cover) & Transport Capacity 12 Deathwatch Infantry.',
      'Blackstar Cluster Launcher: In Movement phase after a Normal Move, roll 6D6 against an enemy within 6"/moved over (each 4+ = 1 Mortal Wound).'
    ]
  };

  var EPIC = {
    'Watch Master': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team', 'Indomitor Kill Team', 'Spectrus Kill Team'],
    'Watch Captain Artemis': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Kill Team Cassius': [],
    'Captain': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Lieutenant': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Librarian': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Chaplain': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Apothecary': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Judiciar': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Ancient': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
    'Captain in Gravis Armour': ['Indomitor Kill Team'],
    'Apothecary Biologis': ['Indomitor Kill Team'],
    'Captain in Phobos Armour': ['Spectrus Kill Team'],
    'Librarian in Phobos Armour': ['Spectrus Kill Team'],
    'Lieutenant in Phobos Armour': ['Spectrus Kill Team'],
    'Captain in Terminator Armour': ['Deathwatch Terminator Squad'],
    'Chaplain in Terminator Armour': ['Deathwatch Terminator Squad'],
    'Librarian in Terminator Armour': ['Deathwatch Terminator Squad'],
    'Ancient in Terminator Armour': ['Deathwatch Terminator Squad'],
    'Captain with Jump Pack': ['Talonstrike Kill Team'],
    'Chaplain with Jump Pack': ['Talonstrike Kill Team']
  };

  var AI_ROLE = {
    'Watch Master': 'hybrid',
    'Watch Captain Artemis': 'hybrid',
    'Kill Team Cassius': 'hybrid',
    'Deathwatch Veterans': 'hybrid',
    'Decimus Kill Team': 'hybrid',
    'Deathwatch Terminator Squad': 'hybrid',
    'Fortis Kill Team': 'gunline',
    'Indomitor Kill Team': 'gunline',
    'Spectrus Kill Team': 'screen',
    'Talonstrike Kill Team': 'melee',
    'Corvus Blackstar': 'transport'
  };

  var FALLBACK_PROFILES = {
    'black-spear-kill-teams': {
      label: 'Black Spear Task Force (Watch Master, Artemis, Indomitor, Talonstrike & DW Terminators)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.55, melee: 1.4, screen: 1.25, transport: 1.2, artillery: 0.9, aircraft: 1.0 },
      advanceBias: 1.25,
      stageInCover: 1.35,
      objectiveBias: 1.5
    },
    'corvus-air-cavalry': {
      label: 'Ordo Xenos Air Wing (Double Corvus Blackstars, Watch Masters & Hammer Veterans)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { transport: 1.55, hybrid: 1.55, melee: 1.45, gunline: 1.35, screen: 1.2, aircraft: 1.35, artillery: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.25,
      objectiveBias: 1.45
    },
    'indomitor-heavy-anvil': {
      label: 'Indomitor & Cyclone Anvil (Biologis Indomitors, Triple-CML DW Terminators & Lancers)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { gunline: 1.65, hybrid: 1.5, melee: 1.3, screen: 1.25, transport: 1.1, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.15,
      stageInCover: 1.45,
      objectiveBias: 1.5
    },
    'talonstrike-teleport': {
      label: 'Teleportarium Strike Force (Talonstrike Jump Teams, Spectrus Recon & DW Terminators)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { melee: 1.55, gunline: 1.5, hybrid: 1.45, screen: 1.35, transport: 1.1, artillery: 0.85, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'ordo-xenos-brethren': {
      label: 'Xenos-Hunter Firestorm (Decimus & Fortis Kill Teams, Cassius & Executioner)',
      preferredDetachments: ['Deathwatch Support', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      roleWeights: { gunline: 1.55, hybrid: 1.55, transport: 1.25, melee: 1.3, screen: 1.25, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.2,
      stageInCover: 1.4,
      objectiveBias: 1.5
    }
  };

  function isXenosTarget(t) {
    if (!t) return false;
    return !/\b(Imperium|Chaos)\b/i.test(t.kw || '');
  }

  function onDeathwatchAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var curT = U.tNo(ctx);
    var SM = WH.smCombined || {};

    if (attSide && attSide.f === 'deathwatch') {
      var isKillTeam = /\bKill Team\b/i.test(u.kw || '');

      // 1. Black Spear Task Force (3 DP) — Doctrine-Linked Mission Tactics for KILL TEAM units (11e Codex)!
      if (U.hasDet(attSide, 'Black Spear Task Force') && isKillTeam && SM.unitHasDoctrine) {
        if (SM.unitHasDoctrine(u, 'devastator', ctx)) {
          S.sh = Math.max(S.sh || 0, 1);
          S.ch.push(['ok', 'Furor Tactics (Black Spear + Devastator Doctrine): Kill Team gains [Sustained Hits 1]!']);
        }
        if (SM.unitHasDoctrine(u, 'tactical', ctx)) {
          S.lh = true;
          S.ch.push(['ok', 'Malleus Tactics (Black Spear + Tactical Doctrine): Kill Team gains [Lethal Hits]!']);
        }
        if (SM.unitHasDoctrine(u, 'assault', ctx) && U.unitDist(u, t, ctx) <= 9 + 1e-9) {
          S.kx = ((S.kx || '') + ' PREC').trim();
          S.ch.push(['ok', 'Purgatus Tactics (Black Spear + Assault Doctrine): Kill Team gains [Precision] within 9"!']);
        }
      }

      // 2. Special-Issue Ammunition (1 CP) on Kill Team ranged weapons
      if (isShoot && isKillTeam && u.dwSiaTurn === curT && u.dwSiaMode) {
        if (u.dwSiaMode === 'hellfire' && !/\bDW\b/i.test(w.kw || '') && !/\bVehicle\b/i.test(t.kw || '')) {
          S.anti = S.anti ? Math.min(S.anti, 4) : 4;
          S.cw.push(['ok', 'Hellfire Rounds (SIA): [Anti-Non-Vehicle 4+] wounds on 4+!']);
        } else if (u.dwSiaMode === 'kraken') {
          S.ap += 1;
          S.cs.push(['bad', 'Kraken Rounds (SIA): +1 AP!']);
        } else if (u.dwSiaMode === 'dragonfire') {
          U.stripCover(S, 'Dragonfire Rounds (SIA): ranged attacks gain [Assault, Ignores Cover].');
        }
      }

      // 3. Watch Master — Watch Master (re-roll Hit/Wound 1s vs CHARACTER) & Purgatus Quarry (re-roll Wound 1s vs Hunted)
      if (U.hasUnitOrLeader(u, 'Watch Master')) {
        if (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Watch Master: re-roll Hit & Wound rolls of 1 against CHARACTER unit.']);
        }
        if (attSide.dwHuntedId && attSide.dwHuntedId === t.id) {
          S.wr1 = true;
          S.cw.push(['ok', 'Purgatus Quarry (Watch Master): re-roll Wound rolls of 1 against Hunted unit!']);
        }
      }

      // 4. Watch Captain Artemis — Tactical Instinct ([Sustained Hits 1] on all attacks in his unit)
      if (U.hasUnitOrLeader(u, 'Watch Captain Artemis')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Tactical Instinct (Watch Captain Artemis): unit weapons gain [Sustained Hits 1]!']);
      }

      // 5. Deathwatch Veterans & Decimus Kill Team — Death to the Alien (re-roll Hit 1s, or ALL Hit rolls vs Xenos!)
      if (u.name === 'Deathwatch Veterans' || u.name === 'Decimus Kill Team') {
        if (isXenosTarget(t)) {
          S.rha = true;
          S.ch.push(['ok', 'Death to the Alien (' + u.name + '): re-roll ALL Hit rolls against Xenos target!']);
        } else {
          S.r1 = true;
          S.ch.push(['ok', 'Death to the Alien (' + u.name + '): re-roll Hit rolls of 1.']);
        }
      }

      // 6. Fortis Kill Team — Fortis Doctrines (+1 Hit below Starting; +1 Hit & +1 Wound Below Half-strength!)
      if (u.name === 'Fortis Kill Team' && U.isBelowStarting(t, ctx)) {
        S.hm += 1;
        S.ch.push(['ok', 'Fortis Doctrines: +1 to Hit rolls against damaged target.']);
        if (U.isBelowHalf(t, ctx)) {
          S.wm += 1;
          S.cw.push(['ok', 'Fortis Doctrines: +1 to Wound rolls against target Below Half-strength!']);
        }
      }

      // 7. Indomitor Kill Team — Indomitor Doctrines (+1 S ranged vs closest eligible; +1 S melee on charge)
      if (u.name === 'Indomitor Kill Team') {
        if (isShoot && U.isClosestEligible(u, t, U.unitDist(u, t, ctx), ctx)) {
          S.S += 1;
          S.cw.push(['ok', 'Indomitor Doctrines: +1 Strength against closest eligible target!']);
        } else if (isMelee && u.chg) {
          S.S += 1;
          S.cw.push(['ok', 'Indomitor Doctrines: +1 melee Strength on the charge!']);
        }
      }

      // 8. Talonstrike Kill Team — Talonstrike Doctrines (+1 AP on arrival/charge & melee [Lance] on charge)
      if (u.name === 'Talonstrike Kill Team' && (u.arrivedThisTurn || u.chg)) {
        S.ap += 1;
        S.cs.push(['bad', 'Talonstrike Doctrines: +1 AP on arrival/charge!']);
        if (isMelee && u.chg) {
          S.wm += 1;
          S.cw.push(['ok', 'Talonstrike Doctrines: [Lance] (+1 to Wound) on the charge!']);
        }
      }
    }

    if (defSide && defSide.f === 'deathwatch') {
      // Spectrus Kill Team & Corvus Blackstar — Stealth (-1 to incoming ranged Hit rolls)
      if (isShoot && (t.name === 'Spectrus Kill Team' || t.name === 'Corvus Blackstar')) {
        S.hm -= 1;
        S.ch.push(['bad', 'Stealth (' + t.name + '): -1 to incoming ranged Hit rolls.']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'deathwatch',
    name: 'Deathwatch',
    armyRule: {
      t: 'Combat Doctrines & Ordo Xenos Kill Teams',
      d: 'Activate Devastator, Tactical, or Assault Doctrine in your Command Phase. In Black Spear Task Force (3 DP), KILL TEAM units also gain Doctrine-linked Mission Tactics and Special-Issue Ammunition.',
      l: [
        ['Furor Tactics (Devastator Doctrine)', 'KILL TEAM attacks gain [Sustained Hits 1]; ranged weapons gain [ASSAULT].'],
        ['Malleus Tactics (Tactical Doctrine)', 'KILL TEAM attacks gain [Lethal Hits]; units may Shoot & Charge after Falling Back.'],
        ['Purgatus Tactics (Assault Doctrine)', 'KILL TEAM attacks within 9" gain [Precision]; units may Charge after Advancing.'],
        ['Tome of Ectoclades (Once/Battle)', 'Select 1 KILL TEAM in Command Phase to gain ALL THREE Doctrines & Mission Tactics simultaneously!']
      ]
    },
    dets: ['Black Spear Task Force'],
    DET: {
      'Black Spear Task Force': 'Mission Tactics'
    },
    DPC: {
      'Black Spear Task Force': 3
    },
    DB: {
      'Black Spear Task Force': '3 DP (runs solo, Deathwatch): KILL TEAM units gain Doctrine-linked Mission Tactics — Devastator Doctrine (Furor Tactics): [Sustained Hits 1]; Tactical Doctrine (Malleus Tactics): [Lethal Hits]; Assault Doctrine (Purgatus Tactics): [Precision] within 9". Unlocks Tome of Ectoclades, Special-Issue Ammunition & Site-to-Site Teleportation.'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    fnp: FNP,
    CAP: CAP,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    SCOUTS_11E: SCOUTS,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['black-spear-kill-teams'],
    hooks: {
      SIA_AMMO: SIA_AMMO,
      isXenosTarget: isXenosTarget,
      hasDeepStrike: function (u) {
        return !!(u && u.dwTeleportDs);
      },
      canChargeReroll: function (u) {
        return !!(u && u.name === 'Deathwatch Terminator Squad');
      },
      canShootAfterAdvance: function (u, ctx) {
        if (!u) return false;
        if (U.hasUnitOrLeader(u, 'Watch Master')) return true;
        return !!(ctx && u.dwSiaMode === 'dragonfire' && u.dwSiaTurn === U.tNo(ctx));
      },
      canShootAfterFallBack: function (u) {
        return U.hasUnitOrLeader(u, 'Watch Master');
      },
      canChargeAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Watch Master');
      },
      canChargeAfterFallBack: function (u) {
        return U.hasUnitOrLeader(u, 'Watch Master');
      },
      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u) return null;
        var m = opts && opts.model;
        var forLeader = m ? !!m.ld : !!(opts && opts.forLeader);
        if (u.name === 'Spectrus Kill Team' && u.spec && u.spec['Helix Gauntlet'] > 0 && !forLeader) {
          return 6;
        }
        return null;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Watch Master|Watch Captain Artemis)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'deathwatch',
    chapterKeyword: 'Deathwatch',
    addKeywords: 'Imperium, Adeptus Astartes, Deathwatch',
    // Verified 11e Wahapedia restriction: Deathwatch cannot include Scout Squad, Terminator Squad, or Terminator Assault Squad
    exclude: ['Scout Squad', 'Terminator Squad', 'Terminator Assault Squad'],
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onDeathwatchAttackMod
  });

  WH.registerFaction('deathwatch', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
