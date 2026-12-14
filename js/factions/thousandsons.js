// js/factions/thousandsons.js
// Warhammer 40,000 (11th Edition) — Thousand Sons
// Pulls shared Heretic Astartes units from WH.chaosCombined and Tzeentch Daemons from WH.demonsCombined.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/thousandsons.js requires js/registry.js to be loaded first.');
  }
  if (!WH.chaosCombined || !WH.demonsCombined) {
    throw new Error('js/factions/thousandsons.js requires chaoscombined.js and demonscombined.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Grand Coven',
    'Changehost of Deceit',
    'Rubricae Phalanx',
    'Warpforged Cabal',
    'Hexwarp Thrallband',
    'Warpmeld Pact'
  ];

  // Thousand Sons unique datasheets (shared Legion units & Tzeentch Daemons are loaded from chaoscombined.js & demonscombined.js)
  var UNITS = [
    // Epic Heroes
    'Magnus the Red|435|1|Monster, Character, Epic Hero, Fly, Psyker, Chaos, Tzeentch, Daemon, Primarch|M14 T11 Sv2+ W16 Ld5+ OC6',
    'Ahriman|130|1|Mounted, Character, Epic Hero, Fly, Psyker, Chaos, Tzeentch|M10 T4 Sv3+ W6 Ld6+ OC1',

    // Characters
    'Exalted Sorcerer|100|1|Infantry, Character, Psyker, Grenades, Chaos, Tzeentch|M6 T4 Sv3+ W5 Ld6+ OC1',
    'Exalted Sorcerer on Disc of Tzeentch|105|1|Mounted, Character, Fly, Psyker, Grenades, Chaos, Tzeentch|M10 T4 Sv3+ W6 Ld6+ OC1',
    'Infernal Master|95|1|Infantry, Character, Psyker, Grenades, Chaos, Tzeentch|M6 T4 Sv3+ W4 Ld6+ OC1',
    'Tzaangor Shaman|60|1|Mounted, Character, Fly, Psyker, Chaos, Tzeentch|M10 T4 Sv5+ W4 Ld6+ OC1',

    // Battleline
    'Rubric Marines|105|5|Infantry, Battleline, Psyker, Rubricae, Chaos, Tzeentch|M6 T4 Sv3+ W2 Ld6+ OC2',
    'Tzaangors|65|10|Infantry, Battleline, Mutant, Chaos, Tzeentch|M6 T4 Sv6+ W1 Ld7+ OC2',

    // Elites, Walkers, Mounted & Monsters
    'Scarab Occult Terminators|185|5|Infantry, Terminator, Psyker, Rubricae, Chaos, Tzeentch|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Sekhetar Robots|90|2|Vehicle, Walker, Stealth, Chaos, Tzeentch|M8 T6 Sv3+ W4 Ld7+ OC1',
    'Tzaangor Enlightened|50|3|Mounted, Fly, Mutant, Chaos, Tzeentch|M10 T4 Sv6+ W2 Ld7+ OC2',
    'Mutalith Vortex Beast|165|1|Monster, Mutant, Chaos, Tzeentch|M10 T10 Sv4+ W13 Ld6+ OC4'
  ];

  var WEAPONS = {
    'Magnus the Red': [
      { n: 'Gaze of Magnus', t: 'r', R: 24, A: '3D3', k: 2, S: 11, AP: -2, D: '3', kw: 'DW Psychic' },
      { n: "Tzeentch's Firestorm", t: 'r', R: 24, A: 'D6+3', k: 2, S: 6, AP: -1, D: '2', kw: 'BL Ignores Cover, Psychic' },
      { n: 'Blade of Magnus (Strike)', t: 'm', R: 0, A: '7', k: 2, S: 16, AP: -3, D: '3', kw: 'DW Psychic' },
      { n: 'Blade of Magnus (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 8, AP: -1, D: '2', kw: 'Psychic' }
    ],
    'Ahriman': [
      { n: 'Psychic Stalk', t: 'r', R: 18, A: '1', k: 2, S: 6, AP: -1, D: 'D6', kw: 'PREC Psychic' },
      { n: 'Inferno bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Black Staff of Ahriman', t: 'm', R: 0, A: '5', k: 2, S: 7, AP: -1, D: '3', kw: 'Psychic' }
    ],
    'Exalted Sorcerer': [
      { n: 'Astral Blast', t: 'r', R: 18, A: 'D6', k: 2, S: 6, AP: -2, D: 'D3', kw: 'BL DW Psychic' },
      { n: 'Inferno bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Exalted Sorcerer on Disc of Tzeentch': [
      { n: 'Arcane Fire', t: 'r', R: 18, A: 'D6', k: null, S: 6, AP: -2, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Inferno bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Infernal Master': [
      { n: 'Fires of the Abyss (Focused)', t: 'r', R: 18, A: '2D6', k: null, S: 6, AP: -2, D: '1', kw: 'HZ Psychic, Torrent' },
      { n: 'Inferno bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Tzaangor Shaman': [
      { n: 'Baleful Devolution', t: 'r', R: 18, A: 'D6', k: 3, S: 9, AP: 0, D: '1', kw: 'BL DW Psychic' },
      { n: 'Staff of change', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Rubric Marines': [
      { n: 'Inferno boltgun', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: -2, D: '1', kw: '' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Tzaangors': [
      { n: 'Tzaangor blades', t: 'm', R: 0, A: '2', k: 4, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Scarab Occult Terminators': [
      { n: 'Inferno combi-bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: -2, D: '1', kw: 'RF 2' },
      { n: 'Prosperine khopesh', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Sekhetar Robots': [
      { n: 'Heavy warpflamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -2, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Hellfyre missile rack', t: 'r', R: 36, A: '2', k: 4, S: 10, AP: -2, D: '3', kw: '' },
      { n: 'Pyreflux meltagun', t: 'r', R: 12, A: '1', k: 4, S: 10, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Arcane automata', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Tzaangor Enlightened': [
      { n: 'Divining spear', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: -1, D: '2', kw: 'Lance' }
    ],
    'Mutalith Vortex Beast': [
      { n: 'Warp vortex (Beam)', t: 'r', R: 24, A: '1', k: 3, S: 18, AP: -4, D: 'D6+6', kw: 'DW' },
      { n: 'Warp vortex (Blast)', t: 'r', R: 24, A: 'D6+3', k: 3, S: 9, AP: -2, D: '2', kw: 'BL' },
      { n: 'Betentacled maw', t: 'm', R: 0, A: '15', k: 3, S: 7, AP: 0, D: '1', kw: '' },
      { n: 'Mutalith claws', t: 'm', R: 0, A: '5', k: 3, S: 9, AP: -2, D: '4', kw: '' }
    ]
  };

  var INVL = {
    'Magnus the Red': 4,
    'Ahriman': 4,
    'Exalted Sorcerer': 4,
    'Exalted Sorcerer on Disc of Tzeentch': 4,
    'Infernal Master': 5,
    'Tzaangor Shaman': 5,
    'Rubric Marines': 5,
    'Tzaangors': 6,
    'Scarab Occult Terminators': 4,
    'Sekhetar Robots': 5,
    'Tzaangor Enlightened': 5,
    'Mutalith Vortex Beast': 5
  };

  var AB = {
    'Magnus the Red': [
      'Deep Strike. Lord of the Planet of the Sorcerers (6" Aura): friendly Thousand Sons Psyker units within 6" add +1 to Hit and +1 to Wound with Psychic attacks.'
    ],
    'Ahriman': [
      'Arch-Sorcerer of Tzeentch: while leading a unit, add +1 to Wound rolls for attacks made by models in that unit.'
    ],
    'Exalted Sorcerer': [
      'Arcane Shield: models in his attached unit have a 4+ Invulnerable Save. Rebind Rubricae: in your Command phase, return 1 destroyed Rubric Marine.'
    ],
    'Exalted Sorcerer on Disc of Tzeentch': [
      'Binding Tendrils: enemy units hit by Arcane Fire subtract 2" from their Move and Charge rolls until end of turn.'
    ],
    'Infernal Master': [
      'Malefic Maelstrom: while leading a unit, weapons in that unit gain [Sustained Hits 1]. Glimpse of Eternity: once per turn, change one Hit, Wound or Save roll to a 6.'
    ],
    'Tzaangor Shaman': [
      'Bestial Prophet: while leading a unit, models in that unit add +1 to Hit rolls. Feel No Pain 5+.'
    ],
    'Rubric Marines': [
      'Bringers of Change: re-roll Wound rolls of 1 (re-roll ALL Wound rolls if the target is within range of an Objective Marker).'
    ],
    'Tzaangors': [
      'Relic Hunters: roll 1D6 in your Command phase while on an Objective Marker; on a 4+, gain +1 CP.'
    ],
    'Scarab Occult Terminators': [
      'Deep Strike. Rites of Coalescence: while a Psyker leads this unit, subtract 1 from incoming Wound rolls if S > T.'
    ],
    'Sekhetar Robots': [
      'Infiltrators, Stealth. Arcane Fire-protocols: once per battle round, may Fire Overwatch for 0 CP.'
    ],
    'Tzaangor Enlightened': [
      'Scouts 6". Prophetic Sight: ignore Benefit of Cover and negative Hit modifiers when targeting Character units.'
    ],
    'Mutalith Vortex Beast': [
      'Feel No Pain 5+. Immaterial Flare (6" Aura): doubles the range of Cabal of Sorcerers rituals (36") and deals D3 Mortal Wounds to enemies within 6" at end of Movement.'
    ]
  };

  var DB = {
    'Grand Coven': 'Kindred Sorcery: Thousand Sons Psyker weapons gain [Sustained Hits 1] and re-roll Wound rolls of 1.',
    'Changehost of Deceit': 'Daemonic Illusions: Thousand Sons Psykers and Scintillating Legions Daemons within 6" of each other re-roll Hit rolls of 1 and gain [Sustained Hits 1].',
    'Rubricae Phalanx': 'All Is Dust: Rubricae units (Rubric Marines and Scarab Occult Terminators) add +1 to Saving Throws against Damage 1 attacks.',
    'Warpforged Cabal': 'Warpfire Infusion: Thousand Sons Vehicle units re-roll Hit rolls of 1 (and Wound rolls of 1 while within 6" of a friendly Psyker).',
    'Hexwarp Thrallband': 'Flow of Magic: Thousand Sons Psyker units re-roll Wound rolls of 1 (all Wound rolls while wholly within 6" of a controlled Objective).',
    'Warpmeld Pact': 'Warpmeld Sacrifice: Mutant and Tzaangor units add +1 Strength to their attacks.'
  };

  var DET = {
    'Grand Coven': 'Kindred Sorcery',
    'Changehost of Deceit': 'Daemonic Illusions',
    'Rubricae Phalanx': 'All Is Dust',
    'Warpforged Cabal': 'Warpfire Infusion',
    'Hexwarp Thrallband': 'Flow of Magic',
    'Warpmeld Pact': 'Warpmeld Sacrifice'
  };

  // TODO(11e-verify): Confirm final 11e Faction Pack Detachment Point (DP) tier costs
  var DPC = {
    'Grand Coven': 3,
    'Changehost of Deceit': 3,
    'Rubricae Phalanx': 2,
    'Warpforged Cabal': 2,
    'Hexwarp Thrallband': 2,
    'Warpmeld Pact': 1
  };

  var EPIC = {
    'Ahriman': ['Rubric Marines'],
    'Exalted Sorcerer': ['Rubric Marines'],
    'Exalted Sorcerer on Disc of Tzeentch': ['Rubric Marines', 'Tzaangor Enlightened'],
    'Infernal Master': ['Rubric Marines'],
    'Thousand Sons Sorcerer': ['Rubric Marines'],
    'Thousand Sons Sorcerer in Terminator Armour': ['Scarab Occult Terminators'],
    'Tzaangor Shaman': ['Tzaangors', 'Tzaangor Enlightened']
  };

  var MAXM = {
    'Rubric Marines': 2,
    'Tzaangors': 2,
    'Scarab Occult Terminators': 2,
    'Sekhetar Robots': 2,
    'Tzaangor Enlightened': 2
  };

  var SZ = {
    'Rubric Marines': [[5, 105], [10, 200]],
    'Tzaangors': [[10, 65], [20, 120]],
    'Scarab Occult Terminators': [[5, 185], [10, 360]],
    'Sekhetar Robots': [[2, 90], [4, 180]],
    'Tzaangor Enlightened': [[3, 50], [6, 100]]
  };

  var ALT = {
    'Rubric Marines': {
      sq: [
        {
          n: 'Warpflamers (12" Torrent Ignores Cover)',
          rep: ['Inferno boltgun'],
          w: ['Warpflamer|r|12|D6|?|4|-1|1|Ignores Cover, Torrent']
        }
      ],
      md: [
        {
          g: 'Soulreaper cannon (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Soulreaper cannon', slot: 'r', w: ['Soulreaper cannon|r|24|6|3|6|-2|1|DW'] }]
        }
      ]
    },
    'Scarab Occult Terminators': {
      md: [
        {
          g: 'Heavy weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Soulreaper cannon', slot: 'r', w: ['Soulreaper cannon|r|24|6|3|6|-2|1|DW'] },
            { n: 'Heavy warpflamer', slot: 'r', w: ['Heavy warpflamer|r|12|D6|?|5|-2|1|Ignores Cover, Torrent'] }
          ]
        },
        {
          g: 'Hellfyre missile rack (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Hellfyre missile rack', slot: 'r', w: ['Hellfyre missile rack|r|36|2|3|10|-2|3|'] }]
        }
      ]
    },
    'Sekhetar Robots': {
      sq: [
        {
          n: 'Power claw & Warpflame projector (Close Combat)',
          rep: ['Pyreflux meltagun', 'Arcane automata'],
          w: [
            'Warpflame projector|r|12|D3|?|4|-1|1|Ignores Cover, PIS Torrent',
            'Power claw|m||4|3|9|-2|2|'
          ]
        }
      ]
    },
    'Tzaangor Enlightened': {
      sq: [
        {
          n: 'Fatecaster greatbows (30" Precision Lethal Hits)',
          rep: ['Divining spear'],
          w: [
            'Fatecaster greatbow|r|30|2|4|5|-2|2|Ignores Cover, LH PREC',
            'Close combat weapon|m||2|4|4|0|1|'
          ]
        }
      ]
    }
  };

  var SCOUTS = {
    'Tzaangor Enlightened': 6
  };

  var INFILTRATORS = ['Sekhetar Robots'];
  var DEEP_STRIKE = ['Magnus the Red', 'Scarab Occult Terminators'];

  var FNP = {
    'Mutalith Vortex Beast': 5
  };

  var ROLES = {
    screen: ['Tzaangors', 'Tzaangor Enlightened'],
    artillery: [],
    gunline: ['Rubric Marines', 'Scarab Occult Terminators', 'Mutalith Vortex Beast']
  };

  var AI_ROLE = {
    'Magnus the Red': 'hybrid',
    'Ahriman': 'gunline',
    'Exalted Sorcerer': 'gunline',
    'Exalted Sorcerer on Disc of Tzeentch': 'hybrid',
    'Infernal Master': 'gunline',
    'Tzaangor Shaman': 'hybrid',
    'Rubric Marines': 'gunline',
    'Tzaangors': 'screen',
    'Scarab Occult Terminators': 'hybrid',
    'Sekhetar Robots': 'hybrid',
    'Tzaangor Enlightened': 'screen',
    'Mutalith Vortex Beast': 'hybrid'
  };

  var ARMYRULE = {
    t: 'Cabal of Sorcerers & Scintillating Pact',
    d: 'Thousand Sons Psyker units channel Warpcharge Rituals each turn (Destiny\u2019s Ruin hit re-rolls of 1, Temporal Surge bonus mobility, Doombolt mortal wounds, and Twist of Fate AP shredding).',
    l: [
      ['Destiny\u2019s Ruin', 'Thousand Sons Psyker units re-roll Hit rolls of 1 across the Cabal network.'],
      ['Scintillating Pact', 'Ally Scintillating Legions Daemons of Tzeentch alongside your Thousand Sons Coven.']
    ]
  };

  function tsRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Magnus the Red') return 1.97;
    if (n === 'Mutalith Vortex Beast') return 1.85;
    if (/^(Ahriman|Exalted Sorcerer on Disc of Tzeentch|Tzaangor Shaman|Tzaangor Enlightened|Sekhetar Robots|Scarab Occult Terminators|Infernal Master)$/.test(n)) {
      return 0.79;
    }
    if (/^(Exalted Sorcerer|Rubric Marines|Tzaangors)$/.test(n)) return 0.63;
    return WH.chaosCombined.radiusOf(kw, nm);
  }

  var hooks = {
    canAssaultDisembark: function (transport) {
      return !!(transport && transport.name === 'Thousand Sons Land Raider' &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || /Scintillating Legions/i.test(u.kw || '')) return false;
      if (transport.name === 'Thousand Sons Rhino') {
        return /Infantry/i.test(u.kw || '') && !/Terminator|Mounted/i.test(u.kw || '') &&
          !/Terminator|Mounted/i.test(u.ldk || '');
      }
      if (transport.name === 'Thousand Sons Land Raider') {
        return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.ldk || '');
      }
      return false;
    },

    onTargetRangeCap: function (u, t) {
      if (t && t.name === 'The Changeling') return 12;
      return null;
    },

    onTargetSaveMod: function (t, ctx, extra) {
      var side = ctx && ctx.arm && ctx.arm[t.p];
      if (!U.isFaction(side, 'thousandsons') || !U.hasDet(side, 'Rubricae Phalanx')) return 0;
      if (!/Rubricae/i.test(t.kw || '')) return 0;
      var w = extra && extra.w;
      if (w && String(w.D) === '1') return -1;
      return 0;
    },

    onFnpMod: function (u) {
      if (!u) return null;
      if (u.name === 'Mutalith Vortex Beast' || u.name === 'Chaos Spawn') return 5;
      return null;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uTS = U.isFaction(uSide, 'thousandsons');
      var tTS = U.isFaction(tSide, 'thousandsons');
      if (!uTS && !tTS) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var isPsykerUnit = /Psyker/i.test(u.kw || '');
      var isPsychicWeapon = !!(w && /Psychic/i.test(w.kw || ''));
      var isDaemon = /Scintillating Legions/i.test(u.kw || '');

      if (uTS) {
        // Cabal of Sorcerers (Destiny's Ruin): Psyker units re-roll Hit rolls of 1
        if (isPsykerUnit) {
          S.r1 = true;
          S.ch.push(['ok', "Cabal of Sorcerers (Destiny's Ruin): Psyker unit re-rolls Hit rolls of 1."]);
        }

        // Rubric Marines — Bringers of Change (re-roll Wound 1s; full Wound re-rolls vs target on Objective)
        if (u.name === 'Rubric Marines') {
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Bringers of Change (Rubric Marines): re-roll ALL Wound rolls against target on Objective.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Bringers of Change (Rubric Marines): re-roll Wound rolls of 1.']);
          }
        }

        // Magnus the Red — Lord of the Planet of the Sorcerers (6" Aura: +1 Hit & +1 Wound on Psychic attacks)
        if (isPsychicWeapon && U.hasFriendlyWithin(u, 6, 'Magnus the Red', ctx, true)) {
          S.hm += 1;
          S.wm += 1;
          S.ch.push(['ok', 'Lord of the Planet of the Sorcerers (Magnus 6" Aura): +1 to Hit and +1 to Wound with Psychic attacks.']);
        }

        // Attached Leader bonuses
        if (u.ldr === 'Ahriman') {
          S.wm += 1;
          S.cw.push(['ok', 'Arch-Sorcerer of Tzeentch (Ahriman): +1 to Wound rolls.']);
        }
        if (u.ldr === 'Infernal Master' && sh) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Malefic Maelstrom (Infernal Master): ranged weapons gain [Sustained Hits 1].']);
        }
        if (u.ldr === 'Tzaangor Shaman') {
          S.hm += 1;
          S.ch.push(['ok', 'Bestial Prophet (Tzaangor Shaman): +1 to Hit rolls.']);
        }
        if (u.name === 'Tzaangor Enlightened' && (/Character/i.test(t.kw || '') || !!t.ldr)) {
          U.stripCover(S, 'Prophetic Sight (Tzaangor Enlightened): ignores Cover vs Character unit.');
          if (S.hm < 0) S.hm = 0;
        }

        // Detachment: Grand Coven — Kindred Sorcery ([Sustained Hits 1] & re-roll Wound 1s on Psychic weapons)
        if (U.hasDet(uSide, 'Grand Coven') && isPsychicWeapon) {
          S.sh = Math.max(S.sh || 0, 1);
          S.wr1 = true;
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Kindred Sorcery (Grand Coven): Psychic weapon gains [Sustained Hits 1] and re-rolls Wound 1s.']);
        }

        // Detachment: Hexwarp Thrallband — Flow of Magic
        if (U.hasDet(uSide, 'Hexwarp Thrallband') && isPsykerUnit && isPsychicWeapon) {
          if (U.unitOnObj(u, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Flow of Magic (Hexwarp Thrallband): on controlled Objective, re-roll ALL Wound rolls.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Flow of Magic (Hexwarp Thrallband): Psyker re-rolls Wound rolls of 1.']);
          }
        }

        // Detachment: Warpforged Cabal — Warpfire Infusion (Vehicles re-roll Hit 1s & Wound 1s near Psyker)
        if (U.hasDet(uSide, 'Warpforged Cabal') && /Vehicle/i.test(u.kw || '')) {
          S.r1 = true;
          S.ch.push(['ok', 'Warpfire Infusion (Warpforged Cabal): Vehicle re-rolls Hit rolls of 1.']);
          if (U.hasFriendlyWithin(u, 6, function (z) { return /Psyker/i.test(z.kw || ''); }, ctx, false)) {
            S.wr1 = true;
            S.cw.push(['ok', 'Warpfire Infusion (within 6" of Psyker): re-roll Wound rolls of 1.']);
          }
        }

        // Detachment: Warpmeld Pact — Warpmeld Sacrifice (+1 S for Mutant units)
        if (U.hasDet(uSide, 'Warpmeld Pact') && /Mutant/i.test(u.kw || '')) {
          S.S = (S.S || w.S) + 1;
          S.cw.push(['ok', 'Warpmeld Sacrifice (Warpmeld Pact): +1 Strength for Mutant unit.']);
        }

        // Detachment: Changehost of Deceit — Daemonic Illusions (6" mutual Psyker / Scintillating Legions synergy)
        if (U.hasDet(uSide, 'Changehost of Deceit')) {
          var hasPartner = U.hasFriendlyWithin(u, 6, function (other) {
            return (/Scintillating Legions/i.test(other.kw || '')) !== isDaemon;
          }, ctx, false);
          if (hasPartner) {
            S.r1 = true;
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Daemonic Illusions (Changehost of Deceit): within 6" of Tzeentchian partner (re-roll Hit 1s & [Sustained Hits 1]).']);
          }
        }
      }

      if (tTS) {
        // Rubricae Phalanx — All Is Dust (+1 Save vs Damage 1 attacks)
        if (U.hasDet(tSide, 'Rubricae Phalanx') && /Rubricae/i.test(t.kw || '') && w && String(w.D) === '1') {
          S.cs.push(['ok', 'All Is Dust (Rubricae Phalanx): +1 to Saving Throws against Damage 1 attacks.']);
        }
        // Scarab Occult Terminators — Rites of Coalescence (-1 to Wound when S > T while led by a Psyker)
        if (t.name === 'Scarab Occult Terminators' && t.ldr && S.S != null && R.T != null && S.S > R.T) {
          S.wm -= 1;
          S.cw.push(['ok', 'Rites of Coalescence: -1 to Wound against Scarab Occult Terminators when S > T.']);
        }
        // Sekhetar Robots — Stealth (-1 BS / Benefit of Cover vs ranged)
        if (sh && t.name === 'Sekhetar Robots' && !S.cv && !S.ignoresCover) {
          S.cv = 1;
          S.ch.push(['bad', 'Stealth (Sekhetar Robots): Benefit of Cover (-1 BS) vs ranged attacks.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  // Build base spec, then merge shared Chaos Legion units & Scintillating Legions Daemons
  var spec = {
    name: 'Thousand Sons',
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
    SCOUTS_11E: SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: tsRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  };

  spec = WH.chaosCombined.applyTo(spec, {
    units: [
      'Thousand Sons Sorcerer',
      'Thousand Sons Sorcerer in Terminator Armour',
      'Thousand Sons Daemon Prince',
      'Thousand Sons Daemon Prince with Wings',
      'Chaos Spawn',
      'Thousand Sons Rhino',
      'Thousand Sons Predator Annihilator',
      'Thousand Sons Forgefiend',
      'Thousand Sons Maulerfiend',
      'Thousand Sons Land Raider',
      'Thousand Sons Sorcerer in Terminator Armour',
      'Thousand Sons Forgefiend',
      'Thousand Sons Defiler',
      'Thousand Sons Heldrake'
    ],
    aliases: {
      'Thousand Sons Sorcerer': 'Sorcerer',
      'Thousand Sons Sorcerer in Terminator Armour': 'Sorcerer in Terminator Armour',
      'Thousand Sons Daemon Prince': 'Daemon Prince',
      'Thousand Sons Daemon Prince with Wings': 'Daemon Prince with Wings',
      'Thousand Sons Rhino': 'Chaos Rhino',
      'Thousand Sons Predator Annihilator': 'Chaos Predator Annihilator',
      'Thousand Sons Forgefiend': 'Forgefiend',
      'Thousand Sons Maulerfiend': 'Maulerfiend',
      'Thousand Sons Land Raider': 'Chaos Land Raider',
      'Thousand Sons Sorcerer in Terminator Armour': 'Sorcerer in Terminator Armour',
      'Thousand Sons Forgefiend': 'Forgefiend',
      'Thousand Sons Defiler': 'Defiler',
      'Thousand Sons Heldrake': 'Heldrake'
    },
    addKeywords: 'Tzeentch',
    overrides: {
      'Thousand Sons Sorcerer': { cost: 85 },
      'Thousand Sons Sorcerer in Terminator Armour': { cost: 105 },
      'Thousand Sons Daemon Prince': { cost: 170, kw: 'Monster, Character, Psyker, Chaos, Tzeentch, Daemon' },
      'Thousand Sons Daemon Prince with Wings': { cost: 180, kw: 'Monster, Character, Fly, Psyker, Chaos, Tzeentch, Daemon' },
      'Chaos Spawn': { cost: 65, kw: 'Beast, Mutant, Chaos, Tzeentch' },
      'Thousand Sons Predator Annihilator': { cost: 130 },
      'Thousand Sons Forgefiend': { cost: 140 },
      'Thousand Sons Defiler': { cost: 180 },
      'Thousand Sons Heldrake': { cost: 195 }
    }
  });

  spec = WH.demonsCombined.applyTo(spec, { god: 'Tzeentch' });

  WH.registerFaction('thousandsons', spec);

  U.registerProfiles('thousandsons', 'grand-coven', {
    'grand-coven': {
      label: 'Cabalistic Midboard Sorcery (Grand Coven / Hexwarp Thrallband)',
      preferredDetachments: ['Grand Coven', 'Hexwarp Thrallband'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, transport: 1.25, screen: 1.25, melee: 1.15, artillery: 1.1, aircraft: 0.9 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.45
    },
    'rubricae-warpforge': {
      label: 'Immovable Rubricae & Warpforged Engines (Rubricae Phalanx / Warpforged Cabal)',
      preferredDetachments: ['Rubricae Phalanx', 'Warpforged Cabal'],
      roleWeights: { gunline: 1.6, hybrid: 1.4, transport: 1.35, artillery: 1.2, screen: 1.15, melee: 1.1, aircraft: 0.9 },
      advanceBias: 1.05,
      stageInCover: 1.4,
      objectiveBias: 1.4
    },
    'changehost-warpmeld': {
      label: 'Scintillating Swarm & Warpmeld Rush (Changehost of Deceit / Warpmeld Pact)',
      preferredDetachments: ['Changehost of Deceit', 'Warpmeld Pact'],
      roleWeights: { hybrid: 1.45, screen: 1.45, melee: 1.35, gunline: 1.3, transport: 1.1, artillery: 1.0, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.22,
      objectiveBias: 1.5
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
