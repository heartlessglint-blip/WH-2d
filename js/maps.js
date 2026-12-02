// js/maps.js
// Warhammer 40,000 (11th Edition) — Official Battlefield Dimensions, Deployment Maps & Chapter Approved Terrain Layouts
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var DEFAULT_OBJ_MARKER_RADIUS = 0.7874;
  var DEFAULT_CONTROL_RANGE = 3.0;

  function geo() { return WH.geometry || {}; }

  function objMarkerRadius() {
    var G = geo();
    return G.OBJ_MARKER_RADIUS != null ? G.OBJ_MARKER_RADIUS : DEFAULT_OBJ_MARKER_RADIUS;
  }

  function regMap(id, def) {
    return WH.registerMap
      ? WH.registerMap(id, def)
      : ((WH.maps = WH.maps || {})[id] = Object.assign({ id: id }, def));
  }

  function regObjType(id, def) {
    return WH.registerObjectiveType
      ? WH.registerObjectiveType(id, def)
      : ((WH.objectiveTypes = WH.objectiveTypes || {})[id] = Object.assign({ id: id }, def));
  }

  /* ---- 1. Official 11th Edition Battlefield Tiers ---- */

  var BOARD_TIERS = {
    500:  { points: 500,  W: 44, H: 30, dp: 1, label: '500 pts — Combat Patrol (44" \u00d7 30", 1 DP)' },
    1000: { points: 1000, W: 44, H: 60, dp: 2, label: '1000 pts — Incursion (44" \u00d7 60", 2 DP)' },
    2000: { points: 2000, W: 44, H: 60, dp: 3, label: '2000 pts — Strike Force (44" \u00d7 60", 3 DP)' }
  };

  if (WH.data) WH.data.boardTiers = BOARD_TIERS;

  function boardForPoints(points) {
    return Object.assign({}, BOARD_TIERS[+points] || BOARD_TIERS[1000]);
  }

  function normBoard(board) {
    if (typeof board === 'number') return boardForPoints(board);
    return {
      W: board && board.W != null ? board.W : BOARD_TIERS[1000].W,
      H: board && board.H != null ? board.H : BOARD_TIERS[1000].H
    };
  }

  function normTerrain(terrain) {
    if (WH.normTerrain) return WH.normTerrain(terrain);
    if (!terrain) return { obj: [], ruin: [], crater: [], wall: [], tunnel: [] };
    return {
      obj: Array.isArray(terrain.obj) ? terrain.obj : [],
      ruin: Array.isArray(terrain.ruin) ? terrain.ruin : [],
      crater: Array.isArray(terrain.crater) ? terrain.crater : (Array.isArray(terrain.cra) ? terrain.cra : []),
      wall: Array.isArray(terrain.wall) ? terrain.wall : [].concat(terrain.wallx || [], terrain.wally || [], terrain.lwall || []),
      tunnel: Array.isArray(terrain.tunnel) ? terrain.tunnel : []
    };
  }

  function toTerrain(layout) {
    var T = normTerrain(layout), copy = {};
    Object.keys(T).forEach(function (k) {
      copy[k] = Array.isArray(T[k]) ? T[k].slice() : T[k];
    });
    return copy;
  }

  function depthShortEdge(board) {
    var B = normBoard(board);
    return B.H >= 60 ? 18 : Math.max(8, Math.round(B.H * 0.30));
  }

  function depthLongEdge(board) {
    var B = normBoard(board);
    return B.H >= 60 ? 12 : Math.max(9, Math.round(B.W * 0.25));
  }

  function depthForward(board) {
    var B = normBoard(board);
    return B.H >= 60 ? 15 : Math.max(8, Math.round(B.H * 0.30));
  }

  /* ---- 2. Chapter Approved 180-Degree Symmetric Terrain & 5-Objective Generator ---- */

  function generateChapterApprovedTerrain(opts, board) {
    var B = normBoard(board);
    var longEdgeZones = !!(opts && opts.longEdgeZones);
    var r5 = function (v) { return Math.round(v * 2) / 2; };

    var Lc = longEdgeZones ? B.H : B.W;
    var Ld = longEdgeZones ? B.W : B.H;
    var Z = opts && opts.zoneDepth != null ? opts.zoneDepth : (longEdgeZones ? depthLongEdge(B) : depthShortEdge(B));
    var isCompact = B.H < 45;
    var wallThick = 1.25;
    var minCorridor = isCompact ? 4.25 : 5.5;
    var objClearance = 3.5;
    var g = 0;

    var expShift = isCompact ? 0 : (longEdgeZones ? 3.0 : 2.5);
    var objLocal = [
      { a: r5(Lc * 0.50), d: r5(Ld - Z * 0.50) },
      { a: r5(Lc * 0.50), d: r5(Z * 0.50) },
      { a: r5(Lc * 0.20), d: r5(Ld * 0.50 - expShift) },
      { a: r5(Lc * 0.50), d: r5(Ld * 0.50) },
      { a: r5(Lc * 0.80), d: r5(Ld * 0.50 + expShift) }
    ];

    var toBoardPt = function (pt) { return longEdgeZones ? { x: pt.d, y: pt.a } : { x: pt.a, y: pt.d }; };
    var toBoardRect = function (r) {
      return longEdgeZones
        ? { x0: r.d0, x1: r.d1, y0: r.a0, y1: r.a1 }
        : { x0: r.a0, x1: r.a1, y0: r.d0, y1: r.d1 };
    };
    var rotLocalRect = function (r) {
      return { a0: r5(Lc - r.a1), a1: r5(Lc - r.a0), d0: r5(Ld - r.d1), d1: r5(Ld - r.d0) };
    };
    var rectsTooClose = function (p, q, gap) {
      return !(p.a1 + gap <= q.a0 || q.a1 + gap <= p.a0 || p.d1 + gap <= q.d0 || q.d1 + gap <= p.d0);
    };

    var placedFootprints = [];
    var isLegalFootprint = function (r) {
      if (r.a0 < 1.0 || r.a1 > Lc - 1.0 || r.d0 < 1.0 || r.d1 > Ld - 1.0) return false;
      if ((r.d0 < Z - 0.25 && r.d1 > Z + 0.25) || (r.d0 < Ld - Z - 0.25 && r.d1 > Ld - Z + 0.25)) return false;
      return objLocal.every(function (o) {
        return Math.hypot(Math.max(r.a0 - o.a, 0, o.a - r.a1), Math.max(r.d0 - o.d, 0, o.d - r.d1)) >= objClearance;
      });
    };

    var buildRuinBundle = function (c, sa, sd, orient) {
      var fp = { a0: r5(c.a - sa / 2), a1: r5(c.a + sa / 2), d0: r5(c.d - sd / 2), d1: r5(c.d + sd / 2) };
      var wa0 = fp.a0 + 0.5, wa1 = fp.a1 - 0.5, wd0 = fp.d0 + 0.5, wd1 = fp.d1 - 0.5;
      var legA = Math.min(wa1 - wa0, Math.max(3.0, r5((wa1 - wa0) * 0.78)));
      var legD = Math.min(wd1 - wd0, Math.max(2.5, r5((wd1 - wd0) * 0.78)));
      var fromL = orient[1] === 'l', fromB = orient[0] === 'b';

      var bar = {
        a0: fromL ? wa0 : wa1 - legA, a1: fromL ? wa0 + legA : wa1,
        d0: fromB ? wd0 : wd1 - wallThick, d1: fromB ? wd0 + wallThick : wd1
      };
      var post = {
        a0: fromL ? wa0 : wa1 - wallThick, a1: fromL ? wa0 + wallThick : wa1,
        d0: fromB ? wd0 : wd1 - legD, d1: fromB ? wd0 + legD : wd1
      };
      return {
        fp: fp,
        walls: [bar, post].filter(function (w) { return w.a1 > w.a0 + 0.4 && w.d1 > w.d0 + 0.4; })
      };
    };

    var offsets = [];
    for (var da = -7; da <= 7; da += 0.5) {
      for (var dd = -7; dd <= 7; dd += 0.5) offsets.push([da, dd, Math.hypot(da, dd)]);
    }
    offsets.sort(function (x, y) { return x[2] - y[2]; });

    var out = { ruin: [], cra: [], lwall: [], wallx: [], wally: [] };
    var specs = isCompact
      ? [
          { kind: 'ruinL', fa: 0.34, fd: 0.40, sizes: [[8, 4.5], [7, 4]], orient: 'tr' },
          { kind: 'ruinL', fa: 0.72, fd: 0.34, sizes: [[7, 4], [6, 3.5]], orient: 'tl' },
          { kind: 'crater', fa: 0.22, fd: 0.22, sizes: [[4.5, 4.5], [4, 4]] },
          { kind: 'ruinL', fa: 0.80, fd: 0.16, sizes: [[6, 3.5], [5, 3]], orient: 'bl' }
        ]
      : [
          { kind: 'ruinL', fa: 0.33, fd: 0.41, sizes: [[11, 5.5], [10, 5], [9, 4.5]], orient: 'tr' },
          { kind: 'ruinL', fa: 0.73, fd: 0.37, sizes: [[10, 5], [9, 4.5], [8, 4]], orient: 'tl' },
          { kind: 'ruinL', fa: 0.20, fd: 0.28, sizes: [[8, 4.5], [7, 4], [6, 4]], orient: 'tr' },
          { kind: 'crater', fa: 0.50, fd: 0.24, sizes: [[4.5, 4.5], [4.0, 4.0], [3.5, 3.5]] },
          { kind: 'ruinL', fa: 0.80, fd: 0.13, sizes: [[6.5, 4], [6, 4], [5, 3.5]], orient: 'bl' },
          { kind: 'wall',   fa: 0.18, fd: 0.15, sizes: [[5.5, wallThick], [4.5, wallThick]] }
        ];

    specs.forEach(function (sp) {
      var placedPair = false;
      for (var si = 0; si < sp.sizes.length && !placedPair; si++) {
        var sa = sp.sizes[si][0], sd = sp.sizes[si][1];
        var c0 = { a: r5(sp.fa * Lc), d: r5(sp.fd * Ld) };

        for (var oi = 0; oi < offsets.length; oi++) {
          var c = { a: r5(c0.a + offsets[oi][0]), d: r5(c0.d + offsets[oi][1]) };
          var fp1 = { a0: r5(c.a - sa / 2), a1: r5(c.a + sa / 2), d0: r5(c.d - sd / 2), d1: r5(c.d + sd / 2) };
          var fp2 = rotLocalRect(fp1);

          if (!isLegalFootprint(fp1) || !isLegalFootprint(fp2)) continue;
          if (rectsTooClose(fp1, fp2, minCorridor)) continue;
          if (placedFootprints.some(function (pf) {
            return rectsTooClose(fp1, pf, minCorridor) || rectsTooClose(fp2, pf, minCorridor);
          })) continue;

          placedFootprints.push(fp1, fp2);
          var id1 = ++g, id2 = ++g;

          if (sp.kind === 'ruinL') {
            var b1 = buildRuinBundle(c, sa, sd, sp.orient);
            out.ruin.push(Object.assign({}, toBoardRect(fp1), { g: id1 }), Object.assign({}, toBoardRect(fp2), { g: id2 }));
            b1.walls.forEach(function (wr) { out.lwall.push(Object.assign({}, toBoardRect(wr), { g: id1 })); });
            b1.walls.map(rotLocalRect).forEach(function (wr) { out.lwall.push(Object.assign({}, toBoardRect(wr), { g: id2 })); });
          } else if (sp.kind === 'crater') {
            out.cra.push(Object.assign({}, toBoardRect(fp1), { g: id1 }), Object.assign({}, toBoardRect(fp2), { g: id2 }));
          } else {
            [[fp1, id1], [fp2, id2]].forEach(function (pair) {
              var br = toBoardRect(pair[0]);
              out[(br.x1 - br.x0) >= (br.y1 - br.y0) ? 'wallx' : 'wally'].push(Object.assign({}, br, { g: pair[1] }));
            });
          }
          placedPair = true;
          break;
        }
      }
    });

    return {
      obj: objLocal.map(toBoardPt),
      ruin: out.ruin,
      cra: out.cra,
      lwall: out.lwall,
      wallx: out.wallx,
      wally: out.wally,
      gid: g,
      last: null
    };
  }

  /* ---- 3. Official 11th Edition Deployment Maps ---- */

  function defineStripMap(id, name, longEdge, depthFn, passZoneDepth) {
    regMap(id, {
      name: name,
      describe: function (board) {
        var B = normBoard(board), z = depthFn(B);
        var gap = (longEdge ? B.W : B.H) - 2 * z;
        return name + ' (' + (longEdge ? 'Long' : 'Short') + ' edges, ' + z + '" deep, ' + gap + '" gap)';
      },
      zoneRect: function (p, board) {
        var B = normBoard(board), z = depthFn(B);
        return longEdge
          ? (p === 0 ? [B.W - z, 0, B.W, B.H] : [0, 0, z, B.H])
          : (p === 0 ? [0, B.H - z, B.W, B.H] : [0, 0, B.W, z]);
      },
      inZone: function (p, x, y, board) {
        var B = normBoard(board), z = depthFn(B);
        return longEdge
          ? (p === 0 ? x > B.W - z : x < z)
          : (p === 0 ? y > B.H - z : y < z);
      },
      generateDefaultTerrain: function (board) {
        var opts = { longEdgeZones: longEdge };
        if (passZoneDepth) opts.zoneDepth = depthFn(board);
        return generateChapterApprovedTerrain(opts, board);
      }
    });
  }

  defineStripMap('han', 'Hammer and Anvil', false, depthShortEdge, false);
  defineStripMap('dow', 'Dawn of War', true, depthLongEdge, false);
  defineStripMap('fwd', 'Clash of Patrols', false, depthForward, true);

  /* ---- 4. Objective Types & Control (11th Edition 14.01) ---- */

  function inRectCheck(p, r) {
    var G = geo();
    return G.inRect
      ? G.inRect(p, r)
      : !!(p && r && p.x >= r.x0 - 1e-9 && p.x <= r.x1 + 1e-9 && p.y >= r.y0 - 1e-9 && p.y <= r.y1 + 1e-9);
  }

  function terrainGroupAt(o, arr) {
    if (!o || !Array.isArray(arr) || !arr.length) return null;
    var hit = arr.find(function (r) { return inRectCheck({ x: o.x, y: o.y }, r); });
    if (!hit) return null;
    return hit.g != null ? arr.filter(function (r) { return r.g === hit.g; }) : [hit];
  }

  regObjType('terrain-footprint', {
    name: 'Terrain Objective',
    priority: 10,
    getFootprint: function (o, terrain) {
      var T = normTerrain(terrain);
      return terrainGroupAt(o, T.ruin) || terrainGroupAt(o, T.crater);
    },
    matches: function (o, terrain) {
      return (!o || !o.type || o.type === 'terrain-footprint') && !!this.getFootprint(o, terrain);
    },
    isModelInRange: function (m, o, opts) {
      var group = this.getFootprint(o, opts && opts.terrain);
      return !!group && group.some(function (r) { return inRectCheck(m, r); });
    }
  });

  regObjType('standard-40mm', {
    name: 'Standard 40mm Objective Marker',
    priority: 0,
    markerRadius: DEFAULT_OBJ_MARKER_RADIUS,
    controlRange: DEFAULT_CONTROL_RANGE,
    matches: function () { return true; },
    isModelInRange: function (m, o, opts) {
      var G = geo();
      var range = opts && opts.range != null ? opts.range : this.controlRange;
      var target = { x: o.x, y: o.y, r: (o && o.radius != null) ? o.radius : objMarkerRadius() };
      var d = G.shapeD ? G.shapeD(m, target) : Math.max(0, Math.hypot(m.x - target.x, m.y - target.y) - ((m && m.r) || 0.7) - target.r);
      return d <= range + 1e-9;
    }
  });

  function resolveObjectiveType(o, terrain) {
    var types = WH.objectiveTypes || {};
    if (o && o.type && types[o.type]) return types[o.type];
    var ordered = Object.keys(types).map(function (id) { return types[id]; })
      .sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
    for (var i = 0; i < ordered.length; i++) {
      if (typeof ordered[i].matches === 'function' && ordered[i].matches(o, terrain)) return ordered[i];
    }
    return types['standard-40mm'];
  }

  function isTerrainObjective(o, terrain) {
    var def = resolveObjectiveType(o, terrain);
    return !!(def && def.id === 'terrain-footprint');
  }

  function objIn(m, o, rangeOrTerrain, ruinsArg, cratersArg) {
    if (!m || !o) return false;
    var range = DEFAULT_CONTROL_RANGE, T;
    if (typeof rangeOrTerrain === 'number') {
      range = rangeOrTerrain;
      T = Array.isArray(ruinsArg) || Array.isArray(cratersArg)
        ? { obj: [], ruin: ruinsArg || [], crater: cratersArg || [], wall: [] }
        : normTerrain(ruinsArg);
    } else if (rangeOrTerrain && typeof rangeOrTerrain === 'object') {
      T = normTerrain(rangeOrTerrain);
      if (typeof ruinsArg === 'number') range = ruinsArg;
    } else {
      T = normTerrain(null);
    }
    var objType = resolveObjectiveType(o, T);
    return !!(objType && typeof objType.isModelInRange === 'function' && objType.isModelInRange(m, o, { range: range, terrain: T }));
  }

  function defaultOcOfModel(u, m, ctx) {
    if (!u || u.bs) return 0;
    if (WH.rules && typeof WH.rules.ocU === 'function') return WH.rules.ocU(u, m, ctx);
    var match = /OC(\d+)/.exec((m && m.ld ? u.lst : u.stats) || '');
    return (match ? +match[1] : 1) + (u.vex && !(m && m.ld) ? 1 : 0);
  }

  function computeObjectiveControl(unitsOrOpts, objectivesArg, terrainArg, stickyArg, ocOfModelArg, ctxArg) {
    var opts = Array.isArray(unitsOrOpts)
      ? { units: unitsOrOpts, objectives: objectivesArg, terrain: terrainArg, sticky: stickyArg, ocOfModel: ocOfModelArg, ctx: ctxArg }
      : (unitsOrOpts || {});

    var units = Array.isArray(opts.units) ? opts.units : [];
    var T = normTerrain(opts.terrain);
    var objectives = Array.isArray(opts.objectives) ? opts.objectives : T.obj;
    var sticky = Array.isArray(opts.sticky) ? opts.sticky : [];
    var ocFn = typeof opts.ocOfModel === 'function' ? opts.ocOfModel : defaultOcOfModel;
    var range = opts.range != null ? opts.range : DEFAULT_CONTROL_RANGE;

    return objectives.map(function (o, oi) {
      var oc = [0, 0], det = [[], []];
      var objType = resolveObjectiveType(o, T);

      units.forEach(function (u) {
        if (!u || u.status !== 'placed' || (u.p !== 0 && u.p !== 1)) return;
        var ms = (u.models || []).filter(function (m) { return m.placed !== false && objIn(m, o, T, range); });
        if (!ms.length) return;
        var oks = ms.map(function (m) { return u.bs ? 0 : Math.max(0, ocFn(u, m, opts.ctx)); });
        var total = oks.reduce(function (x, y) { return x + y; }, 0);
        if (total > 0) {
          oc[u.p] += total;
          det[u.p].push(
            ms.length + ' model' + (ms.length > 1 ? 's' : '') + ' of ' + (u.label || u.name) +
            ' (' + oks.join(' + ') + ' = ' + total + ' OC)'
          );
        }
      });

      var h0 = oc[0] === oc[1] ? null : (oc[0] > oc[1] ? 0 : 1);
      var so = sticky[oi];
      var h = so != null && h0 !== 1 - so ? so : h0;

      return {
        oc: oc,
        det: det,
        h: h,
        sticky: h !== h0,
        type: objType ? objType.id : 'standard-40mm',
        isTerrainObjective: !!(objType && objType.id === 'terrain-footprint')
      };
    });
  }

  /* ---- 5. Map Dispatch Helpers ---- */

  function getMap(mapId) {
    if (mapId && typeof mapId === 'object') return mapId;
    var M = WH.maps || {};
    return M[mapId] || M.han || M.dow || null;
  }

  function zoneRect(mapId, p, board) {
    var mapDef = getMap(mapId), B = normBoard(board);
    if (mapDef && typeof mapDef.zoneRect === 'function') return mapDef.zoneRect(p, B);
    var z = depthShortEdge(B);
    return p === 0 ? [0, B.H - z, B.W, B.H] : [0, 0, B.W, z];
  }

  function inZone(mapId, p, x, y, board) {
    var mapDef = getMap(mapId), B = normBoard(board);
    if (mapDef && typeof mapDef.inZone === 'function') return mapDef.inZone(p, x, y, B);
    var z = depthShortEdge(B);
    return p === 0 ? y > B.H - z : y < z;
  }

  function generateDefaultTerrain(mapId, board) {
    var mapDef = getMap(mapId), B = normBoard(board);
    return mapDef && typeof mapDef.generateDefaultTerrain === 'function'
      ? mapDef.generateDefaultTerrain(B)
      : generateChapterApprovedTerrain({ longEdgeZones: false }, B);
  }

  function mapLabel(mapId, board) {
    var mapDef = getMap(mapId);
    if (!mapDef) return String(mapId || '');
    return typeof mapDef.describe === 'function' ? mapDef.describe(normBoard(board)) : mapDef.name;
  }

  function listMaps(board) {
    var B = normBoard(board);
    return Object.keys(WH.maps || {}).map(function (id) {
      var m = WH.maps[id];
      return { id: id, name: m.name, label: typeof m.describe === 'function' ? m.describe(B) : m.name };
    });
  }

  Object.assign((WH.mapsAPI = WH.mapsAPI || {}), {
    BOARD_TIERS: BOARD_TIERS,
    OBJ_MARKER_RADIUS: objMarkerRadius(),
    DEFAULT_CONTROL_RANGE: DEFAULT_CONTROL_RANGE,
    boardForPoints: boardForPoints,
    normTerrain: normTerrain,
    ZD: depthShortEdge,
    ZH: depthLongEdge,
    depthShortEdge: depthShortEdge,
    depthLongEdge: depthLongEdge,
    depthForward: depthForward,
    generateChapterApprovedTerrain: generateChapterApprovedTerrain,
    getMap: getMap,
    mapLabel: mapLabel,
    listMaps: listMaps,
    zoneRect: zoneRect,
    inZone: inZone,
    generateDefaultTerrain: generateDefaultTerrain,
    toTerrain: toTerrain,
    terrainGroupAt: terrainGroupAt,
    resolveObjectiveType: resolveObjectiveType,
    isTerrainObjective: isTerrainObjective,
    objIn: objIn,
    computeObjectiveControl: computeObjectiveControl
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
