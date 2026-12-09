// js/factions/sm/elite.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Terminators, Veterans, Gravis & Centurion Elites
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/elite.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    'Terminator Squad|175|5|Infantry, Terminator|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Terminator Assault Squad|180|5|Infantry, Terminator|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Bladeguard Veteran Squad|90|3|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W3 Ld6+ OC1',
    'Sternguard Veteran Squad|100|5|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC1',
    'Vanguard Veteran Squad with Jump Packs|110|5|Infantry, Jump Pack, Fly, Grenades, Tacticus|M12 T5 Sv3+ W2 Ld6+ OC1',
    'Aggressor Squad|120|3|Infantry, Grenades, Gravis|M5 T6 Sv3+ W3 Ld6+ OC1',
    'Company Heroes|95|4|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W4 Ld6+ OC2',
    'Centurion Assault Squad|150|3|Infantry, Centurion|M4 T7 Sv2+ W4 Ld6+ OC1',
    'Centurion Devastator Squad|165|3|Infantry, Centurion|M4 T7 Sv2+ W4 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Terminator Squad': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Power fist', t: 'm', R: 0, A: '3', k: 3, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Terminator Assault Squad': [
      { n: 'Thunder hammer', t: 'm', R: 0, A: '3', k: 4, S: 8, AP: -2, D: '2', kw: 'DW' }
    ],
    'Bladeguard Veteran Squad': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Sternguard Veteran Squad': [
      { n: 'Sternguard bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, DW, HV, RF 1' },
      { n: 'Sternguard bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'DW, PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Vanguard Veteran Squad with Jump Packs': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Vanguardoger heirloom weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Aggressor Squad': [
      { n: 'Auto boltstorm gauntlets', t: 'r', R: 18, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: 'TL' },
      { n: 'Fragstorm grenade launcher', t: 'r', R: 18, A: 'D6', k: 3, S: 4, AP: 0, D: '1', kw: 'BL' },
      { n: 'Twin power fists', t: 'm', R: 0, A: '3', k: 3, S: 8, AP: -2, D: '2', kw: 'TL' }
    ],
    'Company Heroes': [
      { n: 'Master-crafted bolt rifle', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'DW, RF 1' },
      { n: 'Master-crafted heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '3', kw: 'HV, SH 2' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '2', kw: 'PREC' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Centurion Assault Squad': [
      { n: 'Centurion bolters', t: 'r', R: 24, A: '3', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 3, TL' },
      { n: 'Twin flamer', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: 0, D: '1', kw: 'Ignores Cover, TL, Torrent' },
      { n: 'Siege drills', t: 'm', R: 0, A: '4', k: 3, S: 10, AP: -2, D: '3', kw: 'TL' }
    ],
    'Centurion Devastator Squad': [
      { n: 'Centurion missile launcher', t: 'r', R: 36, A: 'D3', k: 3, S: 9, AP: -2, D: 'D3', kw: 'BL' },
      { n: 'Twin lascannon', t: 'r', R: 48, A: '1', k: 3, S: 12, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Centurion fists', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: -1, D: '2', kw: '' }
    ]
  };

  var MAXM = {
    'Terminator Squad': 2,
    'Terminator Assault Squad': 2,
    'Bladeguard Veteran Squad': 2,
    'Sternguard Veteran Squad': 2,
    'Vanguard Veteran Squad with Jump Packs': 2,
    'Aggressor Squad': 2,
    'Centurion Assault Squad': 2,
    'Centurion Devastator Squad': 2
  };

  var SZ = {
    'Terminator Squad': [[5, 175], [10, 350]],
    'Terminator Assault Squad': [[5, 180], [10, 360]],
    'Bladeguard Veteran Squad': [[3, 90], [6, 180]],
    'Sternguard Veteran Squad': [[5, 100], [10, 200]],
    'Vanguard Veteran Squad with Jump Packs': [[5, 110], [10, 220]],
    'Aggressor Squad': [[3, 120], [6, 240]],
    'Centurion Assault Squad': [[3, 150], [6, 300]],
    'Centurion Devastator Squad': [[3, 165], [6, 330]]
  };

  var ALT = {
    'Terminator Squad': {
      sq: [
        { n: 'Chainfists (Anti-Vehicle)', rep: ['Power fist'], w: ['Chainfist|m||3|3|12|-3|3|Anti-Vehicle 3+'] }
      ],
      md: [
        { g: 'Heavy weapon (1 per 5)', cap: 1, o: [
          { n: 'Cyclone missile launcher (Krak)', slot: 'r', w: ['Storm bolter|r|24|2|3|5|-1|1|RF 2', 'Cyclone missile launcher (Krak)|r|36|2|3|9|-2|D6|'] },
          { n: 'Assault cannon', slot: 'r', w: ['Assault cannon|r|24|6|3|6|-1|1|DW'] }
        ] }
      ]
    },
    'Terminator Assault Squad': {
      sq: [
        { n: 'Twin Lightning Claws (5++ instead of 4++)', rep: ['Thunder hammer'], w: ['Twin lightning claws|m||5|3|5|-2|1|TL'] }
      ]
    },
    'Sternguard Veteran Squad': {
      md: [
        { g: 'Sternguard heavy bolter (1 per 5)', cap: 1, o: [{ n: 'Sternguard heavy bolter', slot: 'r', w: ['Sternguard heavy bolter|r|36|3|4|5|-1|2|DW, HV, SH1'] }] }
      ]
    },
    'Vanguard Veteran Squad with Jump Packs': {
      sq: [
        { n: 'Storm Shields (4+ Invuln) & Heirloom Weapons', rep: ['Bolt pistol'], w: [] },
        { n: 'Inferno Pistols & Heirloom Weapons', rep: ['Bolt pistol'], w: ['Inferno pistol|r|6|1|3|8|-4|D3|Melta 2, PIS'] }
      ]
    },
    'Aggressor Squad': {
      sq: [
        { n: 'Flamestorm Gauntlets (Torrent)', rep: ['Auto boltstorm gauntlets', 'Fragstorm grenade launcher'], w: ['Flamestorm gauntlets|r|12|D6+1|?|4|0|1|Ignores Cover, TL, Torrent'] }
      ]
    },
    'Centurion Devastator Squad': {
      sq: [
        { n: 'Grav-cannons & Missile Launchers', rep: ['Twin lascannon'], w: ['Grav-cannon|r|24|3|3|6|-1|3|Anti-Vehicle 2+'] }
      ]
    }
  };

  var INVL = {
    'Terminator Squad': 4,
    'Terminator Assault Squad': 4,
    'Bladeguard Veteran Squad': 4,
    'Vanguard Veteran Squad with Jump Packs': 4
  };

  var AB = {
    'Terminator Squad': [
      'Deep Strike & Teleport Homer.',
      'Fury of the First (11e): Storm bolters gain +1 AP against targets within 9".'
    ],
    'Terminator Assault Squad': [
      'Deep Strike & Storm Shields (+1 W / 4+ Invulnerable Save).',
      'Terminator Assault: Crushing shock assault.'
    ],
    'Bladeguard Veteran Squad': [
      'Bladeguard (4+ Invulnerable Save): Choose Swords of the Imperium (re-roll melee Hit 1s) or Shields of the Imperium (re-roll Save 1s).'
    ],
    'Sternguard Veteran Squad': [
      'Sternguard Focus: Re-roll Wound rolls of 1 (or all Wound rolls against priority / Objective targets).'
    ],
    'Vanguard Veteran Squad with Jump Packs': [
      'Deep Strike',
      'Lethal Surge (11e): +1 Attack and [Lethal Hits] on melee weapons when charging.'
    ],
    'Aggressor Squad': [
      'Close-quarters Firepower: Ranged attacks gain +1 AP against the closest eligible target.'
    ],
    'Company Heroes': [
      'Command Squad: -1 to Wound rolls while led by a Captain or Chapter Master; Ancient Banner.'
    ],
    'Centurion Assault Squad': [
      'Annihilator Protocols: Melee attacks gain [Sustained Hits 2] against Monster, Vehicle & Fortification targets.'
    ],
    'Centurion Devastator Squad': [
      'Decimator Protocols: Re-roll Hit rolls of 1 (or all Hit rolls against enemies on Objectives).'
    ]
  };

  var DEEP_STRIKE = [
    'Terminator Squad',
    'Terminator Assault Squad',
    'Vanguard Veteran Squad with Jump Packs'
  ];

  var ROLES = {
    gunline: ['Sternguard Veteran Squad', 'Centurion Devastator Squad']
  };

  var AI_ROLE = {
    'Terminator Squad': 'hybrid',
    'Terminator Assault Squad': 'melee',
    'Bladeguard Veteran Squad': 'melee',
    'Sternguard Veteran Squad': 'gunline',
    'Vanguard Veteran Squad with Jump Packs': 'melee',
    'Aggressor Squad': 'hybrid',
    'Company Heroes': 'hybrid',
    'Centurion Assault Squad': 'melee',
    'Centurion Devastator Squad': 'gunline'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    AB: AB,
    DEEP_STRIKE: DEEP_STRIKE,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
