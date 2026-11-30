// js/secondaries.js
// Warhammer 40,000 (11th Edition) — Chapter Approved 2026-27 Secondary Mission Deck (All 18 Cards)
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var R = (WH.rules = WH.rules || {});

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }

  /* ============================================================================
   * 1. ALL 18 OFFICIAL 11TH EDITION SECONDARY MISSIONS (CHAPTER APPROVED 2026-27)
   * Note: 'd' is used as the ID for Cleanse so existing faction AI hooks checking
   * hand.indexOf('d') continue to work seamlessly without modification.
   * ============================================================================ */

  var SEC_CARDS_11E = [
    {
      k: 'assassination',
      n: 'Assassination',
      v: '5 VP (Fixed: 3/4 VP)',
      fixedOk: true,
      when: 'either',
      whenLabel: 'End of either turn',
      summary: 'Tactical: 5 VP if 1+ enemy Character models were destroyed this turn (or all enemy Characters are destroyed). Fixed: 3 VP per enemy Character model destroyed (4 VP if 4+ Wounds).'
    },
    {
      k: 'bring_it_down',
      n: 'Bring It Down',
      v: '5 VP (Fixed: 4 VP, max 5)',
      fixedOk: true,
      when: 'either',
      whenLabel: 'End of either turn',
      swapNoW10: true,
      summary: 'Tactical: 5 VP if 1+ enemy models with 10+ Wounds were destroyed this turn (swap when drawn if enemy has none). Fixed: 4 VP per 10+ Wound enemy model destroyed (max 5 VP/turn).'
    },
    {
      k: 'grievous_blow',
      n: 'A Grievous Blow',
      v: '5 VP (Fixed: 4 VP, max 5)',
      fixedOk: true,
      when: 'either',
      whenLabel: 'End of either turn',
      swapNoHorde13: true,
      summary: 'Tactical: 5 VP if 1+ enemy units with Starting Strength 13+ were destroyed this turn (swap when drawn if enemy has none). Fixed: 4 VP per 13+ unit destroyed (max 5 VP/turn).'
    },
    {
      k: 'engage_all_fronts',
      n: 'Engage on All Fronts',
      v: '3 / 5 VP (Fixed: 2 / 4 VP)',
      fixedOk: true,
      when: 'own',
      whenLabel: 'End of your turn',
      summary: 'Have 1+ friendly units (excluding Aircraft & Battle-shocked) wholly within table quarters and >6" from the centre: 3 quarters = 3 VP (Fixed 2 VP); 4 quarters = 5 VP (Fixed 4 VP).'
    },
    {
      k: 'no_prisoners',
      n: 'No Prisoners',
      v: '2 VP each (max 5 VP)',
      fixedOk: false,
      when: 'either',
      whenLabel: 'End of either turn',
      summary: 'Score 2 VP for each enemy unit destroyed this turn (up to 5 VP).'
    },
    {
      k: 'overwhelming_force',
      n: 'Overwhelming Force',
      v: '3 VP each (max 5 VP)',
      fixedOk: false,
      when: 'either',
      whenLabel: 'End of either turn',
      summary: 'Score 3 VP for each enemy unit destroyed this turn that started the turn within range of an Objective Marker (up to 5 VP).'
    },
    {
      k: 'secure_nml',
      n: "Secure No Man's Land",
      v: '5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn',
      summary: "Control 2 or more Objective Markers in No Man's Land at the end of your turn (5 VP)."
    },
    {
      k: 'forward_position',
      n: 'Forward Position',
      v: '5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn (Round 2+)',
      swapRound1: true,
      summary: "Control 2+ non-centre expansion / opponent's home objectives (or opponent's home objective if <2 exist) at the end of your turn: 5 VP. Reshuffled if drawn in Round 1."
    },
    {
      k: 'defend_stronghold',
      n: 'Defend Stronghold',
      v: '3 / 5 VP',
      fixedOk: false,
      when: 'opp',
      whenLabel: "End of opponent's turn (Round 2+)",
      swapRound1: true,
      summary: "Round 2+, end of opponent's turn (or end of Round 5): 3 VP if you control your Home Objective, +2 VP cumulative (5 VP) if no enemy units are in your Deployment Zone."
    },
    {
      k: 'centre_ground',
      n: 'Centre Ground',
      v: '3 / 5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn',
      summary: 'Have a friendly non-Aircraft, non-Battle-shocked unit within 3" of the battlefield centre: 3 VP if no enemies are within 3" of centre, or 5 VP if no enemies are within 6".'
    },
    {
      k: 'display_of_might',
      n: 'Display of Might',
      v: '2 / 5 VP',
      fixedOk: false,
      when: 'either',
      whenLabel: 'End of your turn (2 VP) / opp turn (5 VP)',
      summary: "More friendly than enemy non-Aircraft, non-Battle-shocked units wholly in No Man's Land: 2 VP at the end of your turn, or 5 VP at the end of your opponent's turn."
    },
    {
      k: 'behind_enemy_lines',
      n: 'Behind Enemy Lines',
      v: '3 / 5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn (Round 2+)',
      swapRound1: true,
      summary: "3 VP for each friendly non-Aircraft, non-Battle-shocked unit wholly within your opponent's Deployment Zone at the end of your turn (up to 5 VP). Reshuffled if drawn in Round 1."
    },
    {
      k: 'outflank',
      n: 'Outflank',
      v: '3 / 5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn',
      summary: 'Friendly unit within 6" of a board edge outside your territory (3 VP), or 2+ units within 6" of opposite parallel edges with 1+ outside your territory (5 VP).'
    },
    {
      k: 'tempting_target',
      n: 'A Tempting Target',
      v: '5 VP',
      fixedOk: false,
      when: 'own',
      whenLabel: 'End of your turn',
      summary: "When drawn, your opponent nominates a No Man's Land Objective Marker. Control that Tempting Target objective at the end of your turn for 5 VP."
    },
    {
      k: 'burden_of_trust',
      n: 'Burden of Trust',
      v: '2 VP each (max 5 VP)',
      fixedOk: false,
      when: 'opp',
      whenLabel: "End of opponent's turn",
      summary: "Friendly units on controlled objectives guard them. At the end of your opponent's turn, score 2 VP per guarded objective you still control with its guard unit in range (max 5 VP)."
    },
    {
      k: 'beacon',
      n: 'Beacon',
      v: '3 / 5 VP',
      fixedOk: false,
      when: 'opp',
      whenLabel: "End of opponent's turn",
      summary: "Nominate 1 friendly unit when drawn. At the end of your opponent's turn, score 3 VP if it is outside your Deployment Zone, or 5 VP if it is outside your territory."
    },
    {
      k: 'd',
      n: 'Cleanse',
      v: '2 / 5 VP (Action)',
      fixedOk: false,
      when: 'own',
      whenLabel: 'Shooting Action -> End of your turn',
      conflictWith: 'plunder',
      isAction: true,
      summary: 'Shooting Phase Action: units on non-home controlled objectives give up shooting & charging to Cleanse. End of turn (if still controlled): 1 cleansed = 2 VP, 2+ cleansed = 5 VP.'
    },
    {
      k: 'plunder',
      n: 'Plunder',
      v: '5 VP (Action)',
      fixedOk: false,
      when: 'own',
      whenLabel: 'Shooting Action -> End of your turn',
      conflictWith: 'd',
      isAction: true,
      summary: 'Shooting Phase Action (once per turn): 1 unit inside a terrain feature outside your territory gives up shooting & charging to Plunder it. Scores 5 VP at the end of your turn.'
    }
  ];

  var CARD_BY_ID = {};
  SEC_CARDS_11E.forEach(function (c) { CARD_BY_ID[c.k] = c; });

  var ALL_SEC_IDS = SEC_CARDS_11E.map(function (c) { return c.k; });
  var FIXED_SEC_IDS = SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }).map(function (c) { return c.k; });

  /* ============================================================================
   * 2. GEOMETRY, TERRITORY & OBJECTIVE CLASSIFICATION HELPERS
   * ============================================================================ */

  function shuffleIds(arr) {
    if (typeof R.shuf === 'function') return R.shuf(arr.slice());
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function getZoneRect(mapId, p, board) {
    var M = maps();
    if (M.zoneRect) return M.zoneRect(mapId || 'dow', p, board);
    var W = (board && board.W) || 44;
    var H = (board && board.H) || 44;
    var zd = H >= 60 ? 15 : 11;
    return p === 0 ? [0, H - zd, W, H] : [0, 0, W, zd];
  }

  function ptInRect(pt, zr, pad) {
    var e = pad || 0;
    return pt.x >= zr[0] + e - 1e-6 && pt.x <= zr[2] - e + 1e-6 &&
           pt.y >= zr[1] + e - 1e-6 && pt.y <= zr[3] - e + 1e-6;
  }

  function modelRadius(m) {
    var G = geo();
    if (G.rOf) return G.rOf(m);
    return (m && m.r) || 0.7;
  }

  function modelWhollyInRect(m, zr) {
    var r = modelRadius(m);
    return m.x - r >= zr[0] - 1e-6 && m.x + r <= zr[2] + 1e-6 &&
           m.y - r >= zr[1] - 1e-6 && m.y + r <= zr[3] + 1e-6;
  }

  function modelTouchesRect(m, zr) {
    var r = modelRadius(m);
    var cx = Math.max(zr[0], Math.min(zr[2], m.x));
    var cy = Math.max(zr[1], Math.min(zr[3], m.y));
    return Math.hypot(m.x - cx, m.y - cy) <= r + 1e-6;
  }

  // Player p's Territory = points strictly closer to Player p's DZ center than Opponent's DZ center (or inside own DZ)
  function isPointInOwnTerritory(pt, p, mapId, board) {
    var ownZ = getZoneRect(mapId, p, board);
    if (ptInRect(pt, ownZ, 0)) return true;
    var oppZ = getZoneRect(mapId, 1 - p, board);
    var ownC = { x: (ownZ[0] + ownZ[2]) / 2, y: (ownZ[1] + ownZ[3]) / 2 };
    var oppC = { x: (oppZ[0] + oppZ[2]) / 2, y: (oppZ[1] + oppZ[3]) / 2 };
    var dOwn = Math.hypot(pt.x - ownC.x, pt.y - ownC.y);
    var dOpp = Math.hypot(pt.x - oppC.x, pt.y - oppC.y);
    return dOwn < dOpp - 0.25;
  }

  function isUnitWhollyOutsideTerritory(u, p, mapId, board) {
    var ms = (u && u.models || []).filter(function (m) { return m.placed !== false; });
    if (!ms.length) return false;
    return ms.every(function (m) { return !isPointInOwnTerritory(m, p, mapId, board); });
  }

  function isUnitWhollyOutsideDZ(u, p, mapId, board) {
    var ms = (u && u.models || []).filter(function (m) { return m.placed !== false; });
    if (!ms.length) return false;
    var ownZ = getZoneRect(mapId, p, board);
    return ms.every(function (m) { return !modelTouchesRect(m, ownZ); });
  }

  function isUnitWhollyInNML(u, mapId, board) {
    var ms = (u && u.models || []).filter(function (m) { return m.placed !== false; });
    if (!ms.length) return false;
    var z0 = getZoneRect(mapId, 0, board);
    var z1 = getZoneRect(mapId, 1, board);
    return ms.every(function (m) { return !modelTouchesRect(m, z0) && !modelTouchesRect(m, z1); });
  }

  function isTerrainOutsideOwnTerritory(feat, p, mapId, board) {
    if (!feat) return false;
    var c = { x: (feat.x0 + feat.x1) / 2, y: (feat.y0 + feat.y1) / 2 };
    return !isPointInOwnTerritory(c, p, mapId, board);
  }

  function eligibleScoringUnit(u) {
    return !!(
      u &&
      u.status === 'placed' &&
      Array.isArray(u.models) &&
      u.models.some(function (m) { return m.placed !== false; }) &&
      !/Aircraft/i.test(u.kw || '') &&
      !u.bs
    );
  }

  function canPerformAction11e(u, ctx) {
    if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return false;
    if (/Aircraft|Fortification/i.test(u.kw || '')) return false;
    if (u.cl || u.plundered) return false;
    var conservai = u.kt === 'con';
    if (!conservai && u.bs) return false;
    if (!conservai && R.eng && R.eng(u, ctx)) return false;
    var ocVal = R.ocU ? R.ocU(u, u.models[0], ctx) : 1;
    if (ocVal <= 0 && !conservai) return false;
    if (u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back')) {
      var arm = ctx && ctx.arm && ctx.arm[u.p];
      var canEmissaries = conservai && arm && arm.f === 'custodes' && Array.isArray(arm.dets) && arm.dets.indexOf('Emissaries Imperatus') >= 0;
      if (!canEmissaries) return false;
    }
    if (!conservai && (u.selectedToShoot || ((u.shot || []).length > 0))) return false;
    return true;
  }

  function computeCtrl(ctx) {
    var M = maps();
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var objs = terrain.obj || [];
    if (M.computeObjectiveControl) {
      return M.computeObjectiveControl({
        units: (ctx && ctx.units) || [],
        objectives: objs,
        terrain: terrain,
        sticky: (ctx && ctx.stk) || [],
        ocOfModel: function (u, m) { return R.ocU ? R.ocU(u, m, ctx) : 1; }
      });
    }
    return objs.map(function () { return { oc: [0, 0], det: [[], []], h: null, sticky: false }; });
  }

  function classifyObjectives(ctx, p) {
    var board = (ctx && ctx.board) || { W: 44, H: 44 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var ownZ = getZoneRect(mapId, p, board);
    var oppZ = getZoneRect(mapId, 1 - p, board);
    var cen = { x: board.W / 2, y: board.H / 2 };

    var ownHomeIdx = -1;
    var oppHomeIdx = -1;
    var nmlIndices = [];
    var centreIndices = [];
    var expansionIndices = [];

    objs.forEach(function (o, idx) {
      var inOwn = ptInRect(o, ownZ, 0);
      var inOpp = ptInRect(o, oppZ, 0);
      if (inOwn && ownHomeIdx < 0) ownHomeIdx = idx;
      else if (inOpp && oppHomeIdx < 0) oppHomeIdx = idx;
      else if (!inOwn && !inOpp) {
        nmlIndices.push(idx);
        if (Math.hypot(o.x - cen.x, o.y - cen.y) <= 4.5) {
          centreIndices.push(idx);
        } else {
          expansionIndices.push(idx);
        }
      }
    });

    // Fallback for custom Map Builder maps where home objectives sit just outside DZ
    if (ownHomeIdx < 0 && objs.length >= 2) {
      var ownC = { x: (ownZ[0] + ownZ[2]) / 2, y: (ownZ[1] + ownZ[3]) / 2 };
      var bestOwn = -1, bestOwnD = 12;
      objs.forEach(function (o, idx) {
        var d = Math.hypot(o.x - ownC.x, o.y - ownC.y);
        if (d < bestOwnD) { bestOwnD = d; bestOwn = idx; }
      });
      if (bestOwn >= 0) ownHomeIdx = bestOwn;
    }
    if (oppHomeIdx < 0 && objs.length >= 2) {
      var oppC = { x: (oppZ[0] + oppZ[2]) / 2, y: (oppZ[1] + oppZ[3]) / 2 };
      var bestOpp = -1, bestOppD = 12;
      objs.forEach(function (o, idx) {
        if (idx === ownHomeIdx) return;
        var d = Math.hypot(o.x - oppC.x, o.y - oppC.y);
        if (d < bestOppD) { bestOppD = d; bestOpp = idx; }
      });
      if (bestOpp >= 0) oppHomeIdx = bestOpp;
    }

    return {
      ownHomeIdx: ownHomeIdx,
      oppHomeIdx: oppHomeIdx,
      nmlIndices: nmlIndices,
      centreIndices: centreIndices,
      expansionIndices: expansionIndices
    };
  }

  /* ============================================================================
   * 3. ACTION TARGET FINDERS (CLEANSE & PLUNDER)
   * ============================================================================ */

  function eligibleCleanseObjectives11e(u, ctx) {
    if (!canPerformAction11e(u, ctx)) return [];
    var M = maps();
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var objs = terrain.obj || [];
    var cc = computeCtrl(ctx);
    var cls = classifyObjectives(ctx, u.p);
    var units = (ctx && ctx.units) || [];

    var out = [];
    objs.forEach(function (o, idx) {
      if (idx === cls.ownHomeIdx) return; // Cleanse is non-home objectives only in 11e!
      if (!cc[idx] || cc[idx].h !== u.p) return;
      if (units.some(function (z) { return z.p === u.p && z.cl && z.clObj === idx; })) return;
      var inRange = (u.models || []).some(function (m) {
        return m.placed !== false && M.objIn && M.objIn(m, o, terrain);
      });
      if (inRange) out.push(idx);
    });
    return out;
  }

  function eligiblePlunderFeatures11e(u, ctx) {
    if (!canPerformAction11e(u, ctx)) return [];
    var tNoVal = R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0);
    var dk = (ctx && ctx.dk) || [];
    var pDeck = dk[u.p] || {};
    if (pDeck.plunderedTurn === tNoVal) return [];

    var board = (ctx && ctx.board) || { W: 44, H: 44 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var features = [];
    (terrain.ruin || []).forEach(function (r, idx) {
      if (isTerrainOutsideOwnTerritory(r, u.p, mapId, board)) {
        features.push({ id: 'ruin-' + (r.g || idx), label: 'Ruins #' + (idx + 1), rect: r });
      }
    });
    (terrain.crater || []).forEach(function (c, idx) {
      if (isTerrainOutsideOwnTerritory(c, u.p, mapId, board)) {
        features.push({ id: 'crater-' + idx, label: 'Crater #' + (idx + 1), rect: c });
      }
    });

    return features.filter(function (f) {
      var r = f.rect;
      return (u.models || []).some(function (m) {
        return m.placed !== false &&
          m.x >= r.x0 - 1e-6 && m.x <= r.x1 + 1e-6 &&
          m.y >= r.y0 - 1e-6 && m.y <= r.y1 + 1e-6;
      });
    });
  }

  /* ============================================================================
   * 4. DECK INITIALIZATION, DRAWING, WHEN-DRAWN SWAPS & NOMINATIONS
   * ============================================================================ */

  function enemyHasW10Model(p, ctx) {
    var units = (ctx && ctx.units) || [];
    return units.some(function (u) {
      if (u.p === p || u.status === 'destroyed' || !(u.models && u.models.length)) return false;
      return u.models.some(function (m) {
        var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1);
        return mx >= 10;
      });
    });
  }

  function enemyHasHorde13Unit(p, ctx) {
    var units = (ctx && ctx.units) || [];
    return units.some(function (u) {
      if (u.p === p || u.status === 'destroyed' || !(u.models && u.models.length)) return false;
      return (u.initN || u.n || 1) >= 13;
    });
  }

  function autoPickTemptingObj(p, ctx) {
    var G = geo();
    var cls = classifyObjectives(ctx, p);
    var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var cands = cls.nmlIndices.length ? cls.nmlIndices : objs.map(function (_, i) { return i; }).filter(function (i) { return i !== cls.ownHomeIdx; });
    if (!cands.length) return 0;

    var units = (ctx && ctx.units) || [];
    var myUnits = units.filter(function (u) { return u.p === p && u.status === 'placed' && (u.models || []).length; });
    var oppUnits = units.filter(function (u) { return u.p !== p && u.status === 'placed' && (u.models || []).length; });

    // Opponent picks the NML objective hardest for Player p (closest to opponent / furthest from Player p)
    return cands.slice().sort(function (ia, ib) {
      var oa = objs[ia], ob = objs[ib];
      var myDa = myUnits.length ? Math.min.apply(null, myUnits.map(function (u) { return G.dist(G.cen(u), oa); })) : 20;
      var myDb = myUnits.length ? Math.min.apply(null, myUnits.map(function (u) { return G.dist(G.cen(u), ob); })) : 20;
      var opDa = oppUnits.length ? Math.min.apply(null, oppUnits.map(function (u) { return G.dist(G.cen(u), oa); })) : 20;
      var opDb = oppUnits.length ? Math.min.apply(null, oppUnits.map(function (u) { return G.dist(G.cen(u), ob); })) : 20;
      return (opDa - myDa) - (opDb - myDb);
    })[0];
  }

  function autoPickBeaconUnit(p, ctx) {
    var G = geo();
    var units = (ctx && ctx.units) || [];
    var cls = classifyObjectives(ctx, p);
    var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var homeObj = cls.ownHomeIdx >= 0 ? objs[cls.ownHomeIdx] : null;
    var placed = units.filter(function (u) {
      return u.p === p && u.status === 'placed' && (u.models || []).length && !/Aircraft|Fortification/i.test(u.kw || '');
    });
    if (!placed.length) return null;

    return placed.slice().sort(function (a, b) {
      var scoreU = function (u) {
        var mv = (R.Mof && R.Mof(u, ctx)) || 6;
        var wTot = (u.models || []).reduce(function (s, m) {
          return s + (m.w != null ? m.w : (m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1)));
        }, 0);
        var distHome = homeObj && G.cen ? G.dist(G.cen(u), homeObj) : 10;
        return mv * 2.2 + wTot * 1.4 + distHome * 1.2;
      };
      return scoreU(b) - scoreU(a);
    })[0].id;
  }

  function assignBurdenGuards11e(deckObj, p, ctx) {
    if (!deckObj) return deckObj;
    var M = maps();
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var objs = terrain.obj || [];
    var cc = computeCtrl(ctx);
    var units = (ctx && ctx.units) || [];
    var guards = {};

    objs.forEach(function (o, idx) {
      if (!cc[idx] || cc[idx].h !== p) return;
      var onObjUnits = units.filter(function (u) {
        return u.p === p && u.status === 'placed' && !u.bs && (u.models || []).some(function (m) {
          return m.placed !== false && M.objIn && M.objIn(m, o, terrain);
        });
      });
      if (onObjUnits.length) {
        onObjUnits.sort(function (a, b) { return b.cost - a.cost; });
        guards[idx] = onObjUnits[0].id;
      }
    });
    return Object.assign({}, deckObj, { burdenGuards: guards });
  }

  function initSecondaryDeck(armSide) {
    var mode = (armSide && armSide.secMode === 'fixed') ? 'fixed' : 'tactical';
    var fixedIds = (armSide && Array.isArray(armSide.fixedSecs) && armSide.fixedSecs.length === 2)
      ? armSide.fixedSecs.slice(0, 2)
      : ['assassination', 'engage_all_fronts'];

    if (mode === 'fixed') {
      return {
        mode: 'fixed',
        deck: [],
        hand: fixedIds,
        disc: [],
        newOrdersUsed: true,
        discardCpRound: -1,
        scoredByRound: {},
        scoredByCard: {},
        scoredTurnKey: {},
        temptingObj: null,
        beaconUid: null,
        beaconLocked: true,
        burdenGuards: {},
        plunderedTurn: -1
      };
    }

    return {
      mode: 'tactical',
      deck: shuffleIds(ALL_SEC_IDS),
      hand: [],
      disc: [],
      newOrdersUsed: false,
      discardCpRound: -1,
      scoredByRound: {},
      scoredByCard: {},
      scoredTurnKey: {},
      temptingObj: null,
      beaconUid: null,
      beaconLocked: false,
      burdenGuards: {},
      plunderedTurn: -1
    };
  }

  // Draws `count` cards (default 2 in 11e Command Phase) while resolving all When Drawn swaps & nominations
  function drawSecondaries11e(deckObj, p, ctx, count) {
    if (!deckObj) deckObj = initSecondaryDeck(null);
    if (deckObj.mode === 'fixed') return { deckObj: deckObj, notes: [] };

    var wantCount = count != null ? count : 2;
    var maxHandCap = 6;
    var round = (ctx && ctx.bt && ctx.bt.round) || 1;
    var deck = (deckObj.deck || []).slice();
    var hand = (deckObj.hand || []).slice();
    var disc = (deckObj.disc || []).slice();
    var notes = [];
    var nextMeta = {
      temptingObj: deckObj.temptingObj,
      beaconUid: deckObj.beaconUid,
      beaconLocked: deckObj.beaconLocked,
      burdenGuards: Object.assign({}, deckObj.burdenGuards || {})
    };

    var drawn = 0;
    var safety = 0;
    while (drawn < wantCount && deck.length > 0 && hand.length < maxHandCap && safety < 36) {
      safety++;
      var cardId = deck.shift();
      var def = CARD_BY_ID[cardId];
      if (!def) continue;

      if (def.swapRound1 && round === 1 && deck.length > 0) {
        deck.push(cardId);
        deck = shuffleIds(deck);
        notes.push(def.n + ' drawn in Round 1 -> shuffled back into Secondary deck and replaced.');
        continue;
      }

      if (def.conflictWith && hand.indexOf(def.conflictWith) >= 0 && deck.length > 0) {
        deck.push(cardId);
        deck = shuffleIds(deck);
        var otherDef = CARD_BY_ID[def.conflictWith];
        notes.push(def.n + ' drawn while ' + (otherDef ? otherDef.n : def.conflictWith) + ' is active -> shuffled back and replaced.');
        continue;
      }

      if (def.swapNoW10 && ctx && (ctx.units || []).length > 0 && !enemyHasW10Model(p, ctx) && deck.length > 0) {
        disc.push(cardId);
        notes.push('Bring It Down drawn, but opponent has no 10+ Wound models -> discarded and replaced.');
        continue;
      }

      if (def.swapNoHorde13 && ctx && (ctx.units || []).length > 0 && !enemyHasHorde13Unit(p, ctx) && deck.length > 0) {
        disc.push(cardId);
        notes.push('A Grievous Blow drawn, but opponent has no 13+ Starting Strength units -> discarded and replaced.');
        continue;
      }

      hand.push(cardId);
      drawn++;

      if (cardId === 'tempting_target' && ctx) {
        var tIdx = autoPickTemptingObj(p, ctx);
        nextMeta.temptingObj = tIdx;
        notes.push('A Tempting Target drawn -> Objective ' + (tIdx + 1) + ' nominated as Tempting Target.');
      } else if (cardId === 'beacon' && ctx) {
        var bUid = autoPickBeaconUnit(p, ctx);
        nextMeta.beaconUid = bUid;
        nextMeta.beaconLocked = false;
        var bUnit = ((ctx && ctx.units) || []).find(function (z) { return z.id === bUid; });
        if (bUnit) notes.push('Beacon drawn -> ' + bUnit.label + ' nominated as Beacon unit (can be changed in Command Phase).');
      } else if (cardId === 'burden_of_trust' && ctx) {
        var tmpD = assignBurdenGuards11e(Object.assign({}, deckObj, nextMeta), p, ctx);
        nextMeta.burdenGuards = tmpD.burdenGuards;
      }
    }

    return {
      deckObj: Object.assign({}, deckObj, nextMeta, {
        deck: deck,
        hand: hand,
        disc: disc
      }),
      notes: notes
    };
  }

  // Backward-compatible wrapper for legacy R.drawUp(deckObj)
  function drawUp(deckObj, p, ctx) {
    var targetNeeded = deckObj && Array.isArray(deckObj.hand) && !ctx
      ? Math.max(0, 2 - deckObj.hand.length)
      : 2;
    return drawSecondaries11e(deckObj, p != null ? p : 0, ctx || null, targetNeeded || 2).deckObj;
  }

  // Once per battle in Command Phase: spend 1 CP to discard 1 active card and draw 1 replacement
  function commandRedraw11e(deckObj, cardId, p, ctx) {
    if (!deckObj || deckObj.mode === 'fixed' || deckObj.newOrdersUsed || !(deckObj.deck && deckObj.deck.length)) {
      return null;
    }
    if ((deckObj.hand || []).indexOf(cardId) < 0) return null;
    var trimmed = Object.assign({}, deckObj, {
      hand: deckObj.hand.filter(function (k) { return k !== cardId; }),
      disc: (deckObj.disc || []).concat([cardId]),
      newOrdersUsed: true
    });
    var drawnRes = drawSecondaries11e(trimmed, p, ctx, 1);
    return drawnRes;
  }

  /* ============================================================================
   * 5.VP CAP CALCULATOR & FULL 18-CARD SCORING EVALUATOR (R.secRows)
   * ============================================================================ */

  function capSecondaryVp(deckObj, totalSecVpSoFar, round, cardId, rawVp) {
    if (rawVp <= 0) return 0;
    var dk = deckObj || {};
    var rUsed = (dk.scoredByRound && dk.scoredByRound[round]) || 0;
    var rLeft = Math.max(0, 15 - rUsed);
    var gLeft = Math.max(0, 45 - (totalSecVpSoFar || 0));
    var cLeft = dk.mode === 'fixed'
      ? Math.max(0, 20 - ((dk.scoredByCard && dk.scoredByCard[cardId]) || 0))
      : 99;
    return Math.max(0, Math.min(rawVp, rLeft, gLeft, cLeft));
  }

  function evaluateCardForPlayer(cardId, p, ctx) {
    var def = CARD_BY_ID[cardId];
    if (!def) return null;

    var G = geo();
    var M = maps();
    var units = (ctx && ctx.units) || [];
    var ev = (ctx && ctx.ev) || [];
    var board = (ctx && ctx.board) || { W: 44, H: 44 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var objs = terrain.obj || [];
    var bt = (ctx && ctx.bt) || { round: 1, idx: 0, ph: 0 };
    var round = bt.round || 1;
    var tNoVal = R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0);
    var activeTurnPlayer = ctx && ctx.turnOwner != null ? ctx.turnOwner : (ctx && ctx.ap != null ? ctx.ap : p);
    var isOwnTurn = activeTurnPlayer === p;
    var isOppTurn = activeTurnPlayer === (1 - p);
    var isEndOfBattleR5 = round === 5 && bt.idx === 1;

    var dkAll = (ctx && ctx.dk) || [{}, {}];
    var pDeck = dkAll[p] || {};
    var isFixed = pDeck.mode === 'fixed';
    var vpArr = (ctx && ctx.vp) || [[0, 0], [0, 0]];
    var curSecVp = (vpArr[p] && vpArr[p][1]) || 0;

    var alreadyScoredThisTurn = !!(pDeck.scoredTurnKey && pDeck.scoredTurnKey[cardId + ':' + tNoVal]);

    var canScoreTiming = def.when === 'either'
      ? true
      : def.when === 'own'
        ? isOwnTurn
        : (isOppTurn || (cardId === 'defend_stronghold' && isEndOfBattleR5));

    var cc = computeCtrl(ctx);
    var cls = classifyObjectives(ctx, p);
    var rawVp = 0;
    var detail = def.summary;

    if (cardId === 'assassination') {
      var charKills = ev.filter(function (e) { return e.o !== p && /Character/i.test(e.kw || ''); });
      var enemyStartedChars = units.some(function (u) {
        return u.p !== p && (/Character/i.test(u.kw || '') || /Character/i.test(u.ldk || ''));
      });
      var enemyAliveChars = units.some(function (u) {
        if (u.p === p || u.status === 'destroyed' || !(u.models && u.models.length)) return false;
        if (u.ldr) return u.models.some(function (m) { return m.ld; });
        return /Character/i.test(u.kw || '');
      });
      if (isFixed) {
        rawVp = charKills.reduce(function (s, e) { return s + ((e.w || 0) >= 4 ? 4 : 3); }, 0);
        detail = 'Fixed: ' + charKills.length + ' enemy Character model(s) destroyed this turn (3 VP each, 4 VP if 4+ Wounds).';
      } else {
        var allDead = enemyStartedChars && !enemyAliveChars;
        if (charKills.length > 0 || allDead) rawVp = 5;
        detail = charKills.length > 0
          ? (charKills.length + ' enemy Character model(s) destroyed this turn -> 5 VP.')
          : allDead
            ? 'All enemy Character models have been destroyed -> 5 VP.'
            : 'Destroy 1+ enemy Character models this turn for 5 VP.';
      }
    } else if (cardId === 'bring_it_down') {
      var w10Kills = ev.filter(function (e) { return e.o !== p && (e.w || 0) >= 10; });
      if (isFixed) {
        rawVp = Math.min(5, w10Kills.length * 4);
        detail = 'Fixed: ' + w10Kills.length + ' enemy model(s) with 10+ Wounds destroyed this turn (4 VP each, max 5 VP/turn).';
      } else {
        if (w10Kills.length > 0) rawVp = 5;
        detail = w10Kills.length > 0
          ? (w10Kills.length + ' enemy 10+ Wound model(s) destroyed this turn -> 5 VP.')
          : 'Destroy 1+ enemy models with 10+ Wounds this turn for 5 VP.';
      }
    } else if (cardId === 'grievous_blow') {
      var h13Kills = ev.filter(function (e) { return e.o !== p && e.dead && (e.startN || 0) >= 13; });
      if (isFixed) {
        rawVp = Math.min(5, h13Kills.length * 4);
        detail = 'Fixed: ' + h13Kills.length + ' enemy unit(s) with Starting Strength 13+ destroyed this turn (4 VP each, max 5 VP/turn).';
      } else {
        if (h13Kills.length > 0) rawVp = 5;
        detail = h13Kills.length > 0
          ? (h13Kills.length + ' enemy 13+ Starting Strength unit(s) destroyed this turn -> 5 VP.')
          : 'Destroy 1+ enemy units with Starting Strength 13+ this turn for 5 VP.';
      }
    } else if (cardId === 'engage_all_fronts') {
      var midX = board.W / 2, midY = board.H / 2;
      var qRects = [
        [0, 0, midX, midY],
        [midX, 0, board.W, midY],
        [0, midY, board.W / 2, board.H],
        [midX, midY, board.W, board.H]
      ];
      var myElig = units.filter(function (u) { return u.p === p && eligibleScoringUnit(u); });
      var qCount = 0;
      qRects.forEach(function (qr) {
        var hasUnit = myElig.some(function (u) {
          return u.models.every(function (m) {
            if (m.placed === false) return true;
            var distCen = Math.hypot(m.x - midX, m.y - midY) - modelRadius(m);
            return modelWhollyInRect(m, qr) && distCen > 6 - 1e-6;
          });
        });
        if (hasUnit) qCount++;
      });
      if (isFixed) {
        rawVp = qCount >= 4 ? 4 : qCount >= 3 ? 2 : 0;
      } else {
        rawVp = qCount >= 4 ? 5 : qCount >= 3 ? 3 : 0;
      }
      detail = 'Presence in ' + qCount + '/4 table quarters (>6" from centre). Needs 3 (' + (isFixed ? '2' : '3') + ' VP) or 4 (' + (isFixed ? '4' : '5') + ' VP).';
    } else if (cardId === 'no_prisoners') {
      var unitKills = ev.filter(function (e) { return e.o !== p && e.dead; }).length;
      rawVp = Math.min(5, unitKills * 2);
      detail = unitKills + ' enemy unit(s) destroyed this turn (2 VP each, max 5 VP).';
    } else if (cardId === 'overwhelming_force') {
      var objKills = ev.filter(function (e) { return e.o !== p && e.dead && e.startOnObj; }).length;
      rawVp = Math.min(5, objKills * 3);
      detail = objKills + ' enemy unit(s) that started the turn on an Objective destroyed (3 VP each, max 5 VP).';
    } else if (cardId === 'secure_nml') {
      var heldNml = cls.nmlIndices.filter(function (idx) { return cc[idx] && cc[idx].h === p; }).length;
      if (heldNml >= 2) rawVp = 5;
      detail = 'Controls ' + heldNml + " No Man's Land objective(s) (needs 2+ at end of your turn for 5 VP).";
    } else if (cardId === 'forward_position') {
      var fwdPool = cls.expansionIndices.slice();
      if (cls.oppHomeIdx >= 0 && fwdPool.indexOf(cls.oppHomeIdx) < 0) fwdPool.push(cls.oppHomeIdx);
      var reqFwd = Math.min(2, Math.max(1, fwdPool.length));
      var heldFwd = fwdPool.filter(function (idx) { return cc[idx] && cc[idx].h === p; }).length;
      if (round >= 2 && heldFwd >= reqFwd) rawVp = 5;
      detail = 'Controls ' + heldFwd + '/' + reqFwd + ' required Forward/Expansion/Enemy-Home objectives (excludes Centre & your Home; Round 2+ for 5 VP).';
    } else if (cardId === 'defend_stronghold') {
      var ownZ = getZoneRect(mapId, p, board);
      var holdsHome = cls.ownHomeIdx >= 0 && cc[cls.ownHomeIdx] && cc[cls.ownHomeIdx].h === p;
      var enemyInOwnDZ = units.some(function (u) {
        return u.p !== p && u.status === 'placed' && (u.models || []).some(function (m) {
          return m.placed !== false && modelTouchesRect(m, ownZ);
        });
      });
      if (round >= 2 && holdsHome) {
        rawVp = 3 + (enemyInOwnDZ ? 0 : 2);
      }
      detail = (round < 2 ? 'Scores from Round 2+ (end of opponent turn): ' : "End of opponent's turn: ") +
        (holdsHome ? 'Home Objective controlled (3 VP)' : 'Home Objective NOT controlled') +
        (holdsHome && !enemyInOwnDZ ? ' + DZ clear of enemies (+2 VP)!' : (enemyInOwnDZ ? ' (enemies inside your DZ).' : '.'));
    } else if (cardId === 'centre_ground') {
      var bCen = { x: board.W / 2, y: board.H / 2 };
      var myNear3 = units.some(function (u) {
        return u.p === p && eligibleScoringUnit(u) && u.models.some(function (m) {
          return m.placed !== false && (Math.hypot(m.x - bCen.x, m.y - bCen.y) - modelRadius(m)) <= 3 + 1e-6;
        });
      });
      var enNear3 = units.some(function (u) {
        return u.p !== p && u.status === 'placed' && !/Aircraft/i.test(u.kw || '') && (u.models || []).some(function (m) {
          return m.placed !== false && (Math.hypot(m.x - bCen.x, m.y - bCen.y) - modelRadius(m)) <= 3 + 1e-6;
        });
      });
      var enNear6 = units.some(function (u) {
        return u.p !== p && u.status === 'placed' && !/Aircraft/i.test(u.kw || '') && (u.models || []).some(function (m) {
          return m.placed !== false && (Math.hypot(m.x - bCen.x, m.y - bCen.y) - modelRadius(m)) <= 6 + 1e-6;
        });
      });
      if (myNear3 && !enNear6) rawVp = 5;
      else if (myNear3 && !enNear3) rawVp = 3;
      detail = myNear3
        ? (!enNear6 ? 'Friendly unit within 3" of centre & no enemies within 6" -> 5 VP.' : (!enNear3 ? 'Friendly unit within 3" of centre & no enemies within 3" -> 3 VP.' : 'Enemy unit within 3" of centre blocks Centre Ground.'))
        : 'Move a friendly non-Battle-shocked unit within 3" of battlefield centre (' + bCen.x + ', ' + bCen.y + ').';
    } else if (cardId === 'display_of_might') {
      var myNml = units.filter(function (u) { return u.p === p && eligibleScoringUnit(u) && isUnitWhollyInNML(u, mapId, board); }).length;
      var enNml = units.filter(function (u) { return u.p !== p && eligibleScoringUnit(u) && isUnitWhollyInNML(u, mapId, board); }).length;
      if (myNml > enNml) {
        rawVp = isOppTurn ? 5 : 2;
      }
      detail = 'Units wholly in NML: You ' + myNml + ' vs Opponent ' + enNml + ' (' + (isOppTurn ? "end of opponent's turn = 5 VP" : 'end of your turn = 2 VP, or hold for 5 VP on opponent turn') + ').';
    } else if (cardId === 'behind_enemy_lines') {
      var oppZ = getZoneRect(mapId, 1 - p, board);
      var belCount = units.filter(function (u) {
        return u.p === p && eligibleScoringUnit(u) && u.models.every(function (m) {
          return m.placed === false || modelWhollyInRect(m, oppZ);
        });
      }).length;
      if (round >= 2 && belCount > 0) {
        rawVp = Math.min(5, belCount * 3);
      }
      detail = belCount + " friendly unit(s) wholly within opponent's Deployment Zone (3 VP each, max 5 VP; Round 2+).";
    } else if (cardId === 'outflank') {
      var eligOut = units.filter(function (u) { return u.p === p && eligibleScoringUnit(u); });
      var nearLeft = [], nearRight = [], nearBot = [], nearTop = [], anyOutside = [];
      eligOut.forEach(function (u) {
        var outTerr = isUnitWhollyOutsideTerritory(u, p, mapId, board);
        var ms = u.models.filter(function (m) { return m.placed !== false; });
        var l = ms.some(function (m) { return m.x - modelRadius(m) <= 6 + 1e-6; });
        var r = ms.some(function (m) { return board.W - (m.x + modelRadius(m)) <= 6 + 1e-6; });
        var b = ms.some(function (m) { return m.y - modelRadius(m) <= 6 + 1e-6; });
        var t = ms.some(function (m) { return board.H - (m.y + modelRadius(m)) <= 6 + 1e-6; });
        if (l) nearLeft.push({ id: u.id, out: outTerr });
        if (r) nearRight.push({ id: u.id, out: outTerr });
        if (b) nearBot.push({ id: u.id, out: outTerr });
        if (t) nearTop.push({ id: u.id, out: outTerr });
        if ((l || r || b || t) && outTerr) anyOutside.push(u.id);
      });
      var hasOppositePair = function (arrA, arrB) {
        return arrA.some(function (a) {
          return arrB.some(function (b) { return a.id !== b.id && (a.out || b.out); });
        });
      };
      if (hasOppositePair(nearLeft, nearRight) || hasOppositePair(nearBot, nearTop)) {
        rawVp = 5;
        detail = '2+ units within 6" of opposite battlefield edges (1+ outside your territory) -> 5 VP.';
      } else if (anyOutside.length > 0) {
        rawVp = 3;
        detail = '1+ unit within 6" of a battlefield edge outside your territory -> 3 VP (opposite edges = 5 VP).';
      } else {
        detail = 'Place 1+ unit within 6" of a board edge outside your territory (3 VP), or 2+ on opposite edges (5 VP).';
      }
    } else if (cardId === 'tempting_target') {
      var tObjIdx = pDeck.temptingObj != null ? pDeck.temptingObj : autoPickTemptingObj(p, ctx);
      var holdsTempt = objs[tObjIdx] && cc[tObjIdx] && cc[tObjIdx].h === p;
      if (holdsTempt) rawVp = 5;
      detail = 'Tempting Target: Objective ' + (tObjIdx + 1) + ' (' + (holdsTempt ? 'CONTROLLED -> 5 VP!' : 'control at end of your turn for 5 VP') + ').';
    } else if (cardId === 'burden_of_trust') {
      var guards = pDeck.burdenGuards || {};
      var guardedKept = 0;
      Object.keys(guards).forEach(function (kIdx) {
        var oIdx = +kIdx;
        var gUid = guards[kIdx];
        var o = objs[oIdx];
        if (!o || !cc[oIdx] || cc[oIdx].h !== p) return;
        var gu = units.find(function (z) { return z.id === gUid && z.p === p && z.status === 'placed'; });
        if (gu && (gu.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, o, terrain); })) {
          guardedKept++;
        }
      });
      rawVp = Math.min(5, guardedKept * 2);
      var guardNames = Object.keys(guards).map(function (kIdx) {
        var gu = units.find(function (z) { return z.id === guards[kIdx]; });
        return 'Obj ' + (+kIdx + 1) + (gu ? ' (' + gu.label + ')' : '');
      });
      detail = (guardNames.length ? 'Guarding: ' + guardNames.join(', ') + '. ' : 'Units on controlled objectives guard them. ') +
        "Scores at end of opponent's turn: 2 VP per guarded objective kept (max 5 VP).";
    } else if (cardId === 'beacon') {
      var bUid = pDeck.beaconUid;
      var bu = bUid ? units.find(function (z) { return z.id === bUid; }) : null;
      if (!bu || bu.status === 'destroyed' || !(bu.models && bu.models.length)) {
        rawVp = 0;
        detail = 'Beacon unit ' + (bu ? '(' + bu.label + ') was destroyed' : 'not on battlefield') + ' — discard at End of Turn for +1 CP.';
      } else {
        var outT = isUnitWhollyOutsideTerritory(bu, p, mapId, board);
        var outDZ = isUnitWhollyOutsideDZ(bu, p, mapId, board);
        if (outT) rawVp = 5;
        else if (outDZ) rawVp = 3;
        detail = 'Beacon unit: ' + bu.label + ' — ' +
          (outT ? "outside your territory (5 VP at end of opponent's turn!)" :
           outDZ ? "outside your DZ (3 VP at end of opponent's turn; push outside territory for 5 VP)" :
           'currently inside your DZ (move outside DZ for 3 VP or outside territory for 5 VP).');
      }
    } else if (cardId === 'd') {
      var cleansedControlled = [];
      units.forEach(function (u) {
        if (u.p !== p || !u.cl || u.status !== 'placed') return;
        if (u.clObj != null) {
          var oIdx = u.clObj;
          if (oIdx !== cls.ownHomeIdx && cc[oIdx] && cc[oIdx].h === p && cleansedControlled.indexOf(oIdx) < 0) {
            cleansedControlled.push(oIdx);
          }
        } else {
          objs.forEach(function (o, idx) {
            if (idx === cls.ownHomeIdx || !cc[idx] || cc[idx].h !== p) return;
            if ((u.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, o, terrain); }) &&
                cleansedControlled.indexOf(idx) < 0) {
              cleansedControlled.push(idx);
            }
          });
        }
      });
      var cCnt = cleansedControlled.length;
      rawVp = cCnt >= 2 ? 5 : cCnt === 1 ? 2 : 0;
      detail = cCnt + ' non-home controlled objective(s) cleansed this turn (1 = 2 VP, 2+ = 5 VP).';
    } else if (cardId === 'plunder') {
      var plunOk = pDeck.plunderedTurn === tNoVal && units.some(function (u) {
        return u.p === p && u.plundered && u.status === 'placed';
      });
      if (plunOk) rawVp = 5;
      detail = plunOk
        ? 'Terrain feature outside your territory plundered this turn -> 5 VP!'
        : 'Shooting Phase Action: select 1 unit inside Ruins/Crater outside your territory to Plunder (5 VP).';
    }

    var cappedVp = (!alreadyScoredThisTurn && canScoreTiming)
      ? capSecondaryVp(pDeck, curSecVp, round, cardId, rawVp)
      : 0;
    var previewVp = capSecondaryVp(pDeck, curSecVp, round, cardId, rawVp);

    return {
      k: def.k,
      n: def.n,
      v: def.v,
      d: detail,
      when: def.when,
      whenLabel: def.whenLabel,
      fixedOk: def.fixedOk,
      isFixed: isFixed,
      rawVp: rawVp,
      previewVp: previewVp,
      canScoreNow: canScoreTiming && !alreadyScoredThisTurn && cappedVp > 0,
      vp: canScoreTiming && !alreadyScoredThisTurn ? cappedVp : 0
    };
  }

  // Returns evaluation rows for all 18 cards for `ctx.ap` (or `ctx.secPlayer` when specified)
  function secRows(ctx) {
    var p = ctx && ctx.secPlayer != null ? ctx.secPlayer : ((ctx && ctx.ap != null) ? ctx.ap : 0);
    return SEC_CARDS_11E.map(function (c) {
      return evaluateCardForPlayer(c.k, p, ctx);
    }).filter(Boolean);
  }

  /* ---- Export onto WH.secondaries & Patch WH.rules in-place ---- */

  var api = {
    SEC_CARDS_11E: SEC_CARDS_11E,
    CARD_BY_ID: CARD_BY_ID,
    ALL_SEC_IDS: ALL_SEC_IDS,
    FIXED_SEC_IDS: FIXED_SEC_IDS,
    initSecondaryDeck: initSecondaryDeck,
    drawSecondaries11e: drawSecondaries11e,
    drawUp: drawUp,
    commandRedraw11e: commandRedraw11e,
    capSecondaryVp: capSecondaryVp,
    canPerformAction11e: canPerformAction11e,
    eligibleCleanseObjectives11e: eligibleCleanseObjectives11e,
    eligiblePlunderFeatures11e: eligiblePlunderFeatures11e,
    assignBurdenGuards11e: assignBurdenGuards11e,
    classifyObjectives: classifyObjectives,
    isPointInOwnTerritory: isPointInOwnTerritory,
    evaluateCardForPlayer: evaluateCardForPlayer,
    secRows: secRows
  };

  WH.secondaries = api;
  Object.assign(WH.rules, api);
})(typeof globalThis !== 'undefined' ? globalThis : window);
