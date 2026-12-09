// js/factions/sm/walkers.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Dreadnoughts & Tactical Warsuits
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/walkers.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    'Redemptor Dreadnought|210|1|Vehicle, Walker, Smoke, Dreadnought|M8 T10 Sv2+ W12 Ld6+ OC4',
    'Brutalis Dreadnought|160|1|Vehicle, Walker, Smoke, Dreadnought|M8 T10 Sv2+ W12 Ld6+ OC4',
    'Ballistus Dreadnought|140|1|Vehicle, Walker, Smoke, Dreadnought|M8 T10 Sv2+ W12 Ld6+ OC4',
    'Dreadnought|135|1|Vehicle, Walker, Smoke, Dreadnought|M6 T9 Sv2+ W8 Ld6+ OC3',
    'Invictor Tactical Warsuit|125|1|Vehicle, Walker, Smoke, Phobos|M8 T8 Sv3+ W12 Ld6+ OC4'
  ];

  var WEAPONS = {
    'Redemptor Dreadnought': [
      { n: 'Macro plasma incinerator (Supercharge)', t: 'r', R: 36, A: 'D6+1', k: 3, S: 9, AP: -4, D: '3', kw: 'BL HZ' },
      { n: 'Onslaught gatling cannon', t: 'r', R: 24, A: '8', k: 3, S: 5, AP: 0, D: '1', kw: 'DW' },
      { n: 'Twin fragstorm grenade launcher', t: 'r', R: 18, A: 'D6', k: 3, S: 4, AP: 0, D: '1', kw: 'BL TL' },
      { n: 'Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 3, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+' },
      { n: 'Redemptor fist', t: 'm', R: 0, A: '5', k: 3, S: 12, AP: -2, D: '3', kw: '' }
    ],
    'Brutalis Dreadnought': [
      { n: 'Brutalis bolt rifles', t: 'r', R: 24, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: 'TL' },
      { n: 'Twin multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2, TL' },
      { n: 'Twin Icarus ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'Anti-Fly 4+, RF 3, TL' },
      { n: 'Brutalis talons (Strike)', t: 'm', R: 0, A: '6', k: 3, S: 12, AP: -2, D: '3', kw: 'TL' },
      { n: 'Brutalis talons (Sweep)', t: 'm', R: 0, A: '10', k: 3, S: 7, AP: -2, D: '1', kw: 'TL' }
    ],
    'Ballistus Dreadnought': [
      { n: 'Ballistus lascannon', t: 'r', R: 48, A: '2', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Ballistus missile launcher (Krak)', t: 'r', R: 48, A: '2', k: 3, S: 10, AP: -2, D: 'D6', kw: '' },
      { n: 'Twin storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2, TL' },
      { n: 'Armoured feet', t: 'm', R: 0, A: '5', k: 3, S: 7, AP: 0, D: '1', kw: '' }
    ],
    'Dreadnought': [
      { n: 'Assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'DW' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Dreadnought combat weapon', t: 'm', R: 0, A: '5', k: 3, S: 12, AP: -2, D: '3', kw: '' }
    ],
    'Invictor Tactical Warsuit': [
      { n: 'Incendium cannon', t: 'r', R: 12, A: 'D6+3', k: null, S: 6, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Fragstorm grenade launcher', t: 'r', R: 18, A: 'D6', k: 3, S: 4, AP: 0, D: '1', kw: 'BL' },
      { n: 'Heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Twin ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3, TL' },
      { n: 'Invictor fist', t: 'm', R: 0, A: '5', k: 3, S: 14, AP: -2, D: '3', kw: '' }
    ]
  };

  var ALT = {
    'Redemptor Dreadnought': {
      sq: [
        { n: 'Heavy Onslaught Gatling Cannon', rep: ['Macro plasma incinerator (Supercharge)'], w: ['Heavy onslaught gatling cannon|r|24|12|3|6|0|1|DW'] }
      ],
      md: [
        { g: 'Underslung weapon', cap: 1, o: [{ n: 'Heavy flamer', slot: 'r', w: ['Heavy flamer|r|12|D6|?|5|-1|1|Ignores Cover, Torrent'] }] }
      ]
    },
    'Brutalis Dreadnought': {
      sq: [
        { n: 'Brutalis Fists & Twin Heavy Bolter', rep: ['Twin multi-melta', 'Brutalis talons (Strike)', 'Brutalis talons (Sweep)'], w: ['Twin heavy bolter|r|36|3|3|5|-1|2|SH1, TL', 'Brutalis fists|m||6|3|12|-2|3|TL'] }
      ]
    },
    'Dreadnought': {
      sq: [
        { n: 'Twin Lascannon & Combat Weapon', rep: ['Assault cannon'], w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|TL'] },
        { n: 'Multi-melta & Heavy Flamer', rep: ['Assault cannon', 'Storm bolter'], w: ['Multi-melta|r|18|2|3|9|-4|D6|Melta 2', 'Heavy flamer|r|12|D6|?|5|-1|1|Ignores Cover, Torrent'] }
      ]
    },
    'Invictor Tactical Warsuit': {
      sq: [
        { n: 'Twin Ironhail Autocannon', rep: ['Incendium cannon'], w: ['Twin ironhail autocannon|r|48|3|3|9|-1|3|TL'] }
      ]
    }
  };

  var AB = {
    'Redemptor Dreadnought': [
      'Duty Eternal: Subtract 1 from the Damage characteristic of incoming attacks allocated to this model (min 1).'
    ],
    'Brutalis Dreadnought': [
      'Brutalis Charge: Roll 1D6 when finishing a Charge move; 2-3 = D3 MW, 4-5 = 3 MW, 6 = D3+3 MW to an engaged enemy.'
    ],
    'Ballistus Dreadnought': [
      'Ballistus Strike: Re-roll ranged Hit rolls against targets that are not Below Half-strength.'
    ],
    'Dreadnought': [
      'Wisdom of the Ancients (Aura, 6"): Friendly Adeptus Astartes Infantry units within 6" re-roll Hit rolls of 1.'
    ],
    'Invictor Tactical Warsuit': [
      'Scouts 8" & Combat Support.'
    ]
  };

  var SCOUTS = {
    'Invictor Tactical Warsuit': 8
  };

  var ROLES = {
    gunline: ['Ballistus Dreadnought']
  };

  var AI_ROLE = {
    'Redemptor Dreadnought': 'hybrid',
    'Brutalis Dreadnought': 'melee',
    'Ballistus Dreadnought': 'gunline',
    'Dreadnought': 'hybrid',
    'Invictor Tactical Warsuit': 'hybrid'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    ALT: ALT,
    AB: AB,
    SCOUTS: SCOUTS,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
