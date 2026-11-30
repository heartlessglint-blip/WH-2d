// js/ai/tau.js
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
   * 1. COMPLETE 11TH EDITION T'AU EMPIRE ROLE CLASSIFICATION
   * Aligned with js/factions/tau.js (all 38 datasheets & 7 detachments).
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Strike Team',
      'Pathfinder Team',
      'Stealth Battlesuits',
      'Kroot Carnivores',
      'Kroot Hounds',
      'Kroot Farstalkers',
      'Piranhas'
    ],
    artillery: [],
    gunline: [
      'Commander Shadowsun',
      'Darkstrider',
      'Commander in Coldstar Battlesuit',
      'Commander in Enforcer Battlesuit',
      'Commander in Crisis Battlesuit',
      'Cadre Fireblade',
      'Ethereal',
      'Firesight Team',
      'Kroot Lone-Spear',
      'Breacher Team',
      'Vespid Stingwings',
      'Krootox Riders',
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits',
      'Broadside Battlesuits',
      'Ghostkeel Battlesuit',
      'Riptide Battlesuit',
      'Hammerhead Gunship',
      'Sky Ray Gunship',
      'Stormsurge',
      "Ta'unar Supremacy Armour"
    ]
  };

  /* ---- Competitive Unit Buckets ---- */

  // Prime Guided Damage Dealers (fire BEFORE Observers so Stealth/Pathfinders stay un-shot to spot!)
  var PRIME_GUIDED_RE = /^(Crisis Sunforge Battlesuits|Crisis Fireknife Battlesuits|Crisis Starscythe Battlesuits|Riptide Battlesuit|Broadside Battlesuits|Hammerhead Gunship|Sky Ray Gunship|Breacher Team|Stormsurge|Ta'unar Supremacy Armour|Ghostkeel Battlesuit|Firesight Team|The Twin Lance)$/;

  // Dedicated For the Greater Good Spotters (hold fire until Guided hammers shoot!)
  var DEDICATED_OBSERVER_RE = /^(Stealth Battlesuits|Pathfinder Team|Strike Team|Devilfish|Piranhas)$/;

  // Close-Range Battlesuits that thrive at 7.5"-12" (Retaliation Cadre & Farsight)
  var CLOSE_SUIT_RE = /^(Crisis Sunforge Battlesuits|Crisis Starscythe Battlesuits|Commander Farsight|The Twin Lance)$/;

  // Heavy Backline Fire Platforms (benefit from Shadowsun 6" re-roll Hit 1s aura & Repair Drones)
  var HEAVY_GUNSHIP_RE = /^(Broadside Battlesuits|Hammerhead Gunship|Sky Ray Gunship|Riptide Battlesuit|Stormsurge|Ta'unar Supremacy Armour)$/;

  // Genuine Melee / Linebreaker Units (ONLY these units ever declare Charges!)
  var MELEE_TAU_RE = /^(Krootox Rampagers|Kroot Flesh Shaper|Kroot War Shaper|Kroot Trail Shaper|Commander Farsight|The Twin Lance)$/;

  // Auxiliary Units (Kroot & Vespid — exempt from FTGG, trigger Auxiliary Cadre 9" -1 AP & +2 S)
  var AUX_RE = /^(Kroot Carnivores|Kroot Farstalkers|Kroot Hounds|Krootox Rampagers|Krootox Riders|Kroot Lone-Spear|Kroot Flesh Shaper|Kroot Trail Shaper|Kroot War Shaper|Vespid Stingwings)$/;

  // Fall Back & Shoot Specialists
  var FALLBACK_SHOOT_RE = /^(Commander Shadowsun|Crisis Starscythe Battlesuits|The Twin Lance)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 7 DETACHMENTS COVERED)
   * Keeps tau.js profile IDs (zero dropdown duplicates) + adds 'kroot-hunting-pack'.
   * Note: aggressiveDeepStrikeRound: 99 delegates Round 2+ Deep Strike to our
   * smart onEndOfMovement handler (drops Crisis Sunforge within Melta/Retaliation range!).
   * ============================================================================ */

  var montkaBlitzProfile = {
    label: "Mont'ka Blitz (Devilfish Breachers, Lethal Hits & Fast Strike)",
    preferredDetachments: ["Mont'ka", 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    roleWeights: {
      gunline: 1.54,
      transport: 1.38,
      screen: 1.28,
      hybrid: 1.25,
      melee: 0.95,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 1.22,
    stageInCover: 1.18,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: [
        'Devilfish',
        'Breacher Team',
        'Cadre Fireblade',
        'Piranhas',
        'Stealth Battlesuits',
        'Pathfinder Team',
        'Ghostkeel Battlesuit',
        'Riptide Battlesuit',
        'Kroot Carnivores',
        'Commander Shadowsun',
        'The Twin Lance'
      ],
      backlineUnits: [
        'Hammerhead Gunship',
        'Sky Ray Gunship',
        'Broadside Battlesuits',
        'Strike Team',
        'Firesight Team',
        'Ethereal',
        'Stormsurge'
      ],
      screenUnits: ['Kroot Carnivores', 'Stealth Battlesuits', 'Pathfinder Team', 'Piranhas', 'Strike Team'],
      reservesUnits: [
        'Crisis Sunforge Battlesuits',
        'Crisis Starscythe Battlesuits',
        'Crisis Fireknife Battlesuits',
        'Vespid Stingwings'
      ],
      preferRuinsFor: [
        'Stealth Battlesuits',
        'Pathfinder Team',
        'Strike Team',
        'Breacher Team',
        'Firesight Team',
        'Darkstrider',
        'Broadside Battlesuits'
      ],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team', 'Darkstrider', 'Strike Team']
      }
    },
    command: {
      useRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 16,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 12,
      shadowsunAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance']
    }
  };

  var kauyonGunlineProfile = {
    label: 'Kauyon Patient Hunter (Castle, Stealth Spotters & Sustained Hits 2)',
    preferredDetachments: ['Kauyon', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    roleWeights: {
      gunline: 1.65,
      screen: 1.32,
      transport: 1.12,
      hybrid: 1.15,
      melee: 0.88,
      artillery: 0.9,
      aircraft: 0.95
    },
    advanceBias: 0.72,
    stageInCover: 1.42,
    objectiveBias: 1.22,
    deploy: {
      forwardUnits: [
        'Ghostkeel Battlesuit',
        'Stealth Battlesuits',
        'Pathfinder Team',
        'Kroot Carnivores',
        'Piranhas',
        'Devilfish',
        'Breacher Team',
        'Riptide Battlesuit'
      ],
      backlineUnits: [
        'Broadside Battlesuits',
        'Hammerhead Gunship',
        'Sky Ray Gunship',
        'Commander Shadowsun',
        'Stormsurge',
        "Ta'unar Supremacy Armour",
        'Firesight Team',
        'Strike Team',
        'Ethereal'
      ],
      screenUnits: ['Kroot Carnivores', 'Strike Team', 'Stealth Battlesuits', 'Pathfinder Team'],
      reservesUnits: [
        'Crisis Fireknife Battlesuits',
        'Crisis Sunforge Battlesuits',
        'Vespid Stingwings'
      ],
      preferRuinsFor: [
        'Broadside Battlesuits',
        'Stealth Battlesuits',
        'Pathfinder Team',
        'Strike Team',
        'Firesight Team',
        'Commander Shadowsun'
      ],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Strike Team', 'Pathfinder Team']
      }
    },
    command: {
      useRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 14,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 14,
      shadowsunAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.3,
      targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 7,
      priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance']
    }
  };

  var retaliationCadreProfile = {
    label: 'Retaliation Cadre (Close-Range Crisis Drops, Farsight & Battlesuits)',
    preferredDetachments: ['Retaliation Cadre', 'Experimental Prototype Cadre'],
    roleWeights: {
      gunline: 1.56,
      hybrid: 1.46,
      screen: 1.18,
      transport: 0.95,
      melee: 1.0,
      artillery: 0.85,
      aircraft: 0.9
    },
    advanceBias: 1.08,
    stageInCover: 1.24,
    objectiveBias: 1.26,
    deploy: {
      forwardUnits: [
        'Ghostkeel Battlesuit',
        'Riptide Battlesuit',
        'Stealth Battlesuits',
        'Commander Shadowsun',
        'The Twin Lance',
        'Crisis Starscythe Battlesuits',
        'Commander in Coldstar Battlesuit',
        'Kroot Carnivores'
      ],
      backlineUnits: ['Broadside Battlesuits', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Pathfinder Team'],
      screenUnits: ['Stealth Battlesuits', 'Kroot Carnivores', 'Pathfinder Team', 'Kroot Hounds'],
      reservesUnits: [
        'Crisis Sunforge Battlesuits',
        'Crisis Fireknife Battlesuits',
        'Crisis Starscythe Battlesuits',
        'Commander Farsight',
        'Commander in Coldstar Battlesuit',
        'Commander in Enforcer Battlesuit',
        'Vespid Stingwings'
      ],
      preferRuinsFor: [
        'Stealth Battlesuits',
        'Pathfinder Team',
        'Broadside Battlesuits',
        'Crisis Starscythe Battlesuits',
        'Crisis Fireknife Battlesuits'
      ],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team']
      }
    },
    command: {
      useRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 15,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      shadowsunAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Commander Farsight', 'The Twin Lance', 'Krootox Rampagers']
    }
  };

  var krootHuntingPackProfile = {
    label: 'Kroot Hunting Pack & Auxiliary Cadre (Rampagers, Carnivores & Pincer Fire)',
    preferredDetachments: ['Kroot Hunting Pack', 'Auxiliary Cadre'],
    roleWeights: {
      melee: 1.48,
      screen: 1.48,
      hybrid: 1.36,
      gunline: 1.25,
      transport: 0.95,
      artillery: 0.85,
      aircraft: 0.85
    },
    advanceBias: 1.25,
    stageInCover: 1.15,
    objectiveBias: 1.48,
    deploy: {
      forwardUnits: [
        'Krootox Rampagers',
        'Kroot Carnivores',
        'Kroot Flesh Shaper',
        'Kroot War Shaper',
        'Kroot Trail Shaper',
        'Kroot Farstalkers',
        'Kroot Lone-Spear',
        'Kroot Hounds',
        'Krootox Riders',
        'Ghostkeel Battlesuit',
        'Stealth Battlesuits'
      ],
      backlineUnits: ['Broadside Battlesuits', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Riptide Battlesuit'],
      screenUnits: ['Kroot Carnivores', 'Kroot Hounds', 'Kroot Farstalkers', 'Stealth Battlesuits'],
      reservesUnits: ['Vespid Stingwings', 'Crisis Sunforge Battlesuits'],
      preferRuinsFor: ['Kroot Carnivores', 'Kroot Farstalkers', 'Kroot Lone-Spear', 'Stealth Battlesuits', 'Broadside Battlesuits'],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team']
      }
    },
    command: {
      useRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 15,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 12,
      shadowsunAuraRange: 6,
      aggressiveDeepStrikeRound: 99
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.35,
      targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character']
    },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Krootox Rampagers',
        'Kroot Flesh Shaper',
        'Kroot War Shaper',
        'Kroot Trail Shaper',
        'Kroot Carnivores',
        'Kroot Hounds',
        'Commander Farsight',
        'The Twin Lance'
      ]
    }
  };

  var PROFILES = {
    'default': montkaBlitzProfile,
    'montka-blitz': montkaBlitzProfile,
    'kauyon-gunline': kauyonGunlineProfile,
    'retaliation-cadre': retaliationCadreProfile,
    'kroot-hunting-pack': krootHuntingPackProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & FOR THE GREATER GOOD HELPERS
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

  function isTauAux(u) {
    return !!(u && (/Kroot/i.test(u.kw || '') || u.name === 'Vespid Stingwings'));
  }

  function canShootAfterAdvNow(u, C) {
    if (!u) return false;
    if (u.ldr === 'Commander in Coldstar Battlesuit') return true;
    var armSide = C.arm && C.arm[u.p];
    var round = (C.bt && C.bt.round) || 1;
    if (hasDet(armSide, "Mont'ka") && round <= 3) return true;
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    return ws.some(function (w) { return w.t === 'r' && /\bAssault\b/i.test(w.kw || ''); });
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

  function findShadowsun(C, p, cur) {
    var ss = (C.units || []).find(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).length && z.name === 'Commander Shadowsun';
    });
    if (!ss) return null;
    return cur ? Object.assign({}, ss, { models: liveModelsOf(ss, cur) }) : ss;
  }

  function isTargetOnObjective(t, C) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    return (t.models || []).some(function (m) {
      return m.placed !== false && objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
    });
  }

  function isAtStartingStrength(t) {
    if (!t || !(t.models && t.models.length)) return false;
    if (t.n > 1) return t.models.length >= t.n;
    var m0 = t.models[0];
    var mx = m0.mx != null ? m0.mx : 1;
    return (m0.w == null ? mx : m0.w) >= mx;
  }

  function hasPendingPrimeShooters(C, excludeId) {
    return (C.units || []).some(function (ally) {
      return ally.p === C.p && ally.id !== excludeId && ally.status === 'placed' &&
        (ally.models || []).length && PRIME_GUIDED_RE.test(ally.name || '') &&
        !(ally.shot && ally.shot.length);
    });
  }

  // Finds the optimal un-shot For the Greater Good Observer with LOS to `target`!
  function findBestObserver(shooter, target, C) {
    var G = geo();
    var R = rules();
    if (!shooter || !target || isTauAux(shooter) || shooter.gd) return null;

    var isPrime = PRIME_GUIDED_RE.test(shooter.name || '') || shooter.cost >= 110;
    var candidates = (C.units || []).filter(function (obs) {
      if (obs.p !== shooter.p || obs.id === shooter.id || obs.status !== 'placed' || !(obs.models || []).length) return false;
      if (obs.bs || isTauAux(obs) || (obs.shot && obs.shot.length) || obs.gd) return false;
      var cap = obs.name === 'Pathfinder Team' ? 2 : 1;
      if ((obs.obsCount || 0) >= cap) return false;
      if (R.eng && R.eng(obs, C) && !/Vehicle|Monster/i.test(obs.kw || '')) return false;
      // Observer must have Line of Sight to the Spotted target!
      return !!(G.los && G.los(obs, target, C.tNo, C.terrain));
    });

    if (!candidates.length) return null;

    var rankObserver = function (o) {
      var s = 0;
      if (o.name === 'Stealth Battlesuits') {
        // Save Stealth Battlesuits (+1 Hit, Ignores Cover, re-roll Hit 1s & Wound 1s) for Prime Shooters!
        s += isPrime ? 420 : 120;
      } else if (o.name === 'Pathfinder Team') {
        // Pathfinders spot TWICE with Markerlight Ignores Cover!
        s += 340 - (o.obsCount || 0) * 30;
      } else if (/Markerlight/i.test(o.kw || '')) {
        s += 260;
      } else if (/^(Devilfish|Piranhas)$/.test(o.name || '')) {
        s += 180;
      } else {
        s += 80;
      }
      // Prefer cheaper units to act as Observers before sacrificing our main guns!
      if (PRIME_GUIDED_RE.test(o.name || '')) s -= 240;
      s -= (o.cost || 0) * 0.25;
      return s;
    };

    candidates.sort(function (a, b) { return rankObserver(b) - rankObserver(a); });
    var chosen = candidates[0];
    // Never force a 190+ pt Riptide/Hammerhead to give up its own Guided bonus just to spot for a 70 pt unit
    if (!isPrime && PRIME_GUIDED_RE.test(chosen.name || '')) return null;
    return chosen;
  }

  function pickPreferredTauPrey(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var uName = u.name || '';
    var wantsArmor = /^(Crisis Sunforge Battlesuits|Hammerhead Gunship|Broadside Battlesuits|Piranhas)$/.test(uName);
    var wantsFly = uName === 'Sky Ray Gunship';
    var wantsInfantry = /^(Crisis Starscythe Battlesuits|Breacher Team|Strike Team|Krootox Rampagers|Kroot Carnivores)$/.test(uName);
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsFly && /Fly/i.test(kw)) mult *= 0.7;
      else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.74;
      else if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;

      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (onObj) mult *= (uName === 'Breacher Team' ? 0.68 : 0.84);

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
    /* ---- Deployment: Home Anchor (Kroot Sticky -> Strike Team -> Ethereal -> Broadsides) ---- */
    pickAnchor: function (L) {
      var kroot = L.find(function (x) { return x.name === 'Kroot Carnivores' && !x.ldr; });
      if (kroot) return kroot;

      var strike = L.find(function (x) { return x.name === 'Strike Team' && !x.ldr; });
      if (strike) return strike;

      var hounds = L.find(function (x) { return x.name === 'Kroot Hounds'; });
      if (hounds) return hounds;

      var ethereal = L.find(function (x) { return x.name === 'Ethereal'; });
      if (ethereal) return ethereal;

      var broad = L.find(function (x) { return x.name === 'Broadside Battlesuits'; });
      if (broad) return broad;

      var unled = L.filter(function (x) { return !x.ldr; });
      if (unled.length) {
        return unled.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
      }
      return null;
    },

    /* ---- Deployment: Devilfish Loading (Breacher Team + Cadre Fireblade First!) ---- */
    canEmbark: function (u, t) {
      if (!u || !t || t.name !== 'Devilfish') return false;
      if (/Battlesuit|Kroot|Mounted/i.test(u.kw || '') || u.name === 'Vespid Stingwings') return false;
      return /^(Breacher Team|Cadre Fireblade|Pathfinder Team|Darkstrider|Strike Team|Ethereal)$/.test(u.name || '');
    },

    /* ---- Deployment: Backline Fire Lanes, Shadowsun Hub & Forward Ruin Spotters ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      var dw = C.cfg && C.cfg.map === 'dow';
      var uName = u.name || '';

      // 1. Heavy Gunships & Broadsides: backline firing lanes (Broadsides in Ruins if available!)
      if (HEAVY_GUNSHIP_RE.test(uName)) {
        var gCnt = (C.units || []).filter(function (z) {
          return z.p === u.p && z.status === 'placed' && HEAVY_GUNSHIP_RE.test(z.name || '');
        }).length;
        var lat = (gCnt % 2 ? 1 : -1) * (7 + gCnt * 4.5);
        var backPt = dw
          ? { x: (rect.x0 + rect.x1) / 2 + lat, y: rect.y0 + 3 }
          : { x: rect.x0 + 3, y: (rect.y0 + rect.y1) / 2 + lat };
        return clampZ(backPt, rect.x0, rect.y0, rect.x1, rect.y1);
      }

      // 2. Commander Shadowsun: deploy right beside our highest-cost placed Gunship/Battlesuit for 6" re-roll Hit 1s!
      if (uName === 'Commander Shadowsun') {
        var gunHub = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && HEAVY_GUNSHIP_RE.test(z.name || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (gunHub && gunHub.models && gunHub.models.length) {
          var gc = G.cen(gunHub);
          return clampZ({ x: gc.x, y: gc.y }, rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }

      // 3. Forward Spotters, Devilfish, Ghostkeel & Kroot: forward edge / Ruins opposite midboard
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

    /* ---- Command Phase: Ethereal Coordinated Leadership (+1 CP) & Automated Repair Drones (1 CP) ---- */
    onCommand: function (C, A, info) {
      var R = rules();
      var profile = info.profile || {};
      var cmdCfg = profile.command || {};
      var armSide = C.arm && C.arm[C.p];
      var round = (C.bt && C.bt.round) || 1;

      // 1. Report active T'au Philosophy / Greater Good
      var phil = hasDet(armSide, "Mont'ka") && round <= 3
        ? "Mont'ka (Killing Blow active: Assault & Guided Lethal Hits)"
        : (hasDet(armSide, 'Kauyon') && round >= 3
            ? 'Kauyon (Patient Hunter active: Sustained Hits 1 / Guided Sustained Hits 2)'
            : 'For the Greater Good');
      info.lines.push(phil + ': Observers and Guided fire teams will pair in the Shooting Phase.');

      // 2. Ethereal: Coordinated Leadership (4+ on 1D6 = +1 CP!)
      info.mine
        .filter(function (x) { return (x.models || []).length && hasU(x, 'Ethereal') && x.cl2 !== C.tNo; })
        .forEach(function (x) {
          var r = R.r6 ? R.r6() : 4;
          var ok = r >= 4;
          if (A.patchU) A.patchU(x.id, function (q) { return Object.assign({}, q, { cl2: C.tNo }); });
          if (ok && A.spendCp) A.spendCp(C.p, -1);
          if (A.say) A.say(pl(C.p) + ': Coordinated Leadership (' + x.label + '): 1D6 = ' + r + (ok ? ' (4+): +1 CP!' : ' (needs 4+).'));
          info.dice.push({ l: 'Coordinated Leadership 1D6: ' + x.label, v: [r], ok: ok });
          info.lines.push('Coordinated Leadership (' + x.label + '): rolled ' + r + (ok ? ' (4+): +1 CP.' : ' (needs 4+): no CP.'));
        });

      // 3. Automated Repair Drones (1 CP, D3+1 W heal on a damaged high-value Battlesuit / Vehicle)
      if (cmdCfg.useRepairDrones !== false && typeof A.dronesAct === 'function') {
        var curCp = (C.cp && C.cp[C.p]) || 0;
        var woundedSuits = info.mine
          .filter(function (x) {
            return /Vehicle|Battlesuit/i.test(x.kw || '') && dmgOf(x) >= 3 && x.cost >= 110;
          })
          .sort(function (a, b) {
            return (dmgOf(b) * 25 + b.cost) - (dmgOf(a) * 25 + a.cost);
          });
        if (woundedSuits.length && (curCp >= 2 || (curCp >= 1 && dmgOf(woundedSuits[0]) >= 5))) {
          var targetSuit = woundedSuits[0];
          var healed = A.dronesAct(targetSuit);
          info.lines.push('Automated Repair Drones (1 CP): heals ' + healed + ' wound(s) on ' + targetSuit.label + '.');
        }
      }
    },

    /* ---- Movement Ordering: Devilfish -> Shadowsun & Auxiliaries -> Spotters -> Battlesuits & Gunships ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (u.name === 'Devilfish') return 1;
        if (u.name === 'Commander Shadowsun') return 2;
        if (isTauAux(u) || u.name === 'Piranhas') return 3;
        if (DEDICATED_OBSERVER_RE.test(u.name || '')) return 4;
        if (CLOSE_SUIT_RE.test(u.name || '') || u.name === 'Ghostkeel Battlesuit') return 5;
        if (HEAVY_GUNSHIP_RE.test(u.name || '')) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Devilfish Rapid Deployment Disembark for Breachers ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 16;
      var expBonus = hasDet(C.arm && C.arm[c.p], 'Experimental Prototype Cadre') ? 6 : 0;
      var breachReach = 10 + expBonus;

      // Post-move Rapid Deployment (Devilfish made a Normal Move -> Breachers disembark 3" & fire full Pulse Blasters!)
      if (state.moved) {
        if (c.name === 'Breacher Team' && (state.enemyDist <= breachReach + 3 || state.objWithin(breachReach + 3))) {
          return true;
        }
        if (state.objWithin(3.2)) return true;
        if (dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 11) * 0.65) && state.enemyDist <= 22) return true;
        return false;
      }

      // Pre-move disembark: prefer moving the M12 Fly Devilfish FIRST unless enemy is already right in front of us!
      if (c.name === 'Breacher Team') {
        return state.enemyDist <= Math.min(baseDist, breachReach + 4) || state.objWithin(9);
      }
      return state.objWithin(8) || state.enemyDist <= 14;
    },

    /* ---- Movement: Kiting Discipline, Retaliation Sweet-Spot, Auxiliary Pincer & Devilfish Delivery ---- */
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
      var expBonus = hasDet(armSide, 'Experimental Prototype Cadre') ? 6 : 0;
      var canAdvShoot = canShootAfterAdvNow(u, curCtx);

      // 1. Kroot Carnivores ("Fieldcraft"): once their Objective is sticky & safe, push forward to screen!
      var stickyDone = uName === 'Kroot Carnivores' && unitOnStickySafeObj(u, curCtx, liveCur);

      // 2. Devilfish carrying Breachers: Normal Move (NOT Advance!) so Rapid Deployment disembarks them within 10" Pulse Blaster range!
      if (state.hasCargo && uName === 'Devilfish') {
        var dfPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        var dfObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null) || (midsOf(curCtx)[0] || null);
        var dEn = dfPrey ? dfPrey.edgeD : 999;
        var dOb = dfObj ? G.dist(state.c0, dfObj) : 999;
        var goObj = !!(dfObj && dOb <= dEn * 1.15);
        var dest = goObj ? dfObj : (dfPrey ? dfPrey.cen : null);
        if (dest) {
          var idealStop = goObj ? 0 : Math.max(8, 11 + expBonus * 0.5);
          return {
            target: dest,
            toObj: goObj,
            adv: false, // Normal Move preserves Rapid Deployment!
            stopDist: idealStop,
            skipStage: true,
            noEngagement: true,
            label: goObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Rapid Deployment)') : (dfPrey.unit.label + ' (Breacher drop)')
          };
        }
      }

      // 3. Empty Devilfish: move-block melee threats, spot for FTGG, or contest open Objectives!
      if (uName === 'Devilfish' && !state.hasCargo && !state.hold) {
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
            noEngagement: true,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (empty Devilfish screen)'
          };
        }
      }

      // 4. Broadsides, Hammerheads, Sky Rays, Stormsurge & Ta'unar: stay back on clean firing lanes (>12" from melee)!
      if (HEAVY_GUNSHIP_RE.test(uName) && uName !== 'Riptide Battlesuit') {
        if (state.ne0 > 12 && canSeeEnemy) {
          var hasHeavyShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
            return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
          });
          if (hasHeavyShot) return { stay: true };
        }
        return null; // Let general.js kite if ne0 <= kiteGunlineBelowDist or step into LOS!
      }

      // 5. Stealth Battlesuits & Pathfinders: hold safe Ruin sightlines (spotters!) unless blocked from LOS
      if ((uName === 'Stealth Battlesuits' || uName === 'Pathfinder Team') && !state.isAnchor) {
        if (state.ne0 > 11 && canSeeEnemy) {
          return { stay: true };
        }
        return null;
      }

      // 6. Retaliation Cadre / Farsight Close-Range Battlesuits: close to 7.5"-11.5" sweet spot (staying out of melee!)
      if (CLOSE_SUIT_RE.test(uName) && !state.isAnchor) {
        var suitPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        if (suitPrey && state.ne0 > 8.5) {
          var desired = (hasDet(armSide, 'Retaliation Cadre') || hasU(u, 'Commander Farsight')) ? 8.0 : 12.0;
          if (suitPrey.edgeD > desired + 2) {
            return {
              target: suitPrey.cen,
              toObj: false,
              adv: canAdvShoot && suitPrey.edgeD > (Mv + desired),
              stopDist: desired,
              skipStage: true,
              noEngagement: true,
              label: suitPrey.unit.label + ' (close-range Battlesuit strike)'
            };
          }
          if (canSeeEnemy) return { stay: true };
        }
      }

      // 7. Auxiliary Cadre Pincer: Kroot & Vespid push within 9" of priority enemies to grant +1 AP to T'au shooting!
      if (hasDet(armSide, 'Auxiliary Cadre') && isTauAux(u) && !MELEE_TAU_RE.test(uName) && !state.isAnchor && (!state.hold || stickyDone)) {
        var auxPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        if (auxPrey && auxPrey.edgeD > 8.5) {
          return {
            target: auxPrey.cen,
            toObj: false,
            adv: auxPrey.edgeD > (Mv + 8.5),
            stopDist: 7.5,
            overrideHold: stickyDone,
            label: auxPrey.unit.label + ' (9" Auxiliary Cadre +1 AP pincer)'
          };
        }
      }

      // 8. Krootox Rampagers, Kroot Melee Packs & Sticky-Done Kroot Carnivores: push Objectives or stage Linebreakers Charge!
      if ((MELEE_TAU_RE.test(uName) || uName === 'Kroot Hounds' || stickyDone || (uName === 'Kroot Carnivores' && hasDet(armSide, 'Kroot Hunting Pack'))) &&
          !state.isAnchor && (!state.hold || stickyDone)) {
        var kPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        var kObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dE = kPrey ? kPrey.edgeD : Infinity;
        var dO = kObj ? G.dist(state.c0, kObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, kPrey ? kPrey.unit : null);
        var inChWin = chLim > 0 && chNeed <= (chLim - 0.5);
        var goO = !!(kObj && !inChWin && dO <= dE * (profile.objectiveBias || 1.25));
        var Q = goO ? kObj : (kPrey ? kPrey.cen : null);
        if (Q) {
          return {
            target: Q,
            toObj: goO,
            adv: !inChWin && (goO ? dO > Mv : dE > (Mv + Math.max(8, chLim))),
            stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
            overrideHold: stickyDone,
            label: goO ? ('Objective ' + (objs.indexOf(kObj) + 1) + (stickyDone ? ' (Fieldcraft push)' : '')) : (kPrey.unit.label + ' (Kroot assault)')
          };
        }
      }

      return null;
    },

    /* ---- Movement: Preserve Assault Mobility in Mont'ka / Coldstar & Protect Kroot Charges ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;

      if (MELEE_TAU_RE.test(u.name || '')) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) {
          return { adv: false };
        }
      }

      // Never Advance non-Assault gunlines that already have targets in range!
      if (advState.adv && !canShootAfterAdvNow(u, C) && visT(u, 0, C).length > 0) {
        return { adv: false };
      }
      return null;
    },

    /* ---- Movement Candidate Filtering: Shadowsun 6" Hero of the Empire Aura ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var G = geo();
      if (!cand || cand.length <= 1 || !state.target) return cand;
      if (isTauAux(u) || u.name === 'Commander Shadowsun') return cand;
      var liveCur = state.cur || C.all;

      var ss = findShadowsun(C, u.p, liveCur);
      if (!ss || !ss.models.length) return cand;

      var auraR = (profile && profile.movement && profile.movement.shadowsunAuraRange) || 6;
      var inAura = cand.filter(function (o) {
        return (u.models || []).some(function (m) {
          var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
          return ss.models.some(function (sm) {
            return (G.ed ? G.ed(shifted, sm) : G.dist(shifted, sm)) <= auraR;
          });
        });
      });

      if (inAura.length) {
        var bestOverall = cand.reduce(function (b, o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !b || d < b.d ? { o: o, d: d } : b;
        }, null);
        var viable = inAura.filter(function (o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !bestOverall || d <= bestOverall.d + 2.0;
        });
        if (viable.length) return viable;
      }
      return cand;
    },

    /* ---- End of Movement: Starscythe/Shadowsun/Twin Lance Fall Back & Shoot + Round 2+ Precision Crisis Drops ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });

      // 1. Starscythe / Shadowsun / Twin Lance: Fall Back out of melee so they keep shooting cleanly!
      if (A.patchU && R.moveCheck) {
        (C.units || [])
          .filter(function (u) {
            return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs &&
              FALLBACK_SHOOT_RE.test(u.name || '') && R.eng && R.eng(u, curCtx);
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
            var dists = [7.5, 6.0, 9.0, 4.5];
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
              var note = u.label + ' executes Ordered Fall Back (eligible to shoot!).';
              if (A.say) A.say(pl(C.p) + ': ' + note);
              info.lines.push(note);
            }
          });
      }

      // 2. Round 2+ Smart Deep Strike (Sunforge -> Enemy Armor; Starscythe/Fireknife -> Infantry/Elites; Vespid -> Open Objectives!)
      if (C.bt.round >= 2 && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var resUnits = (C.units || []).filter(function (x) {
          return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo;
        });
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc0 = ctrlOf(C);

        resUnits.forEach(function (u) {
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });

          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var prey = pickPreferredTauPrey(u, Object.assign({}, C, { all: cur }), { x: C.board.W / 2, y: C.board.H / 2 }, cur);

          var anchor;
          if (/Aircraft/i.test(u.kw || '')) {
            anchor = { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 };
          } else if (u.name === 'Vespid Stingwings' && openObjs.length) {
            anchor = openObjs[0];
          } else if (/^Crisis|Commander/.test(u.name || '') && prey) {
            // Land Crisis suits just outside 8" (right inside Melta / Retaliation Cadre / Farsight 9"-12" range!)
            anchor = prey.cen;
          } else {
            anchor = openObjs[0] || (prey ? prey.cen : objs[0]) || { x: C.board.W / 2, y: C.board.H / 2 };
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
            info.lines.push('Manta Strike / Deep Strike: ' + u.label + ' drops onto the battlefield (>8" from enemies).');
          }
        });
      }
    },

    /* ---- Shooting Phase: Tactical Cleanse (+3 VP) Before Weapons Fire ---- */
    beforeShoot: function (C, A) {
      var M = maps();
      var R = rules();
      var hand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
      if (hand.indexOf('d') < 0) return false;
      var mine = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });
      if (mine.some(function (u) { return u.cl; })) return false;

      var cc = ctrlOf(C);
      var objs = (C.terrain && C.terrain.obj) || [];
      var cleaner = mine
        .filter(function (u) {
          if (u.cl || u.bs || (u.shot || []).length > 0 || (R.cant && R.cant(u, null, C))) return false;
          if (!/^(Kroot Carnivores|Kroot Farstalkers|Strike Team|Ethereal)$/.test(u.name || '')) return false;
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
        var msg = cleaner.label + ' cleanses Objective ' + (oIdx + 1) + ' (+3 Secondary VP).';
        if (A.say) A.say(pl(C.p) + ': ' + msg);
        if (A.aiR) return A.aiR('Cleanse Objective ' + (oIdx + 1), msg);
        return true;
      }
      return false;
    },

    /* ---- Shooting Phase: Observer-Hold Sequencing, Role Matching & Greater Good Focus ---- */
    scoreShoot: function (c, baseScore, C) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var uName = u.name || '';
      var tKw = t.kw || '';
      var armSide = C.arm && C.arm[u.p];

      // 1. FTGG SEQUENCING GENIUS: Hold dedicated Observers (Stealth Suits, Pathfinders, Strike Team, Devilfish)
      //    until Prime Guided Shooters have fired, so Observers remain un-shot and available to Guide them!
      if (DEDICATED_OBSERVER_RE.test(uName) && !(u.shot && u.shot.length) && hasPendingPrimeShooters(C, u.id)) {
        mult *= 0.22;
      }

      // 2. If already Guided, strongly prioritize the Spotted target (+1 Hit & Ignores Cover vs -1 Hit on others!)
      if (u.gd) {
        mult *= (u.gd.tgt === t.id ? 1.55 : 0.35);
      }

      // 3. Fire Kroot Lone-Spear FIRST in Kroot lists ("Advanced Scouting" gives all Kroot Hit re-rolls!)
      if (uName === 'Kroot Lone-Spear') {
        mult *= 1.6;
      }

      // 4. Crisis Fireknife ("Fireknife"): full Hit re-rolls against targets at Starting Strength -> shoot full squads first!
      if (uName === 'Crisis Fireknife Battlesuits' && isAtStartingStrength(t)) {
        mult *= 1.5;
      }

      // 5. Crisis Sunforge, Hammerhead & Rail Broadsides focus heavy armor!
      if ((uName === 'Crisis Sunforge Battlesuits' || uName === 'Hammerhead Gunship' || w.S >= 12) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.65;
      } else if (w.S >= 12 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.3; // Never waste a S20 Railgun into 1-wound chaff!
      }

      // 6. Sky Ray Gunship ("Velocity Tracker"): re-roll Hits vs Fly!
      if (uName === 'Sky Ray Gunship' && /Fly/i.test(tKw)) {
        mult *= 1.65;
      }

      // 7. Breacher Team ("Breach and Clear"): full Wound re-rolls against enemies on Objectives!
      if (uName === 'Breacher Team' && isTargetOnObjective(t, C)) {
        mult *= 1.65;
      }

      // 8. Crisis Starscythe (+1 AP vs non-Monster/Vehicle) & Strike Team (Suppression Volley -1 Hit vs Infantry)
      if ((uName === 'Crisis Starscythe Battlesuits' || uName === 'Strike Team') && /Infantry/i.test(tKw)) {
        mult *= 1.4;
      }

      // 9. Kroot Hunting Pack: Kroot focus wounded / below Half-strength targets (+1 Hit / +1 Wound!)
      if (hasDet(armSide, 'Kroot Hunting Pack') && /Kroot/i.test(u.kw || '')) {
        if ((t.models || []).length < t.n) mult *= 1.3;
        if ((t.models || []).length * 2 < t.n) mult *= 1.25;
      }

      // 10. Firesight Team / Farstalkers [PRECISION]: snipe attached Leaders!
      if (/\bPREC\b/.test(w.kw || '') && (t.ldr || /Character/i.test(tKw))) {
        mult *= 1.55;
      }

      return baseScore * mult;
    },

    /* ---- Shooting Phase: For the Greater Good Pairing, Riptide Nova Charge & Experimental Prototype DW ---- */
    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var armSide = C.arm && C.arm[u.p];

      // 1. For the Greater Good: pair the best eligible Observer (Stealth -> Pathfinders -> Markerlight) with this shooter!
      if (!u.gd && !isTauAux(u) && !(u.shot && u.shot.length) && A.patchU) {
        var obs = findBestObserver(u, t, C);
        if (obs) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { gd: { obs: obs.id, tgt: t.id } }); });
          A.patchU(obs.id, function (q) { return Object.assign({}, q, { obsCount: (q.obsCount || 0) + 1 }); });
          if (A.say) {
            A.say(
              pl(C.p) + ': For the Greater Good \u2014 ' + obs.label + ' guides ' + u.label +
              ' onto ' + t.label + (/Markerlight/i.test(obs.kw || '') ? ' (Markerlight: Ignores Cover).' : '.')
            );
          }
        }
      }

      // 2. Riptide Battlesuit: Nova Charge (once per battle -> Devastating Wounds on ranged weapons vs priority targets!)
      if (u.name === 'Riptide Battlesuit' && !u.novaUsed && typeof A.novaAct === 'function') {
        if (t.cost >= 130 || /Vehicle|Monster|Titanic|Elite/i.test(t.kw || '')) {
          A.novaAct(u);
        }
      }

      // 3. Experimental Prototype Cadre: once per Shooting Phase, give a high-output Vehicle/Battlesuit weapon [Devastating Wounds]!
      if (hasDet(armSide, 'Experimental Prototype Cadre') && /Vehicle|Battlesuit/i.test(u.kw || '') && w && w.t === 'r' && A.patchU) {
        var epAlreadyUsed = (C.units || []).some(function (z) { return z.p === C.p && !!z.ep; });
        var alreadyDW = /\bDW\b/.test(w.kw || '') || (u.name === 'Riptide Battlesuit' && u.novaTurn === C.tNo);
        var worthyGun = w.S >= 8 && Math.abs(w.AP || 0) >= 2 && (t.cost >= 110 || /Vehicle|Monster|Titanic|Elite/i.test(t.kw || ''));
        if (!epAlreadyUsed && !alreadyDW && worthyGun) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { ep: w.n }); });
          if (A.say) {
            A.say(pl(C.p) + ': Experimental Prototype Cadre gives ' + u.label + '\u2019s ' + w.n + ' [Devastating Wounds]!');
          }
        }
      }
    },

    /* ---- Charge & Fight Phase: Strict Gunline Charge Refusal (Kroot Rampagers, Farsight & Twin Lance Only!) ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];
      var isKrootList = hasDet(armSide, 'Kroot Hunting Pack') || hasDet(armSide, 'Auxiliary Cadre');
      var allowedCharger = MELEE_TAU_RE.test(uName) ||
        (isKrootList && /^(Kroot Carnivores|Kroot Hounds|Kroot Farstalkers)$/.test(uName));
      if (!allowedCharger) return 0; // Never suicide-charge T'au gunlines or Battlesuits!

      var ch = (profile && profile.charge) || {};
      return ch.maxChargeDist != null ? ch.maxChargeDist : 9;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Krootox Rampagers',
        'Commander Farsight',
        'The Twin Lance',
        'Kroot Flesh Shaper',
        'Kroot War Shaper',
        'Kroot Carnivores',
        'Kroot Hounds'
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

  WH.registerFactionAI('tau', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
