// js/roster/presets.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.roster = WH.roster || {};
  WH.rosterPresets = WH.rosterPresets || {};

  /* ---- Load-Order Safe Registration Helper ---- */

  function regPreset(factionId, profileId, def) {
    if (WH.roster && typeof WH.roster.registerPreset === 'function') {
      return WH.roster.registerPreset(factionId, profileId, def);
    }
    if (typeof WH.registerRosterPreset === 'function') {
      return WH.registerRosterPreset(factionId, profileId, def);
    }
    WH.rosterPresets[factionId] = WH.rosterPresets[factionId] || {};
    WH.rosterPresets[factionId][profileId] = Object.assign(
      { factionId: factionId, profileId: profileId },
      def
    );
    return WH.rosterPresets[factionId][profileId];
  }

  function registerFactionPresets(factionId, map) {
    if (!factionId || !map) return;
    Object.keys(map).forEach(function (profileId) {
      if (map[profileId]) regPreset(factionId, profileId, map[profileId]);
    });
  }

  /* ============================================================================
   * 1. ADEPTUS CUSTODES TOURNAMENT PRESETS
   * Aligned with js/factions/custodes.js & js/ai/custodes.js (500 / 1000 / 2000 pts)
   * ============================================================================ */

  var goldenPhalanxPreset = {
    label: 'Golden Phalanx (Auramite Bricks & Caladius Fire Support)',
    // 3 DP -> Guardians of the Throne; 2 DP -> Emissaries Imperatus; 1 DP -> Honoured Companions
    dets: ['Guardians of the Throne', 'Emissaries Imperatus', 'Honoured Companions'],
    avoid: ['Orion Assault Dropship', 'Ares Gunship'],
    priority: [
      'Custodian Wardens',
      'Blade Champion',
      'Trajann Valoris',
      'Custodian Guard',
      'Sentinel Guard',
      'Caladius Annihilator Grav-Tank',
      'Caladius Grav-Tank',
      'Allarus Custodians',
      'Prosecutors',
      'Witchseekers'
    ],
    wargear: {
      'Custodian Wardens': { loadout: '' },
      'Shield-Captain': { loadout: 'Pyrithite Spear & Praesidium Shield (+1 W)' },
      'Allarus Custodians': { loadout: 'Castellan Axes' }
    },
    tiers: {
      // 490 / 500 pts: Wardens + Blade Champion anvil, Prosecutors Home Anchor, Witchseekers Overwatch screen
      500: [
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion' },
        { name: 'Prosecutors', mult: 2 },
        { name: 'Witchseekers', mult: 2 }
      ],
      // 980 / 1000 pts: Wardens + Blade Champion, Custodian Guard brick, Caladius Annihilator anti-tank, 2x Sisters
      1000: [
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion' },
        { name: 'Custodian Guard', mult: 1 },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Prosecutors', mult: 2 },
        { name: 'Witchseekers', mult: 2 }
      ],
      // 1985 / 2000 pts: Trajann + 3 Wardens, Blade Champion + 3 Wardens, Sentinel Guard, Allarus DS, dual Caladius, Sisters
      2000: [
        { name: 'Custodian Wardens', mult: 2, lead: 'Trajann Valoris' },
        { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion', loadout: 'Guardian Spears' },
        { name: 'Sentinel Guard', mult: 1 },
        { name: 'Allarus Custodians', mult: 1, loadout: 'Castellan Axes' },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Caladius Grav-Tank', mult: 1 },
        { name: 'Prosecutors', mult: 2 }
      ]
    }
  };

  var lionsDeepStrikePreset = {
    label: 'Lions of the Emperor (Isolated Elites & Golden Light Hunters)',
    // 1 DP -> Lions; 2 DP -> Lions + Auric Champions; 3 DP -> Lions + Dread Host (free Charge re-rolls!)
    dets: ['Lions of the Emperor', 'Dread Host', 'Auric Champions'],
    avoid: ['Orion Assault Dropship', 'Ares Gunship', 'Coronus Grav-Carrier'],
    priority: [
      'Allarus Custodians',
      'Shield-Captain in Allarus Armour',
      'Venatari with Verutum Lances',
      'Aquilon Terminators with Solarite Power Talons',
      'Custodian Wardens',
      'Blade Champion',
      'Caladius Annihilator Grav-Tank',
      'Contemptor-Achillus Dreadnought',
      'Pallas Grav-Attack'
    ],
    wargear: {
      'Allarus Custodians': { loadout: 'Castellan Axes' },
      'Contemptor-Achillus Dreadnought': { spec: { 'Twin Adrathic Destructors': 1 } }
    },
    tiers: {
      // 495 / 500 pts (180/250 pts in Deep Strike): Wardens on board, Allarus DS scalpel, 2x Sisters
      500: [
        { name: 'Custodian Wardens', mult: 1 },
        { name: 'Allarus Custodians', mult: 1, loadout: 'Castellan Axes' },
        { name: 'Prosecutors', mult: 2 },
        { name: 'Witchseekers', mult: 2 }
      ],
      // 990 / 1000 pts (365/500 pts in Deep Strike): Allarus + Allarus Captain DS, Wardens + Blade Champion, Pallas, 2x Sisters
      1000: [
        { name: 'Allarus Custodians', mult: 1, loadout: 'Castellan Axes', lead: 'Shield-Captain in Allarus Armour' },
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion' },
        { name: 'Pallas Grav-Attack', mult: 1 },
        { name: 'Prosecutors', mult: 2 },
        { name: 'Witchseekers', mult: 2 }
      ],
      // 2000 / 2000 pts (725/1000 pts in Deep Strike): 3 Allarus + Captain DS, Venatari Lances DS, 3 Wardens + Blade Champ, Sentinel Guard, Achillus, Caladius Annihilator, Sisters
      2000: [
        { name: 'Allarus Custodians', mult: 2, loadout: 'Castellan Axes', lead: 'Shield-Captain in Allarus Armour' },
        { name: 'Venatari with Verutum Lances', mult: 1 },
        { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion' },
        { name: 'Sentinel Guard', mult: 1 },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Contemptor-Achillus Dreadnought', mult: 1, spec: { 'Twin Adrathic Destructors': 1 } },
        { name: 'Prosecutors', mult: 1 },
        { name: 'Vigilators', mult: 1 }
      ]
    }
  };

  var solarSpearheadPreset = {
    label: 'Solar & Grav Spearhead (Dawneagle Jetbikes & Coronus Blitz)',
    // 1 DP -> Grav-assault Force; 2 DP -> Solar Watch; 3 DP -> Solar Watch + Grav-assault Force
    dets: ['Solar Watch', 'Grav-assault Force'],
    avoid: ['Orion Assault Dropship', 'Ares Gunship'],
    priority: [
      'Vertus Praetors',
      'Shield-Captain on Dawneagle Jetbike',
      'Gyrfalcon Jetbike Sodality',
      'Coronus Grav-Carrier',
      'Custodian Wardens',
      'Blade Champion',
      'Caladius Annihilator Grav-Tank',
      'Pallas Grav-Attack',
      'Venatari with Verutum Lances'
    ],
    wargear: {
      'Vertus Praetors': { loadout: 'Salvo Launchers' },
      'Gyrfalcon Jetbike Sodality': { loadout: 'Twin Corvae Las-pulsers' }
    },
    tiers: {
      // 480 / 500 pts: Dawneagle Captain + Vertus Praetors (Salvo Launchers) spearhead, Prosecutors Home Anchor
      500: [
        { name: 'Vertus Praetors', mult: 1, loadout: 'Salvo Launchers', lead: 'Shield-Captain on Dawneagle Jetbike' },
        { name: 'Prosecutors', mult: 2 }
      ],
      // 1000 / 1000 pts: Dawneagle Captain + Praetors, Wardens in Coronus Grav-Carrier, Prosecutors + Witchseekers + Vigilators
      1000: [
        { name: 'Vertus Praetors', mult: 1, loadout: 'Salvo Launchers', lead: 'Shield-Captain on Dawneagle Jetbike' },
        { name: 'Custodian Wardens', mult: 1, transport: 'Coronus Grav-Carrier' },
        { name: 'Prosecutors', mult: 1 },
        { name: 'Witchseekers', mult: 1 },
        { name: 'Vigilators', mult: 1 }
      ],
      // 1995 / 2000 pts: 4x Vertus Praetors + Dawneagle Captain, Gyrfalcons, Wardens + Blade Champ in Coronus, Caladius Annihilator, Pallas, Sisters
      2000: [
        { name: 'Vertus Praetors', mult: 2, loadout: 'Salvo Launchers', lead: 'Shield-Captain on Dawneagle Jetbike' },
        { name: 'Gyrfalcon Jetbike Sodality', mult: 1, loadout: 'Twin Corvae Las-pulsers' },
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion', transport: 'Coronus Grav-Carrier' },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Pallas Grav-Attack', mult: 1 },
        { name: 'Prosecutors', mult: 1 },
        { name: 'Witchseekers', mult: 2 }
      ]
    }
  };

  var moritoiAncientsPreset = {
    label: 'Might of the Moritoi (Telemon & Contemptor Dreadnought Wall)',
    // 1 DP -> Might of the Moritoi; 2 DP -> Moritoi + Honoured Companions; 3 DP -> Moritoi + Emperor's Chosen
    dets: ['Might of the Moritoi', "Emperor's Chosen", 'Honoured Companions'],
    avoid: ['Orion Assault Dropship', 'Ares Gunship'],
    priority: [
      'Telemon Heavy Dreadnought',
      'Contemptor-Achillus Dreadnought',
      'Contemptor-Galatus Dreadnought',
      'Custodian Wardens',
      'Blade Champion',
      'Caladius Annihilator Grav-Tank',
      'Allarus Custodians',
      'Prosecutors'
    ],
    wargear: {
      'Contemptor-Achillus Dreadnought': { spec: { 'Twin Adrathic Destructors': 1 } }
    },
    tiers: {
      // 495 / 500 pts: Achillus + Galatus OC5 Dreadnought twin-push, Prosecutors Home Anchor
      500: [
        { name: 'Contemptor-Achillus Dreadnought', mult: 1, spec: { 'Twin Adrathic Destructors': 1 } },
        { name: 'Contemptor-Galatus Dreadnought', mult: 1 },
        { name: 'Prosecutors', mult: 2 }
      ],
      // 975 / 1000 pts: Telemon + Achillus + Galatus Dreadnought trio, Wardens midboard anvil, Prosecutors Home Anchor
      1000: [
        { name: 'Telemon Heavy Dreadnought', mult: 1, loadout: 'Arachnus Storm Cannon & Caestus Fist' },
        { name: 'Contemptor-Achillus Dreadnought', mult: 1, spec: { 'Twin Adrathic Destructors': 1 } },
        { name: 'Contemptor-Galatus Dreadnought', mult: 1 },
        { name: 'Custodian Wardens', mult: 1 },
        { name: 'Prosecutors', mult: 2 }
      ],
      // 2000 / 2000 pts: Dual Telemons (Brawler + Storm Cannon), Achillus, Galatus, Wardens + Blade Champ, Caladius Annihilator, 3x Allarus DS, Sisters
      2000: [
        { name: 'Telemon Heavy Dreadnought', mult: 1, loadout: '' },
        { name: 'Telemon Heavy Dreadnought', mult: 1, loadout: 'Arachnus Storm Cannon & Caestus Fist' },
        { name: 'Contemptor-Achillus Dreadnought', mult: 1, spec: { 'Twin Adrathic Destructors': 1 } },
        { name: 'Contemptor-Galatus Dreadnought', mult: 1 },
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion' },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Allarus Custodians', mult: 2, loadout: 'Castellan Axes' },
        { name: 'Prosecutors', mult: 1 },
        { name: 'Witchseekers', mult: 2 }
      ]
    }
  };

  var nullMaidenPreset = {
    label: 'Null Maiden Vigil (Anathema Psykana Rhinos & Auramite Hammers)',
    // 1 DP -> Null Maiden Vigil; 2 DP -> Null Maiden + Honoured Companions; 3 DP -> Null Maiden + Emissaries Imperatus
    dets: ['Null Maiden Vigil', 'Emissaries Imperatus', 'Honoured Companions'],
    avoid: ['Orion Assault Dropship', 'Ares Gunship'],
    priority: [
      'Vigilators',
      'Knight-Centura',
      'Witchseekers',
      'Prosecutors',
      'Anathema Psykana Rhino',
      'Custodian Wardens',
      'Blade Champion',
      'Trajann Valoris',
      'Caladius Annihilator Grav-Tank',
      'Allarus Custodians'
    ],
    wargear: {
      'Custodian Wardens': { loadout: '' },
      'Allarus Custodians': { loadout: 'Castellan Axes' }
    },
    tiers: {
      // 500 / 500 pts: Knight-Centura + Vigilators in Anathema Rhino, Custodian Guard brick, Prosecutors Battleline Anchor
      500: [
        { name: 'Vigilators', mult: 1, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
        { name: 'Custodian Guard', mult: 1 },
        { name: 'Prosecutors', mult: 2 }
      ],
      // 995 / 1000 pts: Knight-Centura + 5 Vigilators in Rhino, Wardens + Blade Champ, Caladius Annihilator, Witchseekers, 2x Prosecutors
      1000: [
        { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
        { name: 'Custodian Wardens', mult: 1, lead: 'Blade Champion' },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Witchseekers', mult: 2 },
        { name: 'Prosecutors', mult: 1 },
        { name: 'Prosecutors', mult: 2 }
      ],
      // 1995 / 2000 pts: 2x (Knight-Centura + 5 Vigilators in Rhino), Trajann + 3 Wardens, Blade Champ + 3 Wardens, Caladius Annihilator, Allarus DS, Witchseekers, Prosecutors
      2000: [
        { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
        { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
        { name: 'Custodian Wardens', mult: 2, lead: 'Trajann Valoris' },
        { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion', loadout: 'Guardian Spears' },
        { name: 'Caladius Annihilator Grav-Tank', mult: 1 },
        { name: 'Allarus Custodians', mult: 1, loadout: 'Castellan Axes' },
        { name: 'Witchseekers', mult: 2 },
        { name: 'Prosecutors', mult: 2 }
      ]
    }
  };

  registerFactionPresets('custodes', {
    'default': goldenPhalanxPreset,
    'golden-phalanx': goldenPhalanxPreset,
    'lions-deep-strike': lionsDeepStrikePreset,
    'solar-spearhead': solarSpearheadPreset,
    'moritoi-ancients': moritoiAncientsPreset,
    'null-maiden-vigil': nullMaidenPreset
  });

  /* ============================================================================
   * 2. ORKS TOURNAMENT PRESETS
   * Aligned with js/factions/orks.js & js/ai/orks.js (500 / 1000 / 2000 pts)
   * Note: Faction registry key is 'orcs' (display name 'Orks').
   * ============================================================================ */

  var greenTidePreset = {
    label: 'Green Tide & War Horde (2-Wave Boyz Pressure, Da Jump & Trukk Scalpels)',
    // 1 DP -> Green Tide; 2 DP -> Green Tide + Bully Boyz; 3 DP -> Green Tide + Bully Boyz + Wreckas
    dets: ['Green Tide', 'Bully Boyz', 'Wreckas'],
    avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
    priority: [
      'Boyz Mob',
      'Warboss',
      'Weirdboy',
      'Painboy',
      'Ghazghkull Thraka',
      'Meganobz',
      'Nobz',
      'Breaka Boyz',
      'Trukk',
      'Battlewagon',
      'Stormboyz',
      'Gretchin'
    ],
    wargear: {
      'Boyz Mob': { spec: { 'Rokkit Launcha': 1, 'Boss Nob Power Klaw': 1 } },
      'Nobz': { spec: { 'Paired Krumpas': 5 } },
      'Stormboyz': { spec: { 'Boss Nob Power Klaw': 1 } },
      'Battlewagon': { spec: { "'Ard Case": 1 } }
    },
    tiers: {
      // 500 / 500 pts: 20 Boyz + Painboy (5+ FNP), Breaka Boyz + Burna Boyz sharing Trukk, Gretchin Home CP farm
      500: [
        { name: 'Boyz Mob', mult: 2, lead: 'Painboy', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Breaka Boyz', mult: 1, transport: 'Trukk' },
        { name: 'Burna Boyz', mult: 1, spec: { 'Rokkit Launcha': 1 } },
        { name: 'Gretchin', mult: 1 }
      ],
      // 1000 / 1000 pts: 20 Boyz + Warboss, 20 Boyz + Weirdboy (Da Jump), Nobz + Painboy & Breaka Boyz in Trukk, Stormboyz DS, 2x Gretchin
      1000: [
        { name: 'Boyz Mob', mult: 2, lead: 'Warboss', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Boyz Mob', mult: 2, lead: 'Weirdboy', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Nobz', mult: 1, lead: 'Painboy', transport: 'Trukk', spec: { 'Paired Krumpas': 5 } },
        { name: 'Breaka Boyz', mult: 1 },
        { name: 'Stormboyz', mult: 1, spec: { 'Boss Nob Power Klaw': 1 } },
        { name: 'Gretchin', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ],
      // 2000 / 2000 pts: Ghazghkull + 6 Meganobz in Battlewagon, 3x20 Boyz (Warboss, Weirdboy Da Jump, Painboy), 10 Nobz + Warboss in Trukk, Breaka Boyz, Stormboyz, Gretchin + Runtherd
      2000: [
        { name: 'Meganobz', mult: 2, lead: 'Ghazghkull Thraka', transport: 'Battlewagon' },
        { name: 'Boyz Mob', mult: 2, lead: 'Warboss', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Boyz Mob', mult: 2, lead: 'Weirdboy', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Boyz Mob', mult: 2, lead: 'Painboy', spec: { 'Rokkit Launcha': 2, 'Boss Nob Power Klaw': 2 } },
        { name: 'Nobz', mult: 2, lead: 'Warboss', transport: 'Trukk', spec: { 'Paired Krumpas': 10 } },
        { name: 'Breaka Boyz', mult: 1 },
        { name: 'Stormboyz', mult: 1, spec: { 'Boss Nob Power Klaw': 1 } },
        { name: 'Gretchin', mult: 1, lead: 'Runtherd' }
      ]
    }
  };

  var bullyBoyzPreset = {
    label: 'Bully Boyz & Wreckas (Meganobz, Nobz & Gut-Hatch Assault Wagons)',
    // 1 DP -> Bully Boyz; 2 DP -> Bully Boyz + Brute Bosses; 3 DP -> Bully Boyz + Brute Bosses + Wreckas
    dets: ['Bully Boyz', 'Brute Bosses', 'Wreckas'],
    avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
    priority: [
      'Meganobz',
      'Nobz',
      'Breaka Boyz',
      'Ghazghkull Thraka',
      'Warboss in Mega Armour',
      'Warboss',
      'Battlewagon',
      'Gorkanaut',
      'Trukk',
      'Tankbustas',
      'Stormboyz',
      'Gretchin'
    ],
    wargear: {
      'Nobz': { spec: { 'Paired Krumpas': 5 } },
      'Meganobz': { spec: { 'Twin Killsaws': 3 } },
      'Stormboyz': { spec: { 'Boss Nob Power Klaw': 1 } },
      'Battlewagon': { spec: { "'Ard Case": 1 } }
    },
    tiers: {
      // 500 / 500 pts: Mega Warboss + 3 Meganobz & 6 Breaka Boyz sharing Trukk, 2x Gretchin objective holders
      500: [
        { name: 'Meganobz', mult: 1, lead: 'Warboss in Mega Armour', transport: 'Trukk', spec: { 'Twin Killsaws': 3 } },
        { name: 'Breaka Boyz', mult: 1 },
        { name: 'Gretchin', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ],
      // 995 / 1000 pts: Mega Warboss + 6 Meganobz & Breaka Boyz in Battlewagon, Warboss + 5 Nobz in Trukk, Stormboyz DS, Gretchin
      1000: [
        { name: 'Meganobz', mult: 2, lead: 'Warboss in Mega Armour', transport: 'Battlewagon', spec: { 'Twin Killsaws': 6 } },
        { name: 'Nobz', mult: 1, lead: 'Warboss', transport: 'Trukk', spec: { 'Paired Krumpas': 5 } },
        { name: 'Breaka Boyz', mult: 1 },
        { name: 'Stormboyz', mult: 1, spec: { 'Boss Nob Power Klaw': 1 } },
        { name: 'Gretchin', mult: 1 }
      ],
      // 1995 / 2000 pts: Ghaz + 6 Meganobz in Battlewagon, Mega Warboss + 6 Meganobz in Gorkanaut, Warboss + 10 Nobz in Trukk, Breaka Boyz in Trukk, Stormboyz, Gretchin
      2000: [
        { name: 'Meganobz', mult: 2, lead: 'Ghazghkull Thraka', transport: 'Battlewagon' },
        { name: 'Meganobz', mult: 2, lead: 'Warboss in Mega Armour', transport: 'Gorkanaut', spec: { 'Twin Killsaws': 6 } },
        { name: 'Nobz', mult: 2, lead: 'Warboss', transport: 'Trukk', spec: { 'Paired Krumpas': 10 } },
        { name: 'Breaka Boyz', mult: 1, transport: 'Trukk' },
        { name: 'Stormboyz', mult: 1, spec: { 'Boss Nob Power Klaw': 1 } },
        { name: 'Gretchin', mult: 1 }
      ]
    }
  };

  var dreadMechPreset = {
    label: 'Dread Mob & Madcap Meks (Nauts, Walkers, Shokk Attack & Mek Escorts)',
    // 1 DP -> Dread Mob; 2 DP -> Dread Mob + Madcap Meks; 3 DP -> Dread Mob + Madcap Meks + Wreckas
    dets: ['Dread Mob', 'Madcap Meks', 'Wreckas'],
    avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
    priority: [
      'Morkanaut',
      'Gorkanaut',
      'Killa Kans',
      'Deff Dread',
      'Big Mek Dakkarig',
      'Big Mek with Shokk Attack Gun',
      'Big Mek in Mega Armour',
      'Mek',
      'Tankbustas',
      'Lootas',
      'Flash Gitz',
      'Mek Gunz',
      'Gretchin'
    ],
    wargear: {
      'Killa Kans': { loadout: 'Rokkit Launchas' },
      'Deff Dread': { loadout: 'Dread Klaws & Rokkits' },
      'Lootas': { spec: { 'Rokkit Launcha': 1 } },
      'Burna Boyz': { spec: { 'Rokkit Launcha': 1 } }
    },
    tiers: {
      // 495 / 500 pts: Deff Dread, 3x Killa Kans (Rokkits), Lootas + Big Mek, Mek Gunz, Gretchin Home Anchor
      500: [
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Rokkits' },
        { name: 'Killa Kans', mult: 1, loadout: 'Rokkit Launchas' },
        { name: 'Lootas', mult: 1, lead: 'Big Mek', spec: { 'Rokkit Launcha': 1 } },
        { name: 'Mek Gunz', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ],
      // 1000 / 1000 pts: Morkanaut, Deff Dread, Killa Kans, 10 Lootas + SAG Big Mek, Boyz + Mek (Mekaniak escort), Gretchin + Runtherd
      1000: [
        { name: 'Morkanaut', mult: 1 },
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Rokkits' },
        { name: 'Killa Kans', mult: 1, loadout: 'Rokkit Launchas' },
        { name: 'Lootas', mult: 2, lead: 'Big Mek with Shokk Attack Gun', spec: { 'Rokkit Launcha': 2 } },
        { name: 'Boyz Mob', mult: 1, lead: 'Mek', spec: { 'Rokkit Launcha': 1, 'Boss Nob Power Klaw': 1 } },
        { name: 'Gretchin', mult: 1, lead: 'Runtherd' }
      ],
      // 2000 / 2000 pts: Gorkanaut (carrying Big Mek Mega + Meganobz), Morkanaut, 6 Killa Kans, Deff Dread, Dakkarig, Tankbustas + SAG in Trukk, 10 Burnas + Mek escort, 2x Gretchin
      2000: [
        { name: 'Gorkanaut', mult: 1 },
        { name: 'Morkanaut', mult: 1 },
        { name: 'Killa Kans', mult: 2, loadout: 'Rokkit Launchas' },
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Rokkits' },
        { name: 'Big Mek Dakkarig', mult: 1, solo: true },
        { name: 'Meganobz', mult: 1, lead: 'Big Mek in Mega Armour' },
        { name: 'Tankbustas', mult: 1, lead: 'Big Mek with Shokk Attack Gun', transport: 'Trukk' },
        { name: 'Burna Boyz', mult: 2, lead: 'Mek', spec: { 'Rokkit Launcha': 2 } },
        { name: 'Gretchin', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ]
    }
  };

  var squigStampedePreset = {
    label: 'Da Big Hunt & Kult of Speed (Mozrog, Squighogs, Rigs & Speed Freeks)',
    // 1 DP -> Da Big Hunt; 2 DP -> Da Big Hunt + Kult of Speed; 3 DP -> Da Big Hunt + Kult of Speed + Green Tide
    dets: ['Da Big Hunt', 'Kult of Speed', 'Green Tide'],
    avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
    priority: [
      'Mozrog Skragbad',
      'Beastboss on Squigosaur',
      'Squighog Boyz',
      'Kill Rig',
      'Hunta Rig',
      'Beast Snagga Boyz',
      'Beastboss',
      'Painboss',
      'Deffkilla Wartrike',
      'Warbikers',
      'Deffkoptas',
      'Rukkatrukk Squigbuggies',
      'Gretchin'
    ],
    wargear: {
      'Beast Snagga Boyz': { spec: { 'Thump Gun': 1 } }
    },
    tiers: {
      // 485 / 500 pts: Squigosaur Boss + 4 Squighog Boyz, Beastboss + 10 Beast Snagga Boyz, Gretchin Home Anchor
      500: [
        { name: 'Squighog Boyz', mult: 1, lead: 'Beastboss on Squigosaur' },
        { name: 'Beast Snagga Boyz', mult: 1, lead: 'Beastboss', spec: { 'Thump Gun': 1 } },
        { name: 'Gretchin', mult: 1 }
      ],
      // 995 / 1000 pts: Mozrog + 4 Squighogs, Beastboss + 10 Snagga Boyz in Kill Rig, Wartrike + Warbikers, Deffkoptas DS, Wartrakks, Gretchin
      1000: [
        { name: 'Squighog Boyz', mult: 1, lead: 'Mozrog Skragbad' },
        { name: 'Beast Snagga Boyz', mult: 1, lead: 'Beastboss', transport: 'Kill Rig', spec: { 'Thump Gun': 1 } },
        { name: 'Warbikers', mult: 1, lead: 'Deffkilla Wartrike' },
        { name: 'Deffkoptas', mult: 1 },
        { name: 'Wartrakks', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ],
      // 2000 / 2000 pts: Mozrog + 8 Squighogs, Squigboss + 8 Squighogs, Beastboss + 10 Snaggas in Kill Rig, Painboss + 20 Snaggas in Hunta Rig, Wartrike + 6 Warbikers, Deffkoptas, Squigbuggy, Gretchin
      2000: [
        { name: 'Squighog Boyz', mult: 2, lead: 'Mozrog Skragbad' },
        { name: 'Squighog Boyz', mult: 2, lead: 'Beastboss on Squigosaur' },
        { name: 'Beast Snagga Boyz', mult: 1, lead: 'Beastboss', transport: 'Kill Rig', spec: { 'Thump Gun': 1 } },
        { name: 'Beast Snagga Boyz', mult: 2, lead: 'Painboss', transport: 'Hunta Rig', spec: { 'Thump Gun': 2 } },
        { name: 'Warbikers', mult: 2, lead: 'Deffkilla Wartrike' },
        { name: 'Deffkoptas', mult: 1 },
        { name: 'Rukkatrukk Squigbuggies', mult: 1 },
        { name: 'Gretchin', mult: 1 }
      ]
    }
  };

  var runtSwarmPreset = {
    label: 'Runt Swarm (Super Runts, Killa Kans & Grot Artillery Flood)',
    // 1 DP -> Runt Swarm; 2 DP -> Runt Swarm + Dread Mob; 3 DP -> Runt Swarm + Dread Mob + Madcap Meks
    dets: ['Runt Swarm', 'Dread Mob', 'Madcap Meks'],
    avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
    priority: [
      'Zodgrod Wortsnagga',
      'Gretchin',
      'Runtherd',
      'Killa Kans',
      'Mek Gunz',
      'Big Mek with Shokk Attack Gun',
      'Mek',
      'Deff Dread',
      'Morkanaut',
      'Megatrakk Scrapjet'
    ],
    wargear: {
      'Killa Kans': { loadout: 'Rokkit Launchas' },
      'Deff Dread': { loadout: 'Dread Klaws & Skorchas' }
    },
    tiers: {
      // 500 / 500 pts: Zodgrod + 20 Super Runts, Runtherd + 20 Gretchin, 3 Killa Kans, Mek Gunz + Mek
      500: [
        { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
        { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
        { name: 'Killa Kans', mult: 1, loadout: 'Rokkit Launchas' },
        { name: 'Mek Gunz', mult: 1, lead: 'Mek' }
      ],
      // 980 / 1000 pts: Zodgrod + 20 Super Runts, Runtherd + 10 Gretchin, 6 Killa Kans + 3 Killa Kans, Deff Dread, 2 Mek Gunz + SAG Big Mek
      1000: [
        { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
        { name: 'Gretchin', mult: 1, lead: 'Runtherd' },
        { name: 'Killa Kans', mult: 2, loadout: 'Rokkit Launchas' },
        { name: 'Killa Kans', mult: 1, loadout: 'Rokkit Launchas' },
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Skorchas' },
        { name: 'Mek Gunz', mult: 2, lead: 'Big Mek with Shokk Attack Gun' }
      ],
      // 1995 / 2000 pts: Zodgrod + 20 Super Runts, 2x(20 Gretchin + Runtherd), 2x6 Killa Kans, Morkanaut, 2x Deff Dread, 3 Mek Gunz + SAG Big Mek, Burna Boyz + Mek escort, Scrapjet
      2000: [
        { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
        { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
        { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
        { name: 'Killa Kans', mult: 2, loadout: 'Rokkit Launchas' },
        { name: 'Killa Kans', mult: 2, loadout: 'Grotzookas' },
        { name: 'Morkanaut', mult: 1 },
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Rokkits' },
        { name: 'Deff Dread', mult: 1, loadout: 'Dread Klaws & Skorchas' },
        { name: 'Mek Gunz', mult: 3, lead: 'Big Mek with Shokk Attack Gun' },
        { name: 'Burna Boyz', mult: 1, lead: 'Mek', spec: { 'Rokkit Launcha': 1 } },
        { name: 'Megatrakk Scrapjet', mult: 1 }
      ]
    }
  };

  registerFactionPresets('orcs', {
    'default': greenTidePreset,
    'green-tide': greenTidePreset,
    'bully-boyz': bullyBoyzPreset,
    'dread-mech': dreadMechPreset,
    'squig-stampede': squigStampedePreset,
    'runt-swarm': runtSwarmPreset
  });

  /* ============================================================================
   * 3. DEATH GUARD TOURNAMENT PRESETS
   * Aligned with js/factions/deathguard.js & js/ai/deathguard.js (500 / 1000 / 2000 pts)
   * ============================================================================ */

  var plagueTidePreset = {
    label: 'Plague Tide (Worldblight Sticky Bricks, Rhinos & Typhus Poxwalkers)',
    plague: 'Skullsquirm Blight',
    // 1 DP -> Flyblown Host; 2 DP -> Flyblown + Paragons; 3 DP -> Virulent Vectorium (Worldblight!)
    dets: ['Virulent Vectorium', 'Flyblown Host', 'Paragons of Putrescence'],
    avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
    priority: [
      'Plague Marines',
      'Foul Blightspawn',
      'Biologus Putrifier',
      'Plague Surgeon',
      'Chaos Rhino',
      'Typhus',
      'Poxwalkers',
      'Mortarion',
      'Foetid Bloat-drone',
      'Plagueburst Crawler',
      'Deathshroud Terminators',
      'Death Guard Cultists',
      'Nurglings'
    ],
    wargear: {
      'Plague Marines': {
        spec: {
          'Blight launcher': 1,
          'Plague spewer': 1,
          'Plasma gun': 1,
          'Heavy plague weapon / Power fist': 2
        }
      },
      'Deathshroud Terminators': { spec: { 'Extra Plaguespurt gauntlet': 1 } }
    },
    tiers: {
      // 490 / 500 pts: Fights-First Plague Marines in Chaos Rhino, Typhus + Poxwalkers, Foetid Bloat-drone vector
      500: [
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Foul Blightspawn',
          transport: 'Chaos Rhino',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Poxwalkers', mult: 1, lead: 'Typhus' },
        { name: 'Foetid Bloat-drone', mult: 1 }
      ],
      // 1000 / 1000 pts: 10 PM + Foul Blightspawn in Rhino, 5 PM + Plague Surgeon, 20 Poxwalkers + Typhus, PBC, Bloat-drone, Cultists
      1000: [
        {
          name: 'Plague Marines',
          mult: 3,
          lead: 'Foul Blightspawn',
          transport: 'Chaos Rhino',
          spec: { 'Blight launcher': 2, 'Plague spewer': 2, 'Plasma gun': 2, 'Heavy plague weapon / Power fist': 4 }
        },
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Plague Surgeon',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Poxwalkers', mult: 2, lead: 'Typhus' },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Death Guard Cultists', mult: 1 }
      ],
      // 1990 / 2000 pts: Mortarion, 2x10 PM Rhinos (Blightspawn & Biologus), 5 PM + Surgeon, 20 Pox + Typhus, 3 Deathshroud DS, PBC, 2x Bloat-drones, Cultists, Nurglings
      2000: [
        { name: 'Mortarion', mult: 1, solo: true },
        {
          name: 'Plague Marines',
          mult: 3,
          lead: 'Foul Blightspawn',
          transport: 'Chaos Rhino',
          spec: { 'Blight launcher': 2, 'Plague spewer': 2, 'Plasma gun': 2, 'Heavy plague weapon / Power fist': 4 }
        },
        {
          name: 'Plague Marines',
          mult: 3,
          lead: 'Biologus Putrifier',
          transport: 'Chaos Rhino',
          spec: { 'Blight launcher': 2, 'Plague spewer': 2, 'Meltagun': 2, 'Heavy plague weapon / Power fist': 4 }
        },
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Plague Surgeon',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Poxwalkers', mult: 2, lead: 'Typhus' },
        { name: 'Deathshroud Terminators', mult: 1, spec: { 'Extra Plaguespurt gauntlet': 1 } },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1, loadout: 'Plaguespitters (x2)' },
        { name: 'Death Guard Cultists', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ]
    }
  };

  var mortarionsHammerPreset = {
    label: "Mortarion's Hammer (Daemon Engines, Lord of Virulence Blast & Artillery)",
    plague: 'Rattlejoint Ague',
    // 1 DP -> Contagion Engines; 2 DP -> Mortarion's Hammer; 3 DP -> Mortarion's Hammer + Contagion Engines
    dets: ["Mortarion's Hammer", 'Contagion Engines'],
    avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
    priority: [
      'Plagueburst Crawler',
      'Lord of Virulence',
      'Blightlord Terminators',
      'Foetid Bloat-drone with Heavy Blight Launcher',
      'Foetid Bloat-drone',
      'Myphitic Blight-haulers',
      'Defiler',
      'Chaos Predator Destructor',
      'Chaos Predator Annihilator',
      'Mortarion',
      'Plague Marines',
      'Tallyman',
      'Death Guard Cultists'
    ],
    wargear: {
      'Chaos Predator Destructor': { spec: { 'Lascannons (x2)': 1 } },
      'Blightlord Terminators': { spec: { 'Reaper autocannon': 1, 'Flail of corruption': 1 } }
    },
    tiers: {
      // 500 / 500 pts: Plague Marines (Affliction tagger), Blight-hauler, HBL Bloat-drone, Predator Destructor (Lascannons), Cultists
      500: [
        {
          name: 'Plague Marines',
          mult: 1,
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Myphitic Blight-haulers', mult: 1 },
        { name: 'Foetid Bloat-drone with Heavy Blight Launcher', mult: 1 },
        { name: 'Chaos Predator Destructor', mult: 1, spec: { 'Lascannons (x2)': 1 } },
        { name: 'Death Guard Cultists', mult: 1 }
      ],
      // 985 / 1000 pts: Lord of Virulence + Blightlords (Blight Bombardment!), PBC, Predator Destructor, Fleshmower Drone, HBL Drone, Blight-hauler, Plague Marines, Cultists
      1000: [
        {
          name: 'Blightlord Terminators',
          mult: 1,
          lead: 'Lord of Virulence',
          spec: { 'Reaper autocannon': 1, 'Flail of corruption': 1 }
        },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Chaos Predator Destructor', mult: 1, spec: { 'Lascannons (x2)': 1 } },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Foetid Bloat-drone with Heavy Blight Launcher', mult: 1 },
        { name: 'Myphitic Blight-haulers', mult: 1 },
        {
          name: 'Plague Marines',
          mult: 1,
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Death Guard Cultists', mult: 1 }
      ],
      // 1990 / 2000 pts: Mortarion, LoV + 5 Blightlords, 2x PBC, Defiler, HBL Drone, Fleshmower Drone, 2x Blight-haulers, PM + Tallyman, Cultists, Nurglings
      2000: [
        { name: 'Mortarion', mult: 1, solo: true },
        {
          name: 'Blightlord Terminators',
          mult: 2,
          lead: 'Lord of Virulence',
          spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 }
        },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Defiler', mult: 1 },
        { name: 'Foetid Bloat-drone with Heavy Blight Launcher', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Myphitic Blight-haulers', mult: 2 },
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Tallyman',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Death Guard Cultists', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ]
    }
  };

  var deathLordsChosenPreset = {
    label: "Death Lord's Chosen (Deathshroud, Blightlords & Land Raider Assault Ramp)",
    plague: 'Skullsquirm Blight',
    // 1 DP -> Paragons of Putrescence; 2 DP -> Death Lord's Chosen; 3 DP -> Death Lord's Chosen + Paragons of Putrescence
    dets: ["Death Lord's Chosen", 'Paragons of Putrescence', 'Champions of Contagion'],
    avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
    priority: [
      'Deathshroud Terminators',
      'Lord of Contagion',
      'Typhus',
      'Blightlord Terminators',
      'Lord of Virulence',
      'Chaos Land Raider',
      'Mortarion',
      'Daemon Prince of Nurgle',
      'Plagueburst Crawler',
      'Plague Marines',
      'Foul Blightspawn',
      'Tallyman',
      'Death Guard Cultists'
    ],
    wargear: {
      'Deathshroud Terminators': { spec: { 'Extra Plaguespurt gauntlet': 1 } },
      'Blightlord Terminators': { spec: { 'Reaper autocannon': 1, 'Flail of corruption': 1 } }
    },
    tiers: {
      // 500 / 500 pts (240/250 pts in DS): Typhus + 3 Deathshroud DS, Foul Blightspawn + 5 PM on board, Bloat-drone vector
      500: [
        { name: 'Deathshroud Terminators', mult: 1, lead: 'Typhus', spec: { 'Extra Plaguespurt gauntlet': 1 } },
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Foul Blightspawn',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Foetid Bloat-drone', mult: 1 }
      ],
      // 1000 / 1000 pts: LoC + 3 Deathshroud DS, Typhus + 5 Blightlords in Chaos Land Raider, 5 PM + Tallyman, Cultists, Nurglings
      1000: [
        { name: 'Deathshroud Terminators', mult: 1, lead: 'Lord of Contagion', spec: { 'Extra Plaguespurt gauntlet': 1 } },
        {
          name: 'Blightlord Terminators',
          mult: 2,
          lead: 'Typhus',
          transport: 'Chaos Land Raider',
          spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 }
        },
        {
          name: 'Plague Marines',
          mult: 1,
          lead: 'Tallyman',
          spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 }
        },
        { name: 'Death Guard Cultists', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ],
      // 1995 / 2000 pts: Mortarion, LoC + 6 Deathshroud in Land Raider, Typhus + 3 Deathshroud DS, LoV + 5 Blightlords, Daemon Prince Cover aura, PBC, Poxwalkers, Cultists
      2000: [
        { name: 'Mortarion', mult: 1, solo: true },
        {
          name: 'Deathshroud Terminators',
          mult: 2,
          lead: 'Lord of Contagion',
          transport: 'Chaos Land Raider',
          spec: { 'Extra Plaguespurt gauntlet': 1 }
        },
        { name: 'Deathshroud Terminators', mult: 1, lead: 'Typhus', spec: { 'Extra Plaguespurt gauntlet': 1 } },
        {
          name: 'Blightlord Terminators',
          mult: 2,
          lead: 'Lord of Virulence',
          spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 }
        },
        { name: 'Daemon Prince of Nurgle', mult: 1, solo: true },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Poxwalkers', mult: 1 },
        { name: 'Death Guard Cultists', mult: 1 }
      ]
    }
  };

  var tallybandSummonersPreset = {
    label: 'Tallyband Summoners (Rotigus, Great Unclean One & Plague Legions Surge)',
    plague: 'Scabrous Soulrot',
    // 1 DP -> Paragons of Putrescence; 2 DP -> Tallyband Summoners; 3 DP -> Tallyband Summoners + Paragons of Putrescence
    dets: ['Tallyband Summoners', 'Paragons of Putrescence'],
    avoid: ['Miasmic Malignifier', 'Chaos Rhino', 'Chaos Land Raider'],
    priority: [
      'Rotigus',
      'Great Unclean One',
      'Mortarion',
      'Daemon Prince of Nurgle with Wings',
      'Daemon Prince of Nurgle',
      'Plaguebearers',
      'Plague Drones',
      'Beasts of Nurgle',
      'Nurglings',
      'Foetid Bloat-drone',
      'Plagueburst Crawler',
      'Chaos Spawn'
    ],
    tiers: {
      // 500 / 500 pts: Winged Daemon Prince, Plaguebearers, Plague Drones, Beast of Nurgle, Nurglings
      500: [
        { name: 'Daemon Prince of Nurgle with Wings', mult: 1, solo: true },
        { name: 'Plaguebearers', mult: 1 },
        { name: 'Plague Drones', mult: 1 },
        { name: 'Beasts of Nurgle', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ],
      // 995 / 1000 pts: Rotigus (+1 Dmg aura!), Daemon Prince (Cover aura!), Plaguebearers, Plague Drones, Beast of Nurgle, Bloat-drone, Chaos Spawn, Nurglings
      1000: [
        { name: 'Rotigus', mult: 1, solo: true },
        { name: 'Daemon Prince of Nurgle', mult: 1, solo: true },
        { name: 'Plaguebearers', mult: 1 },
        { name: 'Plague Drones', mult: 1 },
        { name: 'Beasts of Nurgle', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Chaos Spawn', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ],
      // 1995 / 2000 pts: Rotigus, Great Unclean One (6+ FNP aura), Mortarion, Winged Daemon Prince, 2x Plaguebearers, 6 Plague Drones, 2 Beasts of Nurgle, PBC, Bloat-drone, Nurglings
      2000: [
        { name: 'Rotigus', mult: 1, solo: true },
        { name: 'Great Unclean One', mult: 1, solo: true },
        { name: 'Mortarion', mult: 1, solo: true },
        { name: 'Daemon Prince of Nurgle with Wings', mult: 1, solo: true },
        { name: 'Plaguebearers', mult: 1 },
        { name: 'Plaguebearers', mult: 1 },
        { name: 'Plague Drones', mult: 2 },
        { name: 'Beasts of Nurgle', mult: 2 },
        { name: 'Plagueburst Crawler', mult: 1 },
        { name: 'Foetid Bloat-drone', mult: 1 },
        { name: 'Nurglings', mult: 1 }
      ]
    }
  };

  registerFactionPresets('deathguard', {
    'default': plagueTidePreset,
    'plague-tide': plagueTidePreset,
    'mortarions-hammer': mortarionsHammerPreset,
    'death-lords-chosen': deathLordsChosenPreset,
    'tallyband-summoners': tallybandSummonersPreset
  });

  /* ============================================================================
   * 4. DRUKHARI TOURNAMENT PRESETS
   * Aligned with js/factions/drukhari.js & js/ai/drukhari.js (500 / 1000 / 2000 pts)
   * ============================================================================ */

  var skysplinterAssaultPreset = {
    label: 'Skysplinter Assault (Mechanized Venom & Raider Blitz)',
    // 1 DP -> Kabalite Agonysts; 2 DP -> Skysplinter Assault; 3 DP -> Skysplinter Assault + Kabalite Agonysts
    dets: ['Skysplinter Assault', 'Kabalite Agonysts', 'Exhibition of Slaughter'],
    avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
    priority: [
      'Incubi',
      'Drazhar',
      'Archon',
      'Lady Malys',
      'Wyches',
      'Lelith Hesperax',
      'Kabalite Warriors',
      'Venom',
      'Raider',
      'Scourges with Heavy Weapons',
      'Ravager',
      'Cronos',
      'Mandrakes',
      'Wracks'
    ],
    wargear: {
      'Venom': { loadout: 'Twin Splinter Cannons' },
      'Archon': { loadout: 'Blast Pistol & Agoniser' },
      'Kabalite Warriors': { spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 } },
      'Wyches': { spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 } },
      'Cronos': { spec: { 'Spirit vortex': 1 } }
    },
    tiers: {
      // 500 / 500 pts: Drazhar + 5 Incubi in Venom (6/6), 10 Kabalites in Raider (10/11), 5 Wracks Home Anchor
      500: [
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        {
          name: 'Kabalite Warriors',
          mult: 1,
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        { name: 'Wracks', mult: 1, spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 } }
      ],
      // 1000 / 1000 pts: Drazhar + Incubi Venom, Lelith + Wyches Raider, Kabalites Raider, Dark Lance Scourges DS, Ravager, Cronos
      1000: [
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        {
          name: 'Kabalite Warriors',
          mult: 1,
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } }
      ],
      // 2000 / 2000 pts: Drazhar & Archon Incubi Venoms, Lelith Wyches Raider, Lady Malys & Kabalite Raiders, 2x Scourges (Lances + Haywire), 2x Ravagers, Mandrakes, Cronos, Wracks, Hellions
      2000: [
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        { name: 'Incubi', mult: 1, lead: 'Archon', transport: 'Venom' },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        {
          name: 'Kabalite Warriors',
          mult: 1,
          lead: 'Lady Malys',
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        {
          name: 'Kabalite Warriors',
          mult: 1,
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Ravager', mult: 1 },
        { name: 'Mandrakes', mult: 1 },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } },
        { name: 'Wracks', mult: 1, spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 } },
        { name: 'Hellions', mult: 1, spec: { 'Stunclaw': 1 } }
      ]
    }
  };

  var kabaliteCartelPreset = {
    label: 'Kabalite Cartel (Poisoned Gunboats, Kharseth, Scourges & Ravagers)',
    // 1 DP -> Kabalite Agonysts; 2 DP -> Kabalite Cartel; 3 DP -> Kabalite Cartel + Kabalite Agonysts
    dets: ['Kabalite Cartel', 'Kabalite Agonysts'],
    avoid: ['Razorwing Jetfighter'],
    priority: [
      'Kabalite Warriors',
      'Hand of the Archon',
      'Lady Malys',
      'Archon',
      'Kharseth',
      'Raider',
      'Venom',
      'Scourges with Heavy Weapons',
      'Ravager',
      'Voidraven Bomber',
      'Cronos',
      'Mandrakes',
      'Incubi',
      'Drazhar'
    ],
    wargear: {
      'Venom': { loadout: 'Twin Splinter Cannons' },
      'Kabalite Warriors': { spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 } },
      'Hand of the Archon': { spec: { 'Dark lance': 1, 'Blaster': 1 } },
      'Cronos': { spec: { 'Spirit vortex': 1 } }
    },
    tiers: {
      // 495 / 500 pts (205/250 pts in DS): Kabalite Raider gunboat, Kharseth (Riven +1S), Dark Lance Scourges, Mandrakes
      500: [
        {
          name: 'Kabalite Warriors',
          mult: 1,
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        { name: 'Kharseth', mult: 1, solo: true },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Mandrakes', mult: 1 }
      ],
      // 990 / 1000 pts: Lady Malys Kabalite Raider, Archon Hand of the Archon Raider, Kharseth, Dark Lance Scourges, Ravager, Mandrakes
      1000: [
        {
          name: 'Kabalite Warriors',
          mult: 1,
          lead: 'Lady Malys',
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        {
          name: 'Hand of the Archon',
          mult: 1,
          lead: 'Archon',
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1 }
        },
        { name: 'Kharseth', mult: 1, solo: true },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Mandrakes', mult: 1 }
      ],
      // 1980 / 2000 pts: Lady Malys Kabalites, Archon Hand of the Archon, 2nd Hand of the Archon gunboat, Drazhar Incubi Venom counter-punch, Kharseth, 2x Scourges, 2x Ravagers, Voidraven Bomber, Cronos, Mandrakes
      2000: [
        {
          name: 'Kabalite Warriors',
          mult: 1,
          lead: 'Lady Malys',
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1, 'Splinter cannon': 1, 'Shredder': 1, 'Blast pistol': 1 }
        },
        {
          name: 'Hand of the Archon',
          mult: 1,
          lead: 'Archon',
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1 }
        },
        {
          name: 'Hand of the Archon',
          mult: 1,
          transport: 'Raider',
          spec: { 'Dark lance': 1, 'Blaster': 1 }
        },
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        { name: 'Kharseth', mult: 1, solo: true },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Ravager', mult: 1 },
        { name: 'Voidraven Bomber', mult: 1 },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } },
        { name: 'Mandrakes', mult: 1 }
      ]
    }
  };

  var spectacleOfSpitePreset = {
    label: 'Spectacle of Spite (Lelith, Wych Raiders, Hellions & Reaver Rush)',
    // 1 DP -> Exhibition of Slaughter; 2 DP -> Spectacle of Spite; 3 DP -> Spectacle of Spite + Exhibition of Slaughter
    dets: ['Spectacle of Spite', 'Exhibition of Slaughter'],
    avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
    priority: [
      'Lelith Hesperax',
      'Wyches',
      'Succubus',
      'Hellions',
      'Reavers',
      'Raider',
      'Venom',
      'Drazhar',
      'Incubi',
      'Scourges with Heavy Weapons',
      'Ravager',
      'Cronos',
      'Mandrakes'
    ],
    wargear: {
      'Venom': { loadout: 'Twin Splinter Cannons' },
      'Wyches': { spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 } },
      'Reavers': { spec: { 'Heat lance': 1 } },
      'Hellions': { spec: { 'Stunclaw': 1 } },
      'Cronos': { spec: { 'Spirit vortex': 1 } }
    },
    tiers: {
      // 495 / 500 pts: Lelith + 10 Wyches in Raider, 5 Hellions, 3 Reavers, 5 Mandrakes
      500: [
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        { name: 'Hellions', mult: 1, spec: { 'Stunclaw': 1 } },
        { name: 'Reavers', mult: 1, spec: { 'Heat lance': 1 } },
        { name: 'Mandrakes', mult: 1 }
      ],
      // 990 / 1000 pts: Lelith + Wyches Raider, Succubus + Wyches Raider, 10 Hellions, 6 Reavers, Dark Lance Scourges, Cronos
      1000: [
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Succubus',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        { name: 'Hellions', mult: 2, spec: { 'Stunclaw': 1 } },
        { name: 'Reavers', mult: 2, spec: { 'Heat lance': 2 } },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } }
      ],
      // 1995 / 2000 pts: Lelith & 2x Succubus Wych Raiders, Drazhar Incubi Venom, 2x10 Hellions, 6 Reavers, 2x Scourges (Lances + Haywire), Ravager, Cronos, 2x Wracks
      2000: [
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Succubus',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Succubus',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        { name: 'Hellions', mult: 2, spec: { 'Stunclaw': 1 } },
        { name: 'Hellions', mult: 2, spec: { 'Stunclaw': 1 } },
        { name: 'Reavers', mult: 2, spec: { 'Heat lance': 2 } },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } },
        { name: 'Wracks', mult: 1, spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 } },
        { name: 'Wracks', mult: 1, spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 } }
      ]
    }
  };

  var realspaceCovenPreset = {
    label: 'Covenite Coterie & Realspace Raiders (Talos, Cronos & 4+ FNP Wracks)',
    // 1 DP -> Tools of Torment; 2 DP -> Covenite Coterie; 3 DP -> Covenite Coterie + Tools of Torment
    dets: ['Covenite Coterie', 'Tools of Torment', 'Realspace Raiders'],
    avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
    priority: [
      'Talos',
      'Cronos',
      'Wracks',
      'Haemonculus',
      'Drazhar',
      'Incubi',
      'Lelith Hesperax',
      'Wyches',
      'Venom',
      'Raider',
      'Ravager',
      'Scourges with Heavy Weapons',
      'Mandrakes'
    ],
    wargear: {
      'Venom': { loadout: 'Twin Splinter Cannons' },
      'Talos': { loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 1 } },
      'Cronos': { spec: { 'Spirit vortex': 1 } }
    },
    tiers: {
      // 490 / 500 pts: Haemonculus + 10 Wracks (4+ FNP), 2x Talos (Haywire + Gauntlets), Cronos, Ravager
      500: [
        {
          name: 'Wracks',
          mult: 2,
          lead: 'Haemonculus',
          spec: { 'Hexrifle': 2, 'Liquifier gun': 2, 'Ossefactor': 2 }
        },
        { name: 'Talos', mult: 2, loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 2 } },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } },
        { name: 'Ravager', mult: 1 }
      ],
      // 995 / 1000 pts: 2x Haemonculus Wrack squads (10m + 5m), 2x2 Talos (Haywire & Heat Lances), Cronos, Drazhar Incubi Venom, Ravager
      1000: [
        {
          name: 'Wracks',
          mult: 2,
          lead: 'Haemonculus',
          spec: { 'Hexrifle': 2, 'Liquifier gun': 2, 'Ossefactor': 2 }
        },
        {
          name: 'Wracks',
          mult: 1,
          lead: 'Haemonculus',
          spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 }
        },
        { name: 'Talos', mult: 2, loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 2 } },
        { name: 'Talos', mult: 2, loadout: 'Twin heat lance', spec: { 'Talos gauntlet': 2 } },
        { name: 'Cronos', mult: 1, spec: { 'Spirit vortex': 1 } },
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        { name: 'Ravager', mult: 1 }
      ],
      // 1985 / 2000 pts: Haemonculus + 10 Wracks Raider, Haemonculus + 10 Wracks, 5 Wracks Home, 3x2 Talos, 2x Cronos, Drazhar Incubi Venom, Lelith Wyches Raider, Dark Lance Scourges, 2x Ravagers, Mandrakes
      2000: [
        {
          name: 'Wracks',
          mult: 2,
          lead: 'Haemonculus',
          transport: 'Raider',
          spec: { 'Hexrifle': 2, 'Liquifier gun': 2, 'Ossefactor': 2 }
        },
        {
          name: 'Wracks',
          mult: 2,
          lead: 'Haemonculus',
          spec: { 'Hexrifle': 2, 'Liquifier gun': 2, 'Ossefactor': 2 }
        },
        { name: 'Wracks', mult: 1, spec: { 'Hexrifle': 1, 'Liquifier gun': 1, 'Ossefactor': 1 } },
        { name: 'Talos', mult: 2, loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 2 } },
        { name: 'Talos', mult: 2, loadout: 'Twin heat lance', spec: { 'Talos gauntlet': 2 } },
        { name: 'Talos', mult: 2, loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 2 } },
        { name: 'Cronos', mult: 2, spec: { 'Spirit vortex': 2 } },
        { name: 'Incubi', mult: 1, lead: 'Drazhar', transport: 'Venom' },
        {
          name: 'Wyches',
          mult: 1,
          lead: 'Lelith Hesperax',
          transport: 'Raider',
          spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 }
        },
        { name: 'Scourges with Heavy Weapons', mult: 1, spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
        { name: 'Ravager', mult: 1 },
        { name: 'Ravager', mult: 1 },
        { name: 'Mandrakes', mult: 1 }
      ]
    }
  };

  registerFactionPresets('drukhari', {
    'default': skysplinterAssaultPreset,
    'skysplinter-assault': skysplinterAssaultPreset,
    'kabalite-cartel': kabaliteCartelPreset,
    'spectacle-of-spite': spectacleOfSpitePreset,
    'realspace-coven': realspaceCovenPreset
  });

  /* ============================================================================
   * 5. ASTRA MILITARUM (IMPERIAL GUARD) TOURNAMENT PRESETS
   * Aligned with js/factions/ig.js & js/ai/ig.js (500 / 1000 / 2000 pts)
   * Note: All IG detachments cost 1 DP (1 DP = 1 det, 2 DP = 2 dets, 3 DP = 3 dets).
   * ============================================================================ */

  var combinedArmsPreset = {
    label: 'Combined Arms (Born Soldiers, Orders, Dorns & Mechanised Kasrkin)',
    // 1 DP -> Combined Arms; 2 DP -> Combined Arms + Grizzled Company; 3 DP -> + Mechanised Assault
    dets: ['Combined Arms', 'Grizzled Company', 'Mechanised Assault'],
    avoid: ['Aegis Defence Line', 'Valkyrie', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
    priority: [
      'Rogal Dorn Commander',
      'Rogal Dorn Battle Tank',
      'Leman Russ Exterminator',
      'Lord Solar Leontus',
      'Ursula Creed',
      'Cadian Castellan',
      'Kasrkin',
      'Taurox',
      'Chimera',
      'Cadian Shock Troops',
      'Death Korps of Krieg',
      'Scout Sentinel',
      'Regimental Enginseer',
      'Bullgryn Squad',
      'Manticore',
      'Basilisk',
      'Tempestus Scions'
    ],
    wargear: {
      'Cadian Castellan': { loadout: 'Plasma Pistol & Power Fist' },
      'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
      'Rogal Dorn Battle Tank': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
      'Scout Sentinel': { loadout: 'Lascannon' },
      'Chimera': { loadout: 'Heavy Bolter (Turret)' },
      'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
      'Death Korps of Krieg': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Death Korps Medi-pack': 1 } },
      'Kasrkin': { spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
      'Tempestus Scions': { spec: { 'Plasma Gun': 1, 'Meltagun': 1 } }
    },
    tiers: {
      // 500 / 500 pts: Castellan + Cadians (Sticky + Orders), Kasrkin (Scout + Self-Order), Exterminator (+1 AP), Scout Sentinel (Daring Recon), Scions DS
      500: [
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Cadian Castellan',
          leadLoadout: 'Plasma Pistol & Power Fist',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        { name: 'Kasrkin', mult: 1, spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Tempestus Scions', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1 } }
      ],
      // 1000 / 1000 pts: Creed + Cadians, Kasrkin in Taurox, Krieg (Medi-pack), Rogal Dorn Commander, Exterminator, Scout Sentinel, Enginseer (4++), Scions DS
      1000: [
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Ursula Creed',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Death Korps of Krieg', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Death Korps Medi-pack': 1 } },
        { name: 'Rogal Dorn Commander', mult: 1, solo: true, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Regimental Enginseer', mult: 1, solo: true },
        { name: 'Tempestus Scions', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1 } }
      ],
      // 2000 / 2000 pts: Lord Solar + Cadians, Creed + Cadians, 20 Krieg (Medi-pack), 2x Kasrkin (Taurox + Chimera), Bullgryns, Dorn Commander, Dorn, Exterminator, Manticore, 2x Scout Sentinels, Enginseer
      2000: [
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Lord Solar Leontus',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Ursula Creed',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        { name: 'Death Korps of Krieg', mult: 2, spec: { 'Plasma Gun': 2, 'Meltagun': 2, 'Death Korps Medi-pack': 1 } },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Kasrkin', mult: 1, transport: 'Chimera', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Bullgryn Squad', mult: 1 },
        { name: 'Rogal Dorn Commander', mult: 1, solo: true, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        { name: 'Rogal Dorn Battle Tank', mult: 1, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Manticore', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Regimental Enginseer', mult: 1, solo: true }
      ]
    }
  };

  var armouredSpearheadPreset = {
    label: 'Armoured Spearhead (Hammer of the Emperor, Rogal Dorns & Leman Russes)',
    // 1 DP -> Hammer of the Emperor; 2 DP -> Hammer + Steel Hammer; 3 DP -> + Combined Arms
    dets: ['Hammer of the Emperor', 'Steel Hammer', 'Combined Arms'],
    avoid: ['Aegis Defence Line', 'Valkyrie'],
    priority: [
      'Rogal Dorn Commander',
      'Rogal Dorn Battle Tank',
      'Tank Commander',
      'Leman Russ Exterminator',
      'Leman Russ Demolisher',
      'Leman Russ Battle Tank',
      'Leman Russ Vanquisher',
      'Hellhound',
      'Regimental Enginseer',
      'Scout Sentinel',
      'Kasrkin',
      'Taurox',
      'Cadian Shock Troops'
    ],
    wargear: {
      'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
      'Rogal Dorn Battle Tank': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
      'Tank Commander': { loadout: 'Demolisher Battle Cannon' },
      'Leman Russ Battle Tank': { spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
      'Scout Sentinel': { loadout: 'Lascannon' },
      'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
      'Kasrkin': { spec: { 'Plasma Gun': 2, 'Meltagun': 2 } }
    },
    tiers: {
      // 495 / 500 pts: Tank Commander (Demolisher), Leman Russ Battle Tank, Cadian Sticky Anchor, Scout Sentinel (Daring Recon)
      500: [
        { name: 'Tank Commander', mult: 1, solo: true, loadout: 'Demolisher Battle Cannon' },
        { name: 'Leman Russ Battle Tank', mult: 1, spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Cadian Shock Troops', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' }
      ],
      // 995 / 1000 pts: Rogal Dorn Commander, Rogal Dorn, Leman Russ Exterminator, Hellhound, Scout Sentinel, Cadians, Enginseer (4++)
      1000: [
        { name: 'Rogal Dorn Commander', mult: 1, solo: true, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        { name: 'Rogal Dorn Battle Tank', mult: 1, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Hellhound', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Cadian Shock Troops', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
        { name: 'Regimental Enginseer', mult: 1, solo: true }
      ],
      // 1990 / 2000 pts: Rogal Dorn Commander, 2x Rogal Dorns, Tank Commander (Demolisher), Exterminator, Demolisher, Battle Tank, Hellhound, Kasrkin in Taurox, Scout Sentinel, Cadians, Enginseer
      2000: [
        { name: 'Rogal Dorn Commander', mult: 1, solo: true, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        { name: 'Rogal Dorn Battle Tank', mult: 1, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Rogal Dorn Battle Tank', mult: 1, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Tank Commander', mult: 1, solo: true, loadout: 'Demolisher Battle Cannon' },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Leman Russ Demolisher', mult: 1 },
        { name: 'Leman Russ Battle Tank', mult: 1, spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        { name: 'Hellhound', mult: 1 },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Cadian Shock Troops', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
        { name: 'Regimental Enginseer', mult: 1, solo: true }
      ]
    }
  };

  var bridgeheadDropPreset = {
    label: 'Bridgehead Strike (Tempestus Scions, Aquilons, Kasrkin & Taurox Blitz)',
    // 1 DP -> Bridgehead Strike; 2 DP -> Bridgehead + Mechanised Assault; 3 DP -> + Grizzled Company
    dets: ['Bridgehead Strike', 'Mechanised Assault', 'Grizzled Company'],
    avoid: ['Aegis Defence Line', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
    priority: [
      'Tempestus Scions',
      'Militarum Tempestus Command Squad',
      'Tempestus Aquilons',
      'Kasrkin',
      'Taurox',
      'Taurox Prime',
      "Gaunt's Ghosts",
      'Ursula Creed',
      'Rogal Dorn Commander',
      'Leman Russ Exterminator',
      'Scout Sentinel',
      'Ratlings',
      'Cadian Shock Troops'
    ],
    wargear: {
      'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
      'Scout Sentinel': { loadout: 'Lascannon' },
      'Kasrkin': { spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
      'Tempestus Scions': { spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
      'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } }
    },
    tiers: {
      // 485 / 500 pts (185/250 pts DS): 10 Scions + Tempestus Command Squad DS, Kasrkin in Taurox, Cadian Sticky Anchor, Scout Sentinel
      500: [
        {
          name: 'Tempestus Scions',
          mult: 2,
          lead: 'Militarum Tempestus Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2 }
        },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Cadian Shock Troops', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' }
      ],
      // 995 / 1000 pts (285/500 pts DS): 10 Scions + Tempestus Cmd DS, Aquilons DS, 2x Kasrkin (1 Taurox + 1 Scout), Gaunt's Ghosts, Exterminator, Cadians + Commissar, Scout Sentinel
      1000: [
        {
          name: 'Tempestus Scions',
          mult: 2,
          lead: 'Militarum Tempestus Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2 }
        },
        { name: 'Tempestus Aquilons', mult: 1 },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Kasrkin', mult: 1, spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: "Gaunt's Ghosts", mult: 1, solo: true },
        { name: 'Leman Russ Exterminator', mult: 1 },
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Commissar',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' }
      ],
      // 1985 / 2000 pts (570/1000 pts DS): 2x(10 Scions + Tempestus Cmd), 2x Aquilons, 3x Kasrkin in Tauroxes, Gaunt's Ghosts, Creed + Cadians, Rogal Dorn Commander, Exterminator, 2x Scout Sentinels, Ratlings
      2000: [
        {
          name: 'Tempestus Scions',
          mult: 2,
          lead: 'Militarum Tempestus Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2 }
        },
        {
          name: 'Tempestus Scions',
          mult: 2,
          lead: 'Militarum Tempestus Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2 }
        },
        { name: 'Tempestus Aquilons', mult: 1 },
        { name: 'Tempestus Aquilons', mult: 1 },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: 'Kasrkin', mult: 1, transport: 'Taurox', spec: { 'Plasma Gun': 2, 'Meltagun': 2 } },
        { name: "Gaunt's Ghosts", mult: 1, solo: true },
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Ursula Creed',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        { name: 'Rogal Dorn Commander', mult: 1, solo: true, loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Ratlings', mult: 1 }
      ]
    }
  };

  var siegeReconPreset = {
    label: 'Siege & Recon Element (Krieg Medi-Pack Wall, Artillery & Death Riders)',
    // 1 DP -> Siege Regiment; 2 DP -> Siege Regiment + Recon Element; 3 DP -> + Grizzled Company
    dets: ['Siege Regiment', 'Recon Element', 'Grizzled Company'],
    avoid: ['Aegis Defence Line', 'Valkyrie', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
    priority: [
      'Death Korps of Krieg',
      'Krieg Command Squad',
      'Lord Marshal Dreir',
      'Death Riders',
      'Basilisk',
      'Manticore',
      'Artillery Team',
      'Field Ordnance Battery',
      'Krieg Heavy Weapons Squad',
      'Scout Sentinel',
      'Ratlings',
      'Leman Russ Exterminator',
      'Lord Solar Leontus',
      'Ursula Creed',
      'Bullgryn Squad',
      'Regimental Enginseer'
    ],
    wargear: {
      'Scout Sentinel': { loadout: 'Lascannon' },
      'Death Korps of Krieg': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Death Korps Medi-pack': 1 } },
      'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 } }
    },
    tiers: {
      // 500 / 500 pts: 20 Krieg + Krieg Command Squad (Medi-pack), Basilisk, Dreir + 5 Death Riders, Scout Sentinel
      500: [
        {
          name: 'Death Korps of Krieg',
          mult: 2,
          lead: 'Krieg Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2, 'Death Korps Medi-pack': 1 }
        },
        { name: 'Basilisk', mult: 1 },
        { name: 'Death Riders', mult: 1, lead: 'Lord Marshal Dreir' },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' }
      ],
      // 1000 / 1000 pts: 20 Krieg + Krieg Cmd, 10 Krieg, Dreir + 10 Death Riders, 2x Basilisks, Artillery Team, 2x Scout Sentinels, Ratlings, Enginseer
      1000: [
        {
          name: 'Death Korps of Krieg',
          mult: 2,
          lead: 'Krieg Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2, 'Death Korps Medi-pack': 1 }
        },
        { name: 'Death Korps of Krieg', mult: 1, spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Death Korps Medi-pack': 1 } },
        { name: 'Death Riders', mult: 2, lead: 'Lord Marshal Dreir' },
        { name: 'Basilisk', mult: 1 },
        { name: 'Basilisk', mult: 1 },
        { name: 'Artillery Team', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Ratlings', mult: 1 },
        { name: 'Regimental Enginseer', mult: 1, solo: true }
      ],
      // 1990 / 2000 pts: Lord Solar + Cadians, Creed + Cadians, 20 Krieg + Krieg Cmd, 20 Krieg, Dreir + 10 Death Riders, Bullgryns, 2x Basilisks, Manticore, Artillery Team, FOB, Exterminator, 2x Scout Sentinels, Ratlings, Krieg HWS
      2000: [
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Lord Solar Leontus',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        {
          name: 'Cadian Shock Troops',
          mult: 1,
          lead: 'Ursula Creed',
          spec: { 'Plasma Gun': 1, 'Meltagun': 1, 'Sergeant Autogun': 1 }
        },
        {
          name: 'Death Korps of Krieg',
          mult: 2,
          lead: 'Krieg Command Squad',
          spec: { 'Plasma Gun': 2, 'Meltagun': 2, 'Death Korps Medi-pack': 1 }
        },
        { name: 'Death Korps of Krieg', mult: 2, spec: { 'Plasma Gun': 2, 'Meltagun': 2, 'Death Korps Medi-pack': 1 } },
        { name: 'Death Riders', mult: 2, lead: 'Lord Marshal Dreir' },
        { name: 'Bullgryn Squad', mult: 1 },
        { name: 'Basilisk', mult: 1 },
        { name: 'Basilisk', mult: 1 },
        { name: 'Manticore', mult: 1 },
        { name: 'Artillery Team', mult: 1 },
        { name: 'Field Ordnance Battery', mult: 1 },
        { name: 'Leman Russ Exterminator', mult: 1 },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Scout Sentinel', mult: 1, loadout: 'Lascannon' },
        { name: 'Ratlings', mult: 1 },
        { name: 'Krieg Heavy Weapons Squad', mult: 1 }
      ]
    }
  };

  registerFactionPresets('ig', {
    'default': combinedArmsPreset,
    'combined-arms': combinedArmsPreset,
    'armoured-spearhead': armouredSpearheadPreset,
    'bridgehead-drop': bridgeheadDropPreset,
    'siege-recon': siegeReconPreset
  });

  /* ============================================================================
   * 6. T'AU EMPIRE TOURNAMENT PRESETS
   * Aligned with js/factions/tau.js & js/ai/tau.js (500 / 1000 / 2000 pts)
   * ============================================================================ */

  var montkaBlitzPreset = {
    label: "Mont'ka Blitz (Devilfish Breachers, Stealth Spotters & Fast Gunships)",
    // 3 DP -> Mont'ka; 2 DP -> Experimental Prototype + Advanced Acquisition; 1 DP -> Experimental Prototype
    dets: ["Mont'ka", 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour"],
    priority: [
      'Breacher Team',
      'Cadre Fireblade',
      'Devilfish',
      'Stealth Battlesuits',
      'Pathfinder Team',
      'Riptide Battlesuit',
      'Hammerhead Gunship',
      'Sky Ray Gunship',
      'Broadside Battlesuits',
      'Crisis Sunforge Battlesuits',
      'Commander in Coldstar Battlesuit',
      'Commander Shadowsun',
      'Piranhas',
      'Kroot Carnivores'
    ],
    wargear: {
      'Piranhas': { loadout: 'Piranha Fusion Blaster' },
      'Commander in Coldstar Battlesuit': { loadout: 'Fusion Blasters (x4)' }
    },
    tiers: {
      // 500 / 500 pts: Breachers + Fireblade in Devilfish, Stealth Spotters, Broadside, Kroot Carnivores Sticky Anchor, Kroot Hounds
      500: [
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Kroot Carnivores', mult: 1 },
        { name: 'Kroot Hounds', mult: 1 }
      ],
      // 995 / 1000 pts: 2x Breacherfish (Fireblade), Stealth Suits, Pathfinders (2x Observer), Riptide, Broadside, Kroot Carnivores, Kroot Hounds
      1000: [
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Pathfinder Team', mult: 1 },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Kroot Carnivores', mult: 1 },
        { name: 'Kroot Hounds', mult: 1 }
      ],
      // 2000 / 2000 pts: 3x Breacherfish, Coldstar + Sunforge DS, Shadowsun 6" aura, 2x Riptides, Hammerhead, Sky Ray, 2x Stealth Suits, Pathfinders, Kroot Carnivores
      2000: [
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Crisis Sunforge Battlesuits', mult: 1, lead: 'Commander in Coldstar Battlesuit', leadLoadout: 'Fusion Blasters (x4)' },
        { name: 'Commander Shadowsun', mult: 1, solo: true },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Hammerhead Gunship', mult: 1 },
        { name: 'Sky Ray Gunship', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Pathfinder Team', mult: 1 },
        { name: 'Kroot Carnivores', mult: 1 }
      ]
    }
  };

  var kauyonGunlinePreset = {
    label: 'Kauyon Patient Hunter (Shadowsun Castle, Stormsurge & Stealth Spotters)',
    // 1 DP -> Experimental Prototype; 2 DP -> Kauyon; 3 DP -> Kauyon + Experimental Prototype
    dets: ['Kauyon', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour"],
    priority: [
      'Commander Shadowsun',
      'Riptide Battlesuit',
      'Ghostkeel Battlesuit',
      'Stormsurge',
      'Hammerhead Gunship',
      'Sky Ray Gunship',
      'Broadside Battlesuits',
      'Stealth Battlesuits',
      'Pathfinder Team',
      'Crisis Fireknife Battlesuits',
      'Commander in Enforcer Battlesuit',
      'Breacher Team',
      'Cadre Fireblade',
      'Devilfish',
      'Strike Team',
      'Ethereal'
    ],
    wargear: {
      'Commander in Enforcer Battlesuit': { loadout: 'Missile Pods (x4)' }
    },
    tiers: {
      // 500 / 500 pts: Ghostkeel Lone-Op anvil, Broadside, Stealth Spotters, Ethereal + Strike Team (CP farm), Kroot Hounds screen
      500: [
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Strike Team', mult: 1, lead: 'Ethereal' },
        { name: 'Kroot Hounds', mult: 1 }
      ],
      // 985 / 1000 pts: Shadowsun 6" hub, Riptide, Ghostkeel, Hammerhead, Broadside, Stealth Suits, Pathfinders, Ethereal + Strike Team
      1000: [
        { name: 'Commander Shadowsun', mult: 1, solo: true },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Hammerhead Gunship', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Pathfinder Team', mult: 1 },
        { name: 'Strike Team', mult: 1, lead: 'Ethereal' }
      ],
      // 1990 / 2000 pts: Shadowsun, Stormsurge, Riptide, Ghostkeel, Hammerhead, Sky Ray, 2x Broadsides, Enforcer + Fireknife DS, Breacherfish, 2x Stealth Suits, Ethereal + Strike Team
      2000: [
        { name: 'Commander Shadowsun', mult: 1, solo: true },
        { name: 'Stormsurge', mult: 1 },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Hammerhead Gunship', mult: 1 },
        { name: 'Sky Ray Gunship', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Crisis Fireknife Battlesuits', mult: 1, lead: 'Commander in Enforcer Battlesuit', leadLoadout: 'Missile Pods (x4)' },
        { name: 'Breacher Team', mult: 1, lead: 'Cadre Fireblade', transport: 'Devilfish' },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Strike Team', mult: 1, lead: 'Ethereal' }
      ]
    }
  };

  var retaliationCadrePreset = {
    label: 'Retaliation Cadre (Farsight, Twin Lance & Close-Range Crisis Drops)',
    // 3 DP -> Retaliation Cadre; 2 DP -> Experimental Prototype + Advanced Acquisition; 1 DP -> Experimental Prototype
    dets: ['Retaliation Cadre', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour", 'Devilfish'],
    priority: [
      'Crisis Sunforge Battlesuits',
      'Commander Farsight',
      'Commander in Coldstar Battlesuit',
      'Commander in Enforcer Battlesuit',
      'Crisis Fireknife Battlesuits',
      'Crisis Starscythe Battlesuits',
      'The Twin Lance',
      'Commander Shadowsun',
      'Riptide Battlesuit',
      'Ghostkeel Battlesuit',
      'Broadside Battlesuits',
      'Stealth Battlesuits',
      'Firesight Team',
      'Kroot Carnivores'
    ],
    wargear: {
      'Commander in Coldstar Battlesuit': { loadout: 'Fusion Blasters (x4)' },
      'Commander in Enforcer Battlesuit': { loadout: 'Missile Pods (x4)' }
    },
    tiers: {
      // 500 / 500 pts (210/250 pts DS): Farsight + Crisis Sunforge DS, Riptide anvil, Stealth Spotters
      500: [
        { name: 'Crisis Sunforge Battlesuits', mult: 1, lead: 'Commander Farsight' },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 }
      ],
      // 1000 / 1000 pts (415/500 pts DS): Farsight + Sunforge DS, Coldstar + Starscythe DS, Riptide, Ghostkeel, Stealth Suits, Firesight Team, Kroot Carnivores
      1000: [
        { name: 'Crisis Sunforge Battlesuits', mult: 1, lead: 'Commander Farsight' },
        { name: 'Crisis Starscythe Battlesuits', mult: 1, lead: 'Commander in Coldstar Battlesuit' },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Firesight Team', mult: 1, solo: true },
        { name: 'Kroot Carnivores', mult: 1 }
      ],
      // 1990 / 2000 pts (885/1000 pts DS): Farsight + Sunforge, Coldstar + Sunforge, Enforcer + Fireknife, The Twin Lance, Shadowsun, 2x Riptides, Ghostkeel, 2x Broadsides, 2x Stealth Suits, Kroot Carnivores, Kroot Hounds
      2000: [
        { name: 'Crisis Sunforge Battlesuits', mult: 1, lead: 'Commander Farsight' },
        { name: 'Crisis Sunforge Battlesuits', mult: 1, lead: 'Commander in Coldstar Battlesuit', leadLoadout: 'Fusion Blasters (x4)' },
        { name: 'Crisis Fireknife Battlesuits', mult: 1, lead: 'Commander in Enforcer Battlesuit', leadLoadout: 'Missile Pods (x4)' },
        { name: 'The Twin Lance', mult: 1, solo: true },
        { name: 'Commander Shadowsun', mult: 1, solo: true },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Broadside Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 },
        { name: 'Kroot Carnivores', mult: 1 },
        { name: 'Kroot Hounds', mult: 1 }
      ]
    }
  };

  var krootHuntingPackPreset = {
    label: 'Kroot Hunting Pack & Auxiliary Cadre (Rampagers, Shapers & Pincer Guns)',
    // 1 DP -> Auxiliary Cadre; 2 DP -> Kroot Hunting Pack; 3 DP -> Kroot Hunting Pack + Auxiliary Cadre
    dets: ['Kroot Hunting Pack', 'Auxiliary Cadre'],
    avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour", 'Devilfish'],
    priority: [
      'Krootox Rampagers',
      'Kroot Carnivores',
      'Kroot Flesh Shaper',
      'Kroot War Shaper',
      'Kroot Trail Shaper',
      'Kroot Lone-Spear',
      'Kroot Farstalkers',
      'Krootox Riders',
      'Kroot Hounds',
      'Vespid Stingwings',
      'Hammerhead Gunship',
      'Sky Ray Gunship',
      'Riptide Battlesuit',
      'Ghostkeel Battlesuit',
      'Crisis Sunforge Battlesuits',
      'Stealth Battlesuits',
      'Piranhas'
    ],
    wargear: {
      'Piranhas': { loadout: 'Piranha Fusion Blaster' }
    },
    tiers: {
      // 500 / 500 pts: Flesh Shaper + Carnivores, 2x Krootox Rampagers, Kroot Lone-Spear, Farstalkers, Vespid DS
      500: [
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot Flesh Shaper' },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Kroot Lone-Spear', mult: 1, solo: true },
        { name: 'Kroot Farstalkers', mult: 1 },
        { name: 'Vespid Stingwings', mult: 1 }
      ],
      // 995 / 1000 pts: Flesh & War Shaper Carnivores, 3x Krootox Rampagers, Lone-Spear, Farstalkers, Riders, Hounds, Vespid DS, Hammerhead, Piranha
      1000: [
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot Flesh Shaper' },
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot War Shaper' },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Kroot Lone-Spear', mult: 1, solo: true },
        { name: 'Kroot Farstalkers', mult: 1 },
        { name: 'Krootox Riders', mult: 1 },
        { name: 'Kroot Hounds', mult: 1 },
        { name: 'Vespid Stingwings', mult: 1 },
        { name: 'Hammerhead Gunship', mult: 1 },
        { name: 'Piranhas', mult: 1, loadout: 'Piranha Fusion Blaster' }
      ],
      // 2000 / 2000 pts: 3x Shaper-led Carnivores, 3x Rampagers, 2x Lone-Spears, 2x Farstalkers, Riders, Hounds, 2x Vespid DS, Sunforge DS, Riptide, Ghostkeel, Hammerhead, Sky Ray, Stealth Suits
      2000: [
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot Flesh Shaper' },
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot War Shaper' },
        { name: 'Kroot Carnivores', mult: 1, lead: 'Kroot Trail Shaper' },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Krootox Rampagers', mult: 1 },
        { name: 'Kroot Lone-Spear', mult: 1, solo: true },
        { name: 'Kroot Lone-Spear', mult: 1, solo: true },
        { name: 'Kroot Farstalkers', mult: 1 },
        { name: 'Kroot Farstalkers', mult: 1 },
        { name: 'Krootox Riders', mult: 1 },
        { name: 'Kroot Hounds', mult: 1 },
        { name: 'Vespid Stingwings', mult: 1 },
        { name: 'Vespid Stingwings', mult: 1 },
        { name: 'Crisis Sunforge Battlesuits', mult: 1 },
        { name: 'Riptide Battlesuit', mult: 1 },
        { name: 'Ghostkeel Battlesuit', mult: 1 },
        { name: 'Hammerhead Gunship', mult: 1 },
        { name: 'Sky Ray Gunship', mult: 1 },
        { name: 'Stealth Battlesuits', mult: 1 }
      ]
    }
  };

  registerFactionPresets('tau', {
    'default': montkaBlitzPreset,
    'montka-blitz': montkaBlitzPreset,
    'kauyon-gunline': kauyonGunlinePreset,
    'retaliation-cadre': retaliationCadrePreset,
    'kroot-hunting-pack': krootHuntingPackPreset
  });

  /* ============================================================================
   * 7. GREY KNIGHTS TOURNAMENT PRESETS
   * Aligned with js/factions/greyknights.js & js/ai/greyknights.js (500 / 1000 / 2000 pts)
   * ============================================================================ */

  var warpbanePurifiersPreset = {
    label: 'Warpbane Task Force (Crowe, Purifiers, Dreadknights & Hallowed Ground)',
    // 3 DP -> Warpbane Task Force; 2 DP -> Brotherhood Strike; 1 DP -> Fires of Purgation
    dets: ['Warpbane Task Force', 'Brotherhood Strike', 'Fires of Purgation', 'Immaterial Interdiction'],
    avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
    priority: [
      'Purifier Squad',
      'Castellan Crowe',
      'Grand Master in Nemesis Dreadknight',
      'Nemesis Dreadknight',
      'Paladin Squad',
      'Grand Master Voldus',
      'Interceptor Squad',
      'Strike Squad',
      'Purgation Squad',
      'Razorback'
    ],
    wargear: {
      'Grand Master in Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
      },
      'Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
      },
      'Paladin Squad': {
        spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Brotherhood Terminator Squad': {
        spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Purifier Squad': { spec: { 'Incinerator': 2 } },
      'Purgation Squad': { spec: { 'Psycannon': 4 } },
      'Razorback': { loadout: 'Twin Lascannon' }
    },
    tiers: {
      // 490 / 500 pts: Castellan Crowe + 5 Purifiers (16 Purifying Flame shots), Strike Sticky Anchor, 4x Psycannon Purgation Squad
      500: [
        { name: 'Purifier Squad', mult: 1, lead: 'Castellan Crowe', spec: { 'Incinerator': 2 } },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Purgation Squad', mult: 1, spec: { 'Psycannon': 4 } }
      ],
      // 1000 / 1000 pts: Crowe + 10 Purifiers (33 Purifying Flame!), GMNDK (Hammer + Psycannon + Sublimator), Strike Squad, 2x Interceptors
      1000: [
        { name: 'Purifier Squad', mult: 2, lead: 'Castellan Crowe', spec: { 'Incinerator': 4 } },
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 }
      ],
      // 2000 / 2000 pts: Crowe + 10 Purifiers, 2x5 Purifiers (1 in Lascannon Razorback), GMNDK, 2x Nemesis Dreadknights, Voldus + 5 Paladins, Strike Squad, Interceptors
      2000: [
        { name: 'Purifier Squad', mult: 2, lead: 'Castellan Crowe', spec: { 'Incinerator': 4 } },
        { name: 'Purifier Squad', mult: 1, transport: 'Razorback', spec: { 'Psycannon': 2 } },
        { name: 'Purifier Squad', mult: 1, spec: { 'Incinerator': 2 } },
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Greatsword',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master Voldus',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 }
      ]
    }
  };

  var brotherhoodTeleportPreset = {
    label: 'Brotherhood Strike & Immaterial Interdiction (Gate of Infinity Teleport Assault)',
    // 1 DP -> Immaterial Interdiction; 2 DP -> Brotherhood Strike; 3 DP -> Brotherhood Strike + Immaterial Interdiction
    dets: ['Brotherhood Strike', 'Immaterial Interdiction', 'Augurium Task Force'],
    avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
    priority: [
      'Paladin Squad',
      'Grand Master',
      'Brotherhood Terminator Squad',
      'Brother-Captain',
      'Brotherhood Librarian',
      'Purifier Squad',
      'Castellan Crowe',
      'Grand Master in Nemesis Dreadknight',
      'Nemesis Dreadknight',
      'Interceptor Squad',
      'Strike Squad',
      'Rhino'
    ],
    wargear: {
      'Grand Master': { loadout: 'Psycannon & Nemesis Force Weapon' },
      'Brother-Captain': { loadout: 'Psycannon & Nemesis Force Weapon' },
      'Grand Master in Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
      },
      'Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
      },
      'Paladin Squad': {
        spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Brotherhood Terminator Squad': {
        spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Purgation Squad': { spec: { 'Psycannon': 4 } }
    },
    tiers: {
      // 495 / 500 pts: Librarian + 4 Terminators (18" Lone-Op shroud + Vortex), Interceptors (Echojump!), 4x Psycannon Purgation Squad
      500: [
        {
          name: 'Brotherhood Terminator Squad',
          mult: 1,
          lead: 'Brotherhood Librarian',
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Interceptor Squad', mult: 1 },
        { name: 'Purgation Squad', mult: 1, spec: { 'Psycannon': 4 } }
      ],
      // 1000 / 1000 pts: Brother-Captain + 4 Paladins, Librarian + 4 Terminators, GMNDK, Strike Sticky Anchor, Interceptors
      1000: [
        {
          name: 'Paladin Squad',
          mult: 1,
          lead: 'Brother-Captain',
          leadLoadout: 'Psycannon & Nemesis Force Weapon',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 1,
          lead: 'Brotherhood Librarian',
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 }
      ],
      // 2000 / 2000 pts: Grand Master + 5 Paladins, Brother-Captain + 5 Terminators, Librarian + 4 Terminators, Crowe + 5 Purifiers in Rhino, GMNDK, Nemesis Dreadknight, Strike Squad, 2x Interceptors
      2000: [
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master',
          leadLoadout: 'Psycannon & Nemesis Force Weapon',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 2,
          lead: 'Brother-Captain',
          leadLoadout: 'Psycannon & Nemesis Force Weapon',
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 1,
          lead: 'Brotherhood Librarian',
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Purifier Squad', mult: 1, lead: 'Castellan Crowe', transport: 'Rhino', spec: { 'Incinerator': 2 } },
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 }
      ]
    }
  };

  var hallowedConclavePreset = {
    label: 'Hallowed Conclave & Argent Assault (Paladin & Terminator Bricks)',
    // 1 DP -> Argent Assault; 2 DP -> Hallowed Conclave; 3 DP -> Hallowed Conclave + Argent Assault
    dets: ['Hallowed Conclave', 'Argent Assault', 'Banishers'],
    avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship', 'Rhino', 'Razorback'],
    priority: [
      'Paladin Squad',
      'Grand Master Voldus',
      'Grand Master',
      'Brotherhood Terminator Squad',
      'Brother-Captain',
      'Brotherhood Chaplain',
      'Land Raider Redeemer',
      'Nemesis Dreadknight',
      'Strike Squad',
      'Interceptor Squad'
    ],
    wargear: {
      'Grand Master': { loadout: 'Psycannon & Nemesis Force Weapon' },
      'Brother-Captain': { loadout: 'Psycannon & Nemesis Force Weapon' },
      'Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
      },
      'Paladin Squad': {
        spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Brotherhood Terminator Squad': {
        spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Purgation Squad': { spec: { 'Psycannon': 4 } }
    },
    tiers: {
      // 495 / 500 pts: Chaplain + 4 Paladins (Argent Assault +1W & free Charge re-roll), Strike Sticky Anchor, Purgation Squad
      500: [
        {
          name: 'Paladin Squad',
          mult: 1,
          lead: 'Brotherhood Chaplain',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Purgation Squad', mult: 1, spec: { 'Psycannon': 4 } }
      ],
      // 1000 / 1000 pts: Voldus + 5 Paladins, Chaplain + 5 Terminators, 2x Strike Squads, Interceptors
      1000: [
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master Voldus',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 2,
          lead: 'Brotherhood Chaplain',
          spec: { 'Incinerator': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Strike Squad', mult: 1 },
        { name: 'Interceptor Squad', mult: 1 }
      ],
      // 1985 / 2000 pts: Voldus + 5 Paladins in Land Raider Redeemer, Grand Master + 5 Paladins, Brother-Captain + 5 Terminators, Chaplain + 5 Terminators, 5 unled Terminators, Nemesis Dreadknight, Strike Squad
      2000: [
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master Voldus',
          transport: 'Land Raider Redeemer',
          spec: { 'Incinerator': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master',
          leadLoadout: 'Psycannon & Nemesis Force Weapon',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 2,
          lead: 'Brother-Captain',
          leadLoadout: 'Psycannon & Nemesis Force Weapon',
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 2,
          lead: 'Brotherhood Chaplain',
          spec: { 'Incinerator': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Brotherhood Terminator Squad',
          mult: 2,
          spec: { 'Psycannon': 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        { name: 'Strike Squad', mult: 1 }
      ]
    }
  };

  var sancticSpearheadPreset = {
    label: 'Sanctic Spearhead (Dreadknight Pack, Land Raiders & Techmarine Forge)',
    // 1 DP -> Fires of Purgation; 2 DP -> Sanctic Spearhead; 3 DP -> Sanctic Spearhead + Fires of Purgation
    dets: ['Sanctic Spearhead', 'Fires of Purgation', 'Argent Assault'],
    avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
    priority: [
      'Grand Master in Nemesis Dreadknight',
      'Nemesis Dreadknight',
      'Land Raider Redeemer',
      'Land Raider',
      'Venerable Dreadnought',
      'Brotherhood Techmarine',
      'Paladin Squad',
      'Grand Master Voldus',
      'Purgation Squad',
      'Strike Squad'
    ],
    wargear: {
      'Grand Master in Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
      },
      'Nemesis Dreadknight': {
        loadout: 'Nemesis Daemon Greathammer',
        spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
      },
      'Venerable Dreadnought': {
        loadout: 'Twin Lascannon',
        spec: { 'Heavy Flamer': 1 }
      },
      'Paladin Squad': {
        spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
      },
      'Purgation Squad': { spec: { 'Psycannon': 4 } }
    },
    tiers: {
      // 495 / 500 pts: GMNDK (Hammer + Psycannon + Sublimator), Lascannon Venerable Dreadnought (+1 Hit), Purifier Squad
      500: [
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        { name: 'Venerable Dreadnought', mult: 1, solo: true, loadout: 'Twin Lascannon', spec: { 'Heavy Flamer': 1 } },
        { name: 'Purifier Squad', mult: 1, spec: { 'Incinerator': 2 } }
      ],
      // 995 / 1000 pts: GMNDK, Nemesis Dreadknight, 4 Paladins in Godhammer Land Raider, Techmarine + 4x Psycannon Purgation Squad
      1000: [
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Paladin Squad',
          mult: 1,
          transport: 'Land Raider',
          spec: { 'Psycannon': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Purgation Squad', mult: 1, lead: 'Brotherhood Techmarine', spec: { 'Psycannon': 4 } }
      ],
      // 1995 / 2000 pts: GMNDK, 3x Nemesis Dreadknights, Voldus + 5 Paladins in Land Raider Redeemer, Venerable Dreadnought, Techmarine + Strike Squad, 2x Purgation Squads (8x Psycannons!)
      2000: [
        {
          name: 'Grand Master in Nemesis Dreadknight',
          mult: 1,
          solo: true,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Sublimator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Daemon Greathammer',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Nemesis Dreadknight',
          mult: 1,
          loadout: 'Nemesis Greatsword',
          spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 }
        },
        {
          name: 'Paladin Squad',
          mult: 2,
          lead: 'Grand Master Voldus',
          transport: 'Land Raider Redeemer',
          spec: { 'Incinerator': 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 }
        },
        { name: 'Venerable Dreadnought', mult: 1, solo: true, loadout: 'Twin Lascannon', spec: { 'Heavy Flamer': 1 } },
        { name: 'Strike Squad', mult: 1, lead: 'Brotherhood Techmarine' },
        { name: 'Purgation Squad', mult: 1, spec: { 'Psycannon': 4 } },
        { name: 'Purgation Squad', mult: 1, spec: { 'Psycannon': 4 } }
      ]
    }
  };

  registerFactionPresets('greyknights', {
    'default': warpbanePurifiersPreset,
    'warpbane-purifiers': warpbanePurifiersPreset,
    'brotherhood-teleport': brotherhoodTeleportPreset,
    'hallowed-conclave': hallowedConclavePreset,
    'sanctic-spearhead': sancticSpearheadPreset
  });

})(typeof globalThis !== 'undefined' ? globalThis : window);
