// js/ai/custodes.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function') return;

  /* ---- Live Namespace Getters & Defensive Helpers (Load-Order Safe) ---- */

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }
  function rules() { return WH.rules || {}; }
  function ai() { return WH.ai || {}; }
  function data() { return WH.data || {}; }

  function pl(p) {
    var A = ai();
    return A.pl ? A.pl(p) : ('Player ' + (p ? 'B' : 'A'));
  }

  function hasU(u, name) {
    var A = ai();
    return A.hasU ? A.hasU(u, name) : !!(u && (u.name === name || u.ldr === name));
  }

  function hasDet(armSide, detName) {
    var A = ai();
    if (A.hasDet) return A.hasDet(armSide, detName);
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function clampZ(p, x0, y0, x1, y1) {
    var A = ai();
    if (A.clampZ) return A.clampZ(p, x0, y0, x1, y1);
    return p ? { x: Math.max(x0 + 1, Math.min(x1 - 1, p.x)), y: Math.max(y0 + 1, Math.min(y1 - 1, p.y)) } : null;
  }

  function bgStartOf(u) {
    var A = ai();
    return A.bgStartOf ? A.bgStartOf(u) : (u.n - (u.ln || 0));
  }

  function bgAliveOf(u) {
    var A = ai();
    return A.bgAliveOf ? A.bgAliveOf(u) : (u.models || []).filter(function (m) { return !m.ld; }).length;
  }

  function dmgOf(v) {
    var A = ai();
    if (A.dmgOf) return A.dmgOf(v);
    var R = rules();
    return ((v && v.models) || []).reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(v, m.j) : 1);
      return s + (mx > 1 ? mx - (m.w != null ? m.w : mx) : 0);
    }, 0);
  }

  function visT(u, maxR, C) {
    var A = ai();
    if (A.visT) return A.visT(u, maxR, C);
    var G = geo();
    return ((C && C.units) || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length &&
        G.los && G.los(u, t, C.tNo, C.terrain) &&
        (!maxR || (u.models || []).some(function (m) {
          return (t.models || []).some(function (o) { return G.ed(m, o) <= maxR; });
        }));
    });
  }

  function unitRole(u, C) {
    var A = ai();
    return A.unitRole11e ? A.unitRole11e(u, C) : 'hybrid';
  }

  function ctrlOf(C) {
    var A = ai();
    return A.ctrlOf ? A.ctrlOf(C) : [];
  }

  function homeObjOf(C) {
    var A = ai();
    return A.homeObj ? A.homeObj(C) : null;
  }

  function midsOf(C) {
    var A = ai();
    return A.mids ? A.mids(C) : [];
  }

  /* ============================================================================
   * 1. COMPLETE 11TH EDITION ADEPTUS CUSTODES ROLE CLASSIFICATION
   * Aligned with js/factions/custodes.js (all 29 datasheets & 13 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Prosecutors',
      'Witchseekers'
    ],
    artillery: [],
    gunline: [
      'Caladius Grav-Tank',
      'Caladius Annihilator Grav-Tank',
      'Pallas Grav-Attack',
      'Ares Gunship'
    ]
  };

  var DEFAULT_KATAH = {
    con: ['Conservai', 'May perform actions while Engaged or Battle-shocked, and shoot while performing actions.'],
    cal: ['Calistus', 'May move through all models during Normal, Advance or Fall Back moves (+2" Move in Solar Watch).'],
    sal: ['Salvus', 'Ranged attacks ignore negative modifiers to BS, Hit rolls and Wound rolls (+6" Range in Aquilon Shield).'],
    dac: ['Dacatarai', 'Re-roll Hit rolls of 1 in melee against targets that are not Monster, Vehicle or Titanic.'],
    kap: ['Kaptaris', 'Incoming melee attacks suffer -1 to Hit rolls.'],
    ren: ['Rendax', 'Melee attacks gain Lethal Hits against Monster, Vehicle and Titanic targets.']
  };

  /* ---- Competitive Unit Buckets ---- */

  // Core Custodian Bricks (2+/4++ Objective Anvils & Primary Scorers)
  var CORE_PHALANX_RE = /^(Custodian Wardens|Custodian Guard|Sentinel Guard)$/;

  // Deep-Strike & High-Impact Scalpels / Terminators
  var TERMINATOR_SCALPEL_RE = /^(Allarus Custodians|Shield-Captain in Allarus Armour|Aquilon Terminators with Solarite Power Gauntlets|Aquilon Terminators with Solarite Power Talons)$/;

  // Fast Flanking & Lance/Turbo-Boost Strikers
  var FAST_STRIKER_RE = /^(Vertus Praetors|Gyrfalcon Jetbike Sodality|Shield-Captain on Dawneagle Jetbike|Venatari with Verutum Lances|Venatari with Kinetic Destroyers)$/;

  // Venerable & Heavy Dreadnought Walkers
  var DREADNOUGHT_RE = /^(Telemon Heavy Dreadnought|Contemptor-Achillus Dreadnought|Contemptor-Galatus Dreadnought)$/;

  // Anathema Psykana (Sisters of Silence)
  var SISTERS_RE = /^(Prosecutors|Witchseekers|Vigilators|Knight-Centura)$/;

  // Dedicated Monster / Vehicle / Character Hunters
  var HEAVY_SLAYER_MELEE_RE = /^(Trajann Valoris|Allarus Custodians|Shield-Captain in Allarus Armour|Aquilon Terminators with Solarite Power Gauntlets|Telemon Heavy Dreadnought|Contemptor-Achillus Dreadnought|Blade Champion|Custodian Wardens)$/;

  // Units eligible for Vigil Unending (1 CP resurrect 1 Custodian model)
  var VIGIL_ELIGIBLE_RE = /^(Allarus Custodians|Custodian Wardens|Sentinel Guard|Custodian Guard)$/;

  // Units that gain major combat bonuses when finishing a Charge move
  var CHARGE_BONUS_UNIT_RE = /^(Vertus Praetors|Venatari with Verutum Lances|Contemptor-Achillus Dreadnought)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 13 DETACHMENTS COVERED)
   * Note: aggressiveDeepStrikeRound: 99 delegates Reinforcements arrival to our
   * smart onEndOfMovement handler (proper post-move timing + Lions 6" spacing).
   * ============================================================================ */

  var goldenPhalanxProfile = {
    label: 'Golden Phalanx (Guardians / Aquilon / Emissaries / Companions)',
    preferredDetachments: [
      'Guardians of the Throne',
      'Aquilon Shield',
      'Emissaries Imperatus',
      'Honoured Companions',
      'Shadowkeepers'
    ],
    roleWeights: {
      melee: 1.4,
      hybrid: 1.48,
      transport: 1.25,
      screen: 1.15,
      gunline: 1.18,
      artillery: 0.9,
      aircraft: 0.9
    },
    advanceBias: 0.95,
    stageInCover: 1.28,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: [
        'Custodian Wardens',
        'Sentinel Guard',
        'Custodian Guard',
        'Trajann Valoris',
        'Blade Champion',
        'Shield-Captain',
        'Contemptor-Galatus Dreadnought',
        'Contemptor-Achillus Dreadnought',
        'Telemon Heavy Dreadnought',
        'Coronus Grav-Carrier'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers', 'Anathema Psykana Rhino'],
      reservesUnits: [
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Venatari with Verutum Lances',
        'Venatari with Kinetic Destroyers'
      ],
      preferRuinsFor: [
        'Custodian Wardens',
        'Custodian Guard',
        'Sentinel Guard',
        'Vigilators',
        'Trajann Valoris',
        'Blade Champion'
      ],
      transportPairs: {
        'Coronus Grav-Carrier': [
          'Custodian Wardens',
          'Custodian Guard',
          'Sentinel Guard',
          'Blade Champion',
          'Shield-Captain',
          'Trajann Valoris'
        ],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Prosecutors', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Custodian Guard', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true,
      keepCounterOffensiveCp: true
    },
    movement: {
      disembarkEnemyDist: 18,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 11,
      trajannAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Blade Champion',
        'Trajann Valoris',
        'Contemptor-Achillus Dreadnought',
        'Allarus Custodians',
        'Custodian Guard',
        'Sentinel Guard',
        'Custodian Wardens',
        'Shield-Captain',
        'Contemptor-Galatus Dreadnought',
        'Telemon Heavy Dreadnought',
        'Vigilators'
      ]
    }
  };

  var lionsDeepStrikeProfile = {
    label: 'Lions of the Emperor (Isolated Elites & Terminator Hunters)',
    preferredDetachments: [
      'Lions of the Emperor',
      'Dread Host',
      'Auric Champions',
      "Emperor's Chosen"
    ],
    roleWeights: {
      melee: 1.48,
      hybrid: 1.48,
      gunline: 1.25,
      screen: 1.1,
      transport: 1.1,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 1.05,
    stageInCover: 1.3,
    objectiveBias: 1.25,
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
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: [
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets',
        'Aquilon Terminators with Solarite Power Talons',
        'Venatari with Verutum Lances',
        'Venatari with Kinetic Destroyers'
      ],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Vigilators'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Allarus Custodians', 'Custodian Wardens']
      }
    },
    command: {
      useVigilUnending: true,
      keepCounterOffensiveCp: true
    },
    movement: {
      disembarkEnemyDist: 18,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 11,
      lionsIsolationRange: 6.2,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.15,
      clearScreensMultiplier: 1.45,
      targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets',
        'Aquilon Terminators with Solarite Power Talons',
        'Venatari with Verutum Lances',
        'Blade Champion',
        'Trajann Valoris',
        'Custodian Wardens',
        'Custodian Guard',
        'Sentinel Guard',
        'Vigilators'
      ]
    }
  };

  var solarSpearheadProfile = {
    label: 'Solar & Grav Spearhead (Solar Watch / Grav-assault Blitz)',
    preferredDetachments: ['Solar Watch', 'Grav-assault Force'],
    roleWeights: {
      hybrid: 1.52,
      melee: 1.38,
      transport: 1.35,
      gunline: 1.35,
      screen: 1.05,
      artillery: 0.9,
      aircraft: 1.05
    },
    advanceBias: 1.32,
    stageInCover: 1.0,
    objectiveBias: 1.2,
    deploy: {
      forwardUnits: [
        'Vertus Praetors',
        'Gyrfalcon Jetbike Sodality',
        'Shield-Captain on Dawneagle Jetbike',
        'Coronus Grav-Carrier',
        'Venatari with Verutum Lances',
        'Custodian Guard',
        'Custodian Wardens',
        'Blade Champion'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers', 'Anathema Psykana Rhino'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Kinetic Destroyers'],
      preferRuinsFor: ['Custodian Guard', 'Custodian Wardens', 'Sentinel Guard'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Guard', 'Sentinel Guard', 'Custodian Wardens', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Witchseekers', 'Vigilators', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Guard', 'Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true,
      keepCounterOffensiveCp: true
    },
    movement: {
      advanceCavalryAndVehicles: true,
      disembarkEnemyDist: 19,
      stageInRuinsAboveDist: 11,
      kiteGunlineBelowDist: 10,
      trajannAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.0,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Shield-Captain on Dawneagle Jetbike',
        'Vertus Praetors',
        'Venatari with Verutum Lances',
        'Blade Champion',
        'Trajann Valoris',
        'Gyrfalcon Jetbike Sodality',
        'Custodian Guard',
        'Custodian Wardens'
      ]
    }
  };

  var moritoiAncientsProfile = {
    label: 'Might of the Moritoi (Venerable Dreadnought Juggernauts)',
    preferredDetachments: ['Might of the Moritoi'],
    roleWeights: {
      melee: 1.48,
      hybrid: 1.5,
      gunline: 1.25,
      transport: 1.15,
      screen: 1.1,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 1.15,
    stageInCover: 1.05,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Telemon Heavy Dreadnought',
        'Contemptor-Achillus Dreadnought',
        'Contemptor-Galatus Dreadnought',
        'Custodian Wardens',
        'Custodian Guard',
        'Sentinel Guard',
        'Trajann Valoris',
        'Blade Champion'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Pallas Grav-Attack'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Verutum Lances'],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true,
      keepCounterOffensiveCp: true
    },
    movement: {
      disembarkEnemyDist: 18,
      stageInRuinsAboveDist: 11,
      kiteGunlineBelowDist: 10,
      trajannAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.2,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Contemptor-Achillus Dreadnought',
        'Telemon Heavy Dreadnought',
        'Contemptor-Galatus Dreadnought',
        'Trajann Valoris',
        'Blade Champion',
        'Custodian Wardens',
        'Custodian Guard'
      ]
    }
  };

  var nullMaidenProfile = {
    label: 'Null Maiden Vigil (Talons & Anathema Psykana Disruption)',
    preferredDetachments: ['Null Maiden Vigil'],
    roleWeights: {
      melee: 1.4,
      hybrid: 1.42,
      screen: 1.35,
      transport: 1.3,
      gunline: 1.2,
      artillery: 0.9,
      aircraft: 0.9
    },
    advanceBias: 1.15,
    stageInCover: 1.2,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: [
        'Anathema Psykana Rhino',
        'Vigilators',
        'Knight-Centura',
        'Witchseekers',
        'Custodian Wardens',
        'Custodian Guard',
        'Sentinel Guard',
        'Blade Champion',
        'Trajann Valoris'
      ],
      backlineUnits: [
        'Caladius Annihilator Grav-Tank',
        'Caladius Grav-Tank',
        'Prosecutors'
      ],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Verutum Lances'],
      preferRuinsFor: ['Vigilators', 'Custodian Wardens', 'Custodian Guard', 'Witchseekers'],
      transportPairs: {
        'Anathema Psykana Rhino': ['Vigilators', 'Knight-Centura', 'Witchseekers', 'Prosecutors'],
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: {
      useVigilUnending: true,
      keepCounterOffensiveCp: true
    },
    movement: {
      disembarkEnemyDist: 18,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      trajannAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.45,
      targetPriority: ['Psyker', 'Infantry', 'Character', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Knight-Centura',
        'Vigilators',
        'Blade Champion',
        'Trajann Valoris',
        'Custodian Wardens',
        'Custodian Guard',
        'Allarus Custodians'
      ]
    }
  };

  var PROFILES = {
    'default': goldenPhalanxProfile,
    'golden-phalanx': goldenPhalanxProfile,
    'lions-deep-strike': lionsDeepStrikeProfile,
    'solar-spearhead': solarSpearheadProfile,
    'moritoi-ancients': moritoiAncientsProfile,
    'null-maiden-vigil': nullMaidenProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & GEOMETRY HELPERS
   * ============================================================================ */

  function getKtTable() {
    var D = data();
    return (D && D.KT) || DEFAULT_KATAH;
  }

  function liveModelsOf(u, cur) {
    if (!u || !Array.isArray(u.models)) return [];
    if (!Array.isArray(cur)) return u.models.filter(function (m) { return m.placed !== false; });
    return u.models
      .map(function (m) {
        var found = cur.find(function (z) { return z.id === m.id; });
        return found ? Object.assign({}, m, found) : m;
      })
      .filter(function (m) { return m.placed !== false; });
  }

  function unitMinDistToUnit(a, b, cur) {
    var G = geo();
    var ma = liveModelsOf(a, cur);
    var mb = liveModelsOf(b, cur);
    if (!ma.length || !mb.length) return 999;
    var best = 999;
    ma.forEach(function (m) {
      mb.forEach(function (o) {
        var d = G.ed ? G.ed(m, o) : G.dist(m, o);
        if (d < best) best = d;
      });
    });
    return best;
  }

  function minEnemyEdgeDist(u, C, cur) {
    var G = geo();
    var myModels = liveModelsOf(u, cur);
    var enemies = ((cur || C.all) || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
    if (!myModels.length || !enemies.length) return 999;
    var best = 999;
    myModels.forEach(function (m) {
      enemies.forEach(function (e) {
        var d = G.ed ? G.ed(m, e) : G.dist(m, e);
        if (d < best) best = d;
      });
    });
    return best;
  }

  function estPostMoveChargeNeed(u, C, Mv, cur, targetUnit) {
    var G = geo();
    var R = rules();
    var edgeD = targetUnit ? unitMinDistToUnit(u, targetUnit, cur) : minEnemyEdgeDist(u, C, cur);
    if (edgeD >= 900) return 999;
    var er = G.ENGAGEMENT_RANGE || 2;
    var shPen = R.isShaken && R.isShaken(u, C) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
    var chBonus = mvMod.chargeBonus || 0;
    return Math.max(0, edgeD - (Mv || 0) - er + shPen - chBonus);
  }

  function findTrajann(C, p, cur) {
    var trj = (C.units || []).find(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).length &&
        (z.name === 'Trajann Valoris' || z.ldr === 'Trajann Valoris');
    });
    if (!trj) return null;
    return cur ? Object.assign({}, trj, { models: liveModelsOf(trj, cur) }) : trj;
  }

  function isWithinTrajannAura(u, C, cur) {
    if (!u || /Monster|Vehicle/i.test(u.kw || '')) return false;
    if (u.name === 'Trajann Valoris' || u.ldr === 'Trajann Valoris') return true;
    var trj = findTrajann(C, u.p, cur);
    if (!trj) return false;
    return unitMinDistToUnit(u, trj, cur) <= 6 + 1e-9;
  }

  function isOnAnyObjective(u, C, cur) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    var ms = liveModelsOf(u, cur);
    return ms.some(function (m) {
      return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
    });
  }

  function heldObjectiveIndex(u, C, cur) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    var ms = liveModelsOf(u, cur);
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (ms.some(function (m) { return M.objIn && M.objIn(m, o, C.terrain); })) {
        return i;
      }
    }
    return -1;
  }

  function hasFriendlyBackupOnObj(u, obj, C, cur) {
    var M = maps();
    return (C.units || []).some(function (z) {
      if (z.p !== u.p || z.id === u.id || z.status !== 'placed' || z.bs) return false;
      return liveModelsOf(z, cur).some(function (m) {
        return M.objIn && M.objIn(m, obj, C.terrain);
      });
    });
  }

  // Assigns Custodes bricks across the two No-Man's-Land midboard objectives ("2-NML Triangle")
  function assignedMidObjective(u, C) {
    var mids = midsOf(C);
    if (!mids.length) return homeObjOf(C);
    if (mids.length === 1) return mids[0];

    var cc = ctrlOf(C);
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx0 = objs.indexOf(mids[0]);
    var idx1 = objs.indexOf(mids[1]);
    var open0 = idx0 < 0 || !cc[idx0] || cc[idx0].h !== u.p;
    var open1 = idx1 < 0 || !cc[idx1] || cc[idx1].h !== u.p;

    // If one mid objective is already securely ours and the other is contested/unheld, reinforce the contested one!
    if (open0 && !open1) return mids[0];
    if (open1 && !open0) return mids[1];

    var pushers = (C.units || [])
      .filter(function (z) {
        return z.p === u.p && (z.models || []).length &&
          !/Transport|Aircraft/i.test(z.kw || '') &&
          !/^(Caladius|Pallas|Ares|Prosecutors)/.test(z.name || '');
      })
      .map(function (z) { return z.id; })
      .sort();
    var slot = Math.max(0, pushers.indexOf(u.id));
    return mids[slot % 2] || mids[0];
  }

  function pickPreferredCustodesPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var armSide = C.arm && C.arm[u.p];
    var wantsTyrants = uName === 'Allarus Custodians' || u.ldr === 'Shield-Captain in Allarus Armour' ||
      hasDet(armSide, 'Auric Champions');
    var wantsArmor = HEAVY_SLAYER_MELEE_RE.test(uName) || /^Vertus Praetors|^Gyrfalcon/.test(uName);
    var wantsCharacters = u.ldr === 'Blade Champion' || uName === 'Blade Champion' || wantsTyrants;
    var wantsPsykers = SISTERS_RE.test(uName);
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsPsykers && /Psyker/i.test(kw)) {
        mult *= 0.6;
      } else if (wantsCharacters && (/Character/i.test(kw) || t.ldr)) {
        mult *= 0.72;
      } else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) {
        mult *= 0.76;
      } else if (SISTERS_RE.test(uName) && /Titanic|Vehicle|Monster/i.test(kw) && !/Psyker/i.test(kw)) {
        mult *= 1.55; // Sisters avoid suiciding into heavy armor
      }

      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (onObj) {
        // Sentinel Guard & Custodian Guard get huge datasheet bonuses fighting on Objectives
        mult *= /^(Sentinel Guard|Custodian Guard)$/.test(uName) ? 0.72 : 0.82;
      }

      var effDist = edgeD * mult;
      if (!best || effDist < best.effDist) {
        best = { unit: t, cen: cen, edgeD: edgeD, d: G.dist(c0, cen), effDist: effDist };
      }
    });
    return best;
  }

  // Chooses the optimal 11e Martial Ka'tah stance for unit `x` with zero wasted/redundant buffs
  function chooseOptimalKatah(x, C) {
    var R = rules();
    var armSide = C.arm && C.arm[x.p];
    var isGuardians = hasDet(armSide, 'Guardians of the Throne');
    var isEmpChosen = hasDet(armSide, "Emperor's Chosen");
    var isSolar = hasDet(armSide, 'Solar Watch');
    var isLions = hasDet(armSide, 'Lions of the Emperor');
    var hasRerollHit1 = isEmpChosen || (!isLions && isWithinTrajannAura(x, C));

    var ws = R.WPof ? R.WPof(x, C) : (x.wps || []);
    var meleeScore = ws
      .filter(function (w) { return w.t === 'm' && R.usable(w); })
      .reduce(function (s, w) { return s + R.avg(w.A) * (w.S || 4); }, 0);
    var rangedScore = ws
      .filter(function (w) { return w.t === 'r' && R.usable(w) && !/\bTorrent\b/i.test(w.kw || ''); })
      .reduce(function (s, w) { return s + R.avg(w.A) * (w.S || 4); }, 0);

    var Mv = R.Mof ? (R.Mof(x, C) || 8) : 8;
    var engagedNow = R.eng && R.eng(x, C);
    var onObj = isOnAnyObjective(x, C);
    var edgeEn = minEnemyEdgeDist(x, C);

    var enemies = (C.units || []).filter(function (t) {
      return t.p !== x.p && t.status === 'placed' && (t.models || []).length;
    });
    var armorInReach = enemies.some(function (t) {
      return /Vehicle|Monster|Titanic/i.test(t.kw || '') && unitMinDistToUnit(x, t) <= (Mv + 10.5);
    });
    var infInReach = enemies.some(function (t) {
      return !/Vehicle|Monster|Titanic/i.test(t.kw || '') && unitMinDistToUnit(x, t) <= (Mv + 10.5);
    });
    var meleeThreatNear = enemies.some(function (t) {
      return R.hasM && R.hasM(t, C) && unitMinDistToUnit(x, t) <= 14;
    });
    var screenBlocking = !engagedNow && !/Fly/i.test(x.kw || '') && enemies.some(function (t) {
      return (t.cost <= 95 || /Battleline|Swarm|Beast/i.test(t.kw || '')) && unitMinDistToUnit(x, t) <= 7;
    });

    // 1. Cleanse Secondary Utility: if holding Cleanse ('d') and sitting on a safe objective with Sisters
    var hand = (C.dk && C.dk[x.p] && C.dk[x.p].hand) || [];
    if (hand.indexOf('d') >= 0 && onObj && /^(Prosecutors|Witchseekers)$/.test(x.name || '') && edgeEn > 12) {
      return {
        k: 'con',
        why: 'it holds an Objective while Cleanse is in hand, allowing action + shooting'
      };
    }

    // 2. Solar Watch Favoured Ka'tah (Calistus = +2" Move & move through enemy models!)
    if (isSolar && (!engagedNow && edgeEn > (Mv + 7) || (engagedNow && CHARGE_BONUS_UNIT_RE.test(x.name || '')))) {
      return {
        k: 'cal',
        why: 'Solar Watch grants +2" Move in Calistus and lets it pass through models for positioning/Fall Back + Charge'
      };
    }

    // 3. Screen Bypass or Long Traversal across the board
    if (screenBlocking && CORE_PHALANX_RE.test(x.name || '')) {
      return {
        k: 'cal',
        why: 'enemy screens are within 7 Units and Calistus lets it walk straight through them'
      };
    }
    if (!engagedNow && !onObj && edgeEn > (Mv + 12) && rangedScore < 18) {
      return {
        k: 'cal',
        why: 'enemies and contested objectives are far away, maximizing board traversal'
      };
    }

    // 4. Rendax (Lethal Hits vs Monster/Vehicle/Titanic) — skip if Guardians of the Throne or Sentinel Guard on Obj already grants Lethal Hits!
    var alreadyHasLethalVsArmor = isGuardians || (x.name === 'Sentinel Guard' && onObj);
    if (meleeScore > 0 && armorInReach && !alreadyHasLethalVsArmor) {
      return {
        k: 'ren',
        why: 'enemy Monster/Vehicle armor is within melee threat range and Rendax grants Lethal Hits'
      };
    }

    // 5. Kaptaris (-1 incoming melee Hit) when holding an Objective against melee pressure or when offensive stances are already covered
    if (onObj && (engagedNow || meleeThreatNear) && (/^(Custodian Wardens|Sentinel Guard)$/.test(x.name || '') || (alreadyHasLethalVsArmor && hasRerollHit1))) {
      return {
        k: 'kap',
        why: 'it anchors an Objective under melee threat and Kaptaris imposes -1 to incoming melee Hit rolls'
      };
    }

    // 6. Dacatarai (re-roll Hit 1s vs non-Monster/Vehicle) — skip if Emperor's Chosen or Trajann aura already re-rolls Hit 1s!
    if (meleeScore > 0 && infInReach && !hasRerollHit1) {
      return {
        k: 'dac',
        why: 'non-Vehicle enemies are within charge range and Dacatarai re-rolls melee Hit rolls of 1'
      };
    }

    // 7. Salvus (ignore Cover, Stealth & negative BS/Hit/Wound modifiers) for ranged firefights outside charge range
    if (rangedScore > 0 && !engagedNow && (edgeEn > (Mv + 8) || /^(Venatari with Kinetic Destroyers|Gyrfalcon Jetbike Sodality|Prosecutors)$/.test(x.name || ''))) {
      return {
        k: 'sal',
        why: 'it is operating at ranged engagement distance and Salvus ignores Benefit of Cover and negative modifiers'
      };
    }

    // 8. Smart default: Kaptaris if melee threat is close (or offensive re-rolls already active), otherwise Salvus
    if (engagedNow || meleeThreatNear || meleeScore >= rangedScore) {
      return {
        k: 'kap',
        why: hasRerollHit1
          ? 'Hit re-rolls are already active, making Kaptaris (-1 incoming melee Hit) strictly superior'
          : 'Kaptaris protects elite Custodian models in close combat'
      };
    }
    return {
      k: 'sal',
      why: 'Salvus strips Benefit of Cover and negative Hit/Wound penalties on ranged fire'
    };
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS DIRECTLY INTO general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Objective Anchor (45-55 pt Sisters First!) ---- */
    pickAnchor: function (L) {
      // 1. Unattached Prosecutors (45 pts, OC2, 24" RF Boltguns)
      var plainPros = L.find(function (x) { return x.name === 'Prosecutors' && !x.ldr; });
      if (plainPros) return plainPros;

      // 2. Unattached Witchseekers (55 pts, auto-Overwatch on Objectives!)
      var plainSeekers = L.find(function (x) { return x.name === 'Witchseekers' && !x.ldr; });
      if (plainSeekers) return plainSeekers;

      // 3. Any Sister squad before spending 200+ pt Custodians on backfield duty
      var anySister = L.find(function (x) { return SISTERS_RE.test(x.name || '') && !x.ldr; });
      if (anySister) return anySister;

      // 4. Pure Custodes list with no Sisters: use a backline Caladius if present, else cheapest unattached unit
      var backTank = L.find(function (x) { return /^Caladius/.test(x.name || ''); });
      if (backTank) return backTank;

      var unattached = L.filter(function (x) { return !x.ldr; });
      if (unattached.length) {
        return unattached.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Strict Faction & Role Transport Pairing ---- */
    canEmbark: function (u, t, C) {
      if (!u || !t) return false;
      var uName = u.name || '';
      var tName = t.name || '';
      var uKw = u.kw || '';

      // Never embark Deep-Strike Terminators/Venatari into ground transports if they belong in Teleportarium
      if (/^(Allarus|Aquilon|Venatari)/.test(uName) && tName !== 'Orion Assault Dropship') {
        return false;
      }

      // Anathema Psykana Rhino: Sisters of Silence Infantry ONLY (prioritize Vigilators & Witchseekers; keep solo Prosecutors out for Home Obj)
      if (tName === 'Anathema Psykana Rhino') {
        if (!(/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw))) return false;
        if (uName === 'Prosecutors') {
          var otherPros = (C.units || []).some(function (z) {
            return z.p === u.p && z.id !== u.id && z.name === 'Prosecutors' && z.status !== 'embarked';
          });
          return otherPros;
        }
        return true;
      }

      // Coronus Grav-Carrier: Non-Anathema Custodes Infantry bricks ONLY
      if (tName === 'Coronus Grav-Carrier') {
        return !/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw) &&
          /^(Custodian Wardens|Custodian Guard|Sentinel Guard|Blade Champion|Shield-Captain|Trajann Valoris)$/.test(uName);
      }

      // Orion Assault Dropship: only load if army has plenty of on-board presence
      if (tName === 'Orion Assault Dropship') {
        return !/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw);
      }

      return false;
    },

    /* ---- Deployment: Forward Ruin Staging, Backline Tank Lanes & Lions Spacing ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var armSide = C.arm && C.arm[u.p];
      var isLions = hasDet(armSide, 'Lions of the Emperor');
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // Backline Grav-Tanks: stage deep with long firing lanes
      if (/^(Caladius|Ares)/.test(uName)) {
        var tankCount = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && /^(Caladius|Ares)/.test(z.name || '');
        }).length;
        var offset = (tankCount % 2 ? 1 : -1) * (8 + tankCount * 4);
        var backRef = dw
          ? { x: (rect.x0 + rect.x1) / 2 + offset, y: rect.y0 + 3 }
          : { x: rect.x0 + 3, y: (rect.y0 + rect.y1) / 2 + offset };
        return clampZ(backRef, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // Forward Custodes Infantry, Walkers & Jetbikes: stage opposite the assigned NML Objective (inside Ruins if Infantry)
      var midTgt = assignedMidObjective(u, C);
      var placedCustodes = (C.units || []).filter(function (z) {
        return z.p === u.p && z.status === 'placed' && !/Vehicle/i.test(z.kw || '');
      });

      var fwdRef = midTgt
        ? (dw ? { x: midTgt.x, y: rect.y1 - 1.8 } : { x: rect.x1 - 1.8, y: midTgt.y })
        : (dw ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 1.8 } : { x: rect.x1 - 1.8, y: (rect.y0 + rect.y1) / 2 });

      // Lions of the Emperor: spread non-Vehicle units >6.5" apart across deployment zone!
      if (isLions && !/Vehicle/i.test(u.kw || '') && placedCustodes.length) {
        var candidates = [-12, 12, -6.5, 6.5, -18, 18, 0].map(function (delta) {
          var pt = dw
            ? { x: (rect.x0 + rect.x1) / 2 + delta, y: rect.y1 - 2 }
            : { x: rect.x1 - 2, y: (rect.y0 + rect.y1) / 2 + delta };
          return clampZ(pt, rect.x0, rect.y0, rect.x1, rect.y1);
        });
        var isolated = candidates.find(function (pt) {
          return placedCustodes.every(function (ally) {
            return (ally.models || []).every(function (am) { return G.dist(pt, am) > 7.2; });
          });
        });
        if (isolated) fwdRef = isolated;
      }

      if (/Infantry/i.test(u.kw || '') && ruins.length) {
        var bestRuin = ruins
          .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
          .filter(function (p) {
            if (!isLions) return true;
            return placedCustodes.every(function (ally) {
              return (ally.models || []).every(function (am) { return G.dist(p, am) > 6.8; });
            });
          })
          .reduce(function (b, p) { return !b || G.dist(p, fwdRef) < G.dist(b, fwdRef) ? p : b; }, null);
        if (bestRuin) return clampZ(bestRuin, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      return clampZ(fwdRef, rect.x0, rect.y0, rect.x1, rect.y1);
    },

    /* ---- Command Phase: Situational Martial Ka'tah & Vigil Unending (1 CP Resurrection) ---- */
    onCommand: function (C, A, info) {
      var KT = getKtTable();
      var profile = info.profile || {};
      var cmdCfg = profile.command || {};

      // 1. Adopt situational 11e Martial Ka'tah stances on every placed non-Vehicle unit
      info.mine
        .filter(function (x) { return !/Vehicle/i.test(x.kw || '') && (x.models || []).length; })
        .forEach(function (x) {
          var pick = chooseOptimalKatah(x, C);
          var k = pick.k;
          var ktEntry = KT[k] || [k, ''];
          if (A.patchU) A.patchU(x.id, function (q) { return Object.assign({}, q, { kt: k }); });
          if (A.say) A.say(pl(C.p) + ': ' + x.label + ' adopts the ' + ktEntry[0] + ' Ka\u2019tah stance.');
          info.lines.push(
            'Martial Ka\u2019tah: ' + x.label + ' adopts ' + ktEntry[0] +
            ' (' + ktEntry[1] + ' Chosen because ' + pick.why + '.)'
          );
        });

      // 2. Vigil Unending (1 CP): resurrect a destroyed 60-95 pt Custodian model!
      if (cmdCfg.useVigilUnending !== false && typeof A.vigilAct === 'function') {
        var curCp = (C.cp && C.cp[C.p]) || 0;
        var hasTrajann = info.mine.some(function (z) {
          return z.name === 'Trajann Valoris' || z.ldr === 'Trajann Valoris';
        });
        var minCpThreshold = hasTrajann ? 1 : 2;

        var vigilCands = info.mine
          .filter(function (x) {
            return VIGIL_ELIGIBLE_RE.test(x.name || '') && !x.vu && bgAliveOf(x) < bgStartOf(x);
          })
          .sort(function (a, b) {
            var val = function (u) {
              var base = u.name === 'Custodian Wardens' ? 100
                : u.name === 'Allarus Custodians' ? 95
                : u.name === 'Sentinel Guard' ? 85 : 80;
              return base + (isOnAnyObjective(u, C) ? 35 : 0) + (u.ldr ? 20 : 0);
            };
            return val(b) - val(a);
          });

        if (vigilCands.length && (curCp >= minCpThreshold || (curCp >= 1 && isOnAnyObjective(vigilCands[0], C)))) {
          var targetUnit = vigilCands[0];
          var restored = A.vigilAct(targetUnit);
          if (restored) {
            info.lines.push(
              'Vigil Unending (1 CP): 1 fallen Custodian returns to ' + targetUnit.label +
              ' (' + (bgAliveOf(targetUnit) + 1) + '/' + bgStartOf(targetUnit) + ' models).'
            );
          }
        }
      }
    },

    /* ---- Movement Ordering: Transports -> Trajann -> Fast Flankers -> Phalanx -> Gunships ---- */
    moveOrder: function (a, b, C) {
      var armSide = C.arm && C.arm[C.p];
      var isLions = hasDet(armSide, 'Lions of the Emperor');
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (!isLions && (u.name === 'Trajann Valoris' || u.ldr === 'Trajann Valoris')) return 2;
        if (FAST_STRIKER_RE.test(u.name || '') || u.name === 'Pallas Grav-Attack') return 3;
        if (DREADNOUGHT_RE.test(u.name || '')) return 4;
        if (CORE_PHALANX_RE.test(u.name || '') || TERMINATOR_SCALPEL_RE.test(u.name || '')) return 5;
        if (SISTERS_RE.test(u.name || '')) return 6;
        if (/^Caladius|^Ares/.test(u.name || '')) return 7;
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Tactical Pre-Move Disembark & 11e Shock Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var cMove = R.Mof ? (R.Mof(c, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(c, 9, C, profile);

      // 1. Pre-move Tactical Disembark (Transport has NOT moved yet -> 3" jump + full Move + Charge!)
      if (!state.moved) {
        var tacticalReach = Math.max(mvCfg.disembarkEnemyDist || 18, 3 + cMove + chLim - 1);
        if (c.name === 'Witchseekers') {
          return state.enemyDist <= 15 || state.objWithin(9);
        }
        if (c.name === 'Prosecutors') {
          return state.objWithin(9);
        }
        // Custodes bricks & Vigilators disembark pre-move whenever they can stage onto an Objective or threaten a Charge!
        return state.enemyDist <= tacticalReach || state.objWithin(3 + cMove + 2);
      }

      // 2. Post-move Disembark (including 11e Shock Disembark after Coronus / Rhino Advances!)
      if (state.shockDisembark || state.moved) {
        // Witchseekers: Shock Disembark within 12" Flamer range or onto an unheld Objective (sets up auto-Overwatch!)
        if (c.name === 'Witchseekers') {
          return state.enemyDist <= 12 || state.objWithin(3.2);
        }
        // Custodian Guard: Stand Vigil re-rolls ALL Wounds on Objectives (24" RF Spears!)
        if (c.name === 'Custodian Guard') {
          return state.objWithin(3.2) || (state.enemyDist <= 12 && dmgOf(tr) >= 8);
        }
        // Any passenger claims an open Objective within 3" of the Transport hull
        if (state.objWithin(3.2)) return true;
        // Emergency bailout if Transport is critically damaged
        if (dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 18) {
          return true;
        }
      }
      return false;
    },

    /* ---- Movement: 2-NML Triangle Positioning, Moritoi Push, Jetbike Blitz & Grav Kiting ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo();
      var R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var visEnemies = state.visibleEnemies || visT(u, 0, curCtx);
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (visEnemies.length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 8) : 8;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      // 1. Pallas Grav-Attack: skirmish at 13"-17.5" for Outrider Escort (re-roll Hit 1s within 18") while staying out of melee
      if (uName === 'Pallas Grav-Attack' && state.ne0 > 10) {
        var pallasPrey = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        if (pallasPrey && pallasPrey.edgeD > 18) {
          return {
            target: pallasPrey.cen,
            toObj: false,
            adv: false,
            stopDist: 15,
            skipStage: true,
            noEngagement: true,
            label: pallasPrey.unit.label + ' (18" Outrider Escort skirmish)'
          };
        }
      }

      // 2. Caladius Grav-Tanks: stay back on firing lanes (>12" from melee); step onto open back/flank sightlines if blocked
      if (/^Caladius/.test(uName)) {
        if (state.ne0 > 11 && canSeeEnemy) {
          return { stay: true };
        }
        return null; // Let general.js kite if ne0 <= kiteGunlineBelowDist or seek LOS
      }

      // 3. Witchseekers: prioritize sitting ON an Objective within 12" of enemies (arms automatic Overwatch in app.js!)
      if (uName === 'Witchseekers' && !state.isAnchor) {
        if (state.hold) return { stay: true };
        var openSeekObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null) || assignedMidObjective(u, curCtx);
        if (openSeekObj) {
          var dSeek = G.dist(state.c0, openSeekObj);
          return {
            target: openSeekObj,
            toObj: true,
            adv: dSeek > Mv && minEnemyEdgeDist(u, curCtx, liveCur) > 12,
            stopDist: 0,
            label: 'Objective ' + (objs.indexOf(openSeekObj) + 1) + ' (Overwatch screen)'
          };
        }
      }

      // 4. Transports carrying cargo (Coronus / Anathema Rhino): rocket toward assigned midboard Objective
      if (state.hasCargo && /^(Coronus Grav-Carrier|Anathema Psykana Rhino)$/.test(uName)) {
        var trObj = assignedMidObjective(u, curCtx) || (state.openObjs && state.openObjs[0]);
        var trEnemy = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        var dest = trObj || (trEnemy ? trEnemy.cen : null);
        if (dest) {
          var dDest = G.dist(state.c0, dest);
          // Both Coronus & Rhino have Shock Disembark -> Advance if Normal Move cannot reach within 3" of Objective!
          var advTr = dDest > (Mv + 2.5);
          return {
            target: dest,
            toObj: !!trObj,
            adv: advTr,
            stopDist: trObj ? 0 : 8,
            skipStage: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (Shock Delivery)') : 'midboard staging'
          };
        }
      }

      // 5. Empty Coronus Grav-Carrier (OC5, T12 W16!) or Empty Rhino: contest open Objectives or move-block!
      if (/^(Coronus Grav-Carrier|Anathema Psykana Rhino)$/.test(uName) && !state.hasCargo && !state.hold) {
        var grabObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        if (grabObj) {
          return {
            target: grabObj,
            toObj: true,
            adv: !canSeeEnemy || G.dist(state.c0, grabObj) > (Mv + 18),
            stopDist: 0,
            skipStage: true,
            label: 'Objective ' + (objs.indexOf(grabObj) + 1) + ' (hull OC contest)'
          };
        }
      }

      // 6. Custodes Phalanx, Terminators, Jetbikes, Dreadnoughts & Vigilators
      if (!state.isAnchor && !state.hold && !/^Prosecutors$/.test(uName) && !/Aircraft/i.test(u.kw || '')) {
        var prefPrey = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        var myMidObj = assignedMidObjective(u, curCtx);
        var nearOpenObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);

        var targetObj = myMidObj && state.openObjs && state.openObjs.indexOf(myMidObj) >= 0
          ? myMidObj
          : nearOpenObj;

        var dPrey = prefPrey ? prefPrey.edgeD : Infinity;
        var dObj = targetObj ? G.dist(state.c0, targetObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chargeNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prefPrey ? prefPrey.unit : null);
        var inChargeWindow = chargeNeed <= (chLim - 0.5);

        // Objective-amplified units (Guard, Sentinel Guard, Wardens, Moritoi Walkers) prioritize securing Objectives
        // unless an enemy unit is already in immediate reliable charge range!
        var lovesObjectives = CORE_PHALANX_RE.test(uName) ||
          (DREADNOUGHT_RE.test(uName) && hasDet(armSide, 'Might of the Moritoi')) ||
          hasDet(armSide, 'Aquilon Shield') ||
          hasDet(armSide, 'Honoured Companions');

        var goObj;
        if (!targetObj) {
          goObj = false;
        } else if (inChargeWindow && TERMINATOR_SCALPEL_RE.test(uName)) {
          goObj = false; // Allarus/Aquilons go straight for the throat when in charge range
        } else if (lovesObjectives && dObj <= (Mv + 6) && (!inChargeWindow || dObj <= dPrey)) {
          goObj = true;
        } else if (!canSeeEnemy) {
          goObj = dObj <= dPrey * 1.15;
        } else {
          var bias = (profile.objectiveBias || 1.25) * (lovesObjectives ? 1.15 : 0.9);
          goObj = dObj <= dPrey * bias;
        }

        var Q = goObj ? targetObj : (prefPrey ? prefPrey.cen : null);
        if (!Q) return null;

        // Advance Discipline:
        // - NEVER Advance if a Normal Move puts us in Charge range!
        // - Vertus Praetors (+6" Turbo-boost!) Advance aggressively when outside Normal+Charge reach.
        // - Foot Custodes keep their BS2+ 24" Guardian Spear shots if visible enemies are within M + 24",
        //   UNLESS Advancing puts them directly onto an unheld Objective!
        var wantsAdv = false;
        if (!inChargeWindow) {
          if (uName === 'Vertus Praetors' && dPrey > (Mv + chLim)) {
            wantsAdv = true; // M12 + 6" Turbo-boost + D6!
          } else if (goObj && dObj > Mv && dObj <= (Mv + 4.5) && (!canSeeEnemy || minEnemyEdgeDist(u, curCtx, liveCur) > 18)) {
            wantsAdv = true; // Toe onto the unheld Objective for +5/+10 Primary VP!
          } else if (!canSeeEnemy && minEnemyEdgeDist(u, curCtx, liveCur) > (Mv + 14)) {
            wantsAdv = true;
          }
        }

        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          label: goObj
            ? ('Objective ' + (objs.indexOf(Q) + 1) + (lovesObjectives ? ' (Auramite Anvil)' : ''))
            : (prefPrey.unit.label + (inChargeWindow ? ' (staging Charge)' : ''))
        };
      }

      return null;
    },

    /* ---- Movement: Strict Charge-Window & BS2+ Shooting Preservation ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(u, 9, C, profile);
      var chargeNeed = estPostMoveChargeNeed(u, C, Mv, C.all, null);

      // Never Advance a melee-capable Custodes unit out of a viable Charge!
      if (chargeNeed <= (chLim - 0.5) && !/^(Prosecutors|Caladius|Pallas|Ares)/.test(u.name || '')) {
        return { adv: false };
      }

      // Preserve BS2+ Guardian Spear / Lastrum / Telemon shooting when targets are in range unless Turbo-boosting
      if (advState.adv && u.name !== 'Vertus Praetors' && !/Transport/i.test(u.kw || '')) {
        var vis = visT(u, 24 + Mv, C);
        if (vis.length > 0 && minEnemyEdgeDist(u, C, C.all) <= (24 + Mv)) {
          return { adv: false };
        }
      }

      return null;
    },

    /* ---- Movement Candidate Filtering: Lions >6" Isolation OR Trajann 6" Aura Cohesion ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var G = geo();
      if (!cand || cand.length <= 1) return cand;
      var armSide = C.arm && C.arm[u.p];
      var liveCur = state.cur || C.all;

      // 1. Lions of the Emperor ("On Gilded Wings"): keep non-Vehicle units >6" apart for +1 Hit & +1 Wound!
      if (hasDet(armSide, 'Lions of the Emperor') && !/Vehicle/i.test(u.kw || '')) {
        var minSep = (profile && profile.movement && profile.movement.lionsIsolationRange) || 6.05;
        var otherFriendlyModels = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.id !== u.id && z.status === 'placed'; })
          .reduce(function (acc, z) { return acc.concat(liveModelsOf(z, liveCur)); }, []);

        if (otherFriendlyModels.length) {
          var isolated = cand.filter(function (o) {
            return (u.models || []).every(function (m) {
              var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
              return otherFriendlyModels.every(function (fm) {
                return (G.ed ? G.ed(shifted, fm) : G.dist(shifted, fm)) > minSep;
              });
            });
          });
          if (isolated.length && state.target) {
            var bestAny = cand.reduce(function (b, o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !b || d < b.d ? { o: o, d: d } : b;
            }, null);
            var goodIsolated = isolated.filter(function (o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !bestAny || d <= bestAny.d + 2.5;
            });
            if (goodIsolated.length) return goodIsolated;
          }
        }
        return cand;
      }

      // 2. Trajann Valoris 6" Captain-General Aura (when not in Lions or Emperor's Chosen)
      if (!hasDet(armSide, "Emperor's Chosen") && !/Monster|Vehicle/i.test(u.kw || '') &&
          u.name !== 'Trajann Valoris' && u.ldr !== 'Trajann Valoris') {
        var trj = findTrajann(C, u.p, liveCur);
        if (trj && trj.models.length && state.target) {
          var auraR = (profile && profile.movement && profile.movement.trajannAuraRange) || 6;
          var inAura = cand.filter(function (o) {
            return (u.models || []).some(function (m) {
              var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
              return trj.models.some(function (tm) {
                return (G.ed ? G.ed(shifted, tm) : G.dist(shifted, tm)) <= auraR;
              });
            });
          });
          if (inAura.length) {
            var bestOverall = cand.reduce(function (b, o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !b || d < b.d ? { o: o, d: d } : b;
            }, null);
            var viableAura = inAura.filter(function (o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !bestOverall || d <= bestOverall.d + 2.0;
            });
            if (viableAura.length) return viableAura;
          }
        }
      }

      return cand;
    },

    /* ---- End of Movement: Solar Watch Cycle-Charging & Smart Teleportarium Deep Strike ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var armSide = C.arm && C.arm[C.p];
      var isLions = hasDet(armSide, 'Lions of the Emperor');
      var isSolar = hasDet(armSide, 'Solar Watch');
      var curCtx = Object.assign({}, C, { all: cur });

      // 1. Solar Watch ("Talon Sortie"): Ordered Fall Back with engaged Lance/Jetbike/Achillus units so they re-charge!
      if (isSolar && A.patchU && R.moveCheck) {
        (C.units || [])
          .filter(function (u) {
            return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs &&
              R.eng && R.eng(u, curCtx) &&
              (/Fly/i.test(u.kw || '') || u.kt === 'cal') &&
              (CHARGE_BONUS_UNIT_RE.test(u.name || '') || (R.engU(u, curCtx) || []).some(function (e) { return R.fst && R.fst(e, curCtx); }));
          })
          .forEach(function (u) {
            var ids = u.models.map(function (m) { return m.id; });
            var start = {};
            u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
            var fk = Object.assign({}, u, { mv: { type: 'Fall Back', adv: 0, start: start, locked: false, desperate: false } });
            var engEnemies = R.engU(u, curCtx);
            if (!engEnemies.length) return;
            var eCen = G.cen(engEnemies[0]);
            var uCen = G.cen({ models: liveModelsOf(u, cur) });
            var baseTh = Math.atan2(uCen.y - eCen.y, uCen.x - eCen.x);
            var dists = [3.0, 3.5, 4.0, 4.5, 2.5];
            var angles = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];
            var picked = null;

            for (var di = 0; di < dists.length && !picked; di++) {
              for (var aiIdx = 0; aiIdx < angles.length; aiIdx++) {
                var dx = Math.cos(baseTh + angles[aiIdx]) * dists[di];
                var dy = Math.sin(baseTh + angles[aiIdx]) * dists[di];
                if (!R.moveCheck(ids, dx, dy, fk, curCtx)) {
                  var nm = u.models.map(function (m) {
                    return Object.assign({}, m, { x: m.x + dx, y: m.y + dy, distMoved: Math.hypot(dx, dy) });
                  });
                  if (!G.coh || G.coh(nm).ok) {
                    picked = nm;
                    break;
                  }
                }
              }
            }

            if (picked) {
              A.patchU(u.id, function (x) {
                return Object.assign({}, x, {
                  models: picked,
                  mv: { type: 'Fall Back', adv: 0, start: start, locked: true, moved: true, desperate: false }
                });
              });
              picked.forEach(function (pm) {
                var q = cur.find(function (z) { return z.id === pm.id; });
                if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
              });
              var note = u.label + ' executes Talon Sortie Ordered Fall Back to cycle-charge this turn.';
              if (A.say) A.say(pl(C.p) + ': ' + note);
              info.lines.push(note);
              if (Array.isArray(info.trails)) {
                info.trails.push({
                  uid: u.id,
                  label: u.label,
                  oldModels: u.models.map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
                  fromCen: uCen,
                  toCen: G.cen({ models: picked }),
                  note: note
                });
              }
            }
          });
      }

      // 2. Reinforcements Step (Round 2+): Golden Light & Swooping Dive Deep Strike!
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var prey = pickPreferredCustodesPrey(u, Object.assign({}, C, { all: cur }), { x: C.board.W / 2, y: C.board.H / 2 }, cur);

          // Allarus / Aquilon / Venatari Lances hunt high-value Characters/Armor or unheld flank Objectives
          var anchor;
          if (/Aircraft/i.test(u.kw || '')) {
            anchor = { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 };
          } else if (TERMINATOR_SCALPEL_RE.test(u.name || '') && prey && (/Vehicle|Monster|Character/i.test(prey.unit.kw || '') || !openObjs.length)) {
            anchor = prey.cen;
          } else {
            anchor = openObjs[0] || (prey ? prey.cen : objs[0]) || { x: C.board.W / 2, y: C.board.H / 2 };
          }

          var arrCtx = Object.assign({}, C, { all: cur });
          var friendlyPlaced = cur.filter(function (m) { return m.placed !== false && m.p === u.p; });

          // In Lions of the Emperor, first try arriving >6.1" from all friendly units to keep On Gilded Wings active!
          var tryArrive = function (requireIsolation) {
            return G.autoLayout(
              null, C.p, u.models.length, cur,
              {
                rect: [0, 0, C.board.W, C.board.H],
                pm: function (q) {
                  if (R.resOk(q.x, q.y, u, arrCtx)) return false;
                  if (requireIsolation) {
                    var r0 = (u.models[0] && u.models[0].r) || 0.8;
                    return friendlyPlaced.every(function (fm) {
                      return (G.ed ? G.ed({ x: q.x, y: q.y, r: r0 }, fm) : G.dist(q, fm)) > 6.1;
                    });
                  }
                  return true;
                }
              },
              u.models[0].r, u.kw, anchor, u.models[0], C.board, C.terrain
            );
          };

          var layout = (isLions && !/Vehicle/i.test(u.kw || '') ? tryArrive(true) : null) || tryArrive(false);
          if (layout) {
            var placedModels = u.models.map(function (m, idx) {
              return Object.assign({}, m, { placed: true, x: layout[idx].x, y: layout[idx].y });
            });
            A.arrive(u, placedModels);
            placedModels.forEach(function (pm) {
              var q = cur.find(function (z) { return z.id === pm.id; });
              if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
              else cur.push(Object.assign({}, pm, { p: u.p }));
            });
            if (A.setOv) A.setOv(u.id);
            info.lines.push(
              'From Golden Light / Swooping Dive: ' + u.label + ' arrives (>8" from enemies' +
              (isLions && !/Vehicle/i.test(u.kw || '') ? ', isolated >6" for On Gilded Wings' : '') + ').'
            );
          }
        });
      }
    },

    /* ---- Shooting Phase: Tactical Cleanse Action (+3 VP) & Precision Target Matching ---- */
    beforeShoot: function (C, A) {
      var M = maps();
      var R = rules();
      var hand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
      if (hand.indexOf('d') < 0) return false; // Not holding Cleanse card
      if ((C.units || []).some(function (u) { return u.p === C.p && u.cl && u.status === 'placed'; })) return false;

      var cc = ctrlOf(C);
      var objs = (C.terrain && C.terrain.obj) || [];

      // Find a low-shooting unit (Prosecutors on Home Obj, Vigilators, Sentinel Guard, or any Custodes unit with 0 ranged targets)
      // standing on an Objective controlled by Player B!
      var candidates = (C.units || [])
        .filter(function (u) {
          if (u.p !== C.p || u.status !== 'placed' || u.cl || u.bs || (u.shot || []).length > 0) return false;
          if (R.cant && R.cant(u, null, C)) return false;
          var holdsAny = objs.some(function (o, idx) {
            return cc[idx] && cc[idx].h === C.p && (u.models || []).some(function (m) {
              return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain);
            });
          });
          if (!holdsAny) return false;

          var hasValidRangedTarget = (R.WPof ? R.WPof(u, C) : []).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts && R.tgts(u, w, C).length > 0;
          });
          // Cleanse freely if the unit has NO ranged targets at all, OR if it's a low-damage Sister/Sentinel squad!
          return !hasValidRangedTarget || /^(Prosecutors|Vigilators|Sentinel Guard)$/.test(u.name || '') || u.kt === 'con';
        })
        .sort(function (a, b) { return a.cost - b.cost; });

      if (!candidates.length || !A.patchU) return false;

      var cleaner = candidates[0];
      var objIdx = objs.findIndex(function (o, idx) {
        return cc[idx] && cc[idx].h === C.p && (cleaner.models || []).some(function (m) {
          return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain);
        });
      });
      var rws = (R.WPof ? R.WPof(cleaner, C) : []).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; });

      A.patchU(cleaner.id, function (x) {
        return Object.assign({}, x, {
          cl: true,
          shot: x.kt === 'con' ? (x.shot || []) : rws
        });
      });
      var msg = cleaner.label + ' cleanses Objective ' + (objIdx + 1) +
        (cleaner.kt === 'con' ? ' (Conservai: may still shoot!)' : ' (securing +3 Secondary VP for Cleanse).');
      if (A.say) A.say(pl(C.p) + ': ' + msg);
      if (A.aiR) return A.aiR('Cleanse Objective ' + (objIdx + 1), msg);
      return true;
    },

    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var uName = u.name || '';
      var tKw = t.kw || '';
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      // 1. Caladius Annihilator & Ares Gunship: dedicated Tank/Monster/Titanic killers
      if ((uName === 'Caladius Annihilator Grav-Tank' && w.n === 'Arachnus Blaze Carronade') ||
          (uName === 'Ares Gunship' && /Arachnus/.test(w.n || ''))) {
        if (/Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.75;
        else if ((t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) mult *= 0.35;
      }

      // 2. Standard Caladius Grav-Tank (Iliastus Accelerator Cannon): shreds non-Vehicle Elite Infantry & Mounted
      if (uName === 'Caladius Grav-Tank' && w.n === 'Iliastus Accelerator Cannon') {
        if (!/Vehicle|Monster/i.test(tKw) && ((R.Wof && R.Wof(t, 0)) || 1) >= 2) mult *= 1.5;
      }

      // 3. Allarus Custodians ("Slayers of Tyrants"): full Wound re-rolls & +1 Wound vs Monster/Vehicle/Character/T>7
      if (uName === 'Allarus Custodians' && (/Vehicle|Monster|Character/i.test(tKw) || (R.Tn && R.Tn(t, C) > 7))) {
        mult *= 1.4;
      }

      // 4. Gyrfalcon Jetbikes ("Hunter-Killers") & Pallas ("Outrider Escort" <=18")
      if (uName === 'Gyrfalcon Jetbike Sodality' && /Monster|Vehicle/i.test(tKw)) {
        mult *= 1.35;
      }
      if (uName === 'Pallas Grav-Attack' && unitMinDistToUnit(u, t) <= 18 + 1e-9) {
        mult *= 1.3;
      }

      // 5. Prosecutors & Witchseekers Anti-Psyker & Null Maiden Battle-shock synergy
      if ((uName === 'Prosecutors' || uName === 'Witchseekers') && /Psyker/i.test(tKw)) {
        mult *= 1.55;
      }
      if (uName === 'Witchseekers' && /Infantry/i.test(tKw) && hasDet(armSide, 'Null Maiden Vigil')) {
        mult *= 1.35;
      }

      // 6. Screen-Clearing: shoot cheap screens standing in front of our melee Custodian bricks!
      var blocksCustodesCharge = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          (CORE_PHALANX_RE.test(ally.name || '') || TERMINATOR_SCALPEL_RE.test(ally.name || '') || DREADNOUGHT_RE.test(ally.name || '')) &&
          unitMinDistToUnit(ally, t) <= 11;
      });
      if (blocksCustodesCharge && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 7) {
        mult *= (shCfg.clearScreensMultiplier || 1.35);
      }

      return baseScore * mult;
    },

    /* ---- Charge Phase: Dynamic Thresholds for Blade Champion, Dread Host & Deep Strike ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var armSide = C.arm && C.arm[u.p];
      var hasFreeReroll = u.ldr === 'Blade Champion' || hasDet(armSide, 'Dread Host');
      var arrivedDS = !!(u.arrivedThisTurn || (u.mv && /Deep Strike/i.test(u.mv.type || '')));

      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;

      // Ensure 8.1" Deep Strike charges (need 8+ on 2D6) are ALWAYS eligible on arrival turn!
      if (arrivedDS) {
        lim = Math.max(lim, hasFreeReroll ? 10.5 : 9.2);
      }

      // Blade Champion (Martial Inspiration) or Dread Host free 2D6 re-roll makes 9"-10" charges high-percentage!
      if (hasFreeReroll) {
        lim = Math.min(12, Math.max(lim, 10.5));
      }

      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Contemptor-Achillus Dreadnought',
        'Blade Champion',
        'Trajann Valoris',
        'Shield-Captain on Dawneagle Jetbike',
        'Vertus Praetors',
        'Venatari with Verutum Lances',
        'Allarus Custodians',
        'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets',
        'Aquilon Terminators with Solarite Power Talons',
        'Telemon Heavy Dreadnought',
        'Custodian Guard',
        'Sentinel Guard',
        'Custodian Wardens',
        'Contemptor-Galatus Dreadnought',
        'Shield-Captain',
        'Knight-Centura',
        'Vigilators'
      ];
    },

    /* ---- Fight Phase: Counter-Offensive (2 CP Interrupt) & Epic Challenge / Precision Sniping ---- */
    beforeFight: function (C, A, profile) {
      var R = rules();
      var opp = 1 - C.p;
      var cmdCfg = (profile && profile.command) || {};
      if (cmdCfg.keepCounterOffensiveCp === false) return false;
      if (C.lf !== opp || !R.canS || !R.canS(C.p, 'co', null, C)) return false;
      if ((C.units || []).some(function (z) { return z.cof && !z.fought; })) return false;

      var ffActive = C.ff != null
        ? C.ff
        : (C.units || []).some(function (x) {
            return R.fst && R.fst(x, C) && !x.fought && x.status === 'placed' && R.hasM(x, C) && R.engU(x, C).length;
          });

      // Candidate Custodes units that do NOT already have Fights First (when ffActive) and are engaged with un-fought enemies
      var waiting = (C.units || []).filter(function (x) {
        if (x.p !== C.p || x.status !== 'placed' || x.fought || x.bs) return false;
        if (!R.hasM(x, C) || !R.engU(x, C).length) return false;
        if (ffActive && R.fst && R.fst(x, C)) return false;
        var cost = R.stratCost11e ? R.stratCost11e(C.p, x.id, 2, C) : 2;
        return ((C.cp && C.cp[C.p]) || 0) >= cost && R.canS(C.p, 'co', x.id, C);
      });

      if (!waiting.length) return false;

      // Interrupt if opponent still has an un-fought unit engaged with one of our elite bricks/Characters, OR if >=2 of our units are queued
      var enemyThreatReady = waiting.some(function (x) {
        return (R.engU(x, C) || []).some(function (e) {
          return !e.fought && R.hasM(e, C) && (!ffActive || (R.fst && R.fst(e, C)));
        });
      });
      if (!enemyThreatReady && waiting.length < 2) return false;

      var bestUnit = waiting.sort(function (a, b) { return b.cost - a.cost; })[0];
      var coCost = R.stratCost11e ? R.stratCost11e(C.p, bestUnit.id, 2, C) : 2;

      if (A.spendCp) A.spendCp(C.p, coCost);
      if (A.useS) A.useS(C.p, 'co', bestUnit.id);
      if (A.patchU) A.patchU(bestUnit.id, function (u) { return Object.assign({}, u, { cof: true }); });
      if (A.say) A.say(pl(C.p) + ' spends ' + coCost + ' CP: Counter-Offensive! ' + bestUnit.label + ' interrupts to fight next.');
      return true;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      var R = rules();
      if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return;
      if (!best || !Array.isArray(best.cs)) return;

      // 1. Always allocate built-in [PRECISION] weapons (e.g. Blade Champion's Vaultswords Behemor) onto attached enemy Leaders!
      var hasBuiltInPrec = false;
      best.cs.forEach(function (c) {
        if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
          c.ld = true;
          hasBuiltInPrec = true;
        }
      });
      if (hasBuiltInPrec) return;

      // 2. Epic Challenge (1 CP, 15.03): Trajann / Shield-Captain / Allarus Captain snipes dangerous enemy Characters!
      var isCharUnit = u.ldr ? /Character/i.test(u.ldk || '') : /Character/i.test(u.kw || '');
      if (!isCharUnit || u.ec || u.bs) return;
      var ecCost = R.stratCost11e ? R.stratCost11e(C.p, u.id, 1, C) : 1;
      var curCp = (C.cp && C.cp[C.p]) || 0;
      if (curCp < Math.max(ecCost, 2) || !R.canS || !R.canS(C.p, 'ec', u.id, C)) return;

      if (A.spendCp) A.spendCp(C.p, ecCost);
      if (A.useS) A.useS(C.p, 'ec', u.id);
      if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ec: true }); });
      best.cs.forEach(function (c) {
        var charWpn = u.ldr ? c.w.own === 'ld' : true;
        if (charWpn) {
          c.w = Object.assign({}, c.w, { kw: ((c.w.kw || '') + ' PREC').trim() });
          c.ld = true;
        }
      });
      if (A.say) A.say(pl(C.p) + ' spends ' + ecCost + ' CP: Epic Challenge! ' + u.label + ' targets ' + t.ldr + ' directly.');
    },

    /* ---- Post-Fight Consolidation (11e 12.08): Objective Discipline + Lions Spacing via R.pileErr ---- */
    onConsolidate: function (u, C, A) {
      var G = geo();
      var M = maps();
      var R = rules();
      if (!u || !(u.models && u.models.length) || !R.pileErr) return false;

      var armSide = C.arm && C.arm[u.p];
      var isLions = hasDet(armSide, 'Lions of the Emperor') && !/Vehicle/i.test(u.kw || '');
      var ens = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
      var objs = (C.terrain && C.terrain.obj) || [];
      var nearEnemy = u.models.some(function (m) {
        return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
      });

      var heldIdx = heldObjectiveIndex(u, C);
      var heldObj = heldIdx >= 0 ? objs[heldIdx] : null;
      var mustKeepObj = !!(heldObj && !hasFriendlyBackupOnObj(u, heldObj, C));

      // Determine target Objective if no enemy is within 3"
      var targetObjIdx = -1;
      if (!nearEnemy) {
        if (!objs.length) return false;
        var cen = G.cen(u);
        var bestObjD = Infinity;
        objs.forEach(function (o, idx) {
          var d = G.dist(cen, o);
          if (d < bestObjD) {
            bestObjD = d;
            targetObjIdx = idx;
          }
        });
        if (targetObjIdx < 0 || bestObjD > 7.5) return false;
      }

      var start = {};
      u.models.forEach(function (m) {
        if (nearEnemy) {
          var b = null;
          ens.forEach(function (o) {
            var d = G.ed(m, o);
            if (!b || d < b.d) b = { o: o, d: d };
          });
          start[m.id] = b
            ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
            : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
        } else {
          var q = null;
          objs.forEach(function (o, i) {
            var d = G.dist(m, o);
            if (!q || d < q.d) q = { o: o, d: d, i: i };
          });
          start[m.id] = q
            ? { x: m.x, y: m.y, tid: null, tx: q.o.x, ty: q.o.y, tn: 'Objective ' + (q.i + 1), d0: q.d }
            : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
        }
      });

      var otherFriendlyModels = isLions
        ? (C.units || [])
            .filter(function (z) { return z.p === u.p && z.id !== u.id && z.status === 'placed'; })
            .reduce(function (acc, z) { return acc.concat(liveModelsOf(z)); }, [])
        : [];

      var build = function (frac) {
        var cur = (C.all || []).filter(function (o) { return o.placed !== false; }).map(function (o) {
          return start[o.id] ? Object.assign({}, o, { x: start[o.id].x, y: start[o.id].y }) : o;
        });
        var pos = {};
        u.models.forEach(function (m) {
          var s = start[m.id];
          var T = s.tid ? (C.all || []).find(function (z) { return z.id === s.tid; }) : { x: s.tx, y: s.ty };
          var d = s.d0;
          var stop = s.tid ? 0.05 : 0;
          pos[m.id] = { x: s.x, y: s.y };
          var cDist = T ? G.dist(s, T) : 0;
          if (T && d > stop + 1e-4 && cDist > 1e-6) {
            for (var step = Math.min(3, d - stop) * frac; step > 0.04; step -= 0.1) {
              var n = { x: s.x + (T.x - s.x) / cDist * step, y: s.y + (T.y - s.y) / cDist * step };
              if (R.pileErr(u, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), C)) continue;
              if (isLions && otherFriendlyModels.some(function (fm) {
                return (G.ed ? G.ed(Object.assign({}, m, n), fm) : G.dist(n, fm)) <= 6.0;
              })) continue;
              pos[m.id] = n;
              break;
            }
          }
          cur = cur.map(function (z) { return z.id === m.id ? Object.assign({}, z, pos[m.id]) : z; });
        });
        return pos;
      };

      var fracs = [1, 0.75, 0.5, 0.25];
      for (var fi = 0; fi < fracs.length; fi++) {
        var pos = build(fracs[fi]);
        var nm = u.models.map(function (m) { return Object.assign({}, m, pos[m.id]); });
        var movedAny = u.models.some(function (m) { return G.dist(m, pos[m.id]) > 0.08; });
        var keepsHeldObj = !mustKeepObj || nm.some(function (m) {
          return M.objIn && M.objIn(m, heldObj, C.terrain);
        });

        if (movedAny && keepsHeldObj && (!G.coh || G.coh(nm).ok)) {
          if (A.patchU) {
            A.patchU(u.id, function (x) {
              return Object.assign({}, x, {
                models: x.models.map(function (m) { return Object.assign({}, m, pos[m.id]); })
              });
            });
          }
          if (A.say) {
            A.say(
              pl(u.p) + ': ' + u.label + ' consolidates up to 3 Units toward ' +
              (nearEnemy ? 'the nearest enemy' : ('Objective ' + (targetObjIdx + 1))) +
              (mustKeepObj ? ', maintaining Objective control.' : '.')
            );
          }
          return true;
        }
      }
      return false;
    }
  };

  WH.registerFactionAI('custodes', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
