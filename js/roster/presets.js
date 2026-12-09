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
          'Contemptor-Galatus Dreadnought',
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
          'Prosecutors',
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
          { name: 'Boyz Mob', mult: 2, lead: 'Painboy' },
          { name: 'Breaka Boyz', transport: 'Trukk' },
          { name: 'Burna Boyz', transport: 'Trukk', spec: { 'Rokkit Launcha': 1 } },
          'Gretchin'
        ],
        1000: [
          { name: 'Boyz Mob', mult: 2, lead: 'Warboss' },
          { name: 'Boyz Mob', mult: 2, lead: 'Weirdboy' },
          { name: 'Nobz', lead: 'Painboy', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Trukk' },
          'Stormboyz',
          'Gretchin',
          'Gretchin'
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
          { name: 'Breaka Boyz', transport: 'Trukk' },
          'Gretchin',
          'Gretchin'
        ],
        1000: [
          { name: 'Meganobz', mult: 2, lead: 'Warboss in Mega Armour', transport: 'Battlewagon' },
          { name: 'Nobz', lead: 'Warboss', transport: 'Trukk' },
          { name: 'Breaka Boyz', transport: 'Battlewagon' },
          'Stormboyz',
          'Gretchin'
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
          'Foetid Bloat-drone',
          'Death Guard Cultists'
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
          'Death Guard Cultists',
          'Nurglings'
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
          'Chaos Predator Destructor',
          'Death Guard Cultists'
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
          'Biovores',
          'Ripper Swarms'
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
          { name: "Von Ryan's Leapers", mult: 2 },
          'Termagants'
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
          'Biovores',
          'Ripper Swarms'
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
          { name: 'Ripper Swarms', mult: 2 },
          'Mucolid Spores'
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
          'Neurogaunts',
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
          'Flesh Hounds',
          'Nurglings'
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
          'Blue Horrors',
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
          'Raptors',
          'Cultist Mob'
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
          'Warp Talons',
          'Chaos Bikers',
          'Cultist Mob'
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
          'Raptors',
          'Cultist Mob'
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
          'Traitor Guardsmen Squad',
          'Cultist Mob'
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
          'Wraithlord',
          'War Walkers',
          'Rangers'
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
          { name: 'Dire Avengers', lead: 'Autarch', transport: 'Wave Serpent' },
          { name: 'Howling Banshees', transport: 'Wave Serpent' },
          'Striking Scorpions'
        ],
        1000: [
          { name: 'Dire Avengers', lead: 'Asurmen' },
          { name: 'Howling Banshees', lead: 'Jain Zar', transport: 'Wave Serpent' },
          { name: 'Fire Dragons', transport: 'Wave Serpent' },
          'Striking Scorpions',
          'Swooping Hawks',
          'Guardian Defenders'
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
          { name: 'Neophyte Hybrids', lead: 'Benefictus' },
          'Purestrain Genestealers'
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

})(typeof globalThis !== 'undefined' ? globalThis : window);
