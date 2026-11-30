// js/factions/custodes.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/custodes.js requires js/registry.js to be loaded first.');
  }

  // 11th Edition Codex: Adeptus Custodes (6 Martial Ka'tah stances)
  var KATAH = {
    con: ['Conservai', 'May perform actions while Engaged or Battle-shocked, and may shoot while performing actions.'],
    cal: ['Calistus', 'May move through all enemy and friendly models during Normal, Advance or Fall Back moves (+2" Move in Solar Watch).'],
    sal: ['Salvus', 'Ranged attacks ignore negative modifiers to BS, Hit rolls and Wound rolls (+6" Range in Aquilon Shield).'],
    dac: ['Dacatarai', 'Re-roll Hit rolls of 1 in melee against targets that are not Monster, Vehicle or Titanic.'],
    kap: ['Kaptaris', 'Incoming melee attacks suffer -1 to Hit rolls.'],
    ren: ['Rendax', 'Melee attacks gain Lethal Hits against Monster, Vehicle and Titanic targets.']
  };

  WH.data = WH.data || {};
  WH.data.KT = Object.assign(WH.data.KT || {}, KATAH);

  // All 13 Detachments from Codex: Adeptus Custodes (October 2026)
  var DETS = [
    'Guardians of the Throne',
    'Aquilon Shield',
    'Dread Host',
    'Emissaries Imperatus',
    "Emperor's Chosen",
    'Shadowkeepers',
    'Solar Watch',
    'Auric Champions',
    'Honoured Companions',
    'Lions of the Emperor',
    'Might of the Moritoi',
    'Grav-assault Force',
    'Null Maiden Vigil'
  ];

  var UNITS = [
    // Epic Heroes
    'Trajann Valoris|265|1|Infantry, Character, Epic Hero|M8 T7 Sv2+ W10 Ld5+ OC2',

    // Characters
    'Shield-Captain|180|1|Infantry, Character, Officer|M8 T7 Sv2+ W8 Ld6+ OC2',
    'Blade Champion|175|1|Infantry, Character, Officer|M8 T7 Sv2+ W8 Ld6+ OC2',
    'Shield-Captain in Allarus Armour|185|1|Infantry, Character, Officer, Terminator|M7 T8 Sv2+ W9 Ld6+ OC2',
    'Shield-Captain on Dawneagle Jetbike|205|1|Mounted, Character, Officer, Fly|M12 T8 Sv2+ W10 Ld6+ OC2',
    'Knight-Centura|85|1|Infantry, Character, Anathema Psykana|M6 T3 Sv3+ W4 Ld6+ OC1',

    // Battleline
    'Custodian Guard|240|3|Infantry, Battleline|M8 T7 Sv2+ W5 Ld6+ OC2',
    'Sentinel Guard|240|3|Infantry, Battleline|M8 T7 Sv2+ W6 Ld6+ OC2',

    // Infantry & Terminators
    'Custodian Wardens|200|2|Infantry, Elite|M8 T7 Sv2+ W6 Ld6+ OC2',
    'Allarus Custodians|180|2|Infantry, Elite, Terminator|M7 T8 Sv2+ W6 Ld6+ OC2',
    'Aquilon Terminators with Solarite Power Gauntlets|285|3|Infantry, Elite, Terminator|M7 T8 Sv2+ W6 Ld6+ OC2',
    'Aquilon Terminators with Solarite Power Talons|270|3|Infantry, Elite, Terminator|M7 T8 Sv2+ W6 Ld6+ OC2',
    // TODO(11e-verify): Confirm exact 11e Toughness/Wounds for Venatari & Gyrfalcon Jetbike Sodality
    'Venatari with Kinetic Destroyers|255|3|Infantry, Elite, Fly|M12 T6 Sv2+ W4 Ld6+ OC2',
    'Venatari with Verutum Lances|270|3|Infantry, Elite, Fly|M12 T6 Sv2+ W4 Ld6+ OC2',
    'Prosecutors|45|4|Infantry, Anathema Psykana|M6 T3 Sv3+ W1 Ld6+ OC2',
    'Vigilators|50|4|Infantry, Anathema Psykana|M6 T3 Sv3+ W1 Ld6+ OC2',
    'Witchseekers|55|4|Infantry, Anathema Psykana|M6 T3 Sv3+ W1 Ld6+ OC2',

    // Mounted
    'Vertus Praetors|220|2|Mounted, Fly|M12 T8 Sv2+ W7 Ld6+ OC2',
    'Gyrfalcon Jetbike Sodality|260|2|Mounted, Fly|M12 T8 Sv2+ W7 Ld6+ OC2',

    // Walkers & Dreadnoughts
    'Contemptor-Achillus Dreadnought|220|1|Vehicle, Walker|M8 T9 Sv2+ W10 Ld6+ OC3',
    'Contemptor-Galatus Dreadnought|220|1|Vehicle, Walker|M8 T9 Sv2+ W10 Ld6+ OC3',
    'Telemon Heavy Dreadnought|280|1|Vehicle, Walker|M10 T11 Sv2+ W14 Ld6+ OC4',

    // Grav-Vehicles, Transports & Imperial Armour Aircraft
    // TODO(11e-verify): Confirm exact 11e Toughness/Wounds for Pallas Grav-Attack, Orion & Ares
    'Pallas Grav-Attack|135|1|Vehicle, Fly, Grav-Attack|M14 T8 Sv2+ W8 Ld6+ OC2',
    'Caladius Grav-Tank|230|1|Vehicle, Fly, Grav-Attack|M10 T11 Sv2+ W14 Ld6+ OC4',
    'Caladius Annihilator Grav-Tank|250|1|Vehicle, Fly, Grav-Attack|M10 T11 Sv2+ W14 Ld6+ OC4',
    'Coronus Grav-Carrier|225|1|Vehicle, Transport, Fly, Grav-Attack|M10 T12 Sv2+ W16 Ld6+ OC5',
    'Anathema Psykana Rhino|70|1|Vehicle, Transport, Anathema Psykana|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Orion Assault Dropship|690|1|Vehicle, Transport, Titanic, Aircraft, Fly|M20 T12 Sv2+ W22 Ld6+ OC0',
    'Ares Gunship|580|1|Vehicle, Titanic, Aircraft, Fly|M20 T12 Sv2+ W22 Ld6+ OC0'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes & Characters
    "Trajann Valoris|Eagle's Scream|r|24|2|2|6|-2|2|RF",
    "Trajann Valoris|Watcher's Axe|m||6|2|12|-3|4|",
    'Shield-Captain|Guardian Spear (Ranged)|r|24|2|2|5|-1|2|RF',
    'Shield-Captain|Guardian Spear (Melee)|m||7|2|8|-2|2|',
    'Blade Champion|Vaultswords (Behemor)|m||8|2|8|-3|2|PREC',
    'Blade Champion|Vaultswords (Victus)|m||5|2|10|-3|3|DW',
    'Shield-Captain in Allarus Armour|Balistus Grenade Launcher|r|18|3|2|5|-1|1|BL',
    'Shield-Captain in Allarus Armour|Castellan Axe (Ranged)|r|24|2|2|5|-1|2|RF',
    'Shield-Captain in Allarus Armour|Castellan Axe|m||6|2|10|-2|4|',
    'Shield-Captain on Dawneagle Jetbike|Salvo Launcher|r|24|2|2|10|-2|D3+2|',
    'Shield-Captain on Dawneagle Jetbike|Interceptor Lance|m||8|2|8|-2|2|',
    'Knight-Centura|Executioner Greatblade|m||3|3|5|-2|2|DW',

    // Battleline & Infantry
    'Custodian Guard|Guardian Spear (Ranged)|r|24|2|2|5|-1|2|RF',
    'Custodian Guard|Guardian Spear (Melee)|m||6|2|8|-2|2|',
    'Sentinel Guard|Sentinel Blade (Ranged)|r|12|2|2|4|-1|2|PIS',
    'Sentinel Guard|Sentinel Blade (Melee)|m||6|2|6|-2|1|',
    'Custodian Wardens|Castellan Axe (Ranged)|r|24|2|2|5|-1|2|RF',
    'Custodian Wardens|Castellan Axe|m||5|2|10|-2|4|',
    'Allarus Custodians|Balistus Grenade Launcher|r|18|3|2|5|-1|1|BL',
    'Allarus Custodians|Guardian Spear (Ranged)|r|24|2|2|5|-1|2|RF',
    'Allarus Custodians|Guardian Spear (Melee)|m||6|2|8|-2|2|',
    'Aquilon Terminators with Solarite Power Gauntlets|Adrathic Combi-destructor|r|18|2|2|6|-2|3|RF',
    'Aquilon Terminators with Solarite Power Gauntlets|Solarite Power Gauntlet|m||5|2|10|-2|3|',
    'Aquilon Terminators with Solarite Power Talons|Adrathic Combi-destructor|r|18|2|2|6|-2|3|RF',
    'Aquilon Terminators with Solarite Power Talons|Solarite Power Talons|m||7|2|7|-2|2|',
    'Venatari with Kinetic Destroyers|Kinetic Destroyer (x2)|r|18|4|2|6|-1|1|PIS SH1',
    'Venatari with Kinetic Destroyers|Tarsus Buckler & Close Combat|m||5|2|6|-1|1|',
    'Venatari with Verutum Lances|Verutum Lance (Ranged)|r|18|2|2|5|-1|2|Assault',
    'Venatari with Verutum Lances|Verutum Lance (Melee)|m||5|2|8|-2|2|',
    'Prosecutors|Boltgun|r|24|2|3|4|0|1|RF',
    'Prosecutors|Close Combat Weapon|m||2|3|3|0|1|',
    'Vigilators|Executioner Greatblade|m||3|3|5|-2|2|DW',
    'Witchseekers|Witchseeker Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover, Anti-Psyker 4+',
    'Witchseekers|Close Combat Weapon|m||2|3|3|0|1|',

    // Mounted
    'Vertus Praetors|Hurricane Bolter|r|18|3|2|5|-1|2|RF',
    'Vertus Praetors|Interceptor Lance|m||8|2|8|-2|2|',
    'Gyrfalcon Jetbike Sodality|Lastrum Bolt Cannon|r|36|3|2|6|-1|2|SH1',
    'Gyrfalcon Jetbike Sodality|Solarite Power Lance|m||6|2|8|-2|2|',

    // Walkers & Dreadnoughts
    'Contemptor-Achillus Dreadnought|Achillus Dreadspear (Ranged)|r|12|1|2|9|-2|3|',
    'Contemptor-Achillus Dreadnought|Lastrum Storm Bolters (x2)|r|24|4|2|5|-1|1|RF',
    'Contemptor-Achillus Dreadnought|Achillus Dreadspear (Melee)|m||6|2|12|-2|D6+1|',
    'Contemptor-Galatus Dreadnought|Galatus Warblade (Ranged)|r|12|D6|?|6|-1|1|Torrent, Ignores Cover',
    'Contemptor-Galatus Dreadnought|Galatus Warblade (Melee)|m||8|2|8|-2|3|',
    'Telemon Heavy Dreadnought|Spiculus Bolt Launcher|r|36|6|2|5|-1|1|BL',
    'Telemon Heavy Dreadnought|Twin Neutronium Cascade Projectors (x2)|r|12|6|?|7|-2|1|BL Torrent',
    'Telemon Heavy Dreadnought|Dual Caestus Fists|m||7|2|14|-3|4|',

    // Grav-Vehicles, Transports & Aircraft
    'Pallas Grav-Attack|Twin Arachnus Blaze Cannon|r|36|4|2|9|-2|3|',
    'Pallas Grav-Attack|Armoured Hull|m||4|4|6|0|1|',
    'Caladius Grav-Tank|Iliastus Accelerator Cannon|r|48|8|2|10|-1|3|RF',
    'Caladius Grav-Tank|Twin Lastrum Bolt Cannon|r|36|3|2|6|-1|2|SH1',
    'Caladius Grav-Tank|Armoured Hull|m||4|4|6|0|1|',
    'Caladius Annihilator Grav-Tank|Arachnus Blaze Carronade|r|48|4|2|12|-3|D6+2|LH',
    'Caladius Annihilator Grav-Tank|Twin Lastrum Bolt Cannon|r|36|3|2|6|-1|2|SH1',
    'Caladius Annihilator Grav-Tank|Armoured Hull|m||4|4|6|0|1|',
    'Coronus Grav-Carrier|Twin Arachnus Blaze Cannon|r|36|4|2|9|-2|3|',
    'Coronus Grav-Carrier|Twin Lastrum Bolt Cannon|r|36|3|2|6|-1|2|SH1',
    'Coronus Grav-Carrier|Armoured Hull|m||6|4|8|0|1|',
    'Anathema Psykana Rhino|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Anathema Psykana Rhino|Armoured Tracks|m||3|4|6|0|1|',
    'Orion Assault Dropship|Arachnus Heavy Blaze Cannon (x2)|r|48|4|2|12|-3|D6+1|',
    'Orion Assault Dropship|Twin Lastrum Bolt Cannon (x2)|r|36|6|2|6|-1|2|SH1',
    'Orion Assault Dropship|Spiculus Heavy Bolt Launcher (x2)|r|36|2D6|2|7|-1|2|BL',
    'Orion Assault Dropship|Armoured Hull|m||6|4|9|0|1|',
    'Ares Gunship|Arachnus Heavy Blaze Cannon (x2)|r|48|4|2|12|-3|D6+1|',
    'Ares Gunship|Arachnus Magna-blaze Cannon|r|36|3|2|18|-4|D6+6|',
    'Ares Gunship|Armoured Hull|m||6|4|9|0|1|'
  ].join('\n');

  var INVL = {
    'Trajann Valoris': 4,
    'Shield-Captain': 4,
    'Blade Champion': 4,
    'Shield-Captain in Allarus Armour': 4,
    'Shield-Captain on Dawneagle Jetbike': 4,
    'Custodian Guard': 4,
    'Sentinel Guard': 4,
    'Custodian Wardens': 4,
    'Allarus Custodians': 4,
    'Aquilon Terminators with Solarite Power Gauntlets': 4,
    'Aquilon Terminators with Solarite Power Talons': 4,
    'Venatari with Kinetic Destroyers': 4,
    'Venatari with Verutum Lances': 4,
    'Vertus Praetors': 4,
    'Gyrfalcon Jetbike Sodality': 4,
    'Contemptor-Achillus Dreadnought': 4,
    'Contemptor-Galatus Dreadnought': 4,
    'Telemon Heavy Dreadnought': 4,
    'Pallas Grav-Attack': 5,
    'Caladius Grav-Tank': 5,
    'Caladius Annihilator Grav-Tank': 5,
    'Coronus Grav-Carrier': 5,
    'Orion Assault Dropship': 5,
    'Ares Gunship': 5
  };

  var AB = {
    'Trajann Valoris': [
      'Captain-General (Aura): friendly Adeptus Custodes non-Monster/Vehicle units within 6 Units re-roll Hit rolls of 1 and Wound rolls of 1.',
      'Aquila Commander: generates +1 CP at the start of each Battle Round. Leads Custodian Guard, Sentinel Guard, Custodian Wardens, Allarus Custodians or Aquilon Terminators.'
    ],
    'Shield-Captain': [
      'Master of the Stances: once per battle round, attached unit may use a second Martial Ka\u2019tah stance. Leads Custodian Guard, Sentinel Guard or Custodian Wardens.'
    ],
    'Blade Champion': [
      'Martial Inspiration: attached unit may re-roll its Charge roll (free, no CP).',
      'Mark of the Champion: +1 to Wound against a nominated enemy unit. Leads Custodian Guard, Sentinel Guard or Custodian Wardens.'
    ],
    'Shield-Captain in Allarus Armour': [
      'Auric Exemplar: reduces damage allocated to this model to 1 once per battle. Leads Allarus Custodians or Aquilon Terminators.'
    ],
    'Shield-Captain on Dawneagle Jetbike': [
      'Sweeping Advance: once per battle after fighting, attached unit may make a 6-Unit Normal move. Leads Vertus Praetors or Gyrfalcon Jetbike Sodality.'
    ],
    'Knight-Centura': [
      'Seeker\u2019s Instinct: attached unit adds +2 Units to Move, Advance and Charge rolls. Daughters of the Abyss (FNP 3+ vs Psychic). Leads Prosecutors, Vigilators or Witchseekers.'
    ],
    'Custodian Guard': [
      'Stand Vigil: re-roll Wound rolls of 1 (all Wound rolls while within 3 Units of an Objective).',
      'Martial Guardians: melee attacks gain Sustained Hits 1.'
    ],
    'Sentinel Guard': [
      'Bastion of Auramite: melee attacks gain Lethal Hits while within 3 Units of an Objective (or against targets on an Objective).'
    ],
    'Custodian Wardens': [
      'Living Fortress: incoming attacks worsen their AP by 1 (minimum 0).',
      'Resolute Will: once per battle, give this unit Feel No Pain 4+ until the end of the current phase.'
    ],
    'Allarus Custodians': [
      'Slayers of Tyrants: +1 to Wound (and re-roll Wound rolls) against targets with higher Toughness, Monsters, Vehicles or Characters.',
      'From Golden Light: eligible for Deep Strike.'
    ],
    'Aquilon Terminators with Solarite Power Gauntlets': [
      'Heavy Assault Terminators: Deep Strike. Re-roll Wound rolls of 1 in melee.'
    ],
    'Aquilon Terminators with Solarite Power Talons': [
      'Heavy Assault Terminators: Deep Strike. Twin-linked Solarite Power Talons re-roll Wound rolls in melee.'
    ],
    'Venatari with Kinetic Destroyers': [
      'Swooping Dive: Deep Strike; may Rapid Ingress for 0 CP. Tarsus Bucklers worsen incoming AP by 1 in melee.'
    ],
    'Venatari with Verutum Lances': [
      'Swooping Dive: Deep Strike; may Rapid Ingress for 0 CP. Verutum Lances gain Lance (+1 to Wound on Charge).'
    ],
    'Vertus Praetors': [
      'Turbo-boost: add +6 Units when Advancing. Quicksilver Execution: melee attacks gain Sustained Hits 1 on Charge.'
    ],
    'Gyrfalcon Jetbike Sodality': [
      'Hunter-Killers: re-roll Hit rolls of 1 when shooting Monsters or Vehicles.'
    ],
    'Contemptor-Achillus Dreadnought': [
      'Dread Foe: inflicts D3 Mortal Wounds on a 2+ after finishing a Charge move.'
    ],
    'Contemptor-Galatus Dreadnought': [
      'Galatus Shield: incoming attacks suffer -1 to Hit in melee.'
    ],
    'Telemon Heavy Dreadnought': [
      'Guardian Eternal: subtract 1 from incoming Damage characteristics (minimum 1).'
    ],
    'Pallas Grav-Attack': [
      'Outrider Escort: re-roll Hit rolls of 1 against targets within 18 Units.'
    ],
    'Caladius Grav-Tank': [
      'Advanced Fire Control: re-roll Wound rolls of 1 against non-Monster/Vehicle units.'
    ],
    'Caladius Annihilator Grav-Tank': [
      'Tank Hunter: re-roll Wound rolls against Monster and Vehicle units.'
    ],
    'Coronus Grav-Carrier': [
      'Carries 8 Adeptus Custodes Infantry models.',
      'Shock Disembark: embarked units may disembark after this Transport Advances. Evasive Manoeuvres: moves D6 Units when losing wounds in Shooting.'
    ],
    'Anathema Psykana Rhino': [
      'Carries 12 Anathema Psykana Infantry models. Shock Disembark: embarked units may disembark after this Transport Advances.'
    ],
    'Prosecutors': [
      'Daughters of the Abyss: Feel No Pain 3+ against Psychic attacks. Purity of Execution: Lethal Hits against Psykers.'
    ],
    'Vigilators': [
      'Daughters of the Abyss: Feel No Pain 3+ against Psychic attacks. Deft Parry: -1 to Hit against incoming melee attacks.'
    ],
    'Witchseekers': [
      'Daughters of the Abyss: Feel No Pain 3+ against Psychic attacks. Sanctified Flames: enemy units hit must take a Battle-shock test.'
    ]
  };

  var DB = {
    'Guardians of the Throne': 'Martial Mastery: melee weapons gain Sustained Hits 1 (or Lethal Hits against Monster/Vehicle targets).',
    'Aquilon Shield': 'Gilded Guardians: non-Monster/Vehicle units within range of an Objective suffer -1 to Wound from ranged attacks with S > T. Favoured Ka\u2019tah (Salvus): +6" ranged weapon range.',
    'Dread Host': 'Instruments of the Emperor\u2019s Wrath: friendly Adeptus Custodes units re-roll Charge rolls. Favoured Ka\u2019tah (Dacatarai): enemies within Engagement Range subtract 2" from Pile-in and Consolidation moves.',
    'Emissaries Imperatus': 'Heralds of the Throne: friendly Adeptus Custodes units gain Fights First. Favoured Ka\u2019tah (Conservai): may perform actions after Advancing or Falling Back.',
    "Emperor's Chosen": 'Magna Imperator: re-roll Hit rolls of 1 and Wound rolls of 1 each time a unit shoots or fights. Favoured Ka\u2019tah (Rendax): deal D3 Mortal Wounds to an engaged Monster/Vehicle.',
    'Shadowkeepers': 'Grim Responsibility: non-Monster/Vehicle units suffer -1 to Wound from melee attacks with S > T. Favoured Ka\u2019tah (Kaptaris): engaged enemies take a Battle-shock test at -1.',
    'Solar Watch': 'Talon Sortie: units may declare a Charge after Falling Back. Favoured Ka\u2019tah (Calistus): +2 Units to Move.',
    'Auric Champions': 'Slayers of Tyrants: +1 to Wound against a nominated enemy unit/Character each Command Phase.',
    'Honoured Companions': 'Trusted Sentinels: re-roll Wound rolls of 1 while within range of an Objective.',
    'Lions of the Emperor': 'On Gilded Wings: when a non-Vehicle unit attacks and no other friendly unit is within 6 Units, add +1 to Hit and +1 to Wound rolls.',
    'Might of the Moritoi': 'Moritoi Ancients: Walker units add +2 Units to Move, +1 to Advance and Charge rolls, +2 OC at Starting Strength, and re-roll Hit/Wound 1s below Half-Strength.',
    'Grav-assault Force': 'Anti-Gravitic Supremacy: Grav-Attack vehicles gain a 4+ Invulnerable Save against ranged attacks.',
    'Null Maiden Vigil': 'Psychic Abomination: Prosecutors gain Battleline; enemies within 12 Units of Anathema Psykana take Battle-shock at -1 and suffer -1 to Hit while Battle-shocked.'
  };

  var DET = {
    'Guardians of the Throne': 'Martial Mastery',
    'Aquilon Shield': 'Gilded Guardians',
    'Dread Host': 'Instruments of the Emperor\u2019s Wrath',
    'Emissaries Imperatus': 'Heralds of the Throne',
    "Emperor's Chosen": 'Magna Imperator',
    'Shadowkeepers': 'Grim Responsibility',
    'Solar Watch': 'Talon Sortie',
    'Auric Champions': 'Slayers of Tyrants',
    'Honoured Companions': 'Trusted Sentinels',
    'Lions of the Emperor': 'On Gilded Wings',
    'Might of the Moritoi': 'Moritoi Ancients',
    'Grav-assault Force': 'Anti-Gravitic Supremacy',
    'Null Maiden Vigil': 'Psychic Abomination'
  };

  // 11th Edition Codex: Adeptus Custodes DP costs (3 DP general, 2 DP Shield Hosts, 1 DP specialist)
  var DPC = {
    'Guardians of the Throne': 3,
    'Aquilon Shield': 2,
    'Dread Host': 2,
    'Emissaries Imperatus': 2,
    "Emperor's Chosen": 2,
    'Shadowkeepers': 2,
    'Solar Watch': 2,
    'Auric Champions': 1,
    'Honoured Companions': 1,
    'Lions of the Emperor': 1,
    'Might of the Moritoi': 1,
    'Grav-assault Force': 1,
    'Null Maiden Vigil': 1
  };

  var EPIC = {
    'Trajann Valoris': [
      'Custodian Guard',
      'Sentinel Guard',
      'Custodian Wardens',
      'Allarus Custodians',
      'Aquilon Terminators with Solarite Power Gauntlets',
      'Aquilon Terminators with Solarite Power Talons'
    ],
    'Shield-Captain': ['Custodian Guard', 'Sentinel Guard', 'Custodian Wardens'],
    'Blade Champion': ['Custodian Guard', 'Sentinel Guard', 'Custodian Wardens'],
    'Shield-Captain in Allarus Armour': [
      'Allarus Custodians',
      'Aquilon Terminators with Solarite Power Gauntlets',
      'Aquilon Terminators with Solarite Power Talons'
    ],
    'Shield-Captain on Dawneagle Jetbike': ['Vertus Praetors', 'Gyrfalcon Jetbike Sodality'],
    'Knight-Centura': ['Prosecutors', 'Vigilators', 'Witchseekers']
  };

  var MAXM = {
    'Custodian Wardens': 2,
    'Allarus Custodians': 2,
    'Vertus Praetors': 2,
    'Prosecutors': 2,
    'Vigilators': 2,
    'Witchseekers': 2
  };

  // Non-linear squad size / points tiers (Codex: Adeptus Custodes & October 2026 MFM)
  var SZ = {
    'Custodian Wardens': [[2, 200], [3, 295]],
    'Allarus Custodians': [[2, 180], [3, 270]],
    'Prosecutors': [[4, 45], [5, 55]],
    'Vigilators': [[4, 50], [5, 55]],
    'Witchseekers': [[4, 55], [5, 60]]
  };

  var ALT = {
    'Shield-Captain': {
      sq: [
        {
          n: 'Paragon Blade & Praesidium Shield (+1 W)',
          rep: ['Guardian Spear (Ranged)', 'Guardian Spear (Melee)'],
          dW: 1,
          w: [
            'Sentinel Blade|r|12|2|2|4|-1|2|PIS',
            'Paragon Blade|m||7|2|7|-2|2|'
          ]
        },
        {
          n: 'Pyrithite Spear & Praesidium Shield (+1 W)',
          rep: ['Guardian Spear (Ranged)', 'Guardian Spear (Melee)'],
          dW: 1,
          w: [
            'Pyrithite Spear (Melta)|r|12|2|2|9|-4|D6|Melta 2',
            'Pyrithite Spear (Melee)|m||7|2|8|-2|2|'
          ]
        }
      ]
    },
    'Shield-Captain in Allarus Armour': {
      sq: [
        {
          n: 'Guardian Spear',
          rep: ['Castellan Axe (Ranged)', 'Castellan Axe'],
          w: [
            'Guardian Spear (Ranged)|r|24|2|2|5|-1|2|RF',
            'Guardian Spear (Melee)|m||7|2|8|-2|2|'
          ]
        }
      ]
    },
    'Shield-Captain on Dawneagle Jetbike': {
      sq: [
        {
          n: 'Hurricane Bolter',
          rep: ['Salvo Launcher'],
          w: ['Hurricane Bolter|r|18|3|2|5|-1|2|RF']
        }
      ]
    },
    'Custodian Wardens': {
      sq: [
        {
          n: 'Guardian Spears',
          rep: ['Castellan Axe (Ranged)', 'Castellan Axe'],
          w: [
            'Guardian Spear (Ranged)|r|24|2|2|5|-1|2|RF',
            'Guardian Spear (Melee)|m||6|2|8|-2|2|'
          ]
        }
      ]
    },
    'Allarus Custodians': {
      sq: [
        {
          n: 'Castellan Axes',
          rep: ['Guardian Spear (Ranged)', 'Guardian Spear (Melee)'],
          w: [
            'Castellan Axe (Ranged)|r|24|2|2|5|-1|2|RF',
            'Castellan Axe|m||5|2|10|-2|4|'
          ]
        }
      ]
    },
    'Aquilon Terminators with Solarite Power Gauntlets': {
      sq: [
        {
          n: 'Infernus Firepikes',
          rep: ['Adrathic Combi-destructor'],
          w: ['Infernus Firepike|r|12|D6|?|6|-1|1|Torrent, Ignores Cover']
        },
        {
          n: 'Twin Lastrum Storm Bolters',
          rep: ['Adrathic Combi-destructor'],
          w: ['Twin Lastrum Storm Bolter|r|24|4|2|5|-1|1|RF']
        }
      ]
    },
    'Vertus Praetors': {
      sq: [
        {
          n: 'Salvo Launchers',
          rep: ['Hurricane Bolter'],
          w: ['Salvo Launcher|r|24|2|2|10|-2|D3+2|']
        }
      ]
    },
    'Gyrfalcon Jetbike Sodality': {
      sq: [
        {
          n: 'Adrathic Devastators',
          rep: ['Lastrum Bolt Cannon'],
          w: ['Adrathic Devastator|r|18|1|2|10|-3|3|']
        },
        {
          n: 'Twin Corvae Las-pulsers',
          rep: ['Lastrum Bolt Cannon'],
          w: ['Twin Corvae Las-pulser|r|24|2|2|9|-2|2|']
        }
      ]
    },
    'Contemptor-Achillus Dreadnought': {
      md: [
        {
          g: 'Wrist Weapons (default Lastrum Storm Bolters)',
          cap: 1,
          o: [
            { n: 'Twin Adrathic Destructors', slot: 'r', w: ['Twin Adrathic Destructors|r|18|2|2|10|-3|3|'] },
            { n: 'Infernus Incinerators (x2)', slot: 'r', w: ['Infernus Incinerators (x2)|r|12|2D6|?|6|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Telemon Heavy Dreadnought': {
      sq: [
        {
          n: 'Arachnus Storm Cannon & Caestus Fist',
          rep: ['Dual Caestus Fists'],
          w: [
            'Arachnus Storm Cannon|r|24|12|2|6|-1|1|DW SH1',
            'Caestus Fist|m||5|2|14|-3|4|'
          ]
        },
        {
          n: 'Adrathic Desolator & Caestus Fist',
          rep: ['Dual Caestus Fists'],
          w: [
            'Adrathic Desolator|r|24|4|2|10|-2|4|',
            'Caestus Fist|m||5|2|14|-3|4|'
          ]
        },
        {
          n: 'Iliastus Accelerator Culverin & Caestus Fist',
          rep: ['Dual Caestus Fists'],
          w: [
            'Iliastus Accelerator Culverin|r|48|3|2|10|-1|3|RF',
            'Caestus Fist|m||5|2|14|-3|4|'
          ]
        }
      ]
    }
  };

  var CAP = {
    'Coronus Grav-Carrier': 8,
    'Anathema Psykana Rhino': 12,
    'Orion Assault Dropship': 12
  };

  var FDECK = {
    'Anathema Psykana Rhino': 2
  };

  // Rectangular hull dimensions only (round-base Dreadnought Walkers stay circular so they traverse terrain naturally)
  var V_DIM = {
    'Anathema Psykana Rhino': { l: 4.5, w: 3 },
    'Pallas Grav-Attack': { l: 3.5, w: 2.5 },
    'Caladius Grav-Tank': { l: 5.5, w: 4 },
    'Caladius Annihilator Grav-Tank': { l: 5.5, w: 4 },
    'Coronus Grav-Carrier': { l: 6.5, w: 4.2 },
    'Orion Assault Dropship': { l: 9.5, w: 8.5 },
    'Ares Gunship': { l: 9.5, w: 8.5 }
  };

  var ARMYRULE = {
    t: 'Martial Ka\u2019tah & Aegis of the Emperor',
    d: 'Aegis of the Emperor: Adeptus Custodes units have Feel No Pain 5+ against Mortal Wounds. Martial Ka\u2019tah: at the start of your Command Phase, friendly units are Readied and may adopt one of six stances until your next Command Phase.',
    l: [
      ['Conservai', 'May perform actions while Engaged or Battle-shocked, and shoot while performing actions.'],
      ['Calistus', 'May move through all models during Normal, Advance or Fall Back moves.'],
      ['Salvus', 'Ranged attacks ignore negative modifiers to BS, Hit and Wound rolls.'],
      ['Dacatarai', 'Re-roll Hit rolls of 1 in melee against non-Monster/Vehicle targets.'],
      ['Kaptaris', 'Incoming melee attacks suffer -1 to Hit.'],
      ['Rendax', 'Melee attacks gain Lethal Hits against Monster, Vehicle and Titanic targets.']
    ]
  };

  var DEEP_STRIKE = [
    'Allarus Custodians',
    'Shield-Captain in Allarus Armour',
    'Aquilon Terminators with Solarite Power Gauntlets',
    'Aquilon Terminators with Solarite Power Talons',
    'Venatari with Kinetic Destroyers',
    'Venatari with Verutum Lances'
  ];

  var FNP_MW = {
    'Trajann Valoris': 5,
    'Shield-Captain': 5,
    'Blade Champion': 5,
    'Shield-Captain in Allarus Armour': 5,
    'Shield-Captain on Dawneagle Jetbike': 5,
    'Custodian Guard': 5,
    'Sentinel Guard': 5,
    'Custodian Wardens': 5,
    'Allarus Custodians': 5,
    'Aquilon Terminators with Solarite Power Gauntlets': 5,
    'Aquilon Terminators with Solarite Power Talons': 5,
    'Venatari with Kinetic Destroyers': 5,
    'Venatari with Verutum Lances': 5,
    'Vertus Praetors': 5,
    'Gyrfalcon Jetbike Sodality': 5,
    'Contemptor-Achillus Dreadnought': 5,
    'Contemptor-Galatus Dreadnought': 5,
    'Telemon Heavy Dreadnought': 5,
    'Pallas Grav-Attack': 5,
    'Caladius Grav-Tank': 5,
    'Caladius Annihilator Grav-Tank': 5,
    'Coronus Grav-Carrier': 5,
    'Orion Assault Dropship': 5,
    'Ares Gunship': 5
  };

  var ROLES = {
    screen: ['Prosecutors', 'Witchseekers'],
    artillery: [],
    gunline: [
      'Caladius Grav-Tank',
      'Caladius Annihilator Grav-Tank',
      'Pallas Grav-Attack',
      'Ares Gunship'
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Trajann Valoris': 'melee',
    'Shield-Captain': 'melee',
    'Blade Champion': 'melee',
    'Shield-Captain in Allarus Armour': 'melee',
    'Shield-Captain on Dawneagle Jetbike': 'hybrid',
    'Knight-Centura': 'melee',
    'Custodian Guard': 'hybrid',
    'Sentinel Guard': 'melee',
    'Custodian Wardens': 'hybrid',
    'Allarus Custodians': 'hybrid',
    'Aquilon Terminators with Solarite Power Gauntlets': 'hybrid',
    'Aquilon Terminators with Solarite Power Talons': 'hybrid',
    'Venatari with Kinetic Destroyers': 'hybrid',
    'Venatari with Verutum Lances': 'melee',
    'Prosecutors': 'screen',
    'Vigilators': 'melee',
    'Witchseekers': 'screen',
    'Vertus Praetors': 'hybrid',
    'Gyrfalcon Jetbike Sodality': 'hybrid',
    'Contemptor-Achillus Dreadnought': 'melee',
    'Contemptor-Galatus Dreadnought': 'melee',
    'Telemon Heavy Dreadnought': 'hybrid',
    'Pallas Grav-Attack': 'gunline',
    'Caladius Grav-Tank': 'gunline',
    'Caladius Annihilator Grav-Tank': 'gunline',
    'Coronus Grav-Carrier': 'transport',
    'Anathema Psykana Rhino': 'transport',
    'Orion Assault Dropship': 'aircraft',
    'Ares Gunship': 'aircraft'
  };

  /* ---- Helpers ---- */

  function isCustodesArmy(army) {
    return !!(army && army.f === 'custodes');
  }

  function hasDet(army, name) {
    return !!(army && Array.isArray(army.dets) && army.dets.indexOf(name) !== -1);
  }

  function custodesRadius(kw, nm) {
    if (nm === 'Telemon Heavy Dreadnought') return 1.95;
    if (/Titanic|Aircraft/.test(kw || '')) return 3;
    if (/Walker|Transport|Vehicle/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
    if (/Anathema Psykana/.test(kw || '')) return 0.65;
    return 0.8;
  }

  function startingWounds(u) {
    var m = /W(\d+)/.exec((u && u.stats) || '');
    return m ? +m[1] : 1;
  }

  function isAtStartingStrength(u) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length >= u.n;
    var w0 = startingWounds(u);
    var m0 = u.models[0];
    return (m0.w == null ? w0 : m0.w) >= w0;
  }

  function isBelowHalfStrength(u) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length * 2 < u.n;
    var w0 = startingWounds(u);
    var m0 = u.models[0];
    return (m0.w == null ? w0 : m0.w) * 2 < w0;
  }

  function nearNullMaiden(target, ctx) {
    if (!target || !ctx || target.status !== 'placed') return false;
    var opp = 1 - target.p;
    var oppArm = ctx.arm && ctx.arm[opp];
    if (!isCustodesArmy(oppArm) || !hasDet(oppArm, 'Null Maiden Vigil')) return false;
    var ed = ctx.ed;
    if (typeof ed !== 'function') return false;
    return (ctx.units || []).some(function (x) {
      return x.p === opp && x.status === 'placed' && /Anathema Psykana/.test(x.kw || '') &&
        (x.models || []).some(function (m) {
          return m.placed !== false && (target.models || []).some(function (tm) {
            return tm.placed !== false && ed(m, tm) <= 12 + 1e-9;
          });
        });
    });
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    katahStances: KATAH,

    onCommandPhaseCp: function (p, ctx) {
      var hasTrajann = (ctx && ctx.units || []).some(function (z) {
        return z.p === p && z.status === 'placed' && (z.models || []).some(function (m) {
          return m.n === 'Trajann Valoris';
        });
      });
      return hasTrajann ? 1 : 0;
    },

    onFnp: function (u, ctx) {
      if (!u || !u.rwActive || !ctx) return null;
      var tNo = typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx.tNo || 0);
      if (u.rwActive.n === tNo && u.rwActive.ph === ctx.ph) return 4;
      return null;
    },

    // Aegis of the Emperor (5+ FNP vs Mortal Wounds) + Resolute Will (4+ FNP)
    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = null;
      if (u.rwActive && ctx) {
        var tNo = typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx.tNo || 0);
        if (u.rwActive.n === tNo && u.rwActive.ph === ctx.ph) best = 4;
      }
      if (isMW && !/Anathema Psykana/.test(u.kw || '')) {
        best = best ? Math.min(best, 5) : 5;
      }
      return best;
    },

    onFightsFirst: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return isCustodesArmy(A) && hasDet(A, 'Emissaries Imperatus');
    },

    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var A = ctx.arm && ctx.arm[u.p];
      if (isCustodesArmy(A) && hasDet(A, 'Might of the Moritoi') && /Walker/.test(u.kw || '') && isAtStartingStrength(u)) {
        return oc + 2;
      }
      return oc;
    },

    onTargetLdMod: function (u, ctx) {
      return nearNullMaiden(u, ctx) ? 1 : 0;
    },

    onMoveMod: function (u, ctx) {
      var mod = 0;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u.kt === 'cal' && isCustodesArmy(A) && hasDet(A, 'Solar Watch')) mod += 2;
      if (u.ldr === 'Knight-Centura') mod += 2;
      if (isCustodesArmy(A) && hasDet(A, 'Might of the Moritoi') && /Walker/.test(u.kw || '')) mod += 2;
      return mod;
    },

    canMoveThroughEnemies: function (u, ctx) {
      return !!(u && u.kt === 'cal' && ctx && ctx.phase === 'Movement');
    },

    onAdvanceMod: function (u, ctx) {
      var mod = 0;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && u.name === 'Vertus Praetors') mod += 6;
      if (u && u.ldr === 'Knight-Centura') mod += 2;
      if (isCustodesArmy(A) && hasDet(A, 'Might of the Moritoi') && /Walker/.test(u.kw || '')) mod += 1;
      return mod;
    },

    onChargeMod: function (u, ctx) {
      var mod = 0;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && u.ldr === 'Knight-Centura') mod += 2;
      if (isCustodesArmy(A) && hasDet(A, 'Might of the Moritoi') && /Walker/.test(u.kw || '')) mod += 1;
      return mod;
    },

    canChargeReroll: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && u.ldr === 'Blade Champion') return true;
      return !!(isCustodesArmy(A) && hasDet(A, 'Dread Host'));
    },

    canShootAfterFallBack: function () {
      return false;
    },

    canChargeAfterFallBack: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return isCustodesArmy(A) && hasDet(A, 'Solar Watch');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      if (transport.name === 'Anathema Psykana Rhino') {
        return /Anathema Psykana/.test(u.kw || '') && /Infantry/.test(u.kw || '');
      }
      if (transport.name === 'Coronus Grav-Carrier') {
        return !/Anathema Psykana/.test(u.kw || '') && /Infantry/.test(u.kw || '');
      }
      return /Infantry/.test(u.kw || '');
    },

    canShockDisembark: function (transport) {
      return !!(transport && /^(Coronus Grav-Carrier|Anathema Psykana Rhino)$/.test(transport.name));
    },

    onPostCharge: function () {
      return null;
    },

    onStratCost: function (u, stratId, baseCost) {
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var me = c.kind === 'melee';
      var sh = c.kind === 'shoot';
      var uArm = ctx && ctx.arm && ctx.arm[u.p];
      var tArm = ctx && ctx.arm && ctx.arm[t.p];
      var cu = isCustodesArmy(uArm);
      var tCu = isCustodesArmy(tArm);
      if (!cu && !tCu && u.kt == null && t.kt == null) return R;

      var ds = (cu && uArm.dets) || [];
      var units = (ctx && ctx.units) || [];
      var OBJ = (ctx && ctx.OBJ) || [];
      var ed = ctx && ctx.ed;
      var objIn = ctx && ctx.objIn;

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var wm = R.wm || 0;
      var r1 = !!R.r1;
      var wr1 = !!R.wr1;
      var wra = !!R.wra;
      var cv = R.cv || 0;
      var ignoresCover = !!R.ignoresCover;
      var lh = !!R.lh;
      var shHits = R.sh || 0;
      var ap = R.ap || 0;
      var inv = R.inv != null ? R.inv : 9;
      var li = !!R.li;
      var dmgMod = R.dmgMod || 0;

      var dmin = Infinity;
      if (typeof ed === 'function') {
        (u.models || []).forEach(function (m) {
          if (m.placed === false) return;
          (t.models || []).forEach(function (o) {
            if (o.placed === false) return;
            var d = ed(m, o);
            if (d < dmin) dmin = d;
          });
        });
      }

      // Martial Ka'tah stances (Attacker & Defender)
      if (me && t.kt === 'kap') {
        hm -= 1;
        ch.push(['bad', 'Kaptaris (defender): incoming melee attacks suffer -1 to Hit.']);
      }

      if (me && u.kt === 'dac') {
        if (!/Vehicle|Monster|Titanic/.test(t.kw || '')) {
          r1 = true;
          ch.push(['ok', 'Dacatarai: re-roll Hit rolls of 1 in melee.']);
        } else {
          ch.push(['mute', 'Dacatarai: no re-roll, the target is a Monster, Vehicle or Titanic.']);
        }
      }

      if (me && u.kt === 'ren' && /Vehicle|Monster|Titanic/.test(t.kw || '')) {
        lh = true;
        ch.push(['ok', 'Rendax: this melee attack gains Lethal Hits against a Monster, Vehicle or Titanic target.']);
      }

      // Attacker Detachment, Leader & Datasheet Abilities
      if (cu) {
        if (me && ds.indexOf('Guardians of the Throne') !== -1) {
          if (/Vehicle|Monster/.test(t.kw || '')) {
            lh = true;
            ch.push(['ok', 'Martial Mastery: melee weapons gain Lethal Hits against Monster/Vehicle targets.']);
          } else {
            shHits = Math.max(shHits, 1);
            ch.push(['ok', 'Martial Mastery: melee weapons gain Sustained Hits 1.']);
          }
        }

        if (ds.indexOf("Emperor's Chosen") !== -1) {
          r1 = true;
          wr1 = true;
          ch.push(['ok', 'Magna Imperator: re-roll Hit rolls of 1.']);
          cw.push(['ok', 'Magna Imperator: re-roll Wound rolls of 1.']);
        }

        if (ds.indexOf('Lions of the Emperor') !== -1 && !/Vehicle/.test(u.kw || '') && typeof ed === 'function') {
          var nearFriend = units.some(function (z) {
            return z.p === u.p && z.id !== u.id && z.status === 'placed' && (z.models || []).length &&
              z.models.some(function (zm) {
                return zm.placed !== false && (u.models || []).some(function (um) {
                  return um.placed !== false && ed(um, zm) <= 6 + 1e-9;
                });
              });
          });
          if (!nearFriend) {
            hm += 1;
            wm += 1;
            li = true;
            ch.push(['ok', 'On Gilded Wings: no other friendly unit within 6 Units, so +1 to Hit and +1 to Wound.']);
          }
        }

        if (ds.indexOf('Honoured Companions') !== -1 && typeof objIn === 'function') {
          var onObjSelf = (u.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
          });
          if (onObjSelf) {
            wr1 = true;
            cw.push(['ok', 'Trusted Sentinels: re-roll Wound rolls of 1 while within range of an Objective.']);
          }
        }

        if (ds.indexOf('Might of the Moritoi') !== -1 && /Walker/.test(u.kw || '') && isBelowHalfStrength(u)) {
          r1 = true;
          wr1 = true;
          ch.push(['ok', 'Moritoi Ancients: below Half-Strength, re-roll Hit rolls of 1.']);
          cw.push(['ok', 'Moritoi Ancients: below Half-Strength, re-roll Wound rolls of 1.']);
        }

        // Trajann Valoris Captain-General (self, attached, or 6" non-Monster/Vehicle aura)
        var nearTrajann = u.name === 'Trajann Valoris' || u.ldr === 'Trajann Valoris' ||
          (!/Monster|Vehicle/.test(u.kw || '') && typeof ed === 'function' && units.some(function (z) {
            return z.p === u.p && z.status === 'placed' &&
              (z.name === 'Trajann Valoris' || z.ldr === 'Trajann Valoris') &&
              (z.models || []).some(function (zm) {
                return zm.placed !== false && zm.n === 'Trajann Valoris' && (u.models || []).some(function (um) {
                  return um.placed !== false && ed(um, zm) <= 6 + 1e-9;
                });
              });
          }));
        if (nearTrajann) {
          r1 = true;
          wr1 = true;
          ch.push(['ok', 'Captain-General (Trajann Valoris): re-roll Hit rolls of 1.']);
          cw.push(['ok', 'Captain-General (Trajann Valoris): re-roll Wound rolls of 1.']);
        }

        if (me && u.name === 'Custodian Guard') {
          shHits = Math.max(shHits, 1);
          ch.push(['ok', 'Martial Guardians: Custodian Guard melee attacks gain Sustained Hits 1.']);
        }

        if (u.name === 'Custodian Guard') {
          wr1 = true;
          var onObj = typeof objIn === 'function' && (u.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
          });
          if (onObj) {
            wra = true;
            cw.push(['ok', 'Stand Vigil: within 3 Units of an Objective, so re-roll ALL Wound rolls.']);
          } else {
            cw.push(['ok', 'Stand Vigil: re-roll Wound rolls of 1.']);
          }
        }

        if (me && u.name === 'Sentinel Guard' && typeof objIn === 'function') {
          var unitOnObj = (u.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
          });
          var targetOnObj = (t.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
          });
          if (unitOnObj || targetOnObj) {
            lh = true;
            ch.push(['ok', 'Bastion of Auramite: melee attacks gain Lethal Hits on/against Objectives.']);
          }
        }

        if (u.name === 'Allarus Custodians' && (/Vehicle|Monster|Character/.test(t.kw || '') || (R.T != null && R.T > 7))) {
          wm += 1;
          wra = true;
          cw.push(['ok', 'Slayers of Tyrants: +1 to Wound and re-roll Wound rolls against tougher/Vehicle/Character targets.']);
        }

        if (me && u.name === 'Aquilon Terminators with Solarite Power Gauntlets') {
          wr1 = true;
          cw.push(['ok', 'Heavy Assault Terminators: re-roll Wound rolls of 1 in melee.']);
        }

        if (me && u.name === 'Aquilon Terminators with Solarite Power Talons') {
          wra = true;
          cw.push(['ok', 'Twin-linked Solarite Power Talons: re-roll Wound rolls in melee.']);
        }

        if (me && u.name === 'Venatari with Verutum Lances' && u.chg) {
          wm += 1;
          cw.push(['ok', 'Verutum Lances (Lance): +1 to Wound on the turn this unit charged.']);
        }

        if (me && u.name === 'Vertus Praetors' && u.chg) {
          shHits = Math.max(shHits, 1);
          ch.push(['ok', 'Quicksilver Execution: melee attacks gain Sustained Hits 1 on the turn this unit charged.']);
        }

        if (sh && u.name === 'Gyrfalcon Jetbike Sodality' && /Monster|Vehicle/.test(t.kw || '')) {
          r1 = true;
          ch.push(['ok', 'Hunter-Killers: re-roll Hit rolls of 1 against Monster and Vehicle units.']);
        }

        if (sh && u.name === 'Pallas Grav-Attack' && dmin <= 18 + 1e-9) {
          r1 = true;
          ch.push(['ok', 'Outrider Escort: re-roll Hit rolls of 1 against targets within 18 Units.']);
        }

        if (sh && u.name === 'Caladius Grav-Tank' && !/Monster|Vehicle/.test(t.kw || '')) {
          wr1 = true;
          cw.push(['ok', 'Advanced Fire Control: re-roll Wound rolls of 1 against non-Monster/Vehicle units.']);
        }

        if (sh && u.name === 'Caladius Annihilator Grav-Tank' && /Monster|Vehicle/.test(t.kw || '')) {
          wra = true;
          cw.push(['ok', 'Tank Hunter: re-roll Wound rolls against Monster and Vehicle units.']);
        }

        if (u.name === 'Prosecutors' && /Psyker/.test(t.kw || '')) {
          lh = true;
          ch.push(['ok', 'Purity of Execution: Lethal Hits against Psykers.']);
        }
      }

      // Defender Detachment & Datasheet Rules (Target is Custodes)
      if (tCu) {
        if (u.bs && hasDet(tArm, 'Null Maiden Vigil') && nearNullMaiden(u, ctx)) {
          hm -= 1;
          ch.push(['bad', 'Psychic Abomination (Null Maiden Vigil): Battle-shocked unit within 12" of Anathema Psykana suffers -1 to Hit.']);
        }
        if (t.name === 'Custodian Wardens' && !R.lo && ap > 0) {
          ap = Math.max(0, ap - 1);
          cs.push(['ok', 'Living Fortress: incoming AP worsened by 1 (minimum 0).']);
        }
        if (me && t.name === 'Venatari with Kinetic Destroyers' && !R.lo && ap > 0) {
          ap = Math.max(0, ap - 1);
          cs.push(['ok', 'Tarsus Bucklers: incoming melee AP worsened by 1 (minimum 0).']);
        }
        if (me && t.name === 'Contemptor-Galatus Dreadnought') {
          hm -= 1;
          ch.push(['bad', 'Galatus Shield: incoming melee attacks suffer -1 to Hit.']);
        }
        if (me && t.name === 'Vigilators') {
          hm -= 1;
          ch.push(['bad', 'Deft Parry: incoming melee attacks suffer -1 to Hit.']);
        }
        if (t.name === 'Telemon Heavy Dreadnought' && w && w.D && (/D/.test(String(w.D)) || +w.D > 1)) {
          dmgMod -= 1;
          cs.push(['ok', 'Guardian Eternal: incoming Damage reduced by 1 (minimum 1).']);
        }
        if (sh && hasDet(tArm, 'Grav-assault Force') && /Grav-Attack/.test(t.kw || '') && inv > 4) {
          inv = 4;
          cs.push(['ok', 'Anti-Gravitic Supremacy (Grav-assault Force): 4+ Invulnerable Save against ranged attacks.']);
        }
        if (sh && hasDet(tArm, 'Aquilon Shield') && !/Monster|Vehicle/.test(t.kw || '') && R.S != null && R.T != null && R.S > R.T && typeof objIn === 'function') {
          var defOnObj = (t.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
          });
          if (defOnObj) {
            wm -= 1;
            cw.push(['ok', 'Gilded Guardians (Aquilon Shield): -1 to Wound on Objective when S > T.']);
          }
        }
        if (me && hasDet(tArm, 'Shadowkeepers') && !/Monster|Vehicle/.test(t.kw || '') && R.S != null && R.T != null && R.S > R.T) {
          wm -= 1;
          cw.push(['ok', 'Grim Responsibility (Shadowkeepers): -1 to Wound in melee when S > T.']);
        }
      }

      // Salvus (11e): ranged attacks ignore negative modifiers to BS (Benefit of Cover), Hit rolls, and Wound rolls
      if (sh && u.kt === 'sal') {
        var hadNeg = cv > 0 || R.indBlind || hm < 0 || wm < 0;
        ignoresCover = true;
        cv = 0;
        if (hm < 0) hm = 0;
        if (wm < 0) wm = 0;
        if (hadNeg) {
          ch.push(['ok', 'Salvus: negative modifiers to BS (Benefit of Cover), Hit rolls and Wound rolls are ignored.']);
        }
      }

      var sn = R.sv != null ? Math.min(R.sv + ap, inv) : R.sn;
      var snG = R.mk ? R.snG : sn;

      return Object.assign({}, R, {
        hm: hm,
        wm: wm,
        r1: r1,
        wr1: wr1,
        wra: wra,
        cv: cv,
        ignoresCover: ignoresCover,
        lh: lh,
        sh: shHits,
        ap: ap,
        inv: inv,
        sn: sn,
        snG: snG,
        li: li,
        dmgMod: dmgMod,
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('custodes', {
    name: 'Adeptus Custodes',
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
    KT: KATAH,
    rad: custodesRadius,
    radiusFn: custodesRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: [],
    scouts: {},
    fnp: {},
    fnpMW: FNP_MW,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- AI Playstyle Profiles (Aligned with general.js Schema) ---- */

  var goldenPhalanxProfile = {
    label: 'Golden Phalanx (Guardians of the Throne / Aquilon Shield)',
    preferredDetachments: ['Guardians of the Throne', 'Aquilon Shield', 'Emissaries Imperatus', 'Honoured Companions'],
    roleWeights: {
      melee: 1.4,
      hybrid: 1.45,
      transport: 1.25,
      screen: 1.15,
      gunline: 1.1,
      artillery: 0.9,
      aircraft: 0.9
    },
    advanceBias: 1.0,
    stageInCover: 1.2,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Custodian Wardens',
        'Sentinel Guard',
        'Custodian Guard',
        'Trajann Valoris',
        'Shield-Captain',
        'Blade Champion',
        'Contemptor-Achillus Dreadnought',
        'Contemptor-Galatus Dreadnought',
        'Coronus Grav-Carrier'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Telemon Heavy Dreadnought',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers', 'Anathema Psykana Rhino'],
      reservesUnits: [
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Venatari with Verutum Lances'
      ],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion', 'Shield-Captain'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Prosecutors', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Custodian Guard', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true
    },
    movement: {
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: [
        'Trajann Valoris',
        'Blade Champion',
        'Shield-Captain',
        'Custodian Guard',
        'Sentinel Guard',
        'Custodian Wardens',
        'Allarus Custodians',
        'Contemptor-Achillus Dreadnought',
        'Contemptor-Galatus Dreadnought'
      ]
    }
  };

  WH.registerAI('custodes', 'golden-phalanx', goldenPhalanxProfile);
  WH.registerAI('custodes', 'default', goldenPhalanxProfile);

  WH.registerAI('custodes', 'solar-spearhead', {
    label: 'Solar & Grav Spearhead (Solar Watch / Might of the Moritoi / Grav-assault)',
    preferredDetachments: ['Solar Watch', 'Might of the Moritoi', 'Grav-assault Force'],
    roleWeights: {
      melee: 1.35,
      hybrid: 1.5,
      transport: 1.35,
      gunline: 1.3,
      screen: 1.0,
      artillery: 0.9,
      aircraft: 1.05
    },
    advanceBias: 1.3,
    stageInCover: 0.95,
    objectiveBias: 1.15,
    deploy: {
      forwardUnits: [
        'Vertus Praetors',
        'Gyrfalcon Jetbike Sodality',
        'Shield-Captain on Dawneagle Jetbike',
        'Telemon Heavy Dreadnought',
        'Contemptor-Achillus Dreadnought',
        'Contemptor-Galatus Dreadnought',
        'Coronus Grav-Carrier',
        'Custodian Guard'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Kinetic Destroyers'],
      preferRuinsFor: ['Custodian Guard', 'Custodian Wardens'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Guard', 'Sentinel Guard', 'Custodian Wardens', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Guard', 'Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true
    },
    movement: {
      advanceCavalryAndVehicles: true,
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 12,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.9,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Blade Champion',
        'Shield-Captain on Dawneagle Jetbike',
        'Telemon Heavy Dreadnought',
        'Contemptor-Achillus Dreadnought',
        'Vertus Praetors',
        'Trajann Valoris',
        'Custodian Guard'
      ]
    }
  });

  WH.registerAI('custodes', 'lions-deep-strike', {
    label: 'Lions of the Emperor (Isolated Elites & Terminator Hunters)',
    preferredDetachments: ['Lions of the Emperor', 'Dread Host', 'Auric Champions', "Emperor's Chosen", 'Shadowkeepers', 'Null Maiden Vigil'],
    roleWeights: {
      melee: 1.45,
      hybrid: 1.45,
      gunline: 1.25,
      screen: 1.1,
      transport: 1.1,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 1.1,
    stageInCover: 1.25,
    objectiveBias: 1.2,
    deploy: {
      forwardUnits: [
        'Custodian Wardens',
        'Sentinel Guard',
        'Custodian Guard',
        'Vertus Praetors',
        'Blade Champion',
        'Trajann Valoris',
        'Vigilators'
      ],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Pallas Grav-Attack'],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: [
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets',
        'Aquilon Terminators with Solarite Power Talons',
        'Venatari with Verutum Lances'
      ],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Vigilators'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Allarus Custodians', 'Custodian Wardens']
      }
    },
    command: {
      useVigilUnending: true
    },
    movement: {
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Allarus Custodians',
        'Aquilon Terminators with Solarite Power Gauntlets',
        'Aquilon Terminators with Solarite Power Talons',
        'Shield-Captain in Allarus Armour',
        'Trajann Valoris',
        'Blade Champion',
        'Custodian Wardens',
        'Sentinel Guard',
        'Vigilators'
      ]
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
