// js/geometry.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  var ENGAGEMENT_RANGE = 2.0;
  var OBJ_MARKER_RADIUS = 0.7874;
  var SP = 1.5;
  var DEFAULT_BOARD = { W: 44, H: 44 };

  function normBoard(board) {
    return {
      W: board && board.W != null ? board.W : DEFAULT_BOARD.W,
      H: board && board.H != null ? board.H : DEFAULT_BOARD.H
    };
  }

  function normTerrain(terrain) {
    return WH.normTerrain
      ? WH.normTerrain(terrain)
      : (terrain || { obj: [], ruin: [], crater: [], wall: [], tunnel: [] });
  }

  function extractTerrain(t, wallsArg, cratersArg) {
    return Array.isArray(t)
      ? { obj: [], ruin: t, wall: Array.isArray(wallsArg) ? wallsArg : [], crater: Array.isArray(cratersArg) ? cratersArg : [] }
      : normTerrain(t);
  }

  function customTerrainKeys(T) {
    if (!WH.terrainTypes || !T) return [];
    return Object.keys(WH.terrainTypes).filter(function (tid) {
      return tid !== 'ruin' && tid !== 'wall' && tid !== 'crater' && Array.isArray(T[tid]) && T[tid].length > 0;
    });
  }

  function zoneRectFor(map, p, board) {
    var B = normBoard(board);
    if (map && typeof map.zoneRect === 'function') return map.zoneRect(p, B);
    if (WH.mapsAPI && WH.mapsAPI.zoneRect) return WH.mapsAPI.zoneRect(map, p, B);
    var d = B.H >= 60 ? 18 : 9;
    return p === 0 ? [0, B.H - d, B.W, B.H] : [0, 0, B.W, d];
  }

  function inZoneFor(map, p, x, y, board) {
    var B = normBoard(board);
    if (map && typeof map.inZone === 'function') return map.inZone(p, x, y, B);
    if (WH.mapsAPI && WH.mapsAPI.inZone) return WH.mapsAPI.inZone(map, p, x, y, B);
    var z = zoneRectFor(map, p, B);
    return x >= z[0] && x <= z[2] && (p === 0 ? y > z[1] : y < z[3]);
  }

  function footprintInZone(map, p, x, y, rad, Q, board) {
    var eps = 1e-5;
    if (Q) {
      var K = corners(Q);
      var sampleHull = K.concat(K.map(function (c, idx) {
        var n = K[(idx + 1) % 4];
        return { x: (c.x + n.x) / 2, y: (c.y + n.y) / 2 };
      }));
      return inZoneFor(map, p, x, y, board) && sampleHull.every(function (c) {
        var dx = x - c.x, dy = y - c.y, l = Math.hypot(dx, dy) || 1;
        return inZoneFor(map, p, c.x + (dx / l) * eps, c.y + (dy / l) * eps, board);
      });
    }
    var r = Math.max(0, rad - eps);
    if (!inZoneFor(map, p, x, y, board)) return false;
    if (r <= 0) return true;
    for (var i = 0; i < 8; i++) {
      var ang = (i * Math.PI) / 4;
      if (!inZoneFor(map, p, x + r * Math.cos(ang), y + r * Math.sin(ang), board)) return false;
    }
    return true;
  }

  /* ---- Core Primitives & Base/Hull Geometry ---- */

  function baseR(kw) {
    return /Titanic/.test(kw || '') ? 3 : /Walker|Transport|Vehicle/.test(kw || '') ? 1.5 : 0.7;
  }

  function rOf(o) { return (o && o.r) || baseR(''); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function isR(o) { return !!(o && o.l && o.bw); }

  function segD(a, b, p) {
    var dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    var t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
    return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
  }

  function frame(o) {
    var t = (o.a || 0) * Math.PI / 180;
    return { fx: Math.sin(t), fy: Math.cos(t), rx: Math.cos(t), ry: -Math.sin(t) };
  }

  function corners(o) {
    var f = frame(o), hl = o.l / 2, hw = o.bw / 2;
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (pair) {
      return { x: o.x + f.fx * hl * pair[0] + f.rx * hw * pair[1], y: o.y + f.fy * hl * pair[0] + f.ry * hw * pair[1] };
    });
  }

  function inBoard(m, B, rOverride) {
    if (isR(m)) {
      return corners(m).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; });
    }
    var r = rOverride != null ? rOverride : rOf(m);
    return !(m.x < r || m.x > B.W - r || m.y < r || m.y > B.H - r);
  }

  function isRotRect(w) {
    return !!(w && w.a && Math.abs(w.a % 180) > 1e-6);
  }

  function rectObb(w) {
    return {
      x: (w.x0 + w.x1) / 2,
      y: (w.y0 + w.y1) / 2,
      bw: w.x1 - w.x0,
      l: w.y1 - w.y0,
      a: (w && w.a) || 0
    };
  }

  function rotPt(p, w) {
    if (!isRotRect(w)) return { x: p.x, y: p.y };
    var cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
    var t = (w.a || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = p.x - cx, dy = p.y - cy;
    return { x: cx + dx * c + dy * s, y: cy - dx * s + dy * c };
  }

  function unrotPt(p, w) {
    if (!isRotRect(w)) return p;
    var cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
    var t = (w.a || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = p.x - cx, dy = p.y - cy;
    return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c };
  }

  function rotateRectAround(r, px, py, deg) {
    if (!r) return r;
    var curA = r.a || 0;
    if (!deg) return Object.assign({}, r);
    var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    var bw = r.x1 - r.x0, l = r.y1 - r.y0;
    var t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = cx - px, dy = cy - py;
    var nx = px + dx * c + dy * s;
    var ny = py - dx * s + dy * c;
    var na = (((curA + deg) % 360) + 540) % 360 - 180;
    if (Math.abs(na + 180) < 1e-6) na = 180;
    if (Math.abs(na) < 1e-6) na = 0;
    var out = Object.assign({}, r, {
      x0: Math.round((nx - bw / 2) * 1000) / 1000,
      x1: Math.round((nx + bw / 2) * 1000) / 1000,
      y0: Math.round((ny - l / 2) * 1000) / 1000,
      y1: Math.round((ny + l / 2) * 1000) / 1000
    });
    if (na) out.a = Math.round(na * 1000) / 1000;
    else delete out.a;
    return out;
  }

  function box(w) {
    if (isRotRect(w)) return corners(rectObb(w));
    return [{ x: w.x0, y: w.y0 }, { x: w.x1, y: w.y0 }, { x: w.x1, y: w.y1 }, { x: w.x0, y: w.y1 }];
  }

  function rectBounds(r) {
    if (!r || !isRotRect(r)) return r;
    var cs = corners(rectObb(r));
    return {
      x0: Math.min(cs[0].x, cs[1].x, cs[2].x, cs[3].x),
      x1: Math.max(cs[0].x, cs[1].x, cs[2].x, cs[3].x),
      y0: Math.min(cs[0].y, cs[1].y, cs[2].y, cs[3].y),
      y1: Math.max(cs[0].y, cs[1].y, cs[2].y, cs[3].y)
    };
  }

  function satOv(P, Q) {
    for (var s = 0; s < 2; s++) {
      var S = s ? Q : P;
      for (var i = 0; i < S.length; i++) {
        var a = S[i], b = S[(i + 1) % S.length];
        var nx = b.y - a.y, ny = a.x - b.x, l = Math.hypot(nx, ny) || 1;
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
    var f = frame(o), dx = p.x - o.x, dy = p.y - o.y;
    return Math.hypot(
      Math.max(Math.abs(dx * f.fx + dy * f.fy) - o.l / 2, 0),
      Math.max(Math.abs(dx * f.rx + dy * f.ry) - o.bw / 2, 0)
    );
  }

  function polyD(P, Q) {
    var b = 1e9, pairs = [[P, Q], [Q, P]];
    for (var k = 0; k < 2; k++) {
      var A = pairs[k][0], B = pairs[k][1];
      for (var j = 0; j < A.length; j++) {
        for (var i = 0; i < B.length; i++) {
          var d = segD(B[i], B[(i + 1) % B.length], A[j]);
          if (d < b) b = d;
        }
      }
    }
    return b;
  }

  function shapeD(a, b) {
    var ra = isR(a), rb = isR(b);
    if (!ra && !rb) return Math.max(0, dist(a, b) - rOf(a) - rOf(b));
    if (ra && rb) {
      var P = corners(a), Q = corners(b);
      return satOv(P, Q) ? 0 : polyD(P, Q);
    }
    return Math.max(0, ptR(ra ? b : a, ra ? a : b) - rOf(ra ? b : a));
  }

  function ovl(a, b) {
    var ra = isR(a), rb = isR(b);
    if (!ra && !rb) return dist(a, b) < rOf(a) + rOf(b) - 1e-9;
    if (ra && rb) return satOv(corners(a), corners(b));
    return ptR(ra ? b : a, ra ? a : b) < rOf(ra ? b : a) - 1e-9;
  }

  function hull(pts) {
    var sorted = pts.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var cr = function (o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); };
    var lo = [], up = [];
    for (var i = 0; i < sorted.length; i++) {
      while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], sorted[i]) <= 0) lo.pop();
      lo.push(sorted[i]);
    }
    for (var j = sorted.length - 1; j >= 0; j--) {
      while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], sorted[j]) <= 0) up.pop();
      up.push(sorted[j]);
    }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  function sweepHit(a, b, s, w) {
    var cA = corners(Object.assign({}, s, { x: a.x, y: a.y }));
    var cB = corners(Object.assign({}, s, { x: b.x, y: b.y }));
    return satOv(hull(cA.concat(cB)), box(w));
  }

  function ptPolyD(p, P) {
    var pos = 0, neg = 0, b = 1e9;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], c = P[(i + 1) % P.length];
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
    for (var j = 0; j < P.length; j++) d = Math.min(d, segD(a, b, P[j]));
    return d;
  }

  function blkSeg(a, b, m, o) {
    var rm = isR(m), ro = isR(o);
    if (!rm && !ro) return segD(a, b, o) < rOf(m) + rOf(o) - 1e-6;
    if (!rm) return segPolyD(a, b, corners(o)) < rOf(m) - 1e-6;
    var sw = hull(corners(Object.assign({}, m, { x: a.x, y: a.y })).concat(corners(Object.assign({}, m, { x: b.x, y: b.y }))));
    return ro ? satOv(sw, corners(o)) : ptPolyD(o, sw) < rOf(o) - 1e-6;
  }

  function ptsOf(m) {
    var c = { x: m.x, y: m.y };
    if (isR(m)) {
      var K = corners(m);
      return [c].concat(K, K.map(function (p, i) {
        var q = K[(i + 1) % 4];
        return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      }));
    }
    var r = m.r || 0.7, out = [c];
    for (var i = 0; i < 12; i++) {
      var ang = (i * Math.PI) / 6;
      out.push({ x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang) });
    }
    return out;
  }

  // High-density perimeter sampling for 11e True Line of Sight & Partial Cover (06.01 & 13.08):
  // <= 0.9" subdivisions (including all corners & midpoints) on rectangular hulls; 16-32 rim points on round bases.
  function losPtsOf(m) {
    var c = { x: m.x, y: m.y };
    if (isR(m)) {
      var K = corners(m), hOut = [c];
      for (var ei = 0; ei < 4; ei++) {
        var p = K[ei], q = K[(ei + 1) % 4];
        var edgeLen = Math.hypot(q.x - p.x, q.y - p.y);
        var steps = 2 * Math.max(1, Math.ceil(edgeLen / 1.8));
        for (var s = 0; s < steps; s++) {
          var t = s / steps;
          hOut.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
        }
      }
      return hOut;
    }
    var r = m.r || 0.7, out = [c];
    var n = r >= 1.8 ? 32 : (r >= 1.0 ? 24 : 16);
    for (var i = 0; i < n; i++) {
      var ang = (i * 2 * Math.PI) / n;
      out.push({ x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang) });
    }
    return out;
  }

  function pairAimPts(fromM, toM) {
    var c = { x: fromM.x, y: fromM.y };
    if (isR(fromM)) {
      return [hullPt(fromM, toM.x, toM.y), c];
    }
    var r = fromM.r || 0.7;
    var ang = Math.atan2(toM.y - fromM.y, toM.x - fromM.x);
    return [
      { x: fromM.x + r * Math.cos(ang), y: fromM.y + r * Math.sin(ang) },
      { x: fromM.x + r * Math.cos(ang + Math.PI / 2), y: fromM.y + r * Math.sin(ang + Math.PI / 2) },
      { x: fromM.x + r * Math.cos(ang - Math.PI / 2), y: fromM.y + r * Math.sin(ang - Math.PI / 2) },
      c
    ];
  }

  function clipRectRaw(a, b, r, strict) {
    var t0 = 0, t1 = 1, dx = b.x - a.x, dy = b.y - a.y;
    var edges = [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]];
    for (var i = 0; i < 4; i++) {
      var p = edges[i][0], q = edges[i][1];
      if (strict ? Math.abs(p) < 1e-12 : p === 0) {
        if (strict ? q <= 1e-9 : q < 0) return false;
      } else {
        var t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return strict ? (t1 - t0 > 1e-9) : true;
  }

  function clipRect(a, b, r, strict) {
    if (isRotRect(r)) return clipRectRaw(unrotPt(a, r), unrotPt(b, r), r, strict);
    return clipRectRaw(a, b, r, strict);
  }

  function clipRectStrictRaw(a, b, r, segLen) {
    var t0 = 0, t1 = 1, dx = b.x - a.x, dy = b.y - a.y;
    var edges = [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]];
    for (var i = 0; i < 4; i++) {
      var p = edges[i][0], q = edges[i][1];
      if (Math.abs(p) < 1e-12) {
        if (q <= 1e-7) return false;
      } else {
        var t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return (t1 - t0) * (segLen || Math.hypot(dx, dy)) > 1e-6;
  }

  function clipIntervalPadRaw(a, b, r, eps) {
    var t0 = 0, t1 = 1, dx = b.x - a.x, dy = b.y - a.y;
    var edges = [
      [-dx, a.x - (r.x0 - eps)],
      [dx, (r.x1 + eps) - a.x],
      [-dy, a.y - (r.y0 - eps)],
      [dy, (r.y1 + eps) - a.y]
    ];
    for (var i = 0; i < 4; i++) {
      var p = edges[i][0], q = edges[i][1];
      if (Math.abs(p) < 1e-12) {
        if (q < 0) return null;
      } else {
        var t = q / p;
        if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
        else { if (t < t0) return null; if (t < t1) t1 = t; }
      }
    }
    return t1 >= t0 ? [t0, t1] : null;
  }

  function ptInWall(pt, w, eps) {
    var u = isRotRect(w) ? unrotPt(pt, w) : pt;
    return u.x >= w.x0 - eps && u.x <= w.x1 + eps && u.y >= w.y0 - eps && u.y <= w.y1 + eps;
  }

  // Blocks rays that enter a solid wall's interior OR pass through a seam/pinch between two abutting wall segments,
  // while allowing hulls/bases touching an outer wall face to shoot outward cleanly.
  function wallsBlockRay(a, b, walls) {
    if (!walls || !walls.length) return false;
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    if (L <= 1e-9) return false;
    var touching = null;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i], rot = isRotRect(w);
      var ua = rot ? unrotPt(a, w) : a;
      var ub = rot ? unrotPt(b, w) : b;
      if (clipRectStrictRaw(ua, ub, w, L)) return true;
      var iv = clipIntervalPadRaw(ua, ub, w, 1e-6);
      if (iv) {
        if (!touching) touching = [];
        touching.push({ w: w, t0: iv[0], t1: iv[1] });
      }
    }
    if (touching && touching.length >= 2) {
      var nx = (-dy / L) * 2e-4, ny = (dx / L) * 2e-4;
      for (var j = 0; j < touching.length; j++) {
        for (var k = j + 1; k < touching.length; k++) {
          var tLo = Math.max(touching[j].t0, touching[k].t0);
          var tHi = Math.min(touching[j].t1, touching[k].t1);
          if (tHi >= tLo - 1e-6) {
            var tm = 0.5 * (tLo + tHi);
            var mx = a.x + dx * tm, my = a.y + dy * tm;
            var pPlus = { x: mx + nx, y: my + ny };
            var pMinus = { x: mx - nx, y: my - ny };
            var inPlus = false, inMinus = false;
            for (var m = 0; m < touching.length; m++) {
              if (!inPlus && ptInWall(pPlus, touching[m].w, 1e-6)) inPlus = true;
              if (!inMinus && ptInWall(pMinus, touching[m].w, 1e-6)) inMinus = true;
            }
            if (inPlus && inMinus) return true;
          }
        }
      }
    }
    return false;
  }

  function segBox(a, b, r) { return clipRect(a, b, r, true); }
  function segX(a, b, w) { return clipRect(a, b, w, false); }

  function rDRaw(w, p) {
    return Math.hypot(Math.max(w.x0 - p.x, 0, p.x - w.x1), Math.max(w.y0 - p.y, 0, p.y - w.y1));
  }

  function rD(w, p) {
    return rDRaw(w, isRotRect(w) ? unrotPt(p, w) : p);
  }

  function wDist(a, b, w) {
    var ua = isRotRect(w) ? unrotPt(a, w) : a;
    var ub = isRotRect(w) ? unrotPt(b, w) : b;
    return clipRectRaw(ua, ub, w, false) ? 0 : Math.min(
      rDRaw(w, ua), rDRaw(w, ub),
      segD(ua, ub, { x: w.x0, y: w.y0 }), segD(ua, ub, { x: w.x1, y: w.y0 }),
      segD(ua, ub, { x: w.x0, y: w.y1 }), segD(ua, ub, { x: w.x1, y: w.y1 })
    );
  }

  function inRect(p, r) {
    if (!p || !r) return false;
    if (isR(p)) return satOv(corners(p), box(r));
    if (p.r != null && p.r > 1e-6) return rD(r, p) < p.r - 1e-6;
    var up = isRotRect(r) ? unrotPt(p, r) : p;
    return up.x >= r.x0 - 1e-9 && up.x <= r.x1 + 1e-9 && up.y >= r.y0 - 1e-9 && up.y <= r.y1 + 1e-9;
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

  /* ---- 11e Engagement Range (03.04), Melee Eligibility (04.02) & Coherency (03.03) ---- */

  function er(a, b) {
    if (!isR(a) && !isR(b)) return ENGAGEMENT_RANGE + rOf(a) + rOf(b);
    var D = dist(a, b);
    if (D <= 1e-9 || shapeD(a, b) <= ENGAGEMENT_RANGE) return D;
    var lo = 0, hi = D;
    for (var i = 0; i < 30; i++) {
      var t = (lo + hi) / 2;
      var q = Object.assign({}, a, { x: a.x + (b.x - a.x) * t / D, y: a.y + (b.y - a.y) * t / D });
      if (shapeD(q, b) > ENGAGEMENT_RANGE) lo = t;
      else hi = t;
    }
    return D - hi;
  }

  function inER(a, b) { return shapeD(a, b) <= ENGAGEMENT_RANGE + 1e-9; }
  function eligM(u, m, tms) { return (tms || []).some(function (o) { return o.placed !== false && inER(m, o); }); }

  function coh(pts) {
    var list = pts || [], n = list.length, bad = new Set(), link = false, far = false;
    list.forEach(function (a, i) {
      var c = 0;
      list.forEach(function (b, j) { if (i !== j && shapeD(a, b) <= 2 + 1e-9) c++; });
      if (n > 1 && c < 1) { bad.add(i); link = true; }
    });
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        if (shapeD(list[i], list[j]) > 9 + 1e-9) { bad.add(i); bad.add(j); far = true; }
      }
    }
    var msg = [];
    if (link) msg.push('2-Unit Link (03.03): each model must be within 2" edge-to-edge of at least 1 other model in its unit');
    if (far) msg.push('9-Unit Spread (03.03): every model must be within 9" edge-to-edge of every other model in its unit');
    return { ok: !bad.size, bad: bad, msg: msg };
  }

  function cen(u) {
    var m = ((u && u.models) || []).filter(function (x) { return x.placed !== false; }), n = m.length || 1;
    return { x: m.reduce(function (s, q) { return s + q.x; }, 0) / n, y: m.reduce(function (s, q) { return s + q.y; }, 0) / n };
  }

  function hullPt(tm, x, y) {
    if (!isR(tm)) return tm;
    var a = (tm.a || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = x - tm.x, dy = y - tm.y;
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
    return (Array.isArray(terrain) ? terrain : normTerrain(terrain).ruin).some(function (r) { return inRect(p, r); });
  }

  function inCr(p, terrain) {
    return !!p && (Array.isArray(terrain) ? terrain : normTerrain(terrain).crater).some(function (r) { return inRect(p, r); });
  }

  function crossCr(a, b, terrain) {
    var crs = Array.isArray(terrain) ? terrain : normTerrain(terrain).crater;
    return crs.some(function (r) { return segX(a, b, r); });
  }

  function wallPen(a, b, kw, r, terrain) {
    var k = kw || '';
    if (/Fly|Infantry|Beast|Swarm|Mobile/i.test(k)) return 0;
    var walls = Array.isArray(terrain) ? terrain : normTerrain(terrain).wall;
    var groups = new Set(
      walls.filter(function (w) { return wDist(a, b, w) < Math.max((r || 0) - 1e-6, 1e-9); })
        .map(function (w) { return w.g != null ? w.g : w; })
    );
    var wallDef = WH.terrainTypes && WH.terrainTypes.wall;
    return wallDef && typeof wallDef.movePenalty === 'function' ? wallDef.movePenalty(k, groups.size) : groups.size * 6;
  }

  function findPath(s, e, mx, m, bl, kw, board, terrain) {
    if (!s || !e) return null;
    var directLen = dist(s, e);
    if (directLen > mx + 1e-9) return null;
    if (directLen <= 1e-9) return { len: 0, pts: [e], climbed: false, pen: 0 };

    var B = normBoard(board), T = normTerrain(terrain), walls = T.wall;
    var r = rOf(m), rectModel = isR(m), mBound = rectModel ? Math.hypot(m.l, m.bw) / 2 : r;
    var R = rectModel ? m : r, k = kw || '', fly = /Fly/i.test(k);
    var passDense = /Infantry|Beast|Swarm|Mobile/i.test(k) && !rectModel;

    if (hitW(e, e, R, T)) return null;

    var effMx = mx > 120 ? (directLen + 20) : mx;
    var localBlockers = (bl || []).filter(function (bo) {
      if (!bo || bo.placed === false) return false;
      return dist(s, bo) + dist(bo, e) <= effMx + 2 * mBound + 2 * (isR(bo) ? Math.hypot(bo.l, bo.bw) / 2 : rOf(bo)) + 0.6;
    });

    var okB = function (a, b) {
      return !localBlockers.some(function (bo) { return blkSeg(a, b, m, bo); });
    };

    var directClearB = okB(s, e);
    if (directClearB && (fly || passDense || !hitW(s, e, R, T))) {
      return { len: directLen, pts: [e], climbed: false, pen: 0 };
    }

    var blockingModels = directClearB ? [] : localBlockers.filter(function (bo) { return blkSeg(s, e, m, bo); });
    var localWalls = (!fly && !passDense && walls.length)
      ? walls.filter(function (w) { return rD(w, s) + rD(w, e) <= effMx + 2 * mBound + 1.5; })
      : [];
    if (!localWalls.length && !blockingModels.length) return null;

    var N = [s, e];
    var addNode = function (x, y) {
      if (Math.hypot(x - s.x, y - s.y) + Math.hypot(e.x - x, e.y - y) > effMx + 1e-6) return;
      var cand = rectModel ? Object.assign({}, m, { x: x, y: y }) : { x: x, y: y, r: r };
      if (!inBoard(cand, B, r) || hitW(cand, cand, rectModel ? cand : r, walls)) return;
      if (!localBlockers.some(function (bo) { return ovl(bo, cand); })) N.push({ x: x, y: y });
    };

    localWalls.forEach(function (lw) {
      var dAng = rectModel ? (((m.a || 0) - (lw.a || 0)) * Math.PI / 180) : 0;
      var basePadX = rectModel ? (Math.abs(Math.cos(dAng)) * m.bw + Math.abs(Math.sin(dAng)) * m.l) / 2 : r;
      var basePadY = rectModel ? (Math.abs(Math.sin(dAng)) * m.bw + Math.abs(Math.cos(dAng)) * m.l) / 2 : r;
      var padX = basePadX + 0.14, padY = basePadY + 0.14;
      var a = lw.x0 - padX, b = lw.x1 + padX, c = lw.y0 - padY, d = lw.y1 + padY;
      var cx = (lw.x0 + lw.x1) / 2, cy = (lw.y0 + lw.y1) / 2;
      var rot = isRotRect(lw);
      var pts = [[a, c], [b, c], [a, d], [b, d], [a, cy], [b, cy], [cx, c], [cx, d]];
      if (rectModel) {
        var wPadX = basePadX + 0.62, wPadY = basePadY + 0.62;
        pts.push(
          [lw.x0 - wPadX, lw.y0 - wPadY],
          [lw.x1 + wPadX, lw.y0 - wPadY],
          [lw.x0 - wPadX, lw.y1 + wPadY],
          [lw.x1 + wPadX, lw.y1 + wPadY]
        );
      }
      pts.forEach(function (pt) {
        if (rot) {
          var wp = rotPt({ x: pt[0], y: pt[1] }, lw);
          addNode(wp.x, wp.y);
        } else {
          addNode(pt[0], pt[1]);
        }
      });
    });

    (blockingModels.length ? localBlockers.slice(0, 10) : []).forEach(function (o) {
      var clr = (isR(o) ? Math.hypot(o.l, o.bw) / 2 : rOf(o)) + mBound + 0.14;
      for (var ang = 0; ang < 360; ang += 45) {
        var radA = ang * Math.PI / 180;
        addNode(o.x + Math.cos(radA) * clr, o.y + Math.sin(radA) * clr);
      }
    });

    var nLen = N.length;
    if (nLen <= 2) {
      if (!directClearB || (rectModel && !fly)) return null;
      var directPen = (fly || passDense) ? 0 : wallPen(s, e, k, r, localWalls);
      return directLen + directPen <= mx + 1e-9 ? { len: directLen + directPen, pts: [e], climbed: directPen > 0, pen: directPen } : null;
    }

    var D = new Float64Array(nLen), P = new Int32Array(nLen), V = new Uint8Array(nLen), C = new Float64Array(nLen);
    D.fill(1e9); P.fill(-1); D[0] = 0;

    for (;;) {
      var u = -1, bestF = 1e9;
      for (var ni = 0; ni < nLen; ni++) {
        if (!V[ni] && D[ni] < 1e9) {
          var fEst = D[ni] + dist(e, N[ni]);
          if (fEst < bestF) { bestF = fEst; u = ni; }
        }
      }
      if (u < 0 || u === 1 || bestF > mx + 1e-9) break;
      V[u] = 1;

      var nu = N[u];
      for (var i = 0; i < nLen; i++) {
        if (V[i]) continue;
        var q = N[i], base = D[u] + dist(q, nu), remMin = dist(e, q);
        if (base >= D[i] || base + remMin > mx + 1e-9 || !okB(nu, q)) continue;
        var hw = !fly && !passDense && localWalls.length > 0 && hitW(nu, q, R, localWalls);
        if (hw && rectModel) continue;
        var pen = hw ? wallPen(nu, q, k, r, localWalls) : 0;
        var tot = base + pen;
        if (tot < D[i] && tot + remMin <= mx + 1e-9) {
          D[i] = tot; P[i] = u; C[i] = C[u] + pen;
        }
      }
    }

    if (D[1] >= 1e9) return null;
    var pts = [];
    for (var cur = 1; cur !== 0 && cur >= 0; cur = P[cur]) pts.unshift(N[cur]);
    return { len: D[1], pts: pts, climbed: C[1] > 0, pen: C[1] };
  }

  function ptLos(a, b, mA, mB, terrain, wallsArg) {
    var T = extractTerrain(terrain, wallsArg);
    if (T.wall.length && wallsBlockRay(a, b, T.wall)) return false;
    var pA = mA || a, pB = mB || b;
    if (T.ruin.length) {
      var groups = ruinGroups(T.ruin);
      for (var i = 0; i < groups.length; i++) {
        var grp = groups[i];
        if (grp.some(function (r) { return segBox(a, b, r); }) &&
            !grp.some(function (r) { return inRect(pA, r) || inRect(pB, r); })) return false;
      }
    }
    return !customTerrainKeys(T).some(function (tid) {
      var def = WH.terrainTypes[tid];
      return def && typeof def.blocksLos === 'function' && def.blocksLos(a, b, pA, pB, T[tid]);
    });
  }

  function isHidden15Model(m, o, t, curTurn, T, customIds) {
    var turn = curTurn != null ? curTurn : 0;
    var ibs = /Infantry|Beast|Swarm/i.test((t && t.kw) || '');
    var silent = (turn - (t && t.lastShotTurn != null ? t.lastShotTurn : -99)) > 1;
    var detR = (t && t.detectRange) || 15;
    if (ibs && silent && inRuin(o, T.ruin) && shapeD(m, o) > detR + 1e-6) return true;
    var cIds = customIds || customTerrainKeys(T);
    return cIds.some(function (tid) {
      var def = WH.terrainTypes[tid];
      return def && typeof def.isHiddenFrom === 'function' && def.isHiddenFrom(m, o, t, turn, T[tid]);
    });
  }

  function mSeeM(m, o, t, curTurn, terrain, wallsArg, preA) {
    if (!m || !o || o.placed === false) return false;
    var T = extractTerrain(terrain, wallsArg);
    var customIds = customTerrainKeys(T);
    if (isHidden15Model(m, o, t, curTurn, T, customIds)) return false;
    var hasLosBlockers = T.wall.length > 0 || T.ruin.length > 0 || customIds.length > 0;
    if (!hasLosBlockers) return true;

    // Fast analytical pair-directed tangent & hull closest-point check
    var aimA = pairAimPts(m, o), aimB = pairAimPts(o, m);
    for (var i = 0; i < aimA.length; i++) {
      for (var j = 0; j < aimB.length; j++) {
        if (ptLos(aimA[i], aimB[j], m, o, T)) return true;
      }
    }

    // Full dense perimeter fallback for tight wall-corner peeks & narrow gaps
    var A = preA || losPtsOf(m), B = losPtsOf(o);
    return B.some(function (b) {
      return A.some(function (a) { return ptLos(a, b, m, o, T); });
    });
  }

  function mSeeU(m, t, curTurn, terrain, wallsArg) {
    var turn = curTurn != null ? curTurn : 0, T = extractTerrain(terrain, wallsArg);
    var A = null;
    return ((t && t.models) || []).some(function (o) {
      if (o.placed === false) return false;
      if (!A) A = losPtsOf(m);
      return mSeeM(m, o, t, turn, T, undefined, A);
    });
  }

  function partialCover(ms, t, terrain, wallsArg, cratersArg) {
    var T = extractTerrain(terrain, wallsArg, cratersArg);
    var targets = ((t && t.models) || []).filter(function (o) { return o.placed !== false; });
    if (!targets.length || !ms || !ms.length) return false;
    var customIds = customTerrainKeys(T);
    if (!T.wall.length && !T.ruin.length && !T.crater.length && !customIds.length) return false;
    var ibs = /Infantry|Beast|Swarm/i.test((t && t.kw) || '');
    var hasLosBlockers = T.wall.length > 0 || T.ruin.length > 0 || customIds.length > 0;
    var bCache = null;

    return ms.some(function (x) {
      var fm = x.m || x, A = losPtsOf(fm);
      return targets.every(function (o, idx) {
        if (ibs && (inRuin(o, T.ruin) || inCr(o, T.crater))) return true;
        if (customIds.some(function (tid) {
          var def = WH.terrainTypes[tid];
          return def && typeof def.grantsCoverInside === 'function' && def.grantsCoverInside(o, t, T[tid]);
        })) return true;
        if (!hasLosBlockers) return false;
        if (!bCache) bCache = targets.map(losPtsOf);
        return bCache[idx].some(function (b) {
          return A.every(function (a) { return !ptLos(a, b, fm, o, T); });
        });
      });
    });
  }

  function los(u, t, curTurn, terrain, wallsArg) {
    var turn = curTurn != null ? curTurn : 0, T = extractTerrain(terrain, wallsArg);
    return ((u && u.models) || []).some(function (m) { return m.placed !== false && mSeeU(m, t, turn, T); });
  }

  function hullPts(m, o, u, AL, board, terrain, maxBand) {
    var B = normBoard(board), T = normTerrain(terrain), r = rOf(m), rectM = isR(m);
    var mBound = rectM ? Math.hypot(m.l, m.bw) / 2 : r;
    var oBound = isR(o) ? Math.hypot(o.l, o.bw) / 2 : rOf(o);
    var band = maxBand != null ? maxBand : ENGAGEMENT_RANGE;
    var scanRad = oBound + band + 2 * mBound + 1.0;

    var nearList = (AL || []).filter(function (z) {
      return z && z.placed !== false && z.id !== m.id &&
        dist(z, o) <= scanRad + (isR(z) ? Math.hypot(z.l, z.bw) / 2 : rOf(z));
    });

    // 11e 13.06 & 14.01: Vehicles may enter ground-level Terrain Areas (terrain.ruin), blocked only by solid walls (hitW)
    var okQ = function (q) {
      var M = rectM ? Object.assign({}, m, q) : { id: m.id, x: q.x, y: q.y, r: r };
      if (!inBoard(M, B, r) || hitW(M, M, rectM ? M : r, T)) return false;
      return !nearList.some(function (nz) { return ovl(nz, M); }) && shapeD(M, o) <= band + 1e-6;
    };

    var out = [], dCenter = dist(m, o);
    if (dCenter > 1e-6) {
      var wantGap = Math.max(0.08, band - 0.05);
      if (!rectM && !isR(o)) {
        var stopDist = r + rOf(o) + wantGap;
        var qDir = dCenter > stopDist
          ? { x: o.x + ((m.x - o.x) / dCenter) * stopDist, y: o.y + ((m.y - o.y) / dCenter) * stopDist }
          : { x: m.x, y: m.y };
        if (okQ(qDir)) out.push(qDir);
      } else {
        var lo = 0, hi = dCenter;
        for (var bs = 0; bs < 18; bs++) {
          var mid = (lo + hi) / 2;
          var qm = Object.assign({}, m, { x: m.x + ((o.x - m.x) * mid) / dCenter, y: m.y + ((o.y - m.y) * mid) / dCenter });
          if (shapeD(qm, o) > wantGap) lo = mid;
          else hi = mid;
        }
        var qHullRay = { x: m.x + ((o.x - m.x) * hi) / dCenter, y: m.y + ((o.y - m.y) * hi) / dCenter };
        if (okQ(qHullRay)) out.push(qHullRay);
      }
    }

    var shells = band > 1.05 ? [band - 0.06, 0.92, 0.15] : [Math.max(0.08, band - 0.06), 0.12];
    if (!rectM && !isR(o)) {
      var baseAng = Math.atan2(m.y - o.y, m.x - o.x), sumR = r + rOf(o);
      [0, 0.35, -0.35, 0.72, -0.72, 1.15, -1.15, 1.65, -1.65, 2.2, -2.2, Math.PI].forEach(function (off) {
        var ca = Math.cos(baseAng + off), sa = Math.sin(baseAng + off);
        shells.forEach(function (sh) {
          var qc = { x: o.x + ca * (sumR + sh), y: o.y + sa * (sumR + sh) };
          if (okQ(qc)) out.push(qc);
        });
      });
    } else {
      var extraOff = rectM ? Math.min(m.l, m.bw) / 2 : r;
      ptsOf(o).slice(1).forEach(function (p) {
        var nr = Math.atan2(p.y - o.y, p.x - o.x);
        [0, 0.45, -0.45].forEach(function (fanOff) {
          var ct = Math.cos(nr + fanOff), st = Math.sin(nr + fanOff);
          shells.forEach(function (sh) {
            var qr = { x: p.x + ct * (extraOff + sh), y: p.y + st * (extraOff + sh) };
            if (okQ(qr)) out.push(qr);
          });
        });
      });
    }

    return out.sort(function (a, b) { return dist(a, m) - dist(b, m); });
  }

  function free(q, all, r, board, terrain) {
    var rad = r != null ? r : baseR(''), B = normBoard(board), T = normTerrain(terrain);
    var cand = Object.assign({}, q, { r: rad });
    return inBoard(cand, B, rad) && !hitW(q, q, rad, T) &&
      !(all || []).some(function (o) { return o.placed !== false && ovl(o, cand); });
  }

  function okPos(map, p, x, y, all, ignore, r, kw, S, board, terrain) {
    var rad = r != null ? r : baseR(''), B = normBoard(board), T = normTerrain(terrain);
    var Q = isR(S) ? Object.assign({}, S, { x: x, y: y }) : null;
    var P = Q || { x: x, y: y, r: rad };
    if (!inBoard(P, B, rad)) return 'Off the board';
    if (hitW(P, P, Q || rad, T)) return 'Cannot deploy inside a wall (Ruins)';
    if (!footprintInZone(map, p, x, y, rad, Q, B)) return 'Outside your deployment zone';
    if ((all || []).some(function (m) { return m.placed !== false && m.id !== ignore && ovl(m, P); })) {
      return 'Overlaps another model';
    }
    return '';
  }

  function autoLayout(map, p, n, all, X, r, kw, A, S, board, terrain) {
    if (!n || n <= 0) return [];
    var rad = r != null ? r : baseR(''), k = kw || '';
    var B = normBoard(board), T = normTerrain(terrain), list = all || [], rectS = isR(S);
    var stepSp = Math.max(SP, rectS ? Math.hypot(S.l, S.bw) + 0.2 : 2 * rad + 0.1);
    var colOpts = [5, 4, 3, 2, n];
    var makePt = function (x, y) {
      return rectS ? { x: x, y: y, r: rad, l: S.l, bw: S.bw, a: S.a || 0 } : { x: x, y: y, r: rad };
    };

    for (var ci = 0; ci < colOpts.length; ci++) {
      var cols = colOpts[ci];
      if (cols > n && cols !== n) continue;
      var c = Math.min(cols, n), pts = [];
      for (var i = 0; i < n; i++) pts.push(makePt((i % c) * stepSp, Math.floor(i / c) * stepSp));
      if (!coh(pts).ok) continue;

      var mx = pts.reduce(function (s, q) { return s + q.x; }, 0) / n;
      var my = pts.reduce(function (s, q) { return s + q.y; }, 0) / n;
      var off = pts.map(function (q) { return { x: q.x - mx, y: q.y - my }; });
      var rect = X ? X.rect : zoneRectFor(map, p, B);
      var cx = A ? A.x : (rect[0] + rect[2]) / 2, cy = A ? A.y : (rect[1] + rect[3]) / 2;
      var an = [];
      for (var ax = rect[0]; ax <= rect[2]; ax += 0.5) {
        for (var ay = rect[1]; ay <= rect[3]; ay += 0.5) an.push([ax, ay]);
      }
      an.sort(function (u, v) { return Math.hypot(u[0] - cx, u[1] - cy) - Math.hypot(v[0] - cx, v[1] - cy); });
      for (var ai = 0; ai < an.length; ai++) {
        var t = off.map(function (o) { return makePt(an[ai][0] + o.x, an[ai][1] + o.y); });
        if (t.every(function (q) { return X ? X.pm(q) : !okPos(map, p, q.x, q.y, list, undefined, rad, k, S, B, T); }) &&
            (!X || !X.ok || X.ok(t))) return t;
      }
    }
    return null;
  }

  Object.assign((WH.geometry = WH.geometry || {}), {
    ENGAGEMENT_RANGE, OBJ_MARKER_RADIUS, SP, normTerrain, inBoard,
    baseR, rOf, dist, segD, isR, isRotRect, rectObb, rotPt, unrotPt, rotateRectAround, rectBounds,
    frame, corners, box, satOv, ptR, polyD,
    shapeD, ed: shapeD, ovl, ovlG: ovl, hull, sweepHit, ptPolyD, segCross,
    segPolyD, blkSeg, ptsOf, losPtsOf, pairAimPts, wallsBlockRay, segBox, rD, segX, wDist, inRect, ruinGroups,
    er, inER, eligM, coh, cen, hullPt, hitW, inRuin, inCr, crossCr,
    wallPen, findPath, ptLos, isHidden15Model, mSeeM, mSeeU, partialCover, los, hullPts, free, okPos, autoLayout
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);