// js/roster/presets.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var R = WH.roster;
  if (!R || typeof R.registerPreset !== 'function' || typeof R.registerFactionRules !== 'function') {
    throw new Error('js/roster/presets.js requires js/roster/auto-builder.js to be loaded first.');
  }

  function registerFactionPresets(factionId, defaultKey, map) {
    Object.keys(map || {}).forEach(function (pid) {
      if (map[pid]) R.registerPreset(factionId, pid, map[pid]);
    });
    if (defaultKey && map && map[defaultKey]) {
      R.registerPreset(factionId, 'default', map[defaultKey]);
    }
  }

  /* ---- Declarative Faction Roster Rules (Keeps auto-builder.js 100% Faction-Agnostic) ---- */

  function hasSqOpt(alt, name) {
    return (alt && Array.isArray(alt.sq) && alt.sq.some(function (o) { return o.n === name; })) ? name : '';
  }

  function hasMdOpt(alt, name) {
    return !!(alt && Array.isArray(alt.md) && alt.md.some(function (g) {
      return (g.o || []).some(function (o) { return o.n === name; });
    }));
  }

  R.registerFactionRules('custodes', {
    detachmentConflicts: [['Lions of the Emperor', 'Honoured Companions']],
    optInDetachments: ['Null Maiden Vigil'],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt, rw = (profile && profile.roleWeights) || {};
      if (u.name === 'Shield-Captain') {
        return { loadout: hasSqOpt(A, 'Pyrithite Spear & Praesidium Shield (+1 W)') || hasSqOpt(A, 'Paragon Blade & Praesidium Shield (+1 W)') };
      }
      if (u.name === 'Vertus Praetors' && (ctx.preferAT || dets.indexOf('Solar Watch') >= 0)) {
        return { loadout: hasSqOpt(A, 'Salvo Launchers') };
      }
      if (u.name === 'Telemon Heavy Dreadnought' && rw.gunline > rw.melee) {
        return { loadout: hasSqOpt(A, 'Arachnus Storm Cannon & Caestus Fist') || hasSqOpt(A, 'Adrathic Desolator & Caestus Fist') };
      }
      return null;
    }
  });

  R.registerFactionRules('orcs', {
    optInDetachments: ['Runt Swarm'],
    battlelineGrants: [{ det: 'Runt Swarm', match: 'Gretchin' }],
    standaloneUnits: ['Boss Snikrot', 'Ghazghkull Thraka'],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Boyz Mob' && dets.indexOf('Shoota Boyz') >= 0) return { loadout: hasSqOpt(A, 'Shoota & Close Combat Weapon') };
      if (u.name === 'Deff Dread') return { loadout: hasSqOpt(A, ctx.preferAT ? 'Dread Klaws & Rokkits' : 'Dread Klaws & Skorchas') };
      if (u.name === 'Killa Kans') return { loadout: hasSqOpt(A, 'Rokkit Launchas') };
      if (u.name === 'Nobz' && hasMdOpt(A, 'Paired Krumpas')) return { spec: { 'Paired Krumpas': 5 * mult } };
      if (u.name === 'Meganobz' && ctx.preferAT && hasMdOpt(A, 'Twin Killsaws')) return { spec: { 'Twin Killsaws': 3 * mult } };
      return null;
    }
  });

  R.registerFactionRules('deathguard', {
    optInDetachments: ['Tallyband Summoners'],
    avoidUnlessDet: [{ det: 'Tallyband Summoners', kwMatch: /Plague Legions/i, except: ['Nurglings'] }],
    extraFields: function (profile, preset, dets) {
      if (preset && preset.plague) return { plague: preset.plague };
      var rw = (profile && profile.roleWeights) || {};
      if (dets.indexOf("Mortarion's Hammer") >= 0 || dets.indexOf('Contagion Engines') >= 0 || rw.gunline > rw.melee + 0.15) {
        return { plague: 'Rattlejoint Ague' };
      }
      if (dets.indexOf('Shamblerot Vectorium') >= 0 && (profile && profile.objectiveBias >= 1.4)) {
        return { plague: 'Scabrous Soulrot' };
      }
      return { plague: 'Skullsquirm Blight' };
    }
  });

  R.registerFactionRules('drukhari', {
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Talos' && ctx.preferAT) return { loadout: hasSqOpt(A, 'Twin haywire blaster') || hasSqOpt(A, 'Twin heat lance') };
      if (u.name === 'Venom') return { loadout: hasSqOpt(A, 'Twin Splinter Cannons') };
      return null;
    }
  });

  R.registerFactionRules('ig', {
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Rogal Dorn Commander' || u.name === 'Rogal Dorn Battle Tank') return { loadout: hasSqOpt(A, 'Oppressor Cannon & Coaxial Autocannon') };
      if (u.name === 'Tank Commander') return { loadout: hasSqOpt(A, ctx.preferAT ? 'Demolisher Battle Cannon' : 'Exterminator Autocannon') };
      if (u.name === 'Cadian Castellan') return { loadout: hasSqOpt(A, 'Plasma Pistol & Power Fist') };
      if (u.name === 'Heavy Weapons Squad') return dets.indexOf('Siege Regiment') >= 0 ? { spec: { Mortar: 3 * mult } } : { spec: {} };
      return null;
    }
  });

  R.registerFactionRules('tau', {
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Piranhas') return { loadout: hasSqOpt(A, 'Piranha Fusion Blaster') };
      if (u.name === 'Commander in Coldstar Battlesuit' && ctx.preferAT) return { loadout: hasSqOpt(A, 'Fusion Blasters (x4)') };
      if (u.name === 'Commander in Enforcer Battlesuit') return { loadout: hasSqOpt(A, ctx.preferAT ? 'Fusion Blasters (x4)' : 'Missile Pods (x4)') };
      return null;
    }
  });

  R.registerFactionRules('tyranids', {
    battlelineGrants: [{ det: 'Warrior Bioform Onslaught', match: /^Tyranid Warriors with /i }],
    standaloneUnits: ['Hyperadapted Raveners'],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt, rw = (profile && profile.roleWeights) || {};
      if (u.name === 'Carnifexes') {
        return {
          loadout: ctx.preferAT
            ? (hasSqOpt(A, 'Crushing Claws & Scything Talons') || hasSqOpt(A, 'Crushing Claws & Heavy Venom Cannon'))
            : (rw.gunline > rw.melee ? hasSqOpt(A, 'Deathspitters with Slimer Maggots (x2)') : '')
        };
      }
      if (u.name === 'Termagants') {
        var lo = (dets.indexOf('Unending Swarm') >= 0 || dets.indexOf('Assimilation Swarm') >= 0) ? hasSqOpt(A, 'Termagant Spinefists') : '';
        return { loadout: lo, spec: hasMdOpt(A, 'Strangleweb') ? { Strangleweb: mult } : {} };
      }
      if (u.name === 'Tyrannofex' && !ctx.preferAT && (rw.screen || 1) >= 1.35) {
        return { loadout: hasSqOpt(A, 'Acid Spray') };
      }
      return null;
    },
    extraFields: function (profile, preset, dets) {
      if (preset && preset.adaptation) return { adaptation: preset.adaptation };
      var rw = (profile && profile.roleWeights) || {};
      if ((rw.screen || 1) >= 1.35 || dets.indexOf('Unending Swarm') >= 0 || dets.indexOf('Assimilation Swarm') >= 0) {
        return { adaptation: 'Swarming Instincts' };
      }
      if (dets.indexOf('Ambush Predators') >= 0 || dets.indexOf('Vanguard Onslaught') >= 0) {
        return { adaptation: 'Hive Predators' };
      }
      return { adaptation: 'Hyper-Aggression' };
    }
  });

  /* ============================================================================
   * 1. ADEPTUS CUSTODES TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('custodes', 'golden-phalanx', {
    'golden-phalanx': {
      label: 'Golden Phalanx (Auramite Bricks & Caladius Fire Support)',
      dets: ['Guardians of the Throne', 'Emissaries Imperatus', 'Honoured Companions'],
      avoid: ['Orion Assault Dropship', 'Ares Gunship'],
      priority: ['Custodian Wardens', 'Blade Champion', 'Trajann Valoris', 'Custodian Guard', 'Sentinel Guard', 'Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Allarus Custodians', 'Prosecutors', 'Witchseekers'],
      wargear: {
        'Custodian Wardens': { loadout: '' },
        'Shield-Captain': { loadout: 'Pyrithite Spear & Praesidium Shield (+1 W)' },
        'Allarus Custodians': { loadout: 'Castellan Axes' }
      },
      tiers: {
        500: [
          { name: 'Custodian Wardens', lead: 'Blade Champion' },
          { name: 'Prosecutors', mult: 2 },
          { name: 'Witchseekers', mult: 2 }
        ],
        1000: [
          { name: 'Custodian Wardens', lead: 'Blade Champion' },
          'Custodian Guard',
          'Caladius Annihilator Grav-Tank',
          { name: 'Prosecutors', mult: 2 },
          { name: 'Witchseekers', mult: 2 }
        ],
        2000: [
          { name: 'Custodian Wardens', mult: 2, lead: 'Trajann Valoris' },
          { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion', loadout: 'Guardian Spears' },
          'Sentinel Guard',
          'Allarus Custodians',
          'Caladius Annihilator Grav-Tank',
          'Caladius Grav-Tank',
          { name: 'Prosecutors', mult: 2 }
        ]
      }
    },
    'lions-deep-strike': {
      label: 'Lions of the Emperor (Isolated Elites & Golden Light Hunters)',
      dets: ['Lions of the Emperor', 'Dread Host', 'Auric Champions'],
      avoid: ['Orion Assault Dropship', 'Ares Gunship', 'Coronus Grav-Carrier'],
      priority: ['Allarus Custodians', 'Shield-Captain in Allarus Armour', 'Venatari with Verutum Lances', 'Aquilon Terminators with Solarite Power Talons', 'Custodian Wardens', 'Blade Champion', 'Caladius Annihilator Grav-Tank', 'Contemptor-Achillus Dreadnought', 'Pallas Grav-Attack'],
      wargear: {
        'Allarus Custodians': { loadout: 'Castellan Axes' },
        'Contemptor-Achillus Dreadnought': { spec: { 'Twin Adrathic Destructors': 1 } }
      },
      tiers: {
        500: [
          'Custodian Wardens',
          'Allarus Custodians',
          { name: 'Prosecutors', mult: 2 },
          { name: 'Witchseekers', mult: 2 }
        ],
        1000: [
          { name: 'Allarus Custodians', lead: 'Shield-Captain in Allarus Armour' },
          { name: 'Custodian Wardens', lead: 'Blade Champion' },
          'Pallas Grav-Attack',
          { name: 'Prosecutors', mult: 2 },
          { name: 'Witchseekers', mult: 2 }
        ],
        2000: [
          { name: 'Allarus Custodians', mult: 2, lead: 'Shield-Captain in Allarus Armour' },
          'Venatari with Verutum Lances',
          { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion' },
          'Sentinel Guard',
          'Caladius Annihilator Grav-Tank',
          'Contemptor-Achillus Dreadnought',
          'Prosecutors',
          'Vigilators'
        ]
      }
    },
    'solar-spearhead': {
      label: 'Solar & Grav Spearhead (Dawneagle Jetbikes & Coronus Blitz)',
      dets: ['Solar Watch', 'Grav-assault Force'],
      avoid: ['Orion Assault Dropship', 'Ares Gunship'],
      priority: ['Vertus Praetors', 'Shield-Captain on Dawneagle Jetbike', 'Gyrfalcon Jetbike Sodality', 'Coronus Grav-Carrier', 'Custodian Wardens', 'Blade Champion', 'Caladius Annihilator Grav-Tank', 'Pallas Grav-Attack', 'Venatari with Verutum Lances'],
      wargear: {
        'Vertus Praetors': { loadout: 'Salvo Launchers' },
        'Gyrfalcon Jetbike Sodality': { loadout: 'Twin Corvae Las-pulsers' }
      },
      tiers: {
        500: [
          { name: 'Vertus Praetors', lead: 'Shield-Captain on Dawneagle Jetbike' },
          { name: 'Prosecutors', mult: 2 }
        ],
        1000: [
          { name: 'Vertus Praetors', lead: 'Shield-Captain on Dawneagle Jetbike' },
          { name: 'Custodian Wardens', transport: 'Coronus Grav-Carrier' },
          'Prosecutors',
          'Witchseekers',
          'Vigilators'
        ],
        2000: [
          { name: 'Vertus Praetors', mult: 2, lead: 'Shield-Captain on Dawneagle Jetbike' },
          'Gyrfalcon Jetbike Sodality',
          { name: 'Custodian Wardens', lead: 'Blade Champion', transport: 'Coronus Grav-Carrier' },
          'Caladius Annihilator Grav-Tank',
          'Pallas Grav-Attack',
          'Prosecutors',
          { name: 'Witchseekers', mult: 2 }
        ]
      }
    },
    'moritoi-ancients': {
      label: 'Might of the Moritoi (Telemon & Contemptor Dreadnought Wall)',
      dets: ['Might of the Moritoi', "Emperor's Chosen", 'Honoured Companions'],
      avoid: ['Orion Assault Dropship', 'Ares Gunship'],
      priority: ['Telemon Heavy Dreadnought', 'Contemptor-Achillus Dreadnought', 'Contemptor-Galatus Dreadnought', 'Custodian Wardens', 'Blade Champion', 'Caladius Annihilator Grav-Tank', 'Allarus Custodians', 'Prosecutors'],
      wargear: {
        'Contemptor-Achillus Dreadnought': { spec: { 'Twin Adrathic Destructors': 1 } }
      },
      tiers: {
        500: [
          'Contemptor-Achillus Dreadnought',
          { name: 'Prosecutors', mult: 2 }
        ],
        1000: [
          { name: 'Telemon Heavy Dreadnought', loadout: 'Arachnus Storm Cannon & Caestus Fist' },
          'Contemptor-Achillus Dreadnought',
          'Contemptor-Galatus Dreadnought',
          'Custodian Wardens',
          { name: 'Prosecutors', mult: 2 }
        ],
        2000: [
          { name: 'Telemon Heavy Dreadnought', loadout: '' },
          { name: 'Telemon Heavy Dreadnought', loadout: 'Arachnus Storm Cannon & Caestus Fist' },
          'Contemptor-Achillus Dreadnought',
          'Contemptor-Galatus Dreadnought',
          { name: 'Custodian Wardens', lead: 'Blade Champion' },
          'Caladius Annihilator Grav-Tank',
          { name: 'Allarus Custodians', mult: 2, loadout: 'Castellan Axes' },
          { name: 'Witchseekers', mult: 2 }
        ]
      }
    },
    'null-maiden-vigil': {
      label: 'Null Maiden Vigil (Anathema Psykana Rhinos & Auramite Hammers)',
      dets: ['Null Maiden Vigil', 'Emissaries Imperatus', 'Honoured Companions'],
      avoid: ['Orion Assault Dropship', 'Ares Gunship'],
      priority: ['Vigilators', 'Knight-Centura', 'Witchseekers', 'Prosecutors', 'Anathema Psykana Rhino', 'Custodian Wardens', 'Blade Champion', 'Trajann Valoris', 'Caladius Annihilator Grav-Tank', 'Allarus Custodians'],
      wargear: {
        'Custodian Wardens': { loadout: '' },
        'Allarus Custodians': { loadout: 'Castellan Axes' }
      },
      tiers: {
        500: [
          { name: 'Vigilators', lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
          'Custodian Guard',
          { name: 'Prosecutors', mult: 2 }
        ],
        1000: [
          { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
          { name: 'Custodian Wardens', lead: 'Blade Champion' },
          'Caladius Annihilator Grav-Tank',
          { name: 'Witchseekers', mult: 2 },
          'Prosecutors',
          { name: 'Prosecutors', mult: 2 }
        ],
        2000: [
          { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
          { name: 'Vigilators', mult: 2, lead: 'Knight-Centura', transport: 'Anathema Psykana Rhino' },
          { name: 'Custodian Wardens', mult: 2, lead: 'Trajann Valoris' },
          { name: 'Custodian Wardens', mult: 2, lead: 'Blade Champion', loadout: 'Guardian Spears' },
          'Caladius Annihilator Grav-Tank',
          'Allarus Custodians',
          { name: 'Witchseekers', mult: 2 },
          { name: 'Prosecutors', mult: 2 }
        ]
      }
    }
  });

  /* ============================================================================
   * 2. ORKS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('orcs', 'green-tide', {
    'green-tide': {
      label: 'Green Tide & War Horde (2-Wave Boyz Pressure, Da Jump & Trukk Scalpels)',
      dets: ['Green Tide', 'Bully Boyz', 'Wreckas'],
      avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
      priority: ['Boyz Mob', 'Warboss', 'Weirdboy', 'Painboy', 'Ghazghkull Thraka', 'Meganobz', 'Nobz', 'Breaka Boyz', 'Trukk', 'Battlewagon', 'Stormboyz', 'Gretchin'],
      wargear: {
        'Boyz Mob': { spec: { 'Rokkit Launcha': 1, 'Boss Nob Power Klaw': 1 } },
        'Nobz': { spec: { 'Paired Krumpas': 5 } },
        'Stormboyz': { spec: { 'Boss Nob Power Klaw': 1 } },
        'Battlewagon': { spec: { "'Ard Case": 1 } }
      },
      tiers: {
        500: [
          { name: 'Boyz Mob', lead: 'Painboy' },
          { name: 'Breaka Boyz', transport: 'Trukk' },
          { name: 'Burna Boyz', transport: 'Trukk', spec: { 'Rokkit Launcha': 1 } }
        ],
        1000: [
          { name: 'Boyz Mob', mult: 2, lead: 'Warboss' },
          { name: 'Boyz Mob', mult: 2, lead: 'Weirdboy' },
          { name: 'Nobz', lead: 'Painboy', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Trukk' },
          'Stormboyz'
        ],
        2000: [
          { name: 'Meganobz', mult: 2, lead: 'Ghazghkull Thraka', transport: 'Battlewagon' },
          { name: 'Boyz Mob', mult: 2, lead: 'Warboss' },
          { name: 'Boyz Mob', mult: 2, lead: 'Weirdboy' },
          { name: 'Boyz Mob', mult: 2, lead: 'Painboy' },
          { name: 'Nobz', mult: 2, lead: 'Warboss', transport: 'Trukk' },
          'Breaka Boyz',
          'Stormboyz',
          { name: 'Gretchin', lead: 'Runtherd' }
        ]
      }
    },
    'bully-boyz': {
      label: 'Bully Boyz & Wreckas (Meganobz, Nobz & Gut-Hatch Assault Wagons)',
      dets: ['Bully Boyz', 'Brute Bosses', 'Wreckas'],
      avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
      priority: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Ghazghkull Thraka', 'Warboss in Mega Armour', 'Warboss', 'Battlewagon', 'Gorkanaut', 'Trukk', 'Tankbustas', 'Stormboyz', 'Gretchin'],
      wargear: {
        'Nobz': { spec: { 'Paired Krumpas': 5 } },
        'Meganobz': { spec: { 'Twin Killsaws': 3 } },
        'Stormboyz': { spec: { 'Boss Nob Power Klaw': 1 } },
        'Battlewagon': { spec: { "'Ard Case": 1 } }
      },
      tiers: {
        500: [
          { name: 'Meganobz', lead: 'Warboss in Mega Armour', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Trukk' }
        ],
        1000: [
          { name: 'Meganobz', lead: 'Warboss in Mega Armour', transport: 'Battlewagon' },
          { name: 'Nobz', lead: 'Warboss', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Battlewagon' }
        ],
        2000: [
          { name: 'Meganobz', mult: 2, lead: 'Ghazghkull Thraka', transport: 'Battlewagon' },
          { name: 'Meganobz', mult: 2, lead: 'Warboss in Mega Armour', transport: 'Gorkanaut' },
          { name: 'Nobz', mult: 2, lead: 'Warboss', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Trukk' },
          'Stormboyz',
          'Gretchin'
        ]
      }
    },
    'dread-mech': {
      label: 'Dread Mob & Madcap Meks (Nauts, Walkers, Shokk Attack & Mek Escorts)',
      dets: ['Dread Mob', 'Madcap Meks', 'Wreckas'],
      avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
      priority: ['Morkanaut', 'Gorkanaut', 'Killa Kans', 'Deff Dread', 'Big Mek Dakkarig', 'Big Mek with Shokk Attack Gun', 'Big Mek in Mega Armour', 'Mek', 'Tankbustas', 'Lootas', 'Flash Gitz', 'Mek Gunz', 'Gretchin'],
      wargear: {
        'Killa Kans': { loadout: 'Rokkit Launchas' },
        'Deff Dread': { loadout: 'Dread Klaws & Rokkits' },
        'Lootas': { spec: { 'Rokkit Launcha': 1 } },
        'Burna Boyz': { spec: { 'Rokkit Launcha': 1 } }
      },
      tiers: {
        500: [
          'Deff Dread',
          'Killa Kans',
          { name: 'Lootas', lead: 'Big Mek' },
          'Mek Gunz',
          'Gretchin'
        ],
        1000: [
          'Morkanaut',
          'Deff Dread',
          'Killa Kans',
          { name: 'Lootas', mult: 2, lead: 'Big Mek with Shokk Attack Gun' },
          { name: 'Boyz Mob', lead: 'Mek', spec: { 'Rokkit Launcha': 1, 'Boss Nob Power Klaw': 1 } },
          { name: 'Gretchin', lead: 'Runtherd' }
        ],
        2000: [
          'Gorkanaut',
          'Morkanaut',
          { name: 'Killa Kans', mult: 2 },
          'Deff Dread',
          { name: 'Big Mek Dakkarig', solo: true },
          { name: 'Meganobz', lead: 'Big Mek in Mega Armour' },
          { name: 'Tankbustas', lead: 'Big Mek with Shokk Attack Gun', transport: 'Trukk' },
          { name: 'Burna Boyz', mult: 2, lead: 'Mek' },
          'Gretchin',
          'Gretchin'
        ]
      }
    },
    'squig-stampede': {
      label: 'Da Big Hunt & Kult of Speed (Mozrog, Squighogs, Rigs & Speed Freeks)',
      dets: ['Da Big Hunt', 'Kult of Speed', 'Green Tide'],
      avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
      priority: ['Mozrog Skragbad', 'Beastboss on Squigosaur', 'Squighog Boyz', 'Kill Rig', 'Hunta Rig', 'Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Deffkilla Wartrike', 'Warbikers', 'Deffkoptas', 'Rukkatrukk Squigbuggies', 'Gretchin'],
      wargear: {
        'Beast Snagga Boyz': { spec: { 'Thump Gun': 1 } }
      },
      tiers: {
        500: [
          { name: 'Squighog Boyz', lead: 'Beastboss on Squigosaur' },
          { name: 'Beast Snagga Boyz', lead: 'Beastboss' },
          'Gretchin'
        ],
        1000: [
          { name: 'Squighog Boyz', lead: 'Mozrog Skragbad' },
          { name: 'Beast Snagga Boyz', lead: 'Beastboss', transport: 'Kill Rig' },
          { name: 'Warbikers', lead: 'Deffkilla Wartrike' },
          'Deffkoptas',
          'Wartrakks',
          'Gretchin'
        ],
        2000: [
          { name: 'Squighog Boyz', mult: 2, lead: 'Mozrog Skragbad' },
          { name: 'Squighog Boyz', mult: 2, lead: 'Beastboss on Squigosaur' },
          { name: 'Beast Snagga Boyz', lead: 'Beastboss', transport: 'Kill Rig' },
          { name: 'Beast Snagga Boyz', mult: 2, lead: 'Painboss', transport: 'Hunta Rig' },
          { name: 'Warbikers', mult: 2, lead: 'Deffkilla Wartrike' },
          'Deffkoptas',
          'Rukkatrukk Squigbuggies',
          'Gretchin'
        ]
      }
    },
    'runt-swarm': {
      label: 'Runt Swarm (Super Runts, Killa Kans & Grot Artillery Flood)',
      dets: ['Runt Swarm', 'Dread Mob', 'Madcap Meks'],
      avoid: ['Stompa', 'Dakkajet', 'Burna-bommer', 'Blitza-bommer', "Big'ed Bossbunka"],
      priority: ['Zodgrod Wortsnagga', 'Gretchin', 'Runtherd', 'Killa Kans', 'Mek Gunz', 'Big Mek with Shokk Attack Gun', 'Mek', 'Deff Dread', 'Morkanaut', 'Megatrakk Scrapjet'],
      wargear: {
        'Killa Kans': { loadout: 'Rokkit Launchas' },
        'Deff Dread': { loadout: 'Dread Klaws & Skorchas' }
      },
      tiers: {
        500: [
          { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
          { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
          'Killa Kans',
          { name: 'Mek Gunz', lead: 'Mek' }
        ],
        1000: [
          { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
          { name: 'Gretchin', lead: 'Runtherd' },
          { name: 'Killa Kans', mult: 2 },
          'Killa Kans',
          'Deff Dread',
          { name: 'Mek Gunz', mult: 2, lead: 'Big Mek with Shokk Attack Gun' }
        ],
        2000: [
          { name: 'Gretchin', mult: 2, lead: 'Zodgrod Wortsnagga' },
          { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
          { name: 'Gretchin', mult: 2, lead: 'Runtherd' },
          { name: 'Killa Kans', mult: 2 },
          { name: 'Killa Kans', mult: 2, loadout: 'Grotzookas' },
          'Morkanaut',
          { name: 'Deff Dread', loadout: 'Dread Klaws & Rokkits' },
          'Deff Dread',
          { name: 'Mek Gunz', mult: 3, lead: 'Big Mek with Shokk Attack Gun' },
          { name: 'Burna Boyz', lead: 'Mek', spec: { 'Rokkit Launcha': 1 } },
          'Megatrakk Scrapjet'
        ]
      }
    }
  });

  /* ============================================================================
   * 3. DEATH GUARD TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('deathguard', 'plague-tide', {
    'plague-tide': {
      label: 'Plague Tide (Worldblight Sticky Bricks, Rhinos & Typhus Poxwalkers)',
      dets: ['Virulent Vectorium', 'Flyblown Host', 'Paragons of Putrescence'],
      plague: 'Skullsquirm Blight',
      avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
      priority: ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier', 'Plague Surgeon', 'Chaos Rhino', 'Typhus', 'Poxwalkers', 'Mortarion', 'Foetid Bloat-drone', 'Plagueburst Crawler', 'Deathshroud Terminators', 'Death Guard Cultists', 'Nurglings'],
      wargear: {
        'Plague Marines': { spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
        'Deathshroud Terminators': { spec: { 'Extra Plaguespurt gauntlet': 1 } }
      },
      tiers: {
        500: [
          { name: 'Plague Marines', lead: 'Foul Blightspawn', transport: 'Chaos Rhino' },
          { name: 'Poxwalkers', lead: 'Typhus' },
          'Foetid Bloat-drone'
        ],
        1000: [
          { name: 'Plague Marines', mult: 3, lead: 'Foul Blightspawn', transport: 'Chaos Rhino' },
          { name: 'Plague Marines', lead: 'Plague Surgeon' },
          { name: 'Poxwalkers', mult: 2, lead: 'Typhus' },
          'Plagueburst Crawler',
          'Foetid Bloat-drone'
        ],
        2000: [
          { name: 'Mortarion', solo: true },
          { name: 'Plague Marines', mult: 3, lead: 'Foul Blightspawn', transport: 'Chaos Rhino' },
          { name: 'Plague Marines', mult: 3, lead: 'Biologus Putrifier', transport: 'Chaos Rhino', spec: { 'Blight launcher': 2, 'Plague spewer': 2, Meltagun: 2, 'Heavy plague weapon / Power fist': 4 } },
          { name: 'Plague Marines', lead: 'Plague Surgeon' },
          { name: 'Poxwalkers', mult: 2, lead: 'Typhus' },
          'Deathshroud Terminators',
          'Plagueburst Crawler',
          'Foetid Bloat-drone',
          { name: 'Foetid Bloat-drone', loadout: 'Plaguespitters (x2)' },
          'Death Guard Cultists'
        ]
      }
    },
    'mortarions-hammer': {
      label: "Mortarion's Hammer (Daemon Engines, Lord of Virulence Blast & Artillery)",
      dets: ["Mortarion's Hammer", 'Contagion Engines'],
      plague: 'Rattlejoint Ague',
      avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
      priority: ['Plagueburst Crawler', 'Lord of Virulence', 'Blightlord Terminators', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Foetid Bloat-drone', 'Myphitic Blight-haulers', 'Defiler', 'Chaos Predator Destructor', 'Chaos Predator Annihilator', 'Mortarion', 'Plague Marines', 'Tallyman', 'Death Guard Cultists'],
      wargear: {
        'Chaos Predator Destructor': { spec: { 'Lascannons (x2)': 1 } },
        'Blightlord Terminators': { spec: { 'Reaper autocannon': 1, 'Flail of corruption': 1 } }
      },
      tiers: {
        500: [
          { name: 'Plague Marines', spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
          'Myphitic Blight-haulers',
          'Foetid Bloat-drone with Heavy Blight Launcher',
          'Chaos Predator Destructor'
        ],
        1000: [
          { name: 'Blightlord Terminators', lead: 'Lord of Virulence' },
          'Plagueburst Crawler',
          'Chaos Predator Destructor',
          'Foetid Bloat-drone',
          'Foetid Bloat-drone with Heavy Blight Launcher',
          'Myphitic Blight-haulers',
          { name: 'Plague Marines', spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
          'Death Guard Cultists'
        ],
        2000: [
          { name: 'Mortarion', solo: true },
          { name: 'Blightlord Terminators', mult: 2, lead: 'Lord of Virulence', spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 } },
          'Plagueburst Crawler',
          'Plagueburst Crawler',
          'Defiler',
          'Foetid Bloat-drone with Heavy Blight Launcher',
          'Foetid Bloat-drone',
          { name: 'Myphitic Blight-haulers', mult: 2 },
          { name: 'Plague Marines', lead: 'Tallyman', spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
          'Death Guard Cultists',
          'Nurglings'
        ]
      }
    },
    'death-lords-chosen': {
      label: "Death Lord's Chosen (Deathshroud, Blightlords & Land Raider Assault Ramp)",
      dets: ["Death Lord's Chosen", 'Paragons of Putrescence', 'Champions of Contagion'],
      plague: 'Skullsquirm Blight',
      avoid: ['Miasmic Malignifier', 'Rotigus', 'Great Unclean One', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones'],
      priority: ['Deathshroud Terminators', 'Lord of Contagion', 'Typhus', 'Blightlord Terminators', 'Lord of Virulence', 'Chaos Land Raider', 'Mortarion', 'Daemon Prince of Nurgle', 'Plagueburst Crawler', 'Plague Marines', 'Foul Blightspawn', 'Tallyman', 'Death Guard Cultists'],
      wargear: {
        'Deathshroud Terminators': { spec: { 'Extra Plaguespurt gauntlet': 1 } },
        'Blightlord Terminators': { spec: { 'Reaper autocannon': 1, 'Flail of corruption': 1 } }
      },
      tiers: {
        500: [
          { name: 'Deathshroud Terminators', lead: 'Typhus' },
          { name: 'Plague Marines', lead: 'Foul Blightspawn', spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
          'Foetid Bloat-drone'
        ],
        1000: [
          { name: 'Deathshroud Terminators', lead: 'Lord of Contagion' },
          { name: 'Blightlord Terminators', mult: 2, lead: 'Typhus', transport: 'Chaos Land Raider', spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 } },
          { name: 'Plague Marines', lead: 'Tallyman', spec: { 'Blight launcher': 1, 'Plague spewer': 1, 'Plasma gun': 1, 'Heavy plague weapon / Power fist': 2 } },
          'Death Guard Cultists',
          'Nurglings'
        ],
        2000: [
          { name: 'Mortarion', solo: true },
          { name: 'Deathshroud Terminators', mult: 2, lead: 'Lord of Contagion', transport: 'Chaos Land Raider', spec: { 'Extra Plaguespurt gauntlet': 1 } },
          { name: 'Deathshroud Terminators', lead: 'Typhus' },
          { name: 'Blightlord Terminators', mult: 2, lead: 'Lord of Virulence', spec: { 'Reaper autocannon': 1, 'Blight launcher': 1, 'Flail of corruption': 1 } },
          { name: 'Daemon Prince of Nurgle', solo: true },
          'Plagueburst Crawler',
          'Poxwalkers',
          'Death Guard Cultists'
        ]
      }
    },
    'tallyband-summoners': {
      label: 'Tallyband Summoners (Rotigus, Great Unclean One & Plague Legions Surge)',
      dets: ['Tallyband Summoners', 'Paragons of Putrescence'],
      plague: 'Scabrous Soulrot',
      avoid: ['Miasmic Malignifier', 'Chaos Rhino', 'Chaos Land Raider'],
      priority: ['Rotigus', 'Great Unclean One', 'Mortarion', 'Daemon Prince of Nurgle with Wings', 'Daemon Prince of Nurgle', 'Plaguebearers', 'Plague Drones', 'Beasts of Nurgle', 'Nurglings', 'Foetid Bloat-drone', 'Plagueburst Crawler', 'Chaos Spawn'],
      tiers: {
        500: [
          { name: 'Daemon Prince of Nurgle with Wings', solo: true },
          'Plaguebearers',
          'Plague Drones',
          'Beasts of Nurgle',
          'Nurglings'
        ],
        1000: [
          { name: 'Rotigus', solo: true },
          { name: 'Daemon Prince of Nurgle', solo: true },
          'Plaguebearers',
          'Plague Drones',
          'Beasts of Nurgle',
          'Foetid Bloat-drone',
          'Chaos Spawn',
          'Nurglings'
        ],
        2000: [
          { name: 'Rotigus', solo: true },
          { name: 'Great Unclean One', solo: true },
          { name: 'Mortarion', solo: true },
          { name: 'Daemon Prince of Nurgle with Wings', solo: true },
          'Plaguebearers',
          'Plaguebearers',
          { name: 'Plague Drones', mult: 2 },
          { name: 'Beasts of Nurgle', mult: 2 },
          'Plagueburst Crawler',
          'Foetid Bloat-drone',
          'Nurglings'
        ]
      }
    }
  });

  /* ============================================================================
   * 4. DRUKHARI TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('drukhari', 'skysplinter-assault', {
    'skysplinter-assault': {
      label: 'Skysplinter Assault (Mechanized Venom & Raider Blitz)',
      dets: ['Skysplinter Assault', 'Kabalite Agonysts', 'Exhibition of Slaughter'],
      avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
      priority: ['Incubi', 'Drazhar', 'Archon', 'Lady Malys', 'Wyches', 'Lelith Hesperax', 'Kabalite Warriors', 'Venom', 'Raider', 'Scourges with Heavy Weapons', 'Ravager', 'Cronos', 'Mandrakes', 'Wracks'],
      wargear: {
        'Venom': { loadout: 'Twin Splinter Cannons' },
        'Archon': { loadout: 'Blast Pistol & Agoniser' },
        'Kabalite Warriors': { spec: { 'Dark lance': 1, Blaster: 1, 'Splinter cannon': 1, Shredder: 1, 'Blast pistol': 1 } },
        'Wyches': { spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 } },
        'Cronos': { spec: { 'Spirit vortex': 1 } }
      },
      tiers: {
        500: [
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Kabalite Warriors', transport: 'Raider' },
          { name: 'Wracks', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } }
        ],
        1000: [
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider' },
          { name: 'Kabalite Warriors', transport: 'Raider' },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Cronos'
        ],
        2000: [
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Incubi', lead: 'Archon', transport: 'Venom' },
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider' },
          { name: 'Kabalite Warriors', lead: 'Lady Malys', transport: 'Raider' },
          { name: 'Kabalite Warriors', transport: 'Raider' },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          { name: 'Scourges with Heavy Weapons', spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Ravager',
          'Mandrakes',
          'Cronos',
          { name: 'Wracks', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } },
          { name: 'Hellions', spec: { Stunclaw: 1 } }
        ]
      }
    },
    'kabalite-cartel': {
      label: 'Kabalite Cartel (Poisoned Gunboats, Kharseth, Scourges & Ravagers)',
      dets: ['Kabalite Cartel', 'Kabalite Agonysts'],
      avoid: ['Razorwing Jetfighter'],
      priority: ['Kabalite Warriors', 'Hand of the Archon', 'Lady Malys', 'Archon', 'Kharseth', 'Raider', 'Venom', 'Scourges with Heavy Weapons', 'Ravager', 'Voidraven Bomber', 'Cronos', 'Mandrakes', 'Incubi', 'Drazhar'],
      wargear: {
        'Venom': { loadout: 'Twin Splinter Cannons' },
        'Kabalite Warriors': { spec: { 'Dark lance': 1, Blaster: 1, 'Splinter cannon': 1, Shredder: 1, 'Blast pistol': 1 } },
        'Hand of the Archon': { spec: { 'Dark lance': 1, Blaster: 1 } },
        'Cronos': { spec: { 'Spirit vortex': 1 } }
      },
      tiers: {
        500: [
          { name: 'Kabalite Warriors', transport: 'Raider' },
          { name: 'Kharseth', solo: true },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          'Mandrakes'
        ],
        1000: [
          { name: 'Kabalite Warriors', lead: 'Lady Malys', transport: 'Raider' },
          { name: 'Hand of the Archon', lead: 'Archon', transport: 'Raider' },
          { name: 'Kharseth', solo: true },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Mandrakes'
        ],
        2000: [
          { name: 'Kabalite Warriors', lead: 'Lady Malys', transport: 'Raider' },
          { name: 'Hand of the Archon', lead: 'Archon', transport: 'Raider' },
          { name: 'Hand of the Archon', transport: 'Raider' },
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Kharseth', solo: true },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          { name: 'Scourges with Heavy Weapons', spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Ravager',
          'Voidraven Bomber',
          'Cronos',
          'Mandrakes'
        ]
      }
    },
    'spectacle-of-spite': {
      label: 'Spectacle of Spite (Lelith, Wych Raiders, Hellions & Reaver Rush)',
      dets: ['Spectacle of Spite', 'Exhibition of Slaughter'],
      avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
      priority: ['Lelith Hesperax', 'Wyches', 'Succubus', 'Hellions', 'Reavers', 'Raider', 'Venom', 'Drazhar', 'Incubi', 'Scourges with Heavy Weapons', 'Ravager', 'Cronos', 'Mandrakes'],
      wargear: {
        'Venom': { loadout: 'Twin Splinter Cannons' },
        'Wyches': { spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 } },
        'Reavers': { spec: { 'Heat lance': 1 } },
        'Hellions': { spec: { Stunclaw: 1 } },
        'Cronos': { spec: { 'Spirit vortex': 1 } }
      },
      tiers: {
        500: [
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider' },
          'Hellions',
          'Reavers',
          'Mandrakes'
        ],
        1000: [
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider' },
          { name: 'Wyches', lead: 'Succubus', transport: 'Raider' },
          { name: 'Hellions', mult: 2, spec: { Stunclaw: 1 } },
          { name: 'Reavers', mult: 2 },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          'Cronos'
        ],
        2000: [
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider' },
          { name: 'Wyches', lead: 'Succubus', transport: 'Raider' },
          { name: 'Wyches', lead: 'Succubus', transport: 'Raider' },
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Hellions', mult: 2, spec: { Stunclaw: 1 } },
          { name: 'Hellions', mult: 2, spec: { Stunclaw: 1 } },
          { name: 'Reavers', mult: 2 },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          { name: 'Scourges with Heavy Weapons', spec: { 'Haywire blaster': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Cronos',
          { name: 'Wracks', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } },
          { name: 'Wracks', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } }
        ]
      }
    },
    'realspace-coven': {
      label: 'Covenite Coterie & Realspace Raiders (Talos, Cronos & 4+ FNP Wracks)',
      dets: ['Covenite Coterie', 'Tools of Torment', 'Realspace Raiders'],
      avoid: ['Razorwing Jetfighter', 'Voidraven Bomber'],
      priority: ['Talos', 'Cronos', 'Wracks', 'Haemonculus', 'Drazhar', 'Incubi', 'Lelith Hesperax', 'Wyches', 'Venom', 'Raider', 'Ravager', 'Scourges with Heavy Weapons', 'Mandrakes'],
      wargear: {
        'Venom': { loadout: 'Twin Splinter Cannons' },
        'Talos': { loadout: 'Twin haywire blaster', spec: { 'Talos gauntlet': 1 } },
        'Cronos': { spec: { 'Spirit vortex': 1 } }
      },
      tiers: {
        500: [
          { name: 'Wracks', mult: 2, lead: 'Haemonculus', spec: { Hexrifle: 2, 'Liquifier gun': 2, Ossefactor: 2 } },
          { name: 'Talos', mult: 2 },
          'Cronos',
          'Ravager'
        ],
        1000: [
          { name: 'Wracks', mult: 2, lead: 'Haemonculus', spec: { Hexrifle: 2, 'Liquifier gun': 2, Ossefactor: 2 } },
          { name: 'Wracks', lead: 'Haemonculus', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } },
          { name: 'Talos', mult: 2 },
          { name: 'Talos', mult: 2, loadout: 'Twin heat lance' },
          'Cronos',
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          'Ravager'
        ],
        2000: [
          { name: 'Wracks', mult: 2, lead: 'Haemonculus', transport: 'Raider', spec: { Hexrifle: 2, 'Liquifier gun': 2, Ossefactor: 2 } },
          { name: 'Wracks', mult: 2, lead: 'Haemonculus', spec: { Hexrifle: 2, 'Liquifier gun': 2, Ossefactor: 2 } },
          { name: 'Wracks', spec: { Hexrifle: 1, 'Liquifier gun': 1, Ossefactor: 1 } },
          { name: 'Talos', mult: 2 },
          { name: 'Talos', mult: 2, loadout: 'Twin heat lance' },
          { name: 'Talos', mult: 2 },
          { name: 'Cronos', mult: 2 },
          { name: 'Incubi', lead: 'Drazhar', transport: 'Venom' },
          { name: 'Wyches', lead: 'Lelith Hesperax', transport: 'Raider', spec: { 'Gladiatorial weapons': 3, 'Blast pistol': 1 } },
          { name: 'Scourges with Heavy Weapons', spec: { 'Dark lance': 4, 'Blast pistol': 1 } },
          'Ravager',
          'Ravager',
          'Mandrakes'
        ]
      }
    }
  });

  /* ============================================================================
   * 5. ASTRA MILITARUM (IMPERIAL GUARD) TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('ig', 'combined-arms', {
    'combined-arms': {
      label: 'Combined Arms (Born Soldiers, Orders, Dorns & Mechanised Kasrkin)',
      dets: ['Combined Arms', 'Grizzled Company', 'Mechanised Assault'],
      avoid: ['Aegis Defence Line', 'Valkyrie', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
      priority: ['Rogal Dorn Commander', 'Rogal Dorn Battle Tank', 'Leman Russ Exterminator', 'Lord Solar Leontus', 'Ursula Creed', 'Cadian Castellan', 'Kasrkin', 'Taurox', 'Chimera', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Scout Sentinel', 'Regimental Enginseer', 'Bullgryn Squad', 'Manticore', 'Basilisk', 'Tempestus Scions'],
      wargear: {
        'Cadian Castellan': { loadout: 'Plasma Pistol & Power Fist' },
        'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        'Rogal Dorn Battle Tank': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        'Scout Sentinel': { loadout: 'Lascannon' },
        'Chimera': { loadout: 'Heavy Bolter (Turret)' },
        'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Sergeant Autogun': 1 } },
        'Death Korps of Krieg': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Death Korps Medi-pack': 1 } },
        'Kasrkin': { spec: { 'Plasma Gun': 2, Meltagun: 2 } },
        'Tempestus Scions': { spec: { 'Plasma Gun': 1, Meltagun: 1 } }
      },
      tiers: {
        500: [
          { name: 'Cadian Shock Troops', lead: 'Cadian Castellan' },
          'Kasrkin',
          'Leman Russ Exterminator',
          'Scout Sentinel',
          'Tempestus Scions'
        ],
        1000: [
          { name: 'Cadian Shock Troops', lead: 'Ursula Creed' },
          { name: 'Kasrkin', transport: 'Taurox' },
          'Death Korps of Krieg',
          { name: 'Rogal Dorn Commander', solo: true },
          'Leman Russ Exterminator',
          'Scout Sentinel',
          { name: 'Regimental Enginseer', solo: true },
          'Tempestus Scions'
        ],
        2000: [
          { name: 'Cadian Shock Troops', lead: 'Lord Solar Leontus' },
          { name: 'Cadian Shock Troops', lead: 'Ursula Creed' },
          { name: 'Death Korps of Krieg', mult: 2 },
          { name: 'Kasrkin', transport: 'Taurox' },
          { name: 'Kasrkin', transport: 'Chimera' },
          'Bullgryn Squad',
          { name: 'Rogal Dorn Commander', solo: true },
          'Rogal Dorn Battle Tank',
          'Leman Russ Exterminator',
          'Manticore',
          'Scout Sentinel',
          'Scout Sentinel',
          { name: 'Regimental Enginseer', solo: true }
        ]
      }
    },
    'armoured-spearhead': {
      label: 'Armoured Spearhead (Hammer of the Emperor, Rogal Dorns & Leman Russes)',
      dets: ['Hammer of the Emperor', 'Steel Hammer', 'Combined Arms'],
      avoid: ['Aegis Defence Line', 'Valkyrie'],
      priority: ['Rogal Dorn Commander', 'Rogal Dorn Battle Tank', 'Tank Commander', 'Leman Russ Exterminator', 'Leman Russ Demolisher', 'Leman Russ Battle Tank', 'Leman Russ Vanquisher', 'Hellhound', 'Regimental Enginseer', 'Scout Sentinel', 'Kasrkin', 'Taurox', 'Cadian Shock Troops'],
      wargear: {
        'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        'Rogal Dorn Battle Tank': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        'Tank Commander': { loadout: 'Demolisher Battle Cannon' },
        'Leman Russ Battle Tank': { spec: { 'Multi-meltas (x2 Sponsons)': 1 } },
        'Scout Sentinel': { loadout: 'Lascannon' },
        'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Sergeant Autogun': 1 } },
        'Kasrkin': { spec: { 'Plasma Gun': 2, Meltagun: 2 } }
      },
      tiers: {
        500: [
          { name: 'Tank Commander', solo: true },
          'Leman Russ Battle Tank',
          'Cadian Shock Troops',
          'Scout Sentinel'
        ],
        1000: [
          { name: 'Rogal Dorn Commander', solo: true },
          'Rogal Dorn Battle Tank',
          'Leman Russ Exterminator',
          'Hellhound',
          'Scout Sentinel',
          'Cadian Shock Troops',
          { name: 'Regimental Enginseer', solo: true }
        ],
        2000: [
          { name: 'Rogal Dorn Commander', solo: true },
          'Rogal Dorn Battle Tank',
          'Rogal Dorn Battle Tank',
          { name: 'Tank Commander', solo: true },
          'Leman Russ Exterminator',
          'Leman Russ Demolisher',
          'Leman Russ Battle Tank',
          'Hellhound',
          { name: 'Kasrkin', transport: 'Taurox' },
          'Scout Sentinel',
          'Cadian Shock Troops',
          { name: 'Regimental Enginseer', solo: true }
        ]
      }
    },
    'bridgehead-drop': {
      label: 'Bridgehead Strike (Tempestus Scions, Aquilons, Kasrkin & Taurox Blitz)',
      dets: ['Bridgehead Strike', 'Mechanised Assault', 'Grizzled Company'],
      avoid: ['Aegis Defence Line', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
      priority: ['Tempestus Scions', 'Militarum Tempestus Command Squad', 'Tempestus Aquilons', 'Kasrkin', 'Taurox', 'Taurox Prime', "Gaunt's Ghosts", 'Ursula Creed', 'Rogal Dorn Commander', 'Leman Russ Exterminator', 'Scout Sentinel', 'Ratlings', 'Cadian Shock Troops'],
      wargear: {
        'Rogal Dorn Commander': { loadout: 'Oppressor Cannon & Coaxial Autocannon', spec: { 'Multi-meltas (x2)': 1 } },
        'Scout Sentinel': { loadout: 'Lascannon' },
        'Kasrkin': { spec: { 'Plasma Gun': 2, Meltagun: 2 } },
        'Tempestus Scions': { spec: { 'Plasma Gun': 2, Meltagun: 2 } },
        'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Sergeant Autogun': 1 } }
      },
      tiers: {
        500: [
          { name: 'Tempestus Scions', mult: 2, lead: 'Militarum Tempestus Command Squad', spec: { 'Plasma Gun': 2, Meltagun: 2 } },
          { name: 'Kasrkin', transport: 'Taurox' },
          'Cadian Shock Troops',
          'Scout Sentinel'
        ],
        1000: [
          { name: 'Tempestus Scions', mult: 2, lead: 'Militarum Tempestus Command Squad', spec: { 'Plasma Gun': 2, Meltagun: 2 } },
          'Tempestus Aquilons',
          { name: 'Kasrkin', transport: 'Taurox' },
          'Kasrkin',
          { name: "Gaunt's Ghosts", solo: true },
          'Leman Russ Exterminator',
          { name: 'Cadian Shock Troops', lead: 'Commissar' },
          'Scout Sentinel'
        ],
        2000: [
          { name: 'Tempestus Scions', mult: 2, lead: 'Militarum Tempestus Command Squad', spec: { 'Plasma Gun': 2, Meltagun: 2 } },
          { name: 'Tempestus Scions', mult: 2, lead: 'Militarum Tempestus Command Squad', spec: { 'Plasma Gun': 2, Meltagun: 2 } },
          'Tempestus Aquilons',
          'Tempestus Aquilons',
          { name: 'Kasrkin', transport: 'Taurox' },
          { name: 'Kasrkin', transport: 'Taurox' },
          { name: 'Kasrkin', transport: 'Taurox' },
          { name: "Gaunt's Ghosts", solo: true },
          { name: 'Cadian Shock Troops', lead: 'Ursula Creed' },
          { name: 'Rogal Dorn Commander', solo: true },
          'Leman Russ Exterminator',
          'Scout Sentinel',
          'Scout Sentinel',
          'Ratlings'
        ]
      }
    },
    'siege-recon': {
      label: 'Siege & Recon Element (Krieg Medi-Pack Wall, Artillery & Death Riders)',
      dets: ['Siege Regiment', 'Recon Element', 'Grizzled Company'],
      avoid: ['Aegis Defence Line', 'Valkyrie', 'Baneblade', 'Shadowsword', 'Stormlord', 'Hellhammer'],
      priority: ['Death Korps of Krieg', 'Krieg Command Squad', 'Lord Marshal Dreir', 'Death Riders', 'Basilisk', 'Manticore', 'Artillery Team', 'Field Ordnance Battery', 'Krieg Heavy Weapons Squad', 'Scout Sentinel', 'Ratlings', 'Leman Russ Exterminator', 'Lord Solar Leontus', 'Ursula Creed', 'Bullgryn Squad', 'Regimental Enginseer'],
      wargear: {
        'Scout Sentinel': { loadout: 'Lascannon' },
        'Death Korps of Krieg': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Death Korps Medi-pack': 1 } },
        'Cadian Shock Troops': { spec: { 'Plasma Gun': 1, Meltagun: 1, 'Sergeant Autogun': 1 } }
      },
      tiers: {
        500: [
          { name: 'Death Korps of Krieg', mult: 2, lead: 'Krieg Command Squad' },
          'Basilisk',
          { name: 'Death Riders', lead: 'Lord Marshal Dreir' },
          'Scout Sentinel'
        ],
        1000: [
          { name: 'Death Korps of Krieg', mult: 2, lead: 'Krieg Command Squad' },
          'Death Korps of Krieg',
          { name: 'Death Riders', mult: 2, lead: 'Lord Marshal Dreir' },
          'Basilisk',
          'Basilisk',
          'Artillery Team',
          'Scout Sentinel',
          'Scout Sentinel',
          'Ratlings',
          { name: 'Regimental Enginseer', solo: true }
        ],
        2000: [
          { name: 'Cadian Shock Troops', lead: 'Lord Solar Leontus' },
          { name: 'Cadian Shock Troops', lead: 'Ursula Creed' },
          { name: 'Death Korps of Krieg', mult: 2, lead: 'Krieg Command Squad' },
          { name: 'Death Korps of Krieg', mult: 2 },
          { name: 'Death Riders', mult: 2, lead: 'Lord Marshal Dreir' },
          'Bullgryn Squad',
          'Basilisk',
          'Basilisk',
          'Manticore',
          'Artillery Team',
          'Field Ordnance Battery',
          'Leman Russ Exterminator',
          'Scout Sentinel',
          'Scout Sentinel',
          'Ratlings',
          'Krieg Heavy Weapons Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 6. T'AU EMPIRE TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('tau', 'montka-blitz', {
    'montka-blitz': {
      label: "Mont'ka Blitz (Devilfish Breachers, Stealth Spotters & Fast Gunships)",
      dets: ["Mont'ka", 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
      avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour"],
      priority: ['Breacher Team', 'Cadre Fireblade', 'Devilfish', 'Stealth Battlesuits', 'Pathfinder Team', 'Riptide Battlesuit', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Broadside Battlesuits', 'Crisis Sunforge Battlesuits', 'Commander in Coldstar Battlesuit', 'Commander Shadowsun', 'Piranhas', 'Kroot Carnivores'],
      wargear: {
        'Piranhas': { loadout: 'Piranha Fusion Blaster' },
        'Commander in Coldstar Battlesuit': { loadout: 'Fusion Blasters (x4)' }
      },
      tiers: {
        500: [
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          'Stealth Battlesuits',
          'Broadside Battlesuits',
          'Kroot Carnivores',
          'Kroot Hounds'
        ],
        1000: [
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          'Stealth Battlesuits',
          'Pathfinder Team',
          'Riptide Battlesuit',
          'Broadside Battlesuits',
          'Kroot Carnivores',
          'Kroot Hounds'
        ],
        2000: [
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          { name: 'Crisis Sunforge Battlesuits', lead: 'Commander in Coldstar Battlesuit' },
          { name: 'Commander Shadowsun', solo: true },
          'Riptide Battlesuit',
          'Riptide Battlesuit',
          'Hammerhead Gunship',
          'Sky Ray Gunship',
          'Stealth Battlesuits',
          'Stealth Battlesuits',
          'Pathfinder Team',
          'Kroot Carnivores'
        ]
      }
    },
    'kauyon-gunline': {
      label: 'Kauyon Patient Hunter (Shadowsun Castle, Stormsurge & Stealth Spotters)',
      dets: ['Kauyon', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
      avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour"],
      priority: ['Commander Shadowsun', 'Riptide Battlesuit', 'Ghostkeel Battlesuit', 'Stormsurge', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Broadside Battlesuits', 'Stealth Battlesuits', 'Pathfinder Team', 'Crisis Fireknife Battlesuits', 'Commander in Enforcer Battlesuit', 'Breacher Team', 'Cadre Fireblade', 'Devilfish', 'Strike Team', 'Ethereal'],
      wargear: {
        'Commander in Enforcer Battlesuit': { loadout: 'Missile Pods (x4)' }
      },
      tiers: {
        500: [
          'Ghostkeel Battlesuit',
          'Broadside Battlesuits',
          'Stealth Battlesuits',
          { name: 'Strike Team', lead: 'Ethereal' },
          'Kroot Hounds'
        ],
        1000: [
          { name: 'Commander Shadowsun', solo: true },
          'Riptide Battlesuit',
          'Ghostkeel Battlesuit',
          'Hammerhead Gunship',
          'Broadside Battlesuits',
          'Stealth Battlesuits',
          'Pathfinder Team',
          { name: 'Strike Team', lead: 'Ethereal' }
        ],
        2000: [
          { name: 'Commander Shadowsun', solo: true },
          'Stormsurge',
          'Riptide Battlesuit',
          'Ghostkeel Battlesuit',
          'Hammerhead Gunship',
          'Sky Ray Gunship',
          'Broadside Battlesuits',
          'Broadside Battlesuits',
          { name: 'Crisis Fireknife Battlesuits', lead: 'Commander in Enforcer Battlesuit' },
          { name: 'Breacher Team', lead: 'Cadre Fireblade', transport: 'Devilfish' },
          'Stealth Battlesuits',
          'Stealth Battlesuits',
          { name: 'Strike Team', lead: 'Ethereal' }
        ]
      }
    },
    'retaliation-cadre': {
      label: 'Retaliation Cadre (Farsight, Twin Lance & Close-Range Crisis Drops)',
      dets: ['Retaliation Cadre', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
      avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour", 'Devilfish'],
      priority: ['Crisis Sunforge Battlesuits', 'Commander Farsight', 'Commander in Coldstar Battlesuit', 'Commander in Enforcer Battlesuit', 'Crisis Fireknife Battlesuits', 'Crisis Starscythe Battlesuits', 'The Twin Lance', 'Commander Shadowsun', 'Riptide Battlesuit', 'Ghostkeel Battlesuit', 'Broadside Battlesuits', 'Stealth Battlesuits', 'Firesight Team', 'Kroot Carnivores'],
      wargear: {
        'Commander in Coldstar Battlesuit': { loadout: 'Fusion Blasters (x4)' },
        'Commander in Enforcer Battlesuit': { loadout: 'Missile Pods (x4)' }
      },
      tiers: {
        500: [
          { name: 'Crisis Sunforge Battlesuits', lead: 'Commander Farsight' },
          'Riptide Battlesuit',
          'Stealth Battlesuits'
        ],
        1000: [
          { name: 'Crisis Sunforge Battlesuits', lead: 'Commander Farsight' },
          { name: 'Crisis Starscythe Battlesuits', lead: 'Commander in Coldstar Battlesuit' },
          'Riptide Battlesuit',
          'Ghostkeel Battlesuit',
          'Stealth Battlesuits',
          { name: 'Firesight Team', solo: true },
          'Kroot Carnivores'
        ],
        2000: [
          { name: 'Crisis Sunforge Battlesuits', lead: 'Commander Farsight' },
          { name: 'Crisis Sunforge Battlesuits', lead: 'Commander in Coldstar Battlesuit' },
          { name: 'Crisis Fireknife Battlesuits', lead: 'Commander in Enforcer Battlesuit' },
          { name: 'The Twin Lance', solo: true },
          { name: 'Commander Shadowsun', solo: true },
          'Riptide Battlesuit',
          'Riptide Battlesuit',
          'Ghostkeel Battlesuit',
          'Broadside Battlesuits',
          'Broadside Battlesuits',
          'Stealth Battlesuits',
          'Stealth Battlesuits',
          'Kroot Carnivores',
          'Kroot Hounds'
        ]
      }
    },
    'kroot-hunting-pack': {
      label: 'Kroot Hunting Pack & Auxiliary Cadre (Rampagers, Shapers & Pincer Guns)',
      dets: ['Kroot Hunting Pack', 'Auxiliary Cadre'],
      avoid: ['Razorshark Strike Fighter', 'Sun Shark Bomber', "Ta'unar Supremacy Armour", 'Devilfish'],
      priority: ['Krootox Rampagers', 'Kroot Carnivores', 'Kroot Flesh Shaper', 'Kroot War Shaper', 'Kroot Trail Shaper', 'Kroot Lone-Spear', 'Kroot Farstalkers', 'Krootox Riders', 'Kroot Hounds', 'Vespid Stingwings', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Riptide Battlesuit', 'Ghostkeel Battlesuit', 'Crisis Sunforge Battlesuits', 'Stealth Battlesuits', 'Piranhas'],
      wargear: {
        'Piranhas': { loadout: 'Piranha Fusion Blaster' }
      },
      tiers: {
        500: [
          { name: 'Kroot Carnivores', lead: 'Kroot Flesh Shaper' },
          'Krootox Rampagers',
          'Krootox Rampagers',
          { name: 'Kroot Lone-Spear', solo: true },
          'Kroot Farstalkers',
          'Vespid Stingwings'
        ],
        1000: [
          { name: 'Kroot Carnivores', lead: 'Kroot Flesh Shaper' },
          { name: 'Kroot Carnivores', lead: 'Kroot War Shaper' },
          'Krootox Rampagers',
          'Krootox Rampagers',
          'Krootox Rampagers',
          { name: 'Kroot Lone-Spear', solo: true },
          'Kroot Farstalkers',
          'Krootox Riders',
          'Kroot Hounds',
          'Vespid Stingwings',
          'Hammerhead Gunship',
          'Piranhas'
        ],
        2000: [
          { name: 'Kroot Carnivores', lead: 'Kroot Flesh Shaper' },
          { name: 'Kroot Carnivores', lead: 'Kroot War Shaper' },
          { name: 'Kroot Carnivores', lead: 'Kroot Trail Shaper' },
          'Krootox Rampagers',
          'Krootox Rampagers',
          'Krootox Rampagers',
          { name: 'Kroot Lone-Spear', solo: true },
          { name: 'Kroot Lone-Spear', solo: true },
          'Kroot Farstalkers',
          'Kroot Farstalkers',
          'Krootox Riders',
          'Kroot Hounds',
          'Vespid Stingwings',
          'Vespid Stingwings',
          'Crisis Sunforge Battlesuits',
          'Riptide Battlesuit',
          'Ghostkeel Battlesuit',
          'Hammerhead Gunship',
          'Sky Ray Gunship',
          'Stealth Battlesuits'
        ]
      }
    }
  });

  /* ============================================================================
   * 7. GREY KNIGHTS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('greyknights', 'warpbane-purifiers', {
    'warpbane-purifiers': {
      label: 'Warpbane Task Force (Crowe, Purifiers, Dreadknights & Hallowed Ground)',
      dets: ['Warpbane Task Force', 'Brotherhood Strike', 'Fires of Purgation', 'Immaterial Interdiction'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
      priority: ['Purifier Squad', 'Castellan Crowe', 'Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Paladin Squad', 'Grand Master Voldus', 'Interceptor Squad', 'Strike Squad', 'Purgation Squad', 'Razorback'],
      wargear: {
        'Grand Master in Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, Sublimator: 1 } },
        'Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 } },
        'Paladin Squad': { spec: { Psycannon: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Brotherhood Terminator Squad': { spec: { Psycannon: 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Purifier Squad': { spec: { Incinerator: 2 } },
        'Purgation Squad': { spec: { Psycannon: 4 } },
        'Razorback': { loadout: 'Twin Lascannon' }
      },
      tiers: {
        500: [
          { name: 'Purifier Squad', lead: 'Castellan Crowe' },
          'Strike Squad',
          'Purgation Squad'
        ],
        1000: [
          { name: 'Purifier Squad', mult: 2, lead: 'Castellan Crowe' },
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Strike Squad',
          'Interceptor Squad',
          'Interceptor Squad'
        ],
        2000: [
          { name: 'Purifier Squad', mult: 2, lead: 'Castellan Crowe' },
          { name: 'Purifier Squad', transport: 'Razorback', spec: { Psycannon: 2 } },
          'Purifier Squad',
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Nemesis Dreadknight',
          { name: 'Nemesis Dreadknight', loadout: 'Nemesis Greatsword' },
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master Voldus' },
          'Strike Squad',
          'Interceptor Squad'
        ]
      }
    },
    'brotherhood-teleport': {
      label: 'Brotherhood Strike & Immaterial Interdiction (Gate of Infinity Teleport Assault)',
      dets: ['Brotherhood Strike', 'Immaterial Interdiction', 'Augurium Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
      priority: ['Paladin Squad', 'Grand Master', 'Brotherhood Terminator Squad', 'Brother-Captain', 'Brotherhood Librarian', 'Purifier Squad', 'Castellan Crowe', 'Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Interceptor Squad', 'Strike Squad', 'Rhino'],
      wargear: {
        'Grand Master': { loadout: 'Psycannon & Nemesis Force Weapon' },
        'Brother-Captain': { loadout: 'Psycannon & Nemesis Force Weapon' },
        'Grand Master in Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, Sublimator: 1 } },
        'Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 } },
        'Paladin Squad': { spec: { Psycannon: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Brotherhood Terminator Squad': { spec: { Psycannon: 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Purgation Squad': { spec: { Psycannon: 4 } }
      },
      tiers: {
        500: [
          { name: 'Brotherhood Terminator Squad', lead: 'Brotherhood Librarian' },
          'Interceptor Squad',
          'Purgation Squad'
        ],
        1000: [
          { name: 'Paladin Squad', lead: 'Brother-Captain' },
          { name: 'Brotherhood Terminator Squad', lead: 'Brotherhood Librarian' },
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Strike Squad',
          'Interceptor Squad'
        ],
        2000: [
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master' },
          { name: 'Brotherhood Terminator Squad', mult: 2, lead: 'Brother-Captain' },
          { name: 'Brotherhood Terminator Squad', lead: 'Brotherhood Librarian' },
          { name: 'Purifier Squad', lead: 'Castellan Crowe', transport: 'Rhino', spec: { Incinerator: 2 } },
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Nemesis Dreadknight',
          'Strike Squad',
          'Interceptor Squad',
          'Interceptor Squad'
        ]
      }
    },
    'hallowed-conclave': {
      label: 'Hallowed Conclave & Argent Assault (Paladin & Terminator Bricks)',
      dets: ['Hallowed Conclave', 'Argent Assault', 'Banishers'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship', 'Rhino', 'Razorback'],
      priority: ['Paladin Squad', 'Grand Master Voldus', 'Grand Master', 'Brotherhood Terminator Squad', 'Brother-Captain', 'Brotherhood Chaplain', 'Land Raider Redeemer', 'Nemesis Dreadknight', 'Strike Squad', 'Interceptor Squad'],
      wargear: {
        'Grand Master': { loadout: 'Psycannon & Nemesis Force Weapon' },
        'Brother-Captain': { loadout: 'Psycannon & Nemesis Force Weapon' },
        'Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 } },
        'Paladin Squad': { spec: { Psycannon: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Brotherhood Terminator Squad': { spec: { Psycannon: 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Purgation Squad': { spec: { Psycannon: 4 } }
      },
      tiers: {
        500: [
          { name: 'Paladin Squad', lead: 'Brotherhood Chaplain' },
          'Strike Squad',
          'Purgation Squad'
        ],
        1000: [
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master Voldus' },
          { name: 'Brotherhood Terminator Squad', mult: 2, lead: 'Brotherhood Chaplain', spec: { Incinerator: 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
          'Strike Squad',
          'Strike Squad',
          'Interceptor Squad'
        ],
        2000: [
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master Voldus', transport: 'Land Raider Redeemer', spec: { Incinerator: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master' },
          { name: 'Brotherhood Terminator Squad', mult: 2, lead: 'Brother-Captain' },
          { name: 'Brotherhood Terminator Squad', mult: 2, lead: 'Brotherhood Chaplain', spec: { Incinerator: 1, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
          { name: 'Brotherhood Terminator Squad', mult: 2 },
          'Nemesis Dreadknight',
          'Strike Squad'
        ]
      }
    },
    'sanctic-spearhead': {
      label: 'Sanctic Spearhead (Dreadknight Pack, Land Raiders & Techmarine Forge)',
      dets: ['Sanctic Spearhead', 'Fires of Purgation', 'Argent Assault'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Grey Knights Thunderhawk Gunship'],
      priority: ['Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Land Raider Redeemer', 'Land Raider', 'Venerable Dreadnought', 'Brotherhood Techmarine', 'Paladin Squad', 'Grand Master Voldus', 'Purgation Squad', 'Strike Squad'],
      wargear: {
        'Grand Master in Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, Sublimator: 1 } },
        'Nemesis Dreadknight': { loadout: 'Nemesis Daemon Greathammer', spec: { 'Heavy Psycannon': 1, 'Heavy Incinerator': 1 } },
        'Venerable Dreadnought': { loadout: 'Twin Lascannon', spec: { 'Heavy Flamer': 1 } },
        'Paladin Squad': { spec: { Psycannon: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
        'Purgation Squad': { spec: { Psycannon: 4 } }
      },
      tiers: {
        500: [
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          { name: 'Venerable Dreadnought', solo: true },
          { name: 'Purifier Squad', spec: { Incinerator: 2 } }
        ],
        1000: [
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Nemesis Dreadknight',
          { name: 'Paladin Squad', transport: 'Land Raider' },
          { name: 'Purgation Squad', lead: 'Brotherhood Techmarine' }
        ],
        2000: [
          { name: 'Grand Master in Nemesis Dreadknight', solo: true },
          'Nemesis Dreadknight',
          'Nemesis Dreadknight',
          { name: 'Nemesis Dreadknight', loadout: 'Nemesis Greatsword' },
          { name: 'Paladin Squad', mult: 2, lead: 'Grand Master Voldus', transport: 'Land Raider Redeemer', spec: { Incinerator: 2, 'Apothecary Narthecium': 1, "Ancient's Banner (+1 OC)": 1 } },
          { name: 'Venerable Dreadnought', solo: true },
          { name: 'Strike Squad', lead: 'Brotherhood Techmarine' },
          'Purgation Squad',
          'Purgation Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 8. TYRANIDS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('tyranids', 'invasion-fleet', {
    'invasion-fleet': {
      label: 'Invasion Fleet (Synapse Web, Exocrines & Balanced Bio-Swarm)',
      dets: ['Invasion Fleet', 'Synaptic Nexus', 'Warrior Bioform Onslaught'],
      adaptation: 'Hyper-Aggression',
      avoid: ['Harpy', 'Hive Crone', 'Sporocyst', 'Spore Mines'],
      priority: ['Hive Tyrant', 'Neurotyrant', 'Zoanthropes', 'Exocrine', 'Norn Emissary', 'Maleceptor', 'Tyrannofex', 'Genestealers', 'Broodlord', 'Lictor', 'Neurolictor', 'Gargoyles', 'Hormagaunts', 'Termagants', 'Biovores'],
      wargear: {
        'Termagants': { spec: { Strangleweb: 1 } },
        'Tyranid Warriors with Ranged Bio-weapons': { spec: { 'Venom Cannon': 1 } },
        'Ripper Swarms': { spec: { Spinemaws: 1 } }
      },
      tiers: {
        500: [
          { name: 'Tyranid Warriors with Melee Bio-weapons', mult: 2, lead: 'Winged Tyranid Prime' },
          'Exocrine',
          'Termagants',
          'Gargoyles'
        ],
        1000: [
          { name: 'Hive Tyrant', solo: true },
          { name: 'Zoanthropes', lead: 'Neurotyrant' },
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          'Exocrine',
          'Neurolictor',
          'Hormagaunts',
          'Termagants',
          'Biovores'
        ],
        2000: [
          { name: 'Hive Tyrant', solo: true },
          { name: 'Zoanthropes', mult: 2, lead: 'Neurotyrant' },
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          'Norn Emissary',
          'Maleceptor',
          'Tyrannofex',
          'Exocrine',
          'Exocrine',
          'Lictor',
          'Neurolictor',
          'Gargoyles',
          'Hormagaunts',
          'Biovores',
          'Neurogaunts'
        ]
      }
    },
    'subterranean-assault': {
      label: 'Subterranean Assault (Trygon, Mawloc & 6" Tunnel Emergence)',
      dets: ['Subterranean Assault', 'Vanguard Onslaught', 'Ambush Predators'],
      avoid: ['Harpy', 'Hive Crone', 'Sporocyst', 'Spore Mines'],
      priority: ['Trygon', 'Mawloc', 'Hyperadapted Raveners', 'Raveners', 'The Red Terror', 'Hive Tyrant', 'Norn Emissary', 'Tyrannofex', 'Exocrine', 'Haruspex', 'Neurolictor', 'Lictor', 'Biovores'],
      wargear: {
        'Hyperadapted Raveners': { spec: { 'Prime Claws and Talons': 1, 'Venom Bolt': 1 } },
        'Ripper Swarms': { spec: { Spinemaws: 1 } }
      },
      tiers: {
        500: [
          'Mawloc',
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          'Neurolictor',
          'Biovores'
        ],
        1000: [
          'Trygon',
          'Mawloc',
          { name: 'Hyperadapted Raveners', solo: true },
          { name: 'Hive Tyrant', solo: true },
          'Exocrine',
          'Zoanthropes',
          'Neurolictor',
          'Biovores'
        ],
        2000: [
          'Trygon',
          'Trygon',
          'Mawloc',
          { name: 'Raveners', lead: 'Hyperadapted Raveners' },
          { name: 'The Red Terror', solo: true },
          'Haruspex',
          { name: 'Hive Tyrant', solo: true },
          'Norn Emissary',
          'Tyrannofex',
          'Exocrine',
          'Lictor',
          'Neurolictor',
          'Biovores',
          'Neurogaunts'
        ]
      }
    },
    'crusher-stampede': {
      label: 'Crusher Stampede & Norn Queen (Apex Monsters & Carnifex Broods)',
      dets: ['Crusher Stampede', 'Talons of the Norn Queen'],
      avoid: ['Harpy', 'Hive Crone', 'Sporocyst', 'Spore Mines'],
      priority: ['Norn Emissary', 'Norn Assimilator', 'Old One Eye', 'Carnifexes', 'The Swarmlord', 'Tyrannofex', 'Maleceptor', 'Exocrine', 'Screamer-Killer', 'Haruspex', 'Psychophage', 'Biovores'],
      wargear: {
        'Carnifexes': { loadout: 'Crushing Claws & Scything Talons' },
        'Termagants': { spec: { Strangleweb: 1 } },
        'Ripper Swarms': { spec: { Spinemaws: 1 } }
      },
      tiers: {
        500: [
          'Norn Emissary',
          'Exocrine',
          'Termagants',
          'Biovores'
        ],
        1000: [
          'Norn Emissary',
          { name: 'Carnifexes', lead: 'Old One Eye' },
          'Maleceptor',
          'Exocrine',
          'Haruspex',
          'Biovores',
          'Ripper Swarms'
        ],
        2000: [
          'Norn Emissary',
          'Norn Assimilator',
          { name: 'Carnifexes', mult: 2, lead: 'Old One Eye' },
          { name: 'The Swarmlord', solo: true },
          'Tyrannofex',
          'Maleceptor',
          'Exocrine',
          'Screamer-Killer',
          'Haruspex',
          'Psychophage',
          'Biovores',
          { name: 'Ripper Swarms', mult: 2 }
        ]
      }
    },
    'vanguard-onslaught': {
      label: 'Vanguard & Ambush Predators (Deathleaper, Lictors & Genestealer Alpha)',
      dets: ['Vanguard Onslaught', 'Ambush Predators'],
      adaptation: 'Hive Predators',
      avoid: ['Harpy', 'Hive Crone', 'Sporocyst', 'Spore Mines'],
      priority: ['Deathleaper', 'Winged Hive Tyrant', 'Broodlord', 'Genestealers', 'Lictor', 'Neurolictor', "Von Ryan's Leapers", 'Hyperadapted Raveners', 'Raveners', 'Mawloc', 'Gargoyles', 'Biovores'],
      wargear: {
        'Termagants': { spec: { Strangleweb: 1 } },
        'Hyperadapted Raveners': { spec: { 'Prime Claws and Talons': 1, 'Venom Bolt': 1 } },
        'Ripper Swarms': { spec: { Spinemaws: 1 } }
      },
      tiers: {
        500: [
          { name: 'Deathleaper', solo: true },
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          'Lictor',
          "Von Ryan's Leapers",
          'Biovores',
          'Mucolid Spores'
        ],
        1000: [
          { name: 'Deathleaper', solo: true },
          { name: 'Winged Hive Tyrant', solo: true },
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          'Mawloc',
          'Gargoyles',
          'Neurolictor',
          'Lictor',
          { name: "Von Ryan's Leapers", mult: 2 }
        ],
        2000: [
          { name: 'Deathleaper', solo: true },
          { name: 'Winged Hive Tyrant', solo: true },
          { name: 'Genestealers', mult: 2, lead: 'Broodlord' },
          { name: 'Tyranid Warriors with Melee Bio-weapons', mult: 2, lead: 'Winged Tyranid Prime' },
          { name: 'Raveners', lead: 'Hyperadapted Raveners' },
          'Mawloc',
          'Gargoyles',
          { name: 'Genestealers', mult: 2 },
          'Tyrannofex',
          'Exocrine',
          'Neurolictor',
          'Lictor',
          { name: "Von Ryan's Leapers", mult: 2 },
          'Biovores'
        ]
      }
    },
    'endless-swarm': {
      label: 'Endless & Assimilation Swarm (Tervigon, Harvesters & Gaunt Tide)',
      dets: ['Assimilation Swarm', 'Unending Swarm', 'Warrior Bioform Onslaught'],
      adaptation: 'Swarming Instincts',
      avoid: ['Harpy', 'Hive Crone', 'Sporocyst', 'Spore Mines'],
      priority: ['Tervigon', 'Norn Assimilator', 'Termagants', 'Hormagaunts', 'Gargoyles', 'Haruspex', 'Psychophage', 'Pyrovores', 'Venomthropes', 'Neurotyrant', 'Zoanthropes', 'Tyranid Prime with Lash Whip', 'Ripper Swarms', 'Biovores'],
      wargear: {
        'Termagants': { loadout: 'Termagant Spinefists', spec: { Strangleweb: 1 } },
        'Ripper Swarms': { spec: { Spinemaws: 1 } }
      },
      tiers: {
        500: [
          { name: 'Termagants', mult: 2, lead: 'Tyranid Prime with Lash Whip' },
          { name: 'Hormagaunts', mult: 2 },
          'Psychophage',
          'Neurogaunts',
          'Pyrovores'
        ],
        1000: [
          { name: 'Tervigon', solo: true },
          { name: 'Termagants', mult: 2 },
          { name: 'Termagants', mult: 2 },
          { name: 'Hormagaunts', mult: 2 },
          'Haruspex',
          'Psychophage',
          { name: 'Pyrovores', mult: 2 },
          'Venomthropes',
          'Biovores',
          { name: 'Ripper Swarms', mult: 2 }
        ],
        2000: [
          { name: 'Tervigon', solo: true },
          'Norn Assimilator',
          { name: 'Zoanthropes', mult: 2, lead: 'Neurotyrant' },
          { name: 'Tyranid Warriors with Melee Bio-weapons', mult: 2, lead: 'Tyranid Prime with Lash Whip' },
          { name: 'Termagants', mult: 2 },
          { name: 'Termagants', mult: 2 },
          { name: 'Hormagaunts', mult: 2 },
          { name: 'Gargoyles', mult: 2 },
          'Haruspex',
          'Psychophage',
          { name: 'Pyrovores', mult: 3 },
          'Venomthropes',
          'Biovores',
          { name: 'Ripper Swarms', mult: 3 }
        ]
      }
    }
  });


  R.registerFactionRules('chaosdaemons', {
    standaloneUnits: [
      "Be'lakor", 'Skarbrand', 'Bloodthirster', 'Rotigus', 'Great Unclean One',
      'Kairos Fateweaver', 'Lord of Change', 'Shalaxi Helbane', 'Keeper of Secrets',
      'Daemon Prince of Chaos', 'Daemon Prince of Chaos with Wings',
      'Rendmaster on Blood Throne', 'The Changeling', 'The Masque of Slaanesh'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Soul Grinder' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Warp gaze (Anti-Vehicle / Monster beam)') };
      }
      if (u.name === 'Daemon Prince of Chaos' || u.name === 'Daemon Prince of Chaos with Wings') {
        if (dets.indexOf('Legion of Excess') >= 0) return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Slaanesh ([Sustained Hits 1] melee)') };
        if (dets.indexOf('Scintillating Legion') >= 0) return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Tzeentch (+3 Infernal cannon attacks)') };
        return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Khorne (+2 S on Hellforged weapons)') };
      }
      return null;
    }
  });

  /* ============================================================================
   * 9. CHAOS DAEMONS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('chaosdaemons', 'daemonic-incursion', {
    'daemonic-incursion': {
      label: 'Daemonic Incursion & Shadow Legion (Greater Daemons & 6" Warp Rifts)',
      dets: ['Daemonic Incursion', 'Shadow Legion', 'Warptide', 'Lords of the Warp'],
      priority: ["Be'lakor", 'Bloodthirster', 'Great Unclean One', 'Lord of Change', 'Bloodletters', 'Skulltaker', 'Plaguebearers', 'Pink Horrors', 'Bloodcrushers', 'Flamers', 'Flesh Hounds', 'Nurglings'],
      tiers: {
        500: [
          { name: 'Bloodletters', lead: 'Bloodmaster' },
          'Plaguebearers',
          'Flamers',
          'Screamers',
          'Nurglings'
        ],
        1000: [
          { name: "Be'lakor", solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Plaguebearers',
          'Pink Horrors',
          'Flamers',
          'Flesh Hounds',
          'Nurglings'
        ],
        2000: [
          { name: "Be'lakor", solo: true },
          { name: 'Bloodthirster', solo: true },
          { name: 'Great Unclean One', solo: true },
          { name: 'Lord of Change', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Plaguebearers',
          'Pink Horrors',
          { name: 'Bloodcrushers', mult: 2 },
          'Flamers',
          'Flesh Hounds'
        ]
      }
    },
    'blood-legion': {
      label: 'Blood Legion (Khorne Murdercall & Brass Stampede)',
      dets: ['Blood Legion', 'Warptide', 'Cavalcade of Chaos'],
      priority: ['Skarbrand', 'Bloodthirster', 'Rendmaster on Blood Throne', 'Bloodcrushers', 'Skullmaster', 'Bloodletters', 'Skulltaker', 'Bloodmaster', 'Flesh Hounds', 'Karanak', 'Skull Cannon'],
      tiers: {
        500: [
          { name: 'Bloodletters', lead: 'Skulltaker' },
          { name: 'Bloodcrushers', lead: 'Skullmaster' },
          'Flesh Hounds'
        ],
        1000: [
          { name: 'Bloodthirster', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          { name: 'Bloodcrushers', mult: 2, lead: 'Skullmaster' },
          'Flesh Hounds',
          'Skull Cannon'
        ],
        2000: [
          { name: 'Skarbrand', solo: true },
          { name: 'Bloodthirster', solo: true },
          { name: 'Rendmaster on Blood Throne', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Bloodletters',
          { name: 'Bloodcrushers', mult: 2, lead: 'Skullmaster' },
          { name: 'Bloodcrushers', mult: 2 },
          { name: 'Flesh Hounds', mult: 2 },
          'Flesh Hounds',
          'Skull Cannon',
          'Skull Cannon'
        ]
      }
    },
    'plague-legion': {
      label: 'Plague Legion (Nurgle Tally Wall & Melancholic Miasma)',
      dets: ['Plague Legion', 'Lords of the Warp', 'Warptide'],
      priority: ['Rotigus', 'Great Unclean One', 'Horticulous Slimux', 'Beasts of Nurgle', 'Plaguebearers', 'Epidemius', 'Spoilpox Scrivener', 'Poxbringer', 'Plague Drones', 'Soul Grinder', 'Nurglings'],
      tiers: {
        500: [
          { name: 'Plaguebearers', lead: 'Spoilpox Scrivener' },
          'Plague Drones',
          { name: 'Beasts of Nurgle', mult: 2 },
          'Nurglings'
        ],
        1000: [
          { name: 'Great Unclean One', solo: true },
          { name: 'Plaguebearers', lead: 'Epidemius' },
          { name: 'Plaguebearers', lead: 'Poxbringer' },
          { name: 'Beasts of Nurgle', mult: 2 },
          'Plague Drones',
          { name: 'Nurglings', mult: 2 }
        ],
        2000: [
          { name: 'Rotigus', solo: true },
          { name: 'Great Unclean One', solo: true },
          { name: 'Plaguebearers', mult: 2, lead: 'Epidemius' },
          { name: 'Plaguebearers', mult: 2, lead: 'Spoilpox Scrivener' },
          { name: 'Beasts of Nurgle', mult: 2, lead: 'Horticulous Slimux' },
          { name: 'Plague Drones', mult: 2 },
          { name: 'Soul Grinder', loadout: 'Warp gaze (Anti-Vehicle / Monster beam)' },
          { name: 'Beasts of Nurgle', mult: 2 },
          'Nurglings'
        ]
      }
    },
    'scintillating-legion': {
      label: 'Scintillating Legion (Tzeentch Fates in Flux & Warpfire)',
      dets: ['Scintillating Legion', 'Warptide', 'Lords of the Warp'],
      priority: ['Kairos Fateweaver', 'Lord of Change', 'The Changeling', 'Pink Horrors', 'Fluxmaster', 'Changecaster', 'Blue Horrors', 'Flamers', 'Exalted Flamer', 'Screamers', 'Fateskimmer', 'Burning Chariot'],
      tiers: {
        500: [
          { name: 'Pink Horrors', lead: 'Changecaster' },
          { name: 'Flamers', mult: 2 },
          'Screamers',
          'Exalted Flamer'
        ],
        1000: [
          { name: 'Lord of Change', solo: true },
          { name: 'Pink Horrors', lead: 'Changecaster' },
          { name: 'Flamers', mult: 2 },
          { name: 'Screamers', mult: 2 },
          { name: 'The Changeling', solo: true }
        ],
        2000: [
          { name: 'Kairos Fateweaver', solo: true },
          { name: 'Lord of Change', solo: true },
          { name: 'The Changeling', solo: true },
          { name: 'Pink Horrors', mult: 2, lead: 'Fluxmaster' },
          { name: 'Pink Horrors', lead: 'Changecaster' },
          'Blue Horrors',
          { name: 'Flamers', mult: 2 },
          { name: 'Flamers', mult: 2 },
          { name: 'Screamers', mult: 2 },
          'Burning Chariot',
          'Burning Chariot'
        ]
      }
    },
    'legion-of-excess': {
      label: 'Legion of Excess & Cavalcade (Slaanesh Seductive Gambit Blitz)',
      dets: ['Legion of Excess', 'Cavalcade of Chaos', 'Lords of the Warp'],
      priority: ['Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'The Masque of Slaanesh', 'Contorted Epitome', 'Tranceweaver', 'Tormentbringer', 'Daemonettes', 'Fiends', 'Seekers', 'Hellflayer', 'Seeker Chariot'],
      tiers: {
        500: [
          { name: 'Daemonettes', lead: 'Tranceweaver' },
          'Fiends',
          'Seekers',
          'Hellflayer',
          'Seeker Chariot'
        ],
        1000: [
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Daemonettes', lead: "Syll'Esske" },
          { name: 'The Masque of Slaanesh', solo: true },
          { name: 'Fiends', mult: 2 },
          'Seekers',
          'Hellflayer'
        ],
        2000: [
          { name: 'Shalaxi Helbane', solo: true },
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Daemonettes', mult: 2, lead: "Syll'Esske" },
          { name: 'Daemonettes', lead: 'Contorted Epitome' },
          { name: 'The Masque of Slaanesh', solo: true },
          { name: 'Fiends', mult: 2 },
          { name: 'Fiends', mult: 2 },
          { name: 'Seekers', mult: 2 },
          'Hellflayer',
          'Seeker Chariot'
        ]
      }
    }
  });


  R.registerFactionRules('chaosspacemarines', {
    battlelineGrants: [
      { det: 'Chaos Cult', match: /^(Traitor Guardsmen Squad|Accursed Cultists)$/ }
    ],
    standaloneUnits: [
      'Vashtorr the Arkifane', 'Cypher', 'Daemon Prince', 'Daemon Prince with Wings', 'Warpsmith'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Legionaries') {
        var specLeg = {};
        if (hasMdOpt(A, 'Heavy melee weapon')) specLeg['Heavy melee weapon'] = 2 * mult;
        if (hasMdOpt(A, 'Lascannon') && ctx.preferAT) specLeg['Lascannon'] = mult;
        else if (hasMdOpt(A, 'Reaper chaincannon')) specLeg['Reaper chaincannon'] = mult;
        if (hasMdOpt(A, 'Chaos Icon')) specLeg['Chaos Icon'] = 1;
        return { spec: specLeg };
      }
      if (u.name === 'Chosen') {
        var specCh = {};
        if (hasMdOpt(A, 'Plasma pistol')) specCh['Plasma pistol'] = 2 * mult;
        if (hasMdOpt(A, 'Power fist')) specCh['Power fist'] = mult;
        return { spec: specCh };
      }
      if (u.name === 'Forgefiend' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, '3x Ectoplasma cannons & Forgefiend jaws') };
      }
      if (u.name === 'Havocs' && !ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Havoc Reaper Chaincannons (Anti-Horde)') };
      }
      if (u.name === 'Nemesis Claw') {
        var specNc = {};
        if (hasMdOpt(A, 'Nostraman chainglaive')) specNc['Nostraman chainglaive'] = mult;
        if (hasMdOpt(A, 'Paired accursed weapons')) specNc['Paired accursed weapons'] = mult;
        if (hasMdOpt(A, 'Voice Eater')) specNc['Voice Eater'] = 1;
        return { spec: specNc };
      }
      return null;
    }
  });

  /* ============================================================================
   * 10. CHAOS SPACE MARINES TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('chaosspacemarines', 'veterans-long-war', {
    'veterans-long-war': {
      label: 'Veterans of the Long War (Black Legion Combined Arms & Focus of Hatred)',
      dets: ['Veterans of the Long War', 'Fellhammer Siege-Host', 'Deceptors'],
      avoid: ['Heldrake', 'Noctilith Crown', 'Khorne Lord of Skulls'],
      priority: ['Abaddon the Despoiler', 'Chaos Lord', 'Chosen', 'Legionaries', 'Chaos Terminators', 'Forgefiend', 'Chaos Vindicator', 'Chaos Predator Destructor', 'Havocs', 'Obliterators', 'Chaos Rhino', 'Warp Talons', 'Cultist Mob'],
      wargear: {
        'Forgefiend': { loadout: '3x Ectoplasma cannons & Forgefiend jaws' },
        'Chaos Predator Destructor': { spec: { 'Lascannons (x2)': 1 } },
        'Chosen': { spec: { 'Plasma pistol': 2, 'Power fist': 1 } },
        'Legionaries': { spec: { 'Heavy melee weapon': 2, Lascannon: 1, 'Chaos Icon': 1 } }
      },
      tiers: {
        500: [
          { name: 'Chosen', lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          'Legionaries',
          'Chaos Bikers',
          'Cultist Mob'
        ],
        1000: [
          { name: 'Chosen', lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          'Legionaries',
          'Forgefiend',
          'Chaos Predator Destructor',
          'Obliterators',
          'Raptors'
        ],
        2000: [
          { name: 'Chosen', mult: 2, lead: 'Abaddon the Despoiler' },
          { name: 'Chosen', lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          { name: 'Legionaries', transport: 'Chaos Rhino' },
          'Forgefiend',
          'Forgefiend',
          'Chaos Vindicator',
          'Chaos Predator Destructor',
          'Obliterators',
          'Warp Talons'
        ]
      }
    },
    'renegade-raiders': {
      label: 'Renegade Raiders (Mechanised Rhino Blitz & Objective +1 AP)',
      dets: ['Renegade Raiders', 'Deceptors', 'Dread Talons'],
      avoid: ['Heldrake', 'Noctilith Crown', 'Khorne Lord of Skulls'],
      priority: ['Chaos Lord', 'Huron Blackheart', 'Master of Executions', 'Cypher', 'Chosen', 'Legionaries', 'Nemesis Claw', 'Chaos Rhino', 'Chaos Bikers', 'Chaos Predator Destructor', 'Chaos Vindicator', 'Venomcrawler', 'Warp Talons', 'Cultist Mob'],
      wargear: {
        'Chaos Predator Destructor': { spec: { 'Lascannons (x2)': 1 } },
        'Chosen': { spec: { 'Plasma pistol': 2, 'Power fist': 1 } },
        'Legionaries': { spec: { 'Heavy melee weapon': 2, Meltagun: 1, 'Chaos Icon': 1 } },
        'Chaos Bikers': { spec: { Meltagun: 2 } }
      },
      tiers: {
        500: [
          { name: 'Legionaries', lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          'Legionaries',
          'Chaos Bikers',
          'Cultist Mob'
        ],
        1000: [
          { name: 'Chosen', lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          { name: 'Legionaries', lead: 'Huron Blackheart', transport: 'Chaos Rhino' },
          'Chaos Predator Destructor',
          'Venomcrawler',
          'Chaos Bikers',
          'Raptors'
        ],
        2000: [
          { name: 'Chosen', mult: 2, lead: 'Chaos Lord', transport: 'Chaos Rhino' },
          { name: 'Legionaries', mult: 2, lead: 'Huron Blackheart', transport: 'Chaos Rhino' },
          { name: 'Legionaries', lead: 'Master of Executions' },
          { name: 'Cypher', solo: true },
          'Chaos Predator Destructor',
          'Chaos Predator Destructor',
          'Chaos Vindicator',
          'Venomcrawler',
          { name: 'Chaos Bikers', mult: 2 },
          'Warp Talons',
          'Raptors',
          'Cultist Mob'
        ]
      }
    },
    'pactbound-zealots': {
      label: 'Pactbound Zealots & Creations of Bile (5+ Crit Pacts & Augmented Infantry)',
      dets: ['Pactbound Zealots', 'Creations of Bile', 'Fellhammer Siege-Host'],
      avoid: ['Heldrake', 'Noctilith Crown', 'Khorne Lord of Skulls'],
      priority: ['Fabius Bile', 'Abaddon the Despoiler', 'Master of Possession', 'Chaos Lord', 'Chosen', 'Possessed', 'Chaos Terminators', 'Helbrute', 'Forgefiend', 'Havocs', 'Obliterators', 'Chaos Rhino', 'Cultist Mob'],
      wargear: {
        'Forgefiend': { loadout: '3x Ectoplasma cannons & Forgefiend jaws' },
        'Chosen': { spec: { 'Plasma pistol': 2, 'Power fist': 1 } },
        'Legionaries': { spec: { 'Heavy melee weapon': 2, Lascannon: 1, 'Chaos Icon': 1 } }
      },
      tiers: {
        500: [
          { name: 'Chosen', lead: 'Fabius Bile', transport: 'Chaos Rhino' },
          'Possessed',
          'Cultist Mob'
        ],
        1000: [
          { name: 'Chosen', mult: 2, lead: 'Fabius Bile', transport: 'Chaos Rhino' },
          { name: 'Possessed', lead: 'Master of Possession' },
          'Helbrute',
          'Forgefiend',
          'Cultist Mob'
        ],
        2000: [
          { name: 'Chaos Terminators', lead: 'Abaddon the Despoiler' },
          { name: 'Chosen', mult: 2, lead: 'Fabius Bile', transport: 'Chaos Rhino' },
          { name: 'Possessed', mult: 2, lead: 'Master of Possession' },
          'Helbrute',
          'Forgefiend',
          'Forgefiend',
          'Obliterators',
          'Legionaries',
          'Cultist Mob'
        ]
      }
    },
    'soulforged-warpack': {
      label: 'Soulforged Warpack (Vashtorr & Daemon Engine Stampede)',
      dets: ['Soulforged Warpack', 'Fellhammer Siege-Host'],
      avoid: ['Heldrake', 'Noctilith Crown'],
      priority: ['Vashtorr the Arkifane', 'Warpsmith', 'Forgefiend', 'Maulerfiend', 'Venomcrawler', 'Defiler', 'Helbrute', 'Obliterators', 'Legionaries', 'Cultist Mob'],
      wargear: {
        'Forgefiend': { loadout: '3x Ectoplasma cannons & Forgefiend jaws' },
        'Legionaries': { spec: { 'Heavy melee weapon': 2, Lascannon: 1, 'Chaos Icon': 1 } }
      },
      tiers: {
        500: [
          { name: 'Warpsmith', solo: true },
          'Forgefiend',
          'Maulerfiend',
          'Venomcrawler'
        ],
        1000: [
          { name: 'Vashtorr the Arkifane', solo: true },
          { name: 'Warpsmith', solo: true },
          'Forgefiend',
          'Maulerfiend',
          'Maulerfiend',
          'Venomcrawler',
          'Helbrute',
          'Cultist Mob'
        ],
        2000: [
          { name: 'Vashtorr the Arkifane', solo: true },
          { name: 'Warpsmith', solo: true },
          { name: 'Warpsmith', solo: true },
          'Forgefiend',
          'Forgefiend',
          'Defiler',
          'Maulerfiend',
          'Maulerfiend',
          'Venomcrawler',
          'Venomcrawler',
          'Helbrute',
          'Chaos Vindicator',
          'Obliterators',
          'Legionaries',
          'Cultist Mob'
        ]
      }
    },
    'dread-cult': {
      label: 'Chaos Cult & Dread Talons (Accursed Horde & Jump Pack Terror)',
      dets: ['Chaos Cult', 'Dread Talons', 'Deceptors'],
      avoid: ['Heldrake', 'Noctilith Crown', 'Khorne Lord of Skulls'],
      priority: ['Dark Commune', 'Accursed Cultists', 'Dark Apostle', 'Haarken Worldclaimer', 'Chaos Lord with Jump Pack', 'Raptors', 'Warp Talons', 'Nemesis Claw', 'Cultist Mob', 'Traitor Guardsmen Squad', 'Fellgor Beastmen'],
      wargear: {
        'Raptors': { spec: { Meltagun: 2 } },
        'Nemesis Claw': { spec: { 'Nostraman chainglaive': 1, 'Paired accursed weapons': 1, 'Voice Eater': 1 } }
      },
      tiers: {
        500: [
          { name: 'Accursed Cultists', lead: 'Dark Commune' },
          { name: 'Raptors', lead: 'Chaos Lord with Jump Pack' },
          'Cultist Mob',
          'Traitor Guardsmen Squad'
        ],
        1000: [
          { name: 'Accursed Cultists', mult: 2, lead: 'Dark Commune' },
          { name: 'Raptors', mult: 2, lead: 'Haarken Worldclaimer' },
          'Warp Talons',
          'Nemesis Claw',
          { name: 'Cultist Mob', mult: 2 },
          'Traitor Guardsmen Squad'
        ],
        2000: [
          { name: 'Accursed Cultists', mult: 2, lead: 'Dark Commune' },
          { name: 'Accursed Cultists', mult: 2, lead: 'Dark Apostle' },
          { name: 'Raptors', mult: 2, lead: 'Haarken Worldclaimer' },
          { name: 'Raptors', mult: 2, lead: 'Chaos Lord with Jump Pack' },
          { name: 'Warp Talons', mult: 2 },
          'Warp Talons',
          { name: 'Nemesis Claw', mult: 2 },
          { name: 'Cultist Mob', mult: 2 },
          'Cultist Mob',
          'Traitor Guardsmen Squad',
          'Fellgor Beastmen'
        ]
      }
    }
  });


  /* ============================================================================
   * 11. AELDARI TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('aeldari', {
    detachmentConflicts: [['Fateful Performance', 'Twilight Flickers']],
    battlelineGrants: [
      { det: 'Spirit Conclave', match: /^(Wraithguard|Wraithblades)$/ },
      { det: 'Ghosts of the Webway', match: /^Troupe$/ },
      { det: "Serpent's Brood", match: /^Troupe$/ },
      { det: 'Corsair Coterie', match: /^Corsair Voidreavers$/ }
    ],
    standaloneUnits: [
      'Avatar of Khaine', 'Solitaire', 'The Yncarne', 'Death Jester', 'Autarch Wayleaper', 'Spiritseer'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Guardian Defenders' && hasMdOpt(A, 'Bright lance')) {
        return { spec: { 'Bright lance': 1 } };
      }
      if (u.name === 'Wraithblades' && hasSqOpt(A, 'Ghostaxe & Forceshield (4+ Invuln)')) {
        return { loadout: 'Ghostaxe & Forceshield (4+ Invuln)' };
      }
      if (u.name === 'Fire Dragons' && hasMdOpt(A, 'Firepike (18" Range, Melta 3)')) {
        return { spec: { 'Firepike (18" Range, Melta 3)': 1 } };
      }
      if (u.name === 'Troupe' && hasMdOpt(A, 'Fusion pistol')) {
        return { spec: { 'Fusion pistol': 2 * mult } };
      }
      return null;
    }
  });

  registerFactionPresets('aeldari', 'warhost-combined', {
    'warhost-combined': {
      label: 'Craftworld Warhost (Battle Focus Combined Arms & Grav-Tanks)',
      dets: ['Warhost', 'Armoured Warhost', 'Path of the Outcast'],
      avoid: ['Crimson Hunter', 'Hemlock Wraithfighter', 'Wraithknight'],
      priority: ['Eldrad Ulthran', 'Farseer', 'Autarch', 'Guardian Defenders', 'Storm Guardians', 'Fire Dragons', 'Dire Avengers', 'Dark Reapers', 'Warp Spiders', 'Swooping Hawks', 'Wave Serpent', 'Falcon', 'Fire Prism', 'Windriders', 'Wraithlord', 'War Walkers', 'Shroud Runners', 'Rangers'],
      tiers: {
        500: [
          { name: 'Guardian Defenders', lead: 'Farseer' },
          { name: 'Fire Dragons', transport: 'Falcon' },
          'Rangers'
        ],
        1000: [
          { name: 'Guardian Defenders', lead: 'Farseer' },
          { name: 'Fire Dragons', transport: 'Wave Serpent' },
          { name: 'Dire Avengers', transport: 'Wave Serpent' },
          'Dark Reapers',
          'Windriders',
          'Wraithlord'
        ],
        2000: [
          { name: 'Guardian Defenders', lead: 'Eldrad Ulthran' },
          { name: 'Storm Guardians', lead: 'Autarch' },
          { name: 'Fire Dragons', mult: 2, transport: 'Wave Serpent' },
          { name: 'Dire Avengers', transport: 'Falcon' },
          'Dark Reapers',
          'Warp Spiders',
          'Swooping Hawks',
          'Fire Prism',
          'Fire Prism',
          { name: 'Windriders', mult: 2 },
          'Wraithlord',
          'War Walkers',
          'Shroud Runners'
        ]
      }
    },
    'aspect-host': {
      label: 'Aspect Host (Phoenix Lords, Fire Dragons & Shrine Warriors)',
      dets: ['Aspect Host', 'Warhost', 'Armoured Warhost'],
      avoid: ['Crimson Hunter', 'Hemlock Wraithfighter', 'Wraithknight'],
      priority: ['Avatar of Khaine', 'Asurmen', 'Jain Zar', 'Fuegan', 'Lhykhis', 'Maugan Ra', 'Autarch', 'Fire Dragons', 'Howling Banshees', 'Dire Avengers', 'Warp Spiders', 'Dark Reapers', 'Striking Scorpions', 'Swooping Hawks', 'Shining Spears', 'Wave Serpent', 'Falcon', 'Guardian Defenders'],
      tiers: {
        500: [
          { name: 'Dire Avengers', lead: 'Autarch', transport: 'Wave Serpent' }
        ],
        1000: [
          { name: 'Dire Avengers', lead: 'Asurmen' },
          { name: 'Howling Banshees', lead: 'Jain Zar', transport: 'Wave Serpent' },
          { name: 'Fire Dragons', transport: 'Wave Serpent' },
          'Striking Scorpions',
          'Swooping Hawks'
        ],
        2000: [
          { name: 'Avatar of Khaine', solo: true },
          { name: 'Dire Avengers', mult: 2, lead: 'Asurmen' },
          { name: 'Howling Banshees', lead: 'Jain Zar', transport: 'Wave Serpent' },
          { name: 'Fire Dragons', lead: 'Fuegan', transport: 'Falcon' },
          { name: 'Warp Spiders', lead: 'Lhykhis' },
          { name: 'Dark Reapers', lead: 'Maugan Ra' },
          'Shining Spears',
          'Striking Scorpions',
          'Guardian Defenders'
        ]
      }
    },
    'spirit-conclave': {
      label: 'Spirit Conclave (Iyanden Wraithguard, Wraithlords & Spiritseers)',
      dets: ['Spirit Conclave', 'Armoured Warhost', 'Seer Council'],
      avoid: ['Crimson Hunter', 'Hemlock Wraithfighter'],
      priority: ['Eldrad Ulthran', 'Spiritseer', 'Wraithguard', 'Wraithblades', 'Wraithlord', 'Wraithknight', 'Wave Serpent', 'Warlock Conclave', 'Warlock Skyrunners', 'Guardian Defenders', 'War Walkers', 'Rangers'],
      tiers: {
        500: [
          { name: 'Wraithguard', lead: 'Spiritseer' },
          'Wraithblades',
          'Warlock Skyrunners',
          'Rangers'
        ],
        1000: [
          { name: 'Wraithguard', lead: 'Spiritseer', transport: 'Wave Serpent' },
          { name: 'Wraithblades', lead: 'Spiritseer' },
          'Wraithlord',
          'Wraithlord',
          'Guardian Defenders'
        ],
        2000: [
          { name: 'Warlock Conclave', lead: 'Eldrad Ulthran' },
          { name: 'Wraithguard', lead: 'Spiritseer', transport: 'Wave Serpent' },
          { name: 'Wraithblades', lead: 'Spiritseer', transport: 'Wave Serpent' },
          'Wraithguard',
          'Wraithlord',
          'Wraithlord',
          'Wraithknight',
          'Guardian Defenders',
          'Warlock Skyrunners',
          'War Walkers'
        ]
      }
    },
    'windrider-armoured': {
      label: 'Windrider & Armoured Host (Jetbikes, Fire Prisms & Falcons)',
      dets: ['Windrider Host', 'Armoured Warhost', 'Path of the Outcast'],
      avoid: ['Crimson Hunter', 'Hemlock Wraithfighter', 'Wraithknight'],
      priority: ['Farseer Skyrunner', 'Autarch Skyrunner', 'Windriders', 'Shining Spears', 'Fire Prism', 'Night Spinner', 'Falcon', 'Fire Dragons', 'Shroud Runners', 'Vyper', 'War Walkers', 'Warlock Skyrunners', 'Guardian Defenders', 'Rangers'],
      tiers: {
        500: [
          { name: 'Windriders', lead: 'Farseer Skyrunner' },
          'Shining Spears',
          'Fire Prism',
          'Vyper'
        ],
        1000: [
          { name: 'Windriders', mult: 2, lead: 'Farseer Skyrunner' },
          { name: 'Shining Spears', lead: 'Autarch Skyrunner' },
          'Fire Prism',
          'Fire Prism',
          'Shroud Runners',
          'Guardian Defenders'
        ],
        2000: [
          { name: 'Windriders', mult: 2, lead: 'Farseer Skyrunner' },
          { name: 'Windriders', mult: 2 },
          { name: 'Shining Spears', mult: 2, lead: 'Autarch Skyrunner' },
          'Fire Prism',
          'Fire Prism',
          'Night Spinner',
          { name: 'Fire Dragons', transport: 'Falcon' },
          'Shroud Runners',
          'Shroud Runners',
          'Vyper',
          'War Walkers',
          'Guardian Defenders',
          'Warlock Skyrunners'
        ]
      }
    },
    'harlequin-masque': {
      label: 'Ghosts of the Webway & Masque (Harlequin Troupes, Solitaire & Starweavers)',
      dets: ['Ghosts of the Webway', 'Twilight Flickers', "Serpent's Brood"],
      avoid: ['Crimson Hunter', 'Hemlock Wraithfighter', 'Wraithknight'],
      priority: ['Solitaire', 'Troupe Master', 'Shadowseer', 'Death Jester', 'Troupe', 'Starweaver', 'Skyweavers', 'Voidweaver', 'Wave Serpent', 'Corsair Voidreavers', 'Fire Prism', 'War Walkers', 'Rangers'],
      tiers: {
        500: [
          { name: 'Troupe', lead: 'Troupe Master', transport: 'Starweaver' },
          'Skyweavers',
          { name: 'Death Jester', solo: true },
          'Rangers'
        ],
        1000: [
          { name: 'Troupe', lead: 'Troupe Master', transport: 'Starweaver' },
          { name: 'Troupe', lead: 'Shadowseer', transport: 'Starweaver' },
          { name: 'Solitaire', solo: true },
          { name: 'Death Jester', solo: true },
          { name: 'Skyweavers', mult: 2 },
          'Voidweaver'
        ],
        2000: [
          { name: 'Troupe', mult: 2, lead: 'Shadowseer', transport: 'Wave Serpent' },
          { name: 'Troupe', lead: 'Troupe Master', transport: 'Starweaver' },
          { name: 'Troupe', lead: 'Troupe Master', transport: 'Starweaver' },
          { name: 'Solitaire', solo: true },
          { name: 'Death Jester', solo: true },
          { name: 'Skyweavers', mult: 2 },
          { name: 'Skyweavers', mult: 2 },
          'Voidweaver',
          'Voidweaver',
          'Corsair Voidreavers',
          'Fire Prism',
          'War Walkers'
        ]
      }
    }
  });

  /* ============================================================================
   * 12. GENESTEALER CULTS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('gsc', {
    battlelineGrants: [
      { det: 'Outlander Claw', match: /^Atalan Jackals$/ },
      { det: 'Brood Brothers Auxilia', match: /^Brood Brothers Shock Troops$/ }
    ],
    standaloneUnits: [
      'Kelermorph', 'Reductus Saboteur', 'Sanctus'
    ],
    avoidUnlessDet: [
      { det: 'Brood Brothers Auxilia', kwMatch: /\bBrood Brothers\b/i, except: [] }
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Neophyte Hybrids') {
        var specNeo = {};
        if (hasMdOpt(A, 'Mining laser')) specNeo['Mining laser'] = mult;
        if (hasMdOpt(A, 'Seismic cannon')) specNeo['Seismic cannon'] = mult;
        if (hasMdOpt(A, 'Grenade launcher (Krak)')) specNeo['Grenade launcher (Krak)'] = mult;
        if (hasMdOpt(A, 'Webber')) specNeo['Webber'] = mult;
        if (hasMdOpt(A, 'Cult Icon')) specNeo['Cult Icon'] = 1;
        return { spec: specNeo };
      }
      if (u.name === 'Acolyte Hybrids with Autopistols') {
        var specAc = {};
        if (hasMdOpt(A, 'Heavy mining tool')) specAc['Heavy mining tool'] = 3 * mult;
        if (hasMdOpt(A, 'Cult Icon')) specAc['Cult Icon'] = 1;
        return { spec: specAc };
      }
      if (u.name === 'Acolyte Hybrids with Hand Flamers') {
        var specFl = {};
        if (hasMdOpt(A, 'Demolition charges')) specFl['Demolition charges'] = 2 * mult;
        if (hasMdOpt(A, 'Cult Icon')) specFl['Cult Icon'] = 1;
        return { spec: specFl };
      }
      if (u.name === 'Hybrid Metamorphs' && hasMdOpt(A, 'Cult Icon')) {
        return { spec: { 'Cult Icon': 1 } };
      }
      if (u.name === 'Atalan Jackals' && hasMdOpt(A, 'Mining laser')) {
        return { spec: { 'Mining laser': mult } };
      }
      return null;
    }
  });

  registerFactionPresets('gsc', 'host-of-ascension', {
    'host-of-ascension': {
      label: 'Host of Ascension (Deep Strike Crossfire & Demolition Ambush)',
      dets: ['Host of Ascension', 'Subterranean Uprising'],
      priority: ['Primus', 'Benefictus', 'Reductus Saboteur', 'Kelermorph', 'Neophyte Hybrids', 'Acolyte Hybrids with Hand Flamers', 'Achilles Ridgerunners', 'Hybrid Metamorphs', 'Biophagus', 'Goliath Truck', 'Purestrain Genestealers', 'Patriarch', 'Atalan Jackals'],
      tiers: {
        500: [
          { name: 'Neophyte Hybrids', lead: 'Primus' },
          'Acolyte Hybrids with Hand Flamers',
          'Purestrain Genestealers',
          'Achilles Ridgerunners',
          { name: 'Reductus Saboteur', solo: true },
          { name: 'Kelermorph', solo: true }
        ],
        1000: [
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Primus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Benefictus' },
          { name: 'Acolyte Hybrids with Hand Flamers', mult: 2 },
          'Acolyte Hybrids with Autopistols',
          'Purestrain Genestealers',
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          { name: 'Reductus Saboteur', solo: true }
        ],
        2000: [
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Primus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Benefictus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Benefictus' },
          { name: 'Acolyte Hybrids with Hand Flamers', mult: 2 },
          { name: 'Acolyte Hybrids with Hand Flamers', mult: 2 },
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Biophagus', transport: 'Goliath Truck' },
          { name: 'Purestrain Genestealers', mult: 2, lead: 'Patriarch' },
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          { name: 'Reductus Saboteur', solo: true },
          { name: 'Kelermorph', solo: true },
          'Atalan Jackals'
        ]
      }
    },
    'biosanctic-broodsurge': {
      label: 'Biosanctic Broodsurge (Aberrants, Purestrains & Patriarch Blitz)',
      dets: ['Biosanctic Broodsurge', 'Subterranean Uprising'],
      priority: ['Abominant', 'Patriarch', 'Biophagus', 'Aberrants', 'Purestrain Genestealers', 'Hybrid Metamorphs', 'Goliath Truck', 'Goliath Rockgrinder', 'Achilles Ridgerunners', 'Acolyte Hybrids with Autopistols', 'Acolyte Hybrids with Hand Flamers', 'Neophyte Hybrids'],
      tiers: {
        500: [
          { name: 'Aberrants', lead: 'Abominant' },
          { name: 'Purestrain Genestealers', lead: 'Patriarch' },
          'Acolyte Hybrids with Autopistols'
        ],
        1000: [
          { name: 'Aberrants', lead: 'Abominant', transport: 'Goliath Truck' },
          { name: 'Purestrain Genestealers', mult: 2, lead: 'Patriarch' },
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Biophagus' },
          'Achilles Ridgerunners',
          'Purestrain Genestealers',
          'Acolyte Hybrids with Autopistols'
        ],
        2000: [
          { name: 'Aberrants', mult: 2, lead: 'Abominant' },
          { name: 'Aberrants', lead: 'Biophagus', transport: 'Goliath Truck' },
          { name: 'Purestrain Genestealers', mult: 2, lead: 'Patriarch' },
          { name: 'Purestrain Genestealers', mult: 2 },
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Biophagus', transport: 'Goliath Truck' },
          'Goliath Rockgrinder',
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          'Acolyte Hybrids with Hand Flamers',
          'Acolyte Hybrids with Autopistols',
          'Neophyte Hybrids'
        ]
      }
    },
    'outlander-claw': {
      label: 'Outlander Claw (Jackals, Ridgerunners & Goliath Convoy)',
      dets: ['Outlander Claw', 'Subterranean Uprising'],
      priority: ['Jackal Alphus', 'Atalan Jackals', 'Achilles Ridgerunners', 'Goliath Rockgrinder', 'Goliath Truck', 'Reductus Saboteur', 'Benefictus', 'Biophagus', 'Acolyte Hybrids with Hand Flamers', 'Acolyte Hybrids with Autopistols', 'Hybrid Metamorphs', 'Neophyte Hybrids', 'Purestrain Genestealers'],
      tiers: {
        500: [
          { name: 'Atalan Jackals', lead: 'Jackal Alphus' },
          { name: 'Acolyte Hybrids with Hand Flamers', transport: 'Goliath Rockgrinder' },
          'Achilles Ridgerunners',
          'Acolyte Hybrids with Autopistols'
        ],
        1000: [
          { name: 'Atalan Jackals', mult: 2, lead: 'Jackal Alphus' },
          'Atalan Jackals',
          { name: 'Acolyte Hybrids with Hand Flamers', transport: 'Goliath Rockgrinder' },
          { name: 'Neophyte Hybrids', transport: 'Goliath Truck' },
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          'Purestrain Genestealers'
        ],
        2000: [
          { name: 'Atalan Jackals', mult: 2, lead: 'Jackal Alphus' },
          { name: 'Atalan Jackals', mult: 2 },
          'Atalan Jackals',
          { name: 'Acolyte Hybrids with Hand Flamers', transport: 'Goliath Rockgrinder' },
          { name: 'Acolyte Hybrids with Autopistols', transport: 'Goliath Rockgrinder' },
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Biophagus', transport: 'Goliath Truck' },
          { name: 'Neophyte Hybrids', lead: 'Benefictus', transport: 'Goliath Truck' },
          { name: 'Achilles Ridgerunners', mult: 2 },
          { name: 'Achilles Ridgerunners', mult: 2 },
          { name: 'Reductus Saboteur', solo: true },
          { name: 'Purestrain Genestealers', mult: 2 },
          'Acolyte Hybrids with Hand Flamers'
        ]
      }
    },
    'xenocreed-congregation': {
      label: 'Xenocreed Congregation (Fanatical Character-Led Cult Tide)',
      dets: ['Xenocreed Congregation', 'Subterranean Uprising'],
      priority: ['Primus', 'Magus', 'Acolyte Iconward', 'Biophagus', 'Locus', 'Nexos', 'Patriarch', 'Hybrid Metamorphs', 'Acolyte Hybrids with Autopistols', 'Acolyte Hybrids with Hand Flamers', 'Neophyte Hybrids', 'Goliath Truck', 'Purestrain Genestealers', 'Achilles Ridgerunners'],
      tiers: {
        500: [
          { name: 'Hybrid Metamorphs', lead: 'Acolyte Iconward', transport: 'Goliath Truck' },
          { name: 'Acolyte Hybrids with Autopistols', lead: 'Primus' },
          'Acolyte Hybrids with Hand Flamers',
          'Neophyte Hybrids'
        ],
        1000: [
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Acolyte Iconward', transport: 'Goliath Truck' },
          { name: 'Acolyte Hybrids with Autopistols', mult: 2, lead: 'Primus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Magus' },
          { name: 'Acolyte Hybrids with Hand Flamers', lead: 'Locus' },
          'Achilles Ridgerunners',
          'Purestrain Genestealers'
        ],
        2000: [
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Acolyte Iconward', transport: 'Goliath Truck' },
          { name: 'Hybrid Metamorphs', mult: 2, lead: 'Biophagus', transport: 'Goliath Truck' },
          { name: 'Acolyte Hybrids with Autopistols', mult: 2, lead: 'Primus' },
          { name: 'Acolyte Hybrids with Autopistols', mult: 2, lead: 'Locus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Magus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Nexos' },
          { name: 'Acolyte Hybrids with Hand Flamers', mult: 2 },
          { name: 'Purestrain Genestealers', mult: 2, lead: 'Patriarch' },
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          { name: 'Reductus Saboteur', solo: true }
        ]
      }
    },
    'brood-brothers': {
      label: 'Brood Brothers Auxilia (Leman Russes, Sentinels & Cult Guerrillas)',
      dets: ['Brood Brothers Auxilia', 'Host of Ascension'],
      priority: ['Brood Brothers Leman Russ', 'Brood Brothers Hellhound', 'Brood Brothers Chimera', 'Brood Brothers Shock Troops', 'Brood Brothers Scout Sentinels', 'Primus', 'Benefictus', 'Patriarch', 'Neophyte Hybrids', 'Acolyte Hybrids with Hand Flamers', 'Achilles Ridgerunners', 'Purestrain Genestealers', 'Reductus Saboteur', 'Kelermorph'],
      tiers: {
        500: [
          'Brood Brothers Leman Russ',
          'Brood Brothers Shock Troops',
          'Brood Brothers Scout Sentinels',
          { name: 'Neophyte Hybrids', lead: 'Benefictus' }
        ],
        1000: [
          'Brood Brothers Leman Russ',
          'Brood Brothers Hellhound',
          { name: 'Brood Brothers Shock Troops', transport: 'Brood Brothers Chimera' },
          'Brood Brothers Scout Sentinels',
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Primus' },
          'Acolyte Hybrids with Hand Flamers',
          'Achilles Ridgerunners',
          'Purestrain Genestealers'
        ],
        2000: [
          'Brood Brothers Leman Russ',
          'Brood Brothers Leman Russ',
          'Brood Brothers Hellhound',
          { name: 'Brood Brothers Shock Troops', transport: 'Brood Brothers Chimera' },
          'Brood Brothers Shock Troops',
          'Brood Brothers Scout Sentinels',
          'Brood Brothers Scout Sentinels',
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Primus' },
          { name: 'Neophyte Hybrids', mult: 2, lead: 'Benefictus' },
          { name: 'Acolyte Hybrids with Hand Flamers', mult: 2 },
          { name: 'Purestrain Genestealers', mult: 2, lead: 'Patriarch' },
          'Achilles Ridgerunners',
          'Achilles Ridgerunners',
          { name: 'Reductus Saboteur', solo: true },
          { name: 'Kelermorph', solo: true }
        ]
      }
    }
  });


  /* ============================================================================
   * 13. SPACE MARINES (CODEX: ADEPTUS ASTARTES) TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('spacemarines', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Captain') {
        return { loadout: hasSqOpt(A, 'Heavy Bolt Pistol, Master-crafted Power Weapon & Relic Shield (+1 W)') || hasSqOpt(A, 'Plasma Pistol & Power Fist') };
      }
      if (u.name === 'Captain with Jump Pack') {
        return { loadout: hasSqOpt(A, 'Thunder Hammer & Relic Shield (+1 W)') };
      }
      if (u.name === 'Intercessor Squad') {
        var specInt = {};
        if (hasMdOpt(A, 'Astartes grenade launcher')) specInt['Astartes grenade launcher'] = mult;
        if (hasMdOpt(A, 'Power fist')) specInt['Power fist'] = 1;
        return { spec: specInt };
      }
      if (u.name === 'Assault Intercessor Squad' && hasMdOpt(A, 'Power fist')) {
        return { spec: { 'Power fist': 1 } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': mult } };
      }
      if (u.name === 'Eliminator Squad' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Las Fusils (Anti-Tank)') };
      }
      if (u.name === 'Inceptor Squad' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Plasma Exterminators (Supercharge)') };
      }
      if (u.name === 'Outrider Squad' && hasMdOpt(A, 'Thunder hammer')) {
        return { spec: { 'Thunder hammer': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('spacemarines', 'gladius-strike', {
    'gladius-strike': {
      label: 'Gladius Strike Force (Combined Arms & Codex Discipline)',
      dets: ['Gladius Task Force', 'Tactical Brethren', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Captain', 'Lieutenant', 'Apothecary Biologis', 'Bladeguard Veteran Squad', 'Hellblaster Squad', 'Aggressor Squad', 'Intercessor Squad', 'Infiltrator Squad', 'Inceptor Squad', 'Impulsor', 'Land Raider', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Bladeguard Veteran Squad', lead: 'Captain', transport: 'Impulsor' },
          'Intercessor Squad',
          'Ballistus Dreadnought'
        ],
        1000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Captain', transport: 'Impulsor' },
          { name: 'Hellblaster Squad', lead: 'Lieutenant' },
          'Intercessor Squad',
          'Infiltrator Squad',
          'Gladiator Lancer',
          'Scout Squad',
          'Invader ATV'
        ],
        2000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Captain', transport: 'Impulsor' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Apothecary Biologis', transport: 'Land Raider Crusader' },
          'Intercessor Squad',
          'Infiltrator Squad',
          'Inceptor Squad',
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought'
        ]
      }
    },
    'ironstorm-armour': {
      label: 'Ironstorm Armoured Spearhead (Lancers, Dreadnoughts & Techmarine Forge)',
      dets: ['Ironstorm Spearhead', 'Ironclad Champions', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Techmarine', 'Captain in Gravis Armour', 'Repulsor Executioner', 'Gladiator Lancer', 'Gladiator Reaper', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Heavy Intercessor Squad', 'Inceptor Squad', 'Infiltrator Squad', 'Intercessor Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Techmarine', solo: true },
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Invader ATV'
        ],
        1000: [
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Intercessor Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', lead: 'Captain in Gravis Armour' },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Repulsor Executioner',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Gladiator Reaper',
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Inceptor Squad',
          'Infiltrator Squad'
        ]
      }
    },
    'stormlance-blitz': {
      label: 'Stormlance Blitz (Outriders, Jump Packs & Speeder Hunters)',
      dets: ['Stormlance Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Chaplain on Bike', 'Captain with Jump Pack', 'Chaplain with Jump Pack', 'Judiciar', 'Outrider Squad', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs', 'Bladeguard Veteran Squad', 'Impulsor', 'Brutalis Dreadnought', 'Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Invader ATV', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Outrider Squad', lead: 'Chaplain on Bike' },
          { name: 'Assault Intercessors with Jump Packs', lead: 'Captain with Jump Pack' },
          'Assault Intercessor Squad',
          'Invader ATV'
        ],
        1000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Captain with Jump Pack' },
          'Outrider Squad',
          'Invader ATV',
          'Brutalis Dreadnought',
          'Storm Speeder Thunderstrike'
        ],
        2000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Outrider Squad', mult: 2 },
          'Outrider Squad',
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Captain with Jump Pack' },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Chaplain with Jump Pack' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Judiciar', transport: 'Impulsor' },
          'Brutalis Dreadnought',
          'Storm Speeder Thunderstrike',
          'Storm Speeder Hammerstrike',
          'Invader ATV',
          'Infiltrator Squad'
        ]
      }
    },
    'vanguard-phobos': {
      label: 'Phobos Shadow Spearhead (Infiltrators, Warsuits & Precision Recon)',
      dets: ['Phobos Shadow Force', 'Tacticus Firestorm Force', 'Tactical Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Captain in Phobos Armour', 'Librarian in Phobos Armour', 'Lieutenant in Phobos Armour', 'Lieutenant with Combi-weapon', 'Captain', 'Lieutenant', 'Infiltrator Squad', 'Incursor Squad', 'Eliminator Squad', 'Invictor Tactical Warsuit', 'Sternguard Veteran Squad', 'Hellblaster Squad', 'Inceptor Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Eliminator Squad', lead: 'Librarian in Phobos Armour' },
          'Invictor Tactical Warsuit'
        ],
        1000: [
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Incursor Squad', lead: 'Lieutenant in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Eliminator Squad',
          'Invictor Tactical Warsuit',
          { name: 'Sternguard Veteran Squad', lead: 'Librarian' },
          'Gladiator Lancer'
        ],
        2000: [
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Infiltrator Squad', lead: 'Librarian in Phobos Armour' },
          { name: 'Incursor Squad', lead: 'Lieutenant in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Captain' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          'Eliminator Squad',
          'Eliminator Squad',
          'Invictor Tactical Warsuit',
          'Invictor Tactical Warsuit',
          'Inceptor Squad',
          'Gladiator Lancer'
        ]
      }
    },
    'first-company-terminators': {
      label: '1st Company & Gravis Anvil (Terminator Storm & Land Raider Hammer)',
      dets: ['Terminator Storm Force', 'Gravis Linebreaker Force', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Captain in Terminator Armour', 'Chaplain in Terminator Armour', 'Librarian in Terminator Armour', 'Captain in Gravis Armour', 'Apothecary Biologis', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Aggressor Squad', 'Eradicator Squad', 'Heavy Intercessor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Terminator Squad', lead: 'Captain in Terminator Armour' },
          'Heavy Intercessor Squad'
        ],
        1000: [
          { name: 'Terminator Squad', lead: 'Captain in Terminator Armour' },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          { name: 'Aggressor Squad', lead: 'Apothecary Biologis' },
          'Heavy Intercessor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour', transport: 'Land Raider Redeemer' },
          { name: 'Terminator Squad', mult: 2, lead: 'Captain in Terminator Armour' },
          { name: 'Terminator Squad', lead: 'Librarian in Terminator Armour' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' }
        ]
      }
    }
  });


  /* ============================================================================
   * 14. ULTRAMARINES TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('ultramarines', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Roboute Guilliman',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Victrix Honour Guard' && hasMdOpt(A, 'Blades of Honour')) {
        return { spec: { 'Blades of Honour': 1 } };
      }
      if (u.name === 'Captain') {
        return { loadout: hasSqOpt(A, 'Heavy Bolt Pistol, Master-crafted Power Weapon & Relic Shield (+1 W)') };
      }
      if (u.name === 'Intercessor Squad') {
        var specInt = {};
        if (hasMdOpt(A, 'Astartes grenade launcher')) specInt['Astartes grenade launcher'] = mult;
        if (hasMdOpt(A, 'Power fist')) specInt['Power fist'] = 1;
        return { spec: specInt };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': mult } };
      }
      return null;
    }
  });

  registerFactionPresets('ultramarines', 'blades-of-ultramar', {
    'blades-of-ultramar': {
      label: 'Blade of Ultramar (Calgar, Victrix Honour Guard & Mastered Doctrines)',
      dets: ['Blade of Ultramar', 'Tactical Brethren', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Marneus Calgar', 'Cato Sicarius', 'Kaius Konorius', 'Chief Librarian Tigurius', 'Victrix Honour Guard', 'Wardens of Ultramar', 'Bladeguard Veteran Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Impulsor', 'Land Raider', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Victrix Honour Guard', lead: 'Uriel Ventris' },
          { name: 'Wardens of Ultramar', lead: 'Captain Titus' }
        ],
        1000: [
          { name: 'Victrix Honour Guard', mult: 2, lead: 'Marneus Calgar' },
          { name: 'Wardens of Ultramar', lead: 'Cato Sicarius', transport: 'Impulsor' },
          'Assault Intercessor Squad'
        ],
        2000: [
          { name: 'Victrix Honour Guard', mult: 2, lead: 'Marneus Calgar' },
          { name: 'Victrix Honour Guard', lead: 'Kaius Konorius' },
          { name: 'Wardens of Ultramar', lead: 'Cato Sicarius', transport: 'Impulsor' },
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Chief Librarian Tigurius' },
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Inceptor Squad'
        ]
      }
    },
    'primarch-gunline': {
      label: 'Avenging Son Spearhead (Guilliman, Lancers & Redemptor Anvil)',
      dets: ['Blade of Ultramar', 'Ironstorm Spearhead', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Roboute Guilliman', 'Lieutenant with Combi-weapon', 'Marneus Calgar', 'Techmarine', 'Victrix Honour Guard', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Hellblaster Squad', 'Intercessor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Wardens of Ultramar', lead: 'Captain' },
          'Gladiator Lancer'
        ],
        1000: [
          { name: 'Roboute Guilliman', solo: true },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Intercessor Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Roboute Guilliman', solo: true },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          { name: 'Victrix Honour Guard', mult: 2, lead: 'Marneus Calgar' },
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Intercessor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'calgar-victrix-spearhead': {
      label: 'Macragge Honour Phalanx (Calgar, Cato Sicarius, Konorius & Victrix)',
      dets: ['Assault Brethren', 'Tacticus Attack Force', 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Marneus Calgar', 'Cato Sicarius', 'Kaius Konorius', 'Captain Titus', 'Captain in Terminator Armour', 'Victrix Honour Guard', 'Wardens of Ultramar', 'Bladeguard Veteran Squad', 'Terminator Assault Squad', 'Land Raider Redeemer', 'Impulsor', 'Gladiator Lancer', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Victrix Honour Guard', lead: 'Kaius Konorius' }
        ],
        1000: [
          { name: 'Victrix Honour Guard', lead: 'Marneus Calgar' },
          { name: 'Victrix Honour Guard', lead: 'Kaius Konorius' },
          { name: 'Wardens of Ultramar', lead: 'Cato Sicarius', transport: 'Impulsor' }
        ],
        2000: [
          { name: 'Victrix Honour Guard', mult: 2, lead: 'Marneus Calgar' },
          { name: 'Victrix Honour Guard', lead: 'Kaius Konorius', transport: 'Land Raider Redeemer' },
          { name: 'Wardens of Ultramar', lead: 'Cato Sicarius', transport: 'Impulsor' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Captain Titus' },
          'Terminator Assault Squad',
          'Gladiator Lancer',
          'Scout Squad'
        ]
      }
    },
    'ventris-deep-strike': {
      label: '4th Company Strike Force (Uriel Ventris Deep-Strike Eradicators & Wardens)',
      dets: ['Gravis Linebreaker Force', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Uriel Ventris', 'Apothecary Biologis', 'Captain in Gravis Armour', 'Lieutenant', 'Company Heroes', 'Eradicator Squad', 'Aggressor Squad', 'Wardens of Ultramar', 'Hellblaster Squad', 'Heavy Intercessor Squad', 'Impulsor', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Company Heroes', lead: 'Uriel Ventris' },
          'Eradicator Squad',
          'Heavy Intercessor Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Company Heroes', lead: 'Uriel Ventris' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          'Aggressor Squad',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Company Heroes', lead: 'Uriel Ventris' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          'Wardens of Ultramar',
          'Heavy Intercessor Squad',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Inceptor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'tigurius-librarius': {
      label: 'Librarius Prescience Castle (Tigurius, Sternguard & Terminator Storm)',
      dets: ['Terminator Storm Force', 'Tactical Brethren', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Chief Librarian Tigurius', 'Librarian in Terminator Armour', 'Captain in Terminator Armour', 'Sternguard Veteran Squad', 'Terminator Squad', 'Terminator Assault Squad', 'Victrix Honour Guard', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Sternguard Veteran Squad', lead: 'Chief Librarian Tigurius' },
          'Terminator Squad',
          'Infiltrator Squad'
        ],
        1000: [
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Chief Librarian Tigurius' },
          { name: 'Terminator Squad', lead: 'Librarian in Terminator Armour' },
          'Victrix Honour Guard',
          'Ballistus Dreadnought',
          'Scout Squad'
        ],
        2000: [
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Chief Librarian Tigurius' },
          { name: 'Terminator Squad', mult: 2, lead: 'Captain in Terminator Armour' },
          { name: 'Terminator Assault Squad', lead: 'Librarian in Terminator Armour' },
          { name: 'Victrix Honour Guard', lead: 'Kaius Konorius' },
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 15. WHITE SCARS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('whitescars', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Spearpoint Task Force', match: /^Outrider Squad$/ },
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Outrider Squad' && hasMdOpt(A, 'Thunder hammer')) {
        return { spec: { 'Thunder hammer': 1 } };
      }
      if (u.name === 'Captain on Bike') {
        return { loadout: hasSqOpt(A, 'Thunder Hammer & Relic Shield (+1 W)') };
      }
      if (u.name === 'Chaplain on Bike') {
        return { loadout: hasSqOpt(A, 'Thunder Hammer & Twin Bolt Rifle') };
      }
      if (u.name === 'Captain with Jump Pack') {
        return { loadout: hasSqOpt(A, 'Thunder Hammer & Relic Shield (+1 W)') };
      }
      if (u.name === 'Assault Intercessors with Jump Packs') {
        var specJp = {};
        if (hasMdOpt(A, 'Plasma pistol')) specJp['Plasma pistol'] = mult;
        if (hasMdOpt(A, 'Power fist')) specJp['Power fist'] = 1;
        return { spec: specJp };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('whitescars', 'spearpoint-outriders', {
    'spearpoint-outriders': {
      label: 'Spearpoint Outrider Brotherhood (Suboden Khan, Battleline Bikes & Speeders)',
      dets: ['Spearpoint Task Force', 'Stormlance Task Force', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Suboden Khan', "Kor'sarro Khan", 'Chaplain on Bike', 'Captain on Bike', 'Outrider Squad', 'Invader ATV', 'Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Land Speeder', 'Assault Intercessors with Jump Packs', 'Bladeguard Veteran Squad', 'Impulsor', 'Brutalis Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Outrider Squad', lead: 'Suboden Khan' },
          'Outrider Squad',
          'Assault Intercessor Squad',
          'Land Speeder',
          'Invader ATV'
        ],
        1000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', lead: 'Chaplain on Bike' },
          { name: 'Bladeguard Veteran Squad', lead: "Kor'sarro Khan", transport: 'Impulsor' },
          'Storm Speeder Thunderstrike',
          'Invader ATV',
          'Scout Squad'
        ],
        2000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Outrider Squad', lead: 'Captain on Bike' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: "Kor'sarro Khan", transport: 'Impulsor' },
          'Assault Intercessors with Jump Packs',
          'Brutalis Dreadnought',
          'Storm Speeder Thunderstrike',
          'Storm Speeder Hammerstrike',
          'Land Speeder',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'stormlance-thunder': {
      label: 'Chogorian Stormlance (Triple Outriders, ATVs & Jump Pack Blitz)',
      dets: ['Spearpoint Task Force', 'Stormlance Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Suboden Khan', 'Chaplain on Bike', 'Captain on Bike', 'Captain with Jump Pack', 'Chaplain with Jump Pack', 'Outrider Squad', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs', 'Invader ATV', 'Storm Speeder Thunderstrike', 'Land Speeder', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Outrider Squad', lead: 'Suboden Khan' },
          { name: 'Outrider Squad', lead: 'Chaplain on Bike' },
          'Invader ATV',
          'Scout Squad'
        ],
        1000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Assault Intercessors with Jump Packs', lead: 'Captain with Jump Pack' },
          'Storm Speeder Thunderstrike',
          'Invader ATV',
          'Scout Squad'
        ],
        2000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Outrider Squad', mult: 2, lead: 'Captain on Bike' },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Captain with Jump Pack' },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Chaplain with Jump Pack' },
          'Storm Speeder Thunderstrike',
          'Land Speeder',
          'Invader ATV',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'korsarro-assault-lance': {
      label: "Kor'sarro's Headhunters (Impulsor Bladeguard, Suboden & Tacticus Rush)",
      dets: ['Spearpoint Task Force', 'Tacticus Attack Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ["Kor'sarro Khan", 'Suboden Khan', 'Judiciar', 'Lieutenant', 'Bladeguard Veteran Squad', 'Company Heroes', 'Assault Intercessor Squad', 'Outrider Squad', 'Impulsor', 'Land Raider Redeemer', 'Brutalis Dreadnought', 'Hellblaster Squad', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Bladeguard Veteran Squad', lead: "Kor'sarro Khan", transport: 'Impulsor' },
          { name: 'Outrider Squad', lead: 'Suboden Khan' }
        ],
        1000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: "Kor'sarro Khan", transport: 'Impulsor' },
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          'Assault Intercessor Squad',
          'Brutalis Dreadnought',
          'Scout Squad'
        ],
        2000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: "Kor'sarro Khan", transport: 'Land Raider Redeemer' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Judiciar', transport: 'Impulsor' },
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          'Assault Intercessor Squad',
          'Brutalis Dreadnought',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'chogorian-speeders': {
      label: 'Sky-Hunter Speeder Wing (Thunderstrikes, Hammerstrikes, Inceptors & Bikes)',
      dets: ['Spearpoint Task Force', 'Stormlance Task Force', 'Ironstorm Spearhead'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Suboden Khan', 'Chaplain on Bike', 'Techmarine', 'Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Storm Speeder Hailstrike', 'Land Speeder', 'Inceptor Squad', 'Outrider Squad', 'Invader ATV', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Outrider Squad', lead: 'Suboden Khan' },
          'Storm Speeder Thunderstrike',
          'Storm Speeder Hailstrike'
        ],
        1000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          'Storm Speeder Thunderstrike',
          'Storm Speeder Hammerstrike',
          'Storm Speeder Hailstrike',
          'Land Speeder',
          'Inceptor Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', lead: 'Chaplain on Bike' },
          'Storm Speeder Thunderstrike',
          'Storm Speeder Thunderstrike',
          'Storm Speeder Hammerstrike',
          'Storm Speeder Hammerstrike',
          'Storm Speeder Hailstrike',
          'Land Speeder',
          'Land Speeder',
          { name: 'Inceptor Squad', mult: 2 },
          'Gladiator Lancer',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'lightning-recon': {
      label: 'Steppe Recon & Ambush (Phobos Scouts, Reivers, Warsuits & Outriders)',
      dets: ['Spearpoint Task Force', 'Phobos Shock Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Suboden Khan', "Kor'sarro Khan", 'Captain in Phobos Armour', 'Lieutenant with Combi-weapon', 'Lieutenant in Phobos Armour', 'Outrider Squad', 'Invictor Tactical Warsuit', 'Infiltrator Squad', 'Incursor Squad', 'Reiver Squad', 'Scout Squad', 'Eliminator Squad', 'Storm Speeder Thunderstrike'],
      tiers: {
        500: [
          { name: 'Outrider Squad', lead: 'Suboden Khan' },
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          'Reiver Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Reiver Squad', lead: 'Lieutenant in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Invictor Tactical Warsuit',
          'Storm Speeder Thunderstrike'
        ],
        2000: [
          { name: 'Outrider Squad', mult: 2, lead: 'Suboden Khan' },
          { name: 'Outrider Squad', lead: 'Chaplain on Bike' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: "Kor'sarro Khan", transport: 'Impulsor' },
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Incursor Squad', lead: 'Lieutenant in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Reiver Squad',
          'Invictor Tactical Warsuit',
          'Invictor Tactical Warsuit',
          'Eliminator Squad',
          'Storm Speeder Thunderstrike',
          'Gladiator Lancer',
          'Scout Squad'
        ]
      }
    }
  });


  /* ============================================================================
   * 16. IMPERIAL FISTS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('imperialfists', {
    detachmentConflicts: [
      ['Ceramite Sentinels', "Emperor's Shield"],
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Heavy Intercessor Squad' && hasMdOpt(A, 'Heavy bolter')) {
        return { spec: { 'Heavy bolter': mult } };
      }
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': mult } };
      }
      if (u.name === 'Intercessor Squad') {
        var specInt = {};
        if (hasMdOpt(A, 'Astartes grenade launcher')) specInt['Astartes grenade launcher'] = mult;
        if (hasMdOpt(A, 'Power fist')) specInt['Power fist'] = 1;
        return { spec: specInt };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('imperialfists', 'ceramite-sentinels', {
    'ceramite-sentinels': {
      label: 'Ceramite Sentinels Siege Wall (Tor Garadon, Heavy Intercessors, Eradicators & Lancers)',
      dets: ['Ceramite Sentinels', 'Gravis Siege Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker', 'Pedro Kantor'],
      priority: ['Tor Garadon', 'Apothecary Biologis', 'Captain in Gravis Armour', 'Darnath Lysander', 'Heavy Intercessor Squad', 'Eradicator Squad', 'Aggressor Squad', 'Terminator Squad', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Inceptor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Heavy Intercessor Squad', lead: 'Tor Garadon' },
          'Heavy Intercessor Squad',
          'Ballistus Dreadnought'
        ],
        1000: [
          { name: 'Heavy Intercessor Squad', mult: 2, lead: 'Tor Garadon' },
          { name: 'Eradicator Squad', lead: 'Apothecary Biologis' },
          'Heavy Intercessor Squad',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Scout Squad'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', mult: 2, lead: 'Tor Garadon' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          { name: 'Terminator Squad', lead: 'Darnath Lysander' },
          'Heavy Intercessor Squad',
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ]
      }
    },
    'emperors-shield-terminators': {
      label: "Emperor's Shield 1st Company (Darnath Lysander, Assault Terminators & Land Raider)",
      dets: ["Emperor's Shield", 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker', 'Pedro Kantor'],
      priority: ['Darnath Lysander', 'Chaplain in Terminator Armour', 'Captain in Terminator Armour', 'Librarian in Terminator Armour', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Heavy Intercessor Squad', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Terminator Assault Squad', lead: 'Darnath Lysander' },
          'Bladeguard Veteran Squad'
        ],
        1000: [
          { name: 'Terminator Assault Squad', lead: 'Darnath Lysander' },
          { name: 'Terminator Squad', lead: 'Librarian in Terminator Armour' },
          'Sternguard Veteran Squad',
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Terminator Assault Squad', lead: 'Darnath Lysander', transport: 'Land Raider Redeemer' },
          { name: 'Terminator Squad', mult: 2, lead: 'Captain in Terminator Armour' },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          'Sternguard Veteran Squad',
          'Heavy Intercessor Squad',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'crimson-fists-kantor': {
      label: "Crimson Fists Rynn's World Veterans (Pedro Kantor, Sternguard & Redemptors)",
      dets: ['Ceramite Sentinels', 'Tacticus Firestorm Force', 'Tactical Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker', 'Darnath Lysander', 'Tor Garadon'],
      priority: ['Pedro Kantor', 'Lieutenant', 'Captain', 'Judiciar', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Hellblaster Squad', 'Intercessor Squad', 'Impulsor', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Sternguard Veteran Squad', lead: 'Pedro Kantor' },
          'Intercessor Squad',
          'Redemptor Dreadnought'
        ],
        1000: [
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Pedro Kantor' },
          { name: 'Bladeguard Veteran Squad', lead: 'Judiciar', transport: 'Impulsor' },
          'Intercessor Squad',
          'Redemptor Dreadnought',
          'Scout Squad'
        ],
        2000: [
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Pedro Kantor' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Judiciar', transport: 'Impulsor' },
          'Sternguard Veteran Squad',
          'Intercessor Squad',
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Inceptor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'dornian-gravis-breach': {
      label: 'Dornian Gravis Linebreakers (Tor Garadon, Aggressors, Biologis & Centurions)',
      dets: ['Ceramite Sentinels', 'Gravis Linebreaker Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker', 'Pedro Kantor'],
      priority: ['Tor Garadon', 'Apothecary Biologis', 'Captain in Gravis Armour', 'Aggressor Squad', 'Eradicator Squad', 'Heavy Intercessor Squad', 'Centurion Devastator Squad', 'Centurion Assault Squad', 'Land Raider Redeemer', 'Inceptor Squad', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Aggressor Squad', lead: 'Tor Garadon' },
          'Heavy Intercessor Squad',
          'Eradicator Squad'
        ],
        1000: [
          { name: 'Aggressor Squad', mult: 2, lead: 'Tor Garadon' },
          { name: 'Eradicator Squad', lead: 'Apothecary Biologis' },
          'Heavy Intercessor Squad',
          'Centurion Devastator Squad',
          'Inceptor Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aggressor Squad', mult: 2, lead: 'Tor Garadon', transport: 'Land Raider Redeemer' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          { name: 'Heavy Intercessor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          'Heavy Intercessor Squad',
          'Centurion Devastator Squad',
          'Inceptor Squad',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'fortress-dreadnought-anvil': {
      label: 'Praetorian Armoured Anvil (Ballistus, Vindicators, Lancers & Techmarines)',
      dets: ['Ceramite Sentinels', 'Ironstorm Spearhead', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker', 'Pedro Kantor'],
      priority: ['Tor Garadon', 'Techmarine', 'Heavy Intercessor Squad', 'Vindicator', 'Gladiator Lancer', 'Redemptor Dreadnought', 'Ballistus Dreadnought', 'Whirlwind', 'Firestrike Servo-turrets', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Techmarine', solo: true },
          'Heavy Intercessor Squad',
          'Vindicator',
          'Ballistus Dreadnought'
        ],
        1000: [
          { name: 'Heavy Intercessor Squad', lead: 'Tor Garadon' },
          { name: 'Techmarine', solo: true },
          'Vindicator',
          'Gladiator Lancer',
          'Redemptor Dreadnought',
          'Ballistus Dreadnought'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', lead: 'Tor Garadon' },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Vindicator',
          'Vindicator',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Ballistus Dreadnought',
          'Heavy Intercessor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 17. IRON HANDS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('ironhands', {
    detachmentConflicts: [
      ["Medusa's Wrath", 'Hammer of Avernii'],
      ["Medusa's Wrath", 'Ironstorm Spearhead'],
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Iron Father Feirros',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Heavy Intercessor Squad' && hasMdOpt(A, 'Heavy bolter')) {
        return { spec: { 'Heavy bolter': mult } };
      }
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': mult } };
      }
      if (u.name === 'Inceptor Squad' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Plasma Exterminators (Supercharge)') };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('ironhands', 'medusas-wrath-armour', {
    'medusas-wrath-armour': {
      label: "Medusa's Wrath Armoured Spearhead (Feirros, Redemptors, Lancers & Executioner)",
      dets: ["Medusa's Wrath", 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Iron Father Feirros', 'Techmarine', 'Caanok Var', 'Heavy Intercessor Squad', 'Repulsor Executioner', 'Gladiator Lancer', 'Gladiator Reaper', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Eradicator Squad', 'Inceptor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          'Gladiator Lancer'
        ],
        1000: [
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          { name: 'Techmarine', solo: true },
          'Repulsor Executioner',
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Scout Squad'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Repulsor Executioner',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Gladiator Reaper',
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Inceptor Squad',
          'Infiltrator Squad'
        ]
      }
    },
    'hammer-of-avernii': {
      label: 'Hammer of Avernii Clan Veterans (Caanok Var, Terminators & Brutalis Dreadnoughts)',
      dets: ['Hammer of Avernii', 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Caanok Var', 'Iron Father Feirros', 'Chaplain in Terminator Armour', 'Librarian in Terminator Armour', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Heavy Intercessor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Terminator Squad', lead: 'Caanok Var' },
          'Ballistus Dreadnought',
          'Scout Squad'
        ],
        1000: [
          { name: 'Terminator Assault Squad', lead: 'Caanok Var' },
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          'Terminator Squad',
          'Redemptor Dreadnought',
          'Scout Squad'
        ],
        2000: [
          { name: 'Terminator Assault Squad', lead: 'Caanok Var', transport: 'Land Raider Redeemer' },
          { name: 'Terminator Squad', mult: 2, lead: 'Librarian in Terminator Armour' },
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'iron-father-gravis': {
      label: 'Gorgon Gravis Phalanx (Feirros, Heavy Intercessors, Eradicators & Aggressors)',
      dets: ["Medusa's Wrath", 'Gravis Linebreaker Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Iron Father Feirros', 'Apothecary Biologis', 'Captain in Gravis Armour', 'Techmarine', 'Heavy Intercessor Squad', 'Eradicator Squad', 'Aggressor Squad', 'Inceptor Squad', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          'Eradicator Squad',
          'Aggressor Squad'
        ],
        1000: [
          { name: 'Heavy Intercessor Squad', mult: 2, lead: 'Iron Father Feirros' },
          { name: 'Eradicator Squad', lead: 'Apothecary Biologis' },
          'Aggressor Squad',
          'Redemptor Dreadnought',
          'Gladiator Lancer'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', mult: 2, lead: 'Iron Father Feirros' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          { name: 'Techmarine', solo: true },
          'Heavy Intercessor Squad',
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Inceptor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'march-of-the-ancients': {
      label: 'March of the Ancients Dreadnought Wall (Redemptor, Brutalis, Ballistus & Techmarines)',
      dets: ["Medusa's Wrath", 'Ironclad Champions'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Iron Father Feirros', 'Techmarine', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Dreadnought', 'Dreadnought', 'Heavy Intercessor Squad', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Ballistus Dreadnought',
          'Scout Squad'
        ],
        1000: [
          { name: 'Iron Father Feirros', solo: true },
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Dreadnought',
          'Heavy Intercessor Squad'
        ],
        2000: [
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Ballistus Dreadnought',
          'Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'cogitated-firestorm': {
      label: 'Cogitated Mechanised Firestorm (Caanok Var, Impulsor Hellblasters & Gladiators)',
      dets: ['Hammer of Avernii', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Caanok Var', 'Iron Father Feirros', 'Lieutenant', 'Techmarine', 'Terminator Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Impulsor', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Hellblaster Squad', lead: 'Lieutenant', transport: 'Impulsor' },
          { name: 'Techmarine', solo: true },
          'Ballistus Dreadnought'
        ],
        1000: [
          { name: 'Terminator Squad', lead: 'Caanok Var' },
          { name: 'Hellblaster Squad', lead: 'Lieutenant', transport: 'Impulsor' },
          { name: 'Techmarine', solo: true },
          'Gladiator Lancer',
          'Redemptor Dreadnought'
        ],
        2000: [
          { name: 'Terminator Squad', mult: 2, lead: 'Caanok Var' },
          { name: 'Heavy Intercessor Squad', lead: 'Iron Father Feirros' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          { name: 'Sternguard Veteran Squad', transport: 'Impulsor' },
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ]
      }
    }
  });


  /* ============================================================================
   * 18. SALAMANDERS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('salamanders', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Sternguard Veteran Squad' && hasMdOpt(A, 'Pyrecannon')) {
        return { spec: { 'Pyrecannon': mult } };
      }
      if (u.name === 'Assault Intercessor Squad' && hasMdOpt(A, 'Thunder hammer')) {
        return { spec: { 'Thunder hammer': 1 } };
      }
      if (u.name === 'Redemptor Dreadnought' && hasMdOpt(A, 'Heavy flamer')) {
        return { spec: { 'Heavy flamer': 1 } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('salamanders', 'forgefathers-seekers', {
    'forgefathers-seekers': {
      label: "Forgefather's Seekers Pyroclast Host (Vulkan He'stan, Adrax, Infernus & Eradicators)",
      dets: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ["Vulkan He'stan", 'Adrax Agatone', 'Apothecary Biologis', 'Infernus Squad', 'Eradicator Squad', 'Bladeguard Veteran Squad', 'Aggressor Squad', 'Company Heroes', 'Land Raider Redeemer', 'Impulsor', 'Gladiator Lancer', 'Invader ATV', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Infernus Squad', lead: "Vulkan He'stan" },
          'Eradicator Squad',
          'Assault Intercessor Squad',
          'Invader ATV'
        ],
        1000: [
          { name: 'Infernus Squad', mult: 2, lead: "Vulkan He'stan" },
          { name: 'Bladeguard Veteran Squad', lead: 'Adrax Agatone', transport: 'Impulsor' },
          'Eradicator Squad',
          'Gladiator Lancer',
          'Invader ATV'
        ],
        2000: [
          { name: 'Infernus Squad', mult: 2, lead: "Vulkan He'stan" },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Adrax Agatone', transport: 'Land Raider Redeemer' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          'Aggressor Squad',
          'Infernus Squad',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'redeemer-anvil-assault': {
      label: 'Nocturne Land Raider Redeemer Anvil (Adrax Bladeguard, Aggressors & Redeemer)',
      dets: ["Forgefather's Seekers", 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Adrax Agatone', "Vulkan He'stan", 'Captain in Gravis Armour', 'Bladeguard Veteran Squad', 'Aggressor Squad', 'Infernus Squad', 'Eradicator Squad', 'Land Raider Redeemer', 'Impulsor', 'Brutalis Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Bladeguard Veteran Squad', lead: 'Adrax Agatone', transport: 'Impulsor' },
          'Infernus Squad',
          'Eradicator Squad'
        ],
        1000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Adrax Agatone', transport: 'Land Raider Redeemer' },
          { name: 'Infernus Squad', lead: "Vulkan He'stan" },
          'Eradicator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Adrax Agatone', transport: 'Land Raider Redeemer' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour', transport: 'Land Raider Redeemer' },
          { name: 'Infernus Squad', mult: 2, lead: "Vulkan He'stan" },
          'Eradicator Squad',
          'Brutalis Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'eradicator-melta-wall': {
      label: 'Promethium Melta Linebreakers (Vulkan, Double Eradicators, ATVs & Valiant)',
      dets: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ["Vulkan He'stan", 'Apothecary Biologis', 'Captain in Gravis Armour', 'Eradicator Squad', 'Aggressor Squad', 'Company Heroes', 'Heavy Intercessor Squad', 'Gladiator Valiant', 'Gladiator Lancer', 'Repulsor', 'Invader ATV', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Eradicator Squad', lead: "Vulkan He'stan" },
          'Heavy Intercessor Squad',
          'Invader ATV',
          'Scout Squad'
        ],
        1000: [
          { name: 'Company Heroes', lead: "Vulkan He'stan" },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          'Eradicator Squad',
          'Gladiator Valiant',
          'Invader ATV',
          'Scout Squad'
        ],
        2000: [
          { name: 'Company Heroes', lead: "Vulkan He'stan" },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis', transport: 'Repulsor' },
          { name: 'Aggressor Squad', mult: 2, lead: 'Captain in Gravis Armour' },
          'Eradicator Squad',
          'Heavy Intercessor Squad',
          'Gladiator Valiant',
          'Gladiator Lancer',
          'Invader ATV',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'pyroclast-drop-assault': {
      label: 'Drop Pod & Impulsor Pyroclast Blitz (Infernus Squads, Warsuits & Hammerstrikes)',
      dets: ["Forgefather's Seekers", 'Gauntlet Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ["Vulkan He'stan", 'Adrax Agatone', 'Infernus Squad', 'Bladeguard Veteran Squad', 'Eradicator Squad', 'Drop Pod', 'Impulsor', 'Invictor Tactical Warsuit', 'Storm Speeder Hammerstrike', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Infernus Squad', lead: "Vulkan He'stan", transport: 'Drop Pod' },
          'Infernus Squad'
        ],
        1000: [
          { name: 'Infernus Squad', mult: 2, lead: "Vulkan He'stan" },
          { name: 'Infernus Squad', lead: 'Adrax Agatone', transport: 'Impulsor' },
          'Eradicator Squad',
          'Invictor Tactical Warsuit',
          'Storm Speeder Hammerstrike'
        ],
        2000: [
          { name: 'Infernus Squad', mult: 2, transport: 'Drop Pod' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Adrax Agatone', transport: 'Impulsor' },
          { name: 'Infernus Squad', lead: "Vulkan He'stan", transport: 'Impulsor' },
          { name: 'Eradicator Squad', mult: 2 },
          'Invictor Tactical Warsuit',
          'Invictor Tactical Warsuit',
          'Storm Speeder Hammerstrike',
          'Storm Speeder Hammerstrike',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'drakescale-terminators': {
      label: 'Firedrake Terminator & Brutalis Hammer (Assault Terminators, Brutalis & Vulkan)',
      dets: ["Forgefather's Seekers", 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ["Vulkan He'stan", 'Adrax Agatone', 'Chaplain in Terminator Armour', 'Captain in Terminator Armour', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Brutalis Dreadnought', 'Infernus Squad', 'Eradicator Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Infernus Squad', lead: "Vulkan He'stan" },
          'Terminator Assault Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          { name: 'Infernus Squad', lead: "Vulkan He'stan" },
          'Brutalis Dreadnought',
          'Eradicator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour', transport: 'Land Raider Redeemer' },
          { name: 'Terminator Squad', lead: 'Captain in Terminator Armour' },
          { name: 'Infernus Squad', mult: 2, lead: "Vulkan He'stan" },
          { name: 'Bladeguard Veteran Squad', lead: 'Adrax Agatone' },
          'Brutalis Dreadnought',
          'Eradicator Squad',
          'Eradicator Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 19. RAVEN GUARD TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('ravenguard', {
    detachmentConflicts: [
      ['Shadowmark Talon', 'Phobos Shadow Force'],
      ['Shadowmark Talon', 'Phobos Shock Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Aethon Shaan',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Captain with Jump Pack') {
        return { loadout: hasSqOpt(A, 'Thunder Hammer & Relic Shield (+1 W)') };
      }
      if (u.name === 'Assault Intercessors with Jump Packs') {
        var specJp = {};
        if (hasMdOpt(A, 'Plasma pistol')) specJp['Plasma pistol'] = mult;
        if (hasMdOpt(A, 'Power fist')) specJp['Power fist'] = 1;
        return { spec: specJp };
      }
      if (u.name === 'Inceptor Squad' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Plasma Exterminators (Supercharge)') };
      }
      if (u.name === 'Eliminator Squad' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Las Fusils (Anti-Tank)') };
      }
      if (u.name === 'Eradicator Squad' && hasMdOpt(A, 'Multi-melta')) {
        return { spec: { 'Multi-melta': mult } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('ravenguard', 'shadowmark-talon', {
    'shadowmark-talon': {
      label: 'Shadowmark Talon Guerrilla Host (Aethon Shaan, Kayvaan Shrike, VanVets & Inceptors)',
      dets: ['Shadowmark Talon', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Aethon Shaan', 'Kayvaan Shrike', 'Lieutenant with Combi-weapon', 'Librarian in Phobos Armour', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Inceptor Squad', 'Infiltrator Squad', 'Incursor Squad', 'Eliminator Squad', 'Invictor Tactical Warsuit', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Assault Intercessors with Jump Packs', lead: 'Kayvaan Shrike' },
          'Infiltrator Squad',
          'Eliminator Squad'
        ],
        1000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Inceptor Squad',
          'Infiltrator Squad',
          'Gladiator Lancer',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          { name: 'Eliminator Squad', lead: 'Librarian in Phobos Armour' },
          { name: 'Inceptor Squad', mult: 2 },
          'Assault Intercessors with Jump Packs',
          'Infiltrator Squad',
          'Incursor Squad',
          'Invictor Tactical Warsuit',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Scout Squad'
        ]
      }
    },
    'trifold-jump-assault': {
      label: 'Ravenspire Jump Pack Wing (Shaan, Shrike, Jump Captains & Double Vanguard Vets)',
      dets: ['Shadowmark Talon', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Aethon Shaan', 'Kayvaan Shrike', 'Captain with Jump Pack', 'Chaplain with Jump Pack', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Inceptor Squad', 'Storm Speeder Thunderstrike', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Vanguard Veteran Squad with Jump Packs', lead: 'Kayvaan Shrike' },
          'Assault Intercessors with Jump Packs',
          'Inceptor Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Captain with Jump Pack' },
          'Inceptor Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Chaplain with Jump Pack' },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Captain with Jump Pack' },
          { name: 'Inceptor Squad', mult: 2 },
          'Assault Intercessors with Jump Packs',
          'Storm Speeder Thunderstrike',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'mor-deythan-snipers': {
      label: 'Deliverance Shadow Ambush (Eliminators, Infiltrators, Warsuits & Lancers)',
      dets: ['Shadowmark Talon', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Aethon Shaan', 'Kayvaan Shrike', 'Captain in Phobos Armour', 'Librarian in Phobos Armour', 'Lieutenant in Phobos Armour', 'Lieutenant with Combi-weapon', 'Eliminator Squad', 'Infiltrator Squad', 'Incursor Squad', 'Reiver Squad', 'Invictor Tactical Warsuit', 'Suppressor Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          'Eliminator Squad',
          'Eliminator Squad',
          'Invictor Tactical Warsuit'
        ],
        1000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Eliminator Squad', lead: 'Librarian in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Eliminator Squad',
          'Invictor Tactical Warsuit',
          'Gladiator Lancer',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Infiltrator Squad', lead: 'Captain in Phobos Armour' },
          { name: 'Eliminator Squad', lead: 'Librarian in Phobos Armour' },
          { name: 'Incursor Squad', lead: 'Lieutenant in Phobos Armour' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          'Eliminator Squad',
          'Eliminator Squad',
          'Reiver Squad',
          'Invictor Tactical Warsuit',
          'Invictor Tactical Warsuit',
          'Gladiator Lancer',
          'Gladiator Lancer',
          'Ballistus Dreadnought'
        ]
      }
    },
    'darkwing-dread-ambush': {
      label: 'Shadowclad Dreadnought Talon (Shaan, Stealth Redemptors, Brutalis & Inceptors)',
      dets: ['Shadowmark Talon', 'Ironclad Champions'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Aethon Shaan', 'Kayvaan Shrike', 'Techmarine', 'Lieutenant with Combi-weapon', 'Vanguard Veteran Squad with Jump Packs', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Invictor Tactical Warsuit', 'Inceptor Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Aethon Shaan', solo: true },
          'Brutalis Dreadnought',
          'Invictor Tactical Warsuit',
          'Scout Squad'
        ],
        1000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', lead: 'Kayvaan Shrike' },
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Vanguard Veteran Squad with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          { name: 'Techmarine', solo: true },
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Invictor Tactical Warsuit',
          'Inceptor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'blackwing-drop-strike': {
      label: 'Into Darkness Reserves Strike (Shaan, Plasma Inceptors, Eradicators & Sternguard)',
      dets: ['Shadowmark Talon', 'Tacticus Firestorm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Aethon Shaan', 'Kayvaan Shrike', 'Apothecary Biologis', 'Lieutenant', 'Lieutenant with Combi-weapon', 'Inceptor Squad', 'Eradicator Squad', 'Sternguard Veteran Squad', 'Hellblaster Squad', 'Assault Intercessors with Jump Packs', 'Gladiator Lancer', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Aethon Shaan', solo: true },
          'Inceptor Squad',
          'Eradicator Squad',
          'Sternguard Veteran Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Assault Intercessors with Jump Packs', lead: 'Kayvaan Shrike' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          'Inceptor Squad',
          'Sternguard Veteran Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Aethon Shaan', solo: true },
          { name: 'Assault Intercessors with Jump Packs', mult: 2, lead: 'Kayvaan Shrike' },
          { name: 'Eradicator Squad', mult: 2, lead: 'Apothecary Biologis' },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Lieutenant' },
          { name: 'Lieutenant with Combi-weapon', solo: true },
          { name: 'Inceptor Squad', mult: 2 },
          { name: 'Sternguard Veteran Squad', mult: 2 },
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    }
  });


  /* ============================================================================
   * 20. BLOOD ANGELS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('bloodangels', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Chief Librarian Mephiston',
      'The Sanguinor',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Sanguinary Guard' && hasMdOpt(A, 'Inferno pistol')) {
        return { spec: { 'Inferno pistol': mult } };
      }
      if (u.name === 'Death Company Marines with Jump Packs') {
        var specDcJp = {};
        if (hasMdOpt(A, 'Eviscerator')) specDcJp['Eviscerator'] = mult;
        if (hasMdOpt(A, 'Power fist')) specDcJp['Power fist'] = 2 * mult;
        if (hasMdOpt(A, 'Plasma pistol')) specDcJp['Plasma pistol'] = mult;
        return { spec: specDcJp };
      }
      if (u.name === 'Death Company Marines') {
        var specDc = {};
        if (hasMdOpt(A, 'Eviscerator')) specDc['Eviscerator'] = mult;
        if (hasMdOpt(A, 'Power fist')) specDc['Power fist'] = mult;
        return { spec: specDc };
      }
      if (u.name === 'Assault Intercessor Squad' && hasMdOpt(A, 'Power fist')) {
        return { spec: { 'Power fist': 1 } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('bloodangels', 'angelic-inheritors', {
    'angelic-inheritors': {
      label: 'Angelic Inheritors (Dante, Mephiston, Sanguinary Guard & Character Scalpels)',
      dets: ['Angelic Inheritors'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Commander Dante', 'Chief Librarian Mephiston', 'The Sanguinor', 'Blood Angels Captain', 'Sanguinary Priest', 'Captain with Jump Pack', 'Sanguinary Guard', 'Assault Intercessor Squad', 'Bladeguard Veteran Squad', 'Impulsor', 'Baal Predator', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Sanguinary Guard', lead: 'Commander Dante' },
          { name: 'Assault Intercessor Squad', lead: 'Sanguinary Priest' },
          'Scout Squad'
        ],
        1000: [
          { name: 'Sanguinary Guard', lead: 'Commander Dante' },
          { name: 'Chief Librarian Mephiston', solo: true },
          { name: 'Assault Intercessor Squad', lead: 'Sanguinary Priest', transport: 'Impulsor' },
          'Baal Predator',
          'Gladiator Lancer'
        ],
        2000: [
          { name: 'Sanguinary Guard', mult: 2, lead: 'Commander Dante' },
          { name: 'Sanguinary Guard', lead: 'Captain with Jump Pack' },
          { name: 'Chief Librarian Mephiston', solo: true },
          { name: 'The Sanguinor', solo: true },
          { name: 'Assault Intercessor Squad', lead: 'Blood Angels Captain', transport: 'Impulsor' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Sanguinary Priest', transport: 'Impulsor' },
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'encarmine-speartip': {
      label: 'Encarmine Speartip (Dante, Double Sanguinary Guard & Baal Predators)',
      dets: ['Encarmine Speartip', 'Assault Brethren', 'Tacticus Attack Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Commander Dante', 'Captain with Jump Pack', 'The Sanguinor', 'Blood Angels Captain', 'Sanguinary Guard', 'Assault Intercessors with Jump Packs', 'Baal Predator', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Sanguinary Guard', lead: 'Commander Dante' },
          'Baal Predator',
          'Assault Intercessor Squad'
        ],
        1000: [
          { name: 'Sanguinary Guard', mult: 2, lead: 'Commander Dante' },
          { name: 'Sanguinary Guard', lead: 'Captain with Jump Pack' },
          'Baal Predator',
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Sanguinary Guard', mult: 2, lead: 'Commander Dante' },
          { name: 'Sanguinary Guard', mult: 2, lead: 'Captain with Jump Pack' },
          { name: 'The Sanguinor', solo: true },
          { name: 'Assault Intercessors with Jump Packs', mult: 2 },
          'Baal Predator',
          'Baal Predator',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Inceptor Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'wrath-of-the-doomed': {
      label: 'Wrath of the Doomed (Lemartes, Astorath & Jump Death Company Horde)',
      dets: ['Wrath of the Doomed', 'Assault Brethren', 'Ironclad Champions'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Lemartes', 'Astorath', 'Death Company Captain with Jump Pack', 'Death Company Captain', 'Chaplain', 'Death Company Marines with Jump Packs', 'Death Company Marines', 'Death Company Dreadnought', 'Baal Predator', 'Impulsor', 'Gladiator Lancer', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Death Company Marines with Jump Packs', lead: 'Lemartes' },
          'Death Company Dreadnought',
          'Death Company Marines'
        ],
        1000: [
          { name: 'Death Company Marines with Jump Packs', mult: 2, lead: 'Lemartes' },
          { name: 'Death Company Marines with Jump Packs', lead: 'Astorath' },
          'Death Company Dreadnought',
          'Baal Predator',
          'Scout Squad'
        ],
        2000: [
          { name: 'Death Company Marines with Jump Packs', mult: 2, lead: 'Lemartes' },
          { name: 'Death Company Marines with Jump Packs', mult: 2, lead: 'Astorath' },
          { name: 'Death Company Marines with Jump Packs', lead: 'Death Company Captain with Jump Pack' },
          { name: 'Death Company Marines', lead: 'Death Company Captain', transport: 'Impulsor' },
          'Death Company Dreadnought',
          'Death Company Dreadnought',
          'Baal Predator',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'baal-flamestorm': {
      label: 'Baal Flamestorm Spearhead (Baal Predators, Impulsor Bladeguard & Sanguinary Priest)',
      dets: ['Encarmine Speartip', 'Gauntlet Task Force', 'Ironstorm Spearhead'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Blood Angels Captain', 'Sanguinary Priest', 'Commander Dante', 'Judiciar', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Sanguinary Guard', 'Baal Predator', 'Impulsor', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Bladeguard Veteran Squad', lead: 'Sanguinary Priest', transport: 'Impulsor' },
          'Baal Predator',
          'Assault Intercessor Squad'
        ],
        1000: [
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Sanguinary Priest', transport: 'Impulsor' },
          { name: 'Assault Intercessor Squad', lead: 'Blood Angels Captain', transport: 'Impulsor' },
          'Baal Predator',
          'Baal Predator'
        ],
        2000: [
          { name: 'Sanguinary Guard', mult: 2, lead: 'Commander Dante' },
          { name: 'Bladeguard Veteran Squad', mult: 2, lead: 'Sanguinary Priest', transport: 'Impulsor' },
          { name: 'Assault Intercessor Squad', lead: 'Blood Angels Captain', transport: 'Impulsor' },
          { name: 'Bladeguard Veteran Squad', lead: 'Judiciar', transport: 'Impulsor' },
          'Baal Predator',
          'Baal Predator',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'crimson-terminators': {
      label: '1st Company Archangels (Mephiston, Sanguinor, Assault Terminators & Land Raider)',
      dets: ['Terminator Storm Force', 'Assault Brethren', 'Encarmine Speartip'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Chief Librarian Mephiston', 'The Sanguinor', 'Commander Dante', 'Chaplain in Terminator Armour', 'Captain in Terminator Armour', 'Terminator Assault Squad', 'Terminator Squad', 'Sanguinary Guard', 'Land Raider Redeemer', 'Baal Predator', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Chief Librarian Mephiston', solo: true },
          'Terminator Assault Squad',
          'Baal Predator'
        ],
        1000: [
          { name: 'Chief Librarian Mephiston', solo: true },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          { name: 'Sanguinary Guard', lead: 'Commander Dante' },
          'Baal Predator',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Chief Librarian Mephiston', solo: true },
          { name: 'The Sanguinor', solo: true },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour', transport: 'Land Raider Redeemer' },
          { name: 'Terminator Squad', lead: 'Captain in Terminator Armour' },
          { name: 'Sanguinary Guard', mult: 2, lead: 'Commander Dante' },
          'Baal Predator',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    }
  });

  /* ============================================================================
   * 21. DARK ANGELS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('darkangels', {
    detachmentConflicts: [
      ['Wrath of the Rock', 'Terminator Storm Force'],
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Darkflight Pursuit', match: /^Outrider Squad$/ },
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad|Deathwing Terminator Squad)$/ }
    ],
    standaloneUnits: [
      "Lion El'Jonson",
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Deathwing Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': mult } };
      }
      if (u.name === 'Outrider Squad' && hasMdOpt(A, 'Thunder hammer')) {
        return { spec: { 'Thunder hammer': 1 } };
      }
      if (u.name === 'Intercessor Squad') {
        var specInt = {};
        if (hasMdOpt(A, 'Astartes grenade launcher')) specInt['Astartes grenade launcher'] = mult;
        if (hasMdOpt(A, 'Power fist')) specInt['Power fist'] = 1;
        return { spec: specInt };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('darkangels', 'wrath-of-the-rock', {
    'wrath-of-the-rock': {
      label: "Wrath of the Rock (Lion El'Jonson, Azrael, Deathwing Knights & Companions)",
      dets: ['Wrath of the Rock', 'Inner Circle Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Nephilim Jetfighter', 'Ravenwing Dark Talon', 'Hammerfall Bunker'],
      priority: ["Lion El'Jonson", 'Azrael', 'Judiciar', 'Lieutenant with Combi-weapon', 'Deathwing Knights', 'Inner Circle Companions', 'Hellblaster Squad', 'Deathwing Terminator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Inner Circle Companions', lead: 'Azrael' },
          'Deathwing Knights'
        ],
        1000: [
          { name: 'Inner Circle Companions', mult: 2, lead: 'Azrael' },
          'Deathwing Knights',
          'Deathwing Knights',
          'Scout Squad',
          'Infiltrator Squad'
        ],
        2000: [
          { name: "Lion El'Jonson", solo: true },
          { name: 'Hellblaster Squad', mult: 2, lead: 'Azrael' },
          { name: 'Inner Circle Companions', mult: 2, lead: 'Judiciar', transport: 'Impulsor' },
          'Deathwing Knights',
          'Deathwing Knights',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Scout Squad'
        ]
      }
    },
    'inner-circle-deathwing': {
      label: 'Inner Circle Deathwing Anvil (Belial, Double Deathwing Knights & Terminators)',
      dets: ['Wrath of the Rock', 'Inner Circle Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Nephilim Jetfighter', 'Ravenwing Dark Talon', 'Hammerfall Bunker'],
      priority: ['Belial', 'Chaplain in Terminator Armour', 'Librarian in Terminator Armour', 'Azrael', 'Deathwing Knights', 'Deathwing Terminator Squad', 'Inner Circle Companions', 'Land Raider', 'Redemptor Dreadnought', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Deathwing Knights', lead: 'Belial' },
          'Inner Circle Companions'
        ],
        1000: [
          { name: 'Deathwing Knights', lead: 'Belial' },
          { name: 'Deathwing Terminator Squad', lead: 'Librarian in Terminator Armour' },
          'Deathwing Knights'
        ],
        2000: [
          { name: 'Deathwing Knights', lead: 'Belial', transport: 'Land Raider' },
          { name: 'Deathwing Knights', lead: 'Chaplain in Terminator Armour' },
          { name: 'Deathwing Terminator Squad', mult: 2, lead: 'Librarian in Terminator Armour' },
          { name: 'Inner Circle Companions', mult: 2, lead: 'Azrael' },
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ]
      }
    },
    'darkflight-ravenwing': {
      label: 'Darkflight Ravenwing Pursuit (Sammael, Black Knights, Outriders & Vengeance)',
      dets: ['Darkflight Pursuit', 'Stormlance Task Force', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Sammael', 'Ravenwing Command Squad', 'Chaplain on Bike', 'Ravenwing Black Knights', 'Outrider Squad', 'Land Speeder Vengeance', 'Ravenwing Darkshroud', 'Storm Speeder Thunderstrike', 'Invader ATV', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Ravenwing Black Knights', lead: 'Sammael' },
          'Outrider Squad',
          'Land Speeder Vengeance'
        ],
        1000: [
          { name: 'Ravenwing Black Knights', mult: 2, lead: 'Sammael' },
          { name: 'Ravenwing Black Knights', mult: 2, lead: 'Ravenwing Command Squad' },
          'Outrider Squad',
          'Land Speeder Vengeance',
          'Ravenwing Darkshroud'
        ],
        2000: [
          { name: 'Ravenwing Black Knights', mult: 2, lead: 'Sammael' },
          { name: 'Ravenwing Black Knights', mult: 2, lead: 'Ravenwing Command Squad' },
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          'Outrider Squad',
          'Land Speeder Vengeance',
          'Land Speeder Vengeance',
          'Ravenwing Darkshroud',
          'Storm Speeder Thunderstrike',
          'Storm Speeder Thunderstrike',
          'Invader ATV',
          'Invader ATV',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'azrael-hellblaster-castle': {
      label: 'Unforgiven Plasma Castle (Azrael Hellblasters, Darkshroud & Companions)',
      dets: ['Wrath of the Rock', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Nephilim Jetfighter', 'Ravenwing Dark Talon', 'Hammerfall Bunker'],
      priority: ['Azrael', 'Ezekiel', 'Lazarus', 'Lieutenant', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Inner Circle Companions', 'Deathwing Knights', 'Ravenwing Darkshroud', 'Land Speeder Vengeance', 'Redemptor Dreadnought', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Hellblaster Squad', lead: 'Azrael' },
          'Ravenwing Darkshroud',
          'Inner Circle Companions'
        ],
        1000: [
          { name: 'Hellblaster Squad', mult: 2, lead: 'Azrael' },
          { name: 'Inner Circle Companions', lead: 'Lazarus' },
          'Ravenwing Darkshroud',
          'Land Speeder Vengeance',
          'Infiltrator Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Hellblaster Squad', mult: 2, lead: 'Azrael' },
          { name: 'Inner Circle Companions', mult: 2, lead: 'Ezekiel' },
          { name: 'Sternguard Veteran Squad', mult: 2, lead: 'Lazarus' },
          'Deathwing Knights',
          'Ravenwing Darkshroud',
          'Land Speeder Vengeance',
          'Redemptor Dreadnought',
          'Ballistus Dreadnought',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'lion-blade-vanguard': {
      label: "First Legion Primarch Spearhead (Lion El'Jonson, Asmodai, Companions & Land Raider)",
      dets: ['Inner Circle Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Nephilim Jetfighter', 'Ravenwing Dark Talon', 'Hammerfall Bunker'],
      priority: ["Lion El'Jonson", 'Asmodai', 'Ezekiel', 'Azrael', 'Lieutenant with Combi-weapon', 'Inner Circle Companions', 'Deathwing Knights', 'Land Raider Redeemer', 'Impulsor', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Inner Circle Companions', mult: 2, lead: 'Asmodai' },
          { name: 'Inner Circle Companions', lead: 'Lazarus' },
          'Scout Squad'
        ],
        1000: [
          { name: "Lion El'Jonson", solo: true },
          { name: 'Inner Circle Companions', lead: 'Asmodai', transport: 'Impulsor' },
          'Deathwing Knights',
          'Scout Squad'
        ],
        2000: [
          { name: "Lion El'Jonson", solo: true },
          { name: 'Inner Circle Companions', mult: 2, lead: 'Asmodai', transport: 'Impulsor' },
          { name: 'Inner Circle Companions', mult: 2, lead: 'Ezekiel', transport: 'Impulsor' },
          { name: 'Deathwing Knights', transport: 'Land Raider Redeemer' },
          'Deathwing Knights',
          'Scout Squad'
        ]
      }
    }
  });


  /* ============================================================================
   * 22. SPACE WOLVES TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('spacewolves', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad|Wolf Guard Terminators)$/ }
    ],
    standaloneUnits: [
      'Bjorn the Fell-Handed',
      'Murderfang',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Blood Claws' && hasMdOpt(A, 'Power fist')) {
        return { spec: { 'Power fist': 1 } };
      }
      if (u.name === 'Grey Hunters') {
        var specGh = {};
        if (hasMdOpt(A, 'Plasma gun (Supercharge)')) specGh['Plasma gun (Supercharge)'] = mult;
        if (hasMdOpt(A, 'Power fist')) specGh['Power fist'] = 1;
        return { spec: specGh };
      }
      if (u.name === 'Wolf Guard Terminators') {
        var specWg = {};
        if (hasMdOpt(A, 'Assault cannon')) specWg['Assault cannon'] = mult;
        if (hasMdOpt(A, 'Relic greataxe')) specWg['Relic greataxe'] = mult;
        return { spec: specWg };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('spacewolves', 'champions-of-russ', {
    'champions-of-russ': {
      label: 'Champions of Russ (Logan, Ragnar, Blood Claws, Headtakers & Bjorn)',
      dets: ['Champions of Russ', 'Saga of the Bold'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Logan Grimnar', 'Ragnar Blackmane', 'Bjorn the Fell-Handed', 'Wolf Priest', 'Njal Stormcaller', 'Blood Claws', 'Wolf Guard Headtakers', 'Wolf Guard Terminators', 'Grey Hunters', 'Wulfen', 'Impulsor', 'Land Raider Redeemer', 'Gladiator Lancer', 'Fenrisian Wolves', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Blood Claws', lead: 'Ragnar Blackmane' },
          'Wolf Guard Headtakers',
          'Grey Hunters',
          'Fenrisian Wolves'
        ],
        1000: [
          { name: 'Blood Claws', lead: 'Ragnar Blackmane' },
          { name: 'Wolf Guard Headtakers', mult: 2, lead: 'Wolf Priest', transport: 'Impulsor' },
          { name: 'Bjorn the Fell-Handed', solo: true },
          'Grey Hunters',
          'Wulfen',
          'Fenrisian Wolves'
        ],
        2000: [
          { name: 'Wolf Guard Terminators', lead: 'Logan Grimnar' },
          { name: 'Blood Claws', lead: 'Ragnar Blackmane', transport: 'Land Raider Redeemer' },
          { name: 'Wolf Guard Headtakers', mult: 2, lead: 'Wolf Priest', transport: 'Impulsor' },
          { name: 'Bjorn the Fell-Handed', solo: true },
          { name: 'Grey Hunters', lead: 'Njal Stormcaller' },
          'Wulfen',
          'Gladiator Lancer',
          'Infiltrator Squad',
          'Fenrisian Wolves'
        ]
      }
    },
    'thunderwolf-stormlance': {
      label: 'Thunderwolf Stormpack (Wolf Lords, Double Thunderwolves, Wulfen & Speeders)',
      dets: ['Stormlance Task Force', 'Saga of the Hunter', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Wolf Lord on Thunderwolf', 'Chaplain on Bike', 'Thunderwolf Cavalry', 'Wulfen', 'Outrider Squad', 'Storm Speeder Thunderstrike', 'Grey Hunters', 'Fenrisian Wolves', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Thunderwolf Cavalry', lead: 'Wolf Lord on Thunderwolf' },
          'Thunderwolf Cavalry',
          'Grey Hunters',
          'Fenrisian Wolves'
        ],
        1000: [
          { name: 'Thunderwolf Cavalry', mult: 2, lead: 'Wolf Lord on Thunderwolf' },
          { name: 'Thunderwolf Cavalry', mult: 2, lead: 'Wolf Lord on Thunderwolf' },
          'Wulfen',
          'Storm Speeder Thunderstrike',
          'Fenrisian Wolves'
        ],
        2000: [
          { name: 'Thunderwolf Cavalry', mult: 2, lead: 'Wolf Lord on Thunderwolf' },
          { name: 'Thunderwolf Cavalry', mult: 2, lead: 'Wolf Lord on Thunderwolf' },
          { name: 'Thunderwolf Cavalry', mult: 2, lead: 'Wolf Lord on Thunderwolf' },
          { name: 'Outrider Squad', mult: 2, lead: 'Chaplain on Bike' },
          { name: 'Wulfen', mult: 2 },
          'Storm Speeder Thunderstrike',
          'Storm Speeder Thunderstrike',
          'Gladiator Lancer',
          'Grey Hunters',
          'Invader ATV'
        ]
      }
    },
    'great-wolf-terminators': {
      label: 'Kingsguard Terminator Anvil (Logan, Arjac, Wolf Guard Terminators & Land Raider)',
      dets: ['Champions of Russ', 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Logan Grimnar', 'Arjac Rockfist', 'Bjorn the Fell-Handed', 'Librarian in Terminator Armour', 'Wolf Guard Terminators', 'Land Raider', 'Land Raider Redeemer', 'Grey Hunters', 'Ballistus Dreadnought', 'Fenrisian Wolves', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Wolf Guard Terminators', lead: 'Arjac Rockfist' },
          'Grey Hunters',
          'Scout Squad',
          'Fenrisian Wolves'
        ],
        1000: [
          { name: 'Wolf Guard Terminators', lead: 'Logan Grimnar' },
          { name: 'Wolf Guard Terminators', lead: 'Arjac Rockfist' },
          { name: 'Bjorn the Fell-Handed', solo: true },
          'Grey Hunters',
          'Fenrisian Wolves'
        ],
        2000: [
          { name: 'Wolf Guard Terminators', lead: 'Logan Grimnar', transport: 'Land Raider' },
          { name: 'Wolf Guard Terminators', mult: 2, lead: 'Arjac Rockfist' },
          { name: 'Wolf Guard Terminators', lead: 'Librarian in Terminator Armour' },
          { name: 'Bjorn the Fell-Handed', solo: true },
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Grey Hunters',
          'Scout Squad',
          'Fenrisian Wolves'
        ]
      }
    },
    'ancients-of-fenris': {
      label: 'Ancients of the Fang (Bjorn, Murderfang, Venerable & Redemptor Dreadnoughts)',
      dets: ['Champions of Russ', 'Ironclad Champions'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Bjorn the Fell-Handed', 'Murderfang', 'Techmarine', 'Space Wolves Venerable Dreadnought', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Grey Hunters', 'Wulfen', 'Infiltrator Squad', 'Fenrisian Wolves'],
      tiers: {
        500: [
          { name: 'Bjorn the Fell-Handed', solo: true },
          { name: 'Murderfang', solo: true },
          'Grey Hunters',
          'Fenrisian Wolves'
        ],
        1000: [
          { name: 'Bjorn the Fell-Handed', solo: true },
          { name: 'Murderfang', solo: true },
          { name: 'Techmarine', solo: true },
          'Space Wolves Venerable Dreadnought',
          'Redemptor Dreadnought',
          'Grey Hunters',
          'Fenrisian Wolves'
        ],
        2000: [
          { name: 'Bjorn the Fell-Handed', solo: true },
          { name: 'Murderfang', solo: true },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Space Wolves Venerable Dreadnought',
          'Space Wolves Venerable Dreadnought',
          'Redemptor Dreadnought',
          'Redemptor Dreadnought',
          'Brutalis Dreadnought',
          'Brutalis Dreadnought',
          'Ballistus Dreadnought',
          'Wulfen',
          'Grey Hunters',
          'Infiltrator Squad',
          'Scout Squad',
          'Fenrisian Wolves'
        ]
      }
    },
    'saga-of-the-hunter': {
      label: 'Pack Hunters & Headtakers (Ragnar, Wolf Priest, Headtakers, Wulfen & Impulsors)',
      dets: ['Saga of the Hunter', 'Saga of the Bold', 'Assault Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Ragnar Blackmane', 'Wolf Priest', 'Wolf Guard Battle Leader', 'Wolf Guard Headtakers', 'Blood Claws', 'Wulfen', 'Grey Hunters', 'Impulsor', 'Land Raider Crusader', 'Gladiator Lancer', 'Fenrisian Wolves', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Wolf Guard Headtakers', lead: 'Ragnar Blackmane', transport: 'Impulsor' },
          'Wulfen',
          'Grey Hunters'
        ],
        1000: [
          { name: 'Wolf Guard Headtakers', mult: 2, lead: 'Ragnar Blackmane', transport: 'Impulsor' },
          { name: 'Blood Claws', lead: 'Wolf Priest' },
          'Wulfen',
          'Gladiator Lancer',
          'Fenrisian Wolves'
        ],
        2000: [
          { name: 'Wolf Guard Headtakers', mult: 2, lead: 'Ragnar Blackmane', transport: 'Impulsor' },
          { name: 'Wolf Guard Headtakers', mult: 2, lead: 'Wolf Guard Battle Leader', transport: 'Impulsor' },
          { name: 'Blood Claws', lead: 'Wolf Priest', transport: 'Land Raider Crusader' },
          { name: 'Wulfen', mult: 2 },
          'Wulfen',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Grey Hunters',
          'Scout Squad',
          'Fenrisian Wolves',
          'Fenrisian Wolves'
        ]
      }
    }
  });

  /* ============================================================================
   * 23. BLACK TEMPLARS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('blacktemplars', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^(Terminator Squad|Terminator Assault Squad)$/ }
    ],
    standaloneUnits: [
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Primaris Crusader Squad') {
        var specPcs = {};
        if (hasMdOpt(A, 'Power fist')) specPcs['Power fist'] = 2 * mult;
        if (hasMdOpt(A, 'Pyreblaster')) specPcs['Pyreblaster'] = 2 * mult;
        return { spec: specPcs };
      }
      if (u.name === 'Primaris Sword Brethren') {
        var specSb = {};
        if (hasMdOpt(A, 'Thunder hammer')) specSb['Thunder hammer'] = mult;
        if (hasMdOpt(A, 'Twin lightning claws')) specSb['Twin lightning claws'] = mult;
        if (hasMdOpt(A, 'Pyre pistol')) specSb['Pyre pistol'] = 2 * mult;
        if (hasMdOpt(A, 'Plasma pistol')) specSb['Plasma pistol'] = mult;
        return { spec: specSb };
      }
      if (u.name === 'Crusader Squad' && hasMdOpt(A, 'Lascannon')) {
        return { spec: { 'Lascannon': 1 } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('blacktemplars', 'righteous-crusaders', {
    'righteous-crusaders': {
      label: 'Righteous Crusaders (Helbrecht Sword Brethren, Grimaldus 20-Crusader Brick & Lancers)',
      dets: ['Righteous Crusaders', 'Wrathful Procession'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['High Marshal Helbrecht', 'Chaplain Grimaldus', "The Emperor's Champion", 'Marshal', 'Castellan', 'Primaris Sword Brethren', 'Primaris Crusader Squad', 'Crusader Squad', 'Black Templars Impulsor', 'Land Raider Redeemer', 'Black Templars Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          'Primaris Crusader Squad'
        ],
        1000: [
          { name: 'Primaris Sword Brethren', lead: 'High Marshal Helbrecht', transport: 'Black Templars Impulsor' },
          { name: 'Primaris Crusader Squad', lead: 'Chaplain Grimaldus' },
          'Black Templars Gladiator Lancer',
          'Crusader Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Primaris Sword Brethren', mult: 2, lead: 'High Marshal Helbrecht', transport: 'Land Raider Redeemer' },
          { name: 'Primaris Crusader Squad', mult: 2, lead: 'Chaplain Grimaldus' },
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          'Black Templars Gladiator Lancer',
          'Ballistus Dreadnought',
          'Crusader Squad',
          'Infiltrator Squad',
          'Scout Squad'
        ]
      }
    },
    'sword-brethren-armada': {
      label: "Sword Brethren Impulsor Armada (Helbrecht, Emperor's Champion, Marshals & Multi-Melta Impulsors)",
      dets: ['Righteous Crusaders', 'Gauntlet Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['High Marshal Helbrecht', "The Emperor's Champion", 'Marshal', 'Castellan', 'Primaris Sword Brethren', 'Black Templars Impulsor', 'Black Templars Repulsor Executioner', 'Black Templars Gladiator Lancer', 'Crusader Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Primaris Sword Brethren', lead: 'Marshal', transport: 'Black Templars Impulsor' },
          'Crusader Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Primaris Sword Brethren', lead: 'High Marshal Helbrecht', transport: 'Black Templars Impulsor' },
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          'Black Templars Gladiator Lancer',
          'Scout Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Primaris Sword Brethren', lead: 'High Marshal Helbrecht', transport: 'Black Templars Impulsor' },
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          { name: 'Primaris Sword Brethren', lead: 'Marshal', transport: 'Black Templars Repulsor Executioner' },
          'Black Templars Gladiator Lancer',
          'Black Templars Gladiator Lancer',
          'Primaris Crusader Squad',
          'Inceptor Squad',
          'Crusader Squad',
          'Infiltrator Squad'
        ]
      }
    },
    'black-tide-horde': {
      label: 'Eternal Crusade Black Tide (Grimaldus, Triple Primaris Crusader Bricks & Land Raider Crusader)',
      dets: ['Righteous Crusaders', 'Wrathful Procession'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Chaplain Grimaldus', 'High Marshal Helbrecht', 'Marshal', 'Castellan', 'Primaris Crusader Squad', 'Primaris Sword Brethren', 'Land Raider Crusader', 'Black Templars Gladiator Lancer', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Primaris Crusader Squad', lead: 'Chaplain Grimaldus' },
          'Primaris Crusader Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Primaris Crusader Squad', mult: 2, lead: 'Chaplain Grimaldus' },
          { name: 'Primaris Crusader Squad', lead: 'Marshal' },
          'Primaris Crusader Squad',
          'Black Templars Gladiator Lancer'
        ],
        2000: [
          { name: 'Primaris Crusader Squad', mult: 2, lead: 'Chaplain Grimaldus' },
          { name: 'Primaris Crusader Squad', mult: 2, lead: 'Marshal' },
          { name: 'Primaris Crusader Squad', mult: 2, lead: 'Castellan' },
          { name: 'Primaris Sword Brethren', lead: 'High Marshal Helbrecht', transport: 'Land Raider Crusader' },
          'Black Templars Gladiator Lancer',
          'Scout Squad'
        ]
      }
    },
    'sigismund-iron-crusade': {
      label: 'Armoured Crusade Spearhead (BT Lancers, BT Executioners, Redemptors & Techmarines)',
      dets: ['Ironstorm Spearhead', 'Wrathful Procession', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Techmarine', "The Emperor's Champion", 'Marshal', 'Primaris Sword Brethren', 'Black Templars Repulsor Executioner', 'Black Templars Gladiator Lancer', 'Black Templars Impulsor', 'Redemptor Dreadnought', 'Brutalis Dreadnought', 'Ballistus Dreadnought', 'Crusader Squad', 'Infiltrator Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Techmarine', solo: true },
          'Black Templars Gladiator Lancer',
          'Ballistus Dreadnought',
          'Crusader Squad'
        ],
        1000: [
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          { name: 'Techmarine', solo: true },
          'Black Templars Repulsor Executioner',
          'Black Templars Gladiator Lancer',
          'Crusader Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          { name: 'Primaris Sword Brethren', lead: 'Marshal', transport: 'Black Templars Repulsor Executioner' },
          { name: 'Techmarine', solo: true },
          { name: 'Techmarine', solo: true },
          'Black Templars Repulsor Executioner',
          'Black Templars Gladiator Lancer',
          'Black Templars Gladiator Lancer',
          'Redemptor Dreadnought',
          'Ballistus Dreadnought',
          'Crusader Squad'
        ]
      }
    },
    'wrathful-terminators': {
      label: 'High Marshal Terminator Crusade (Assault Terminators, Helbrecht Redeemer & Sword Brethren)',
      dets: ['Righteous Crusaders', 'Terminator Storm Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['High Marshal Helbrecht', "The Emperor's Champion", 'Chaplain in Terminator Armour', 'Captain in Terminator Armour', 'Primaris Sword Brethren', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Black Templars Impulsor', 'Black Templars Gladiator Lancer', 'Crusader Squad', 'Scout Squad'],
      tiers: {
        500: [
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          'Primaris Crusader Squad',
          'Scout Squad'
        ],
        1000: [
          { name: 'Primaris Sword Brethren', lead: 'High Marshal Helbrecht', transport: 'Black Templars Impulsor' },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          'Black Templars Gladiator Lancer',
          'Crusader Squad',
          'Scout Squad'
        ],
        2000: [
          { name: 'Primaris Sword Brethren', mult: 2, lead: 'High Marshal Helbrecht', transport: 'Land Raider Redeemer' },
          { name: 'Primaris Sword Brethren', lead: "The Emperor's Champion", transport: 'Black Templars Impulsor' },
          { name: 'Terminator Assault Squad', lead: 'Chaplain in Terminator Armour' },
          { name: 'Terminator Squad', lead: 'Captain in Terminator Armour' },
          'Black Templars Gladiator Lancer',
          'Crusader Squad',
          'Scout Squad'
        ]
      }
    }
  });


  /* ============================================================================
   * 24. DEATHWATCH TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  R.registerFactionRules('deathwatch', {
    detachmentConflicts: [
      ['Tacticus Attack Force', 'Tacticus Firestorm Force'],
      ['Phobos Shadow Force', 'Phobos Shock Force'],
      ['Gravis Linebreaker Force', 'Gravis Siege Force']
    ],
    battlelineGrants: [
      { det: 'Stormlance Task Force', match: /^Outrider Squad$/ },
      { det: 'Terminator Storm Force', match: /^Deathwatch Terminator Squad$/ }
    ],
    standaloneUnits: [
      'Kill Team Cassius',
      'Lieutenant with Combi-weapon',
      'Techmarine'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Deathwatch Veterans') {
        var specDw = {};
        if (hasMdOpt(A, 'Deathwatch thunder hammer')) specDw['Deathwatch thunder hammer'] = 2 * mult;
        if (hasMdOpt(A, 'Frag cannon')) specDw['Frag cannon'] = mult;
        if (hasMdOpt(A, 'Infernus heavy bolter')) specDw['Infernus heavy bolter'] = mult;
        if (hasMdOpt(A, 'Xenophase blade')) specDw['Xenophase blade'] = 1;
        return { spec: specDw };
      }
      if (u.name === 'Decimus Kill Team') {
        var specDec = {};
        if (hasMdOpt(A, 'Frag cannon')) specDec['Frag cannon'] = mult;
        if (hasMdOpt(A, 'Heavy thunder hammer')) specDec['Heavy thunder hammer'] = mult;
        if (hasMdOpt(A, 'Plasma incinerator')) specDec['Plasma incinerator'] = mult;
        return { spec: specDec };
      }
      if (u.name === 'Deathwatch Terminator Squad' && hasMdOpt(A, 'Cyclone missile launcher (Krak)')) {
        return { spec: { 'Cyclone missile launcher (Krak)': 3 * mult } };
      }
      if (u.name === 'Fortis Kill Team') {
        var specFor = {};
        if (hasMdOpt(A, 'Vengor launcher')) specFor['Vengor launcher'] = 1;
        if (hasMdOpt(A, 'Superkrak rocket launcher')) specFor['Superkrak rocket launcher'] = 1;
        if (hasMdOpt(A, 'Plasma incinerator')) specFor['Plasma incinerator'] = 2;
        if (hasMdOpt(A, 'Power fist')) specFor['Power fist'] = 1;
        return { spec: specFor };
      }
      if (u.name === 'Indomitor Kill Team') {
        var specInd = {};
        if (hasMdOpt(A, 'Deathwatch heavy bolter')) specInd['Deathwatch heavy bolter'] = 2;
        if (hasMdOpt(A, 'Multi-melta')) specInd['Multi-melta'] = 1;
        if (hasMdOpt(A, 'Melta rifle')) specInd['Melta rifle'] = 2;
        if (hasMdOpt(A, 'Power fists (Twin-linked)')) specInd['Power fists (Twin-linked)'] = 3;
        return { spec: specInd };
      }
      if (u.name === 'Spectrus Kill Team') {
        var specSp = {};
        if (hasMdOpt(A, 'Las fusil')) specSp['Las fusil'] = 2;
        if (hasMdOpt(A, 'Helix Gauntlet')) specSp['Helix Gauntlet'] = 1;
        return { spec: specSp };
      }
      if (u.name === 'Talonstrike Kill Team' && hasMdOpt(A, 'Plasma exterminators (Supercharge)')) {
        return { spec: { 'Plasma exterminators (Supercharge)': 5, 'Power fist': 1 } };
      }
      if (u.name === 'Infiltrator Squad' && hasMdOpt(A, 'Helix Gauntlet')) {
        return { spec: { 'Helix Gauntlet': 1 } };
      }
      return null;
    }
  });

  registerFactionPresets('deathwatch', 'black-spear-kill-teams', {
    'black-spear-kill-teams': {
      label: 'Black Spear Task Force (Watch Master, Artemis, Indomitor, Talonstrike & DW Terminators)',
      dets: ['Black Spear Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Watch Master', 'Watch Captain Artemis', 'Apothecary Biologis', 'Indomitor Kill Team', 'Talonstrike Kill Team', 'Deathwatch Terminator Squad', 'Fortis Kill Team', 'Deathwatch Veterans', 'Decimus Kill Team', 'Spectrus Kill Team', 'Gladiator Lancer', 'Infiltrator Squad'],
      tiers: {
        500: [
          { name: 'Deathwatch Veterans', lead: 'Watch Master' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Infiltrator Squad'
        ],
        1000: [
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Master' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Indomitor Kill Team',
          'Deathwatch Terminator Squad'
        ],
        2000: [
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Master' },
          { name: 'Indomitor Kill Team', lead: 'Apothecary Biologis' },
          { name: 'Fortis Kill Team', lead: 'Watch Captain Artemis' },
          'Talonstrike Kill Team',
          'Deathwatch Terminator Squad',
          'Deathwatch Terminator Squad',
          'Spectrus Kill Team',
          'Gladiator Lancer',
          'Techmarine'
        ]
      }
    },
    'corvus-air-cavalry': {
      label: 'Ordo Xenos Air Wing (Double Corvus Blackstars, Watch Masters & Hammer Veterans)',
      dets: ['Black Spear Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Watch Master', 'Watch Captain Artemis', 'Corvus Blackstar', 'Deathwatch Veterans', 'Decimus Kill Team', 'Deathwatch Terminator Squad', 'Talonstrike Kill Team', 'Spectrus Kill Team', 'Gladiator Lancer', 'Infiltrator Squad'],
      tiers: {
        500: [
          { name: 'Deathwatch Veterans', lead: 'Watch Captain Artemis', transport: 'Corvus Blackstar' },
          'Decimus Kill Team'
        ],
        1000: [
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Master', transport: 'Corvus Blackstar' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Deathwatch Terminator Squad',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Master', transport: 'Corvus Blackstar' },
          { name: 'Decimus Kill Team', mult: 2, lead: 'Watch Master', transport: 'Corvus Blackstar' },
          { name: 'Fortis Kill Team', lead: 'Watch Captain Artemis' },
          'Talonstrike Kill Team',
          'Deathwatch Terminator Squad',
          'Gladiator Lancer',
          'Infiltrator Squad'
        ]
      }
    },
    'indomitor-heavy-anvil': {
      label: 'Indomitor & Cyclone Anvil (Biologis Indomitors, Triple-CML DW Terminators & Lancers)',
      dets: ['Black Spear Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Captain in Gravis Armour', 'Apothecary Biologis', 'Watch Master', 'Librarian in Terminator Armour', 'Indomitor Kill Team', 'Deathwatch Terminator Squad', 'Fortis Kill Team', 'Decimus Kill Team', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Infiltrator Squad'],
      tiers: {
        500: [
          { name: 'Indomitor Kill Team', lead: 'Apothecary Biologis' },
          'Decimus Kill Team'
        ],
        1000: [
          { name: 'Indomitor Kill Team', lead: 'Apothecary Biologis' },
          { name: 'Deathwatch Terminator Squad', lead: 'Librarian in Terminator Armour' },
          'Decimus Kill Team',
          'Gladiator Lancer',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Indomitor Kill Team', lead: 'Captain in Gravis Armour' },
          { name: 'Indomitor Kill Team', lead: 'Apothecary Biologis' },
          { name: 'Decimus Kill Team', mult: 2, lead: 'Watch Master' },
          'Deathwatch Terminator Squad',
          'Deathwatch Terminator Squad',
          'Deathwatch Terminator Squad',
          'Gladiator Lancer',
          'Ballistus Dreadnought',
          'Infiltrator Squad'
        ]
      }
    },
    'talonstrike-teleport': {
      label: 'Teleportarium Strike Force (Talonstrike Jump Teams, Spectrus Recon & DW Terminators)',
      dets: ['Black Spear Task Force'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Captain with Jump Pack', 'Watch Master', 'Watch Captain Artemis', 'Lieutenant with Combi-weapon', 'Talonstrike Kill Team', 'Spectrus Kill Team', 'Deathwatch Terminator Squad', 'Decimus Kill Team', 'Deathwatch Veterans', 'Gladiator Lancer', 'Infiltrator Squad'],
      tiers: {
        500: [
          { name: 'Talonstrike Kill Team', lead: 'Captain with Jump Pack' },
          'Decimus Kill Team'
        ],
        1000: [
          { name: 'Talonstrike Kill Team', lead: 'Captain with Jump Pack' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Deathwatch Terminator Squad',
          'Spectrus Kill Team'
        ],
        2000: [
          { name: 'Talonstrike Kill Team', lead: 'Captain with Jump Pack' },
          'Talonstrike Kill Team',
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Master' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Deathwatch Terminator Squad',
          'Spectrus Kill Team',
          'Spectrus Kill Team',
          'Gladiator Lancer',
          'Infiltrator Squad'
        ]
      }
    },
    'ordo-xenos-brethren': {
      label: 'Xenos-Hunter Firestorm (Decimus & Fortis Kill Teams, Cassius & Executioner)',
      dets: ['Deathwatch Support', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      avoid: ['Stormhawk Interceptor', 'Stormtalon Gunship', 'Hammerfall Bunker'],
      priority: ['Kill Team Cassius', 'Watch Master', 'Watch Captain Artemis', 'Fortis Kill Team', 'Decimus Kill Team', 'Deathwatch Veterans', 'Deathwatch Terminator Squad', 'Repulsor Executioner', 'Gladiator Lancer', 'Infiltrator Squad'],
      tiers: {
        500: [
          { name: 'Kill Team Cassius', solo: true },
          'Deathwatch Veterans',
          'Decimus Kill Team'
        ],
        1000: [
          { name: 'Kill Team Cassius', solo: true },
          { name: 'Fortis Kill Team', lead: 'Watch Master' },
          { name: 'Decimus Kill Team', lead: 'Watch Captain Artemis' },
          'Gladiator Lancer',
          'Infiltrator Squad'
        ],
        2000: [
          { name: 'Kill Team Cassius', solo: true },
          { name: 'Fortis Kill Team', lead: 'Watch Master' },
          { name: 'Deathwatch Veterans', mult: 2, lead: 'Watch Captain Artemis' },
          'Fortis Kill Team',
          'Decimus Kill Team',
          'Deathwatch Terminator Squad',
          'Deathwatch Terminator Squad',
          'Repulsor Executioner',
          'Gladiator Lancer'
        ]
      }
    }
  });


  /* ============================================================================
   * 25–33. CURATED TOURNAMENT PRESETS FOR REMAINING 9 FACTIONS (500 / 1000 / 2000)
   * ============================================================================ */

  R.registerFactionRules('worldeaters', {
    battlelineGrants: [
      { det: 'Cult of Blood', match: /^(Jakhals|Goremongers)$/ }
    ],
    standaloneUnits: [
      'Angron', 'Lord Invocatus', 'Daemon Prince of Khorne',
      'Daemon Prince of Khorne with Wings', 'Khorne Lord of Skulls'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Khorne Berzerkers') {
        var specBz = {};
        if (hasMdOpt(A, 'Khornate eviscerator')) specBz['Khornate eviscerator'] = mult;
        if (hasMdOpt(A, 'Plasma pistol')) specBz['Plasma pistol'] = mult;
        return { spec: specBz };
      }
      if (u.name === 'Forgefiend' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, '3x Ectoplasma cannons & Forgefiend jaws') };
      }
      return null;
    }
  });

  registerFactionPresets('worldeaters', 'berzerker-warband', {
    'berzerker-warband': {
      label: 'Khornate Rush (Berzerker Warband & Vessels of Wrath)',
      dets: ['Berzerker Warband', 'Vessels of Wrath'],
      priority: ['Angron', 'Kh\u00e2rn the Betrayer', 'Lord Invocatus', 'Slaughterbound', 'Khorne Berzerkers', 'Exalted Eightbound', 'Eightbound', 'Chaos Rhino', 'Maulerfiend', 'Goremongers', 'Jakhals'],
      tiers: {
        500: [
          { name: 'Khorne Berzerkers', lead: 'Kh\u00e2rn the Betrayer', transport: 'Chaos Rhino' },
          'Eightbound',
          'Jakhals'
        ],
        1000: [
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Kh\u00e2rn the Betrayer', transport: 'Chaos Rhino' },
          { name: 'Lord Invocatus', solo: true },
          'Exalted Eightbound',
          'Eightbound',
          'Jakhals'
        ],
        2000: [
          { name: 'Angron', solo: true },
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Kh\u00e2rn the Betrayer', transport: 'Chaos Rhino' },
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Master of Executions', transport: 'Chaos Rhino' },
          { name: 'Exalted Eightbound', mult: 2, lead: 'Slaughterbound' },
          { name: 'Lord Invocatus', solo: true },
          'Eightbound',
          'Forgefiend',
          'Goremongers',
          'Jakhals'
        ]
      }
    },
    'possessed-slaughterband': {
      label: 'Possessed Slaughterband & Butchers Spearhead (Eightbound & Terminators)',
      dets: ['Possessed Slaughterband', 'Butchers of Khorne'],
      priority: ['Slaughterbound', 'Lord Invocatus', 'Daemon Prince of Khorne', 'Exalted Eightbound', 'Eightbound', 'Chaos Terminators', 'Khorne Berzerkers', 'Chaos Spawn', 'Jakhals'],
      tiers: {
        500: [
          { name: 'Exalted Eightbound', lead: 'Slaughterbound' },
          'Eightbound',
          'Chaos Spawn'
        ],
        1000: [
          { name: 'Exalted Eightbound', mult: 2, lead: 'Slaughterbound' },
          { name: 'Eightbound', lead: 'Lord Invocatus' },
          'Chaos Terminators',
          'Chaos Spawn',
          'Jakhals'
        ],
        2000: [
          { name: 'Angron', solo: true },
          { name: 'Exalted Eightbound', mult: 2, lead: 'Slaughterbound' },
          { name: 'Exalted Eightbound', lead: 'Lord Invocatus' },
          { name: 'Chaos Terminators', mult: 2 },
          'Eightbound',
          'Eightbound',
          { name: 'Daemon Prince of Khorne', solo: true },
          'Chaos Spawn',
          'Jakhals'
        ]
      }
    },
    'brazen-engines': {
      label: 'Goretrack & Brazen Engines (Rhinos, Forgefiends & Maulerfiends)',
      dets: ['Goretrack Onslaught', 'Brazen Engines'],
      priority: ['Daemon Prince of Khorne', 'Kh\u00e2rn the Betrayer', 'Master of Executions', 'Khorne Berzerkers', 'Chaos Rhino', 'Forgefiend', 'Maulerfiend', 'Helbrute', 'Defiler', 'Jakhals'],
      tiers: {
        500: [
          { name: 'Khorne Berzerkers', lead: 'Master of Executions', transport: 'Chaos Rhino' },
          'Maulerfiend',
          'Jakhals'
        ],
        1000: [
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Kh\u00e2rn the Betrayer', transport: 'Chaos Rhino' },
          'Forgefiend',
          'Maulerfiend',
          'Helbrute',
          'Chaos Spawn',
          'Jakhals'
        ],
        2000: [
          { name: 'Daemon Prince of Khorne', solo: true },
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Kh\u00e2rn the Betrayer', transport: 'Chaos Rhino' },
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Master of Executions', transport: 'Chaos Rhino' },
          'Forgefiend',
          'Forgefiend',
          'Maulerfiend',
          'Maulerfiend',
          'Defiler',
          'Helbrute',
          'Goremongers',
          'Jakhals'
        ]
      }
    },
    'khorne-daemonkin': {
      label: 'Khorne Daemonkin (Blood Tithe, Skarbrand & Blood Legions)',
      dets: ['Khorne Daemonkin', 'Vessels of Wrath'],
      priority: ['Skarbrand', 'Bloodthirster', 'Lord on Juggernaut', 'Khorne Berzerkers', 'Bloodcrushers', 'Bloodletters', 'Flesh Hounds', 'Exalted Eightbound', 'Jakhals'],
      tiers: {
        500: [
          { name: 'Khorne Berzerkers', lead: 'Lord on Juggernaut' },
          'Bloodletters',
          'Bloodcrushers',
          'Flesh Hounds'
        ],
        1000: [
          { name: 'Skarbrand', solo: true },
          { name: 'Khorne Berzerkers', lead: 'Lord on Juggernaut' },
          'Bloodcrushers',
          'Bloodletters',
          'Flesh Hounds',
          'Jakhals'
        ],
        2000: [
          { name: 'Skarbrand', solo: true },
          { name: 'Bloodthirster', solo: true },
          { name: 'Khorne Berzerkers', mult: 2, lead: 'Lord on Juggernaut' },
          { name: 'Bloodcrushers', mult: 2 },
          'Bloodletters',
          'Bloodletters',
          'Flesh Hounds',
          'Exalted Eightbound',
          'Forgefiend',
          'Jakhals'
        ]
      }
    }
  });

  R.registerFactionRules('thousandsons', {
    standaloneUnits: [
      'Magnus the Red', 'Thousand Sons Daemon Prince',
      'Thousand Sons Daemon Prince with Wings', 'Mutalith Vortex Beast'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Rubric Marines') {
        return {
          loadout: hasSqOpt(A, 'Warpflamers (12" Torrent Ignores Cover)'),
          spec: hasMdOpt(A, 'Soulreaper cannon') ? { 'Soulreaper cannon': mult } : {}
        };
      }
      if (u.name === 'Scarab Occult Terminators') {
        var specSot = {};
        if (hasMdOpt(A, 'Soulreaper cannon')) specSot['Soulreaper cannon'] = mult;
        if (hasMdOpt(A, 'Hellfyre missile rack')) specSot['Hellfyre missile rack'] = mult;
        return { spec: specSot };
      }
      if (u.name === 'Tzaangor Enlightened') {
        return { loadout: hasSqOpt(A, 'Fatecaster greatbows (30" Precision Lethal Hits)') };
      }
      return null;
    }
  });

  registerFactionPresets('thousandsons', 'grand-coven', {
    'grand-coven': {
      label: 'Cabalistic Midboard Sorcery (Grand Coven / Hexwarp Thrallband)',
      dets: ['Grand Coven'],
      priority: ['Magnus the Red', 'Ahriman', 'Infernal Master', 'Exalted Sorcerer', 'Rubric Marines', 'Scarab Occult Terminators', 'Mutalith Vortex Beast', 'Thousand Sons Rhino', 'Sekhetar Robots', 'Tzaangor Enlightened', 'Tzaangors'],
      tiers: {
        500: [
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          'Rubric Marines',
          'Sekhetar Robots',
          'Tzaangors'
        ],
        1000: [
          { name: 'Rubric Marines', lead: 'Ahriman', transport: 'Thousand Sons Rhino' },
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          'Scarab Occult Terminators',
          'Mutalith Vortex Beast',
          'Tzaangors'
        ],
        2000: [
          { name: 'Magnus the Red', solo: true },
          { name: 'Rubric Marines', mult: 2, lead: 'Ahriman', transport: 'Thousand Sons Rhino' },
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          { name: 'Rubric Marines', lead: 'Exalted Sorcerer' },
          { name: 'Scarab Occult Terminators', mult: 2, lead: 'Thousand Sons Sorcerer in Terminator Armour' },
          'Mutalith Vortex Beast',
          'Sekhetar Robots'
        ]
      }
    },
    'rubricae-warpforge': {
      label: 'Immovable Rubricae & Warpforged Engines (Rubricae Phalanx / Warpforged Cabal)',
      dets: ['Rubricae Phalanx', 'Warpmeld Pact'],
      priority: ['Infernal Master', 'Exalted Sorcerer', 'Thousand Sons Sorcerer in Terminator Armour', 'Rubric Marines', 'Scarab Occult Terminators', 'Thousand Sons Forgefiend', 'Mutalith Vortex Beast', 'Thousand Sons Rhino', 'Sekhetar Robots', 'Tzaangors'],
      tiers: {
        500: [
          { name: 'Rubric Marines', lead: 'Exalted Sorcerer' },
          'Thousand Sons Forgefiend',
          'Tzaangors'
        ],
        1000: [
          { name: 'Rubric Marines', lead: 'Exalted Sorcerer', transport: 'Thousand Sons Rhino' },
          'Scarab Occult Terminators',
          'Thousand Sons Forgefiend',
          'Mutalith Vortex Beast',
          'Tzaangors'
        ],
        2000: [
          { name: 'Magnus the Red', solo: true },
          { name: 'Rubric Marines', mult: 2, lead: 'Exalted Sorcerer', transport: 'Thousand Sons Rhino' },
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          { name: 'Scarab Occult Terminators', mult: 2, lead: 'Thousand Sons Sorcerer in Terminator Armour' },
          'Thousand Sons Forgefiend',
          'Thousand Sons Forgefiend',
          'Mutalith Vortex Beast'
        ]
      }
    },
    'changehost-warpmeld': {
      label: 'Scintillating Swarm & Warpmeld Rush (Changehost of Deceit / Warpmeld Pact)',
      dets: ['Changehost of Deceit'],
      priority: ['Lord of Change', 'Infernal Master', 'Tzaangor Shaman', 'Rubric Marines', 'Pink Horrors', 'Flamers', 'Screamers', 'Tzaangor Enlightened', 'Mutalith Vortex Beast', 'Tzaangors'],
      tiers: {
        500: [
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          'Pink Horrors',
          'Flamers',
          'Tzaangors'
        ],
        1000: [
          { name: 'Lord of Change', solo: true },
          { name: 'Rubric Marines', lead: 'Infernal Master' },
          { name: 'Tzaangor Enlightened', lead: 'Tzaangor Shaman' },
          'Pink Horrors',
          'Flamers',
          'Tzaangors'
        ],
        2000: [
          { name: 'Magnus the Red', solo: true },
          { name: 'Lord of Change', solo: true },
          { name: 'Rubric Marines', mult: 2, lead: 'Infernal Master' },
          { name: 'Tzaangor Enlightened', mult: 2, lead: 'Tzaangor Shaman' },
          'Pink Horrors',
          { name: 'Flamers', mult: 2 },
          { name: 'Screamers', mult: 2 },
          'Mutalith Vortex Beast',
          'Tzaangors'
        ]
      }
    }
  });

  R.registerFactionRules('emperorschildren', {
    standaloneUnits: [
      'Fulgrim', 'Daemon Prince of Slaanesh', 'Daemon Prince with Wings'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Noise Marines' && hasMdOpt(A, 'Blastmaster (Single frequency)')) {
        return { spec: { 'Blastmaster (Single frequency)': 2 } };
      }
      if (u.name === 'Tormentors') {
        var specTor = {};
        if (hasMdOpt(A, 'Meltagun')) specTor['Meltagun'] = mult;
        if (hasMdOpt(A, 'Plasma gun')) specTor['Plasma gun'] = mult;
        return { spec: specTor };
      }
      return null;
    }
  });

  registerFactionPresets('emperorschildren', 'peerless-blades', {
    'peerless-blades': {
      label: 'Quicksilver Duellists (Peerless Bladesmen / Spectacle of Slaughter)',
      dets: ['Peerless Bladesmen', 'Spectacle of Slaughter'],
      priority: ['Fulgrim', 'Lucius the Eternal', 'Lord Exultant', 'Lord Kakophonist', 'Flawless Blades', 'Infractors', 'Noise Marines', 'Tormentors', 'Chaos Rhino', 'Daemon Prince with Wings', 'Maulerfiend'],
      tiers: {
        500: [
          { name: 'Infractors', lead: 'Lord Exultant', transport: 'Chaos Rhino' },
          'Flawless Blades',
          'Tormentors'
        ],
        1000: [
          { name: 'Flawless Blades', lead: 'Lucius the Eternal' },
          { name: 'Infractors', lead: 'Lord Exultant', transport: 'Chaos Rhino' },
          { name: 'Noise Marines', lead: 'Lord Kakophonist' },
          'Maulerfiend',
          'Tormentors'
        ],
        2000: [
          { name: 'Fulgrim', solo: true },
          { name: 'Flawless Blades', mult: 2, lead: 'Lucius the Eternal' },
          { name: 'Infractors', mult: 2, lead: 'Lord Exultant', transport: 'Chaos Rhino' },
          { name: 'Noise Marines', lead: 'Lord Kakophonist', transport: 'Chaos Rhino' },
          'Noise Marines',
          { name: 'Daemon Prince with Wings', solo: true },
          'Maulerfiend',
          'Tormentors',
          'Tormentors'
        ]
      }
    },
    'coterie-spearhead': {
      label: 'Coterie Sonic Spearhead (Coterie of the Conceited)',
      dets: ['Coterie of the Conceited'],
      priority: ['Fulgrim', 'Lucius the Eternal', 'Lord Kakophonist', 'Lord Exultant', 'Noise Marines', 'Infractors', 'Flawless Blades', 'Chaos Rhino', 'Chaos Terminators', 'Tormentors'],
      tiers: {
        500: [
          { name: 'Noise Marines', lead: 'Lord Kakophonist', transport: 'Chaos Rhino' },
          'Infractors',
          'Tormentors'
        ],
        1000: [
          { name: 'Noise Marines', lead: 'Lord Kakophonist', transport: 'Chaos Rhino' },
          { name: 'Infractors', lead: 'Lord Exultant', transport: 'Chaos Rhino' },
          'Flawless Blades',
          'Maulerfiend',
          'Tormentors'
        ],
        2000: [
          { name: 'Fulgrim', solo: true },
          { name: 'Noise Marines', lead: 'Lord Kakophonist', transport: 'Chaos Rhino' },
          { name: 'Noise Marines', lead: 'Lord Kakophonist', transport: 'Chaos Rhino' },
          { name: 'Infractors', mult: 2, lead: 'Lord Exultant' },
          { name: 'Flawless Blades', mult: 2, lead: 'Lucius the Eternal' },
          'Chaos Terminators',
          'Tormentors',
          'Tormentors'
        ]
      }
    },
    'carnival-excess': {
      label: 'Carnival of Excess (Daemonic Synergy Pact)',
      dets: ['Carnival of Excess'],
      priority: ['Keeper of Secrets', 'Lucius the Eternal', 'Lord Exultant', 'Flawless Blades', 'Infractors', 'Noise Marines', 'Daemonettes', 'Fiends', 'Seekers', 'Tormentors'],
      tiers: {
        500: [
          { name: 'Infractors', lead: 'Lord Exultant' },
          'Daemonettes',
          'Fiends',
          'Tormentors'
        ],
        1000: [
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Flawless Blades', lead: 'Lucius the Eternal' },
          'Infractors',
          'Daemonettes',
          'Fiends',
          'Tormentors'
        ],
        2000: [
          { name: 'Fulgrim', solo: true },
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Flawless Blades', mult: 2, lead: 'Lucius the Eternal' },
          { name: 'Infractors', lead: 'Lord Exultant' },
          'Noise Marines',
          'Daemonettes',
          { name: 'Fiends', mult: 2 },
          'Seekers',
          'Tormentors'
        ]
      }
    }
  });

  registerFactionPresets('imperialknights', 'valourstrike-lance', {
    'valourstrike-lance': {
      label: 'Valourstrike Questoris Lance (Canis Rex, Questoris & Armigers)',
      dets: ['Valourstrike Lance', 'Throne-Bonded Outriders'],
      priority: ['Canis Rex', 'Knight Crusader', 'Knight Errant', 'Knight Paladin', 'Knight Warden', 'Knight Gallant', 'Armiger Warglaive', 'Armiger Helverin'],
      tiers: {
        500: ['Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin'],
        1000: ['Canis Rex', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin'],
        2000: ['Canis Rex', 'Knight Crusader', 'Knight Errant', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin', 'Armiger Helverin']
      }
    },
    'spearhead-at-arms': {
      label: 'Spearhead-At-Arms Armiger Wolfpack (Bondsman Double-Bind)',
      dets: ['Spearhead-At-Arms', 'Throne-Bonded Outriders'],
      priority: ['Knight Paladin', 'Knight Warden', 'Armiger Warglaive', 'Armiger Helverin', 'Canis Rex'],
      tiers: {
        500: ['Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin'],
        1000: ['Knight Warden', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin'],
        2000: ['Knight Paladin', 'Knight Warden', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin', 'Armiger Helverin', 'Armiger Helverin']
      }
    },
    'dominus-bastion': {
      label: 'Dominus Foebreakers Bastion (Castellan, Valiant & Armiger Screen)',
      dets: ['Gate Warden Lance', 'Dominus Foebreakers'],
      priority: ['Knight Castellan', 'Knight Valiant', 'Knight Defender', 'Armiger Helverin', 'Armiger Warglaive'],
      tiers: {
        500: ['Armiger Warglaive', 'Armiger Helverin', 'Armiger Helverin'],
        1000: ['Knight Castellan', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin'],
        2000: ['Knight Castellan', 'Knight Valiant', 'Knight Gallant', 'Armiger Warglaive', 'Armiger Warglaive', 'Armiger Helverin', 'Armiger Helverin']
      }
    }
  });

  registerFactionPresets('chaosknights', 'traitoris-lance', {
    'traitoris-lance': {
      label: 'Traitoris Dread Lance (Paragons of Terror & Abhorrent Crush)',
      dets: ['Traitoris Lance', 'Hunting Warpack'],
      priority: ['Knight Ruinator', 'Knight Rampager', 'Knight Despoiler', 'Knight Abominant', 'Knight Desecrator', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Stalker', 'War Dog Huntsman'],
      tiers: {
        500: ['War Dog Karnivore', 'War Dog Brigand', 'War Dog Stalker'],
        1000: ['Knight Ruinator', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Stalker'],
        2000: ['Knight Ruinator', 'Knight Rampager', 'Knight Desecrator', 'War Dog Brigand', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Karnivore', 'War Dog Stalker']
      }
    },
    'infernal-lance': {
      label: 'Infernal Lance & Bastions of Tyranny (Malefic Surge & Knight Tyrant)',
      dets: ['Infernal Lance'],
      priority: ['Knight Tyrant', 'Knight Despoiler', 'Knight Abominant', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Executioner', 'War Dog Stalker'],
      tiers: {
        500: ['War Dog Brigand', 'War Dog Karnivore', 'War Dog Executioner'],
        1000: ['Knight Tyrant', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Executioner'],
        2000: ['Knight Tyrant', 'Knight Despoiler', 'Knight Abominant', 'War Dog Brigand', 'War Dog Brigand', 'War Dog Karnivore', 'War Dog Karnivore', 'War Dog Executioner']
      }
    },
    'houndpack-lance': {
      label: 'Houndpack War Dog Stampede (Houndpack Lance & Hunting Warpack)',
      dets: ['Houndpack Lance', 'Hunting Warpack'],
      priority: ['War Dog Karnivore', 'War Dog Brigand', 'War Dog Stalker', 'War Dog Huntsman', 'War Dog Executioner', 'Knight Rampager'],
      tiers: {
        500: ['War Dog Karnivore', 'War Dog Brigand', 'War Dog Stalker'],
        1000: ['War Dog Karnivore', 'War Dog Karnivore', 'War Dog Brigand', 'War Dog Brigand', 'War Dog Stalker', 'War Dog Huntsman'],
        2000: ['Knight Rampager', 'War Dog Karnivore', 'War Dog Karnivore', 'War Dog Karnivore', 'War Dog Brigand', 'War Dog Brigand', 'War Dog Brigand', 'War Dog Stalker', 'War Dog Stalker', 'War Dog Huntsman', 'War Dog Executioner']
      }
    }
  });

  registerFactionPresets('votann', 'needgaard-oathband', {
    'needgaard-oathband': {
      label: 'Needga\u00e2rd & Hearthfyre Combined Arms (Hekatons, Thunderkyn & Steeljacks)',
      dets: ['Needga\u00e2rd Oathband'],
      priority: ['\u00dbthar the Destined', 'K\u00e2hl', 'Br\u00f4khyr Iron-master', 'Memnyr Strategist', 'Hearthkyn Warriors', 'Br\u00f4khyr Thunderkyn', 'Ironkin Steeljacks with Heavy Volkanite Disintegrators', 'Hekaton Land Fortress', 'Sagitaur', 'Hernkyn Pioneers', 'Hernkyn Yaegirs'],
      tiers: {
        500: [
          { name: 'Hearthkyn Warriors', lead: 'K\u00e2hl', transport: 'Sagitaur' },
          'Hernkyn Pioneers',
          'Br\u00f4khyr Thunderkyn',
          'Hernkyn Yaegirs'
        ],
        1000: [
          { name: 'Hearthkyn Warriors', lead: '\u00dbthar the Destined', transport: 'Sagitaur' },
          { name: 'Br\u00f4khyr Thunderkyn', lead: 'Br\u00f4khyr Iron-master' },
          'Hekaton Land Fortress',
          'Hernkyn Pioneers',
          'Ironkin Steeljacks with Heavy Volkanite Disintegrators',
          'Hernkyn Yaegirs'
        ],
        2000: [
          { name: 'Hearthkyn Warriors', lead: '\u00dbthar the Destined', transport: 'Sagitaur' },
          { name: 'Br\u00f4khyr Thunderkyn', mult: 2, lead: 'Br\u00f4khyr Iron-master' },
          { name: 'Einhyr Hearthguard', mult: 2, lead: 'K\u00e2hl' },
          'Hekaton Land Fortress',
          'Hekaton Land Fortress',
          'Ironkin Steeljacks with Heavy Volkanite Disintegrators',
          'Hernkyn Pioneers',
          'Hernkyn Pioneers',
          'Cthonian Earthshakers',
          'Hernkyn Yaegirs'
        ]
      }
    },
    'brandfast-mechanised': {
      label: 'Brandfast & Trailblazers Mechanised Spearhead (Sagitaurs, Kapricus & Pioneers)',
      dets: ['Brandfast Oathband', 'Armoured Trailblazers'],
      priority: ['Buri Aegnirssen', 'K\u00e2hl', 'Arkanyst Evaluator', 'Hearthkyn Warriors', 'Cthonian Beserks', 'Sagitaur', 'Kapricus Carrier', 'Kapricus Defenders', 'Hekaton Land Fortress', 'Hernkyn Pioneers', 'Hernkyn Yaegirs'],
      tiers: {
        500: [
          { name: 'Hearthkyn Warriors', lead: 'K\u00e2hl', transport: 'Sagitaur' },
          { name: 'Cthonian Beserks', transport: 'Sagitaur' },
          'Kapricus Defenders'
        ],
        1000: [
          { name: 'Hearthkyn Warriors', lead: 'Buri Aegnirssen', transport: 'Sagitaur' },
          { name: 'Cthonian Beserks', transport: 'Sagitaur' },
          'Hekaton Land Fortress',
          'Hernkyn Pioneers',
          'Kapricus Defenders',
          'Hernkyn Yaegirs'
        ],
        2000: [
          { name: 'Hearthkyn Warriors', lead: 'Buri Aegnirssen', transport: 'Sagitaur' },
          { name: 'Hearthkyn Warriors', lead: 'K\u00e2hl', transport: 'Sagitaur' },
          { name: 'Cthonian Beserks', transport: 'Sagitaur' },
          'Hekaton Land Fortress',
          'Hekaton Land Fortress',
          { name: 'Hernkyn Pioneers', mult: 2 },
          'Hernkyn Pioneers',
          { name: 'Kapricus Defenders', mult: 2 },
          'Hernkyn Yaegirs',
          { name: 'Arkanyst Evaluator', solo: true }
        ]
      }
    },
    'hearthband-elites': {
      label: 'Hearthband & D\u00ealve Close-Assault Hammer (Hearthguard, Beserks & Champions)',
      dets: ['Hearthband'],
      priority: ['Einhyr Champion', 'Berehk Stornbr\u00f6w', '\u00dbthar the Destined', 'Einhyr Hearthguard', 'Cthonian Beserks', 'Ironkin Steeljacks with Melee Weapons', 'Hekaton Land Fortress', 'Sagitaur', 'Hearthkyn Warriors', 'Hernkyn Pioneers'],
      tiers: {
        500: [
          { name: 'Einhyr Hearthguard', lead: 'Einhyr Champion' },
          { name: 'Cthonian Beserks', transport: 'Sagitaur' },
          'Hernkyn Yaegirs'
        ],
        1000: [
          { name: 'Einhyr Hearthguard', mult: 2, lead: 'Einhyr Champion' },
          { name: 'Cthonian Beserks', lead: 'Berehk Stornbr\u00f6w' },
          'Hekaton Land Fortress',
          'Hearthkyn Warriors'
        ],
        2000: [
          { name: 'Einhyr Hearthguard', mult: 2, lead: 'Einhyr Champion' },
          { name: 'Einhyr Hearthguard', mult: 2, lead: 'Einhyr Champion' },
          { name: 'Cthonian Beserks', mult: 2, lead: 'Berehk Stornbr\u00f6w' },
          { name: 'Hearthkyn Warriors', lead: '\u00dbthar the Destined', transport: 'Sagitaur' },
          'Hekaton Land Fortress',
          'Ironkin Steeljacks with Melee Weapons',
          'Hernkyn Pioneers',
          'Hernkyn Yaegirs'
        ]
      }
    }
  });

  registerFactionPresets('sororitas', 'hallowed-martyrs', {
    'hallowed-martyrs': {
      label: 'Hallowed Martyrs (Morvenn Vahl, Castigators & Miracle Dice)',
      dets: ['Hallowed Martyrs'],
      priority: ['Morvenn Vahl', 'Saint Celestine', 'Canoness', 'Palatine', 'Dialogus', 'Paragon Warsuits', 'Battle Sisters Squad', 'Dominion Squad', 'Seraphim Squad', 'Zephyrim Squad', 'Castigator', 'Immolator', 'Exorcist', 'Sororitas Rhino'],
      tiers: {
        500: [
          { name: 'Battle Sisters Squad', lead: 'Canoness', transport: 'Immolator' },
          'Seraphim Squad',
          'Penitent Engines',
          { name: 'Dialogus', solo: true }
        ],
        1000: [
          { name: 'Paragon Warsuits', lead: 'Morvenn Vahl' },
          { name: 'Battle Sisters Squad', lead: 'Palatine', transport: 'Immolator' },
          'Castigator',
          'Seraphim Squad'
        ],
        2000: [
          { name: 'Paragon Warsuits', lead: 'Morvenn Vahl' },
          { name: 'Saint Celestine', solo: true },
          { name: 'Dominion Squad', lead: 'Palatine', transport: 'Immolator' },
          { name: 'Battle Sisters Squad', lead: 'Canoness', transport: 'Immolator' },
          'Castigator',
          'Castigator',
          'Exorcist',
          'Seraphim Squad',
          'Zephyrim Squad',
          'Mortifiers'
        ]
      }
    },
    'bringers-of-flame': {
      label: 'Bringers of Flame (Mechanized Immolator & Flamer/Melta Blitz)',
      dets: ['Bringers of Flame', 'Chorus of Condemnation'],
      priority: ['Canoness with Jump Pack', 'Palatine', 'Canoness', 'Dominion Squad', 'Seraphim Squad', 'Battle Sisters Squad', 'Retributor Squad', 'Immolator', 'Sororitas Rhino', 'Castigator'],
      tiers: {
        500: [
          { name: 'Dominion Squad', lead: 'Palatine', transport: 'Immolator' },
          { name: 'Seraphim Squad', lead: 'Canoness with Jump Pack' }
        ],
        1000: [
          { name: 'Dominion Squad', lead: 'Palatine', transport: 'Immolator' },
          { name: 'Battle Sisters Squad', lead: 'Canoness', transport: 'Immolator' },
          { name: 'Seraphim Squad', mult: 2, lead: 'Canoness with Jump Pack' },
          'Castigator',
          'Mortifiers'
        ],
        2000: [
          { name: 'Paragon Warsuits', lead: 'Morvenn Vahl' },
          { name: 'Dominion Squad', lead: 'Palatine', transport: 'Immolator' },
          { name: 'Dominion Squad', lead: 'Canoness', transport: 'Immolator' },
          { name: 'Battle Sisters Squad', lead: 'Dialogus', transport: 'Sororitas Rhino' },
          { name: 'Seraphim Squad', mult: 2, lead: 'Canoness with Jump Pack' },
          'Castigator',
          'Castigator',
          'Seraphim Squad',
          'Mortifiers'
        ]
      }
    },
    'penitent-crusade': {
      label: 'Penitent Host (Repentia, Arco-flagellants & Penitent Engines)',
      dets: ['Penitent Host', 'Sanctified Orators'],
      priority: ['Ministorum Priest', 'Palatine', 'Saint Celestine', 'Repentia Squad', 'Arco-flagellants', 'Penitent Engines', 'Mortifiers', 'Sororitas Rhino', 'Battle Sisters Squad', 'Castigator'],
      tiers: {
        500: [
          { name: 'Repentia Squad', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          'Penitent Engines',
          'Mortifiers',
          'Arco-flagellants'
        ],
        1000: [
          { name: 'Repentia Squad', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          { name: 'Arco-flagellants', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          { name: 'Penitent Engines', mult: 2 },
          'Mortifiers',
          'Battle Sisters Squad'
        ],
        2000: [
          { name: 'Saint Celestine', solo: true },
          { name: 'Repentia Squad', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          { name: 'Repentia Squad', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          { name: 'Arco-flagellants', mult: 2, lead: 'Ministorum Priest', transport: 'Sororitas Rhino' },
          { name: 'Penitent Engines', mult: 2 },
          { name: 'Penitent Engines', mult: 2 },
          { name: 'Mortifiers', mult: 2 },
          'Castigator',
          'Castigator',
          'Battle Sisters Squad'
        ]
      }
    }
  });

  registerFactionPresets('necrons', 'undying-phalanx', {
    'undying-phalanx': {
      label: 'Undying Phalanx (Awakened Dynasty, Silver Tide & Reanimator)',
      dets: ['Awakened Dynasty'],
      priority: ['Imotekh the Stormlord', 'Overlord', 'Plasmancer', 'Chronomancer', 'Technomancer', 'Immortals', 'Necron Warriors', 'Lychguard', 'Canoptek Reanimator', 'Ghost Ark', 'Doomsday Ark', 'Canoptek Scarab Swarms'],
      tiers: {
        500: [
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          { name: 'Lychguard', lead: 'Overlord' },
          'Canoptek Reanimator',
          'Canoptek Scarab Swarms'
        ],
        1000: [
          { name: 'Imotekh the Stormlord', solo: true },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          { name: 'Necron Warriors', mult: 2, lead: 'Chronomancer' },
          'Canoptek Reanimator',
          'Doomsday Ark',
          'Canoptek Scarab Swarms'
        ],
        2000: [
          { name: "C'tan Shard of the Nightbringer", solo: true },
          { name: 'Imotekh the Stormlord', solo: true },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          { name: 'Necron Warriors', mult: 2, lead: 'Overlord' },
          { name: 'Canoptek Wraiths', mult: 2, lead: 'Technomancer' },
          'Canoptek Reanimator',
          'Doomsday Ark',
          'Doomsday Ark',
          'Hexmark Destroyer',
          'Deathmarks',
          'Canoptek Scarab Swarms'
        ]
      }
    },
    'canoptek-matrix': {
      label: 'Canoptek Power Matrix (Wraiths, Doomstalkers & Cryptek Conclave)',
      dets: ['Canoptek Court', 'Hand of the Dynasty'],
      priority: ['Technomancer', 'Plasmancer', 'Chronomancer', 'Imotekh the Stormlord', 'Canoptek Wraiths', 'Canoptek Doomstalker', 'Canoptek Reanimator', 'Immortals', 'Canoptek Scarab Swarms', 'Deathmarks'],
      tiers: {
        500: [
          { name: 'Canoptek Wraiths', lead: 'Technomancer' },
          { name: 'Immortals', lead: 'Plasmancer' },
          'Canoptek Doomstalker',
          'Canoptek Scarab Swarms'
        ],
        1000: [
          { name: 'Canoptek Wraiths', mult: 2, lead: 'Technomancer' },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          'Canoptek Doomstalker',
          'Canoptek Doomstalker',
          'Canoptek Reanimator',
          'Canoptek Scarab Swarms'
        ],
        2000: [
          { name: "C'tan Shard of the Void Dragon", solo: true },
          { name: 'Imotekh the Stormlord', solo: true },
          { name: 'Canoptek Wraiths', mult: 2, lead: 'Technomancer' },
          { name: 'Canoptek Wraiths', mult: 2, lead: 'Technomancer' },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          'Canoptek Doomstalker',
          'Canoptek Doomstalker',
          'Canoptek Doomstalker',
          'Canoptek Reanimator',
          'Deathmarks',
          'Canoptek Scarab Swarms'
        ]
      }
    },
    'destroyer-annihilation': {
      label: 'Destroyer Cult Onslaught (Nekrosor Ammentar, Annihilation & Cursed Legion)',
      dets: ['Annihilation Legion', 'Skyshroud Spearhead'],
      priority: ['Nekrosor Ammentar', 'Skorpekh Lord', 'Lokhust Lord', 'Hexmark Destroyer', 'Skorpekh Destroyers', 'Lokhust Heavy Destroyers', 'Lokhust Destroyers', 'Ophydian Destroyers', 'Flayed Ones', 'Doomsday Ark'],
      tiers: {
        500: [
          { name: 'Skorpekh Destroyers', lead: 'Skorpekh Lord' },
          'Ophydian Destroyers',
          'Lokhust Heavy Destroyers',
          'Lokhust Heavy Destroyers',
          'Flayed Ones'
        ],
        1000: [
          { name: 'Nekrosor Ammentar', solo: true },
          { name: 'Skorpekh Destroyers', lead: 'Skorpekh Lord' },
          { name: 'Lokhust Destroyers', lead: 'Lokhust Lord' },
          'Ophydian Destroyers',
          'Lokhust Heavy Destroyers',
          'Lokhust Heavy Destroyers',
          'Hexmark Destroyer',
          'Flayed Ones'
        ],
        2000: [
          { name: 'Nekrosor Ammentar', solo: true },
          { name: "C'tan Shard of the Nightbringer", solo: true },
          { name: 'Skorpekh Destroyers', lead: 'Skorpekh Lord' },
          { name: 'Skorpekh Destroyers', lead: 'Skorpekh Lord' },
          { name: 'Lokhust Destroyers', lead: 'Lokhust Lord' },
          'Ophydian Destroyers',
          'Ophydian Destroyers',
          'Lokhust Heavy Destroyers',
          'Lokhust Heavy Destroyers',
          'Lokhust Heavy Destroyers',
          'Doomsday Ark',
          'Hexmark Destroyer',
          'Flayed Ones',
          'Flayed Ones'
        ]
      }
    },
    'hypercrypt-arsenal': {
      label: 'Hypercrypt & Starshatter Arsenal (Monolith, Doomsday Arks & Teleport Phasing)',
      dets: ['Starshatter Arsenal'],
      priority: ['Imotekh the Stormlord', "C'tan Shard of the Void Dragon", 'Overlord', 'Plasmancer', 'Monolith', 'Doomsday Ark', 'Lokhust Heavy Destroyers', 'Tomb Blades', 'Immortals', 'Hexmark Destroyer', 'Deathmarks'],
      tiers: {
        500: [
          { name: 'Immortals', lead: 'Plasmancer' },
          'Doomsday Ark',
          'Tomb Blades',
          'Deathmarks'
        ],
        1000: [
          { name: 'Imotekh the Stormlord', solo: true },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          'Doomsday Ark',
          'Doomsday Ark',
          'Tomb Blades',
          'Hexmark Destroyer',
          'Lokhust Heavy Destroyers'
        ],
        2000: [
          { name: 'Monolith', solo: true },
          { name: "C'tan Shard of the Void Dragon", solo: true },
          { name: 'Imotekh the Stormlord', solo: true },
          { name: 'Immortals', mult: 2, lead: 'Plasmancer' },
          'Doomsday Ark',
          'Doomsday Ark',
          'Lokhust Heavy Destroyers',
          'Lokhust Heavy Destroyers',
          'Tomb Blades',
          'Tomb Blades',
          'Hexmark Destroyer',
          'Deathmarks'
        ]
      }
    }
  });

  registerFactionPresets('admech', 'haloscreed-clade', {
    'haloscreed-clade': {
      label: 'Haloscreed Battle Clade (Kataphron Breachers, Cawl & Noospheric Overrides)',
      dets: ['Haloscreed Battle Clade', 'Cohort Acquisitus'],
      avoid: ['Archaeopter Stratoraptor', 'Archaeopter Fusilave'],
      priority: ['Belisarius Cawl', 'Tech-Priest Manipulus', 'Tech-Priest Dominus', 'Skitarii Marshal', 'Kataphron Breachers', 'Skitarii Vanguard', 'Skitarii Rangers', 'Skorpius Disintegrator', 'Onager Dunecrawler', 'Skorpius Dunerider', 'Sicarian Infiltrators', 'Pteraxii Sterylizors'],
      tiers: {
        500: [
          { name: 'Kataphron Breachers', lead: 'Tech-Priest Manipulus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal' },
          'Skitarii Rangers',
          'Serberys Raiders'
        ],
        1000: [
          { name: 'Kataphron Breachers', mult: 2, lead: 'Tech-Priest Manipulus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Skitarii Rangers',
          'Onager Dunecrawler',
          'Sicarian Infiltrators',
          'Pteraxii Sterylizors'
        ],
        2000: [
          { name: 'Belisarius Cawl', solo: true },
          { name: 'Kataphron Breachers', mult: 2, lead: 'Tech-Priest Manipulus' },
          { name: 'Kataphron Breachers', mult: 2, lead: 'Tech-Priest Dominus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Skitarii Vanguard',
          'Skitarii Rangers',
          'Skorpius Disintegrator',
          'Skorpius Disintegrator',
          'Onager Dunecrawler',
          'Sicarian Infiltrators',
          'Pteraxii Sterylizors',
          'Serberys Raiders'
        ]
      }
    },
    'skitarii-hunter': {
      label: 'Skitarii Hunter Cohort & Battleline Web (Stealth Phalanx & Doctrina Crossfire)',
      dets: ['Skitarii Hunter Cohort', 'Cohort Acquisitus'],
      avoid: ['Archaeopter Stratoraptor', 'Archaeopter Fusilave'],
      priority: ['Skitarii Marshal', 'Sydonian Skatros', 'Skitarii Vanguard', 'Skitarii Rangers', 'Skorpius Dunerider', 'Ironstrider Ballistarii', 'Sydonian Dragoons with Taser Lances', 'Sicarian Infiltrators', 'Sicarian Ruststalkers', 'Pteraxii Sterylizors', 'Skorpius Disintegrator', 'Onager Dunecrawler'],
      tiers: {
        500: [
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Skitarii Rangers',
          'Ironstrider Ballistarii',
          'Sicarian Infiltrators'
        ],
        1000: [
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Skitarii Rangers',
          { name: 'Ironstrider Ballistarii', mult: 2 },
          { name: 'Sydonian Dragoons with Taser Lances', mult: 2 },
          'Sicarian Infiltrators',
          'Pteraxii Sterylizors'
        ],
        2000: [
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          { name: 'Skitarii Vanguard', transport: 'Skorpius Dunerider' },
          'Skitarii Rangers',
          'Skitarii Rangers',
          { name: 'Ironstrider Ballistarii', mult: 2 },
          { name: 'Ironstrider Ballistarii', mult: 2 },
          { name: 'Sydonian Dragoons with Taser Lances', mult: 3 },
          { name: 'Sicarian Ruststalkers', mult: 2 },
          'Sicarian Infiltrators',
          'Pteraxii Sterylizors',
          'Skorpius Disintegrator',
          { name: 'Sydonian Skatros', solo: true }
        ]
      }
    },
    'cybernetica-legion': {
      label: 'Cohort Cybernetica & Lords of the Forge (Kastelan Robots, Tanks & Enginseers)',
      dets: ['Lords of the Forge', 'Cohort Cybernetica'],
      avoid: ['Archaeopter Fusilave'],
      priority: ['Belisarius Cawl', 'Cybernetica Datasmith', 'Tech-Priest Enginseer', 'Kastelan Robots', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Skitarii Vanguard', 'Skitarii Rangers'],
      tiers: {
        500: [
          { name: 'Kastelan Robots', lead: 'Cybernetica Datasmith' },
          'Onager Dunecrawler',
          'Skitarii Vanguard',
          { name: 'Tech-Priest Enginseer', solo: true }
        ],
        1000: [
          { name: 'Kastelan Robots', mult: 2, lead: 'Cybernetica Datasmith' },
          'Skorpius Disintegrator',
          'Onager Dunecrawler',
          'Skitarii Vanguard',
          'Skitarii Rangers',
          { name: 'Tech-Priest Enginseer', solo: true }
        ],
        2000: [
          { name: 'Belisarius Cawl', solo: true },
          { name: 'Kastelan Robots', mult: 2, lead: 'Cybernetica Datasmith' },
          { name: 'Kastelan Robots', mult: 2, lead: 'Cybernetica Datasmith' },
          'Skorpius Disintegrator',
          'Skorpius Disintegrator',
          'Onager Dunecrawler',
          'Onager Dunecrawler',
          'Skitarii Vanguard',
          'Skitarii Rangers',
          { name: 'Tech-Priest Enginseer', solo: true }
        ]
      }
    },
    'rad-zone-corps': {
      label: 'Rad-Zone Bombardment & Eradication Cohort (Breachers, Fusiliers & Rad-Saturation)',
      dets: ['Rad-Zone Corps', 'Cohort Acquisitus'],
      avoid: ['Archaeopter Stratoraptor'],
      priority: ['Thulia Ghuld', 'Tech-Priest Manipulus', 'Skitarii Marshal', 'Kataphron Breachers', 'Kataphron Destroyers', 'Hastarii Fusiliers', 'Skitarii Vanguard', 'Skitarii Rangers', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Pteraxii Skystalkers'],
      tiers: {
        500: [
          { name: 'Kataphron Destroyers', lead: 'Tech-Priest Manipulus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal' },
          'Onager Dunecrawler',
          'Serberys Sulphurhounds'
        ],
        1000: [
          { name: 'Thulia Ghuld', solo: true },
          { name: 'Kataphron Breachers', lead: 'Tech-Priest Manipulus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Hastarii Fusiliers',
          'Onager Dunecrawler',
          'Skitarii Rangers',
          'Pteraxii Skystalkers'
        ],
        2000: [
          { name: 'Thulia Ghuld', solo: true },
          { name: 'Kataphron Breachers', mult: 2, lead: 'Tech-Priest Manipulus' },
          { name: 'Kataphron Destroyers', mult: 2, lead: 'Tech-Priest Dominus' },
          { name: 'Skitarii Vanguard', lead: 'Skitarii Marshal', transport: 'Skorpius Dunerider' },
          'Hastarii Fusiliers',
          'Hastarii Exterminators',
          'Onager Dunecrawler',
          'Onager Dunecrawler',
          'Skorpius Disintegrator',
          'Skitarii Rangers',
          'Pteraxii Sterylizors',
          'Sicarian Infiltrators'
        ]
      }
    },
    'data-psalm-cult': {
      label: 'Data-Psalm Conclave (Electro-Priests, Kataphrons & Cult Mechanicus Benedictions)',
      dets: ['Data-Psalm Conclave', 'Luminen Auto-choir'],
      avoid: ['Archaeopter Stratoraptor', 'Archaeopter Fusilave'],
      priority: ['Tech-Priest Dominus', 'Tech-Priest Manipulus', 'Technoarcheologist', 'Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Kataphron Breachers', 'Kataphron Destroyers', 'Skorpius Dunerider', 'Skitarii Vanguard', 'Skitarii Rangers', 'Onager Dunecrawler'],
      tiers: {
        500: [
          { name: 'Fulgurite Electro-Priests', mult: 2, lead: 'Tech-Priest Dominus', transport: 'Skorpius Dunerider' },
          'Kataphron Breachers',
          'Skitarii Vanguard'
        ],
        1000: [
          { name: 'Fulgurite Electro-Priests', mult: 2, lead: 'Tech-Priest Dominus', transport: 'Skorpius Dunerider' },
          { name: 'Corpuscarii Electro-Priests', mult: 2, lead: 'Tech-Priest Manipulus', transport: 'Skorpius Dunerider' },
          'Kataphron Breachers',
          'Skitarii Vanguard',
          'Skitarii Rangers'
        ],
        2000: [
          { name: 'Belisarius Cawl', solo: true },
          { name: 'Fulgurite Electro-Priests', mult: 2, lead: 'Tech-Priest Dominus', transport: 'Skorpius Dunerider' },
          { name: 'Corpuscarii Electro-Priests', mult: 2, lead: 'Tech-Priest Manipulus', transport: 'Skorpius Dunerider' },
          { name: 'Kataphron Breachers', mult: 2, lead: 'Tech-Priest Manipulus' },
          { name: 'Kataphron Destroyers', lead: 'Technoarcheologist' },
          'Skitarii Vanguard',
          'Skitarii Rangers',
          'Onager Dunecrawler',
          'Skorpius Disintegrator'
        ]
      }
    }
  });

})(typeof globalThis !== 'undefined' ? globalThis : window);
