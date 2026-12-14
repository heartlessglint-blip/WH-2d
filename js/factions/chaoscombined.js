// js/factions/chaoscombined.js
// Shared Heretic Astartes / Chaos Legion Units, Weapons, Wargear & Vehicle Profiles
// Load AFTER js/registry.js and BEFORE Chaos faction files (chaosspacemarines.js,
// deathguard.js, worldeaters.js, thousandsons.js, emperorschildren.js, chaosknights.js).
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.P !== 'function' || typeof WH.parseWeaponsBlock !== 'function') {
    throw new Error('js/factions/chaoscombined.js requires js/registry.js to be loaded first.');
  }

  var UNITS = [
    // Shared Daemon Princes & Characters
    'Daemon Prince|180|1|Monster, Character, Chaos, Daemon|M8 T10 Sv2+ W10 Ld6+ OC3',
    'Daemon Prince with Wings|195|1|Monster, Character, Fly, Chaos, Daemon|M12 T9 Sv2+ W10 Ld6+ OC3',
    'Master of Executions|65|1|Infantry, Character, Grenades, Chaos|M6 T4 Sv3+ W4 Ld6+ OC1',
    'Sorcerer|60|1|Infantry, Character, Psyker, Grenades, Chaos|M6 T4 Sv3+ W4 Ld6+ OC1',
    'Sorcerer in Terminator Armour|80|1|Infantry, Character, Terminator, Psyker, Chaos|M5 T5 Sv2+ W5 Ld6+ OC1',

    // Shared Battleline, Infantry, Mounted & Beasts
    'Cultist Mob|50|10|Infantry, Battleline, Grenades, Chaos|M6 T3 Sv6+ W1 Ld7+ OC1',
    'Chaos Terminators|180|5|Infantry, Terminator, Chaos, Terminator Squad|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Chosen|125|5|Infantry, Grenades, Chaos|M6 T4 Sv3+ W3 Ld6+ OC1',
    'Possessed|120|5|Infantry, Chaos, Daemon, Possessed|M9 T6 Sv3+ W3 Ld6+ OC1',
    'Raptors|105|5|Infantry, Fly, Jump Pack, Grenades, Chaos|M12 T4 Sv3+ W2 Ld6+ OC1',
    'Warp Talons|115|5|Infantry, Fly, Jump Pack, Chaos, Daemon|M12 T4 Sv3+ W2 Ld6+ OC1',
    'Chaos Bikers|70|3|Mounted, Grenades, Chaos|M12 T5 Sv3+ W3 Ld6+ OC2',
    'Chaos Spawn|70|2|Beast, Chaos|M8 T5 Sv4+ W4 Ld7+ OC1',

    // Shared Walkers, Daemon Engines, Tanks & Transports
    'Helbrute|130|1|Vehicle, Walker, Chaos|M6 T9 Sv2+ W8 Ld6+ OC3',
    'Forgefiend|180|1|Vehicle, Walker, Chaos, Daemon|M8 T10 Sv3+ W12 Ld6+ OC3',
    'Maulerfiend|130|1|Vehicle, Walker, Chaos, Daemon|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Defiler|190|1|Vehicle, Walker, Smoke, Chaos, Daemon|M8 T10 Sv3+ W14 Ld6+ OC5',
    'Heldrake|185|1|Vehicle, Aircraft, Fly, Chaos, Daemon|M20 T9 Sv3+ W12 Ld6+ OC0',
    'Chaos Predator Annihilator|130|1|Vehicle, Smoke, Chaos|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Predator Destructor|140|1|Vehicle, Smoke, Chaos|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Vindicator|185|1|Vehicle, Smoke, Chaos|M10 T11 Sv2+ W11 Ld6+ OC3',
    'Chaos Rhino|75|1|Vehicle, Transport, Dedicated Transport, Smoke, Chaos|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Chaos Land Raider|240|1|Vehicle, Transport, Smoke, Chaos|M10 T12 Sv2+ W16 Ld6+ OC5'
  ];

  var WEAPONS = {
    'Daemon Prince': [
      { n: 'Infernal cannon', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Hellforged weapons (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Hellforged weapons (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Daemon Prince with Wings': [
      { n: 'Infernal cannon', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Hellforged weapons (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Hellforged weapons (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Master of Executions': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Axe of dismemberment', t: 'm', R: 0, A: '5', k: 2, S: 7, AP: -2, D: '2', kw: 'DW PREC' }
    ],
    'Sorcerer': [
      { n: 'Infernal Gaze', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'Psychic' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Sorcerer in Terminator Armour': [
      { n: 'Infernal Gaze', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'Psychic' },
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Cultist Mob': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Brutal assault weapon', t: 'm', R: 0, A: '2', k: 4, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Chaos Terminators': [
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Accursed weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Chosen': [
      { n: 'Boltgun', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: '' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Accursed weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Possessed': [
      { n: 'Hideous mutations', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '2', kw: 'DW' }
    ],
    'Raptors': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Warp Talons': [
      { n: 'Warp claws', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '1', kw: 'TL' }
    ],
    'Chaos Bikers': [
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Chaos Spawn': [
      { n: 'Hideous mutations', t: 'm', R: 0, A: 'D6+2', k: 4, S: 5, AP: -1, D: '2', kw: '' }
    ],
    'Helbrute': [
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Helbrute fist', t: 'm', R: 0, A: '5', k: 3, S: 12, AP: -2, D: '3', kw: '' }
    ],
    'Forgefiend': [
      { n: 'Hades autocannons (x2)', t: 'r', R: 36, A: '12', k: 3, S: 8, AP: -1, D: '2', kw: '' },
      { n: 'Ectoplasma cannon', t: 'r', R: 36, A: 'D3', k: 3, S: 10, AP: -3, D: '3', kw: 'BL HZ' },
      { n: 'Armoured limbs', t: 'm', R: 0, A: '3', k: 3, S: 6, AP: 0, D: '2', kw: '' }
    ],
    'Maulerfiend': [
      { n: 'Magma cutters (x2)', t: 'r', R: 6, A: '4', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2, PIS' },
      { n: 'Maulerfiend fists', t: 'm', R: 0, A: '6', k: 3, S: 14, AP: -2, D: 'D6+1', kw: '' }
    ],
    'Defiler': [
      { n: 'Defiler cannon', t: 'r', R: 48, A: 'D6+3', k: 3, S: 10, AP: -1, D: '3', kw: 'BL' },
      { n: 'Reaper autocannon', t: 'r', R: 36, A: '4', k: 3, S: 7, AP: -1, D: '1', kw: 'DW SH1' },
      { n: 'Twin heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Torrent, Ignores Cover, TL' },
      { n: 'Defiler claws', t: 'm', R: 0, A: '5', k: 3, S: 16, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Defiler scourge', t: 'm', R: 0, A: '3', k: 3, S: 12, AP: -2, D: '2', kw: 'Extra Attacks' }
    ],
    'Heldrake': [
      { n: 'Baleflamer', t: 'r', R: 12, A: 'D6+3', k: null, S: 6, AP: -1, D: '2', kw: 'Torrent, Ignores Cover' },
      { n: 'Heldrake claws', t: 'm', R: 0, A: '5', k: 3, S: 7, AP: -1, D: '2', kw: 'Anti-Fly 2+, DW' }
    ],
    'Chaos Predator Annihilator': [
      { n: 'Predator twin lascannon', t: 'r', R: 48, A: '1', k: 3, S: 14, AP: -3, D: 'D6+1', kw: 'TL' },
      { n: 'Lascannons (x2)', t: 'r', R: 48, A: '2', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Havoc launcher', t: 'r', R: 48, A: 'D6', k: 3, S: 5, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Chaos Predator Destructor': [
      { n: 'Predator autocannon', t: 'r', R: 48, A: '4', k: 3, S: 9, AP: -1, D: '3', kw: 'RF 2' },
      { n: 'Heavy bolters (x2)', t: 'r', R: 36, A: '6', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Havoc launcher', t: 'r', R: 48, A: 'D6', k: 3, S: 5, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Chaos Vindicator': [
      { n: 'Demolisher cannon', t: 'r', R: 24, A: 'D6+3', k: 3, S: 14, AP: -3, D: 'D6', kw: 'BL' },
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Havoc launcher', t: 'r', R: 48, A: 'D6', k: 3, S: 5, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Chaos Rhino': [
      { n: 'Combi-bolter (x2)', t: 'r', R: 24, A: '4', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Havoc launcher', t: 'r', R: 48, A: 'D6', k: 3, S: 5, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Chaos Land Raider': [
      { n: 'Soulshatter lascannons (x2)', t: 'r', R: 48, A: '4', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1 TL' },
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Havoc launcher', t: 'r', R: 48, A: 'D6', k: 3, S: 5, AP: 0, D: '1', kw: 'BL IND' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '6', k: 4, S: 8, AP: 0, D: '1', kw: '' }
    ]
  };

  var INVL = {
    'Daemon Prince': 4,
    'Daemon Prince with Wings': 4,
    'Sorcerer in Terminator Armour': 4,
    'Chaos Terminators': 4,
    'Possessed': 5,
    'Warp Talons': 5,
    'Forgefiend': 5,
    'Maulerfiend': 5,
    'Defiler': 5,
    'Heldrake': 5
  };

  var AB = {
    'Daemon Prince': [
      'Prince of Chaos (6" Aura): friendly Chaos Infantry units within 6" gain the Benefit of Cover.'
    ],
    'Daemon Prince with Wings': [
      'Deep Strike. Flying Horror: after ending a Normal or Advance move over an enemy unit, roll 6D6 (4+ = 1 Mortal Wound).'
    ],
    'Master of Executions': [
      'Trophy Taker: re-roll Hit and Wound rolls in melee against Character units; destroying a Character model awards +1 CP.'
    ],
    'Sorcerer': [
      'Prescience (Psychic): incoming ranged attacks targeting this unit suffer -1 to Hit.'
    ],
    'Sorcerer in Terminator Armour': [
      'Deep Strike. Death Hex (Psychic): 1 enemy unit within 18" suffers +1 AP from friendly attacks this phase.'
    ],
    'Cultist Mob': [
      'For the Dark Gods: at the end of your Command phase, controlled Objectives within range remain secured (sticky).'
    ],
    'Chaos Terminators': [
      'Deep Strike. Despoilers: re-roll Hit rolls when this unit makes a Dark Pact / focused attack.'
    ],
    'Chosen': [
      'Chosen Marauders: eligible to Shoot and declare a Charge in a turn in which this unit Advanced or Fell Back.'
    ],
    'Possessed': [
      'Unholy Bloodshed: once per battle in the Fight phase, melee weapons gain [Devastating Wounds].'
    ],
    'Raptors': [
      'Deep Strike. Terrifying Assault: enemy units within Engagement Range subtract 1 from Battle-shock tests.'
    ],
    'Warp Talons': [
      'Deep Strike. Warp Strike: if this unit destroys an enemy unit in melee and is unengaged at end of Fight phase, return it to Strategic Reserves.'
    ],
    'Chaos Bikers': [
      'Outflank: +1 AP on ranged attacks within 12" against the closest eligible target.'
    ],
    'Chaos Spawn': [
      'Feel No Pain 5+. Mutated Beyond Reason: regains D3 lost wounds at the start of each Command phase.'
    ],
    'Helbrute': [
      'Frenzy: once per turn in the Fight phase, after an enemy unit resolves attacks against this model, this model may fight next.'
    ],
    'Forgefiend': [
      'Daemonic Ordnance: may gain [Devastating Wounds] on ranged weapons (weapons gain [Hazardous]).'
    ],
    'Maulerfiend': [
      'The Scent of Blood: +1 to Charge rolls if an enemy within 9" is Below Starting Strength (+2 if Below Half-strength).'
    ],
    'Defiler': [
      'Scuttling Walker: moves horizontally through non-Titanic models and terrain features.'
    ],
    'Heldrake': [
      'Hover. Airborne Predator: +1 to Hit against units that can Fly.'
    ],
    'Chaos Predator Annihilator': [
      'Annihilator: re-roll Damage rolls of 1 when attacking Monster or Vehicle targets.'
    ],
    'Chaos Predator Destructor': [
      'Destructor: improve AP by 1 on ranged attacks targeting Infantry units.'
    ],
    'Chaos Vindicator': [
      'Siege Shield: Demolisher cannon may be fired while Engaged in Combat without the -1 Hit penalty.'
    ],
    'Chaos Rhino': [
      'Carries 12 Chaos Infantry models (cannot carry Terminator, Possessed, or Mounted models). Firing Deck 2.'
    ],
    'Chaos Land Raider': [
      'Carries 12 Chaos Infantry models (Terminators & Possessed take 2 slots). Assault Ramp (11e Assault Disembark): units disembarking after a Normal Move may declare a Charge.'
    ]
  };

  var MAXM = {
    'Cultist Mob': 2,
    'Chaos Terminators': 2,
    'Chosen': 2,
    'Possessed': 2,
    'Raptors': 2,
    'Warp Talons': 2,
    'Chaos Bikers': 2
  };

  var SZ = {
    'Cultist Mob': [[10, 50], [20, 100]],
    'Chaos Terminators': [[5, 180], [10, 360]],
    'Chosen': [[5, 125], [10, 250]],
    'Possessed': [[5, 120], [10, 240]],
    'Raptors': [[5, 105], [10, 210]],
    'Warp Talons': [[5, 115], [10, 230]],
    'Chaos Bikers': [[3, 70], [6, 140]]
  };

  var ALT = {
    'Chaos Terminators': {
      md: [
        {
          g: 'Power fist (up to 3 per 5 models)',
          cap: 3,
          o: [{ n: 'Power fist', slot: 'rm', w: ['Power fist|m||3|3|8|-2|2|'] }]
        },
        {
          g: 'Chainfist (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Chainfist', slot: 'rm', w: ['Chainfist|m||3|4|8|-2|2|Anti-Vehicle 3+'] }]
        },
        {
          g: 'Heavy weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Reaper autocannon', slot: 'r', w: ['Reaper autocannon|r|36|4|3|7|-1|1|DW SH1'] },
            { n: 'Heavy flamer', slot: 'r', w: ['Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Chosen': {
      md: [
        {
          g: 'Plasma pistol (up to 2 per 5 models)',
          cap: 2,
          o: [{ n: 'Plasma pistol', slot: 'r', w: ['Plasma pistol|r|12|1|3|8|-3|2|PIS HZ'] }]
        },
        {
          g: 'Power fist (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Power fist', slot: 'rm', w: ['Power fist|m||4|3|8|-2|2|'] }]
        }
      ]
    },
    'Raptors': {
      md: [
        {
          g: 'Special weapon (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF HZ'] }
          ]
        }
      ]
    },
    'Chaos Bikers': {
      md: [
        {
          g: 'Special weapon (up to 2 per 3 models)',
          cap: 2,
          o: [
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF HZ'] }
          ]
        }
      ]
    },
    'Helbrute': {
      sq: [
        {
          n: 'Twin lascannon & Missile launcher',
          rep: ['Multi-melta', 'Helbrute fist', 'Heavy flamer'],
          w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|TL', 'Missile launcher|r|48|1|3|9|-2|D6|']
        },
        {
          n: 'Helbrute plasma cannon & Power scourge',
          rep: ['Multi-melta', 'Helbrute fist', 'Heavy flamer'],
          w: ['Helbrute plasma cannon|r|36|D3|3|8|-3|3|BL HZ', 'Power scourge|m||8|3|7|-1|2|']
        },
        {
          n: 'Dual Helbrute fists (+2 Attacks)',
          rep: ['Multi-melta', 'Helbrute fist'],
          w: ['Paired Helbrute fists|m||7|3|12|-2|3|']
        }
      ]
    },
    'Forgefiend': {
      sq: [
        {
          n: '3x Ectoplasma cannons & Forgefiend jaws',
          rep: ['Hades autocannons (x2)', 'Ectoplasma cannon', 'Armoured limbs'],
          w: ['Ectoplasma cannons (x3)|r|36|3D3|3|10|-3|3|BL HZ', 'Forgefiend jaws|m||5|3|7|0|2|']
        }
      ]
    },
    'Maulerfiend': {
      sq: [
        {
          n: 'Lasher tendrils (Extra Attacks)',
          rep: ['Magma cutters (x2)'],
          w: ['Lasher tendrils|m||6|3|7|-1|1|']
        }
      ]
    },
    'Defiler': {
      sq: [
        {
          n: 'Ectoplasma destructor & Magma cutters',
          rep: ['Defiler cannon', 'Reaper autocannon'],
          w: ['Ectoplasma destructor|r|36|D6+3|3|9|-3|3|BL HZ', 'Magma cutters (x2)|r|6|4|3|9|-4|D6|Melta 2']
        }
      ]
    },
    'Heldrake': {
      sq: [
        {
          n: 'Hades autocannon',
          rep: ['Baleflamer'],
          w: ['Hades autocannon|r|36|6|3|8|-1|2|']
        }
      ]
    },
    'Chaos Predator Destructor': {
      md: [
        {
          g: 'Sponson Weapons (default Heavy bolters)',
          cap: 1,
          o: [{ n: 'Lascannons (x2)', slot: 'r', w: ['Lascannons (x2)|r|48|2|3|12|-3|D6+1|'] }]
        }
      ]
    }
  };

  var CAP = {
    'Chaos Rhino': 12,
    'Chaos Land Raider': 12
  };

  var FDECK = {
    'Chaos Rhino': 2
  };

  var V_DIM = {
    'Chaos Rhino': { l: 4.5, w: 3.0 },
    'Chaos Predator Annihilator': { l: 4.5, w: 3.0 },
    'Chaos Predator Destructor': { l: 4.5, w: 3.0 },
    'Chaos Vindicator': { l: 4.6, w: 3.2 },
    'Chaos Land Raider': { l: 6.7, w: 4.2 }
  };

  var DEEP_STRIKE = [
    'Daemon Prince with Wings',
    'Sorcerer in Terminator Armour',
    'Chaos Terminators',
    'Raptors',
    'Warp Talons'
  ];

  var FNP = {
    'Chaos Spawn': 5
  };

  var ROLES = {
    screen: ['Cultist Mob', 'Chaos Spawn', 'Chaos Bikers'],
    artillery: [],
    gunline: ['Forgefiend', 'Chaos Predator Annihilator', 'Chaos Predator Destructor', 'Chaos Vindicator']
  };

  var AI_ROLE = {
    'Daemon Prince': 'melee',
    'Daemon Prince with Wings': 'melee',
    'Master of Executions': 'melee',
    'Sorcerer': 'gunline',
    'Sorcerer in Terminator Armour': 'hybrid',
    'Cultist Mob': 'screen',
    'Chaos Terminators': 'hybrid',
    'Chosen': 'hybrid',
    'Possessed': 'melee',
    'Raptors': 'melee',
    'Warp Talons': 'melee',
    'Chaos Bikers': 'hybrid',
    'Chaos Spawn': 'melee',
    'Helbrute': 'hybrid',
    'Forgefiend': 'gunline',
    'Maulerfiend': 'melee',
    'Defiler': 'hybrid',
    'Heldrake': 'aircraft',
    'Chaos Predator Annihilator': 'gunline',
    'Chaos Predator Destructor': 'gunline',
    'Chaos Vindicator': 'gunline',
    'Chaos Rhino': 'transport',
    'Chaos Land Raider': 'transport'
  };

  // Pre-seed global WH.weapons & WH.data tables at load time
  var D = WH.ensureDataTables ? WH.ensureDataTables() : (WH.data = WH.data || {});
  WH.parseWeaponsBlock(WEAPONS, WH.weapons);
  Object.assign(D.INVL, INVL);
  Object.assign(D.CAP, CAP);
  Object.assign(D.FDECK, FDECK);
  Object.assign(D.V_DIM, V_DIM);
  Object.assign(D.MAXM, MAXM);
  Object.assign(D.SZ, SZ);
  Object.assign(D.ALT, ALT);
  DEEP_STRIKE.forEach(function (nm) { D.DEEP_STRIKE_11E.add(nm); });
  ROLES.screen.forEach(function (nm) { D.ROLE_SCREEN_11E.add(nm); });
  ROLES.gunline.forEach(function (nm) { D.ROLE_GUNLINE_11E.add(nm); });

  function radiusOf(kw, nm) {
    var n = String(nm || '');
    if (n === 'Defiler' || /Defiler$/.test(n)) return 2.8;
    if (n === 'Forgefiend' || n === 'Maulerfiend' || /Forgefiend$|Maulerfiend$|Heldrake$/.test(n)) return 1.85;
    if (n.indexOf('Daemon Prince') >= 0 || n === 'Helbrute') return 1.18;
    if (/Mounted/.test(kw || '')) return 1.25;
    if (/Terminator|Possessed|Beast/.test(kw || '')) return 0.79;
    if (/Cultist/.test(n)) return 0.55;
    return 0.63;
  }

  var UNIT_MAP = {};
  WH.P(UNITS).forEach(function (u) { UNIT_MAP[u.name] = u; });

  function cloneWeaponList(list) {
    return (list || []).map(function (w) { return Object.assign({}, w); });
  }

  function applyTo(spec, opts) {
    var out = Object.assign({}, spec || {});
    var o = opts || {};
    var aliases = o.aliases || {}; // { 'Local Name': 'Canonical Shared Name' }
    var overrides = o.overrides || {}; // { 'Unit Name': { cost, n, kw, stats } }
    var addKw = o.addKeywords ? String(o.addKeywords).split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [];
    var requested = Array.isArray(o.units)
      ? o.units.slice()
      : Object.keys(UNIT_MAP).concat(Object.keys(aliases));

    var baseParsed = WH.P(out.units || []);
    var existingNames = new Set(baseParsed.map(function (u) { return u.name; }));
    var addedUnits = [];

    out.weapons = Object.assign({}, out.weapons || {});
    out.INVL = Object.assign({}, out.INVL || out.invulns || {});
    out.AB = Object.assign({}, out.AB || out.abilities || {});
    out.ALT = Object.assign({}, out.ALT || out.wargear || {});
    out.MAXM = Object.assign({}, out.MAXM || out.maxMult || {});
    out.SZ = Object.assign({}, out.SZ || out.squadSizes || {});
    out.CAP = Object.assign({}, out.CAP || out.transportCap || {});
    out.FDECK = Object.assign({}, out.FDECK || out.firingDeck || {});
    out.V_DIM = Object.assign({}, out.V_DIM || out.vehicleDims || {});
    out.fnp = Object.assign({}, out.fnp || {});
    out.aiRole = Object.assign({}, out.aiRole || {});
    out.deepStrike = Array.isArray(out.deepStrike) ? out.deepStrike.slice() : [];
    out.roles = Object.assign({ screen: [], artillery: [], gunline: [] }, out.roles || {});

    requested.forEach(function (targetName) {
      var canonName = aliases[targetName] || targetName;
      var tpl = UNIT_MAP[canonName];
      if (!tpl) return;

      var ov = overrides[targetName] || overrides[canonName] || {};
      var kwList = (ov.kw != null ? ov.kw : tpl.kw).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      addKw.forEach(function (k) { if (kwList.indexOf(k) < 0) kwList.push(k); });

      if (!existingNames.has(targetName)) {
        existingNames.add(targetName);
        addedUnits.push({
          name: targetName,
          cost: ov.cost != null ? ov.cost : tpl.cost,
          n: ov.n != null ? ov.n : tpl.n,
          kw: kwList.join(', '),
          stats: ov.stats != null ? ov.stats : tpl.stats
        });
      }

      if (!out.weapons[targetName] && WEAPONS[canonName]) {
        out.weapons[targetName] = cloneWeaponList(WEAPONS[canonName]);
        WH.parseWeaponsBlock((function () { var b = {}; b[targetName] = out.weapons[targetName]; return b; })(), WH.weapons);
      }
      if (out.INVL[targetName] == null && INVL[canonName] != null) out.INVL[targetName] = INVL[canonName];
      if (!out.AB[targetName] && AB[canonName]) out.AB[targetName] = AB[canonName].slice();
      if (!out.ALT[targetName] && ALT[canonName]) out.ALT[targetName] = JSON.parse(JSON.stringify(ALT[canonName]));
      if (out.MAXM[targetName] == null && MAXM[canonName] != null) out.MAXM[targetName] = MAXM[canonName];
      if (!out.SZ[targetName] && SZ[canonName]) out.SZ[targetName] = SZ[canonName].map(function (r) { return r.slice(); });
      if (out.CAP[targetName] == null && CAP[canonName] != null) out.CAP[targetName] = CAP[canonName];
      if (out.FDECK[targetName] == null && FDECK[canonName] != null) out.FDECK[targetName] = FDECK[canonName];
      if (!out.V_DIM[targetName] && V_DIM[canonName]) out.V_DIM[targetName] = Object.assign({}, V_DIM[canonName]);
      if (out.fnp[targetName] == null && FNP[canonName] != null) out.fnp[targetName] = FNP[canonName];
      if (!out.aiRole[targetName] && AI_ROLE[canonName]) out.aiRole[targetName] = AI_ROLE[canonName];
      if (DEEP_STRIKE.indexOf(canonName) >= 0 && out.deepStrike.indexOf(targetName) < 0) {
        out.deepStrike.push(targetName);
      }
      if (ROLES.screen.indexOf(canonName) >= 0 && out.roles.screen.indexOf(targetName) < 0) {
        out.roles.screen.push(targetName);
      }
      if (ROLES.gunline.indexOf(canonName) >= 0 && out.roles.gunline.indexOf(targetName) < 0) {
        out.roles.gunline.push(targetName);
      }
    });

    out.units = baseParsed.concat(addedUnits);
    return out;
  }

  var pack = {
    UNITS: UNITS,
    UNIT_MAP: UNIT_MAP,
    WEAPONS: WEAPONS,
    INVL: INVL,
    AB: AB,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    DEEP_STRIKE: DEEP_STRIKE,
    FNP: FNP,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE,
    radiusOf: radiusOf,
    applyTo: applyTo
  };

  WH.chaosCombined = pack;
  WH.sharedPacks = WH.sharedPacks || {};
  WH.sharedPacks.chaoscombined = pack;
})(typeof globalThis !== 'undefined' ? globalThis : window);
