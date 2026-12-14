// js/factions/gsc.js
// Warhammer 40,000 (11th Edition) — Genestealer Cults
// Implements Cult Ambush (Resurgence Points & Ambush Markers), Crossfire, Cult Icons & Brood Brothers.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/gsc.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  // 11th Edition Genestealer Cults Detachments (2 DP & 1 DP tiers)
  // TODO(11e-verify): Confirm 11e Faction Pack Detachment Point (DP) costs & supplemental 1 DP detachment names
  var DETS = [
    'Host of Ascension',
    'Biosanctic Broodsurge',
    'Outlander Claw',
    'Xenocreed Congregation',
    'Final Day',
    'Brood Brothers Auxilia',
    'Subterranean Uprising'
  ];

  // TODO(11e-verify): Confirm latest 11e Munitorum Field Manual points across GSC & Brood Brothers units
  var UNITS = [
    // Characters (Cult Leaders, Specialists & Operatives)
    'Patriarch|85|1|Infantry, Character, Psyker, Great Devourer, Synapse, Genestealer Cults|M8 T5 Sv4+ W6 Ld6+ OC1',
    'Primus|75|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W4 Ld6+ OC1',
    'Magus|50|1|Infantry, Character, Psyker, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W4 Ld6+ OC1',
    'Acolyte Iconward|50|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T4 Sv5+ W3 Ld6+ OC1',
    'Abominant|95|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T5 Sv5+ W5 Ld6+ OC1',
    'Biophagus|50|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Benefictus|70|1|Infantry, Character, Psyker, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Clamavus|50|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Locus|45|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Nexos|60|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Kelermorph|60|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Reductus Saboteur|65|1|Infantry, Character, Grenades, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Sanctus|50|1|Infantry, Character, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Jackal Alphus|55|1|Mounted, Character, Great Devourer, Genestealer Cults|M12 T4 Sv4+ W4 Ld6+ OC1',

    // Battleline
    'Acolyte Hybrids with Autopistols|65|5|Infantry, Battleline, Grenades, Cult Ambush, Great Devourer, Genestealer Cults|M6 T4 Sv5+ W1 Ld7+ OC2',
    'Acolyte Hybrids with Hand Flamers|70|5|Infantry, Battleline, Grenades, Cult Ambush, Great Devourer, Genestealer Cults|M6 T4 Sv5+ W1 Ld7+ OC2',
    'Neophyte Hybrids|65|10|Infantry, Battleline, Grenades, Cult Ambush, Great Devourer, Genestealer Cults|M6 T3 Sv5+ W1 Ld7+ OC2',

    // Elite Infantry & Mounted
    'Hybrid Metamorphs|80|5|Infantry, Grenades, Cult Ambush, Great Devourer, Genestealer Cults|M6 T4 Sv5+ W1 Ld7+ OC1',
    'Aberrants|135|5|Infantry, Cult Ambush, Great Devourer, Genestealer Cults|M6 T6 Sv5+ W3 Ld7+ OC1',
    'Purestrain Genestealers|80|5|Infantry, Cult Ambush, Great Devourer, Genestealer Cults|M8 T4 Sv5+ W2 Ld7+ OC1',
    'Atalan Jackals|80|5|Mounted, Grenades, Cult Ambush, Great Devourer, Genestealer Cults|M12 T4 Sv4+ W2 Ld7+ OC1',

    // Vehicles & Transports
    'Achilles Ridgerunners|85|1|Vehicle, Great Devourer, Genestealer Cults|M12 T7 Sv3+ W8 Ld7+ OC3',
    'Goliath Truck|85|1|Vehicle, Transport, Dedicated Transport, Great Devourer, Genestealer Cults|M12 T9 Sv3+ W10 Ld7+ OC2',
    'Goliath Rockgrinder|120|1|Vehicle, Transport, Great Devourer, Genestealer Cults|M12 T10 Sv3+ W10 Ld7+ OC3',

    // Brood Brothers Auxilia (Integrated Astra Militarum Regiment & Squadron Allies)
    'Brood Brothers Shock Troops|60|10|Infantry, Grenades, Brood Brothers, Genestealer Cults|M6 T3 Sv5+ W1 Ld7+ OC2',
    'Brood Brothers Scout Sentinels|55|1|Vehicle, Walker, Smoke, Brood Brothers, Genestealer Cults|M10 T7 Sv3+ W7 Ld7+ OC2',
    'Brood Brothers Chimera|85|1|Vehicle, Transport, Dedicated Transport, Smoke, Brood Brothers, Genestealer Cults|M10 T9 Sv3+ W11 Ld7+ OC2',
    'Brood Brothers Hellhound|125|1|Vehicle, Smoke, Brood Brothers, Genestealer Cults|M10 T10 Sv2+ W11 Ld7+ OC3',
    'Brood Brothers Leman Russ|175|1|Vehicle, Smoke, Brood Brothers, Genestealer Cults|M10 T11 Sv2+ W13 Ld7+ OC3'
  ];

  var WEAPONS = {
    'Patriarch': [
      { n: 'Patriarch\u2019s claws', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '2', kw: 'DW TL' }
    ],
    'Primus': [
      { n: 'Scoped needle pistol', t: 'r', R: 12, A: '1', k: 2, S: 2, AP: -1, D: '1', kw: 'AT2 PIS PREC' },
      { n: 'Cult bonesword', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -2, D: '2', kw: '' },
      { n: 'Toxin injector claw', t: 'm', R: 0, A: '2', k: 2, S: 4, AP: -1, D: '1', kw: 'AT2 Extra Attacks' }
    ],
    'Magus': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Magus stave', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Acolyte Iconward': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Cult claws', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Abominant': [
      { n: 'Power sledgehammer', t: 'm', R: 0, A: '3', k: 3, S: 12, AP: -2, D: 'D6+1', kw: '' }
    ],
    'Biophagus': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Chemical vials', t: 'r', R: 6, A: '1', k: 3, S: 2, AP: -1, D: '2', kw: 'AT2' },
      { n: 'Injector goad', t: 'm', R: 0, A: '2', k: 3, S: 2, AP: 0, D: 'D3', kw: 'AT2' }
    ],
    'Benefictus': [
      { n: 'Psionic Cascade (Focused)', t: 'r', R: 18, A: '2', k: 3, S: 12, AP: -3, D: 'D6+1', kw: 'HZ, Ignores Cover, LH, Psychic' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Clamavus': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Locus': [
      { n: 'Locus blades', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '2', kw: 'PREC' }
    ],
    'Nexos': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Kelermorph': [
      { n: 'Liberator autostubs', t: 'r', R: 12, A: '6', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS, PREC, SH D3' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Reductus Saboteur': [
      { n: 'Remote explosives', t: 'r', R: 24, A: 'D6+3', k: 3, S: 5, AP: 0, D: '1', kw: 'BL, IND' },
      { n: 'Demolition charges', t: 'r', R: 6, A: 'D6', k: 2, S: 9, AP: -2, D: '2', kw: 'Assault, BL' },
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Sanctus': [
      { n: 'Sanctus bio-dagger', t: 'm', R: 0, A: '6', k: 2, S: 4, AP: -2, D: '2', kw: 'Anti-Psyker 2+, PREC' }
    ],
    'Jackal Alphus': [
      { n: 'Cult sniper rifle', t: 'r', R: 36, A: '1', k: 2, S: 5, AP: -2, D: '3', kw: 'HV, PREC' },
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Acolyte Hybrids with Autopistols': [
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Cult claws and knife', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Acolyte Hybrids with Hand Flamers': [
      { n: 'Hand flamer', t: 'r', R: 12, A: 'D6', k: null, S: 3, AP: 0, D: '1', kw: 'PIS, Torrent, Ignores Cover' },
      { n: 'Cult claws and knife', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Neophyte Hybrids': [
      { n: 'Hybrid firearm', t: 'r', R: 24, A: '2', k: 4, S: 3, AP: 0, D: '1', kw: 'RF' },
      { n: 'Autopistol', t: 'r', R: 12, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Hybrid Metamorphs': [
      { n: 'Hand flamer', t: 'r', R: 12, A: 'D6', k: null, S: 3, AP: 0, D: '1', kw: 'PIS, Torrent, Ignores Cover' },
      { n: 'Metamorph mutations (Strike)', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Aberrants': [
      { n: 'Heavy power weapon', t: 'm', R: 0, A: '3', k: 3, S: 7, AP: -2, D: '2', kw: '' }
    ],
    'Purestrain Genestealers': [
      { n: 'Cult claws and talons', t: 'm', R: 0, A: '4', k: 2, S: 4, AP: -2, D: '1', kw: '' }
    ],
    'Atalan Jackals': [
      { n: 'Atalan small arms', t: 'r', R: 12, A: '2', k: 4, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Atalan power weapon', t: 'm', R: 0, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Achilles Ridgerunners': [
      { n: 'Heavy mining laser', t: 'r', R: 36, A: 'D3', k: 3, S: 12, AP: -3, D: 'D6+1', kw: 'BL' },
      { n: 'Twin heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3, TL' },
      { n: 'Armoured hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Goliath Truck': [
      { n: 'Heavy stubber', t: 'r', R: 36, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: 'RF 3' },
      { n: 'Twin autocannon', t: 'r', R: 48, A: '2', k: 4, S: 9, AP: -1, D: '3', kw: 'TL' },
      { n: 'Demolition charge cache', t: 'r', R: 6, A: 'D6', k: 4, S: 9, AP: -2, D: '2', kw: 'Assault, BL' },
      { n: 'Goliath wheels', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Goliath Rockgrinder': [
      { n: 'Heavy mining laser', t: 'r', R: 36, A: 'D3', k: 4, S: 12, AP: -3, D: 'D6+1', kw: 'BL' },
      { n: 'Heavy stubber', t: 'r', R: 36, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: 'RF 3' },
      { n: 'Demolition charge cache', t: 'r', R: 6, A: 'D6', k: 4, S: 9, AP: -2, D: '2', kw: 'Assault, BL' },
      { n: 'Drilldozer blade', t: 'm', R: 0, A: '6', k: 3, S: 10, AP: -2, D: '2', kw: '' }
    ],
    'Brood Brothers Shock Troops': [
      { n: 'Lasgun', t: 'r', R: 24, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: 'RF' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Brood Brothers Scout Sentinels': [
      { n: 'Lascannon', t: 'r', R: 48, A: '1', k: 4, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Hunter-killer missile (One Shot)', t: 'r', R: 48, A: '1', k: 4, S: 14, AP: -3, D: 'D6', kw: '' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Brood Brothers Chimera': [
      { n: 'Multi-laser', t: 'r', R: 36, A: '4', k: 4, S: 6, AP: 0, D: '1', kw: '' },
      { n: 'Heavy bolter', t: 'r', R: 36, A: '3', k: 4, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Lasgun array', t: 'r', R: 24, A: '6', k: 4, S: 3, AP: 0, D: '1', kw: 'RF 6' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Brood Brothers Hellhound': [
      { n: 'Inferno cannon', t: 'r', R: 18, A: '2D6', k: null, S: 6, AP: -2, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Brood Brothers Leman Russ': [
      { n: 'Leman Russ battle cannon', t: 'r', R: 48, A: 'D6+3', k: 4, S: 10, AP: -1, D: '3', kw: 'BL' },
      { n: 'Lascannon', t: 'r', R: 48, A: '1', k: 4, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Heavy bolters (x2)', t: 'r', R: 36, A: '6', k: 4, S: 5, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '6', k: 4, S: 7, AP: 0, D: '1', kw: '' }
    ]
  };

  var INVL = {
    'Patriarch': 4,
    'Primus': 5,
    'Magus': 5,
    'Benefictus': 5,
    'Locus': 4,
    'Kelermorph': 5,
    'Sanctus': 5,
    'Purestrain Genestealers': 5
  };

  var AB = {
    'Patriarch': [
      'Infiltrators. Might from Beyond: while leading Purestrain Genestealers, melee weapons in that unit gain [Devastating Wounds].',
      'Cosmic Horror: once per battle in your Command phase, all enemy units within 6" must take a Battle-shock test.'
    ],
    'Primus': [
      'Cult Demagogue: while leading a unit, models in that unit re-roll Hit rolls.',
      'Decoys and Misdirection: redeploy up to 3 Genestealer Cults units before battle begins.'
    ],
    'Magus': [
      'Spiritual Leader: models in attached unit have Feel No Pain 5+ against Psychic Attacks and Mortal Wounds.',
      'Mind Control (Psychic): 1 enemy unit within 18" suffers -1 to Hit rolls until your next Command phase.'
    ],
    'Acolyte Iconward': [
      'Nexus of Devotion: while leading a unit, models in that unit have Feel No Pain 5+ (or 4+ once per battle for a phase).'
    ],
    'Abominant': [
      'Feel No Pain 5+. The Chosen One: while leading Aberrants, melee weapons in that unit gain [Sustained Hits 1].'
    ],
    'Biophagus': [
      'Feel No Pain 5+. Biological Warfare: while leading a unit, melee weapons in that unit gain [Lethal Hits]; once per battle, add +1 to melee Wound rolls against Infantry.'
    ],
    'Benefictus': [
      'Psionic Shield & Focal Point: while leading a unit, ranged weapons equipped by models in that unit gain [Lethal Hits].'
    ],
    'Clamavus': [
      'Scrambler Array: enemy Reserves cannot be set up within 12" of this model.',
      'Voice of New Truths: in your Command phase, 1 enemy unit within 12" must take a Battle-shock test at -1.'
    ],
    'Locus': [
      'Sudden Strikes: while leading a unit, models in that unit have the Fights First ability.'
    ],
    'Nexos': [
      'Battlefield Analysis: once per battle round, reduce the CP cost of a Stratagem targeting this model\u2019s unit by 1 CP.'
    ],
    'Kelermorph': [
      'Deep Strike, Lone Operative. Gunslinger: reactive shoot/move when enemies close within 12"; enemies hit take Battle-shock tests.'
    ],
    'Reductus Saboteur': [
      'Infiltrators, Lone Operative, Stealth. Planted Explosives: once per battle when an enemy ends a move within 9", roll D3+3 Mortal Wounds (on 2+).'
    ],
    'Sanctus': [
      'Infiltrators, Lone Operative, Stealth. Creeping Shadow: assassinates enemy Psykers and Characters.'
    ],
    'Jackal Alphus': [
      'Scouts 9", Stealth. Priority Target: after hitting an enemy with Cult Sniper Rifle, friendly Genestealer Cults ranged attacks re-roll Hit rolls of 1 against that target this phase.'
    ],
    'Acolyte Hybrids with Autopistols': [
      'Deep Strike, Cult Ambush (2 RP / 4 RP). Vile Insurrectionists: roll 1D6 on controlled Objectives in your Command phase (4+ = +1 CP, max +1 CP/round).',
      'Cult Icon (wargear): return up to D3 destroyed models in your Command phase.'
    ],
    'Acolyte Hybrids with Hand Flamers': [
      'Deep Strike, Cult Ambush (2 RP / 4 RP). Industrialised Destruction: re-roll Wound rolls of 1 (re-roll ALL Wound rolls against targets within range of an Objective).',
      'Cult Icon (wargear): return up to D3 destroyed models in your Command phase.'
    ],
    'Neophyte Hybrids': [
      'Deep Strike, Cult Ambush (3 RP / 5 RP). Guerilla Revolutionaries: sticky objectives (Objectives remain secured after moving away).',
      'Cult Icon (wargear): return up to 3 destroyed models in your Command phase.'
    ],
    'Hybrid Metamorphs': [
      'Scouts 6", Feel No Pain 5+, Cult Ambush (2 RP / 4 RP). Brood Surge: reactive D6" move toward enemies after losing models to shooting.',
      'Cult Icon (wargear): return up to D3 destroyed models in your Command phase.'
    ],
    'Aberrants': [
      'Feel No Pain 5+, Cult Ambush (4 RP / 8 RP). Hulking Bodyguards: while a Character leads this unit, incoming attacks with S > T subtract 1 from the Wound roll.'
    ],
    'Purestrain Genestealers': [
      'Deep Strike, Infiltrators, Cult Ambush (2 RP / 4 RP). Swift and Deadly: eligible to declare a Charge in a turn in which this unit Advanced.'
    ],
    'Atalan Jackals': [
      'Scouts 9", Stealth, Cult Ambush (2 RP / 4 RP). Demolition Run: after ending a Normal move within 6" of an enemy, roll 1D6 per model (4+ = 1 MW).'
    ],
    'Achilles Ridgerunners': [
      'Scouts 9" (Scout Flare Launcher). Crossfire: after hitting an enemy unit in Shooting, improve the AP of all other friendly Genestealer Cults attacks against that target by 1 (and strip Cover with Spotter) until end of phase!'
    ],
    'Goliath Truck': [
      'Carries 12 Genestealer Cults Infantry models (Aberrants take 2 slots). Firing Deck 12.',
      'Fire Support: units disembarking this turn re-roll Wound rolls against an enemy hit by this Transport!'
    ],
    'Goliath Rockgrinder': [
      'Carries 6 Genestealer Cults Infantry models (Aberrants take 2 slots). Firing Deck 6.',
      'Grinding Clearance: after finishing a Charge move, roll 6D6 against an engaged enemy (4+ = 1 Mortal Wound).'
    ],
    'Brood Brothers Shock Troops': [
      'Shock Troops: sticky objectives on controlled markers.'
    ],
    'Brood Brothers Scout Sentinels': [
      'Scouts 9". Daring Recon: mark 1 visible enemy within 18" to re-roll Hit rolls of 1 for Brood Brothers.'
    ],
    'Brood Brothers Chimera': [
      'Carries 12 Brood Brothers Infantry models. Firing Deck 2.'
    ],
    'Brood Brothers Hellhound': [
      'Flush Them Out: enemy hit by Inferno Cannon loses Benefit of Cover this phase.'
    ],
    'Brood Brothers Leman Russ': [
      'Linebreaker: heavy Astra Militarum battle tank supporting the Cult uprising.'
    ]
  };

  var DB = {
    'Host of Ascension': 'A Perfect Ambush (2 DP): Each time a friendly Genestealer Cults unit is set up from Reserves (Deep Strike / Cult Ambush) or disembarks from a Transport, until end of turn its weapons gain [Sustained Hits 1] and [Ignores Cover].',
    'Biosanctic Broodsurge': 'Biomorph Adaptation (2 DP): Friendly Aberrants, Purestrain Genestealers, Patriarch, Abominant, and Biophagus units add +1 to Charge rolls, and add +1 to melee weapon Attacks on a turn in which they Charge.',
    'Outlander Claw': 'Rapid Takeover (2 DP): Atalan Jackals gain Battleline and sticky objectives; friendly Mounted and Vehicle units double their Objective Control characteristic (x2 OC).',
    'Xenocreed Congregation': 'Unquestioning Fanaticism (2 DP): Friendly Character-led Genestealer Cults Infantry units can re-roll Advance and Charge rolls, and add +1 to melee Hit rolls when led by a Magus, Primus, or Acolyte Iconward.',
    'Final Day': 'Psionic Parasitism (2 DP): Friendly Genestealer Cults units add +1 to Hit rolls against enemy units within 6" of friendly Patriarch or Purestrain Genestealers units.',
    'Brood Brothers Auxilia': 'Integrated Tactics (1 DP): Brood Brothers Shock Troops gain Battleline; when a Brood Brothers unit shoots an enemy within 18", other friendly Genestealer Cults ranged attacks add +1 to Hit rolls against that target this phase.',
    'Subterranean Uprising': 'From Every Shadow (1 DP): Friendly Cult Ambush Infantry units gain Stealth in Battle Round 1 and re-roll Hit rolls of 1 against enemies on Objectives.'
  };

  var DET = {
    'Host of Ascension': 'A Perfect Ambush',
    'Biosanctic Broodsurge': 'Biomorph Adaptation',
    'Outlander Claw': 'Rapid Takeover',
    'Xenocreed Congregation': 'Unquestioning Fanaticism',
    'Final Day': 'Psionic Parasitism',
    'Brood Brothers Auxilia': 'Integrated Tactics',
    'Subterranean Uprising': 'From Every Shadow'
  };

  // TODO(11e-verify): Confirm 11e Detachment Point (DP) costs across all 7 Genestealer Cults detachments
  var DPC = {
    'Host of Ascension': 2,
    'Biosanctic Broodsurge': 2,
    'Outlander Claw': 2,
    'Xenocreed Congregation': 2,
    'Final Day': 2,
    'Brood Brothers Auxilia': 1,
    'Subterranean Uprising': 1
  };

  var BODYGUARD_CORE = [
    'Acolyte Hybrids with Autopistols',
    'Acolyte Hybrids with Hand Flamers',
    'Neophyte Hybrids',
    'Hybrid Metamorphs'
  ];

  var EPIC = {
    'Patriarch': ['Purestrain Genestealers'],
    'Primus': BODYGUARD_CORE.slice(),
    'Magus': BODYGUARD_CORE.slice(),
    'Acolyte Iconward': BODYGUARD_CORE.slice(),
    'Abominant': ['Aberrants'],
    'Biophagus': BODYGUARD_CORE.concat(['Aberrants']),
    'Benefictus': BODYGUARD_CORE.slice(),
    'Clamavus': BODYGUARD_CORE.slice(),
    'Locus': BODYGUARD_CORE.slice(),
    'Nexos': BODYGUARD_CORE.slice(),
    'Kelermorph': [],
    'Reductus Saboteur': [],
    'Sanctus': [],
    'Jackal Alphus': ['Atalan Jackals']
  };

  var MAXM = {
    'Acolyte Hybrids with Autopistols': 2,
    'Acolyte Hybrids with Hand Flamers': 2,
    'Neophyte Hybrids': 2,
    'Hybrid Metamorphs': 2,
    'Aberrants': 2,
    'Purestrain Genestealers': 2,
    'Atalan Jackals': 2,
    'Achilles Ridgerunners': 2
  };

  var SZ = {
    'Acolyte Hybrids with Autopistols': [[5, 65], [10, 130]],
    'Acolyte Hybrids with Hand Flamers': [[5, 70], [10, 140]],
    'Neophyte Hybrids': [[10, 65], [20, 145]],
    'Hybrid Metamorphs': [[5, 80], [10, 160]],
    'Aberrants': [[5, 135], [10, 300]],
    'Purestrain Genestealers': [[5, 80], [10, 150]],
    'Atalan Jackals': [[5, 80], [10, 160]],
    'Achilles Ridgerunners': [[1, 85], [2, 170]]
  };

  var ALT = {
    'Sanctus': {
      sq: [
        {
          n: 'Sanctus Cult Sniper Rifle (36" Anti-Psyker 2+ Precision)',
          rep: ['Sanctus bio-dagger'],
          w: [
            'Sanctus sniper rifle|r|36|1|2|4|-2|3|Anti-Psyker 2+, HV, PREC',
            'Close combat weapon|m||3|2|3|0|1|'
          ]
        }
      ]
    },
    'Acolyte Hybrids with Autopistols': {
      md: [
        {
          g: 'Heavy Mining Tools (up to 3 per 5 models)',
          cap: 3,
          o: [
            { n: 'Heavy mining tool', slot: 'rm', w: ['Heavy mining tool|m||2|3|5|-2|3|Anti-Monster 4+, Anti-Vehicle 4+'] }
          ]
        },
        {
          g: 'Cult Icon (+0 pts)',
          cap: 1,
          o: [{ n: 'Cult Icon', slot: 'x', w: [] }]
        }
      ]
    },
    'Acolyte Hybrids with Hand Flamers': {
      md: [
        {
          g: 'Demolition Charges (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Demolition charges', slot: 'r', w: ['Demolition charges|r|6|D6|5|9|-2|2|Assault, BL, HZ'] }
          ]
        },
        {
          g: 'Cult Icon (+0 pts)',
          cap: 1,
          o: [{ n: 'Cult Icon', slot: 'x', w: [] }]
        }
      ]
    },
    'Neophyte Hybrids': {
      md: [
        {
          g: 'Heavy Weapons (up to 2 per 10 models)',
          cap: 2,
          o: [
            { n: 'Mining laser', slot: 'r', w: ['Mining laser|r|24|1|5|12|-3|D6+1|HV'] },
            { n: 'Seismic cannon', slot: 'r', w: ['Seismic cannon|r|24|6|5|6|-1|D3|HV, RF 2'] },
            { n: 'Heavy stubber', slot: 'r', w: ['Heavy stubber|r|36|3|5|4|0|1|HV, RF 3'] }
          ]
        },
        {
          g: 'Special Weapons (up to 2 per 10 models)',
          cap: 2,
          o: [
            { n: 'Grenade launcher (Krak)', slot: 'r', w: ['Grenade launcher (Krak)|r|24|1|4|9|-2|D3|'] },
            { n: 'Webber', slot: 'r', w: ['Webber|r|12|D6|?|2|0|1|Assault, DW, Torrent'] },
            { n: 'Flamer', slot: 'r', w: ['Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Cult Icon (+0 pts)',
          cap: 1,
          o: [{ n: 'Cult Icon', slot: 'x', w: [] }]
        }
      ]
    },
    'Hybrid Metamorphs': {
      sq: [
        {
          n: 'Metamorph mutations (Sweep melee profile)',
          rep: ['Metamorph mutations (Strike)'],
          w: ['Metamorph mutations (Sweep)|m||5|3|4|-1|1|']
        }
      ],
      md: [
        {
          g: 'Cult Icon (+0 pts)',
          cap: 1,
          o: [{ n: 'Cult Icon', slot: 'x', w: [] }]
        }
      ]
    },
    'Atalan Jackals': {
      md: [
        {
          g: 'Wolfquad Heavy Weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Mining laser', slot: 'r', w: ['Mining laser|r|24|1|4|12|-3|D6+1|'] },
            { n: 'Atalan incinerator', slot: 'r', w: ['Atalan incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Achilles Ridgerunners': {
      sq: [
        {
          n: 'Heavy mortar (48" Indirect Crossfire)',
          rep: ['Heavy mining laser'],
          w: ['Heavy mortar|r|48|D6+3|3|6|0|1|BL, IND']
        },
        {
          n: 'Achilles missile launcher',
          rep: ['Heavy mining laser'],
          w: ['Achilles missile launcher|r|36|3|3|9|-2|3|']
        }
      ]
    },
    'Goliath Rockgrinder': {
      sq: [
        {
          n: 'Clearance incinerator (2D6 Torrent S6 AP-1)',
          rep: ['Heavy mining laser'],
          w: ['Clearance incinerator|r|12|2D6|?|6|-1|1|Torrent, Ignores Cover']
        },
        {
          n: 'Heavy seismic cannon',
          rep: ['Heavy mining laser'],
          w: ['Heavy seismic cannon|r|24|6|4|8|-2|D3|RF 2']
        }
      ]
    },
    'Brood Brothers Shock Troops': {
      md: [
        {
          g: 'Special Weapons (up to 2 per 10 models)',
          cap: 2,
          o: [
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|4|8|-3|2|RF, HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|4|9|-4|D6|Melta 2'] }
          ]
        }
      ]
    },
    'Brood Brothers Leman Russ': {
      sq: [
        {
          n: 'Exterminator autocannon (48" Twin-linked)',
          rep: ['Leman Russ battle cannon'],
          w: ['Exterminator autocannon|r|48|4|4|9|-1|3|RF 4, TL']
        },
        {
          n: 'Demolisher battle cannon (24" S14 AP-3 D6)',
          rep: ['Leman Russ battle cannon'],
          w: ['Demolisher battle cannon|r|24|D6+3|4|14|-3|D6|BL']
        }
      ]
    }
  };

  var CAP = {
    'Goliath Truck': 12,
    'Goliath Rockgrinder': 6,
    'Brood Brothers Chimera': 12
  };

  var FDECK = {
    'Goliath Truck': 12,
    'Goliath Rockgrinder': 6,
    'Brood Brothers Chimera': 2
  };

  var V_DIM = {
    'Achilles Ridgerunners': { l: 4.5, w: 2.8 },
    'Goliath Truck': { l: 5.2, w: 3.3 },
    'Goliath Rockgrinder': { l: 5.6, w: 3.5 },
    'Brood Brothers Chimera': { l: 4.6, w: 3.4 },
    'Brood Brothers Hellhound': { l: 4.6, w: 3.4 },
    'Brood Brothers Leman Russ': { l: 4.8, w: 4.0 }
  };

  var DEEP_STRIKE = [
    'Kelermorph',
    'Acolyte Hybrids with Autopistols',
    'Acolyte Hybrids with Hand Flamers',
    'Neophyte Hybrids',
    'Purestrain Genestealers'
  ];

  var INFILTRATORS = [
    'Patriarch',
    'Reductus Saboteur',
    'Sanctus',
    'Purestrain Genestealers'
  ];

  var SCOUTS = {
    'Jackal Alphus': 9,
    'Hybrid Metamorphs': 6,
    'Atalan Jackals': 9,
    'Achilles Ridgerunners': 9,
    'Brood Brothers Scout Sentinels': 9
  };

  var FNP = {
    'Abominant': 5,
    'Biophagus': 5,
    'Hybrid Metamorphs': 5,
    'Aberrants': 5
  };

  var ROLES = {
    screen: ['Neophyte Hybrids', 'Brood Brothers Shock Troops', 'Atalan Jackals', 'Brood Brothers Scout Sentinels'],
    artillery: [],
    gunline: [
      'Benefictus', 'Kelermorph', 'Reductus Saboteur', 'Jackal Alphus',
      'Acolyte Hybrids with Hand Flamers', 'Achilles Ridgerunners',
      'Brood Brothers Hellhound', 'Brood Brothers Leman Russ'
    ]
  };

  var AI_ROLE = {
    'Patriarch': 'melee',
    'Primus': 'hybrid',
    'Magus': 'gunline',
    'Acolyte Iconward': 'hybrid',
    'Abominant': 'melee',
    'Biophagus': 'melee',
    'Benefictus': 'gunline',
    'Clamavus': 'gunline',
    'Locus': 'melee',
    'Nexos': 'hybrid',
    'Kelermorph': 'gunline',
    'Reductus Saboteur': 'gunline',
    'Sanctus': 'melee',
    'Jackal Alphus': 'gunline',
    'Acolyte Hybrids with Autopistols': 'melee',
    'Acolyte Hybrids with Hand Flamers': 'gunline',
    'Neophyte Hybrids': 'gunline',
    'Hybrid Metamorphs': 'melee',
    'Aberrants': 'melee',
    'Purestrain Genestealers': 'melee',
    'Atalan Jackals': 'screen',
    'Achilles Ridgerunners': 'gunline',
    'Goliath Truck': 'transport',
    'Goliath Rockgrinder': 'hybrid',
    'Brood Brothers Shock Troops': 'screen',
    'Brood Brothers Scout Sentinels': 'screen',
    'Brood Brothers Chimera': 'transport',
    'Brood Brothers Hellhound': 'gunline',
    'Brood Brothers Leman Russ': 'gunline'
  };

  var ARMYRULE = {
    t: 'Cult Ambush (Resurgence Points)',
    d: 'Start the battle with a pool of Resurgence Points (4 at 500 pts, 6 at 1000 pts, 10 at 2000 pts). When a friendly Cult Ambush unit is destroyed, spend Resurgence Points to place a new identical bodyguard unit at full Starting Strength into Cult Ambush (Strategic Reserves with Deep Strike).',
    l: [
      ['2 RP (4 RP Reinforced)', 'Purestrain Genestealers, Acolyte Hybrids (Autopistols / Hand Flamers), Hybrid Metamorphs, Atalan Jackals.'],
      ['3 RP (5 RP Reinforced)', 'Neophyte Hybrids (10 models = 3 RP, 20 models = 5 RP).'],
      ['4 RP (8 RP Reinforced)', 'Aberrants (5 models = 4 RP, 10 models = 8 RP).']
    ]
  };

  /* ---- Cult Ambush Resurgence Points & Respawn Helpers ---- */

  function gscRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Brood Brothers Scout Sentinels') return 1.57; // 80mm
    if (n === 'Patriarch') return 0.98; // 50mm
    if (n === 'Abominant' || n === 'Aberrants') return 0.79; // 40mm
    if (/Mounted/i.test(kw || '')) return 1.18; // 60x35mm oval ~ 1.18
    if (/^(Neophyte Hybrids|Brood Brothers Shock Troops)$/.test(n)) return 0.50; // 25mm
    return 0.63; // 32mm Acolytes, Metamorphs, Purestrains, Characters
  }

  // TODO(11e-verify): Confirm 500pt sub-Incursion Resurgence Point pool scaling (Incursion=6 RP, Strike Force=10 RP, Onslaught=14 RP)
  function getStartingResurgencePoints(ctx) {
    var pts = (ctx && ctx.cfg && +ctx.cfg.points) || 1000;
    if (pts >= 3000) return 14;
    if (pts >= 2000) return 10;
    if (pts >= 1000) return 6;
    return 4;
  }

  // TODO(11e-verify): Confirm exact Resurgence Point costs per unit & reinforced size in latest 11e Faction Pack
  var RESURGENCE_COST = {
    'Purestrain Genestealers': [2, 4],
    'Acolyte Hybrids with Autopistols': [2, 4],
    'Acolyte Hybrids with Hand Flamers': [2, 4],
    'Hybrid Metamorphs': [2, 4],
    'Atalan Jackals': [2, 4],
    'Neophyte Hybrids': [3, 5],
    'Aberrants': [4, 8]
  };

  function getResurgenceCost(u) {
    if (!u || !RESURGENCE_COST[u.name]) return null;
    var pair = RESURGENCE_COST[u.name];
    return (u.mult && u.mult >= 2) ? pair[1] : pair[0];
  }

  function canRespawnCultAmbush(u, side, ctx) {
    if (!u) return false;
    var cost = getResurgenceCost(u);
    if (cost == null) return false;
    var isDead = u.status === 'destroyed' || !(u.models && u.models.length);
    if (!isDead) return false;
    var rp = side && side.gscRp != null ? side.gscRp : getStartingResurgencePoints(ctx);
    return rp >= cost;
  }

  function buildRespawnedCultUnit(u) {
    var bgKw = u.bgk || (u.kw || '').replace(/,\s*(Character|Psyker|Synapse)/gi, '');
    if (!/\bCult Ambush\b/i.test(bgKw)) bgKw = bgKw + ', Cult Ambush';
    var mult = u.mult || 1;
    var szEntry = SZ[u.name] && SZ[u.name][mult - 1];
    var bgN = szEntry ? szEntry[0] : Math.max(1, (u.initN || u.n || 5) - (u.ln || 0));
    var bgCost = szEntry ? szEntry[1] : u.cost;
    var wMatch = /W(\d+)/.exec(u.stats || '');
    var maxW = wMatch ? +wMatch[1] : 1;
    var rad = gscRadius(bgKw, u.name);

    var bgWps = (u.wps || []).filter(function (w) { return w.own !== 'ld'; });
    var A = (WH.data && WH.data.ALT && WH.data.ALT[u.name]) || ALT[u.name] || {};
    var specTags = new Set();
    (A.md || []).forEach(function (g) {
      (g.o || []).forEach(function (o) {
        if (o.slot === 'x') return;
        (o.w || []).forEach(function (ws) {
          var pw = WH.PW ? WH.PW(ws) : null;
          if (pw) specTags.add(pw.n + '|' + pw.t);
        });
      });
    });

    var defaultTags = bgWps
      .map(function (w) { return w.tag || (w.n + '|' + w.t); })
      .filter(function (t) { return !specTags.has(t); });

    var models = Array.from({ length: bgN }, function (_, j) {
      return {
        id: u.id + '-ca' + ((u.cultAmbushCount || 0) + 1) + '-m' + j,
        n: bgN > 1 ? (u.name + ' ' + (j + 1)) : u.name,
        j: j,
        placed: false,
        x: 0,
        y: 0,
        r: rad,
        w: maxW,
        mx: maxW,
        wpn: defaultTags.slice()
      };
    });

    var c0 = 0;
    (A.md || []).forEach(function (g) {
      var left = g.cap * mult;
      (g.o || []).forEach(function (o) {
        if (o.slot === 'x') return;
        var cnt = Math.min((u.spec || {})[o.n] || 0, left);
        left -= cnt;
        var wsTags = (o.w || []).map(function (ws) {
          var pw = WH.PW ? WH.PW(ws) : null;
          return pw ? (pw.n + '|' + pw.t) : '';
        }).filter(Boolean);
        for (var i = 0; i < cnt && c0 < bgN; i++, c0++) {
          models[c0].wpn = models[c0].wpn
            .filter(function (t) { return !(o.slot === 'rm' ? /\|[rm]$/.test(t) : t.slice(-2) === ('|' + o.slot)); })
            .concat(wsTags);
        }
      });
    });

    var baseLabel = String(u.label || u.name).split(' + ')[0];

    return Object.assign({}, u, {
      ldr: null,
      ldk: '',
      lst: '',
      llab: '',
      ln: 0,
      kw: bgKw,
      n: bgN,
      initN: bgN,
      cost: bgCost,
      label: baseLabel,
      wps: bgWps,
      models: models,
      status: 'reserves',
      repositioned: true,
      cultAmbushReady: true,
      cultAmbushCount: (u.cultAmbushCount || 0) + 1,
      bs: false,
      tested: false,
      tr: null,
      mv: null,
      shot: [],
      selectedToShoot: false,
      chg: false,
      cd: false,
      fought: false,
      pi: false,
      cl: false,
      plundered: false
    });
  }

  function hasCultIcon(u) {
    return !!(u && u.spec && u.spec['Cult Icon'] > 0);
  }

  function anyNexosUsedStratThisRound(pIdx, round, ctx) {
    var su = (ctx && ctx.su) || {};
    var units = (ctx && ctx.units) || [];
    var nxIds = units
      .filter(function (z) { return z && z.p === pIdx && (z.name === 'Nexos' || z.ldr === 'Nexos'); })
      .map(function (z) { return z.id; });
    if (!nxIds.length) return false;
    var prefix = pIdx + '|' + round + '|';
    return Object.keys(su).some(function (k) {
      if (k.indexOf(prefix) !== 0) return false;
      return nxIds.some(function (nid) { return k.slice(-('|U|' + nid).length) === ('|U|' + nid); });
    });
  }

  function disembarkedThisTurn(u, ctx) {
    if (!u) return false;
    var r = U.roundOf(ctx);
    var idx = (ctx && (ctx.idx != null ? ctx.idx : (ctx.bt && ctx.bt.idx))) || 0;
    var tn = r * 2 + idx;
    return !!(u.dis || (u.dt != null && u.dt === tn) || (u.mv && /Disembark/i.test(u.mv.type || '')));
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    getStartingResurgencePoints: getStartingResurgencePoints,
    getResurgenceCost: getResurgenceCost,
    canRespawnCultAmbush: canRespawnCultAmbush,
    buildRespawnedCultUnit: buildRespawnedCultUnit,
    hasCultIcon: hasCultIcon,

    // Cult Ambush respawned units (Aberrants, Metamorphs, Jackals) arrive via Cult Ambush Deep Strike!
    hasDeepStrike: function (u) {
      return !!(u && (u.cultAmbushReady || /\bCult Ambush\b/i.test(u.kw || '')));
    },

    // Host of Ascension Tunnel Crawlers (>6" Deep Strike) when unit or army triggers Tunnel Crawlers
    deepStrikeMinDist: function (x, y, Q, r, u, ctx) {
      if (!u || !ctx) return 8;
      var side = ctx.arm && ctx.arm[u.p];
      var tNo = U.tNo(ctx);
      if (U.isFaction(side, 'gsc') && (u.tunnelCrawlersTurn === tNo || (side && side.tunnelCrawlersTurn === tNo))) {
        return 6;
      }
      return 8;
    },

    onChargeMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'gsc')) return 0;
      if (U.hasDet(side, 'Biosanctic Broodsurge') &&
          (/^(Aberrants|Purestrain Genestealers|Patriarch|Abominant|Biophagus)$/.test(u.name || '') ||
           /^(Patriarch|Abominant|Biophagus)$/.test(u.ldr || ''))) {
        return 1;
      }
      return 0;
    },

    canAdvanceReroll: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'gsc') && U.hasDet(side, 'Xenocreed Congregation') &&
        !!u.ldr && /Infantry/i.test(u.kw || '');
    },

    canChargeReroll: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'gsc') && U.hasDet(side, 'Xenocreed Congregation') &&
        !!u.ldr && /Infantry/i.test(u.kw || '');
    },

    canChargeAfterAdvance: function (u) {
      return !!(u && (u.name === 'Purestrain Genestealers' || u.name === 'Patriarch' || u.ldr === 'Patriarch'));
    },

    hasFightsFirst: function (u) {
      return !!(u && U.hasUnitOrLeader(u, 'Locus'));
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || !/Infantry/i.test(u.kw || '')) return false;
      if (transport.name === 'Brood Brothers Chimera') {
        return /\bBrood Brothers\b/i.test(u.kw || '');
      }
      if (transport.name === 'Goliath Truck' || transport.name === 'Goliath Rockgrinder') {
        if (/\bBrood Brothers\b/i.test(u.kw || '')) return false;
        var cap = CAP[transport.name] || 6;
        var slotsPerModel = (u.name === 'Aberrants' || u.name === 'Abominant') ? 2 : 1;
        var count = (u.models ? u.models.length : u.n) * slotsPerModel;
        return count <= cap;
      }
      return false;
    },

    // Outlander Claw: Rapid Takeover (double OC on Mounted & Vehicle units!)
    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var side = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'gsc') && U.hasDet(side, 'Outlander Claw') &&
          /\b(Mounted|Vehicle)\b/i.test(u.kw || '') && !/\bBrood Brothers\b/i.test(u.kw || '')) {
        return oc * 2;
      }
      return oc;
    },

    // Acolyte Iconward (5+ FNP, or 4+ once/battle) & Magus (5+ FNP vs Psychic/MW)
    onFnpMod: function (u, isMW, ctx, opts) {
      if (!u) return null;
      var tNo = U.tNo(ctx);
      if (U.hasUnitOrLeader(u, 'Acolyte Iconward')) {
        return u.iconwardSurgeTurn === tNo ? 4 : 5;
      }
      if ((isMW || (opts && opts.isPsychic)) && U.hasUnitOrLeader(u, 'Magus')) {
        return 5;
      }
      return null;
    },

    // Lone Operatives (Kelermorph, Reductus Saboteur, Sanctus)
    onTargetRangeCap: function (u, t) {
      if (!t) return null;
      if (/^(Kelermorph|Reductus Saboteur|Sanctus)$/.test(t.name || '') && !t.ldr) return 12;
      return null;
    },

    // Clamavus Scrambler Array: enemy Reserves cannot set up within 12"
    onEnemyDeepStrikeDeny: function (enemyUnit, pt, ctx) {
      if (!enemyUnit || !pt || !ctx) return 0;
      var oppP = 1 - enemyUnit.p;
      var oppSide = ctx.arm && ctx.arm[oppP];
      if (!U.isFaction(oppSide, 'gsc')) return 0;
      var hasClamavus = (ctx.units || []).some(function (u) {
        return u && u.p === oppP && u.status === 'placed' && U.hasUnitOrLeader(u, 'Clamavus') &&
          (u.models || []).some(function (m) { return m.placed !== false && Math.hypot(m.x - pt.x, m.y - pt.y) <= 12 + 1e-9; });
      });
      return hasClamavus ? 12 : 0;
    },

    onStickyObjective: function (u, ctx) {
      if (!u || !ctx || u.bs) return '';
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'gsc')) return '';
      if (u.name === 'Neophyte Hybrids') return 'Guerilla Revolutionaries (Neophyte Hybrids)';
      if (u.name === 'Brood Brothers Shock Troops') return 'Shock Troops (Brood Brothers)';
      if (u.name === 'Atalan Jackals' && U.hasDet(side, 'Outlander Claw')) return 'Rapid Takeover (Atalan Jackals)';
      return '';
    },

    // Nexos: Battlefield Analysis (-1 CP Stratagem once per battle round) & Reductus Saboteur (0 CP Explosives)
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx) return baseCost;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'gsc')) return baseCost;
      var round = U.roundOf(ctx);
      if (stratId === 'exp' && u.name === 'Reductus Saboteur' && u.saboteurFreeExpRound !== round) {
        return 0;
      }
      if ((u.name === 'Nexos' || u.ldr === 'Nexos') && !anyNexosUsedStratThisRound(u.p, round, ctx)) {
        return Math.max(0, baseCost - 1);
      }
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uGSC = U.isFaction(uSide, 'gsc');
      var tGSC = U.isFaction(tSide, 'gsc');
      if (!uGSC && !tGSC && t.crossfireTurn == null && t.alphusMarkTurn == null && t.bbSpotTurn == null) {
        return R;
      }

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);

      if (uGSC) {
        var isBroodBros = /\bBrood Brothers\b/i.test(u.kw || '');

        // Built-in Twin-linked handling
        if (/\bTL\b/.test(w.kw || '')) {
          S.wra = true;
          S.cw.push(['ok', 'Twin-linked: re-roll Wound rolls.']);
        }

        // ---- 1. LEADER & DATASHEET OFFENSIVE ABILITIES ----
        // Primus: Cult Demagogue (re-roll Hit rolls)
        if (U.hasUnitOrLeader(u, 'Primus')) {
          S.rha = true;
          S.ch.push(['ok', 'Cult Demagogue (Primus): re-roll Hit rolls.']);
        }

        // Benefictus: Psionic Shield & Focal Point ([Lethal Hits] on ranged weapons)
        if (sh && u.ldr === 'Benefictus') {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH').trim();
          S.ch.push(['ok', 'Psionic Focal Point (Benefictus): ranged weapons gain [Lethal Hits].']);
        }

        // Biophagus: Biological Warfare ([Lethal Hits] in melee + once/battle +1 Wound vs Infantry)
        if (me && U.hasUnitOrLeader(u, 'Biophagus')) {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH').trim();
          S.ch.push(['ok', 'Biological Warfare (Biophagus): melee weapons gain [Lethal Hits].']);
          if (u.bioSurgeTurn === tNo && /Infantry/i.test(t.kw || '')) {
            S.wm += 1;
            S.cw.push(['ok', 'Biological Warfare (Once/Battle): +1 to melee Wound rolls vs Infantry!']);
          }
        }

        // Abominant: The Chosen One ([Sustained Hits 1] in melee for attached Aberrants)
        if (me && u.ldr === 'Abominant') {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'The Chosen One (Abominant): melee weapons gain [Sustained Hits 1].']);
        }

        // Patriarch: Might from Beyond ([Devastating Wounds] in melee for attached Purestrain Genestealers)
        if (me && u.ldr === 'Patriarch') {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Might from Beyond (Patriarch): melee weapons gain [Devastating Wounds].']);
        }

        // Hybrid Metamorphs: Hypermorphic Fury (v1.2: [Sustained Hits 1] in melee on the charge)
        if (me && u.chg && u.name === 'Hybrid Metamorphs') {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Hypermorphic Fury (Hybrid Metamorphs): melee weapons gain [Sustained Hits 1] on the charge!']);
        }

        // Acolyte Hybrids with Hand Flamers: Industrialised Destruction (re-roll Wound 1s; full Wound re-rolls vs target on Objective)
        if (u.name === 'Acolyte Hybrids with Hand Flamers') {
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Industrialised Destruction: re-roll ALL Wound rolls vs target on Objective!']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Industrialised Destruction: re-roll Wound rolls of 1.']);
          }
        }

        // Goliath Truck: Fire Support (disembarked unit re-rolls Wound rolls)
        if (sh && !isBroodBros && disembarkedThisTurn(u, ctx) && U.hasFriendlyWithin(u, 6, 'Goliath Truck', ctx, false)) {
          S.wra = true;
          S.cw.push(['ok', 'Fire Support (Goliath Truck): disembarked unit re-rolls Wound rolls!']);
        }

        // Achilles Ridgerunners Crossfire debuff on target (+1 AP & strip Cover!)
        if (!isBroodBros && t.crossfireTurn === tNo && u.name !== 'Achilles Ridgerunners') {
          S.ap += 1;
          S.cs.push(['ok', 'Crossfire (Achilles Ridgerunners): +1 AP against marked target!']);
          if (sh) U.stripCover(S, 'Crossfire Spotter: target loses Benefit of Cover.');
        }

        // Jackal Alphus Priority Target (ranged re-roll Hit 1s)
        if (sh && !isBroodBros && t.alphusMarkTurn === tNo) {
          S.r1 = true;
          S.ch.push(['ok', 'Priority Target (Jackal Alphus): re-roll ranged Hit rolls of 1.']);
        }

        // Brood Brothers Auxilia: Integrated Tactics (+1 ranged Hit vs target spotted by Brood Brothers within 18")
        if (sh && !isBroodBros && U.hasDet(uSide, 'Brood Brothers Auxilia') && t.bbSpotTurn === tNo) {
          S.hm += 1;
          S.ch.push(['ok', 'Integrated Tactics (Brood Brothers Auxilia): +1 to ranged Hit rolls!']);
        }

        // ---- 2. DETACHMENT OFFENSIVE RULES ----
        // Host of Ascension: A Perfect Ambush ([Sustained Hits 1] & [Ignores Cover] on turn arriving from Reserves or Disembarking)
        if (!isBroodBros && U.hasDet(uSide, 'Host of Ascension') && (u.arrivedThisTurn || disembarkedThisTurn(u, ctx))) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'A Perfect Ambush (Host of Ascension): weapons gain [Sustained Hits 1]!']);
          if (sh) U.stripCover(S, 'A Perfect Ambush (Host of Ascension): [Ignores Cover].');
        }

        // Biosanctic Broodsurge: Biomorph Adaptation (+1 melee Attack on Charge)
        if (me && u.chg && U.hasDet(uSide, 'Biosanctic Broodsurge') &&
            (/^(Aberrants|Purestrain Genestealers|Patriarch|Abominant|Biophagus)$/.test(u.name || '') ||
             /^(Patriarch|Abominant|Biophagus)$/.test(u.ldr || ''))) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Biomorph Adaptation (Biosanctic Broodsurge): +1 Attack in melee on the charge!']);
        }

        // Xenocreed Congregation: Unquestioning Fanaticism (+1 melee Hit when led by Magus, Primus, or Acolyte Iconward)
        if (me && U.hasDet(uSide, 'Xenocreed Congregation') && /^(Magus|Primus|Acolyte Iconward)$/.test(u.ldr || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Unquestioning Fanaticism (Xenocreed Congregation): +1 to melee Hit rolls.']);
        }

        // Final Day: Psionic Parasitism (+1 Hit vs enemies within 6" of Patriarch or Purestrain Genestealers)
        if (!isBroodBros && U.hasDet(uSide, 'Final Day') &&
            U.hasEnemyWithin(t, 6, function (ally) { return ally.p === u.p && /^(Patriarch|Purestrain Genestealers)$/.test(ally.name || ''); }, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Psionic Parasitism (Final Day): +1 to Hit rolls near Patriarch / Purestrains.']);
        }

        // Subterranean Uprising: From Every Shadow (re-roll Hit 1s vs enemies on Objectives)
        if (!isBroodBros && U.hasDet(uSide, 'Subterranean Uprising') && /\bCult Ambush\b/i.test(u.kw || '') && U.unitOnObj(t, ctx)) {
          S.r1 = true;
          S.ch.push(['ok', 'From Every Shadow (Subterranean Uprising): re-roll Hit rolls of 1 vs target on Objective.']);
        }
      }

      // Magus Mind Control debuff on attacker (-1 to Hit)
      if (u.magusMindTurn === tNo) {
        S.hm -= 1;
        S.ch.push(['bad', 'Mind Control (Magus): -1 to Hit rolls this turn.']);
      }

      // ---- 3. DEFENSIVE MODIFIERS ----
      if (tGSC) {
        // Aberrants: Hulking Bodyguards (-1 to Wound when S > T while led by Character)
        if (t.name === 'Aberrants' && !!t.ldr && (S.S || w.S) > (S.T || R.T)) {
          S.wm -= 1;
          S.cw.push(['bad', 'Hulking Bodyguards (Aberrants): -1 to incoming Wound rolls when S > T.']);
        }

        // Stealth units (Reductus Saboteur, Sanctus, Jackal Alphus, Atalan Jackals, Round 1 Subterranean Uprising Cult Ambush Infantry)
        if (sh && !S.ignoresCover) {
          var nativeStealth = /^(Reductus Saboteur|Sanctus|Jackal Alphus|Atalan Jackals)$/.test(t.name || '') ||
            (U.roundOf(ctx) === 1 && U.hasDet(tSide, 'Subterranean Uprising') && /\bCult Ambush\b/i.test(t.kw || '') && /Infantry/i.test(t.kw || ''));
          if (nativeStealth) {
            S.cv = 1;
            S.ch.push(['bad', 'Stealth: grants Benefit of Cover against ranged attacks.']);
          }
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('gsc', {
    name: 'Genestealer Cults',
    alliance: 'xenos',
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
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    ARMYRULE: ARMYRULE,
    radiusFn: gscRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  // Fallback AI profiles (upgraded when js/ai/gsc.js loads)
  U.registerProfiles('gsc', 'host-of-ascension', {
    'host-of-ascension': {
      label: 'Host of Ascension (Deep Strike Crossfire & Demolition Ambush)',
      preferredDetachments: ['Host of Ascension', 'Subterranean Uprising'],
      roleWeights: { gunline: 1.52, hybrid: 1.4, melee: 1.32, screen: 1.28, transport: 1.15 },
      advanceBias: 1.15,
      stageInCover: 1.32,
      objectiveBias: 1.38
    },
    'biosanctic-broodsurge': {
      label: 'Biosanctic Broodsurge (Aberrants, Purestrains & Patriarch Blitz)',
      preferredDetachments: ['Biosanctic Broodsurge', 'Subterranean Uprising'],
      roleWeights: { melee: 1.62, hybrid: 1.38, transport: 1.3, screen: 1.25, gunline: 1.15 },
      advanceBias: 1.35,
      stageInCover: 1.25,
      objectiveBias: 1.36
    },
    'outlander-claw': {
      label: 'Outlander Claw (Jackals, Ridgerunners & Goliath Convoy)',
      preferredDetachments: ['Outlander Claw', 'Subterranean Uprising'],
      roleWeights: { transport: 1.5, gunline: 1.48, screen: 1.45, hybrid: 1.42, melee: 1.25 },
      advanceBias: 1.38,
      stageInCover: 1.15,
      objectiveBias: 1.52
    },
    'xenocreed-congregation': {
      label: 'Xenocreed Congregation (Fanatical Character-Led Cult Tide)',
      preferredDetachments: ['Xenocreed Congregation', 'Subterranean Uprising'],
      roleWeights: { melee: 1.5, hybrid: 1.48, screen: 1.38, gunline: 1.28, transport: 1.25 },
      advanceBias: 1.3,
      stageInCover: 1.25,
      objectiveBias: 1.44
    },
    'brood-brothers': {
      label: 'Brood Brothers Auxilia (Leman Russes, Sentinels & Cult Guerrillas)',
      preferredDetachments: ['Brood Brothers Auxilia', 'Host of Ascension'],
      roleWeights: { gunline: 1.55, screen: 1.35, hybrid: 1.32, transport: 1.25, melee: 1.2 },
      advanceBias: 1.1,
      stageInCover: 1.28,
      objectiveBias: 1.36
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
