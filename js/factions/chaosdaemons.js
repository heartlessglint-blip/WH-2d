// js/factions/chaosdaemons.js
// Warhammer 40,000 (11th Edition) — Chaos Daemons (Legiones Daemonica)
// Pulls 35 shared Daemons datasheets from WH.demonsCombined and adds standalone Legiones Daemonica units.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/chaosdaemons.js requires js/registry.js to be loaded first.');
  }
  if (!WH.demonsCombined) {
    throw new Error('js/factions/chaosdaemons.js requires js/factions/demonscombined.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var GREATER_DAEMON_RE = /^(Be'lakor|Skarbrand|Bloodthirster|Rotigus|Great Unclean One|Kairos Fateweaver|Lord of Change|Shalaxi Helbane|Keeper of Secrets)$/;
  var TERROR_LOCUS_RE = /^(Skarbrand|Bloodthirster|Rotigus|Great Unclean One|Kairos Fateweaver|Lord of Change|Shalaxi Helbane|Keeper of Secrets)$/;

  // All 9 Official 11th Edition Chaos Daemons Detachments (3 DP / 2 DP / 1 DP)
  var DETS = [
    'Daemonic Incursion',
    'Shadow Legion',
    'Blood Legion',
    'Plague Legion',
    'Scintillating Legion',
    'Legion of Excess',
    'Warptide',
    'Cavalcade of Chaos',
    'Lords of the Warp'
  ];

  // Standalone Chaos Daemons datasheets not included in the smaller WH.demonsCombined ally pack
  // TODO(11e-verify): Confirm latest MFM v1.6 points on Chariots, Heralds, and Daemon Princes
  var EXTRA_UNITS = [
    // Undivided / Multi-God Daemon Princes
    'Daemon Prince of Chaos|190|1|Monster, Character, Chaos, Daemon, Legiones Daemonica|M8 T10 Sv2+ W10 Ld6+ OC3',
    'Daemon Prince of Chaos with Wings|180|1|Monster, Character, Fly, Chaos, Daemon, Legiones Daemonica|M12 T9 Sv2+ W10 Ld6+ OC3',

    // Khorne
    'Karanak|75|1|Beast, Character, Epic Hero, Chaos, Khorne, Daemon, Legiones Daemonica|M12 T4 Sv7+ W5 Ld6+ OC1',
    'Skullmaster|100|1|Mounted, Character, Chaos, Khorne, Daemon, Legiones Daemonica|M10 T7 Sv4+ W6 Ld6+ OC2',
    'Skull Cannon|95|1|Mounted, Chaos, Khorne, Daemon, Legiones Daemonica|M8 T9 Sv3+ W9 Ld7+ OC3',

    // Nurgle
    'Horticulous Slimux|120|1|Mounted, Character, Epic Hero, Chaos, Nurgle, Daemon, Legiones Daemonica|M6 T10 Sv3+ W9 Ld6+ OC2',
    'Spoilpox Scrivener|60|1|Infantry, Character, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T5 Sv5+ W4 Ld6+ OC1',

    // Tzeentch
    'Changecaster|60|1|Infantry, Character, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M6 T3 Sv7+ W4 Ld7+ OC1',
    'Fateskimmer|95|1|Mounted, Character, Fly, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M12 T4 Sv6+ W5 Ld7+ OC2',
    'Burning Chariot|115|1|Mounted, Fly, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M12 T8 Sv6+ W9 Ld7+ OC3',

    // Slaanesh
    'The Masque of Slaanesh|95|1|Infantry, Character, Epic Hero, Fly, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T3 Sv7+ W4 Ld7+ OC1',
    'Contorted Epitome|80|1|Infantry, Character, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T6 Sv5+ W7 Ld6+ OC2',
    'Tranceweaver|60|1|Infantry, Character, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T3 Sv7+ W4 Ld7+ OC1',
    'Tormentbringer|140|1|Mounted, Character, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T6 Sv5+ W10 Ld6+ OC3',
    'Seeker Chariot|65|1|Mounted, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T6 Sv5+ W7 Ld7+ OC2',
    'Hellflayer|80|1|Mounted, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T6 Sv5+ W7 Ld7+ OC2'
  ];

  var EXTRA_WEAPONS = {
    'Daemon Prince of Chaos': [
      { n: 'Infernal cannon', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Hellforged weapons (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Hellforged weapons (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 6, AP: -1, D: '1', kw: '' }
    ],
    'Daemon Prince of Chaos with Wings': [
      { n: 'Infernal cannon', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Hellforged weapons (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Hellforged weapons (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 6, AP: -1, D: '1', kw: '' }
    ],
    'Karanak': [
      { n: 'Soul-rending fangs', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: 'PREC' }
    ],
    'Skullmaster': [
      { n: 'Blade of blood', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '3', kw: '' },
      { n: 'Juggernaut bladed horn', t: 'm', R: 0, A: '4', k: 4, S: 6, AP: -1, D: '1', kw: 'Extra Attacks, Lance' }
    ],
    'Skull Cannon': [
      { n: 'Skull cannon', t: 'r', R: 48, A: 'D6+2', k: 3, S: 9, AP: -1, D: '2', kw: 'BL Ignores Cover' },
      { n: 'Attendant hellblades', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: '' },
      { n: 'Gnashing maw', t: 'm', R: 0, A: '2', k: 4, S: 6, AP: 0, D: '2', kw: 'Extra Attacks' }
    ],
    'Horticulous Slimux': [
      { n: 'Lopping shears', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '3', kw: 'LH' },
      { n: "Mulch's acidic maw", t: 'm', R: 0, A: '4', k: 4, S: 6, AP: -2, D: '2', kw: 'Extra Attacks, LH' }
    ],
    'Spoilpox Scrivener': [
      { n: 'Disgusting sneeze', t: 'r', R: 12, A: 'D6', k: null, S: 3, AP: 0, D: '1', kw: 'Torrent' },
      { n: 'Plaguesword and distended maw', t: 'm', R: 0, A: '5', k: 3, S: 5, AP: -1, D: '2', kw: 'LH' }
    ],
    'Changecaster': [
      { n: 'Arcane Fire', t: 'r', R: 18, A: 'D6', k: null, S: 5, AP: -1, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Staff of change', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Fateskimmer': [
      { n: 'Arcane Fire', t: 'r', R: 18, A: 'D6', k: null, S: 6, AP: -2, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Staff of change', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: 'D3', kw: 'Psychic' },
      { n: 'Screamer bites', t: 'm', R: 0, A: '6', k: 4, S: 6, AP: -2, D: '2', kw: 'Extra Attacks' }
    ],
    'Burning Chariot': [
      { n: 'Fire of Tzeentch (Blue)', t: 'r', R: 18, A: '3', k: 3, S: 9, AP: -3, D: '3', kw: 'Ignores Cover, Psychic' },
      { n: 'Fire of Tzeentch (Pink)', t: 'r', R: 12, A: '2D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Screamer bites', t: 'm', R: 0, A: '6', k: 4, S: 6, AP: -2, D: '2', kw: 'Anti-Monster 4+, Anti-Vehicle 4+' }
    ],
    'The Masque of Slaanesh': [
      { n: 'Serrated claws', t: 'm', R: 0, A: '6', k: 2, S: 4, AP: -2, D: '2', kw: 'DW' }
    ],
    'Contorted Epitome': [
      { n: 'Ravaging claws', t: 'm', R: 0, A: '8', k: 2, S: 4, AP: -1, D: '1', kw: 'DW' },
      { n: 'Coiled tentacles', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '2', kw: 'Extra Attacks' }
    ],
    'Tranceweaver': [
      { n: 'Ravaging claws', t: 'm', R: 0, A: '5', k: 2, S: 4, AP: -1, D: '1', kw: 'DW' }
    ],
    'Tormentbringer': [
      { n: 'Lashes of torment', t: 'm', R: 0, A: '6', k: 2, S: 4, AP: -1, D: '2', kw: 'AT' },
      { n: 'Ravaging claws', t: 'm', R: 0, A: '6', k: 3, S: 4, AP: -1, D: '1', kw: 'DW Extra Attacks' },
      { n: 'Seeker tongues', t: 'm', R: 0, A: '8', k: 4, S: 4, AP: 0, D: '1', kw: 'Extra Attacks, LH' }
    ],
    'Seeker Chariot': [
      { n: 'Lashes of torment', t: 'm', R: 0, A: '6', k: 3, S: 4, AP: -1, D: '1', kw: 'AS' },
      { n: 'Seeker tongues', t: 'm', R: 0, A: '4', k: 4, S: 4, AP: 0, D: '1', kw: 'Extra Attacks, LH' }
    ],
    'Hellflayer': [
      { n: 'Bladed axle', t: 'm', R: 0, A: '6', k: 3, S: 6, AP: -2, D: '2', kw: 'Extra Attacks' },
      { n: 'Lashes of torment', t: 'm', R: 0, A: '6', k: 3, S: 4, AP: -1, D: '1', kw: 'AS' }
    ]
  };

  var EXTRA_INVL = {
    'Daemon Prince of Chaos': 4,
    'Daemon Prince of Chaos with Wings': 4,
    'Karanak': 4,
    'Skullmaster': 4,
    'Skull Cannon': 4,
    'Horticulous Slimux': 4,
    'Spoilpox Scrivener': 5,
    'Changecaster': 4,
    'Fateskimmer': 4,
    'Burning Chariot': 4,
    'The Masque of Slaanesh': 4,
    'Contorted Epitome': 4,
    'Tranceweaver': 5,
    'Tormentbringer': 4,
    'Seeker Chariot': 4,
    'Hellflayer': 4
  };

  var EXTRA_AB = {
    'Daemon Prince of Chaos': [
      'Deep Strike. Prince of Darkness (6" Aura): friendly Legiones Daemonica units within 6" gain Stealth (Benefit of Cover vs ranged attacks).',
      'Unholy Vigour: once per battle, gain a 3+ Invulnerable Save for the phase.'
    ],
    'Daemon Prince of Chaos with Wings': [
      'Deep Strike. Malefic Destruction: once per battle in the Fight phase, add +3 Attacks to Hellforged weapons.',
      'Harbinger of Death: melee weapons gain [Precision] when targeting Character units.'
    ],
    'Karanak': [
      'Deep Strike. Pack Leader: attached Flesh Hounds re-roll Advance and Charge rolls.',
      'Prey of the Blood God: attached unit re-rolls melee Wound rolls against Character, Monster, and nominated Prey units; Collar of Khorne grants 3+ FNP vs Psychic/MW.'
    ],
    'Skullmaster': [
      'Deep Strike. Skullmaster\u2019s Fury: attached Bloodcrushers\u2019 Juggernaut bladed horns gain [Devastating Wounds] on the charge.',
      'Devastating Charge: engaged enemies take a Battle-shock test after this unit finishes a Charge move.'
    ],
    'Skull Cannon': [
      'Deep Strike. Skulls of the Fallen: in your Shooting phase, 1 enemy unit hit by this model must take a Battle-shock test.'
    ],
    'Horticulous Slimux': [
      'Deep Strike. Beast Handler: attached Beasts of Nurgle re-roll Charge rolls and reduce Heroic Intervention cost by 1 CP (once per battle).',
      'Seed the Garden of Nurgle: at the end of your Movement phase, any Area Terrain feature this model is within becomes part of your Shadow of Chaos for the battle.'
    ],
    'Spoilpox Scrivener': [
      'Deep Strike. Meet Your Quota: attached Plaguebearers\u2019 weapons gain [Sustained Hits 1]. Keep Counting!: +1 OC to models in attached unit.'
    ],
    'Changecaster': [
      'Deep Strike. Changecaster: attached Pink/Blue Horrors gain [Sustained Hits 1] on ranged weapons.'
    ],
    'Fateskimmer': [
      'Deep Strike. Fateskimmer: attached Screamers gain [Lethal Hits] on melee weapons.'
    ],
    'Burning Chariot': [
      'Deep Strike.Infernal Gaze: enemy units hit by this model\u2019s ranged attacks lose the Benefit of Cover until end of phase.'
    ],
    'The Masque of Slaanesh': [
      'Deep Strike, Fights First, Lone Operative. Dazzling Acrobatics: eligible to declare a Charge after Advancing or Falling Back.',
      'The Eternal Dance (6" Aura): friendly Slaanesh Legiones Daemonica units within 6" add +1 to melee Wound rolls against nearby foes.'
    ],
    'Contorted Epitome': [
      'Deep Strike. Horrible Fascination: models in attached unit gain Feel No Pain 4+ against Mortal Wounds and Psychic Attacks.'
    ],
    'Tranceweaver': [
      'Deep Strike. Mesmerising Form: attached Daemonettes retain Fights First and gain [Precision] on Critical Hits in melee.'
    ],
    'Tormentbringer': [
      'Deep Strike. Tormentbringer (6" Aura): friendly Slaanesh Legiones Daemonica units within 6" gain [Sustained Hits 1] on melee weapons.'
    ],
    'Seeker Chariot': [
      'Scouts 9", Deep Strike. Scything Impact: re-roll Charge rolls of 1.'
    ],
    'Hellflayer': [
      'Deep Strike. Bladed Axle: add +1 to Wound rolls in melee against Infantry targets.'
    ],
    'Daemonettes': [
      'Deep Strike, Fights First. Horrifying Beauty: enemy units in Engagement Range suffer Battle-shock pressure.'
    ]
  };

  var DB = {
    'Daemonic Incursion': 'Warp Rifts (3 DP): Friendly Legiones Daemonica units arriving via Deep Strike wholly within your Shadow of Chaos (or wholly within 6" of a friendly Greater Daemon / Be\u2019lakor) can set up more than 6" horizontally from enemy models instead of 8", and add +1 to Charge rolls when emerging within Shadow of Chaos.',
    'Shadow Legion': 'First Prince of Chaos (2 DP): Khorne Daemons can Shoot and Charge after Advancing (Murderer\u2019s Cowl); Tzeentch Daemons gain Stealth and -1 to be Hit (Penumbral Puppetry); Nurgle Daemons inflict -1 to Wound when S > T (Gloam Rot); Slaanesh Daemons cannot be targeted by Fire Overwatch (Shadow\u2019s Caress).',
    'Blood Legion': 'Murdercall (2 DP): Khorne Legiones Daemonica units surge toward nearby foes, gaining +1" Move and re-rolling Hit rolls of 1 in melee (+1 AP on Critical Wounds while within Shadow of Chaos).',
    'Plague Legion': 'Melancholic Miasma (2 DP): Enemy units within 9" of friendly Nurgle Legiones Daemonica units worsen Leadership by 1; friendly Nurgle Daemons add +1 to Wound rolls against Battle-shocked enemies.',
    'Scintillating Legion': 'Fates in Flux (2 DP): Start with 3 Flux Tokens to re-roll dice for Tzeentch Legiones Daemonica units; Tzeentch Daemons re-roll Hit rolls of 1 (and Wound rolls of 1 while within Shadow of Chaos).',
    'Legion of Excess': 'Beguiling Aura & Seductive Gambit (2 DP): Slaanesh Legiones Daemonica units can Charge after Falling Back. Charging Slaanesh units may trade Fights First to re-roll Hit rolls of 1 and Wound rolls of 1 in melee (or re-roll ALL Hit rolls and Wound rolls of 1 within Shadow of Chaos).',
    'Warptide': 'Shudderblink (1 DP): Friendly Legiones Daemonica Battleline units that Advance gain [Assault] on ranged weapons and remain eligible to declare a Charge.',
    'Cavalcade of Chaos': 'Unholy Avalanche (1 DP): Friendly Legiones Daemonica Mounted units are eligible to Shoot and declare a Charge in a turn in which they Fell Back.',
    'Lords of the Warp': 'Loci of Power (1 DP): Friendly non-Monster Legiones Daemonica Character models improve Leadership by 1 and add +1 to Objective Control.'
  };

  var DET = {
    'Daemonic Incursion': 'Warp Rifts',
    'Shadow Legion': 'First Prince of Chaos',
    'Blood Legion': 'Murdercall',
    'Plague Legion': 'Melancholic Miasma',
    'Scintillating Legion': 'Fates in Flux',
    'Legion of Excess': 'Beguiling Aura & Seductive Gambit',
    'Warptide': 'Shudderblink',
    'Cavalcade of Chaos': 'Unholy Avalanche',
    'Lords of the Warp': 'Loci of Power'
  };

  var DPC = {
    'Daemonic Incursion': 3,
    'Shadow Legion': 2,
    'Blood Legion': 2,
    'Plague Legion': 2,
    'Scintillating Legion': 2,
    'Legion of Excess': 2,
    'Warptide': 1,
    'Cavalcade of Chaos': 1,
    'Lords of the Warp': 1
  };

  // Explicit EPIC table for all Characters prevents cross-god Infantry leader attachments
  var EXTRA_EPIC = {
    "Be'lakor": [],
    'Daemon Prince of Chaos': [],
    'Daemon Prince of Chaos with Wings': [],
    'Rendmaster on Blood Throne': [],
    'Karanak': ['Flesh Hounds'],
    'Skullmaster': ['Bloodcrushers'],
    'Horticulous Slimux': ['Beasts of Nurgle'],
    'Spoilpox Scrivener': ['Plaguebearers'],
    'The Changeling': [],
    'Changecaster': ['Pink Horrors', 'Blue Horrors'],
    'Fateskimmer': ['Screamers'],
    'The Masque of Slaanesh': [],
    'Contorted Epitome': ['Daemonettes'],
    'Tranceweaver': ['Daemonettes'],
    'Tormentbringer': ['Seekers']
  };

  var EXTRA_MAXM = {
    'Seeker Chariot': 2,
    'Hellflayer': 2
  };

  var EXTRA_SZ = {
    'Seeker Chariot': [[1, 65], [2, 130]],
    'Hellflayer': [[1, 80], [2, 160]]
  };

  var EXTRA_ALT = {
    'Daemon Prince of Chaos': {
      sq: [
        {
          n: 'Daemonic Allegiance: Khorne (+2 S on Hellforged weapons)',
          rep: ['Hellforged weapons (Strike)', 'Hellforged weapons (Sweep)'],
          w: [
            'Hellforged weapons (Strike)|m||6|2|10|-2|3|',
            'Hellforged weapons (Sweep)|m||14|2|8|-1|1|'
          ]
        },
        {
          n: 'Daemonic Allegiance: Nurgle (+1 W)',
          rep: [],
          dW: 1,
          w: []
        },
        {
          n: 'Daemonic Allegiance: Tzeentch (+3 Infernal cannon attacks)',
          rep: ['Infernal cannon'],
          w: ['Infernal cannon|r|24|6|2|5|-1|2|Psychic']
        },
        {
          n: 'Daemonic Allegiance: Slaanesh ([Sustained Hits 1] melee)',
          rep: ['Hellforged weapons (Strike)', 'Hellforged weapons (Sweep)'],
          w: [
            'Hellforged weapons (Strike)|m||6|2|8|-2|3|SH1',
            'Hellforged weapons (Sweep)|m||14|2|6|-1|1|SH1'
          ]
        }
      ]
    },
    'Daemon Prince of Chaos with Wings': {
      sq: [
        {
          n: 'Daemonic Allegiance: Khorne (+2 S on Hellforged weapons)',
          rep: ['Hellforged weapons (Strike)', 'Hellforged weapons (Sweep)'],
          w: [
            'Hellforged weapons (Strike)|m||6|2|10|-2|3|',
            'Hellforged weapons (Sweep)|m||14|2|8|-1|1|'
          ]
        },
        {
          n: 'Daemonic Allegiance: Slaanesh ([Sustained Hits 1] melee)',
          rep: ['Hellforged weapons (Strike)', 'Hellforged weapons (Sweep)'],
          w: [
            'Hellforged weapons (Strike)|m||6|2|8|-2|3|SH1',
            'Hellforged weapons (Sweep)|m||14|2|6|-1|1|SH1'
          ]
        }
      ]
    }
  };

  var EXTRA_SCOUTS = {
    'Seeker Chariot': 9
  };

  var EXTRA_DEEP_STRIKE = [
    'Daemon Prince of Chaos', 'Daemon Prince of Chaos with Wings',
    'Karanak', 'Skullmaster', 'Skull Cannon',
    'Horticulous Slimux', 'Spoilpox Scrivener',
    'Changecaster', 'Fateskimmer', 'Burning Chariot',
    'The Masque of Slaanesh', 'Contorted Epitome', 'Tranceweaver', 'Tormentbringer', 'Seeker Chariot', 'Hellflayer'
  ];

  var EXTRA_FNP_MW = {
    'Karanak': 3,
    'Contorted Epitome': 4
  };

  var EXTRA_ROLES = {
    screen: ['Seeker Chariot'],
    artillery: ['Skull Cannon'],
    gunline: ['Changecaster', 'Burning Chariot']
  };

  var EXTRA_AI_ROLE = {
    'Daemon Prince of Chaos': 'hybrid',
    'Daemon Prince of Chaos with Wings': 'melee',
    'Karanak': 'melee',
    'Skullmaster': 'melee',
    'Skull Cannon': 'artillery',
    'Horticulous Slimux': 'melee',
    'Spoilpox Scrivener': 'melee',
    'Changecaster': 'gunline',
    'Fateskimmer': 'melee',
    'Burning Chariot': 'gunline',
    'The Masque of Slaanesh': 'melee',
    'Contorted Epitome': 'melee',
    'Tranceweaver': 'melee',
    'Tormentbringer': 'melee',
    'Seeker Chariot': 'screen',
    'Hellflayer': 'melee'
  };

  var ARMYRULE = {
    t: 'The Shadow of Chaos',
    d: 'Your deployment zone is always within your Shadow of Chaos. At the start of any phase, No Man\u2019s Land (and/or your opponent\u2019s deployment zone) is also within your Shadow of Chaos if you control at least half of the Objectives in that area, plus 6" around Be\u2019lakor and matching Greater Daemons.',
    l: [
      ['Daemonic Manifestation', 'Friendly Legiones Daemonica units in your Shadow of Chaos add +1 to Battle-shock tests; if passed, heal D3 wounds (or return up to D3 destroyed Battleline models).'],
      ['Daemonic Terror', 'Enemy units in your Shadow of Chaos (or within 6" of a Greater Daemon) subtract 1 from Battle-shock tests and suffer D3 Mortal Wounds if they fail.']
    ]
  };

  /* ---- Base Radius & Shadow of Chaos Evaluators ---- */

  function cdRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Tormentbringer') return 2.15;
    if (/^(Skull Cannon|Horticulous Slimux|Burning Chariot|Seeker Chariot|Hellflayer)$/.test(n)) return 1.85;
    if (/^(Daemon Prince of Chaos|Daemon Prince of Chaos with Wings|Contorted Epitome|Karanak)$/.test(n)) return 1.18;
    if (/^(Changecaster|Spoilpox Scrivener|The Masque of Slaanesh|Tranceweaver)$/.test(n)) return 0.63;
    return WH.demonsCombined.radiusOf(kw, nm);
  }

  function godOf(u) {
    var kw = (u && u.kw) || '';
    if (/\bKhorne\b/i.test(kw)) return 'Khorne';
    if (/\bNurgle\b/i.test(kw)) return 'Nurgle';
    if (/\bTzeentch\b/i.test(kw)) return 'Tzeentch';
    if (/\bSlaanesh\b/i.test(kw)) return 'Slaanesh';
    return '';
  }

  function computeShadowZoneStatus(pIdx, ctx) {
    var M = WH.mapsAPI || {};
    var R = WH.rules || {};
    var terrain = (ctx && ctx.terrain) || { obj: [] };
    var objs = terrain.obj || [];
    var board = (ctx && ctx.board) || { W: 44, H: 60 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    if (!objs.length || typeof M.inZone !== 'function') {
      return { ownDz: true, nml: false, oppDz: false, nmlHeld: 0, nmlTot: 0, oppHeld: 0, oppTot: 0 };
    }

    var ctrl = M.computeObjectiveControl
      ? M.computeObjectiveControl({
          units: (ctx && ctx.units) || [],
          objectives: objs,
          terrain: terrain,
          sticky: (ctx && ctx.stk) || [],
          ocOfModel: function (u0, m0) { return R.ocU ? R.ocU(u0, m0, ctx) : 1; }
        })
      : [];

    var nmlTot = 0, nmlHeld = 0, oppTot = 0, oppHeld = 0;
    objs.forEach(function (o, idx) {
      var inOwn = M.inZone(mapId, pIdx, o.x, o.y, board);
      var inOpp = !inOwn && M.inZone(mapId, 1 - pIdx, o.x, o.y, board);
      var held = !!(ctrl[idx] && ctrl[idx].h === pIdx);
      if (inOpp) {
        oppTot++;
        if (held) oppHeld++;
      } else if (!inOwn) {
        nmlTot++;
        if (held) nmlHeld++;
      }
    });

    return {
      ownDz: true,
      nml: nmlTot > 0 && (nmlHeld * 2 >= nmlTot),
      oppDz: oppTot > 0 && (oppHeld * 2 >= oppTot),
      nmlHeld: nmlHeld,
      nmlTot: nmlTot,
      oppHeld: oppHeld,
      oppTot: oppTot
    };
  }

  function isPointInShadowZone(x, y, pIdx, ctx, zStatus) {
    var M = WH.mapsAPI || {};
    var G = WH.geometry || {};
    var board = (ctx && ctx.board) || { W: 44, H: 60 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var st = zStatus || computeShadowZoneStatus(pIdx, ctx);

    if (typeof M.inZone === 'function') {
      var inOwn = M.inZone(mapId, pIdx, x, y, board);
      if (inOwn) return true;
      var inOpp = M.inZone(mapId, 1 - pIdx, x, y, board);
      if (inOpp) return !!st.oppDz;
      if (st.nml) return true;
    }

    // Seed the Garden of Nurgle (Horticulous Slimux seeded terrain footprints)
    var side = ctx && ctx.arm && ctx.arm[pIdx];
    var gardens = (side && side.seededGardens) || [];
    if (gardens.length && G.inRect) {
      var pt = { x: x, y: y };
      if (gardens.some(function (rect) { return G.inRect(pt, rect); })) return true;
    }
    return false;
  }

  function isUnitInShadowOfChaos(u, pIdx, ctx) {
    if (!u || !ctx) return false;
    var ms = U.placedModels(u);
    if (!ms.length) return false;
    var st = computeShadowZoneStatus(pIdx, ctx);

    if (ms.some(function (m) { return isPointInShadowZone(m.x, m.y, pIdx, ctx, st); })) {
      return true;
    }

    // 6" Greater Daemon / Be'lakor Shadow Locus Auras (for friendly Daemons)
    if (u.p === pIdx) {
      var uGod = godOf(u);
      return U.hasFriendlyWithin(u, 6, function (ally) {
        if (ally.name === "Be'lakor") return true;
        if (!GREATER_DAEMON_RE.test(ally.name || '')) return false;
        return uGod && godOf(ally) === uGod;
      }, ctx, true);
    }
    return false;
  }

  function isEnemyInDaemonicTerror(enemyU, daemonP, ctx) {
    if (!enemyU || !ctx) return false;
    if (isUnitInShadowOfChaos(enemyU, daemonP, ctx)) return true;
    return ((ctx.units) || []).some(function (z) {
      return z && z.p === daemonP && z.status === 'placed' &&
        TERROR_LOCUS_RE.test(z.name || '') && U.unitDist(enemyU, z, ctx) <= 6 + 1e-9;
    });
  }

  function isPointWhollyInWarpRift(x, y, mShape, mRad, u, ctx) {
    var G = WH.geometry || {};
    var pIdx = u.p;
    var st = computeShadowZoneStatus(pIdx, ctx);
    var samplePts = (mShape && G.isR && G.isR(mShape) && G.corners)
      ? G.corners(mShape)
      : [{ x: x - mRad, y: y }, { x: x + mRad, y: y }, { x: x, y: y - mRad }, { x: x, y: y + mRad }];

    if (samplePts.every(function (pt) { return isPointInShadowZone(pt.x, pt.y, pIdx, ctx, st); })) {
      return true;
    }

    // Or wholly within 6" of any friendly Greater Daemon / Be'lakor
    return ((ctx.units) || []).some(function (z) {
      if (!z || z.p !== pIdx || z.status !== 'placed' || !GREATER_DAEMON_RE.test(z.name || '')) return false;
      return U.placedModels(z).some(function (gm) {
        var gRad = G.rOf ? G.rOf(gm) : (gm.r || 1.97);
        var lim = 6 + gRad + 1e-9;
        return samplePts.every(function (pt) { return Math.hypot(pt.x - gm.x, pt.y - gm.y) <= lim; });
      });
    });
  }

  function useSeductiveGambit(u, ctx) {
    if (!u || !u.chg || !/\bSlaanesh\b/i.test(u.kw || '')) return false;
    var side = ctx && ctx.arm && ctx.arm[u.p];
    if (!U.isFaction(side, 'chaosdaemons') || !U.hasDet(side, 'Legion of Excess')) return false;
    if (u.seductiveGambit === false) return false;
    if (u.seductiveGambit === true) return true;
    // Units without native Fights First only lose their Charge Fights First; default ON when inside Shadow of Chaos for full Hit re-rolls
    return !/^(Daemonettes|The Masque of Slaanesh)$/.test(u.name || '') && isUnitInShadowOfChaos(u, u.p, ctx);
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    computeShadowZoneStatus: computeShadowZoneStatus,
    isInShadowOfChaos: isUnitInShadowOfChaos,
    isEnemyInDaemonicTerror: isEnemyInDaemonicTerror,

    // Optional hook consumed if wired into resOk / formationResOk11e for Daemonic Incursion 6" Warp Rifts
    deepStrikeMinDist: function (x, y, Q, r, u, ctx) {
      if (!u || !ctx) return 8;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosdaemons') || !U.hasDet(side, 'Daemonic Incursion')) return 8;
      return isPointWhollyInWarpRift(x, y, Q, r, u, ctx) ? 6 : 8;
    },

    onMoveMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!u || !U.isFaction(side, 'chaosdaemons')) return 0;
      if (U.hasDet(side, 'Blood Legion') && /\bKhorne\b/i.test(u.kw || '')) return 1;
      return 0;
    },

    canShootAfterAdvance: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!u || !U.isFaction(side, 'chaosdaemons')) return false;
      if (U.hasDet(side, 'Warptide') && /\bBattleline\b/i.test(u.kw || '')) return true;
      if (U.hasDet(side, 'Shadow Legion') && /\bKhorne\b/i.test(u.kw || '')) return true;
      return false;
    },

    canChargeAfterAdvance: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Skarbrand' || u.name === 'The Masque of Slaanesh') return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosdaemons')) return false;
      if (U.hasDet(side, 'Warptide') && /\bBattleline\b/i.test(u.kw || '')) return true;
      if (U.hasDet(side, 'Shadow Legion') && /\bKhorne\b/i.test(u.kw || '')) return true;
      return false;
    },

    canShootAfterFallBack: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!u || !U.isFaction(side, 'chaosdaemons')) return false;
      return U.hasDet(side, 'Cavalcade of Chaos') && /\bMounted\b/i.test(u.kw || '');
    },

    canChargeAfterFallBack: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'The Masque of Slaanesh') return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosdaemons')) return false;
      if (U.hasDet(side, 'Legion of Excess') && /\bSlaanesh\b/i.test(u.kw || '')) return true;
      if (U.hasDet(side, 'Cavalcade of Chaos') && /\bMounted\b/i.test(u.kw || '')) return true;
      return false;
    },

    canAdvanceReroll: function (u) {
      return !!(u && (u.name === 'Seekers' || U.hasUnitOrLeader(u, 'Karanak')));
    },

    canChargeReroll: function (u) {
      return !!(u && (u.name === 'Seekers' || U.hasUnitOrLeader(u, 'Karanak') || U.hasUnitOrLeader(u, 'Horticulous Slimux')));
    },

    onChargeMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!u || !U.isFaction(side, 'chaosdaemons')) return 0;
      if (u.arrivedThisTurn && U.hasDet(side, 'Daemonic Incursion') && isUnitInShadowOfChaos(u, u.p, ctx)) return 1;
      return 0;
    },

    hasFightsFirst: function (u, ctx) {
      if (!u) return false;
      if (useSeductiveGambit(u, ctx)) return false;
      return u.name === 'Daemonettes' || u.name === 'The Masque of Slaanesh' || u.ldr === 'Tranceweaver';
    },

    // Lords of the Warp (+1 Ld / +1 OC on non-Monster Characters), Daemonic Manifestation (+1 BS roll), & Daemonic Terror (-1 BS roll)
    onTargetLdMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var delta = 0;
      var ownSide = ctx.arm && ctx.arm[u.p];
      var oppP = 1 - u.p;
      var oppSide = ctx.arm && ctx.arm[oppP];

      if (U.isFaction(ownSide, 'chaosdaemons')) {
        if (U.hasDet(ownSide, 'Lords of the Warp') && /\bCharacter\b/i.test(u.kw || '') && !/\bMonster\b/i.test(u.kw || '')) {
          delta -= 1;
        }
        if (isUnitInShadowOfChaos(u, u.p, ctx)) {
          delta -= 1; // Daemonic Manifestation: equivalent to +1 on 2D6 Battle-shock roll
        }
      }

      if (U.isFaction(oppSide, 'chaosdaemons')) {
        if (isEnemyInDaemonicTerror(u, oppP, ctx)) {
          delta += 1; // Daemonic Terror: equivalent to -1 on 2D6 Battle-shock roll
        }
        if (U.hasEnemyWithin(u, 6, 'Blue Horrors', ctx)) {
          delta += 1; // Smothering Tide
        }
        if (U.hasDet(oppSide, 'Plague Legion') && U.hasEnemyWithin(u, 9, function (z) { return /\bNurgle\b/i.test(z.kw || ''); }, ctx)) {
          delta += 1; // Melancholic Miasma
        }
      }
      return delta;
    },

    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var val = oc;
      var side = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'chaosdaemons')) {
        if (U.hasDet(side, 'Lords of the Warp') && /\bCharacter\b/i.test(u.kw || '') && !/\bMonster\b/i.test(u.kw || '')) {
          val += 1;
        }
        if (u.ldr === 'Spoilpox Scrivener') {
          val += 1;
        }
      }
      return val;
    },

    onFnpMod: function (u, isMW, ctx, opts) {
      if (!u || !ctx) return null;
      var best = null;
      var isPsy = !!(opts && opts.isPsychic);
      var take = function (v) { if (v != null) best = best != null ? Math.min(best, v) : v; };

      if ((isMW || isPsy) && (u.name === 'Flesh Hounds' || U.hasUnitOrLeader(u, 'Karanak'))) take(3);
      if ((isMW || isPsy) && U.hasUnitOrLeader(u, 'Contorted Epitome')) take(4);
      if (/\bNurgle\b/i.test(u.kw || '') && U.hasFriendlyWithin(u, 6, 'Great Unclean One', ctx, true)) take(6);
      return best;
    },

    // Be'lakor Wreathed in Shadows (18" range cap within 6") & Lone Operatives (12")
    onTargetRangeCap: function (u, t, w, ctx) {
      if (!t || !ctx) return null;
      var cap = null;
      if ((t.name === 'The Changeling' || t.name === 'The Masque of Slaanesh') && !t.ldr) {
        cap = 12;
      }
      var tSide = ctx.arm && ctx.arm[t.p];
      if (U.isFaction(tSide, 'chaosdaemons')) {
        var nearBelakor = U.hasFriendlyWithin(t, 6, function (z) {
          return z.name === "Be'lakor" && z.shadowForm !== 'lord';
        }, ctx, true);
        if (nearBelakor) cap = cap != null ? Math.min(cap, 18) : 18;
      }
      return cap;
    },

    // Shadow Legion — Shadow's Caress: Slaanesh units cannot be targeted by Fire Overwatch
    canTarget: function (u, t, w, d, ctx) {
      if (!u || !t || !ctx) return true;
      var tSide = ctx.arm && ctx.arm[t.p];
      if (U.isFaction(tSide, 'chaosdaemons') && U.hasDet(tSide, 'Shadow Legion') && /\bSlaanesh\b/i.test(t.kw || '')) {
        if (ctx.phase === 'Movement' && ctx.ap != null && u.p !== ctx.ap) return false;
      }
      return true;
    },

    // Horticulous Slimux: -1 CP on Heroic Intervention once per battle
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx) return baseCost;
      if (stratId === 'hi' && U.hasUnitOrLeader(u, 'Horticulous Slimux') && !u.freeStratUsed) {
        return Math.max(0, baseCost - 1);
      }
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uCD = U.isFaction(uSide, 'chaosdaemons');
      var tCD = U.isFaction(tSide, 'chaosdaemons');
      if (!uCD && !tCD) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);

      if (uCD) {
        var uKw = u.kw || '';
        var inShadow = isUnitInShadowOfChaos(u, u.p, ctx);

        // Be'lakor: Shadow Lord (6" Aura: re-roll Hit rolls of 1)
        if (U.hasFriendlyWithin(u, 6, "Be'lakor", ctx, true)) {
          S.r1 = true;
          S.ch.push(['ok', "Shadow Lord (Be'lakor 6\" Aura): re-roll Hit rolls of 1."]);
        }

        // Winged Daemon Prince: Malefic Destruction (+3 Attacks once/battle) & Harbinger of Death ([Precision] vs Character)
        if (me && u.name === 'Daemon Prince of Chaos with Wings') {
          if (u.cdMaleficTurn === tNo) {
            S.models = U.addBonusAttacks(S.models, 3);
            S.ch.push(['ok', 'Malefic Destruction: +3 Attacks on Hellforged weapons this phase.']);
          }
          if (/Character/i.test(t.kw || '') || !!t.ldr) {
            S.kx = ((S.kx || '') + ' PREC').trim();
            S.lp = !!(t.ldr && U.placedModels(t).some(function (m) { return m.ld; }));
          }
        }

        // ---- KHORNE SYNERGIES ----
        if (/\bKhorne\b/i.test(uKw)) {
          if (me && U.hasFriendlyWithin(u, 6, 'Skarbrand', ctx, false)) {
            S.models = U.addBonusAttacks(S.models, 1);
            S.ch.push(['ok', 'Rage Embodied (Skarbrand 6" Aura): +1 Attack to melee weapons.']);
          }
          if (me && U.hasFriendlyWithin(u, 6, 'Bloodthirster', ctx, false)) {
            S.hm += 1;
            S.ch.push(['ok', 'Daemon Lord of Khorne (Bloodthirster 6" Aura): +1 to melee Hit rolls.']);
          }
          if (me && u.ldr === 'Skulltaker') {
            S.dw = true;
            S.kx = ((S.kx || '') + ' DW').trim();
            S.cw.push(['ok', 'Devastating Blows (Skulltaker): attached Bloodletters gain [Devastating Wounds].']);
          }
          if (me && u.ldr === 'Bloodmaster') {
            S.wm += 1;
            S.cw.push(['ok', 'Blood Begets Blood (Bloodmaster): +1 to melee Wound rolls.']);
          }
          if (me && u.ldr === 'Skullmaster' && u.chg && /horn/i.test(w.n || '')) {
            S.dw = true;
            S.kx = ((S.kx || '') + ' DW').trim();
            S.cw.push(['ok', "Skullmaster's Fury: Juggernaut bladed horns gain [Devastating Wounds] on the charge."]);
          }
          if (me && U.hasUnitOrLeader(u, 'Karanak') && (/Character|Monster|Vehicle/i.test(t.kw || '') || t.karanakPrey)) {
            S.wra = true;
            S.cw.push(['ok', 'Prey of the Blood God (Karanak): re-roll melee Wound rolls against Prey.']);
          }
          // Rendmaster on Blood Throne: Blood Throne mark / 18" focus against high-value targets
          if (me && (t.bloodThroneTurn === tNo || U.hasFriendlyWithin(t, 18, 'Rendmaster on Blood Throne', ctx, false))) {
            S.S = (S.S || w.S) + 1;
            S.ap += 1;
            S.dmgMod = (S.dmgMod || 0) + 1;
            S.cw.push(['ok', 'Blood Throne (Rendmaster): +1 Strength, +1 AP, and +1 Damage in melee.']);
          }
          if (me && U.hasDet(uSide, 'Blood Legion')) {
            S.r1 = true;
            S.ch.push(['ok', 'Murdercall (Blood Legion): Khorne Daemons re-roll melee Hit rolls of 1.']);
            if (inShadow && u.chg) {
              S.ap += 1;
              S.cs.push(['ok', 'Blood Legion (Shadow of Chaos): +1 AP on the charge.']);
            }
          }
        }

        // ---- NURGLE SYNERGIES ----
        if (/\bNurgle\b/i.test(uKw)) {
          if (me && U.hasFriendlyWithin(u, 6, 'Rotigus', ctx, true)) {
            S.dmgMod = (S.dmgMod || 0) + 1;
            S.cw.push(['ok', 'Virulent Blessing (Rotigus 6" Aura): +1 Damage to Nurgle melee weapons.']);
          }
          if (me && u.ldr === 'Poxbringer') {
            S.critHit = S.critHit ? Math.min(S.critHit, 5) : 5;
            S.ch.push(['ok', 'Locus of Fecundity (Poxbringer): melee Critical Hits on unmodified 5+.']);
          }
          if (u.ldr === 'Spoilpox Scrivener') {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Meet Your Quota (Spoilpox Scrivener): weapons gain [Sustained Hits 1].']);
          }
          if (U.hasDet(uSide, 'Plague Legion') && t.bs) {
            S.wm += 1;
            S.cw.push(['ok', 'Melancholic Miasma (Plague Legion): +1 to Wound against Battle-shocked targets.']);
          }
        }

        // ---- TZEENTCH SYNERGIES ----
        if (/\bTzeentch\b/i.test(uKw)) {
          if (sh && U.hasFriendlyWithin(u, 6, 'Lord of Change', ctx, true)) {
            S.S = (S.S || w.S) + 1;
            S.cw.push(['ok', 'Daemon Lord of Tzeentch (Lord of Change 6" Aura): +1 Strength to ranged attacks.']);
          }
          if (sh && u.ldr === 'Changecaster') {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Changecaster: attached Horrors gain ranged [Sustained Hits 1].']);
          }
          if (me && u.ldr === 'Fateskimmer') {
            S.lh = true;
            S.kx = ((S.kx || '') + ' LH').trim();
            S.ch.push(['ok', 'Fateskimmer: attached Screamers gain melee [Lethal Hits].']);
          }
          if (U.hasDet(uSide, 'Scintillating Legion')) {
            S.r1 = true;
            S.ch.push(['ok', 'Fates in Flux (Scintillating Legion): Tzeentch Daemons re-roll Hit rolls of 1.']);
            if (inShadow) {
              S.wr1 = true;
              S.cw.push(['ok', 'Fates in Flux (Shadow of Chaos): re-roll Wound rolls of 1.']);
            }
          }
        }

        // ---- SLAANESH SYNERGIES ----
        if (/\bSlaanesh\b/i.test(uKw)) {
          if (u.name === 'Shalaxi Helbane' && (/Character|Monster|Vehicle/i.test(t.kw || '') || !!t.ldr)) {
            S.rha = true;
            S.wra = true;
            S.ch.push(['ok', 'Monarch of the Hunt (Shalaxi Helbane): re-roll Hit and Wound rolls vs Character/Monster/Vehicle.']);
          }
          if (me && U.hasFriendlyWithin(u, 6, 'Keeper of Secrets', ctx, false)) {
            S.ap += 1;
            S.cs.push(['ok', 'Daemon Lord of Slaanesh (Keeper of Secrets 6" Aura): +1 AP in melee.']);
          }
          if (me && u.ldr === "Syll'Esske") {
            S.critHit = S.critHit ? Math.min(S.critHit, 5) : 5;
            S.ch.push(['ok', "Regal Authority (Syll'Esske): melee Critical Hits on unmodified 5+."]);
          }
          if (me && U.hasFriendlyWithin(u, 6, 'Tormentbringer', ctx, true)) {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Tormentbringer (6" Aura): melee weapons gain [Sustained Hits 1].']);
          }
          if (me && U.hasFriendlyWithin(t, 6, 'The Masque of Slaanesh', ctx, false)) {
            S.wm += 1;
            S.cw.push(['ok', 'The Eternal Dance (The Masque of Slaanesh): +1 to melee Wound rolls.']);
          }
          if (me && u.name === 'Hellflayer' && /Infantry/i.test(t.kw || '')) {
            S.wm += 1;
            S.cw.push(['ok', 'Bladed Axle (Hellflayer): +1 to melee Wound rolls vs Infantry.']);
          }
          if (me && useSeductiveGambit(u, ctx)) {
            S.wr1 = true;
            if (inShadow) {
              S.rha = true;
              S.ch.push(['ok', 'Seductive Gambit (Shadow of Chaos): re-roll ALL Hit rolls and Wound rolls of 1.']);
            } else {
              S.r1 = true;
              S.ch.push(['ok', 'Seductive Gambit (Legion of Excess): re-roll Hit rolls of 1 and Wound rolls of 1.']);
            }
          }
        }

        if (sh && t.burningStripTurn === tNo) {
          U.stripCover(S, 'Infernal Gaze (Burning Chariot): target loses Benefit of Cover.');
        }
      }

      // ---- DEFENSIVE MODIFIERS ----
      if (tCD) {
        var tKw = t.kw || '';

        // Daemon Prince of Chaos: Prince of Darkness (6" Stealth Aura)
        if (sh && !S.ignoresCover && U.hasFriendlyWithin(t, 6, 'Daemon Prince of Chaos', ctx, true)) {
          S.cv = 1;
          S.ch.push(['bad', 'Prince of Darkness (Daemon Prince 6" Aura): Stealth grants Benefit of Cover.']);
        }
        // Daemon Prince of Chaos: Unholy Vigour (once/battle 3+ Invuln)
        if (t.name === 'Daemon Prince of Chaos' && t.unholyVigourTurn === tNo && S.inv > 3) {
          S.inv = 3;
          S.cs.push(['ok', 'Unholy Vigour: 3+ Invulnerable Save this phase.']);
        }
        // Epidemius: Tally of Pestilence (4+ Invuln for attached Plaguebearers)
        if (t.ldr === 'Epidemius' && S.inv > 4) {
          S.inv = 4;
          S.cs.push(['ok', 'Tally of Pestilence (Epidemius): attached Plaguebearers have a 4+ Invulnerable Save.']);
        }
        // Fluxmaster: Altered Reality / Stealth & -1 melee Hit
        if (U.hasUnitOrLeader(t, 'Fluxmaster')) {
          if (sh && !S.ignoresCover) S.cv = 1;
          if (me) {
            S.hm -= 1;
            S.ch.push(['bad', 'Fluxmaster: -1 to melee Hit rolls against this unit.']);
          }
        }
        // Nurglings: Mischief Makers (6" Aura: -1 melee Hit for non-Monster/Vehicle attackers)
        if (me && !/Monster|Vehicle|Titanic/i.test(u.kw || '') && U.hasFriendlyWithin(u, 6, 'Nurglings', ctx, false) === false &&
            U.hasEnemyWithin(u, 6, 'Nurglings', ctx)) {
          S.hm -= 1;
          S.ch.push(['bad', 'Mischief Makers (Nurglings 6" Aura): -1 to melee Hit rolls.']);
        }
        // Shadow Legion defensive blessings
        if (U.hasDet(tSide, 'Shadow Legion')) {
          if (/\bTzeentch\b/i.test(tKw)) {
            if (sh && !S.ignoresCover) S.cv = 1;
            S.hm -= 1;
            S.ch.push(['bad', 'Penumbral Puppetry (Shadow Legion Tzeentch): Stealth and -1 to Hit rolls.']);
          }
          if (/\bNurgle\b/i.test(tKw) && (S.S || w.S) > (S.T || R.T)) {
            S.wm -= 1;
            S.cw.push(['bad', 'Gloam Rot (Shadow Legion Nurgle): -1 to Wound rolls when S > T.']);
          }
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Merge Shared WH.demonsCombined Pack & Register Faction ---- */

  var spec = {
    name: 'Chaos Daemons',
    alliance: 'chaos',
    dets: DETS,
    units: EXTRA_UNITS,
    weapons: EXTRA_WEAPONS,
    INVL: EXTRA_INVL,
    AB: EXTRA_AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    EPIC: EXTRA_EPIC,
    MAXM: EXTRA_MAXM,
    SZ: EXTRA_SZ,
    ALT: EXTRA_ALT,
    SCOUTS_11E: EXTRA_SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: cdRadius,
    deepStrike: EXTRA_DEEP_STRIKE,
    infiltrators: [],
    fnp: {},
    fnpMW: EXTRA_FNP_MW,
    roles: EXTRA_ROLES,
    aiRole: EXTRA_AI_ROLE,
    hooks: hooks
  };

  // Merge all 35 Undivided, Khorne, Nurgle, Tzeentch, and Slaanesh units while keeping 'Legiones Daemonica'
  spec = WH.demonsCombined.applyTo(spec, { god: 'All', allyKeyword: null });

  WH.registerFaction('chaosdaemons', spec);

  // Fallback AI profiles (upgraded with full tactical hooks when js/ai/chaosdaemons.js loads)
  U.registerProfiles('chaosdaemons', 'daemonic-incursion', {
    'daemonic-incursion': {
      label: 'Daemonic Incursion & Shadow Legion (Greater Daemons & 6" Warp Rifts)',
      preferredDetachments: ['Daemonic Incursion', 'Shadow Legion', 'Warptide', 'Lords of the Warp'],
      roleWeights: { melee: 1.5, hybrid: 1.45, screen: 1.3, gunline: 1.2, artillery: 1.0, transport: 0.5, aircraft: 0.5 },
      advanceBias: 1.25,
      stageInCover: 1.2,
      objectiveBias: 1.4
    },
    'blood-legion': {
      label: 'Blood Legion (Khorne Murdercall & Brass Stampede)',
      preferredDetachments: ['Blood Legion', 'Warptide', 'Cavalcade of Chaos'],
      roleWeights: { melee: 1.65, screen: 1.25, artillery: 1.1, hybrid: 1.1, gunline: 0.8 },
      advanceBias: 1.4,
      stageInCover: 1.15,
      objectiveBias: 1.25
    },
    'plague-legion': {
      label: 'Plague Legion (Nurgle Tally Wall & Melancholic Miasma)',
      preferredDetachments: ['Plague Legion', 'Lords of the Warp', 'Warptide'],
      roleWeights: { melee: 1.45, hybrid: 1.45, screen: 1.35, gunline: 1.1, artillery: 0.9 },
      advanceBias: 1.15,
      stageInCover: 1.15,
      objectiveBias: 1.5
    },
    'scintillating-legion': {
      label: 'Scintillating Legion (Tzeentch Fates in Flux & Warpfire)',
      preferredDetachments: ['Scintillating Legion', 'Warptide', 'Lords of the Warp'],
      roleWeights: { gunline: 1.55, screen: 1.4, artillery: 1.35, melee: 1.15, hybrid: 1.2 },
      advanceBias: 1.1,
      stageInCover: 1.35,
      objectiveBias: 1.38
    },
    'legion-of-excess': {
      label: 'Legion of Excess & Cavalcade (Slaanesh Seductive Gambit Blitz)',
      preferredDetachments: ['Legion of Excess', 'Cavalcade of Chaos', 'Lords of the Warp'],
      roleWeights: { melee: 1.6, screen: 1.35, hybrid: 1.3, gunline: 1.05, artillery: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.2,
      objectiveBias: 1.35
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);