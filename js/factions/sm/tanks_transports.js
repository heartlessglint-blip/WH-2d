// js/factions/sm/tanks_transports.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Dedicated Transports, Grav-Tanks & Heavy Armour
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/tanks_transports.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    // Dedicated Transports
    'Impulsor|80|1|Vehicle, Transport, Dedicated Transport|M12 T9 Sv3+ W11 Ld6+ OC2',
    'Rhino|75|1|Vehicle, Transport, Dedicated Transport, Smoke|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Razorback|95|1|Vehicle, Transport, Dedicated Transport, Smoke|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Drop Pod|70|1|Vehicle, Transport, Dedicated Transport|M0 T7 Sv3+ W8 Ld6+ OC2',

    // Heavy Transports & Assault Tanks
    'Repulsor|180|1|Vehicle, Transport, Smoke|M10 T12 Sv3+ W16 Ld6+ OC5',
    'Repulsor Executioner|220|1|Vehicle, Transport, Smoke|M10 T12 Sv3+ W16 Ld6+ OC5',
    'Land Raider|240|1|Vehicle, Transport, Smoke|M10 T12 Sv2+ W16 Ld6+ OC5',
    'Land Raider Crusader|220|1|Vehicle, Transport, Smoke, Grenades|M12 T12 Sv2+ W16 Ld6+ OC5',
    'Land Raider Redeemer|270|1|Vehicle, Transport, Smoke, Grenades|M12 T12 Sv2+ W16 Ld6+ OC5',

    // Battle Tanks & Artillery
    'Gladiator Lancer|160|1|Vehicle, Smoke|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Gladiator Reaper|160|1|Vehicle, Smoke|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Gladiator Valiant|160|1|Vehicle, Smoke|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Predator Annihilator|135|1|Vehicle, Smoke|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Predator Destructor|140|1|Vehicle, Smoke|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Vindicator|185|1|Vehicle, Smoke|M9 T11 Sv2+ W11 Ld6+ OC3',
    'Whirlwind|145|1|Vehicle, Artillery, Smoke|M10 T10 Sv3+ W11 Ld6+ OC3'
  ];

  var WEAPONS = {
    'Impulsor': [
      { n: 'Storm bolter (x2)', t: 'r', R: 24, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 4' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Rhino': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Razorback': [
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1, TL' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Drop Pod': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '1', k: 5, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Repulsor': [
      { n: 'Heavy onslaught gatling cannon', t: 'r', R: 24, A: '12', k: 3, S: 6, AP: 0, D: '1', kw: 'DW' },
      { n: 'Twin lascannon', t: 'r', R: 48, A: '1', k: 3, S: 12, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Hunter-slayer missile', t: 'r', R: 48, A: '1', k: 2, S: 14, AP: -3, D: 'D6', kw: 'IND' },
      { n: 'Repulsor defensive array', t: 'r', R: 18, A: '18', k: 3, S: 4, AP: 0, D: '1', kw: '' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Repulsor Executioner': [
      { n: 'Heavy laser destroyer', t: 'r', R: 72, A: '2', k: 3, S: 16, AP: -4, D: 'D6+4', kw: 'HV' },
      { n: 'Heavy onslaught gatling cannon', t: 'r', R: 24, A: '12', k: 3, S: 6, AP: 0, D: '1', kw: 'DW' },
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1, TL' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3' },
      { n: 'Repulsor Executioner defensive array', t: 'r', R: 24, A: '10', k: 3, S: 4, AP: 0, D: '1', kw: '' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Land Raider': [
      { n: 'Godhammer lascannon (x2)', t: 'r', R: 48, A: '4', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1, TL' },
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Land Raider Crusader': [
      { n: 'Hurricane bolter (x2)', t: 'r', R: 24, A: '12', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 12, TL' },
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW, TL' },
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Land Raider Redeemer': [
      { n: 'Flamestorm cannon (x2)', t: 'r', R: 12, A: '2D6+6', k: null, S: 6, AP: -2, D: '2', kw: 'Ignores Cover, Torrent' },
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW, TL' },
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Gladiator Lancer': [
      { n: 'Lancer laser destroyer', t: 'r', R: 72, A: '2', k: 3, S: 14, AP: -4, D: 'D6+3', kw: 'HV' },
      { n: 'Storm bolter (x2)', t: 'r', R: 24, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 4' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Gladiator Reaper': [
      { n: 'Twin heavy onslaught gatling cannon', t: 'r', R: 24, A: '12', k: 3, S: 6, AP: 0, D: '1', kw: 'DW, TL' },
      { n: 'Tempest bolter (x2)', t: 'r', R: 24, A: '8', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 8' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Gladiator Valiant': [
      { n: 'Twin las-talon', t: 'r', R: 36, A: '2', k: 3, S: 10, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Multi-melta (x2)', t: 'r', R: 18, A: '4', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Predator Annihilator': [
      { n: 'Predator twin lascannon', t: 'r', R: 48, A: '1', k: 3, S: 14, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Lascannon (x2)', t: 'r', R: 48, A: '2', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Predator Destructor': [
      { n: 'Predator autocannon', t: 'r', R: 48, A: '4', k: 3, S: 9, AP: -1, D: '3', kw: 'RF 2' },
      { n: 'Heavy bolter (x2)', t: 'r', R: 36, A: '6', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Vindicator': [
      { n: 'Demolisher cannon', t: 'r', R: 24, A: 'D6+3', k: 3, S: 14, AP: -3, D: 'D6', kw: 'BL' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Whirlwind': [
      { n: 'Whirlwind vengeance launcher', t: 'r', R: 72, A: 'D6+3', k: 3, S: 8, AP: -2, D: '2', kw: 'BL IND' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ]
  };

  var ALT = {
    'Impulsor': {
      sq: [
        { n: 'Shield Dome (5+ Invulnerable Save)', rep: [], w: ['Ironhail heavy stubber|r|36|3|3|4|0|1|RF 3'] },
        { n: 'Bellicatus Missile Array & Ironhail Stubber (No Invuln)', ninv: true, rep: [], w: ['Bellicatus missile array (Krak)|r|48|1|3|8|-2|D6|', 'Ironhail heavy stubber|r|36|3|3|4|0|1|RF 3'] },
        { n: 'Ironhail Skytalon Array (Anti-Fly, No Invuln)', ninv: true, rep: [], w: ['Ironhail skytalon array|r|36|8|3|4|0|1|Anti-Fly 4+, SH1'] }
      ]
    },
    'Razorback': {
      sq: [
        { n: 'Twin Lascannon', rep: ['Twin heavy bolter'], w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|TL'] },
        { n: 'Twin Assault Cannon', rep: ['Twin heavy bolter'], w: ['Twin assault cannon|r|24|6|3|6|-1|1|DW, TL'] }
      ]
    },
    'Repulsor': {
      sq: [
        { n: 'Las-talon & Twin Lascannon (Full Anti-Tank)', rep: ['Heavy onslaught gatling cannon'], w: ['Las-talon|r|36|2|3|10|-3|D6+1|'] }
      ]
    },
    'Repulsor Executioner': {
      sq: [
        { n: 'Macro Plasma Incinerator', rep: ['Heavy laser destroyer'], w: ['Macro plasma incinerator|r|36|D6+1|3|9|-4|3|BL HZ'] }
      ]
    },
    'Predator Destructor': {
      md: [
        { g: 'Sponson upgrade', cap: 1, o: [{ n: 'Lascannons (x2)', slot: 'r', w: ['Predator autocannon|r|48|4|3|9|-1|3|RF 2', 'Lascannon (x2)|r|48|2|3|12|-3|D6+1|'] }] }
      ]
    }
  };

  var INVL = {
    'Impulsor': 5
  };

  var CAP = {
    'Impulsor': 7,
    'Rhino': 12,
    'Razorback': 6,
    'Drop Pod': 10,
    'Repulsor': 14,
    'Repulsor Executioner': 7,
    'Land Raider': 12,
    'Land Raider Crusader': 16,
    'Land Raider Redeemer': 14
  };

  var FDECK = {
    'Impulsor': 6,
    'Rhino': 2
  };

  var V_DIM = {
    'Impulsor': { l: 4.8, w: 3.4 },
    'Rhino': { l: 4.6, w: 3.0 },
    'Razorback': { l: 4.6, w: 3.0 },
    'Drop Pod': { l: 3.8, w: 3.8 },
    'Repulsor': { l: 6.3, w: 4.1 },
    'Repulsor Executioner': { l: 6.3, w: 4.1 },
    'Land Raider': { l: 6.7, w: 4.2 },
    'Land Raider Crusader': { l: 6.7, w: 4.2 },
    'Land Raider Redeemer': { l: 6.7, w: 4.2 },
    'Gladiator Lancer': { l: 4.9, w: 3.6 },
    'Gladiator Reaper': { l: 4.9, w: 3.6 },
    'Gladiator Valiant': { l: 4.9, w: 3.6 },
    'Predator Annihilator': { l: 4.6, w: 3.4 },
    'Predator Destructor': { l: 4.6, w: 3.4 },
    'Vindicator': { l: 4.7, w: 3.2 },
    'Whirlwind': { l: 4.6, w: 3.0 }
  };

  var AB = {
    'Impulsor': [
      'Assault Vehicle (Shock Disembark): Units can disembark after this Transport Advances (can Shoot, cannot Charge).',
      'Firing Deck 6 & Shield Dome (5+ Invulnerable Save unless swapped).'
    ],
    'Rhino': [
      'Self-Repair: Regain 1 lost wound in your Command Phase. Firing Deck 2.'
    ],
    'Razorback': [
      'Fire Support: Disembarking units re-roll Wound rolls against targets hit by this Razorback this turn.'
    ],
    'Drop Pod': [
      'Drop Pod Assault (Deep Strike): Arrives from Strategic Reserves.'
    ],
    'Repulsor': [
      'Emergency Combat Embarkation: Friendly Infantry within 3" can embark when targeted by an enemy Charge.'
    ],
    'Repulsor Executioner': [
      'Executioner: Heavy laser destroyer & transport capacity 7.'
    ],
    'Land Raider': [
      'Assault Ramp (Assault Disembark): Units disembarking after this Transport makes a Normal Move can still declare a Charge.'
    ],
    'Land Raider Crusader': [
      'Assault Ramp (Assault Disembark): Transport capacity 16 & Hurricane bolter barrage.'
    ],
    'Land Raider Redeemer': [
      'Assault Ramp (Assault Disembark): Transport capacity 14 & twin Flamestorm cannons.'
    ],
    'Gladiator Lancer': [
      'Aquilon Optics: Re-roll 1 Hit roll, 1 Wound roll, and 1 Damage roll when shooting.'
    ],
    'Gladiator Reaper': [
      'Rotating Death: Twin heavy onslaught gatling cannon gains [Sustained Hits 2] against Infantry.'
    ],
    'Gladiator Valiant': [
      'Ferocious Assault: +1 to Hit with Twin las-talon & Multi-meltas against closest eligible Monster/Vehicle.'
    ],
    'Predator Annihilator': [
      'Annihilator: Re-roll Damage & Wound rolls of 1 against Monster/Vehicle targets.'
    ],
    'Predator Destructor': [
      'Destructor: Ranged weapons gain +1 AP when targeting Infantry.'
    ],
    'Vindicator': [
      'Siege Shield: Can fire its Demolisher cannon at enemies within Engagement Range without -1 to Hit.'
    ],
    'Whirlwind': [
      'Pinning Bombardment: Enemy Infantry hit by Vengeance launcher test Battle-shock.'
    ]
  };

  var DEEP_STRIKE = ['Drop Pod'];

  var ROLES = {
    artillery: ['Whirlwind'],
    gunline: ['Repulsor Executioner', 'Gladiator Lancer', 'Gladiator Reaper', 'Gladiator Valiant', 'Predator Annihilator', 'Predator Destructor', 'Vindicator']
  };

  var AI_ROLE = {
    'Impulsor': 'transport',
    'Rhino': 'transport',
    'Razorback': 'transport',
    'Drop Pod': 'transport',
    'Repulsor': 'transport',
    'Repulsor Executioner': 'gunline',
    'Land Raider': 'transport',
    'Land Raider Crusader': 'transport',
    'Land Raider Redeemer': 'transport',
    'Gladiator Lancer': 'gunline',
    'Gladiator Reaper': 'gunline',
    'Gladiator Valiant': 'gunline',
    'Predator Annihilator': 'gunline',
    'Predator Destructor': 'gunline',
    'Vindicator': 'gunline',
    'Whirlwind': 'artillery'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    ALT: ALT,
    INVL: INVL,
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    AB: AB,
    DEEP_STRIKE: DEEP_STRIKE,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
