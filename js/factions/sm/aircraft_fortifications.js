// js/factions/sm/aircraft_fortifications.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Gunships, Interceptors & Fortifications
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/aircraft_fortifications.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    'Stormraven Gunship|280|1|Vehicle, Aircraft, Transport, Fly, Hover|M20 T10 Sv3+ W14 Ld6+ OC0',
    'Stormhawk Interceptor|155|1|Vehicle, Aircraft, Fly, Smoke|M20 T9 Sv3+ W10 Ld6+ OC0',
    'Stormtalon Gunship|165|1|Vehicle, Aircraft, Fly, Hover|M20 T8 Sv3+ W10 Ld6+ OC0',
    'Firestrike Servo-turrets|75|1|Vehicle, Artillery|M3 T6 Sv2+ W6 Ld6+ OC2',
    'Hammerfall Bunker|175|1|Fortification, Vehicle|M0 T12 Sv2+ W14 Ld6+ OC0'
  ];

  var WEAPONS = {
    'Stormraven Gunship': [
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW, TL' },
      { n: 'Typhoon missile launcher (Krak)', t: 'r', R: 48, A: '2', k: 3, S: 9, AP: -2, D: 'D6', kw: '' },
      { n: 'Stormstrike missile launcher (x2)', t: 'r', R: 48, A: '2', k: 3, S: 10, AP: -2, D: '3', kw: '' },
      { n: 'Hurricane bolter (x2)', t: 'r', R: 24, A: '12', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 12, TL' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ],
    'Stormhawk Interceptor': [
      { n: 'Las-talon', t: 'r', R: 36, A: '2', k: 3, S: 10, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW, TL' },
      { n: 'Skyhammer missile launcher', t: 'r', R: 48, A: '3', k: 3, S: 8, AP: -1, D: 'D3', kw: 'Anti-Fly 2+' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Stormtalon Gunship': [
      { n: 'Twin assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW, TL' },
      { n: 'Twin lascannon', t: 'r', R: 48, A: '1', k: 3, S: 12, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Firestrike Servo-turrets': [
      { n: 'Twin Firestrike las-talon', t: 'r', R: 36, A: '2', k: 2, S: 10, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Hammerfall Bunker': [
      { n: 'Hammerfall missile launcher (Superkrak)', t: 'r', R: 48, A: '2', k: 4, S: 10, AP: -2, D: 'D6+1', kw: '' },
      { n: 'Hammerfall heavy bolter array', t: 'r', R: 36, A: '12', k: 4, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Armoured structure', t: 'm', R: 0, A: '1', k: 5, S: 4, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Firestrike Servo-turrets': 2
  };

  var SZ = {
    'Firestrike Servo-turrets': [[1, 75], [2, 150]]
  };

  var ALT = {
    'Stormraven Gunship': {
      sq: [
        { n: 'Twin Lascannon & Twin Multi-melta', rep: ['Twin assault cannon', 'Typhoon missile launcher (Krak)'], w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|TL', 'Twin multi-melta|r|18|2|3|9|-4|D6|Melta 2, TL'] }
      ]
    },
    'Firestrike Servo-turrets': {
      sq: [
        { n: 'Twin Firestrike Autocannon', rep: ['Twin Firestrike las-talon'], w: ['Twin Firestrike autocannon|r|48|3|2|9|-1|3|TL'] }
      ]
    }
  };

  var CAP = {
    'Stormraven Gunship': 12
  };

  var AB = {
    'Stormraven Gunship': [
      'Armoured Resilience (-1 incoming Damage, min 1), Hover & Assault Disembark.'
    ],
    'Stormhawk Interceptor': [
      'Interceptor: +1 to Hit against targets that can FLY.'
    ],
    'Stormtalon Gunship': [
      'Strafing Run: +1 to Hit against targets that cannot FLY. Hover.'
    ],
    'Firestrike Servo-turrets': [
      'Sentinel Protocols: Hits on 4+ during Fire Overwatch.'
    ],
    'Hammerfall Bunker': [
      'Defensive Array: Heavy bolter array fires at nearby enemy units.'
    ]
  };

  var ROLES = {
    artillery: ['Firestrike Servo-turrets', 'Hammerfall Bunker']
  };

  var AI_ROLE = {
    'Stormraven Gunship': 'aircraft',
    'Stormhawk Interceptor': 'aircraft',
    'Stormtalon Gunship': 'aircraft',
    'Firestrike Servo-turrets': 'artillery',
    'Hammerfall Bunker': 'artillery'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    CAP: CAP,
    AB: AB,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
