(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  var DEFAULT_OBJ_MARKER_RADIUS = 0.7874;
  var DEFAULT_CONTROL_RANGE = 3.0;

  /* ---- Live Accessors & Load-Order Safe Registration ---- */

  function geo() {
    return WH.geometry || {};
  }

  function objMarkerRadius() {
    var G = geo();
    return G.OBJ_MARKER_RADIUS != null ? G.OBJ_MARKER_RADIUS : DEFAULT_OBJ_MARKER_RADIUS;
  }

  function registerMapSafe(id, def) {
    if (typeof WH.registerMap === 'function') {
      return WH.registerMap(id, def);
    }
    WH.maps = WH.maps || {};
    WH.maps[id] = Object.assign({ id: id }, def);
    return WH.maps[id];
  }

  function registerObjectiveTypeSafe(id, def) {
    if (typeof WH.registerObjectiveType === 'function') {
      return WH.registerObjectiveType(id, def);
    }
    WH.objectiveTypes = WH.objectiveTypes || {};
    WH.objectiveTypes[id] = Object.assign({ id: id }, def);
    return WH.objectiveTypes[id];
  }

  var BOARD_TIERS = {
    500: { points: 500, W: 30, H: 44, dp: 1, label: '500 pts (board 30 \u00d7 44, 1 DP)' },
    1000: { points: 1000, W: 44, H: 44, dp: 2, label: '1000 pts (board 44 \u00d7 44, 2 DP)' },
    2000: { points: 2000, W: 44, H: 60, dp: 3, label: '2000 pts (board 44 \u00d7 60, 3 DP)' }
  };

  if (WH.data) {
    WH.data.boardTiers = BOARD_TIERS;
  }

  function boardForPoints(points) {
    var tier = BOARD_TIERS[+points] || BOARD_TIERS[1000];
    return {
      points: tier.points,
      W: tier.W,
      H: tier.H,
      dp: tier.dp,
      label: tier.label
    };
  }

  function normBoard(board) {
    if (typeof board === 'number') return boardForPoints(board);
    return {
      W: board && board.W != null ? board.W : BOARD_TIERS[1000].W,
      H: board && board.H != null ? board.H : BOARD_TIERS[1000].H
    };
  }

  function normTerrain(terrain) {
    if (!terrain) return { obj: [], ruin: [], crater: [], wall: [] };
    var walls = Array.isArray(terrain.wall)
      ? terrain.wall
      : []
          .concat(terrain.wallx || [])
          .concat(terrain.wally || [])
          .concat(terrain.lwall || []);
    var out = {
      obj: Array.isArray(terrain.obj) ? terrain.obj : [],
      ruin: Array.isArray(terrain.ruin) ? terrain.ruin : [],
      crater: Array.isArray(terrain.crater)
        ? terrain.crater
        : (Array.isArray(terrain.cra) ? terrain.cra : []),
      wall: walls
    };
    if (WH.terrainTypes) {
      Object.keys(WH.terrainTypes).forEach(function (tid) {
        if (tid !== 'ruin' && tid !== 'wall' && tid !== 'crater' && Array.isArray(terrain[tid])) {
          out[tid] = terrain[tid];
        }
      });
    }
    return out;
  }

  function toTerrain(layout) {
    var T = normTerrain(layout);
    var copy = {
      obj: T.obj.slice(),
      ruin: T.ruin.slice(),
      crater: T.crater.slice(),
      wall: T.wall.slice()
    };
    Object.keys(T).forEach(function (k) {
      if (!copy[k] && Array.isArray(T[k])) {
        copy[k] = T[k].slice();
      }
    });
    return copy;
  }

  function ZD(board) {
    var B = normBoard(board);
    return B.H >= 60 ? 15 : 11;
  }

  function ZH(board) {
    var B = normBoard(board);
    return B.W >= 44 ? 11 : 8;
  }

  /* ---- 180-degree symmetric default terrain & 5-objective generator (pure, no global mutation) ---- */
  function mkDefFor(han, board) {
    var B = normBoard(board);
    var r5 = function (v) { return Math.round(v * 2) / 2; };
    var Lc = han ? B.H : B.W;
    var Ld = han ? B.W : B.H;
    var Z = han ? ZH(B) : ZD(B);
    var T = 1.5;
    var g = 0;

    var objF = [
      [Lc / 2, Ld - Z / 2],
      [Lc / 2, Z / 2],
      [0.2 * Lc, Ld / 2],
      [0.5 * Lc, Ld / 2],
      [0.8 * Lc, Ld / 2]
    ].map(function (pair) {
      var a = pair[0];
      var d = pair[1];
      return han ? { x: r5(d), y: r5(a) } : { x: r5(a), y: r5(d) };
    });

    var toB = function (r) {
      return han
        ? { x0: r.d0, x1: r.d1, y0: r.a0, y1: r.a1 }
        : { x0: r.a0, x1: r.a1, y0: r.d0, y1: r.d1 };
    };
    var objFr = objF.map(function (o) {
      return han ? { a: o.y, d: o.x } : { a: o.x, d: o.y };
    });
    var rotR = function (r) {
      return { a0: Lc - r.a1, a1: Lc - r.a0, d0: Ld - r.d1, d1: Ld - r.d0 };
    };
    var rd = function (o, r) {
      return Math.hypot(
        Math.max(r.a0 - o.a, 0, o.a - r.a1),
        Math.max(r.d0 - o.d, 0, o.d - r.d1)
      );
    };
    var gapOv = function (p, q, m) {
      return !(p.a1 + m <= q.a0 || q.a1 + m <= p.a0 || p.d1 + m <= q.d0 || q.d1 + m <= p.d0);
    };

    var placed = [];
    var legalR = function (r) {
      return (
        r.a0 >= 0.5 &&
        r.a1 <= Lc - 0.5 &&
        r.d0 >= 0.5 &&
        r.d1 <= Ld - 0.5 &&
        (r.d1 <= Z - 0.25 || r.d0 >= Z + 0.25) &&
        (r.d1 <= Ld - Z - 0.25 || r.d0 >= Ld - Z + 0.25) &&
        objFr.every(function (o) { return rd(o, r) >= 3.25; })
      );
    };

    var mkRects = function (type, c, sz, o) {
      if (type === 'L') {
        var la = sz[0];
        var lv = sz[1];
        var sa = o[1] === 'l' ? -1 : 1;
        var sd = o[0] === 'b' ? -1 : 1;
        var A = c.a - (sa * la) / 2;
        var D = c.d - (sd * lv) / 2;
        var rg = function (p, q) { return [Math.min(p, q), Math.max(p, q)]; };
        var va = rg(A, A + sa * T);
        var vd = rg(D, D + sd * lv);
        var ha = rg(A, A + sa * la);
        var hd = rg(D, D + sd * T);
        return [
          { a0: va[0], a1: va[1], d0: vd[0], d1: vd[1] },
          { a0: ha[0], a1: ha[1], d0: hd[0], d1: hd[1] }
        ];
      }
      if (type === 'S') {
        return [{ a0: c.a - sz[0] / 2, a1: c.a + sz[0] / 2, d0: c.d - sz[0] / 2, d1: c.d + sz[0] / 2 }];
      }
      return [{ a0: c.a - sz[0] / 2, a1: c.a + sz[0] / 2, d0: c.d - sz[1] / 2, d1: c.d + sz[1] / 2 }];
    };

    var out = { ruin: [], cra: [], lwall: [], wallx: [], wally: [] };
    var PCS = [
      ['lwall', 'L', 0.35, 0.5, [[6, 6], [5, 5], [4, 4]], 'tr'],
      ['ruin', 'L', 0.25, 0.3, [[6, 6], [5, 5], [4, 4]], 'tr'],
      ['ruin', 'S', 0.7, 0.3, [[4], [3]]],
      ['cra', 'S', 0.5, 0.34, [[4], [3]]],
      ['wall', 'W', 0.3, 0.2, [[6, 1], [5, 1], [4, 1]]],
      ['wall', 'W', 0.12, 0.38, [[1, 6], [1, 5], [1, 4]]],
      ['cra', 'S', 0.85, 0.18, [[4], [3]]]
    ];

    PCS.forEach(function (spec) {
      var k = spec[0];
      var t = spec[1];
      var fa = spec[2];
      var fd = spec[3];
      var szs = spec[4];
      var o = spec[5];
      var done = false;

      for (var si = 0; si < szs.length && !done; si++) {
        var sz = szs[si];
        var c0 = { a: r5(fa * Lc), d: r5(fd * Ld) };
        var cands = [];
        for (var da = -6; da <= 6; da += 0.5) {
          for (var dd = -6; dd <= 6; dd += 0.5) {
            cands.push([da, dd, Math.hypot(da, dd)]);
          }
        }
        cands.sort(function (p, q) { return p[2] - q[2]; });

        for (var ci = 0; ci < cands.length; ci++) {
          var c = { a: c0.a + cands[ci][0], d: c0.d + cands[ci][1] };
          var rs = mkRects(t, c, sz, o);
          var ps = rs.map(rotR);
          var allRects = rs.concat(ps);

          if (!allRects.every(legalR)) continue;
          if (rs.some(function (r) { return ps.some(function (p) { return gapOv(r, p, 0.5); }); })) continue;
          if (allRects.some(function (r) { return placed.some(function (q) { return gapOv(r, q, 0.5); }); })) continue;

          var id1 = ++g;
          var id2 = ++g;
          placed.push.apply(placed, allRects);

          [[rs, id1], [ps, id2]].forEach(function (pair) {
            var arr = pair[0];
            var id = pair[1];
            arr.forEach(function (r) {
              var b = Object.assign({}, toB(r), { g: id });
              var kk = k === 'wall' ? (b.x1 - b.x0 > b.y1 - b.y0 ? 'wallx' : 'wally') : k;
              out[kk].push(b);
            });
          });
          done = true;
          break;
        }
      }
    });

    return {
      obj: objF,
      ruin: out.ruin,
      cra: out.cra,
      lwall: out.lwall,
      wallx: out.wallx,
      wally: out.wally,
      gid: g,
      last: null
    };
  }

  /* ---- Register Default Deployment Maps ---- */

  registerMapSafe('dow', {
    name: 'Dawn of War',
    describe: function (board) {
      var B = normBoard(board);
      var z = ZD(B);
      return 'Dawn of War (A: Y > ' + (B.H - z) + ', B: Y < ' + z + ')';
    },
    zoneRect: function (p, board) {
      var B = normBoard(board);
      var z = ZD(B);
      return p === 0 ? [0, B.H - z, B.W, B.H] : [0, 0, B.W, z];
    },
    inZone: function (p, x, y, board) {
      var B = normBoard(board);
      var z = ZD(B);
      return p === 0 ? y > B.H - z : y < z;
    },
    generateDefaultTerrain: function (board) {
      return mkDefFor(false, board);
    }
  });

  registerMapSafe('han', {
    name: 'Hammer and Anvil',
    describe: function (board) {
      var B = normBoard(board);
      var z = ZH(B);
      return 'Hammer and Anvil (A: X > ' + (B.W - z) + ', B: X < ' + z + ')';
    },
    zoneRect: function (p, board) {
      var B = normBoard(board);
      var z = ZH(B);
      return p === 0 ? [B.W - z, 0, B.W, B.H] : [0, 0, z, B.H];
    },
    inZone: function (p, x, y, board) {
      var B = normBoard(board);
      var z = ZH(B);
      return p === 0 ? x > B.W - z : x < z;
    },
    generateDefaultTerrain: function (board) {
      return mkDefFor(true, board);
    }
  });

  /* ---- Objective Types (11th Edition 14.01 & Rules Appendix) ---- */

  function inRectSafe(p, r) {
    var G = geo();
    if (G.inRect) return G.inRect(p, r);
    if (!p || !r) return false;
    if (p.r != null && p.r > 1e-6) {
      var dx = Math.max(r.x0 - p.x, 0, p.x - r.x1);
      var dy = Math.max(r.y0 - p.y, 0, p.y - r.y1);
      return Math.hypot(dx, dy) < p.r - 1e-6;
    }
    return p.x >= r.x0 - 1e-9 && p.x <= r.x1 + 1e-9 && p.y >= r.y0 - 1e-9 && p.y <= r.y1 + 1e-9;
  }

  function shapeDSafe(a, b) {
    var G = geo();
    if (G.shapeD) return G.shapeD(a, b);
    var ra = (a && a.r) || 0.7;
    var rb = (b && b.r) || 0.7;
    return Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - ra - rb);
  }

  function terrainGroupAt(o, arr) {
    if (!o || !Array.isArray(arr) || !arr.length) return null;
    var hit = arr.find(function (r) {
      return inRectSafe({ x: o.x, y: o.y }, r);
    });
    if (!hit) return null;
    return hit.g != null
      ? arr.filter(function (r) { return r.g === hit.g; })
      : [hit];
  }

  registerObjectiveTypeSafe('terrain-footprint', {
    name: 'Terrain Objective',
    priority: 10,
    getFootprint: function (o, terrain) {
      var T = normTerrain(terrain);
      return terrainGroupAt(o, T.ruin) || terrainGroupAt(o, T.crater);
    },
    matches: function (o, terrain) {
      if (o && o.type && o.type !== 'terrain-footprint') return false;
      return !!this.getFootprint(o, terrain);
    },
    isModelInRange: function (m, o, opts) {
      var group = this.getFootprint(o, opts && opts.terrain);
      if (!group) return false;
      return group.some(function (r) { return inRectSafe(m, r); });
    }
  });

  registerObjectiveTypeSafe('standard-40mm', {
    name: 'Standard 40mm Objective Marker',
    priority: 0,
    markerRadius: DEFAULT_OBJ_MARKER_RADIUS,
    controlRange: DEFAULT_CONTROL_RANGE,
    matches: function () {
      return true;
    },
    isModelInRange: function (m, o, opts) {
      var range = opts && opts.range != null ? opts.range : this.controlRange;
      var radius = (o && o.radius != null) ? o.radius : objMarkerRadius();
      return shapeDSafe(m, { x: o.x, y: o.y, r: radius }) <= range + 1e-9;
    }
  });

  function resolveObjectiveType(o, terrain) {
    var types = WH.objectiveTypes || {};
    if (o && o.type && types[o.type]) return types[o.type];
    var ordered = Object.keys(types)
      .map(function (id) { return types[id]; })
      .sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
    for (var i = 0; i < ordered.length; i++) {
      var def = ordered[i];
      if (typeof def.matches === 'function' && def.matches(o, terrain)) return def;
    }
    return types['standard-40mm'];
  }

  function isTerrainObjective(o, terrain) {
    var def = resolveObjectiveType(o, terrain);
    return !!(def && def.id === 'terrain-footprint');
  }

  /* Supports both objIn(m, o, terrain, range) and legacy objIn(m, o, range, ruins, craters). */
  function objIn(m, o, rangeOrTerrain, ruinsArg, cratersArg) {
    if (!m || !o) return false;
    var range = DEFAULT_CONTROL_RANGE;
    var T;

    if (typeof rangeOrTerrain === 'number') {
      range = rangeOrTerrain;
      T = Array.isArray(ruinsArg) || Array.isArray(cratersArg)
        ? { obj: [], ruin: ruinsArg || [], crater: cratersArg || [], wall: [] }
        : normTerrain(ruinsArg);
    } else if (rangeOrTerrain && typeof rangeOrTerrain === 'object') {
      T = normTerrain(rangeOrTerrain);
      if (typeof ruinsArg === 'number') range = ruinsArg;
    } else {
      T = { obj: [], ruin: [], crater: [], wall: [] };
    }

    var objType = resolveObjectiveType(o, T);
    if (!objType || typeof objType.isModelInRange !== 'function') return false;
    return objType.isModelInRange(m, o, { range: range, terrain: T });
  }

  function defaultOcKw(kw) {
    var k = kw || '';
    return Math.max(
      /Vehicle|Titanic/.test(k) ? 5 : 0,
      /Character|Elite|Walker/.test(k) ? 3 : 0,
      /Infantry|Mounted|Beast/.test(k) ? 2 : 0
    );
  }

  function defaultOcOfModel(u, m, ctx) {
    if (!u || u.bs) return 0;
    if (WH.rules && typeof WH.rules.ocU === 'function') {
      return WH.rules.ocU(u, m, ctx);
    }
    var stats = (m && m.ld ? u.lst : u.stats) || '';
    var match = /OC(\d+)/.exec(stats);
    var base = match ? +match[1] : defaultOcKw(m && m.ld ? u.ldk : (u.bgk || u.kw));
    if (u.vex && !(m && m.ld)) base += 1;
    return base;
  }

  function computeObjectiveControl(unitsOrOpts, objectivesArg, terrainArg, stickyArg, ocOfModelArg, ctxArg) {
    var opts = Array.isArray(unitsOrOpts)
      ? {
          units: unitsOrOpts,
          objectives: objectivesArg,
          terrain: terrainArg,
          sticky: stickyArg,
          ocOfModel: ocOfModelArg,
          ctx: ctxArg
        }
      : (unitsOrOpts || {});

    var units = Array.isArray(opts.units) ? opts.units : [];
    var T = normTerrain(opts.terrain);
    var objectives = Array.isArray(opts.objectives) ? opts.objectives : T.obj;
    var sticky = Array.isArray(opts.sticky) ? opts.sticky : [];
    var ocFn = typeof opts.ocOfModel === 'function' ? opts.ocOfModel : defaultOcOfModel;
    var range = opts.range != null ? opts.range : DEFAULT_CONTROL_RANGE;
    var ctx = opts.ctx;

    return objectives.map(function (o, oi) {
      var oc = [0, 0];
      var det = [[], []];
      var objType = resolveObjectiveType(o, T);

      units.forEach(function (u) {
        if (!u || u.status !== 'placed' || (u.p !== 0 && u.p !== 1)) return;
        var ms = (u.models || []).filter(function (m) {
          return m.placed !== false && objIn(m, o, T, range);
        });
        if (!ms.length) return;
        var oks = ms.map(function (m) {
          return u.bs ? 0 : Math.max(0, ocFn(u, m, ctx));
        });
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

  /* ---- Map Dispatch Helpers ---- */

  function getMap(mapId) {
    if (mapId && typeof mapId === 'object') return mapId;
    return (WH.maps && WH.maps[mapId]) || (WH.maps && WH.maps.dow) || null;
  }

  function zoneRect(mapId, p, board) {
    var mapDef = getMap(mapId);
    var B = normBoard(board);
    if (mapDef && typeof mapDef.zoneRect === 'function') {
      return mapDef.zoneRect(p, B);
    }
    var z = ZD(B);
    return p === 0 ? [0, B.H - z, B.W, B.H] : [0, 0, B.W, z];
  }

  function inZone(mapId, p, x, y, board) {
    var mapDef = getMap(mapId);
    var B = normBoard(board);
    if (mapDef && typeof mapDef.inZone === 'function') {
      return mapDef.inZone(p, x, y, B);
    }
    var z = ZD(B);
    return p === 0 ? y > B.H - z : y < z;
  }

  function generateDefaultTerrain(mapId, board) {
    var mapDef = getMap(mapId);
    var B = normBoard(board);
    if (mapDef && typeof mapDef.generateDefaultTerrain === 'function') {
      return mapDef.generateDefaultTerrain(B);
    }
    return mkDefFor(false, B);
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
      return {
        id: id,
        name: m.name,
        label: typeof m.describe === 'function' ? m.describe(B) : m.name
      };
    });
  }

  /* Merge onto existing WH.mapsAPI object in place so pre-captured references stay live. */
  WH.mapsAPI = Object.assign(WH.mapsAPI || {}, {
    BOARD_TIERS: BOARD_TIERS,
    OBJ_MARKER_RADIUS: objMarkerRadius(),
    DEFAULT_CONTROL_RANGE: DEFAULT_CONTROL_RANGE,
    boardForPoints: boardForPoints,
    normTerrain: normTerrain,
    ZD: ZD,
    ZH: ZH,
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
