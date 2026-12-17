// js/ui/board.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var React = global.React;
  var html = global.htm.bind(React.createElement);

  function S() { return WH.ui.shared || {}; }

  function unpack(params) {
    return S().unpack ? S().unpack(params) : { state: (params && params.state) || {}, ctx: (params && params.ctx) || {}, actions: (params && params.actions) || {} };
  }

  function normBoard(ctx, state) {
    if (S().resolveBoard) return S().resolveBoard(ctx, state);
    var b = ctx && ctx.board;
    return b && b.W != null && b.H != null ? { W: b.W, H: b.H } : { W: 44, H: 44 };
  }

  function normTerrain(ctx) {
    if (S().normTerrain) return S().normTerrain(ctx);
    var raw = (ctx && ctx.terrain) || {};
    return {
      obj: Array.isArray(raw.obj) ? raw.obj : [],
      ruin: Array.isArray(raw.ruin) ? raw.ruin : [],
      crater: Array.isArray(raw.crater) ? raw.crater : (Array.isArray(raw.cra) ? raw.cra : []),
      wall: Array.isArray(raw.wall) ? raw.wall : [].concat(raw.wallx || [], raw.wally || [], raw.lwall || []),
      tunnel: Array.isArray(raw.tunnel) ? raw.tunnel : []
    };
  }

  function getAllModels(ctx, units) {
    if (S().getAllModels) return S().getAllModels(ctx, units);
    if (ctx && Array.isArray(ctx.all)) return ctx.all;
    return (units || []).reduce(function (acc, u) {
      (u.models || []).forEach(function (m) { acc.push(Object.assign({}, m, { p: u.p })); });
      return acc;
    }, []);
  }

  function findUnitOf(mid, units, actions) {
    if (actions && typeof actions.unitOf === 'function') return actions.unitOf(mid);
    return (units || []).find(function (u) {
      return (u.models || []).some(function (m) { return m.id === mid; });
    });
  }

  function hvProps(actions, d, k) {
    return S().hvProps ? S().hvProps(actions, d, k) : (actions && typeof actions.hv === 'function' ? (actions.hv(d, k) || {}) : {});
  }

  function resolveZoneRect(mapId, p, board) {
    if (S().resolveZoneRect) return S().resolveZoneRect(mapId, p, board);
    var zd = board.H >= 60 ? 15 : 11;
    return p === 0 ? [0, board.H - zd, board.W, board.H] : [0, 0, board.W, zd];
  }

  function isTerrainObj(o, terrain) {
    if (WH.mapsAPI && typeof WH.mapsAPI.isTerrainObjective === 'function') return WH.mapsAPI.isTerrainObjective(o, terrain);
    if (WH.mapsAPI && typeof WH.mapsAPI.terrainGroupAt === 'function') {
      return !!(WH.mapsAPI.terrainGroupAt(o, terrain.ruin) || WH.mapsAPI.terrainGroupAt(o, terrain.crater));
    }
    return false;
  }

  function rectRotTf(r, H) {
    var ang = (r && r.a) || 0;
    if (!ang || Math.abs(ang % 180) <= 1e-6) return undefined;
    var cx = (r.x0 + r.x1) / 2;
    var cy = H - (r.y0 + r.y1) / 2;
    return 'rotate(' + ang + ' ' + cx + ' ' + cy + ')';
  }

  function buildBadIdSet(state, au) {
    if (state.badIds instanceof Set) return state.badIds;
    if (Array.isArray(state.badIds)) return new Set(state.badIds);
    var ids = Array.isArray(state.badB) ? state.badB.slice() : [];
    var G = WH.geometry || {};
    if (au && Array.isArray(au.models) && G.coh) {
      var placed = au.models.filter(function (m) { return m.placed; });
      if (placed.length === au.n) {
        var cr = G.coh(placed);
        if (cr && cr.bad) {
          cr.bad.forEach(function (idx) { if (placed[idx]) ids.push(placed[idx].id); });
        }
      }
    }
    return new Set(ids);
  }

  function pileCheckFallback(ids, dx, dy, state, ctx, units, all) {
    var R = WH.rules || {}, pin = state.pin;
    if (!pin || !ids || !ids.length || !R.pileErr) return '';
    var u = findUnitOf(ids[0], units);
    if (!u || u.id !== pin.uid) return 'Select the unit that is piling in.';
    var oth = all.filter(function (o) { return ids.indexOf(o.id) < 0; });
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var m = (u.models || []).find(function (q) { return q.id === id; });
      if (!m || !pin.start || !pin.start[id]) continue;
      var err = R.pileErr(u, m, pin.start[id], { x: m.x + dx, y: m.y + dy }, oth, ctx);
      if (err) return err;
    }
    return '';
  }

  /* ---- Reusable SVG Shape Helpers for Model Halos & Exclusion Rings ---- */

  function drawModelRing(els, key, m, pad, H, isRect, rOfFn, style) {
    if (isRect(m)) {
      els.push(html`<rect key=${key}
        x=${m.x - m.bw / 2 - pad} y=${H - m.y - m.l / 2 - pad}
        width=${m.bw + pad * 2} height=${m.l + pad * 2} rx=${pad}
        transform=${'rotate(' + (m.a || 0) + ' ' + m.x + ' ' + (H - m.y) + ')'}
        fill=${style.fill || 'none'} opacity=${style.opacity}
        stroke=${style.stroke} strokeOpacity=${style.strokeOpacity}
        strokeWidth=${style.strokeWidth} strokeDasharray=${style.dash} pointerEvents="none"/>`);
    } else {
      els.push(html`<circle key=${key} cx=${m.x} cy=${H - m.y} r=${rOfFn(m) + pad}
        fill=${style.fill || 'none'} opacity=${style.opacity}
        stroke=${style.stroke} strokeOpacity=${style.strokeOpacity}
        strokeWidth=${style.strokeWidth} strokeDasharray=${style.dash} pointerEvents="none"/>`);
    }
  }

  /* ---- Ruler Overlay ---- */

  function rulerEl(params) {
    var u = unpack(params);
    var rm = u.state.rm;
    if (!rm) return null;

    var H = normBoard(u.ctx, u.state).H;
    var mx = (rm.x0 + rm.x1) / 2;
    var my = H - (rm.y0 + rm.y1) / 2;
    var label = Math.hypot(rm.x1 - rm.x0, rm.y1 - rm.y0).toFixed(1) + '"';

    return html`<g pointerEvents="none">
      <line x1=${rm.x0} y1=${H - rm.y0} x2=${rm.x1} y2=${H - rm.y1} stroke="#fff" strokeWidth=".5" opacity=".8"/>
      <line x1=${rm.x0} y1=${H - rm.y0} x2=${rm.x1} y2=${H - rm.y1} stroke="var(--ink)" strokeWidth=".22" strokeDasharray=".7 .4"/>
      <circle cx=${rm.x0} cy=${H - rm.y0} r=".4" fill="var(--ink)" stroke="#fff" strokeWidth=".15"/>
      <circle cx=${rm.x1} cy=${H - rm.y1} r=".4" fill="var(--ink)" stroke="#fff" strokeWidth=".15"/>
      <rect x=${mx - 2.2} y=${my - 1.5} width="4.4" height="1.8" rx=".3" fill="var(--panel)" stroke="var(--ink)" strokeWidth=".12"/>
      <text x=${mx} y=${my - 0.15} fontSize="1.2" textAnchor="middle" fill="var(--ink)" fontWeight="700">${label}</text>
    </g>`;
  }

  /* ---- WeakMap Tactical Overlay Cache (Eliminates Redundant LoS Raycasts on Clicks) ---- */

  var _boardUnitsCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function getUnitsBucket(units) {
    if (!_boardUnitsCache || !Array.isArray(units)) return null;
    var bucket = _boardUnitsCache.get(units);
    if (!bucket) { bucket = { sh: {}, ch: {} }; _boardUnitsCache.set(units, bucket); }
    return bucket;
  }

  function getCachedShootTargetSet(mvUnit, tNoVal, ctx) {
    var R = WH.rules || {};
    var bucket = getUnitsBucket(ctx && ctx.units);
    var key = tNoVal + '|' + mvUnit.id + '|' + (mvUnit.shot || []).join(',');
    if (bucket && bucket.sh[key]) return bucket.sh[key];

    var validShootTids = new Set();
    (R.WPof ? R.WPof(mvUnit, ctx) : []).forEach(function (w) {
      if (w.t !== 'r' || !R.usable(w) || (R.cant && R.cant(mvUnit, w, ctx)) || (mvUnit.shot || []).indexOf(w.n) >= 0) return;
      (R.tgts ? R.tgts(mvUnit, w, ctx) : []).forEach(function (z) { validShootTids.add(z.t.id); });
    });
    if (bucket) bucket.sh[key] = validShootTids;
    return validShootTids;
  }

  function getCachedChargeTargetMap(mvUnit, tNoVal, ctx) {
    var R = WH.rules || {};
    var bucket = getUnitsBucket(ctx && ctx.units);
    var key = tNoVal + '|' + mvUnit.id;
    if (bucket && bucket.ch[key]) return bucket.ch[key];

    var chMap = {};
    (R.chTargets ? R.chTargets(mvUnit, ctx) : []).forEach(function (x) { chMap[x.t.id] = x; });
    if (bucket) bucket.ch[key] = chMap;
    return chMap;
  }

  var _losAnglesOn = (function () {
    try { return global.localStorage ? global.localStorage.getItem('tmsAngles') !== 'off' : true; } catch (_) { return true; }
  })();

  function getLosAnglesOn() { return _losAnglesOn; }
  function setLosAnglesOn(v) {
    _losAnglesOn = !!v;
    try { if (global.localStorage) global.localStorage.setItem('tmsAngles', _losAnglesOn ? 'on' : 'off'); } catch (_) {}
    return _losAnglesOn;
  }

  function renderLiveSightlines(els, state, ctx, actions, units, mvUnit, pv, phase, H) {
    if (!_losAnglesOn || state.aiTurn) return;
    if (phase !== 'Movement' && phase !== 'Command') return;
    var R = WH.rules || {};
    if (typeof R.previewUnitSightlines11e !== 'function') return;

    var dragU = null, provModels = null, dragInvalid = false;
    if (pv && pv.mode === 'move' && Array.isArray(pv.ids) && pv.ids.length) {
      dragU = findUnitOf(pv.ids[0], units, actions);
      if (dragU && dragU.status === 'placed') {
        var dx = pv.x1 - pv.x0, dy = pv.y1 - pv.y0;
        var moveSet = new Set(pv.ids);
        provModels = (dragU.models || []).map(function (m) {
          return moveSet.has(m.id) ? Object.assign({}, m, { x: m.x + dx, y: m.y + dy }) : m;
        });
        var why = typeof actions.moveCheck === 'function'
          ? actions.moveCheck(pv.ids, dx, dy)
          : (R.moveCheck ? R.moveCheck(pv.ids, dx, dy, dragU, ctx) : '');
        dragInvalid = !!why;
      }
    }

    var subjectU = dragU || (mvUnit && mvUnit.status === 'placed' ? mvUnit : null);
    var ap = ctx.ap != null ? ctx.ap : state.ap;
    if (!subjectU || (ap != null && subjectU.p !== ap)) return;

    var lines = R.previewUnitSightlines11e(subjectU, provModels, ctx);
    var blockedShown = 0;
    lines.forEach(function (ln) {
      if (ln.state === 'blocked' || ln.state === 'hidden15') {
        if (blockedShown >= 2) return;
        blockedShown++;
      }
      var col = '#94a3b8', dash = '.45 .3', sw = 0.16, tag = '';
      var dTxt = ln.dist.toFixed(1) + '"';
      var cntTxt = ln.totalModels > 1 ? (' ' + ln.firingCount + '/' + ln.totalModels) : '';
      if (ln.state === 'clear') {
        col = '#2ecc71'; dash = undefined; sw = 0.2;
        tag = '\u2714 ' + dTxt + cntTxt;
      } else if (ln.state === 'cover') {
        col = '#f2c94c'; dash = '.5 .25'; sw = 0.19;
        tag = '\u25d0 ' + dTxt + ' Cov' + cntTxt;
      } else if (ln.state === 'indirect') {
        col = '#a78bfa'; dash = '.3 .3'; sw = 0.17;
        tag = '\u2312 ' + dTxt + ' Ind';
      } else if (ln.state === 'los_blocked_rule') {
        col = '#60a5fa'; dash = '.35 .3'; sw = 0.15;
        var reason = ln.noShootWhy ? 'No Shoot' : (ln.loneOp && ln.dist > ln.loneOp ? ('>' + ln.loneOp + '" LoneOp') : ('>' + ln.maxWpnR + '" Rng'));
        tag = 'LoS ' + dTxt + ' (' + reason + ')';
      } else if (ln.state === 'hidden15') {
        col = '#f28c18'; dash = '.25 .25'; sw = 0.13;
        tag = '\u2715 ' + dTxt + ' (>15" Hid)';
      } else {
        col = 'var(--bad)'; dash = '.22 .28'; sw = 0.12;
        tag = '\u2715 No LoS (' + dTxt + ')';
      }

      var mx = (ln.from.x + ln.to.x) / 2;
      var my = H - (ln.from.y + ln.to.y) / 2;
      var op = dragInvalid ? 0.45 : (ln.state === 'blocked' ? 0.55 : 0.88);
      var pillW = Math.max(3.6, tag.length * 0.46 + 0.7);

      els.push(html`<g key=${'los_pv_' + ln.tid} opacity=${op} pointerEvents="none">
        <line x1=${ln.from.x} y1=${H - ln.from.y} x2=${ln.to.x} y2=${H - ln.to.y}
          stroke=${col} strokeWidth=${sw} strokeDasharray=${dash}/>
        <circle cx=${ln.to.x} cy=${H - ln.to.y} r="0.32" fill=${col}/>
        <rect x=${mx - pillW / 2} y=${my - 0.82} width=${pillW} height="1.28" rx="0.26"
          fill="var(--panel)" fillOpacity="0.88" stroke=${col} strokeWidth="0.1"/>
        <text x=${mx} y=${my + 0.12} fontSize="0.78" fontWeight="700" textAnchor="middle" fill=${col}>${tag}</text>
      </g>`);
    });
  }

  /* ---- Battle Tactical Overlays ---- */

  function overlay(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    if (state.step !== 'battle') return null;

    var G = WH.geometry || {}, R = WH.rules || {};
    var board = normBoard(ctx, state), terrain = normTerrain(ctx), H = board.H;
    var units = ctx.units || state.units || [];
    var all = getAllModels(ctx, units);
    var phase = ctx.phase || state.phase || '';
    var mvUnit = units.find(function (x) { return x.id === state.mu; }) || null;
    var ms = Array.isArray(state.ms) ? state.ms : [];
    var pv = state.pv || null, pin = state.pin || null, dis = state.dis || null, hov = state.hov || null;
    var aiTrails = Array.isArray(state.aiTrails) ? state.aiTrails : [];
    var rsU = units.find(function (x) { return x.id === state.rs && (x.status === 'reserves' || x.js); }) || null;

    var isRect = G.isR || function () { return false; };
    var rOfFn = G.rOf || function (o) { return (o && o.r) || 0.7; };
    var armedFn = R.armed || function () { return true; };
    var eligMFn = G.eligM || function () { return false; };
    var maxMvFn = R.maxMv || function () { return 0; };

    var els = [];

    // Solid walls are rendered at full beveled detail inside StaticBoardLayer

    // Subterranean Assault 40mm Tunnel Markers & 9" Emergence Rings
    (terrain.tunnel || []).forEach(function (tm, i) {
      var tmR = tm.r || 0.7874, tCol = tm.p ? 'var(--p1)' : 'var(--p0)';
      if (rsU && rsU.p === tm.p && !rsU.js) {
        els.push(html`<circle key=${'tun9_' + i} cx=${tm.x} cy=${H - tm.y} r=${9 + tmR}
          fill="var(--ok)" opacity=".06" stroke="var(--ok)" strokeOpacity=".45"
          strokeWidth=".14" strokeDasharray=".55 .35" pointerEvents="none"/>`);
      }
      els.push(html`<g key=${'tun_' + (tm.id || i)} pointerEvents="none">
        <circle cx=${tm.x} cy=${H - tm.y} r=${tmR} fill=${tCol} opacity=".82" stroke="#fff" strokeWidth=".14"/>
        <circle cx=${tm.x} cy=${H - tm.y} r=${tmR * 0.48} fill="#1b1418" opacity=".88"/>
        <text x=${tm.x} y=${H - tm.y + 0.28} fontSize="0.58" fontWeight="700" textAnchor="middle" fill="#fff">TUN</text>
      </g>`);
    });

    // Spore Mines / Mucolid Spores: 6" Bio-minefield & 3" Floating Death rings during enemy Movement
    if (phase === 'Movement' && mvUnit && mvUnit.status === 'placed' && !/Aircraft/i.test(mvUnit.kw || '') && !state.aiTurn) {
      units.forEach(function (su) {
        if (su.p === mvUnit.p || su.status !== 'placed' || !/^(Spore Mines|Mucolid Spores)$/.test(su.name || '')) return;
        (su.models || []).forEach(function (sm) {
          if (sm.placed === false) return;
          var sr0 = rOfFn(sm);
          els.push(html`<circle key=${'sm6_' + sm.id} cx=${sm.x} cy=${H - sm.y} r=${sr0 + 6}
            fill="none" stroke="#f2c94c" strokeOpacity=".26" strokeWidth=".1" strokeDasharray=".4 .35" pointerEvents="none"/>`);
          els.push(html`<circle key=${'sm3_' + sm.id} cx=${sm.x} cy=${H - sm.y} r=${sr0 + 3}
            fill="var(--bad)" opacity=".05" stroke="var(--bad)" strokeOpacity=".35" strokeWidth=".12" strokeDasharray=".3 .25" pointerEvents="none"/>`);
        });
      });
    }

    // AI movement trails
    aiTrails.forEach(function (t, i) {
      (t.oldModels || []).forEach(function (m, j) {
        els.push(html`<circle key=${'tg' + i + '_' + j} cx=${m.x} cy=${H - m.y} r=${m.r}
          fill="var(--p1)" opacity="0.35" pointerEvents="none"/>`);
      });
      if (t.fromCen && t.toCen) {
        els.push(html`<line key=${'tl' + i} x1=${t.fromCen.x} y1=${H - t.fromCen.y} x2=${t.toCen.x} y2=${H - t.toCen.y}
          stroke="var(--p1)" strokeWidth=".2" strokeDasharray=".3 .5" pointerEvents="none"/>`);
      }
    });

    // Shooting Phase: valid target rings & declared weapon aim lines
    if (phase === 'Shooting' && mvUnit && mvUnit.status === 'placed' && !mvUnit.selectedToShoot && !state.aiTurn) {
      var tNoOv = R.tNo ? R.tNo(ctx) : (ctx.tNo != null ? ctx.tNo : 0);
      var shootPlan = state.shootPlan || {};
      var validShootTids = getCachedShootTargetSet(mvUnit, tNoOv, ctx);
      var plannedCounts = {};
      Object.keys(shootPlan).forEach(function (wn) {
        var tid = shootPlan[wn];
        if (tid) plannedCounts[tid] = (plannedCounts[tid] || 0) + 1;
      });
      var shooterCen = G.cen ? G.cen(mvUnit) : null;

      units.forEach(function (tu) {
        if (tu.p === mvUnit.p || tu.status !== 'placed' || !(tu.models && tu.models.length)) return;
        var pCnt = plannedCounts[tu.id] || 0;
        if (!pCnt && !validShootTids.has(tu.id)) return;
        tu.models.forEach(function (tm) {
          if (tm.placed === false) return;
          els.push(html`<circle key=${'sht_' + tm.id} cx=${tm.x} cy=${H - tm.y} r=${rOfFn(tm) + 0.32}
            fill="none" stroke=${pCnt ? 'var(--bad)' : '#f2c94c'} strokeWidth=${pCnt ? 0.22 : 0.14}
            strokeDasharray=${pCnt ? undefined : '.35 .25'} pointerEvents="none"/>`);
        });
        if (pCnt && shooterCen && G.cen) {
          var tCen = G.cen(tu);
          els.push(html`<line key=${'shl_' + tu.id} x1=${shooterCen.x} y1=${H - shooterCen.y} x2=${tCen.x} y2=${H - tCen.y}
            stroke="var(--bad)" strokeWidth=".18" strokeDasharray=".5 .3" pointerEvents="none"/>`);
          els.push(html`<text key=${'shtx_' + tu.id} x=${(shooterCen.x + tCen.x) / 2} y=${H - (shooterCen.y + tCen.y) / 2 - 0.35}
            fontSize="1.0" fontWeight="700" textAnchor="middle" fill="var(--bad)" pointerEvents="none">${pCnt} wpn${pCnt > 1 ? 's' : ''}</text>`);
        }
      });
    }

    // 11e Charge Phase & Heroic Intervention Overlays
    var cgFlow = state.cgFlow || null;
    if ((phase === 'Charge' || (cgFlow && cgFlow.heroicMode)) && !state.aiTurn) {
      if (cgFlow && cgFlow.stage === 'targets') {
        var chgU = units.find(function (x) { return x.id === cgFlow.uid; });
        var chgCen = chgU && G.cen ? G.cen(chgU) : null;
        var eligSet = new Set(cgFlow.eligibleTids || []);
        var selSet = new Set(cgFlow.tids || []);
        var nearSet = new Set(cgFlow.enemyIds12 || []);

        units.forEach(function (tu) {
          if (!nearSet.has(tu.id) || tu.status !== 'placed' || !(tu.models && tu.models.length)) return;
          var isElig = eligSet.has(tu.id), isPicked = selSet.has(tu.id);
          var strokeC = isPicked ? '#f28c18' : (isElig ? 'var(--ok)' : 'var(--mute)');
          var strokeW = isPicked ? 0.24 : (isElig ? 0.18 : 0.11);
          tu.models.forEach(function (tm) {
            if (tm.placed === false) return;
            els.push(html`<circle key=${'cht_' + tm.id} cx=${tm.x} cy=${H - tm.y} r=${rOfFn(tm) + 0.32}
              fill="none" stroke=${strokeC} strokeWidth=${strokeW} opacity=${isElig ? 1 : 0.45}
              strokeDasharray=${isPicked ? undefined : '.35 .25'} pointerEvents="none"/>`);
          });
          if (isElig && chgCen && G.cen && chgU) {
            var tCenT = G.cen(tu), dT = R.edU ? R.edU(chgU, tu, ctx) : 0;
            if (isPicked) {
              els.push(html`<line key=${'chl_' + tu.id} x1=${chgCen.x} y1=${H - chgCen.y} x2=${tCenT.x} y2=${H - tCenT.y}
                stroke="#f28c18" strokeWidth=".2" strokeDasharray=".5 .3" pointerEvents="none"/>`);
            }
            els.push(html`<text key=${'chtx_' + tu.id} x=${tCenT.x} y=${H - tCenT.y - 1.15}
              fontSize="0.98" fontWeight="700" textAnchor="middle" fill=${isPicked ? '#f28c18' : 'var(--ok)'}
              pointerEvents="none">${isPicked ? '\u2714 Target (' + dT.toFixed(1) + '")' : dT.toFixed(1) + '"'}</text>`);
          }
        });
      } else if (cgFlow && cgFlow.stage === 'move') {
        var mvCharger = units.find(function (x) { return x.id === cgFlow.uid; });
        var selTargetIds = new Set(cgFlow.tids || []);
        var erVal = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;

        if (mvCharger && cgFlow.start) {
          (mvCharger.models || []).forEach(function (cm) {
            var sPt = cgFlow.start[cm.id];
            if (!sPt || Math.hypot(cm.x - sPt.x, cm.y - sPt.y) <= 0.05) return;
            els.push(html`<circle key=${'cgs_' + cm.id} cx=${sPt.x} cy=${H - sPt.y} r=${rOfFn(cm)}
              fill=${mvCharger.p ? 'var(--p1)' : 'var(--p0)'} opacity="0.28" pointerEvents="none"/>`);
            els.push(html`<line key=${'cgsl_' + cm.id} x1=${sPt.x} y1=${H - sPt.y} x2=${cm.x} y2=${H - cm.y}
              stroke="var(--ok)" strokeWidth=".12" strokeDasharray=".3 .3" pointerEvents="none"/>`);
          });
          ms.forEach(function (id) {
            var sAct = cgFlow.start[id];
            if (sAct && cgFlow.maxDist > 0) {
              els.push(html`<circle key=${'cgr_' + id} cx=${sAct.x} cy=${H - sAct.y} r=${cgFlow.maxDist}
                fill="none" stroke="var(--ok)" strokeWidth=".14" strokeDasharray=".6 .4" pointerEvents="none"/>`);
            }
          });

          var chgCenM = G.cen ? G.cen(mvCharger) : null;
          units.forEach(function (eu) {
            if (eu.p === mvCharger.p || eu.status !== 'placed' || !(eu.models && eu.models.length)) return;
            if (selTargetIds.has(eu.id)) {
              eu.models.forEach(function (tm) {
                if (tm.placed === false) return;
                drawModelRing(els, 'cg1_' + tm.id, tm, 1, H, isRect, rOfFn, { stroke: 'var(--ok)', strokeOpacity: '.55', strokeWidth: '.12', dash: '.3 .25' });
                drawModelRing(els, 'cg2_' + tm.id, tm, erVal, H, isRect, rOfFn, { stroke: '#f28c18', strokeOpacity: '.65', strokeWidth: '.14', dash: '.5 .35' });
              });
            } else if (chgCenM && G.cen && G.dist(chgCenM, G.cen(eu)) <= (cgFlow.maxDist || 12) + 8) {
              eu.models.forEach(function (tm) {
                if (tm.placed === false) return;
                drawModelRing(els, 'cgk_' + tm.id, tm, erVal, H, isRect, rOfFn, { stroke: 'var(--bad)', strokeOpacity: '.28', strokeWidth: '.11', dash: '.35 .3' });
              });
            }
          });
        }
      } else if (mvUnit && mvUnit.status === 'placed' && !mvUnit.chg && !mvUnit.cd) {
        if (typeof R.canDeclareCharge11e === 'function') {
          var declChk = R.canDeclareCharge11e(mvUnit, ctx);
          if (declChk.ok && Array.isArray(declChk.enemyIds)) {
            declChk.enemyIds.forEach(function (eid) {
              var tu = units.find(function (z) { return z.id === eid && z.status === 'placed'; });
              if (!tu || !(tu.models && tu.models.length)) return;
              tu.models.forEach(function (tm) {
                if (tm.placed === false) return;
                els.push(html`<circle key=${'cht_' + tm.id} cx=${tm.x} cy=${H - tm.y} r=${rOfFn(tm) + 0.32}
                  fill="none" stroke="#f2c94c" strokeWidth="0.15" strokeDasharray=".35 .25" pointerEvents="none"/>`);
              });
              if (G.cen && R.edU) {
                var tc0 = G.cen(tu), d0 = R.edU(mvUnit, tu, ctx);
                els.push(html`<text key=${'chtx_' + tu.id} x=${tc0.x} y=${H - tc0.y - 1.1}
                  fontSize="0.95" fontWeight="700" textAnchor="middle" fill="#f2c94c" pointerEvents="none">${d0.toFixed(1)}"</text>`);
              }
            });
          }
        } else if (!(R.cantCh && R.cantCh(mvUnit, ctx))) {
          var tNoCh = R.tNo ? R.tNo(ctx) : (ctx.tNo != null ? ctx.tNo : 0);
          var chMap = getCachedChargeTargetMap(mvUnit, tNoCh, ctx);
          units.forEach(function (tu) {
            if (!chMap[tu.id] || !(tu.models && tu.models.length)) return;
            tu.models.forEach(function (tm) {
              if (tm.placed === false) return;
              els.push(html`<circle key=${'cht_' + tm.id} cx=${tm.x} cy=${H - tm.y} r=${rOfFn(tm) + 0.32}
                fill="none" stroke="#f2c94c" strokeWidth="0.14" strokeDasharray=".35 .25" pointerEvents="none"/>`);
            });
          });
        }
      }
    }

    // Fight eligibility rings & Pile In / Consolidate limit rings (delegates distance to WH.ui.shared.conLimitOf)
    if (phase === 'Fight' && mvUnit && mvUnit.status === 'placed') {
      var ens = all.filter(function (o) { return o.placed !== false && o.p !== mvUnit.p; });
      var conStepR = (pin && pin.con && S().conLimitOf) ? S().conLimitOf(mvUnit, ctx) : 3;
      (mvUnit.models || []).forEach(function (m) {
        var ok = armedFn(mvUnit, m) && eligMFn(mvUnit, m, ens);
        els.push(html`<circle key=${'e' + m.id} cx=${m.x} cy=${H - m.y} r=${rOfFn(m) + 0.3}
          fill="none" stroke=${ok ? 'var(--ok)' : 'var(--mute)'} strokeWidth=".15"
          strokeDasharray=${ok ? undefined : '.3 .2'} pointerEvents="none"/>`);
        if (pin && pin.uid === mvUnit.id && pin.start && pin.start[m.id]) {
          els.push(html`<circle key=${'p' + m.id} cx=${pin.start[m.id].x} cy=${H - pin.start[m.id].y} r=${conStepR}
            fill="none" stroke="var(--ok)" strokeWidth=".1" strokeDasharray=".6 .4" pointerEvents="none"/>`);
        }
      });
      if (mvUnit.pi && !mvUnit.fought && !state.aiTurn && R.engU) {
        R.engU(mvUnit, ctx).forEach(function (eu) {
          (eu.models || []).forEach(function (em) {
            if (em.placed === false) return;
            els.push(html`<circle key=${'fgt_' + em.id} cx=${em.x} cy=${H - em.y} r=${rOfFn(em) + 0.32}
              fill="none" stroke="var(--bad)" strokeWidth=".18" strokeDasharray=".35 .25" pointerEvents="none"/>`);
          });
        });
      }
    }

    // Movement range circles for selected unit
    if (mvUnit && mvUnit.mv && !mvUnit.mv.locked && mvUnit.mv.start) {
      var moveLimit = maxMvFn(mvUnit, ctx);
      ms.forEach(function (id) {
        var s = mvUnit.mv.start[id];
        if (s) {
          els.push(html`<circle key=${'r' + id} cx=${s.x} cy=${H - s.y} r=${moveLimit}
            fill="none" stroke="var(--ok)" strokeWidth=".12" strokeDasharray=".6 .4" pointerEvents="none"/>`);
        }
      });
    }

    renderLiveSightlines(els, state, ctx, actions, units, mvUnit, pv, phase, H);

    // Drag-move & wall-climb path preview
    if (pv && pv.mode === 'move' && Array.isArray(pv.ids) && pv.ids.length) {
      var dx = pv.x1 - pv.x0, dy = pv.y1 - pv.y0;
      var us = findUnitOf(pv.ids[0], units, actions);
      var why = phase === 'Fight'
        ? (typeof actions.pileCheck === 'function' ? actions.pileCheck(pv.ids, dx, dy) : pileCheckFallback(pv.ids, dx, dy, state, ctx, units, all))
        : (typeof actions.moveCheck === 'function' ? actions.moveCheck(pv.ids, dx, dy) : (R.moveCheck ? R.moveCheck(pv.ids, dx, dy, us, ctx) : ''));

      if (us) {
        var isCgDrag = !!(cgFlow && cgFlow.stage === 'move' && cgFlow.uid === us.id);
        var bl = isCgDrag
          ? (R.chargeBlockers11e ? R.chargeBlockers11e(us, !!cgFlow.sky, ctx) : (R.blockers ? R.blockers(us, ctx) : []))
          : (R.blockers ? R.blockers(us, ctx) : []);
        var dragKw = isCgDrag ? (cgFlow.sky ? ((us.kw || '') + ' Fly') : (us.kw || '').replace(/\bFly\b/gi, '')) : us.kw;
        pv.ids.forEach(function (id) {
          var m = (us.models || []).find(function (q) { return q.id === id; });
          if (!m) return;
          var s0 = isCgDrag ? (cgFlow.start && cgFlow.start[id]) : (phase === 'Movement' && us.mv && us.mv.start && us.mv.start[id]);
          var destPt = { x: m.x + dx, y: m.y + dy };
          var needsWallPath = !!(s0 && G.findPath && terrain.wall.length && (!G.hitW || G.hitW(s0, destPt, rOfFn(m), terrain)));
          var f0 = needsWallPath ? G.findPath(s0, destPt, 1e9, m, bl, dragKw, board, terrain) : null;
          if (f0 && f0.climbed) {
            els.push(html`<line key=${'wc' + id} x1=${s0.x} y1=${H - s0.y} x2=${m.x + dx} y2=${H - m.y - dy}
              stroke="#f28c18" strokeWidth=".28" strokeDasharray=".5 .3" pointerEvents="none"/>`);
          }
          if (f0 && f0.pts && f0.pts.length > 1 && !f0.climbed) {
            var polyPts = [s0].concat(f0.pts).map(function (q) { return q.x + ',' + (H - q.y); }).join(' ');
            els.push(html`<polyline key=${'pp' + id} points=${polyPts}
              fill="none" stroke=${why ? 'var(--bad)' : 'var(--ok)'} strokeWidth=".2" strokeDasharray=".4 .3" pointerEvents="none"/>`);
          }
          var gx = m.x + dx, gy = m.y + dy;
          if (isRect(m)) {
            els.push(html`<rect key=${'g' + id} x=${gx - m.bw / 2} y=${H - gy - m.l / 2} width=${m.bw} height=${m.l}
              transform=${'rotate(' + (m.a || 0) + ' ' + gx + ' ' + (H - gy) + ')'}
              fill=${why ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`);
          } else {
            els.push(html`<circle key=${'g' + id} cx=${gx} cy=${H - gy} r=${rOfFn(m)}
              fill=${why ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`);
          }
        });
      }
    }

    // Box-select rectangle
    if (pv && pv.mode === 'box') {
      els.push(html`<rect key="bx"
        x=${Math.min(pv.x0, pv.x1)} y=${H - Math.max(pv.y0, pv.y1)}
        width=${Math.abs(pv.x1 - pv.x0)} height=${Math.abs(pv.y1 - pv.y0)}
        fill="var(--p0)" opacity=".15" stroke="var(--p0)" strokeWidth=".1" pointerEvents="none"/>`);
    }

    // >8" Reserves / Deep Strike / Da Jump exclusion zones (& >6" Tunnel inner ring)
    if (rsU && rsU.models && rsU.models.length) {
      var hasMyTunnel = !rsU.js && (terrain.tunnel || []).some(function (tm) { return tm && tm.p === rsU.p; });
      all
        .filter(function (o) { return o.placed !== false && o.p !== rsU.p; })
        .forEach(function (o) {
          drawModelRing(els, 'z' + o.id, o, 8, H, isRect, rOfFn, { fill: 'var(--bad)', opacity: '.06', stroke: 'var(--bad)', strokeOpacity: '.25', strokeWidth: '.1', dash: '.5 .3' });
          if (hasMyTunnel) {
            drawModelRing(els, 'z6_' + o.id, o, 6, H, isRect, rOfFn, { stroke: '#f28c18', strokeOpacity: '.45', strokeWidth: '.11', dash: '.35 .25' });
          }
        });

      if (hov) {
        var m0 = rsU.models[0];
        var resErr = typeof actions.resOk === 'function' ? actions.resOk(hov.x, hov.y, rsU) : (R.resOk ? R.resOk(hov.x, hov.y, rsU, ctx) : '');
        if (isRect(m0)) {
          els.push(html`<rect key="rg" x=${hov.x - m0.bw / 2} y=${H - hov.y - m0.l / 2} width=${m0.bw} height=${m0.l}
            transform=${'rotate(' + (m0.a || 0) + ' ' + hov.x + ' ' + (H - hov.y) + ')'}
            fill=${resErr ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`);
        } else {
          els.push(html`<circle key="rg" cx=${hov.x} cy=${H - hov.y} r=${rOfFn(m0)}
            fill=${resErr ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`);
        }
      }
    }

    // 3" / 6" Disembark rings & placement ghost
    if (dis) {
      var dc = units.find(function (x) { return x.id === dis.cid; });
      var dt = units.find(function (x) { return x.id === dis.tid; });
      if (dc && dt && dc.models && dc.models.length && dt.models && dt.models.length) {
        var tm = dt.models[0], r = rOfFn(dc.models[0]), dr = dis.mode === 'Combat Disembark' ? 6 : 3;
        drawModelRing(els, 'dsr', tm, dr, H, isRect, rOfFn, { stroke: 'var(--ok)', strokeWidth: '.15', dash: '.6 .4' });
        if (hov) {
          var disOk = typeof actions.disembarkOk === 'function'
            ? actions.disembarkOk(hov.x, hov.y, dc, dt, all, dis.mode)
            : (R.disembarkWhy ? !R.disembarkWhy(hov.x, hov.y, dc, dt, ctx, dis.mode) : true);
          els.push(html`<circle key="dsg" cx=${hov.x} cy=${H - hov.y} r=${r}
            fill=${disOk ? 'var(--ok)' : 'var(--bad)'} opacity=".5" pointerEvents="none"/>`);
        }
      }
    }

    // Seed Spore Mines (48" range, >8" from enemies) placement overlay
    var sporeSeed = state.sporeSeed || null;
    if (sporeSeed) {
      var spawnerU = units.find(function (z) { return z.id === sporeSeed.spawnerId; });
      if (spawnerU) {
        all
          .filter(function (o) { return o.placed !== false && o.p !== spawnerU.p; })
          .forEach(function (o) {
            drawModelRing(els, 'spz_' + o.id, o, 8, H, isRect, rOfFn, { fill: 'var(--bad)', opacity: '.06', stroke: 'var(--bad)', strokeOpacity: '.25', strokeWidth: '.1', dash: '.5 .3' });
          });

        (sporeSeed.pts || []).forEach(function (pt, idx) {
          els.push(html`<circle key=${'spp_' + idx} cx=${pt.x} cy=${H - pt.y} r="0.55"
            fill=${spawnerU.p ? 'var(--p1)' : 'var(--p0)'} stroke="#fff" strokeWidth=".14" pointerEvents="none"/>`);
        });

        if (hov) {
          var tempAllSp = all.concat((sporeSeed.pts || []).map(function (q, idx) {
            return { id: 'tmp_sm_' + idx, placed: true, p: spawnerU.p, x: q.x, y: q.y, r: 0.55 };
          }));
          var spBad = R.sporeSeedWhy11e ? R.sporeSeedWhy11e(hov.x, hov.y, spawnerU, Object.assign({}, ctx, { all: tempAllSp })) : '';
          els.push(html`<circle key="spg" cx=${hov.x} cy=${H - hov.y} r="0.55"
            fill=${spBad ? 'var(--bad)' : 'var(--ok)'} opacity=".55" pointerEvents="none"/>`);
        }
      }
    }

    // Active Secondary Mission Board Indicators (Tempting Target, Burden of Trust, Beacon, Cleanse & Plunder)
    var dkOv = state.dk || (ctx && ctx.dk) || [];
    var markerROv = G.OBJ_MARKER_RADIUS != null ? G.OBJ_MARKER_RADIUS : 0.7874;
    [0, 1].forEach(function (pIdx) {
      var pd = dkOv[pIdx] || {};
      var pHand = pd.hand || [];
      var pTag = pIdx ? 'PB' : 'PA';
      var pCol = pIdx ? 'var(--p1)' : 'var(--p0)';

      if (pHand.indexOf('tempting_target') >= 0 && pd.temptingObj != null && terrain.obj[pd.temptingObj]) {
        var to = terrain.obj[pd.temptingObj];
        var yOffTt = pIdx ? -4.85 : -4.1;
        els.push(html`<g key=${'sec_tt_' + pIdx} pointerEvents="none">
          <circle cx=${to.x} cy=${H - to.y} r=${3 + markerROv + 0.55}
            fill="none" stroke="#f2c94c" strokeWidth=".19" strokeDasharray=".5 .3"/>
          <text x=${to.x} y=${H - to.y + yOffTt} fontSize=".82" fontWeight="700" textAnchor="middle" fill="#f2c94c">
            \u2605 TEMPTING (${pTag})
          </text>
        </g>`);
      }

      if (pHand.indexOf('burden_of_trust') >= 0 && pd.burdenGuards) {
        Object.keys(pd.burdenGuards).forEach(function (gk) {
          var uidG = pd.burdenGuards[gk];
          var oG = terrain.obj[+gk];
          if (!uidG || !oG) return;
          var gu = units.find(function (z) { return z.id === uidG && z.status === 'placed' && (z.models || []).length; });
          if (gu && G.cen) {
            var gc = G.cen(gu);
            els.push(html`<line key=${'sec_bgl_' + pIdx + '_' + gk}
              x1=${oG.x} y1=${H - oG.y} x2=${gc.x} y2=${H - gc.y}
              stroke=${pCol} strokeOpacity=".55" strokeWidth=".13" strokeDasharray=".3 .25" pointerEvents="none"/>`);
          }
          els.push(html`<text key=${'sec_bg_' + pIdx + '_' + gk}
            x=${oG.x} y=${H - oG.y - 3.25}
            fontSize=".78" fontWeight="700" textAnchor="middle" fill=${pCol} pointerEvents="none">
            \u26e8 GUARD (${pTag})
          </text>`);
        });
      }

      if (pHand.indexOf('beacon') >= 0 && pd.beaconUid) {
        var bu = units.find(function (z) { return z.id === pd.beaconUid && z.status === 'placed' && (z.models || []).length; });
        if (bu) {
          (bu.models || []).forEach(function (bm) {
            if (bm.placed === false) return;
            drawModelRing(els, 'sec_bcm_' + pIdx + '_' + bm.id, bm, 0.36, H, isRect, rOfFn, {
              stroke: '#f2c94c', strokeOpacity: '.85', strokeWidth: '.16', dash: '.35 .22'
            });
          });
          if (G.cen) {
            var bc = G.cen(bu);
            var bSt = R.beaconUnitStatus11e ? R.beaconUnitStatus11e(bu, pIdx, ctx) : null;
            var vpSuffix = bSt ? (' \u00b7 ' + bSt.vp + 'VP') : '';
            els.push(html`<text key=${'sec_bc_' + pIdx}
              x=${bc.x} y=${H - bc.y - 1.35}
              fontSize=".82" fontWeight="700" textAnchor="middle" fill="#f2c94c" pointerEvents="none">
              \u2605 BEACON (${pTag}${vpSuffix})
            </text>`);
          }
        }
      }
    });

    // Cleanse & Plunder Turn Markers
    terrain.obj.forEach(function (o, idx) {
      var clUnit = units.find(function (z) { return z.status === 'placed' && z.cl && z.clObj === idx; });
      if (clUnit) {
        var clCol = clUnit.p ? 'var(--p1)' : 'var(--p0)';
        els.push(html`<text key=${'sec_cl_' + idx} x=${o.x} y=${H - o.y + 3.15}
          fontSize=".78" fontWeight="700" textAnchor="middle" fill=${clCol} pointerEvents="none">
          \u2714 CLEANSED
        </text>`);
      }
    });
    units.forEach(function (pu) {
      if (pu.status === 'placed' && pu.plundered && (pu.models || []).length && G.cen) {
        var pc = G.cen(pu);
        var plCol = pu.p ? 'var(--p1)' : 'var(--p0)';
        els.push(html`<text key=${'sec_pl_' + pu.id} x=${pc.x} y=${H - pc.y + 1.65}
          fontSize=".78" fontWeight="700" textAnchor="middle" fill=${plCol} pointerEvents="none">
          \u2714 PLUNDERED
        </text>`);
      }
    });

    return els;
  }

  /* ---- Memoized Static Grid/Terrain, Objectives & Models Layers ---- */

  var StaticBoardLayer = React && React.memo ? React.memo(function StaticBoardLayerImpl(props) {
    var W = props.W, H = props.H, mapId = props.mapId, terrain = props.terrain;
    var SP = WH.sprites || null;
    var board = { W: W, H: H }, xTicks = [], yTicks = [];
    for (var xi = 10; xi < W; xi += 10) xTicks.push(xi);
    for (var yi = 10; yi < H; yi += 10) yTicks.push(yi);

    var zr = function (p) {
      var col = p ? '#c8432b' : '#2b62c9';
      var dPath = WH.mapsAPI && typeof WH.mapsAPI.zoneSvgPath === 'function'
        ? WH.mapsAPI.zoneSvgPath(mapId, p, board)
        : null;
      if (dPath) {
        return html`<g key=${'z' + p}>
          <path d=${dPath} fill=${col} opacity=".11" pointerEvents="none"/>
          <path d=${dPath} fill="none" stroke=${col} strokeOpacity=".35" strokeWidth=".16" strokeDasharray=".7 .4" pointerEvents="none"/>
        </g>`;
      }
      var r = resolveZoneRect(mapId, p, board);
      return html`<g key=${'z' + p}>
        <rect x=${r[0]} y=${H - r[3]} width=${r[2] - r[0]} height=${r[3] - r[1]}
          fill=${col} opacity=".11" pointerEvents="none"/>
        <rect x=${r[0]} y=${H - r[3]} width=${r[2] - r[0]} height=${r[3] - r[1]}
          fill="none" stroke=${col} strokeOpacity=".3" strokeWidth=".14" strokeDasharray=".7 .4" pointerEvents="none"/>
      </g>`;
    };

    return html`<g pointerEvents="none">
      ${SP && SP.renderBoardDefs ? SP.renderBoardDefs() : null}
      <rect x="0" y="0" width=${W} height=${H} fill=${SP ? 'url(#wh-mat-grain)' : 'var(--board)'}/>
      ${zr(0)}
      ${zr(1)}
      ${Array.from({ length: W + 1 }, function (_, i) {
        return html`<line key=${'v' + i} x1=${i} y1="0" x2=${i} y2=${H} stroke="var(--grid)" strokeOpacity=${i % 10 ? 0.5 : 0.72} strokeWidth=${i % 10 ? 0.035 : 0.1}/>`;
      })}
      ${Array.from({ length: H + 1 }, function (_, i) {
        return html`<line key=${'h' + i} x1="0" y1=${H - i} x2=${W} y2=${H - i} stroke="var(--grid)" strokeOpacity=${i % 10 ? 0.5 : 0.72} strokeWidth=${i % 10 ? 0.035 : 0.1}/>`;
      })}
      ${xTicks.map(function (i) { return html`<text key=${'x' + i} x=${i + 0.25} y=${H - 0.35} fontSize="1.05" fill="var(--mute)" opacity=".8">${i}</text>`; })}
      ${yTicks.map(function (i) { return html`<text key=${'y' + i} x=".3" y=${H - i - 0.25} fontSize="1.05" fill="var(--mute)" opacity=".8">${i}</text>`; })}

      ${terrain.ruin.map(function (r, i) {
        if (SP && SP.renderRuinPiece) return SP.renderRuinPiece(r, i, H);
        return html`<rect key=${'ru' + i} x=${r.x0} y=${H - r.y1} width=${r.x1 - r.x0} height=${r.y1 - r.y0}
          transform=${rectRotTf(r, H)}
          fill="var(--mute)" opacity=".35" stroke="var(--ink)" strokeWidth=".15"/>`;
      })}

      ${terrain.crater.map(function (r, i) {
        if (SP && SP.renderCraterPiece) return SP.renderCraterPiece(r, i, H);
        return html`<rect key=${'cr' + i} x=${r.x0} y=${H - r.y1} width=${r.x1 - r.x0} height=${r.y1 - r.y0}
          transform=${rectRotTf(r, H)}
          fill="var(--p1)" opacity=".22" stroke="var(--ink)" strokeWidth=".15" strokeDasharray=".4 .3"/>`;
      })}

      ${terrain.wall.map(function (w, i) {
        if (SP && SP.renderSolidWallPiece) return SP.renderSolidWallPiece(w, i, H);
        return html`<rect key=${'wl' + i} x=${w.x0} y=${H - w.y1} width=${w.x1 - w.x0} height=${w.y1 - w.y0}
          transform=${rectRotTf(w, H)} fill="var(--ink)" opacity=".85"/>`;
      })}
    </g>`;
  }, function (a, b) {
    return a.W === b.W && a.H === b.H && a.mapId === b.mapId && a.step === b.step && a.rawTerrain === b.rawTerrain;
  }) : null;

  var ObjectivesLayer = React && React.memo ? React.memo(function ObjectivesLayerImpl(props) {
    var H = props.H, terrain = props.terrain, ob = props.ob, stk = props.stk, markerR = props.markerR;
    return html`<g pointerEvents="none">
      ${terrain.obj.map(function (o, i) {
        var h = ob && ob[i] ? ob[i].h : null;
        var isTO = isTerrainObj(o, terrain);
        var toGroup = isTO && WH.mapsAPI && typeof WH.mapsAPI.terrainGroupAt === 'function'
          ? (WH.mapsAPI.terrainGroupAt(o, terrain.ruin) || WH.mapsAPI.terrainGroupAt(o, terrain.crater))
          : null;
        var fillCol = h === 0 ? 'var(--p0)' : h === 1 ? 'var(--p1)' : 'var(--mute)';
        var toBorderCol = h === 0 ? 'var(--p0)' : h === 1 ? 'var(--p1)' : '#f2c94c';
        var markerFill = h === 0 ? 'var(--p0)' : h === 1 ? 'var(--p1)' : 'var(--panel)';
        var secColor = stk[i] === 0 ? 'var(--p0)' : 'var(--p1)';
        return html`<g key=${'o' + i}>
          ${!isTO
            ? html`<g>
                <circle cx=${o.x} cy=${H - o.y} r=${3 + markerR} fill=${fillCol}
                  opacity=${h == null ? 0.12 : 0.25} stroke="var(--ink)" strokeWidth=".14" strokeDasharray=".5 .3"/>
                <circle cx=${o.x} cy=${H - o.y} r=${markerR} fill=${markerFill}
                  opacity=".65" stroke="var(--ink)" strokeWidth=".15"/>
              </g>`
            : html`<g>
                ${(toGroup || []).map(function (tr, ti) {
                  return html`<rect key=${'tof_' + i + '_' + ti}
                    x=${tr.x0} y=${H - tr.y1} width=${tr.x1 - tr.x0} height=${tr.y1 - tr.y0}
                    transform=${rectRotTf(tr, H)}
                    fill=${h == null ? '#f2c94c' : fillCol} fillOpacity=${h == null ? 0.08 : 0.18}
                    stroke=${toBorderCol} strokeWidth=".22" strokeDasharray=".55 .3"/>`;
                })}
                <circle cx=${o.x} cy=${H - o.y} r="1.05" fill=${markerFill}
                  opacity=".88" stroke=${toBorderCol} strokeWidth=".22"/>
              </g>`}
          <text x=${o.x} y=${H - o.y + 0.45} fontSize="1.25" fontWeight="700" textAnchor="middle" fill=${h == null ? 'var(--ink)' : '#fff'}>${i + 1}</text>
          ${ob && ob[i] ? html`<text x=${o.x} y=${H - o.y + 1.95} fontSize=".8" fontWeight="700" textAnchor="middle" fill="var(--ink)">
            A ${ob[i].oc[0]} | B ${ob[i].oc[1]}
          </text>` : null}
          ${stk[i] != null ? html`<g>
            ${toGroup
              ? toGroup.map(function (tr, ti) {
                  return html`<rect key=${'tos_' + i + '_' + ti}
                    x=${tr.x0 - 0.25} y=${H - tr.y1 - 0.25} width=${tr.x1 - tr.x0 + 0.5} height=${tr.y1 - tr.y0 + 0.5}
                    transform=${rectRotTf(tr, H)}
                    fill="none" stroke=${secColor} strokeWidth=".24" strokeDasharray=".6 .35"/>`;
                })
              : html`<circle cx=${o.x} cy=${H - o.y} r=${3 + markerR + 0.35}
                  fill="none" stroke=${secColor} strokeWidth=".2" strokeDasharray=".6 .35"/>`}
            <text x=${o.x} y=${H - o.y + (isTO ? 3.1 : 4.6)} fontSize=".85" fontWeight="700" textAnchor="middle" fill=${secColor}>SECURED</text>
          </g>` : null}
        </g>`;
      })}
    </g>`;
  }, function (a, b) {
    return a.H === b.H && a.rawTerrain === b.rawTerrain && a.ob === b.ob && a.stk === b.stk;
  }) : null;

  var _latestActions = {};

  var ModelsLayer = React && React.memo ? React.memo(function ModelsLayerImpl(props) {
    var H = props.H, units = props.units, all = props.all, arm = props.arm, step = props.step, phase = props.phase;
    var mu = props.mu, sel = props.sel, ms = props.ms, alUid = props.alUid;
    var terrain = props.terrain, tNoVal = props.tNoVal, actions = props.actions;

    var G = WH.geometry || {};
    var SP = WH.sprites || null;
    var isRect = G.isR || function () { return false; };
    var rOfFn = G.rOf || function (o) { return (o && o.r) || 0.7; };
    var inRuinFn = G.inRuin || function () { return false; };

    var localUnitMap = new Map();
    for (var ui = 0; ui < units.length; ui++) {
      var u0 = units[ui], ms0 = u0.models || [];
      for (var mi = 0; mi < ms0.length; mi++) localUnitMap.set(ms0[mi].id, u0);
    }
    var fastUnitOf = function (mid) {
      return (actions && typeof actions.unitOf === 'function') ? actions.unitOf(mid) : localUnitMap.get(mid);
    };

    var au = units.find(function (x) { return x.id === props.active; }) || null;
    var badIds = buildBadIdSet({ badIds: props.badIds, badB: props.badB }, au);
    var msSet = new Set(Array.isArray(ms) ? ms : []);
    var badgeMap = SP && SP.computeUnitBadges ? SP.computeUnitBadges(units, arm) : {};
    var cargoMap = {};
    units.forEach(function (cu) {
      if (cu && cu.status === 'embarked' && cu.inT && (cu.models || []).length > 0) {
        cargoMap[cu.inT] = (cargoMap[cu.inT] || 0) + 1;
      }
    });

    return html`<g>
      ${all.filter(function (m) { return m.placed; }).map(function (m) {
        var mu0 = fastUnitOf(m.id);
        var selected = (step === 'battle' && mu && phase !== 'Movement' && !props.cgMove)
          ? !!(mu0 && mu0.id === mu)
          : (sel === m.id || msSet.has(m.id) || !!(alUid && mu0 && mu0.id === alUid));

        var isBad = badIds.has(m.id);
        var strokeCol = isBad ? 'var(--bad)' : selected ? '#fff' : '#000';
        var strokeW = isBad || selected ? 0.28 : 0.1;
        var r = rOfFn(m);
        var fid = (arm && arm[m.p] && arm[m.p].f) || '';
        var badge = mu0 ? (badgeMap[mu0.id] || '') : '';
        var lastShot = mu0 && mu0.lastShotTurn != null ? mu0.lastShotTurn : -99;
        var isHidden15 = step === 'battle' && mu0 &&
          /Infantry|Beast|Swarm/i.test(mu0.kw || '') && inRuinFn(m, terrain) && (tNoVal - lastShot) > 1;
        var hv = mu0 ? hvProps(actions, { t: 'unit', id: mu0.id }, 2) : {};

        return html`<g key=${m.id} data-m=${m.id}
          onClick=${function (e) { if (_latestActions && _latestActions.tok) _latestActions.tok(e, m); }}
          style=${{ cursor: 'pointer' }} ...${hv}>
          <title>${(function () {
            var wInf = SP && SP.resolveModelWounds ? SP.resolveModelWounds(m, mu0) : null;
            var wTxt = wInf && wInf.maxW > 1 ? (' (' + wInf.curW + '/' + wInf.maxW + ' W)') : '';
            var cCnt = mu0 && cargoMap[mu0.id];
            return m.n + (badge ? ' [' + badge + ']' : '') + wTxt + (cCnt ? ' [' + cCnt + ' embarked]' : '');
          })()}</title>
          ${isRect(m)
            ? html`<rect x=${m.x - m.bw / 2 - 0.08} y=${H - m.y - m.l / 2 - 0.08} width=${m.bw + 0.16} height=${m.l + 0.16}
                transform=${'rotate(' + (m.a || 0) + ' ' + m.x + ' ' + (H - m.y) + ')'} fill="transparent"/>`
            : html`<circle cx=${m.x} cy=${H - m.y} r=${r + 0.08} fill="transparent"/>`}
          ${SP && isRect(m) && SP.renderRectToken
            ? SP.renderRectToken({ m: m, u: mu0, fid: fid, H: H, selected: selected, isBad: isBad, badge: badge, cargoCount: mu0 ? (cargoMap[mu0.id] || 0) : 0 })
            : SP && !isRect(m) && SP.renderRoundToken
              ? SP.renderRoundToken({ m: m, u: mu0, fid: fid, H: H, r: r, selected: selected, isBad: isBad, badge: badge, cargoCount: mu0 ? (cargoMap[mu0.id] || 0) : 0 })
              : (isRect(m)
                  ? html`<g>
                      <rect x=${m.x - m.bw / 2} y=${H - m.y - m.l / 2} width=${m.bw} height=${m.l} rx=".35"
                        transform=${'rotate(' + (m.a || 0) + ' ' + m.x + ' ' + (H - m.y) + ')'}
                        fill=${m.p ? 'var(--p1)' : 'var(--p0)'} stroke=${strokeCol} strokeWidth=${strokeW}/>
                      <line x1=${m.x} y1=${H - m.y} x2=${m.x} y2=${H - m.y - m.l / 2}
                        transform=${'rotate(' + (m.a || 0) + ' ' + m.x + ' ' + (H - m.y) + ')'}
                        stroke="#fff" strokeWidth=".3" pointerEvents="none"/>
                      <text x=${m.x} y=${H - m.y + r * 0.4} fontSize=${r * 1.3} textAnchor="middle" fill="#fff" pointerEvents="none">
                        ${(m.n || '').slice(0, 2)}
                      </text>
                    </g>`
                  : html`<g>
                      <circle cx=${m.x} cy=${H - m.y} r=${r}
                        fill=${m.p ? 'var(--p1)' : 'var(--p0)'} stroke=${strokeCol} strokeWidth=${strokeW}/>
                      <text x=${m.x} y=${H - m.y + r * 0.4} fontSize=${r * 1.3} textAnchor="middle" fill="#fff" pointerEvents="none">
                        ${(m.n || '').slice(0, 2)}
                      </text>
                    </g>`)}
          ${isHidden15 ? html`<circle cx=${m.x} cy=${H - m.y} r=${r + 0.25}
            fill="none" stroke="#f2c94c" strokeWidth=".14" strokeDasharray=".25 .2" pointerEvents="none"/>` : null}
        </g>`;
      })}
    </g>`;
  }, function (a, b) {
    return a.H === b.H && a.units === b.units && a.arm === b.arm && a.step === b.step && a.phase === b.phase &&
      a.mu === b.mu && a.sel === b.sel && a.ms === b.ms && a.alUid === b.alUid &&
      a.badB === b.badB && a.badIds === b.badIds && a.active === b.active &&
      a.rawTerrain === b.rawTerrain && a.tNoVal === b.tNoVal &&
      a.hoverOn === b.hoverOn && a.diceBusy === b.diceBusy && a.cgMove === b.cgMove && a.woundMode === b.woundMode;
  }) : null;

  /* ---- Main Battlefield SVG Renderer ---- */

  function renderBoard(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    _latestActions = actions || {};

    var G = WH.geometry || {}, R = WH.rules || {};
    var board = normBoard(ctx, state), W = board.W, H = board.H;
    var rawTerrainRef = (ctx && ctx.terrain) || state.terrain;
    var terrain = normTerrain(ctx);

    var cfg = ctx.cfg || state.cfg || { map: 'dow', points: 1000 };
    var units = ctx.units || state.units || [];
    var all = getAllModels(ctx, units);
    var step = state.step || 'deploy', phase = ctx.phase || state.phase || '';
    var diceBusy = !!(state.cb || state.cg || state.fx || state.ex || state.sc || state.stkPop || state.skipConfirm);
    var ob = state.ob || null, stk = ctx.stk || state.stk || [], hov = state.hov || null;
    var ruler = !!state.ruler, rm = state.rm || null, svgRef = state.svg || null;

    var isRect = G.isR || function () { return false; };
    var rOfFn = G.rOf || function (o) { return (o && o.r) || 0.7; };
    var markerR = G.OBJ_MARKER_RADIUS != null ? G.OBJ_MARKER_RADIUS : 0.7874;
    var tNoVal = R.tNo ? R.tNo(ctx) : (ctx.tNo != null ? ctx.tNo : 0);

    var au = units.find(function (x) { return x.id === state.active; }) || null;
    var selM = state.sel ? all.find(function (m) { return m.id === state.sel; }) : null;
    var selU = selM ? findUnitOf(selM.id, units, actions) : null;
    var canEdit = !!(selU && au && selU.id === au.id);

    var ghost = step !== 'battle' && au && hov && (state.sel ? canEdit : (au.models || []).some(function (m) { return !m.placed; })) ? hov : null;
    var ghostBad = '';
    if (ghost && au && au.models && au.models.length) {
      var m0 = au.models[0];
      if (typeof actions.okPos11e === 'function') ghostBad = actions.okPos11e(cfg.map, au.p, ghost.x, ghost.y, all, state.sel, m0.r, au.kw, m0, au);
      else if (R.okPos11e) ghostBad = R.okPos11e(cfg.map, au.p, ghost.x, ghost.y, ctx, state.sel, m0.r, au.kw, m0, au);
    }

    var toggleRuler = function () {
      if (actions.setRuler) actions.setRuler(function (r) { return !r; });
      if (actions.setRm) actions.setRm(null);
    };

    var cam = state.cam || { zoom: 1, vx: 0, vy: 0 };
    var zoom = Math.max(1, Math.min(4, cam.zoom || 1));
    var vw = W / zoom;
    var vh = H / zoom;
    var vx = Math.max(0, Math.min(W - vw, cam.vx || 0));
    var vy = Math.max(0, Math.min(H - vh, cam.vy || 0));
    var zoomPct = Math.round(zoom * 100);
    var ai = !!state.ai;
    var isPanning = !!state.isPanning;

    var onLeaveBoard = function () {
      if (state.cursorRef && state.cursorRef.current) state.cursorRef.current.textContent = '';
      if (hov && actions.setHov) actions.setHov(null);
    };

    var preventMid = function (e) {
      if (e.button === 1 || e.button === 2) e.preventDefault();
    };

    var preventCtxMenu = function (e) {
      e.preventDefault();
    };

    var zoomStep = function (factor) {
      if (actions.zoomBoardAt) actions.zoomBoardAt(factor);
    };

    var resetZoom = function () {
      if (actions.resetCam) actions.resetCam();
    };

    var panHeld = !!(state.spaceHeld || state.panMode);
    var togglePanMode = function () {
      if (actions.setPanMode) actions.setPanMode(function (v) { return !v; });
    };

    return html`<div className="board-shell">
      <div className="board-viewport">
        <svg ref=${svgRef} className=${(isPanning || panHeld) ? 'panning' : ''}
          style=${(isPanning ? { cursor: 'grabbing' } : (panHeld && zoom > 1.01 ? { cursor: 'grab' } : undefined))}
          viewBox=${vx + ' ' + vy + ' ' + vw + ' ' + vh}
          onClick=${actions.board} onPointerDown=${actions.down} onPointerMove=${actions.pmove}
          onPointerUp=${actions.up} onPointerCancel=${actions.up} onPointerLeave=${onLeaveBoard}
          onMouseDown=${preventMid} onAuxClick=${preventMid} onContextMenu=${preventCtxMenu}
          role="img" aria-label="Battlefield grid">

          ${StaticBoardLayer ? html`<${StaticBoardLayer} W=${W} H=${H} mapId=${cfg.map} step=${step} terrain=${terrain} rawTerrain=${rawTerrainRef} />` : null}
          ${ObjectivesLayer ? html`<${ObjectivesLayer} H=${H} terrain=${terrain} rawTerrain=${rawTerrainRef} ob=${ob} stk=${stk} markerR=${markerR} />` : null}
          ${ModelsLayer
            ? html`<${ModelsLayer} H=${H} units=${units} all=${all} arm=${ctx.arm || state.arm} step=${step} phase=${phase}
                mu=${state.mu} sel=${state.sel} ms=${state.ms} alUid=${state.al && state.al.uid}
                badB=${state.badB} badIds=${state.badIds} active=${state.active}
                terrain=${terrain} rawTerrain=${rawTerrainRef} tNoVal=${tNoVal}
                hoverOn=${state.hoverOn} diceBusy=${diceBusy}
                cgMove=${!!(state.cgFlow && state.cgFlow.stage === 'move')} woundMode=${WH.sprites && WH.sprites.getWoundMode ? WH.sprites.getWoundMode() : 'smart'} actions=${actions} />`
            : null}

          ${overlay(params)}
          ${rulerEl(params)}

          ${ghost && au && au.models && au.models.length ? (
            isRect(au.models[0])
              ? html`<rect x=${ghost.x - au.models[0].bw / 2} y=${H - ghost.y - au.models[0].l / 2}
                  width=${au.models[0].bw} height=${au.models[0].l}
                  transform=${'rotate(' + (au.models[0].a || 0) + ' ' + ghost.x + ' ' + (H - ghost.y) + ')'}
                  fill=${ghostBad ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`
              : html`<circle cx=${ghost.x} cy=${H - ghost.y} r=${rOfFn(au.models[0])}
                  fill=${ghostBad ? 'var(--bad)' : 'var(--ok)'} opacity=".5" pointerEvents="none"/>`
          ) : null}
        </svg>
      </div>

      <div className="board-tools">
        <div className="board-tools-grp">
          <button aria-pressed=${ruler} className=${ruler ? 'go' : ''} onClick=${toggleRuler}>
            Ruler: ${ruler ? 'ON' : 'OFF'}
          </button>
          <button aria-pressed=${_losAnglesOn} className=${_losAnglesOn ? 'go' : ''}
            title="Show live firing angles, cover, and range while moving or rotating units"
            onClick=${function () {
              var next = setLosAnglesOn(!_losAnglesOn);
              if (actions.setMsg) actions.setMsg('Firing-angle preview: ' + (next ? 'ON' : 'OFF'));
              else if (actions.setHov) actions.setHov(null);
            }}>
            Angles: ${_losAnglesOn ? 'ON' : 'OFF'}
          </button>
          ${rm ? html`<span><b>${Math.hypot(rm.x1 - rm.x0, rm.y1 - rm.y0).toFixed(1)}"</b></span>` : null}
          <label title="Toggle AI control of Player B">
            <input type="checkbox" checked=${ai}
              onChange=${function (e) { if (actions.setAi) actions.setAi(e.target.checked); }}/>
            <b>AI Controls Player B</b>
          </label>
        </div>

        <div className="board-tools-grp">
          ${zoom > 1.01 && actions.setPanMode ? html`<button
            type="button"
            aria-pressed=${!!state.panMode}
            className=${state.panMode ? 'go' : ''}
            title="Trackpad Pan Mode (or hold Space + Drag / Right-Click Drag)"
            onClick=${togglePanMode}>
            Pan: ${state.panMode ? 'ON' : 'OFF'}
          </button>` : null}
          <span className="zoom-pill" title="Pinch or scroll to zoom; Space+Drag, Right-drag, or Pan Mode to pan">
            <button disabled=${zoom <= 1.01} onClick=${function () { zoomStep(1 / 1.25); }} aria-label="Zoom out">−</button>
            <button onClick=${resetZoom} title="Reset map zoom and pan (0)" style=${{ minWidth: '46px' }}>${zoomPct}%</button>
            <button disabled=${zoom >= 3.99} onClick=${function () { zoomStep(1.25); }} aria-label="Zoom in">+</button>
          </span>
          <span className="mute" style=${{ fontSize: '11px' }}>
            <span ref=${state.cursorRef}>${hov ? 'Cursor: X ' + hov.x + ', Y ' + hov.y + ' · ' : ''}</span>${zoom > 1.01 ? 'Space+Drag / Right-drag pan' : 'Scroll / Pinch to zoom'}
          </span>
        </div>
      </div>

      ${ruler ? html`<div className="mute sans" style=${{ fontSize: '11px', padding: '0 4px' }}>
        Drag between any two points on the board (1 Unit = 1"). Normal: M · Advance: M+1D6 · Charge: 2D6 · Rapid Fire: half range.
      </div>` : null}
    </div>`;
  }

  WH.ui.renderBoard = renderBoard;
  WH.ui.board = { renderBoard: renderBoard, overlay: overlay, rulerEl: rulerEl, getLosAnglesOn: getLosAnglesOn, setLosAnglesOn: setLosAnglesOn };
})(typeof globalThis !== 'undefined' ? globalThis : window);
