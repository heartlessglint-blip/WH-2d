// js/factions/chaosspacemarines.js
// Warhammer 40,000 (11th Edition) — Chaos Space Marines (Heretic Astartes)
// Pulls 23 shared Heretic Astartes datasheets from WH.chaosCombined and adds unique Codex units.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/chaosspacemarines.js requires js/registry.js to be loaded first.');
  }
  if (!WH.chaosCombined) {
    throw new Error('js/factions/chaosspacemarines.js requires js/factions/chaoscombined.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var CHAOS_LORD_RE = /^(Chaos Lord|Chaos Lord in Terminator Armour|Chaos Lord with Jump Pack)$/;

  // 11th Edition Chaos Space Marines Detachments (2 DP & 1 DP tiers)
  var DETS = [
    'Veterans of the Long War',
    'Renegade Raiders',
    'Pactbound Zealots',
    'Creations of Bile',
    'Soulforged Warpack',
    'Fellhammer Siege-Host',
    'Dread Talons',
    'Deceptors',
    'Chaos Cult'
  ];

  // Unique Chaos Space Marines datasheets (shared Legion units are merged via WH.chaosCombined.applyTo)
  // TODO(11e-verify): Confirm latest 11e MFM points & Faction Pack datasheet updates across Heretic Astartes units
  var UNITS = [
    // Epic Heroes
    'Abaddon the Despoiler|280|1|Infantry, Character, Epic Hero, Terminator, Chaos Undivided, Grenades, Chaos, Heretic Astartes|M5 T5 Sv2+ W9 Ld5+ OC4',
    'Fabius Bile|85|1|Infantry, Character, Epic Hero, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W6 Ld6+ OC1',
    'Haarken Worldclaimer|90|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Chaos, Heretic Astartes|M12 T4 Sv3+ W5 Ld6+ OC1',
    'Huron Blackheart|80|1|Infantry, Character, Epic Hero, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W5 Ld6+ OC1',
    'Vashtorr the Arkifane|175|1|Monster, Character, Epic Hero, Fly, Daemon, Chaos, Heretic Astartes|M12 T10 Sv2+ W14 Ld6+ OC3',
    'Cypher|90|1|Infantry, Character, Epic Hero, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W5 Ld6+ OC1',

    // Characters
    'Chaos Lord|90|1|Infantry, Character, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W5 Ld6+ OC1',
    'Chaos Lord in Terminator Armour|95|1|Infantry, Character, Terminator, Chaos, Heretic Astartes|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Chaos Lord with Jump Pack|90|1|Infantry, Character, Fly, Jump Pack, Grenades, Chaos, Heretic Astartes|M12 T4 Sv3+ W5 Ld6+ OC1',
    'Warpsmith|70|1|Infantry, Character, Grenades, Chaos, Heretic Astartes|M6 T4 Sv2+ W4 Ld6+ OC1',
    'Master of Possession|70|1|Infantry, Character, Psyker, Chaos, Heretic Astartes|M8 T4 Sv3+ W4 Ld6+ OC1',
    'Dark Apostle|75|3|Infantry, Character, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W4 W1 W1 Ld5+ OC1',
    'Dark Commune|80|5|Infantry, Character, Psyker, Grenades, Chaos, Damned, Heretic Astartes|M6 T3 Sv6+ W2 W1 W1 W1 W1 Ld6+ OC1',
    'Traitor Enforcer|65|2|Infantry, Character, Grenades, Chaos, Damned, Heretic Astartes|M6 T3 Sv5+ W3 W4 Ld6+ OC1',

    // Battleline, Cultists & Elite Infantry
    'Legionaries|90|5|Infantry, Battleline, Grenades, Chaos, Heretic Astartes|M6 T4 Sv3+ W2 Ld6+ OC2',
    'Traitor Guardsmen Squad|70|10|Infantry, Grenades, Chaos, Damned, Heretic Astartes|M6 T3 Sv5+ W1 Ld7+ OC2',
    'Accursed Cultists|90|8|Infantry, Chaos, Damned, Heretic Astartes|M6 T4 Sv6+ W1 Ld7+ OC1',
    'Fellgor Beastmen|85|10|Infantry, Grenades, Chaos, Damned, Heretic Astartes|M6 T4 Sv5+ W1 Ld7+ OC1',
    'Nemesis Claw|110|5|Infantry, Grenades, Smoke, Chaos, Heretic Astartes|M6 T4 Sv3+ W2 Ld6+ OC1',
    'Havocs|125|5|Infantry, Chaos, Heretic Astartes|M5 T5 Sv3+ W2 Ld6+ OC1',
    'Obliterators|160|2|Infantry, Daemon, Chaos, Heretic Astartes|M4 T7 Sv2+ W5 Ld6+ OC2',

    // Daemon Engines, Super-Heavies & Fortifications
    'Venomcrawler|120|1|Vehicle, Walker, Daemon, Chaos, Heretic Astartes|M12 T9 Sv3+ W9 Ld6+ OC3',
    'Khorne Lord of Skulls|450|1|Vehicle, Titanic, Towering, Khorne, Daemon, Chaos, Heretic Astartes|M8 T13 Sv3+ W24 Ld6+ OC8',
    'Noctilith Crown|125|1|Fortification, Chaos, Heretic Astartes|M0 T11 Sv3+ W14 Ld6+ OC0'
  ];

  var WEAPONS = {
    'Abaddon the Despoiler': [
      { n: 'Talon of Horus', t: 'r', R: 24, A: '4', k: 2, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: "Drach'nyen", t: 'm', R: 0, A: '8', k: 2, S: 14, AP: -4, D: '3', kw: 'DW' }
    ],
    'Fabius Bile': [
      { n: 'Xyclos Needler', t: 'r', R: 18, A: '3', k: 2, S: 2, AP: -1, D: '2', kw: 'AT2 PIS DW' },
      { n: 'Chirurgeon', t: 'm', R: 0, A: '3', k: 2, S: 4, AP: 0, D: '1', kw: 'Extra Attacks' },
      { n: 'Rod of Torment', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '3', kw: '' }
    ],
    'Haarken Worldclaimer': [
      { n: 'Hellspear', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -2, D: '3', kw: 'Assault, SH1' },
      { n: 'Hellspear & Lightning Claws', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: 'Lance, PREC' }
    ],
    'Huron Blackheart': [
      { n: "Tyrant's Claw", t: 'r', R: 12, A: 'D6', k: null, S: 6, AP: -1, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Exalted power axe', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Vashtorr the Arkifane': [
      { n: "Vashtorr's claw", t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -2, D: '1', kw: 'Anti-Vehicle 4+, DW, Torrent, Ignores Cover' },
      { n: "Vashtorr's hammer (Strike)", t: 'm', R: 0, A: '6', k: 2, S: 14, AP: -3, D: '3', kw: 'Anti-Vehicle 4+, DW' }
    ],
    'Cypher': [
      { n: "Cypher's bolt pistol", t: 'r', R: 12, A: '6', k: 2, S: 4, AP: -1, D: '1', kw: 'Assault, PIS, SH1' },
      { n: "Cypher's plasma pistol", t: 'r', R: 12, A: '3', k: 2, S: 8, AP: -3, D: '2', kw: 'Assault, PIS, SH1' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '5', k: 2, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Chaos Lord': [
      { n: 'Plasma pistol', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'PIS HZ' },
      { n: 'Daemon hammer', t: 'm', R: 0, A: '5', k: 3, S: 8, AP: -2, D: '2', kw: 'DW' }
    ],
    'Chaos Lord in Terminator Armour': [
      { n: 'Combi-bolter', t: 'r', R: 24, A: '2', k: 2, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Exalted weapon', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Chaos Lord with Jump Pack': [
      { n: 'Plasma pistol', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'PIS HZ' },
      { n: 'Twin lightning claws', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '1', kw: 'TL' }
    ],
    'Warpsmith': [
      { n: 'Flamer tendril', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: 0, D: '1', kw: 'PIS, Torrent, Ignores Cover' },
      { n: 'Melta tendril', t: 'r', R: 6, A: '1', k: 2, S: 8, AP: -4, D: 'D3', kw: 'PIS, Melta 1' },
      { n: 'Forge weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: '' },
      { n: 'Mechatendrils', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: 'Extra Attacks' }
    ],
    'Master of Possession': [
      { n: 'Rite of Possession', t: 'r', R: 18, A: '2', k: 3, S: 6, AP: -3, D: '2', kw: 'Anti-Psyker 2+, PREC, Psychic' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Staff of possession', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Anti-Psyker 4+, Psychic' }
    ],
    'Dark Apostle': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Accursed crozius', t: 'm', R: 0, A: '3', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Dark Commune': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Commune blades & stave', t: 'm', R: 0, A: '2', k: 4, S: 4, AP: -1, D: '1', kw: 'Psychic' }
    ],
    'Traitor Enforcer': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Power fist & Ogryn club', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Legionaries': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Traitor Guardsmen Squad': [
      { n: 'Lasgun', t: 'r', R: 24, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'RF' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Accursed Cultists': [
      { n: 'Hideous mutations', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Fellgor Beastmen': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Chainsword & great weapon', t: 'm', R: 0, A: '2', k: 4, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Nemesis Claw': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Accursed & Nostraman blades', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Havocs': [
      { n: 'Havoc lascannon', t: 'r', R: 48, A: '1', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Obliterators': [
      { n: 'Fleshmetal guns (Focused malice)', t: 'r', R: 24, A: 'D3', k: 3, S: 12, AP: -3, D: '4', kw: 'Melta 2' },
      { n: 'Crushing fists', t: 'm', R: 0, A: '4', k: 3, S: 9, AP: -2, D: '2', kw: '' }
    ],
    'Venomcrawler': [
      { n: 'Excruciator cannons (x2)', t: 'r', R: 36, A: '12', k: 3, S: 6, AP: -1, D: '2', kw: '' },
      { n: 'Eviscerating claws & tendrils', t: 'm', R: 0, A: '6', k: 3, S: 7, AP: -1, D: '2', kw: '' }
    ],
    'Khorne Lord of Skulls': [
      { n: 'Gorestorm cannon', t: 'r', R: 24, A: 'D6+3', k: 3, S: 10, AP: -2, D: '3', kw: 'BL' },
      { n: 'Hades gatling cannon', t: 'r', R: 48, A: '12', k: 3, S: 8, AP: -2, D: '2', kw: 'SH1' },
      { n: 'Great cleaver of Khorne (Strike)', t: 'm', R: 0, A: '5', k: 3, S: 16, AP: -4, D: '8', kw: '' }
    ],
    'Noctilith Crown': [
      { n: 'Lashing warp energies', t: 'r', R: 24, A: '8', k: 4, S: 6, AP: -1, D: '2', kw: '' }
    ]
  };

  var INVL = {
    'Abaddon the Despoiler': 4,
    'Haarken Worldclaimer': 4,
    'Huron Blackheart': 4,
    'Vashtorr the Arkifane': 4,
    'Cypher': 4,
    'Chaos Lord': 4,
    'Chaos Lord in Terminator Armour': 4,
    'Chaos Lord with Jump Pack': 4,
    'Master of Possession': 5,
    'Dark Apostle': 4,
    'Dark Commune': 5,
    'Obliterators': 5,
    'Venomcrawler': 5,
    'Khorne Lord of Skulls': 5
  };

  var AB = {
    'Abaddon the Despoiler': [
      'Deep Strike. The Warmaster (6" Aura): choose Paragon of Hatred (re-roll Hit rolls), Mark of Chaos Ascendant (4+ Invulnerable Save for Heretic Astartes Infantry/Mounted), or Lord of the Traitor Legions (re-roll Leadership & Battle-shock tests).',
      'Dark Destiny: each time this model\u2019s unit passes a Dark Pact Leadership test on 7+, gain +1 CP.'
    ],
    'Fabius Bile': [
      'Feel No Pain 5+. Enhanced Warriors: while leading a unit, models in that unit add +1 to Toughness and +1 to melee weapon Strength.'
    ],
    'Haarken Worldclaimer': [
      'Deep Strike. Lord of the Raptors: while leading Raptors, models in that unit add +1 to Hit rolls.'
    ],
    'Huron Blackheart': [
      'Red Corsairs Raid Leader: models in attached unit add +1 to Objective Control.'
    ],
    'Vashtorr the Arkifane': [
      'Deep Strike. Indentured Daemons (6" Aura): friendly Heretic Astartes Daemon Vehicle units within 6" add +2 to the Strength of their weapons.'
    ],
    'Cypher': [
      'Lone Operative (cannot be targeted from more than 12" away). Agent of Discord: enemy units within 12" pay +1 CP on Stratagems.'
    ],
    'Chaos Lord': [
      'Lord of Chaos: once per battle round, reduce the CP cost of a Stratagem targeting this unit by 1 CP (11e Universal Rules Updates v1.1).',
      'Chance for Glory: once per battle in the Fight phase, gain +1 Attack, +1 Strength, +1 AP, and +1 Damage on melee weapons.'
    ],
    'Chaos Lord in Terminator Armour': [
      'Deep Strike. Lord of Chaos: once per battle round, reduce the CP cost of a Stratagem targeting this unit by 1 CP.',
      'Formidable Resilience: Feel No Pain 5+ against incoming attacks.'
    ],
    'Chaos Lord with Jump Pack': [
      'Deep Strike. Lord of Chaos: once per battle round, reduce the CP cost of a Stratagem targeting this unit by 1 CP.',
      'Cruel Hunter: attached unit can re-roll Charge rolls.'
    ],
    'Warpsmith': [
      'Warpsmith: Lone Operative while within 3" of a friendly Heretic Astartes Vehicle.',
      'Master of Mechanisms: heal D3 wounds on a friendly Heretic Astartes Vehicle within 3" and grant it +1 to Hit rolls until your next Command phase.'
    ],
    'Master of Possession': [
      'Daemonkin: while leading a unit, add +1 to Advance and Charge rolls made for that unit.'
    ],
    'Dark Apostle': [
      'Dark Zealotry: while leading a unit, add +1 to melee Wound rolls made by that unit.',
      'Demagogue: once per battle in your Command phase, clear Battle-shock on this or a friendly unit within 12".'
    ],
    'Dark Commune': [
      'Faithful Flock: while leading a unit, models in that unit have a 5+ Invulnerable Save.',
      'Dark Ritual: once per battle, attached unit can Charge after Advancing and adds +1 to Hit and +1 to Wound rolls in melee.'
    ],
    'Traitor Enforcer': [
      'Brutal Example: attached Traitor Guardsmen improve Leadership by 1.'
    ],
    'Legionaries': [
      'Veterans of the Long War: re-roll Wound rolls of 1 in melee (re-roll ALL Wound rolls if the target is within range of an Objective Marker).',
      'Chaos Icon (wargear): re-roll failed Dark Pact Leadership tests.'
    ],
    'Traitor Guardsmen Squad': [
      'Twisted Defence Force: models in this unit have the Benefit of Cover while within range of an Objective Marker.'
    ],
    'Accursed Cultists': [
      'Scouts 6", Feel No Pain 6+. Accursed Horde: regain up to D3 destroyed models in your Command phase.'
    ],
    'Fellgor Beastmen': [
      'Bestial Raiders: subtract 1 from Battle-shock tests taken by enemies engaged with this unit on the charge.'
    ],
    'Nemesis Claw': [
      'Stealth. Voice Eater: add +1 to Hit rolls against enemy units Below Starting Strength (+1 to Wound rolls if Below Half-strength).'
    ],
    'Havocs': [
      'Stabilisation Talons: ignore negative modifiers to Hit rolls and Ballistic Skill when making ranged attacks.'
    ],
    'Obliterators': [
      'Deep Strike. Warp Rift Firepower: once per battle in your Shooting phase, ranged weapons gain [Indirect Fire] until end of phase.'
    ],
    'Venomcrawler': [
      'Soul Eater: fast Daemon Engine walker that overwhelms infantry and light armour.'
    ],
    'Khorne Lord of Skulls': [
      'Towering Daemon Engine of Khorne.'
    ],
    'Noctilith Crown': [
      'Malign Cover (9" Aura): friendly Heretic Astartes units within 9" gain a 4+ Invulnerable Save against ranged attacks.'
    ],
    'Helbrute': [
      'Dark Ascension (6" Aura): friendly Heretic Astartes units within 6" making a Dark Pact gain BOTH [Lethal Hits] and [Sustained Hits 1].'
    ]
  };

  var DB = {
    'Veterans of the Long War': 'Focus of Hatred (2 DP): In your Command phase, select 1 enemy unit to be your Focus of Hatred; friendly Heretic Astartes models (excluding Damned) re-roll Hit rolls against that target.',
    'Renegade Raiders': 'Raiders and Reavers (2 DP): Friendly Heretic Astartes ranged weapons have [Assault], and attacks improve AP by 1 against enemy units within range of an Objective Marker.',
    'Pactbound Zealots': 'Marks of Chaos (2 DP): Friendly Heretic Astartes units making a Dark Pact score Critical Hits on unmodified 5+ matching their Mark (Khorne melee [Lethal Hits], Tzeentch ranged [Lethal Hits], Slaanesh melee [Sustained Hits 1], Nurgle ranged [Sustained Hits 1]) or re-roll Hit rolls of 1 (Chaos Undivided).',
    'Creations of Bile': 'Experimental Augmentations (2 DP): Friendly Heretic Astartes Infantry units (excluding Damned) gain +2" Move and +1 Strength on melee weapons (or selectable Surgical Augmentation).',
    'Soulforged Warpack': 'Debt to the Soul Forge (2 DP): Friendly Daemon Vehicle units making a Dark Pact add +1 to ranged Wound rolls and +2 Attacks to melee weapons.',
    'Fellhammer Siege-Host': 'Iron Fortitude (1 DP): Each time a ranged attack targets a friendly Heretic Astartes unit (excluding Damned) with Strength greater than Toughness, subtract 1 from the Wound roll.',
    'Dread Talons': 'Terror Descends (1 DP): Enemy units within 12" of friendly Heretic Astartes units worsen Leadership by 1; friendly Heretic Astartes attacks add +1 to Hit against Battle-shocked or Below Half-strength targets.',
    'Deceptors': 'Masters of Misdirection (1 DP): Friendly Legionaries, Cultist Mob, and Nemesis Claw units gain Stealth in Battle Round 1 and re-roll Hit rolls of 1 against Character units or units on Objectives.',
    'Chaos Cult': 'Desperate Devotion (1 DP): Traitor Guardsmen and Accursed Cultists gain Battleline; friendly Damned units add +2" Move and +1 Attack to melee weapons when surging in a Dark Pact.'
  };

  var DET = {
    'Veterans of the Long War': 'Focus of Hatred',
    'Renegade Raiders': 'Raiders and Reavers',
    'Pactbound Zealots': 'Marks of Chaos',
    'Creations of Bile': 'Experimental Augmentations',
    'Soulforged Warpack': 'Debt to the Soul Forge',
    'Fellhammer Siege-Host': 'Iron Fortitude',
    'Dread Talons': 'Terror Descends',
    'Deceptors': 'Masters of Misdirection',
    'Chaos Cult': 'Desperate Devotion'
  };

  // TODO(11e-verify): Confirm 11e Detachment Point (DP) costs across all 9 Heretic Astartes detachments
  var DPC = {
    'Veterans of the Long War': 2,
    'Renegade Raiders': 2,
    'Pactbound Zealots': 2,
    'Creations of Bile': 2,
    'Soulforged Warpack': 2,
    'Fellhammer Siege-Host': 1,
    'Dread Talons': 1,
    'Deceptors': 1,
    'Chaos Cult': 1
  };

  function mergeEpic(baseMap) {
    var existing = (WH.data && WH.data.EPIC) || {};
    var out = {};
    Object.keys(baseMap).forEach(function (ldr) {
      var prev = Array.isArray(existing[ldr]) ? existing[ldr] : [];
      var cur = baseMap[ldr] || [];
      var union = prev.slice();
      cur.forEach(function (nm) { if (union.indexOf(nm) < 0) union.push(nm); });
      out[ldr] = union;
    });
    return out;
  }

  var EPIC = mergeEpic({
    'Abaddon the Despoiler': ['Chaos Terminators', 'Chosen', 'Legionaries'],
    'Fabius Bile': ['Chosen', 'Legionaries', 'Cultist Mob', 'Accursed Cultists'],
    'Haarken Worldclaimer': ['Raptors'],
    'Huron Blackheart': ['Chosen', 'Legionaries'],
    'Vashtorr the Arkifane': [],
    'Cypher': [],
    'Daemon Prince': [],
    'Daemon Prince with Wings': [],
    'Chaos Lord': ['Chosen', 'Legionaries', 'Nemesis Claw'],
    'Chaos Lord in Terminator Armour': ['Chaos Terminators'],
    'Chaos Lord with Jump Pack': ['Raptors'],
    'Master of Executions': ['Chosen', 'Legionaries', 'Nemesis Claw'],
    'Sorcerer': ['Chosen', 'Legionaries', 'Nemesis Claw'],
    'Sorcerer in Terminator Armour': ['Chaos Terminators'],
    'Master of Possession': ['Possessed', 'Chosen', 'Legionaries'],
    'Dark Apostle': ['Chosen', 'Legionaries', 'Cultist Mob', 'Accursed Cultists'],
    'Warpsmith': ['Chosen', 'Legionaries', 'Havocs'],
    'Dark Commune': ['Cultist Mob', 'Accursed Cultists'],
    'Traitor Enforcer': ['Traitor Guardsmen Squad']
  });

  var MAXM = {
    'Legionaries': 2,
    'Accursed Cultists': 2,
    'Nemesis Claw': 2
  };

  var SZ = {
    'Legionaries': [[5, 90], [10, 170]],
    'Accursed Cultists': [[8, 90], [16, 195]],
    'Nemesis Claw': [[5, 110], [10, 190]]
  };

  var ALT = {
    'Abaddon the Despoiler': {
      sq: [
        {
          n: 'Talon of Horus (Sweep melee profile)',
          rep: ["Drach'nyen"],
          w: ['Talon of Horus (Sweep)|m||14|2|7|-2|1|SH1']
        }
      ]
    },
    'Vashtorr the Arkifane': {
      sq: [
        {
          n: "Vashtorr's hammer (Sweep melee profile)",
          rep: ["Vashtorr's hammer (Strike)"],
          w: ["Vashtorr's hammer (Sweep)|m||12|2|8|-1|2|Anti-Vehicle 4+"]
        }
      ]
    },
    'Chaos Lord': {
      sq: [
        {
          n: 'Power fist & Plasma pistol',
          rep: ['Daemon hammer'],
          w: ['Power fist|m||5|2|8|-2|2|']
        },
        {
          n: 'Accursed weapon & Plasma pistol',
          rep: ['Daemon hammer'],
          w: ['Accursed weapon|m||6|2|5|-2|1|']
        }
      ]
    },
    'Chaos Lord in Terminator Armour': {
      sq: [
        {
          n: 'Paired accursed weapons (Twin-linked melee)',
          rep: ['Combi-bolter', 'Exalted weapon'],
          w: ['Paired accursed weapons|m||7|2|5|-2|1|TL']
        },
        {
          n: 'Chainfist & Combi-bolter',
          rep: ['Exalted weapon'],
          w: ['Chainfist|m||5|3|8|-2|2|Anti-Vehicle 3+']
        }
      ]
    },
    'Chaos Lord with Jump Pack': {
      sq: [
        {
          n: 'Power fist & Plasma pistol',
          rep: ['Twin lightning claws'],
          w: ['Power fist|m||5|2|8|-2|2|']
        }
      ]
    },
    'Legionaries': {
      sq: [
        {
          n: 'Boltguns & Close combat weapons',
          rep: ['Bolt pistol', 'Astartes chainsword'],
          w: ['Boltgun|r|24|2|3|4|0|1|', 'Close combat weapon|m||3|3|4|0|1|']
        }
      ],
      md: [
        {
          g: 'Heavy melee weapons (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Heavy melee weapon', slot: 'm', w: ['Heavy melee weapon|m||3|3|8|-2|2|'] }
          ]
        },
        {
          g: 'Special or Heavy weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Lascannon', slot: 'r', w: ['Lascannon|r|48|1|4|12|-3|D6+1|HV'] },
            { n: 'Reaper chaincannon', slot: 'r', w: ['Reaper chaincannon|r|24|8|4|5|0|1|HV'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF HZ'] }
          ]
        },
        {
          g: 'Chaos Icon (+0 pts)',
          cap: 1,
          o: [
            { n: 'Chaos Icon', slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Traitor Guardsmen Squad': {
      md: [
        {
          g: 'Special weapons (up to 3 per 10 models)',
          cap: 3,
          o: [
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|4|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|4|9|-4|D6|Melta 2'] },
            { n: 'Flamer', slot: 'r', w: ['Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Nemesis Claw': {
      md: [
        {
          g: 'Specialist Night Lords weapons (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Nostraman chainglaive', slot: 'm', w: ['Nostraman chainglaive|m||4|3|8|-2|2|'] },
            { n: 'Paired accursed weapons', slot: 'rm', w: ['Paired accursed weapons|m||5|3|5|-2|1|TL'] }
          ]
        },
        {
          g: 'Voice Eater (+0 pts)',
          cap: 1,
          o: [
            { n: 'Voice Eater', slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Havocs': {
      sq: [
        {
          n: 'Havoc Reaper Chaincannons (Anti-Horde)',
          rep: ['Havoc lascannon'],
          w: ['Havoc reaper chaincannon|r|24|8|3|5|0|1|']
        },
        {
          n: 'Havoc Autocannons (Multi-purpose)',
          rep: ['Havoc lascannon'],
          w: ['Havoc autocannon|r|48|2|3|9|-1|3|']
        },
        {
          n: 'Havoc Heavy Bolters (Sustained Fire)',
          rep: ['Havoc lascannon'],
          w: ['Havoc heavy bolter|r|36|3|3|5|-1|2|SH1']
        }
      ]
    },
    'Obliterators': {
      sq: [
        {
          n: 'Fleshmetal guns — Ruinous salvo (Blast)',
          rep: ['Fleshmetal guns (Focused malice)'],
          w: ['Fleshmetal guns (Ruinous salvo)|r|24|D6|3|8|-2|2|BL']
        },
        {
          n: 'Fleshmetal guns — Warp hail (Sustained Hits)',
          rep: ['Fleshmetal guns (Focused malice)'],
          w: ['Fleshmetal guns (Warp hail)|r|24|D6+3|3|5|-1|1|SH1']
        }
      ]
    },
    'Khorne Lord of Skulls': {
      sq: [
        {
          n: 'Daemongore cannon & Skullhurler',
          rep: ['Gorestorm cannon', 'Hades gatling cannon'],
          w: [
            'Daemongore cannon|r|18|D6|3|14|-4|D6+2|BL Melta 3',
            'Skullhurler|r|60|2D6+3|3|9|-1|3|'
          ]
        }
      ]
    }
  };

  var V_DIM = {
    'Khorne Lord of Skulls': { l: 7.0, w: 4.5 },
    'Noctilith Crown': { l: 5.5, w: 2.0 }
  };

  var DEEP_STRIKE = [
    'Abaddon the Despoiler',
    'Haarken Worldclaimer',
    'Vashtorr the Arkifane',
    'Chaos Lord in Terminator Armour',
    'Chaos Lord with Jump Pack',
    'Obliterators'
  ];

  var SCOUTS = {
    'Accursed Cultists': 6
  };

  var FNP = {
    'Fabius Bile': 5,
    'Chaos Lord in Terminator Armour': 5,
    'Accursed Cultists': 6
  };

  var ROLES = {
    screen: ['Traitor Guardsmen Squad', 'Fellgor Beastmen', 'Noctilith Crown'],
    artillery: [],
    gunline: ['Havocs', 'Obliterators', 'Warpsmith', 'Khorne Lord of Skulls']
  };

  var AI_ROLE = {
    'Abaddon the Despoiler': 'hybrid',
    'Fabius Bile': 'melee',
    'Haarken Worldclaimer': 'melee',
    'Huron Blackheart': 'hybrid',
    'Vashtorr the Arkifane': 'melee',
    'Cypher': 'hybrid',
    'Chaos Lord': 'melee',
    'Chaos Lord in Terminator Armour': 'hybrid',
    'Chaos Lord with Jump Pack': 'melee',
    'Warpsmith': 'gunline',
    'Master of Possession': 'melee',
    'Dark Apostle': 'melee',
    'Dark Commune': 'melee',
    'Traitor Enforcer': 'gunline',
    'Legionaries': 'melee',
    'Traitor Guardsmen Squad': 'screen',
    'Accursed Cultists': 'melee',
    'Fellgor Beastmen': 'screen',
    'Nemesis Claw': 'melee',
    'Havocs': 'gunline',
    'Obliterators': 'gunline',
    'Venomcrawler': 'hybrid',
    'Khorne Lord of Skulls': 'hybrid',
    'Noctilith Crown': 'screen'
  };

  var ARMYRULE = {
    t: 'Dark Pacts',
    d: 'Each time a Heretic Astartes unit is selected to Shoot or Fight, it can make a Dark Pact to gain either [Lethal Hits] or [Sustained Hits 1] for that phase. Take a 2D6 Leadership test (Chaos Icons re-roll failed tests); on a failure, the unit suffers D3 Mortal Wounds.',
    l: [
      ['[Sustained Hits 1]', 'Critical Hits score 1 additional hit (ideal when weapon Strength matches or exceeds Toughness).'],
      ['[Lethal Hits]', 'Critical Hits automatically wound the target (ideal against high-Toughness armour and Monsters).']
    ]
  };

  /* ---- Helpers ---- */

  function csmRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Abaddon the Despoiler' || n === 'Vashtorr the Arkifane') return 1.18; // 60mm
    if (n === 'Venomcrawler') return 1.97; // 100mm
    if (n === 'Obliterators') return 0.98; // 50mm
    if (/^(Chaos Lord|Chaos Lord in Terminator Armour|Chaos Lord with Jump Pack|Haarken Worldclaimer|Fabius Bile|Master of Possession|Havocs)$/.test(n)) {
      return 0.79; // 40mm
    }
    if (/^(Traitor Guardsmen Squad|Accursed Cultists|Dark Commune)$/.test(n)) return 0.55;
    return WH.chaosCombined.radiusOf(kw, nm);
  }

  function isHereticPactUnit(u, side) {
    if (!u || /Noctilith Crown/i.test(u.name || '')) return false;
    if (/\bDamned\b/i.test(u.kw || '') && !U.hasDet(side, 'Chaos Cult') && u.ldr !== 'Dark Commune' && u.ldr !== 'Fabius Bile' && u.ldr !== 'Dark Apostle') {
      return true; // Damned units in CSM still have Dark Pacts keyword
    }
    return true;
  }

  function hasChaosIcon(u) {
    return !!(u && ((u.spec && u.spec['Chaos Icon'] > 0) || u.name === 'Chosen'));
  }

  function resolveDarkPactChoice(u, t, c, w, S, side) {
    var mode = (u && u.pactMode) || (side && side.csmDefaultPact) || 'auto';
    if (mode === 'off') return null;

    // Pactbound Zealots Mark override when set
    if (U.hasDet(side, 'Pactbound Zealots')) {
      var mark = (u && u.csmMark) || (side && side.csmMark) || 'undivided';
      if (c.kind === 'melee' && mark === 'khorne') return { kind: 'lethal', crit5: true, mark: 'Khorne' };
      if (c.kind === 'shoot' && mark === 'tzeentch') return { kind: 'lethal', crit5: true, mark: 'Tzeentch' };
      if (c.kind === 'melee' && mark === 'slaanesh') return { kind: 'sustained', crit5: true, mark: 'Slaanesh' };
      if (c.kind === 'shoot' && mark === 'nurgle') return { kind: 'sustained', crit5: true, mark: 'Nurgle' };
      if (mark === 'undivided') {
        var autoUnd = mode === 'lethal' ? 'lethal' : (mode === 'sustained' ? 'sustained' : (((S.S || w.S) < (S.T || 4)) ? 'lethal' : 'sustained'));
        return { kind: autoUnd, crit5: false, rr1: true, mark: 'Chaos Undivided' };
      }
    }

    if (mode === 'lethal') return { kind: 'lethal', crit5: false };
    if (mode === 'sustained') return { kind: 'sustained', crit5: false };
    var effS = S.S || (w && w.S) || 4;
    var effT = S.T || 4;
    return { kind: (effS < effT && !/\bDW\b/.test(w.kw || '')) ? 'lethal' : 'sustained', crit5: false };
  }

  function disembarkedThisTurn(u, ctx) {
    if (!u) return false;
    var r = U.roundOf(ctx);
    var idx = (ctx && (ctx.idx != null ? ctx.idx : (ctx.bt && ctx.bt.idx))) || 0;
    var tn = r * 2 + idx;
    return !!(u.dis || (u.dt != null && u.dt === tn) || (u.mv && /Disembark/i.test(u.mv.type || '')));
  }

  function anyLordUsedStratThisRound(pIdx, round, ctx) {
    var su = (ctx && ctx.su) || {};
    var units = (ctx && ctx.units) || [];
    var lordIds = units
      .filter(function (z) { return z && z.p === pIdx && (CHAOS_LORD_RE.test(z.name || '') || CHAOS_LORD_RE.test(z.ldr || '')); })
      .map(function (z) { return z.id; });
    if (!lordIds.length) return false;
    var prefix = pIdx + '|' + round + '|';
    return Object.keys(su).some(function (k) {
      if (k.indexOf(prefix) !== 0) return false;
      return lordIds.some(function (lid) { return k.slice(-('|U|' + lid).length) === ('|U|' + lid); });
    });
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    hasChaosIcon: hasChaosIcon,

    onMoveMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosspacemarines')) return 0;
      var bonus = 0;
      if (U.hasDet(side, 'Creations of Bile') && /Infantry/i.test(u.kw || '') && !/\bDamned\b/i.test(u.kw || '')) {
        if ((side.bileAug || 'adrenal') !== 'carapace') bonus += 2;
      }
      if (U.hasDet(side, 'Chaos Cult') && /\bDamned\b/i.test(u.kw || '')) {
        bonus += 2;
      }
      return bonus;
    },

    onAdvanceMod: function (u) {
      return (u && u.ldr === 'Master of Possession') ? 1 : 0;
    },

    onChargeMod: function (u, ctx) {
      if (!u) return 0;
      var bonus = 0;
      if (u.ldr === 'Master of Possession') bonus += 1;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'chaosspacemarines') && U.hasDet(side, 'Creations of Bile') &&
          side.bileAug === 'adrenal' && /Infantry/i.test(u.kw || '') && !/\bDamned\b/i.test(u.kw || '')) {
        bonus += 1;
      }
      if (u.name === 'Maulerfiend' && ctx && U.hasEnemyWithin(u, 9, function (e) { return U.isBelowStarting(e, ctx); }, ctx)) {
        bonus += 1;
      }
      return bonus;
    },

    canShootAfterAdvance: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Chosen') return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'chaosspacemarines') && U.hasDet(side, 'Renegade Raiders');
    },

    canShootAfterFallBack: function (u) {
      return !!(u && u.name === 'Chosen');
    },

    canChargeAfterAdvance: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Chosen') return true;
      var tNo = U.tNo(ctx);
      return u.ldr === 'Dark Commune' && u.darkRitualTurn === tNo;
    },

    canChargeAfterFallBack: function (u) {
      return !!(u && u.name === 'Chosen');
    },

    canChargeReroll: function (u) {
      return !!(u && U.hasUnitOrLeader(u, 'Chaos Lord with Jump Pack'));
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && transport.name === 'Chaos Land Raider' &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || !/Infantry/i.test(u.kw || '')) return false;
      if (transport.name === 'Chaos Rhino') {
        return !/Terminator|Possessed|Jump Pack|Mounted/i.test(u.kw || '') &&
          u.name !== 'Obliterators' &&
          !/Terminator|Jump Pack|Mounted/i.test(u.ldk || '');
      }
      if (transport.name === 'Chaos Land Raider') {
        return !/Jump Pack|Mounted/i.test(u.kw || '') && !/Jump Pack|Mounted/i.test(u.ldk || '');
      }
      return false;
    },

    // Fabius Bile (+1 T to attached bodyguard) & Creations of Bile Chitinous Carapace (+1 T)
    onTargetToughnessMod: function (u, ctx) {
      if (!u) return 0;
      var delta = 0;
      if (u.ldr === 'Fabius Bile') delta += 1;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'chaosspacemarines') && U.hasDet(side, 'Creations of Bile') &&
          side.bileAug === 'carapace' && /Infantry/i.test(u.kw || '') && !/\bDamned\b/i.test(u.kw || '')) {
        delta += 1;
      }
      return delta;
    },

    onTargetLdMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var delta = 0;
      if (u.ldr === 'Traitor Enforcer') delta -= 1;
      var oppP = 1 - u.p;
      var oppSide = ctx.arm && ctx.arm[oppP];
      if (U.isFaction(oppSide, 'chaosspacemarines')) {
        if (U.hasDet(oppSide, 'Dread Talons') && U.hasEnemyWithin(u, 12, null, ctx)) delta += 1;
        if (U.hasEnemyWithin(u, 2.5, 'Raptors', ctx)) delta += 1;
      }
      return delta;
    },

    onTargetOcMod: function (u, oc) {
      if (!u || oc <= 0) return oc;
      return U.hasUnitOrLeader(u, 'Huron Blackheart') ? oc + 1 : oc;
    },

    onTargetRangeCap: function (u, t, w, ctx) {
      if (!t || !ctx) return null;
      if (t.name === 'Cypher' && !t.ldr) return 12;
      if (t.name === 'Warpsmith' && !t.ldr &&
          U.hasFriendlyWithin(t, 3, function (v) { return /Vehicle/i.test(v.kw || ''); }, ctx, false)) {
        return 12;
      }
      return null;
    },

    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'chaosspacemarines') && u && u.name === 'Cultist Mob' && !u.bs
        ? 'For the Dark Gods (Cultist Mob)'
        : '';
    },

    // Chaos Lord: Lord of Chaos (-1 CP Stratagem once per battle round) & Cypher: Agent of Discord (+1 CP enemy Stratagem within 12")
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx) return baseCost;
      var cost = baseCost;
      var uSide = ctx.arm && ctx.arm[u.p];
      var oppSide = ctx.arm && ctx.arm[1 - u.p];
      var round = U.roundOf(ctx);

      if (U.isFaction(uSide, 'chaosspacemarines') &&
          (CHAOS_LORD_RE.test(u.name || '') || CHAOS_LORD_RE.test(u.ldr || '')) &&
          !anyLordUsedStratThisRound(u.p, round, ctx)) {
        cost = Math.max(0, cost - 1);
      }
      if (U.isFaction(oppSide, 'chaosspacemarines') && U.hasEnemyWithin(u, 12, 'Cypher', ctx)) {
        cost += 1;
      }
      return cost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uCSM = U.isFaction(uSide, 'chaosspacemarines');
      var tCSM = U.isFaction(tSide, 'chaosspacemarines');
      if (!uCSM && !tCSM && t.deathHexTurn == null) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);
      var dmin = U.unitDist(u, t, ctx);

      if (uCSM) {
        var isDamned = /\bDamned\b/i.test(u.kw || '');
        var isDaemonVeh = /\bDaemon\b/i.test(u.kw || '') && /\bVehicle\b/i.test(u.kw || '');

        // ---- 1. DARK PACTS ----
        if (isHereticPactUnit(u, uSide)) {
          var pact = resolveDarkPactChoice(u, t, c, w, S, uSide);
          if (pact) {
            var nearHelbrute = U.hasFriendlyWithin(u, 6, 'Helbrute', ctx, true);
            if (pact.crit5) {
              S.critHit = S.critHit ? Math.min(S.critHit, 5) : 5;
            }
            if (pact.rr1) {
              S.r1 = true;
            }
            if (nearHelbrute) {
              S.lh = true;
              S.sh = Math.max(S.sh || 0, 1);
              S.kx = ((S.kx || '') + ' LH SH1').trim();
              S.ch.push(['ok', 'Dark Pact + Dark Ascension (Helbrute 6" Aura): gains BOTH [Lethal Hits] and [Sustained Hits 1]' + (pact.crit5 ? ' (Crits on 5+)' : '') + '.']);
            } else if (pact.kind === 'lethal') {
              S.lh = true;
              S.kx = ((S.kx || '') + ' LH').trim();
              S.ch.push(['ok', 'Dark Pact' + (pact.mark ? ' (' + pact.mark + ')' : '') + ': weapons gain [Lethal Hits]' + (pact.crit5 ? ' (Crits on 5+)' : '') + '.']);
            } else {
              S.sh = Math.max(S.sh || 0, 1);
              S.kx = ((S.kx || '') + ' SH1').trim();
              S.ch.push(['ok', 'Dark Pact' + (pact.mark ? ' (' + pact.mark + ')' : '') + ': weapons gain [Sustained Hits 1]' + (pact.crit5 ? ' (Crits on 5+)' : '') + '.']);
            }
          }
        }

        // ---- 2. DATASHEET & LEADER OFFENSIVE ABILITIES ----
        // Abaddon the Despoiler: Paragon of Hatred (6" Aura: re-roll Hit rolls)
        if (!isDamned && U.hasFriendlyWithin(u, 6, function (z) {
          return z.name === 'Abaddon the Despoiler' && (z.warmasterAura || (uSide && uSide.abaddonAura) || 'hatred') === 'hatred';
        }, ctx, true)) {
          S.rha = true;
          S.ch.push(['ok', 'Paragon of Hatred (Abaddon 6" Aura): re-roll Hit rolls.']);
        }

        // Vashtorr the Arkifane: Indentured Daemons (6" Aura: +2 S for Daemon Vehicles)
        if (isDaemonVeh && U.hasFriendlyWithin(u, 6, 'Vashtorr the Arkifane', ctx, false)) {
          S.S = (S.S || w.S) + 2;
          S.cw.push(['ok', 'Indentured Daemons (Vashtorr 6" Aura): +2 Strength to Daemon Vehicle weapons.']);
        }

        // Warpsmith: Master of Mechanisms (+1 to Hit on blessed Vehicle)
        if (u.warpsmithBuff === tNo) {
          S.hm += 1;
          S.ch.push(['ok', 'Master of Mechanisms (Warpsmith): +1 to Hit rolls.']);
        }

        // Fabius Bile: Enhanced Warriors (+1 melee Strength to attached unit)
        if (me && u.ldr === 'Fabius Bile') {
          S.S = (S.S || w.S) + 1;
          S.cw.push(['ok', 'Enhanced Warriors (Fabius Bile): +1 Strength to melee weapons.']);
        }

        // Haarken Worldclaimer: Lord of the Raptors (+1 to Hit)
        if (u.ldr === 'Haarken Worldclaimer') {
          S.hm += 1;
          S.ch.push(['ok', 'Lord of the Raptors (Haarken Worldclaimer): +1 to Hit rolls.']);
        }

        // Dark Apostle: Dark Zealotry (+1 to melee Wound rolls)
        if (me && u.ldr === 'Dark Apostle') {
          S.wm += 1;
          S.cw.push(['ok', 'Dark Zealotry (Dark Apostle): +1 to melee Wound rolls.']);
        }

        // Dark Commune: Dark Ritual (once/battle: +1 to Hit & +1 to Wound in melee)
        if (me && (u.name === 'Dark Commune' || u.ldr === 'Dark Commune') && u.darkRitualTurn === tNo) {
          S.hm += 1;
          S.wm += 1;
          S.ch.push(['ok', 'Dark Ritual (Dark Commune): +1 to Hit and +1 to Wound rolls in melee.']);
        }

        // Chaos Lord: Chance for Glory (once/battle: +1 A, +1 S, +1 AP, +1 D on Chaos Lord melee)
        if (me && (u.name === 'Chaos Lord' || (u.ldr === 'Chaos Lord' && w.own === 'ld')) && u.gloryTurn === tNo) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.S = (S.S || w.S) + 1;
          S.ap += 1;
          S.dmgMod = (S.dmgMod || 0) + 1;
          S.ch.push(['ok', 'Chance for Glory (Chaos Lord): +1 Attack, +1 Strength, +1 AP, and +1 Damage!']);
        }

        // Master of Executions: Trophy Taker (re-roll Hit & Wound rolls in melee vs Character units)
        if (me && U.hasUnitOrLeader(u, 'Master of Executions') && (/Character/i.test(t.kw || '') || !!t.ldr)) {
          S.rha = true;
          S.wra = true;
          S.ch.push(['ok', 'Trophy Taker (Master of Executions): re-roll Hit and Wound rolls vs Character unit.']);
        }

        // Legionaries: Veterans of the Long War (re-roll melee Wound 1s; full Wound re-rolls if target on Objective)
        if (me && u.name === 'Legionaries') {
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Veterans of the Long War (Legionaries): re-roll ALL melee Wound rolls vs target on Objective.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Veterans of the Long War (Legionaries): re-roll melee Wound rolls of 1.']);
          }
        }

        // Possessed: Unholy Bloodshed (once/battle melee [Devastating Wounds])
        if (me && u.name === 'Possessed' && u.bloodshedTurn === tNo) {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Unholy Bloodshed (Possessed): melee weapons gain [Devastating Wounds]!']);
        }

        // Chaos Terminators: Despoilers (re-roll Hit rolls of 1 on Dark Pact; full Hit re-rolls when pact confirmed)
        if (u.name === 'Chaos Terminators' && (!u.pactMode || u.pactMode !== 'off')) {
          if (u.pactConfirmedTurn === tNo) {
            S.rha = true;
            S.ch.push(['ok', 'Despoilers (Chaos Terminators): re-roll Hit rolls on confirmed Dark Pact.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Despoilers (Chaos Terminators): re-roll Hit rolls of 1.']);
          }
        }

        // Nemesis Claw: Voice Eater (+1 Hit vs Below Starting; +1 Wound vs Below Half)
        if (u.name === 'Nemesis Claw' && U.isBelowStarting(t, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Voice Eater (Nemesis Claw): +1 to Hit vs Below Starting Strength target.']);
          if (U.isHalfOrBelow(t, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'Voice Eater (Nemesis Claw): +1 to Wound vs Half-strength target.']);
          }
        }

        // Havocs: Stabilisation Talons (ignore negative Hit & BS modifiers)
        if (sh && u.name === 'Havocs') {
          if (S.hm < 0) S.hm = 0;
          S.ch.push(['ok', 'Stabilisation Talons (Havocs): ignores negative Hit modifiers.']);
        }

        // Chaos Predator Destructor: Destructor (+1 AP vs Infantry)
        if (sh && u.name === 'Chaos Predator Destructor' && /Infantry/i.test(t.kw || '')) {
          S.ap += 1;
          S.cs.push(['ok', 'Destructor: +1 AP against Infantry target.']);
        }

        // Chaos Bikers: Outflank (+1 AP within 12" vs closest target)
        if (sh && u.name === 'Chaos Bikers' && dmin <= 12 + 1e-9 && U.isClosestEligible(u, t, dmin, ctx)) {
          S.ap += 1;
          S.cs.push(['ok', 'Outflank (Chaos Bikers): +1 AP within 12" against closest target.']);
        }

        // Chaos Vindicator: Siege Shield (ignore engaged Big Guns -1 Hit penalty)
        if (sh && u.name === 'Chaos Vindicator' && S.bg) {
          S.hm += 1;
          S.ch.push(['ok', 'Siege Shield (Chaos Vindicator): fires Demolisher cannon in combat without -1 Hit penalty.']);
        }

        // Heldrake: Airborne Predator (+1 Hit vs Fly)
        if (u.name === 'Heldrake' && /Fly/i.test(t.kw || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Airborne Predator (Heldrake): +1 to Hit against FLY target.']);
        }

        // ---- 3. DETACHMENT OFFENSIVE RULES ----
        if (!isDamned && U.hasDet(uSide, 'Veterans of the Long War') && uSide.focusOfHatredId === t.id) {
          S.rha = true;
          S.ch.push(['ok', 'Focus of Hatred (Veterans of the Long War): re-roll Hit rolls against nominated prey.']);
        }

        if (U.hasDet(uSide, 'Renegade Raiders')) {
          if (sh) S.kx = ((S.kx || '') + ' Assault').trim();
          if (U.unitOnObj(t, ctx) || disembarkedThisTurn(u, ctx)) {
            S.ap += 1;
            S.cs.push(['ok', 'Raiders and Reavers (Renegade Raiders): +1 AP against target on an Objective / after Disembark.']);
          }
        }

        if (me && !isDamned && /Infantry/i.test(u.kw || '') && U.hasDet(uSide, 'Creations of Bile')) {
          var aug = uSide.bileAug || 'adrenal';
          S.S = (S.S || w.S) + 1;
          if (aug === 'sinews') S.models = U.addBonusAttacks(S.models, 1);
          S.cw.push(['ok', 'Experimental Augmentations (Creations of Bile): +1 melee Strength' + (aug === 'sinews' ? ' and +1 Attack' : '') + '.']);
        }

        if (isDaemonVeh && U.hasDet(uSide, 'Soulforged Warpack') && (!u.pactMode || u.pactMode !== 'off')) {
          if (sh) {
            S.wm += 1;
            S.cw.push(['ok', 'Debt to the Soul Forge (Soulforged Warpack): +1 to Wound rolls for Daemon Vehicle.']);
          }
          if (me) {
            S.models = U.addBonusAttacks(S.models, 2);
            S.ch.push(['ok', 'Debt to the Soul Forge (Soulforged Warpack): +2 Attacks in melee for Daemon Vehicle.']);
          }
        }

        if (U.hasDet(uSide, 'Dread Talons') && (t.bs || U.isHalfOrBelow(t, ctx))) {
          S.hm += 1;
          S.ch.push(['ok', 'Terror Descends (Dread Talons): +1 to Hit against Battle-shocked / Half-strength target.']);
        }

        if (U.hasDet(uSide, 'Deceptors') && /^(Legionaries|Cultist Mob|Nemesis Claw)$/.test(u.name || '') &&
            (/Character/i.test(t.kw || '') || !!t.ldr || U.unitOnObj(t, ctx))) {
          S.r1 = true;
          S.ch.push(['ok', 'Masters of Misdirection (Deceptors): re-roll Hit rolls of 1.']);
        }

        if (me && isDamned && U.hasDet(uSide, 'Chaos Cult') && (!u.pactMode || u.pactMode !== 'off')) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Desperate Devotion (Chaos Cult): +1 Attack in melee for surging Damned unit.']);
        }
      }

      // Death Hex (+1 AP mark from Sorcerer in Terminator Armour)
      if (t.deathHexTurn === tNo) {
        S.ap += 1;
        S.cs.push(['ok', 'Death Hex (Sorcerer in Terminator Armour): +1 AP against cursed target.']);
      }

      // ---- 4. DEFENSIVE MODIFIERS ----
      if (tCSM) {
        var tDamned = /\bDamned\b/i.test(t.kw || '');

        // Sorcerer: Prescience (-1 to Hit vs ranged)
        if (sh && U.hasUnitOrLeader(t, 'Sorcerer')) {
          S.hm -= 1;
          S.ch.push(['bad', 'Prescience (Sorcerer): -1 to ranged Hit rolls against this unit.']);
        }

        // Nemesis Claw Stealth & Deceptors Round 1 Stealth & Daemon Prince 6" Cover Aura & Traitor Guardsmen Objective Cover
        if (sh && !S.ignoresCover) {
          if (t.name === 'Nemesis Claw') {
            S.cv = 1;
            S.ch.push(['bad', 'Stealth (Nemesis Claw): grants Benefit of Cover.']);
          } else if (U.roundOf(ctx) === 1 && U.hasDet(tSide, 'Deceptors') && /^(Legionaries|Cultist Mob)$/.test(t.name || '')) {
            S.cv = 1;
            S.ch.push(['bad', 'Masters of Misdirection (Deceptors): Round 1 Stealth / Benefit of Cover.']);
          } else if (/Infantry/i.test(t.kw || '') && U.hasFriendlyWithin(t, 6, 'Daemon Prince', ctx, false)) {
            S.cv = 1;
            S.ch.push(['bad', 'Prince of Chaos (Daemon Prince 6" Aura): Infantry gains Benefit of Cover.']);
          } else if (t.name === 'Traitor Guardsmen Squad' && U.unitOnObj(t, ctx)) {
            S.cv = 1;
            S.ch.push(['bad', 'Twisted Defence Force (Traitor Guardsmen): Benefit of Cover on Objective.']);
          }
        }

        // Dark Commune: Faithful Flock (5+ Invuln for attached unit)
        if (t.ldr === 'Dark Commune' && S.inv > 5) {
          S.inv = 5;
          S.cs.push(['ok', 'Faithful Flock (Dark Commune): attached unit has a 5+ Invulnerable Save.']);
        }

        // Abaddon: Mark of Chaos Ascendant (6" Aura: 4+ Invuln for Heretic Astartes Infantry/Mounted)
        if (!tDamned && /Infantry|Mounted/i.test(t.kw || '') && S.inv > 4 &&
            U.hasFriendlyWithin(t, 6, function (z) {
              return z.name === 'Abaddon the Despoiler' && (z.warmasterAura || (tSide && tSide.abaddonAura)) === 'invuln';
            }, ctx, false)) {
          S.inv = 4;
          S.cs.push(['ok', 'Mark of Chaos Ascendant (Abaddon 6" Aura): 4+ Invulnerable Save.']);
        }

        // Noctilith Crown: Malign Cover (9" Aura: 4+ Invuln vs ranged attacks)
        if (sh && S.inv > 4 && U.hasFriendlyWithin(t, 9, 'Noctilith Crown', ctx, false)) {
          S.inv = 4;
          S.cs.push(['ok', 'Malign Cover (Noctilith Crown 9" Aura): 4+ Invulnerable Save vs ranged attacks.']);
        }

        // Detachment: Fellhammer Siege-Host — Iron Fortitude (-1 to Wound vs ranged when S > T)
        if (sh && !tDamned && U.hasDet(tSide, 'Fellhammer Siege-Host') && (S.S || w.S) > (S.T || R.T)) {
          S.wm -= 1;
          S.cw.push(['bad', 'Iron Fortitude (Fellhammer Siege-Host): -1 to ranged Wound rolls when S > T.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Merge Shared WH.chaosCombined Pack & Register Faction ---- */

  var spec = {
    name: 'Chaos Space Marines',
    alliance: 'chaos',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    AB: AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    EPIC: EPIC,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    V_DIM: V_DIM,
    SCOUTS_11E: SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: csmRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: [],
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  };

  spec = WH.chaosCombined.applyTo(spec, {
    addKeywords: 'Heretic Astartes',
    overrides: {
      'Cultist Mob': { kw: 'Infantry, Battleline, Grenades, Chaos, Damned, Heretic Astartes' }
    }
  });

  WH.registerFaction('chaosspacemarines', spec);

  // Fallback AI profiles (upgraded when js/ai/chaosspacemarines.js loads)
  U.registerProfiles('chaosspacemarines', 'veterans-long-war', {
    'veterans-long-war': {
      label: 'Veterans of the Long War (Black Legion Combined Arms & Focus of Hatred)',
      preferredDetachments: ['Veterans of the Long War', 'Fellhammer Siege-Host', 'Deceptors'],
      roleWeights: { hybrid: 1.45, melee: 1.4, gunline: 1.38, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.25,
      objectiveBias: 1.35
    },
    'renegade-raiders': {
      label: 'Renegade Raiders (Mechanised Rhino Blitz & Objective +1 AP)',
      preferredDetachments: ['Renegade Raiders', 'Deceptors', 'Dread Talons'],
      roleWeights: { hybrid: 1.5, transport: 1.45, melee: 1.42, gunline: 1.3, screen: 1.2, artillery: 0.9, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.18,
      objectiveBias: 1.48
    },
    'pactbound-zealots': {
      label: 'Pactbound Zealots & Creations of Bile (5+ Crit Pacts & Augmented Infantry)',
      preferredDetachments: ['Pactbound Zealots', 'Creations of Bile', 'Fellhammer Siege-Host'],
      roleWeights: { melee: 1.55, hybrid: 1.45, gunline: 1.32, transport: 1.2, screen: 1.18, artillery: 0.9 },
      advanceBias: 1.22,
      stageInCover: 1.22,
      objectiveBias: 1.32
    },
    'soulforged-warpack': {
      label: 'Soulforged Warpack (Vashtorr & Daemon Engine Stampede)',
      preferredDetachments: ['Soulforged Warpack', 'Fellhammer Siege-Host'],
      roleWeights: { gunline: 1.52, melee: 1.48, hybrid: 1.45, screen: 1.2, transport: 0.95, aircraft: 1.0 },
      advanceBias: 1.25,
      stageInCover: 1.05,
      objectiveBias: 1.28
    },
    'dread-cult': {
      label: 'Chaos Cult & Dread Talons (Accursed Horde & Jump Pack Terror)',
      preferredDetachments: ['Chaos Cult', 'Dread Talons', 'Deceptors'],
      roleWeights: { melee: 1.58, screen: 1.45, hybrid: 1.25, gunline: 1.05, transport: 1.0 },
      advanceBias: 1.38,
      stageInCover: 1.2,
      objectiveBias: 1.42
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
