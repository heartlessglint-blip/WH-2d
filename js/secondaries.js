// js/secondaries.js
// Warhammer 40,000 (11th Edition) — Chapter Approved 2026-27 Secondary Mission Deck (All 18 Cards)
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var R = (WH.rules = WH.rules || {});

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }

  /* ---- 1. All 18 Chapter Approved 2026-27 Secondary Missions ---- */

  var SEC_CARDS_11E = [
    { k: 'assassination', n: 'Assassination', v: '5 VP (Fixed: 3/4 VP)', fixedOk: true, when: 'either', whenLabel: 'End of either turn',
      summary: 'Tactical: 5 VP if 1+ enemy Character models were destroyed this turn (or all enemy Characters are destroyed). Fixed: 3 VP per enemy Character model destroyed (4 VP if 4+ Wounds).' },
    { k: 'bring_it_down', n: 'Bring It Down', v: '5 VP (Fixed: 4 VP, max 5)', fixedOk: true, when: 'either', whenLabel: 'End of either turn', swapNoW10: true,
      summary: 'Tactical: 5 VP if 1+ enemy models with 10+ Wounds were destroyed this turn (swap when drawn if enemy has none). Fixed: 4 VP per 10+ Wound enemy model destroyed (max 5 VP/turn).' },
    { k: 'grievous_blow', n: 'A Grievous Blow', v: '5 VP (Fixed: 4 VP, max 5)', fixedOk: true, when: 'either', whenLabel: 'End of either turn', swapNoHorde13: true,
      summary: 'Tactical: 5 VP if 1+ enemy units with Starting Strength 13+ were destroyed this turn (swap when drawn if enemy has none). Fixed: 4 VP per 13+ unit destroyed (max 5 VP/turn).' },
    { k: 'engage_all_fronts', n: 'Engage on All Fronts', v: '3 / 5 VP (Fixed: 2 / 4 VP)', fixedOk: true, when: 'own', whenLabel: 'End of your turn',
      summary: 'Have 1+ friendly units (excluding Aircraft & Battle-shocked) wholly within table quarters and >6" from the centre: 3 quarters = 3 VP (Fixed 2 VP); 4 quarters = 5 VP (Fixed 4 VP).' },
    { k: 'no_prisoners', n: 'No Prisoners', v: '2 VP each (max 5 VP)', fixedOk: false, when: 'either', whenLabel: 'End of either turn',
      summary: 'Score 2 VP for each enemy unit destroyed this turn (up to 5 VP).' },
    { k: 'overwhelming_force', n: 'Overwhelming Force', v: '3 VP each (max 5 VP)', fixedOk: false, when: 'either', whenLabel: 'End of either turn',
      summary: 'Score 3 VP for each enemy unit destroyed this turn that started the turn within range of an Objective Marker (up to 5 VP).' },
    { k: 'secure_nml', n: "Secure No Man's Land", v: '5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn',
      summary: "Control 2 or more Objective Markers in No Man's Land at the end of your turn (5 VP)." },
    { k: 'forward_position', n: 'Forward Position', v: '5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn (Round 2+)', swapRound1: true,
      summary: "Control 2+ non-centre expansion / opponent's home objectives (or opponent's home objective if <2 exist) at the end of your turn: 5 VP. Reshuffled if drawn in Round 1." },
    { k: 'defend_stronghold', n: 'Defend Stronghold', v: '3 / 5 VP', fixedOk: false, when: 'opp', whenLabel: "End of opponent's turn (Round 2+)", swapRound1: true,
      summary: "Round 2+, end of opponent's turn (or end of Round 5): 3 VP if you control your Home Objective, +2 VP cumulative (5 VP) if no enemy units are in your Deployment Zone." },
    { k: 'centre_ground', n: 'Determined Acquisition (Centre Ground)', v: '3 / 5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn',
      summary: 'Event Companion v1.4: Control the central Objective Marker (or have a friendly non-Aircraft, non-Battle-shocked unit within 3" of battlefield centre with no enemies within 3") for 3 VP, or +2 VP (5 VP) if no enemy units are within 6" of the centre.' },
    { k: 'display_of_might', n: 'Display of Might', v: '2 / 5 VP', fixedOk: false, when: 'either', whenLabel: 'End of your turn (2 VP) / opp turn (5 VP)',
      summary: "More friendly than enemy non-Aircraft, non-Battle-shocked units wholly in No Man's Land: 2 VP at the end of your turn, or 5 VP at the end of your opponent's turn." },
    { k: 'behind_enemy_lines', n: 'Behind Enemy Lines', v: '3 / 5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn (Round 2+)', swapRound1: true,
      summary: "3 VP for each friendly non-Aircraft, non-Battle-shocked unit wholly within your opponent's Deployment Zone at the end of your turn (up to 5 VP). Reshuffled if drawn in Round 1." },
    { k: 'outflank', n: 'Outflank', v: '3 / 5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn',
      summary: 'Friendly unit within 6" of a board edge outside your territory (3 VP), or 2+ units within 6" of opposite parallel edges with 1+ outside your territory (5 VP).' },
    { k: 'tempting_target', n: 'A Tempting Target', v: '5 VP', fixedOk: false, when: 'own', whenLabel: 'End of your turn',
      summary: "When drawn, your opponent nominates a No Man's Land Objective Marker. Control that Tempting Target objective at the end of your turn for 5 VP." },
    { k: 'burden_of_trust', n: 'Burden of Trust', v: '2 VP each (max 5 VP)', fixedOk: false, when: 'opp', whenLabel: "End of opponent's turn",
      summary: "Friendly units on controlled objectives guard them. At the end of your opponent's turn, score 2 VP per guarded objective you still control with its guard unit in range (max 5 VP)." },
    { k: 'beacon', n: 'Beacon', v: '3 / 5 VP', fixedOk: false, when: 'opp', whenLabel: "End of opponent's turn",
      summary: "Nominate 1 friendly unit when drawn. At the end of your opponent's turn, score 3 VP if it is outside your Deployment Zone, or 5 VP if it is outside your territory." },
    { k: 'd', n: 'Cleanse', v: '2 / 5 VP (Action)', fixedOk: false, when: 'own', whenLabel: 'Shooting Action -> End of your turn', conflictWith: 'plunder', isAction: true,
      summary: 'Shooting Phase Action: units on non-home controlled objectives give up shooting & charging to Cleanse. End of turn (if still controlled): 1 cleansed = 2 VP, 2+ cleansed = 5 VP.' },
    { k: 'plunder', n: 'Plunder', v: '5 VP (Action)', fixedOk: false, when: 'own', whenLabel: 'Shooting Action -> End of your turn', conflictWith: 'd', isAction: true,
      summary: 'Shooting Phase Action (once per turn): 1 unit inside a terrain feature outside your territory gives up shooting & charging to Plunder it. Scores 5 VP at the end of your turn.' }
  ];

  var CARD_BY_ID = {};
  SEC_CARDS_11E.forEach(function (c) { CARD_BY_ID[c.k] = c; });
  var ALL_SEC_IDS = SEC_CARDS_11E.map(function (c) { return c.k; });
  var FIXED_SEC_IDS = SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }).map(function (c) { return c.k; });

  /* ---- 2. Geometry, Territory & Objective Helpers ---- */

  function shuffleIds(arr) {
    if (typeof R.shuf === 'function') return R.shuf(arr);
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), tmp = a[i];
      a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function placedOf(u) { return ((u && u.models) || []).filter(function (m) { return m.placed !== false; }); }
  function modelRadius(m) { var G = geo(); return G.rOf ? G.rOf(m) : ((m && m.r) || 0.7); }

  function getZoneRect(mapId, p, board) {
    var M = maps();
    if (M.zoneRect) return M.zoneRect(mapId || 'dow', p, board);
    var W = (board && board.W) || 44, H = (board && board.H) || 60, z = H >= 60 ? 18 : 9;
    return p === 0 ? [0, H - z, W, H] : [0, 0, W, z];
  }

  function ptInRect(pt, zr) {
    return pt.x >= zr[0] - 1e-6 && pt.x <= zr[2] + 1e-6 && pt.y >= zr[1] - 1e-6 && pt.y <= zr[3] + 1e-6;
  }

  function modelWhollyInRect(m, zr) {
    var r = modelRadius(m);
    return m.x - r >= zr[0] - 1e-6 && m.x + r <= zr[2] + 1e-6 && m.y - r >= zr[1] - 1e-6 && m.y + r <= zr[3] + 1e-6;
  }

  function modelTouchesRect(m, zr) {
    var cx = Math.max(zr[0], Math.min(zr[2], m.x)), cy = Math.max(zr[1], Math.min(zr[3], m.y));
    return Math.hypot(m.x - cx, m.y - cy) <= modelRadius(m) + 1e-6;
  }

  function isPointInOwnTerritory(pt, p, mapId, board) {
    var ownZ = getZoneRect(mapId, p, board);
    if (ptInRect(pt, ownZ)) return true;
    var oppZ = getZoneRect(mapId, 1 - p, board);
    return Math.hypot(pt.x - (ownZ[0] + ownZ[2]) / 2, pt.y - (ownZ[1] + ownZ[3]) / 2) <
      Math.hypot(pt.x - (oppZ[0] + oppZ[2]) / 2, pt.y - (oppZ[1] + oppZ[3]) / 2) - 0.25;
  }

  function isUnitWhollyOutsideTerritory(u, p, mapId, board) {
    var ms = placedOf(u);
    return ms.length > 0 && ms.every(function (m) { return !isPointInOwnTerritory(m, p, mapId, board); });
  }

  function isUnitWhollyOutsideDZ(u, p, mapId, board) {
    var ms = placedOf(u), ownZ = getZoneRect(mapId, p, board);
    return ms.length > 0 && ms.every(function (m) { return !modelTouchesRect(m, ownZ); });
  }

  function isUnitWhollyInNML(u, mapId, board) {
    var ms = placedOf(u), z0 = getZoneRect(mapId, 0, board), z1 = getZoneRect(mapId, 1, board);
    return ms.length > 0 && ms.every(function (m) { return !modelTouchesRect(m, z0) && !modelTouchesRect(m, z1); });
  }

  function eligibleScoringUnit(u) {
    return !!(u && u.status === 'placed' && placedOf(u).length && !/Aircraft/i.test(u.kw || '') && !u.bs);
  }

  function canPerformAction11e(u, ctx) {
    if (!u || u.status !== 'placed' || !(u.models && u.models.length) || /Aircraft|Fortification/i.test(u.kw || '') || u.cl || u.plundered) return false;
    var canKeepShoot = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : (u.kt === 'con');
    if (!canKeepShoot && (u.bs || (R.eng && R.eng(u, ctx)))) return false;
    if (!canKeepShoot && (R.ocU ? R.ocU(u, u.models[0], ctx) : 1) <= 0) return false;
    if (u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back')) {
      var canActAdv = R.canActAfterAdvanceOrFallBack11e
        ? R.canActAfterAdvanceOrFallBack11e(u, ctx)
        : (u.kt === 'con' && ctx && ctx.arm && ctx.arm[u.p] && ctx.arm[u.p].f === 'custodes' && Array.isArray(ctx.arm[u.p].dets) && ctx.arm[u.p].dets.indexOf('Emissaries Imperatus') >= 0);
      if (!canActAdv) return false;
    }
    return canKeepShoot || (!u.selectedToShoot && !((u.shot || []).length > 0));
  }

  var _secUnitsCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function getSecCacheBucket(units) {
    if (!_secUnitsCache || !Array.isArray(units)) return null;
    var b = _secUnitsCache.get(units);
    if (!b) { b = { ctrl: {}, rows: {} }; _secUnitsCache.set(units, b); }
    return b;
  }

  function computeCtrl(ctx) {
    var M = maps(), units = (ctx && ctx.units) || [], terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var stk = (ctx && ctx.stk) || [], tNoVal = R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0);
    var bucket = getSecCacheBucket(units), cKey = tNoVal + '|' + stk.join(',');
    if (bucket && bucket.ctrl[cKey]) return bucket.ctrl[cKey];
    var objs = terrain.obj || [];
    var res = M.computeObjectiveControl
      ? M.computeObjectiveControl({ units: units, objectives: objs, terrain: terrain, sticky: stk, ocOfModel: function (u, m) { return R.ocU ? R.ocU(u, m, ctx) : 1; } })
      : objs.map(function () { return { oc: [0, 0], det: [[], []], h: null, sticky: false }; });
    if (bucket) bucket.ctrl[cKey] = res;
    return res;
  }

  function classifyObjectives(ctx, p) {
    var board = (ctx && ctx.board) || { W: 44, H: 44 }, mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var ownZ = getZoneRect(mapId, p, board), oppZ = getZoneRect(mapId, 1 - p, board);
    var cen = { x: board.W / 2, y: board.H / 2 };
    var ownHomeIdx = -1, oppHomeIdx = -1, nmlIndices = [], centreIndices = [], expansionIndices = [];

    objs.forEach(function (o, idx) {
      var inOwn = ptInRect(o, ownZ), inOpp = ptInRect(o, oppZ);
      if (inOwn && ownHomeIdx < 0) ownHomeIdx = idx;
      else if (inOpp && oppHomeIdx < 0) oppHomeIdx = idx;
      else if (!inOwn && !inOpp) {
        nmlIndices.push(idx);
        (Math.hypot(o.x - cen.x, o.y - cen.y) <= 4.5 ? centreIndices : expansionIndices).push(idx);
      }
    });

    var distToRect = function (pt, zr) {
      var cx = Math.max(zr[0], Math.min(zr[2], pt.x)), cy = Math.max(zr[1], Math.min(zr[3], pt.y));
      return Math.hypot(pt.x - cx, pt.y - cy);
    };
    var nearestTo = function (zr, skip) {
      var best = -1, bestD = 3.5;
      objs.forEach(function (o, idx) {
        if (idx === skip) return;
        var d = distToRect(o, zr);
        if (d < bestD) { bestD = d; best = idx; }
      });
      return best;
    };
    if (ownHomeIdx < 0 && objs.length >= 2) ownHomeIdx = nearestTo(ownZ, -1);
    if (oppHomeIdx < 0 && objs.length >= 2) oppHomeIdx = nearestTo(oppZ, ownHomeIdx);

    return { ownHomeIdx: ownHomeIdx, oppHomeIdx: oppHomeIdx, nmlIndices: nmlIndices, centreIndices: centreIndices, expansionIndices: expansionIndices };
  }

  /* ---- 3. Action & Nomination Target Finders ---- */

  function hasActiveCard11e(p, cardId, ctx, opts) {
    if (opts && opts.ignoreHand) return true;
    var dk = ctx && ctx.dk;
    if (!Array.isArray(dk) || !dk[p] || !Array.isArray(dk[p].hand)) return true;
    return dk[p].hand.indexOf(cardId) >= 0;
  }

  function eligibleCleanseObjectives11e(u, ctx, opts) {
    if (!u || !hasActiveCard11e(u.p, 'd', ctx, opts)) return [];
    if (!canPerformAction11e(u, ctx)) return [];
    var M = maps(), terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var cc = computeCtrl(ctx), cls = classifyObjectives(ctx, u.p), units = (ctx && ctx.units) || [], out = [];
    (terrain.obj || []).forEach(function (o, idx) {
      if (idx === cls.ownHomeIdx || !cc[idx] || cc[idx].h !== u.p) return;
      if (units.some(function (z) { return z.p === u.p && z.cl && z.clObj === idx; })) return;
      if (placedOf(u).some(function (m) { return M.objIn && M.objIn(m, o, terrain); })) out.push(idx);
    });
    return out;
  }

  function eligiblePlunderFeatures11e(u, ctx, opts) {
    if (!u || !hasActiveCard11e(u.p, 'plunder', ctx, opts)) return [];
    if (!canPerformAction11e(u, ctx)) return [];
    var tNoVal = R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0);
    if ((((ctx && ctx.dk) || [])[u.p] || {}).plunderedTurn === tNoVal) return [];
    var board = (ctx && ctx.board) || { W: 44, H: 44 }, mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var grouped = {}, order = [];
    [['ruin', 'Ruins'], ['crater', 'Crater']].forEach(function (pair) {
      var kind = pair[0], title = pair[1];
      (terrain[kind] || []).forEach(function (r, idx) {
        var gid = kind + '-' + (kind === 'ruin' && r.g != null ? r.g : idx);
        if (!grouped[gid]) {
          grouped[gid] = { id: gid, kind: kind, title: title, num: order.length + 1, rects: [] };
          order.push(grouped[gid]);
        }
        grouped[gid].rects.push(r);
      });
    });
    var uPlaced = placedOf(u);
    return order.filter(function (g) {
      var minX = Math.min.apply(null, g.rects.map(function (r) { return r.x0; }));
      var maxX = Math.max.apply(null, g.rects.map(function (r) { return r.x1; }));
      var minY = Math.min.apply(null, g.rects.map(function (r) { return r.y0; }));
      var maxY = Math.max.apply(null, g.rects.map(function (r) { return r.y1; }));
      if (isPointInOwnTerritory({ x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, u.p, mapId, board)) return false;
      return uPlaced.some(function (m) {
        var mr = modelRadius(m);
        return g.rects.some(function (r) {
          return m.x + mr >= r.x0 - 1e-6 && m.x - mr <= r.x1 + 1e-6 &&
            m.y + mr >= r.y0 - 1e-6 && m.y - mr <= r.y1 + 1e-6;
        });
      });
    }).map(function (g) {
      return { id: g.id, label: g.title + ' #' + g.num, rect: g.rects[0], rects: g.rects };
    });
  }

  function eligibleTemptingObjectives11e(cardOwnerP, ctx) {
    var cls = classifyObjectives(ctx, cardOwnerP);
    var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    if (cls.nmlIndices && cls.nmlIndices.length) return cls.nmlIndices.slice();
    var nonHome = objs.map(function (_, i) { return i; }).filter(function (i) { return i !== cls.ownHomeIdx; });
    return nonHome.length ? nonHome : objs.map(function (_, i) { return i; });
  }

  function beaconUnitStatus11e(u, cardOwnerP, ctx) {
    var board = (ctx && ctx.board) || { W: 44, H: 44 };
    var mapId = (ctx && ctx.cfg && ctx.cfg.map) || 'dow';
    if (!u || u.status !== 'placed' || !placedOf(u).length) {
      return { zone: 'off_board', vp: 0, label: (u && u.status === 'embarked') ? 'Embarked (0 VP)' : 'In Reserves (0 VP)' };
    }
    if (isUnitWhollyOutsideTerritory(u, cardOwnerP, mapId, board)) {
      return { zone: 'out_territory', vp: 5, label: 'Outside your territory (5 VP)' };
    }
    if (isUnitWhollyOutsideDZ(u, cardOwnerP, mapId, board)) {
      return { zone: 'out_dz', vp: 3, label: 'Outside your DZ (3 VP)' };
    }
    return { zone: 'in_dz', vp: 0, label: 'Inside your DZ (move out for 3/5 VP)' };
  }

  function eligibleBeaconUnits11e(cardOwnerP, ctx) {
    var units = (ctx && ctx.units) || [];
    var placed = units.filter(function (u) {
      return u.p === cardOwnerP && u.status === 'placed' && placedOf(u).length > 0 && !/Aircraft|Fortification/i.test(u.kw || '');
    });
    if (placed.length) return placed;
    return units.filter(function (u) {
      return u.p === cardOwnerP && u.status !== 'destroyed' && (u.models || []).length > 0 && !/Aircraft|Fortification/i.test(u.kw || '');
    });
  }

  function eligibleBurdenGuardsByObj11e(cardOwnerP, ctx, deckOverride) {
    var M = maps(), terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var cc = computeCtrl(ctx), units = (ctx && ctx.units) || [];
    var pDeck = deckOverride || (((ctx && ctx.dk) || [{}, {}])[cardOwnerP] || {});
    var curGuards = pDeck.burdenGuards || {};
    var out = [];
    (terrain.obj || []).forEach(function (o, idx) {
      if (!cc[idx] || cc[idx].h !== cardOwnerP) return;
      var cands = units.filter(function (u) {
        return u.p === cardOwnerP && u.status === 'placed' && !u.bs && !/Aircraft|Fortification/i.test(u.kw || '') &&
          placedOf(u).some(function (m) { return M.objIn && M.objIn(m, o, terrain); });
      });
      var curUid = curGuards[idx] && cands.some(function (u) { return u.id === curGuards[idx]; }) ? curGuards[idx] : (cands[0] ? cands[0].id : '');
      out.push({ objIdx: idx, obj: o, candidates: cands, currentUid: curUid });
    });
    return out;
  }

  /* ---- 4. Deck Init, Drawing, Swaps & Nominations ---- */

  function enemyHasW10Model(p, ctx) {
    return ((ctx && ctx.units) || []).some(function (u) {
      return u.p !== p && u.status !== 'destroyed' && (u.models || []).some(function (m) {
        return (m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1)) >= 10;
      });
    });
  }

  function enemyHasHorde13Unit(p, ctx) {
    return ((ctx && ctx.units) || []).some(function (u) {
      return u.p !== p && u.status !== 'destroyed' && (u.models || []).length && (u.initN || u.n || 1) >= 13;
    });
  }

  function autoPickTemptingObj(p, ctx) {
    var G = geo(), cls = classifyObjectives(ctx, p), objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var cands = cls.nmlIndices.length ? cls.nmlIndices : objs.map(function (_, i) { return i; }).filter(function (i) { return i !== cls.ownHomeIdx; });
    if (!cands.length) return 0;
    var units = (ctx && ctx.units) || [];
    var myU = units.filter(function (u) { return u.p === p && u.status === 'placed' && (u.models || []).length; });
    var opU = units.filter(function (u) { return u.p !== p && u.status === 'placed' && (u.models || []).length; });
    var minD = function (arr, o) { return arr.length ? Math.min.apply(null, arr.map(function (u) { return G.dist(G.cen(u), o); })) : 20; };
    return cands.slice().sort(function (ia, ib) {
      return (minD(opU, objs[ia]) - minD(myU, objs[ia])) - (minD(opU, objs[ib]) - minD(myU, objs[ib]));
    })[0];
  }

  function autoPickBeaconUnit(p, ctx) {
    var G = geo(), cls = classifyObjectives(ctx, p), objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
    var homeObj = cls.ownHomeIdx >= 0 ? objs[cls.ownHomeIdx] : null;
    var placed = ((ctx && ctx.units) || []).filter(function (u) {
      return u.p === p && u.status === 'placed' && (u.models || []).length && !/Aircraft|Fortification/i.test(u.kw || '');
    });
    if (!placed.length) return null;
    var scoreU = function (u) {
      var mv = (R.Mof && R.Mof(u, ctx)) || 6;
      var wTot = (u.models || []).reduce(function (s, m) { return s + (m.w != null ? m.w : (m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1))); }, 0);
      return mv * 2.2 + wTot * 1.4 + (homeObj && G.cen ? G.dist(G.cen(u), homeObj) : 10) * 1.2;
    };
    return placed.slice().sort(function (a, b) { return scoreU(b) - scoreU(a); })[0].id;
  }

  function assignBurdenGuards11e(deckObj, p, ctx, opts) {
    if (!deckObj) return deckObj;
    var M = maps(), terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var cc = computeCtrl(ctx), units = (ctx && ctx.units) || [], guards = {};
    var prev = (opts && opts.overwrite) ? {} : (deckObj.burdenGuards || {});
    var durScore = function (u) {
      var wTot = placedOf(u).reduce(function (s, m) {
        return s + (m.w != null ? m.w : (m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1)));
      }, 0);
      var sv = (R.Svn && R.Svn(u, ctx)) || 4;
      return wTot * Math.max(1, 8 - sv);
    };
    (terrain.obj || []).forEach(function (o, idx) {
      if (!cc[idx] || cc[idx].h !== p) return;
      var onObj = units.filter(function (u) {
        return u.p === p && u.status === 'placed' && !u.bs && !/Aircraft|Fortification/i.test(u.kw || '') &&
          placedOf(u).some(function (m) { return M.objIn && M.objIn(m, o, terrain); });
      }).sort(function (a, b) { return durScore(b) - durScore(a) || a.cost - b.cost; });
      if (!onObj.length) return;
      if (Object.prototype.hasOwnProperty.call(prev, idx)) {
        if (!prev[idx]) return;
        if (onObj.some(function (u) { return u.id === prev[idx]; })) {
          guards[idx] = prev[idx];
          return;
        }
      }
      guards[idx] = onObj[0].id;
    });
    return Object.assign({}, deckObj, { burdenGuards: guards });
  }

  function initSecondaryDeck(armSide) {
    var isFixed = !!(armSide && armSide.secMode === 'fixed');
    var fixedIds = (armSide && Array.isArray(armSide.fixedSecs) && armSide.fixedSecs.length === 2)
      ? armSide.fixedSecs.slice(0, 2)
      : ['assassination', 'engage_all_fronts'];
    return {
      mode: isFixed ? 'fixed' : 'tactical',
      deck: isFixed ? [] : shuffleIds(ALL_SEC_IDS),
      hand: isFixed ? fixedIds : [],
      disc: [],
      newOrdersUsed: isFixed,
      discardCpRound: -1,
      scoredByRound: {},
      scoredByCard: {},
      scoredTurnKey: {},
      temptingObj: null,
      temptingPending: false,
      temptingLocked: isFixed,
      beaconUid: null,
      beaconPending: false,
      beaconLocked: isFixed,
      burdenGuards: {},
      burdenConfirmedTurn: -1,
      plunderedTurn: -1
    };
  }

  function drawSecondaries11e(deckObj, p, ctx, count, opts) {
    if (!deckObj) deckObj = initSecondaryDeck(null);
    if (deckObj.mode === 'fixed') return { deckObj: deckObj, notes: [], nominations: [] };

    var maxHand = (opts && opts.maxHand) || 2;
    var curHand = (deckObj.hand || []).slice();
    var wantCount = count != null ? Math.min(count, Math.max(0, maxHand - curHand.length)) : Math.max(0, maxHand - curHand.length);
    var round = (ctx && ctx.bt && ctx.bt.round) || 1;
    var deck = (deckObj.deck || []).slice(), hand = curHand, disc = (deckObj.disc || []).slice();
    var notes = [], nominations = [], nextMeta = {
      temptingObj: deckObj.temptingObj,
      temptingPending: !!deckObj.temptingPending,
      temptingLocked: !!deckObj.temptingLocked,
      beaconUid: deckObj.beaconUid,
      beaconPending: !!deckObj.beaconPending,
      beaconLocked: !!deckObj.beaconLocked,
      burdenGuards: Object.assign({}, deckObj.burdenGuards || {}),
      burdenConfirmedTurn: deckObj.burdenConfirmedTurn != null ? deckObj.burdenConfirmedTurn : -1
    };

    var drawn = 0, safety = 0;
    while (drawn < wantCount && deck.length > 0 && hand.length < maxHand && safety++ < 36) {
      var cardId = deck.shift(), def = CARD_BY_ID[cardId];
      if (!def) continue;

      if (def.swapRound1 && round === 1 && deck.length > 0) {
        deck = shuffleIds(deck.concat([cardId]));
        notes.push(def.n + ' drawn in Round 1 -> shuffled back into Secondary deck and replaced.');
        continue;
      }
      if (def.conflictWith && hand.indexOf(def.conflictWith) >= 0 && deck.length > 0) {
        deck = shuffleIds(deck.concat([cardId]));
        var other = CARD_BY_ID[def.conflictWith];
        notes.push(def.n + ' drawn while ' + (other ? other.n : def.conflictWith) + ' is active -> shuffled back and replaced.');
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
      if (cardId === 'tempting_target') {
        nextMeta.temptingObj = ctx ? autoPickTemptingObj(p, ctx) : 0;
        nextMeta.temptingPending = true;
        nextMeta.temptingLocked = false;
        nominations.push({ type: 'tempting_target', cardOwner: p, chooser: 1 - p, defaultObj: nextMeta.temptingObj });
        notes.push("A Tempting Target drawn -> opponent nominates a No Man's Land Objective Marker.");
      } else if (cardId === 'beacon') {
        nextMeta.beaconUid = ctx ? autoPickBeaconUnit(p, ctx) : null;
        nextMeta.beaconPending = true;
        nextMeta.beaconLocked = false;
        nominations.push({ type: 'beacon', cardOwner: p, chooser: p, defaultUid: nextMeta.beaconUid });
        var bu = ctx ? ((ctx.units || []).find(function (z) { return z.id === nextMeta.beaconUid; })) : null;
        notes.push('Beacon drawn -> nominate 1 friendly unit' + (bu ? ' (default: ' + bu.label + ')' : '') + '.');
      } else if (cardId === 'burden_of_trust') {
        nextMeta.burdenConfirmedTurn = -1;
        if (ctx) {
          nextMeta.burdenGuards = assignBurdenGuards11e(Object.assign({}, deckObj, nextMeta), p, ctx).burdenGuards;
        }
        nominations.push({ type: 'burden_of_trust', cardOwner: p, chooser: p });
        notes.push('Burden of Trust drawn -> assign friendly units on controlled objectives to guard them.');
      }
    }

    return {
      deckObj: Object.assign({}, deckObj, nextMeta, { deck: deck, hand: hand, disc: disc }),
      notes: notes,
      nominations: nominations
    };
  }

  function drawUp(deckObj, p, ctx) {
    var curLen = (deckObj && Array.isArray(deckObj.hand)) ? deckObj.hand.length : 0;
    var need = Math.max(0, 2 - curLen);
    return drawSecondaries11e(deckObj, p != null ? p : 0, ctx || null, need).deckObj;
  }

  function commandRedraw11e(deckObj, cardId, p, ctx) {
    if (!deckObj || deckObj.mode === 'fixed' || deckObj.newOrdersUsed || !(deckObj.deck && deckObj.deck.length)) return null;
    if ((deckObj.hand || []).indexOf(cardId) < 0) return null;
    return drawSecondaries11e(Object.assign({}, deckObj, {
      hand: deckObj.hand.filter(function (k) { return k !== cardId; }),
      disc: (deckObj.disc || []).concat([cardId]),
      newOrdersUsed: true
    }), p, ctx, 1);
  }

  /* ---- 5. VP Cap Calculator & 18-Card Scoring Dispatch ---- */

  function capSecondaryVp(deckObj, totalSecVpSoFar, round, cardId, rawVp) {
    if (rawVp <= 0) return 0;
    var dk = deckObj || {};
    var rLeft = Math.max(0, 15 - ((dk.scoredByRound && dk.scoredByRound[round]) || 0));
    var gLeft = Math.max(0, 45 - (totalSecVpSoFar || 0));
    var cLeft = dk.mode === 'fixed' ? Math.max(0, 20 - ((dk.scoredByCard && dk.scoredByCard[cardId]) || 0)) : 99;
    return Math.max(0, Math.min(rawVp, rLeft, gLeft, cLeft));
  }

  var CARD_EVAL = {
    assassination: function (s) {
      var kills = s.ev.filter(function (e) { return e.o !== s.p && /Character/i.test(e.kw || ''); });
      var started = s.units.some(function (u) { return u.p !== s.p && (/Character/i.test(u.kw || '') || /Character/i.test(u.ldk || '')); });
      var alive = s.units.some(function (u) {
        return u.p !== s.p && u.status !== 'destroyed' && (u.models || []).length &&
          (u.ldr ? u.models.some(function (m) { return m.ld; }) : /Character/i.test(u.kw || ''));
      });
      if (s.isFixed) {
        return {
          vp: kills.reduce(function (sum, e) { return sum + ((e.w || 0) >= 4 ? 4 : 3); }, 0),
          d: 'Fixed: ' + kills.length + ' enemy Character model(s) destroyed this turn (3 VP each, 4 VP if 4+ Wounds).'
        };
      }
      var allDead = started && !alive;
      return {
        vp: (kills.length > 0 || allDead) ? 5 : 0,
        d: kills.length > 0 ? (kills.length + ' enemy Character model(s) destroyed this turn -> 5 VP.')
          : allDead ? 'All enemy Character models have been destroyed -> 5 VP.'
          : 'Destroy 1+ enemy Character models this turn for 5 VP.'
      };
    },
    bring_it_down: function (s) {
      var kills = s.ev.filter(function (e) { return e.o !== s.p && (e.w || 0) >= 10; });
      if (s.isFixed) return { vp: Math.min(5, kills.length * 4), d: 'Fixed: ' + kills.length + ' enemy model(s) with 10+ Wounds destroyed this turn (4 VP each, max 5 VP/turn).' };
      return { vp: kills.length > 0 ? 5 : 0, d: kills.length > 0 ? (kills.length + ' enemy 10+ Wound model(s) destroyed this turn -> 5 VP.') : 'Destroy 1+ enemy models with 10+ Wounds this turn for 5 VP.' };
    },
    grievous_blow: function (s) {
      var kills = s.ev.filter(function (e) { return e.o !== s.p && e.dead && (e.startN || 0) >= 13; });
      if (s.isFixed) return { vp: Math.min(5, kills.length * 4), d: 'Fixed: ' + kills.length + ' enemy unit(s) with Starting Strength 13+ destroyed this turn (4 VP each, max 5 VP/turn).' };
      return { vp: kills.length > 0 ? 5 : 0, d: kills.length > 0 ? (kills.length + ' enemy 13+ Starting Strength unit(s) destroyed this turn -> 5 VP.') : 'Destroy 1+ enemy units with Starting Strength 13+ this turn for 5 VP.' };
    },
    engage_all_fronts: function (s) {
      var midX = s.board.W / 2, midY = s.board.H / 2;
      var qRects = [[0, 0, midX, midY], [midX, 0, s.board.W, midY], [0, midY, midX, s.board.H], [midX, midY, s.board.W, s.board.H]];
      var myElig = s.units.filter(function (u) { return u.p === s.p && eligibleScoringUnit(u); });
      var qCount = qRects.filter(function (qr) {
        return myElig.some(function (u) {
          return u.models.every(function (m) {
            return m.placed === false || (modelWhollyInRect(m, qr) && Math.hypot(m.x - midX, m.y - midY) - modelRadius(m) > 6 - 1e-6);
          });
        });
      }).length;
      return {
        vp: s.isFixed ? (qCount >= 4 ? 4 : qCount >= 3 ? 2 : 0) : (qCount >= 4 ? 5 : qCount >= 3 ? 3 : 0),
        d: 'Presence in ' + qCount + '/4 table quarters (>6" from centre). Needs 3 (' + (s.isFixed ? '2' : '3') + ' VP) or 4 (' + (s.isFixed ? '4' : '5') + ' VP).'
      };
    },
    no_prisoners: function (s) {
      var k = s.ev.filter(function (e) { return e.o !== s.p && e.dead; }).length;
      return { vp: Math.min(5, k * 2), d: k + ' enemy unit(s) destroyed this turn (2 VP each, max 5 VP).' };
    },
    overwhelming_force: function (s) {
      var k = s.ev.filter(function (e) { return e.o !== s.p && e.dead && e.startOnObj; }).length;
      return { vp: Math.min(5, k * 3), d: k + ' enemy unit(s) that started the turn on an Objective destroyed (3 VP each, max 5 VP).' };
    },
    secure_nml: function (s) {
      var held = s.cls.nmlIndices.filter(function (i) { return s.cc[i] && s.cc[i].h === s.p; }).length;
      return { vp: held >= 2 ? 5 : 0, d: 'Controls ' + held + " No Man's Land objective(s) (needs 2+ at end of your turn for 5 VP)." };
    },
    forward_position: function (s) {
      var pool = s.cls.expansionIndices.slice();
      if (s.cls.oppHomeIdx >= 0 && pool.indexOf(s.cls.oppHomeIdx) < 0) pool.push(s.cls.oppHomeIdx);
      var req = Math.min(2, Math.max(1, pool.length));
      var held = pool.filter(function (i) { return s.cc[i] && s.cc[i].h === s.p; }).length;
      return {
        vp: (s.round >= 2 && held >= req) ? 5 : 0,
        d: 'Controls ' + held + '/' + req + ' required Forward/Expansion/Enemy-Home objectives (excludes Centre & your Home; Round 2+ for 5 VP).'
      };
    },
    defend_stronghold: function (s) {
      var ownZ = getZoneRect(s.mapId, s.p, s.board);
      var holdsHome = s.cls.ownHomeIdx >= 0 && s.cc[s.cls.ownHomeIdx] && s.cc[s.cls.ownHomeIdx].h === s.p;
      var enemyInDZ = s.units.some(function (u) {
        return u.p !== s.p && u.status === 'placed' && placedOf(u).some(function (m) { return modelTouchesRect(m, ownZ); });
      });
      return {
        vp: (s.round >= 2 && holdsHome) ? (3 + (enemyInDZ ? 0 : 2)) : 0,
        d: (s.round < 2 ? 'Scores from Round 2+ (end of opponent turn): ' : "End of opponent's turn: ") +
          (holdsHome ? 'Home Objective controlled (3 VP)' : 'Home Objective NOT controlled') +
          (holdsHome && !enemyInDZ ? ' + DZ clear of enemies (+2 VP)!' : (enemyInDZ ? ' (enemies inside your DZ).' : '.'))
      };
    },
    centre_ground: function (s) {
      var bCen = { x: s.board.W / 2, y: s.board.H / 2 };
      var nearCen = function (u, lim) { return placedOf(u).some(function (m) { return Math.hypot(m.x - bCen.x, m.y - bCen.y) - modelRadius(m) <= lim + 1e-6; }); };
      var my3 = s.units.some(function (u) { return u.p === s.p && eligibleScoringUnit(u) && nearCen(u, 3); });
      var en3 = s.units.some(function (u) { return u.p !== s.p && u.status === 'placed' && !/Aircraft/i.test(u.kw || '') && nearCen(u, 3); });
      var en6 = s.units.some(function (u) { return u.p !== s.p && u.status === 'placed' && !/Aircraft/i.test(u.kw || '') && nearCen(u, 6); });
      return {
        vp: my3 ? (!en6 ? 5 : (!en3 ? 3 : 0)) : 0,
        d: my3
          ? (!en6 ? 'Friendly unit within 3" of centre & no enemies within 6" -> 5 VP.' : (!en3 ? 'Friendly unit within 3" of centre & no enemies within 3" -> 3 VP.' : 'Enemy unit within 3" of centre blocks Centre Ground.'))
          : 'Move a friendly non-Battle-shocked unit within 3" of battlefield centre (' + bCen.x + ', ' + bCen.y + ').'
      };
    },
    display_of_might: function (s) {
      var myN = s.units.filter(function (u) { return u.p === s.p && eligibleScoringUnit(u) && isUnitWhollyInNML(u, s.mapId, s.board); }).length;
      var enN = s.units.filter(function (u) { return u.p !== s.p && eligibleScoringUnit(u) && isUnitWhollyInNML(u, s.mapId, s.board); }).length;
      return {
        vp: myN > enN ? (s.isOppTurn ? 5 : 2) : 0,
        d: 'Units wholly in NML: You ' + myN + ' vs Opponent ' + enN + ' (' + (s.isOppTurn ? "end of opponent's turn = 5 VP" : 'end of your turn = 2 VP, or hold for 5 VP on opponent turn') + ').'
      };
    },
    behind_enemy_lines: function (s) {
      var oppZ = getZoneRect(s.mapId, 1 - s.p, s.board);
      var cnt = s.units.filter(function (u) {
        return u.p === s.p && eligibleScoringUnit(u) && u.models.every(function (m) { return m.placed === false || modelWhollyInRect(m, oppZ); });
      }).length;
      return { vp: (s.round >= 2 && cnt > 0) ? Math.min(5, cnt * 3) : 0, d: cnt + " friendly unit(s) wholly within opponent's Deployment Zone (3 VP each, max 5 VP; Round 2+)." };
    },
    outflank: function (s) {
      var nearL = [], nearR = [], nearB = [], nearT = [], anyOut = [];
      s.units.filter(function (u) { return u.p === s.p && eligibleScoringUnit(u); }).forEach(function (u) {
        var outT = isUnitWhollyOutsideTerritory(u, s.p, s.mapId, s.board), ms = placedOf(u);
        var l = ms.some(function (m) { return m.x - modelRadius(m) <= 6 + 1e-6; });
        var r = ms.some(function (m) { return s.board.W - (m.x + modelRadius(m)) <= 6 + 1e-6; });
        var b = ms.some(function (m) { return m.y - modelRadius(m) <= 6 + 1e-6; });
        var t = ms.some(function (m) { return s.board.H - (m.y + modelRadius(m)) <= 6 + 1e-6; });
        if (l) nearL.push({ id: u.id, out: outT });
        if (r) nearR.push({ id: u.id, out: outT });
        if (b) nearB.push({ id: u.id, out: outT });
        if (t) nearT.push({ id: u.id, out: outT });
        if ((l || r || b || t) && outT) anyOut.push(u.id);
      });
      var oppPair = function (A, B) { return A.some(function (a) { return B.some(function (b) { return a.id !== b.id && (a.out || b.out); }); }); };
      if (oppPair(nearL, nearR) || oppPair(nearB, nearT)) return { vp: 5, d: '2+ units within 6" of opposite battlefield edges (1+ outside your territory) -> 5 VP.' };
      if (anyOut.length > 0) return { vp: 3, d: '1+ unit within 6" of a battlefield edge outside your territory -> 3 VP (opposite edges = 5 VP).' };
      return { vp: 0, d: 'Place 1+ unit within 6" of a board edge outside your territory (3 VP), or 2+ on opposite edges (5 VP).' };
    },
    tempting_target: function (s) {
      var idx = s.pDeck.temptingObj != null ? s.pDeck.temptingObj : autoPickTemptingObj(s.p, s.ctx);
      var holds = !!(s.objs[idx] && s.cc[idx] && s.cc[idx].h === s.p);
      return { vp: holds ? 5 : 0, d: 'Tempting Target: Objective ' + (idx + 1) + ' (' + (holds ? 'CONTROLLED -> 5 VP!' : 'control at end of your turn for 5 VP') + ').' };
    },
    burden_of_trust: function (s) {
      var M = maps(), guards = s.pDeck.burdenGuards || {}, kept = 0;
      var keys = Object.keys(guards);
      keys.forEach(function (kIdx) {
        var oIdx = +kIdx, o = s.objs[oIdx];
        if (!o || !s.cc[oIdx] || s.cc[oIdx].h !== s.p) return;
        var gu = s.units.find(function (z) { return z.id === guards[kIdx] && z.p === s.p && z.status === 'placed'; });
        if (gu && placedOf(gu).some(function (m) { return M.objIn && M.objIn(m, o, s.terrain); })) kept++;
      });
      var names = keys.map(function (kIdx) {
        var gu = s.units.find(function (z) { return z.id === guards[kIdx]; });
        return 'Obj ' + (+kIdx + 1) + (gu ? ' (' + gu.label + ')' : '');
      });
      return {
        vp: Math.min(5, kept * 2),
        d: (names.length ? 'Guarding: ' + names.join(', ') + '. ' : 'Units on controlled objectives guard them. ') + "Scores at end of opponent's turn: 2 VP per guarded objective kept (max 5 VP)."
      };
    },
    beacon: function (s) {
      var bu = s.pDeck.beaconUid ? s.units.find(function (z) { return z.id === s.pDeck.beaconUid; }) : null;
      if (!bu || bu.status === 'destroyed' || !(bu.models && bu.models.length)) {
        return { vp: 0, d: 'Beacon unit ' + (bu ? '(' + bu.label + ') was destroyed' : 'not on battlefield') + ' — discard at End of Turn for +1 CP.' };
      }
      var outT = isUnitWhollyOutsideTerritory(bu, s.p, s.mapId, s.board);
      var outDZ = isUnitWhollyOutsideDZ(bu, s.p, s.mapId, s.board);
      return {
        vp: outT ? 5 : (outDZ ? 3 : 0),
        d: 'Beacon unit: ' + bu.label + ' — ' +
          (outT ? "outside your territory (5 VP at end of opponent's turn!)" :
           outDZ ? "outside your DZ (3 VP at end of opponent's turn; push outside territory for 5 VP)" :
           'currently inside your DZ (move outside DZ for 3 VP or outside territory for 5 VP).')
      };
    },
    d: function (s) {
      var M = maps(), cleansed = [];
      s.units.forEach(function (u) {
        if (u.p !== s.p || !u.cl || u.status !== 'placed') return;
        if (u.clObj != null) {
          if (u.clObj !== s.cls.ownHomeIdx && s.cc[u.clObj] && s.cc[u.clObj].h === s.p && cleansed.indexOf(u.clObj) < 0) cleansed.push(u.clObj);
        } else {
          s.objs.forEach(function (o, idx) {
            if (idx !== s.cls.ownHomeIdx && s.cc[idx] && s.cc[idx].h === s.p && cleansed.indexOf(idx) < 0 &&
                placedOf(u).some(function (m) { return M.objIn && M.objIn(m, o, s.terrain); })) cleansed.push(idx);
          });
        }
      });
      return {
        vp: cleansed.length >= 2 ? 5 : cleansed.length === 1 ? 2 : 0,
        d: cleansed.length + ' non-home controlled objective(s) cleansed this turn (1 = 2 VP, 2+ = 5 VP).'
      };
    },
    plunder: function (s) {
      var ok = s.pDeck.plunderedTurn === s.tNoVal && s.units.some(function (u) { return u.p === s.p && u.plundered && u.status === 'placed'; });
      return {
        vp: ok ? 5 : 0,
        d: ok ? 'Terrain feature outside your territory plundered this turn -> 5 VP!' : 'Shooting Phase Action: select 1 unit inside Ruins/Crater outside your territory to Plunder (5 VP).'
      };
    }
  };

  function evaluateCardForPlayer(cardId, p, ctx) {
    var def = CARD_BY_ID[cardId];
    if (!def) return null;

    var bt = (ctx && ctx.bt) || { round: 1, idx: 0, ph: 0 }, round = bt.round || 1;
    var tNoVal = R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0);
    var activeTurnPlayer = ctx && ctx.turnOwner != null ? ctx.turnOwner : ((ctx && ctx.ap != null) ? ctx.ap : p);
    var isOwnTurn = activeTurnPlayer === p, isOppTurn = activeTurnPlayer === (1 - p);
    var pDeck = ((ctx && ctx.dk) || [{}, {}])[p] || {}, isFixed = pDeck.mode === 'fixed';
    var vpArr = (ctx && ctx.vp) || [[0, 0], [0, 0]];
    var curSecVp = (vpArr[p] && vpArr[p][1]) || 0;
    var alreadyScored = !!(pDeck.scoredTurnKey && pDeck.scoredTurnKey[cardId + ':' + tNoVal]);
    var canScoreTiming = def.when === 'either' || (def.when === 'own' ? isOwnTurn : (isOppTurn || (round === 5 && bt.idx === 1)));

    var terrain = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [] };
    var evalFn = CARD_EVAL[cardId];
    var res = evalFn ? evalFn({
      p: p, ctx: ctx, units: (ctx && ctx.units) || [], ev: (ctx && ctx.ev) || [],
      board: (ctx && ctx.board) || { W: 44, H: 44 }, mapId: (ctx && ctx.cfg && ctx.cfg.map) || 'dow',
      terrain: terrain, objs: terrain.obj || [], round: round, tNoVal: tNoVal,
      isOwnTurn: isOwnTurn, isOppTurn: isOppTurn, pDeck: pDeck, isFixed: isFixed,
      cc: computeCtrl(ctx), cls: classifyObjectives(ctx, p)
    }) : { vp: 0, d: def.summary };

    var cappedVp = (!alreadyScored && canScoreTiming) ? capSecondaryVp(pDeck, curSecVp, round, cardId, res.vp) : 0;
    return {
      k: def.k, n: def.n, v: def.v, d: res.d,
      when: def.when, whenLabel: def.whenLabel, fixedOk: def.fixedOk, isFixed: isFixed,
      rawVp: res.vp, previewVp: capSecondaryVp(pDeck, curSecVp, round, cardId, res.vp),
      canScoreNow: canScoreTiming && !alreadyScored && cappedVp > 0,
      vp: canScoreTiming && !alreadyScored ? cappedVp : 0
    };
  }

  function secRows(ctx) {
    var p = ctx && ctx.secPlayer != null ? ctx.secPlayer : ((ctx && ctx.ap != null) ? ctx.ap : 0);
    var units = (ctx && ctx.units) || [], pDeck = ((ctx && ctx.dk) || [{}, {}])[p] || {};
    var hand = Array.isArray(pDeck.hand) ? pDeck.hand : [], onlyHand = !!(ctx && ctx.onlyHand);
    var bt = (ctx && ctx.bt) || { round: 1, idx: 0 };
    var vpArr = (ctx && ctx.vp) || [[0, 0], [0, 0]];
    var bucket = getSecCacheBucket(units);
    var burdenSig = Object.keys(pDeck.burdenGuards || {}).sort().map(function (gk) {
      return gk + ':' + (pDeck.burdenGuards[gk] || '');
    }).join(',');
    var cleanseSig = units.filter(function (u) { return u && u.p === p && (u.cl || u.plundered); })
      .map(function (u) { return u.id + ':' + (u.clObj != null ? u.clObj : '') + ':' + (u.plundered ? 1 : 0); }).join(',');
    var rKey = [
      p, ctx && ctx.turnOwner != null ? ctx.turnOwner : ((ctx && ctx.ap != null) ? ctx.ap : p),
      R.tNo ? R.tNo(ctx) : ((ctx && ctx.tNo) || 0), bt.round, bt.idx, onlyHand ? 1 : 0,
      hand.join(','), ((ctx && ctx.ev) || []).length, ((ctx && ctx.stk) || []).join(','),
      (vpArr[p] && vpArr[p][1]) || 0, (pDeck.scoredByRound && pDeck.scoredByRound[bt.round]) || 0,
      pDeck.temptingObj != null ? pDeck.temptingObj : 'n', pDeck.beaconUid || 'n',
      pDeck.plunderedTurn != null ? pDeck.plunderedTurn : 'n',
      burdenSig, cleanseSig
    ].join('|');

    if (bucket && bucket.rows[rKey]) return bucket.rows[rKey];
    var cards = onlyHand ? hand.map(function (k) { return CARD_BY_ID[k]; }).filter(Boolean) : SEC_CARDS_11E;
    var res = cards.map(function (c) { return evaluateCardForPlayer(c.k, p, ctx); }).filter(Boolean);
    if (bucket) bucket.rows[rKey] = res;
    return res;
  }

  var api = {
    SEC_CARDS_11E: SEC_CARDS_11E, CARD_BY_ID: CARD_BY_ID, ALL_SEC_IDS: ALL_SEC_IDS, FIXED_SEC_IDS: FIXED_SEC_IDS,
    initSecondaryDeck: initSecondaryDeck, drawSecondaries11e: drawSecondaries11e, drawUp: drawUp,
    commandRedraw11e: commandRedraw11e, capSecondaryVp: capSecondaryVp,
    canPerformAction11e: canPerformAction11e, eligibleCleanseObjectives11e: eligibleCleanseObjectives11e,
    eligiblePlunderFeatures11e: eligiblePlunderFeatures11e,
    eligibleTemptingObjectives11e: eligibleTemptingObjectives11e,
    eligibleBeaconUnits11e: eligibleBeaconUnits11e, beaconUnitStatus11e: beaconUnitStatus11e,
    eligibleBurdenGuardsByObj11e: eligibleBurdenGuardsByObj11e,
    autoPickTemptingObj: autoPickTemptingObj, autoPickBeaconUnit: autoPickBeaconUnit,
    assignBurdenGuards11e: assignBurdenGuards11e,
    classifyObjectives: classifyObjectives, isPointInOwnTerritory: isPointInOwnTerritory,
    evaluateCardForPlayer: evaluateCardForPlayer, secRows: secRows
  };

  WH.secondaries = api;
  Object.assign(WH.rules, api);
})(typeof globalThis !== 'undefined' ? globalThis : window);
