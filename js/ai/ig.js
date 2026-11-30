// js/ai/ig.js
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
    return A.unitRole11e ? A.unitRole11e(u, C) : 'gunline';
  }

  function ctrlOf(C) {
    var A = ai();
    return A.ctrlOf ? A.ctrlOf(C) : [];
  }

  function midsOf(C) {
    var A = ai();
    return A.mids ? A.mids(C) : [];
  }

  /* ============================================================================
   * 1. COMPLETE 11TH EDITION ASTRA MILITARUM ROLE CLASSIFICATION
   * Aligned with js/factions/ig.js (all 64 datasheets & 8 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Cadian Shock Troops',
      'Death Korps of Krieg',
      'Catachan Jungle Fighters',
      'Scout Sentinel',
      'Death Riders',
      'Ratlings',
      'Aegis Defence Line'
    ],
    artillery: [
      'Basilisk',
      'Heavy Weapons Squad',
      'Krieg Heavy Weapons Squad',
      'Catachan Heavy Weapons Squad',
      'Field Ordnance Battery',
      'Artillery Team',
      'Manticore',
      'Wyvern',
      'Deathstrike'
    ],
    gunline: [
      'Ursula Creed',
      'Cadian Castellan',
      'Cadian Command Squad',
      'Krieg Command Squad',
      'Catachan Command Squad',
      'Militarum Tempestus Command Squad',
      'Commissar',
      'Primaris Psyker',
      'Regimental Enginseer',
      'Death Korps Grenadier Squad',
      'Tempestus Scions',
      'Tempestus Aquilons',
      'Kasrkin',
      'Armoured Sentinel',
      'Tank Commander',
      'Rogal Dorn Commander',
      'Leman Russ Battle Tank',
      'Leman Russ Demolisher',
      'Leman Russ Exterminator',
      'Leman Russ Executioner',
      'Leman Russ Vanquisher',
      'Leman Russ Eradicator',
      'Leman Russ Punisher',
      'Rogal Dorn Battle Tank',
      'Hellhound',
      'Hydra',
      'Baneblade',
      'Shadowsword',
      'Stormlord',
      'Hellhammer'
    ]
  };

  /* ---- Competitive Unit Buckets ---- */

  // Dedicated Melee Counter-Punchers & Rough Rider / Bullgryn Breakers
  var MELEE_GUARD_RE = /^(Bullgryn Squad|Attilan Rough Riders|Death Riders|Lord Marshal Dreir|'Iron Hand' Straken|Nork Deddog|Ogryn Bodyguard|Ministorum Priest)$/;

  // Heavy Battle Tanks & Super-Heavies (Priority for Take Aim! & Enginseer 4++ Blessing)
  var HEAVY_ARMOR_RE = /^(Rogal Dorn Commander|Rogal Dorn Battle Tank|Tank Commander|Leman Russ Battle Tank|Leman Russ Demolisher|Leman Russ Exterminator|Leman Russ Executioner|Leman Russ Vanquisher|Leman Russ Eradicator|Leman Russ Punisher|Baneblade|Shadowsword|Stormlord|Hellhammer)$/;

  // Indirect Fire & Backline Artillery Batteries
  var ARTILLERY_RE = /^(Basilisk|Manticore|Wyvern|Deathstrike|Field Ordnance Battery|Artillery Team|Heavy Weapons Squad|Krieg Heavy Weapons Squad|Catachan Heavy Weapons Squad)$/;

  // Elite Assault / Drop / Mechanised Fire Teams
  var ELITE_STRIKERS_RE = /^(Kasrkin|Tempestus Scions|Tempestus Aquilons|Death Korps Grenadier Squad|Krieg Combat Engineers|Ogryn Squad|Gaunt's Ghosts)$/;

  // Core Battleline Infantry Screens & Objective Grabbers
  var INFANTRY_SCREEN_RE = /^(Cadian Shock Troops|Death Korps of Krieg|Catachan Jungle Fighters)$/;

  // Dedicated Transports
  var GUARD_TRANSPORT_RE = /^(Chimera|Taurox|Taurox Prime)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 8 DETACHMENTS COVERED)
   * Keeps ig.js profile IDs (zero dropdown duplicates) + adds 'siege-recon'.
   * Note: aggressiveDeepStrikeRound: 99 delegates Round 2+ Deep Strike to our
   * smart onEndOfMovement handler (drops Scions onto Objective-holding enemies!).
   * ============================================================================ */

  var combinedArmsProfile = {
    label: 'Combined Arms (Born Soldiers, Orders & Mechanised Support)',
    preferredDetachments: ['Combined Arms', 'Grizzled Company', 'Mechanised Assault'],
    roleWeights: {
      gunline: 1.5,
      artillery: 1.32,
      screen: 1.35,
      transport: 1.25,
      hybrid: 1.18,
      melee: 1.05,
      aircraft: 0.9
    },
    advanceBias: 0.85,
    stageInCover: 1.28,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Scout Sentinel',
        'Catachan Jungle Fighters',
        'Chimera',
        'Taurox',
        'Bullgryn Squad',
        'Hellhound',
        'Kasrkin',
        'Death Korps of Krieg',
        'Cadian Shock Troops',
        'Leman Russ Exterminator',
        'Leman Russ Demolisher'
      ],
      backlineUnits: [
        'Rogal Dorn Commander',
        'Rogal Dorn Battle Tank',
        'Tank Commander',
        'Leman Russ Battle Tank',
        'Leman Russ Vanquisher',
        'Basilisk',
        'Manticore',
        'Field Ordnance Battery',
        'Artillery Team',
        'Lord Solar Leontus',
        'Ursula Creed',
        'Regimental Enginseer',
        'Heavy Weapons Squad'
      ],
      screenUnits: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Catachan Jungle Fighters', 'Scout Sentinel'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: [
        'Kasrkin',
        'Death Korps Grenadier Squad',
        'Cadian Shock Troops',
        'Death Korps of Krieg',
        'Heavy Weapons Squad',
        'Ursula Creed',
        'Cadian Castellan',
        'Ratlings'
      ],
      transportPairs: {
        'Chimera': ['Kasrkin', 'Catachan Jungle Fighters', 'Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Ogryn Squad', 'Cadian Shock Troops'],
        'Taurox': ['Kasrkin', 'Catachan Jungle Fighters', 'Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Cadian Shock Troops'],
        'Taurox Prime': ['Tempestus Scions', 'Militarum Tempestus Command Squad', 'Kasrkin'],
        'Stormlord': ['Ogryn Squad', 'Heavy Weapons Squad', 'Kasrkin', 'Cadian Shock Troops']
      }
    },
    command: {
      meleeOrderEnemyDist: 7,
      tankOrderTargets: [
        'Rogal Dorn Commander',
        'Rogal Dorn Battle Tank',
        'Leman Russ Exterminator',
        'Leman Russ Demolisher',
        'Leman Russ Battle Tank',
        'Leman Russ Executioner',
        'Leman Russ Vanquisher',
        'Baneblade',
        'Shadowsword',
        'Basilisk',
        'Manticore'
      ]
    },
    movement: {
      disembarkEnemyDist: 16,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      kiteArtilleryBelowDist: 12,
      escortVehiclesWithEnginseerWithin: 3,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: [
        'Bullgryn Squad',
        'Attilan Rough Riders',
        'Lord Marshal Dreir',
        'Death Riders',
        "'Iron Hand' Straken",
        'Nork Deddog'
      ]
    }
  };

  var armouredSpearheadProfile = {
    label: 'Armoured Spearhead (Hammer of the Emperor / Steel Hammer)',
    preferredDetachments: ['Hammer of the Emperor', 'Steel Hammer'],
    roleWeights: {
      gunline: 1.68,
      transport: 1.32,
      artillery: 1.25,
      screen: 1.12,
      hybrid: 1.05,
      melee: 0.9,
      aircraft: 0.9
    },
    advanceBias: 0.8,
    stageInCover: 1.05,
    objectiveBias: 1.12,
    deploy: {
      forwardUnits: [
        'Rogal Dorn Commander',
        'Rogal Dorn Battle Tank',
        'Tank Commander',
        'Leman Russ Demolisher',
        'Leman Russ Exterminator',
        'Leman Russ Battle Tank',
        'Hellhound',
        'Chimera',
        'Taurox',
        'Scout Sentinel',
        'Armoured Sentinel',
        'Regimental Enginseer'
      ],
      backlineUnits: [
        'Leman Russ Vanquisher',
        'Leman Russ Executioner',
        'Baneblade',
        'Shadowsword',
        'Basilisk',
        'Manticore',
        'Hydra',
        'Lord Solar Leontus'
      ],
      screenUnits: ['Scout Sentinel', 'Catachan Jungle Fighters', 'Cadian Shock Troops'],
      reservesUnits: ['Tempestus Scions'],
      preferRuinsFor: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Regimental Enginseer'],
      transportPairs: {
        'Chimera': ['Catachan Jungle Fighters', 'Kasrkin', 'Krieg Combat Engineers', 'Cadian Shock Troops'],
        'Taurox': ['Kasrkin', 'Catachan Jungle Fighters', 'Krieg Combat Engineers'],
        'Stormlord': ['Ogryn Squad', 'Heavy Weapons Squad', 'Kasrkin']
      }
    },
    command: {
      meleeOrderEnemyDist: 6,
      tankOrderTargets: [
        'Rogal Dorn Battle Tank',
        'Rogal Dorn Commander',
        'Baneblade',
        'Shadowsword',
        'Leman Russ Demolisher',
        'Leman Russ Exterminator',
        'Leman Russ Battle Tank',
        'Leman Russ Executioner',
        'Leman Russ Vanquisher',
        'Tank Commander'
      ]
    },
    movement: {
      disembarkEnemyDist: 14,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 9,
      kiteArtilleryBelowDist: 12,
      escortVehiclesWithEnginseerWithin: 3,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 2.9,
      clearScreensMultiplier: 1.25,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders']
    }
  };

  var bridgeheadDropProfile = {
    label: 'Bridgehead Strike (Scions, Aquilons & Kasrkin Drop Assault)',
    preferredDetachments: ['Bridgehead Strike', 'Mechanised Assault'],
    roleWeights: {
      gunline: 1.56,
      hybrid: 1.38,
      transport: 1.35,
      screen: 1.2,
      artillery: 1.1,
      melee: 1.0,
      aircraft: 1.12
    },
    advanceBias: 1.05,
    stageInCover: 1.35,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: [
        'Kasrkin',
        'Taurox Prime',
        'Taurox',
        'Chimera',
        "Gaunt's Ghosts",
        'Scout Sentinel',
        'Sly Marbo',
        'Ratlings',
        'Bullgryn Squad',
        'Hellhound'
      ],
      backlineUnits: [
        'Rogal Dorn Commander',
        'Leman Russ Exterminator',
        'Basilisk',
        'Ursula Creed',
        'Cadian Shock Troops'
      ],
      screenUnits: ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Scout Sentinel', 'Ratlings'],
      reservesUnits: [
        'Tempestus Scions',
        'Tempestus Aquilons',
        'Militarum Tempestus Command Squad',
        'Valkyrie'
      ],
      preferRuinsFor: [
        'Tempestus Scions',
        'Tempestus Aquilons',
        'Kasrkin',
        "Gaunt's Ghosts",
        'Ratlings',
        'Ursula Creed'
      ],
      transportPairs: {
        'Taurox Prime': ['Tempestus Scions', 'Militarum Tempestus Command Squad', 'Kasrkin'],
        'Taurox': ['Kasrkin', 'Krieg Combat Engineers', 'Catachan Jungle Fighters'],
        'Chimera': ['Kasrkin', 'Catachan Jungle Fighters', 'Cadian Shock Troops'],
        'Valkyrie': ['Tempestus Scions', 'Kasrkin', 'Militarum Tempestus Command Squad']
      }
    },
    command: {
      meleeOrderEnemyDist: 7,
      tankOrderTargets: [
        'Tempestus Scions',
        'Kasrkin',
        'Tempestus Aquilons',
        'Rogal Dorn Commander',
        'Leman Russ Exterminator'
      ]
    },
    movement: {
      disembarkEnemyDist: 18,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 11,
      kiteArtilleryBelowDist: 12,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.5,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Infantry', 'Elite', 'Character', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders', "'Iron Hand' Straken"]
    }
  };

  var siegeReconProfile = {
    label: 'Siege & Recon Element (Krieg Trench Wall, Artillery & Sentinels)',
    preferredDetachments: ['Siege Regiment', 'Recon Element'],
    roleWeights: {
      artillery: 1.62,
      screen: 1.5,
      gunline: 1.32,
      melee: 1.15,
      hybrid: 1.18,
      transport: 1.05,
      aircraft: 0.85
    },
    advanceBias: 0.9,
    stageInCover: 1.42,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: [
        'Death Korps of Krieg',
        'Scout Sentinel',
        'Armoured Sentinel',
        'Death Riders',
        'Lord Marshal Dreir',
        'Attilan Rough Riders',
        'Bullgryn Squad',
        'Krieg Combat Engineers',
        'Death Korps Grenadier Squad',
        'Ratlings'
      ],
      backlineUnits: [
        'Basilisk',
        'Manticore',
        'Wyvern',
        'Artillery Team',
        'Field Ordnance Battery',
        'Krieg Heavy Weapons Squad',
        'Heavy Weapons Squad',
        'Ursula Creed',
        'Lord Solar Leontus',
        'Leman Russ Exterminator'
      ],
      screenUnits: ['Death Korps of Krieg', 'Cadian Shock Troops', 'Scout Sentinel', 'Death Riders', 'Ratlings'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: [
        'Death Korps of Krieg',
        'Cadian Shock Troops',
        'Death Korps Grenadier Squad',
        'Field Ordnance Battery',
        'Artillery Team',
        'Krieg Heavy Weapons Squad',
        'Heavy Weapons Squad',
        'Ratlings'
      ],
      transportPairs: {
        'Chimera': ['Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Kasrkin', 'Death Korps of Krieg'],
        'Taurox': ['Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Kasrkin']
      }
    },
    command: {
      meleeOrderEnemyDist: 8,
      tankOrderTargets: [
        'Basilisk',
        'Manticore',
        'Artillery Team',
        'Field Ordnance Battery',
        'Leman Russ Exterminator',
        'Rogal Dorn Commander'
      ]
    },
    movement: {
      disembarkEnemyDist: 15,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 11,
      kiteArtilleryBelowDist: 13,
      escortVehiclesWithEnginseerWithin: 3,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Infantry', 'Battleline', 'Elite', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Lord Marshal Dreir',
        'Attilan Rough Riders',
        'Death Riders',
        'Bullgryn Squad'
      ]
    }
  };

  var PROFILES = {
    'default': combinedArmsProfile,
    'combined-arms': combinedArmsProfile,
    'armoured-spearhead': armouredSpearheadProfile,
    'bridgehead-drop': bridgeheadDropProfile,
    'siege-recon': siegeReconProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & VOICE OF COMMAND HELPERS
   * ============================================================================ */

  function getIgHooks() {
    var R = rules();
    return R.getFactionHooks ? R.getFactionHooks('ig') : null;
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
    return Math.max(0, edgeD - (Mv || 0) - er + shPen);
  }

  function isOnAnyObjective(u, C, cur) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    return liveModelsOf(u, cur).some(function (m) {
      return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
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

  function hasRapidFireGuns(u, C) {
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    return ws.some(function (w) { return w.t === 'r' && /\bRF\b/.test(w.kw || ''); });
  }

  function hasIndirectGun(u, C) {
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    return ws.some(function (w) { return w.t === 'r' && /\bIND\b/.test(w.kw || ''); });
  }

  function isTargetInCoverTerrain(t, C) {
    var G = geo();
    var ruins = (C.terrain && C.terrain.ruin) || [];
    var craters = (C.terrain && C.terrain.crater) || [];
    return (t.models || []).some(function (m) {
      if (m.placed === false) return false;
      return ruins.some(function (z) { return G.inR && G.inR(m, z); }) ||
        craters.some(function (z) { return G.dist(m, z) <= (z.r || 3); });
    });
  }

  function chooseOrderForTarget(tg, C, profile, existingCodes) {
    var R = rules();
    var G = geo();
    var cmdCfg = (profile && profile.command) || {};
    var meleeDist = cmdCfg.meleeOrderEnemyDist != null ? cmdCfg.meleeOrderEnemyDist : 7;
    var dE = minEnemyEdgeDist(tg, C);
    var engaged = R.eng && R.eng(tg, C);
    var vis = visT(tg, 0, C);
    var hasShot = vis.length > 0 || hasIndirectGun(tg, C);
    var onObj = isOnAnyObjective(tg, C);
    var hasCode = function (k) { return existingCodes.indexOf(k) >= 0; };

    // 1. Melee specialists (Bullgryns, Rough Riders, Death Riders, Straken) or engaged Infantry
    if ((MELEE_GUARD_RE.test(tg.name || '') && dE <= 14) || (engaged && !/Vehicle/i.test(tg.kw || ''))) {
      if (!hasCode('fb')) return 'fb';
      if (!hasCode('mm') && !engaged && dE > 10) return 'mm';
    }

    // 2. Heavy Tanks, Artillery & Elite Shooters with valid targets -> Take Aim! (+1 Hit) or FRFSRF! (+1 A RF)
    if (HEAVY_ARMOR_RE.test(tg.name || '') || ARTILLERY_RE.test(tg.name || '')) {
      if (hasShot && !hasCode('ta')) return 'ta';
      if (!hasCode('mm') && !ARTILLERY_RE.test(tg.name || '')) return 'mm';
      if (!hasCode('dh') && onObj) return 'dh';
      return !hasCode('ta') ? 'ta' : 'dh';
    }

    // 3. Kasrkin / Scions / Grenadiers / Shock Troops with Rapid Fire guns
    if (ELITE_STRIKERS_RE.test(tg.name || '') || INFANTRY_SCREEN_RE.test(tg.name || '')) {
      var rfGuns = hasRapidFireGuns(tg, C);
      // If Kasrkin already got Take Aim! (or FRFSRF!), stack the complementary order!
      if (hasShot && rfGuns && dE <= 16) {
        if (!hasCode('fr') && (hasCode('ta') || ELITE_STRIKERS_RE.test(tg.name || ''))) return 'fr';
        if (!hasCode('ta')) return 'ta';
      }
      if (hasShot && !hasCode('ta')) return 'ta';

      // Contesting an Objective? Duty and Honour (+1 OC!) or Take Cover (+1 Sv!)
      var cc = ctrlOf(C);
      var objs = (C.terrain && C.terrain.obj) || [];
      var objIdx = heldObjectiveIndex(tg, C);
      var contested = objIdx >= 0 && (!cc[objIdx] || cc[objIdx].h !== tg.p);
      if (contested && !hasCode('dh')) return 'dh';
      if (onObj && dE <= 24 && !hasCode('tc')) return 'tc';

      // Need speed to reach an unheld Objective or firing lane!
      var openObjs = objs.filter(function (o, i) { return !cc[i] || cc[i].h !== tg.p; });
      if (openObjs.length && !onObj && !hasCode('mm')) {
        var nearO = Math.min.apply(null, openObjs.map(function (o) { return G.dist(G.cen(tg), o); }));
        if (nearO > 5.5) return 'mm';
      }

      if (dE <= meleeDist && !hasCode('fb')) return 'fb';
      return !hasCode('ta') ? 'ta' : (!hasCode('fr') && rfGuns ? 'fr' : 'mm');
    }

    // 4. General fallback
    if (hasShot && !hasCode('ta')) return 'ta';
    if (!hasCode('mm')) return 'mm';
    return 'dh';
  }

  function pickPreferredGuardPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var wantsArmor = /^(Attilan Rough Riders|Leman Russ Vanquisher|Leman Russ Demolisher|Shadowsword|Rogal Dorn)/.test(uName);
    var wantsInfantry = /^(Bullgryn Squad|Death Riders|Hellhound|Leman Russ Punisher|Wyvern|'Iron Hand' Straken)$/.test(uName);
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.74;
      if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;
      if (t.mkd || t.withered === C.tNo) mult *= 0.85;

      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (onObj) mult *= 0.84;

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
    /* ---- Deployment: Home Anchor (Cadian Sticky -> Krieg -> Backline Artillery) ---- */
    pickAnchor: function (L) {
      var cadian = L.find(function (x) { return x.name === 'Cadian Shock Troops' && !x.ldr; });
      if (cadian) return cadian;

      var krieg = L.find(function (x) { return x.name === 'Death Korps of Krieg' && !x.ldr; });
      if (krieg) return krieg;

      var ratlings = L.find(function (x) { return x.name === 'Ratlings'; });
      if (ratlings) return ratlings;

      var arty = L.find(function (x) { return ARTILLERY_RE.test(x.name || ''); });
      if (arty) return arty;

      var unled = L.filter(function (x) { return !x.ldr; });
      if (unled.length) {
        return unled.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Precision Transport Loading ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '';
      var tName = t.name || '';

      // Never embark Artillery, Infiltrators, or pure backline Enginseers into assault transports
      if (ARTILLERY_RE.test(uName) || /^(Ratlings|Sly Marbo|Gaunt's Ghosts|Regimental Enginseer|Tempestus Aquilons)$/.test(uName)) {
        return false;
      }

      if (tName === 'Taurox Prime') {
        return /^(Tempestus Scions|Militarum Tempestus Command Squad|Kasrkin)$/.test(uName);
      }
      if (tName === 'Taurox') {
        return /^(Kasrkin|Catachan Jungle Fighters|Krieg Combat Engineers|Death Korps Grenadier Squad|Cadian Shock Troops|Ogryn Squad|Bullgryn Squad)$/.test(uName);
      }
      if (tName === 'Chimera') {
        return /^(Kasrkin|Catachan Jungle Fighters|Krieg Combat Engineers|Death Korps Grenadier Squad|Cadian Shock Troops|Death Korps of Krieg|Ogryn Squad|Cadian Command Squad|Krieg Command Squad|Catachan Command Squad)$/.test(uName);
      }
      if (tName === 'Valkyrie') {
        return /^(Tempestus Scions|Kasrkin|Militarum Tempestus Command Squad)$/.test(uName);
      }
      if (tName === 'Stormlord') {
        return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.kw || '');
      }
      return false;
    },

    /* ---- Deployment: Layered Screen-Tank-Artillery Architecture ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // 1. Backline Indirect Artillery: deep in deployment corner out of enemy LOS
      if (ARTILLERY_RE.test(uName)) {
        var artCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && ARTILLERY_RE.test(z.name || '');
        }).length;
        var aLat = (artCnt % 2 ? 1 : -1) * (6 + artCnt * 4);
        var artPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + aLat, y: rect.y0 + 2.5 }
          : { x: rect.x0 + 2.5, y: (rect.y0 + rect.y1) / 2 + aLat };
        return clampZ(artPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // 2. Battle Tanks & Tank Commanders: mid-back firing corridors with clear lanes
      if (HEAVY_ARMOR_RE.test(uName)) {
        var tkCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && HEAVY_ARMOR_RE.test(z.name || '');
        }).length;
        var tLat = (tkCnt % 2 ? 1 : -1) * (7 + tkCnt * 4.5);
        var tkPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + tLat, y: (rect.y0 + rect.y1) / 2 }
          : { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 + tLat };
        return clampZ(tkPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // 3. Regimental Enginseer: stage right next to our highest-value placed Vehicle!
      if (uName === 'Regimental Enginseer') {
        var bigVeh = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Vehicle/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (bigVeh && bigVeh.models && bigVeh.models.length) {
          var vc = G.cen(bigVeh);
          return clampZ({ x: vc.x, y: vc.y }, rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }

      // 4. Forward Screens, Scouts, Bullgryns, Cavalry & Transports: forward edge / Ruins
      var mids = midsOf(C);
      var midTgt = mids[0] || null;
      var fwdRef = midTgt
        ? (dw ? { x: midTgt.x, y: rect.y1 - 2 } : { x: rect.x1 - 2, y: midTgt.y })
        : (dw ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 2 } : { x: rect.x1 - 2, y: (rect.y0 + rect.y1) / 2 });

      if (/Infantry/i.test(u.kw || '') && ruins.length) {
        var bestRuin = ruins
          .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
          .reduce(function (b, p) { return !b || G.dist(p, fwdRef) < G.dist(b, fwdRef) ? p : b; }, null);
        if (bestRuin) return clampZ(bestRuin, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      return clampZ(fwdRef, rect.x0, rect.y0, rect.x1, rect.y1);
    },

    /* ---- Command Phase: Voice of Command (All 6 Orders + Kasrkin Self-Stacking) & Krieg Medi-pack ---- */
    onCommand: function (C, A, info) {
      var R = rules();
      var G = geo();
      var igHooks = getIgHooks();
      var armSide = C.arm && C.arm[C.p];
      var profile = info.profile || {};
      var cmdCfg = profile.command || {};
      var tankPrio = Array.isArray(cmdCfg.tankOrderTargets) ? cmdCfg.tankOrderTargets : [];
      var ORD = (igHooks && igHooks.orders) || {
        ta: 'Take Aim! (+1 to Hit, ranged)',
        mm: 'Move! Move! Move! (+2 M)',
        fb: 'Fix Bayonets! (+1 to Hit, melee)',
        fr: 'First Rank, Fire! (+1 A, Rapid Fire)',
        tc: 'Take Cover! (+1 Sv, max 3+)',
        dh: 'Duty and Honour! (+1 Ld, +1 OC)'
      };

      var orderLimit = function (o) {
        if (igHooks && typeof igHooks.orderLimitOf === 'function') {
          return igHooks.orderLimitOf(o, armSide);
        }
        var n = o.ldr || o.name;
        var base = (n === 'Lord Solar Leontus' || n === 'Ursula Creed') ? 3
          : (/^(Cadian Castellan|Commissar Yarrick|Lord Marshal Dreir|Tank Commander|Rogal Dorn Commander)$/.test(n) ? 2 : 1);
        return hasDet(armSide, 'Grizzled Company') && /Officer/i.test(o.kw || '') ? base + 1 : base;
      };

      // Local order tracking so multi-order Officers & Kasrkin stack cleanly in one pass
      var assigned = {};
      (C.units || []).forEach(function (u) {
        if (u.p === C.p) assigned[u.id] = (u.ords || []).slice();
      });

      var applyOrder = function (officer, target, code, source) {
        var nextList = (assigned[target.id] || []).filter(function (q) { return q.s !== source; }).concat([{ k: code, s: source }]);
        assigned[target.id] = nextList;
        if (A.patchU) {
          A.patchU(target.id, function (q) {
            return Object.assign({}, q, {
              ords: (q.ords || []).filter(function (z) { return z.s !== source; }).concat([{ k: code, s: source }])
            });
          });
        }
        if (A.say) A.say(pl(C.p) + ': ' + officer.label + ' orders ' + target.label + ': ' + (ORD[code] || code) + '.');
        info.lines.push('Voice of Command: ' + officer.label + ' orders ' + target.label + ': ' + (ORD[code] || code) + '.');
      };

      // 1. Kasrkin Warrior Elite: ALWAYS issue free self-Order first (stacks with an Officer Order!)
      info.mine
        .filter(function (x) { return x.name === 'Kasrkin' && !x.bs && !x.so && (x.models || []).length; })
        .forEach(function (kUnit) {
          var existing = (assigned[kUnit.id] || []).map(function (z) { return z.k; });
          var code = chooseOrderForTarget(kUnit, C, profile, existing);
          applyOrder(kUnit, kUnit, code, 'self');
          if (A.patchU) A.patchU(kUnit.id, function (q) { return Object.assign({}, q, { so: true }); });
        });

      // 2. Officers (placed on board + embarked inside Chimera "Mobile Command Vehicle")
      var officers = (C.units || [])
        .filter(function (u) {
          if (u.p !== C.p || u.bs) return false;
          if (!/Officer/i.test(u.kw || '') && !/Officer/i.test(u.ldk || '')) return false;
          if (u.status === 'placed' && (u.models || []).length) return true;
          if (u.status === 'embarked') {
            var tr = (C.units || []).find(function (z) { return z.id === u.inT && z.status === 'placed' && z.name === 'Chimera'; });
            return !!tr;
          }
          return false;
        })
        .sort(function (a, b) {
          // Restricted Squadron/Regiment Officers issue first so Lord Solar / Yarrick (universal) fill remaining gaps!
          var uniA = /^(Lord Solar Leontus|Commissar Yarrick)$/.test(a.ldr || a.name) ? 1 : 0;
          var uniB = /^(Lord Solar Leontus|Commissar Yarrick)$/.test(b.ldr || b.name) ? 1 : 0;
          return uniA - uniB || orderLimit(b) - orderLimit(a);
        });

      officers.forEach(function (off) {
        var lim = orderLimit(off);
        var used = off.oi || 0;
        var originUnit = off.status === 'embarked'
          ? (C.units || []).find(function (z) { return z.id === off.inT; })
          : off;
        if (!originUnit || !(originUnit.models || []).length) return;

        var distFn = function (a, b) {
          var srcA = a.id === off.id ? originUnit : a;
          return R.edU ? R.edU(srcA, b, C) : unitMinDistToUnit(srcA, b);
        };

        var eligible = (igHooks && typeof igHooks.validOrderTargets === 'function')
          ? igHooks.validOrderTargets(Object.assign({}, off, { status: 'placed' }), C.units, distFn)
          : [];

        // Rank order recipients: prioritize highest-value un-ordered units (Rogal Dorns, Leman Russes, Artillery, Kasrkin, Scions, Bullgryns)
        var ranked = eligible
          .filter(function (tg) {
            return !(assigned[tg.id] || []).some(function (q) { return q.s === 'off'; });
          })
          .sort(function (a, b) {
            var scoreRecipient = function (u) {
              var s = u.cost;
              var pi = tankPrio.indexOf(u.name);
              if (pi >= 0) s += (220 - pi * 12);
              if (HEAVY_ARMOR_RE.test(u.name)) s += 140;
              if (ELITE_STRIKERS_RE.test(u.name)) s += 110;
              if (ARTILLERY_RE.test(u.name)) s += 95;
              if (visT(u, 0, C).length > 0 || hasIndirectGun(u, C)) s += 60;
              if (u.id === off.id && u.cost >= 170) s += 40; // Tank Commanders love ordering themselves!
              return s;
            };
            return scoreRecipient(b) - scoreRecipient(a);
          });

        for (var i = 0; i < ranked.length && used < lim; i++) {
          var tg = ranked[i];
          var existingCodes = (assigned[tg.id] || []).map(function (z) { return z.k; });
          var code = chooseOrderForTarget(tg, C, profile, existingCodes);
          applyOrder(off, tg, code, 'off');
          used += 1;
        }
        if (used > (off.oi || 0) && A.patchU) {
          A.patchU(off.id, function (q) { return Object.assign({}, q, { oi: used }); });
        }
      });

      // 3. Death Korps Medi-pack: resurrect D3 (or D3+1 at 20 models) destroyed Krieg models!
      info.mine
        .filter(function (x) {
          return x.name === 'Death Korps of Krieg' && x.mp !== C.tNo &&
            x.spec && x.spec['Death Korps Medi-pack'] > 0 && bgAliveOf(x) < bgStartOf(x);
        })
        .forEach(function (x) {
          if (typeof A.mediAct !== 'function') return;
          var r = A.mediAct(x);
          info.lines.push('Death Korps Medi-pack (' + x.label + '): ' + r + ' destroyed Trooper(s) return.');
        });
    },

    /* ---- Movement Ordering: Transports & Scouts -> Screens & Tanks -> Enginseer (follows damaged Tank!) ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Scout Sentinel') return 2;
        if (INFANTRY_SCREEN_RE.test(u.name || '') || MELEE_GUARD_RE.test(u.name || '')) return 3;
        if (HEAVY_ARMOR_RE.test(u.name || '') || u.name === 'Hellhound' || u.name === 'Armoured Sentinel') return 4;
        if (ELITE_STRIKERS_RE.test(u.name || '')) return 5;
        if (u.name === 'Regimental Enginseer') return 7; // Follows Vehicles to stay inside 3" Omnissiah's Blessing!
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Mechanised Assault / Bridgehead Disembark & Taurox Shock Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var armSide = C.arm && C.arm[c.p];
      var isMech = hasDet(armSide, 'Mechanised Assault');
      var isBridgehead = hasDet(armSide, 'Bridgehead Strike');
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 16;

      // Post-move disembark (including Taurox Shock Disembark after Advancing!)
      if (state.moved) {
        if (state.shockDisembark || tr.name === 'Taurox' || isMech || (isBridgehead && /^(Kasrkin|Tempestus Scions)$/.test(c.name || ''))) {
          if (state.enemyDist <= 22 || state.objWithin(3.5)) return true;
        }
        if (state.objWithin(3.2)) return true;
        if (dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 22) return true;
        return false;
      }

      // Pre-move disembark (Chimera / Taurox Prime haven't moved -> 3" jump + M6 + Shooting/Objectives)
      if (tr.name === 'Taurox') {
        // Taurox has Shock Disembark -> prefer moving/Advancing Taurox FIRST for 12" + D6 + 3" reach!
        return state.enemyDist <= 10 || state.objWithin(8);
      }
      if (isMech || ELITE_STRIKERS_RE.test(c.name || '') || MELEE_GUARD_RE.test(c.name || '')) {
        return state.enemyDist <= baseDist || state.objWithin(10);
      }
      if (INFANTRY_SCREEN_RE.test(c.name || '')) {
        return state.objWithin(9) || state.enemyDist <= 14;
      }
      return false;
    },

    /* ---- Movement: Enginseer Escort, Cadian Sticky Push, Hammer Auto-6" Advance, Artillery Hold & Scout Lanes ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo();
      var R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var visEnemies = state.visibleEnemies || visT(u, 0, curCtx);
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (visEnemies.length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 6) : 6;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      // 0. Immobile Fortification
      if (uName === 'Aegis Defence Line' || Mv <= 0) {
        return { stay: true };
      }

      // 1. Regimental Enginseer: shadow highest-value / most-damaged friendly Vehicle within 3" for 4++ Invuln & D3 Heal!
      if (!state.isAnchor && uName === 'Regimental Enginseer') {
        var vehs = (C.units || []).filter(function (v) {
          return v.p === u.p && v.id !== u.id && v.status === 'placed' &&
            /Vehicle/i.test(v.kw || '') && (v.models || []).length && v.name !== 'Aegis Defence Line';
        });
        var bestV = vehs.sort(function (a, b) {
          var sa = dmgOf(a) * 35 + a.cost + (/Titanic|Heavy/i.test(a.kw || '') ? 120 : 0);
          var sb = dmgOf(b) * 35 + b.cost + (/Titanic|Heavy/i.test(b.kw || '') ? 120 : 0);
          return sb - sa;
        })[0];
        if (bestV) {
          var vCen = G.cen({ models: liveModelsOf(bestV, liveCur) });
          return {
            target: vCen,
            stopDist: 2.6,
            adv: G.dist(state.c0, vCen) > Mv + 2.6,
            skipStage: true,
            noEngagement: true,
            label: bestV.label + ' (Omnissiah\u2019s Blessing 4++ escort)'
          };
        }
      }

      // 2. Cadian Shock Troops ("Shock Troops"): once their Objective is sticky & safe, push forward to screen!
      var stickyDone = uName === 'Cadian Shock Troops' && unitOnStickySafeObj(u, curCtx, liveCur);

      // 3. Artillery (Basilisk, Manticore, Wyvern, FOB, Artillery Team, HWS): stay stationary (preserves Heavy +1 Hit!)
      if (ARTILLERY_RE.test(uName)) {
        if (minEnemyEdgeDist(u, curCtx, liveCur) > 12) {
          var hasArtyShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasArtyShot) return { stay: true };
        }
        return null;
      }

      // 4. Scout Sentinel: push into 18" LOS of priority enemy targets so Daring Recon marks them before shooting!
      if (uName === 'Scout Sentinel' && !state.isAnchor) {
        var in18Vis = visT(u, 18, curCtx);
        if (in18Vis.length && state.ne0 > 9) {
          return { stay: true };
        }
        var reconTarget = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        if (reconTarget && state.ne0 > 9) {
          return {
            target: reconTarget.cen,
            toObj: false,
            adv: false,
            stopDist: 15,
            skipStage: true,
            noEngagement: true,
            label: reconTarget.unit.label + ' (18" Daring Recon spotting)'
          };
        }
      }

      // 5. Taurox / Chimera / Taurox Prime carrying cargo: rush toward open Objectives or 16" drop point!
      if (state.hasCargo && GUARD_TRANSPORT_RE.test(uName)) {
        var trObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null) || (midsOf(curCtx)[0] || null);
        var trPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        var dest = trObj || (trPrey ? trPrey.cen : null);
        if (dest) {
          // Taurox has Shock Disembark -> Advance freely to rocket cargo onto Objectives!
          var canShockAdv = uName === 'Taurox' && G.dist(state.c0, dest) > Mv;
          return {
            target: dest,
            toObj: !!trObj,
            adv: canShockAdv || (!canSeeEnemy && G.dist(state.c0, dest) > Mv + 6),
            stopDist: trObj ? 0 : 12,
            skipStage: true,
            noEngagement: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (mechanised push)') : 'firing line delivery'
          };
        }
      }

      // 6. Heavy Battle Tanks & Hellhound:
      //    - Stay stationary / Normal Move into firing lanes (>12" from melee; Demolisher/Steel Hammer/Hellhound push to 11"-12"!)
      //    - In Hammer of the Emperor, Vehicles auto-Advance +6" when completely blocked from LOS!
      if (HEAVY_ARMOR_RE.test(uName) || uName === 'Hellhound' || uName === 'Hydra') {
        var closeRangeTank = uName === 'Hellhound' || uName === 'Leman Russ Demolisher' || hasDet(armSide, 'Steel Hammer');
        var idealDist = closeRangeTank ? 11.5 : 22;
        var kiteThresh = closeRangeTank ? 7.5 : 10.5;
        if (state.ne0 > kiteThresh && canSeeEnemy) {
          var hasTankShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasTankShot && (!closeRangeTank || minEnemyEdgeDist(u, curCtx, liveCur) <= 18)) {
            return { stay: true };
          }
        }
        if (state.ne0 > kiteThresh) {
          var tankPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
          if (tankPrey) {
            var hammerSprint = hasDet(armSide, 'Hammer of the Emperor') && !canSeeEnemy && tankPrey.edgeD > (Mv + 24);
            return {
              target: tankPrey.cen,
              toObj: false,
              adv: hammerSprint,
              stopDist: idealDist,
              skipStage: true,
              noEngagement: true,
              label: tankPrey.unit.label + (closeRangeTank ? ' (close-range cannonade)' : ' (armoured fire lane)')
            };
          }
        }
        return null;
      }

      // 7. Melee Counter-Punchers (Bullgryns, Rough Riders, Death Riders, Lord Marshal Dreir, Straken)
      if (MELEE_GUARD_RE.test(uName) && !state.isAnchor && !state.hold) {
        var mPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        var mObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dE = mPrey ? mPrey.edgeD : Infinity;
        var dO = mObj ? G.dist(state.c0, mObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, mPrey ? mPrey.unit : null);
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(mObj && !inChWin && dO <= dE * 1.1);
        var targetM = goO ? mObj : (mPrey ? mPrey.cen : null);
        if (targetM) {
          return {
            target: targetM,
            toObj: goO,
            adv: !inChWin && (goO ? dO > Mv : dE > (Mv + chLim + 1)),
            stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
            label: goO ? ('Objective ' + (objs.indexOf(mObj) + 1) + ' (Bullgryn/Cavalry hold)') : (mPrey.unit.label + ' (counter-charge)')
          };
        }
      }

      // 8. Battleline Screens (Cadians, Krieg, Catachans): flood & screen open midboard Objectives!
      if ((INFANTRY_SCREEN_RE.test(uName) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var openO = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        if (openO) {
          var distO = G.dist(state.c0, openO);
          return {
            target: openO,
            toObj: true,
            adv: distO > Mv && (!canSeeEnemy || minEnemyEdgeDist(u, curCtx, liveCur) > 18),
            stopDist: 0,
            overrideHold: stickyDone,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + (stickyDone ? ' (expanding Shock Troops)' : ' (infantry screen)')
          };
        }
      }

      return null;
    },

    /* ---- Movement: Preserve Melee Charges & Heavy Firing Lines ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (MELEE_GUARD_RE.test(u.name || '')) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) {
          return { adv: false };
        }
      }
      if (HEAVY_ARMOR_RE.test(u.name || '') && visT(u, 0, C).length > 0) {
        return { adv: false };
      }
      return null;
    },

    /* ---- End of Movement: Enginseer Omnissiah's Blessing (4++ & D3 Heal) & Round 2+ Bridgehead Deep Strike ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var mine = (C.units || []).filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length;
      });

      // 1. Regimental Enginseer: Omnissiah's Blessing (heal D3 & grant 4+ Invuln to highest-value/damaged Vehicle within 3")
      var isIgVeh = function (t) {
        return C.arm[t.p] && C.arm[t.p].f === 'ig' && /Vehicle/i.test(t.kw || '') && t.name !== 'Aegis Defence Line';
      };
      mine
        .filter(function (x) { return hasU(x, 'Regimental Enginseer') && x.eb !== C.tNo; })
        .forEach(function (x) {
          var t = nearOf(x, isIgVeh, C, cur).sort(function (a, b) {
            var sa = dmgOf(a) * 35 + a.cost + (/Titanic|Heavy/i.test(a.kw || '') ? 120 : 0);
            var sb = dmgOf(b) * 35 + b.cost + (/Titanic|Heavy/i.test(b.kw || '') ? 120 : 0);
            return sb - sa;
          })[0];
          if (t && typeof A.engAct === 'function') {
            var healed = A.engAct(x, t);
            info.lines.push('Omnissiah\u2019s Blessing (' + x.label + ') on ' + t.label + ': heals ' + healed + ' W and grants 4+ Invulnerable Save.');
          }
        });

      // 2. Round 2+ Smart Deep Strike (Tempestus Scions & Aquilons drop onto enemies holding Objectives for full Wound re-rolls!)
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);
        var M = maps();

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var enemyOnObj = (C.units || [])
            .filter(function (t) {
              return t.p !== C.p && t.status === 'placed' && liveModelsOf(t, cur).some(function (m) {
                return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
              });
            })
            .sort(function (a, b) { return b.cost - a.cost; })[0];

          var anchor;
          if (/Aircraft/i.test(u.kw || '')) {
            anchor = { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 };
          } else if (/^(Tempestus Scions|Tempestus Aquilons)$/.test(u.name || '') && enemyOnObj) {
            // Drop within 12" Rapid Fire / Melta range of the enemy holding an Objective!
            anchor = G.cen({ models: liveModelsOf(enemyOnObj, cur) });
          } else {
            anchor = openObjs[0] || objs[0] || { x: C.board.W / 2, y: C.board.H / 2 };
          }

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
            info.lines.push('Aerial Drop / Reserves: ' + u.label + ' arrives (>8" from enemies).');
          }
        });
      }
    },

    /* ---- Shooting Phase: Scout Sentinel Daring Recon & Tactical Cleanse Scoring ---- */
    beforeShoot: function (C, A) {
      var M = maps();
      var R = rules();
      var mine = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      // 1. Scout Sentinel: Daring Recon (mark visible enemy within 18" -> strips Cover & grants army-wide re-roll Hit 1s!)
      var spotter = mine.find(function (u) { return u.name === 'Scout Sentinel' && !u.rc; });
      if (spotter && A.patchU) {
        var in18 = visT(spotter, 18, C).filter(function (t) { return !t.mkd; });
        if (in18.length) {
          var markTarget = in18.slice().sort(function (a, b) {
            var scoreRecon = function (t) {
              var s = t.cost;
              if (isTargetInCoverTerrain(t, C)) s += 95; // Stripping Cover is huge in 11e!
              if (/Vehicle|Monster|Titanic|Elite/i.test(t.kw || '')) s += 65;
              return s;
            };
            return scoreRecon(b) - scoreRecon(a);
          })[0];
          if (markTarget) {
            A.patchU(markTarget.id, function (q) { return Object.assign({}, q, { mkd: true }); });
            A.patchU(spotter.id, function (q) { return Object.assign({}, q, { rc: true }); });
            var rMsg = spotter.label + ' marks ' + markTarget.label + ' with Daring Recon (strips Benefit of Cover & grants army-wide re-roll Hit 1s).';
            if (A.say) A.say(pl(C.p) + ': ' + rMsg);
            if (A.aiR) return A.aiR('Daring Recon: ' + spotter.label, rMsg);
            return true;
          }
        }
      }

      // 2. Tactical Cleanse Card ('d'): let a cheap objective-holding Infantry squad score +3 VP if it has weak/no shots!
      var hand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
      if (hand.indexOf('d') >= 0 && !mine.some(function (u) { return u.cl; })) {
        var cc = ctrlOf(C);
        var objs = (C.terrain && C.terrain.obj) || [];
        var cleaner = mine
          .filter(function (u) {
            if (u.cl || u.bs || (u.shot || []).length > 0 || (R.cant && R.cant(u, null, C))) return false;
            if (!INFANTRY_SCREEN_RE.test(u.name || '') && u.name !== 'Ratlings') return false;
            return objs.some(function (o, idx) {
              return cc[idx] && cc[idx].h === C.p && (u.models || []).some(function (m) {
                return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain);
              });
            });
          })
          .sort(function (a, b) { return a.cost - b.cost; })[0];
        if (cleaner && A.patchU) {
          var oIdx = objs.findIndex(function (o, idx) {
            return cc[idx] && cc[idx].h === C.p && (cleaner.models || []).some(function (m) {
              return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain);
            });
          });
          var rws = (R.WPof ? R.WPof(cleaner, C) : []).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; });
          A.patchU(cleaner.id, function (x) { return Object.assign({}, x, { cl: true, shot: rws }); });
          var cMsg = cleaner.label + ' cleanses Objective ' + (oIdx + 1) + ' (+3 Secondary VP).';
          if (A.say) A.say(pl(C.p) + ': ' + cMsg);
          if (A.aiR) return A.aiR('Cleanse Objective ' + (oIdx + 1), cMsg);
          return true;
        }
      }

      return false;
    },

    /* ---- Shooting Phase: Exterminator Withering Hail Sequencing, Combined Arms Born Soldiers & Sniper Precision ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var M = maps();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var uName = u.name || '';
      var tKw = t.kw || '';
      var wKw = w.kw || '';
      var armSide = C.arm && C.arm[u.p];
      var shCfg = (profile && profile.shooting) || {};
      var objs = (C.terrain && C.terrain.obj) || [];

      // 1. SEQUENCING GENIUS: Fire Leman Russ Exterminator ("Withering Hail" -> +1 AP army-wide!) FIRST into tough targets!
      if (uName === 'Leman Russ Exterminator' && w.n === 'Exterminator autocannon' && t.withered !== C.tNo) {
        var unshotGuns = (C.units || []).filter(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' &&
            (HEAVY_ARMOR_RE.test(ally.name || '') || ELITE_STRIKERS_RE.test(ally.name || '') || ARTILLERY_RE.test(ally.name || '')) &&
            !(ally.shot && ally.shot.length);
        }).length;
        if (unshotGuns > 0) {
          mult *= (t.cost >= 130 ? 2.15 : 1.55);
        }
      }

      // 2. Focus Daring Recon & Withering Hail marked targets!
      if (t.mkd) mult *= 1.32;
      if (t.withered === C.tNo) mult *= 1.38;

      // 3. Combined Arms ("Born Soldiers"): Regiment shoots Infantry/Mounted; Squadron shoots Vehicles/Monsters!
      if (hasDet(armSide, 'Combined Arms')) {
        if (/Regiment/i.test(u.kw || '') && /Infantry|Mounted/i.test(tKw)) mult *= 1.25;
        if (/Squadron/i.test(u.kw || '') && /Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.3;
      }

      // 4. Tempestus Scions ("Storm Troopers"): full Wound re-rolls against enemies standing on Objectives!
      if (uName === 'Tempestus Scions') {
        var targetOnObj = (t.models || []).some(function (m) {
          return m.placed !== false && objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
        });
        if (targetOnObj) mult *= 1.5;
      }

      // 5. Dedicated Anti-Tank Cannons (Vanquisher, Shadowsword, Lascannons, Melta) vs Heavy Armor
      if ((uName === 'Leman Russ Vanquisher' || uName === 'Shadowsword' || w.S >= 12) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.65;
      } else if (w.S >= 14 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.3; // Never waste Shadowsword Volcano Cannon / Vanquisher into 1W chaff!
      }

      // 6. Hydra Anti-Fly & Hellhound / Wyvern Anti-Infantry
      if (uName === 'Hydra' && /Fly/i.test(tKw)) mult *= 1.85;
      if ((uName === 'Hellhound' || uName === 'Wyvern' || uName === 'Leman Russ Punisher') && /Infantry/i.test(tKw)) mult *= 1.45;

      // 7. Sniper Precision (Ratlings / Sly Marbo) prioritizes squads with attached Characters!
      if (/\bPREC\b/.test(wKw) && (t.ldr || /Character/i.test(tKw))) {
        mult *= 1.55;
      }

      // 8. Clear enemy screens blocking Bullgryns / Rough Riders
      var nearMeleeGuard = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          MELEE_GUARD_RE.test(ally.name || '') && unitMinDistToUnit(ally, t) <= 12;
      });
      if (nearMeleeGuard && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) {
        mult *= (shCfg.clearScreensMultiplier || 1.35);
      }

      return baseScore * mult;
    },

    /* ---- Charge & Fight Phase: Strict Melee-Only Charges + [PRECISION] Sniping ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      if (!MELEE_GUARD_RE.test(u.name || '') && !/^(Commissar Yarrick|Commissar Graves on Foot|Lord Solar Leontus|Ogryn Squad)$/.test(u.name || '')) {
        return 0; // Never charge with gunline/artillery/tanks!
      }
      var ch = (profile && profile.charge) || {};
      return ch.maxChargeDist != null ? ch.maxChargeDist : 9;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Lord Marshal Dreir',
        'Attilan Rough Riders',
        'Bullgryn Squad',
        'Death Riders',
        "'Iron Hand' Straken",
        'Nork Deddog',
        'Ogryn Bodyguard',
        'Commissar Yarrick'
      ];
    },

    onBeforeUnitFight: function (u, t, best) {
      if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return;
      if (!best || !Array.isArray(best.cs)) return;
      best.cs.forEach(function (c) {
        if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
          c.ld = true;
        }
      });
    },

    /* ---- Post-Fight Consolidation (11e 12.08): Legal via R.pileErr ---- */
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
      var isSticky = heldIdx >= 0 && C.stk && C.stk[heldIdx] === u.p;
      var mustKeepObj = !!(heldObj && !isSticky && !hasFriendlyBackupOnObj(u, heldObj, C));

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
              (nearEnemy ? 'the nearest enemy' : ('Objective ' + (targetObjIdx + 1))) + '.'
            );
          }
          return true;
        }
      }
      return false;
    }
  };

  WH.registerFactionAI('ig', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
