// js/maps.js
// Warhammer 40,000 (11th Edition) — Official Battlefield Dimensions, 6 Deployment Maps & 3 Chapter Approved Terrain Layouts (A / B / C)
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
      desc: 'Chapter Approved balanced layout: all 5 objectives are Terrain Objectives, staggered midboard L-ruins block Home-to-Home sniping, and wide flank lanes fit Vehicles & Knights.'
    },
    B: {
      id: 'B',
      name: 'Layout B \u2014 Twin Fortress (Melee & Staging Lanes)',
      shortName: 'Layout B (Melee Lanes)',
      desc: 'Heavy twin No Man\u2019s Land fortress ruins allow melee Infantry to stage under 15" Hidden cover toward the central courtyard while tanks contest the outer wings.'
    },
    C: {
      id: 'C',
      name: 'Layout C \u2014 Shattered Sector (Combined Arms)',
      shortName: 'Layout C (Combined Arms)',
      desc: 'A large central monolith ruin shuts down cross-board sniping while Exposed Crater Expansion Objectives and 4 mid-flank L-ruins reward combined-arms crossfire.'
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
    if (F.depthAlongX) {
      return {
        x0: Math.min(rc.d0, rc.d1), x1: Math.max(rc.d0, rc.d1),
        y0: Math.min(rc.a0, rc.a1), y1: Math.max(rc.a0, rc.a1)
      };
    }
    return {
      x0: Math.min(rc.a0, rc.a1), x1: Math.max(rc.a0, rc.a1),
      y0: Math.min(rc.d0, rc.d1), y1: Math.max(rc.d0, rc.d1)
    };
  }

  function rotLocalPt(pt, F) {
    return { a: r4(F.Lc - pt.a), d: r4(F.Ld - pt.d) };
  }

  function rotLocalRect(rc, F) {
    return { a0: r4(F.Lc - rc.a1), a1: r4(F.Lc - rc.a0), d0: r4(F.Ld - rc.d1), d1: r4(F.Ld - rc.d0) };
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

  function rectsGap(p, q) {
    var da = Math.max(p.a0 - q.a1, q.a0 - p.a1, 0);
    var dd = Math.max(p.d0 - q.d1, q.d0 - p.d1, 0);
    return Math.hypot(da, dd);
  }

  function rectPtDistLocal(rc, pt) {
    return Math.hypot(
      Math.max(rc.a0 - pt.a, 0, pt.a - rc.a1),
      Math.max(rc.d0 - pt.d, 0, pt.d - rc.d1)
    );
  }

  function buildLWallsLocal(fp, orient, wallThick, inset, armFrac) {
    var wa0 = fp.a0 + inset, wa1 = fp.a1 - inset;
    var wd0 = fp.d0 + inset, wd1 = fp.d1 - inset;
    var spanA = Math.max(1.5, wa1 - wa0), spanD = Math.max(1.5, wd1 - wd0);
    var legA = Math.min(spanA, Math.max(2.25, r4(spanA * armFrac)));
    var legD = Math.min(spanD, Math.max(2.0,  r4(spanD * armFrac)));
    var fromB = orient[0] === 'b', fromL = orient[1] === 'l';

    var bar = {
      a0: fromL ? wa0 : r4(wa1 - legA),
      a1: fromL ? r4(wa0 + legA) : wa1,
      d0: fromB ? wd0 : r4(wd1 - wallThick),
      d1: fromB ? r4(wd0 + wallThick) : wd1
    };
    var post = {
      a0: fromL ? wa0 : r4(wa1 - wallThick),
      a1: fromL ? r4(wa0 + wallThick) : wa1,
      d0: fromB ? wd0 : r4(wd1 - legD),
      d1: fromB ? r4(wd0 + legD) : wd1
    };
    return [bar, post].filter(function (w) { return w.a1 - w.a0 > 0.4 && w.d1 - w.d0 > 0.4; });
  }

  function generateChapterApprovedTerrain(opts, board) {
    var o = opts || {};
    var B = normBoard(board);
    var mapId = o.mapId || (o.longEdgeZones ? 'dow' : 'han');
    var sp = MAP_SPECS[mapId] || (o.longEdgeZones ? MAP_SPECS.dow : MAP_SPECS.han);
    var F = getMapFrame(o.longEdgeZones != null ? !!o.longEdgeZones : sp.longEdge, B);
    var Lc = F.Lc, Ld = F.Ld, c = F.compact;
    var lid = String(o.layoutId || B.layout || 'A').toUpperCase();
    if (!TERRAIN_LAYOUTS[lid]) lid = 'A';

    var objs = objectivesLocalFor(mapId, F);
    var home1 = objs[1], exp1 = objs[2], cen = objs[3];

    var wallT = c ? 0.9 : 1.0;
    var minFpGap = c ? 1.75 : 3.0;
    var minWallGap = c ? 4.25 : 5.25;
    var g = 0;
    var out = { ruin: [], cra: [], lwall: [], wallx: [], wally: [] };
    var fps = [];
    var wallGroups = [];

    var wallsOk = function (newWalls) {
      var edgePad = c ? 1.0 : 1.25;
      for (var i = 0; i < newWalls.length; i++) {
        var w = newWalls[i];
        if (w.a0 < edgePad || w.a1 > Lc - edgePad || w.d0 < edgePad || w.d1 > Ld - edgePad) return false;
        for (var oi = 0; oi < objs.length; oi++) {
          if (rectPtDistLocal(w, objs[oi]) < 1.15) return false;
        }
        for (var gi = 0; gi < wallGroups.length; gi++) {
          var wlist = wallGroups[gi];
          for (var wi = 0; wi < wlist.length; wi++) {
            if (rectsGap(w, wlist[wi]) < minWallGap) return false;
          }
        }
      }
      return true;
    };

    var fpOk = function (fp) {
      var edgeFp = c ? 0.75 : 1.0;
      if (fp.a0 < edgeFp || fp.a1 > Lc - edgeFp || fp.d0 < edgeFp || fp.d1 > Ld - edgeFp) return false;
      for (var i = 0; i < fps.length; i++) {
        if (rectsGap(fp, fps[i]) < minFpGap) return false;
      }
      return true;
    };

    var addSingleCenter = function (kind, sa, sd, withWalls) {
      var fp = { a0: r4(cen.a - sa / 2), a1: r4(cen.a + sa / 2), d0: r4(cen.d - sd / 2), d1: r4(cen.d + sd / 2) };
      if (!fpOk(fp)) return false;
      var wlist = [];
      if (kind === 'ruin' && withWalls) {
        var insetA = 0.5, insetD = 0.4;
        var wingLen = Math.min(r4(sa * 0.42), r4(sa / 2 - 0.2));
        var w1 = { a0: r4(fp.a0 + insetA), a1: r4(fp.a0 + insetA + wingLen), d0: r4(fp.d0 + insetD), d1: r4(fp.d0 + insetD + wallT) };
        var w2 = rotLocalRect(w1, F);
        if (wallsOk([w1, w2]) && rectsGap(w1, w2) >= 1.5) wlist = [w1, w2];
      }
      var id = ++g;
      fps.push(fp);
      if (kind === 'ruin') {
        out.ruin.push(Object.assign({}, toBoardRect(fp, F), { g: id }));
        wlist.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id })); });
        if (wlist.length) wallGroups.push(wlist);
      } else {
        out.cra.push(Object.assign({}, toBoardRect(fp, F), { g: id }));
      }
      return true;
    };

    var buildOffsets = function (maxShift) {
      var arr = [];
      for (var da = -maxShift; da <= maxShift + 1e-6; da += 0.5) {
        for (var dd = -maxShift; dd <= maxShift + 1e-6; dd += 0.5) {
          arr.push([da, dd, Math.hypot(da, dd)]);
        }
      }
      arr.sort(function (x, y) { return x[2] - y[2]; });
      return arr;
    };

    var coverOffsets = buildOffsets(2.5);
    var freeOffsets  = buildOffsets(7.5);

    var addSymPair = function (anchorPt, sizes, kind, orient, mustCoverPt) {
      var offsets = mustCoverPt ? coverOffsets : freeOffsets;
      var padIn = c ? 0.65 : 0.85;
      var allOrients = [orient || 'tl'].concat(['tl', 'tr', 'bl', 'br'].filter(function (x) { return x !== (orient || 'tl'); }));

      for (var si = 0; si < sizes.length; si++) {
        var sa = sizes[si][0], sd = sizes[si][1];
        for (var oi = 0; oi < offsets.length; oi++) {
          var ca = r4(anchorPt.a + offsets[oi][0]), cd = r4(anchorPt.d + offsets[oi][1]);
          var fp1 = { a0: r4(ca - sa / 2), a1: r4(ca + sa / 2), d0: r4(cd - sd / 2), d1: r4(cd + sd / 2) };
          if (mustCoverPt) {
            if (mustCoverPt.a < fp1.a0 + padIn || mustCoverPt.a > fp1.a1 - padIn ||
                mustCoverPt.d < fp1.d0 + padIn || mustCoverPt.d > fp1.d1 - padIn) continue;
          }
          var fp2 = rotLocalRect(fp1, F);
          if (rectsGap(fp1, fp2) < minFpGap || !fpOk(fp1) || !fpOk(fp2)) continue;

          var w1 = [], w2 = [];
          if (kind === 'ruinL') {
            var foundW = false;
            var insets = [0.35, 0.5];
            for (var ii = 0; ii < insets.length && !foundW; ii++) {
              for (var ri = 0; ri < allOrients.length; ri++) {
                var cw1 = buildLWallsLocal(fp1, allOrients[ri], wallT, insets[ii], 0.70);
                var cw2 = cw1.map(function (w) { return rotLocalRect(w, F); });
                var pairOk = cw1.every(function (a) { return cw2.every(function (b) { return rectsGap(a, b) >= minWallGap; }); });
                if (pairOk && wallsOk(cw1.concat(cw2))) {
                  w1 = cw1; w2 = cw2; foundW = true; break;
                }
              }
            }
            if (!foundW) continue;
          }

          var id1 = ++g, id2 = ++g;
          fps.push(fp1, fp2);
          if (kind === 'ruinL' || kind === 'ruin') {
            out.ruin.push(Object.assign({}, toBoardRect(fp1, F), { g: id1 }), Object.assign({}, toBoardRect(fp2, F), { g: id2 }));
            w1.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id1 })); });
            w2.forEach(function (w) { out.lwall.push(Object.assign({}, toBoardRect(w, F), { g: id2 })); });
            if (w1.length) wallGroups.push(w1);
            if (w2.length) wallGroups.push(w2);
          } else if (kind === 'crater') {
            out.cra.push(Object.assign({}, toBoardRect(fp1, F), { g: id1 }), Object.assign({}, toBoardRect(fp2, F), { g: id2 }));
          }
          return true;
        }
      }
      return false;
    };

    // 1. Central Terrain Objective (Obj 4 — Obscuring Ruin in all 3 presets guarantees 0% Home-to-Home sniping!)
    if (lid === 'A') {
      addSingleCenter('ruin', c ? 6.5 : 8.5, c ? 4.5 : 5.5, true);
    } else if (lid === 'B') {
      // Layout B: Open-flank Central Courtyard Ruin Objective (walls front/back, wide side entry for melee!)
      addSingleCenter('ruin', c ? 6.0 : 7.5, c ? 4.0 : 5.0, true);
    } else {
      // Layout C: Large Central Monolith Obscuring Ruin Objective
      addSingleCenter('ruin', c ? 7.5 : 11.0, c ? 4.5 : 6.0, true);
    }

    // 2. Sheltered Home Terrain Objectives (Obj 2 & Obj 1)
    var homeOrient = home1.a <= Lc * 0.5 ? 'tl' : 'tr';
    var homeSizes = c ? [[6.0, 4.5], [5.5, 4.0], [5.0, 4.0]] : [[7.0, 4.5], [6.5, 4.5], [6.0, 4.0]];
    addSymPair(home1, homeSizes, 'ruinL', homeOrient, home1);

    // 3. Expansion Terrain Objectives (Obj 3 & Obj 5)
    var expOrient = exp1.a < Lc * 0.5 ? 'tr' : 'tl';
    if (lid === 'A' || lid === 'B') {
      var expSizes = c ? [[6.5, 4.5], [6.0, 4.0], [5.5, 4.0]] : [[9.5, 5.0], [8.5, 4.5], [7.5, 4.5]];
      addSymPair(exp1, expSizes, 'ruinL', expOrient, exp1);
    } else {
      var expCraSizes = c ? [[5.0, 4.0], [4.5, 3.5]] : [[6.5, 5.0], [6.0, 4.5]];
      addSymPair(exp1, expCraSizes, 'crater', null, exp1);
    }

    // 4. Preset-Specific Midboard & Flank Line-of-Sight Blockers
    var midVec = { a: r4((home1.a + cen.a) * 0.5), d: r4((home1.d + cen.d) * 0.5) };
    if (lid === 'A') {
      var blkA = { a: r4(midVec.a - (c ? 2.0 : 3.5)), d: midVec.d };
      addSymPair(blkA, c ? [[7.0, 4.0], [6.0, 3.5]] : [[11.0, 5.5], [10.0, 5.0], [9.0, 4.5]], 'ruinL', 'tr');
      if (!c) {
        addSymPair({ a: r4(Lc * 0.76), d: r4(Ld * 0.27) }, [[8.0, 4.5], [7.0, 4.0], [6.0, 4.0]], 'ruinL', 'tl');
        addSymPair({ a: r4(Lc * 0.24), d: r4(Ld * 0.20) }, [[4.5, 4.5], [4.0, 4.0]], 'crater');
      }
    } else if (lid === 'B') {
      // Twin Fortress: Two forward melee staging L-Ruins flanking the Central Courtyard + inner Craters
      var tfLeft  = { a: r4(Lc * 0.34), d: r4(Ld * 0.34) };
      var tfRight = { a: r4(Lc * 0.68), d: r4(Ld * 0.30) };
      addSymPair(tfLeft,  c ? [[7.5, 4.0], [6.5, 3.5]] : [[10.5, 5.0], [9.5, 4.5], [8.5, 4.5]], 'ruinL', 'tr');
      addSymPair(tfRight, c ? [[6.5, 3.5], [5.5, 3.5]] : [[9.0, 4.5], [8.0, 4.0], [7.0, 4.0]],  'ruinL', 'tl');
      if (!c) {
        addSymPair({ a: r4(Lc * 0.16), d: r4(Ld * 0.22) }, [[4.5, 4.5], [4.0, 4.0]], 'crater');
      }
    } else {
      // Shattered Sector: 4 Mid-Flank Obscuring L-Ruins creating tactical crossfire around Crater Expansion Objectives
      var fl1 = { a: r4((home1.a + exp1.a) * 0.5), d: r4((home1.d + exp1.d) * 0.5) };
      var fl2 = { a: r4(Lc - fl1.a), d: r4(Ld * 0.27) };
      addSymPair(fl1, c ? [[6.5, 3.5], [5.5, 3.5]] : [[9.5, 4.5], [8.5, 4.5], [7.5, 4.0]], 'ruinL', 'tr');
      addSymPair(fl2, c ? [[6.0, 3.5], [5.0, 3.5]] : [[8.5, 4.5], [7.5, 4.0], [6.5, 4.0]], 'ruinL', 'tl');
    }

    return {
      obj: objs.map(function (pt) { return toBoardPt(pt, F); }),
      ruin: out.ruin,
      cra: out.cra,
      lwall: out.lwall,
      wallx: out.wallx,
      wally: out.wally,
      layoutId: lid,
      gid: g,
      last: null
    };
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

  /* ---- 6. Objective Types & Control (11th Edition 14.01 & 14.02) ---- */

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
    toTerrain: toTerrain,
    terrainGroupAt: terrainGroupAt,
    resolveObjectiveType: resolveObjectiveType,
    isTerrainObjective: isTerrainObjective,
    objIn: objIn,
    computeObjectiveControl: computeObjectiveControl
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);