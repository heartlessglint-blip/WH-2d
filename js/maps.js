// js/maps.js
// Warhammer 40,000 (11th Edition) — Official Battlefield Dimensions, 7 Deployment Maps & 21 Dedicated Chapter Approved Terrain Blueprints (7 Maps × Layouts A / B / C)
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

  /* ---- 1. Official 11th Edition Battlefield Tiers & Selectable Terrain Presets ---- */

  var BOARD_TIERS = {
    500:  { points: 500,  W: 44, H: 30, dp: 1, label: '500 pts \u2014 Combat Patrol (44" \u00d7 30", 1 DP)' },
    1000: { points: 1000, W: 44, H: 60, dp: 2, label: '1000 pts \u2014 Incursion (44" \u00d7 60", 2 DP)' },
    2000: { points: 2000, W: 44, H: 60, dp: 3, label: '2000 pts \u2014 Strike Force (44" \u00d7 60", 3 DP)' }
  };

  var TERRAIN_LAYOUTS = {
    A: {
      id: 'A',
      name: 'Layout A \u2014 Citadel Bastions (Balanced Standard)',
      shortName: 'Layout A (Balanced)',
      desc: 'Balanced Chapter Approved layout combining 3-wall U-Bunker & Parapet Home Redoubts, Split-Wing Citadels, Canted L-Bastions, Spine Pillboxes, and Flank Shell Craters.'
    },
    B: {
      id: 'B',
      name: 'Layout B \u2014 Urban Courtyards & Assault Alleys (Melee Lanes)',
      shortName: 'Layout B (Melee Lanes)',
      desc: '4-Wall Courtyard Plazas, Twin-Wall Street Corridors, Inward U-Courtyards, and Wall-Free Open Ruin Breach Pads (15" Hidden for infantry, drivable by vehicles).'
    },
    C: {
      id: 'C',
      name: 'Layout C \u2014 Shattered Monolith & Crater Bowls (Combined Arms)',
      shortName: 'Layout C (Combined Arms)',
      desc: 'Drive-Through Twin-Curtain Central Monoliths shut down cross-board sniping while Exposed Crater Expansions, Overwatch Bunkers, and Standalone Solid Tank Barricades reward combined arms.'
    }
  };

  if (WH.data) {
    WH.data.boardTiers = BOARD_TIERS;
    WH.data.terrainLayouts = TERRAIN_LAYOUTS;
  }

  function boardForPoints(points) {
    return Object.assign({}, BOARD_TIERS[+points] || BOARD_TIERS[1000]);
  }

  function normBoard(board) {
    if (typeof board === 'number') return boardForPoints(board);
    return {
      W: board && board.W != null ? board.W : BOARD_TIERS[1000].W,
      H: board && board.H != null ? board.H : BOARD_TIERS[1000].H,
      layout: board && board.layout ? String(board.layout).toUpperCase() : undefined
    };
  }

  function listTerrainLayouts() {
    return Object.keys(TERRAIN_LAYOUTS).map(function (id) { return TERRAIN_LAYOUTS[id]; });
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

  /* ---- 2. Orientation-Independent Local Map Frame (Fixes 44x30 vs 44x60 Axis Flip) ---- */

  function r5(v) { return Math.round(v * 2) / 2; }
  function r4(v) { return Math.round(v * 4) / 4; }
  function r1000(v) { return Math.round(v * 1000) / 1000; }

  function normDeg(deg) {
    if (!deg) return 0;
    var a = (((deg % 360) + 540) % 360) - 180;
    if (Math.abs(a + 180) < 1e-6) a = 180;
    return Math.abs(a) < 1e-6 ? 0 : r1000(a);
  }

  function getMapFrame(longEdge, board) {
    var B = normBoard(board);
    // Long-edge maps always deploy along max(W, H); Short-edge maps always deploy along min(W, H)
    var depthAlongX = longEdge ? (B.H >= B.W) : (B.W > B.H);
    var Lc = depthAlongX ? B.H : B.W;
    var Ld = depthAlongX ? B.W : B.H;
    var compact = Math.min(B.W, B.H) < 40 || Math.max(B.W, B.H) < 50;
    return { W: B.W, H: B.H, longEdge: !!longEdge, depthAlongX: depthAlongX, Lc: Lc, Ld: Ld, compact: compact };
  }

  function toBoardPt(pt, F) {
    return F.depthAlongX ? { x: pt.d, y: pt.a } : { x: pt.a, y: pt.d };
  }

  function fromBoardPt(x, y, F) {
    return F.depthAlongX ? { a: y, d: x } : { a: x, d: y };
  }

  function toBoardRect(rc, F) {
    var out = F.depthAlongX
      ? {
          x0: Math.min(rc.d0, rc.d1), x1: Math.max(rc.d0, rc.d1),
          y0: Math.min(rc.a0, rc.a1), y1: Math.max(rc.a0, rc.a1)
        }
      : {
          x0: Math.min(rc.a0, rc.a1), x1: Math.max(rc.a0, rc.a1),
          y0: Math.min(rc.d0, rc.d1), y1: Math.max(rc.d0, rc.d1)
        };
    var ba = normDeg(F.depthAlongX ? -(rc.a || 0) : (rc.a || 0));
    if (ba) out.a = ba;
    if (rc.g != null) out.g = rc.g;
    return out;
  }

  function rotLocalPt(pt, F) {
    return { a: r1000(F.Lc - pt.a), d: r1000(F.Ld - pt.d) };
  }

  function rotLocalRect(rc, F) {
    var out = {
      a0: r1000(F.Lc - rc.a1),
      a1: r1000(F.Lc - rc.a0),
      d0: r1000(F.Ld - rc.d1),
      d1: r1000(F.Ld - rc.d0)
    };
    if (rc && rc.a) out.a = normDeg(rc.a);
    if (rc && rc.g != null) out.g = rc.g;
    return out;
  }

  function rotateLocalPtAround(pt, pivotA, pivotD, deg) {
    if (!deg) return { a: pt.a, d: pt.d };
    var t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var da = pt.a - pivotA, dd = pt.d - pivotD;
    return {
      a: r1000(pivotA + da * c + dd * s),
      d: r1000(pivotD - da * s + dd * c)
    };
  }

  function rotateLocalRectAround(rc, pivotA, pivotD, deg) {
    if (!rc) return rc;
    var curA = rc.a || 0;
    if (!deg) return Object.assign({}, rc, curA ? { a: normDeg(curA) } : {});
    var ca = (rc.a0 + rc.a1) / 2, cd = (rc.d0 + rc.d1) / 2;
    var sa = rc.a1 - rc.a0, sd = rc.d1 - rc.d0;
    var nc = rotateLocalPtAround({ a: ca, d: cd }, pivotA, pivotD, deg);
    var na = normDeg(curA + deg);
    var out = {
      a0: r1000(nc.a - sa / 2),
      a1: r1000(nc.a + sa / 2),
      d0: r1000(nc.d - sd / 2),
      d1: r1000(nc.d + sd / 2)
    };
    if (na) out.a = na;
    if (rc.g != null) out.g = rc.g;
    return out;
  }

  function rotBoardRect(br, board) {
    var B = normBoard(board);
    var out = {
      x0: r1000(B.W - br.x1),
      x1: r1000(B.W - br.x0),
      y0: r1000(B.H - br.y1),
      y1: r1000(B.H - br.y0)
    };
    if (br && br.a) out.a = normDeg(br.a);
    if (br && br.g != null) out.g = br.g;
    return out;
  }

  function rotateBoardRectAround(br, pivotX, pivotY, deg) {
    var G = geo();
    if (G.rotateRectAround) return G.rotateRectAround(br, pivotX, pivotY, deg);
    if (!br || !deg) return Object.assign({}, br);
    var cx = (br.x0 + br.x1) / 2, cy = (br.y0 + br.y1) / 2;
    var bw = br.x1 - br.x0, l = br.y1 - br.y0;
    var t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = cx - pivotX, dy = cy - pivotY;
    var nx = pivotX + dx * c + dy * s, ny = pivotY - dx * s + dy * c;
    var na = normDeg((br.a || 0) + deg);
    var out = Object.assign({}, br, {
      x0: r1000(nx - bw / 2), x1: r1000(nx + bw / 2),
      y0: r1000(ny - l / 2),  y1: r1000(ny + l / 2)
    });
    if (na) out.a = na;
    else delete out.a;
    return out;
  }

  function rotateBoardGroup(pieces, pivotX, pivotY, deg) {
    return (pieces || []).map(function (p) { return rotateBoardRectAround(p, pivotX, pivotY, deg); });
  }

  function depthShortEdge(board) {
    var F = getMapFrame(false, board);
    return F.compact ? 11 : 18;
  }

  function depthLongEdge(board) {
    var F = getMapFrame(true, board);
    return F.compact ? 9 : 12;
  }

  function depthForward(board) {
    var F = getMapFrame(false, board);
    return F.compact ? 13 : 15;
  }

  /* ---- 3. Exact 11th Edition Zone Shapes, Bounding Rects, Distances & SVG Paths ---- */

  var MAP_SPECS = {
    dow: {
      name: 'Dawn of War',
      longEdge: true,
      describe: function (F) {
        var z = F.compact ? 9 : 12;
        return 'Dawn of War (Long edges, ' + z + '" deep, ' + (F.Ld - 2 * z) + '" gap)';
      },
      p1BoundD: function (F) { return F.compact ? 9 : 12; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) { return d < (F.compact ? 9 : 12); },
      svgP1: function (F, toSvg) {
        var z = F.compact ? 9 : 12;
        var p0 = toSvg(0, 0), p1 = toSvg(F.Lc, 0), p2 = toSvg(F.Lc, z), p3 = toSvg(0, z);
        return 'M ' + p0 + ' L ' + p1 + ' L ' + p2 + ' L ' + p3 + ' Z';
      }
    },
    han: {
      name: 'Hammer and Anvil',
      longEdge: false,
      describe: function (F) {
        var z = F.compact ? 11 : 18;
        return 'Hammer and Anvil (Short edges, ' + z + '" deep, ' + (F.Ld - 2 * z) + '" gap)';
      },
      p1BoundD: function (F) { return F.compact ? 11 : 18; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) { return d < (F.compact ? 11 : 18); },
      svgP1: function (F, toSvg) {
        var z = F.compact ? 11 : 18;
        var p0 = toSvg(0, 0), p1 = toSvg(F.Lc, 0), p2 = toSvg(F.Lc, z), p3 = toSvg(0, z);
        return 'M ' + p0 + ' L ' + p1 + ' L ' + p2 + ' L ' + p3 + ' Z';
      }
    },
    tip: {
      name: 'Tipping Point',
      longEdge: false,
      describe: function (F) {
        var lo = F.compact ? 9 : 12, hi = F.compact ? 14 : 20;
        return 'Tipping Point (Short-edge step, ' + lo + '"\u2013' + hi + '" deep, ' + (F.Ld - 2 * hi) + '" centre gap)';
      },
      p1BoundD: function (F) { return F.compact ? 14 : 20; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) {
        var lo = F.compact ? 9 : 12, hi = F.compact ? 14 : 20;
        return d < (a <= F.Lc * 0.5 ? hi : lo);
      },
      svgP1: function (F, toSvg) {
        var lo = F.compact ? 9 : 12, hi = F.compact ? 14 : 20, m = F.Lc * 0.5;
        return 'M ' + toSvg(0, 0) + ' L ' + toSvg(F.Lc, 0) + ' L ' + toSvg(F.Lc, lo) +
          ' L ' + toSvg(m, lo) + ' L ' + toSvg(m, hi) + ' L ' + toSvg(0, hi) + ' Z';
      }
    },
    swp: {
      name: 'Sweeping Engagement',
      longEdge: true,
      describe: function (F) {
        var lo = F.compact ? 6 : 8, hi = F.compact ? 10 : 14;
        return 'Sweeping Engagement (Long-edge step, ' + lo + '"\u2013' + hi + '" deep, ' + (F.Ld - 2 * hi) + '" centre gap)';
      },
      p1BoundD: function (F) { return F.compact ? 10 : 14; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) {
        var lo = F.compact ? 6 : 8, hi = F.compact ? 10 : 14;
        return d < (a <= F.Lc * 0.5 ? hi : lo);
      },
      svgP1: function (F, toSvg) {
        var lo = F.compact ? 6 : 8, hi = F.compact ? 10 : 14, m = F.Lc * 0.5;
        return 'M ' + toSvg(0, 0) + ' L ' + toSvg(F.Lc, 0) + ' L ' + toSvg(F.Lc, lo) +
          ' L ' + toSvg(m, lo) + ' L ' + toSvg(m, hi) + ' L ' + toSvg(0, hi) + ' Z';
      }
    },
    snd: {
      name: 'Search and Destroy',
      longEdge: true,
      describe: function (F) {
        var r = F.compact ? 6 : 9;
        return 'Search and Destroy (Table quarters, ' + r + '" centre circle, ' + (2 * r) + '" arc gap)';
      },
      p1BoundD: function (F) { return F.Ld * 0.5; },
      p1BoundA: function (F) { return [0, F.Lc * 0.5]; },
      inP1: function (a, d, F) {
        var r = F.compact ? 6 : 9, ca = F.Lc * 0.5, cd = F.Ld * 0.5;
        return a < ca && d < cd && Math.hypot(a - ca, d - cd) > r;
      },
      svgP1: function (F, toSvg) {
        var r = F.compact ? 6 : 9, ca = F.Lc * 0.5, cd = F.Ld * 0.5;
        var pts = [toSvg(0, 0), toSvg(ca, 0), toSvg(ca, cd - r)];
        for (var s = 1; s <= 12; s++) {
          var th = -Math.PI / 2 - (s / 12) * (Math.PI / 2);
          pts.push(toSvg(ca + r * Math.cos(th), cd + r * Math.sin(th)));
        }
        pts.push(toSvg(0, cd));
        return 'M ' + pts.join(' L ') + ' Z';
      }
    },
    cru: {
      name: 'Crucible of Battle',
      longEdge: false,
      describe: function (F) {
        var h = F.Ld * 0.5;
        var gap = ((F.Lc * h) / Math.hypot(F.Lc, h)).toFixed(1);
        return 'Crucible of Battle (Diagonal wedges, ' + gap + '" gap)';
      },
      p1BoundD: function (F) { return F.Ld * 0.5; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) {
        return d < (F.Ld * 0.5) * (1 - a / F.Lc);
      },
      svgP1: function (F, toSvg) {
        return 'M ' + toSvg(0, 0) + ' L ' + toSvg(F.Lc, 0) + ' L ' + toSvg(0, F.Ld * 0.5) + ' Z';
      }
    },
    fwd: {
      name: 'Clash of Patrols',
      longEdge: false,
      describe: function (F) {
        var z = F.compact ? 13 : 15;
        return 'Clash of Patrols (Short edges, ' + z + '" deep, ' + (F.Ld - 2 * z) + '" gap)';
      },
      p1BoundD: function (F) { return F.compact ? 13 : 15; },
      p1BoundA: function (F) { return [0, F.Lc]; },
      inP1: function (a, d, F) { return d < (F.compact ? 13 : 15); },
      svgP1: function (F, toSvg) {
        var z = F.compact ? 13 : 15;
        return 'M ' + toSvg(0, 0) + ' L ' + toSvg(F.Lc, 0) + ' L ' + toSvg(F.Lc, z) + ' L ' + toSvg(0, z) + ' Z';
      }
    }
  };

  function segPtDist(ax, ay, bx, by, px, py) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return Math.hypot(ax + t * dx - px, ay + t * dy - py);
  }

  function distToP1Local(specId, a, d, F) {
    var sp = MAP_SPECS[specId] || MAP_SPECS.dow;
    if (sp.inP1(a, d, F)) return 0;
    var ca = F.Lc * 0.5, cd = F.Ld * 0.5;
    if (specId === 'dow' || specId === 'han' || specId === 'fwd') {
      var z = sp.p1BoundD(F);
      var da = a < 0 ? -a : (a > F.Lc ? a - F.Lc : 0);
      var dd = d < 0 ? -d : (d > z ? d - z : 0);
      return Math.hypot(da, dd);
    }
    if (specId === 'tip' || specId === 'swp') {
      var hi = sp.p1BoundD(F);
      var lo = specId === 'tip' ? (F.compact ? 9 : 12) : (F.compact ? 6 : 8);
      return Math.min(
        segPtDist(0, hi, ca, hi, a, d),
        segPtDist(ca, hi, ca, lo, a, d),
        segPtDist(ca, lo, F.Lc, lo, a, d)
      );
    }
    if (specId === 'snd') {
      var r = F.compact ? 6 : 9;
      var dBox = Math.min(
        segPtDist(0, cd, ca - r, cd, a, d),
        segPtDist(ca, 0, ca, cd - r, a, d)
      );
      if (a <= ca && d <= cd) {
        return Math.min(dBox, Math.max(0, r - Math.hypot(a - ca, d - cd)));
      }
      var th = Math.atan2(d - cd, a - ca);
      var cTh = Math.max(-Math.PI, Math.min(-Math.PI / 2, th));
      return Math.min(dBox, Math.hypot(a - (ca + r * Math.cos(cTh)), d - (cd + r * Math.sin(cTh))));
    }
    if (specId === 'cru') {
      return segPtDist(0, cd, F.Lc, 0, a, d);
    }
    return Math.max(0, d - sp.p1BoundD(F));
  }

  /* ---- 4. 11th Edition Chapter Approved 3-Preset Terrain & 5-Objective Generator ---- */

  function objectivesLocalFor(mapId, F) {
    var Lc = F.Lc, Ld = F.Ld, c = F.compact;
    var home1, exp1;
    if (mapId === 'dow') {
      home1 = { a: r5(Lc * 0.50), d: c ? 5.5 : 6.0 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50 - (c ? 0 : 2.5)) };
    } else if (mapId === 'han') {
      home1 = { a: r5(Lc * 0.50), d: c ? 5.5 : 9.0 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50 - (c ? 0 : 2.5)) };
    } else if (mapId === 'fwd') {
      home1 = { a: r5(Lc * 0.50), d: c ? 6.5 : 7.5 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50 - (c ? 0 : 2.0)) };
    } else if (mapId === 'tip') {
      home1 = { a: r5(Lc * 0.62), d: c ? 4.5 : 6.0 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50 + (c ? 2.0 : 3.0)) };
    } else if (mapId === 'swp') {
      home1 = { a: r5(Lc * 0.30), d: c ? 4.5 : 6.0 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50 + (c ? 1.5 : 2.5)) };
    } else if (mapId === 'snd') {
      home1 = { a: r5(Lc * 0.24), d: r5(Ld * 0.24) };
      exp1  = { a: r5(Lc * 0.22), d: r5(Ld * 0.74) };
    } else if (mapId === 'cru') {
      home1 = { a: r5(Lc * 0.27), d: r5(Ld * 0.16) };
      exp1  = { a: r5(Lc * 0.76), d: r5(Ld * 0.35) };
    } else {
      home1 = { a: r5(Lc * 0.50), d: 6.0 };
      exp1  = { a: r5(Lc * 0.20), d: r5(Ld * 0.50) };
    }
    var home0 = rotLocalPt(home1, F);
    var exp2  = rotLocalPt(exp1, F);
    var cen   = { a: r5(Lc * 0.50), d: r5(Ld * 0.50) };
    return [home0, home1, exp1, cen, exp2];
  }

  function localCorners(rc) {
    if (!rc.a || Math.abs(rc.a % 180) <= 1e-6) {
      return [
        { x: rc.a0, y: rc.d0 }, { x: rc.a1, y: rc.d0 },
        { x: rc.a1, y: rc.d1 }, { x: rc.a0, y: rc.d1 }
      ];
    }
    var ca = (rc.a0 + rc.a1) / 2, cd = (rc.d0 + rc.d1) / 2;
    var hw = (rc.a1 - rc.a0) / 2, hl = (rc.d1 - rc.d0) / 2;
    var t = rc.a * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (pair) {
      return {
        x: ca + s * hl * pair[0] + c * hw * pair[1],
        y: cd + c * hl * pair[0] - s * hw * pair[1]
      };
    });
  }

  function unrotLocalPt(pt, rc) {
    if (!rc.a || Math.abs(rc.a % 180) <= 1e-6) return pt;
    var ca = (rc.a0 + rc.a1) / 2, cd = (rc.d0 + rc.d1) / 2;
    var t = rc.a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var da = pt.a - ca, dd = pt.d - cd;
    return { a: ca + da * c - dd * s, d: cd + da * s + dd * c };
  }

  function polyOverlap2D(P, Q) {
    var G = geo();
    if (G.satOv) return G.satOv(P, Q);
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

  function polyGap2D(P, Q) {
    if (polyOverlap2D(P, Q)) return 0;
    var G = geo();
    if (G.polyD) return G.polyD(P, Q);
    var best = 1e9, pairs = [[P, Q], [Q, P]];
    for (var k = 0; k < 2; k++) {
      var A = pairs[k][0], B = pairs[k][1];
      for (var j = 0; j < A.length; j++) {
        for (var i = 0; i < B.length; i++) {
          var bNext = B[(i + 1) % B.length];
          var d = segPtDist(B[i].x, B[i].y, bNext.x, bNext.y, A[j].x, A[j].y);
          if (d < best) best = d;
        }
      }
    }
    return best;
  }

  function rectsGap(p, q) {
    if ((!p.a || Math.abs(p.a % 180) <= 1e-6) && (!q.a || Math.abs(q.a % 180) <= 1e-6)) {
      var da = Math.max(p.a0 - q.a1, q.a0 - p.a1, 0);
      var dd = Math.max(p.d0 - q.d1, q.d0 - p.d1, 0);
      return Math.hypot(da, dd);
    }
    return polyGap2D(localCorners(p), localCorners(q));
  }

  function rectPtDistLocal(rc, pt) {
    var u = unrotLocalPt(pt, rc);
    return Math.hypot(
      Math.max(rc.a0 - u.a, 0, u.a - rc.a1),
      Math.max(rc.d0 - u.d, 0, u.d - rc.d1)
    );
  }

  function rectInsideMarginLocal(rc, Lc, Ld, margin) {
    if (!rc.a || Math.abs(rc.a % 180) <= 1e-6) {
      return !(rc.a0 < margin || rc.a1 > Lc - margin || rc.d0 < margin || rc.d1 > Ld - margin);
    }
    return localCorners(rc).every(function (c) {
      return c.x >= margin - 1e-6 && c.x <= Lc - margin + 1e-6 &&
             c.y >= margin - 1e-6 && c.y <= Ld - margin + 1e-6;
    });
  }

  function ptInsideRectPadLocal(pt, rc, padIn) {
    var u = unrotLocalPt(pt, rc);
    return u.a >= rc.a0 + padIn - 1e-6 && u.a <= rc.a1 - padIn + 1e-6 &&
           u.d >= rc.d0 + padIn - 1e-6 && u.d <= rc.d1 - padIn + 1e-6;
  }

  /* ---- Multi-Shape Oriented Terrain Builders (L-Ruin, U-Bunker, Street, Corner Courtyard, Wings, Bar Spine, Open Ruin, Crater, Wall) ---- */

  function makeCenteredRectLocal(ca, cd, sa, sd) {
    return {
      a0: r1000(ca - sa / 2), a1: r1000(ca + sa / 2),
      d0: r1000(cd - sd / 2), d1: r1000(cd + sd / 2)
    };
  }

  function buildLWallsLocal(fp, orient, wallThick, inset, armFrac) {
    var wa0 = r1000(fp.a0 + inset), wa1 = r1000(fp.a1 - inset);
    var wd0 = r1000(fp.d0 + inset), wd1 = r1000(fp.d1 - inset);
    var spanA = Math.max(1.5, wa1 - wa0), spanD = Math.max(1.5, wd1 - wd0);
    var legA = r1000(Math.min(spanA, Math.max(2.25, spanA * armFrac)));
    var legD = r1000(Math.min(spanD, Math.max(2.0,  spanD * armFrac)));
    var fromB = orient[0] === 'b', fromL = orient[1] === 'l';

    var bar = {
      a0: fromL ? wa0 : r1000(wa1 - legA),
      a1: fromL ? r1000(wa0 + legA) : wa1,
      d0: fromB ? wd0 : r1000(wd1 - wallThick),
      d1: fromB ? r1000(wd0 + wallThick) : wd1
    };
    var post = {
      a0: fromL ? wa0 : r1000(wa1 - wallThick),
      a1: fromL ? r1000(wa0 + wallThick) : wa1,
      d0: fromB ? wd0 : r1000(wd1 - legD),
      d1: fromB ? r1000(wd0 + legD) : wd1
    };
    return [bar, post].filter(function (w) { return w.a1 - w.a0 > 0.4 && w.d1 - w.d0 > 0.4; });
  }

  function buildUWallsLocal(fp, openSide, wallThick, inset, wingFrac) {
    var wa0 = r1000(fp.a0 + inset), wa1 = r1000(fp.a1 - inset);
    var wd0 = r1000(fp.d0 + inset), wd1 = r1000(fp.d1 - inset);
    var spanA = Math.max(2.0, wa1 - wa0), spanD = Math.max(2.0, wd1 - wd0);
    var wf = wingFrac != null ? wingFrac : 0.48;
    var side = openSide || 'bottom';
    var out = [];

    if (side === 'bottom' || side === 'top') {
      var backOnTop = side === 'bottom';
      var wingD = r1000(Math.min(spanD, Math.max(wallThick + 0.9, spanD * wf)));
      out.push({
        a0: wa0, a1: wa1,
        d0: backOnTop ? r1000(wd1 - wallThick) : wd0,
        d1: backOnTop ? wd1 : r1000(wd0 + wallThick)
      });
      var wdStart = backOnTop ? r1000(wd1 - wingD) : wd0;
      var wdEnd   = backOnTop ? wd1 : r1000(wd0 + wingD);
      out.push({ a0: wa0, a1: r1000(wa0 + wallThick), d0: wdStart, d1: wdEnd });
      out.push({ a0: r1000(wa1 - wallThick), a1: wa1, d0: wdStart, d1: wdEnd });
    } else {
      var backOnRight = side === 'left';
      var wingA = r1000(Math.min(spanA, Math.max(wallThick + 0.9, spanA * wf)));
      out.push({
        a0: backOnRight ? r1000(wa1 - wallThick) : wa0,
        a1: backOnRight ? wa1 : r1000(wa0 + wallThick),
        d0: wd0, d1: wd1
      });
      var waStart = backOnRight ? r1000(wa1 - wingA) : wa0;
      var waEnd   = backOnRight ? wa1 : r1000(wa0 + wingA);
      out.push({ a0: waStart, a1: waEnd, d0: wd0, d1: r1000(wd0 + wallThick) });
      out.push({ a0: waStart, a1: waEnd, d0: r1000(wd1 - wallThick), d1: wd1 });
    }
    return out.filter(function (w) { return w.a1 - w.a0 > 0.4 && w.d1 - w.d0 > 0.4; });
  }

  function buildStreetWallsLocal(fp, axis, wallThick, inset, lenFrac) {
    var wa0 = r1000(fp.a0 + inset), wa1 = r1000(fp.a1 - inset);
    var wd0 = r1000(fp.d0 + inset), wd1 = r1000(fp.d1 - inset);
    var ca = (wa0 + wa1) / 2, cd = (wd0 + wd1) / 2;
    var lf = lenFrac != null ? lenFrac : 0.82;
    if (axis === 'd') {
      var lenD = r1000(Math.max(2.0, (wd1 - wd0) * lf));
      return [
        { a0: wa0, a1: r1000(wa0 + wallThick), d0: r1000(cd - lenD / 2), d1: r1000(cd + lenD / 2) },
        { a0: r1000(wa1 - wallThick), a1: wa1, d0: r1000(cd - lenD / 2), d1: r1000(cd + lenD / 2) }
      ];
    }
    var lenA = r1000(Math.max(2.0, (wa1 - wa0) * lf));
    return [
      { a0: r1000(ca - lenA / 2), a1: r1000(ca + lenA / 2), d0: wd0, d1: r1000(wd0 + wallThick) },
      { a0: r1000(ca - lenA / 2), a1: r1000(ca + lenA / 2), d0: r1000(wd1 - wallThick), d1: wd1 }
    ];
  }

  function buildBarWallLocal(fp, side, wallThick, inset, lenFrac) {
    var wa0 = r1000(fp.a0 + inset), wa1 = r1000(fp.a1 - inset);
    var wd0 = r1000(fp.d0 + inset), wd1 = r1000(fp.d1 - inset);
    var ca = (wa0 + wa1) / 2, cd = (wd0 + wd1) / 2;
    var lf = lenFrac != null ? lenFrac : 0.78;
    var s = side || 'top';
    if (s === 'left' || s === 'right' || s === 'centerD') {
      var lenD = r1000(Math.max(2.0, (wd1 - wd0) * lf));
      var a0 = s === 'left' ? wa0 : (s === 'right' ? r1000(wa1 - wallThick) : r1000(ca - wallThick / 2));
      return [{ a0: a0, a1: r1000(a0 + wallThick), d0: r1000(cd - lenD / 2), d1: r1000(cd + lenD / 2) }];
    }
    var lenA = r1000(Math.max(2.0, (wa1 - wa0) * lf));
    var d0 = s === 'bottom' ? wd0 : (s === 'top' ? r1000(wd1 - wallThick) : r1000(cd - wallThick / 2));
    return [{ a0: r1000(ca - lenA / 2), a1: r1000(ca + lenA / 2), d0: d0, d1: r1000(d0 + wallThick) }];
  }

  function buildCenterSymWallsLocal(fp, style, wallThick, inset, armFrac) {
    var wa0 = r1000(fp.a0 + inset), wa1 = r1000(fp.a1 - inset);
    var wd0 = r1000(fp.d0 + inset), wd1 = r1000(fp.d1 - inset);
    var ca = (fp.a0 + fp.a1) / 2, cd = (fp.d0 + fp.d1) / 2;
    var mirrorInFp = function (w) {
      return {
        a0: r1000(2 * ca - w.a1), a1: r1000(2 * ca - w.a0),
        d0: r1000(2 * cd - w.d1), d1: r1000(2 * cd - w.d0)
      };
    };
    if (style === 'courtyardL' || style === 'ruinCorner') {
      var cw1 = buildLWallsLocal(fp, 'bl', wallThick, inset, armFrac != null ? armFrac : 0.40);
      return cw1.concat(cw1.map(mirrorInFp));
    }
    if (style === 'courtyardR') {
      var cwR = buildLWallsLocal(fp, 'br', wallThick, inset, armFrac != null ? armFrac : 0.40);
      return cwR.concat(cwR.map(mirrorInFp));
    }
    if (style === 'streetA' || style === 'ruinStreet') {
      return buildStreetWallsLocal(fp, 'a', wallThick, inset, armFrac != null ? armFrac : 0.76);
    }
    if (style === 'streetD') {
      return buildStreetWallsLocal(fp, 'd', wallThick, inset, armFrac != null ? armFrac : 0.76);
    }
    if (style === 'none' || style === 'ruinOpen') return [];
    // Default: staggered twin opposing wings ('wings' / 'ruinWings')
    var sa = fp.a1 - fp.a0;
    var insetA = Math.max(inset, 0.45);
    var wingLen = r1000(Math.min(sa * (armFrac != null ? armFrac : 0.42), sa / 2 - 0.2));
    var w1 = {
      a0: r1000(fp.a0 + insetA), a1: r1000(fp.a0 + insetA + wingLen),
      d0: wd0, d1: r1000(wd0 + wallThick)
    };
    return [w1, mirrorInFp(w1)];
  }

  function buildPieceWallsLocal(fp, kind, spec, wallThick, inset) {
    var sp = spec || {};
    var armF = sp.armFrac != null ? sp.armFrac : 0.68;
    if (kind === 'ruinL') return buildLWallsLocal(fp, sp.orient || 'tl', wallThick, inset, armF);
    if (kind === 'ruinU') return buildUWallsLocal(fp, sp.openSide || 'bottom', wallThick, inset, sp.wingFrac != null ? sp.wingFrac : 0.48);
    if (kind === 'ruinStreet') return buildStreetWallsLocal(fp, sp.axis || 'a', wallThick, inset, sp.lenFrac != null ? sp.lenFrac : 0.78);
    if (kind === 'ruinCorner') return buildCenterSymWallsLocal(fp, sp.orient === 'br' ? 'courtyardR' : 'courtyardL', wallThick, inset, sp.armFrac != null ? sp.armFrac : 0.40);
    if (kind === 'ruinWings') return buildCenterSymWallsLocal(fp, 'wings', wallThick, inset, sp.armFrac != null ? sp.armFrac : 0.42);
    if (kind === 'ruinBar') return buildBarWallLocal(fp, sp.side || 'top', wallThick, inset, sp.lenFrac != null ? sp.lenFrac : 0.78);
    if (kind === 'ruinOpen' || kind === 'ruin' || kind === 'crater') return [];
    return [];
  }

  var MAP_BLUEPRINTS = {};

  function registerMapBlueprints(mapId, def) {
    if (!mapId || !def) return;
    MAP_BLUEPRINTS[mapId] = Object.assign(MAP_BLUEPRINTS[mapId] || {}, def);
  }

  function createTerrainBuilder(F, objs, opts) {
    var o = opts || {};
    var Lc = F.Lc, Ld = F.Ld, c = F.compact;
    var cen = objs[3] || { a: Lc * 0.5, d: Ld * 0.5 };
    var wallT = o.wallT != null ? o.wallT : (c ? 0.85 : 1.0);
    var minFpGap = o.minFpGap != null ? o.minFpGap : (c ? 1.65 : 2.75);
    var minWallGap = o.minWallGap != null ? o.minWallGap : (c ? 4.25 : 5.25);
    var edgeFp = o.edgeFp != null ? o.edgeFp : (c ? 0.75 : 1.0);
    var edgePad = o.edgePad != null ? o.edgePad : (c ? 1.0 : 1.25);
    var objWallClear = o.objWallClear != null ? o.objWallClear : 1.15;

    var g = 0;
    var out = { ruin: [], cra: [], lwall: [], wallx: [], wally: [] };
    var fps = [];
    var wallGroups = [];

    var buildOffsets = function (maxShift) {
      var arr = [];
      var steps = Math.round(maxShift / 0.5);
      for (var ia = -steps; ia <= steps; ia++) {
        for (var id = -steps; id <= steps; id++) {
          var da = ia * 0.5, dd = id * 0.5;
          arr.push([da, dd, Math.hypot(da, dd)]);
        }
      }
      arr.sort(function (x, y) {
        var dDiff = Math.round((x[2] - y[2]) * 1e6) / 1e6;
        return dDiff || (Math.abs(x[1]) - Math.abs(y[1])) || (Math.abs(x[0]) - Math.abs(y[0]));
      });
      return arr;
    };

    var coverOffsets = buildOffsets(2.5);
    var freeOffsets  = buildOffsets(8.5);

    var wallsOk = function (newWalls, customMinGap) {
      var reqGap = customMinGap != null ? customMinGap : minWallGap;
      for (var i = 0; i < newWalls.length; i++) {
        var w = newWalls[i];
        if (!rectInsideMarginLocal(w, Lc, Ld, edgePad)) return false;
        for (var oi = 0; oi < objs.length; oi++) {
          if (rectPtDistLocal(w, objs[oi]) < objWallClear) return false;
        }
        for (var gi = 0; gi < wallGroups.length; gi++) {
          var wlist = wallGroups[gi];
          for (var wi = 0; wi < wlist.length; wi++) {
            if (rectsGap(w, wlist[wi]) < reqGap) return false;
          }
        }
      }
      return true;
    };

    var fpOk = function (fp, customMinFpGap) {
      var reqFp = customMinFpGap != null ? customMinFpGap : minFpGap;
      if (!rectInsideMarginLocal(fp, Lc, Ld, edgeFp)) return false;
      for (var i = 0; i < fps.length; i++) {
        if (rectsGap(fp, fps[i]) < reqFp) return false;
      }
      return true;
    };

    var addCenterPiece = function (spec) {
      var sp = spec || {};
      var kind = sp.kind || 'ruinWings';
      var sizes = Array.isArray(sp.sizes && sp.sizes[0]) ? sp.sizes : [sp.size || sp.sizes || [8.5, 5.25]];
      var angleDeg = sp.angle || 0;
      var inset = sp.inset != null ? sp.inset : (c ? 0.35 : 0.4);
      var wallStyle = sp.wallStyle || (kind === 'ruinCorner' ? 'courtyardL' : kind === 'ruinStreet' ? 'streetA' : kind === 'ruinOpen' || kind === 'crater' ? 'none' : 'wings');

      for (var si = 0; si < sizes.length; si++) {
        var sa = sizes[si][0], sd = sizes[si][1];
        var fp0 = makeCenteredRectLocal(cen.a, cen.d, sa, sd);
        var fp = angleDeg ? rotateLocalRectAround(fp0, cen.a, cen.d, angleDeg) : fp0;
        if (!fpOk(fp, sp.minFpGap)) continue;

        var wlist = [];
        if (kind !== 'crater' && kind !== 'ruinOpen' && wallStyle !== 'none') {
          var tryStyles = wallStyle === 'wings' ? ['wings'] : [wallStyle, 'wings'];
          for (var ti = 0; ti < tryStyles.length && !wlist.length; ti++) {
            var rawW = buildCenterSymWallsLocal(fp0, tryStyles[ti], wallT, inset, sp.armFrac);
            var rotW = angleDeg
              ? rawW.map(function (w) { return rotateLocalRectAround(w, cen.a, cen.d, angleDeg); })
              : rawW;
            // Ensure opposing center wall halves have >= 1.5" internal corridor clearance
            var halfN = Math.floor(rotW.length / 2);
            var innerOk = true;
            for (var aI = 0; aI < halfN && innerOk; aI++) {
              for (var bI = halfN; bI < rotW.length; bI++) {
                if (rectsGap(rotW[aI], rotW[bI]) < 1.5) { innerOk = false; break; }
              }
            }
            if (innerOk && wallsOk(rotW, sp.minWallGap)) wlist = rotW;
          }
          if (!wlist.length) continue;
        }

        var id = ++g;
        fps.push(fp);
        if (kind === 'crater') {
          out.cra.push(Object.assign({}, toBoardRect(fp, F), { g: id }));
        } else {
          out.ruin.push(Object.assign({}, toBoardRect(fp, F), { g: id }));
          wlist.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id })); });
          if (wlist.length) wallGroups.push(wlist);
        }
        return true;
      }
      return false;
    };

    var addSymPiece = function (spec) {
      var sp = spec || {};
      var kind = sp.kind || 'ruinL';
      var anchor = sp.anchor || { a: Lc * 0.25, d: Ld * 0.25 };
      var sizes = Array.isArray(sp.sizes && sp.sizes[0]) ? sp.sizes : [sp.size || sp.sizes || [7.5, 4.5]];
      var mustCover = sp.mustCover || null;
      var angleDeg = sp.angle || 0;
      var offsets = sp.fixed ? [[0, 0, 0]] : (mustCover ? coverOffsets : freeOffsets);
      var padIn = sp.padIn != null ? sp.padIn : (c ? 0.65 : 0.85);
      var insets = sp.inset != null ? [sp.inset] : [0.35, 0.5];

      var variants = [];
      if (kind === 'ruinL') {
        var o0 = sp.orient || 'tl';
        variants = [o0].concat(['tl', 'tr', 'bl', 'br'].filter(function (x) { return x !== o0; })).map(function (v) { return { orient: v, armFrac: sp.armFrac }; });
      } else if (kind === 'ruinU') {
        var os0 = sp.openSide || 'bottom';
        variants = [os0].concat(['bottom', 'top', 'left', 'right'].filter(function (x) { return x !== os0; })).map(function (v) { return { openSide: v, wingFrac: sp.wingFrac }; });
      } else if (kind === 'ruinStreet') {
        var ax0 = sp.axis || 'a';
        variants = [ax0, ax0 === 'a' ? 'd' : 'a'].map(function (v) { return { axis: v, lenFrac: sp.lenFrac }; });
      } else if (kind === 'ruinBar') {
        var sd0 = sp.side || 'top';
        variants = [sd0].concat(['top', 'bottom', 'left', 'right'].filter(function (x) { return x !== sd0; })).map(function (v) { return { side: v, lenFrac: sp.lenFrac }; });
      } else if (kind === 'ruinCorner') {
        variants = [{ orient: sp.orient || 'bl', armFrac: sp.armFrac }, { orient: sp.orient === 'br' ? 'bl' : 'br', armFrac: sp.armFrac }];
      } else {
        variants = [sp];
      }

      for (var si = 0; si < sizes.length; si++) {
        var sa = sizes[si][0], sd = sizes[si][1];
        for (var oi = 0; oi < offsets.length; oi++) {
          var ca = r1000(anchor.a + offsets[oi][0]), cd = r1000(anchor.d + offsets[oi][1]);
          var fp1Raw = makeCenteredRectLocal(ca, cd, sa, sd);
          var fp1 = angleDeg ? rotateLocalRectAround(fp1Raw, ca, cd, angleDeg) : fp1Raw;

          if (kind === 'wall') {
            var w2Only = rotLocalRect(fp1, F);
            if (rectsGap(fp1, w2Only) < (sp.minWallGap != null ? sp.minWallGap : minWallGap)) continue;
            if (!wallsOk([fp1, w2Only], sp.minWallGap)) continue;
            var wid1 = ++g, wid2 = ++g;
            out.lwall.push(Object.assign({}, toBoardRect(fp1, F), { g: wid1 }), Object.assign({}, toBoardRect(w2Only, F), { g: wid2 }));
            wallGroups.push([fp1], [w2Only]);
            return true;
          }

          if (mustCover && !ptInsideRectPadLocal(mustCover, fp1, padIn)) continue;
          var fp2 = rotLocalRect(fp1, F);
          if (rectsGap(fp1, fp2) < (sp.minFpGap != null ? sp.minFpGap : minFpGap) || !fpOk(fp1, sp.minFpGap) || !fpOk(fp2, sp.minFpGap)) continue;

          var w1 = [], w2 = [];
          var hasWalls = kind !== 'crater' && kind !== 'ruinOpen' && kind !== 'ruin';
          if (hasWalls) {
            var foundW = false;
            for (var ii = 0; ii < insets.length && !foundW; ii++) {
              for (var vi = 0; vi < variants.length; vi++) {
                var cw1Raw = buildPieceWallsLocal(fp1Raw, kind, variants[vi], wallT, insets[ii]);
                if (!cw1Raw.length) continue;
                var cw1 = angleDeg
                  ? cw1Raw.map(function (w) { return rotateLocalRectAround(w, ca, cd, angleDeg); })
                  : cw1Raw;
                var cw2 = cw1.map(function (w) { return rotLocalRect(w, F); });
                var reqW = sp.minWallGap != null ? sp.minWallGap : minWallGap;
                var pairOk = cw1.every(function (a) { return cw2.every(function (b) { return rectsGap(a, b) >= reqW; }); });
                if (pairOk && wallsOk(cw1.concat(cw2), reqW)) {
                  w1 = cw1; w2 = cw2; foundW = true; break;
                }
              }
            }
            if (!foundW) continue;
          }

          var id1 = ++g, id2 = ++g;
          fps.push(fp1, fp2);
          if (kind === 'crater') {
            out.cra.push(Object.assign({}, toBoardRect(fp1, F), { g: id1 }), Object.assign({}, toBoardRect(fp2, F), { g: id2 }));
          } else {
            out.ruin.push(Object.assign({}, toBoardRect(fp1, F), { g: id1 }), Object.assign({}, toBoardRect(fp2, F), { g: id2 }));
            w1.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id1 })); });
            w2.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id2 })); });
            if (w1.length) wallGroups.push(w1);
            if (w2.length) wallGroups.push(w2);
          }
          return true;
        }
      }
      return false;
    };

    var finish = function (layoutId) {
      return {
        obj: objs.map(function (pt) { return toBoardPt(pt, F); }),
        ruin: out.ruin,
        cra: out.cra,
        lwall: out.lwall,
        wallx: out.wallx,
        wally: out.wally,
        layoutId: layoutId,
        gid: g,
        last: null
      };
    };

    return {
      F: F, objs: objs, Lc: Lc, Ld: Ld, compact: c,
      wallT: wallT, minFpGap: minFpGap, minWallGap: minWallGap,
      addCenterPiece: addCenterPiece,
      addSymPiece: addSymPiece,
      finish: finish
    };
  }

  function generateChapterApprovedTerrain(opts, board) {
    var o = opts || {};
    var B = normBoard(board);
    var mapId = o.mapId || (o.longEdgeZones ? 'dow' : 'han');
    var sp = MAP_SPECS[mapId] || (o.longEdgeZones ? MAP_SPECS.dow : MAP_SPECS.han);
    var longEdge = o.longEdgeZones != null ? !!o.longEdgeZones : sp.longEdge;
    var F = getMapFrame(longEdge, B);
    var lid = String(o.layoutId || B.layout || 'A').toUpperCase();
    if (!TERRAIN_LAYOUTS[lid]) lid = 'A';

    var objs = objectivesLocalFor(mapId, F);
    var bpMap = MAP_BLUEPRINTS[mapId] || MAP_BLUEPRINTS[longEdge ? 'dow' : 'han'];
    var bpFn = bpMap && (bpMap[lid] || bpMap.A);
    var tb = createTerrainBuilder(F, objs, o);
    if (typeof bpFn === 'function') {
      bpFn(tb, {
        mapId: mapId,
        layoutId: lid,
        home0: objs[0],
        home1: objs[1],
        exp1: objs[2],
        cen: objs[3],
        exp2: objs[4]
      });
    }
    return tb.finish(lid);
  }

  /* ---- 5. Register All Official 11th Edition Deployment Maps ---- */

  function register11eMap(id) {
    var sp = MAP_SPECS[id];
    regMap(id, {
      name: sp.name,
      longEdge: sp.longEdge,
      describe: function (board) {
        return sp.describe(getMapFrame(sp.longEdge, board));
      },
      zoneRect: function (p, board) {
        var F = getMapFrame(sp.longEdge, board);
        var maxD = sp.p1BoundD(F);
        var aRange = sp.p1BoundA(F);
        var localRect = p === 1
          ? { a0: aRange[0], a1: aRange[1], d0: 0, d1: maxD }
          : { a0: F.Lc - aRange[1], a1: F.Lc - aRange[0], d0: F.Ld - maxD, d1: F.Ld };
        var br = toBoardRect(localRect, F);
        return [br.x0, br.y0, br.x1, br.y1];
      },
      inZone: function (p, x, y, board) {
        var F = getMapFrame(sp.longEdge, board);
        var loc = fromBoardPt(x, y, F);
        var a = p === 0 ? (F.Lc - loc.a) : loc.a;
        var d = p === 0 ? (F.Ld - loc.d) : loc.d;
        if (a < -1e-6 || a > F.Lc + 1e-6 || d < -1e-6 || d > F.Ld + 1e-6) return false;
        return sp.inP1(a, d, F);
      },
      distToZone: function (p, x, y, board) {
        var F = getMapFrame(sp.longEdge, board);
        var loc = fromBoardPt(x, y, F);
        var a = p === 0 ? (F.Lc - loc.a) : loc.a;
        var d = p === 0 ? (F.Ld - loc.d) : loc.d;
        return distToP1Local(id, a, d, F);
      },
      zoneSvgPath: function (p, board) {
        var F = getMapFrame(sp.longEdge, board);
        var toSvg = function (a, d) {
          var la = p === 0 ? (F.Lc - a) : a;
          var ld = p === 0 ? (F.Ld - d) : d;
          var bp = toBoardPt({ a: la, d: ld }, F);
          return r4(bp.x) + ' ' + r4(F.H - bp.y);
        };
        return sp.svgP1(F, toSvg);
      },
      generateDefaultTerrain: function (board, layoutId) {
        return generateChapterApprovedTerrain({
          mapId: id,
          longEdgeZones: sp.longEdge,
          layoutId: layoutId || (board && board.layout) || 'A'
        }, board);
      }
    });
  }

  ['dow', 'han', 'tip', 'swp', 'snd', 'cru', 'fwd'].forEach(register11eMap);

  /* ---- Jobs 3–6: All 42 Hand-Crafted Multi-Archetype Blueprints (7 Deployment Maps × Layouts A/B/C × 44"×60" & 44"×30") ---- */

  // Job 3: Dawn of War ('dow') — Wide Long-Edge Broadside (60"x44" w/ 20" NML; 44"x30" w/ 12" NML)
  registerMapBlueprints('dow', {
    A: function (tb, info) {
      // Layout A — Armored Flank Corridors & Bunker Bastions (Balanced Standard)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[10.0, 5.5], [9.5, 5.25]], angle: 12, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.75 },
          mustCover: home1,
          sizes: [[7.5, 5.25], [7.0, 5.0]],
          openSide: 'bottom',
          wingFrac: 0.52,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[8.5, 5.0], [8.0, 4.75]], orient: 'tr', angle: 18 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 21.0, d: 14.25 }, sizes: [[8.5, 4.5], [8.0, 4.25]], orient: 'tr', angle: -20 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 43.0, d: 12.5 }, sizes: [[7.0, 4.0], [6.5, 3.75]], side: 'top', lenFrac: 0.80, angle: 18 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 7.5, d: 9.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: 15 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[7.5, 4.8], [7.0, 4.8]], angle: 10, armFrac: 0.42 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[6.0, 4.5], [5.75, 4.25]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[6.25, 4.5], [5.75, 4.25]], orient: 'br', angle: 14 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 14.5, d: 8.25 }, sizes: [[5.25, 3.5], [4.75, 3.25]], side: 'top', lenFrac: 0.78, angle: -16 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 36.5, d: 7.5 }, sizes: [[4.0, 3.25], [3.5, 3.0]], angle: 12 });
      }
    },

    B: function (tb, info) {
      // Layout B — Imperial City Street Grid & Plaza Courtyard (0° Orthogonal Urban Melee Grid)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.25, 6.0], [8.75, 5.75]], angle: 0, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.0, 4.5], [6.5, 4.25]], orient: 'tl', angle: 0 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: exp1.a - 0.5, d: exp1.d },
          mustCover: exp1,
          sizes: [[7.5, 5.25], [7.0, 5.0]],
          openSide: 'right',
          wingFrac: 0.52,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 21.0, d: 13.0 }, sizes: [[6.5, 5.75], [6.25, 5.25]], axis: 'd', lenFrac: 0.82, angle: 0 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 40.5, d: 13.5 }, sizes: [[7.5, 4.5], [7.0, 4.25]], orient: 'tl', angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 50.0, d: 11.5 }, sizes: [[5.5, 4.25], [5.0, 4.0]], angle: 0 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[7.5, 5.0], [7.0, 4.8]], angle: 0, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.5, 4.0], [5.25, 3.75]], orient: 'tl', angle: 0 });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: exp1, mustCover: exp1, sizes: [[6.25, 4.5], [5.75, 4.25]], axis: 'd', lenFrac: 0.78, angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 15.25, d: 8.25 }, sizes: [[4.75, 3.25], [4.25, 3.0]], angle: 0 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 30.5, d: 8.25 }, sizes: [[5.0, 3.25], [4.5, 3.25]], side: 'top', lenFrac: 0.75, angle: 0 });
      }
    },

    C: function (tb, info) {
      // Layout C — Shattered Monolith & Crater Firing Bowl (Combined Arms, Exposed Crater Flanks & Tank Barricades)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[11.5, 7.4], [11.0, 7.2]], inset: 0.35, angle: -16, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[7.5, 4.75], [7.0, 4.5]],
          side: 'top',
          lenFrac: 0.84,
          angle: 12
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.5, 5.0], [6.0, 4.5]], angle: 18 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 18.0, d: 11.0 }, sizes: [[8.5, 4.5], [8.0, 4.25]], orient: 'tr', angle: 26 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 42.0, d: 12.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], side: 'top', lenFrac: 0.80, angle: -24 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 7.0, d: 11.5 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: -20 });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[8.5, 6.2], [8.0, 6.0]], inset: 0.30, angle: -12, armFrac: 0.74 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[6.0, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: 10
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[5.25, 4.0], [4.75, 3.75]], angle: 15 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 13.0, d: 7.25 }, sizes: [[5.75, 3.75], [5.25, 3.5]], orient: 'tr', angle: 24 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 32.0, d: 8.5 }, sizes: [[3.75, 0.85], [3.25, 0.85]], angle: -20 });
      }
    }
  });

  // Job 4A: Hammer and Anvil ('han') — Deep Short-Edge Corridor (44"x60" w/ 18" DZ & 24" NML; 30"x44" w/ 11" DZ & 22" NML)
  registerMapBlueprints('han', {
    A: function (tb, info) {
      // Layout A — Chevron Echelon Corridor & Artillery Parapets (Balanced Deep Corridor)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[9.5, 5.5], [9.0, 5.25]], angle: 26, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[7.5, 4.75], [7.0, 4.5]],
          side: 'top',
          lenFrac: 0.84,
          angle: -12
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[7.75, 4.75], [7.25, 4.5]], orient: 'tr', angle: -26 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 14.5, d: 18.5 }, sizes: [[8.0, 4.5], [7.5, 4.25]], orient: 'tr', angle: 28 });
        tb.addSymPiece({ kind: 'ruinU', anchor: { a: 32.5, d: 16.5 }, sizes: [[7.0, 4.5], [6.5, 4.25]], openSide: 'bottom', wingFrac: 0.50, angle: -16 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 9.5, d: 9.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: 20 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[6.25, 5.25], [6.0, 5.0]], angle: 22, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[6.0, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: -10
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[4.5, 5.5], [4.25, 5.0]], orient: 'tr', angle: -18 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 10.5, d: 13.0 }, sizes: [[5.75, 3.75], [5.25, 3.5]], orient: 'tr', angle: 26 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 22.5, d: 12.5 }, sizes: [[4.25, 3.5], [3.75, 3.25]], angle: -15 });
      }
    },

    B: function (tb, info) {
      // Layout B — The Gauntlet: Longitudinal Alleys & Hopping Ruins (0° Melee Stepping-Stone Chain)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetD', sizes: [[7.4, 8.5], [7.2, 8.0]], inset: 0.35, angle: 0, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.75 },
          mustCover: home1,
          sizes: [[7.25, 5.0], [6.75, 4.75]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[6.5, 6.0], [6.0, 5.5]], orient: 'tr', angle: 0 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 15.0, d: 18.5 }, sizes: [[7.5, 4.5], [7.0, 4.25]], orient: 'tl', angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 30.5, d: 21.5 }, sizes: [[6.0, 4.5], [5.5, 4.25]], angle: 0 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 34.5, d: 13.5 }, sizes: [[6.5, 3.75], [6.0, 3.5]], side: 'top', lenFrac: 0.80, angle: 0 });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetD', sizes: [[6.2, 6.5], [6.0, 6.0]], inset: 0.30, angle: 0, armFrac: 0.76 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[6.0, 4.5], [5.5, 4.25]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinBar', anchor: exp1, mustCover: exp1, sizes: [[4.25, 5.5], [4.0, 5.0]], side: 'left', lenFrac: 0.80, angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 9.5, d: 13.5 }, sizes: [[5.0, 3.75], [4.5, 3.5]], angle: 0 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 21.5, d: 13.0 }, sizes: [[5.25, 3.75], [4.75, 3.5]], orient: 'tl', angle: 0 });
      }
    },

    C: function (tb, info) {
      // Layout C — Shattered Refinery: Cross-Corridor Bastion, Crater Kill-Zones & Tank Sponsons (Combined Arms)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.5, 5.75], [9.0, 5.5]], angle: -24, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.25, 4.75], [6.75, 4.5]], orient: 'tr', angle: 16 });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.25, 5.0], [5.75, 4.5]], angle: -20 });
        tb.addSymPiece({ kind: 'ruinU', anchor: { a: 13.5, d: 17.5 }, sizes: [[7.25, 4.5], [6.75, 4.25]], openSide: 'bottom', wingFrac: 0.48, angle: 22 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 31.0, d: 19.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], side: 'top', lenFrac: 0.82, angle: -30 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 36.5, d: 11.5 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: 24 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[6.75, 5.0], [6.5, 4.8]], angle: -20, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.75, 4.25], [5.25, 4.0]], orient: 'tr', angle: 14 });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[4.25, 5.0], [4.0, 4.5]], angle: -15 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 8.5, d: 12.5 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tr', angle: 24 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 23.0, d: 12.5 }, sizes: [[3.75, 0.85], [3.25, 0.85]], angle: -22 });
      }
    }
  });

  // Job 4B: Clash of Patrols ('fwd') — Forward Outpost Clash (44"x60" w/ 15" DZ & 30" NML; 30"x44" w/ 13" DZ & 18" NML)
  registerMapBlueprints('fwd', {
    A: function (tb, info) {
      // Layout A — Twin Outpost Redoubts & Angled Kill-Lanes (Balanced Forward Outposts)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[9.5, 7.2], [9.0, 7.0]], inset: 0.35, angle: -20, armFrac: 0.76 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a - 0.5, d: home1.d },
          mustCover: home1,
          sizes: [[7.25, 4.75], [6.75, 4.5]],
          openSide: 'left',
          wingFrac: 0.50,
          angle: 12
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[7.75, 4.75], [7.25, 4.5]], orient: 'tr', angle: 24 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 15.0, d: 19.0 }, sizes: [[8.0, 4.5], [7.5, 4.25]], orient: 'tr', angle: -26 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 32.5, d: 18.5 }, sizes: [[7.0, 4.0], [6.5, 3.75]], side: 'top', lenFrac: 0.80, angle: 22 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 34.0, d: 11.0 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: -15 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[6.5, 5.0], [6.25, 4.8]], angle: -18, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a - 0.4, d: home1.d },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          openSide: 'left',
          wingFrac: 0.48,
          angle: 10
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[4.5, 5.25], [4.25, 4.75]], orient: 'br', angle: 20 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 8.5, d: 13.0 }, sizes: [[5.0, 3.5], [4.75, 3.25]], side: 'top', lenFrac: 0.78, angle: -22 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 22.5, d: 13.5 }, sizes: [[4.25, 3.5], [3.75, 3.25]], angle: 16 });
      }
    },

    B: function (tb, info) {
      // Layout B — The Crucible Arena: Octagonal Central Fight Pit & Breach Pads (Close-Quarters Brawling)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.0, 5.75], [8.5, 5.5]], angle: 32, armFrac: 0.40 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[7.25, 4.5], [6.75, 4.25]],
          side: 'top',
          lenFrac: 0.82,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[7.75, 4.75], [7.25, 4.5]], orient: 'tr', angle: -28 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 14.5, d: 19.0 }, sizes: [[8.0, 4.5], [7.5, 4.25]], orient: 'tr', angle: 30 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 30.0, d: 19.5 }, sizes: [[7.75, 4.5], [7.25, 4.25]], orient: 'tl', angle: -30 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 8.5, d: 15.5 }, sizes: [[5.25, 4.0], [4.75, 3.75]], angle: 15 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[6.75, 5.0], [6.5, 4.8]], angle: 28, armFrac: 0.38 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.80,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[4.5, 5.25], [4.25, 4.75]], orient: 'tr', angle: -22 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 10.5, d: 13.5 }, sizes: [[5.5, 3.75], [5.0, 3.5]], orient: 'tr', angle: 28 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 22.5, d: 13.5 }, sizes: [[4.75, 3.5], [4.25, 3.25]], angle: -15 });
      }
    },

    C: function (tb, info) {
      // Layout C — No Man's Land Trenchline: Staggered Tank Revetments & Cratered Outposts (Combined Arms)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[10.5, 5.75], [10.0, 5.5]], angle: 18, armFrac: 0.44 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.25, 4.75], [6.75, 4.5]], orient: 'tl', angle: -16 });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.25, 5.0], [5.75, 4.5]], angle: 22 });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 14.5, d: 18.5 }, sizes: [[7.75, 5.25], [7.25, 5.0]], axis: 'a', lenFrac: 0.80, angle: -26 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 30.5, d: 19.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], side: 'top', lenFrac: 0.82, angle: 28 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 7.5, d: 16.5 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: 20 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[7.25, 5.0], [6.75, 4.8]], angle: 16, armFrac: 0.44 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.75, 4.25], [5.25, 4.0]], orient: 'tl', angle: -15 });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[4.25, 5.0], [4.0, 4.5]], angle: 18 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 8.5, d: 13.0 }, sizes: [[5.5, 3.5], [5.0, 3.5]], side: 'top', lenFrac: 0.80, angle: -26 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 23.0, d: 13.0 }, sizes: [[3.75, 0.85], [3.25, 0.85]], angle: 22 });
      }
    }
  });

  // Job 5A: Tipping Point ('tip') — Short-Edge Z-Stepped Corridor (44"x60" w/ 12"–20" step; 30"x44" w/ 9"–14" step)
  registerMapBlueprints('tip', {
    A: function (tb, info) {
      // Layout A — Salient Lock & Recessed Redoubt (Balanced Z-Step Standard)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[9.5, 5.5], [9.0, 5.25]], angle: 30, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.75 },
          mustCover: home1,
          sizes: [[7.25, 5.0], [6.75, 4.75]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: 14
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[7.75, 4.75], [7.25, 4.5]], orient: 'tr', angle: -28 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 15.0, d: 20.5 }, sizes: [[8.0, 4.5], [7.5, 4.25]], orient: 'tr', angle: 34 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 33.5, d: 16.5 }, sizes: [[7.25, 4.0], [6.75, 3.75]], side: 'top', lenFrac: 0.82, angle: -22 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 8.5, d: 11.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: 25 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[6.5, 5.0], [6.25, 4.8]], angle: 28, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.4 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          openSide: 'bottom',
          wingFrac: 0.48,
          angle: 12
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[4.5, 5.25], [4.25, 4.75]], orient: 'tr', angle: -22 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 9.5, d: 14.5 }, sizes: [[5.5, 3.75], [5.0, 3.5]], orient: 'tr', angle: 30 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 23.0, d: 11.5 }, sizes: [[4.25, 3.5], [3.75, 3.25]], angle: -18 });
      }
    },

    B: function (tb, info) {
      // Layout B — Z-Step Urban Staircase: Plaza Lock, Recessed Street Alleys & Salient Breach Pads (0° Stepped Urban Grid)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[8.75, 5.75], [8.25, 5.5]], angle: 0, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.0, 4.5], [6.5, 4.25]], orient: 'tl', angle: 0 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: exp1.a - 0.4, d: exp1.d },
          mustCover: exp1,
          sizes: [[7.0, 5.25], [6.5, 5.0]],
          openSide: 'right',
          wingFrac: 0.50,
          angle: 0
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 15.0, d: 20.5 }, sizes: [[7.5, 4.5], [7.0, 4.25]], orient: 'tr', angle: 0 });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 32.5, d: 16.5 }, sizes: [[6.5, 5.5], [6.25, 5.25]], axis: 'd', lenFrac: 0.80, angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 7.0, d: 21.5 }, sizes: [[5.25, 4.0], [4.75, 3.75]], angle: 0 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[6.5, 5.0], [6.25, 4.8]], angle: 0, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.5, 4.0], [5.25, 3.75]], orient: 'tl', angle: 0 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: exp1, mustCover: exp1, sizes: [[4.5, 5.25], [4.25, 5.0]], side: 'left', lenFrac: 0.80, angle: 0 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 9.5, d: 14.5 }, sizes: [[5.25, 3.75], [4.75, 3.5]], orient: 'tr', angle: 0 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 22.5, d: 12.5 }, sizes: [[4.75, 3.75], [4.5, 3.5]], angle: 0 });
      }
    },

    C: function (tb, info) {
      // Layout C — Cross-Step Overlook & Crater Basin (Combined Arms, Salient Fire-Bases & Recessed Tank Barricades)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[10.5, 7.4], [10.0, 7.2]], inset: 0.35, angle: -28, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[7.25, 4.5], [6.75, 4.25]],
          side: 'top',
          lenFrac: 0.84,
          angle: 18
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.25, 5.0], [5.75, 4.5]], angle: 24 });
        tb.addSymPiece({ kind: 'ruinU', anchor: { a: 13.5, d: 19.5 }, sizes: [[7.25, 4.5], [6.75, 4.25]], openSide: 'bottom', wingFrac: 0.48, angle: 30 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 32.5, d: 16.5 }, sizes: [[7.75, 4.5], [7.25, 4.25]], orient: 'tl', angle: -30 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 37.5, d: 10.5 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: 22 });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[7.25, 6.4], [7.0, 6.2]], inset: 0.30, angle: -24, armFrac: 0.74 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.4 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: 16
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[4.25, 5.0], [4.0, 4.5]], angle: 20 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 8.5, d: 13.5 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tr', angle: 28 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 23.5, d: 11.0 }, sizes: [[3.75, 0.85], [3.25, 0.85]], angle: -24 });
      }
    }
  });

  // Job 5B: Sweeping Engagement ('swp') — Long-Edge Z-Stepped Broadside (60"x44" w/ 8"–14" step; 44"x30" w/ 6"–10" step)
  registerMapBlueprints('swp', {
    A: function (tb, info) {
      // Layout A — Z-Seam Bastions & Sweeping Wing Screens (Balanced Long-Edge Step)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[9.5, 5.5], [9.0, 5.25]], angle: 34, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.75 },
          mustCover: home1,
          sizes: [[7.5, 5.0], [7.0, 4.75]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: -14
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[8.25, 4.75], [7.75, 4.5]], orient: 'tr', angle: 24 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 23.5, d: 14.0 }, sizes: [[8.25, 4.5], [7.75, 4.25]], orient: 'tr', angle: 30 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 41.5, d: 11.0 }, sizes: [[7.5, 4.0], [7.0, 3.75]], side: 'top', lenFrac: 0.84, angle: -22 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 52.5, d: 10.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: 18 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[7.25, 4.8], [6.75, 4.8]], angle: 32, armFrac: 0.42 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a, d: home1.d + 0.4 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          openSide: 'bottom',
          wingFrac: 0.48,
          angle: -10
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[6.0, 4.25], [5.5, 4.0]], orient: 'br', angle: 20 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 30.0, d: 8.0 }, sizes: [[5.5, 3.5], [5.0, 3.25]], side: 'top', lenFrac: 0.80, angle: -22 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 38.0, d: 7.5 }, sizes: [[4.0, 3.25], [3.5, 3.0]], angle: 15 });
      }
    },

    B: function (tb, info) {
      // Layout B — Pincer Courtyard & Boulevard Sweep (Melee Knife-Fight Center & Outflank Staging)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.0, 5.75], [8.5, 5.5]], angle: -32, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.0, 4.5], [6.5, 4.25]], orient: 'tr', angle: -12 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: exp1.a - 0.4, d: exp1.d },
          mustCover: exp1,
          sizes: [[7.5, 5.0], [7.0, 4.75]],
          openSide: 'right',
          wingFrac: 0.50,
          angle: 18
        });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 23.5, d: 14.0 }, sizes: [[6.5, 5.25], [6.25, 5.0]], axis: 'd', lenFrac: 0.80, angle: 26 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 40.5, d: 11.5 }, sizes: [[7.75, 4.5], [7.25, 4.25]], orient: 'tl', angle: -26 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 51.5, d: 10.5 }, sizes: [[5.5, 4.25], [5.0, 4.0]], angle: -15 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[7.0, 4.8], [6.75, 4.8]], angle: -28, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.5, 4.0], [5.25, 3.75]], orient: 'tr', angle: -10 });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: exp1, mustCover: exp1, sizes: [[6.0, 4.5], [5.75, 4.25]], axis: 'd', lenFrac: 0.76, angle: 16 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 29.5, d: 8.25 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tl', angle: -24 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 38.0, d: 7.5 }, sizes: [[4.75, 3.5], [4.25, 3.25]], angle: -12 });
      }
    },

    C: function (tb, info) {
      // Layout C — Diagonal Monolith & Flanking Crater Bowls (Combined Arms, Exposed Wing Craters & Hull-Down Barricades)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[11.0, 7.4], [10.5, 7.2]], inset: 0.35, angle: 32, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.5 },
          mustCover: home1,
          sizes: [[7.5, 4.5], [7.0, 4.25]],
          side: 'top',
          lenFrac: 0.84,
          angle: -18
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.5, 5.0], [6.0, 4.5]], angle: -22 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 22.5, d: 14.0 }, sizes: [[8.25, 4.5], [7.75, 4.25]], orient: 'tr', angle: 28 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 41.0, d: 11.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], side: 'top', lenFrac: 0.82, angle: -26 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 52.0, d: 9.5 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: 20 });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[7.75, 6.4], [7.5, 6.2]], inset: 0.30, angle: 28, armFrac: 0.74 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a, d: home1.d + 0.4 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: -14
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[5.0, 4.0], [4.75, 3.75]], angle: -18 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 32.5, d: 8.0 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tl', angle: -24 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 4.5, d: 9.5 }, sizes: [[3.5, 0.85], [3.25, 0.85]], angle: 22 });
      }
    }
  });

  // Job 6A: Search and Destroy ('snd') — Opposite Table Quarters + 9"/6" Center Circle
  registerMapBlueprints('snd', {
    A: function (tb, info) {
      // Layout A — Radial Arc Bastions & Quarter Checkpoints (Balanced Radial Hub-and-Spoke)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angBlk = Math.round(Math.atan2(tb.Lc, tb.Ld) * 180 / Math.PI); // +54° (44x60) / +56° (44x30)
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[9.5, 5.5], [9.0, 5.25]], angle: angBlk, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a + 0.35, d: home1.d + 0.35 },
          mustCover: home1,
          sizes: [[7.25, 5.0], [6.75, 4.75]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: angBlk
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[8.25, 4.75], [7.75, 4.5]], orient: 'br', angle: -45 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 21.5, d: 16.0 }, sizes: [[8.25, 4.5], [7.75, 4.25]], orient: 'tr', angle: angBlk });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 35.5, d: 10.5 }, sizes: [[7.5, 4.0], [7.0, 3.75]], side: 'top', lenFrac: 0.82, angle: -38 });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 9.0, d: 21.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: 45 });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[7.25, 4.8], [6.75, 4.8]], angle: angBlk, armFrac: 0.42 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a + 0.25, d: home1.d + 0.25 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          openSide: 'bottom',
          wingFrac: 0.48,
          angle: angBlk
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[6.0, 4.25], [5.5, 4.0]], orient: 'br', angle: -45 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 16.0, d: 11.0 }, sizes: [[5.5, 3.5], [5.25, 3.5]], orient: 'tr', angle: angBlk });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 26.5, d: 7.0 }, sizes: [[4.0, 3.25], [3.5, 3.0]], angle: -35 });
      }
    },

    B: function (tb, info) {
      // Layout B — The Rotary Diamond: 4-Wall Ring Courtyard & Radial Assault Chutes (Melee Hub & Quarter Hopping)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angBlk = Math.round(Math.atan2(tb.Lc, tb.Ld) * 180 / Math.PI);
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.0, 5.75], [8.5, 5.5]], angle: angBlk, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.0, 4.5], [6.5, 4.25]], orient: 'tr', angle: 45 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: exp1.a - 0.3, d: exp1.d + 0.3 },
          mustCover: exp1,
          sizes: [[7.5, 5.0], [7.0, 4.75]],
          openSide: 'right',
          wingFrac: 0.50,
          angle: -45
        });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 21.5, d: 16.0 }, sizes: [[6.5, 5.25], [6.25, 5.0]], axis: 'd', lenFrac: 0.80, angle: angBlk });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 35.5, d: 11.0 }, sizes: [[7.75, 4.5], [7.25, 4.25]], orient: 'tl', angle: -42 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 9.0, d: 21.5 }, sizes: [[5.5, 4.25], [5.0, 4.0]], angle: 45 });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[7.0, 4.8], [6.75, 4.8]], angle: angBlk, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.5, 4.0], [5.25, 3.75]], orient: 'tr', angle: 45 });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: exp1, mustCover: exp1, sizes: [[6.0, 4.5], [5.75, 4.25]], axis: 'd', lenFrac: 0.76, angle: -45 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 16.0, d: 11.0 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tr', angle: 50 });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 26.5, d: 7.5 }, sizes: [[4.75, 3.5], [4.25, 3.25]], angle: -35 });
      }
    },

    C: function (tb, info) {
      // Layout C — Cross-Quarter Monolith & Neutral Crater Quadrants (Combined Arms, Crater Quarters & Tank Sponsons)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angBlk = Math.round(Math.atan2(tb.Lc, tb.Ld) * 180 / Math.PI);
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[11.0, 7.4], [10.5, 7.2]], inset: 0.35, angle: angBlk, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a + 0.35, d: home1.d + 0.35 },
          mustCover: home1,
          sizes: [[7.5, 4.5], [7.0, 4.25]],
          side: 'top',
          lenFrac: 0.84,
          angle: angBlk
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.5, 5.0], [6.0, 4.5]], angle: -45 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 20.5, d: 16.5 }, sizes: [[8.25, 4.5], [7.75, 4.25]], orient: 'tr', angle: 48 });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 36.0, d: 10.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], side: 'top', lenFrac: 0.82, angle: -45 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 7.5, d: 21.0 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: 42 });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[7.75, 6.4], [7.5, 6.2]], inset: 0.30, angle: angBlk, armFrac: 0.74 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a + 0.25, d: home1.d + 0.25 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: angBlk
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[5.0, 4.0], [4.75, 3.75]], angle: -45 });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 26.5, d: 7.0 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tl', angle: -42 });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 6.5, d: 14.5 }, sizes: [[3.5, 0.85], [3.25, 0.85]], angle: 40 });
      }
    }
  });

  // Job 6B: Crucible of Battle ('cru') — Diagonal Wedge Deployment Zones (+34°/-56° on 44x60; +36°/-54° on 44x30)
  registerMapBlueprints('cru', {
    A: function (tb, info) {
      // Layout A — Wedge-Parallel Bastion Line & Diagonal Tank Lanes (Balanced Diagonal Wedge Standard)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angW = Math.round(Math.atan2(tb.Ld * 0.5, tb.Lc) * 180 / Math.PI); // +34° / +36°
      var angP = angW - 90;                                                  // -56° / -54°
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[9.5, 5.5], [9.0, 5.25]], angle: angW, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a + 0.3, d: home1.d + 0.45 },
          mustCover: home1,
          sizes: [[7.25, 5.0], [6.75, 4.75]],
          openSide: 'bottom',
          wingFrac: 0.50,
          angle: angW
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[8.0, 4.75], [7.5, 4.5]], orient: 'tl', angle: angP });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 15.5, d: 20.5 }, sizes: [[8.5, 4.5], [8.0, 4.25]], orient: 'tr', angle: angW });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 7.5, d: 26.5 }, sizes: [[7.0, 4.0], [6.5, 3.75]], side: 'top', lenFrac: 0.80, angle: angP });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 27.5, d: 10.5 }, sizes: [[4.5, 4.0], [4.0, 3.5]], angle: angW });
      } else {
        tb.addCenterPiece({ kind: 'ruinWings', sizes: [[6.75, 5.0], [6.5, 4.8]], angle: angW, armFrac: 0.44 });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: home1.a + 0.25, d: home1.d + 0.35 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          openSide: 'bottom',
          wingFrac: 0.48,
          angle: angW
        });
        tb.addSymPiece({ kind: 'ruinL', anchor: exp1, mustCover: exp1, sizes: [[5.5, 4.25], [5.25, 4.0]], orient: 'tl', angle: angP });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 10.0, d: 15.0 }, sizes: [[5.5, 3.5], [5.25, 3.5]], orient: 'tr', angle: angW });
        tb.addSymPiece({ kind: 'crater', anchor: { a: 19.5, d: 7.5 }, sizes: [[4.0, 3.25], [3.5, 3.0]], angle: angW });
      }
    },

    B: function (tb, info) {
      // Layout B — The Diagonal Breach: Cross-Wedge Alleys & Fortress Plaza (Diagonal Melee Corridors)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angW = Math.round(Math.atan2(tb.Ld * 0.5, tb.Lc) * 180 / Math.PI);
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[9.0, 5.75], [8.5, 5.5]], angle: angW, armFrac: 0.40 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[7.0, 4.5], [6.5, 4.25]], orient: 'tr', angle: angW });
        tb.addSymPiece({
          kind: 'ruinU',
          anchor: { a: exp1.a + 0.35, d: exp1.d - 0.25 },
          mustCover: exp1,
          sizes: [[7.25, 5.0], [6.75, 4.75]],
          openSide: 'left',
          wingFrac: 0.50,
          angle: angW
        });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: { a: 15.0, d: 20.5 }, sizes: [[6.5, 5.25], [6.25, 5.0]], axis: 'd', lenFrac: 0.80, angle: angW });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 26.5, d: 11.5 }, sizes: [[7.5, 4.25], [7.0, 4.0]], orient: 'tl', angle: angW });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 7.0, d: 26.5 }, sizes: [[5.25, 4.0], [4.75, 3.75]], angle: angW });
      } else {
        tb.addCenterPiece({ kind: 'ruinCorner', sizes: [[6.75, 4.8], [6.5, 4.8]], angle: angW, armFrac: 0.38 });
        tb.addSymPiece({ kind: 'ruinL', anchor: home1, mustCover: home1, sizes: [[5.5, 4.0], [5.25, 3.75]], orient: 'tr', angle: angW });
        tb.addSymPiece({ kind: 'ruinStreet', anchor: exp1, mustCover: exp1, sizes: [[5.75, 4.5], [5.5, 4.25]], axis: 'd', lenFrac: 0.76, angle: angW });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 9.5, d: 15.0 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tr', angle: angW });
        tb.addSymPiece({ kind: 'ruinOpen', anchor: { a: 19.5, d: 7.5 }, sizes: [[4.75, 3.5], [4.25, 3.25]], angle: angW });
      }
    },

    C: function (tb, info) {
      // Layout C — Sloped Trench Monolith & Wedge-Tip Crater Kill-Zones (Combined Arms, Diagonal Trenches & Sponsons)
      var c = tb.compact, home1 = info.home1, exp1 = info.exp1;
      var angW = Math.round(Math.atan2(tb.Ld * 0.5, tb.Lc) * 180 / Math.PI);
      var angP = angW - 90;
      if (!c) {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[11.0, 7.4], [10.5, 7.2]], inset: 0.35, angle: angW, armFrac: 0.78 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a + 0.3, d: home1.d + 0.45 },
          mustCover: home1,
          sizes: [[7.5, 4.5], [7.0, 4.25]],
          side: 'top',
          lenFrac: 0.84,
          angle: angW
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[6.5, 5.0], [6.0, 4.5]], angle: angW });
        tb.addSymPiece({ kind: 'ruinU', anchor: { a: 15.0, d: 20.0 }, sizes: [[7.25, 4.5], [6.75, 4.25]], openSide: 'bottom', wingFrac: 0.48, angle: angW });
        tb.addSymPiece({ kind: 'ruinBar', anchor: { a: 26.5, d: 11.0 }, sizes: [[7.25, 4.0], [6.75, 3.75]], side: 'top', lenFrac: 0.82, angle: angP });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 6.5, d: 27.0 }, sizes: [[4.5, 1.0], [4.0, 1.0]], angle: angW });
      } else {
        tb.addCenterPiece({ kind: 'ruinStreet', wallStyle: 'streetA', sizes: [[7.75, 6.4], [7.5, 6.2]], inset: 0.30, angle: angW, armFrac: 0.74 });
        tb.addSymPiece({
          kind: 'ruinBar',
          anchor: { a: home1.a + 0.25, d: home1.d + 0.35 },
          mustCover: home1,
          sizes: [[5.75, 4.25], [5.5, 4.0]],
          side: 'top',
          lenFrac: 0.82,
          angle: angW
        });
        tb.addSymPiece({ kind: 'crater', anchor: exp1, mustCover: exp1, sizes: [[5.0, 4.0], [4.75, 3.75]], angle: angW });
        tb.addSymPiece({ kind: 'ruinL', anchor: { a: 8.5, d: 15.5 }, sizes: [[5.5, 3.5], [5.0, 3.5]], orient: 'tr', angle: angW });
        tb.addSymPiece({ kind: 'wall', anchor: { a: 20.0, d: 7.5 }, sizes: [[3.5, 0.85], [3.25, 0.85]], angle: angP });
      }
    }
  });

  /* ---- 6. Objective Types & Control (11th Edition 14.01 & 14.02) ---- */

  function inRectCheck(p, r) {
    var G = geo();
    if (G.inRect) return G.inRect(p, r);
    if (!p || !r) return false;
    var px = p.x, py = p.y;
    if (r.a && Math.abs(r.a % 180) > 1e-6) {
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
      var t = r.a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      var dx = px - cx, dy = py - cy;
      px = cx + dx * c - dy * s;
      py = cy + dx * s + dy * c;
    }
    if (p.r != null && p.r > 1e-6) {
      return Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1)) < p.r - 1e-6;
    }
    return px >= r.x0 - 1e-9 && px <= r.x1 + 1e-9 && py >= r.y0 - 1e-9 && py <= r.y1 + 1e-9;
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

  /* ---- 7. Map Dispatch Helpers ---- */

  function getMap(mapId) {
    if (mapId && typeof mapId === 'object') return mapId;
    var M = WH.maps || {};
    return M[mapId] || M.dow || M.han || null;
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

  function distToZone(mapId, p, x, y, board) {
    var mapDef = getMap(mapId), B = normBoard(board);
    if (mapDef && typeof mapDef.distToZone === 'function') return mapDef.distToZone(p, x, y, B);
    if (inZone(mapId, p, x, y, B)) return 0;
    var zr = zoneRect(mapId, p, B);
    return Math.hypot(Math.max(zr[0] - x, 0, x - zr[2]), Math.max(zr[1] - y, 0, y - zr[3]));
  }

  function zoneSvgPath(mapId, p, board) {
    var mapDef = getMap(mapId), B = normBoard(board);
    if (mapDef && typeof mapDef.zoneSvgPath === 'function') return mapDef.zoneSvgPath(p, B);
    var zr = zoneRect(mapId, p, B);
    return 'M ' + zr[0] + ' ' + (B.H - zr[1]) + ' L ' + zr[2] + ' ' + (B.H - zr[1]) +
      ' L ' + zr[2] + ' ' + (B.H - zr[3]) + ' L ' + zr[0] + ' ' + (B.H - zr[3]) + ' Z';
  }

  function generateDefaultTerrain(mapId, board, layoutId) {
    var mapDef = getMap(mapId), B = normBoard(board);
    var lid = layoutId || B.layout || 'A';
    return mapDef && typeof mapDef.generateDefaultTerrain === 'function'
      ? mapDef.generateDefaultTerrain(B, lid)
      : generateChapterApprovedTerrain({ mapId: String(mapId || 'dow'), layoutId: lid }, B);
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

  /* ---- 8. Job 7: Complete 42-Board Chapter Approved Architecture & 11e Geometry Audit ---- */

  function verifyAllLayouts11e() {
    var G = geo();
    var mapIds = ['dow', 'han', 'tip', 'swp', 'snd', 'cru', 'fwd'];
    var layoutIds = ['A', 'B', 'C'];
    var tiers = [BOARD_TIERS[1000], BOARD_TIERS[500]];

    var boards = [];
    var sigSet60 = new Set(), sigSet30 = new Set();
    var archBuckets = { u3: 0, c4: 0, w2: 0, b1: 0, open0: 0, crater: 0, freeWall: 0 };
    var blueprintErrs = [];
    var objErrs = [];
    var losLeaks = [];
    var totalRays = 0;
    var laneErrs = [];
    var minGap60 = 1e9, minGap30 = 1e9;
    var symErrs = [];
    var dzPathErrs = [];

    var boxOf = function (r) {
      if (G.box) return G.box(r);
      return [
        { x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 },
        { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }
      ];
    };

    var rotPtBoard = function (p, r) {
      if (G.rotPt) return G.rotPt(p, r);
      if (!r.a || Math.abs(r.a % 180) <= 1e-6) return { x: p.x, y: p.y };
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
      var t = r.a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      var dx = p.x - cx, dy = p.y - cy;
      return { x: cx + dx * c + dy * s, y: cy - dx * s + dy * c };
    };

    var unrotPtBoard = function (p, r) {
      if (G.unrotPt) return G.unrotPt(p, r);
      if (!r.a || Math.abs(r.a % 180) <= 1e-6) return p;
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
      var t = r.a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      var dx = p.x - cx, dy = p.y - cy;
      return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c };
    };

    // 1–5. Generate & audit all 42 combinations (7 maps × 3 layouts × 2 board sizes)
    for (var ti = 0; ti < tiers.length; ti++) {
      var B = tiers[ti];
      var isCompact = B.H < 40 || B.W < 40;
      var reqWallGap = isCompact ? 4.20 : 5.20;
      var reqFpGap = isCompact ? 1.60 : 2.70;
      var edgeFp = isCompact ? 0.75 : 1.0;
      var edgeWall = isCompact ? 1.0 : 1.25;
      var ffRad = isCompact ? 1.70 : 1.90;

      for (var mi = 0; mi < mapIds.length; mi++) {
        var mid = mapIds[mi];
        var sp = MAP_SPECS[mid];
        var F = getMapFrame(sp.longEdge, B);

        for (var li = 0; li < layoutIds.length; li++) {
          var lid = layoutIds[li];
          var tag = B.W + 'x' + B.H + ' ' + mid + '-' + lid;
          var raw = generateDefaultTerrain(mid, B, lid);
          var T = toTerrain(raw);
          boards.push({ mid: mid, lid: lid, B: B, F: F, T: T, isCompact: isCompact, tag: tag });

          // Check 1: Piece counts, margins, multi-archetype diversity & 42/42 unique geometric signatures
          var minAreas = isCompact ? 6 : 7;
          var actualAreas = T.ruin.length + T.crater.length;
          if (T.obj.length !== 5) blueprintErrs.push(tag + ': ' + T.obj.length + '/5 objectives');
          if (actualAreas < minAreas) {
            blueprintErrs.push(tag + ': only ' + actualAreas + ' terrain areas (min ' + minAreas + ')');
          }

          var ruinGids = new Set();
          T.ruin.forEach(function (r) {
            if (r.g != null) ruinGids.add(r.g);
            var wCnt = T.wall.filter(function (w) { return r.g != null && w.g === r.g; }).length;
            if (wCnt >= 4) archBuckets.c4++;
            else if (wCnt === 3) archBuckets.u3++;
            else if (wCnt === 2) archBuckets.w2++;
            else if (wCnt === 1) archBuckets.b1++;
            else archBuckets.open0++;
          });
          archBuckets.crater += T.crater.length;
          T.wall.forEach(function (w) {
            if (w.g == null || !ruinGids.has(w.g)) archBuckets.freeWall++;
          });

          var areaList = T.ruin.concat(T.crater);
          for (var ai = 0; ai < areaList.length; ai++) {
            var acs = boxOf(areaList[ai]);
            if (acs.some(function (c) { return c.x < edgeFp - 1e-4 || c.x > B.W - edgeFp + 1e-4 || c.y < edgeFp - 1e-4 || c.y > B.H - edgeFp + 1e-4; })) {
              blueprintErrs.push(tag + ': area out of margin');
              break;
            }
          }
          for (var wi = 0; wi < T.wall.length; wi++) {
            var wcs = boxOf(T.wall[wi]);
            if (wcs.some(function (c) { return c.x < edgeWall - 1e-4 || c.x > B.W - edgeWall + 1e-4 || c.y < edgeWall - 1e-4 || c.y > B.H - edgeWall + 1e-4; })) {
              blueprintErrs.push(tag + ': wall out of margin');
              break;
            }
          }

          var sig = T.obj.map(function (o) { return o.x.toFixed(1) + ',' + o.y.toFixed(1); }).join('|') + '::' +
            T.ruin.map(function (r) { return ((r.x0 + r.x1) / 2).toFixed(1) + ',' + ((r.y0 + r.y1) / 2).toFixed(1) + '@' + (r.a || 0); }).sort().join('|') + '::' +
            T.crater.map(function (r) { return ((r.x0 + r.x1) / 2).toFixed(1) + ',' + ((r.y0 + r.y1) / 2).toFixed(1); }).sort().join('|');
          if (isCompact) {
            if (sigSet30.has(sig)) blueprintErrs.push(tag + ': duplicate 44x30 layout signature');
            sigSet30.add(sig);
          } else {
            if (sigSet60.has(sig)) blueprintErrs.push(tag + ': duplicate 44x60 layout signature');
            sigSet60.add(sig);
          }

          // Check 2: 11e Terrain Objectives (14.01 & 14.02) & >= 1.15" wall clearance
          var reqPad = isCompact ? 0.64 : 0.84;
          for (var oi = 0; oi < T.obj.length; oi++) {
            var oPt = T.obj[oi];
            if (!isTerrainObjective(oPt, T)) {
              objErrs.push(tag + ' Obj ' + (oi + 1) + ': not a Terrain Objective');
              continue;
            }
            var rGrp = terrainGroupAt(oPt, T.ruin);
            var cGrp = terrainGroupAt(oPt, T.crater);
            if ((lid === 'A' || lid === 'B') && !rGrp) objErrs.push(tag + ' Obj ' + (oi + 1) + ': expected Ruin TO');
            if (lid === 'C' && (oi === 2 || oi === 4) && !cGrp) objErrs.push(tag + ' Obj ' + (oi + 1) + ': expected Crater TO');
            var host = (rGrp && rGrp[0]) || (cGrp && cGrp[0]);
            if (host) {
              var uo = unrotPtBoard(oPt, host);
              var edgeClear = Math.min(uo.x - host.x0, host.x1 - uo.x, uo.y - host.y0, host.y1 - uo.y);
              if (edgeClear < reqPad) objErrs.push(tag + ' Obj ' + (oi + 1) + ': mat inset ' + edgeClear.toFixed(2) + '" < ' + reqPad + '"');
            }
            for (var owi = 0; owi < T.wall.length; owi++) {
              var wd = G.rD ? G.rD(T.wall[owi], oPt) : 99;
              if (wd < 1.15 - 1e-4) {
                objErrs.push(tag + ' Obj ' + (oi + 1) + ': wall dist ' + wd.toFixed(2) + '" < 1.15"');
                break;
              }
            }
          }

          // Check 3: Zero Turn-1 Home-to-Home LoS Sniping (13.10 Obscuring & 13.11 Solid)
          if (G.ptLos && T.obj.length >= 2) {
            var h0 = T.obj[0], h1 = T.obj[1];
            var hr0 = (terrainGroupAt(h0, T.ruin) || [])[0];
            var hr1 = (terrainGroupAt(h1, T.ruin) || [])[0];
            var sampleHome = function (hr, hp) {
              if (!hr) return [hp];
              var pts = [hp];
              var cx = (hr.x0 + hr.x1) / 2, cy = (hr.y0 + hr.y1) / 2;
              var hw = Math.max(0.5, (hr.x1 - hr.x0) / 2 - 0.5);
              var hl = Math.max(0.5, (hr.y1 - hr.y0) / 2 - 0.5);
              [-1, 0, 1].forEach(function (fx) {
                [-1, 0, 1].forEach(function (fy) {
                  pts.push(rotPtBoard({ x: cx + fx * hw, y: cy + fy * hl }, hr));
                });
              });
              return pts;
            };
            var pts0 = sampleHome(hr0, h0), pts1 = sampleHome(hr1, h1);
            var leaked = 0;
            for (var p0i = 0; p0i < pts0.length; p0i++) {
              for (var p1i = 0; p1i < pts1.length; p1i++) {
                totalRays++;
                if (G.ptLos(pts0[p0i], pts1[p1i], pts0[p0i], pts1[p1i], T)) leaked++;
              }
            }
            if (leaked > 0) losLeaks.push(tag + ': ' + leaked + ' Home-to-Home LoS ray(s) leaked');
          }

          // Check 4: Knight / Tank Clearances & 0.5" 8-Connected Large-Hull Flood-Fill Reachability to all 5 Objectives
          if (G.polyD && G.satOv) {
            for (var wA = 0; wA < T.wall.length; wA++) {
              var bA = boxOf(T.wall[wA]);
              for (var wB = wA + 1; wB < T.wall.length; wB++) {
                if (T.wall[wA].g != null && T.wall[wA].g === T.wall[wB].g) continue;
                var bB = boxOf(T.wall[wB]);
                var gapW = G.satOv(bA, bB) ? 0 : G.polyD(bA, bB);
                if (isCompact) { if (gapW < minGap30) minGap30 = gapW; }
                else { if (gapW < minGap60) minGap60 = gapW; }
                if (gapW < reqWallGap) laneErrs.push(tag + ': wall gap ' + gapW.toFixed(2) + '" < ' + reqWallGap + '"');
              }
            }
            for (var fA = 0; fA < areaList.length; fA++) {
              var fbA = boxOf(areaList[fA]);
              for (var fB = fA + 1; fB < areaList.length; fB++) {
                if (areaList[fA].g != null && areaList[fA].g === areaList[fB].g) continue;
                var fbB = boxOf(areaList[fB]);
                var gapF = G.satOv(fbA, fbB) ? 0 : G.polyD(fbA, fbB);
                if (gapF < reqFpGap) laneErrs.push(tag + ': footprint gap ' + gapF.toFixed(2) + '" < ' + reqFpGap + '"');
              }
            }
          }
          if (G.rD) {
            var nx = B.W * 2 + 1, ny = B.H * 2 + 1;
            var freeG = new Uint8Array(nx * ny), visG = new Uint8Array(nx * ny);
            for (var ix = 0; ix < nx; ix++) {
              var gx = ix * 0.5;
              if (gx < ffRad || gx > B.W - ffRad) continue;
              for (var iy = 0; iy < ny; iy++) {
                var gy = iy * 0.5;
                if (gy < ffRad || gy > B.H - ffRad) continue;
                var blocked = false;
                for (var fwi = 0; fwi < T.wall.length; fwi++) {
                  if (G.rD(T.wall[fwi], { x: gx, y: gy }) < ffRad) { blocked = true; break; }
                }
                if (!blocked) freeG[ix * ny + iy] = 1;
              }
            }
            var bestComp = [];
            var dirs8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
            for (var sx = 0; sx < nx; sx++) {
              for (var sy = 0; sy < ny; sy++) {
                var sIdx = sx * ny + sy;
                if (!freeG[sIdx] || visG[sIdx]) continue;
                var comp = [], queue = [sIdx];
                visG[sIdx] = 1;
                while (queue.length) {
                  var cur = queue.pop();
                  var cxI = Math.floor(cur / ny), cyI = cur % ny;
                  comp.push({ x: cxI * 0.5, y: cyI * 0.5 });
                  for (var di8 = 0; di8 < 8; di8++) {
                    var qx = cxI + dirs8[di8][0], qy = cyI + dirs8[di8][1];
                    if (qx >= 0 && qx < nx && qy >= 0 && qy < ny) {
                      var qIdx = qx * ny + qy;
                      if (freeG[qIdx] && !visG[qIdx]) { visG[qIdx] = 1; queue.push(qIdx); }
                    }
                  }
                }
                if (comp.length > bestComp.length) bestComp = comp;
              }
            }
            for (var roi = 0; roi < T.obj.length; roi++) {
              var ro = T.obj[roi], minOd = 1e9;
              for (var ci = 0; ci < bestComp.length; ci++) {
                var od = Math.hypot(bestComp[ci].x - ro.x, bestComp[ci].y - ro.y);
                if (od < minOd) minOd = od;
              }
              if (minOd > 2.85) laneErrs.push(tag + ' Obj ' + (roi + 1) + ': unreachable by large hull (' + minOd.toFixed(2) + '")');
            }
          }

          // Check 5: Exact 180° Rotational Player Symmetry
          var checkSymArr = function (arr, kindName) {
            for (var si = 0; si < arr.length; si++) {
              var p = arr[si];
              var m = rotBoardRect(p, B);
              var pcx = (m.x0 + m.x1) / 2, pcy = (m.y0 + m.y1) / 2;
              var pbw = m.x1 - m.x0, pl = m.y1 - m.y0, pa = m.a || 0;
              var hit = arr.some(function (q) {
                return Math.abs(((q.x0 + q.x1) / 2) - pcx) <= 0.015 &&
                       Math.abs(((q.y0 + q.y1) / 2) - pcy) <= 0.015 &&
                       Math.abs((q.x1 - q.x0) - pbw) <= 0.015 &&
                       Math.abs((q.y1 - q.y0) - pl) <= 0.015 &&
                       Math.abs(normDeg((q.a || 0) - pa)) <= 0.02;
              });
              if (!hit) {
                symErrs.push(tag + ': asymmetric ' + kindName);
                break;
              }
            }
          };
          checkSymArr(T.ruin, 'ruin');
          checkSymArr(T.crater, 'crater');
          checkSymArr(T.wall, 'wall');
          var objSymOk = T.obj.every(function (o) {
            var mx = B.W - o.x, my = B.H - o.y;
            return T.obj.some(function (q) { return Math.hypot(q.x - mx, q.y - my) <= 0.015; });
          });
          if (!objSymOk) symErrs.push(tag + ': asymmetric objectives');
        }
      }
    }

    if (!archBuckets.u3 || !archBuckets.c4 || !archBuckets.w2 || !archBuckets.b1 || !archBuckets.open0 || !archBuckets.crater || !archBuckets.freeWall) {
      blueprintErrs.push('Missing one or more multi-shape terrain archetypes across the 42 blueprints');
    }

    // Extra Check 2b: Angled Wall 32mm Base Toe-In (14.02) on Diagonal & Stepped Maps
    if (G.hitW) {
      ['cru', 'snd', 'tip', 'swp'].forEach(function (diagMid) {
        var rec = boards.find(function (b) { return !b.isCompact && b.mid === diagMid && b.lid === 'A'; });
        if (!rec) return;
        var o1 = rec.T.obj[1];
        var r1 = (terrainGroupAt(o1, rec.T.ruin) || [])[0];
        var wList = rec.T.wall.filter(function (w) { return r1 && w.g === r1.g; });
        if (!r1 || !wList.length) return;
        var wBar = wList.reduce(function (best, w) {
          return Math.max(w.x1 - w.x0, w.y1 - w.y0) > Math.max(best.x1 - best.x0, best.y1 - best.y0) ? w : best;
        }, wList[0]);
        var urC = unrotPtBoard({ x: (r1.x0 + r1.x1) / 2, y: (r1.y0 + r1.y1) / 2 }, wBar);
        var wcx = (wBar.x0 + wBar.x1) / 2, wcy = (wBar.y0 + wBar.y1) / 2;
        var horiz = (wBar.x1 - wBar.x0) >= (wBar.y1 - wBar.y0);
        var flushLoc, farLoc;
        if (horiz) {
          var dirY = wcy >= urC.y ? 1 : -1;
          var faceY = dirY > 0 ? wBar.y1 : wBar.y0;
          flushLoc = { x: wcx, y: faceY + dirY * 0.65 };
          farLoc   = { x: wcx, y: faceY + dirY * 1.30 };
        } else {
          var dirX = wcx >= urC.x ? 1 : -1;
          var faceX = dirX > 0 ? wBar.x1 : wBar.x0;
          flushLoc = { x: faceX + dirX * 0.65, y: wcy };
          farLoc   = { x: faceX + dirX * 1.30, y: wcy };
        }
        var mFlush = Object.assign(rotPtBoard(flushLoc, wBar), { r: 0.63 });
        var mFar   = Object.assign(rotPtBoard(farLoc, wBar), { r: 0.63 });
        if (G.hitW(mFlush, mFlush, 0.63, rec.T)) objErrs.push(diagMid + '-A: flush 32mm base clipped angled wall');
        if (!objIn(mFlush, o1, rec.T)) objErrs.push(diagMid + '-A: flush 32mm base failed 14.02 mat toe-in');
        if (objIn(mFar, o1, rec.T)) objErrs.push(diagMid + '-A: distant 32mm base falsely held Terrain Objective');
      });
    }

    // Check 6: All-14-Zone DZ Capacity (autoLayout) & All-42-Board Angled Vehicle A* Pathfinding (findPath)
    if (G.autoLayout && G.findPath && G.hitW) {
      var findClearHullSpot = function (ax, ay, hullTpl, B, T) {
        for (var radS = 0; radS <= 6.5; radS += 0.5) {
          var steps = radS === 0 ? 1 : 16;
          for (var si = 0; si < steps; si++) {
            var th = (si / steps) * Math.PI * 2;
            var cx = ax + Math.cos(th) * radS, cy = ay + Math.sin(th) * radS;
            var cand = Object.assign({}, hullTpl, { x: cx, y: cy });
            if (G.inBoard && !G.inBoard(cand, B)) continue;
            if (!G.hitW(cand, cand, cand, T)) return { x: cx, y: cy };
          }
        }
        return null;
      };

      for (var bi = 0; bi < boards.length; bi++) {
        var recB = boards[bi];
        var alongX = recB.F.depthAlongX;
        var vAng = recB.mid === 'snd'
          ? (recB.isCompact ? -34 : -36)
          : (recB.mid === 'cru' ? (recB.isCompact ? -36 : 34) : (alongX ? 90 : 0));

        if (recB.lid === 'A') {
          var sq = G.autoLayout(recB.mid, 0, 10, [], undefined, 0.63, 'Infantry', undefined, { r: 0.63 }, recB.B, recB.T);
          var tk = G.autoLayout(recB.mid, 1, 1, [], undefined, 1.8, 'Vehicle', undefined, { r: 2.5, bw: 2.8, l: 4.2, a: vAng }, recB.B, recB.T);
          if (!sq || sq.length !== 10) dzPathErrs.push(recB.tag + ': 10-model squad autoLayout failed');
          if (!tk || tk.length !== 1) dzPathErrs.push(recB.tag + ': tank hull autoLayout failed');
        }

        var cenO = recB.T.obj[3];
        var hull = { x: cenO.x, y: cenO.y, bw: 2.8, l: 4.2, r: Math.hypot(2.8, 4.2) / 2, a: vAng };
        var sPt = alongX
          ? findClearHullSpot(cenO.x - 8.5, cenO.y - 1.5, hull, recB.B, recB.T)
          : findClearHullSpot(cenO.x - 1.5, cenO.y - 8.0, hull, recB.B, recB.T);
        var ePt = alongX
          ? findClearHullSpot(cenO.x + 8.5, cenO.y + 1.5, hull, recB.B, recB.T)
          : findClearHullSpot(cenO.x + 1.5, cenO.y + 8.0, hull, recB.B, recB.T);
        if (!sPt || !ePt) {
          dzPathErrs.push(recB.tag + ': no open tank staging spot near center');
          continue;
        }
        var path = G.findPath(sPt, ePt, 32, hull, [], 'Vehicle', recB.B, recB.T);
        if (!path || path.climbed || !path.pts || !path.pts.length) {
          dzPathErrs.push(recB.tag + ': angled tank A* findPath failed');
          continue;
        }
        var prev = sPt;
        for (var pi = 0; pi < path.pts.length; pi++) {
          if (G.hitW(prev, path.pts[pi], hull, recB.T)) {
            dzPathErrs.push(recB.tag + ': A* waypoint segment clipped angled wall');
            break;
          }
          prev = path.pts[pi];
        }
      }
    }

    var results = [
      {
        id: 'maps_42_blueprints',
        name: '42 Unique Multi-Archetype Blueprints (44"×60" & 44"×30")',
        pass: blueprintErrs.length === 0 && sigSet60.size === 21 && sigSet30.size === 21,
        detail: blueprintErrs.length
          ? blueprintErrs[0]
          : (sigSet60.size + '/21 (44"×60") + ' + sigSet30.size + '/21 (44"×30") unique · U-bunkers, plazas, streets, monoliths & craters')
      },
      {
        id: 'maps_terrain_obj_14_01',
        name: '11e Terrain Objectives & Angled Wall Toe-In (14.01–14.02)',
        pass: objErrs.length === 0,
        detail: objErrs.length ? objErrs[0] : '210/210 Terrain Objectives · ≥1.15" wall clearance · 32mm angled toe-in OK'
      },
      {
        id: 'maps_zero_home_los_13_10',
        name: 'Zero Turn-1 Home-to-Home Sniping (13.10 Obscuring)',
        pass: losLeaks.length === 0 && totalRays > 0,
        detail: losLeaks.length ? losLeaks[0] : ('0 / ' + totalRays + ' Home-to-Home sightlines leaked across 42 boards')
      },
      {
        id: 'maps_vehicle_lanes_13_06',
        name: 'Knight/Tank Lanes & 210-Objective Hull Flood-Fill (13.06)',
        pass: laneErrs.length === 0,
        detail: laneErrs.length
          ? laneErrs[0]
          : ('min wall gap ' + minGap60.toFixed(2) + '" (44"×60") / ' + minGap30.toFixed(2) + '" (44"×30") · 210/210 objs hull-reachable')
      },
      {
        id: 'maps_180_symmetry',
        name: 'Exact 180° Rotational Battlefield Symmetry',
        pass: symErrs.length === 0,
        detail: symErrs.length ? symErrs[0] : '42/42 boards mirror Ruins, Craters, Solid Walls & Objectives within 0.015"'
      },
      {
        id: 'maps_dz_and_astar_path',
        name: '14-Zone DZ Capacity & 42-Board Angled A* Tank Routing',
        pass: dzPathErrs.length === 0,
        detail: dzPathErrs.length ? dzPathErrs[0] : '14/14 DZs fit 10m squads + tanks · 42/42 angled A* tank routes collision-free'
      }
    ];

    var passed = results.filter(function (r) { return r.pass; }).length;
    return { ok: passed === results.length, passed: passed, total: results.length, results: results };
  }

  Object.assign((WH.mapsAPI = WH.mapsAPI || {}), {
    BOARD_TIERS: BOARD_TIERS,
    TERRAIN_LAYOUTS: TERRAIN_LAYOUTS,
    OBJ_MARKER_RADIUS: objMarkerRadius(),
    DEFAULT_CONTROL_RANGE: DEFAULT_CONTROL_RANGE,
    boardForPoints: boardForPoints,
    listTerrainLayouts: listTerrainLayouts,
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
    distToZone: distToZone,
    zoneSvgPath: zoneSvgPath,
    generateDefaultTerrain: generateDefaultTerrain,
    normDeg: normDeg,
    rotBoardRect: rotBoardRect,
    rotateBoardRectAround: rotateBoardRectAround,
    rotateBoardGroup: rotateBoardGroup,
    rotateLocalRectAround: rotateLocalRectAround,
    buildPieceWallsLocal: buildPieceWallsLocal,
    createTerrainBuilder: createTerrainBuilder,
    registerMapBlueprints: registerMapBlueprints,
    MAP_BLUEPRINTS: MAP_BLUEPRINTS,
    toTerrain: toTerrain,
    terrainGroupAt: terrainGroupAt,
    resolveObjectiveType: resolveObjectiveType,
    isTerrainObjective: isTerrainObjective,
    objIn: objIn,
    computeObjectiveControl: computeObjectiveControl,
    verifyAllLayouts11e: verifyAllLayouts11e
  });

  // Auto-attach 42-board layout audit to WH.tests.run11eSelfTests if present (or initialize fallback runner)
  WH.tests = WH.tests || {};
  if (typeof WH.tests.run11eSelfTests === 'function' && !WH.tests._mapsAuditWrapped) {
    var _origSelfTests = WH.tests.run11eSelfTests;
    var _wrappedRunner = function () {
      var baseRep = _origSelfTests() || { ok: true, passed: 0, total: 0, results: [] };
      if ((baseRep.results || []).some(function (r) { return r && r.id === 'maps_42_blueprints'; })) return baseRep;
      var mRep = verifyAllLayouts11e();
      var merged = (baseRep.results || []).concat(mRep.results || []);
      var passedCnt = merged.filter(function (r) { return r && r.pass; }).length;
      return { ok: passedCnt === merged.length, passed: passedCnt, total: merged.length, results: merged };
    };
    WH.tests.run11eSelfTests = _wrappedRunner;
    WH.tests._mapsAuditWrapped = true;
    if (typeof global.run11eSelfTests === 'function') global.run11eSelfTests = _wrappedRunner;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);