// js/ai/greyknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function') return;

  /* ---- Live Namespace Getters & Defensive Helpers (Load-Order Safe) ---- */

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }
  function rules() { return WH.rules || {}; }
  function ai() { return WH.ai || {}; }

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

  function ctrlOf(C) {
    var A = ai();
    return A.ctrlOf ? A.ctrlOf(C) : [];
  }

  function midsOf(C) {
    var A = ai();
    return A.mids ? A.mids(C) : [];
  }

  /* ============================================================================
   * 1. COMPLETE 11TH EDITION GREY KNIGHTS ROLE CLASSIFICATION
   * Aligned with js/factions/greyknights.js (all 26 datasheets & 9 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Strike Squad',
      'Rhino'
    ],
    artillery: [],
    gunline: [
      'Purgation Squad',
      'Venerable Dreadnought',
      'Razorback',
      'Land Raider',
      'Stormraven Gunship'
    ]
  };

  /* ---- Competitive Unit Buckets ---- */

  // Heavy Melee & Hybrid Psychic Hammers
  var GK_HAMMER_RE = /^(Paladin Squad|Brotherhood Terminator Squad|Grand Master in Nemesis Dreadknight|Nemesis Dreadknight|Grand Master Voldus|Grand Master|Brother-Captain|Brotherhood Chaplain)$/;

  // Dreadknight Walkers (Monster/Vehicle Slayers & Advance/Fall Back Chargers)
  var DREADKNIGHT_RE = /^(Grand Master in Nemesis Dreadknight|Nemesis Dreadknight)$/;

  // Pure Ranged / Transport / Aircraft Units (Never Declare Charges)
  var NON_CHARGER_GK_RE = /^(Purgation Squad|Rhino|Razorback|Land Raider|Land Raider Crusader|Land Raider Redeemer|Stormraven Gunship|Stormhawk Interceptor|Stormtalon Gunship|Grey Knights Thunderhawk Gunship)$/;

  // Heavy Assault Ramp Transports
  var ASSAULT_RAMP_RE = /^(Land Raider|Land Raider Crusader|Land Raider Redeemer)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * Matches greyknights.js ('default' & 'warpbane-purifiers') + 3 archetypes.
   * Note: aggressiveDeepStrikeRound: 99 delegates Round 2+ Deep Strike to our
   * smart onEndOfMovement handler (pairs Gate of Infinity pickups with precision drops!).
   * ============================================================================ */

  var warpbanePurifiersProfile = {
    label: 'Warpbane Task Force (Crowe, Purifiers & Hallowed Ground)',
    preferredDetachments: ['Warpbane Task Force', 'Fires of Purgation', 'Immaterial Interdiction'],
    roleWeights: {
      hybrid: 1.54,
      melee: 1.38,
      gunline: 1.32,
      screen: 1.25,
      transport: 1.12,
      artillery: 0.9,
      aircraft: 0.9
    },
    advanceBias: 1.05,
    stageInCover: 1.28,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Purifier Squad',
        'Castellan Crowe',
        'Interceptor Squad',
        'Grand Master in Nemesis Dreadknight',
        'Nemesis Dreadknight',
        'Strike Squad',
        'Razorback',
        'Rhino'
      ],
      backlineUnits: [
        'Purgation Squad',
        'Venerable Dreadnought',
        'Brotherhood Techmarine'
      ],
      screenUnits: ['Strike Squad', 'Rhino'],
      reservesUnits: [
        'Paladin Squad',
        'Brotherhood Terminator Squad',
        'Grand Master',
        'Brother-Captain',
        'Brotherhood Chaplain'
      ],
      preferRuinsFor: [
        'Purifier Squad',
        'Strike Squad',
        'Purgation Squad',
        'Interceptor Squad'
      ],
      transportPairs: {
        'Razorback': ['Purifier Squad', 'Strike Squad', 'Purgation Squad'],
        'Rhino': ['Purifier Squad', 'Castellan Crowe', 'Strike Squad', 'Purgation Squad'],
        'Land Raider Redeemer': ['Paladin Squad', 'Brotherhood Terminator Squad']
      }
    },
    movement: {
      disembarkEnemyDist: 16,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      hallowedAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.35,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: [
        'Paladin Squad',
        'Grand Master in Nemesis Dreadknight',
        'Brotherhood Terminator Squad',
        'Nemesis Dreadknight',
        'Castellan Crowe',
        'Purifier Squad',
        'Interceptor Squad',
        'Strike Squad'
      ]
    }
  };

  var brotherhoodTeleportProfile = {
    label: 'Brotherhood Strike & Augurium (Gate of Infinity Teleport Assault)',
    preferredDetachments: ['Brotherhood Strike', 'Augurium Task Force', 'Immaterial Interdiction'],
    roleWeights: {
      hybrid: 1.5,
      melee: 1.48,
      screen: 1.3,
      gunline: 1.15,
      transport: 0.95,
      artillery: 0.85,
      aircraft: 0.9
    },
    advanceBias: 1.12,
    stageInCover: 1.3,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: [
        'Strike Squad',
        'Interceptor Squad',
        'Brotherhood Librarian',
        'Brotherhood Terminator Squad',
        'Nemesis Dreadknight'
      ],
      backlineUnits: ['Purgation Squad', 'Venerable Dreadnought'],
      screenUnits: ['Strike Squad'],
      reservesUnits: [
        'Paladin Squad',
        'Grand Master in Nemesis Dreadknight',
        'Brotherhood Terminator Squad',
        'Purifier Squad',
        'Castellan Crowe',
        'Grand Master',
        'Brother-Captain',
        'Brotherhood Chaplain'
      ],
      preferRuinsFor: [
        'Strike Squad',
        'Interceptor Squad',
        'Brotherhood Terminator Squad',
        'Purifier Squad'
      ],
      transportPairs: {
        'Razorback': ['Strike Squad', 'Purgation Squad'],
        'Rhino': ['Purifier Squad', 'Strike Squad']
      }
    },
    movement: {
      disembarkEnemyDist: 15,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Paladin Squad',
        'Grand Master in Nemesis Dreadknight',
        'Brotherhood Terminator Squad',
        'Nemesis Dreadknight',
        'Interceptor Squad',
        'Purifier Squad',
        'Strike Squad'
      ]
    }
  };

  var hallowedConclaveProfile = {
    label: 'Hallowed Conclave & Banishers (Terminator & Paladin Anvil)',
    preferredDetachments: ['Hallowed Conclave', 'Banishers', 'Argent Assault'],
    roleWeights: {
      melee: 1.62,
      hybrid: 1.4,
      transport: 1.28,
      screen: 1.2,
      gunline: 1.05,
      artillery: 0.85,
      aircraft: 0.85
    },
    advanceBias: 1.08,
    stageInCover: 1.22,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: [
        'Brotherhood Terminator Squad',
        'Paladin Squad',
        'Grand Master Voldus',
        'Grand Master',
        'Brother-Captain',
        'Brotherhood Chaplain',
        'Brotherhood Librarian',
        'Land Raider Redeemer',
        'Land Raider Crusader',
        'Strike Squad'
      ],
      backlineUnits: ['Venerable Dreadnought', 'Purgation Squad'],
      screenUnits: ['Strike Squad'],
      reservesUnits: [
        'Paladin Squad',
        'Brotherhood Terminator Squad',
        'Grand Master in Nemesis Dreadknight'
      ],
      preferRuinsFor: [
        'Brotherhood Terminator Squad',
        'Paladin Squad',
        'Strike Squad'
      ],
      transportPairs: {
        'Land Raider Redeemer': ['Paladin Squad', 'Grand Master Voldus', 'Brotherhood Chaplain', 'Brotherhood Terminator Squad'],
        'Land Raider Crusader': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Land Raider': ['Paladin Squad', 'Brotherhood Terminator Squad']
      }
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.2,
      clearScreensMultiplier: 1.45,
      targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Grand Master Voldus',
        'Paladin Squad',
        'Brotherhood Terminator Squad',
        'Grand Master in Nemesis Dreadknight',
        'Nemesis Dreadknight',
        'Strike Squad'
      ]
    }
  };

  var sancticSpearheadProfile = {
    label: 'Sanctic Spearhead (Dreadknights, Land Raiders & Techmarine Forge)',
    preferredDetachments: ['Sanctic Spearhead', 'Fires of Purgation', 'Argent Assault'],
    roleWeights: {
      hybrid: 1.62,
      transport: 1.38,
      gunline: 1.35,
      melee: 1.3,
      screen: 1.15,
      artillery: 0.9,
      aircraft: 1.05
    },
    advanceBias: 1.25,
    stageInCover: 1.05,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: [
        'Grand Master in Nemesis Dreadknight',
        'Nemesis Dreadknight',
        'Land Raider Redeemer',
        'Land Raider',
        'Stormraven Gunship',
        'Razorback',
        'Brotherhood Techmarine',
        'Strike Squad'
      ],
      backlineUnits: [
        'Venerable Dreadnought',
        'Purgation Squad'
      ],
      screenUnits: ['Strike Squad', 'Rhino'],
      reservesUnits: [
        'Grand Master in Nemesis Dreadknight',
        'Nemesis Dreadknight',
        'Paladin Squad',
        'Stormhawk Interceptor',
        'Stormtalon Gunship'
      ],
      preferRuinsFor: ['Strike Squad', 'Purgation Squad', 'Brotherhood Techmarine'],
      transportPairs: {
        'Land Raider Redeemer': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Land Raider': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Stormraven Gunship': ['Paladin Squad', 'Brotherhood Terminator Squad', 'Purifier Squad'],
        'Razorback': ['Strike Squad', 'Purgation Squad', 'Purifier Squad'],
        'Rhino': ['Strike Squad', 'Purifier Squad']
      }
    },
    movement: {
      disembarkEnemyDist: 13,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Grand Master in Nemesis Dreadknight',
        'Nemesis Dreadknight',
        'Paladin Squad',
        'Brotherhood Terminator Squad',
        'Venerable Dreadnought',
        'Strike Squad'
      ]
    }
  };

  var PROFILES = {
    'default': warpbanePurifiersProfile,
    'warpbane-purifiers': warpbanePurifiersProfile,
    'brotherhood-teleport': brotherhoodTeleportProfile,
    'hallowed-conclave': hallowedConclaveProfile,
    'sanctic-spearhead': sancticSpearheadProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & TELEPORT ASSAULT HELPERS
   * ============================================================================ */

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

  function unitMustHoldObj(u, C, cur) {
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx = heldObjectiveIndex(u, C, cur);
    if (idx < 0) return false;
    var isSticky = C.stk && C.stk[idx] === u.p;
    if (isSticky) return false;
    return !hasFriendlyBackupOnObj(u, objs[idx], C, cur);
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

  function canFallBackAndActGk(u, C) {
    if (!u) return false;
    if (u.name === 'Nemesis Dreadknight') return true;
    var armSide = C.arm && C.arm[u.p];
    return !!(hasDet(armSide, 'Hallowed Conclave') && /Terminator/i.test(u.kw || ''));
  }

  function pickPreferredGkPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var wantsArmor = /^(Grand Master in Nemesis Dreadknight|Nemesis Dreadknight|Venerable Dreadnought)$/.test(uName);
    var wantsInfantry = /^(Purifier Squad|Castellan Crowe|Brotherhood Terminator Squad|Interceptor Squad|Purgation Squad)$/.test(uName);
    var wantsElite = uName === 'Paladin Squad';
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.72;
      if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.75;
      if (wantsElite && /Elite|Terminator|Character|Vehicle|Monster/i.test(kw)) mult *= 0.78;
      if (hasU(u, 'Castellan Crowe') && /Character/i.test(kw)) mult *= 0.78;
      if (t.gkGuided === C.tNo) mult *= 0.85;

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
    /* ---- Deployment: Home Anchor (Strike Squad Sanctifying Ritual Sticky First!) ---- */
    pickAnchor: function (L) {
      var strike = L.find(function (x) { return x.name === 'Strike Squad' && !x.ldr; });
      if (strike) return strike;

      var purg = L.find(function (x) { return x.name === 'Purgation Squad' && !x.ldr; });
      if (purg) return purg;

      var dread = L.find(function (x) { return x.name === 'Venerable Dreadnought'; });
      if (dread) return dread;

      var unled = L.filter(function (x) { return !x.ldr; });
      if (unled.length) {
        return unled.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Transport Pairing (Terminators -> Land Raiders; Power Armour -> Razorback/Rhino) ---- */
    canEmbark: function (u, t) {
      if (!u || !t || !/Infantry/i.test(u.kw || '')) return false;
      var uName = u.name || '';
      var tName = t.name || '';

      // Never embark M12 Fly Interceptors or solo Vehicle-escort Techmarines
      if (uName === 'Interceptor Squad' || (uName === 'Brotherhood Techmarine' && !u.ldr)) {
        return false;
      }

      if (tName === 'Razorback' || tName === 'Rhino') {
        if (/Terminator/i.test(u.kw || '')) return false;
        return /^(Purifier Squad|Castellan Crowe|Strike Squad|Purgation Squad|Brotherhood Champion)$/.test(uName);
      }
      if (ASSAULT_RAMP_RE.test(tName) || tName === 'Stormraven Gunship') {
        return /^(Paladin Squad|Brotherhood Terminator Squad|Grand Master Voldus|Grand Master|Brother-Captain|Brotherhood Chaplain|Brotherhood Librarian|Purifier Squad)$/.test(uName);
      }
      return false;
    },

    /* ---- Deployment: Techmarine Escort, Backline Lanes & Purifier Midboard Staging ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // 1. Solo Brotherhood Techmarine: deploy next to highest-cost placed Vehicle for 3" Lone Operative!
      if (uName === 'Brotherhood Techmarine' && !u.ldr) {
        var topVeh = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Vehicle/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (topVeh && topVeh.models && topVeh.models.length) {
          var vc = G.cen(topVeh);
          return clampZ({ x: vc.x, y: vc.y }, rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }

      // 2. Venerable Dreadnought & Purgation Squad: mid-back firing lanes / Ruins
      if (uName === 'Venerable Dreadnought' || uName === 'Purgation Squad') {
        var gCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && /^(Venerable Dreadnought|Purgation Squad)$/.test(z.name || '');
        }).length;
        var lat = (gCnt % 2 ? 1 : -1) * (6 + gCnt * 4);
        var backPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + lat, y: (rect.y0 + rect.y1) / 2 }
          : { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 + lat };
        return clampZ(backPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // 3. Forward Strikers, Purifiers, Dreadknights & Assault Ramp Transports: forward edge / Ruins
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

    /* ---- Command Phase: Chaplain Litany, Narthecium, Techmarine, Rhino Repair & Gate of Infinity ---- */
    onCommand: function (C, A, info) {
      var R = rules();
      var G = geo();
      var armSide = C.arm && C.arm[C.p];
      var pts = (C.cfg && C.cfg.points) || 1000;
      var gateLim = pts >= 2000 ? 3 : pts >= 1000 ? 2 : 1;

      // 1. Brotherhood Chaplain: Litanies of Sanctity (clear Battle-shock within 12" BEFORE Primary VP locks in!)
      if (typeof A.gkLitanyAct === 'function') {
        var chaplains = info.mine.filter(function (x) {
          return (x.models || []).length && hasU(x, 'Brotherhood Chaplain') && !x.litanyUsed;
        });
        chaplains.forEach(function (ch) {
          var shocked = info.mine
            .filter(function (t) {
              return t.bs && (t.models || []).length && (R.edU ? R.edU(ch, t, C) <= 12 + 1e-9 : unitMinDistToUnit(ch, t) <= 12);
            })
            .sort(function (a, b) { return b.cost - a.cost; })[0];
          if (shocked && A.gkLitanyAct(ch, shocked)) {
            info.lines.push('Litanies of Sanctity (' + ch.label + '): clears Battle-shock from ' + shocked.label + '.');
          }
        });
      }

      // 2. Apothecary Narthecium: return 1 destroyed Terminator / Paladin model!
      if (typeof A.gkNarthAct === 'function') {
        info.mine
          .filter(function (x) {
            return /^(Brotherhood Terminator Squad|Paladin Squad)$/.test(x.name || '') &&
              x.gkNarth !== C.tNo &&
              (x.narth || (x.spec && x.spec['Apothecary Narthecium'] > 0)) &&
              bgAliveOf(x) < bgStartOf(x);
          })
          .forEach(function (x) {
            var r = A.gkNarthAct(x);
            if (r) {
              info.lines.push('Apothecary Narthecium (' + x.label + '): 1 fallen battle-brother returns to the squad.');
            }
          });
      }

      // 3. Brotherhood Techmarine: Blessing of the Omnissiah (+1 to Hit & D3 W heal on Vehicle within 3")
      if (typeof A.gkTechAct === 'function') {
        var isGkVeh = function (t) {
          return C.arm[t.p] && C.arm[t.p].f === 'greyknights' && /Vehicle/i.test(t.kw || '');
        };
        info.mine
          .filter(function (x) { return hasU(x, 'Brotherhood Techmarine') && x.gkTech !== C.tNo; })
          .forEach(function (x) {
            var bestV = nearOf(x, isGkVeh, C).sort(function (a, b) {
              return (dmgOf(b) * 35 + b.cost) - (dmgOf(a) * 35 + a.cost);
            })[0];
            if (bestV) {
              var h = A.gkTechAct(x, bestV);
              info.lines.push('Blessing of the Omnissiah (' + x.label + ') on ' + bestV.label + ': heals ' + h + ' W and grants +1 to Hit.');
            }
          });
      }

      // 4. Rhino Self-Repair (1 W)
      if (typeof A.gkRhinoHeal === 'function') {
        info.mine
          .filter(function (x) { return x.name === 'Rhino' && x.gkSelfRep !== C.tNo && dmgOf(x) > 0; })
          .forEach(function (x) {
            var h = A.gkRhinoHeal(x);
            if (h) info.lines.push('Self-Repair (' + x.label + '): regains ' + h + ' lost wound.');
          });
      }

      // 5. Gate of Infinity (Round 2+): pick up up to `gateLim` out-of-position, unengaged Psyker units
      //    that do NOT need to stay on an un-sticky Objective, so they teleport via Deep Strike in Movement!
      if (C.bt.round >= 2 && typeof A.gatePickup === 'function') {
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc = ctrlOf(C);
        var openObjs = objs.filter(function (o, i) { return !cc[i] || cc[i].h !== C.p; });
        var isBrotherhoodStrike = hasDet(armSide, 'Brotherhood Strike');

        var gateCands = info.mine
          .filter(function (u) {
            if (!/Psyker/i.test(u.kw || '') || !(u.models || []).length) return false;
            if (R.eng && R.eng(u, C)) return false;
            if (u.name === 'Brotherhood Techmarine' && !u.ldr) return false;
            // Never abandon an un-sticky Objective if we are the sole holder!
            if (unitMustHoldObj(u, C)) return false;

            var dE = minEnemyEdgeDist(u, C);
            var Mv = (R.Mof && R.Mof(u, C)) || 6;
            var nearOpenD = openObjs.length
              ? Math.min.apply(null, openObjs.map(function (o) { return G.dist(G.cen(u), o); }))
              : 999;

            // Pick up slow Terminators/Strikes/Purifiers/Dreadknights stranded > (Mv + 9") from enemies & > (Mv + 3") from open Objectives,
            // OR in Brotherhood Strike pick up ranged/hybrid units > 15" away to trigger Fury of Titan re-rolls!
            if (isBrotherhoodStrike && dE > 14 && nearOpenD > Mv + 2) return true;
            return dE > (Mv + 10) && nearOpenD > (Mv + 3.5);
          })
          .sort(function (a, b) {
            return minEnemyEdgeDist(b, C) - minEnemyEdgeDist(a, C) || b.cost - a.cost;
          });

        var picked = 0;
        for (var gi = 0; gi < gateCands.length && picked < gateLim; gi++) {
          var gu = gateCands[gi];
          if (A.gatePickup(gu, false)) {
            picked++;
            info.lines.push('Gate of Infinity: ' + gu.label + ' teleports into the warp (will Deep Strike in Movement).');
          }
        }
      }
    },

    /* ---- Movement Ordering: Transports -> Purifiers (Hallowed Ground Hub!) -> Strikes -> Hammers -> Techmarine ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Purifier Squad') return 2; // Establishes 6" Hallowed Ground full Hit re-roll aura first!
        if (u.name === 'Strike Squad' || u.name === 'Interceptor Squad') return 3;
        if (GK_HAMMER_RE.test(u.name || '')) return 4;
        if (u.name === 'Brotherhood Techmarine' && !u.ldr) return 6; // Follows Vehicles last!
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Land Raider Assault Ramp & Razorback Fire Support Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 15;
      var isAssaultRamp = ASSAULT_RAMP_RE.test(tr.name || '');

      // Post-move disembark
      if (state.moved) {
        if (isAssaultRamp && (state.enemyDist <= 11 || state.objWithin(8))) {
          return true; // Assault Ramp -> Shoot & Charge!
        }
        if (!isAssaultRamp && (c.name === 'Purifier Squad' || c.name === 'Purgation Squad') && state.enemyDist <= 18) {
          return true; // Razorback Fire Support -> full Wound re-rolls!
        }
        if (state.objWithin(3.2)) return true;
        if (dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 20) return true;
        return false;
      }

      // Pre-move disembark: let Land Raiders move FIRST unless already inside 9" charge range
      if (isAssaultRamp) {
        return state.enemyDist <= 9 || state.objWithin(7);
      }
      return state.enemyDist <= baseDist || state.objWithin(9);
    },

    /* ---- Movement: Techmarine Lone-Op Escort, Sticky Strike Push, Dreadknight Sprint & Purifier Aura ---- */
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

      // 1. Solo Brotherhood Techmarine: stay within 2.6" of highest-cost / wounded Vehicle (Lone Operative + +1 Hit!)
      if (!state.isAnchor && uName === 'Brotherhood Techmarine' && !u.ldr) {
        var vehs = (C.units || []).filter(function (v) {
          return v.p === u.p && v.id !== u.id && v.status === 'placed' &&
            /Vehicle/i.test(v.kw || '') && (v.models || []).length;
        });
        var bestV = vehs.sort(function (a, b) {
          return (dmgOf(b) * 35 + b.cost) - (dmgOf(a) * 35 + a.cost);
        })[0];
        if (bestV) {
          var vCen = G.cen({ models: liveModelsOf(bestV, liveCur) });
          return {
            target: vCen,
            stopDist: 2.6,
            adv: G.dist(state.c0, vCen) > Mv + 2.6,
            skipStage: true,
            noEngagement: true,
            label: bestV.label + ' (3" Lone Operative & Omnissiah escort)'
          };
        }
      }

      // 2. Strike Squad ("Sanctifying Ritual"): once its Objective is sticky & safe, march out to claim the next!
      var stickyDone = uName === 'Strike Squad' && unitOnStickySafeObj(u, curCtx, liveCur);

      // 3. Loaded Transports (Land Raider / Stormraven / Razorback / Rhino): drive cargo toward Objectives / enemies
      if (state.hasCargo && /Transport/i.test(u.kw || '')) {
        var trPrey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var trObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null) || (midsOf(curCtx)[0] || null);
        var dest = trObj || (trPrey ? trPrey.cen : null);
        if (dest) {
          var isRamp = ASSAULT_RAMP_RE.test(uName);
          var sancticAdv = hasDet(armSide, 'Sanctic Spearhead') && !isRamp && G.dist(state.c0, dest) > Mv + 4;
          return {
            target: dest,
            toObj: !!trObj,
            adv: sancticAdv, // Keep Normal Move on Land Raiders so Assault Ramp works!
            stopDist: trObj ? 0 : 9,
            skipStage: true,
            noEngagement: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (armoured delivery)') : 'assault drop zone'
          };
        }
      }

      // 4. Venerable Dreadnought & Purgation Squad: hold clean firing lanes (>11" from melee)
      if ((uName === 'Venerable Dreadnought' || uName === 'Purgation Squad') && !state.isAnchor) {
        if (state.ne0 > 11 && canSeeEnemy) {
          var hasFireShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasFireShot) return { stay: true };
        }
        return null;
      }

      // 5. Purifier Squad (+ Castellan Crowe): advance into 12"-15" Purifying Flame / Rapid Fire zone & project Hallowed Ground!
      if (uName === 'Purifier Squad' && !state.isAnchor && !state.hold) {
        var pPrey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var pObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dEp = pPrey ? pPrey.edgeD : Infinity;
        var dOp = pObj ? G.dist(state.c0, pObj) : Infinity;
        var chLimP = HOOKS.chargeLimit(u, 8, curCtx, profile);
        var chNeedP = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, pPrey ? pPrey.unit : null);
        var inChP = chNeedP <= (chLimP - 0.5);
        var goOp = !!(pObj && dOp <= dEp * 1.2);
        var targetP = goOp ? pObj : (pPrey ? pPrey.cen : null);
        if (targetP) {
          return {
            target: targetP,
            toObj: goOp,
            adv: !inChP && dEp > 18 && (!canSeeEnemy || dOp > Mv + 3),
            stopDist: goOp ? 0 : (inChP ? ((G.ENGAGEMENT_RANGE || 2) + 0.5) : 11.5),
            label: goOp ? ('Objective ' + (objs.indexOf(pObj) + 1) + ' (Hallowed Ground push)') : (pPrey.unit.label + ' (Purifying Flame)')
          };
        }
      }

      // 6. Dreadknights, Paladins, Terminators, Interceptors & Sticky-Done Strikes
      if ((GK_HAMMER_RE.test(uName) || uName === 'Interceptor Squad' || stickyDone || u.ldr === 'Brotherhood Champion') &&
          !state.isAnchor && (!state.hold || stickyDone)) {
        var prey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var openO = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var canAdvAndCharge = uName === 'Nemesis Dreadknight' || u.ldr === 'Brotherhood Champion';
        var inChWin = chNeed <= (chLim - 0.5);

        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.3));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        // Nemesis Dreadknight ("Indomitable Spirit") shoots AND charges after Advancing -> Advance whenever Normal Move leaves >4" charge!
        var wantAdv;
        if (uName === 'Nemesis Dreadknight') {
          wantAdv = goO ? (dO > Mv) : (chNeed > 4.0);
        } else if (canAdvAndCharge) {
          wantAdv = goO ? (dO > Mv) : (chNeed > 4.5 && !canSeeEnemy);
        } else {
          wantAdv = !inChWin && (goO ? (dO > Mv && !canSeeEnemy) : (dE > Mv + chLim + 1 && !canSeeEnemy));
        }

        return {
          target: Q,
          toObj: goO,
          adv: wantAdv,
          stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goO
            ? ('Objective ' + (objs.indexOf(openO) + 1) + (stickyDone ? ' (Sanctifying Ritual push)' : ''))
            : (prey.unit.label + ' (teleport/psyk-assault)')
        };
      }

      return null;
    },

    /* ---- Movement: Protect Charges While Allowing Indomitable Spirit / Clarion of Haste Advances ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var uName = u.name || '';
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;

      if (uName === 'Nemesis Dreadknight') {
        if (estPostMoveChargeNeed(u, C, Mv, C.all, null) > 4.0) {
          return { adv: true };
        }
        return null;
      }

      if (u.ldr !== 'Brotherhood Champion' && !NON_CHARGER_GK_RE.test(uName)) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) {
          return { adv: false };
        }
      }
      return null;
    },

    /* ---- Movement Candidate Filtering: Warpbane Task Force 6" Purifier Hallowed Ground Aura ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var G = geo();
      var armSide = C.arm && C.arm[u.p];
      if (!cand || cand.length <= 1 || !state.target || !hasDet(armSide, 'Warpbane Task Force')) return cand;
      if (u.name === 'Purifier Squad') return cand;

      var liveCur = state.cur || C.all;
      var purifiers = (C.units || []).filter(function (z) {
        return z.p === u.p && z.id !== u.id && z.status === 'placed' && z.name === 'Purifier Squad';
      });
      if (!purifiers.length) return cand;

      var auraR = (profile && profile.movement && profile.movement.hallowedAuraRange) || 6;
      var inHallowed = cand.filter(function (o) {
        return (u.models || []).some(function (m) {
          var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
          return purifiers.some(function (pu) {
            return liveModelsOf(pu, liveCur).some(function (pm) {
              return (G.ed ? G.ed(shifted, pm) : G.dist(shifted, pm)) <= auraR;
            });
          });
        });
      });

      if (inHallowed.length) {
        var bestOverall = cand.reduce(function (b, o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !b || d < b.d ? { o: o, d: d } : b;
        }, null);
        var viable = inHallowed.filter(function (o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !bestOverall || d <= bestOverall.d + 2.0;
        });
        if (viable.length) return viable;
      }
      return cand;
    },

    /* ---- End of Movement: Dreadknight / Hallowed Conclave Fall Back + Charge & Round 2+ Teleport Drops ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });

      // 1. Nemesis Dreadknight ("Indomitable Spirit") & Hallowed Conclave Terminators ("Duty Before All"):
      //    Fall Back out of melee so they can Shoot AND Charge right back in (re-triggering Paladin +1 Damage)!
      if (A.patchU && R.moveCheck) {
        (C.units || [])
          .filter(function (u) {
            return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs &&
              canFallBackAndActGk(u, curCtx) && R.eng && R.eng(u, curCtx);
          })
          .forEach(function (u) {
            var engEns = R.engU ? R.engU(u, curCtx) : [];
            if (!engEns.length) return;
            var ids = u.models.map(function (m) { return m.id; });
            var start = {};
            u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
            var fk = Object.assign({}, u, { mv: { type: 'Fall Back', adv: 0, start: start, locked: false, desperate: false } });
            var eCen = G.cen(engEns[0]);
            var uCen = G.cen({ models: liveModelsOf(u, cur) });
            var baseTh = Math.atan2(uCen.y - eCen.y, uCen.x - eCen.x);
            var dists = [4.5, 5.5, 3.5, 6.5];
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
              var note = u.label + ' executes tactical Fall Back (eligible to Shoot AND Charge back in!).';
              if (A.say) A.say(pl(C.p) + ': ' + note);
              info.lines.push(note);
            }
          });
      }

      // 2. Round 2+ Teleport Assault & Gate of Infinity Arrival (>8" from enemies)
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);

        // Land Purifiers BEFORE other Reserve squads so Warpbane Task Force drops land inside their 6" Hallowed Ground!
        resUnits.sort(function (a, b) {
          return (a.name === 'Purifier Squad' ? -1 : 0) - (b.name === 'Purifier Squad' ? -1 : 0);
        });

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var prey = pickPreferredGkPrey(u, Object.assign({}, C, { all: cur }), { x: C.board.W / 2, y: C.board.H / 2 }, cur);

          var anchor;
          if (/Aircraft/i.test(u.kw || '')) {
            anchor = { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 };
          } else if (/^(Strike Squad|Interceptor Squad)$/.test(u.name || '') && openObjs.length) {
            anchor = openObjs[0];
          } else if (prey) {
            anchor = prey.cen;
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
            info.lines.push('Teleport Assault: ' + u.label + ' materialises from the warp (>8" from enemies).');
          }
        });
      }
    },

    /* ---- Shooting Phase: Interceptor Personal Teleporters / Echojump & Tactical Cleanse ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      var M = maps();
      var armSide = C.arm && C.arm[C.p];
      var isEchojump = hasDet(armSide, 'Immaterial Interdiction');

      // 1. Interceptor Squad: trigger Personal Teleporters (6" fade) or Echojump (D6+1" surge keeping Charge!)
      //    once the squad has fired all of its usable ranged weapons!
      if (typeof A.gkInterceptMove === 'function') {
        var intCand = (C.units || []).find(function (u) {
          if (u.p !== C.p || u.status !== 'placed' || u.name !== 'Interceptor Squad' || u.gkIntMoved) return false;
          if (!(u.shot && u.shot.length) || (R.eng && R.eng(u, C))) return false;
          // Without Echojump, Personal Teleporters blocks Charging: don't give up a point-blank <=6.5" Charge!
          if (!isEchojump && !u.cd && minEnemyEdgeDist(u, C) <= 6.5) return false;
          // Never hop off an un-sticky Objective if we are the sole holder
          if (!isEchojump && unitMustHoldObj(u, C)) return false;

          var hasRemainingRanged = (R.WPof ? R.WPof(u, C) : []).some(function (w) {
            return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) &&
              u.shot.indexOf(w.n) < 0 && R.tgts && R.tgts(u, w, C).length > 0;
          });
          return !hasRemainingRanged;
        });

        if (intCand) {
          if (A.gkInterceptMove(intCand)) {
            var moveTitle = isEchojump ? ('Echojump: ' + intCand.label) : ('Personal Teleporters: ' + intCand.label);
            var moveDesc = isEchojump
              ? (intCand.label + ' surges forward with Echojump after shooting and remains eligible to Charge!')
              : (intCand.label + ' fades up to 6 Units after shooting with Personal Teleporters.');
            if (A.aiR) return A.aiR(moveTitle, moveDesc);
            return true;
          } else if (A.patchU) {
            A.patchU(intCand.id, function (q) { return Object.assign({}, q, { gkIntMoved: true }); });
          }
        }
      }

      // 2. Tactical Cleanse Card ('d'): let a Strike Squad holding an Objective score +3 VP if it has weak/no shots
      var hand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
      var mine = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });
      if (hand.indexOf('d') >= 0 && !mine.some(function (u) { return u.cl; })) {
        var cc = ctrlOf(C);
        var objs = (C.terrain && C.terrain.obj) || [];
        var cleaner = mine
          .filter(function (u) {
            if (u.cl || u.bs || (u.shot || []).length > 0 || (R.cant && R.cant(u, null, C))) return false;
            if (u.name !== 'Strike Squad') return false;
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

    /* ---- Shooting Phase: Venerable Dreadnought Sequencing, Purgation Pinning & Purifying Flame ---- */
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

      // 1. SEQUENCING GENIUS: Fire Venerable Dreadnought ("Guidance of the Ancients" -> +1 Hit army-wide!) FIRST!
      if (uName === 'Venerable Dreadnought' && t.gkGuided !== C.tNo) {
        var unshotAllies = (C.units || []).filter(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' && !(ally.shot && ally.shot.length);
        }).length;
        if (unshotAllies > 0) {
          mult *= (t.cost >= 120 ? 2.1 : 1.55);
        }
      }

      // 2. Focus Guidance of the Ancients marked targets (+1 to Hit)!
      if (t.gkGuided === C.tNo) mult *= 1.32;

      // 3. Purgation Squad ("Righteous Persecution"): pin un-shaken enemy Infantry/Mounted/Elites (-2" Move & -2 Charge)!
      if (uName === 'Purgation Squad' && !/Monster|Vehicle/i.test(tKw) && !(R.isShaken && R.isShaken(t, C))) {
        mult *= 1.5;
      }

      // 4. Purifying Flame (Anti-Infantry 2+, Ignores Cover): melt tough Infantry (Terminators, Wardens, Plague Marines)!
      if (w.n === 'Purifying Flame') {
        if (/Infantry/i.test(tKw)) mult *= 1.75;
        else if (/Vehicle|Monster/i.test(tKw)) mult *= 0.3;
      }

      // 5. Sublimator (Melta 4), Heavy Psycannons, Lascannons & Searing Purity target Vehicles/Monsters!
      if ((w.n === 'Sublimator' || w.n === 'Heavy Psycannon' || w.n === 'Searing Purity' || w.S >= 10) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.6;
      } else if (w.S >= 10 && w.A <= 2 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.35;
      }

      // 6. Castellan Crowe ("Foresight"): full Hit re-rolls against Character units!
      if (hasU(u, 'Castellan Crowe') && /Character/i.test(tKw)) {
        mult *= 1.4;
      }

      // 7. Clear chaff screens blocking Paladins / Terminators / Dreadknights
      var nearMelee = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          GK_HAMMER_RE.test(ally.name || '') && unitMinDistToUnit(ally, t) <= 12;
      });
      if (nearMelee && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) {
        mult *= (shCfg.clearScreensMultiplier || 1.4);
      }

      return baseScore * mult;
    },

    /* ---- Charge Phase: Chaplain Free Re-Roll Reach & Strict Ranged/Transport Refusal ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_GK_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      // Brotherhood Chaplain grants free Charge re-rolls -> extend reliable charge window!
      if (hasU(u, 'Brotherhood Chaplain')) lim = Math.min(11, lim + 1.5);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Grand Master Voldus',
        'Paladin Squad',
        'Grand Master in Nemesis Dreadknight',
        'Brotherhood Terminator Squad',
        'Nemesis Dreadknight',
        'Castellan Crowe',
        'Purifier Squad',
        'Interceptor Squad',
        'Strike Squad'
      ];
    },

    /* ---- Fight Phase: Voldus Hammer Aflame & Counter-Offensive (1 CP w/ Grand Master!) ---- */
    beforeFight: function (C, A) {
      var R = rules();

      // 1. Grand Master Voldus: Hammer Aflame (deal 1 / D3 / D3+3 MW to an engaged enemy before fighting!)
      if (typeof A.gkHammerAct === 'function') {
        var voldusUnit = (C.units || []).find(function (x) {
          return x.p === C.p && x.status === 'placed' && !x.fought &&
            hasU(x, 'Grand Master Voldus') && x.gkHammerTurn !== C.tNo &&
            R.engU && R.engU(x, C).length > 0;
        });
        if (voldusUnit) {
          var engTargets = R.engU(voldusUnit, C).slice().sort(function (a, b) { return b.cost - a.cost; });
          if (engTargets.length) {
            var mw = A.gkHammerAct(voldusUnit, engTargets[0]);
            if (!mw && A.aiR) {
              return A.aiR('Hammer Aflame: ' + voldusUnit.label, voldusUnit.label + ' invokes Hammer Aflame against ' + engTargets[0].label + ' (rolled 1: no Mortal Wounds).');
            }
            return true;
          }
        }
      }

      // 2. Counter-Offensive (2 CP, or 1 CP with Grand Master / GMNDK Warrior Strategist!)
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
          (GK_HAMMER_RE.test(x.name || '') || x.cost >= 150);
      });
      if (!waiting.length) return false;

      var pick = waiting.sort(function (a, b) { return b.cost - a.cost; })[0];
      var coCost = R.stratCost11e ? R.stratCost11e(C.p, pick.id, 2, C) : 2;
      if (A.spendCp) A.spendCp(C.p, coCost);
      if (A.useS) A.useS(C.p, 'co', pick.id);
      if (A.patchU) A.patchU(pick.id, function (z) { return Object.assign({}, z, { cof: true }); });
      var msg = 'Spends ' + coCost + ' CP on Counter-Offensive: ' + pick.label + ' interrupts and fights next!';
      if (A.say) A.say(pl(C.p) + ': ' + msg);
      if (A.aiR) return A.aiR('Counter-Offensive: ' + pick.label, msg);
      return true;
    },

    /* ---- Fight Phase: Grand Master Might of Titan, Built-in [PRECISION] & 0/1 CP Epic Challenge ---- */
    onBeforeUnitFight: function (u, t, best, C, A) {
      var R = rules();

      // 1. Grand Master: Might of Titan (+3 Attacks & +3 Strength once per battle against worthy foes!)
      if (hasU(u, 'Grand Master') && !u.gkMightUsed && typeof A.gkMightAct === 'function') {
        if (t && (t.cost >= 115 || /Vehicle|Monster|Titanic|Elite|Terminator|Character/i.test(t.kw || ''))) {
          A.gkMightAct(u);
        }
      }

      if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return;
      if (!best || !Array.isArray(best.cs)) return;

      // 2. Free built-in [PRECISION] (Castellan Crowe Black Blade, Brotherhood Champion, GMNDK Nemesis Mace)
      var hasPrec = false;
      best.cs.forEach(function (c) {
        if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
          c.ld = true;
          hasPrec = true;
        }
      });
      if (hasPrec) return;

      // 3. Epic Challenge (0 CP on Grand Master via Warrior Strategist, or 1 CP on Voldus / Brother-Captain!)
      var isGkChar = /^(Grand Master|Grand Master Voldus|Brother-Captain|Brotherhood Chaplain)$/.test(u.ldr || u.name || '');
      if (!isGkChar || u.ec || u.bs) return;
      var ecCost = R.stratCost11e ? R.stratCost11e(C.p, u.id, 1, C) : 1;
      var curCp = (C.cp && C.cp[C.p]) || 0;
      if ((ecCost === 0 || curCp >= ecCost + 1) && (!R.canS || R.canS(C.p, 'ec', u.id, C))) {
        if (ecCost > 0 && A.spendCp) A.spendCp(C.p, ecCost);
        if (A.useS) A.useS(C.p, 'ec', u.id);
        if (A.patchU) A.patchU(u.id, function (z) { return Object.assign({}, z, { ec: true }); });
        if (A.say) A.say(pl(C.p) + ' spends ' + ecCost + ' CP: Epic Challenge on ' + u.label + ' to snipe ' + t.ldr + '!');
        best.cs.forEach(function (c) {
          if (c && c.w && (u.ldr ? c.w.own === 'ld' : true)) {
            c.w = Object.assign({}, c.w, { kw: ((c.w.kw || '') + ' PREC').trim() });
            c.ld = true;
          }
        });
      }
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

  WH.registerFactionAI('greyknights', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
