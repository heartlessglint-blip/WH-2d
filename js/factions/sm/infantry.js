// js/factions/sm/infantry.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Battleline, Phobos, Gravis & Fire Support Infantry
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/infantry.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    // Battleline
    'Intercessor Squad|85|5|Infantry, Battleline, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC2',
    'Assault Intercessor Squad|90|5|Infantry, Battleline, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC2',
    'Heavy Intercessor Squad|110|5|Infantry, Battleline, Grenades, Gravis|M5 T6 Sv3+ W3 Ld6+ OC2',
    'Tactical Squad|140|10|Infantry, Battleline, Grenades|M6 T5 Sv3+ W2 Ld6+ OC2',

    // Phobos & Recon Infantry
    'Infiltrator Squad|80|5|Infantry, Grenades, Smoke, Phobos|M8 T4 Sv3+ W2 Ld6+ OC1',
    'Incursor Squad|95|5|Infantry, Grenades, Smoke, Phobos|M8 T4 Sv3+ W2 Ld6+ OC1',
    'Reiver Squad|80|5|Infantry, Grenades, Smoke, Phobos|M8 T4 Sv3+ W2 Ld6+ OC1',
    'Scout Squad|65|5|Infantry, Grenades, Smoke, Scout|M7 T4 Sv4+ W2 Ld6+ OC1',
    'Eliminator Squad|100|3|Infantry, Grenades, Smoke, Phobos|M8 T4 Sv3+ W2 Ld6+ OC1',

    // Fire Support Infantry
    'Hellblaster Squad|115|5|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC1',
    'Eradicator Squad|110|3|Infantry, Grenades, Gravis|M5 T6 Sv3+ W3 Ld6+ OC1',
    'Infernus Squad|100|5|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC1',
    'Desolation Squad|135|5|Infantry, Grenades, Tacticus|M6 T5 Sv3+ W2 Ld6+ OC1',
    'Devastator Squad|120|5|Infantry, Grenades|M6 T5 Sv3+ W2 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Intercessor Squad': [
      { n: 'Bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, HV' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Assault Intercessor Squad': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Heavy Intercessor Squad': [
      { n: 'Heavy bolt rifle', t: 'r', R: 30, A: '2', k: 3, S: 5, AP: -1, D: '2', kw: 'Assault, HV' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Tactical Squad': [
      { n: 'Boltgun', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: '' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Infiltrator Squad': [
      { n: 'Marksman bolt carbine', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: 'HV' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Incursor Squad': [
      { n: 'Occulus bolt carbine', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: 'Assault, Ignores Cover' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Paired combat blades', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: '1', kw: 'SH1' }
    ],
    'Reiver Squad': [
      { n: 'Special issue bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS PREC' },
      { n: 'Reiver combat knife', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'PREC' }
    ],
    'Scout Squad': [
      { n: 'Astartes shotgun', t: 'r', R: 18, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, BL' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Eliminator Squad': [
      { n: 'Bolt sniper rifle', t: 'r', R: 36, A: '1', k: 3, S: 5, AP: -2, D: '3', kw: 'HV PREC' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Hellblaster Squad': [
      { n: 'Plasma incinerator (Supercharge)', t: 'r', R: 24, A: '2', k: 3, S: 8, AP: -3, D: '2', kw: 'Assault, HV, HZ' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Eradicator Squad': [
      { n: 'Melta rifle', t: 'r', R: 18, A: '1', k: 3, S: 9, AP: -4, D: 'D6', kw: 'HV, Melta 2' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Infernus Squad': [
      { n: 'Pyreblaster', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Desolation Squad': [
      { n: 'Castellan launcher', t: 'r', R: 36, A: 'D3', k: 3, S: 4, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Superkrak rocket launcher', t: 'r', R: 48, A: '1', k: 3, S: 10, AP: -2, D: 'D6+1', kw: 'HV' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Devastator Squad': [
      { n: 'Lascannon', t: 'r', R: 48, A: '1', k: 4, S: 12, AP: -3, D: 'D6+1', kw: 'HV' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Intercessor Squad': 2,
    'Assault Intercessor Squad': 2,
    'Heavy Intercessor Squad': 2,
    'Infiltrator Squad': 2,
    'Incursor Squad': 2,
    'Reiver Squad': 2,
    'Scout Squad': 2,
    'Hellblaster Squad': 2,
    'Eradicator Squad': 2,
    'Infernus Squad': 2
  };

  var SZ = {
    'Intercessor Squad': [[5, 85], [10, 165]],
    'Assault Intercessor Squad': [[5, 90], [10, 175]],
    'Heavy Intercessor Squad': [[5, 110], [10, 220]],
    'Infiltrator Squad': [[5, 80], [10, 150]],
    'Incursor Squad': [[5, 95], [10, 190]],
    'Reiver Squad': [[5, 80], [10, 150]],
    'Scout Squad': [[5, 65], [10, 130]],
    'Hellblaster Squad': [[5, 115], [10, 230]],
    'Eradicator Squad': [[3, 110], [6, 220]],
    'Infernus Squad': [[5, 100], [10, 200]]
  };

  var ALT = {
    'Intercessor Squad': {
      md: [
        { g: 'Astartes grenade launcher (1 per 5)', cap: 1, o: [{ n: 'Astartes grenade launcher', slot: 'r', w: ['Bolt rifle|r|24|2|3|5|-1|1|Assault, HV', 'Krak grenade launcher|r|24|1|3|9|-2|D3|'] }] },
        { g: 'Sergeant melee weapon', cap: 1, o: [
          { n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] },
          { n: 'Power weapon', slot: 'm', w: ['Power weapon|m||4|3|5|-2|1|'] }
        ] }
      ]
    },
    'Assault Intercessor Squad': {
      md: [
        { g: 'Sergeant melee weapon', cap: 1, o: [
          { n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] },
          { n: 'Thunder hammer', slot: 'm', w: ['Thunder hammer|m||3|4|8|-2|2|DW'] }
        ] }
      ]
    },
    'Heavy Intercessor Squad': {
      md: [
        { g: 'Heavy bolter (1 per 5)', cap: 1, o: [{ n: 'Heavy bolter', slot: 'r', w: ['Heavy bolter|r|36|3|3|5|-1|2|Assault, HV, SH1'] }] }
      ]
    },
    'Tactical Squad': {
      md: [
        { g: 'Heavy weapon (1 per squad)', cap: 1, o: [
          { n: 'Lascannon', slot: 'r', w: ['Lascannon|r|48|1|4|12|-3|D6+1|HV'] },
          { n: 'Multi-melta', slot: 'r', w: ['Multi-melta|r|18|2|4|9|-4|D6|HV, Melta 2'] }
        ] },
        { g: 'Special weapon (1 per squad)', cap: 1, o: [
          { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
          { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF 1, HZ'] }
        ] }
      ]
    },
    'Infiltrator Squad': {
      md: [
        { g: 'Squad equipment', cap: 1, o: [{ n: 'Helix Gauntlet', slot: 'x', w: [] }] }
      ]
    },
    'Reiver Squad': {
      sq: [
        { n: 'Bolt Carbines & Close Combat Weapons', rep: ['Special issue bolt pistol', 'Reiver combat knife'], w: ['Bolt carbine|r|24|2|3|5|0|1|Assault, PREC', 'Close combat weapon|m||3|3|5|0|1|'] }
      ]
    },
    'Scout Squad': {
      md: [
        { g: 'Heavy weapon (1 per 5)', cap: 1, o: [
          { n: 'Missile launcher (Krak)', slot: 'r', w: ['Missile launcher (Krak)|r|48|1|4|9|-2|D6|HV'] },
          { n: 'Heavy bolter', slot: 'r', w: ['Heavy bolter|r|36|3|4|5|-1|2|HV, SH1'] }
        ] },
        { g: 'Scout sniper rifle (1 per 5)', cap: 1, o: [
          { n: 'Scout sniper rifle', slot: 'r', w: ['Scout sniper rifle|r|36|1|3|5|-2|2|HV PREC'] }
        ] }
      ]
    },
    'Eliminator Squad': {
      sq: [
        { n: 'Las Fusils (Anti-Tank)', rep: ['Bolt sniper rifle'], w: ['Las fusil|r|36|1|3|9|-3|D6|HV'] }
      ]
    },
    'Eradicator Squad': {
      md: [
        { g: 'Multi-melta (1 per 3)', cap: 1, o: [{ n: 'Multi-melta', slot: 'r', w: ['Multi-melta|r|18|2|4|9|-4|D6|HV, Melta 2'] }] }
      ]
    },
    'Devastator Squad': {
      sq: [
        { n: 'Grav-cannons (x4)', rep: ['Lascannon'], w: ['Grav-cannon|r|24|3|4|6|-1|3|Anti-Vehicle 2+, HV'] },
        { n: 'Multi-meltas (x4)', rep: ['Lascannon'], w: ['Multi-melta|r|18|2|4|9|-4|D6|HV, Melta 2'] }
      ]
    }
  };

  var AB = {
    'Intercessor Squad': [
      'Objective Secured: Controlled objectives remain sticky under your control.',
      'Bolter Discipline (11e): +1 to Hit in shooting while within range of an Objective or targeting an enemy on an Objective.',
      'Tactical Mainstay (11e): Can perform actions while Engaged or Battle-shocked, and shoot while performing actions.'
    ],
    'Assault Intercessor Squad': [
      'Shock Assault: Re-roll melee Wound rolls of 1 (or all melee Wound rolls against enemies on Objectives).'
    ],
    'Heavy Intercessor Squad': [
      'Unyielding in the Face of the Foe: +1 to saving throws against Damage 1 attacks while on an Objective.'
    ],
    'Infiltrator Squad': [
      'Infiltrators',
      'Omni-scramblers: Enemy units arriving from Reserves cannot set up within 12" of this unit.'
    ],
    'Incursor Squad': [
      'Scouts 6"',
      'Multi-spectrum Array: Mark 1 enemy unit hit in Shooting; friendly Adeptus Astartes ranged attacks gain +1 to Hit against it this phase.'
    ],
    'Reiver Squad': [
      'Deep Strike (Grav-chutes) & Scouts 6" (Grapnel Launchers).',
      'Fearsome Assault (Aura, 3"): Enemy units within 3" worsen Leadership by 1 and subtract 1 from Objective Control.'
    ],
    'Scout Squad': [
      'Infiltrators & Scouts 6".',
      'Guerilla Actions (11e): Eligible to perform actions in a turn in which it Advanced or Fell Back.'
    ],
    'Eliminator Squad': [
      'Infiltrators & Stealth; Mark the Target.'
    ],
    'Hellblaster Squad': [
      'For the Chapter!: High-output supercharged plasma firepower.'
    ],
    'Eradicator Squad': [
      'Total Obliteration: Re-roll Hit and Wound rolls when targeting Monster or Vehicle units.'
    ],
    'Infernus Squad': [
      'Incendiary Terror: Torrent pyreblasters force Battle-shock pressure.'
    ],
    'Desolation Squad': [
      'Targeter Optics: Indirect Castellan launchers & Superkrak anti-armour missiles.'
    ],
    'Devastator Squad': [
      'Signum & Armorium Cherub.'
    ]
  };

  var INFILTRATORS = ['Infiltrator Squad', 'Scout Squad', 'Eliminator Squad'];
  var DEEP_STRIKE = ['Reiver Squad'];
  var SCOUTS = { 'Incursor Squad': 6, 'Reiver Squad': 6, 'Scout Squad': 6 };

  var ROLES = {
    screen: ['Infiltrator Squad', 'Scout Squad'],
    artillery: ['Desolation Squad'],
    gunline: ['Heavy Intercessor Squad', 'Eliminator Squad', 'Hellblaster Squad', 'Eradicator Squad', 'Infernus Squad', 'Devastator Squad']
  };

  var AI_ROLE = {
    'Intercessor Squad': 'hybrid',
    'Assault Intercessor Squad': 'melee',
    'Heavy Intercessor Squad': 'gunline',
    'Tactical Squad': 'hybrid',
    'Infiltrator Squad': 'screen',
    'Incursor Squad': 'hybrid',
    'Reiver Squad': 'melee',
    'Scout Squad': 'screen',
    'Eliminator Squad': 'gunline',
    'Hellblaster Squad': 'gunline',
    'Eradicator Squad': 'gunline',
    'Infernus Squad': 'gunline',
    'Desolation Squad': 'artillery',
    'Devastator Squad': 'gunline'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    AB: AB,
    DEEP_STRIKE: DEEP_STRIKE,
    INFILTRATORS: INFILTRATORS,
    SCOUTS: SCOUTS,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
