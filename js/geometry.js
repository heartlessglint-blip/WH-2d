(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  var ENGAGEMENT_RANGE = 2.0;
  var OBJ_MARKER_RADIUS = 0.7874;
  var SP = 1.5;

  var DEFAULT_BOARD = { W: 44, H: 44 };
  var DEFAULT_TERRAIN = { obj: [], ruin: [], crater: [], wall: [] };

  function normBoard(board) {
    return {
      W: board && board.W != null ? board.W : DEFAULT_BOARD.W,
      H: board && board.H != null ? board.H : DEFAULT_BOARD.H
    };
  }

  /* Accepts both normalized terrain ({ obj, ruin, crater, wall }) and raw maps.js layouts ({ obj, ruin, cra, wallx, wally, lwall }). */
  function normTerrain(terrain) {
    if (!terrain) return DEFAULT_TERRAIN;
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
    // Preserve any custom terrain arrays registered via WH.terrainTypes
    if (WH.terrainTypes) {
      Object.keys(WH.terrainTypes).forEach(function (tid) {
        if (tid !== 'ruin' && tid !== 'wall' && tid !== 'crater' && Array.isArray(terrain[tid])) {
          out[tid] = terrain[tid];
        }
      });
    }
    return out;
  }

  function extractTerrain(terrain, wallsArg, cratersArg) {
    if (Array.isArray(terrain)) {
      return {
        obj: [],
        ruin: terrain,
        wall: Array.isArray(wallsArg) ? wallsArg : [],
        crater: Array.isArray(cratersArg) ? cratersArg : []
      };
    }
    return normTerrain(terrain);
  }

  function customTerrainKeys(T) {
    if (!WH.terrainTypes || !T) return [];
    return Object.keys(WH.terrainTypes).filter(function (tid) {
      return tid !== 'ruin' && tid !== 'wall' && tid !== 'crater' &&
        Array.isArray(T[tid]) && T[tid].length > 0;
    });
  }

  function zoneRectFor(map, p, board) {
    var B = normBoard(board);
    var mapDef = typeof map === 'object' && map !== null
      ? map
      : (WH.maps && WH.maps[map]);
    if (mapDef && typeof mapDef.zoneRect === 'function') {
      return mapDef.zoneRect(p, B);
    }
    var zd = B.H >= 60 ? 15 : 11;
    var zh = B.W >= 44 ? 11 : 8;
    if (map === 'han') {
      return p === 0 ? [B.W - zh, 0, B.W, B.H] : [0, 0, zh, B.H];
    }
    return p === 0 ? [0, B.H - zd, B.W, B.H] : [0, 0, B.W, zd];
  }

  function inZoneFor(map, p, x, y, board) {
    var B = normBoard(board);
    var mapDef = typeof map === 'object' && map !== null
      ? map
      : (WH.maps && WH.maps[map]);
    if (mapDef && typeof mapDef.inZone === 'function') {
      return mapDef.inZone(p, x, y, B);
    }
    var zd = B.H >= 60 ? 15 : 11;
    var zh = B.W >= 44 ? 11 : 8;
    if (map === 'han') {
      return p === 0 ? x > B.W - zh : x < zh;
    }
    return p === 0 ? y > B.H - zd : y < zd;
  }

  /* Checks whether an entire model footprint (hull corners or base perimeter) is wholly within the deployment zone. */
  function footprintInZone(map, p, x, y, rad, Q, board) {
    var eps = 1e-5;
    if (Q) {
      return corners(Q).every(function (c) {
        var dx = x - c.x;
        var dy = y - c.y;
        var l = Math.hypot(dx, dy) || 1;
        return inZoneFor(map, p, c.x + (dx / l) * eps, c.y + (dy / l) * eps, board);
      });
    }
    var r = Math.max(0, rad - eps);
    if (!inZoneFor(map, p, x, y, board)) return false;
    if (r <= 0) return true;
    return (
      inZoneFor(map, p, x - r, y, board) &&
      inZoneFor(map, p, x + r, y, board) &&
      inZoneFor(map, p, x, y - r, board) &&
      inZoneFor(map, p, x, y + r, board)
    );
  }

  /* ---- Core primitives & base/hull geometry ---- */

  function baseR(kw) {
    return /Titanic/.test(kw || '') ? 3 : /Walker|Transport|Vehicle/.test(kw || '') ? 1.5 : 0.7;
  }

  function rOf(o) {
    return (o && o.r) || baseR('');
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function segD(a, b, p) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var l = dx * dx + dy * dy;
    var t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
    return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
  }

  function isR(o) {
    return !!(o && o.l && o.bw);
  }

  function frame(o) {
    var t = (o.a || 0) * Math.PI / 180;
    return { fx: Math.sin(t), fy: Math.cos(t), rx: Math.cos(t), ry: -Math.sin(t) };
  }

  function corners(o) {
    var f = frame(o);
    var hl = o.l / 2;
    var hw = o.bw / 2;
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (pair) {
      var s = pair[0];
      var u = pair[1];
      return {
        x: o.x + f.fx * hl * s + f.rx * hw * u,
        y: o.y + f.fy * hl * s + f.ry * hw * u
      };
    });
  }

  function box(w) {
    return [
      { x: w.x0, y: w.y0 },
      { x: w.x1, y: w.y0 },
      { x: w.x1, y: w.y1 },
      { x: w.x0, y: w.y1 }
    ];
  }

  /* Separating Axis Theorem for convex polygons (touching allowed). */
  function satOv(P, Q) {
    var polys = [P, Q];
    for (var s = 0; s < 2; s++) {
      var S = polys[s];
      for (var i = 0; i < S.length; i++) {
        var a = S[i];
        var b = S[(i + 1) % S.length];
        var nx = b.y - a.y;
        var ny = a.x - b.x;
        var l = Math.hypot(nx, ny) || 1;
        var p0 = 1e9, p1 = -1e9, q0 = 1e9, q1 = -1e9;
        for (var j = 0; j < P.length; j++) {
          var dp = (P[j].x * nx + P[j].y * ny) / l;
          if (dp < p0) p0 = dp;
          if (dp > p1) p1 = dp;
        }
        for (var k = 0; k < Q.length; k++) {
          var dq = (Q[k].x * nx + Q[k].y * ny) / l;
          if (dq < q0) q0 = dq;
          if (dq > q1) q1 = dq;
        }
        if (Math.min(p1, q1) - Math.max(p0, q0) <= 1e-6) return false;
      }
    }
    return true;
  }

  function ptR(p, o) {
    var f = frame(o);
    var dx = p.x - o.x;
    var dy = p.y - o.y;
    var al = Math.abs(dx * f.fx + dy * f.fy);
    var ac = Math.abs(dx * f.rx + dy * f.ry);
    return Math.hypot(Math.max(al - o.l / 2, 0), Math.max(ac - o.bw / 2, 0));
  }

  function polyD(P, Q) {
    var b = 1e9;
    var pairs = [[P, Q], [Q, P]];
    for (var k = 0; k < 2; k++) {
      var A = pairs[k][0];
      var B = pairs[k][1];
      for (var j = 0; j < A.length; j++) {
        var v = A[j];
        for (var i = 0; i < B.length; i++) {
          var d = segD(B[i], B[(i + 1) % B.length], v);
          if (d < b) b = d;
        }
      }
    }
    return b;
  }

  function shapeD(a, b) {
    var ra = isR(a);
    var rb = isR(b);
    if (!ra && !rb) return Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - rOf(a) - rOf(b));
    if (ra && rb) {
      var P = corners(a);
      var Q = corners(b);
      return satOv(P, Q) ? 0 : polyD(P, Q);
    }
    var R = ra ? a : b;
    var C = ra ? b : a;
    return Math.max(0, ptR(C, R) - rOf(C));
  }

  function ovlG(a, b) {
    var ra = isR(a);
    var rb = isR(b);
    if (!ra && !rb) return Math.hypot(a.x - b.x, a.y - b.y) < rOf(a) + rOf(b) - 1e-9;
    if (ra && rb) return satOv(corners(a), corners(b));
    var R = ra ? a : b;
    var C = ra ? b : a;
    return ptR(C, R) < rOf(C) - 1e-9;
  }

  function ovl(a, b) {
    return ovlG(a, b);
  }

  function ed(a, b) {
    return shapeD(a, b);
  }

  function hull(pts) {
    var sorted = pts.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var cr = function (o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); };
    var lo = [];
    var up = [];
    for (var i = 0; i < sorted.length; i++) {
      var p = sorted[i];
      while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (var j = sorted.length - 1; j >= 0; j--) {
      var q = sorted[j];
      while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
      up.push(q);
    }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  function sweepHit(a, b, s, w) {
    var cA = corners(Object.assign({}, s, { x: a.x, y: a.y }));
    var cB = corners(Object.assign({}, s, { x: b.x, y: b.y }));
    return satOv(hull(cA.concat(cB)), box(w));
  }

  function ptPolyD(p, P) {
    var pos = 0;
    var neg = 0;
    var b = 1e9;
    for (var i = 0; i < P.length; i++) {
      var a = P[i];
      var c = P[(i + 1) % P.length];
      var k = (c.x - a.x) * (p.y - a.y) - (c.y - a.y) * (p.x - a.x);
      if (k > 1e-9) pos++;
      else if (k < -1e-9) neg++;
      var d = segD(a, c, p);
      if (d < b) b = d;
    }
    return pos && neg ? b : 0;
  }

  function segCross(a, b, c, d) {
    var o = function (p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); };
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }

  function segPolyD(a, b, P) {
    for (var i = 0; i < P.length; i++) {
      if (segCross(a, b, P[i], P[(i + 1) % P.length])) return 0;
    }
    var d = Math.min(ptPolyD(a, P), ptPolyD(b, P));
    for (var j = 0; j < P.length; j++) {
      var sd = segD(a, b, P[j]);
      if (sd < d) d = sd;
    }
    return d;
  }

  function blkSeg(a, b, m, o) {
    var rm = isR(m);
    var ro = isR(o);
    if (!rm && !ro) return segD(a, b, o) < rOf(m) + rOf(o) - 1e-6;
    var sw = function () {
      return hull(
        corners(Object.assign({}, m, { x: a.x, y: a.y }))
          .concat(corners(Object.assign({}, m, { x: b.x, y: b.y })))
      );
    };
    if (rm && ro) return satOv(sw(), corners(o));
    if (rm) return ptPolyD(o, sw()) < rOf(o) - 1e-6;
    return segPolyD(a, b, corners(o)) < rOf(m) - 1e-6;
  }

  function ptsOf(m) {
    var c = { x: m.x, y: m.y };
    if (isR(m)) {
      var K = corners(m);
      var mids = K.map(function (p, i) {
        var q = K[(i + 1) % 4];
        return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      });
      return [c].concat(K, mids);
    }
    var r = m.r || 0.7;
    var out = [c];
    for (var i = 0; i < 8; i++) {
      out.push({
        x: m.x + r * Math.cos(i * Math.PI / 4),
        y: m.y + r * Math.sin(i * Math.PI / 4)
      });
    }
    return out;
  }

  function segBox(a, b, r) {
    var t0 = 0;
    var t1 = 1;
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var edges = [
      [-dx, a.x - r.x0],
      [dx, r.x1 - a.x],
      [-dy, a.y - r.y0],
      [dy, r.y1 - a.y]
    ];
    for (var i = 0; i < edges.length; i++) {
      var p = edges[i][0];
      var q = edges[i][1];
      if (Math.abs(p) < 1e-12) {
        if (q <= 1e-9) return false;
      } else {
        var t = q / p;
        if (p < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t1 - t0 > 1e-9;
  }

  function rD(w, p) {
    return Math.hypot(
      Math.max(w.x0 - p.x, 0, p.x - w.x1),
      Math.max(w.y0 - p.y, 0, p.y - w.y1)
    );
  }

  function segX(a, b, w) {
    var t0 = 0;
    var t1 = 1;
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var edges = [
      [-dx, a.x - w.x0],
      [dx, w.x1 - a.x],
      [-dy, a.y - w.y0],
      [dy, w.y1 - a.y]
    ];
    for (var i = 0; i < edges.length; i++) {
      var p = edges[i][0];
      var q = edges[i][1];
      if (p === 0) {
        if (q < 0) return false;
      } else {
        var t = q / p;
        if (p < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return true;
  }

  function wDist(a, b, w) {
    if (segX(a, b, w)) return 0;
    return Math.min(
      rD(w, a),
      rD(w, b),
      segD(a, b, { x: w.x0, y: w.y0 }),
      segD(a, b, { x: w.x1, y: w.y0 }),
      segD(a, b, { x: w.x0, y: w.y1 }),
      segD(a, b, { x: w.x1, y: w.y1 })
    );
  }

  /* Consistent interior overlap check for rectangles (satOv > 1e-6), circles (strict overlap > 1e-6), and points. */
  function inRect(p, r) {
    if (!p || !r) return false;
    if (isR(p)) return satOv(corners(p), box(r));
    if (p.r != null && p.r > 1e-6) return rD(r, p) < p.r - 1e-6;
    return p.x >= r.x0 - 1e-9 && p.x <= r.x1 + 1e-9 && p.y >= r.y0 - 1e-9 && p.y <= r.y1 + 1e-9;
  }

  function ruinGroups(ruins) {
    var list = Array.isArray(ruins) ? ruins : normTerrain(ruins).ruin;
    var map = new Map();
    list.forEach(function (r, i) {
      var k = r.g != null ? 'g:' + r.g : 'i:' + i;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    });
    return Array.from(map.values());
  }

  /* ---- 11e Engagement Range (03.04), Melee Eligibility (04.02), Coherency (03.03) ---- */

  function er(a, b) {
    if (!isR(a) && !isR(b)) return ENGAGEMENT_RANGE + rOf(a) + rOf(b);
    var D = dist(a, b);
    if (D <= 1e-9 || shapeD(a, b) <= ENGAGEMENT_RANGE) return D;
    var lo = 0;
    var hi = D;
    for (var i = 0; i < 30; i++) {
      var t = (lo + hi) / 2;
      var q = Object.assign({}, a, {
        x: a.x + (b.x - a.x) * t / D,
        y: a.y + (b.y - a.y) * t / D
      });
      if (shapeD(q, b) > ENGAGEMENT_RANGE) lo = t;
      else hi = t;
    }
    return D - hi;
  }

  function inER(a, b) {
    return shapeD(a, b) <= ENGAGEMENT_RANGE + 1e-9;
  }

  function eligM(u, m, tms) {
    return (tms || []).some(function (o) { return o.placed !== false && inER(m, o); });
  }

  function coh(pts) {
    var list = pts || [];
    var n = list.length;
    var bad = new Set();
    var link = false;
    var far = false;
    list.forEach(function (a, i) {
      var c = 0;
      list.forEach(function (b, j) {
        if (i !== j && ed(a, b) <= 2 + 1e-9) c++;
      });
      if (n > 1 && c < 1) {
        bad.add(i);
        link = true;
      }
    });
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        if (ed(list[i], list[j]) > 9 + 1e-9) {
          bad.add(i);
          bad.add(j);
          far = true;
        }
      }
    }
    var msg = [];
    if (link) msg.push('2-Unit Link (03.03): each model must be within 2" edge-to-edge of at least 1 other model in its unit');
    if (far) msg.push('9-Unit Spread (03.03): every model must be within 9" edge-to-edge of every other model in its unit');
    return { ok: !bad.size, bad: bad, msg: msg };
  }

  function cen(u) {
    var m = ((u && u.models) || []).filter(function (x) { return x.placed !== false; });
    var n = m.length || 1;
    return {
      x: m.reduce(function (s, q) { return s + q.x; }, 0) / n,
      y: m.reduce(function (s, q) { return s + q.y; }, 0) / n
    };
  }

  function hullPt(tm, x, y) {
    if (!isR(tm)) return tm;
    var a = (tm.a || 0) * Math.PI / 180;
    var c = Math.cos(a);
    var s = Math.sin(a);
    var dx = x - tm.x;
    var dy = y - tm.y;
    var lx = Math.max(-tm.bw / 2, Math.min(tm.bw / 2, dx * c - dy * s));
    var ly = Math.max(-tm.l / 2, Math.min(tm.l / 2, dx * s + dy * c));
    return { x: tm.x + lx * c + ly * s, y: tm.y - lx * s + ly * c };
  }

  /* ---- Board- & Terrain-Aware Collision, Pathfinding, LoS, Cover & Placement ---- */

  function hitW(a, b, r, terrain) {
    var walls = Array.isArray(terrain) ? terrain : normTerrain(terrain).wall;
    return walls.some(function (w) {
      return (typeof r === 'object' && r !== null)
        ? sweepHit(a, b, r, w)
        : wDist(a, b, w) < Math.max((r || 0) - 1e-6, 1e-9);
    });
  }

  function inRuin(p, terrain) {
    var ruins = Array.isArray(terrain) ? terrain : normTerrain(terrain).ruin;
    return ruins.some(function (r) { return inRect(p, r); });
  }

  function inCr(p, terrain) {
    if (!p) return false;
    var craters = Array.isArray(terrain) ? terrain : normTerrain(terrain).crater;
    return craters.some(function (r) { return inRect(p, r); });
  }

  function crossCr(a, b, terrain) {
    for (var i = 0; i <= 20; i++) {
      if (inCr({ x: a.x + (b.x - a.x) * i / 20, y: a.y + (b.y - a.y) * i / 20 }, terrain)) {
        return true;
      }
    }
    return false;
  }

  /* 11e Terrain & Movement (13.06): Fly/Infantry/Beast/Swarm/Mobile cross dense walls at 0" penalty; others pay +6" per wall group. */
  function wallPen(a, b, kw, r, terrain) {
    var k = kw || '';
    var wallDef = WH.terrainTypes && WH.terrainTypes.wall;
    if (/Fly|Infantry|Beast|Swarm|Mobile/i.test(k)) return 0;
    var walls = Array.isArray(terrain) ? terrain : normTerrain(terrain).wall;
    var groups = new Set(
      walls
        .filter(function (w) { return wDist(a, b, w) < Math.max((r || 0) - 1e-6, 1e-9); })
        .map(function (w) { return w.g != null ? w.g : w; })
    );
    if (wallDef && typeof wallDef.movePenalty === 'function') {
      return wallDef.movePenalty(k, groups.size);
    }
    return groups.size * 6;
  }

  function findPath(s, e, mx, m, bl, kw, board, terrain) {
    if (!s || !e) return null;
    var B = normBoard(board);
    var T = normTerrain(terrain);
    var walls = T.wall;
    var blockers = bl || [];
    var r = rOf(m);
    var rectModel = isR(m);
    var R = rectModel ? m : r;
    var k = kw || '';
    var fly = /Fly/i.test(k);
    var passDense = /Infantry|Beast|Swarm|Mobile/i.test(k) && !rectModel;

    if (hitW(e, e, R, T)) return null;
    var okB = function (a, b) {
      return !blockers.some(function (o) { return blkSeg(a, b, m, o); });
    };
    var directClearB = okB(s, e);
    if (directClearB && (fly || passDense || !hitW(s, e, R, T))) {
      var L = dist(s, e);
      return L <= mx + 1e-9 ? { len: L, pts: [e], climbed: false, pen: 0 } : null;
    }

    var blockingModels = directClearB ? [] : blockers.filter(function (o) {
      return blkSeg(s, e, m, o);
    });
    if (!walls.length && !blockingModels.length) return null;

    var N = [s, e];
    var addNode = function (x, y) {
      if (rectModel) {
        var Q = Object.assign({}, m, { x: x, y: y });
        if (!corners(Q).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) return;
        if (hitW(Q, Q, Q, T)) return;
      } else {
        if (x < r || x > B.W - r || y < r || y > B.H - r) return;
        if (hitW({ x: x, y: y }, { x: x, y: y }, r, T)) return;
      }
      N.push({ x: x, y: y });
    };

    walls.forEach(function (w) {
      var pad = (rectModel ? Math.max(m.l, m.bw) / 2 : r) + 0.1;
      var a = w.x0 - pad;
      var b = w.x1 + pad;
      var c = w.y0 - pad;
      var d = w.y1 + pad;
      var cx = (w.x0 + w.x1) / 2;
      var cy = (w.y0 + w.y1) / 2;
      [[a, c], [b, c], [a, d], [b, d], [a, cy], [b, cy], [cx, c], [cx, d]].forEach(function (pt) {
        addNode(pt[0], pt[1]);
      });
    });

    // Add detour waypoints around enemy models blocking the direct segment
    blockingModels.slice(0, 6).forEach(function (o) {
      var oRad = isR(o) ? Math.hypot(o.l, o.bw) / 2 : rOf(o);
      var mRad = rectModel ? Math.hypot(m.l, m.bw) / 2 : r;
      var clr = oRad + mRad + 0.15;
      for (var ang = 0; ang < 360; ang += 60) {
        var radA = ang * Math.PI / 180;
        addNode(o.x + Math.cos(radA) * clr, o.y + Math.sin(radA) * clr);
      }
    });

    var D = N.map(function () { return 1e9; });
    var P = N.map(function () { return -1; });
    var V = N.map(function () { return false; });
    var C = N.map(function () { return 0; });
    D[0] = 0;

    for (;;) {
      var u = -1;
      for (var ni = 0; ni < N.length; ni++) {
        if (!V[ni] && D[ni] < 1e9 && (u < 0 || D[ni] < D[u])) u = ni;
      }
      if (u < 0 || u === 1) break;
      V[u] = true;
      for (var i = 0; i < N.length; i++) {
        if (V[i]) continue;
        var q = N[i];
        var base = D[u] + dist(N[u], q);
        if (base >= D[i] || base > mx + 1e-9 || !okB(N[u], q)) continue;
        var hw = hitW(N[u], q, R, T);
        if (hw && rectModel && !fly) continue;
        var pen = hw ? wallPen(N[u], q, k, r, T) : 0;
        var d = base + pen;
        if (d < D[i] && d <= mx + 1e-9) {
          D[i] = d;
          P[i] = u;
          C[i] = C[u] + pen;
        }
      }
    }

    if (D[1] >= 1e9) return null;
    var pts = [];
    for (var cur = 1; cur !== 0; cur = P[cur]) pts.unshift(N[cur]);
    return { len: D[1], pts: pts, climbed: C[1] > 0, pen: C[1] };
  }

  /* 11e LoS (13.10 & 13.11): Solid walls block all sightlines; each Ruin group blocks independently unless mA or mB is inside that group. */
  function ptLos(a, b, mA, mB, terrain, wallsArg) {
    var T = extractTerrain(terrain, wallsArg);
    if (T.wall.length && T.wall.some(function (w) { return wDist(a, b, w) < 1e-9; })) return false;
    var pA = mA || a;
    var pB = mB || b;
    if (T.ruin.length) {
      var groups = ruinGroups(T.ruin);
      for (var i = 0; i < groups.length; i++) {
        var grp = groups[i];
        if (!grp.some(function (r) { return segBox(a, b, r); })) continue;
        var aIn = grp.some(function (r) { return inRect(pA, r); });
        var bIn = grp.some(function (r) { return inRect(pB, r); });
        if (!aIn && !bIn) return false;
      }
    }
    var customIds = customTerrainKeys(T);
    for (var ci = 0; ci < customIds.length; ci++) {
      var def = WH.terrainTypes[customIds[ci]];
      if (def && typeof def.blocksLos === 'function' && def.blocksLos(a, b, pA, pB, T[customIds[ci]])) {
        return false;
      }
    }
    return true;
  }

  /* 11e Visibility + 15" Hidden detection (13.09). */
  function mSeeU(m, t, curTurn, terrain, wallsArg) {
    var turn = curTurn != null ? curTurn : 0;
    var T = extractTerrain(terrain, wallsArg);
    var A = ptsOf(m);
    var ibs = /Infantry|Beast|Swarm/i.test((t && t.kw) || '');
    var lastShot = t && t.lastShotTurn != null ? t.lastShotTurn : -99;
    var silent = (turn - lastShot) > 1;
    var detR = (t && t.detectRange) || 15;
    var customIds = customTerrainKeys(T);
    var hasLosBlockers = T.wall.length > 0 || T.ruin.length > 0 || customIds.length > 0;

    return ((t && t.models) || []).some(function (o) {
      if (o.placed === false) return false;
      if (ibs && silent && T.ruin.some(function (r) { return inRect(o, r); }) && ed(m, o) > detR + 1e-9) {
        return false;
      }
      for (var ci = 0; ci < customIds.length; ci++) {
        var def = WH.terrainTypes[customIds[ci]];
        if (def && typeof def.isHiddenFrom === 'function' && def.isHiddenFrom(m, o, t, turn, T[customIds[ci]])) {
          return false;
        }
      }
      if (!hasLosBlockers) return true;
      return ptsOf(o).some(function (b) {
        return A.some(function (a) { return ptLos(a, b, m, o, T); });
      });
    });
  }

  /* 11e Benefit of Cover (13.08): every placed target model is Infantry/Beast/Swarm in terrain OR not fully visible along directional sightlines. */
  function partialCover(ms, t, terrain, wallsArg, cratersArg) {
    var T = extractTerrain(terrain, wallsArg, cratersArg);
    var targets = ((t && t.models) || []).filter(function (o) { return o.placed !== false; });
    if (!targets.length || !ms || !ms.length) return false;
    var customIds = customTerrainKeys(T);
    if (!T.wall.length && !T.ruin.length && !T.crater.length && !customIds.length) return false;
    var ibs = /Infantry|Beast|Swarm/i.test((t && t.kw) || '');
    var hasLosBlockers = T.wall.length > 0 || T.ruin.length > 0 || customIds.length > 0;

    return ms.some(function (x) {
      var fm = x.m || x;
      var A = ptsOf(fm);
      return targets.every(function (o) {
        if (ibs && (T.ruin.some(function (r) { return inRect(o, r); }) || T.crater.some(function (r) { return inRect(o, r); }))) {
          return true;
        }
        for (var ci = 0; ci < customIds.length; ci++) {
          var def = WH.terrainTypes[customIds[ci]];
          if (def && typeof def.grantsCoverInside === 'function' && def.grantsCoverInside(o, t, T[customIds[ci]])) {
            return true;
          }
        }
        if (!hasLosBlockers) return false;
        return ptsOf(o).some(function (b) {
          return A.every(function (a) { return !ptLos(a, b, fm, o, T); });
        });
      });
    });
  }

  function los(u, t, curTurn, terrain, wallsArg) {
    var turn = curTurn != null ? curTurn : 0;
    var T = extractTerrain(terrain, wallsArg);
    return ((u && u.models) || []).some(function (m) {
      return m.placed !== false && mSeeU(m, t, turn, T);
    });
  }

  function hullPts(m, o, u, AL, board, terrain) {
    var B = normBoard(board);
    var T = normTerrain(terrain);
    var list = AL || [];
    var kw = (u && u.kw) || '';
    var r = rOf(m);
    var rectM = isR(m);
    var out = [];
    var dmin = rectM ? Math.max(0.55, Math.min(m.l, m.bw) / 2 - 0.1) : 0.55;
    var dmax = (rectM ? Math.hypot(m.l, m.bw) / 2 : r) + ENGAGEMENT_RANGE;
    var dstep = rectM && dmax - dmin > 3.5 ? 0.35 : 0.25;

    var okQ = function (q) {
      var M = Object.assign({}, m, q);
      if (rectM) {
        if (!corners(M).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) return false;
      } else if (q.x < r || q.x > B.W - r || q.y < r || q.y > B.H - r) {
        return false;
      }
      if (hitW(M, M, rectM ? M : r, T)) return false;
      if (/Vehicle/.test(kw) && inRuin(M, T)) return false;
      if (list.some(function (z) { return z.placed !== false && z.id !== m.id && ovl(z, M); })) return false;
      return inER(M, o);
    };
    ptsOf(o).slice(1).forEach(function (p) {
      var b = Math.atan2(p.y - o.y, p.x - o.x);
      [0, 0.6, -0.6].forEach(function (da) {
        for (var d = dmin; d <= dmax + 1e-9; d += dstep) {
          var t = b + da;
          var q = { x: p.x + Math.cos(t) * d, y: p.y + Math.sin(t) * d };
          if (okQ(q)) out.push(q);
        }
      });
    });
    return out;
  }

  function free(q, all, r, board, terrain) {
    var rad = r != null ? r : baseR('');
    var B = normBoard(board);
    var T = normTerrain(terrain);
    var list = all || [];
    return (
      q.x >= rad && q.x <= B.W - rad &&
      q.y >= rad && q.y <= B.H - rad &&
      !hitW(q, q, rad, T) &&
      !list.some(function (o) { return o.placed !== false && ovl(o, Object.assign({}, q, { r: rad })); })
    );
  }

  function okPos(map, p, x, y, all, ignore, r, kw, S, board, terrain) {
    var rad = r != null ? r : baseR('');
    var k = kw || '';
    var B = normBoard(board);
    var T = normTerrain(terrain);
    var list = all || [];
    var Q = isR(S) ? Object.assign({}, S, { x: x, y: y }) : null;
    var P = Q || { x: x, y: y, r: rad };
    if (Q) {
      if (!corners(Q).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
        return 'Off the board';
      }
    } else if (x < rad || x > B.W - rad || y < rad || y > B.H - rad) {
      return 'Off the board';
    }
    if (hitW(P, P, Q || rad, T)) return 'Cannot deploy inside a wall (Ruins)';
    if (/Vehicle/.test(k) && inRuin(P, T)) return 'Vehicles cannot deploy Inside a Ruin';
    if (!footprintInZone(map, p, x, y, rad, Q, B)) return 'Outside your deployment zone';
    if (list.some(function (m) {
      return m.placed !== false && m.id !== ignore && ovl(m, Q || { x: x, y: y, r: rad });
    })) {
      return 'Overlaps another model';
    }
    return '';
  }

  function autoLayout(map, p, n, all, X, r, kw, A, S, board, terrain) {
    if (!n || n <= 0) return [];
    var rad = r != null ? r : baseR('');
    var k = kw || '';
    var B = normBoard(board);
    var T = normTerrain(terrain);
    var list = all || [];
    var rectS = isR(S);
    var stepSp = Math.max(SP, rectS ? Math.hypot(S.l, S.bw) + 0.2 : 2 * rad + 0.1);
    var colOpts = [5, 4, 3, 2, n];

    var makePt = function (x, y) {
      return rectS
        ? { x: x, y: y, r: rad, l: S.l, bw: S.bw, a: S.a || 0 }
        : { x: x, y: y, r: rad };
    };

    for (var ci = 0; ci < colOpts.length; ci++) {
      var cols = colOpts[ci];
      if (cols > n && cols !== n) continue;
      var c = Math.min(cols, n);
      var pts = [];
      for (var i = 0; i < n; i++) {
        pts.push(makePt((i % c) * stepSp, Math.floor(i / c) * stepSp));
      }
      if (!coh(pts).ok) continue;
      var mx = pts.reduce(function (s, q) { return s + q.x; }, 0) / n;
      var my = pts.reduce(function (s, q) { return s + q.y; }, 0) / n;
      var off = pts.map(function (q) { return { x: q.x - mx, y: q.y - my }; });
      var rect = X ? X.rect : zoneRectFor(map, p, B);
      var x0 = rect[0], y0 = rect[1], x1 = rect[2], y1 = rect[3];
      var cx = A ? A.x : (x0 + x1) / 2;
      var cy = A ? A.y : (y0 + y1) / 2;
      var an = [];
      for (var ax = x0; ax <= x1; ax += 0.5) {
        for (var ay = y0; ay <= y1; ay += 0.5) {
          an.push([ax, ay]);
        }
      }
      an.sort(function (u, v) {
        return Math.hypot(u[0] - cx, u[1] - cy) - Math.hypot(v[0] - cx, v[1] - cy);
      });
      for (var ai = 0; ai < an.length; ai++) {
        var anchorX = an[ai][0];
        var anchorY = an[ai][1];
        var t = off.map(function (o) { return makePt(anchorX + o.x, anchorY + o.y); });
        var allOk = t.every(function (q) {
          return X ? X.pm(q) : !okPos(map, p, q.x, q.y, list, undefined, rad, k, S, B, T);
        });
        if (allOk && (!X || !X.ok || X.ok(t))) return t;
      }
    }
    return null;
  }

  WH.geometry = Object.assign(WH.geometry || {}, {
    ENGAGEMENT_RANGE: ENGAGEMENT_RANGE,
    OBJ_MARKER_RADIUS: OBJ_MARKER_RADIUS,
    SP: SP,
    normTerrain: normTerrain,
    baseR: baseR,
    rOf: rOf,
    dist: dist,
    segD: segD,
    isR: isR,
    frame: frame,
    corners: corners,
    box: box,
    satOv: satOv,
    ptR: ptR,
    polyD: polyD,
    shapeD: shapeD,
    ovlG: ovlG,
    ovl: ovl,
    ed: ed,
    hull: hull,
    sweepHit: sweepHit,
    ptPolyD: ptPolyD,
    segCross: segCross,
    segPolyD: segPolyD,
    blkSeg: blkSeg,
    ptsOf: ptsOf,
    segBox: segBox,
    rD: rD,
    segX: segX,
    wDist: wDist,
    inRect: inRect,
    ruinGroups: ruinGroups,
    er: er,
    inER: inER,
    eligM: eligM,
    coh: coh,
    cen: cen,
    hullPt: hullPt,
    hitW: hitW,
    inRuin: inRuin,
    inCr: inCr,
    crossCr: crossCr,
    wallPen: wallPen,
    findPath: findPath,
    ptLos: ptLos,
    mSeeU: mSeeU,
    partialCover: partialCover,
    los: los,
    hullPts: hullPts,
    free: free,
    okPos: okPos,
    autoLayout: autoLayout
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
