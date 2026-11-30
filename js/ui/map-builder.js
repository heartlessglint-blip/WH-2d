(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);

  var fallbackSkipRef = { current: false };
  var fallbackDragRef = { current: null };

  function unpack(params) {
    var p = params || {};
    return {
      state: p.state || {},
      ctx: p.ctx || {},
      actions: p.actions || {}
    };
  }

  function dist2D(a, b) {
    if (WH.geometry && typeof WH.geometry.dist === 'function') {
      return WH.geometry.dist(a, b);
    }
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function resolveBoard(ctx, state, cfg) {
    var b = (ctx && ctx.board) || (state && state.board);
    if (b && b.W != null && b.H != null) {
      return { W: b.W, H: b.H };
    }
    if (WH.mapsAPI && typeof WH.mapsAPI.boardForPoints === 'function') {
      return WH.mapsAPI.boardForPoints((cfg && cfg.points) || 1000);
    }
    return { W: 44, H: 44 };
  }

  function resolveZoneRect(mapId, p, board) {
    if (WH.mapsAPI && typeof WH.mapsAPI.zoneRect === 'function') {
      return WH.mapsAPI.zoneRect(mapId, p, board);
    }
    var mapDef = (WH.maps && WH.maps[mapId]) || (WH.maps && WH.maps.dow);
    if (mapDef && typeof mapDef.zoneRect === 'function') {
      return mapDef.zoneRect(p, board);
    }
    var zd = board.H >= 60 ? 15 : 11;
    return p === 0 ? [0, board.H - zd, board.W, board.H] : [0, 0, board.W, zd];
  }

  function renderHeader(state, actions) {
    var hoverOn = state.hoverOn !== false;
    var toggleHover = function () {
      if (actions.setHoverOn) actions.setHoverOn(function (v) { return !v; });
    };
    var openHelp = function () {
      if (actions.setShowHelp) actions.setShowHelp(true);
    };
    var runTests = function () {
      var fn = (WH.tests && WH.tests.run11eSelfTests) || global.run11eSelfTests;
      if (actions.setTestRep && typeof fn === 'function') actions.setTestRep(fn());
    };

    return html`<header>
      <h1>Warhammer 40k \u2013 11th Edition Simulator</h1>
      <span className="crumbs">1 Setup \u203a 2 Roll-off \u203a <b>3 Map Builder</b> \u203a 4 Deployment</span>
      <button style=${{ marginLeft: 'auto' }} aria-pressed=${hoverOn} className=${hoverOn ? 'go' : ''}
        title="Show or hide the unit info card that appears when you hover a unit"
        onClick=${toggleHover}>Unit hover info: ${hoverOn ? 'ON' : 'OFF'}</button>
      <button style=${{ marginLeft: '6px' }} onClick=${openHelp}>Help / Glossary</button>
      <button style=${{ marginLeft: '6px' }} onClick=${runTests}>Self-Test</button>
    </header>`;
  }

  function renderMapBuilder(params) {
    var u = unpack(params);
    var state = u.state;
    var ctx = u.ctx;
    var actions = u.actions;

    var cfg = ctx.cfg || state.cfg || { points: 1000, dp: 2, map: 'dow' };
    var board = resolveBoard(ctx, state, cfg);
    var W = board.W;
    var H = board.H;

    var rawMb = state.mb || {};
    var mb = {
      obj: Array.isArray(rawMb.obj) ? rawMb.obj : [],
      ruin: Array.isArray(rawMb.ruin) ? rawMb.ruin : [],
      cra: Array.isArray(rawMb.cra) ? rawMb.cra : [],
      wallx: Array.isArray(rawMb.wallx) ? rawMb.wallx : [],
      wally: Array.isArray(rawMb.wally) ? rawMb.wally : [],
      lwall: Array.isArray(rawMb.lwall) ? rawMb.lwall : [],
      tool: rawMb.tool || 'obj',
      L: !!rawMb.L,
      LT: rawMb.LT || 'ruin',
      gid: rawMb.gid || 0,
      last: rawMb.last || null
    };

    var msg = state.msg || '';
    var svgRef = state.svg || null;
    var mskip = state.mskip || fallbackSkipRef;
    var mdr = state.mdr || fallbackDragRef;

    var setMb = function (next) {
      if (actions.setMb) actions.setMb(next);
    };
    var setMsg = function (text) {
      if (actions.setMsg) actions.setMsg(text);
    };

    var toPt = function (e) {
      if (typeof actions.toPt === 'function') return actions.toPt(e);
      var s = (svgRef && svgRef.current) || e.currentTarget;
      var q = s.createSVGPoint();
      q.x = e.clientX;
      q.y = e.clientY;
      var r = q.matrixTransform(s.getScreenCTM().inverse());
      return {
        x: Math.round(r.x * 2) / 2,
        y: Math.round((H - r.y) * 2) / 2
      };
    };

    var MX = { obj: 5 };
    var TK = ['obj', 'ruin', 'cra', 'wallx', 'wally'];
    var BK = ['ruin', 'cra', 'lwall', 'wallx', 'wally'];
    var TH = 1.5;
    var NM = {
      wallx: 'Wall X-axis (solid, 6 \u00d7 1: blocks movement and all line of sight)',
      wally: 'Wall Y-axis (solid, 1 \u00d7 6: blocks movement and all line of sight)',
      obj: 'Objective Markers',
      ruin: 'Ruins / L-shaped pieces (see the L-shape options below)',
      cra: 'Craters (Exposed terrain: Benefit of Cover for Infantry/Beast/Swarm inside; 0 movement/charge penalty, 13.03)'
    };

    var hit = function (b, q) {
      return !(b.x1 <= q.x0 || q.x1 <= b.x0 || b.y1 <= q.y0 || q.y1 <= b.y0);
    };
    var rO = function (o, r) {
      return Math.hypot(
        Math.max(r.x0 - o.x, 0, o.x - r.x1),
        Math.max(r.y0 - o.y, 0, o.y - r.y1)
      );
    };
    var ok = mb.obj.length === MX.obj;
    var cnt = function (k) {
      return new Set((mb[k] || []).map(function (r, i) { return r.g != null ? r.g : 'd' + i; })).size;
    };
    var lg = mb.last && mb.last.k !== 'obj' && (mb[mb.last.k] || []).some(function (r) { return r.g === mb.last.g; })
      ? mb.last
      : null;
    var so = mb.last && mb.last.k === 'obj' && mb.obj[mb.last.i] ? mb.last.i : -1;

    var allT = function (s) {
      return BK.reduce(function (acc, k) {
        (s[k] || []).forEach(function (r) {
          acc.push(Object.assign({}, r, { k: k }));
        });
        return acc;
      }, []);
    };

    /* Legality test for placing, dragging, rotating and scaling terrain: inside board, no overlap with other terrain, and >= 3" from Objectives */
    var tErr = function (bs, g, s) {
      if (bs.some(function (b) { return b.x0 < -1e-9 || b.x1 > W + 1e-9 || b.y0 < -1e-9 || b.y1 > H + 1e-9; })) {
        return 'That would push the piece off the board.';
      }
      var existing = allT(s);
      if (bs.some(function (b) { return existing.some(function (q) { return q.g !== g && hit(b, q); }); })) {
        return 'That would overlap other terrain.';
      }
      if (bs.some(function (b) { return (s.obj || []).some(function (o) { return rO(o, b) < 3 - 1e-9; }); })) {
        return 'That would overlap an Objective Marker (3 Unit radius).';
      }
      return '';
    };

    var oErr = function (p, i, s) {
      if (p.x < 3 - 1e-9 || p.x > W - 3 + 1e-9 || p.y < 3 - 1e-9 || p.y > H - 3 + 1e-9) {
        return 'Objectives must stay inside the board (3 Units from every edge).';
      }
      if ((s.obj || []).some(function (o, j) { return j !== i && dist2D(o, p) < 6 - 1e-9; })) {
        return 'Objectives must be at least 6 Units apart.';
      }
      if (allT(s).some(function (q) { return rO(p, q) < 3 - 1e-9; })) {
        return 'An Objective cannot overlap terrain.';
      }
      return '';
    };

    var put = function (e) {
      if (mskip.current) {
        mskip.current = false;
        return;
      }
      var pt = toPt(e);
      var x = pt.x;
      var y = pt.y;
      var t = mb.tool;

      if (t === 'obj') {
        if (mb.obj.length >= MX.obj) {
          setMsg('All ' + MX.obj + ' Objective Markers are placed. Undo one first.');
          return;
        }
        var wObj = oErr({ x: x, y: y }, -1, mb);
        if (wObj) {
          setMsg(wObj);
          return;
        }
        setMb(Object.assign({}, mb, {
          obj: mb.obj.concat([{ x: x, y: y }]),
          last: { k: 'obj', i: mb.obj.length }
        }));
        setMsg('');
        return;
      }

      var L = t === 'ruin' && mb.L;
      var k = L && mb.LT === 'lwall' ? 'lwall' : t;
      var bs = t === 'wallx'
        ? [{ x0: x - 3, y0: y - 0.5, x1: x + 3, y1: y + 0.5 }]
        : t === 'wally'
          ? [{ x0: x - 0.5, y0: y - 3, x1: x + 0.5, y1: y + 3 }]
          : L
            ? [
                { x0: x - 3, y0: y - 3, x1: x - 3 + TH, y1: y + 3 },
                { x0: x - 3, y0: y - 3, x1: x + 3, y1: y - 3 + TH }
              ]
            : [{ x0: x - 2, y0: y - 2, x1: x + 2, y1: y + 2 }];
      var g = (mb.gid || 0) + 1;
      var w = tErr(bs, g, mb);
      if (w) {
        setMsg('Terrain (' + (L ? 'L-shape in a 6 \u00d7 6 box, 1.5 thick' : '4 \u00d7 4') + '): ' + w);
        return;
      }
      var patch = { gid: g, last: { k: k, g: g } };
      patch[k] = (mb[k] || []).concat(bs.map(function (b) { return Object.assign({}, b, { g: g }); }));
      setMb(Object.assign({}, mb, patch));
      setMsg('');
    };

    var uk = mb.tool === 'ruin' && mb.L && mb.LT === 'lwall' ? 'lwall' : mb.tool;
    var undo = function () {
      var a = mb[uk] || [];
      var l = a[a.length - 1];
      var r = uk === 'obj'
        ? a.slice(0, -1)
        : (l && l.g ? a.filter(function (q) { return q.g !== l.g; }) : a.slice(0, -1));
      var clearLast = mb.last && mb.last.k === uk && (uk === 'obj' ? mb.last.i >= r.length : l && mb.last.g === l.g);
      var patch = { last: clearLast ? null : mb.last };
      patch[uk] = r;
      setMb(Object.assign({}, mb, patch));
      setMsg('');
    };

    var rot = function (r, cx, cy) {
      var rx = (r.x0 + r.x1) / 2;
      var ry = (r.y0 + r.y1) / 2;
      var w = r.x1 - r.x0;
      var h = r.y1 - r.y0;
      var nx = cx - (ry - cy);
      var ny = cy + (rx - cx);
      return { x0: nx - h / 2, x1: nx + h / 2, y0: ny - w / 2, y1: ny + w / 2 };
    };

    var sc = function (k) {
      return function (r, cx, cy) {
        return {
          x0: cx + (r.x0 - cx) * k,
          x1: cx + (r.x1 - cx) * k,
          y0: cy + (r.y0 - cy) * k,
          y1: cy + (r.y1 - cy) * k
        };
      };
    };

    var xf = function (f) {
      if (!lg) return;
      var k = lg.k;
      var gr = (mb[k] || []).filter(function (r) { return r.g === lg.g; });
      var cx = (Math.min.apply(null, gr.map(function (r) { return r.x0; })) + Math.max.apply(null, gr.map(function (r) { return r.x1; }))) / 2;
      var cy = (Math.min.apply(null, gr.map(function (r) { return r.y0; })) + Math.max.apply(null, gr.map(function (r) { return r.y1; }))) / 2;
      var q4 = function (v) { return Math.round(v * 4) / 4; };
      var nr = gr.map(function (r) {
        var n = f(r, cx, cy);
        return Object.assign({}, r, { x0: q4(n.x0), x1: q4(n.x1), y0: q4(n.y0), y1: q4(n.y1) });
      });
      var minDim = k[0] === 'w' ? 0.5 : 1;
      if (nr.some(function (b) { return b.x1 - b.x0 < minDim || b.y1 - b.y0 < minDim; })) {
        setMsg('That change would make the piece too small.');
        return;
      }
      var w = tErr(nr, lg.g, mb);
      if (w) {
        setMsg(w);
        return;
      }
      var patch = {};
      patch[k] = mb[k].map(function (r) {
        return r.g === lg.g ? nr[gr.indexOf(r)] : r;
      });
      setMb(Object.assign({}, mb, patch));
      setMsg('');
    };

    /* L-shaped pieces: Scale changes ARM LENGTH ONLY (±1 Unit per click, 3 to 12 Units), anchored at the outer corner vertex; thickness stays 1.5 Units */
    var armL = function (d) {
      if (!lg) return;
      var k = lg.k;
      var gr = (mb[k] || []).filter(function (r) { return r.g === lg.g; });
      var V = gr.find(function (r) { return r.y1 - r.y0 > r.x1 - r.x0; }) || gr[0];
      var B = gr.find(function (r) { return r !== V; });
      var vx = (V.x0 + V.x1) / 2;
      var by = (B.y0 + B.y1) / 2;
      var sx = Math.abs(vx - B.x0) < Math.abs(vx - B.x1) ? 1 : -1;
      var sy = Math.abs(by - V.y0) < Math.abs(by - V.y1) ? 1 : -1;
      var ox = sx > 0 ? Math.min(V.x0, B.x0) : Math.max(V.x1, B.x1);
      var oy = sy > 0 ? Math.min(V.y0, B.y0) : Math.max(V.y1, B.y1);
      var cl = function (v) { return Math.max(3, Math.min(12, v)); };
      var lv = cl(V.y1 - V.y0 + d);
      var lh = cl(B.x1 - B.x0 + d);
      var rg = function (p, q) { return [Math.min(p, q), Math.max(p, q)]; };

      if (Math.abs(lv - (V.y1 - V.y0)) < 1e-9 && Math.abs(lh - (B.x1 - B.x0)) < 1e-9) {
        setMsg('L-shaped arm length is limited to 3 to 12 Units.');
        return;
      }

      var vxPair = rg(ox, ox + sx * TH);
      var vyPair = rg(oy, oy + sy * lv);
      var bxPair = rg(ox, ox + sx * lh);
      var byPair = rg(oy, oy + sy * TH);
      var nV = Object.assign({}, V, { x0: vxPair[0], x1: vxPair[1], y0: vyPair[0], y1: vyPair[1] });
      var nB = Object.assign({}, B, { x0: bxPair[0], x1: bxPair[1], y0: byPair[0], y1: byPair[1] });
      var nr = gr.map(function (r) { return r === V ? nV : nB; });
      var w = tErr(nr, lg.g, mb);
      if (w) {
        setMsg(w);
        return;
      }
      var patch = {};
      patch[k] = mb[k].map(function (r) {
        return r.g === lg.g ? nr[gr.indexOf(r)] : r;
      });
      setMb(Object.assign({}, mb, patch));
      setMsg('');
    };

    var scale = function (d) {
      if (!lg) return;
      if ((mb[lg.k] || []).filter(function (r) { return r.g === lg.g; }).length === 2) {
        armL(d);
      } else {
        xf(sc(d > 0 ? 1.25 : 0.8));
      }
    };

    /* Click selects, drag moves (0.5-Unit grid); clicking empty ground still places the active tool's piece */
    var hitAt = function (x, y) {
      var cats = ['wallx', 'wally', 'lwall', 'ruin', 'cra'];
      for (var ci = 0; ci < cats.length; ci++) {
        var k = cats[ci];
        var r = (mb[k] || []).find(function (rect) {
          return x >= rect.x0 - 0.35 && x <= rect.x1 + 0.35 && y >= rect.y0 - 0.35 && y <= rect.y1 + 0.35;
        });
        if (r) return { k: k, g: r.g };
      }
      var i = (mb.obj || []).findIndex(function (o) { return dist2D(o, { x: x, y: y }) <= 3; });
      return i >= 0 ? { k: 'obj', i: i } : null;
    };

    var mdown = function (e) {
      var pt = toPt(e);
      var h = hitAt(pt.x, pt.y);
      mskip.current = !!h;
      if (!h) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {}
      mdr.current = { h: h, x0: pt.x, y0: pt.y, lx: 0, ly: 0, base: mb };
      setMb(Object.assign({}, mb, {
        last: h.k === 'obj' ? { k: 'obj', i: h.i } : { k: h.k, g: h.g }
      }));
      setMsg('');
    };

    var mpos = function (d, dx, dy) {
      var b = d.base;
      var h = d.h;
      if (h.k === 'obj') {
        var o = b.obj[h.i];
        var p = { x: o.x + dx, y: o.y + dy };
        var wObj = oErr(p, h.i, b);
        return wObj ? { w: wObj } : { o: b.obj.map(function (q, i) { return i === h.i ? p : q; }) };
      }
      var nr = (b[h.k] || []).map(function (r) {
        return r.g === h.g
          ? Object.assign({}, r, { x0: r.x0 + dx, x1: r.x1 + dx, y0: r.y0 + dy, y1: r.y1 + dy })
          : r;
      });
      var w = tErr(nr.filter(function (r) { return r.g === h.g; }), h.g, b);
      return w ? { w: w } : { t: nr };
    };

    var mmove = function (e) {
      var d = mdr.current;
      if (!d) return;
      var pt = toPt(e);
      var dx = pt.x - d.x0;
      var dy = pt.y - d.y0;
      if (dx === d.lx && dy === d.ly) return;

      var res = null;
      var lastErr = '';
      var attempts = [[dx, dy], [dx, d.ly], [d.lx, dy]];
      for (var ai = 0; ai < attempts.length; ai++) {
        var a = attempts[ai][0];
        var c = attempts[ai][1];
        var r = mpos(d, a, c);
        if (!r.w) {
          res = { a: a, c: c, r: r };
          break;
        }
        lastErr = r.w;
      }
      if (!res) {
        setMsg(lastErr);
        return;
      }
      d.lx = res.a;
      d.ly = res.c;
      var h = d.h;
      setMb(function (m) {
        if (h.k === 'obj') return Object.assign({}, m, { obj: res.r.o });
        var patch = {};
        patch[h.k] = res.r.t;
        return Object.assign({}, m, patch);
      });
      setMsg('');
    };

    var mup = function () {
      mdr.current = null;
    };

    var loadDefaultLayout = function () {
      var mapDef = (WH.maps && WH.maps[cfg.map]) || (WH.maps && WH.maps.dow);
      var generated = mapDef && typeof mapDef.generateDefaultTerrain === 'function'
        ? mapDef.generateDefaultTerrain(board)
        : (WH.mapsAPI && typeof WH.mapsAPI.generateDefaultTerrain === 'function'
            ? WH.mapsAPI.generateDefaultTerrain(cfg.map, board)
            : { obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], gid: 0, last: null });
      setMb(Object.assign({}, generated, { tool: mb.tool, L: mb.L, LT: mb.LT }));
      setMsg('');
    };

    var clearLayout = function () {
      setMb({
        obj: [],
        ruin: [],
        cra: [],
        wallx: [],
        wally: [],
        lwall: [],
        tool: mb.tool,
        L: mb.L,
        LT: mb.LT
      });
      setMsg('');
    };

    var M = (WH.ui && WH.ui.modals) || {};
    var isSelectedLShape = lg && (mb[lg.k] || []).filter(function (r) { return r.g === lg.g; }).length === 2;
    var selectedDesc = lg
      ? (lg.k === 'lwall'
          ? 'L-shaped Solid Wall'
          : lg.k === 'ruin'
            ? (isSelectedLShape ? 'L-shaped Ruin' : 'Ruin')
            : lg.k === 'cra'
              ? 'Crater'
              : 'Wall')
      : (so >= 0 ? 'Objective ' + (so + 1) : 'Nothing selected. Click a piece on the board.');

    return html`<div>
      ${renderHeader(state, actions)}
      ${M.helpModal ? M.helpModal(params) : null}
      ${M.testModal ? M.testModal(params) : null}
      <div className="wrap" style=${{ gridTemplateColumns: 'minmax(0,1fr) 300px' }}>
        <div>
          <svg ref=${svgRef} viewBox=${'0 0 ' + W + ' ' + H}
            onClick=${put} onPointerDown=${mdown} onPointerMove=${mmove} onPointerUp=${mup} onPointerCancel=${mup}
            role="img" aria-label="Map builder">
            ${[0, 1].map(function (p) {
              var r = resolveZoneRect(cfg.map, p, board);
              return html`<rect key=${'z' + p} x=${r[0]} y=${H - r[3]} width=${r[2] - r[0]} height=${r[3] - r[1]}
                fill=${p ? '#c8432b' : '#2b62c9'} opacity=".16"/>`;
            })}
            ${Array.from({ length: W + 1 }, function (_, i) {
              return html`<line key=${'v' + i} x1=${i} y1="0" x2=${i} y2=${H}
                stroke="var(--grid)" strokeWidth=${i % 10 ? 0.04 : 0.12}/>`;
            })}
            ${Array.from({ length: H + 1 }, function (_, i) {
              return html`<line key=${'h' + i} x1="0" y1=${H - i} x2=${W} y2=${H - i}
                stroke="var(--grid)" strokeWidth=${i % 10 ? 0.04 : 0.12}/>`;
            })}
            ${[
              ['ruin', 'var(--mute)', 'Ruins'],
              ['cra', 'var(--p1)', 'Crater'],
              ['lwall', 'var(--ink)', 'L-Wall'],
              ['wallx', 'var(--ink)', 'Wall'],
              ['wally', 'var(--ink)', 'Wall']
            ].reduce(function (acc, spec) {
              var k = spec[0];
              var c = spec[1];
              var l = spec[2];
              (mb[k] || []).forEach(function (r, i) {
                var isSelected = lg && lg.k === k && r.g === lg.g;
                var showLabel = !(r.g && mb[k].findIndex(function (q) { return q.g === r.g; }) !== i);
                acc.push(html`<g key=${k + i} pointerEvents="none">
                  <rect x=${r.x0} y=${H - r.y1} width=${r.x1 - r.x0} height=${r.y1 - r.y0}
                    fill=${c} opacity=${k === 'ruin' || k === 'cra' ? 0.35 : 0.85}
                    stroke=${isSelected ? 'var(--ok)' : 'var(--ink)'}
                    strokeWidth=${isSelected ? 0.4 : 0.15}/>
                  <text x=${(r.x0 + r.x1) / 2} y=${H - (r.y0 + r.y1) / 2 + 0.4}
                    fontSize="1" textAnchor="middle"
                    fill=${k === 'ruin' || k === 'cra' ? 'var(--ink)' : 'var(--panel)'}>${showLabel ? l : ''}</text>
                </g>`);
              });
              return acc;
            }, [])}
            ${(mb.obj || []).map(function (o, i) {
              return html`<g key=${'o' + i} pointerEvents="none">
                <circle cx=${o.x} cy=${H - o.y} r="3" fill="var(--mute)" opacity=".3"
                  stroke=${so === i ? 'var(--ok)' : 'var(--ink)'}
                  strokeWidth=${so === i ? 0.4 : 0.15} strokeDasharray=".5 .3"/>
                <text x=${o.x} y=${H - o.y + 0.5} fontSize="1.5" textAnchor="middle" fill="var(--ink)">${i + 1}</text>
              </g>`;
            })}
          </svg>
        </div>

        <div className="panel">
          <h2>Map Builder</h2>
          <p className="mute">
            Pick a tool, then click empty ground to place its centre. <b>Click any placed piece or Objective to select it, and drag it to move it</b> on the 0.5-Unit grid (it cannot leave the board or overlap other terrain or Objectives; Objectives stay 6 Units apart). Terrain is 4 \u00d7 4 Units, straight walls 6 \u00d7 1, and L-shapes fit a 6 \u00d7 6 box with arms 1.5 Units thick. Shaded zones are the deployment zones.
          </p>

          ${TK.map(function (k) {
            return html`<button key=${k} className=${'u' + (mb.tool === k ? ' act' : '')}
              onClick=${function () { setMb(Object.assign({}, mb, { tool: k })); }}>
              ${NM[k]} <small>${k === 'obj' ? mb.obj.length + '/' + MX.obj : cnt(k) + ' placed'}</small>
            </button>`;
          })}

          ${mb.tool === 'ruin' ? html`<label>
            <input type="checkbox" checked=${!!mb.L} onChange=${function () { setMb(Object.assign({}, mb, { L: !mb.L })); }}/>
            Place L-shaped pieces (two overlapping arms)
          </label>` : null}

          ${mb.tool === 'ruin' && mb.L ? html`<div className="step">
            <b>L-shape type</b>
            <label>
              <input type="radio" name="lt" checked=${mb.LT !== 'lwall'} onChange=${function () { setMb(Object.assign({}, mb, { LT: 'ruin' })); }}/>
              <b>L-shaped Ruin</b> (Cover + LoS window): blocks Line of Sight across it unless a model is inside the Ruin footprint. Benefit of Cover: -1 to ranged Hit rolls. Units may move in and out. <small className="mute">${cnt('ruin')} Ruin pieces placed</small>
            </label>
            <label>
              <input type="radio" name="lt" checked=${mb.LT === 'lwall'} onChange=${function () { setMb(Object.assign({}, mb, { LT: 'lwall' })); }}/>
              <b>L-shaped Solid Wall</b> (total LoS block): nothing can be seen through it, even when adjacent, and it still grants Cover if it only partly hides a target. Infantry/Beast/Swarm/Mobile move horizontally through at 0 penalty (13.06); +6 Units for other non-Fly models; rectangular hulls cannot cross it; no model may end overlapping it. <small className="mute">${cnt('lwall')} solid L-walls placed</small>
            </label>
          </div>` : null}

          <h3>Selected piece</h3>
          <p className="mute">
            ${selectedDesc}${isSelectedLShape ? ' Scale changes the arm length only (\u00b11 Unit per click, 3 to 12 Units, anchored at the corner); thickness stays 1.5 Units.' : ''}
          </p>

          <div className="btns">
            <button disabled=${!lg} onClick=${function () { xf(rot); }}>Rotate 90\u00b0</button>
            <button disabled=${!lg} onClick=${function () { scale(1); }}>Scale up</button>
            <button disabled=${!lg} onClick=${function () { scale(-1); }}>Scale down</button>
          </div>

          <div className="btns">
            <button disabled=${!(mb[uk] && mb[uk].length)} onClick=${undo}>Undo last</button>
            <button onClick=${loadDefaultLayout}>Load default layout</button>
            <button onClick=${clearLayout}>Clear</button>
          </div>

          ${msg ? html`<p className="bad sans" style=${{ fontSize: 13 }}>${msg}</p>` : null}
          <button className="go" disabled=${!ok} onClick=${function () { if (actions.confirmMap) actions.confirmMap(); }}>
            Confirm map and begin deployment
          </button>
        </div>
      </div>
    </div>`;
  }

  WH.ui.renderMapBuilder = renderMapBuilder;
})(window);
