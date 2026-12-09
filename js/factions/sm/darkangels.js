// js/factions/sm/darkangels.js
// Warhammer 40,000 (11th Edition) — Dark Angels (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Deathwing/Ravenwing auto-keywords, Wrath of the Rock, Inner Circle Task Force, Darkflight Pursuit & 16 DA Datasheets.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/darkangels.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/darkangels.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    // Primarch & Epic Heroes
    "Lion El'Jonson|415|1|Monster, Character, Epic Hero, Imperium, Primarch, Adeptus Astartes, Dark Angels|M8 T9 Sv2+ W10 Ld5+ OC4",
    'Azrael|150|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Chapter Master, Deathwing, Adeptus Astartes, Dark Angels|M6 T5 Sv2+ W6 Ld6+ OC1',
    'Sammael|120|1|Mounted, Character, Epic Hero, Fly, Grenades, Imperium, Captain, Ravenwing, Adeptus Astartes, Dark Angels|M12 T6 Sv3+ W7 Ld6+ OC2',
    'Ezekiel|110|1|Infantry, Character, Epic Hero, Psyker, Librarius, Grenades, Imperium, Deathwing, Adeptus Astartes, Dark Angels|M6 T5 Sv2+ W4 Ld6+ OC1',
    'Belial|100|1|Infantry, Character, Epic Hero, Imperium, Terminator, Captain, Deathwing, Adeptus Astartes, Dark Angels|M5 T6 Sv2+ W6 Ld6+ OC1',
    'Asmodai|80|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Chaplain, Deathwing, Adeptus Astartes, Dark Angels|M6 T5 Sv3+ W4 Ld5+ OC1',
    'Lazarus|80|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Deathwing, Adeptus Astartes, Dark Angels|M6 T5 Sv3+ W5 Ld6+ OC1',

    // Deathwing & Inner Circle Elites
    'Deathwing Knights|255|5|Infantry, Imperium, Terminator, Deathwing, Adeptus Astartes, Dark Angels|M5 T6 Sv2+ W4 Ld6+ OC1',
    'Deathwing Terminator Squad|190|5|Infantry, Imperium, Terminator, Deathwing, Adeptus Astartes, Dark Angels|M5 T6 Sv2+ W3 Ld6+ OC1',
    'Inner Circle Companions|90|3|Infantry, Grenades, Imperium, Tacticus, Deathwing, Adeptus Astartes, Dark Angels|M6 T5 Sv3+ W3 Ld6+ OC2',

    // Ravenwing Fast Attack & Flyers
    'Ravenwing Command Squad|115|3|Mounted, Character, Grenades, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M12 T6 Sv3+ W4 Ld6+ OC2',
    'Ravenwing Black Knights|85|3|Mounted, Grenades, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M12 T6 Sv3+ W3 Ld6+ OC2',
    'Land Speeder Vengeance|150|1|Vehicle, Fly, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M14 T8 Sv3+ W10 Ld6+ OC3',
    'Ravenwing Darkshroud|115|1|Vehicle, Fly, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M14 T8 Sv3+ W10 Ld6+ OC3',
    'Nephilim Jetfighter|200|1|Vehicle, Aircraft, Fly, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M20 T8 Sv3+ W11 Ld6+ OC0',
    'Ravenwing Dark Talon|210|1|Vehicle, Aircraft, Fly, Imperium, Ravenwing, Adeptus Astartes, Dark Angels|M20 T8 Sv3+ W11 Ld6+ OC0'
  ];

  var WEAPONS = {
    "Lion El'Jonson": [
      { n: 'Arma Luminis (Plasma)', t: 'r', R: 12, A: '2', k: 2, S: 8, AP: -3, D: '2', kw: 'PIS' },
      { n: 'Fealty (Strike)', t: 'm', R: 0, A: '8', k: 2, S: 12, AP: -4, D: '4', kw: 'LH' },
      { n: 'Fealty (Sweep)', t: 'm', R: 0, A: '16', k: 2, S: 6, AP: -3, D: '2', kw: 'SH1' }
    ],
    'Azrael': [
      { n: "Lion's Wrath", t: 'r', R: 24, A: '2', k: 2, S: 8, AP: -3, D: '2', kw: 'Anti-Infantry 4+, DW, RF 1' },
      { n: 'Sword of Secrets', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -4, D: '2', kw: 'DW' }
    ],
    'Sammael': [
      { n: 'Master-crafted plasma cannon', t: 'r', R: 36, A: 'D3', k: 2, S: 8, AP: -3, D: '2', kw: 'BL' },
      { n: 'Twin storm bolter', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '1', kw: 'RF 2, TL' },
      { n: 'The Raven Sword', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -3, D: '2', kw: 'SH2' }
    ],
    'Ezekiel': [
      { n: 'Mind Worm', t: 'r', R: 18, A: '1', k: 2, S: 6, AP: -2, D: 'D3', kw: 'Anti-Character 2+, DW, PREC, Psychic' },
      { n: 'The Deliverer', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '2', kw: 'PIS PREC' },
      { n: "Traitor's Bane", t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -2, D: 'D3', kw: 'Anti-Chaos 2+, Psychic' }
    ],
    'Belial': [
      { n: 'Master-crafted storm bolter', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'PREC RF 2' },
      { n: 'The Sword of Silence', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: 'PREC' }
    ],
    'Asmodai': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Crozius arcanum & Power weapon (Strike)', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '2', kw: '' },
      { n: 'Crozius arcanum & Power weapon (Sweep)', t: 'm', R: 0, A: '8', k: 2, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Lazarus': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: "Enmity's Edge", t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -3, D: '2', kw: 'Anti-Psyker 2+' }
    ],
    'Deathwing Knights': [
      { n: 'Mace of absolution', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -2, D: '2', kw: 'Anti-Monster 4+, Anti-Vehicle 4+' }
    ],
    'Deathwing Terminator Squad': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Power fist', t: 'm', R: 0, A: '3', k: 3, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Inner Circle Companions': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Calibanite greatsword (Strike)', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: 'LH' },
      { n: 'Calibanite greatsword (Sweep)', t: 'm', R: 0, A: '5', k: 3, S: 6, AP: -2, D: '1', kw: 'SH2' }
    ],
    'Ravenwing Command Squad': [
      { n: 'Plasma talon (Supercharge)', t: 'r', R: 18, A: '2', k: 3, S: 8, AP: -3, D: '2', kw: 'HZ RF 1' },
      { n: 'Black Knight combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '1', kw: 'DW' }
    ],
    'Ravenwing Black Knights': [
      { n: 'Plasma talon (Supercharge)', t: 'r', R: 18, A: '2', k: 3, S: 8, AP: -3, D: '2', kw: 'HZ RF 1' },
      { n: 'Black Knight combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -2, D: '1', kw: 'DW' }
    ],
    'Land Speeder Vengeance': [
      { n: 'Plasma storm battery (Supercharge)', t: 'r', R: 36, A: 'D6+1', k: 3, S: 9, AP: -3, D: '3', kw: 'BL HZ TL' },
      { n: 'Assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: 0, D: '1', kw: 'DW' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Ravenwing Darkshroud': [
      { n: 'Assault cannon', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: 0, D: '1', kw: 'DW' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Nephilim Jetfighter': [
      { n: 'Avenger mega bolter', t: 'r', R: 36, A: '10', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Blacksword missiles', t: 'r', R: 36, A: '2', k: 3, S: 8, AP: -2, D: 'D6', kw: 'Anti-Fly 2+' },
      { n: 'Twin heavy bolter', t: 'r', R: 36, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'SH1 TL' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Ravenwing Dark Talon': [
      { n: 'Rift cannon', t: 'r', R: 18, A: 'D3', k: 3, S: 16, AP: -4, D: '3', kw: 'BL DW' },
      { n: 'Hurricane bolter (x2)', t: 'r', R: 24, A: '12', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 12, TL' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Deathwing Terminator Squad': 2,
    'Inner Circle Companions': 2,
    'Ravenwing Black Knights': 2
  };

  var SZ = {
    'Deathwing Terminator Squad': [[5, 190], [10, 380]],
    'Inner Circle Companions': [[3, 90], [6, 180]],
    'Ravenwing Black Knights': [[3, 85], [6, 170]]
  };

  var ALT = {
    'Deathwing Knights': {
      sq: [
        { n: 'Power Weapons (5A AP-2 D2)', rep: ['Mace of absolution'], w: ['Power weapon|m||5|2|6|-2|2|'] }
      ]
    },
    'Deathwing Terminator Squad': {
      md: [
        {
          g: 'Heavy weapon (1 per 5 models)',
          cap: 2,
          o: [
            { n: 'Plasma cannon (Supercharge)', slot: 'r', w: ['Plasma cannon (Supercharge)|r|36|D3|3|8|-3|2|BL HZ'] },
            { n: 'Cyclone missile launcher (Krak)', slot: 'r', w: ['Cyclone missile launcher (Krak)|r|36|2|3|9|-2|D6|'] },
            { n: 'Assault cannon', slot: 'r', w: ['Assault cannon|r|24|6|3|6|0|1|DW'] }
          ]
        }
      ]
    },
    'Nephilim Jetfighter': {
      sq: [
        { n: 'Nephilim Lascannons (Anti-Tank)', rep: ['Avenger mega bolter'], w: ['Nephilim lascannons|r|48|2|3|12|-3|D6+1|'] }
      ]
    }
  };

  var INVL = {
    "Lion El'Jonson": 3,
    'Azrael': 4,
    'Sammael': 4,
    'Ezekiel': 4,
    'Belial': 4,
    'Asmodai': 4,
    'Lazarus': 4,
    'Deathwing Knights': 4,
    'Deathwing Terminator Squad': 4,
    'Ravenwing Command Squad': 5,
    'Ravenwing Black Knights': 5,
    'Land Speeder Vengeance': 5,
    'Ravenwing Darkshroud': 5,
    'Nephilim Jetfighter': 5,
    'Ravenwing Dark Talon': 5
  };

  var DEEP_STRIKE = [
    "Lion El'Jonson",
    'Belial',
    'Deathwing Knights',
    'Deathwing Terminator Squad'
  ];

  var AB = {
    "Lion El'Jonson": [
      'Deep Strike, Fights First, Lone Operative (within 3" of friendly Infantry) & The Emperor\'s Shield (3+ Invuln & -1 to Wound when S > T).',
      'Primarch of the First Legion (11e, Command Phase — select 2): Martial Exemplar (6" Aura: re-roll melee Hit & Wound 1s), No Hiding From the Watchers (6" Aura: 5+ FNP vs Psychic/MW), or Mist-wreathed Shadow Realms (pickup to Reserves).',
      'Master Strategist: Select 1 friendly Dark Angels unit in Command Phase to gain a stacking Combat Doctrine.'
    ],
    'Azrael': [
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'Supreme Grand Master: Led unit weapons gain [Sustained Hits 1].',
      'The Lion Helm: Led unit gains a 4+ Invulnerable Save, plus once/battle Watcher in the Dark (4+ FNP vs Mortal Wounds).',
      'Masterful Tactician (11e): Select 1 friendly Dark Angels unit within 9" to adopt a Combat Doctrine for the round.'
    ],
    'Sammael': [
      'Grand Master of the Ravenwing: Led Mounted unit may Advance, Shoot and Charge in the same turn.',
      'Cut Off Their Escape: Non-Monster/Vehicle enemies Falling Back from Sammael must take a Desperate Escape test.'
    ],
    'Ezekiel': [
      'Chief Librarian (Psyker Level 3, 4+ Invuln, 4+ FNP vs Psychic/MW).',
      'Book of Salvation: Models in led unit add +1 to the Attacks characteristic of melee weapons.'
    ],
    'Belial': [
      'Deep Strike, Transhuman Strategist (+1 CP) & Grand Master of the Deathwing (led unit Critical Hits gain [Precision]).',
      'Strikes of Retribution: Each melee attack allocated to Belial reflects 1 Mortal Wound on a 4+.'
    ],
    'Asmodai': [
      'Exemplar of Hate: Models in led unit re-roll melee Hit rolls.',
      'Feared Interrogator: Start of Fight phase, enemy units within 6" take a Battle-shock test at -1.'
    ],
    'Lazarus': [
      'Spiritshield Helm: Models in led unit gain Feel No Pain 3+ vs Psychic Attacks and Mortal Wounds, and fight on death on 4+.'
    ],
    'Deathwing Knights': [
      'Deep Strike, Inner Circle (-1 incoming Damage, min 1) & Watcher in the Dark (once/battle 4+ FNP vs Mortal Wounds).'
    ],
    'Deathwing Terminator Squad': [
      'Deep Strike, Deathwing (ignore negative modifiers to BS, WS & Hit rolls) & Watcher in the Dark (once/battle 4+ FNP vs Mortal Wounds).'
    ],
    'Inner Circle Companions': [
      'Braziers of Judgement (while led by a Character: -1 to incoming Hit rolls) & Enmity for the Unworthy (+1 to Hit vs CHARACTER units).'
    ],
    'Ravenwing Command Squad': [
      'Narthecium (Command phase: return 1 destroyed Mounted bodyguard model), Astartes Banner (+1 OC) & +1 to Advance and Charge rolls.'
    ],
    'Ravenwing Black Knights': [
      'Knights of Caliban: Melee weapons gain [Anti-Monster 4+] and [Anti-Vehicle 4+] on a turn in which this unit charged.'
    ],
    'Land Speeder Vengeance': [
      'Storm of Vengeance: High-volume twin-linked plasma fire support (Ravenwing Fly).'
    ],
    'Ravenwing Darkshroud': [
      'Icon of Old Caliban (6" Aura): Friendly Dark Angels units within 6" gain Stealth (-1 to incoming ranged Hit rolls) and Benefit of Cover.'
    ],
    'Nephilim Jetfighter': [
      'Lightning-fast Manoeuvres (-1 to Hit vs ranged) & Aerial Hunter (+1 to Hit vs FLY).'
    ],
    'Ravenwing Dark Talon': [
      'Stasis Bomb (fly-over Mortal Wounds) & Rift Cannon ([Blast, Devastating Wounds]).'
    ]
  };

  var EPIC = {
    "Lion El'Jonson": [],
    'Azrael': [
      'Inner Circle Companions', 'Hellblaster Squad', 'Sternguard Veteran Squad',
      'Bladeguard Veteran Squad', 'Intercessor Squad', 'Assault Intercessor Squad', 'Company Heroes'
    ],
    'Sammael': ['Outrider Squad', 'Ravenwing Black Knights'],
    'Ezekiel': [
      'Inner Circle Companions', 'Bladeguard Veteran Squad', 'Sternguard Veteran Squad',
      'Intercessor Squad', 'Assault Intercessor Squad', 'Tactical Squad'
    ],
    'Belial': ['Deathwing Knights', 'Deathwing Terminator Squad', 'Terminator Assault Squad', 'Terminator Squad'],
    'Asmodai': [
      'Inner Circle Companions', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad',
      'Intercessor Squad', 'Sternguard Veteran Squad', 'Tactical Squad'
    ],
    'Lazarus': [
      'Inner Circle Companions', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad',
      'Intercessor Squad', 'Sternguard Veteran Squad', 'Infernus Squad'
    ],
    'Ravenwing Command Squad': ['Ravenwing Black Knights', 'Outrider Squad'],
    'Captain in Terminator Armour': ['Deathwing Knights', 'Deathwing Terminator Squad'],
    'Chaplain in Terminator Armour': ['Deathwing Knights', 'Deathwing Terminator Squad'],
    'Librarian in Terminator Armour': ['Deathwing Knights', 'Deathwing Terminator Squad'],
    'Ancient in Terminator Armour': ['Deathwing Knights', 'Deathwing Terminator Squad'],
    'Captain': ['Inner Circle Companions'],
    'Lieutenant': ['Inner Circle Companions'],
    'Librarian': ['Inner Circle Companions'],
    'Chaplain': ['Inner Circle Companions'],
    'Judiciar': ['Inner Circle Companions']
  };

  var AI_ROLE = {
    "Lion El'Jonson": 'melee',
    'Azrael': 'hybrid',
    'Sammael': 'melee',
    'Ezekiel': 'hybrid',
    'Belial': 'melee',
    'Asmodai': 'melee',
    'Lazarus': 'melee',
    'Deathwing Knights': 'melee',
    'Deathwing Terminator Squad': 'hybrid',
    'Inner Circle Companions': 'melee',
    'Ravenwing Command Squad': 'melee',
    'Ravenwing Black Knights': 'melee',
    'Land Speeder Vengeance': 'gunline',
    'Ravenwing Darkshroud': 'screen',
    'Nephilim Jetfighter': 'aircraft',
    'Ravenwing Dark Talon': 'aircraft'
  };

  var FALLBACK_PROFILES = {
    'wrath-of-the-rock': {
      label: "Wrath of the Rock (Lion El'Jonson, Azrael, Deathwing Knights & Companions)",
      preferredDetachments: ['Wrath of the Rock', 'Inner Circle Task Force'],
      roleWeights: { melee: 1.6, hybrid: 1.45, gunline: 1.35, screen: 1.2, transport: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.55
    },
    'inner-circle-deathwing': {
      label: 'Inner Circle Deathwing Anvil (Belial, Double Deathwing Knights & Terminators)',
      preferredDetachments: ['Wrath of the Rock', 'Inner Circle Task Force'],
      roleWeights: { melee: 1.6, hybrid: 1.45, gunline: 1.35, transport: 1.2, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.6
    },
    'darkflight-ravenwing': {
      label: 'Darkflight Ravenwing Pursuit (Sammael, Black Knights, Outriders & Vengeance)',
      preferredDetachments: ['Darkflight Pursuit', 'Stormlance Task Force', 'Assault Brethren'],
      roleWeights: { melee: 1.55, gunline: 1.45, hybrid: 1.4, screen: 1.3, transport: 1.0, artillery: 0.85, aircraft: 0.9 },
      advanceBias: 1.5,
      stageInCover: 1.2,
      objectiveBias: 1.45
    },
    'azrael-hellblaster-castle': {
      label: 'Unforgiven Plasma Castle (Azrael Hellblasters, Darkshroud & Companions)',
      preferredDetachments: ['Wrath of the Rock', 'Devastator Brethren'],
      roleWeights: { gunline: 1.6, hybrid: 1.45, melee: 1.4, screen: 1.25, transport: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.5
    },
    'lion-blade-vanguard': {
      label: "First Legion Primarch Spearhead (Lion El'Jonson, Asmodai, Companions & Land Raider)",
      preferredDetachments: ['Inner Circle Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.65, hybrid: 1.4, transport: 1.25, gunline: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.3,
      objectiveBias: 1.5
    }
  };

  function daKeywordMutator(unitName, kwList) {
    var out = [];
    var kwStr = kwList.join(', ');
    if (/\bTerminator\b/i.test(kwStr) ||
        /^(Bladeguard Veteran Squad|Sternguard Veteran Squad|Vanguard Veteran Squad with Jump Packs|Land Raider|Repulsor|Redemptor Dreadnought|Brutalis Dreadnought|Ballistus Dreadnought|Dreadnought)/.test(unitName)) {
      out.push('Deathwing');
    }
    if (/\bMounted\b/i.test(kwStr) || (/\bVehicle\b/i.test(kwStr) && /\bFly\b/i.test(kwStr))) {
      out.push('Ravenwing');
    }
    return out;
  }

  function hasLionAura(u, auraKey, ctx) {
    if (!u || !ctx || !Array.isArray(ctx.units)) return false;
    var side = ctx.arm && ctx.arm[u.p];
    var lion = ctx.units.find(function (z) {
      return z && z.p === u.p && z.status === 'placed' && z.name === "Lion El'Jonson";
    });
    if (!lion) return false;
    var active = lion.lionAuras || (side && side.lionAuras) || { martial: true, watchers: true };
    if (!active[auraKey]) return false;
    return lion.id === u.id || U.unitDist(u, lion, ctx) <= 6 + 1e-9;
  }

  function isTargetOnVowedObj(t, attSide, ctx) {
    if (!t || !attSide || attSide.vowedObjIdx == null || !ctx) return false;
    var objs = ctx.OBJ || (ctx.terrain && ctx.terrain.obj) || [];
    var o = objs[attSide.vowedObjIdx];
    if (!o) return false;
    var M = WH.mapsAPI || {};
    return U.placedModels(t).some(function (m) {
      return typeof ctx.objIn === 'function' ? ctx.objIn(m, o) : !!(M.objIn && M.objIn(m, o, ctx.terrain));
    });
  }

  function onDarkAngelsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';

    if (attSide && attSide.f === 'darkangels') {
      // 1. Inner Circle Task Force (1 DP) — Vowed Target: DEATHWING INFANTRY gain +1 to Wound vs enemies on Vowed Objective
      if (U.hasDet(attSide, 'Inner Circle Task Force') && /\bDeathwing\b/i.test(u.kw || '') && /\bInfantry\b/i.test(u.kw || '') &&
          isTargetOnVowedObj(t, attSide, ctx)) {
        S.wm += 1;
        S.cw.push(['ok', 'Vowed Target (Inner Circle Task Force): +1 to Wound against enemy on Vowed Objective!']);
      }

      // 2. Darkflight Pursuit (1 DP) — Black-winged Vigilance: RAVENWING FLY ranged attacks ignore Cover
      if (isShoot && U.hasDet(attSide, 'Darkflight Pursuit') && /\bRavenwing\b/i.test(u.kw || '') && /\bFly\b/i.test(u.kw || '')) {
        U.stripCover(S, 'Black-winged Vigilance (Darkflight Pursuit): RAVENWING FLY ranged attacks ignore Cover.');
      }

      // 3. Lion El'Jonson — Martial Exemplar (6" Aura): re-roll melee Hit 1s & Wound 1s
      if (isMelee && hasLionAura(u, 'martial', ctx)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', "Martial Exemplar (Lion El'Jonson Aura): re-roll melee Hit & Wound rolls of 1."]);
      }

      // 4. Azrael — Supreme Grand Master: led unit gains [Sustained Hits 1]
      if (U.hasUnitOrLeader(u, 'Azrael')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Supreme Grand Master (Azrael): weapons gain [Sustained Hits 1].']);
      }

      // 5. Ezekiel — Book of Salvation: +1 melee Attack for led unit
      if (isMelee && U.hasUnitOrLeader(u, 'Ezekiel')) {
        S.models = U.addBonusAttacks(S.models, 1);
        S.ch.push(['ok', 'Book of Salvation (Ezekiel): +1 melee Attack!']);
      }

      // 6. Asmodai — Exemplar of Hate: full melee Hit re-rolls
      if (isMelee && U.hasUnitOrLeader(u, 'Asmodai')) {
        S.rha = true;
        S.ch.push(['ok', 'Exemplar of Hate (Asmodai): re-roll all melee Hit rolls!']);
      }

      // 7. Belial — Grand Master of the Deathwing: Critical Hits gain [Precision]
      if (U.hasUnitOrLeader(u, 'Belial')) {
        S.ch.push(['ok', 'Grand Master of the Deathwing (Belial): Critical Hits gain [Precision].']);
      }

      // 8. Deathwing Terminator Squad — Deathwing: ignore negative Hit/BS/WS modifiers
      if (u.name === 'Deathwing Terminator Squad') {
        if ((S.hm || 0) < 0) S.hm = 0;
        S.bg = false;
        S.bk = false;
        S.ch.push(['ok', 'Deathwing (Terminator Squad): ignores negative modifiers to BS, WS, and Hit rolls.']);
      }

      // 9. Inner Circle Companions — Enmity for the Unworthy (+1 Hit vs CHARACTER units)
      if (isMelee && u.name === 'Inner Circle Companions' && (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr)) {
        S.hm += 1;
        S.ch.push(['ok', 'Enmity for the Unworthy (Inner Circle Companions): +1 to Hit vs CHARACTER unit!']);
      }

      // 10. Ravenwing Black Knights — Knights of Caliban ([Anti-Monster 4+, Anti-Vehicle 4+] on the charge)
      if (isMelee && u.name === 'Ravenwing Black Knights' && u.chg && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
        S.anti = S.anti ? Math.min(S.anti, 4) : 4;
        S.cw.push(['ok', 'Knights of Caliban (Black Knights): [Anti-Monster 4+ / Anti-Vehicle 4+] on the charge!']);
      }

      // 11. Nephilim Jetfighter — Aerial Hunter (+1 Hit vs FLY)
      if (isShoot && u.name === 'Nephilim Jetfighter' && /\bFly\b/i.test(t.kw || '')) {
        S.hm += 1;
        S.ch.push(['ok', 'Aerial Hunter (Nephilim Jetfighter): +1 to Hit against FLY targets.']);
      }
    }

    if (defSide && defSide.f === 'darkangels') {
      // 1. Wrath of the Rock (2 DP) — Dutiful Tenacity: -1 to Wound when S > T vs Infantry or Mounted
      if (U.hasDet(defSide, 'Wrath of the Rock') && /\b(Infantry|Mounted)\b/i.test(t.kw || '') && S.S > S.T) {
        S.wm -= 1;
        S.cw.push(['bad', 'Dutiful Tenacity (Wrath of the Rock): -1 to Wound rolls when S > T!']);
      }

      // 2. Lion El'Jonson — The Emperor's Shield: -1 to Wound when S > T
      if (t.name === "Lion El'Jonson" && S.S > S.T) {
        S.wm -= 1;
        S.cw.push(['bad', "The Emperor's Shield (Lion El'Jonson): -1 to Wound rolls when S > T!"]);
      }

      // 3. Azrael — The Lion Helm: 4+ Invulnerable Save for led unit
      if (U.hasUnitOrLeader(t, 'Azrael') && !S.lo) {
        S.inv = Math.min(S.inv || 9, 4);
        S.cs.push(['ok', 'The Lion Helm (Azrael): 4+ Invulnerable Save.']);
      }

      // 4. Deathwing Knights — Inner Circle: -1 incoming Damage (min 1)
      if (t.name === 'Deathwing Knights') {
        S.dmgMod = (S.dmgMod || 0) - 1;
        S.cs.push(['ok', 'Inner Circle (Deathwing Knights): -1 incoming Damage (min 1).']);
      }

      // 5. Inner Circle Companions — Braziers of Judgement (while led: -1 to incoming Hit rolls)
      if (t.name === 'Inner Circle Companions' && t.ldr) {
        S.hm -= 1;
        S.ch.push(['bad', 'Braziers of Judgement (Inner Circle Companions): -1 to incoming Hit rolls.']);
      }

      // 6. Ravenwing Darkshroud — Icon of Old Caliban (6" Aura: Stealth & Benefit of Cover)
      if (isShoot && U.hasFriendlyWithin(t, 6, 'Ravenwing Darkshroud', ctx, true)) {
        S.hm -= 1;
        S.cv = 1;
        S.ch.push(['bad', 'Icon of Old Caliban (Darkshroud Aura): Stealth (-1 to Hit) & Benefit of Cover.']);
      }

      // 7. Nephilim Jetfighter — Lightning-fast Manoeuvres (-1 to ranged Hit)
      if (isShoot && t.name === 'Nephilim Jetfighter') {
        S.hm -= 1;
        S.ch.push(['bad', 'Lightning-fast Manoeuvres (Nephilim Jetfighter): -1 to ranged Hit rolls.']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'darkangels',
    name: 'Dark Angels',
    dets: ['Wrath of the Rock', 'Inner Circle Task Force', 'Darkflight Pursuit'],
    DET: {
      'Wrath of the Rock': 'Dutiful Tenacity',
      'Inner Circle Task Force': 'Vowed Target',
      'Darkflight Pursuit': 'Black-winged Vigilance'
    },
    DPC: {
      'Wrath of the Rock': 2,
      'Inner Circle Task Force': 1,
      'Darkflight Pursuit': 1
    },
    DB: {
      'Wrath of the Rock': '2 DP [Terminator] (Dark Angels): Incoming attacks targeting friendly ADEPTUS ASTARTES INFANTRY or MOUNTED units suffer -1 to the Wound roll whenever Strength exceeds Toughness (S > T). Cannot combine with Terminator Storm Force.',
      'Inner Circle Task Force': '1 DP (Dark Angels): Nominate a Vowed Objective each Command Phase; friendly DEATHWING INFANTRY gain +1 to Wound rolls against enemies within range of the Vowed Objective.',
      'Darkflight Pursuit': '1 DP (Dark Angels): Outrider Squads gain Battleline, and friendly RAVENWING FLY ranged attacks gain [IGNORES COVER].'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    deepStrike: DEEP_STRIKE,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['wrath-of-the-rock'],
    hooks: {
      hasLionAura: hasLionAura,
      hasFightsFirst: function (u) {
        return !!(u && u.name === "Lion El'Jonson");
      },
      canShootAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Sammael');
      },
      canChargeAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Sammael');
      },
      forcesDesperateEscape: function (u, ctx) {
        if (!u || /\b(Monster|Vehicle)\b/i.test(u.kw || '')) return false;
        return U.hasEnemyWithin(u, 2.0, function (z) { return U.hasUnitOrLeader(z, 'Sammael'); }, ctx);
      },
      onAdvanceMod: function (u) {
        return U.hasUnitOrLeader(u, 'Ravenwing Command Squad') ? 1 : 0;
      },
      onChargeMod: function (u) {
        return U.hasUnitOrLeader(u, 'Ravenwing Command Squad') ? 1 : 0;
      },
      onTargetOcMod: function (u, oc) {
        if (!u || oc <= 0) return oc;
        if (u.ldr === 'Ravenwing Command Squad') return oc + 1;
        return oc;
      },
      onTargetRangeCap: function (att, defU, w, ctx) {
        if (defU && defU.name === "Lion El'Jonson" &&
            U.hasFriendlyWithin(defU, 3, function (z) { return /\bInfantry\b/i.test(z.kw || ''); }, ctx)) {
          return 12;
        }
        return null;
      },
      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u || !ctx) return null;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || side.f !== 'darkangels') return null;
        var curT = U.tNo(ctx);
        var isPsy = !!(opts && opts.isPsychic);
        var best = null;
        if ((isMW || isPsy) && U.hasUnitOrLeader(u, 'Lazarus')) {
          best = U.minVal(best, 3);
        }
        if ((isMW || isPsy) && U.hasUnitOrLeader(u, 'Ezekiel')) {
          best = U.minVal(best, 4);
        }
        if (isMW && u.watcherTurn === curT) {
          best = U.minVal(best, 4);
        }
        if ((isMW || isPsy) && hasLionAura(u, 'watchers', ctx)) {
          best = U.minVal(best, 5);
        }
        return best;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Azrael|Sammael|Belial|Lazarus)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'darkangels',
    chapterKeyword: 'Dark Angels',
    addKeywords: 'Imperium, Adeptus Astartes, Dark Angels',
    keywordMutator: daKeywordMutator,
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onDarkAngelsAttackMod
  });

  WH.registerFaction('darkangels', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
