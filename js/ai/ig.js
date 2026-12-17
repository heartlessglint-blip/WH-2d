// js/ai/ig.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  /* ============================================================================
   * 1. ASTRA MILITARUM COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/ig.js.
   * ============================================================================ */

  var MELEE_GUARD_RE = /^(Bullgryn Squad|Attilan Rough Riders|Death Riders|Lord Marshal Dreir|'Iron Hand' Straken|Nork Deddog|Ogryn Bodyguard|Ministorum Priest)$/;
  var HEAVY_ARMOR_RE = /^(Rogal Dorn Commander|Rogal Dorn Battle Tank|Tank Commander|Leman Russ Battle Tank|Leman Russ Demolisher|Leman Russ Exterminator|Leman Russ Executioner|Leman Russ Vanquisher|Leman Russ Eradicator|Leman Russ Punisher|Baneblade|Shadowsword|Stormlord|Hellhammer)$/;
  var ARTILLERY_RE = /^(Basilisk|Manticore|Wyvern|Deathstrike|Field Ordnance Battery|Artillery Team|Heavy Weapons Squad|Krieg Heavy Weapons Squad|Catachan Heavy Weapons Squad)$/;
  var ELITE_STRIKERS_RE = /^(Kasrkin|Tempestus Scions|Tempestus Aquilons|Death Korps Grenadier Squad|Krieg Combat Engineers|Ogryn Squad|Gaunt's Ghosts)$/;
  var INFANTRY_SCREEN_RE = /^(Cadian Shock Troops|Death Korps of Krieg|Catachan Jungle Fighters)$/;
  var GUARD_TRANSPORT_RE = /^(Chimera|Taurox|Taurox Prime)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 8 DETACHMENTS COVERED)
   * ============================================================================ */

  var combinedArmsProfile = {
    label: 'Combined Arms (Born Soldiers, Orders & Mechanised Support)',
    preferredDetachments: ['Combined Arms', 'Grizzled Company', 'Mechanised Assault'],
    roleWeights: { gunline: 1.5, artillery: 1.32, screen: 1.35, transport: 1.25, hybrid: 1.18, melee: 1.05, aircraft: 0.9 },
    advanceBias: 0.85,
    stageInCover: 1.28,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Scout Sentinel', 'Catachan Jungle Fighters', 'Chimera', 'Taurox', 'Bullgryn Squad', 'Hellhound', 'Kasrkin', 'Death Korps of Krieg', 'Cadian Shock Troops', 'Leman Russ Exterminator', 'Leman Russ Demolisher'],
      backlineUnits: ['Rogal Dorn Commander', 'Rogal Dorn Battle Tank', 'Tank Commander', 'Leman Russ Battle Tank', 'Leman Russ Vanquisher', 'Basilisk', 'Manticore', 'Field Ordnance Battery', 'Artillery Team', 'Lord Solar Leontus', 'Ursula Creed', 'Regimental Enginseer', 'Heavy Weapons Squad'],
      screenUnits: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Catachan Jungle Fighters', 'Scout Sentinel'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: ['Kasrkin', 'Death Korps Grenadier Squad', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Heavy Weapons Squad', 'Ursula Creed', 'Cadian Castellan', 'Ratlings'],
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
        'Rogal Dorn Commander', 'Rogal Dorn Battle Tank', 'Leman Russ Exterminator', 'Leman Russ Demolisher',
        'Leman Russ Battle Tank', 'Leman Russ Executioner', 'Leman Russ Vanquisher', 'Baneblade', 'Shadowsword', 'Basilisk', 'Manticore'
      ]
    },
    movement: { disembarkEnemyDist: 16, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, kiteArtilleryBelowDist: 12, escortVehiclesWithEnginseerWithin: 3, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: { maxChargeDist: 8, priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders', 'Lord Marshal Dreir', 'Death Riders', "'Iron Hand' Straken", 'Nork Deddog'] }
  };

  var armouredSpearheadProfile = {
    label: 'Armoured Spearhead (Hammer of the Emperor / Steel Hammer)',
    preferredDetachments: ['Hammer of the Emperor', 'Steel Hammer'],
    roleWeights: { gunline: 1.68, transport: 1.32, artillery: 1.25, screen: 1.12, hybrid: 1.05, melee: 0.9, aircraft: 0.9 },
    advanceBias: 0.8,
    stageInCover: 1.05,
    objectiveBias: 1.12,
    deploy: {
      forwardUnits: ['Rogal Dorn Commander', 'Rogal Dorn Battle Tank', 'Tank Commander', 'Leman Russ Demolisher', 'Leman Russ Exterminator', 'Leman Russ Battle Tank', 'Hellhound', 'Chimera', 'Taurox', 'Scout Sentinel', 'Armoured Sentinel', 'Regimental Enginseer'],
      backlineUnits: ['Leman Russ Vanquisher', 'Leman Russ Executioner', 'Baneblade', 'Shadowsword', 'Basilisk', 'Manticore', 'Hydra', 'Lord Solar Leontus'],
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
        'Rogal Dorn Battle Tank', 'Rogal Dorn Commander', 'Baneblade', 'Shadowsword', 'Leman Russ Demolisher',
        'Leman Russ Exterminator', 'Leman Russ Battle Tank', 'Leman Russ Executioner', 'Leman Russ Vanquisher', 'Tank Commander'
      ]
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, kiteArtilleryBelowDist: 12, escortVehiclesWithEnginseerWithin: 3, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.9, clearScreensMultiplier: 1.25, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 8, priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders'] }
  };

  var bridgeheadDropProfile = {
    label: 'Bridgehead Strike (Scions, Aquilons & Kasrkin Drop Assault)',
    preferredDetachments: ['Bridgehead Strike', 'Mechanised Assault'],
    roleWeights: { gunline: 1.56, hybrid: 1.38, transport: 1.35, screen: 1.2, artillery: 1.1, melee: 1.0, aircraft: 1.12 },
    advanceBias: 1.05,
    stageInCover: 1.35,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Kasrkin', 'Taurox Prime', 'Taurox', 'Chimera', "Gaunt's Ghosts", 'Scout Sentinel', 'Sly Marbo', 'Ratlings', 'Bullgryn Squad', 'Hellhound'],
      backlineUnits: ['Rogal Dorn Commander', 'Leman Russ Exterminator', 'Basilisk', 'Ursula Creed', 'Cadian Shock Troops'],
      screenUnits: ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Scout Sentinel', 'Ratlings'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons', 'Militarum Tempestus Command Squad', 'Valkyrie'],
      preferRuinsFor: ['Tempestus Scions', 'Tempestus Aquilons', 'Kasrkin', "Gaunt's Ghosts", 'Ratlings', 'Ursula Creed'],
      transportPairs: {
        'Taurox Prime': ['Tempestus Scions', 'Militarum Tempestus Command Squad', 'Kasrkin'],
        'Taurox': ['Kasrkin', 'Krieg Combat Engineers', 'Catachan Jungle Fighters'],
        'Chimera': ['Kasrkin', 'Catachan Jungle Fighters', 'Cadian Shock Troops'],
        'Valkyrie': ['Tempestus Scions', 'Kasrkin', 'Militarum Tempestus Command Squad']
      }
    },
    command: {
      meleeOrderEnemyDist: 7,
      tankOrderTargets: ['Tempestus Scions', 'Kasrkin', 'Tempestus Aquilons', 'Rogal Dorn Commander', 'Leman Russ Exterminator']
    },
    movement: { disembarkEnemyDist: 18, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 11, kiteArtilleryBelowDist: 12, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, clearScreensMultiplier: 1.4, targetPriority: ['Infantry', 'Elite', 'Character', 'Vehicle', 'Monster'] },
    charge: { maxChargeDist: 8, priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders', "'Iron Hand' Straken"] }
  };

  var siegeReconProfile = {
    label: 'Siege & Recon Element (Krieg Trench Wall, Artillery & Sentinels)',
    preferredDetachments: ['Siege Regiment', 'Recon Element'],
    roleWeights: { artillery: 1.62, screen: 1.5, gunline: 1.32, melee: 1.15, hybrid: 1.18, transport: 1.05, aircraft: 0.85 },
    advanceBias: 0.9,
    stageInCover: 1.42,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Death Korps of Krieg', 'Scout Sentinel', 'Armoured Sentinel', 'Death Riders', 'Lord Marshal Dreir', 'Attilan Rough Riders', 'Bullgryn Squad', 'Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Ratlings'],
      backlineUnits: ['Basilisk', 'Manticore', 'Wyvern', 'Artillery Team', 'Field Ordnance Battery', 'Krieg Heavy Weapons Squad', 'Heavy Weapons Squad', 'Ursula Creed', 'Lord Solar Leontus', 'Leman Russ Exterminator'],
      screenUnits: ['Death Korps of Krieg', 'Cadian Shock Troops', 'Scout Sentinel', 'Death Riders', 'Ratlings'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: ['Death Korps of Krieg', 'Cadian Shock Troops', 'Death Korps Grenadier Squad', 'Field Ordnance Battery', 'Artillery Team', 'Krieg Heavy Weapons Squad', 'Heavy Weapons Squad', 'Ratlings'],
      transportPairs: {
        'Chimera': ['Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Kasrkin', 'Death Korps of Krieg'],
        'Taurox': ['Krieg Combat Engineers', 'Death Korps Grenadier Squad', 'Kasrkin']
      }
    },
    command: {
      meleeOrderEnemyDist: 8,
      tankOrderTargets: ['Basilisk', 'Manticore', 'Artillery Team', 'Field Ordnance Battery', 'Leman Russ Exterminator', 'Rogal Dorn Commander']
    },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 11, kiteArtilleryBelowDist: 13, escortVehiclesWithEnginseerWithin: 3, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Battleline', 'Elite', 'Vehicle', 'Monster'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Lord Marshal Dreir', 'Attilan Rough Riders', 'Death Riders', 'Bullgryn Squad'] }
  };

  var PROFILES = {
    'default': combinedArmsProfile,
    'combined-arms': combinedArmsProfile,
    'armoured-spearhead': armouredSpearheadProfile,
    'bridgehead-drop': bridgeheadDropProfile,
    'siege-recon': siegeReconProfile
  };

  /* ============================================================================
   * 3. VOICE OF COMMAND & GUARD TACTICAL HELPERS
   * ============================================================================ */

  function hasRapidFireGuns(u, C) {
    var R = rules();
    return (R.WPof ? R.WPof(u, C) : (u.wps || [])).some(function (w) { return w.t === 'r' && /\bRF\b/.test(w.kw || ''); });
  }

  function hasIndirectGun(u, C) {
    var R = rules();
    return (R.WPof ? R.WPof(u, C) : (u.wps || [])).some(function (w) { return w.t === 'r' && /\bIND\b/.test(w.kw || ''); });
  }

  function isTargetInCoverTerrain(t, C) {
    var G = geo();
    return (t.models || []).some(function (m) {
      return m.placed !== false && ((G.inRuin && G.inRuin(m, C.terrain)) || (G.inCr && G.inCr(m, C.terrain)));
    });
  }

  function chooseOrderForTarget(tg, C, profile, existingCodes) {
    var R = rules(), G = geo();
    var cmdCfg = (profile && profile.command) || {};
    var meleeDist = cmdCfg.meleeOrderEnemyDist != null ? cmdCfg.meleeOrderEnemyDist : 7;
    var dE = AI.minEnemyDist(tg, C);
    var engaged = R.eng && R.eng(tg, C);
    var hasShot = AI.visT(tg, 0, C).length > 0 || hasIndirectGun(tg, C);
    var onObj = AI.isOnAnyObj(tg, C);
    var hasCode = function (k) { return existingCodes.indexOf(k) >= 0; };

    if ((MELEE_GUARD_RE.test(tg.name || '') && dE <= 14) || (engaged && !/Vehicle/i.test(tg.kw || ''))) {
      if (!hasCode('fb')) return 'fb';
      if (!hasCode('mm') && !engaged && dE > 10) return 'mm';
    }

    if (HEAVY_ARMOR_RE.test(tg.name || '') || ARTILLERY_RE.test(tg.name || '')) {
      if (hasShot && !hasCode('ta')) return 'ta';
      if (!hasCode('mm') && !ARTILLERY_RE.test(tg.name || '')) return 'mm';
      if (!hasCode('dh') && onObj) return 'dh';
      return !hasCode('ta') ? 'ta' : 'dh';
    }

    if (ELITE_STRIKERS_RE.test(tg.name || '') || INFANTRY_SCREEN_RE.test(tg.name || '')) {
      var rfGuns = hasRapidFireGuns(tg, C);
      if (hasShot && rfGuns && dE <= 16) {
        if (!hasCode('fr') && (hasCode('ta') || ELITE_STRIKERS_RE.test(tg.name || ''))) return 'fr';
        if (!hasCode('ta')) return 'ta';
      }
      if (hasShot && !hasCode('ta')) return 'ta';

      var cc = AI.ctrlOf(C);
      var objs = (C.terrain && C.terrain.obj) || [];
      var objIdx = AI.heldObjIdx(tg, C);
      if (objIdx >= 0 && (!cc[objIdx] || cc[objIdx].h !== tg.p) && !hasCode('dh')) return 'dh';
      if (onObj && dE <= 24 && !hasCode('tc')) return 'tc';

      var openObjs = objs.filter(function (o, i) { return !cc[i] || cc[i].h !== tg.p; });
      if (openObjs.length && !onObj && !hasCode('mm')) {
        var nearO = Math.min.apply(null, openObjs.map(function (o) { return G.dist(G.cen(tg), o); }));
        if (nearO > 5.5) return 'mm';
      }

      if (dE <= meleeDist && !hasCode('fb')) return 'fb';
      return !hasCode('ta') ? 'ta' : (!hasCode('fr') && rfGuns ? 'fr' : 'mm');
    }

    if (hasShot && !hasCode('ta')) return 'ta';
    return !hasCode('mm') ? 'mm' : 'dh';
  }

  function pickPreferredGuardPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsArmor = /^(Attilan Rough Riders|Leman Russ Vanquisher|Leman Russ Demolisher|Shadowsword|Rogal Dorn)/.test(uName);
    var wantsInfantry = /^(Bullgryn Squad|Death Riders|Hellhound|Leman Russ Punisher|Wyvern|'Iron Hand' Straken)$/.test(uName);

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.74;
      if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;
      if (t.mkd || t.withered === C.tNo) mult *= 0.85;
      if (onObj) mult *= 0.84;
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Cadians Sticky -> Krieg -> Ratlings -> Artillery) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Cadian Shock Troops' && !x.ldr; },
        function (x) { return x.name === 'Death Korps of Krieg' && !x.ldr; },
        'Ratlings',
        ARTILLERY_RE
      ]);
    },

    /* ---- Deployment: Precision Transport Loading ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '', tName = t.name || '';
      if (ARTILLERY_RE.test(uName) || /^(Ratlings|Sly Marbo|Gaunt's Ghosts|Regimental Enginseer|Tempestus Aquilons)$/.test(uName)) return false;

      if (tName === 'Taurox Prime') return /^(Tempestus Scions|Militarum Tempestus Command Squad|Kasrkin)$/.test(uName);
      if (tName === 'Taurox') return /^(Kasrkin|Catachan Jungle Fighters|Krieg Combat Engineers|Death Korps Grenadier Squad|Cadian Shock Troops|Ogryn Squad|Bullgryn Squad)$/.test(uName);
      if (tName === 'Chimera') return /^(Kasrkin|Catachan Jungle Fighters|Krieg Combat Engineers|Death Korps Grenadier Squad|Cadian Shock Troops|Death Korps of Krieg|Ogryn Squad|Cadian Command Squad|Krieg Command Squad|Catachan Command Squad)$/.test(uName);
      if (tName === 'Valkyrie') return /^(Tempestus Scions|Kasrkin|Militarum Tempestus Command Squad)$/.test(uName);
      if (tName === 'Stormlord') return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.kw || '');
      return false;
    },

    /* ---- Deployment: Layered Screen-Tank-Artillery Architecture ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var uName = u.name || '';

      if (ARTILLERY_RE.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, ARTILLERY_RE, { baseSpread: 6, stepSpread: 4, inset: 2.5 });
      }
      if (HEAVY_ARMOR_RE.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, HEAVY_ARMOR_RE, { baseSpread: 7, stepSpread: 4.5, midDepth: true });
      }
      if (uName === 'Regimental Enginseer') {
        var bigVeh = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Vehicle/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (bigVeh && bigVeh.models && bigVeh.models.length) {
          return AI.clampZ(G.cen(bigVeh), rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    /* ---- Command Phase: Voice of Command (All 6 Orders + Kasrkin Stacking) & Krieg Medi-pack ---- */
    onCommand: function (C, A, info) {
      var R = rules();
      var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
      var armSide = C.arm && C.arm[C.p];
      var profile = info.profile || {};
      var tankPrio = Array.isArray(profile.command && profile.command.tankOrderTargets) ? profile.command.tankOrderTargets : [];
      var ORD = (igHooks && igHooks.orders) || {
        ta: 'Take Aim! (Improve BS by 1)', mm: 'Move! Move! Move! (+3" M)',
        fb: 'Fix Bayonets! (Improve WS by 1)', fr: 'First Rank, Fire! (+1 A, Rapid Fire)',
        tc: 'Take Cover! (+1 Sv, max 3+)', dh: 'Duty and Honour! (+1 Ld, +1 OC)'
      };

      var orderLimit = function (o) {
        if (igHooks && typeof igHooks.orderLimitOf === 'function') return igHooks.orderLimitOf(o, armSide);
        if (!/Officer/i.test((o.kw || '') + ' ' + (o.ldk || ''))) return 0;
        var n = o.ldr || o.name;
        var base = /^(Lord Solar Leontus|Ursula Creed|Lord Marshal Dreir)$/.test(n) ? 3
          : (/^(Cadian Castellan|Commissar Yarrick|Gaunt's Ghosts|'Iron Hand' Straken|Tank Commander|Rogal Dorn Commander)$/.test(n) ? 2 : 1);
        return AI.hasDet(armSide, 'Grizzled Company') ? base + 1 : base;
      };
      var allowedOrders = function (o, isSelf) {
        return (igHooks && typeof igHooks.allowedOrdersFor === 'function')
          ? igHooks.allowedOrdersFor(o, isSelf)
          : ['ta', 'mm', 'fb', 'fr', 'tc', 'dh'];
      };
      var maxOffOn = function (tg) {
        return (igHooks && typeof igHooks.maxOfficerOrdersOn === 'function') ? igHooks.maxOfficerOrdersOn(tg) : 1;
      };

      var assigned = {};
      (C.units || []).forEach(function (u) {
        if (u.p === C.p) assigned[u.id] = (u.ords || []).slice();
      });

      var applyOrder = function (officer, target, code, source) {
        var cap = maxOffOn(target);
        var nextListFor = function (list) {
          var arr = (list || []).slice();
          if (source === 'self') {
            arr = arr.filter(function (q) { return q.s !== 'self'; });
          } else {
            var offs = arr.filter(function (q) { return q.s === 'off'; });
            var selfs = arr.filter(function (q) { return q.s !== 'off'; });
            while (offs.length >= cap) offs.shift();
            arr = selfs.concat(offs);
          }
          return arr.concat([{ k: code, s: source }]);
        };
        assigned[target.id] = nextListFor(assigned[target.id]);
        if (A.patchU) {
          A.patchU(target.id, function (q) {
            return Object.assign({}, q, { ords: nextListFor(q.ords) });
          });
        }
        if (A.say) A.say(AI.pl(C.p) + ': ' + officer.label + ' orders ' + target.label + ': ' + (ORD[code] || code) + '.');
        info.lines.push('Voice of Command: ' + officer.label + ' orders ' + target.label + ': ' + (ORD[code] || code) + '.');
      };

      // 1. Kasrkin Warrior Elite: free self-Order stacks with Officer Orders (usable even while Battle-shocked)
      info.mine
        .filter(function (x) { return x.name === 'Kasrkin' && !x.so && (x.models || []).length; })
        .forEach(function (kUnit) {
          var existing = (assigned[kUnit.id] || []).map(function (z) { return z.k; });
          applyOrder(kUnit, kUnit, chooseOrderForTarget(kUnit, C, profile, existing), 'self');
          if (A.patchU) A.patchU(kUnit.id, function (q) { return Object.assign({}, q, { so: true }); });
        });

      // 2. Officers (placed + embarked inside Chimera "Mobile Command Vehicle")
      var officers = (C.units || [])
        .filter(function (u) {
          if (u.p !== C.p || u.bs) return false;
          if (!/Officer/i.test(u.kw || '') && !/Officer/i.test(u.ldk || '')) return false;
          if (u.status === 'placed' && (u.models || []).length) return true;
          return u.status === 'embarked' && (C.units || []).some(function (z) { return z.id === u.inT && z.status === 'placed' && z.name === 'Chimera'; });
        })
        .sort(function (a, b) {
          var uniA = /^(Lord Solar Leontus|Commissar Yarrick)$/.test(a.ldr || a.name) ? 1 : 0;
          var uniB = /^(Lord Solar Leontus|Commissar Yarrick)$/.test(b.ldr || b.name) ? 1 : 0;
          return uniA - uniB || orderLimit(b) - orderLimit(a);
        });

      officers.forEach(function (off) {
        var lim = orderLimit(off), used = off.oi || 0;
        var originUnit = off.status === 'embarked' ? (C.units || []).find(function (z) { return z.id === off.inT; }) : off;
        if (!originUnit || !(originUnit.models || []).length) return;

        var distFn = function (a, b) {
          var srcA = a.id === off.id ? originUnit : a;
          return R.edU ? R.edU(srcA, b, C) : AI.unitDist(srcA, b);
        };
        var eligible = (igHooks && typeof igHooks.validOrderTargets === 'function')
          ? igHooks.validOrderTargets(Object.assign({}, off, { status: 'placed' }), C.units, distFn)
          : [];
        var allowCodes = allowedOrders(off, false);

        var scoreTgt = function (u) {
          var s = u.cost, pi = tankPrio.indexOf(u.name);
          if (pi >= 0) s += (220 - pi * 12);
          if (HEAVY_ARMOR_RE.test(u.name)) s += 140;
          if (ELITE_STRIKERS_RE.test(u.name)) s += 110;
          if (ARTILLERY_RE.test(u.name)) s += 95;
          if (AI.visT(u, 0, C).length > 0 || hasIndirectGun(u, C)) s += 60;
          if (u.id === off.id && u.cost >= 170) s += 40;
          return s;
        };

        var pickNextTarget = function () {
          return eligible
            .filter(function (tg) {
              var curOff = (assigned[tg.id] || []).filter(function (q) { return q.s === 'off'; });
              if (curOff.length >= maxOffOn(tg)) return false;
              var curCodes = (assigned[tg.id] || []).map(function (q) { return q.k; });
              return allowCodes.some(function (ck) { return curCodes.indexOf(ck) < 0; });
            })
            .sort(function (a, b) {
              var aHas = (assigned[a.id] || []).some(function (q) { return q.s === 'off'; }) ? 1 : 0;
              var bHas = (assigned[b.id] || []).some(function (q) { return q.s === 'off'; }) ? 1 : 0;
              return aHas - bHas || scoreTgt(b) - scoreTgt(a);
            })[0] || null;
        };

        while (used < lim) {
          var tg = pickNextTarget();
          if (!tg) break;
          var existingCodes = (assigned[tg.id] || []).map(function (z) { return z.k; });
          var pref = chooseOrderForTarget(tg, C, profile, existingCodes);
          var chosenCode = (allowCodes.indexOf(pref) >= 0 && existingCodes.indexOf(pref) < 0)
            ? pref
            : allowCodes.find(function (ck) { return existingCodes.indexOf(ck) < 0; });
          if (!chosenCode) break;
          applyOrder(off, tg, chosenCode, 'off');
          used += 1;
        }
        if (used > (off.oi || 0) && A.patchU) A.patchU(off.id, function (q) { return Object.assign({}, q, { oi: used }); });
      });

      // 3. Death Korps Medi-pack resurrection
      if (typeof A.mediAct === 'function') {
        info.mine
          .filter(function (x) {
            return x.name === 'Death Korps of Krieg' && x.mp !== C.tNo &&
              x.spec && x.spec['Death Korps Medi-pack'] > 0 && AI.bgAliveOf(x) < AI.bgStartOf(x);
          })
          .forEach(function (x) {
            var r = A.mediAct(x);
            info.lines.push('Death Korps Medi-pack (' + x.label + '): ' + r + ' destroyed Trooper(s) return.');
          });
      }
    },

    /* ---- Movement Ordering: Transports -> Scouts -> Screens/Melee -> Armor -> Elites -> Enginseer ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Scout Sentinel') return 2;
        if (INFANTRY_SCREEN_RE.test(u.name || '') || MELEE_GUARD_RE.test(u.name || '')) return 3;
        if (HEAVY_ARMOR_RE.test(u.name || '') || u.name === 'Hellhound' || u.name === 'Armoured Sentinel') return 4;
        if (ELITE_STRIKERS_RE.test(u.name || '')) return 5;
        if (u.name === 'Regimental Enginseer') return 7;
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Mechanised Assault, Bridgehead & Taurox Shock Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var armSide = C.arm && C.arm[c.p];
      var isMech = AI.hasDet(armSide, 'Mechanised Assault');
      var isBridgehead = AI.hasDet(armSide, 'Bridgehead Strike');
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 16;

      if (state.moved) {
        if ((state.shockDisembark || tr.name === 'Taurox' || isMech || (isBridgehead && /^(Kasrkin|Tempestus Scions)$/.test(c.name || ''))) &&
            (state.enemyDist <= 22 || state.objWithin(3.5))) {
          return true;
        }
        if (state.objWithin(3.2)) return true;
        return AI.dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 22;
      }

      if (tr.name === 'Taurox') return state.enemyDist <= 10 || state.objWithin(8);
      if (isMech || ELITE_STRIKERS_RE.test(c.name || '') || MELEE_GUARD_RE.test(c.name || '')) return state.enemyDist <= baseDist || state.objWithin(10);
      if (INFANTRY_SCREEN_RE.test(c.name || '')) return state.objWithin(9) || state.enemyDist <= 14;
      return false;
    },

    /* ---- Movement: Enginseer Escort, Sticky Push, Artillery Hold, Scout Spotting & Armoured Lanes ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 6) : 6;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      if (uName === 'Aegis Defence Line' || Mv <= 0) return { stay: true };

      // 1. Regimental Enginseer shadows highest-value/wounded Vehicle within 3" for 4++ & D3 Heal
      if (!state.isAnchor && uName === 'Regimental Enginseer') {
        var bestV = (C.units || [])
          .filter(function (v) { return v.p === u.p && v.id !== u.id && v.status === 'placed' && /Vehicle/i.test(v.kw || '') && (v.models || []).length && v.name !== 'Aegis Defence Line'; })
          .sort(function (a, b) {
            return (AI.dmgOf(b) * 35 + b.cost + (/Titanic|Heavy/i.test(b.kw || '') ? 120 : 0)) -
              (AI.dmgOf(a) * 35 + a.cost + (/Titanic|Heavy/i.test(a.kw || '') ? 120 : 0));
          })[0];
        if (bestV) {
          var vCen = G.cen({ models: AI.liveModelsOf(bestV, liveCur) });
          return { target: vCen, stopDist: 2.6, adv: G.dist(state.c0, vCen) > Mv + 2.6, skipStage: true, noEngagement: true, label: bestV.label + ' (Omnissiah\u2019s Blessing 4++ escort)' };
        }
      }

      var stickyDone = uName === 'Cadian Shock Troops' && AI.onStickySafeObj(u, curCtx, liveCur);

      // 2. Artillery holds stationary (>12") when firing to preserve Heavy +1 Hit
      if (ARTILLERY_RE.test(uName)) {
        if (AI.minEnemyDist(u, curCtx, liveCur) > 12 && R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        })) {
          return { stay: true };
        }
        return null;
      }

      // 3. Scout Sentinel pushes into 18" LOS for Daring Recon
      if (uName === 'Scout Sentinel' && !state.isAnchor && state.ne0 > 9) {
        if (AI.visT(u, 18, curCtx).length) return { stay: true };
        var reconTarget = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        if (reconTarget) {
          return { target: reconTarget.cen, toObj: false, adv: false, stopDist: 15, skipStage: true, noEngagement: true, label: reconTarget.unit.label + ' (18" Daring Recon spotting)' };
        }
      }

      // 4. Loaded Transports: Taurox Shock Advances freely; Chimeras push Objectives
      if (state.hasCargo && GUARD_TRANSPORT_RE.test(uName)) {
        var trObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var trPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        var dest = trObj || (trPrey ? trPrey.cen : null);
        if (dest) {
          return {
            target: dest, toObj: !!trObj,
            adv: (uName === 'Taurox' && G.dist(state.c0, dest) > Mv) || (!canSeeEnemy && G.dist(state.c0, dest) > Mv + 6),
            stopDist: trObj ? 0 : 12, skipStage: true, noEngagement: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (mechanised push)') : 'firing line delivery'
          };
        }
      }

      // 5. Heavy Battle Tanks, Hellhound & Hydra
      if (HEAVY_ARMOR_RE.test(uName) || uName === 'Hellhound' || uName === 'Hydra') {
        var closeTank = uName === 'Hellhound' || uName === 'Leman Russ Demolisher' || AI.hasDet(armSide, 'Steel Hammer');
        var kiteThresh = closeTank ? 7.5 : 10.5;
        if (state.ne0 > kiteThresh) {
          if (canSeeEnemy && R.WPof && R.WPof(u, curCtx).some(function (w) { return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length; }) &&
              (!closeTank || AI.minEnemyDist(u, curCtx, liveCur) <= 18)) {
            return { stay: true };
          }
          var tankPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
          if (tankPrey) {
            return {
              target: tankPrey.cen, toObj: false,
              adv: AI.hasDet(armSide, 'Hammer of the Emperor') && !canSeeEnemy && tankPrey.edgeD > (Mv + 24),
              stopDist: closeTank ? 11.5 : 22, skipStage: true, noEngagement: true,
              label: tankPrey.unit.label + (closeTank ? ' (close-range cannonade)' : ' (armoured fire lane)')
            };
          }
        }
        return null;
      }

      // 6. Melee Counter-Punchers (Bullgryns, Rough Riders, Death Riders, Dreir, Straken)
      if (MELEE_GUARD_RE.test(uName) && !state.isAnchor && !state.hold) {
        var mPrey = pickPreferredGuardPrey(u, curCtx, state.c0, liveCur);
        var mObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = mPrey ? mPrey.edgeD : Infinity;
        var dO = mObj ? G.dist(state.c0, mObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var inChWin = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, mPrey ? mPrey.unit : null) <= (chLim - 0.5);
        var goO = !!(mObj && !inChWin && dO <= dE * 1.1);
        var targetM = goO ? mObj : (mPrey ? mPrey.cen : null);
        if (targetM) {
          return {
            target: targetM, toObj: goO, adv: !inChWin && (goO ? dO > Mv : dE > (Mv + chLim + 1)),
            stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
            label: goO ? ('Objective ' + (objs.indexOf(mObj) + 1) + ' (Bullgryn/Cavalry hold)') : (mPrey.unit.label + ' (counter-charge)')
          };
        }
      }

      // 7. Battleline Screens (Cadians, Krieg, Catachans)
      if ((INFANTRY_SCREEN_RE.test(uName) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        if (openO) {
          return {
            target: openO, toObj: true,
            adv: G.dist(state.c0, openO) > Mv && (!canSeeEnemy || AI.minEnemyDist(u, curCtx, liveCur) > 18),
            stopDist: 0, overrideHold: stickyDone,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + (stickyDone ? ' (expanding Shock Troops)' : ' (infantry screen)')
          };
        }
      }
      return null;
    },

    /* ---- Movement: Preserve Melee Charges & Heavy Firing Lanes ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (MELEE_GUARD_RE.test(u.name || '') && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= HOOKS.chargeLimit(u, 9, C, profile) - 0.5) {
        return { adv: false };
      }
      if (HEAVY_ARMOR_RE.test(u.name || '') && AI.visT(u, 0, C).length > 0) return { adv: false };
      return null;
    },

    /* ---- Shared 11e Reinforcements Hook: Scions/Aquilons Drop onto Objective-Holding Enemies ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var G = geo();
      if (/Aircraft/i.test(u.kw || '')) return { x: arrCtx.board.W / 2, y: arrCtx.p === 1 ? arrCtx.board.H - 4 : 4 };
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });

      if (/^(Tempestus Scions|Tempestus Aquilons)$/.test(u.name || '')) {
        var enemyOnObj = (arrCtx.units || [])
          .filter(function (t) { return t.p !== arrCtx.p && t.status === 'placed' && AI.isOnAnyObj(t, arrCtx, curList); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (enemyOnObj) return G.cen({ models: AI.liveModelsOf(enemyOnObj, curList) });
      }
      return openObjs[0] || defaultAnchor;
    },

    reservesArriveNote: function (u) {
      return 'Aerial Drop / Reserves: ' + u.label + ' arrives (>8" from enemies).';
    },

    /* ---- End of Movement: Disembarked/Reserves Voice of Command & Regimental Enginseer ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var R = rules();
      var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
      var armSide = C.arm && C.arm[C.p];
      var liveCtx = Object.assign({}, C, { all: cur || C.all });
      var ORD = (igHooks && igHooks.orders) || {};
      var arrivedOffs = (C.units || []).filter(function (u) {
        if (u.p !== C.p || u.bs || u.status !== 'placed' || !(u.models && u.models.length)) return false;
        if (!/Officer/i.test((u.kw || '') + ' ' + (u.ldk || ''))) return false;
        var justIn = !!(u.arrivedThisTurn || u.dis || (u.mv && /Deep Strike|Ingress|Disembark/i.test(u.mv.type || '')));
        var lim = (igHooks && igHooks.orderLimitOf) ? igHooks.orderLimitOf(u, armSide) : 1;
        return justIn && (u.oi || 0) < lim;
      });
      arrivedOffs.forEach(function (off) {
        var lim = (igHooks && igHooks.orderLimitOf) ? igHooks.orderLimitOf(off, armSide) : 1;
        var used = off.oi || 0;
        var allowCodes = (igHooks && igHooks.allowedOrdersFor) ? igHooks.allowedOrdersFor(off, false) : ['ta', 'mm', 'fb', 'fr', 'tc', 'dh'];
        var maxOffOn = (igHooks && igHooks.maxOfficerOrdersOn) ? igHooks.maxOfficerOrdersOn : function () { return 1; };
        var distFn = function (a, b) { return R.edU ? R.edU(a, b, liveCtx) : AI.unitDist(a, b); };
        var elig = (igHooks && igHooks.validOrderTargets) ? igHooks.validOrderTargets(off, C.units, distFn) : [];
        for (var i = 0; i < elig.length && used < lim; i++) {
          var tg = elig[i];
          var curOff = (tg.ords || []).filter(function (q) { return q.s === 'off'; });
          if (curOff.length >= maxOffOn(tg)) continue;
          var exCodes = (tg.ords || []).map(function (q) { return q.k; });
          var pref = chooseOrderForTarget(tg, liveCtx, info.profile || {}, exCodes);
          var code = (allowCodes.indexOf(pref) >= 0 && exCodes.indexOf(pref) < 0)
            ? pref
            : allowCodes.find(function (ck) { return exCodes.indexOf(ck) < 0; });
          if (!code) continue;
          if (A.patchU) {
            A.patchU(tg.id, function (q) {
              var cur0 = (q.ords || []).slice();
              var offs0 = cur0.filter(function (z) { return z.s === 'off'; });
              var selfs0 = cur0.filter(function (z) { return z.s !== 'off'; });
              while (offs0.length >= maxOffOn(q)) offs0.shift();
              return Object.assign({}, q, { ords: selfs0.concat(offs0, [{ k: code, s: 'off' }]) });
            });
          }
          used += 1;
          if (A.say) A.say(AI.pl(C.p) + ': ' + off.label + ' (post-arrival Voice of Command) orders ' + tg.label + ': ' + (ORD[code] || code) + '.');
          info.lines.push('Voice of Command (Arrival): ' + off.label + ' orders ' + tg.label + ': ' + (ORD[code] || code) + '.');
        }
        if (used > (off.oi || 0) && A.patchU) A.patchU(off.id, function (q) { return Object.assign({}, q, { oi: used }); });
      });

      if (typeof A.engAct !== 'function') return null;
      var mine = (C.units || []).filter(function (x) { return x.p === C.p && x.status === 'placed' && (x.models || []).length; });
      var isIgVeh = function (t) { return C.arm[t.p] && C.arm[t.p].f === 'ig' && /Vehicle/i.test(t.kw || '') && t.name !== 'Aegis Defence Line'; };

      mine
        .filter(function (x) { return AI.hasU(x, 'Regimental Enginseer') && x.eb !== C.tNo; })
        .forEach(function (x) {
          var t = AI.nearOf(x, isIgVeh, C, cur).sort(function (a, b) {
            return (AI.dmgOf(b) * 35 + b.cost + (/Titanic|Heavy/i.test(b.kw || '') ? 120 : 0)) -
              (AI.dmgOf(a) * 35 + a.cost + (/Titanic|Heavy/i.test(a.kw || '') ? 120 : 0));
          })[0];
          if (t) {
            var healed = A.engAct(x, t);
            info.lines.push('Omnissiah\u2019s Blessing (' + x.label + ') on ' + t.label + ': heals ' + healed + ' W and grants 4+ Invulnerable Save.');
          }
        });
      return null;
    },

    /* ---- Shooting Phase: Scout Sentinel Daring Recon & Shared Cleanse Action ---- */
    beforeShoot: function (C, A) {
      var spotter = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length && u.name === 'Scout Sentinel' && !u.rc;
      });
      if (!spotter || !A.patchU) return false;
      var in18 = AI.visT(spotter, 18, C).filter(function (t) { return !t.mkd; });
      if (!in18.length) return false;

      var markTarget = in18.slice().sort(function (a, b) {
        var score = function (t) {
          return t.cost + (isTargetInCoverTerrain(t, C) ? 95 : 0) + (/Vehicle|Monster|Titanic|Elite/i.test(t.kw || '') ? 65 : 0);
        };
        return score(b) - score(a);
      })[0];
      if (!markTarget) return false;

      A.patchU(markTarget.id, function (q) { return Object.assign({}, q, { mkd: true }); });
      A.patchU(spotter.id, function (q) { return Object.assign({}, q, { rc: true }); });
      var rMsg = spotter.label + ' marks ' + markTarget.label + ' with Daring Recon (strips Benefit of Cover & grants army-wide re-roll Hit 1s).';
      if (A.say) A.say(AI.pl(C.p) + ': ' + rMsg);
      return A.aiR ? A.aiR('Daring Recon: ' + spotter.label, rMsg) : true;
    },

    canCleanse: function (u) {
      return INFANTRY_SCREEN_RE.test(u.name || '') || u.name === 'Ratlings';
    },

    /* ---- Shooting Phase: Exterminator Withering Hail Sequencing, Combined Arms & Sniper Precision ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '', wKw = w.kw || '';
      var armSide = C.arm && C.arm[u.p];
      var shCfg = (profile && profile.shooting) || {};

      if (uName === 'Leman Russ Exterminator' && /^Exterminator Autocannon$/i.test(w.n || '') && t.withered !== C.tNo) {
        var hasUnshotGuns = (C.units || []).some(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' &&
            (HEAVY_ARMOR_RE.test(ally.name || '') || ELITE_STRIKERS_RE.test(ally.name || '') || ARTILLERY_RE.test(ally.name || '')) &&
            !(ally.shot && ally.shot.length);
        });
        if (hasUnshotGuns) mult *= (t.cost >= 130 ? 2.15 : 1.55);
      }

      if (t.mkd) mult *= 1.32;
      if (t.withered === C.tNo) mult *= 1.38;

      if (AI.hasDet(armSide, 'Combined Arms')) {
        if (/Regiment/i.test(u.kw || '') && /Infantry|Mounted/i.test(tKw)) mult *= 1.25;
        if (/Squadron/i.test(u.kw || '') && /Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.3;
      }
      if (uName === 'Tempestus Scions' && AI.targetOnObj(t, C)) mult *= 1.5;
      if ((uName === 'Leman Russ Vanquisher' || uName === 'Shadowsword' || w.S >= 12) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.65;
      } else if (w.S >= 14 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.3;
      }
      if (uName === 'Hydra' && /Fly/i.test(tKw)) mult *= 1.85;
      if (/^(Hellhound|Wyvern|Leman Russ Punisher)$/.test(uName) && /Infantry/i.test(tKw)) mult *= 1.45;
      if (/\bPREC\b/.test(wKw) && (t.ldr || /Character/i.test(tKw))) mult *= 1.55;

      var nearMeleeGuard = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && MELEE_GUARD_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 12;
      });
      if (nearMeleeGuard && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) mult *= (shCfg.clearScreensMultiplier || 1.35);

      return baseScore * mult;
    },

    /* ---- Charge Phase: Strict Melee-Only Charges ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      if (!MELEE_GUARD_RE.test(u.name || '') && !/^(Commissar Yarrick|Commissar Graves on Foot|Lord Solar Leontus|Ogryn Squad)$/.test(u.name || '')) {
        return 0;
      }
      var ch = (profile && profile.charge) || {};
      return ch.maxChargeDist != null ? ch.maxChargeDist : 9;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Lord Marshal Dreir', 'Attilan Rough Riders', 'Bullgryn Squad', 'Death Riders', "'Iron Hand' Straken", 'Nork Deddog', 'Ogryn Bodyguard', 'Commissar Yarrick'];
    }
  };

  WH.registerFactionAI('ig', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
