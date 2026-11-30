// js/ai/drukhari.js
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

  function midsOf(C) {
    var A = ai();
    return A.mids ? A.mids(C) : [];
  }

  /* ============================================================================
   * 1. COMPLETE 11TH EDITION DRUKHARI ROLE CLASSIFICATION
   * Aligned with js/factions/drukhari.js (all 24 datasheets & 9 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Wracks',
      'Mandrakes'
    ],
    artillery: [],
    gunline: [
      'Kharseth',
      'Haemonculus',
      'Cronos',
      'Kabalite Warriors',
      'Hand of the Archon',
      'Scourges with Heavy Weapons',
      'Scourges with Shardcarbines',
      'Ravager',
      'Razorwing Jetfighter',
      'Voidraven Bomber'
    ]
  };

  /* ---- Competitive Unit Buckets ---- */

  // Glass-cannon melee scalpels that rely on Transports, Ruins & Power From Pain
  var MELEE_SCALPEL_RE = /^(Incubi|Drazhar|Wyches|Lelith Hesperax|Succubus|Hellions|Archon|Lady Malys|Talos)$/;

  // Gunboat passengers designed to fire from Raider/Venom Firing Decks until needed on Objectives
  var FIRING_DECK_SHOOTERS_RE = /^(Kabalite Warriors|Hand of the Archon)$/;

  // High-value anti-armor shooting platforms
  var ANTI_TANK_SHOOT_RE = /^(Ravager|Scourges with Heavy Weapons|Voidraven Bomber|Razorwing Jetfighter|Raider)$/;

  // Units eligible for Winged Strike / Airborne Evasion (6" post-shooting fade)
  var SCOURGES_RE = /^Scourges/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * Keeps the 3 base drukhari.js profile IDs + adds 'spectacle-of-spite' Wych Cult rush.
   * Note: aggressiveDeepStrikeRound: 99 delegates Round 2+ Deep Strike to our
   * smart onEndOfMovement handler (lands Scourges on 36" firing lanes & Mandrakes on Objectives).
   * ============================================================================ */

  var skysplinterAssaultProfile = {
    label: 'Skysplinter Assault (Mechanized Venom & Raider Blitz)',
    preferredDetachments: ['Skysplinter Assault', "Reaper's Wager"],
    roleWeights: {
      melee: 1.52,
      transport: 1.48,
      hybrid: 1.32,
      gunline: 1.18,
      screen: 1.05,
      artillery: 0.9,
      aircraft: 1.0
    },
    advanceBias: 1.32,
    stageInCover: 1.25,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: [
        'Venom',
        'Raider',
        'Incubi',
        'Drazhar',
        'Archon',
        'Lady Malys',
        'Wyches',
        'Lelith Hesperax',
        'Kabalite Warriors',
        'Cronos'
      ],
      backlineUnits: ['Ravager', 'Kharseth'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Incubi', 'Wyches', 'Kabalite Warriors', 'Hand of the Archon', 'Scourges with Heavy Weapons'],
      transportPairs: {
        'Venom': ['Incubi', 'Drazhar', 'Archon', 'Lady Malys', 'Wracks', 'Haemonculus'],
        'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
      }
    },
    command: {
      holdPainTokensForCombat: true
    },
    movement: {
      disembarkEnemyDist: 14,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 12,
      holdFiringDeckUntilDist: 26,
      cronosAuraRange: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.2,
      clearScreensMultiplier: 1.45,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry']
    },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Drazhar',
        'Lelith Hesperax',
        'Archon',
        'Lady Malys',
        'Incubi',
        'Hellions',
        'Succubus',
        'Wyches',
        'Talos'
      ]
    }
  };

  var kabaliteCartelProfile = {
    label: 'Kabalite Cartel (Poisoned Gunboats, Scourges & Ravagers)',
    preferredDetachments: ['Kabalite Cartel', 'Kabalite Agonysts'],
    roleWeights: {
      gunline: 1.58,
      transport: 1.38,
      hybrid: 1.25,
      screen: 1.12,
      melee: 1.02,
      artillery: 0.9,
      aircraft: 1.15
    },
    advanceBias: 1.0,
    stageInCover: 1.38,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: [
        'Raider',
        'Venom',
        'Kabalite Warriors',
        'Hand of the Archon',
        'Archon',
        'Lady Malys',
        'Kharseth',
        'Cronos',
        'Reavers'
      ],
      backlineUnits: ['Ravager', 'Voidraven Bomber', 'Razorwing Jetfighter'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Scourges with Shardcarbines', 'Mandrakes'],
      preferRuinsFor: ['Kabalite Warriors', 'Hand of the Archon', 'Scourges with Heavy Weapons', 'Kharseth'],
      transportPairs: {
        'Venom': ['Archon', 'Lady Malys', 'Incubi', 'Wracks'],
        'Raider': ['Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
      }
    },
    command: {
      holdPainTokensForShooting: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 13,
      holdFiringDeckUntilDist: 30,
      cronosAuraRange: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.3,
      targetPriority: ['Infantry', 'Mounted', 'Vehicle', 'Monster', 'Character']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Drazhar',
        'Archon',
        'Lady Malys',
        'Incubi',
        'Reavers',
        'Talos'
      ]
    }
  };

  var spectacleOfSpiteProfile = {
    label: 'Spectacle of Spite (Wych Cult Speed, Lelith & Hellions)',
    preferredDetachments: ['Spectacle of Spite', 'Exhibition of Slaughter'],
    roleWeights: {
      melee: 1.6,
      hybrid: 1.42,
      transport: 1.32,
      screen: 1.05,
      gunline: 0.95,
      artillery: 0.85,
      aircraft: 0.95
    },
    advanceBias: 1.48,
    stageInCover: 1.15,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: [
        'Lelith Hesperax',
        'Succubus',
        'Wyches',
        'Hellions',
        'Reavers',
        'Raider',
        'Venom',
        'Drazhar',
        'Incubi',
        'Cronos'
      ],
      backlineUnits: ['Ravager', 'Kharseth'],
      screenUnits: ['Mandrakes', 'Wracks'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Wyches', 'Incubi', 'Mandrakes'],
      transportPairs: {
        'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Kabalite Warriors'],
        'Venom': ['Incubi', 'Drazhar', 'Succubus', 'Wracks']
      }
    },
    command: {
      holdPainTokensForCombat: true
    },
    movement: {
      advanceCavalryAndVehicles: true,
      disembarkEnemyDist: 15,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 12,
      cronosAuraRange: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.5,
      targetPriority: ['Infantry', 'Character', 'Battleline', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 11,
      priorityOrder: [
        'Lelith Hesperax',
        'Hellions',
        'Succubus',
        'Drazhar',
        'Wyches',
        'Incubi',
        'Reavers',
        'Talos'
      ]
    }
  };

  var realspaceCovenProfile = {
    label: 'Covenite Coterie & Realspace Raiders (Talos, Cronos & Wracks)',
    preferredDetachments: ['Covenite Coterie', 'Realspace Raiders', 'Tools of Torment'],
    roleWeights: {
      hybrid: 1.5,
      melee: 1.45,
      screen: 1.32,
      transport: 1.18,
      gunline: 1.1,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 1.2,
    stageInCover: 1.1,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: [
        'Talos',
        'Cronos',
        'Wracks',
        'Haemonculus',
        'Incubi',
        'Drazhar',
        'Wyches',
        'Lelith Hesperax',
        'Venom',
        'Raider'
      ],
      backlineUnits: ['Ravager', 'Kharseth', 'Kabalite Warriors'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Wracks', 'Incubi', 'Kabalite Warriors'],
      transportPairs: {
        'Venom': ['Wracks', 'Haemonculus', 'Incubi', 'Drazhar'],
        'Raider': ['Kabalite Warriors', 'Wyches', 'Lelith Hesperax', 'Wracks']
      }
    },
    command: {
      farmPainTokensWithWracks: true
    },
    movement: {
      disembarkEnemyDist: 13,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 11,
      cronosAuraRange: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Drazhar',
        'Lelith Hesperax',
        'Talos',
        'Incubi',
        'Wyches',
        'Cronos',
        'Wracks'
      ]
    }
  };

  var PROFILES = {
    'default': skysplinterAssaultProfile,
    'skysplinter-assault': skysplinterAssaultProfile,
    'kabalite-cartel': kabaliteCartelProfile,
    'spectacle-of-spite': spectacleOfSpiteProfile,
    'realspace-coven': realspaceCovenProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & POWER FROM PAIN HELPERS
   * ============================================================================ */

  function eKey(C) {
    var bt = C.bt || { round: 1, idx: 0, ph: 0 };
    return bt.round + '-' + bt.idx + '-' + bt.ph;
  }

  function isEmpoweredNow(u, C) {
    return !!(u && u.emp === eKey(C));
  }

  function painTokensOf(C) {
    return (C.pain && C.pain[C.p]) || 0;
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

  function nearFriendlyCronos(u, C, cur) {
    return (C.units || []).some(function (z) {
      return z.p === u.p && z.status === 'placed' && z.name === 'Cronos' &&
        unitMinDistToUnit(u, z, cur) <= 9 + 1e-9;
    });
  }

  function safeEmpower(u, C, A) {
    // app.js empower(x) uses active player index `ap` -> only call during Player B's own turn!
    if (!u || C.ap !== C.p || isEmpoweredNow(u, C)) return false;
    if (painTokensOf(C) < 1 || typeof A.empower !== 'function') return false;
    A.empower(u);
    return true;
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

  function venomUsedCapacity(v, C) {
    return (C.units || [])
      .filter(function (c) { return c.inT === v.id && c.status === 'embarked'; })
      .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
  }

  function findNearbyVenomForEmbark(u, C, maxDist, cur) {
    if (!u || !/Infantry/i.test(u.kw || '') || /Mounted/i.test(u.kw || '')) return null;
    var uCount = (u.models || []).length;
    if (!uCount || uCount > 6) return null;
    var G = geo();
    var venoms = (C.units || []).filter(function (v) {
      if (v.p !== u.p || v.name !== 'Venom' || v.status !== 'placed' || !(v.models || []).length) return false;
      if (venomUsedCapacity(v, C) + uCount > 6) return false;
      return unitMinDistToUnit(u, v, cur) <= maxDist + 1e-9;
    });
    if (!venoms.length) return null;
    var uCen = G.cen({ models: liveModelsOf(u, cur) });
    return venoms.sort(function (a, b) {
      return G.dist(uCen, G.cen({ models: liveModelsOf(a, cur) })) - G.dist(uCen, G.cen({ models: liveModelsOf(b, cur) }));
    })[0];
  }

  function pickPreferredDrukhariPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var wantsInfantry = /^(Wyches|Lelith Hesperax|Succubus|Incubi|Drazhar|Wracks|Mandrakes|Hellions)$/.test(uName);
    var wantsArmor = ANTI_TANK_SHOOT_RE.test(uName) || uName === 'Talos';
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsInfantry) {
        if (/Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.75;
        else if (/Vehicle|Monster|Titanic/i.test(kw)) mult *= 1.45;
      } else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) {
        mult *= 0.72;
      }

      if (t.rv === C.tNo) mult *= 0.85; // Riven target (+1 Strength!)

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
    /* ---- Deployment: Home Anchor (Cheap Wracks / Mandrakes / Unembarked Kabalites) ---- */
    pickAnchor: function (L) {
      var wracks = L.find(function (x) { return x.name === 'Wracks' && !x.ldr; });
      if (wracks) return wracks;

      var mandrakes = L.find(function (x) { return x.name === 'Mandrakes'; });
      if (mandrakes) return mandrakes;

      var cronos = L.find(function (x) { return x.name === 'Cronos'; });
      if (cronos) return cronos;

      var kabal = L.find(function (x) { return x.name === 'Kabalite Warriors' && !x.ldr; });
      if (kabal) return kabal;

      var unled = L.filter(function (x) { return !x.ldr; });
      if (unled.length) {
        return unled.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Precision Boat Loading (Venom = 6m Melee Scalpels; Raider = 11m Wyches/Kabalites) ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '';
      var tName = t.name || '';
      var uModels = (u.models || []).length || u.n || 0;

      // Never put Deep-Strike Scourges or Infiltrator Mandrakes into ground boats
      if (SCOURGES_RE.test(uName) || uName === 'Mandrakes') return false;

      if (tName === 'Venom') {
        if (uModels > 6) return false;
        return /^(Incubi|Drazhar|Archon|Lady Malys|Wracks|Haemonculus|Succubus|Lelith Hesperax)$/.test(uName);
      }

      if (tName === 'Raider') {
        if (uModels > 11) return false;
        return /^(Wyches|Lelith Hesperax|Succubus|Kabalite Warriors|Hand of the Archon|Incubi|Drazhar|Archon|Lady Malys|Wracks|Haemonculus)$/.test(uName);
      }

      return false;
    },

    /* ---- Deployment: Hide Fragile T3 Elves in Ruins & Stage Boats Safely ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // Ravagers & Kharseth: deploy backline on flanking fire corridors
      if (uName === 'Ravager' || uName === 'Kharseth') {
        var backCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && (z.name === 'Ravager' || z.name === 'Kharseth');
        }).length;
        var lat = (backCnt % 2 ? 1 : -1) * (8 + backCnt * 4);
        var backPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + lat, y: rect.y0 + 3 }
          : { x: rect.x0 + 3, y: (rect.y0 + rect.y1) / 2 + lat };
        return clampZ(backPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      var mids = midsOf(C);
      var midTgt = mids[0] || null;
      var fwdRef = midTgt
        ? (dw ? { x: midTgt.x, y: rect.y1 - 2.2 } : { x: rect.x1 - 2.2, y: midTgt.y })
        : (dw ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 2.2 } : { x: rect.x1 - 2.2, y: (rect.y0 + rect.y1) / 2 });

      // Fragile T3 Infantry ALWAYS hide in forward Ruins!
      if (/Infantry/i.test(u.kw || '') && ruins.length) {
        var bestRuin = ruins
          .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
          .reduce(function (b, p) { return !b || G.dist(p, fwdRef) < G.dist(b, fwdRef) ? p : b; }, null);
        if (bestRuin) return clampZ(bestRuin, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      return clampZ(fwdRef, rect.x0, rect.y0, rect.x1, rect.y1);
    },

    /* ---- Command Phase: Pain Token Economy Summary ---- */
    onCommand: function (C, A, info) {
      var tokens = painTokensOf(C);
      var hasCronos = info.mine.some(function (z) { return z.name === 'Cronos'; });
      info.lines.push(
        'Power From Pain: Player B holds ' + tokens + ' Pain Token' + (tokens === 1 ? '' : 's') +
        (hasCronos ? ' (Cronos Pain Parasite active: 4+ token refund within 9").' : ' ready to Empower key strikes.')
      );
    },

    /* ---- Movement Ordering: Boats -> Melee Hammers & Bikes -> Cronos (follows pack!) -> Gunships ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/^(Venom|Raider)$/.test(u.name || '')) return 1;
        if (MELEE_SCALPEL_RE.test(u.name || '') || u.name === 'Reavers') return 2;
        if (u.name === 'Wracks' || u.name === 'Mandrakes') return 3;
        if (u.name === 'Cronos') return 4; // Shadows our forward strike pack for 9" Pain Parasite!
        if (u.name === 'Kharseth' || SCOURGES_RE.test(u.name || '')) return 5;
        if (u.name === 'Ravager' || /Aircraft/i.test(u.kw || '')) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Skysplinter Assault Disembark vs Gunboat Firing Deck Discipline ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var armSide = C.arm && C.arm[c.p];
      var isSkysplinter = hasDet(armSide, 'Skysplinter Assault');
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 14;
      var isGunboatCrew = FIRING_DECK_SHOOTERS_RE.test(c.name || '');

      // 1. Gunboat Kabalites / Hand of the Archon: stay INSIDE Firing Deck unless claiming an Objective or boat is about to die!
      if (isGunboatCrew) {
        if (state.objWithin(3.2)) return true; // Sticky Objective with Kabalites!
        if (isSkysplinter && state.moved && state.enemyDist <= 18 && dmgOf(tr) >= 4) return true;
        if (dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 6) * 0.65)) return true;
        return false;
      }

      // 2. Post-Move Disembark (Skysplinter Assault: Venom/Raider moved Normal -> Assault Disembark + Lance!)
      if (state.moved) {
        if (state.assaultDisembark || isSkysplinter) {
          if (state.enemyDist <= 12.5 || state.objWithin(10)) return true;
        }
        // Claim an open Objective within 3" of boat
        if (state.objWithin(3.2)) return true;
        return false;
      }

      // 3. Pre-Move Tactical Disembark (boat hasn't moved -> 3" jump + M8-10 + Charge!)
      //    In Skysplinter Assault, prefer moving the M14 Fly boat FIRST so passengers travel 14" + 3" = 17" and still get Lance!
      if (isSkysplinter) {
        return state.enemyDist <= 9.5 || state.objWithin(8);
      }

      var cMove = R.Mof ? (R.Mof(c, C) || 8) : 8;
      var reach = Math.max(baseDist, 3 + cMove + 7);
      return state.enemyDist <= reach || state.objWithin(3 + cMove + 2);
    },

    /* ---- Movement: Cronos Pain Parasite Shadowing, Boat Kiting, Kabalite Sticky & Glass-Cannon Staging ---- */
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
      var isSkysplinter = hasDet(armSide, 'Skysplinter Assault');

      // 1. Cronos ("Pain Parasite" 9" Aura): shadow the centroid of our active strike units!
      if (!state.isAnchor && uName === 'Cronos') {
        var pack = (C.units || []).filter(function (z) {
          return z.p === u.p && z.id !== u.id && z.status === 'placed' && (z.models || []).length &&
            /Infantry|Mounted|Monster/i.test(z.kw || '') && z.name !== 'Cronos' && z.name !== 'Mandrakes';
        });
        if (pack.length) {
          var avgPos = pack.reduce(function (acc, z) {
            var zc = G.cen({ models: liveModelsOf(z, liveCur) });
            return { x: acc.x + zc.x / pack.length, y: acc.y + zc.y / pack.length };
          }, { x: 0, y: 0 });
          if (G.dist(state.c0, avgPos) > 5.5) {
            return {
              target: avgPos,
              toObj: false,
              adv: G.dist(state.c0, avgPos) > Mv + 4,
              stopDist: 4.5,
              skipStage: true,
              noEngagement: true,
              label: 'strike pack (9" Pain Parasite aura)'
            };
          }
        }
      }

      // 2. Kabalite Warriors ("Sadistic Raiders"): once their Objective is sticky & safe, keep raiding!
      var stickyDone = uName === 'Kabalite Warriors' && unitOnStickySafeObj(u, curCtx, liveCur);

      // 3. Venoms & Raiders carrying Melee Scalpels (Incubi, Wyches, Drazhar, Lelith):
      //    In Skysplinter Assault, Normal Move (NOT Advance!) so cargo Assault-Disembarks with Lance!
      if (state.hasCargo && /^(Venom|Raider)$/.test(uName)) {
        var hasMeleeCargo = (C.units || []).some(function (c) {
          return c.inT === u.id && c.status === 'embarked' && MELEE_SCALPEL_RE.test(c.name || '');
        });
        var preyTr = pickPreferredDrukhariPrey(u, curCtx, state.c0, liveCur);
        var openTrObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);

        if (hasMeleeCargo && (preyTr || openTrObj)) {
          var dEn = preyTr ? preyTr.edgeD : 999;
          var dOb = openTrObj ? G.dist(state.c0, openTrObj) : 999;
          var toOb = !!(openTrObj && dOb <= dEn * 1.05);
          var dest = toOb ? openTrObj : preyTr.cen;
          // In Skysplinter Assault, Normal Move when within M14 + 12" so cargo can Assault Disembark + Charge!
          var shouldAdvTr = isSkysplinter ? (G.dist(state.c0, dest) > (Mv + 12.5)) : (G.dist(state.c0, dest) > (Mv + 10));
          return {
            target: dest,
            toObj: toOb,
            adv: shouldAdvTr,
            stopDist: toOb ? 0 : 7.5,
            skipStage: true,
            noEngagement: true,
            label: toOb ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Skysplinter drop)') : (preyTr.unit.label + ' (Skysplinter blitz)')
          };
        }

        // Gunboat Raider/Venom carrying Kabalites/Hand of the Archon: stay at 16"-24" Firing Deck sweet spot!
        if (!hasMeleeCargo && preyTr) {
          if (state.ne0 <= 12) return null; // Let general.js kite away!
          if (preyTr.edgeD <= 24 && canSeeEnemy) return { stay: true };
          return {
            target: preyTr.cen,
            toObj: false,
            adv: false, // Keep Firing Deck 6/11 shooting!
            stopDist: 17,
            skipStage: true,
            noEngagement: true,
            label: preyTr.unit.label + ' (Firing Deck gunboat range)'
          };
        }
      }

      // 4. Empty Venom: shadow nearby friendly Infantry (Incubi/Wyches) within 6" for Athletic Aerialists re-embark!
      if (uName === 'Venom' && !state.hasCargo && !state.hold) {
        var pickupTarget = (C.units || [])
          .filter(function (z) {
            return z.p === u.p && z.status === 'placed' && (z.models || []).length <= 6 &&
              /^(Incubi|Wyches|Wracks|Kabalite Warriors)$/.test(z.name || '');
          })
          .sort(function (a, b) { return minEnemyEdgeDist(a, curCtx, liveCur) - minEnemyEdgeDist(b, curCtx, liveCur); })[0];
        if (pickupTarget) {
          var pCen = G.cen({ models: liveModelsOf(pickupTarget, liveCur) });
          return {
            target: pCen,
            toObj: false,
            adv: false,
            stopDist: 4.5,
            skipStage: true,
            noEngagement: true,
            label: pickupTarget.label + ' (Athletic Aerialists pickup)'
          };
        }
      }

      // 5. Ravager & Scourges: fragile glass-cannon shooters — kite away below 12", otherwise shoot from cover!
      if (uName === 'Ravager' || SCOURGES_RE.test(uName)) {
        if (state.ne0 > 12 && canSeeEnemy) {
          var hasShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasShot) return { stay: true };
        }
        return null;
      }

      // 6. Melee Scalpels, Hellions, Reavers, Talos & Sticky-Done Kabalites
      var uRole = state.role || unitRole(u, curCtx);
      if (!state.isAnchor && (!state.hold || stickyDone) && (uRole === 'melee' || uRole === 'hybrid' || stickyDone)) {
        var prey = pickPreferredDrukhariPrey(u, curCtx, state.c0, liveCur);
        var openObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && (!inChargeWindow || dO <= dE) && dO <= dE * (profile.objectiveBias || 1.2));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        // Never Advance out of a Charge (Drukhari do NOT have Advance+Charge unless Assault guns are the goal)
        var wantsAdv = false;
        if (!inChargeWindow) {
          if (goObj && dO > Mv && dO <= (Mv + 4.5) && !canSeeEnemy) wantsAdv = true;
          else if (!canSeeEnemy && dE > (Mv + chLim + 1)) wantsAdv = true;
          else if (uRole === 'melee' && dE > (Mv + chLim + 2)) wantsAdv = true;
        }

        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1) + (stickyDone ? ' (Sadistic Raiders push)' : ''))
            : (prey.unit.label + (inChargeWindow ? ' (staging strike)' : ' (raiding advance)'))
        };
      }

      return null;
    },

    /* ---- Movement: Preserve Charge Eligibility & Firing Deck ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(u, 10, C, profile);
      var chNeed = estPostMoveChargeNeed(u, C, Mv, C.all, null);

      if (chNeed <= (chLim - 0.5) && MELEE_SCALPEL_RE.test(u.name || '')) {
        return { adv: false };
      }
      return null;
    },

    /* ---- Movement: Empowered Free Advance Re-Roll ---- */
    shouldRerollAdvance: function (u, rawRoll, C) {
      if (isEmpoweredNow(u, C) && rawRoll <= 3) {
        return { label: 'Power From Pain (Empowered)' };
      }
      return false;
    },

    /* ---- End of Movement: Lelith Fall Back + Charge & Round 2+ Deep Strike (Scourges / Mandrakes) ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });

      // 1. Lelith Hesperax ("Thrilling Spectacle"): Fall Back + Charge to re-trigger Charge bonuses!
      if (A.patchU && R.moveCheck) {
        (C.units || [])
          .filter(function (u) {
            return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs &&
              (u.name === 'Lelith Hesperax' || u.ldr === 'Lelith Hesperax') &&
              R.eng && R.eng(u, curCtx);
          })
          .forEach(function (u) {
            var engEns = R.engU ? R.engU(u, curCtx) : [];
            if (!engEns.length) return;
            // Only Fall Back to re-charge if Spectacle of Spite (+1 S on Charge) or fighting a tough/Vehicle target to escape!
            var shouldCycle = hasDet(C.arm[C.p], 'Spectacle of Spite') ||
              engEns.some(function (e) { return /Vehicle|Monster|Titanic/i.test(e.kw || ''); });
            if (!shouldCycle) return;

            var ids = u.models.map(function (m) { return m.id; });
            var start = {};
            u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
            var fk = Object.assign({}, u, { mv: { type: 'Fall Back', adv: 0, start: start, locked: false, desperate: false } });
            var eCen = G.cen(engEns[0]);
            var uCen = G.cen({ models: liveModelsOf(u, cur) });
            var baseTh = Math.atan2(uCen.y - eCen.y, uCen.x - eCen.x);
            var dists = [3.5, 4.5, 5.5];
            var angles = [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3];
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
              var note = u.label + ' executes Ordered Fall Back (eligible to Charge via Thrilling Spectacle).';
              if (A.say) A.say(pl(C.p) + ': ' + note);
              info.lines.push(note);
            }
          });
      }

      // 2. Round 2+ Smart Deep Strike (Scourges on 24"-36" firing lanes; Mandrakes onto open Objectives!)
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var highValArmor = (C.units || [])
            .filter(function (t) { return t.p !== C.p && t.status === 'placed' && /Vehicle|Monster|Titanic/i.test(t.kw || ''); })
            .sort(function (a, b) { return b.cost - a.cost; })[0];

          var anchor;
          if (/Aircraft/i.test(u.kw || '')) {
            anchor = { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 };
          } else if (u.name === 'Mandrakes' && openObjs.length) {
            anchor = openObjs[0];
          } else if (SCOURGES_RE.test(u.name || '') && highValArmor) {
            // Land Scourges ~18" away on a flanking angle so Dark Lances / Haywire fire cleanly & Winged Strike fades out!
            var tc = G.cen({ models: liveModelsOf(highValArmor, cur) });
            anchor = {
              x: Math.max(4, Math.min(C.board.W - 4, tc.x + (tc.x > C.board.W / 2 ? -16 : 16))),
              y: Math.max(4, Math.min(C.board.H - 4, tc.y + (C.p === 1 ? 10 : -10)))
            };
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
            info.lines.push('Deep Strike arrival: ' + u.label + ' drops onto the battlefield (>8" from enemies).');
          }
        });
      }
    },

    /* ---- Shooting Phase: Scourges Winged Strike Fade (Shoot-and-Hide!) ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      if (typeof A.winged !== 'function') return false;

      // Immediately fade any Scourges unit that has finished firing all its guns so it hides behind Ruins!
      var fadeCand = (C.units || []).find(function (u) {
        if (u.p !== C.p || u.status !== 'placed' || !SCOURGES_RE.test(u.name || '') || u.ws) return false;
        if (!(u.shot && u.shot.length) || (R.eng && R.eng(u, C))) return false;
        var hasRemainingRanged = (R.WPof ? R.WPof(u, C) : []).some(function (w) {
          return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) &&
            u.shot.indexOf(w.n) < 0 && R.tgts && R.tgts(u, w, C).length > 0;
        });
        return !hasRemainingRanged;
      });

      if (fadeCand && A.winged(fadeCand)) {
        if (A.aiR) {
          return A.aiR(
            'Winged Strike: ' + fadeCand.label,
            fadeCand.label + ' fades 6 Units back out of Line of Sight after shooting!'
          );
        }
        return true;
      }
      return false;
    },

    /* ---- Shooting Phase: Kharseth Riven Tagging, Anti-Vehicle Haywire/Lances & Anti-Infantry Poison ---- */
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
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      // 1. SEQUENCING: Fire Kharseth ("Dread of the Deep Void" -> Riven +1 S!) FIRST against priority targets!
      if (uName === 'Kharseth' && w.n === 'Dread of the Deep Void' && t.rv !== C.tNo) {
        mult *= (t.cost >= 110 ? 2.15 : 1.55);
      }

      // 2. Anti-Vehicle Haywire & Dark/Void/Heat Lances focus heavy armor!
      if (/\b(AV4|Melta)\b/i.test(wKw) || (w.S >= 12 && Math.abs(w.AP || 0) >= 3)) {
        if (/Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.65;
        else if ((t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) mult *= 0.35;
      }

      // 3. Anti-Infantry Poison (AT2 / AT / AS) shreds high-Toughness Infantry & Monsters-in-name-only Infantry!
      if (/\b(AT2|AT|AS)\b/.test(wKw)) {
        if (/Infantry/i.test(tKw)) mult *= 1.45;
        else if (/Vehicle/i.test(tKw)) mult *= 0.35;
      }

      // 4. Kabalite Cartel synergy: Lethal Hits vs Infantry/Mounted, Sustained Hits 1 vs Monster/Vehicle
      if (hasDet(armSide, 'Kabalite Cartel') && (/Kabal/i.test(u.kw || '') || SCOURGES_RE.test(uName))) {
        if (/Infantry|Mounted/i.test(tKw)) mult *= 1.18;
      }

      // 5. Screen-clearing in front of Incubi / Wyches / Hellions / Talos melee strikes
      var nearMeleeHammer = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          MELEE_SCALPEL_RE.test(ally.name || '') && unitMinDistToUnit(ally, t) <= 13;
      });
      if (nearMeleeHammer && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) {
        mult *= (shCfg.clearScreensMultiplier || 1.4);
      }

      return baseScore * mult;
    },

    /* ---- Shooting Phase: Empower Key Gun Platforms (Scourges, Ravager, Voidraven, Lady Malys) ---- */
    onBeforeUnitShoot: function (u, t, w, C, A, profile) {
      if (!u || C.ap !== C.p || isEmpoweredNow(u, C)) return;
      var tokens = painTokensOf(C);
      if (tokens < 1) return;

      var cmdCfg = (profile && profile.command) || {};
      var nearCronos = nearFriendlyCronos(u, C);
      var minKeep = cmdCfg.holdPainTokensForShooting ? 1 : (nearCronos ? 1 : 2);
      if (tokens < minKeep) return;

      var worthyShooter = u.name === 'Scourges with Heavy Weapons' ||
        u.name === 'Ravager' ||
        u.name === 'Voidraven Bomber' ||
        u.ldr === 'Lady Malys' ||
        (w && (w.S >= 12 || /\bAV4\b/.test(w.kw || '')) && /Vehicle|Monster|Titanic/i.test((t && t.kw) || ''));

      if (worthyShooter && (!t || t.cost >= 100 || nearCronos)) {
        safeEmpower(u, C, A);
      }
    },

    /* ---- Charge Phase: Empower Before Crucial Charges for Free 2D6 Re-Roll & Pain Bonuses ---- */
    beforeCharge: function (u, c, C, A) {
      if (!u || !c || C.ap !== C.p || isEmpoweredNow(u, C)) return false;
      var tokens = painTokensOf(C);
      if (tokens < 1) return false;

      var needRoll = (c.d || 0) - (c.e || 0);
      var nearCronos = nearFriendlyCronos(u, C);
      var isHighImpact = MELEE_SCALPEL_RE.test(u.name || '') || u.ldr === 'Drazhar' || u.ldr === 'Lelith Hesperax';

      // Empower before rolling if charge needs 5+ (free 2D6 Charge re-roll!) on a prime melee unit
      if (isHighImpact && (needRoll >= 5 || (nearCronos && needRoll >= 4))) {
        safeEmpower(u, C, A);
      }
      return false; // Continue immediately into Charge declaration!
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var armSide = C.arm && C.arm[u.p];
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 10;

      if (hasDet(armSide, 'Spectacle of Spite') && /Wych Cult/i.test(u.kw || '')) {
        lim = Math.min(12, lim + 1);
      }
      if (isEmpoweredNow(u, C) || (C.ap === C.p && painTokensOf(C) >= 1 && MELEE_SCALPEL_RE.test(u.name || ''))) {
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
        'Drazhar',
        'Lelith Hesperax',
        'Hellions',
        'Archon',
        'Lady Malys',
        'Incubi',
        'Succubus',
        'Talos',
        'Wyches',
        'Reavers',
        'Wracks'
      ];
    },

    /* ---- Fight Phase: Thrilling Spectacle, Fight Empowerment & [PRECISION] Leader Sniping ---- */
    onBeforeUnitFight: function (u, t, best, C, A) {
      var armSide = C.arm && C.arm[u.p];

      // 1. Lelith Hesperax: activate once-per-battle Thrilling Spectacle (3++ Invuln, A12, AP -4) vs priority targets!
      if ((u.name === 'Lelith Hesperax' || u.ldr === 'Lelith Hesperax') && !u.thrillUsed && typeof A.thrillAct === 'function') {
        var worthy = !t || t.cost >= 90 || /Character|Elite/i.test(t.kw || '') || (t.models || []).length >= 5;
        if (worthy) {
          A.thrillAct(u);
        }
      }

      // 2. Empower melee hammers on our own turn (unlocks full Hit re-rolls + Drazhar +1W / Hellions +1A+1S / Covenite +1W / Malys LH-SH1!)
      if (C.ap === C.p && !isEmpoweredNow(u, C) && painTokensOf(C) >= 1) {
        var wantsFightPain = u.name === 'Drazhar' || u.ldr === 'Drazhar' ||
          u.name === 'Hellions' ||
          u.ldr === 'Lady Malys' || u.name === 'Lady Malys' ||
          (hasDet(armSide, 'Covenite Coterie') && /Coven/i.test(u.kw || '')) ||
          (hasDet(armSide, 'Exhibition of Slaughter') && /Wych Cult/i.test(u.kw || '')) ||
          MELEE_SCALPEL_RE.test(u.name || '');
        if (wantsFightPain) {
          safeEmpower(u, C, A);
        }
      }

      // 3. Allocate built-in [PRECISION] melee weapons (Lelith's blades!) directly onto attached enemy Leaders!
      if (t && t.ldr && (t.models || []).some(function (m) { return m.ld; }) && best && Array.isArray(best.cs)) {
        best.cs.forEach(function (c) {
          if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
            c.ld = true;
          }
        });
      }
    },

    /* ---- Post-Fight Consolidation (11e 12.08): Venom Athletic Aerialists Re-Embark or Legal 3" Consolidation ---- */
    onConsolidate: function (u, C, A) {
      var G = geo();
      var M = maps();
      var R = rules();
      if (!u || !(u.models && u.models.length) || !R.pileErr) return false;

      var ens = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
      var nearEnemy = u.models.some(function (m) {
        return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
      });

      // 1. Athletic Aerialists (Venom): if unengaged after fighting and within 6" of a friendly Venom with room, re-embark!
      if (!nearEnemy && !u.ed && !(R.eng && R.eng(u, C))) {
        var nearVenom = findNearbyVenomForEmbark(u, C, 6);
        if (nearVenom && A.patchU) {
          // Only re-embark if not the sole holder of a non-sticky Objective
          var objs0 = (C.terrain && C.terrain.obj) || [];
          var heldIdx0 = heldObjectiveIndex(u, C);
          var mustHold = heldIdx0 >= 0 && (!C.stk || C.stk[heldIdx0] !== u.p) && !hasFriendlyBackupOnObj(u, objs0[heldIdx0], C);
          if (!mustHold) {
            A.patchU(u.id, function (x) {
              return Object.assign({}, x, {
                status: 'embarked',
                inT: nearVenom.id,
                ed: true,
                models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
              });
            });
            if (A.say) {
              A.say(pl(u.p) + ': ' + u.label + ' uses Athletic Aerialists to re-embark into ' + nearVenom.label + '!');
            }
            return true;
          }
        }
      }

      // 2. Standard legal 11e 12.08 Consolidation via R.pileErr (enemy within 3" -> closest enemy; else closest Objective)
      var objs = (C.terrain && C.terrain.obj) || [];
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
              (nearEnemy ? 'the nearest enemy' : ('Objective ' + (targetObjIdx + 1))) + '.'
            );
          }
          return true;
        }
      }
      return false;
    }
  };

  WH.registerFactionAI('drukhari', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
