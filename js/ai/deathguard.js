// js/ai/deathguard.js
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

  function remWoundsOf(u) {
    var A = ai();
    if (A.remW) return A.remW(u);
    var R = rules();
    return ((u && u.models) || []).reduce(function (s, m) {
      return s + (m.w != null ? m.w : (R.Wof ? R.Wof(u, m.j) : 1));
    }, 0);
  }

  function nearOf(x, pred, C, curAll) {
    var A = ai();
    if (A.nearOf) return A.nearOf(x, pred, C, curAll);
    var R = rules();
    var altCtx = curAll ? Object.assign({}, C, { all: curAll }) : C;
    return ((C && C.units) || []).filter(function (t) {
      return t.p === x.p && t.status === 'placed' && (t.models || []).length &&
        pred(t) && R.edU && R.edU(x, t, altCtx) <= 3;
    });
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
   * 1. COMPLETE 11TH EDITION DEATH GUARD ROLE CLASSIFICATION
   * Aligned with js/factions/deathguard.js (all 37 datasheets & 9 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Poxwalkers',
      'Death Guard Cultists',
      'Nurglings'
    ],
    artillery: [
      'Plagueburst Crawler'
    ],
    gunline: [
      'Lord of Virulence',
      'Tallyman',
      'Biologus Putrifier',
      'Foul Blightspawn',
      'Malignant Plaguecaster',
      'Plague Surgeon',
      'Foetid Bloat-drone with Heavy Blight Launcher',
      'Myphitic Blight-haulers',
      'Chaos Predator Annihilator',
      'Chaos Predator Destructor',
      'Miasmic Malignifier'
    ]
  };

  /* ---- Competitive Unit Buckets ---- */

  // Fast Contagion Delivery Vectors (project Nurgle's Gift early to debuff key enemy targets)
  var CONTAGION_VECTOR_RE = /^(Foetid Bloat-drone|Myphitic Blight-haulers|Daemon Prince of Nurgle with Wings|Mortarion|Plague Drones|Chaos Spawn|Nurglings)$/;

  // Heavy Terminator & Primarch Hammers
  var HEAVY_HAMMER_RE = /^(Mortarion|Deathshroud Terminators|Blightlord Terminators|Typhus|Lord of Contagion|Daemon Prince of Nurgle|Daemon Prince of Nurgle with Wings|Defiler|Rotigus|Great Unclean One)$/;

  // Units that inflict Afflicted on-hit via datasheet ability ("Infused with the Blessings of Nurgle")
  var AFFLICTION_TAGGER_RE = /^(Plague Marines|Helbrute)$/;

  // Units that benefit massively from targets being Afflicted
  var AFFLICTION_PAYOFF_RE = /^(Deathshroud Terminators|Blightlord Terminators|Plagueburst Crawler|Foetid Bloat-drone with Heavy Blight Launcher|Myphitic Blight-haulers|Chaos Predator Annihilator|Chaos Predator Destructor|Defiler|Mortarion|Rotigus)$/;

  // Units with anti-armor firepower
  var ANTI_TANK_SHOOT_RE = /^(Myphitic Blight-haulers|Chaos Predator Annihilator|Chaos Land Raider|Plagueburst Crawler|Helbrute|Defiler)$/;

  // Plague Legions Daemons (Tallyband Summoners)
  var PLAGUE_LEGIONS_RE = /^(Rotigus|Great Unclean One|Plaguebearers|Beasts of Nurgle|Plague Drones|Nurglings)$/;

  // Units that can legally shoot & charge after Falling Back (or in Contagion Engines)
  var FALL_BACK_ENGINES_RE = /^(Foetid Bloat-drone|Foetid Bloat-drone with Heavy Blight Launcher|Myphitic Blight-haulers)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * Matches existing deathguard.js profile IDs (zero dropdown duplicates) +
   * adds dedicated 'tallyband-summoners' Daemon surge archetype.
   * Note: aggressiveDeepStrikeRound: 99 delegates Reinforcements arrival to our
   * smart onEndOfMovement handler (drops Deathshroud/Daemons onto Afflicted prey!).
   * ============================================================================ */

  var plagueTideProfile = {
    label: 'Plague Tide (Virulent Vectorium / Flyblown / Shamblerot)',
    preferredDetachments: ['Virulent Vectorium', 'Flyblown Host', 'Shamblerot Vectorium'],
    roleWeights: {
      hybrid: 1.45,
      melee: 1.32,
      screen: 1.3,
      transport: 1.28,
      artillery: 1.15,
      gunline: 1.08,
      aircraft: 0.9
    },
    advanceBias: 1.15,
    stageInCover: 1.15,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: [
        'Plague Marines',
        'Chaos Rhino',
        'Foetid Bloat-drone',
        'Typhus',
        'Mortarion',
        'Daemon Prince of Nurgle',
        'Chaos Spawn',
        'Myphitic Blight-haulers'
      ],
      backlineUnits: [
        'Plagueburst Crawler',
        'Foetid Bloat-drone with Heavy Blight Launcher',
        'Chaos Predator Destructor',
        'Death Guard Cultists',
        'Miasmic Malignifier'
      ],
      screenUnits: ['Poxwalkers', 'Nurglings', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Blightlord Terminators'],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators', 'Tallyman'],
      transportPairs: {
        'Chaos Rhino': [
          'Plague Marines',
          'Biologus Putrifier',
          'Foul Blightspawn',
          'Malignant Plaguecaster',
          'Plague Surgeon',
          'Lord of Poxes',
          'Icon Bearer',
          'Noxious Blightbringer'
        ],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Plague Marines']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 11,
      kiteGunlineBelowDist: 9,
      coverAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Foul Blightspawn',
        'Mortarion',
        'Typhus',
        'Lord of Contagion',
        'Deathshroud Terminators',
        'Daemon Prince of Nurgle',
        'Foetid Bloat-drone',
        'Plague Marines',
        'Chaos Spawn',
        'Poxwalkers'
      ]
    }
  };

  var mortarionsHammerProfile = {
    label: "Mortarion's Hammer (Daemon Engines, Blast & Artillery)",
    preferredDetachments: ["Mortarion's Hammer", 'Contagion Engines'],
    roleWeights: {
      gunline: 1.5,
      artillery: 1.48,
      hybrid: 1.35,
      melee: 1.18,
      transport: 1.1,
      screen: 1.12,
      aircraft: 0.9
    },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.15,
    deploy: {
      forwardUnits: [
        'Myphitic Blight-haulers',
        'Foetid Bloat-drone',
        'Defiler',
        'Helbrute',
        'Daemon Prince of Nurgle',
        'Mortarion',
        'Lord of Virulence',
        'Chaos Rhino',
        'Plague Marines'
      ],
      backlineUnits: [
        'Plagueburst Crawler',
        'Foetid Bloat-drone with Heavy Blight Launcher',
        'Chaos Predator Annihilator',
        'Chaos Predator Destructor',
        'Tallyman',
        'Death Guard Cultists'
      ],
      screenUnits: ['Poxwalkers', 'Death Guard Cultists', 'Nurglings'],
      reservesUnits: ['Deathshroud Terminators'],
      preferRuinsFor: ['Plague Marines', 'Lord of Virulence', 'Blightlord Terminators'],
      transportPairs: {
        'Chaos Rhino': ['Plague Marines', 'Biologus Putrifier', 'Malignant Plaguecaster', 'Foul Blightspawn'],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Plague Marines']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 13,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 12,
      kiteGunlineBelowDist: 10,
      coverAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.0,
      clearScreensMultiplier: 1.3,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Mortarion',
        'Defiler',
        'Daemon Prince of Nurgle',
        'Foetid Bloat-drone',
        'Deathshroud Terminators',
        'Helbrute',
        'Typhus',
        'Plague Marines'
      ]
    }
  };

  var deathLordsChosenProfile = {
    label: "Death Lord's Chosen (Terminator Spearhead & Champions)",
    preferredDetachments: ["Death Lord's Chosen", 'Champions of Contagion', 'Paragons of Putrescence'],
    roleWeights: {
      melee: 1.52,
      hybrid: 1.44,
      transport: 1.28,
      screen: 1.08,
      gunline: 1.02,
      artillery: 1.0,
      aircraft: 0.9
    },
    advanceBias: 1.05,
    stageInCover: 1.18,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: [
        'Mortarion',
        'Daemon Prince of Nurgle',
        'Daemon Prince of Nurgle with Wings',
        'Chaos Land Raider',
        'Foetid Bloat-drone',
        'Plague Marines',
        'Chaos Rhino',
        'Blightlord Terminators'
      ],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Death Guard Cultists'],
      screenUnits: ['Poxwalkers', 'Nurglings', 'Death Guard Cultists'],
      reservesUnits: [
        'Deathshroud Terminators',
        'Blightlord Terminators',
        'Lord of Contagion',
        'Typhus'
      ],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators', 'Deathshroud Terminators'],
      transportPairs: {
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Lord of Contagion', 'Typhus', 'Plague Marines'],
        'Chaos Rhino': ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier', 'Plague Surgeon', 'Lord of Poxes']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 11,
      kiteGunlineBelowDist: 9,
      coverAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Elite', 'Character', 'Vehicle', 'Monster', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Foul Blightspawn',
        'Mortarion',
        'Lord of Contagion',
        'Typhus',
        'Deathshroud Terminators',
        'Blightlord Terminators',
        'Daemon Prince of Nurgle with Wings',
        'Daemon Prince of Nurgle',
        'Plague Marines'
      ]
    }
  };

  var tallybandSummonersProfile = {
    label: 'Tallyband Summoners (Plague Legions & Contagion Surge)',
    preferredDetachments: ['Tallyband Summoners', 'Paragons of Putrescence'],
    roleWeights: {
      melee: 1.5,
      hybrid: 1.45,
      screen: 1.25,
      gunline: 1.0,
      artillery: 1.0,
      transport: 1.0,
      aircraft: 0.9
    },
    advanceBias: 1.25,
    stageInCover: 1.0,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: [
        'Rotigus',
        'Great Unclean One',
        'Mortarion',
        'Daemon Prince of Nurgle',
        'Daemon Prince of Nurgle with Wings',
        'Plaguebearers',
        'Plague Drones',
        'Beasts of Nurgle',
        'Foetid Bloat-drone'
      ],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Death Guard Cultists'],
      screenUnits: ['Nurglings', 'Poxwalkers', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Plaguebearers', 'Beasts of Nurgle'],
      preferRuinsFor: ['Plague Marines', 'Plaguebearers'],
      transportPairs: {
        'Chaos Land Raider': ['Deathshroud Terminators', 'Plague Marines'],
        'Chaos Rhino': ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 11,
      kiteArtilleryBelowDist: 11,
      kiteGunlineBelowDist: 9,
      daemonAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character']
    },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Rotigus',
        'Mortarion',
        'Great Unclean One',
        'Daemon Prince of Nurgle with Wings',
        'Daemon Prince of Nurgle',
        'Deathshroud Terminators',
        'Plague Drones',
        'Beasts of Nurgle',
        'Plaguebearers',
        'Foetid Bloat-drone'
      ]
    }
  };

  var PROFILES = {
    'default': plagueTideProfile,
    'plague-tide': plagueTideProfile,
    'mortarions-hammer': mortarionsHammerProfile,
    'death-lords-chosen': deathLordsChosenProfile,
    'tallyband-summoners': tallybandSummonersProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & CONTAGION HELPERS
   * ============================================================================ */

  function getDgHooks() {
    var R = rules();
    return R.getFactionHooks ? R.getFactionHooks('deathguard') : null;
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

  function unitContagionRangeOf(u, C) {
    var h = getDgHooks();
    var armSide = C.arm && C.arm[u.p];
    var round = (C.bt && C.bt.round) || 1;
    if (h && typeof h.unitContagionRange === 'function') {
      return h.unitContagionRange(u, armSide, round);
    }
    var base = round < 2 ? 3 : round < 3 ? 6 : 9;
    if (hasDet(armSide, 'Tallyband Summoners') && /Daemon/i.test(u.kw || '')) base += 3;
    if (hasDet(armSide, 'Paragons of Putrescence') && /Character/i.test(u.kw || '')) base += 3;
    if (hasU(u, 'Lord of Poxes')) base += 3;
    return Math.min(12, base);
  }

  function isTargetAfflicted(t, C, cur) {
    var h = getDgHooks();
    var G = geo();
    var M = maps();
    if (h && typeof h.isAfflicted === 'function') {
      var compat = Object.assign({}, C, {
        round: (C.bt && C.bt.round) || 1,
        idx: (C.bt && C.bt.idx) || 0,
        OBJ: (C.terrain && C.terrain.obj) || [],
        ed: G.ed,
        objIn: function (m, o) { return M.objIn ? M.objIn(m, o, C.terrain) : false; }
      });
      if (Array.isArray(cur)) {
        compat.units = (C.units || []).map(function (z) {
          return z.status === 'placed' ? Object.assign({}, z, { models: liveModelsOf(z, cur) }) : z;
        });
      }
      return !!h.isAfflicted(t, compat);
    }
    if (!t || t.status !== 'placed') return false;
    if (t.inf != null && C.tNo <= t.inf + 1) return true;
    var opp = 1 - t.p;
    return (C.units || []).some(function (x) {
      if (x.p !== opp || x.status !== 'placed') return false;
      return unitMinDistToUnit(x, t, cur) <= unitContagionRangeOf(x, C) + 1e-9;
    });
  }

  function heldObjectiveIndex(u, C, cur) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    var ms = liveModelsOf(u, cur);
    for (var i = 0; i < objs.length; i++) {
      if (ms.some(function (m) { return M.objIn && M.objIn(m, objs[i], C.terrain); })) return i;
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

  function unitOnStickySafeObj(u, C, cur) {
    var G = geo();
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx = heldObjectiveIndex(u, C, cur);
    if (idx < 0 || !C.stk || C.stk[idx] !== u.p) return false;
    var o = objs[idx];
    var enemies = ((cur || C.all) || []).filter(function (e) { return e.placed !== false && e.p !== u.p; });
    return !enemies.some(function (e) { return G.dist(e, o) <= 12; });
  }

  function hasTorrentRanged(u, C) {
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    return ws.some(function (w) { return w.t === 'r' && /\bTorrent\b/i.test(w.kw || ''); });
  }

  function canFallBackAndAct(u, C) {
    if (!u) return false;
    var armSide = C.arm && C.arm[u.p];
    if ((u.name || '').indexOf('Foetid Bloat-drone') === 0) return true;
    return !!(hasDet(armSide, 'Contagion Engines') && u.name === 'Myphitic Blight-haulers');
  }

  function findAuraAnchor(C, p, nameList, cur) {
    var found = (C.units || []).find(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).length && nameList.indexOf(z.name) >= 0;
    });
    if (!found) return null;
    return cur ? Object.assign({}, found, { models: liveModelsOf(found, cur) }) : found;
  }

  function pickPreferredDgPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var armSide = C.arm && C.arm[u.p];
    var wantsArmor = ANTI_TANK_SHOOT_RE.test(uName) || /^(Deathshroud Terminators|Mortarion|Lord of Contagion|Defiler)$/.test(uName);
    var wantsAfflicted = hasDet(armSide, "Death Lord's Chosen") && /Terminator/i.test(u.kw || '') ||
      (hasDet(armSide, 'Champions of Contagion') && /Character/i.test(u.kw || '')) ||
      (hasDet(armSide, "Mortarion's Hammer") && /Vehicle/i.test(u.kw || ''));
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;
      if (wantsAfflicted && isTargetAfflicted(t, C, cur)) mult *= 0.78;
      if (uName === 'Poxwalkers' && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 1.55; // Curse of the Walking Pox only triggers on non-Monster/Vehicle!
      if (uName === 'Poxwalkers' && /Infantry/i.test(kw)) mult *= 0.8;

      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (onObj) mult *= 0.82;

      var effDist = edgeD * mult;
      if (!best || effDist < best.effDist) {
        best = { unit: t, cen: cen, edgeD: edgeD, d: G.dist(c0, cen), effDist: effDist };
      }
    });
    return best;
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS DIRECTLY INTO general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Cultists -> Poxwalkers -> Plagueburst Crawler) ---- */
    pickAnchor: function (L) {
      var cultists = L.find(function (x) { return x.name === 'Death Guard Cultists'; });
      if (cultists) return cultists;

      var plainPox = L.find(function (x) { return x.name === 'Poxwalkers' && !x.ldr; });
      if (plainPox) return plainPox;

      // Plagueburst Crawler has a 48" Indirect Mortar and loves guarding the backline Objective!
      var pbc = L.find(function (x) { return x.name === 'Plagueburst Crawler'; });
      if (pbc) return pbc;

      var unled = L.filter(function (x) { return !x.ldr; });
      if (unled.length) {
        return unled.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Transport Embarkation Matching ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '';
      var tName = t.name || '';
      var uKw = u.kw || '';

      if (tName === 'Chaos Rhino') {
        if (/Terminator/i.test(uKw)) return false;
        return uName === 'Plague Marines' ||
          /^(Biologus Putrifier|Foul Blightspawn|Malignant Plaguecaster|Plague Surgeon|Lord of Poxes|Icon Bearer|Noxious Blightbringer|Tallyman)$/.test(uName);
      }

      if (tName === 'Chaos Land Raider') {
        // Reserve Land Raider Assault Ramp for Deathshroud, Blightlords, or elite led Plague Marines
        return /^(Deathshroud Terminators|Blightlord Terminators|Plague Marines|Lord of Contagion|Typhus)$/.test(uName);
      }

      return false;
    },

    /* ---- Deployment: Forward Staging, Cover Anchor & Tank Lanes ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // Backline Artillery & Predators: deploy deep with long sightlines
      if (/^(Plagueburst Crawler|Chaos Predator|Foetid Bloat-drone with Heavy Blight Launcher)/.test(uName)) {
        var backCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && /^(Plagueburst|Chaos Predator|Foetid Bloat-drone with Heavy)/.test(z.name || '');
        }).length;
        var lat = (backCnt % 2 ? 1 : -1) * (7 + backCnt * 4);
        var backPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + lat, y: rect.y0 + 3 }
          : { x: rect.x0 + 3, y: (rect.y0 + rect.y1) / 2 + lat };
        return clampZ(backPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // Miasmic Malignifier: stage forward-center inside deployment zone to project 6" Cover aura over advancing forces
      if (uName === 'Miasmic Malignifier') {
        var malPt = dw
          ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 3.5 }
          : { x: rect.x1 - 3.5, y: (rect.y0 + rect.y1) / 2 };
        return clampZ(malPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // Forward Rhinos, Land Raider, Bloat-drones, Mortarion & Infantry: stage opposite midboard objectives
      var mids = midsOf(C);
      var midTgt = mids[0] || null;
      var fwdRef = midTgt
        ? (dw ? { x: midTgt.x, y: rect.y1 - 2 } : { x: rect.x1 - 2, y: midTgt.y })
        : (dw ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 2 } : { x: rect.x1 - 2, y: (rect.y0 + rect.y1) / 2 });

      if (/Infantry/i.test(u.kw || '') && !/Poxwalkers|Cultists/.test(uName) && ruins.length) {
        var bestRuin = ruins
          .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
          .reduce(function (b, p) { return !b || G.dist(p, fwdRef) < G.dist(b, fwdRef) ? p : b; }, null);
        if (bestRuin) return clampZ(bestRuin, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      return clampZ(fwdRef, rect.x0, rect.y0, rect.x1, rect.y1);
    },

    /* ---- Command Phase: Seven-fold Chant (+1 CP), Tainted Narthecium & Contagion Report ---- */
    onCommand: function (C, A, info) {
      var armSide = C.arm && C.arm[C.p];
      var plague = (armSide && armSide.plague) || 'Skullsquirm Blight';
      var baseRange = ((C.bt && C.bt.round) || 1) < 2 ? 3 : ((C.bt && C.bt.round) || 1) < 3 ? 6 : 9;

      // 1. Report Afflicted enemies
      var afflicted = (C.units || []).filter(function (t) {
        return t.p !== C.p && t.status === 'placed' && (t.models || []).length && isTargetAfflicted(t, C);
      });
      if (afflicted.length) {
        info.lines.push(
          'Nurgle\u2019s Gift (' + plague + ', base Contagion ' + baseRange + '"): Afflicted enemies: ' +
          afflicted.map(function (t) { return t.label; }).join(', ') + '.'
        );
      }

      // 2. Tallyman: The Seven-fold Chant (2D6, 7+ = +1 CP)
      info.mine
        .filter(function (x) { return (x.models || []).length && hasU(x, 'Tallyman') && x.sfc !== C.tNo; })
        .forEach(function (x) {
          if (typeof A.tally !== 'function') return;
          var r = A.tally(x);
          if (r) {
            info.dice.push({ l: 'The Seven-fold Chant 2D6: ' + x.label, v: [r.a, r.b], ok: r.ok });
            info.lines.push(
              'The Seven-fold Chant (' + x.label + '): rolled ' + (r.a + r.b) +
              (r.ok ? ' (7+): +1 CP!' : ' (needs 7+): no CP.')
            );
          }
        });

      // 3. Plague Surgeon: Tainted Narthecium (resurrect 1 destroyed Plague Marine)
      info.mine
        .filter(function (x) {
          return x.ldr === 'Plague Surgeon' && x.sr !== C.tNo && bgAliveOf(x) < bgStartOf(x);
        })
        .forEach(function (x) {
          if (typeof A.surgRes !== 'function') return;
          var n = A.surgRes(x);
          info.lines.push(
            'Tainted Narthecium (' + x.label + '): ' +
            (n ? '1 destroyed Plague Marine rises (' + (bgAliveOf(x) + n) + '/' + bgStartOf(x) + ').' : 'no legal space to return a model.')
          );
        });
    },

    /* ---- Movement Ordering: Transports -> Contagion Vectors & Daemon Auras -> Infantry -> Surgeon ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Mortarion' || u.name === 'Rotigus' || u.name === 'Great Unclean One' || u.name === 'Daemon Prince of Nurgle') return 2;
        if (CONTAGION_VECTOR_RE.test(u.name || '')) return 3;
        if (HEAVY_HAMMER_RE.test(u.name || '') || u.name === 'Plague Marines') return 4;
        if (u.name === 'Poxwalkers' || u.name === 'Plaguebearers') return 5;
        if (u.name === 'Plague Surgeon') return 7; // Follows wounded Infantry Characters to heal them!
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Land Raider Assault Ramp vs Chaos Rhino Delivery ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 12;
      var cMove = R.Mof ? (R.Mof(c, C) || 5) : 5;

      // 1. Post-Move Disembark (Transport already moved)
      if (state.moved) {
        // Chaos Land Raider Assault Ramp: disembark Terminators/Marines right into charge & Torrent range!
        if (state.assaultDisembark || tr.name === 'Chaos Land Raider') {
          if (state.enemyDist <= 13 || state.objWithin(10)) return true;
        }
        // Chaos Rhino: disembark Plague Marines onto an open Objective or within 12" Plague Spewer / Sprayer range
        if (tr.name === 'Chaos Rhino') {
          if (state.objWithin(3.2)) return true;
          if (state.enemyDist <= 12 && (hasTorrentRanged(c, C) || dmgOf(tr) >= 5)) return true;
        }
        return false;
      }

      // 2. Pre-Move Tactical Disembark (Transport has NOT moved -> 3" jump + M5 + Charge!)
      if (tr.name === 'Chaos Land Raider') {
        // Land Raider prefers moving FIRST (M10 + 3" disembark = 13" threat) unless enemy is already right next to it
        return state.enemyDist <= 9 || state.objWithin(7);
      }

      if (tr.name === 'Chaos Rhino') {
        // Melee / Foul Blightspawn / Biologus Plague Marines disembark pre-move when enemies or open Objectives are within 3" + M + 6"
        var preReach = Math.max(baseDist, 3 + cMove + 6);
        return state.enemyDist <= preReach || state.objWithin(3 + cMove + 2);
      }

      return false;
    },

    /* ---- Movement: Contagion Projection, Virulent Sticky Push, Mortarion Dive & Surgeon Escort ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo();
      var R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var visEnemies = state.visibleEnemies || visT(u, 0, curCtx);
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (visEnemies.length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 5) : 5;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      // 0. Immobile Fortification
      if (uName === 'Miasmic Malignifier' || Mv <= 0) {
        return { stay: true };
      }

      // 1. Solo Plague Surgeon shadows wounded friendly Death Guard Infantry Characters for Diseased Healing (3")
      if (!state.isAnchor && uName === 'Plague Surgeon') {
        var woundedChar = (C.units || [])
          .filter(function (z) {
            return z.p === u.p && z.id !== u.id && z.status === 'placed' &&
              /Infantry/i.test(z.kw || '') && /Character/i.test(z.kw || '') && dmgOf(z) > 0;
          })
          .sort(function (a, b) { return dmgOf(b) - dmgOf(a); })[0];
        if (woundedChar) {
          return {
            target: G.cen({ models: liveModelsOf(woundedChar, liveCur) }),
            stopDist: 2.6,
            adv: G.dist(state.c0, G.cen({ models: liveModelsOf(woundedChar, liveCur) })) > Mv + 2.6,
            skipStage: true,
            label: woundedChar.label + ' (Diseased Healing escort)'
          };
        }
      }

      // 2. Virulent Vectorium ("Worldblight"): once our Objective is sticky & safe (>12" from enemies), keep marching to sticky more!
      var stickyDone = hasDet(armSide, 'Virulent Vectorium') && unitOnStickySafeObj(u, curCtx, liveCur);

      // 3. Plagueburst Crawler: artillery stays back and fires 48" Indirect Mortar unless threatened within kite range
      if (uName === 'Plagueburst Crawler') {
        if (minEnemyEdgeDist(u, curCtx, liveCur) > 11) {
          var hasShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasShot) return { stay: true };
        }
        return null;
      }

      // 4. Chaos Land Raider carrying cargo: Normal Move (NOT Advance!) so Assault Ramp delivers Deathshroud/Marines!
      if (state.hasCargo && uName === 'Chaos Land Raider') {
        var lrPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var lrObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dEn = lrPrey ? lrPrey.edgeD : 999;
        var dOb = lrObj ? G.dist(state.c0, lrObj) : 999;
        var goObj = !!(lrObj && dOb <= dEn * 1.1);
        var dest = goObj ? lrObj : (lrPrey ? lrPrey.cen : null);
        if (dest) {
          return {
            target: dest,
            toObj: goObj,
            adv: false, // Never forfeit Assault Ramp + 4x Soulshatter Lascannons!
            stopDist: goObj ? 0 : 7.5,
            skipStage: true,
            label: goObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Assault Ramp)') : (lrPrey.unit.label + ' (Assault Ramp)')
          };
        }
      }

      // 5. Chaos Rhino carrying Plague Marines: push aggressively onto NML Objectives (Advance only if outside 14" & no good Firing Deck shot)
      if (state.hasCargo && uName === 'Chaos Rhino') {
        var rhObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null) || (midsOf(curCtx)[0] || null);
        var rhPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var destRh = rhObj || (rhPrey ? rhPrey.cen : null);
        if (destRh) {
          var distRh = G.dist(state.c0, destRh);
          // Do not Advance if a Normal Move lands within 3" of Objective (allows post-move disembark)
          var advRh = distRh > (Mv + 4) && minEnemyEdgeDist(u, curCtx, liveCur) > 18;
          return {
            target: destRh,
            toObj: !!rhObj,
            adv: advRh,
            stopDist: rhObj ? 0 : 8,
            skipStage: true,
            label: rhObj ? ('Objective ' + (objs.indexOf(rhObj) + 1) + ' (Plague Marine delivery)') : 'midboard delivery'
          };
        }
      }

      // 6. Empty Chaos Rhino: move-block, project Contagion, or contest open Objectives!
      if (uName === 'Chaos Rhino' && !state.hasCargo && (!state.hold || stickyDone)) {
        var openO = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        if (openO) {
          return {
            target: openO,
            toObj: true,
            adv: !canSeeEnemy && G.dist(state.c0, openO) > Mv,
            stopDist: 0,
            skipStage: true,
            overrideHold: stickyDone,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (Contagion hull)'
          };
        }
      }

      // 7. Nurglings: push within 6" of enemy melee threats to impose Mischief Makers (-1 melee Hit) & Contagion!
      if (uName === 'Nurglings' && !state.isAnchor) {
        var nPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        if (nPrey) {
          return {
            target: nPrey.cen,
            toObj: false,
            adv: nPrey.edgeD > (Mv + 5),
            stopDist: 3.5,
            skipStage: true,
            label: nPrey.unit.label + ' (Mischief Makers -1 melee Hit screen)'
          };
        }
      }

      // 8. Mortarion: close within 6" of enemy clusters to trigger Host of Plagues (D3 MW on 3+, +1 if Afflicted!)
      if (uName === 'Mortarion' && (!state.hold || stickyDone)) {
        var mPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        if (mPrey) {
          var mChNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, mPrey.unit);
          return {
            target: mPrey.cen,
            toObj: false,
            adv: false, // Preserve Rotwind + Lantern + Charge!
            stopDist: 3.5,
            skipStage: true,
            overrideHold: stickyDone,
            label: mPrey.unit.label + (mChNeed <= 8 ? ' (Host of Plagues + Charge)' : ' (Host of Plagues dive)')
          };
        }
      }

      // 9. Poxwalkers & Plaguebearers: flood midboard Objectives (Advance aggressively in Shamblerot Vectorium!)
      if ((uName === 'Poxwalkers' || uName === 'Plaguebearers') && !state.isAnchor && (!state.hold || stickyDone)) {
        var openPox = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var poxPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var dPO = openPox ? G.dist(state.c0, openPox) : Infinity;
        var dPE = poxPrey ? poxPrey.edgeD : Infinity;
        var goPO = !!(openPox && dPO <= dPE * 1.45);
        var targetP = goPO ? openPox : (poxPrey ? poxPrey.cen : null);
        if (targetP) {
          var chNeedP = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, poxPrey ? poxPrey.unit : null);
          var advP = chNeedP > 7.5 && (goPO ? dPO > Mv : dPE > (Mv + 7));
          return {
            target: targetP,
            toObj: goPO,
            adv: advP,
            stopDist: goPO ? 0 : 2.5,
            overrideHold: stickyDone,
            label: goPO ? ('Objective ' + (objs.indexOf(openPox) + 1) + ' (horde flood)') : (poxPrey.unit.label + ' (Contagion swarm)')
          };
        }
      }

      // 10. Core Death Guard Bricks, Daemon Engines, Terminators & Plague Legions
      var uRole = state.role || unitRole(u, curCtx);
      if (!state.isAnchor && (!state.hold || stickyDone) && uRole !== 'gunline' && uRole !== 'artillery') {
        var prey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var openObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && (!inChargeWindow || dO <= dE) && dO <= dE * (profile.objectiveBias || 1.25));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        // Preserve shooting for Plague Marines (Affliction taggers!), Blightlords, Rotigus, Defiler, Helbrute
        var hasValuableShooting = AFFLICTION_TAGGER_RE.test(uName) ||
          /^(Blightlord Terminators|Defiler|Rotigus|Great Unclean One|Plague Drones)$/.test(uName) ||
          hasTorrentRanged(u, curCtx);

        var wantsAdv = false;
        if (!inChargeWindow) {
          if (!canSeeEnemy && !hasValuableShooting) wantsAdv = true;
          else if (goObj && dO > Mv && dO <= (Mv + 4) && !canSeeEnemy) wantsAdv = true;
          else if (!hasValuableShooting && dE > (Mv + chLim + 2)) wantsAdv = true;
        }

        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1) + (stickyDone ? ' (expanding Worldblight)' : ''))
            : (prey.unit.label + (inChargeWindow ? ' (Contagion + Charge)' : ' (Contagion advance)'))
        };
      }

      return null;
    },

    /* ---- Movement: Preserve Charge Windows & Affliction Shooting ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 5) : 5;
      var chLim = HOOKS.chargeLimit(u, 9, C, profile);
      var chNeed = estPostMoveChargeNeed(u, C, Mv, C.all, null);

      // Never Advance a melee-capable unit out of a viable Charge!
      if (chNeed <= (chLim - 0.5) && !/^(Death Guard Cultists|Plagueburst Crawler|Chaos Predator)/.test(u.name || '')) {
        return { adv: false };
      }

      // Preserve Plague Marines / Helbrute Affliction shooting if an enemy is within 24"
      if (advState.adv && AFFLICTION_TAGGER_RE.test(u.name || '') && minEnemyEdgeDist(u, C, C.all) <= (Mv + 24)) {
        return { adv: false };
      }

      return null;
    },

    /* ---- Movement: Shamblerot Vectorium Free Advance Re-Roll for Poxwalkers ---- */
    shouldRerollAdvance: function (u, rawRoll, C) {
      var armSide = C.arm && C.arm[u.p];
      if (u.name === 'Poxwalkers' && hasDet(armSide, 'Shamblerot Vectorium') && rawRoll <= 3) {
        return { label: 'Numberless Horde (Shamblerot)' };
      }
      return false;
    },

    /* ---- Movement Candidate Filtering: Daemon Prince / Malignifier Cover Aura & Rotigus / GUO Daemon Auras ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var G = geo();
      if (!cand || cand.length <= 1 || !state.target) return cand;
      var liveCur = state.cur || C.all;

      // 1. Nurgle Daemons hug Rotigus (+1 Melee Dmg vs Afflicted) or Great Unclean One (6+ FNP) within 6"
      if (/Daemon/i.test(u.kw || '') && !/^(Rotigus|Great Unclean One)$/.test(u.name || '')) {
        var daemonLord = findAuraAnchor(C, u.p, ['Rotigus', 'Great Unclean One'], liveCur);
        if (daemonLord && daemonLord.models.length) {
          var dAura = (profile && profile.movement && profile.movement.daemonAuraRange) || 6;
          var inDaemonAura = cand.filter(function (o) {
            return (u.models || []).some(function (m) {
              var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
              return daemonLord.models.some(function (dm) {
                return (G.ed ? G.ed(shifted, dm) : G.dist(shifted, dm)) <= dAura;
              });
            });
          });
          if (inDaemonAura.length) {
            var bestD = cand.reduce(function (b, o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !b || d < b.d ? { o: o, d: d } : b;
            }, null);
            var goodD = inDaemonAura.filter(function (o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !bestD || d <= bestD.d + 2.0;
            });
            if (goodD.length) return goodD;
          }
        }
      }

      // 2. Non-Vehicle Infantry prefer staying inside 6" of Daemon Prince / Miasmic Malignifier for Benefit of Cover
      if (!/^(Daemon Prince of Nurgle|Miasmic Malignifier)$/.test(u.name || '')) {
        var coverAnchor = findAuraAnchor(C, u.p, ['Daemon Prince of Nurgle', 'Miasmic Malignifier'], liveCur);
        if (coverAnchor && coverAnchor.models.length) {
          var cAura = (profile && profile.movement && profile.movement.coverAuraRange) || 6;
          var inCoverAura = cand.filter(function (o) {
            return (u.models || []).some(function (m) {
              var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
              return coverAnchor.models.some(function (cm) {
                return (G.ed ? G.ed(shifted, cm) : G.dist(shifted, cm)) <= cAura;
              });
            });
          });
          if (inCoverAura.length) {
            var bestC = cand.reduce(function (b, o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !b || d < b.d ? { o: o, d: d } : b;
            }, null);
            var goodC = inCoverAura.filter(function (o) {
              var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
              return !bestC || d <= bestC.d + 1.5;
            });
            if (goodC.length) return goodC;
          }
        }
      }

      return cand;
    },

    /* ---- End of Movement: Bloat-Drone/Hauler Fall Back, Deep Strike, Diseased Healing & Host of Plagues ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });
      var holdNext = false;

      // 1. Foetid Bloat-drones (always) & Myphitic Blight-haulers (Contagion Engines): Fall Back to Shoot & Charge!
      if (A.patchU && R.moveCheck) {
        (C.units || [])
          .filter(function (u) {
            return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs &&
              R.eng && R.eng(u, curCtx) && canFallBackAndAct(u, curCtx) &&
              (/Fly/i.test(u.kw || '') || u.name === 'Myphitic Blight-haulers');
          })
          .forEach(function (u) {
            // Gunline Heavy Blight Launcher Drone & Blight-hauler ALWAYS want out of melee; Fleshmower Drone falls back to re-charge if opponent has Fights First!
            var engEns = R.engU ? R.engU(u, curCtx) : [];
            if (!engEns.length) return;
            var wantsOut = u.name !== 'Foetid Bloat-drone' ||
              engEns.some(function (e) { return R.fst && R.fst(e, curCtx); });
            if (!wantsOut) return;

            var ids = u.models.map(function (m) { return m.id; });
            var start = {};
            u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
            var fk = Object.assign({}, u, { mv: { type: 'Fall Back', adv: 0, start: start, locked: false, desperate: false } });
            var eCen = G.cen(engEns[0]);
            var uCen = G.cen({ models: liveModelsOf(u, cur) });
            var baseTh = Math.atan2(uCen.y - eCen.y, uCen.x - eCen.x);
            var dists = u.name === 'Foetid Bloat-drone' ? [3.5, 4.5, 5.5] : [6.5, 8.0, 5.0, 4.0];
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
              var note = u.label + ' executes Ordered Fall Back (eligible to shoot & charge).';
              if (A.say) A.say(pl(C.p) + ': ' + note);
              info.lines.push(note);
            }
          });
      }

      // 2. Round 2+ Smart Deep Strike (Deathshroud, Blightlords, Plague Legions Daemons onto Afflicted targets or open Objectives!)
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var afflictedEnemy = (C.units || [])
            .filter(function (t) {
              return t.p !== C.p && t.status === 'placed' && (t.models || []).length && isTargetAfflicted(t, C, cur);
            })
            .sort(function (a, b) { return b.cost - a.cost; })[0];
          var anyPrey = pickPreferredDgPrey(u, Object.assign({}, C, { all: cur }), { x: C.board.W / 2, y: C.board.H / 2 }, cur);

          var anchor = (/^(Deathshroud Terminators|Typhus|Lord of Contagion)/.test(u.name || '') && afflictedEnemy)
            ? G.cen({ models: liveModelsOf(afflictedEnemy, cur) })
            : (openObjs[0] || (anyPrey ? anyPrey.cen : objs[0]) || { x: C.board.W / 2, y: C.board.H / 2 });

          var arrCtx = Object.assign({}, C, { all: cur });
          var layout = G.autoLayout(
            null, C.p, u.models.length, cur,
            {
              rect: [0, 0, C.board.W, C.board.H],
              pm: function (q) { return !R.resOk(q.x, q.y, u, arrCtx); }
            },
            u.models[0].r, u.kw, anchor, u.models[0], C.board, C.terrain
          );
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
            info.lines.push('Deep Strike arrival: ' + u.label + ' teleports onto the battlefield (>8" from enemies).');
          }
        });
      }

      // 3. Plague Surgeon: Diseased Healing (heal friendly Death Guard Infantry Character within 3" by up to 3 W)
      var mine = (C.units || []).filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length;
      });
      var isWoundedDgChar = function (t) {
        return C.arm[t.p] && C.arm[t.p].f === 'deathguard' &&
          /Infantry/i.test(t.kw || '') && /Character/i.test(t.kw || '') && dmgOf(t) > 0;
      };
      mine
        .filter(function (x) { return hasU(x, 'Plague Surgeon') && x.sh2 !== C.tNo; })
        .forEach(function (x) {
          var t = nearOf(x, isWoundedDgChar, C, cur).sort(function (a, b) { return dmgOf(b) - dmgOf(a); })[0];
          if (t && typeof A.surgHeal === 'function') {
            var healed = A.surgHeal(x, t);
            info.lines.push('Diseased Healing (' + x.label + ') heals ' + t.label + ' for ' + healed + ' wound(s).');
          }
        });

      // 4. Mortarion: Host of Plagues (end of Movement Phase — 3+ = D3 MW to every enemy within 6", +1 if Afflicted!)
      mine
        .filter(function (x) { return x.name === 'Mortarion' && x.hop !== C.tNo; })
        .forEach(function (x) {
          if (typeof A.hostPlagues !== 'function') return;
          var hasNearEnemy = (C.units || []).some(function (t) {
            return t.p !== C.p && t.status === 'placed' && (t.models || []).length &&
              unitMinDistToUnit(x, t, cur) <= 6 + 1e-9;
          });
          if (!hasNearEnemy) return;
          var out = A.hostPlagues(x, cur);
          if (out && out.length) {
            info.lines.push('Host of Plagues (' + x.label + '): ' + out.join('; ') + '.');
            if (out.q) holdNext = true;
          }
        });

      return holdNext ? { holdNext: true } : null;
    },

    /* ---- Shooting Phase: Blight Bombardment Mark & Typhus Eater Plague BEFORE Weapons Fire ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      var mine = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      // 1. Lord of Virulence: Blight Bombardment (mark highest-value visible enemy for Blast full Hit re-rolls!)
      var lov = mine.find(function (u) { return hasU(u, 'Lord of Virulence') && u.bbu !== C.tNo; });
      if (lov && typeof A.bombard === 'function') {
        var visible = visT(lov, 0, C);
        if (visible.length) {
          var markTarget = visible.slice().sort(function (a, b) {
            var scoreMark = function (t) {
              var base = t.cost + ((t.models || []).length >= 5 ? 90 : 0);
              if (/Vehicle|Monster|Elite/i.test(t.kw || '')) base += 50;
              if (isTargetAfflicted(t, C)) base += 35;
              return base;
            };
            return scoreMark(b) - scoreMark(a);
          })[0];
          if (markTarget) {
            A.bombard(lov, markTarget);
            if (A.aiR) {
              return A.aiR(
                'Blight Bombardment: ' + lov.label,
                lov.label + ' marks ' + markTarget.label + ' for Blight Bombardment (Death Guard re-roll Hit 1s; Blast weapons re-roll all failed Hits!).'
              );
            }
            return true;
          }
        }
      }

      // 2. Typhus: Eater Plague (18" visible enemy -> D3 MW, or D6 MW on a 6!)
      var typhus = mine.find(function (u) { return hasU(u, 'Typhus') && u.ep2 !== C.tNo; });
      if (typhus && typeof A.eater === 'function') {
        var in18 = visT(typhus, 18, C);
        if (in18.length) {
          // Prioritize elite/invuln-heavy/low-remaining-wound targets where Mortal Wounds shine!
          var mwTarget = in18.slice().sort(function (a, b) {
            var scoreMw = function (t) {
              var rw = remWoundsOf(t);
              var finishBonus = rw <= 4 ? 140 : 0;
              var toughBonus = ((R.Tn && R.Tn(t, C)) || 4) >= 7 ? 70 : 0;
              return t.cost + finishBonus + toughBonus;
            };
            return scoreMw(b) - scoreMw(a);
          })[0];
          if (mwTarget) {
            A.eater(typhus, mwTarget);
            return true;
          }
        }
      }

      return false;
    },

    /* ---- Shooting Phase: Affliction-Tag Sequencing, Blast Synergy & Plague Wind Slow ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var uName = u.name || '';
      var tKw = t.kw || '';
      var wKw = w.kw || '';
      var tAfflicted = isTargetAfflicted(t, C);
      var armSide = C.arm && C.arm[u.p];
      var shCfg = (profile && profile.shooting) || {};

      // 1. SEQUENCING GENIUS: Plague Marines & Helbrute shoot UN-AFFLICTED high-value targets FIRST
      //    so "Infused with the Blessings of Nurgle" makes them Afflicted for the entire army!
      if (AFFLICTION_TAGGER_RE.test(uName) && !tAfflicted) {
        var unshotPayoffCount = (C.units || []).filter(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' &&
            AFFLICTION_PAYOFF_RE.test(ally.name || '') && !(ally.shot && ally.shot.length);
        }).length;
        if (unshotPayoffCount > 0) {
          mult *= (t.cost >= 130 ? 2.1 : 1.55);
        }
      }

      // 2. Blight Bombardment synergy: Blast weapons strongly focus the Lord of Virulence's marked target!
      if (t.bbm && t.bbm.p === u.p && t.bbm.n === C.tNo) {
        mult *= /\bBL\b/.test(wKw) ? 1.65 : 1.2;
      }

      // 3. Afflicted payoff multipliers (Mortarion's Hammer Vehicles, Death Lord's Chosen Terminators, Flyblown Host <=12")
      if (tAfflicted) {
        if (hasDet(armSide, "Mortarion's Hammer") && /Vehicle/i.test(u.kw || '')) mult *= 1.4;
        if (hasDet(armSide, "Death Lord's Chosen") && /Terminator/i.test(u.kw || '')) mult *= 1.45;
        if (hasDet(armSide, 'Flyblown Host') && uName === 'Plague Marines' && unitMinDistToUnit(u, t) <= 12) mult *= 1.3;
      }

      // 4. Malignant Plaguecaster ("Gift of Contagion" -2" Move): slow down fast melee threats!
      if (w.n === 'Plague Wind' && R.hasM && R.hasM(t, C) && unitMinDistToUnit(u, t) <= 14) {
        mult *= 1.55;
      }

      // 5. Myphitic Blight-haulers ("Tank Hunters") & Predator Annihilator focus heavy armor
      if ((uName === 'Myphitic Blight-haulers' || uName === 'Chaos Predator Annihilator') && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.5;
      }

      // 6. Torrent / Plague Spewer / Sprayer weapons shred Infantry in cover
      if (/\bTorrent\b/i.test(wKw) && /Infantry/i.test(tKw)) {
        mult *= 1.35;
      }

      // 7. Screen-Clearing in front of Deathshroud / Mortarion / Daemon Prince hammers
      var blocksHammer = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          HEAVY_HAMMER_RE.test(ally.name || '') && unitMinDistToUnit(ally, t) <= 11;
      });
      if (blocksHammer && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 7) {
        mult *= (shCfg.clearScreensMultiplier || 1.35);
      }

      return baseScore * mult;
    },

    /* ---- Charge Phase: Dynamic Thresholds (Noxious Blightbringer, Tallyband Daemons & Deep Strike) ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var armSide = C.arm && C.arm[u.p];
      var arrivedDS = !!(u.arrivedThisTurn || (u.mv && /Deep Strike/i.test(u.mv.type || '')));
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;

      if (u.ldr === 'Noxious Blightbringer') lim = Math.min(12, lim + 1);
      if (hasDet(armSide, 'Tallyband Summoners') && /Daemon/i.test(u.kw || '')) lim = Math.min(12, lim + 1);
      if (arrivedDS) lim = Math.max(lim, 9.2); // Allow 8.1" Deep Strike charges on arrival turn!

      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Foul Blightspawn',
        'Mortarion',
        'Rotigus',
        'Great Unclean One',
        'Lord of Contagion',
        'Typhus',
        'Deathshroud Terminators',
        'Daemon Prince of Nurgle with Wings',
        'Daemon Prince of Nurgle',
        'Defiler',
        'Foetid Bloat-drone',
        'Blightlord Terminators',
        'Plague Marines',
        'Plague Drones',
        'Beasts of Nurgle',
        'Plaguebearers',
        'Chaos Spawn',
        'Poxwalkers'
      ];
    },

    /* ---- Fight Phase: Counter-Offensive Interrupt & [PRECISION] / Epic Challenge Sniping ---- */
    beforeFight: function (C, A) {
      var R = rules();
      var opp = 1 - C.p;
      if (C.lf !== opp || !R.canS || !R.canS(C.p, 'co', null, C)) return false;
      if ((C.units || []).some(function (z) { return z.cof && !z.fought; })) return false;

      var ffActive = C.ff != null
        ? C.ff
        : (C.units || []).some(function (x) {
            return R.fst && R.fst(x, C) && !x.fought && x.status === 'placed' && R.hasM(x, C) && R.engU(x, C).length;
          });

      var waiting = (C.units || []).filter(function (x) {
        if (x.p !== C.p || x.status !== 'placed' || x.fought || x.bs) return false;
        if (!R.hasM(x, C) || !R.engU(x, C).length) return false;
        if (ffActive && R.fst && R.fst(x, C)) return false;
        var cost = R.stratCost11e ? R.stratCost11e(C.p, x.id, 2, C) : 2;
        return ((C.cp && C.cp[C.p]) || 0) >= cost && R.canS(C.p, 'co', x.id, C) &&
          (HEAVY_HAMMER_RE.test(x.name || '') || x.cost >= 150);
      });
      if (!waiting.length) return false;

      var enemyReady = waiting.some(function (x) {
        return (R.engU(x, C) || []).some(function (e) {
          return !e.fought && R.hasM(e, C) && (!ffActive || (R.fst && R.fst(e, C)));
        });
      });
      if (!enemyReady && waiting.length < 2) return false;

      var bestU = waiting.sort(function (a, b) { return b.cost - a.cost; })[0];
      var coCost = R.stratCost11e ? R.stratCost11e(C.p, bestU.id, 2, C) : 2;
      if (A.spendCp) A.spendCp(C.p, coCost);
      if (A.useS) A.useS(C.p, 'co', bestU.id);
      if (A.patchU) A.patchU(bestU.id, function (u) { return Object.assign({}, u, { cof: true }); });
      if (A.say) A.say(pl(C.p) + ' spends ' + coCost + ' CP: Counter-Offensive! ' + bestU.label + ' interrupts to fight next.');
      return true;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      var R = rules();
      if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return;
      if (!best || !Array.isArray(best.cs)) return;

      // 1. Free built-in [PRECISION] (e.g., Rotigus Gnarlrod Strike)
      var hasPrec = false;
      best.cs.forEach(function (c) {
        if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
          c.ld = true;
          hasPrec = true;
        }
      });
      if (hasPrec) return;

      // 2. Epic Challenge (1 CP) for heavy Death Guard melee Characters (Mortarion, Lord of Contagion, Typhus, Daemon Prince)
      var isHeavyChar = /^(Mortarion|Typhus|Lord of Contagion|Daemon Prince of Nurgle|Daemon Prince of Nurgle with Wings|Great Unclean One)$/.test(u.ldr || u.name || '');
      if (!isHeavyChar || u.ec || u.bs) return;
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

    /* ---- Post-Fight Consolidation (11e 12.08): Spread Contagion & Hold Non-Sticky Objectives ---- */
    onConsolidate: function (u, C, A) {
      var G = geo();
      var M = maps();
      var R = rules();
      if (!u || !(u.models && u.models.length) || !R.pileErr) return false;

      var ens = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
      var objs = (C.terrain && C.terrain.obj) || [];
      var nearEnemy = u.models.some(function (m) {
        return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
      });

      var heldIdx = heldObjectiveIndex(u, C);
      var heldObj = heldIdx >= 0 ? objs[heldIdx] : null;
      var isAlreadySticky = heldIdx >= 0 && C.stk && C.stk[heldIdx] === u.p;
      var mustKeepObj = !!(heldObj && !isAlreadySticky && !hasFriendlyBackupOnObj(u, heldObj, C));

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
              if (!R.pileErr(u, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), C)) {
                pos[m.id] = n;
                break;
              }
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

  WH.registerFactionAI('deathguard', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
