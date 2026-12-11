// js/ui/map-builder.js
// 11th Edition Interactive Map Builder — Supports Angled Terrain & L-Walls (15°/45°/90°),
// Linked Ruin + L-Wall Assemblies, Live Deployment Map & Chapter Approved Layout Switching, and Terrain Objectives (14.01).
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var React = global.React;
  var html = global.htm.bind(React.createElement);

  var ALL_BUCKETS = ['ruin', 'cra', 'lwall', 'wallx', 'wally'];
  var WALL_BUCKETS = ['lwall', 'wallx', 'wally'];
  var AREA_BUCKETS = ['ruin', 'cra'];
  var MAX_OBJ = 5;

  function S() { return WH.ui.shared || {}; }
  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }

  function unpack(params) {
    return S().unpack
      ? S().unpack(params)
      : { state: (params && params.state) || {}, ctx: (params && params.ctx) || {}, actions: (params && params.actions) || {} };
  }

  function r4(v) { return Math.round(v * 4) / 4; }
  function r1000(v) { return Math.round(v * 1000) / 1000; }

  function normDeg(deg) {
    if (!deg) return 0;
    var a = (((deg % 360) + 540) % 360) - 180;
    if (Math.abs(a + 180) < 1e-6) a = 180;
    return Math.abs(a) < 1e-6 ? 0 : Math.round(a * 100) / 100;
  }

  function rectRotTf(r, H) {
    var ang = (r && r.a) || 0;
    if (!ang || Math.abs(ang % 180) <= 1e-6) return undefined;
    return 'rotate(' + ang + ' ' + ((r.x0 + r.x1) / 2) + ' ' + (H - (r.y0 + r.y1) / 2) + ')';
  }

  function cornersOfRect(r) {
    var G = geo();
    if (G.box) return G.box(r);
    var ang = (r && r.a) || 0;
    if (!ang || Math.abs(ang % 180) <= 1e-6) {
      return [
        { x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 },
        { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }
      ];
    }
    var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    var hw = (r.x1 - r.x0) / 2, hl = (r.y1 - r.y0) / 2;
    var t = ang * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (pair) {
      return {
        x: cx + s * hl * pair[0] + c * hw * pair[1],
        y: cy + c * hl * pair[0] - s * hw * pair[1]
      };
    });
  }

  function rotateRect(r, px, py, deg) {
    var G = geo();
    if (G.rotateRectAround) return G.rotateRectAround(r, px, py, deg);
    if (!r || !deg) return Object.assign({}, r);
    var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    var bw = r.x1 - r.x0, l = r.y1 - r.y0;
    var t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    var dx = cx - px, dy = cy - py;
    var nx = px + dx * c + dy * s, ny = py - dx * s + dy * c;
    var na = normDeg((r.a || 0) + deg);
    var out = Object.assign({}, r, {
      x0: r1000(nx - bw / 2), x1: r1000(nx + bw / 2),
      y0: r1000(ny - l / 2),  y1: r1000(ny + l / 2)
    });
    if (na) out.a = na;
    else delete out.a;
    return out;
  }

  function rectsOverlap(a, b) {
    var G = geo();
    if (G.satOv) return G.satOv(cornersOfRect(a), cornersOfRect(b));
    return !(a.x1 <= b.x0 + 1e-6 || b.x1 <= a.x0 + 1e-6 || a.y1 <= b.y0 + 1e-6 || b.y1 <= a.y0 + 1e-6);
  }

  function ptToRectDist(pt, r) {
    var G = geo();
    if (G.rD) return G.rD(r, pt);
    var px = pt.x, py = pt.y;
    if (r.a && Math.abs(r.a % 180) > 1e-6) {
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
      var t = r.a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      var dx = px - cx, dy = py - cy;
      px = cx + dx * c - dy * s;
      py = cy + dx * s + dy * c;
    }
    return Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1));
  }

  function rectInsideBoard(r, W, H) {
    return cornersOfRect(r).every(function (c) {
      return c.x >= -1e-5 && c.x <= W + 1e-5 && c.y >= -1e-5 && c.y <= H + 1e-5;
    });
  }

  function isWallBucket(k) {
    return WALL_BUCKETS.indexOf(k) >= 0;
  }

  /* ---- 11e Map Builder Legality Validation ----
   * - Ruins & Craters MAY contain Objective Markers (forming 11e Terrain Objectives, 14.01),
   *   and Solid Walls MAY sit inside Ruin footprints.
   * - Separate Terrain Areas (different group g) cannot overlap each other.
   * - Separate Solid Walls (different group g) cannot overlap each other or sit within 1.15" of an Objective center.
   */
  function validatePieces(entries, ignoreSel, mbState, W, H) {
    var objs = mbState.obj || [];
    for (var i = 0; i < entries.length; i++) {
      var item = entries[i], b = item.r, bk = item.k;
      if (!rectInsideBoard(b, W, H)) return 'That would push the piece off the battlefield edge.';
      if (isWallBucket(bk)) {
        for (var oi = 0; oi < objs.length; oi++) {
          if (ptToRectDist(objs[oi], b) < 1.15 - 1e-6) {
            return 'Solid walls must stay at least 1.15" clear of Objective Markers so models can stand on the marker.';
          }
        }
        for (var wi = 0; wi < WALL_BUCKETS.length; wi++) {
          var wk = WALL_BUCKETS[wi], wArr = mbState[wk] || [];
          for (var wj = 0; wj < wArr.length; wj++) {
            var qW = wArr[wj];
            if (isSelectedPiece(wk, wj, qW, ignoreSel)) continue;
            if (rectsOverlap(b, qW)) return 'That would overlap another solid wall.';
          }
        }
      } else {
        for (var ai = 0; ai < AREA_BUCKETS.length; ai++) {
          var ak = AREA_BUCKETS[ai], aArr = mbState[ak] || [];
          for (var aj = 0; aj < aArr.length; aj++) {
            var qA = aArr[aj];
            if (isSelectedPiece(ak, aj, qA, ignoreSel)) continue;
            if (rectsOverlap(b, qA)) return 'That would overlap another Ruin or Crater terrain area.';
          }
        }
      }
    }
    return '';
  }

  function validateObjective(pt, idx, mbState, W, H) {
    if (pt.x < 2.5 - 1e-6 || pt.x > W - 2.5 + 1e-6 || pt.y < 2.5 - 1e-6 || pt.y > H - 2.5 + 1e-6) {
      return 'Objectives must stay inside the battlefield (at least 2.5" from board edges).';
    }
    var objs = mbState.obj || [];
    for (var j = 0; j < objs.length; j++) {
      if (j !== idx && Math.hypot(objs[j].x - pt.x, objs[j].y - pt.y) < 6 - 1e-6) {
        return 'Objectives must be at least 6" apart (center-to-center).';
      }
    }
    for (var wi = 0; wi < WALL_BUCKETS.length; wi++) {
      var wArr = mbState[WALL_BUCKETS[wi]] || [];
      for (var wj = 0; wj < wArr.length; wj++) {
        if (ptToRectDist(pt, wArr[wj]) < 1.15 - 1e-6) {
          return 'An Objective Marker cannot be placed inside or flush against a Solid Wall (needs 1.15" clearance).';
        }
      }
    }
    return '';
  }

  function isSelectedPiece(k, idx, r, sel) {
    if (!sel || sel.k === 'obj') return false;
    if (sel.g != null && r && r.g === sel.g) {
      return sel.linked !== false || sel.k === k;
    }
    return sel.k === k && sel.idx === idx;
  }

  function collectSelectedEntries(mbState, sel) {
    if (!sel || sel.k === 'obj') return [];
    var out = [];
    ALL_BUCKETS.forEach(function (k) {
      (mbState[k] || []).forEach(function (r, idx) {
        if (isSelectedPiece(k, idx, r, sel)) out.push({ k: k, idx: idx, r: r });
      });
    });
    return out;
  }

  function pivotOfEntries(entries) {
    var ruinMat = entries.filter(function (e) { return e.k === 'ruin'; });
    if (ruinMat.length === 1) {
      return {
        x: (ruinMat[0].r.x0 + ruinMat[0].r.x1) / 2,
        y: (ruinMat[0].r.y0 + ruinMat[0].r.y1) / 2
      };
    }
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    entries.forEach(function (e) {
      cornersOfRect(e.r).forEach(function (c) {
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
      });
    });
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  }

  function MapBuilderView(props) {
    var u = unpack(props.params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var M = maps(), SP = WH.sprites || null;

    var cfg = state.cfg || { points: 1000, dp: 2, map: 'dow', layout: 'A' };
    var board = S().resolveBoard ? S().resolveBoard(ctx, state, cfg) : { W: 44, H: 60 };
    var W = board.W, H = board.H;
    var mb = state.mb || { obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], tool: 'obj' };
    var linkGroups = mb.linkGroups !== false;

    var setMb = actions.setMb || function () {};
    var setMsg = actions.setMsg || function () {};
    var svgRef = state.svg;
    var mskip = state.mskip || { current: false };
    var mdr = state.mdr || { current: null };

    var toFinePt = function (e) {
      var s = svgRef && svgRef.current;
      if (!s || !s.createSVGPoint) return actions.toPt ? actions.toPt(e) : { x: 0, y: 0 };
      var q = s.createSVGPoint();
      q.x = e.clientX;
      q.y = e.clientY;
      var r = q.matrixTransform(s.getScreenCTM().inverse());
      var step = e.shiftKey ? 20 : 4;
      return { x: Math.round(r.x * step) / step, y: Math.round((H - r.y) * step) / step };
    };

    var rawLast = mb.last || null;
    var sel = null;
    if (rawLast) {
      if (rawLast.k === 'obj' && mb.obj && mb.obj[rawLast.i]) {
        sel = { k: 'obj', i: rawLast.i };
      } else if (rawLast.k && rawLast.k !== 'obj') {
        var selCandidate = { k: rawLast.k, g: rawLast.g, idx: rawLast.idx, linked: linkGroups };
        if (collectSelectedEntries(mb, selCandidate).length > 0) sel = selCandidate;
      }
    }
    var selEntries = collectSelectedEntries(mb, sel);

    var applyTransformedEntries = function (nextEntries, selAfter) {
      var err = validatePieces(nextEntries, sel, mb, W, H);
      if (err) { setMsg(err); return false; }
      var patch = {};
      ALL_BUCKETS.forEach(function (k) {
        if (!Array.isArray(mb[k])) return;
        patch[k] = mb[k].map(function (r, idx) {
          var hit = nextEntries.find(function (e) { return e.k === k && e.idx === idx; });
          return hit ? hit.r : r;
        });
      });
      if (selAfter !== undefined) patch.last = selAfter;
      setMb(Object.assign({}, mb, patch));
      setMsg('');
      return true;
    };

    var rotateSelected = function (deg) {
      if (!selEntries.length) return;
      var piv = pivotOfEntries(selEntries);
      var nextEntries = selEntries.map(function (e) {
        return { k: e.k, idx: e.idx, r: rotateRect(e.r, piv.x, piv.y, deg) };
      });
      applyTransformedEntries(nextEntries);
    };

    var resetSelectedAngle = function () {
      if (!selEntries.length) return;
      var curAng = selEntries[0].r.a || 0;
      if (!curAng) return;
      rotateSelected(-curAng);
    };

    var scaleSelected = function (dir) {
      if (!selEntries.length) return;
      var piv = pivotOfEntries(selEntries);
      var baseAng = selEntries[0].r.a || 0;
      var unrot = selEntries.map(function (e) {
        return { k: e.k, idx: e.idx, r: baseAng ? rotateRect(e.r, piv.x, piv.y, -baseAng) : Object.assign({}, e.r) };
      });

      var isTwoArmL = unrot.length === 2 && unrot[0].k === unrot[1].k && (unrot[0].k === 'lwall' || unrot[0].k === 'ruin');
      var scaledLocal;

      if (isTwoArmL) {
        var rA = unrot[0].r, rB = unrot[1].r;
        var V = (rA.y1 - rA.y0) >= (rA.x1 - rA.x0) ? rA : rB;
        var B = V === rA ? rB : rA;
        var thV = Math.min(V.x1 - V.x0, V.y1 - V.y0);
        var thB = Math.min(B.x1 - B.x0, B.y1 - B.y0);
        var vx = (V.x0 + V.x1) / 2, by = (B.y0 + B.y1) / 2;
        var sx = Math.abs(vx - B.x0) < Math.abs(vx - B.x1) ? 1 : -1;
        var sy = Math.abs(by - V.y0) < Math.abs(by - V.y1) ? 1 : -1;
        var ox = sx > 0 ? Math.min(V.x0, B.x0) : Math.max(V.x1, B.x1);
        var oy = sy > 0 ? Math.min(V.y0, B.y0) : Math.max(V.y1, B.y1);
        var cl = function (v) { return Math.max(2.5, Math.min(12, v)); };
        var lv = cl((V.y1 - V.y0) + dir);
        var lh = cl((B.x1 - B.x0) + dir);
        if (Math.abs(lv - (V.y1 - V.y0)) < 1e-6 && Math.abs(lh - (B.x1 - B.x0)) < 1e-6) {
          setMsg('L-shaped arm length is limited to 2.5" to 12".');
          return;
        }
        var nV = Object.assign({}, V, {
          x0: Math.min(ox, ox + sx * thV), x1: Math.max(ox, ox + sx * thV),
          y0: Math.min(oy, oy + sy * lv),  y1: Math.max(oy, oy + sy * lv)
        });
        var nB = Object.assign({}, B, {
          x0: Math.min(ox, ox + sx * lh),  x1: Math.max(ox, ox + sx * lh),
          y0: Math.min(oy, oy + sy * thB), y1: Math.max(oy, oy + sy * thB)
        });
        scaledLocal = unrot.map(function (e) {
          return { k: e.k, idx: e.idx, r: e.r === V ? nV : nB };
        });
      } else {
        var factor = dir > 0 ? 1.15 : (1 / 1.15);
        for (var si = 0; si < unrot.length; si++) {
          var ur = unrot[si].r, minDim = isWallBucket(unrot[si].k) ? 0.5 : 1.5;
          if ((ur.x1 - ur.x0) * factor < minDim || (ur.y1 - ur.y0) * factor < minDim) {
            setMsg('That change would make the terrain piece too small.');
            return;
          }
        }
        scaledLocal = unrot.map(function (e) {
          var ur = e.r;
          var keepWallThick = isWallBucket(e.k) && unrot.some(function (o) { return o.k === 'ruin'; });
          var w0 = ur.x1 - ur.x0, h0 = ur.y1 - ur.y0;
          var cx0 = (ur.x0 + ur.x1) / 2, cy0 = (ur.y0 + ur.y1) / 2;
          var ncx = piv.x + (cx0 - piv.x) * factor;
          var ncy = piv.y + (cy0 - piv.y) * factor;
          var nw = (keepWallThick && w0 < h0) ? w0 : w0 * factor;
          var nh = (keepWallThick && h0 <= w0) ? h0 : h0 * factor;
          return {
            k: e.k,
            idx: e.idx,
            r: Object.assign({}, ur, {
              x0: r1000(ncx - nw / 2), x1: r1000(ncx + nw / 2),
              y0: r1000(ncy - nh / 2), y1: r1000(ncy + nh / 2)
            })
          };
        });
      }

      var finalEntries = scaledLocal.map(function (e) {
        return { k: e.k, idx: e.idx, r: baseAng ? rotateRect(e.r, piv.x, piv.y, baseAng) : e.r };
      });
      applyTransformedEntries(finalEntries);
    };

    var deleteSelected = function () {
      if (!sel) return;
      if (sel.k === 'obj') {
        var nextObj = (mb.obj || []).filter(function (_, idx) { return idx !== sel.i; });
        setMb(Object.assign({}, mb, { obj: nextObj, last: null }));
        setMsg('');
        return;
      }
      if (!selEntries.length) return;
      var patch = { last: null };
      ALL_BUCKETS.forEach(function (k) {
        if (!Array.isArray(mb[k])) return;
        patch[k] = mb[k].filter(function (r, idx) { return !isSelectedPiece(k, idx, r, sel); });
      });
      setMb(Object.assign({}, mb, patch));
      setMsg('');
    };

    var kbRef = React.useRef(null);
    kbRef.current = function (e) {
      var tgt = e.target;
      var tagNm = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
      if (tagNm === 'INPUT' || tagNm === 'TEXTAREA' || tagNm === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var kLow = String(e.key || '').toLowerCase();
      if ((kLow === 'q' || kLow === 'e') && selEntries.length) {
        e.preventDefault();
        var stepDeg = (e.shiftKey ? 45 : 15) * (kLow === 'q' ? -1 : 1);
        rotateSelected(stepDeg);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === '0' && selEntries.length) {
        e.preventDefault();
        resetSelectedAngle();
      }
    };

    React.useEffect(function () {
      var onKey = function (e) { if (kbRef.current) kbRef.current(e); };
      global.window.addEventListener('keydown', onKey);
      return function () { global.window.removeEventListener('keydown', onKey); };
    }, []);

    var hitAt = function (x, y) {
      var order = ['lwall', 'wallx', 'wally', 'ruin', 'cra'];
      var oi = (mb.obj || []).findIndex(function (o) { return Math.hypot(o.x - x, o.y - y) <= 1.35; });
      if (oi >= 0) return { k: 'obj', i: oi };
      for (var bi = 0; bi < order.length; bi++) {
        var k = order[bi], arr = mb[k] || [];
        for (var idx = arr.length - 1; idx >= 0; idx--) {
          if (ptToRectDist({ x: x, y: y }, arr[idx]) <= 0.25) {
            return { k: k, g: arr[idx].g, idx: idx };
          }
        }
      }
      var oiOuter = (mb.obj || []).findIndex(function (o) { return Math.hypot(o.x - x, o.y - y) <= 2.4; });
      return oiOuter >= 0 ? { k: 'obj', i: oiOuter } : null;
    };

    var putPiece = function (e) {
      if (mskip.current) { mskip.current = false; return; }
      var pt = toFinePt(e), x = r4(pt.x), y = r4(pt.y);
      var t = mb.tool || 'obj';

      if (t === 'obj') {
        if ((mb.obj || []).length >= MAX_OBJ) {
          setMsg('All ' + MAX_OBJ + ' Objective Markers are placed. Drag an existing marker or delete one first.');
          return;
        }
        var oErrMsg = validateObjective({ x: x, y: y }, -1, mb, W, H);
        if (oErrMsg) { setMsg(oErrMsg); return; }
        var nextObjs = (mb.obj || []).concat([{ x: x, y: y }]);
        setMb(Object.assign({}, mb, { obj: nextObjs, last: { k: 'obj', i: nextObjs.length - 1 } }));
        setMsg('');
        return;
      }

      var gid = (mb.gid || 0) + 1;
      var newEntries = [];
      if (t === 'ruin' && mb.L && mb.LT === 'ruin_lwall') {
        // Complete 11e Chapter Approved Ruin Footprint + Inset Solid L-Wall Assembly!
        var fp = { x0: x - 3.5, x1: x + 3.5, y0: y - 2.25, y1: y + 2.25, g: gid };
        var bar = { x0: x - 3.1, x1: x + 1.8, y0: y + 0.85, y1: y + 1.85, g: gid };
        var post = { x0: x - 3.1, x1: x - 2.1, y0: y - 1.4, y1: y + 1.85, g: gid };
        newEntries = [{ k: 'ruin', idx: -1, r: fp }, { k: 'lwall', idx: -1, r: bar }, { k: 'lwall', idx: -1, r: post }];
      } else if (t === 'wallx') {
        newEntries = [{ k: 'wallx', idx: -1, r: { x0: x - 3, y0: y - 0.5, x1: x + 3, y1: y + 0.5, g: gid } }];
      } else if (t === 'wally') {
        newEntries = [{ k: 'wally', idx: -1, r: { x0: x - 0.5, y0: y - 3, x1: x + 0.5, y1: y + 3, g: gid } }];
      } else if (t === 'ruin' && mb.L) {
        var bkL = mb.LT === 'lwall' ? 'lwall' : 'ruin';
        var TH = bkL === 'lwall' ? 1.0 : 1.5;
        newEntries = [
          { k: bkL, idx: -1, r: { x0: x - 3, y0: y - 3, x1: x - 3 + TH, y1: y + 3, g: gid } },
          { k: bkL, idx: -1, r: { x0: x - 3, y0: y - 3, x1: x + 3, y1: y - 3 + TH, g: gid } }
        ];
      } else {
        var szX = t === 'ruin' ? 3.25 : 2.5, szY = t === 'ruin' ? 2.25 : 2.25;
        newEntries = [{ k: t, idx: -1, r: { x0: x - szX, y0: y - szY, x1: x + szX, y1: y + szY, g: gid } }];
      }

      var err = validatePieces(newEntries, null, mb, W, H);
      if (err) { setMsg(err); return; }

      var nextMb = Object.assign({}, mb, {
        gid: gid,
        last: { k: newEntries[0].k, g: gid, idx: (mb[newEntries[0].k] || []).length }
      });
      newEntries.forEach(function (e) {
        nextMb[e.k] = (nextMb[e.k] || []).concat([e.r]);
      });
      setMb(nextMb);
      setMsg('');
    };

    var onPointerDown = function (e) {
      if (e.button != null && e.button !== 0) return;
      var pt = toFinePt(e);
      var h = hitAt(pt.x, pt.y);
      mskip.current = !!h;
      if (!h) return;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      var nextLast = h.k === 'obj' ? { k: 'obj', i: h.i } : { k: h.k, g: h.g, idx: h.idx };
      var dragSel = h.k === 'obj' ? nextLast : { k: h.k, g: h.g, idx: h.idx, linked: linkGroups };
      mdr.current = { sel: dragSel, x0: pt.x, y0: pt.y, lx: 0, ly: 0, base: mb };
      setMb(Object.assign({}, mb, { last: nextLast }));
      setMsg('');
    };

    var tryMoveDelta = function (baseMb, dragSel, dx, dy) {
      if (dragSel.k === 'obj') {
        var o0 = baseMb.obj[dragSel.i];
        var np = { x: r4(o0.x + dx), y: r4(o0.y + dy) };
        var oErr = validateObjective(np, dragSel.i, baseMb, W, H);
        if (oErr) return { err: oErr };
        return { patch: { obj: baseMb.obj.map(function (q, i) { return i === dragSel.i ? np : q; }) } };
      }
      var baseEntries = collectSelectedEntries(baseMb, dragSel);
      var movedEntries = baseEntries.map(function (e) {
        return {
          k: e.k,
          idx: e.idx,
          r: Object.assign({}, e.r, {
            x0: r1000(e.r.x0 + dx), x1: r1000(e.r.x1 + dx),
            y0: r1000(e.r.y0 + dy), y1: r1000(e.r.y1 + dy)
          })
        };
      });
      var tErr = validatePieces(movedEntries, dragSel, baseMb, W, H);
      if (tErr) return { err: tErr };
      var patch = {};
      ALL_BUCKETS.forEach(function (k) {
        if (!Array.isArray(baseMb[k])) return;
        patch[k] = baseMb[k].map(function (r, idx) {
          var hit = movedEntries.find(function (e) { return e.k === k && e.idx === idx; });
          return hit ? hit.r : r;
        });
      });
      return { patch: patch };
    };

    var onPointerMove = function (e) {
      var d = mdr.current;
      if (!d) return;
      var pt = toFinePt(e);
      var dx = r4(pt.x - d.x0), dy = r4(pt.y - d.y0);
      if (dx === d.lx && dy === d.ly) return;
      var tries = [[dx, dy], [dx, d.ly], [d.lx, dy]];
      var okRes = null, lastErr = '';
      for (var i = 0; i < tries.length; i++) {
        var tr = tryMoveDelta(d.base, d.sel, tries[i][0], tries[i][1]);
        if (!tr.err) { okRes = { dx: tries[i][0], dy: tries[i][1], patch: tr.patch }; break; }
        lastErr = tr.err;
      }
      if (!okRes) { setMsg(lastErr); return; }
      d.lx = okRes.dx;
      d.ly = okRes.dy;
      setMb(function (prev) { return Object.assign({}, prev, okRes.patch); });
      setMsg('');
    };

    var onPointerUp = function () { mdr.current = null; };

    var loadPresetLayout = function (nextMapId, nextLayoutId) {
      var mId = nextMapId || cfg.map || 'dow';
      var lId = String(nextLayoutId || cfg.layout || mb.layoutId || 'A').toUpperCase();
      if (actions.setCfg && (mId !== cfg.map || lId !== String(cfg.layout || 'A').toUpperCase())) {
        actions.setCfg(Object.assign({}, cfg, { map: mId, layout: lId }));
      }
      var gen = M.generateDefaultTerrain
        ? M.generateDefaultTerrain(mId, board, lId)
        : { obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], gid: 0, last: null };
      setMb(Object.assign({}, gen, {
        layoutId: lId,
        mapKey: mId + '|' + W + 'x' + H,
        tool: mb.tool || 'obj',
        L: !!mb.L,
        LT: mb.LT || 'ruin_lwall',
        linkGroups: linkGroups
      }));
      setMsg('');
    };

    var mapList = Object.values(WH.maps || {});
    var layoutList = M.listTerrainLayouts ? M.listTerrainLayouts() : [
      { id: 'A', name: 'Layout A — Citadel Bastions (Balanced)' },
      { id: 'B', name: 'Layout B — Twin Fortress (Melee Lanes)' },
      { id: 'C', name: 'Layout C — Shattered Sector (Combined Arms)' }
    ];
    var activeLayoutId = String(mb.layoutId || cfg.layout || 'A').toUpperCase();

    var allWalls = [].concat(mb.lwall || [], mb.wallx || [], mb.wally || []);
    var previewTerrain = { obj: mb.obj || [], ruin: mb.ruin || [], crater: mb.cra || [], wall: allWalls };
    var markerR = (geo().OBJ_MARKER_RADIUS != null) ? geo().OBJ_MARKER_RADIUS : 0.7874;

    var countGroups = function (k) {
      var arr = mb[k] || [];
      return new Set(arr.map(function (r, i) { return r.g != null ? ('g' + r.g) : ('i' + i); })).size;
    };

    var toolDefs = [
      ['obj', 'Objective Marker (40mm)', (mb.obj || []).length + '/' + MAX_OBJ],
      ['ruin', 'Ruins / L-Bastion (Obscuring + Cover)', countGroups('ruin') + ' placed'],
      ['cra', 'Crater Area (Cover)', countGroups('cra') + ' placed'],
      ['wallx', 'Solid Wall — Horizontal (6" × 1")', countGroups('wallx') + ' placed'],
      ['wally', 'Solid Wall — Vertical (1" × 6")', countGroups('wally') + ' placed']
    ];

    var mirrorSelected180 = function () {
      if (!selEntries.length || !M.rotBoardRect) return;
      var gid = (mb.gid || 0) + 1;
      var mirrored = selEntries.map(function (e) {
        return { k: e.k, idx: -1, r: Object.assign({}, M.rotBoardRect(e.r, board), { g: gid }) };
      });
      var err = validatePieces(mirrored, null, mb, W, H);
      if (err) { setMsg(err); return; }
      var nextMb = Object.assign({}, mb, {
        gid: gid,
        last: { k: mirrored[0].k, g: gid, idx: (mb[mirrored[0].k] || []).length }
      });
      mirrored.forEach(function (e) {
        nextMb[e.k] = (nextMb[e.k] || []).concat([e.r]);
      });
      setMb(nextMb);
      setMsg('');
    };

    var selWallCnt = selEntries.filter(function (e) { return isWallBucket(e.k); }).length;
    var selHasRuin = selEntries.some(function (e) { return e.k === 'ruin'; });
    var selAngle = selEntries.length ? (selEntries[0].r.a || 0) : 0;
    var selAngTxt = selAngle ? ' (' + selAngle + '°)' : ' (0°)';
    var selLabel = !sel
      ? 'Nothing selected (click any terrain piece or Objective).'
      : sel.k === 'obj'
        ? ('Objective ' + (sel.i + 1) + (M.isTerrainObjective && M.isTerrainObjective(mb.obj[sel.i], previewTerrain) ? ' (Terrain Objective, 14.01)' : ' (Open-Ground 3" Marker)'))
        : selHasRuin
          ? ((selWallCnt >= 4 ? 'Ruin + 4-Wall Courtyard Plaza'
            : selWallCnt === 3 ? 'Ruin + 3-Wall U-Bunker'
            : selWallCnt === 2 ? 'Ruin + Solid L-Wall / Twin-Wall Assembly'
            : selWallCnt === 1 ? 'Ruin + Forward Spine Parapet'
            : 'Open Ruin Foundation (15" Hidden, No Walls)') + selAngTxt)
          : ((sel.k === 'cra' ? 'Crater Area (Cover)' : 'Standalone Solid Barricade') + selAngTxt);

    var renderZone = function (p) {
      var col = p ? '#c8432b' : '#2b62c9';
      var dPath = M.zoneSvgPath ? M.zoneSvgPath(cfg.map, p, board) : null;
      if (dPath) {
        return html`<g key=${'mbz' + p} pointerEvents="none">
          <path d=${dPath} fill=${col} opacity=".14"/>
          <path d=${dPath} fill="none" stroke=${col} strokeOpacity=".42" strokeWidth=".18" strokeDasharray=".7 .4"/>
        </g>`;
      }
      var zr = M.zoneRect ? M.zoneRect(cfg.map, p, board) : [0, 0, W, 12];
      return html`<rect key=${'mbz' + p} x=${zr[0]} y=${H - zr[3]} width=${zr[2] - zr[0]} height=${zr[3] - zr[1]}
        fill=${col} opacity=".14" pointerEvents="none"/>`;
    };

    var xTicks = [], yTicks = [];
    for (var xi = 10; xi < W; xi += 10) xTicks.push(xi);
    for (var yi = 10; yi < H; yi += 10) yTicks.push(yi);

    var okConfirm = (mb.obj || []).length === MAX_OBJ;

    return html`<div>
      ${S().renderHeader ? S().renderHeader(html`1 Setup › <b>2 Map Builder</b> › 3 Deployment Roll-off › 4 Deployment`, state, actions) : null}
      ${S().renderGlobalModals ? S().renderGlobalModals(props.params, false) : null}

      <div className="wrap" style=${{ gridTemplateColumns: 'minmax(0, 1fr) 340px' }}>
        <div>
          <svg ref=${svgRef} viewBox=${'0 0 ' + W + ' ' + H}
            onClick=${putPiece} onPointerDown=${onPointerDown} onPointerMove=${onPointerMove}
            onPointerUp=${onPointerUp} onPointerCancel=${onPointerUp}
            role="img" aria-label="Map Builder Grid">
            ${SP && SP.renderBoardDefs ? SP.renderBoardDefs() : null}
            <rect x="0" y="0" width=${W} height=${H} fill=${SP ? 'url(#wh-mat-grain)' : 'var(--board)'} pointerEvents="none"/>
            ${renderZone(0)}
            ${renderZone(1)}

            ${Array.from({ length: W + 1 }, function (_, i) {
              return html`<line key=${'v' + i} x1=${i} y1="0" x2=${i} y2=${H} stroke="var(--grid)" strokeOpacity=${i % 10 ? 0.5 : 0.75} strokeWidth=${i % 10 ? 0.035 : 0.11} pointerEvents="none"/>`;
            })}
            ${Array.from({ length: H + 1 }, function (_, i) {
              return html`<line key=${'h' + i} x1="0" y1=${H - i} x2=${W} y2=${H - i} stroke="var(--grid)" strokeOpacity=${i % 10 ? 0.5 : 0.75} strokeWidth=${i % 10 ? 0.035 : 0.11} pointerEvents="none"/>`;
            })}
            ${xTicks.map(function (i) { return html`<text key=${'xt' + i} x=${i + 0.25} y=${H - 0.35} fontSize="1.05" fill="var(--mute)" pointerEvents="none">${i}</text>`; })}
            ${yTicks.map(function (i) { return html`<text key=${'yt' + i} x=".3" y=${H - i - 0.25} fontSize="1.05" fill="var(--mute)" pointerEvents="none">${i}</text>`; })}

            <g pointerEvents="none">
              ${(mb.ruin || []).map(function (r, i) {
                return SP && SP.renderRuinPiece
                  ? SP.renderRuinPiece(r, i, H)
                  : html`<rect key=${'ru' + i} x=${r.x0} y=${H - r.y1} width=${r.x1 - r.x0} height=${r.y1 - r.y0}
                      transform=${rectRotTf(r, H)} fill="var(--mute)" opacity=".35" stroke="var(--ink)" strokeWidth=".15"/>`;
              })}
              ${(mb.cra || []).map(function (r, i) {
                return SP && SP.renderCraterPiece
                  ? SP.renderCraterPiece(r, i, H)
                  : html`<rect key=${'cr' + i} x=${r.x0} y=${H - r.y1} width=${r.x1 - r.x0} height=${r.y1 - r.y0}
                      transform=${rectRotTf(r, H)} fill="var(--p1)" opacity=".22" stroke="var(--ink)" strokeWidth=".15" strokeDasharray=".4 .3"/>`;
              })}
              ${allWalls.map(function (w, i) {
                return SP && SP.renderSolidWallPiece
                  ? SP.renderSolidWallPiece(w, i, H)
                  : html`<rect key=${'wl' + i} x=${w.x0} y=${H - w.y1} width=${w.x1 - w.x0} height=${w.y1 - w.y0}
                      transform=${rectRotTf(w, H)} fill="var(--ink)" opacity=".85"/>`;
              })}

              ${(mb.obj || []).map(function (o, i) {
                var isTO = M.isTerrainObjective ? M.isTerrainObjective(o, previewTerrain) : false;
                var toGroup = isTO && M.terrainGroupAt
                  ? (M.terrainGroupAt(o, previewTerrain.ruin) || M.terrainGroupAt(o, previewTerrain.crater))
                  : null;
                var isSelObj = sel && sel.k === 'obj' && sel.i === i;
                return html`<g key=${'mbo_' + i}>
                  ${isTO && toGroup
                    ? toGroup.map(function (tr, ti) {
                        return html`<rect key=${'mbtof_' + i + '_' + ti}
                          x=${tr.x0} y=${H - tr.y1} width=${tr.x1 - tr.x0} height=${tr.y1 - tr.y0}
                          transform=${rectRotTf(tr, H)}
                          fill="#f2c94c" fillOpacity="0.09"
                          stroke=${isSelObj ? 'var(--ok)' : '#f2c94c'} strokeWidth=${isSelObj ? 0.34 : 0.22} strokeDasharray=".55 .3"/>`;
                      })
                    : html`<circle cx=${o.x} cy=${H - o.y} r=${3 + markerR}
                        fill="var(--mute)" opacity=".15"
                        stroke=${isSelObj ? 'var(--ok)' : 'var(--ink)'} strokeWidth=${isSelObj ? 0.34 : 0.14} strokeDasharray=".5 .3"/>`}
                  <circle cx=${o.x} cy=${H - o.y} r="1.05" fill="var(--panel)" opacity=".9"
                    stroke=${isSelObj ? 'var(--ok)' : '#f2c94c'} strokeWidth=${isSelObj ? 0.32 : 0.22}/>
                  <text x=${o.x} y=${H - o.y + 0.45} fontSize="1.25" fontWeight="700" textAnchor="middle" fill="var(--ink)">${i + 1}</text>
                </g>`;
              })}

              ${selEntries.map(function (e, si) {
                var r = e.r;
                return html`<rect key=${'sel_' + si}
                  x=${r.x0 - 0.14} y=${H - r.y1 - 0.14} width=${r.x1 - r.x0 + 0.28} height=${r.y1 - r.y0 + 0.28}
                  rx="0.16" transform=${rectRotTf(r, H)}
                  fill="none" stroke="var(--ok)" strokeWidth="0.28" strokeDasharray=".45 .22"/>`;
              })}

              ${selEntries.length ? (function () {
                var piv = pivotOfEntries(selEntries);
                return html`<g>
                  <circle cx=${piv.x} cy=${H - piv.y} r="0.32" fill="var(--ok)" stroke="#fff" strokeWidth="0.1"/>
                  ${selAngle ? html`<text x=${piv.x} y=${H - piv.y - 0.6} fontSize="0.95" fontWeight="700" textAnchor="middle" fill="var(--ok)">
                    ${selAngle}°
                  </text>` : null}
                </g>`;
              })() : null}
            </g>
          </svg>
        </div>

        <div className="panel">
          <h2>Map Builder (${W}" × ${H}")</h2>
          <p className="mute" style=${{ marginTop: 0, fontSize: '12.5px' }}>
            Click any placed terrain piece or Objective to select and drag it (hold <code>Shift</code> for fine 0.05" drag). Use <b>Q / E</b> or the angle buttons below to rotate terrain for diagonal deployment lanes!
          </p>

          <div className="step" style=${{ marginTop: '6px' }}>
            <label style=${{ fontSize: '12.5px' }}><b>Deployment Map</b>
              <select value=${cfg.map} onChange=${function (e) { loadPresetLayout(e.target.value, activeLayoutId); }}>
                ${mapList.map(function (mObj) {
                  var label = typeof mObj.describe === 'function' ? mObj.describe(board) : mObj.name;
                  return html`<option key=${mObj.id} value=${mObj.id}>${label}</option>`;
                })}
              </select>
            </label>
            <label style=${{ fontSize: '12.5px', marginTop: '5px' }}><b>Chapter Approved Preset</b>
              <select value=${activeLayoutId} onChange=${function (e) { loadPresetLayout(cfg.map, e.target.value); }}>
                ${layoutList.map(function (lObj) {
                  return html`<option key=${lObj.id} value=${lObj.id}>${lObj.name}</option>`;
                })}
              </select>
            </label>
          </div>

          <h3>Place Tools</h3>
          ${toolDefs.map(function (td) {
            var k = td[0], label = td[1], countTxt = td[2];
            return html`<button key=${k} className=${'u' + (mb.tool === k ? ' act' : '')}
              onClick=${function () { setMb(Object.assign({}, mb, { tool: k })); }}>
              ${label} <small className="mute">${countTxt}</small>
            </button>`;
          })}

          ${mb.tool === 'ruin' ? html`<div className="step" style=${{ fontSize: '12px' }}>
            <label>
              <input type="checkbox" checked=${!!mb.L}
                onChange=${function () { setMb(Object.assign({}, mb, { L: !mb.L, LT: mb.LT || 'ruin_lwall' })); }}/>
              <b> Include L-Shaped Wall Structure</b>
            </label>
            ${mb.L ? html`<div style=${{ marginTop: '4px' }}>
              <label>
                <input type="radio" name="mblt" checked=${(mb.LT || 'ruin_lwall') === 'ruin_lwall'}
                  onChange=${function () { setMb(Object.assign({}, mb, { LT: 'ruin_lwall' })); }}/>
                Ruin Footprint + Inset Solid L-Wall (11e Standard)
              </label>
              <label>
                <input type="radio" name="mblt" checked=${mb.LT === 'ruin'}
                  onChange=${function () { setMb(Object.assign({}, mb, { LT: 'ruin' })); }}/>
                L-Shaped Crumbled Ruin (Cover + LoS Window)
              </label>
              <label>
                <input type="radio" name="mblt" checked=${mb.LT === 'lwall'}
                  onChange=${function () { setMb(Object.assign({}, mb, { LT: 'lwall' })); }}/>
                Standalone Solid L-Wall Only (Full LoS Block)
              </label>
            </div>` : null}
          </div>` : null}

          <h3>Selected Piece</h3>
          <p className="mute" style=${{ fontSize: '12.5px', margin: '3px 0 6px' }}>${selLabel}</p>

          <label style=${{ fontSize: '12px', marginBottom: '6px' }}>
            <input type="checkbox" checked=${linkGroups}
              onChange=${function (e) { setMb(Object.assign({}, mb, { linkGroups: e.target.checked })); }}/>
            Move &amp; rotate linked Ruin + L-Wall together
          </label>

          <div className="btns" style=${{ gap: '4px' }}>
            <button disabled=${!selEntries.length} title="Rotate -90°" onClick=${function () { rotateSelected(-90); }}>⟲ 90°</button>
            <button disabled=${!selEntries.length} title="Rotate -45° (Shift+Q)" onClick=${function () { rotateSelected(-45); }}>⟲ 45°</button>
            <button disabled=${!selEntries.length} title="Rotate -15° (Q)" onClick=${function () { rotateSelected(-15); }}>⟲ 15°</button>
            <button disabled=${!selEntries.length} title="Rotate +15° (E)" onClick=${function () { rotateSelected(15); }}>15° ⟳</button>
            <button disabled=${!selEntries.length} title="Rotate +45° (Shift+E)" onClick=${function () { rotateSelected(45); }}>45° ⟳</button>
            <button disabled=${!selEntries.length} title="Rotate +90°" onClick=${function () { rotateSelected(90); }}>90° ⟳</button>
          </div>

          <div className="btns" style=${{ gap: '5px' }}>
            <button disabled=${!selEntries.length || !selAngle} onClick=${resetSelectedAngle}>Reset 0°</button>
            <button disabled=${!selEntries.length} title="Clone this piece rotated 180° across the board center for symmetric tables" onClick=${mirrorSelected180}>Mirror 180°</button>
            <button disabled=${!selEntries.length} onClick=${function () { scaleSelected(1); }}>Scale +</button>
            <button disabled=${!selEntries.length} onClick=${function () { scaleSelected(-1); }}>Scale −</button>
            <button disabled=${!sel} onClick=${deleteSelected}>Delete</button>
          </div>

          <div className="btns" style=${{ marginTop: '8px' }}>
            <button onClick=${function () { loadPresetLayout(cfg.map, activeLayoutId); }}>Reload Default</button>
            <button onClick=${function () {
              setMb({ obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], gid: 0, last: null, tool: mb.tool || 'obj', L: !!mb.L, LT: mb.LT || 'ruin_lwall', linkGroups: linkGroups, layoutId: activeLayoutId, mapKey: cfg.map + '|' + W + 'x' + H });
              setMsg('');
            }}>Clear Table</button>
          </div>

          ${state.msg ? html`<p className="bad sans" style=${{ fontSize: '12.5px', margin: '6px 0' }}>${state.msg}</p>` : null}

          <button className="go" style=${{ width: '100%', marginTop: '8px' }} disabled=${!okConfirm}
            onClick=${function () { if (actions.confirmMap) actions.confirmMap(); }}>
            ${okConfirm ? 'Confirm Map & Roll for Deployment ›' : ('Place ' + (MAX_OBJ - (mb.obj || []).length) + ' more Objective(s) to continue')}
          </button>
        </div>
      </div>
    </div>`;
  }

  function renderMapBuilder(params) {
    return html`<${MapBuilderView} params=${params} />`;
  }

  WH.ui.renderMapBuilder = renderMapBuilder;
  WH.ui.mapBuilder = { renderMapBuilder: renderMapBuilder };
})(typeof globalThis !== 'undefined' ? globalThis : window);
