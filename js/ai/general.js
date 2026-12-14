// js/ai/general.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var G = (WH.geometry = WH.geometry || {});
  var M = (WH.mapsAPI = WH.mapsAPI || {});
  var R = (WH.rules = WH.rules || {});
  var D = (WH.data = WH.data || {});

  WH.aiFactions = WH.aiFactions || {};
  WH.aiProfiles = WH.aiProfiles || {};

  var GENERIC_MELEE_RE = /^(Close Combat Weapon|Armoured Tracks|Armoured Hull|Battlesuit Fists|Ghostkeel Fists|Riptide Fists|Crushing Bulk)$/i;

  var AIDESC = {
    Deployment: 'Deploys Transports first, then Infantry (embarked if a Transport has room), then everything else according to the active AI archetype.',
    Command: 'Rolls Battleshock tests, triggers healing/resurrection abilities, and applies active faction Command rules.',
    Movement: 'Disembarks cargo when enemies or objectives are close, stages Infantry in Ruins for 15" Hidden cover, kites with gunline/artillery, executes tactical Fall Backs, and arrives Reinforcements per the active AI profile.',
    Shooting: 'Runs faction pre-shooting abilities, markers, and Cleanse/Plunder actions, then picks the unit, weapon, and target with the highest archetype-weighted expected damage.',
    Charge: 'Refuses charges with gunline/artillery/screen/transport/aircraft units and charges viable targets within the active AI profile\u2019s charge threshold.',
    Fight: 'Triggers interrupts and Piles In (sliding front-rank models to let attached Characters reach), allocates Precision melee onto Leaders, and attacks the highest expected damage target.',
    'End of Turn': 'Scores any Tactical Deck cards whose conditions are met and discards dead cards for +1 CP.'
  };

  /* ---- Faction AI Registry (delegates to js/registry.js when loaded) ---- */

  function registerFactionAI(factionId, def) {
    if (typeof WH.registerFactionAI === 'function' && WH.registerFactionAI !== registerFactionAI) {
      return WH.registerFactionAI(factionId, def);
    }
    if (!factionId || !def) throw new Error('WH.registerFactionAI requires (factionId, def)');
    var prev = WH.aiFactions[factionId] || {};
    if (def.profiles && typeof def.profiles === 'object') {
      WH.aiProfiles[factionId] = WH.aiProfiles[factionId] || {};
      Object.keys(def.profiles).forEach(function (pid) {
        if (!def.profiles[pid]) return;
        if (typeof WH.registerAI === 'function') WH.registerAI(factionId, pid, def.profiles[pid]);
        else WH.aiProfiles[factionId][pid] = Object.assign({ factionId: factionId, id: pid }, def.profiles[pid]);
      });
    }
    return (WH.aiFactions[factionId] = Object.assign({}, prev, def, {
      id: factionId,
      hooks: Object.assign({}, prev.hooks || {}, def.hooks || {})
    }));
  }

  if (typeof WH.registerFactionAI !== 'function') WH.registerFactionAI = registerFactionAI;

  function getFactionAI(factionId) {
    return (factionId && WH.aiFactions && WH.aiFactions[factionId]) || null;
  }

  function getHooks(C, playerIdx) {
    var p = playerIdx != null ? playerIdx : C.p;
    var fid = C.arm && C.arm[p] && C.arm[p].f;
    var fa = getFactionAI(fid);
    return (fa && fa.hooks) || {};
  }

  /* ---- Context & Profile Resolution ---- */

  function normCtx(ctx) {
    if (R.normCtx) {
      var base = R.normCtx(ctx);
      base.dk = (ctx && ctx.dk) || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
      base.vp = (ctx && ctx.vp) || [[0, 0], [0, 0]];
      base.fbk = (ctx && ctx.fbk) || [];
      base.lf = ctx ? ctx.lf : null;
      base.ff = ctx ? ctx.ff : undefined;
      base.aiProfile = (ctx && ctx.aiProfile) || null;
      base.p = ctx && ctx.aiPlayer != null ? ctx.aiPlayer : 1;
      return base;
    }
    var c = ctx || {};
    var units = Array.isArray(c.units) ? c.units : [];
    var all = Array.isArray(c.all)
      ? c.all
      : units.reduce(function (acc, u) {
          (u.models || []).forEach(function (m) { acc.push(Object.assign({}, m, { p: u.p })); });
          return acc;
        }, []);
    return {
      units: units,
      all: all,
      arm: c.arm || [{ f: '', dets: [] }, { f: '', dets: [] }],
      cfg: c.cfg || { points: 1000, dp: 2, map: 'dow' },
      bt: c.bt || { round: 1, idx: 0, ph: 0 },
      board: c.board || { W: 44, H: 44 },
      terrain: c.terrain || { obj: [], ruin: [], crater: [], wall: [] },
      stk: c.stk || [],
      su: c.su || {},
      cp: c.cp || [0, 0],
      pain: c.pain || [0, 0],
      ev: c.ev || [],
      phase: c.phase || 'Command',
      tNo: c.tNo != null ? c.tNo : 0,
      ap: c.ap != null ? c.ap : 1,
      dk: c.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }],
      vp: c.vp || [[0, 0], [0, 0]],
      fbk: c.fbk || [],
      lf: c.lf != null ? c.lf : null,
      ff: c.ff,
      aiProfile: c.aiProfile || null,
      p: c.aiPlayer != null ? c.aiPlayer : 1
    };
  }

  function mkFactionHookCtx(C) {
    var bt = C.bt || { round: 1, idx: 0, ph: 0 };
    return Object.assign({}, C, {
      round: bt.round,
      idx: bt.idx,
      ph: bt.ph,
      OBJ: (C.terrain && C.terrain.obj) || [],
      ed: G.ed,
      inER: G.inER,
      Wof: R.Wof,
      wnf: R.wnf,
      eKey: function () { return bt.round + '-' + bt.idx + '-' + bt.ph; },
      tNo: function () { return C.tNo; },
      objIn: function (m, o) { return M.objIn ? M.objIn(m, o, C.terrain) : false; },
      edU: function (a, b) { return R.edU ? R.edU(a, b, C) : unitDist(a, b); }
    });
  }

  function pl(p) {
    return 'Player ' + (p ? 'B' : 'A');
  }

  function listProfiles(factionId) {
    var bucket = (WH.aiProfiles && WH.aiProfiles[factionId]) || {};
    var seen = new Set();
    var out = [];
    Object.keys(bucket).forEach(function (id) {
      if (id === 'default') return;
      var def = bucket[id];
      if (!def || seen.has(id)) return;
      seen.add(id);
      out.push({ id: id, label: def.label || id, profile: def });
    });
    if (!out.length && bucket.default) {
      out.push({ id: 'default', label: bucket.default.label || 'Default', profile: bucket.default });
    }
    return out;
  }

  function getActiveProfile(ctx, playerIdx) {
    var C = normCtx(ctx);
    var p = playerIdx != null ? playerIdx : C.p;
    var side = C.arm[p] || {};
    var fid = side.f;
    var bucket = (WH.aiProfiles && WH.aiProfiles[fid]) || {};
    var reqId = side.aiProfile || (p === C.p && C.aiProfile) || (C.cfg && C.cfg.aiProfile);
    var raw = (reqId && bucket[reqId]) || null;

    if (!raw && Array.isArray(side.dets) && side.dets.length) {
      var ids = Object.keys(bucket);
      for (var i = 0; i < ids.length; i++) {
        if (ids[i] === 'default') continue;
        var cand = bucket[ids[i]];
        if (cand && Array.isArray(cand.preferredDetachments) &&
            cand.preferredDetachments.some(function (d) { return side.dets.indexOf(d) >= 0; })) {
          raw = cand;
          break;
        }
      }
    }
    if (!raw) raw = bucket.default || bucket[Object.keys(bucket)[0]] || {};

    var rw = Object.assign({
      melee: 1.0, hybrid: 1.0, gunline: 1.0, artillery: 1.0,
      transport: 1.0, screen: 1.0, aircraft: 1.0
    }, raw.roleWeights || {});

    var mv = raw.movement || {};
    var sh = raw.shooting || {};
    var ch = raw.charge || {};
    var dep = raw.deploy || {};
    var cmd = raw.command || {};

    var advanceBias = raw.advanceBias != null
      ? raw.advanceBias
      : (mv.advanceCavalryAndVehicles || mv.advanceVehiclesToMidboard
          ? 1.35
          : (rw.melee > rw.gunline + 0.25 ? 1.2 : (rw.gunline > rw.melee + 0.2 ? 0.75 : 1.0)));

    var stageInCover = raw.stageInCover != null
      ? raw.stageInCover
      : (mv.stageInRuinsAboveDist != null ? 1.0 : (rw.gunline >= rw.melee ? 1.2 : 0.9));

    var objectiveBias = raw.objectiveBias != null
      ? raw.objectiveBias
      : (sh.focusObjectivesMultiplier != null ? sh.focusObjectivesMultiplier / 3.0 : 1.0);

    return {
      id: raw.id || reqId || 'default',
      factionId: fid || '',
      label: raw.label || 'Standard Doctrine',
      roleWeights: rw,
      advanceBias: advanceBias,
      stageInCover: stageInCover,
      objectiveBias: objectiveBias,
      deploy: dep,
      command: cmd,
      movement: mv,
      shooting: sh,
      charge: ch
    };
  }

  /* ---- Universal Tabletop, Spatial & Objective Helpers ---- */

  function hasDet(armSide, detName) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function hasU(u, name) {
    if (!u || !name) return false;
    if (name instanceof RegExp) return name.test(u.name || '') || !!(u.ldr && name.test(u.ldr));
    return u.name === name || u.ldr === name;
  }

  function fst(x, C) {
    if (!x) return false;
    return typeof R.fst === 'function' ? !!R.fst(x, C) : !!x.chg;
  }

  function asl(tr, C) {
    if (!tr || !tr.mv || !tr.mv.moved || tr.mv.type !== 'Normal') return false;
    var mvMod = R.getMoveMod ? R.getMoveMod(tr, C) : {};
    return !!mvMod.assaultDisembark;
  }

  function ctrlOf(C) {
    if (M.computeObjectiveControl) {
      return M.computeObjectiveControl({
        units: C.units,
        objectives: C.terrain.obj || [],
        terrain: C.terrain,
        sticky: C.stk,
        ocOfModel: function (u, m) { return R.ocU ? R.ocU(u, m, C) : 1; }
      });
    }
    return (C.terrain.obj || []).map(function () { return { oc: [0, 0], det: [[], []], h: null, sticky: false }; });
  }

  var _zoneFrameCache = {};

  function ptInDeployZone(mapId, p, x, y, B, pad) {
    var r = pad != null ? pad : 0;
    var check = function (qx, qy) {
      if (M.inZone) return !!M.inZone(mapId, p, qx, qy, B);
      var zr = M.zoneRect ? M.zoneRect(mapId, p, B) : [0, 0, B.W, B.H];
      return qx >= zr[0] - 1e-6 && qx <= zr[2] + 1e-6 && qy >= zr[1] - 1e-6 && qy <= zr[3] + 1e-6;
    };
    if (!check(x, y)) return false;
    if (r <= 0) return true;
    return check(x - r, y) && check(x + r, y) && check(x, y - r) && check(x, y + r);
  }

  function zoneFrameOf(C, playerIdx) {
    var p = playerIdx != null ? playerIdx : C.p;
    var B = C.board || { W: 44, H: 60 };
    var mapId = (C.cfg && C.cfg.map) || 'dow';
    var key = mapId + '|' + p + '|' + B.W + 'x' + B.H;
    if (_zoneFrameCache[key]) return _zoneFrameCache[key];

    var zr = M.zoneRect ? M.zoneRect(mapId, p, B) : [0, 0, B.W, B.H];
    var ozr = M.zoneRect ? M.zoneRect(mapId, 1 - p, B) : [0, 0, B.W, B.H];
    var margin = 2.0;
    var pts = [];
    for (var x = Math.max(margin, zr[0] + 0.75); x <= Math.min(B.W - margin, zr[2] - 0.75) + 1e-6; x += 1.5) {
      for (var y = Math.max(margin, zr[1] + 0.75); y <= Math.min(B.H - margin, zr[3] - 0.75) + 1e-6; y += 1.5) {
        if (ptInDeployZone(mapId, p, x, y, B, 0.85)) {
          pts.push({ x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 });
        }
      }
    }
    if (!pts.length) {
      pts.push({ x: (zr[0] + zr[2]) / 2, y: (zr[1] + zr[3]) / 2 });
    }

    var oppPts = [];
    for (var ox = Math.max(1.0, ozr[0] + 0.75); ox <= Math.min(B.W - 1.0, ozr[2] - 0.75) + 1e-6; ox += 2.0) {
      for (var oy = Math.max(1.0, ozr[1] + 0.75); oy <= Math.min(B.H - 1.0, ozr[3] - 0.75) + 1e-6; oy += 2.0) {
        if (ptInDeployZone(mapId, 1 - p, ox, oy, B, 0)) oppPts.push({ x: ox, y: oy });
      }
    }
    if (!oppPts.length) {
      oppPts.push({ x: (ozr[0] + ozr[2]) / 2, y: (ozr[1] + ozr[3]) / 2 });
    }

    var myCx = pts.reduce(function (s, q) { return s + q.x; }, 0) / pts.length;
    var myCy = pts.reduce(function (s, q) { return s + q.y; }, 0) / pts.length;
    var opCx = oppPts.reduce(function (s, q) { return s + q.x; }, 0) / oppPts.length;
    var opCy = oppPts.reduce(function (s, q) { return s + q.y; }, 0) / oppPts.length;

    var dMin = 1e9, dMax = 0;
    pts.forEach(function (q) {
      var best = 1e9;
      for (var i = 0; i < oppPts.length; i++) {
        var d = Math.hypot(q.x - oppPts[i].x, q.y - oppPts[i].y);
        if (d < best) best = d;
      }
      q.dOpp = best;
      if (best < dMin) dMin = best;
      if (best > dMax) dMax = best;
    });
    var dSpan = Math.max(1.0, dMax - dMin);

    var dx = opCx - myCx, dy = opCy - myCy;
    var L = Math.hypot(dx, dy) || 1.0;
    var fx = dx / L, fy = dy / L;
    var lx = -fy, ly = fx;

    var lMin = 1e9, lMax = -1e9;
    pts.forEach(function (q) {
      q.depth01 = 1.0 - (q.dOpp - dMin) / dSpan;
      q.lat = (q.x - myCx) * lx + (q.y - myCy) * ly;
      if (q.lat < lMin) lMin = q.lat;
      if (q.lat > lMax) lMax = q.lat;
    });
    var lSpan = Math.max(1.0, lMax - lMin);
    pts.forEach(function (q) {
      q.lat01 = (q.lat - lMin) / lSpan;
    });

    var frame = {
      zr: zr, pts: pts, oppPts: oppPts,
      cx: myCx, cy: myCy, opCx: opCx, opCy: opCy,
      fx: fx, fy: fy, lx: lx, ly: ly,
      dMin: dMin, dMax: dMax, dSpan: dSpan,
      lMin: lMin, lMax: lMax, lSpan: lSpan
    };
    _zoneFrameCache[key] = frame;
    return frame;
  }

  function homeObjForPlayer(C, p) {
    var objs = (C.terrain && C.terrain.obj) || [];
    if (!objs.length) return null;
    var zf = zoneFrameOf(C, p);
    var B = C.board || { W: 44, H: 60 };
    var mapId = (C.cfg && C.cfg.map) || 'dow';
    return objs.reduce(function (best, o) {
      var inZ = ptInDeployZone(mapId, p, o.x, o.y, B, 0);
      var sc = (inZ ? 0 : 200) + Math.hypot(o.x - zf.cx, o.y - zf.cy);
      if (!best || sc < best.sc) return { o: o, sc: sc };
      return best;
    }, null).o;
  }

  function homeObj(ctx) {
    var C = normCtx(ctx);
    return homeObjForPlayer(C, C.p);
  }

  function nmlObjectives(ctx) {
    var C = normCtx(ctx);
    var objs = (C.terrain && C.terrain.obj) || [];
    if (!objs.length) return [];
    var myH = homeObjForPlayer(C, C.p);
    var opH = homeObjForPlayer(C, 1 - C.p);
    var zf = zoneFrameOf(C, C.p);
    var nml = objs.filter(function (o) { return o !== myH && o !== opH; });
    if (!nml.length) nml = objs.filter(function (o) { return o !== myH; });
    return nml.slice().sort(function (a, b) {
      var la = (a.x - zf.cx) * zf.lx + (a.y - zf.cy) * zf.ly;
      var lb = (b.x - zf.cx) * zf.lx + (b.y - zf.cy) * zf.ly;
      return la - lb;
    });
  }

  function mids(ctx) {
    var C = normCtx(ctx);
    var nml = nmlObjectives(C);
    if (nml.length <= 2) return nml;
    // Return flank NML objectives before dead-center so deployment & staging naturally spread wide
    var ordered = [nml[0], nml[nml.length - 1]];
    for (var i = 1; i < nml.length - 1; i++) ordered.push(nml[i]);
    return ordered;
  }

  function liveModel(m, allList) {
    if (!Array.isArray(allList)) return m;
    for (var i = 0; i < allList.length; i++) {
      if (allList[i].id === m.id) return allList[i];
    }
    return m;
  }

  function liveModelsOf(u, cur) {
    if (!u || !Array.isArray(u.models)) return [];
    if (!Array.isArray(cur)) return u.models.filter(function (m) { return m.placed !== false; });
    return u.models
      .map(function (m) {
        var found = liveModel(m, cur);
        return found !== m ? Object.assign({}, m, found) : m;
      })
      .filter(function (m) { return m.placed !== false; });
  }

  function unitDist(a, b, cur) {
    var ma = liveModelsOf(a, cur);
    var mb = liveModelsOf(b, cur);
    if (!ma.length || !mb.length) return 999;
    var best = 999;
    for (var i = 0; i < ma.length; i++) {
      for (var j = 0; j < mb.length; j++) {
        var d = G.ed ? G.ed(ma[i], mb[j]) : G.dist(ma[i], mb[j]);
        if (d < best) best = d;
      }
    }
    return best;
  }

  function minEnemyDist(u, C, cur) {
    var myModels = liveModelsOf(u, cur);
    var enemies = ((cur || C.all) || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
    if (!myModels.length || !enemies.length) return 999;
    var best = 999;
    for (var i = 0; i < myModels.length; i++) {
      for (var j = 0; j < enemies.length; j++) {
        var d = G.ed ? G.ed(myModels[i], enemies[j]) : G.dist(myModels[i], enemies[j]);
        if (d < best) best = d;
      }
    }
    return best;
  }

  function estPostMoveChargeNeed(u, C, Mv, cur, targetUnit) {
    var edgeD = targetUnit ? unitDist(u, targetUnit, cur) : minEnemyDist(u, C, cur);
    if (edgeD >= 900) return 999;
    var er = G.ENGAGEMENT_RANGE || 2;
    var shPen = R.isShaken && R.isShaken(u, C) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
    var chBonus = mvMod.chargeBonus || 0;
    return Math.max(0, edgeD - (Mv || 0) - er + shPen - chBonus);
  }

  function heldObjIdx(u, C, cur) {
    var objs = (C.terrain && C.terrain.obj) || [];
    var ms = liveModelsOf(u, cur);
    for (var i = 0; i < objs.length; i++) {
      if (ms.some(function (m) { return M.objIn && M.objIn(m, objs[i], C.terrain); })) return i;
    }
    return -1;
  }

  function isOnAnyObj(u, C, cur) {
    return heldObjIdx(u, C, cur) >= 0;
  }

  function hasBackupOnObj(u, obj, C, cur) {
    var allList = cur || C.all;
    return (C.units || []).some(function (z) {
      return z.p === u.p && z.id !== u.id && z.status === 'placed' &&
        (z.models || []).length && !z.bs &&
        liveModelsOf(z, allList).some(function (m) { return M.objIn && M.objIn(m, obj, C.terrain); });
    });
  }

  function heldObjectiveOf(u, C, cur) {
    var objs = (C.terrain && C.terrain.obj) || [];
    var allList = cur || C.all || [];
    var E = allList.filter(function (o) { return o.placed !== false && o.p !== u.p; });
    var ms = liveModelsOf(u, allList);
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (!ms.some(function (m) { return M.objIn && M.objIn(m, o, C.terrain); })) continue;
      var stickySafe = C.stk && C.stk[i] === u.p && !E.some(function (e) { return G.dist(e, o) <= 12; });
      if (!stickySafe) return { idx: i, obj: o };
    }
    return null;
  }

  function mustHoldObj(u, C, cur) {
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx = heldObjIdx(u, C, cur);
    if (idx < 0 || (C.stk && C.stk[idx] === u.p)) return false;
    return !hasBackupOnObj(u, objs[idx], C, cur);
  }

  function onStickySafeObj(u, C, cur) {
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx = heldObjIdx(u, C, cur);
    if (idx < 0 || !C.stk || C.stk[idx] !== u.p) return false;
    var o = objs[idx];
    var enemies = ((cur || C.all) || []).filter(function (e) { return e.placed !== false && e.p !== u.p; });
    return !enemies.some(function (e) { return G.dist(e, o) <= 12; });
  }

  function nearestOpenObj(c0, openObjs) {
    return (openObjs || []).reduce(function (b, o) {
      return !b || G.dist(c0, o) < G.dist(c0, b) ? o : b;
    }, null);
  }

  function isObjContested(idx, C, p) {
    var cc = ctrlOf(C);
    return !cc[idx] || cc[idx].h !== p;
  }

  function targetOnObj(t, C, cur) {
    return isOnAnyObj(t, C, cur);
  }

  function clampZ(p, x0, y0, x1, y1, C, playerIdx) {
    if (!p) return null;
    var bx = Math.max(x0 + 1, Math.min(x1 - 1, p.x));
    var by = Math.max(y0 + 1, Math.min(y1 - 1, p.y));
    if (C && C.cfg && C.board) {
      var plIdx = playerIdx != null ? playerIdx : C.p;
      if (ptInDeployZone(C.cfg.map, plIdx, bx, by, C.board, 0.75)) {
        return { x: bx, y: by };
      }
      var zf = zoneFrameOf(C, plIdx);
      var nearest = zf.pts.reduce(function (b, q) {
        return !b || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? q : b;
      }, null);
      if (nearest) return { x: nearest.x, y: nearest.y };
    }
    return { x: bx, y: by };
  }

  function isLongEdgeMap(rect) {
    return !!(rect && (rect.x1 - rect.x0) >= (rect.y1 - rect.y0));
  }

  function placedFriendlyCentroids(C, p, excludeId) {
    var out = [];
    (C.units || []).forEach(function (z) {
      if (!z || z.p !== p || z.id === excludeId || z.status !== 'placed') return;
      var ms = (z.models || []).filter(function (m) { return m.placed !== false; });
      if (ms.length) out.push(G.cen({ models: ms }));
    });
    return out;
  }

  /* ---- 11e Cover-Shadow & Enemy Sightline Evaluators for Tactical AI Deployment ---- */

  function deployThreatPointsOf(C, p) {
    var opp = 1 - p;
    var ozf = zoneFrameOf(C, opp);
    var frontPool = ozf.pts.filter(function (q) { return q.depth01 >= 0.72; });
    if (!frontPool.length) frontPool = ozf.pts;

    var laneTargets = [0.08, 0.22, 0.36, 0.50, 0.64, 0.78, 0.92];
    var threats = [];
    var usedKeys = {};
    laneTargets.forEach(function (lt) {
      var pick = frontPool.reduce(function (best, q) {
        var sc = Math.abs(q.lat01 - lt) * 2.0 + (1.0 - q.depth01);
        return !best || sc < best.sc ? { q: q, sc: sc } : best;
      }, null);
      if (pick) {
        var k = pick.q.x + ',' + pick.q.y;
        if (!usedKeys[k]) {
          usedKeys[k] = true;
          threats.push({ x: pick.q.x, y: pick.q.y, w: 1.0 });
        }
      }
    });

    // Also hide from any enemy units already deployed on the table (extra weight on enemy shooters)
    (C.units || []).forEach(function (eu) {
      if (!eu || eu.p !== opp || eu.status !== 'placed') return;
      var ms = (eu.models || []).filter(function (m) { return m.placed !== false; });
      if (!ms.length) return;
      var ec = G.cen({ models: ms });
      var uRole = unitRole11e(eu, C);
      var w = (uRole === 'gunline' || uRole === 'artillery') ? 1.8 : 1.25;
      threats.push({ x: ec.x, y: ec.y, w: w });
    });

    if (!threats.length) {
      threats.push({ x: ozf.cx, y: ozf.cy, w: 1.0 });
    }
    return threats;
  }

  function makeDeployExposureFn(C, p, threatsArg) {
    var threats = threatsArg || deployThreatPointsOf(C, p);
    var totalW = threats.reduce(function (s, t) { return s + (t.w || 1); }, 0) || 1;
    var cache = {};
    var canCheckLos = typeof G.ptLos === 'function';

    var ptExp = function (x, y) {
      if (!canCheckLos) return 0;
      var qx = Math.round(x * 4) / 4;
      var qy = Math.round(y * 4) / 4;
      var key = qx + ',' + qy;
      if (cache[key] !== undefined) return cache[key];
      var pt = { x: qx, y: qy };
      var seenW = 0;
      for (var i = 0; i < threats.length; i++) {
        var th = threats[i];
        if (G.ptLos(pt, th, pt, th, C.terrain)) seenW += (th.w || 1);
      }
      var frac = seenW / totalW;
      cache[key] = frac;
      return frac;
    };

    var modelExp = function (m, zf) {
      if (!canCheckLos || !m) return 0;
      var samplePts;
      if (G.isR && G.isR(m) && typeof G.corners === 'function') {
        samplePts = G.corners(m).concat([{ x: m.x, y: m.y }]);
      } else if ((m.r || 0) >= 0.9 && zf) {
        var off = (m.r || 1.0) * 0.72;
        samplePts = [
          { x: m.x, y: m.y },
          { x: m.x + zf.lx * off, y: m.y + zf.ly * off },
          { x: m.x - zf.lx * off, y: m.y - zf.ly * off }
        ];
      } else {
        return ptExp(m.x, m.y);
      }
      var seenW = 0;
      for (var i = 0; i < threats.length; i++) {
        var th = threats[i];
        var anyVis = false;
        for (var j = 0; j < samplePts.length; j++) {
          var sp = samplePts[j];
          if (G.ptLos(sp, th, sp, th, C.terrain)) { anyVis = true; break; }
        }
        if (anyVis) seenW += (th.w || 1);
      }
      return seenW / totalW;
    };

    return { ptExp: ptExp, modelExp: modelExp, threats: threats };
  }

  function pickDeployPointInZone(u, C, opts) {
    var o = opts || {};
    var p = u && u.p != null ? u.p : C.p;
    var zf = zoneFrameOf(C, p);
    var placedCens = placedFriendlyCentroids(C, p, u && u.id);
    var expFn = o.expFn || makeDeployExposureFn(C, p);
    var wantDepth = o.depth01 != null ? o.depth01 : 0.85;
    var wantLat = o.lat01 != null ? o.lat01 : 0.50;
    var targetPt = o.targetPt || null;
    var preferRuin = !!o.preferRuin;
    var isLargeHull = !!(u && /Vehicle|Monster/i.test(u.kw || '') && !/Fly/i.test(u.kw || ''));
    var m0 = u && u.models && u.models[0];
    var minWallClear = isLargeHull
      ? (m0 && G.isR && G.isR(m0) ? Math.min(m0.l || 2.5, m0.bw || 2.5) * 0.48 : Math.max(0.85, (m0 && m0.r) || 1.1))
      : 0.45;
    var ruins = (C.terrain && C.terrain.ruin) || [];
    var craters = (C.terrain && C.terrain.crater) || [];
    var walls = (C.terrain && C.terrain.wall) || [];
    var coverWeight = o.coverWeight != null ? o.coverWeight : 20.0;

    var best = null, bestSc = 1e9;
    for (var i = 0; i < zf.pts.length; i++) {
      var q = zf.pts[i];

      // Skip points physically inside a wall for the unit's base/narrowest hull dimension
      if (walls.length) {
        var insideW = walls.some(function (w) {
          var dxW = Math.max(w.x0 - q.x, 0, q.x - w.x1);
          var dyW = Math.max(w.y0 - q.y, 0, q.y - w.y1);
          return Math.hypot(dxW, dyW) < minWallClear;
        });
        if (insideW) continue;
      }

      var exp = expFn.ptExp(q.x, q.y);
      var dDepth = Math.abs(q.depth01 - wantDepth) * Math.min(18, zf.dSpan);
      var dLat = Math.abs(q.lat01 - wantLat) * zf.lSpan;
      // Primary priority: hide behind LoS-blocking cover shadows; secondary: hold assigned depth & flank lane
      var sc = exp * coverWeight + dDepth * 0.95 + dLat * 0.65;

      if (targetPt) {
        sc += Math.hypot(q.x - targetPt.x, q.y - targetPt.y) * (o.targetWeight != null ? o.targetWeight : 0.24);
      }

      if (preferRuin) {
        var inR = ruins.some(function (r) {
          return q.x >= r.x0 - 0.3 && q.x <= r.x1 + 0.3 && q.y >= r.y0 - 0.3 && q.y <= r.y1 + 0.3;
        });
        var inC = !inR && craters.some(function (c) {
          return q.x >= c.x0 && q.x <= c.x1 && q.y >= c.y0 && q.y <= c.y1;
        });
        if (inR && (!o.ruinFilter || o.ruinFilter(q))) sc -= 3.5;
        else if (inC) sc -= 1.4;
      }

      for (var j = 0; j < placedCens.length; j++) {
        var df = Math.hypot(q.x - placedCens[j].x, q.y - placedCens[j].y);
        if (df < 10.5) sc += (10.5 - df) * 2.15;
        if (df < 5.5) sc += (5.5 - df) * 5.0;
      }

      if (sc < bestSc) {
        bestSc = sc;
        best = q;
      }
    }
    return best ? { x: best.x, y: best.y } : { x: zf.cx, y: zf.cy };
  }

  var BACKLINE_LANES_01 = [0.26, 0.74, 0.14, 0.86, 0.42, 0.58];
  var FORWARD_LANES_01 = [0.22, 0.78, 0.50, 0.14, 0.86, 0.36, 0.64];
  var SCREEN_LANES_01 = [0.18, 0.82, 0.34, 0.66, 0.50];

  function backlineSlotAnchor(u, rect, C, matchFn, opts) {
    var o = opts || {};
    var cnt = (C.units || []).filter(function (z) {
      if (!z || z.p !== u.p || z.status !== 'placed') return false;
      if (!matchFn) return unitRole11e(z, C) === 'gunline' || unitRole11e(z, C) === 'artillery';
      return typeof matchFn === 'function' ? matchFn(z) : matchFn.test(z.name || '');
    }).length;
    var lane01 = BACKLINE_LANES_01[cnt % BACKLINE_LANES_01.length];
    var depth01 = o.midDepth ? 0.52 : 0.24;
    var nml = nmlObjectives(C);
    var laneObj = nml.length ? nml[lane01 < 0.4 ? 0 : (lane01 > 0.6 ? nml.length - 1 : Math.floor(nml.length / 2))] : null;
    return pickDeployPointInZone(u, C, {
      depth01: depth01,
      lat01: lane01,
      targetPt: laneObj,
      targetWeight: 0.16,
      preferRuin: /Infantry/i.test(u.kw || '')
    });
  }

  function forwardRuinOrEdgeAnchor(u, rect, C, opts) {
    var o = opts || {};
    var p = u && u.p != null ? u.p : C.p;
    var zf = zoneFrameOf(C, p);

    if (o.ref) {
      return clampZ(o.ref, rect.x0, rect.y0, rect.x1, rect.y1, C, p);
    }

    // Count non-backline friendly units already placed on the board so each forward drop claims a fresh lane
    var anc = ancU(C);
    var fwdCnt = (C.units || []).filter(function (z) {
      if (!z || z.p !== p || z.status !== 'placed') return false;
      if (anc && z.id === anc.id) return false;
      var zr = unitRole11e(z, C);
      return zr !== 'artillery' && zr !== 'gunline';
    }).length;

    var nml = nmlObjectives(C);
    var chosenObj = o.midTarget !== undefined ? o.midTarget : null;
    var lane01 = FORWARD_LANES_01[fwdCnt % FORWARD_LANES_01.length];

    if (!chosenObj && nml.length) {
      // Spread across Left Flank NML -> Right Flank NML -> Center NML -> wider flanks
      var objOrder = nml.length >= 3
        ? [nml[0], nml[nml.length - 1], nml[Math.floor(nml.length / 2)]]
        : nml.slice();
      chosenObj = objOrder[fwdCnt % objOrder.length];
      var projLat = ((chosenObj.x - zf.cx) * zf.lx + (chosenObj.y - zf.cy) * zf.ly - zf.lMin) / zf.lSpan;
      if (fwdCnt < objOrder.length) {
        lane01 = Math.max(0.10, Math.min(0.90, projLat));
      } else {
        lane01 = Math.max(0.08, Math.min(0.92, 0.5 * projLat + 0.5 * lane01));
      }
    }

    var inset = o.edgeInset != null ? o.edgeInset : 2.0;
    var wantDepth = Math.max(0.58, Math.min(0.94, 1.0 - (inset - 0.8) / Math.max(8, zf.dSpan)));
    var wantsRuin = o.useRuins !== false && /Infantry|Beast/i.test(u.kw || '');

    return pickDeployPointInZone(u, C, {
      depth01: wantDepth,
      lat01: lane01,
      targetPt: chosenObj,
      targetWeight: 0.34,
      preferRuin: wantsRuin,
      ruinFilter: o.ruinFilter
    });
  }

  function pickAnchorByPriority(L, preds) {
    if (!Array.isArray(L) || !L.length) return null;
    for (var i = 0; i < (preds || []).length; i++) {
      var p = preds[i];
      var hit = L.find(function (x) {
        if (typeof p === 'function') return !!p(x);
        if (p instanceof RegExp) return p.test(x.name || '');
        return x.name === p;
      });
      if (hit) return hit;
    }
    var unled = L.filter(function (x) { return !x.ldr; });
    var pool = unled.length ? unled : L;
    return pool.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
  }

  function findAuraModels(C, p, matchFn, cur, excludeId) {
    var out = [];
    (C.units || []).forEach(function (z) {
      if (!z || z.p !== p || z.id === excludeId || z.status !== 'placed') return;
      var ok = typeof matchFn === 'function'
        ? matchFn(z)
        : (matchFn instanceof RegExp ? matchFn.test(z.name || '') : z.name === matchFn);
      if (ok) out.push.apply(out, liveModelsOf(z, cur));
    });
    return out;
  }

  function filterByProximity(u, cand, state, targetModels, checkFn, maxDetour) {
    if (!cand || cand.length <= 1 || !state.target || !targetModels || !targetModels.length) return cand;
    var matching = cand.filter(function (o) { return checkFn(u, o, targetModels); });
    if (!matching.length) return cand;
    var bestAny = cand.reduce(function (b, o) {
      var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
      return !b || d < b.d ? { o: o, d: d } : b;
    }, null);
    var detour = maxDetour != null ? maxDetour : 2.0;
    var viable = matching.filter(function (o) {
      var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
      return !bestAny || d <= bestAny.d + detour;
    });
    return viable.length ? viable : cand;
  }

  function keepWithinAura(u, cand, state, anchorModels, auraR, maxDetour) {
    var lim = auraR != null ? auraR : 6;
    return filterByProximity(u, cand, state, anchorModels, function (unit, o, anchors) {
      return (unit.models || []).some(function (m) {
        var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
        return anchors.some(function (am) {
          return (G.ed ? G.ed(shifted, am) : G.dist(shifted, am)) <= lim;
        });
      });
    }, maxDetour);
  }

  function keepSeparatedFrom(u, cand, state, otherModels, minSep, maxDetour) {
    var sep = minSep != null ? minSep : 6.05;
    return filterByProximity(u, cand, state, otherModels, function (unit, o, others) {
      return (unit.models || []).every(function (m) {
        var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
        return others.every(function (fm) {
          return (G.ed ? G.ed(shifted, fm) : G.dist(shifted, fm)) > sep;
        });
      });
    }, maxDetour != null ? maxDetour : 2.5);
  }

  function pickWeightedPrey(u, C, c0, cur, multFn) {
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;
    var objs = (C.terrain && C.terrain.obj) || [];
    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var edgeD = unitDist(u, liveT, cur);
      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      var mult = typeof multFn === 'function' ? multFn(t, onObj, edgeD) : (onObj ? 0.84 : 1.0);
      var effDist = edgeD * (mult != null ? mult : 1.0);
      if (!best || effDist < best.effDist) {
        best = { unit: t, cen: cen, edgeD: edgeD, d: G.dist(c0, cen), effDist: effDist, onObj: onObj };
      }
    });
    return best;
  }

  function executeOrderedFallBack(u, engEnemies, cur, C, A, info, opts) {
    if (!u || !engEnemies || !engEnemies.length || !A.patchU || !R.moveCheck) return false;
    var o = opts || {};
    var curCtx = Object.assign({}, C, { all: cur });
    var liveMs = liveModelsOf(u, cur);
    if (!liveMs.length) return false;
    var ids = liveMs.map(function (m) { return m.id; });
    var start = {};
    liveMs.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
    var fk = Object.assign({}, u, {
      models: liveMs,
      mv: { type: 'Fall Back', adv: 0, start: start, locked: false, desperate: false }
    });
    var eCen = G.cen({ models: liveModelsOf(engEnemies[0], cur) });
    var uCen = G.cen({ models: liveMs });
    var baseTh = Math.atan2(uCen.y - eCen.y, uCen.x - eCen.x);
    var dists = o.dists || [4.5, 5.5, 3.5, 6.5];
    var angles = o.angles || [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];
    var picked = null;

    for (var di = 0; di < dists.length && !picked; di++) {
      for (var aiIdx = 0; aiIdx < angles.length; aiIdx++) {
        var dx = Math.cos(baseTh + angles[aiIdx]) * dists[di];
        var dy = Math.sin(baseTh + angles[aiIdx]) * dists[di];
        if (!R.moveCheck(ids, dx, dy, fk, curCtx)) {
          var nm = liveMs.map(function (m) {
            return Object.assign({}, m, { x: m.x + dx, y: m.y + dy, distMoved: Math.hypot(dx, dy) });
          });
          if (!G.coh || G.coh(nm).ok) {
            picked = nm;
            break;
          }
        }
      }
    }
    if (!picked) return false;

    A.patchU(u.id, function (x) {
      return Object.assign({}, x, {
        models: picked,
        mv: { type: 'Fall Back', adv: 0, start: start, locked: true, moved: true, desperate: false }
      });
    });
    picked.forEach(function (pm) {
      var q = cur.find(function (z) { return z.id === pm.id; });
      if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
    });
    var note = o.note || (u.label + ' executes Ordered Fall Back.');
    if (A.say) A.say(pl(C.p) + ': ' + note);
    if (info && Array.isArray(info.lines)) info.lines.push(note);
    if (info && Array.isArray(info.trails)) {
      info.trails.push({
        uid: u.id,
        label: u.label,
        oldModels: liveMs.map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
        fromCen: uCen,
        toCen: G.cen({ models: picked }),
        note: note
      });
    }
    return true;
  }

  function tryCleanseAction(C, A, unitFilter, opts) {
    var hand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
    if (hand.indexOf('d') < 0 || (!A.cleanse && !A.patchU)) return false;
    var mine = (C.units || []).filter(function (u) {
      return u.p === C.p && u.status === 'placed' && (u.models || []).length;
    });
    var alreadyCleansed = mine.filter(function (u) { return u.cl; }).length;
    if (alreadyCleansed >= 2) return false;

    var o = opts || {};
    var cands = [];
    mine.forEach(function (u) {
      if (u.cl) return;
      var eligIdxs = typeof R.eligibleCleanseObjectives11e === 'function'
        ? R.eligibleCleanseObjectives11e(u, C)
        : [];
      if (!eligIdxs.length) return;
      var okUnit = typeof unitFilter === 'function'
        ? !!unitFilter(u, C)
        : (u.cost <= 185 || unitRole11e(u, C) === 'screen' || !(R.WPof ? R.WPof(u, C) : []).some(function (w) { return w.t === 'r' && R.usable(w) && R.tgts(u, w, C).length > 0; }));
      if (!okUnit) return;
      cands.push({ u: u, oIdx: eligIdxs[0] });
    });

    if (!cands.length) return false;
    cands.sort(function (a, b) { return a.u.cost - b.u.cost; });
    var pick = cands[0];
    var cleaner = pick.u;
    var oIdx = pick.oIdx;
    var canStillShoot = (typeof o.canShootAfter === 'function' && !!o.canShootAfter(cleaner, C)) || cleaner.kt === 'con';

    if (typeof A.cleanse === 'function' && !canStillShoot) {
      A.cleanse(cleaner, oIdx);
    } else if (A.patchU) {
      var rws = (R.WPof ? R.WPof(cleaner, C) : []).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; });
      A.patchU(cleaner.id, function (x) {
        return Object.assign({}, x, {
          cl: true,
          clObj: oIdx,
          cd: canStillShoot ? x.cd : true,
          shot: canStillShoot ? (x.shot || []) : rws
        });
      });
    }
    var nextTotalVp = alreadyCleansed + 1 >= 2 ? 5 : 2;
    var msg = cleaner.label + ' cleanses Objective ' + (oIdx + 1) +
      (canStillShoot ? (o.keepShootNote || ' (may still shoot!)') : ' (Cleanse progress: ' + (alreadyCleansed + 1) + ' objective(s) = ' + nextTotalVp + ' VP).');
    if (A.say && typeof A.cleanse !== 'function') A.say(pl(C.p) + ': ' + msg);
    if (A.aiR) return A.aiR('Cleanse Objective ' + (oIdx + 1), msg);
    return true;
  }

  function allocatePrecisionMelee(u, t, best) {
    if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return false;
    if (!best || !Array.isArray(best.cs)) return false;
    var hit = false;
    best.cs.forEach(function (c) {
      if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
        c.ld = true;
        hit = true;
      }
    });
    return hit;
  }

  function tryCounterOffensive(C, A, opts) {
    var o = opts || {};
    var opp = 1 - C.p;
    if (C.lf !== opp || !R.canS || !R.canS(C.p, 'co', null, C)) return false;
    if ((C.units || []).some(function (z) { return z.cof && !z.fought; })) return false;

    var ffActive = C.ff != null
      ? C.ff
      : (C.units || []).some(function (x) {
          return fst(x, C) && !x.fought && x.status === 'placed' && R.hasM(x, C) && R.engU(x, C).length;
        });

    var waiting = (C.units || []).filter(function (x) {
      if (x.p !== C.p || x.status !== 'placed' || x.fought || x.bs) return false;
      if (!R.hasM(x, C) || !R.engU(x, C).length) return false;
      if (ffActive && fst(x, C)) return false;
      if (typeof o.unitFilter === 'function' && !o.unitFilter(x, C)) return false;
      var cost = R.stratCost11e ? R.stratCost11e(C.p, x.id, 2, C, 'co') : 2;
      return ((C.cp && C.cp[C.p]) || 0) >= cost && R.canS(C.p, 'co', x.id, C);
    });
    if (!waiting.length) return false;

    if (o.requireThreat !== false) {
      var enemyThreatReady = waiting.some(function (x) {
        return (R.engU(x, C) || []).some(function (e) {
          return !e.fought && R.hasM(e, C) && (!ffActive || fst(e, C));
        });
      });
      if (!enemyThreatReady && waiting.length < 2) return false;
    }

    var pick = waiting.sort(function (a, b) { return b.cost - a.cost; })[0];
    var coCost = R.stratCost11e ? R.stratCost11e(C.p, pick.id, 2, C, 'co') : 2;
    if (A.spendCp) A.spendCp(C.p, coCost);
    if (A.useS) A.useS(C.p, 'co', pick.id);
    if (A.patchU) A.patchU(pick.id, function (z) { return Object.assign({}, z, { cof: true }); });
    var msg = 'Spends ' + coCost + ' CP on Counter-Offensive: ' + pick.label + ' interrupts to fight next.';
    if (A.say) A.say(pl(C.p) + ': ' + msg);
    if (o.announce && A.aiR) return A.aiR('Counter-Offensive: ' + pick.label, msg);
    return true;
  }

  function tryEpicChallenge(u, t, best, C, A, opts) {
    if (!u || !t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return false;
    if (!best || !Array.isArray(best.cs) || u.ec || u.bs) return false;
    if (best.cs.some(function (c) { return c && c.w && /\bPREC\b/.test(c.w.kw || ''); })) return false;

    var o = opts || {};
    var eligible = typeof o.unitFilter === 'function'
      ? !!o.unitFilter(u, t, C)
      : (u.ldr ? /Character/i.test(u.ldk || '') : /Character/i.test(u.kw || ''));
    if (!eligible) return false;

    var ecCost = R.stratCost11e ? R.stratCost11e(C.p, u.id, 1, C, 'ec') : 1;
    var curCp = (C.cp && C.cp[C.p]) || 0;
    var minCp = ecCost === 0 ? 0 : Math.max(ecCost, o.minCp != null ? o.minCp : 2);
    if (curCp < minCp || (R.canS && !R.canS(C.p, 'ec', u.id, C))) return false;

    if (ecCost > 0 && A.spendCp) A.spendCp(C.p, ecCost);
    if (A.useS) A.useS(C.p, 'ec', u.id);
    if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ec: true }); });
    best.cs.forEach(function (c) {
      if (c && c.w && (!u.ldr || c.w.own === 'ld')) {
        c.w = Object.assign({}, c.w, { kw: ((c.w.kw || '') + ' PREC').trim() });
        c.ld = true;
      }
    });
    if (A.say) A.say(pl(C.p) + ' spends ' + ecCost + ' CP: Epic Challenge! ' + u.label + ' targets ' + t.ldr + ' directly.');
    return true;
  }

  function isHomeScreenRole(u, C) {
    if (!u) return false;
    if (/Character|Transport|Mounted|Vehicle|Aircraft/i.test(u.kw || '')) return false;
    return unitRole11e(u, C) === 'screen';
  }

  function isUnitOnHomeRow(u, C, cur) {
    if (!u || !(u.models && u.models.length)) return false;
    var B = C.board || { W: 44, H: 60 };
    var mapId = (C.cfg && C.cfg.map) || 'dow';
    return liveModelsOf(u, cur).some(function (q) {
      return ptInDeployZone(mapId, u.p, q.x, q.y, B, 0);
    });
  }

  function ancU(ctx) {
    var C = normCtx(ctx);
    var L = C.units.filter(function (x) {
      if (x.p !== C.p || !(x.models || []).length || /Character|Transport|Aircraft/.test(x.kw || '')) return false;
      return isHomeScreenRole(x, C) || unitRole11e(x, C) === 'artillery';
    });
    if (!L.length) return null;
    var hooks = getHooks(C);
    if (typeof hooks.pickAnchor === 'function') {
      var picked = hooks.pickAnchor(L, C, getActiveProfile(C));
      if (picked && (isHomeScreenRole(picked, C) || unitRole11e(picked, C) === 'artillery')) {
        return picked;
      }
    }
    return L.reduce(function (b, x) { return !b || x.cost < b.cost ? x : b; }, null);
  }

  function dmgOf(v) {
    return ((v && v.models) || []).reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : R.Wof(v, m.j);
      return s + (mx > 1 ? mx - (m.w != null ? m.w : mx) : 0);
    }, 0);
  }

  function bgStartOf(u) { return u.n - (u.ln || 0); }
  function bgAliveOf(u) { return (u.models || []).filter(function (m) { return !m.ld; }).length; }

  function nearOf(x, pred, C, curAll) {
    var altCtx = curAll ? Object.assign({}, C, { all: curAll }) : C;
    return C.units.filter(function (t) {
      return t.p === x.p && t.status === 'placed' && (t.models || []).length && pred(t) && R.edU(x, t, altCtx) <= 3;
    });
  }

  function needT(u, C) {
    if (typeof R.needsBattleshock11e === 'function') return R.needsBattleshock11e(u, C);
    return u.p === C.ap && u.status === 'placed' && !u.tested && !isNaN(R.Ldn(u, C)) && (R.half(u) || u.bs);
  }

  function visT(u, maxR, C) {
    return C.units.filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length &&
        G.los(u, t, C.tNo, C.terrain) &&
        (!maxR || (u.models || []).some(function (m) {
          return (t.models || []).some(function (o) { return G.ed(m, o) <= maxR; });
        }));
    });
  }

  /* ---- Role Classification, Charge Gating & Target Scoring ---- */

  function unitRole11e(u, ctx) {
    if (!u) return 'gunline';
    var kw = u.kw || '';
    var nm = u.name || '';
    if (/Aircraft/i.test(kw)) return 'aircraft';

    if (ctx && ctx.arm && u.p != null && ctx.arm[u.p]) {
      var fac = WH.factions && WH.factions[ctx.arm[u.p].f];
      if (fac && fac.aiRole && fac.aiRole[nm]) return fac.aiRole[nm];
    }

    if (/Artillery/i.test(kw) || (D.ROLE_ARTILLERY_11E && D.ROLE_ARTILLERY_11E.has(nm))) return 'artillery';
    if (/Transport/i.test(kw)) return 'transport';
    if (D.ROLE_SCREEN_11E && D.ROLE_SCREEN_11E.has(nm)) return 'screen';
    if (D.ROLE_GUNLINE_11E && D.ROLE_GUNLINE_11E.has(nm)) return 'gunline';

    var ws = R.WPof ? R.WPof(u, ctx) : (u.wps || (WH.weapons && WH.weapons[nm]) || []);
    var hasRealMelee = ws.some(function (w) {
      return w.t === 'm' && R.usable(w) && !GENERIC_MELEE_RE.test(w.n);
    });
    var hasRanged = ws.some(function (w) { return w.t === 'r' && R.usable(w); });
    if (!hasRealMelee && hasRanged) return 'gunline';
    return hasRanged ? 'hybrid' : 'melee';
  }

  function shouldUnitCharge11e(u, t, ctx) {
    if (!u) return false;
    var role = unitRole11e(u, ctx);
    if (role === 'gunline' || role === 'artillery' || role === 'transport' || role === 'screen' || role === 'aircraft') {
      return false;
    }
    if (t && /Aircraft/i.test(t.kw || '') && !/Fly/i.test(u.kw || '')) return false;
    var ws = R.WPof ? R.WPof(u, ctx) : (u.wps || (WH.weapons && WH.weapons[u.name]) || []);
    if (ws.length && !ws.some(function (w) { return w.t === 'm' && R.usable(w); })) return false;
    if (ctx) {
      var prof = getActiveProfile(ctx, u.p);
      if (prof.charge && prof.charge.chargeWithMeleeOnly && role !== 'melee' && role !== 'hybrid') return false;
    }
    return true;
  }

  function remW(t) {
    return ((t && t.models) || []).reduce(function (s, m) {
      return s + (m.w != null ? m.w : R.Wof(t, m.j));
    }, 0);
  }

  function targetPriorityMult(t, profile) {
    var list = profile && profile.shooting && profile.shooting.targetPriority;
    if (!Array.isArray(list) || !list.length || !t) return 1.0;
    var kw = t.kw || '';
    for (var i = 0; i < list.length; i++) {
      if (new RegExp('\\b' + list[i] + '\\b', 'i').test(kw)) return 1.28 - i * 0.06;
    }
    return 0.95;
  }

  function scoreTarget(c, pre, ctx) {
    var C = normCtx(ctx);
    var a = R.calcAtk(c, C);
    var w = c.w;
    var u = C.units.find(function (x) { return x.id === c.uid; });
    var t = C.units.find(function (x) { return x.id === c.tid; });
    if (!a || !u || !t) return { vi: false, eff: 0, rw: 1, score: 0 };

    if (pre) {
      a = Object.assign({}, a, {
        models: (u.models || [])
          .filter(function (m) { return R.armed(u, m) && (!w.own || !!m.ld === (w.own === 'ld')); })
          .map(function (m) { return { m: m, d: 0, b: 0, mt: 0 }; })
      });
    }

    var profile = getActiveProfile(C, u.p);
    var pH = a.tor ? 1 : R.p6(function (v) { return R.hitOk(v, a, w); });
    var pW = R.p6(function (v) { return R.wndOk(v, a); });
    var tA = a.models.reduce(function (s, x) { return s + R.avg(w.A) + (x.b || 0); }, 0);
    var rw = Math.max(1, remW(t));
    var fn = R.fnpOf(t, false, C);
    var rawExp = R.expA(a, w) * (fn ? (fn - 1) / 6 : 1);
    var eff = Math.min(rw, rawExp);

    var q = pH >= 0.5 && pW >= 0.5;
    var bk = (tA >= 20 || (tA >= 15 && (a.sh > 0 || a.lh || a.rha || a.wra))) && pH >= 0.5 && pW >= 0.33;
    var sp = eff >= 1.5 || eff >= 0.25 * rw;
    var vi = q || bk || sp;

    var onObj = isOnAnyObj(t, C);
    var objMult = (profile.shooting && profile.shooting.focusObjectivesMultiplier != null)
      ? profile.shooting.focusObjectivesMultiplier
      : 3.0 * (profile.objectiveBias || 1.0);
    var ob = onObj ? Math.max(1.2, objMult) : 1;

    var wounded = (t.models || []).length < t.n || (t.models || []).some(function (m) {
      return m.w != null && m.w < (m.mx != null ? m.mx : R.Wof(t, m.j));
    });
    var focusMult = eff >= rw ? 1.65 : (R.half(t) ? 1.35 : (wounded ? 1.18 : 1));
    var avgD = R.avg(w.D) + (a.dm ? 1 : 0);
    var tW = R.Wof(t, 0) || 1;
    var overkillPen = (avgD >= 3 && tW === 1 && (t.models || []).length > 1)
      ? 0.45
      : (rawExp > rw * 1.8 && t.cost < 100 ? 0.65 : 1);

    var role = unitRole11e(u, C);
    var roleMult = (profile.roleWeights && profile.roleWeights[role]) || 1.0;
    var prioMult = c.kind === 'shoot' ? targetPriorityMult(t, profile) : 1.0;

    return {
      vi: vi,
      eff: eff,
      rw: rw,
      score: eff * (vi ? Math.pow(t.cost, 1.35) : 1) * ob * focusMult * overkillPen * roleMult * prioMult * (vi ? 1 : 0.25)
    };
  }

  function chargeLimitFor(u, C, profile) {
    var ch = (profile && profile.charge) || {};
    var rawLim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;
    var lim = ch.maxChargeDist != null ? Math.min(12, rawLim + 1) : rawLim;
    if (u && u.arrivedThisTurn) lim = Math.max(lim, 9.5);
    var hooks = getHooks(C, u ? u.p : C.p);
    if (typeof hooks.chargeLimit === 'function') {
      var custom = hooks.chargeLimit(u, lim, C, profile);
      if (typeof custom === 'number' && !isNaN(custom)) lim = custom;
    }
    if (lim <= 0) return 0;
    return Math.min(12, Math.max(2, lim));
  }

  function chCands(u, ctx) {
    var C = normCtx(ctx);
    if (!shouldUnitCharge11e(u, null, C)) return [];
    var profile = getActiveProfile(C, u.p);
    var lim = chargeLimitFor(u, C, profile);
    if (lim <= 0) return [];
    var meleeWeight = (profile.roleWeights && profile.roleWeights.melee) || 1.0;
    var shPen = R.isShaken && R.isShaken(u, C) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
    var chBonus = mvMod.chargeBonus || 0;

    var decl = R.canDeclareCharge11e
      ? R.canDeclareCharge11e(u, C, { ignoreDeclared: true })
      : {
          ok: true,
          enemyIds: C.units
            .filter(function (t) {
              return t.p !== u.p && t.status === 'placed' && (t.models || []).length && R.edU(u, t, C) <= 12 + 1e-6;
            })
            .map(function (t) { return t.id; })
        };
    if (!decl.ok || !decl.enemyIds || !decl.enemyIds.length) return [];

    var out = [];
    for (var i = 0; i < decl.enemyIds.length; i++) {
      var t = C.units.find(function (z) { return z.id === decl.enemyIds[i]; });
      if (!t || !shouldUnitCharge11e(u, t, C)) continue;
      var baseDist = R.edU(u, t, C);
      if (baseDist > 12 + 1e-6) continue;

      var g = Math.max(2, baseDist + shPen - chBonus);
      if (g > lim + 1e-6) continue;

      var on = isOnAnyObj(t, C);
      var ss = R.WPof(u, C)
        .filter(function (w) { return w.t === 'm' && R.usable(w); })
        .map(function (w) {
          return scoreTarget({ kind: 'melee', uid: u.id, w: w, tid: t.id, by: u.p }, true, C);
        })
        .reduce(function (b, s) { return !b || s.score > b.score ? s : b; }, null) || { score: 0, vi: false };

      var objBoost = on ? (0.85 + 0.35 * (profile.objectiveBias || 1.0)) : 1.0;
      out.push({
        t: t, d: baseDist, baseDist: baseDist, e: 0, wp: 0, g: g,
        needRoll: Math.max(2, Math.ceil(g)), on: on, vi: ss.vi,
        cs: (ss.score * meleeWeight * objBoost) / Math.max(2, g)
      });
    }
    return out;
  }

  function landsOnObj(u, move, obj, terrain) {
    if (!move || !obj) return false;
    return (u.models || []).some(function (m) {
      return M.objIn(Object.assign({}, m, { x: m.x + move.dx, y: m.y + move.dy }), obj, terrain);
    });
  }

  function aiChargePick(u, ctx) {
    var C = normCtx(ctx);
    if (!shouldUnitCharge11e(u, null, C)) return null;
    var profile = getActiveProfile(C, u.p);
    var lim = chargeLimitFor(u, C, profile);
    var m = chCands(u, C);
    if (!m.length) return null;

    var held = heldObjectiveOf(u, C);
    if (held && !hasBackupOnObj(u, held.obj, C)) {
      m = m.filter(function (x) {
        return (x.t.models || []).some(function (em) {
          return M.objIn(em, held.obj, C.terrain) || G.dist(em, held.obj) <= 6;
        });
      });
      if (!m.length) return null;
    }

    var v = m.filter(function (x) { return x.vi; });
    if (v.length) return v.slice().sort(function (a, b) { return b.cs - a.cs; })[0];

    var onObjTgt = m.filter(function (x) { return x.on; }).sort(function (a, b) { return b.cs - a.cs; })[0];
    if (onObjTgt) return onObjTgt;

    var closeCap = Math.min(lim, 7);
    return m.filter(function (x) { return x.g <= closeCap; })
      .sort(function (a, b) { return a.g - b.g || b.cs - a.cs; })[0] || null;
  }

  /* ---- Deployment & Transport Loading ---- */

  function aiLoad(u, t, C, profile) {
    var a = ancU(C);
    if (a && a.id === u.id) return false;

    var fid = C.arm && C.arm[u.p] && C.arm[u.p].f;
    var facHooks = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    if (facHooks && typeof facHooks.canEmbark === 'function' && !facHooks.canEmbark(u, t, C)) return false;

    var hooks = getHooks(C, u.p);
    if (typeof hooks.canEmbark === 'function') {
      var res = hooks.canEmbark(u, t, C, profile);
      if (typeof res === 'boolean') return res;
    }

    var pairs = profile && profile.deploy && profile.deploy.transportPairs;
    if (pairs && Array.isArray(pairs[t.name])) {
      return pairs[t.name].indexOf(u.name) >= 0 || (u.ldr && pairs[t.name].indexOf(u.ldr) >= 0);
    }
    return true;
  }

  function aiAssign(ctx) {
    var C = normCtx(ctx);
    var profile = getActiveProfile(C);
    var m = {}, used = {}, capMap = D.CAP || {};

    C.units.filter(function (t) { return t.p === C.p && /Transport/.test(t.kw || ''); })
      .forEach(function (t) { used[t.id] = 0; });

    C.units
      .filter(function (u) {
        return u.p === C.p && /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '') &&
          !(R.hasDeepStrike11e && R.hasDeepStrike11e(u, C)) && u.status === 'pending';
      })
      .forEach(function (u) {
        var slotOf = function (tr) { return R.transportSlots11e ? R.transportSlots11e(u, tr, C) : (u.models || []).length; };
        var t = C.units.find(function (tr) {
          return tr.p === C.p && /Transport/.test(tr.kw || '') &&
            used[tr.id] + slotOf(tr) <= (capMap[tr.name] || 0) &&
            aiLoad(u, tr, C, profile);
        });
        if (t) { m[u.id] = t.id; used[t.id] += slotOf(t); }
      });
    return m;
  }

  function aiAncA(u, x0, y0, x1, y1, C) {
    var a = ancU(C);
    if (!a || a.id !== u.id) return null;
    var h = homeObj(C);
    return h ? clampZ(h, x0, y0, x1, y1, C, u.p) : null;
  }

  function aiRuinA(u, x0, y0, x1, y1, C, profile) {
    var ruins = C.terrain.ruin || [];
    if (!ruins.length) return null;
    var prefList = (profile && profile.deploy && profile.deploy.preferRuinsFor) || null;
    var wantsRuin = !!(prefList && prefList.indexOf(u.name) >= 0);
    if (!wantsRuin && (profile.stageInCover || 1) >= 1.15 && unitRole11e(u, C) === 'gunline' && /Infantry/.test(u.kw || '')) {
      wantsRuin = true;
    }
    if (!wantsRuin) return null;

    var gunCnt = (C.units || []).filter(function (z) {
      return z.p === u.p && z.status === 'placed' && unitRole11e(z, C) === 'gunline';
    }).length;
    var wantLat = BACKLINE_LANES_01[gunCnt % BACKLINE_LANES_01.length];
    return pickDeployPointInZone(u, C, {
      depth01: 0.65,
      lat01: wantLat,
      preferRuin: true,
      coverWeight: 24.0
    });
  }

  /* ---- Cover-Hugging Column & Shadow Cluster Formation Placer (Replaces Rigid 5x2 Lines) ---- */

  var CLUSTER_RING_DIRS = (function () {
    var arr = [];
    for (var k = 0; k < 12; k++) {
      var th = (k * Math.PI) / 6.0;
      arr.push({ ux: Math.cos(th), uy: Math.sin(th) });
    }
    return arr;
  })();

  function layoutUnitInCover11e(u, anchor, C, oth, opts) {
    var o = opts || {};
    var models = u && u.models;
    var n = models ? models.length : 0;
    if (!n) return null;

    var p = u.p != null ? u.p : C.p;
    var B = C.board || { W: 44, H: 60 };
    var T = C.terrain || {};
    var mapId = (C.cfg && C.cfg.map) || 'dow';
    var customX = o.customX || null;
    var isHomeAnc = !!o.isHomeAnc;
    var homeTarget = isHomeAnc ? homeObj(C) : null;
    var zf = zoneFrameOf(C, p);
    var expFn = o.expFn || makeDeployExposureFn(C, p);
    var placedCens = placedFriendlyCentroids(C, p, u.id);
    var isCoverInf = /Infantry|Beast|Swarm/i.test(u.kw || '');
    var anc = anchor || { x: zf.cx, y: zf.cy };

    var legalAt = function (mTpl, x, y, ang) {
      var rad = mTpl.r != null ? mTpl.r : (G.baseR ? G.baseR(u.kw || '') : 0.55);
      var rectM = G.isR && G.isR(mTpl);
      var S = rectM
        ? { x: x, y: y, r: rad, l: mTpl.l, bw: mTpl.bw, a: ang != null ? ang : (mTpl.a || 0) }
        : { x: x, y: y, r: rad };
      if (customX && typeof customX.pm === 'function') {
        if (!customX.pm(S)) return null;
      } else if (G.okPos && G.okPos(mapId, p, x, y, oth, undefined, rad, u.kw || '', rectM ? S : mTpl, B, T)) {
        return null;
      }
      return S;
    };

    // 1. Single-model units (Vehicles, Monsters, Walkers, Solo Characters):
    //    Scan deployment zone (or infiltration box) & test 0° and 90° hull orientations to tuck behind L-walls!
    if (n === 1) {
      var m0 = models[0];
      var rect0 = G.isR && G.isR(m0);
      var angles = rect0 ? [m0.a || 0, ((m0.a || 0) + 90) % 360] : [m0.a || 0];
      var bounds = customX ? customX.rect : (M.zoneRect ? M.zoneRect(mapId, p, B) : [0, 0, B.W, B.H]);
      var step1 = customX ? 1.0 : 0.5;
      var best1 = null, bestSc1 = 1e9;

      for (var sx = Math.ceil(bounds[0] * 2) / 2; sx <= bounds[2] + 1e-6; sx += step1) {
        for (var sy = Math.ceil(bounds[1] * 2) / 2; sy <= bounds[3] + 1e-6; sy += step1) {
          if (!customX && !ptInDeployZone(mapId, p, sx, sy, B, 0.4)) continue;
          for (var ai0 = 0; ai0 < angles.length; ai0++) {
            var cand1 = legalAt(m0, sx, sy, angles[ai0]);
            if (!cand1) continue;
            if (isHomeAnc && homeTarget && M.objIn && !M.objIn(cand1, homeTarget, T)) continue;
            var exp1 = expFn.modelExp(cand1, zf);
            var dAnc1 = Math.hypot(sx - anc.x, sy - anc.y);
            var inR1 = isCoverInf && G.inRuin && G.inRuin(cand1, T);
            var sc1 = exp1 * 28.0 + dAnc1 * (customX ? 0.65 : 0.34) - (inR1 ? 2.2 : 0);
            for (var cj = 0; cj < placedCens.length; cj++) {
              var df1 = Math.hypot(sx - placedCens[cj].x, sy - placedCens[cj].y);
              if (df1 < 6.5) sc1 += (6.5 - df1) * 1.35;
            }
            if (sc1 < bestSc1) {
              bestSc1 = sc1;
              best1 = [cand1];
            }
          }
        }
      }
      if (best1 && (!customX || !customX.ok || customX.ok(best1))) return best1;
    }

    // 2. Multi-model squads (Infantry, Mounted, Beasts, Walkers, Attached Leaders):
    //    Grow organic cover-shadow columns/clusters model-by-model so squads snake behind L-walls instead of 5x2 lines!
    if (n >= 2) {
      var boundsM = customX ? customX.rect : (M.zoneRect ? M.zoneRect(mapId, p, B) : [0, 0, B.W, B.H]);
      var seedStep = customX ? 1.5 : 1.0;
      var seeds = [];
      for (var gx = Math.ceil(boundsM[0]); gx <= boundsM[2] + 1e-6; gx += seedStep) {
        for (var gy = Math.ceil(boundsM[1]); gy <= boundsM[3] + 1e-6; gy += seedStep) {
          if (!customX && !ptInDeployZone(mapId, p, gx, gy, B, 0.5)) continue;
          var s0 = legalAt(models[0], gx, gy, models[0].a || 0);
          if (!s0) continue;
          if (isHomeAnc && homeTarget && M.objIn && !M.objIn(s0, homeTarget, T)) continue;
          var e0 = expFn.ptExp(gx, gy);
          var dA0 = Math.hypot(gx - anc.x, gy - anc.y);
          var inR0 = isCoverInf && G.inRuin && G.inRuin(s0, T);
          var rep0 = 0;
          for (var rj = 0; rj < placedCens.length; rj++) {
            var dFr0 = Math.hypot(gx - placedCens[rj].x, gy - placedCens[rj].y);
            if (dFr0 < 8.0) rep0 += (8.0 - dFr0) * 1.5;
          }
          seeds.push({ x: gx, y: gy, s0: s0, sc: e0 * 24.0 + dA0 * (customX ? 0.70 : 0.40) - (inR0 ? 2.4 : 0) + rep0 });
        }
      }
      seeds.sort(function (a, b) { return a.sc - b.sc; });

      var needNb = n >= 7 ? 2 : 1;
      var maxSeeds = Math.min(14, seeds.length);
      var bestCluster = null, bestClusterSc = 1e9;

      for (var si = 0; si < maxSeeds; si++) {
        var cluster = [seeds[si].s0];
        var failed = false;

        for (var mi = 1; mi < n; mi++) {
          var mCur = models[mi];
          var rCur = mCur.r != null ? mCur.r : 0.55;
          var rectCur = G.isR && G.isR(mCur);
          var bestCand = null, bestCandSc = 1e9;
          var tried = {};

          for (var pi = 0; pi < cluster.length; pi++) {
            var pm = cluster[pi];
            var baseStep = rectCur
              ? (Math.max(mCur.l || 2, mCur.bw || 1.5) + (pm.r || 0.7) + 0.2)
              : (rCur + (pm.r || 0.55) + 0.12);
            var mults = [1.0, 1.35];
            for (var rmi = 0; rmi < mults.length; rmi++) {
              var dr = baseStep * mults[rmi];
              for (var di = 0; di < CLUSTER_RING_DIRS.length; di++) {
                var dir = CLUSTER_RING_DIRS[di];
                var cx = Math.round((pm.x + dir.ux * dr) * 2) / 2;
                var cy = Math.round((pm.y + dir.uy * dr) * 2) / 2;
                var cKey = cx + ',' + cy;
                if (tried[cKey]) continue;
                tried[cKey] = true;

                var candM = legalAt(mCur, cx, cy, mCur.a || 0);
                if (!candM) continue;

                // Check no overlap with placed squadmates, 11e <=9" max span, and 2" coherency links
                var overlapsOwn = false;
                var spanBad = false;
                var nbs = 0;
                for (var ci = 0; ci < cluster.length; ci++) {
                  var cm = cluster[ci];
                  if (G.ovl ? G.ovl(candM, cm) : (Math.hypot(cx - cm.x, cy - cm.y) < rCur + (cm.r || 0.55) + 0.03)) {
                    overlapsOwn = true;
                    break;
                  }
                  var edOwn = G.ed ? G.ed(candM, cm) : (Math.hypot(cx - cm.x, cy - cm.y) - rCur - (cm.r || 0.55));
                  if (edOwn > 8.95) { spanBad = true; break; }
                  if (edOwn <= 1.95) nbs++;
                }
                if (overlapsOwn || spanBad || nbs < Math.min(needNb, cluster.length)) continue;

                var expM = expFn.modelExp(candM, zf);
                var inRM = isCoverInf && G.inRuin && G.inRuin(candM, T);
                var inCM = !inRM && isCoverInf && G.inCr && G.inCr(candM, T);
                var dAncM = Math.hypot(cx - anc.x, cy - anc.y);
                // Slight bias for growing deeper behind cover (column) rather than spilling sideways past cover edges
                var relFwd = (cx - seeds[si].x) * zf.fx + (cy - seeds[si].y) * zf.fy;
                var relLat = Math.abs((cx - seeds[si].x) * zf.lx + (cy - seeds[si].y) * zf.ly);
                var columnBias = relLat * 0.22 + Math.max(0, relFwd) * 0.15;

                var cSc = expM * 24.0
                  - (inRM ? 2.4 : (inCM ? 1.0 : 0))
                  - Math.min(3, nbs) * 0.85
                  + dAncM * 0.38
                  + columnBias;
                if (cSc < bestCandSc) {
                  bestCandSc = cSc;
                  bestCand = candM;
                }
              }
            }
          }
          if (!bestCand) { failed = true; break; }
          cluster.push(bestCand);
        }

        if (failed) continue;
        if (G.coh && !G.coh(cluster).ok) continue;
        if (customX && customX.ok && !customX.ok(cluster)) continue;

        var sumExp = 0, sumX = 0, sumY = 0;
        for (var ei = 0; ei < cluster.length; ei++) {
          sumExp += expFn.modelExp(cluster[ei], zf);
          sumX += cluster[ei].x;
          sumY += cluster[ei].y;
        }
        var avgExp = sumExp / n;
        var cenX = sumX / n, cenY = sumY / n;
        var totSc = avgExp * 28.0 + Math.hypot(cenX - anc.x, cenY - anc.y) * (customX ? 0.65 : 0.32);
        for (var pj = 0; pj < placedCens.length; pj++) {
          var dCl = Math.hypot(cenX - placedCens[pj].x, cenY - placedCens[pj].y);
          if (dCl < 8.5) totSc += (8.5 - dCl) * 1.45;
        }
        if (totSc < bestClusterSc) {
          bestClusterSc = totSc;
          bestCluster = cluster;
          // Early exit if completely hidden (0% exposure) right near target anchor
          if (avgExp === 0 && Math.hypot(cenX - anc.x, cenY - anc.y) <= 4.5) break;
        }
      }

      if (bestCluster) return bestCluster;
    }

    // Guaranteed fallback to standard rectangular grid autoLayout
    return G.autoLayout(mapId, p, n, oth, customX || undefined, models[0].r, u.kw, anc, models[0], B, T);
  }

  function deployRoleOf(x, C, profile) {
    var dep = (profile && profile.deploy) || {};
    if (Array.isArray(dep.reservesUnits) && dep.reservesUnits.indexOf(x.name) >= 0) return 'res';
    if (Array.isArray(dep.backlineUnits) && dep.backlineUnits.indexOf(x.name) >= 0) return 'back';
    if (Array.isArray(dep.screenUnits) && dep.screenUnits.indexOf(x.name) >= 0) return 'scr';
    if (Array.isArray(dep.forwardUnits) && dep.forwardUnits.indexOf(x.name) >= 0) return 'fwd';
    if (R.hasDeepStrike11e && R.hasDeepStrike11e(x, C)) return 'res';
    var uRole = unitRole11e(x, C);
    if (uRole === 'artillery' || uRole === 'gunline' || /Artillery|Heavy/.test(x.kw || '')) return 'back';
    return uRole === 'screen' ? 'scr' : 'fwd';
  }

  function aiDeclareReserves(ctx, lqMap) {
    var C = normCtx(ctx);
    var p = 1;
    var sideCtx = Object.assign({}, C, { p: p });
    var profile = getActiveProfile(sideCtx);
    var anc = ancU(sideCtx);
    var lq = lqMap || {};
    var out = {};
    var sideUnits = C.units.filter(function (u) { return u.p === p; });
    var usedPts = 0;
    var resCapPts = Math.floor(((C.cfg && +C.cfg.points) || 1000) * 0.35);
    var hardCapPts = Math.floor(((C.cfg && +C.cfg.points) || 1000) * 0.50);

    sideUnits.forEach(function (u) {
      if (/Aircraft/i.test(u.kw || '') || u.status === 'reserves') {
        out[u.id] = true;
        usedPts += (u.cost || 0);
      }
    });

    var nonEmbarked = sideUnits.filter(function (u) { return !lq[u.id] && !out[u.id] && !/Fortification/i.test(u.kw || ''); });
    var maxResUnits = Math.max(1, Math.floor(nonEmbarked.length * 0.4));
    var resCnt = Object.keys(out).length;

    nonEmbarked.forEach(function (u) {
      if (resCnt >= maxResUnits) return;
      if (anc && anc.id === u.id) return;
      if (R.hasInfiltrators11e && R.hasInfiltrators11e(u)) return;
      var hasCargo = sideUnits.some(function (c) { return lq[c.id] === u.id; });
      if (hasCargo && /Transport/i.test(u.kw || '')) return;
      var hasDS = !!(R.hasDeepStrike11e && R.hasDeepStrike11e(u, sideCtx));
      var role = deployRoleOf(u, sideCtx, profile);
      if (!hasDS && role !== 'res') return;
      var addCost = (u.cost || 0);
      if (usedPts + addCost <= Math.min(resCapPts, hardCapPts)) {
        out[u.id] = true;
        usedPts += addCost;
        resCnt += 1;
      }
    });
    return out;
  }

  function aiDeployStep(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var pend = C.units.filter(function (u) { return u.p === C.p && u.status === 'pending'; });
    if (!pend.length) return false;

    var inf = function (x) { return /Infantry/.test(x.kw || '') && !/Mounted/.test(x.kw || ''); };
    var anc = ancU(C);
    // Deploy Transports first (so cargo can embark), then Home Objective Anchor, then Infantry, then Vehicles/Monsters
    var u = pend.find(function (x) { return (x.kw || '').indexOf('Transport') >= 0; }) ||
      (anc && pend.find(function (x) { return x.id === anc.id; })) ||
      pend.find(inf) || pend[0];

    var capMap = D.CAP || {};
    var slotsIn = function (c, t) { return R.transportSlots11e ? R.transportSlots11e(c, t, C) : (c.models || []).length; };
    var room = function (t) {
      return (capMap[t.name] || 0) - C.units
        .filter(function (c) { return c.inT === t.id && c.status === 'embarked'; })
        .reduce(function (s, c) { return s + slotsIn(c, t); }, 0);
    };

    var role = function (x) { return deployRoleOf(x, C, profile); };
    var rr = function (x) {
      var r = role(x);
      if (r !== 'res') return r;
      var uRole = unitRole11e(x, C);
      return (uRole === 'melee' || uRole === 'hybrid') ? 'fwd' : 'scr';
    };

    var used = C.units
      .filter(function (x) {
        return x.p === C.p && (x.status === 'reserves' ||
          (x.status === 'embarked' && C.units.some(function (t) { return t.id === x.inT && t.status === 'reserves'; })));
      })
      .reduce(function (s, c) { return s + c.cost; }, 0);
    var uCargoCost = C.units
      .filter(function (c) { return c.inT === u.id && c.status === 'embarked'; })
      .reduce(function (s, c) { return s + c.cost; }, 0);
    var hasDS = !!(R.hasDeepStrike11e && R.hasDeepStrike11e(u, C));
    var hasInfil = !!(R.hasInfiltrators11e && R.hasInfiltrators11e(u));
    var isHomeAnc = !!(anc && anc.id === u.id);
    // Keep at least half the army on the board & never banish Infiltrators or the Home Anchor to Reserves
    var placedCount = C.units.filter(function (x) { return x.p === C.p && x.status === 'placed'; }).length;
    var resCount = C.units.filter(function (x) { return x.p === C.p && x.status === 'reserves'; }).length;
    var resCapPts = C.cfg.points * 0.35;
    var ds = !ctx.formationsLocked && !isHomeAnc && !hasInfil && (hasDS || role(u) === 'res') &&
      used + u.cost + uCargoCost <= resCapPts && resCount < Math.max(2, placedCount + 1);

    var tr = !ds && !isHomeAnc && !hasInfil && inf(u)
      ? C.units.find(function (t) {
          return t.p === C.p && t.status === 'placed' && (t.kw || '').indexOf('Transport') >= 0 &&
            room(t) >= slotsIn(u, t) && aiLoad(u, t, C, profile);
        })
      : null;

    var us, txt;
    if (ds) {
      us = C.units.map(function (x) {
        return x.id === u.id
          ? Object.assign({}, x, { status: 'reserves', models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) })
          : x;
      });
      txt = u.label + (hasDS ? ' has Deep Strike and' : '') + ' is held in Strategic Reserves (' + (used + u.cost) + ' of ' + (C.cfg.points * 0.50) + ' pts allowed).';
    } else if (tr) {
      us = C.units.map(function (x) {
        return x.id === u.id
          ? Object.assign({}, x, { status: 'embarked', inT: tr.id, models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) })
          : x;
      });
      txt = u.label + ' is deployed embarked in ' + tr.label + ' (removed from the grid).';
    } else {
      var rl = rr(u);
      var k = C.units.filter(function (x) { return x.p === C.p && x.status === 'placed' && rr(x) === rl; }).length;
      var zr = M.zoneRect(C.cfg.map, C.p, C.board);
      var zx0 = zr[0], zy0 = zr[1], zx1 = zr[2], zy1 = zr[3];
      var rect = { x0: zx0, y0: zy0, x1: zx1, y1: zy1 };
      var oth = C.all.filter(function (m) { return m.id.indexOf(u.id) !== 0; });
      var otherCtx = Object.assign({}, C, { all: oth });

      var t = null;
      var infilDeployed = false;

      var expFnStep = makeDeployExposureFn(C, C.p);

      // 11e Infiltrators (24.20): scout onto flank No Man's Land objectives / cover shadows (>8" from enemy DZ & models)
      if (hasInfil && !isHomeAnc && R.okPos11e) {
        var infilCount = C.units.filter(function (x) {
          return x.p === C.p && x.status === 'placed' && R.hasInfiltrators11e && R.hasInfiltrators11e(x);
        }).length;
        var flankMids = mids(C);
        var infilTgt = flankMids[infilCount % Math.max(1, flankMids.length)] || { x: C.board.W / 2, y: C.board.H / 2 };
        var infilX = {
          rect: [1, 1, C.board.W - 1, C.board.H - 1],
          pm: function (q) {
            var qRad = q.r != null ? q.r : u.models[0].r;
            return !R.okPos11e(C.cfg.map, C.p, q.x, q.y, otherCtx, undefined, qRad, u.kw, q, u);
          }
        };
        t = layoutUnitInCover11e(u, infilTgt, C, oth, { customX: infilX, expFn: expFnStep });
        if (t) infilDeployed = true;
      }

      if (!t) {
        var defaultAnchor = rl === 'fwd'
          ? forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 })
          : rl === 'scr'
            ? pickDeployPointInZone(u, C, {
                depth01: 0.78,
                lat01: SCREEN_LANES_01[k % SCREEN_LANES_01.length],
                preferRuin: inf(u),
                expFn: expFnStep
              })
            : backlineSlotAnchor(u, rect, C, null, {});

        var hookAnchor = typeof hooks.deployAnchor === 'function' ? hooks.deployAnchor(u, rect, C, profile) : null;
        if (hookAnchor) hookAnchor = clampZ(hookAnchor, zx0, zy0, zx1, zy1, C, C.p);
        var ancAnchor = aiAncA(u, zx0, zy0, zx1, zy1, C);
        var ruinAnchor = !hookAnchor ? aiRuinA(u, zx0, zy0, zx1, zy1, C, profile) : null;
        var anchor = ancAnchor || hookAnchor || ruinAnchor || defaultAnchor;

        t = layoutUnitInCover11e(u, anchor, C, oth, { isHomeAnc: isHomeAnc, expFn: expFnStep });
      }

      us = C.units.map(function (x) {
        if (x.id !== u.id) return x;
        return t
          ? Object.assign({}, x, {
              status: 'placed',
              models: x.models.map(function (m, i) {
                return Object.assign({}, m, {
                  placed: true,
                  x: t[i].x,
                  y: t[i].y,
                  a: t[i].a != null ? t[i].a : m.a
                });
              })
            })
          : Object.assign({}, x, { status: 'reserves', models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) });
      });
      txt = t
        ? (infilDeployed
            ? u.label + ' infiltrates into No Man’s Land (>8" from enemy zone & models).'
            : isHomeAnc
              ? u.label + ' anchors the Home Objective (' + profile.label + ').'
              : u.label + ' is deployed on the ' + (rl === 'fwd' ? 'forward line' : rl === 'scr' ? 'flank screen' : 'backline') + ' of its deployment zone (' + profile.label + ').')
        : u.label + ' is held in Reserves.';
    }

    if (A.setUnits) A.setUnits(us);
    if (A.say) A.say(pl(C.p) + ' (AI): ' + txt);
    if (A.advance) A.advance(us, C.p);
    if (A.aiR) return A.aiR(pl(C.p) + ' (AI) deployment', txt);
    return true;
  }

  /* ---- Command Phase ---- */

  function aiCmd(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var E = C.all.filter(function (o) { return o.placed !== false && o.p !== C.p; });
    var mine = C.units.filter(function (u) { return u.p === C.p && u.status === 'placed'; });
    var nearE = function (u) { return minEnemyDist(u, C); };
    var lines = [], dice = [];

    C.units.filter(function (u) { return needT(u, C); }).forEach(function (t) {
      if (!A.bsRoll) return;
      var r = A.bsRoll(t);
      var dArr = r.dice || (r.c != null ? [r.a, r.b, r.c] : [r.a, r.b]);
      var dTot = r.tot != null ? r.tot : dArr.reduce(function (s, v) { return s + v; }, 0);
      dice.push({ l: 'Battleshock ' + dArr.length + 'D6' + (dArr.length >= 3 ? ' (Synapse)' : '') + ': ' + t.label, v: dArr, ok: r.pass });
      lines.push(
        'Battleshock test: ' + t.label + ' (strength ' + R.strength(t) + ', Ld ' + R.Ldn(t, C) + '+) rolled ' +
        dArr.join(' + ') + (r.mod ? ' ' + (r.mod > 0 ? '+' : '\u2212') + ' ' + Math.abs(r.mod) : '') +
        ' = ' + dTot + '. ' + (r.pass ? 'Passed: not Battleshocked.' : 'Failed: Battleshocked (0 Objective Control).')
      );
    });

    if (typeof hooks.onCommand === 'function') {
      var cmdRes = hooks.onCommand(C, A, { lines: lines, dice: dice, mine: mine, enemies: E, nearE: nearE, profile: profile });
      if (cmdRes && Array.isArray(cmdRes.lines)) lines.push.apply(lines, cmdRes.lines);
      if (cmdRes && Array.isArray(cmdRes.dice)) dice.push.apply(dice, cmdRes.dice);
    }

    if (!lines.length) return 'done';
    if (A.aiR) return A.aiR(pl(C.p) + ' (AI): Command Phase Summary', lines, dice, 'next');
    return true;
  }

  /* ---- Movement Phase, Cover Staging & 11e Reinforcements Step ---- */

  function aiStage(u, fk, ids, c0, Q, lim, cur, E, ctx, profile) {
    var C = normCtx(ctx);
    var P = profile || getActiveProfile(C, u.p);
    var coverScale = P.stageInCover != null ? P.stageInCover : 1.0;
    if (coverScale <= 0) return null;

    var curCtx = Object.assign({}, C, { all: cur });
    var mx = R.maxMv(fk, curCtx);
    var startT = Math.min(mx, lim);
    if (startT < 0.5) return null;

    var b = null;
    var baseAngle = Math.atan2(Q.y - c0.y, Q.x - c0.x);
    var angles = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1];
    var stepSize = startT > 3 ? 1.0 : 0.5;

    for (var t = startT; t >= 0.5; t -= stepSize) {
      for (var ai = 0; ai < angles.length; ai++) {
        var th = baseAngle + angles[ai];
        var dx = Math.cos(th) * t, dy = Math.sin(th) * t;
        var p = { x: c0.x + dx, y: c0.y + dy };
        var inR = G.inRuin(p, C.terrain);
        var distQ = G.dist(p, Q);
        var bestPossibleDelta = inR ? (-6 * coverScale) : 0;
        if (b && (distQ + bestPossibleDelta) >= b.s - 1e-6) continue;

        var hidden15 = inR && E.every(function (e) { return G.dist(p, e) > 15.7; });
        var coverDelta = hidden15
          ? (-6 * coverScale)
          : (inR ? 0 : (E.some(function (e) { return G.dist(p, e) <= 30 && G.ptLos(p, e, p, e, C.terrain); }) ? (12 * coverScale) : 0));

        var s = distQ + coverDelta;
        if (b && s >= b.s - 1e-6) continue;
        if (R.moveCheck(ids, dx, dy, fk, curCtx)) continue;
        b = { s: s, dx: dx, dy: dy, t: t, fk: fk, pv: 0, mx: mx };
      }
    }
    return b;
  }

  function aiArr(ctx, actions, liveCur, outLines) {
    var C = normCtx(ctx);
    var A = actions || {};
    if (C.bt.round < 2 || !A.arrive) return;
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var curList = Array.isArray(liveCur) ? liveCur : C.all.map(function (m) { return Object.assign({}, m); });
    var resUnits = C.units.filter(function (x) { return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo; });
    if (!resUnits.length) return;

    if (typeof hooks.reservesOrder === 'function') {
      var orderedRes = hooks.reservesOrder(resUnits.slice(), C, profile);
      if (Array.isArray(orderedRes) && orderedRes.length === resUnits.length) resUnits = orderedRes;
    }

    var liveTerrain = Object.assign({}, C.terrain, {
      tunnel: Array.isArray(C.terrain && C.terrain.tunnel) ? C.terrain.tunnel.slice() : []
    });

    var cc0 = ctrlOf(C);
    var objs = liveTerrain.obj || [];
    var tg = C.units.find(function (t) {
      return t.p !== C.p && t.status === 'placed' && (t.models || []).length && /Vehicle|Character/.test(t.kw || '');
    });
    var openMid = mids(C).find(function (ob) {
      var idx = objs.indexOf(ob);
      return idx >= 0 && cc0[idx] && cc0[idx].h !== C.p;
    });
    var defaultAnchor = openMid || (tg ? G.cen(tg) : objs[0]) || { x: C.board.W / 2, y: C.board.H / 2 };

    resUnits.forEach(function (u) {
      if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });
      var arrCtx = Object.assign({}, C, { all: curList, terrain: liveTerrain });
      var uAnchor = (typeof hooks.reservesAnchor === 'function'
        ? hooks.reservesAnchor(u, arrCtx, curList, profile, defaultAnchor)
        : null) || (/Aircraft/i.test(u.kw || '') ? { x: C.board.W / 2, y: C.p === 1 ? C.board.H - 4 : 4 } : defaultAnchor);

      var tryLayout = function (useExtraFilter) {
        return G.autoLayout(
          null, C.p, u.models.length, curList,
          {
            rect: [0, 0, C.board.W, C.board.H],
            pm: function (q) {
              if (R.resOk(q.x, q.y, u, arrCtx)) return false;
              if (useExtraFilter && typeof hooks.reservesPointOk === 'function') {
                return !!hooks.reservesPointOk(q, u, arrCtx, curList);
              }
              return true;
            },
            ok: function (pts) { return !R.formationResOk11e || R.formationResOk11e(pts, u, arrCtx); }
          },
          u.models[0].r, u.kw, uAnchor, u.models[0], C.board, liveTerrain
        );
      };

      var usedPointFilter = false;
      var t = null;
      if (typeof hooks.reservesPointOk === 'function') {
        t = tryLayout(true);
        if (t) usedPointFilter = true;
      }
      if (!t) t = tryLayout(false);

      if (t) {
        var viaTunnel = !!(R.hasFriendlyTunnelAt11e && R.hasFriendlyTunnelAt11e(t[0].x, t[0].y, u, arrCtx));
        var placedModels = u.models.map(function (m, i) {
          return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y });
        });
        A.arrive(u, placedModels);
        placedModels.forEach(function (pm) {
          var q = curList.find(function (z) { return z.id === pm.id; });
          if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
          else curList.push(Object.assign({}, pm, { p: u.p }));
        });
        if (!u.js && R.placeTunnelMarker11e) {
          var postArrCtx = Object.assign({}, arrCtx, { all: curList, terrain: liveTerrain });
          var newTun = R.placeTunnelMarker11e(u, placedModels, postArrCtx);
          if (newTun && !liveTerrain.tunnel.some(function (et) { return et.id === newTun.id; })) {
            liveTerrain = Object.assign({}, liveTerrain, { tunnel: liveTerrain.tunnel.concat([newTun]) });
          }
        }
        if (A.setOv) A.setOv(u.id);
        if (Array.isArray(outLines)) {
          var customNote = typeof hooks.reservesArriveNote === 'function'
            ? hooks.reservesArriveNote(u, viaTunnel, usedPointFilter, arrCtx)
            : '';
          outLines.push(
            customNote || ('Reserves arrival: ' + u.label + (viaTunnel
              ? ' emerges from a Subterranean Tunnel Marker (>6" from enemies)!'
              : ' arrives on the battlefield (>8" from all enemies).'))
          );
        }
      }
    });
  }

  function aiMove(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var mvCfg = profile.movement || {};
    var tn = C.bt.round * 2 + C.bt.idx;
    var E = C.all.filter(function (o) { return o.placed !== false && o.p !== C.p; });
    var nd = function (pt, L) { return Math.min.apply(null, L.map(function (o) { return G.dist(pt, o); })); };
    var cur = C.all.map(function (m) { return Object.assign({}, m); });
    var lines = [], dice = [], trails = [];
    var done = new Set(), movedT = new Set(), movedType = {}, last = null;
    var objs = C.terrain.obj || [], fdeck = D.FDECK || {};

    var curById = new Map();
    cur.forEach(function (z) { curById.set(z.id, z); });
    var ccCached = ctrlOf(C);
    var setCur = function (id, x, y) {
      var q = curById.get(id);
      if (q) { q.x = x; q.y = y; q.placed = true; }
    };

    var preDisembarked = [];

    var dis = function (late) {
      C.units
        .filter(function (x) {
          return x.p === C.p && x.status === 'embarked' && x.dt !== tn && !x.ed && !done.has(x.id);
        })
        .forEach(function (c) {
          var tr = C.units.find(function (x) { return x.id === c.inT; });
          if (!tr || tr.status !== 'placed' || (tr.mv && !tr.mv.locked)) return;
          if (late) {
            if (!movedT.has(tr.id)) return;
            tr = Object.assign({}, tr, {
              models: tr.models.map(function (m) { return Object.assign({}, m, curById.get(m.id) || m); }),
              mv: { locked: true, moved: true, type: movedType[tr.id] }
            });
          } else if (movedT.has(tr.id)) return;

          var disCtx = Object.assign({}, C, { all: cur });
          var disMode = R.disMode11e ? R.disMode11e(tr, false, disCtx, c) : (tr.mv && tr.mv.moved ? 'Rapid Disembark' : 'Tactical Disembark');
          var shockDis = disMode === 'Shock Disembark';
          if (tr.mv && (tr.mv.type === 'Fall Back' || (tr.mv.type === 'Advance' && !shockDis))) return;

          var mvd = !!(tr.mv && tr.mv.moved);
          var T0 = tr.models[0];
          var en = E.length ? Math.min.apply(null, E.map(function (e) { return G.ed(T0, e); })) : 99;
          if (!mvd && isUnitOnHomeRow(tr, C, cur) && en > 10) return;

          var oD = function (r) {
            return objs.some(function (o, i) { return ccCached[i] && ccCached[i].h !== C.p && G.ed(T0, { x: o.x, y: o.y, r: 0 }) <= r; });
          };
          var cRole = unitRole11e(c, C);
          var isRanged = cRole === 'gunline' || cRole === 'artillery';
          var assaultDis = disMode === 'Assault Disembark' || asl(tr, disCtx);
          var baseDisDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 11;

          var ok;
          if (typeof hooks.shouldDisembark === 'function') {
            var hookOk = hooks.shouldDisembark(c, tr, {
              moved: mvd, enemyDist: en, objWithin: oD, assaultDisembark: assaultDis,
              shockDisembark: shockDis, mode: disMode, role: cRole, isRanged: isRanged, late: late
            }, C, profile);
            if (typeof hookOk === 'boolean') ok = hookOk;
          }
          if (typeof ok !== 'boolean') {
            ok = mvd
              ? (((isRanged || shockDis) && (en <= 24 || oD(3))) || (assaultDis && !isRanged && (en <= 10 || oD(10))))
              : (!isRanged && (en <= baseDisDist || oD(baseDisDist)));
          }
          if (!ok && !(mvd && assaultDis && !isRanged && (en <= 10 || oD(10)))) return;
          if (!A.disembark) return;

          var pos = A.disembark(c, tr, cur, undefined, disMode);
          if (A.setMsg) A.setMsg('');
          if (!pos) return;
          done.add(c.id);
          if (A.patchU) A.patchU(c.id, function (x) { return Object.assign({}, x, { dt: tn }); });
          pos.forEach(function (q, i) {
            setCur(c.models[i].id, q.x, q.y);
            if (!curById.has(c.models[i].id)) {
              var newM = Object.assign({}, c.models[i], { placed: true, x: q.x, y: q.y, p: c.p });
              cur.push(newM);
              curById.set(newM.id, newM);
            }
          });
          if (!mvd) {
            preDisembarked.push(Object.assign({}, c, {
              status: 'placed', inT: null, ed: true, dis: true, mv: null,
              models: c.models.map(function (m, idx) { return Object.assign({}, m, { placed: true, x: pos[idx].x, y: pos[idx].y }); })
            }));
          }
          var disDesc = !mvd
            ? '. Tactical Disembark: the unit may move, shoot and charge.'
            : assaultDis ? '. Assault Disembark: the unit may shoot and declare a Charge.'
            : shockDis ? '. Shock Disembark: the Transport Advanced, so the unit may shoot but cannot charge.'
            : '. Rapid Disembark: the Transport moved, so the unit may shoot but cannot move or charge.';
          lines.push('Disembark: ' + c.label + ' disembarks from ' + tr.label + disDesc);
          if (A.say) A.say(pl(C.p) + ': ' + c.label + ' disembarks from ' + tr.label + ' (' + disMode + ').');
        });
    };

    // Step 1: Pre-move Tactical Disembarks
    dis(false);

    var boardCenter = { x: C.board.W / 2, y: C.board.H / 2 };
    var movers = C.units
      .filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length &&
          !x.mv && R.Mof(x, C) != null && !R.eng(x, C);
      })
      .concat(preDisembarked)
      .sort(function (a, b) {
        if (typeof hooks.moveOrder === 'function') {
          var ord = hooks.moveOrder(a, b, C, profile);
          if (ord) return ord;
        }
        var wa = (profile.roleWeights && profile.roleWeights[unitRole11e(a, C)]) || 1;
        var wb = (profile.roleWeights && profile.roleWeights[unitRole11e(b, C)]) || 1;
        if (Math.abs(wb - wa) > 1e-6) return wb - wa;
        return G.dist(G.cen(a), boardCenter) - G.dist(G.cen(b), boardCenter);
      });

    var ancCached = ancU(C);
    var homeCached = homeObj(C);
    var nmlFallback = mids(C)[0] || boardCenter;

    var runSingleMover = function (u, isRetry) {
      var curCtx = Object.assign({}, C, { all: cur });
      var liveModels = u.models.map(function (m) {
        var q = curById.get(m.id);
        return q ? Object.assign({}, m, q) : m;
      });
      var c0 = G.cen({ models: liveModels });
      var open = objs.filter(function (o, i) { return !ccCached[i] || ccCached[i].h !== C.p; });
      var heldObj = heldObjectiveOf(u, curCtx, cur);
      var hold = !!(heldObj && !hasBackupOnObj(u, heldObj.obj, curCtx, cur));

      var ids = u.models.map(function (m) { return m.id; });
      var start = {};
      liveModels.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a }; });
      var stay = function () {
        if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { mv: { type: 'Normal', adv: 0, start: start, locked: true, moved: false } }); });
      };

      var aiDeckMv = (C.dk && C.dk[C.p]) || {};
      var aiHandMv = aiDeckMv.hand || [];
      var isBeaconUnit = aiHandMv.indexOf('beacon') >= 0 && aiDeckMv.beaconUid === u.id;
      var beaconSt = (isBeaconUnit && R.beaconUnitStatus11e) ? R.beaconUnitStatus11e(u, C.p, curCtx) : null;
      var temptingObjTarget = (aiHandMv.indexOf('tempting_target') >= 0 && aiDeckMv.temptingObj != null && objs[aiDeckMv.temptingObj])
        ? objs[aiDeckMv.temptingObj]
        : null;

      var Mv = R.Mof(u, C);
      var uRole = unitRole11e(u, C);
      var isA = !!(ancCached && ancCached.id === u.id) && !isBeaconUnit;
      var onH = homeCached && liveModels.some(function (m) { return M.objIn(m, homeCached, C.terrain); });
      var inHome = isUnitOnHomeRow(u, C, cur);
      var isHomeScreen = isHomeScreenRole(u, C) && !isBeaconUnit;
      var canCampHome = !(Mv > 0) || uRole === 'artillery' || (isHomeScreen && isA);
      var canStayHome = !(Mv > 0) || uRole === 'artillery' || (isHomeScreen && isA && onH);
      var mustLeaveHome = (inHome && !canStayHome) || !!(isBeaconUnit && beaconSt && beaconSt.vp === 0);

      if (!(Mv > 0) || (isA && onH && canStayHome)) { stay(); return true; }

      var hasCargo = /Transport/.test(u.kw || '') && C.units.some(function (c) {
        return c.inT === u.id && c.status === 'embarked' && !done.has(c.id);
      });
      var ne0 = E.length ? nd(c0, E) : 99;
      var visEnemies = visT(u, 0, curCtx);
      var canSeeEnemy = visEnemies.length > 0;
      var hasShot = R.WPof(u, C).some(function (w) {
        return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
      });

      var hookTarget = null;
      if (typeof hooks.pickMoveTarget === 'function') {
        var pick = hooks.pickMoveTarget(u, {
          c0: c0, enemies: E, visibleEnemies: visEnemies, canSeeEnemy: canSeeEnemy,
          cur: cur, done: done, ctrl: ccCached, openObjs: open, isAnchor: isA,
          hasCargo: hasCargo, hold: hold && !mustLeaveHome, role: uRole, ne0: ne0
        }, C, profile);
        if (pick) {
          if (pick.stay) { if (!mustLeaveHome) { stay(); return true; } }
          else if (pick.target) hookTarget = pick;
        }
      }

      if (!mustLeaveHome && hold && !hasCargo && !(hookTarget && hookTarget.overrideHold)) { stay(); return true; }

      var kiteMode = false, Q = null, toObj = false;
      var artKiteDist = mvCfg.kiteArtilleryBelowDist != null ? mvCfg.kiteArtilleryBelowDist : 12;
      var gunKiteDist = mvCfg.kiteGunlineBelowDist != null ? mvCfg.kiteGunlineBelowDist : 10;

      if (hookTarget && hookTarget.target) {
        Q = hookTarget.target;
        toObj = !!hookTarget.toObj;
      } else if (isA && !onH && homeCached && canCampHome) {
        Q = homeCached;
        toObj = true;
      } else if (uRole === 'artillery') {
        if (ne0 > artKiteDist && hasShot) { stay(); return true; }
        if (ne0 <= artKiteDist && E.length) {
          var nE = E.reduce(function (b, e) { return !b || G.dist(c0, e) < G.dist(c0, b) ? e : b; }, null);
          var thA = Math.atan2(c0.y - nE.y, c0.x - nE.x);
          Q = { x: Math.max(2, Math.min(C.board.W - 2, c0.x + Math.cos(thA) * Mv)), y: Math.max(2, Math.min(C.board.H - 2, c0.y + Math.sin(thA) * Mv)) };
          kiteMode = true;
        }
      } else if (uRole === 'gunline') {
        if (ne0 <= gunKiteDist && E.length && !mustLeaveHome) {
          var nEg = E.reduce(function (b, e) { return !b || G.dist(c0, e) < G.dist(c0, b) ? e : b; }, null);
          var thG = Math.atan2(c0.y - nEg.y, c0.x - nEg.x);
          Q = { x: Math.max(2, Math.min(C.board.W - 2, c0.x + Math.cos(thG) * Mv)), y: Math.max(2, Math.min(C.board.H - 2, c0.y + Math.sin(thG) * Mv)) };
          kiteMode = true;
        } else if (!mustLeaveHome && canSeeEnemy && hasShot && !open.length) {
          stay();
          return true;
        }
      }

      var near = function (L) { return L.reduce(function (b, o) { return !b || G.dist(c0, o) < G.dist(c0, b) ? o : b; }, null); };

      if (!Q) {
        var openNml = mustLeaveHome ? open.filter(function (o) { return o !== homeCached; }) : open;
        var objPool = openNml.length ? openNml : open;
        var nearOpenObj = temptingObjTarget && (!ccCached[aiDeckMv.temptingObj] || ccCached[aiDeckMv.temptingObj].h !== C.p) &&
          G.dist(c0, temptingObjTarget) <= 22
          ? temptingObjTarget
          : near(objPool);
        if (isBeaconUnit && beaconSt && beaconSt.vp < 5 && !nearOpenObj) {
          nearOpenObj = nmlFallback;
        }
        var nearEnemy = near(E);
        var dObj = nearOpenObj ? G.dist(c0, nearOpenObj) : Infinity;
        var dEn = nearEnemy ? G.dist(c0, nearEnemy) : Infinity;

        if (!canSeeEnemy) {
          toObj = !!(nearOpenObj && dObj <= dEn);
          Q = toObj ? nearOpenObj : nearEnemy;
        } else if (uRole === 'gunline' && nearOpenObj) {
          toObj = true;
          Q = nearOpenObj;
        } else {
          toObj = !!(nearOpenObj && dObj <= dEn * (profile.objectiveBias || 1.0));
          Q = toObj ? nearOpenObj : nearEnemy;
        }
      }
      if (!Q && mustLeaveHome) { Q = nmlFallback; toObj = true; }
      if (!Q) { stay(); return true; }

      var rangedW = R.WPof(u, C).filter(function (w) { return w.t === 'r'; });
      var mr = rangedW.length ? Math.max.apply(null, rangedW.map(function (w) { return w.R; })) : 0;
      var holdDeckDist = mvCfg.holdFiringDeckUntilDist != null ? mvCfg.holdFiringDeckUntilDist : 24;
      var hasFiringCargo = hasCargo && fdeck[u.name] && !u.ard && ne0 <= holdDeckDist && C.units.some(function (c) {
        if (c.inT !== u.id || c.status !== 'embarked' || done.has(c.id)) return false;
        var cr = unitRole11e(c, C);
        return cr === 'gunline' || cr === 'artillery';
      });

      var mvMod = R.getMoveMod ? R.getMoveMod(u, curCtx) : {};
      var canChargeUnit = shouldUnitCharge11e(u, null, curCtx) && !R.cantCh(u, curCtx);
      var chLim = chargeLimitFor(u, curCtx, profile);
      var canChargeAfterAdv = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance);
      var inChargeWindow = canChargeUnit && !canChargeAfterAdv && E.length > 0 && (ne0 - Mv) <= chLim;

      var adv;
      if (kiteMode || hasFiringCargo) adv = false;
      else if (hookTarget && typeof hookTarget.adv === 'boolean') adv = hookTarget.adv;
      else if (!canSeeEnemy && !inChargeWindow && !(uRole === 'artillery' && hasShot)) adv = true;
      else if (uRole === 'gunline' || uRole === 'artillery' || inChargeWindow) adv = false;
      else if (mvCfg.advanceCavalryAndVehicles && /Mounted|Vehicle/.test(u.kw || '') && !/Walker/.test(u.kw || '') && ne0 > 8) adv = true;
      else if (mvCfg.advanceVehiclesToMidboard && /Vehicle/.test(u.kw || '') && G.dist(c0, Q) > 10) adv = true;
      else if (hasCargo && G.dist(c0, Q) > 12) adv = true;
      else adv = ne0 > (Mv + 12 / (profile.advanceBias || 1)) && mr < ne0 - Mv;

      var baseAdvBonus = mvMod.advanceBonus || 0;
      var advState = {
        adv: adv, roll: adv ? R.r6() : 0, bonus: baseAdvBonus,
        ne0: ne0, target: Q, isAnchor: isA, hasCargo: hasCargo, role: uRole, kiteMode: kiteMode
      };
      if (typeof hooks.modifyAdvance === 'function') {
        var modRes = hooks.modifyAdvance(u, advState, C, A, profile);
        if (modRes && typeof modRes === 'object') {
          if (typeof modRes.adv === 'boolean') advState.adv = modRes.adv;
          if (typeof modRes.roll === 'number') advState.roll = modRes.roll;
          if (typeof modRes.bonus === 'number') advState.bonus = modRes.bonus;
        } else if (typeof modRes === 'number') advState.bonus += modRes;
      }
      adv = !!advState.adv;
      if (adv && R.canUnitAdvance11e && !R.canUnitAdvance11e(u, curCtx).ok) adv = false;
      if (adv && !advState.roll) advState.roll = R.r6();

      var rawRoll0 = adv ? advState.roll : 0;
      var extraAdvBonus = adv ? ((advState.bonus || 0) - baseAdvBonus) : 0;
      var A0 = adv ? (rawRoll0 + (advState.bonus || 0)) : 0;
      var rerolled = false, rerollLabel = '', rawRollFinal = rawRoll0;
      if (adv && typeof hooks.shouldRerollAdvance === 'function') {
        var rrRes = hooks.shouldRerollAdvance(u, rawRoll0, C, A, profile);
        if (rrRes) {
          rerolled = true;
          rerollLabel = (typeof rrRes === 'object' && rrRes.label) ? rrRes.label : 'Advance re-roll';
          rawRollFinal = R.r6();
        }
      }
      var storedAdv = adv ? Math.max(0, rawRollFinal + extraAdvBonus) : 0;
      var AVal = adv ? (rawRollFinal + (advState.bonus || 0)) : 0;

      var fake = Object.assign({}, u, {
        models: liveModels,
        mv: { type: adv ? 'Advance' : 'Normal', adv: storedAdv, start: start, locked: false }
      });
      var d = G.dist(c0, Q);
      var enemyStopDist = canChargeUnit ? (G.ENGAGEMENT_RANGE + 0.5) : 6;
      var lim = kiteMode
        ? R.maxMv(fake, curCtx)
        : (hookTarget && hookTarget.stopDist != null)
          ? Math.max(0, d - hookTarget.stopDist)
          : toObj ? d : Math.max(0, d - enemyStopDist);

      if (mustLeaveHome && (lim < 0.5 || (!(isA && canCampHome) && lim < 1.0))) {
        Q = nmlFallback; toObj = true; hookTarget = null;
        d = G.dist(c0, Q);
        lim = Math.max(2.0, d);
      }

      var angles = isRetry
        ? [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, 2.8, -2.8, Math.PI]
        : (/Vehicle|Walker/.test(u.kw || '') && !/Fly/.test(u.kw || ''))
          ? [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75]
          : [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1];

      var cand = (G.isR(liveModels[0]) ? [0, 90] : [0]).map(function (pv) {
        var fk = fake;
        if (pv) {
          if (liveModels.some(function (m) { return R.rotSweep(u, m, m.a || 0, 90, curCtx); })) return null;
          fk = Object.assign({}, fake, {
            models: liveModels.map(function (m) { return Object.assign({}, m, { a: ((m.a || 0) + 90) % 360 }); }),
            mv: Object.assign({}, fake.mv, { rot: 90, rotd: true })
          });
        }
        var mxx = R.maxMv(fk, curCtx), b = null, maxStep = Math.min(mxx, lim);
        var baseTh = Math.atan2(Q.y - c0.y, Q.x - c0.x);
        var stepDec = (!isRetry && maxStep > 3) ? 1.0 : 0.5;
        for (var t = maxStep; t >= 0.5 && !b; t -= stepDec) {
          for (var ai = 0; ai < angles.length; ai++) {
            var th = baseTh + angles[ai], dx = Math.cos(th) * t, dy = Math.sin(th) * t;
            if (!R.moveCheck(ids, dx, dy, fk, curCtx)) { b = { dx: dx, dy: dy, t: t, fk: fk, pv: pv, mx: mxx }; break; }
          }
        }
        if (!b && stepDec > 0.5 && maxStep >= 0.5) {
          for (var ai2 = 0; ai2 < angles.length; ai2++) {
            var th2 = baseTh + angles[ai2], dx2 = Math.cos(th2) * 0.5, dy2 = Math.sin(th2) * 0.5;
            if (!R.moveCheck(ids, dx2, dy2, fk, curCtx)) { b = { dx: dx2, dy: dy2, t: 0.5, fk: fk, pv: pv, mx: mxx }; break; }
          }
        }
        return b;
      }).filter(Boolean);

      if (typeof hooks.filterMoveCandidates === 'function') {
        var filtered = hooks.filterMoveCandidates(u, cand, { c0: c0, target: Q, enemies: E, cur: cur, hookTarget: hookTarget }, C, profile);
        if (Array.isArray(filtered)) cand = filtered;
      }

      var best = cand
        .filter(function (o) {
          return !(hookTarget && hookTarget.noEngagement) || !E.some(function (e) {
            return G.ed(Object.assign({}, liveModels[0], { x: liveModels[0].x + o.dx, y: liveModels[0].y + o.dy }), e) <= G.ENGAGEMENT_RANGE;
          });
        })
        .reduce(function (b, o) {
          return !b || G.dist({ x: c0.x + o.dx, y: c0.y + o.dy }, Q) < G.dist({ x: c0.x + b.dx, y: c0.y + b.dy }, Q) - 1e-6 ? o : b;
        }, null);

      var stageDist = mvCfg.stageInRuinsAboveDist != null ? mvCfg.stageInRuinsAboveDist : 11;
      var reachesObj = toObj && landsOnObj(u, best, Q, C.terrain);
      if (!kiteMode && !isA && !reachesObj && !(hookTarget && hookTarget.skipStage) &&
          /Infantry/i.test(u.kw || '') && (C.terrain.ruin || []).length &&
          ne0 > stageDist && (profile.stageInCover || 1) > 0) {
        var sb = aiStage(u, fake, ids, c0, Q, lim, cur, E, C, profile);
        if (sb) best = sb;
      }

      var nm = best
        ? best.fk.models.map(function (m) {
            return Object.assign({}, m, { x: m.x + best.dx, y: m.y + best.dy, distMoved: Math.hypot(best.dx, best.dy) });
          })
        : liveModels;
      if (!(best && G.coh(nm).ok)) {
        if (mustLeaveHome && !isRetry) return false;
        stay();
        return true;
      }

      if (A.patchU) {
        A.patchU(u.id, function (x) {
          return Object.assign({}, x, {
            models: nm,
            mv: { type: fake.mv.type, adv: storedAdv, start: start, locked: true, moved: true, rot: best.fk.mv.rot || 0, rotd: !!best.pv }
          });
        });
      }
      nm.forEach(function (m) { setCur(m.id, m.x, m.y); });
      if (A.checkTunnelsAndSpores) A.checkTunnelsAndSpores(u, nm);
      if ((u.kw || '').indexOf('Transport') >= 0) movedT.add(u.id);
      movedType[u.id] = fake.mv.type;
      last = u.id;

      var targetDesc = (hookTarget && hookTarget.label)
        ? hookTarget.label
        : (toObj ? 'Objective ' + (objs.indexOf(Q) + 1) : 'the nearest enemy');

      var txt = u.label + ' ' +
        (kiteMode
          ? 'kites back away from nearby enemies'
          : (adv ? 'Advances' : 'moves') + ' toward ' + targetDesc + (!canSeeEnemy && adv ? ' (no enemy visible)' : '')) +
        ': ' + best.t.toFixed(1) + ' of up to ' + best.mx + ' Units' +
        (best.pv ? ', after free 90\u00b0 rotation' : '') +
        '. Coherency check passed.' +
        (rerolled ? ' ' + rerollLabel + ': the Advance roll of ' + A0 + ' was re-rolled once to ' + AVal + '.' : '');

      trails.push({
        uid: u.id, label: u.label,
        oldModels: liveModels.map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
        fromCen: c0, toCen: G.cen({ models: nm }), note: txt, advRoll: adv ? AVal : null
      });
      lines.push(txt);
      if (A.say) A.say(pl(C.p) + ': ' + txt);
      if (adv) {
        dice.push({ l: u.label + ' Advance roll (1D6)', v: [A0] });
        if (rerolled) dice.push({ l: u.label + ' ' + rerollLabel + ' (final Advance roll)', v: [AVal] });
      }
      return true;
    };

    // Step 2: Normal & Advance Moves (2-pass so back-row units flow through cleared lanes)
    var retryMovers = [];
    movers.forEach(function (u) { if (!runSingleMover(u, false)) retryMovers.push(u); });
    retryMovers.forEach(function (u) { runSingleMover(u, true); });

    // Step 3: Shared Ordered Fall Back pass (driven by hooks.wantsFallBack)
    if (typeof hooks.wantsFallBack === 'function') {
      var fbCtx = Object.assign({}, C, { all: cur });
      C.units
        .filter(function (u) { return u.p === C.p && u.status === 'placed' && !u.mv && !u.bs && R.eng && R.eng(u, fbCtx); })
        .forEach(function (u) {
          var engEns = R.engU ? R.engU(u, fbCtx) : [];
          if (!engEns.length) return;
          var fbSpec = hooks.wantsFallBack(u, engEns, fbCtx, profile);
          if (fbSpec) {
            executeOrderedFallBack(u, engEns, cur, C, A, { lines: lines, trails: trails }, typeof fbSpec === 'object' ? fbSpec : {});
          }
        });
    }

    // Step 4: Post-move Disembarks (Assault / Shock / Rapid)
    dis(true);

    // Step 5: 11e Reinforcements Step (Round 2+, after normal movement & disembarks)
    var arrRound = mvCfg.aggressiveDeepStrikeRound != null ? mvCfg.aggressiveDeepStrikeRound : 2;
    if (C.bt.round >= Math.max(2, arrRound)) {
      aiArr(C, A, cur, lines);
    }

    // Step 6: End-of-Movement Faction Abilities (Healing, Aura MWs, Teleports, etc.)
    var holdNext = false;
    if (typeof hooks.onEndOfMovement === 'function') {
      var eom = hooks.onEndOfMovement(cur, C, A, { lines: lines, dice: dice, trails: trails, profile: profile });
      if (eom && Array.isArray(eom.lines)) lines.push.apply(lines, eom.lines);
      if (eom && Array.isArray(eom.dice)) dice.push.apply(dice, eom.dice);
      if (eom && (eom.holdNext || eom.queued)) holdNext = true;
    }

    if (!lines.length) return 'done';
    if (A.setAiTrails) A.setAiTrails(function (t) { return t.concat(trails); });
    if (last && A.setOv) A.setOv(last);
    if (A.aiR) return A.aiR(pl(C.p) + ' (AI): Movement Phase Summary', lines, dice, holdNext ? null : 'next');
    return true;
  }

  /* ---- Shooting Phase Driver ---- */

  function aiShoot(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);

    if (typeof hooks.beforeShoot === 'function' && hooks.beforeShoot(C, A, profile)) return true;

    // Shared Cleanse Secondary Action ('d') across all AI factions (respecting optional faction hooks.canCleanse / cleanseOpts)
    var cleanseOpts = typeof hooks.cleanseOpts === 'function' ? hooks.cleanseOpts(C, profile) : (hooks.cleanseOpts || {});
    var clRes = tryCleanseAction(C, A, typeof hooks.canCleanse === 'function' ? hooks.canCleanse : null, cleanseOpts);
    if (clRes) return clRes;

    // Shared Plunder Secondary Action ('plunder')
    var aiHand = (C.dk && C.dk[C.p] && C.dk[C.p].hand) || [];
    if (aiHand.indexOf('plunder') >= 0 && typeof A.plunder === 'function' && typeof R.eligiblePlunderFeatures11e === 'function') {
      var plunderCandidates = C.units
        .filter(function (u) { return u.p === C.p && u.status === 'placed' && (u.models || []).length; })
        .sort(function (a, b) { return a.cost - b.cost; });
      for (var pi = 0; pi < plunderCandidates.length; pi++) {
        var pu = plunderCandidates[pi];
        var feats = R.eligiblePlunderFeatures11e(pu, C);
        if (feats.length) {
          A.plunder(pu, feats[0].id, feats[0].label);
          if (A.aiR) return A.aiR('Plunder: ' + pu.label, pl(C.p) + ' (AI) unit ' + pu.label + ' plunders ' + feats[0].label + ' (+5 Secondary VP at End of Turn).');
          return true;
        }
      }
    }

    var best = null;
    var hasEnemyPlaced = C.units.some(function (t) { return t.p !== C.p && t.status === 'placed' && (t.models || []).length; });
    if (!hasEnemyPlaced) {
      if (typeof hooks.afterShoot === 'function' && hooks.afterShoot(C, A, profile)) return true;
      return 'done';
    }

    C.units
      .filter(function (u) { return u.p === C.p && u.status === 'placed' && (u.models || []).length && !R.cant(u, null, C); })
      .forEach(function (u) {
        R.WPof(u, C)
          .filter(function (w) { return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) && !(u.shot || []).includes(w.n); })
          .forEach(function (w) {
            R.tgts(u, w, C).forEach(function (x) {
              var c = { kind: 'shoot', uid: u.id, w: w, tid: x.t.id, by: C.p };
              var e = scoreTarget(c, false, C).score;
              if (typeof hooks.scoreShoot === 'function') {
                var adj = hooks.scoreShoot(c, e, C, profile);
                if (typeof adj === 'number' && !isNaN(adj)) e = adj;
              }
              if (!best || e > best.e) best = { c: c, e: e };
            });
          });
      });

    if (!best) {
      if (typeof hooks.afterShoot === 'function' && hooks.afterShoot(C, A, profile)) return true;
      return 'done';
    }
    var u = C.units.find(function (x) { return x.id === best.c.uid; });
    var t = C.units.find(function (x) { return x.id === best.c.tid; });

    if (typeof hooks.onBeforeUnitShoot === 'function') hooks.onBeforeUnitShoot(u, t, best.c.w, C, A, profile);
    if (A.say) A.say(pl(C.p) + ': ' + u.label + ' targets ' + t.label + ' with ' + best.c.w.n + '.');
    if (A.setCb) A.setCb(best.c);
    return true;
  }

  /* ---- Charge Phase Driver ---- */

  function ordO(x, C, profile) {
    var chPrio = profile && profile.charge && profile.charge.priorityOrder;
    var hooks = getHooks(C, x ? x.p : C.p);
    var hookPrio = typeof hooks.priorityOrder === 'function' ? hooks.priorityOrder(C, profile) : hooks.priorityOrder;
    var L = Array.isArray(chPrio) && chPrio.length ? chPrio : (Array.isArray(hookPrio) ? hookPrio : []);
    var i = L.findIndex(function (n) { return x.name === n || x.ldr === n; });
    return (fst(x, C) ? -10 : 0) + (i < 0 ? 9 : i);
  }

  function stepAiChargeModels11e(u, targetUnits, maxDist, sky, C) {
    if (!u || !targetUnits || !targetUnits.length || !(maxDist > 0)) return null;
    var tids = targetUnits.map(function (t) { return t.id; });
    var start = {};
    (u.models || []).forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });

    var allTgtModels = [];
    targetUnits.forEach(function (tu) {
      (tu.models || []).forEach(function (tm) { if (tm.placed !== false) allTgtModels.push(tm); });
    });
    if (!allTgtModels.length) return null;

    var dToTargets = function (m) {
      var best = 1e9;
      for (var i = 0; i < allTgtModels.length; i++) {
        var d = G.ed(m, allTgtModels[i]);
        if (d < best) best = d;
      }
      return best;
    };

    var ordered = (u.models || []).filter(function (m) { return m.placed !== false; }).slice()
      .sort(function (a, b) { return dToTargets(a) - dToTargets(b); });
    var workingModels = (u.models || []).map(function (m) { return Object.assign({}, m); });
    var movedIds = [];

    if (typeof R.placeOneChargeModel11e === 'function') {
      for (var i = 0; i < ordered.length; i++) {
        var origM = ordered[i];
        var wmIdx = workingModels.findIndex(function (z) { return z.id === origM.id; });
        var tempUnit = Object.assign({}, u, { models: workingModels });
        var tempAll = C.all.map(function (z) {
          var wm = workingModels.find(function (q) { return q.id === z.id; });
          return wm ? Object.assign({}, z, { x: wm.x, y: wm.y }) : z;
        });
        var stepCtx = Object.assign({}, C, {
          units: C.units.map(function (z) { return z.id === u.id ? tempUnit : z; }),
          all: tempAll
        });
        var cgState = { uid: u.id, tids: tids, maxDist: maxDist, start: start, movedIds: movedIds, sky: !!sky };
        var placed = R.placeOneChargeModel11e(tempUnit, workingModels[wmIdx], cgState, stepCtx);
        if (placed) workingModels[wmIdx] = Object.assign({}, workingModels[wmIdx], { x: placed.x, y: placed.y });
        movedIds.push(origM.id);
      }
    } else if (typeof R.chargeMove === 'function') {
      var legacyPos = R.chargeMove(u, targetUnits, maxDist, C);
      if (!legacyPos) return null;
      workingModels = workingModels.map(function (wm) {
        var p0 = legacyPos.find(function (q) { return q.id === wm.id; });
        return p0 ? Object.assign({}, wm, { x: p0.x, y: p0.y }) : wm;
      });
    }

    if (G.coh && !G.coh(workingModels).ok) {
      var anchorM = workingModels.find(function (wm) {
        return allTgtModels.some(function (tm) { return G.inER(wm, tm); });
      }) || workingModels[0];
      var ownIds = new Set(workingModels.map(function (z) { return z.id; }));
      var tidSetRep = new Set(tids);
      var nonTgtEnModels = [];
      for (var nui = 0; nui < C.units.length; nui++) {
        var nu0 = C.units[nui];
        if (!nu0 || nu0.p === u.p || nu0.status !== 'placed' || tidSetRep.has(nu0.id)) continue;
        if (/Aircraft/i.test(nu0.kw || '') && !/Fly/i.test(u.kw || '')) continue;
        (nu0.models || []).forEach(function (nm0) { if (nm0.placed !== false) nonTgtEnModels.push(nm0); });
      }
      var staticOth = C.all.filter(function (z) { return z.placed !== false && !ownIds.has(z.id); });
      var bl = R.chargeBlockers11e ? R.chargeBlockers11e(u, !!sky, C) : R.blockers(u, C);
      var kwEff = sky ? ((u.kw || '') + ' Fly') : (u.kw || '').replace(/\bFly\b/gi, '');

      for (var ri = 0; ri < workingModels.length; ri++) {
        if (G.coh(workingModels).ok) break;
        var badSet = G.coh(workingModels).bad;
        if (!badSet.has(ri) || workingModels[ri].id === anchorM.id) continue;
        var badM = workingModels[ri], s0 = start[badM.id];
        var startBadM = Object.assign({}, badM, { x: s0.x, y: s0.y });
        var dStartBad = Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(startBadM, tm); }));
        var mr = G.rOf ? G.rOf(badM) : (badM.r || 0.7);
        var placedGood = workingModels.filter(function (z, zIdx) { return zIdx !== ri && !badSet.has(zIdx); });
        var anchors = (placedGood.length ? placedGood : [anchorM]).slice().sort(function (a, b) { return G.dist(a, anchorM) - G.dist(b, anchorM); });
        var fixedM = null;
        for (var ai0 = 0; ai0 < anchors.length && !fixedM; ai0++) {
          var anM = anchors[ai0], ar = G.rOf ? G.rOf(anM) : (anM.r || 0.7), ringD = mr + ar + 0.15;
          for (var ang = 0; ang < 360; ang += 30) {
            var radA = ang * Math.PI / 180;
            var pt = { x: anM.x + Math.cos(radA) * ringD, y: anM.y + Math.sin(radA) * ringD };
            if (pt.x < mr || pt.x > C.board.W - mr || pt.y < mr || pt.y > C.board.H - mr) continue;
            var candM = Object.assign({}, badM, pt);
            if (G.hitW(candM, candM, G.isR(badM) ? candM : mr, C.terrain)) continue;
            var othNow = staticOth.concat(workingModels.filter(function (z) { return z.id !== badM.id; }));
            if (othNow.some(function (z) { return G.ovl(z, candM); })) continue;
            if (nonTgtEnModels.some(function (ne) { return G.inER(candM, ne); })) continue;
            if (placedGood.some(function (pg) { return G.ed(candM, pg) > 9.0 - 1e-4; })) continue;
            var dEndBad = Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(candM, tm); }));
            if (dEndBad >= dStartBad - 1e-4 && dEndBad > 1e-4) continue;
            if (G.findPath(s0, pt, maxDist + 1e-5, badM, bl, kwEff, C.board, C.terrain)) { fixedM = candM; break; }
          }
        }
        if (fixedM) workingModels[ri] = fixedM;
      }
    }

    var finalUnit = Object.assign({}, u, { models: workingModels });
    var finalAll = C.all.map(function (z) {
      var wm = workingModels.find(function (q) { return q.id === z.id; });
      return wm ? Object.assign({}, z, { x: wm.x, y: wm.y }) : z;
    });
    var finalCtx = Object.assign({}, C, {
      units: C.units.map(function (z) { return z.id === u.id ? finalUnit : z; }),
      all: finalAll
    });
    var finalCg = { uid: u.id, tids: tids, maxDist: maxDist, start: start, movedIds: movedIds, sky: !!sky };

    if (typeof R.validateChargeEnd11e === 'function') {
      if (!R.validateChargeEnd11e(finalUnit, finalCg, finalCtx).ok) return null;
    } else {
      var allEng = targetUnits.every(function (tu) {
        return workingModels.some(function (wm) {
          return (tu.models || []).some(function (tm) { return tm.placed !== false && G.inER(wm, tm); });
        });
      });
      if (!allEng || (G.coh && !G.coh(workingModels).ok)) return null;
    }

    var within1 = workingModels.filter(function (wm) {
      return allTgtModels.some(function (tm) { return G.ed(wm, tm) <= 1.0 + 1e-4; });
    }).length;
    return { models: workingModels, within1: within1, sky: !!sky };
  }

  function aiCharge(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);

    var eligible = C.units
      .filter(function (x) {
        if (x.p !== C.p || x.status !== 'placed' || !(x.models || []).length) return false;
        if (!R.hasM(x, C) || !shouldUnitCharge11e(x, null, C)) return false;
        return R.canDeclareCharge11e ? R.canDeclareCharge11e(x, C).ok : !R.cantCh(x, C);
      })
      .sort(function (a, b) { return ordO(a, C, profile) - ordO(b, C, profile); });

    for (var i = 0; i < eligible.length; i++) {
      var u = eligible[i];
      var primaryCand = aiChargePick(u, C);
      if (!primaryCand) continue;

      if (typeof hooks.beforeCharge === 'function' && hooks.beforeCharge(u, primaryCand, C, A, profile)) return true;

      // Route impact-mortal units through interactive modal when faction AI marks them via hooks.hasImpactMortals
      if (typeof hooks.hasImpactMortals === 'function' && hooks.hasImpactMortals(u, C) &&
          typeof A.setCg === 'function' && typeof A.aiR === 'function') {
        if (A.say) A.say(pl(C.p) + ': ' + u.label + ' declares a Charge.');
        A.setCg({ uid: u.id, p: C.p, tids: [primaryCand.t.id], d: primaryCand.baseDist, e: 0, wp: 0 });
        return true;
      }

      var a = R.r6(), b = R.r6(), diceNotes = [];
      var computeCalc = function (da, db, skyFlag) {
        return R.computeChargeMaxDist11e
          ? R.computeChargeMaxDist11e(u, da, db, { sky: !!skyFlag }, C)
          : { a: da, b: db, raw: da + db, bonus: 0, shakenPen: 0, sky: !!skyFlag, skyPen: 0, maxDist: da + db };
      };
      var calc = computeCalc(a, b, false);
      var reachedPrimary = !(a === 1 && b === 1 && calc.bonus <= 0) && (calc.maxDist + 1e-6 >= primaryCand.baseDist);

      // Optional faction-specific partial dice re-roll (e.g., re-rolling individual 1s)
      if (!reachedPrimary && typeof hooks.rerollChargeDice === 'function') {
        var rr = hooks.rerollChargeDice(u, a, b, calc, primaryCand, C, profile);
        if (rr && rr.rerolled) {
          a = rr.a; b = rr.b;
          calc = computeCalc(a, b, false);
          reachedPrimary = !(a === 1 && b === 1 && calc.bonus <= 0) && (calc.maxDist + 1e-6 >= primaryCand.baseDist);
          if (rr.note) diceNotes.push(rr.note);
        }
      }

      // Generic free Charge re-roll queried cleanly from the faction rules pack
      var uFid = C.arm[u.p] && C.arm[u.p].f;
      var uHooks = R.getFactionHooks ? R.getFactionHooks(uFid) : null;
      var hasFreeReroll = !!(uHooks && typeof uHooks.canChargeReroll === 'function' && uHooks.canChargeReroll(u, mkFactionHookCtx(C)));
      if (!reachedPrimary && hasFreeReroll) {
        var fa0 = a, fb0 = b;
        a = R.r6(); b = R.r6();
        calc = computeCalc(a, b, false);
        reachedPrimary = !(a === 1 && b === 1 && calc.bonus <= 0) && (calc.maxDist + 1e-6 >= primaryCand.baseDist);
        diceNotes.push('Free Charge re-roll (' + fa0 + '+' + fb0 + ' \u2192 ' + a + '+' + b + ').');
      }

      // 15.02 Command Re-Roll (1 CP) on high-probability missed charges
      var rrCost = R.stratCost11e ? R.stratCost11e(u.p, u.id, 1, C, 'rr') : 1;
      if (!reachedPrimary && primaryCand.needRoll <= 8 &&
          (C.cp && C.cp[u.p] >= rrCost) && (!R.canS || R.canS(u.p, 'rr', u.id, C)) &&
          typeof A.spendCp === 'function' && typeof A.useS === 'function') {
        var ca0 = a, cb0 = b;
        A.spendCp(u.p, rrCost);
        A.useS(u.p, 'rr', u.id);
        a = R.r6(); b = R.r6();
        calc = computeCalc(a, b, false);
        reachedPrimary = !(a === 1 && b === 1 && calc.bonus <= 0) && (calc.maxDist + 1e-6 >= primaryCand.baseDist);
        diceNotes.push('Command Re-Roll (' + rrCost + ' CP): ' + ca0 + '+' + cb0 + ' \u2192 ' + a + '+' + b + '.');
      }

      var allCands = chCands(u, C);
      var eligPostRoll = R.eligibleChargeTargets11e
        ? R.eligibleChargeTargets11e(u, calc.maxDist, C)
        : allCands.filter(function (x) { return x.baseDist <= calc.maxDist + 1e-6; });
      if (a === 1 && b === 1 && calc.bonus <= 0) eligPostRoll = [];

      var eligIdSet = new Set(eligPostRoll.map(function (z) { return z.t.id; }));
      var reachableCands = allCands.filter(function (x) { return eligIdSet.has(x.t.id); })
        .sort(function (x, y) { return y.cs - x.cs; });
      var chosenCand = reachedPrimary ? primaryCand : (reachableCands[0] || null);

      if (!chosenCand) {
        if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { cd: true, chg: false }); });
        var failLine = u.label + ' rolled ' + a + ' + ' + b +
          (calc.bonus ? ' + ' + calc.bonus : '') + (calc.shakenPen ? ' \u2212 ' + calc.shakenPen + ' (Shaken)' : '') +
          ' = ' + calc.maxDist + '" Max Distance (needed ' + primaryCand.needRoll + '+ for ' + primaryCand.t.label + '). Charge fails.';
        if (A.say) A.say(pl(C.p) + ': ' + failLine);
        if (A.aiR) return A.aiR('Charge Failed: ' + u.label, diceNotes.concat([failLine]), [{ l: 'Charge 2D6', v: [a, b], ok: false }]);
        return true;
      }

      var moveRes = stepAiChargeModels11e(u, [chosenCand.t], calc.maxDist, false, C);
      if (!moveRes && /Fly/i.test(u.kw || '')) {
        var skyCalc = computeCalc(a, b, true);
        if (skyCalc.maxDist + 1e-6 >= chosenCand.baseDist) {
          var skyRes = stepAiChargeModels11e(u, [chosenCand.t], skyCalc.maxDist, true, C);
          if (skyRes) {
            moveRes = skyRes;
            calc = Object.assign({}, calc, { maxDist: skyCalc.maxDist, sky: true, skyPen: skyCalc.skyPen });
            diceNotes.push(u.label + ' declared Taking to the Skies (21.03) to fly over intervening blockers.');
          }
        }
      }

      if (!moveRes) {
        if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { cd: true, chg: false }); });
        var blkLine = u.label + ' rolled ' + calc.maxDist + '" toward ' + chosenCand.t.label + ', but no legal per-model path could reach 2" Engagement Range in Coherency.';
        if (A.say) A.say(pl(C.p) + ': ' + blkLine);
        if (A.aiR) return A.aiR('Charge Blocked: ' + u.label, diceNotes.concat([blkLine]), [{ l: 'Charge 2D6', v: [a, b], ok: false }]);
        return true;
      }

      var oldModels = (u.models || []).map(function (m) {
        return { id: m.id, x: m.x, y: m.y, r: (G.rOf ? G.rOf(m) : m.r) || 0.7 };
      });
      var fromCen = G.cen ? G.cen(u) : null;
      var toCen = G.cen ? G.cen({ models: moveRes.models }) : null;

      if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { cd: true, chg: true, models: moveRes.models }); });
      if (A.setAiTrails && fromCen && toCen) {
        A.setAiTrails(function (tr) {
          return (tr || []).concat([{ label: u.label, note: 'Charged ' + chosenCand.t.label + ' (' + calc.maxDist + '" roll)', oldModels: oldModels, fromCen: fromCen, toCen: toCen }]);
        });
      }
      if (A.setOv) A.setOv(u.id);
      if (A.checkTunnelsAndSpores) A.checkTunnelsAndSpores(u, moveRes.models);

      var okLine = u.label + ' rolled ' + a + ' + ' + b +
        (calc.bonus ? ' + ' + calc.bonus : '') + (calc.shakenPen ? ' \u2212 ' + calc.shakenPen + ' (Shaken)' : '') +
        (calc.skyPen ? ' \u2212 ' + calc.skyPen + ' (Skies)' : '') +
        ' = ' + calc.maxDist + '" Max Distance \u2192 charged ' + chosenCand.t.label +
        ' (' + chosenCand.baseDist.toFixed(1) + '", ' + moveRes.within1 + '/' + moveRes.models.length + ' models within 1", Fights First)!';
      if (A.say) A.say(pl(C.p) + ': ' + okLine);
      if (A.aiR) return A.aiR('Charge Succeeded: ' + u.label + ' \u2192 ' + chosenCand.t.label, diceNotes.concat([okLine]), [{ l: 'Charge 2D6', v: [a, b], ok: true }]);
      return true;
    }
    return 'done';
  }

  /* ---- Fight Phase, Pile In & Consolidate ---- */

  function aiPile(u, ctx) {
    var C = normCtx(ctx);
    var pos = {}, start = {}, slid = 0;
    var E = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });

    (u.models || []).forEach(function (m) {
      var b = null;
      E.forEach(function (o) { var d = G.ed(m, o); if (!b || d < b.d) b = { o: o, d: d }; });
      start[m.id] = b
        ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
        : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'target', d0: 0 };
    });

    var cur = C.all.filter(function (o) { return o.placed !== false; }).map(function (o) { return Object.assign({}, o); });
    var curMap = new Map(), ownMap = new Map(), allById = new Map();
    cur.forEach(function (z) { curMap.set(z.id, z); });
    u.models.forEach(function (q) { ownMap.set(q.id, q); });
    C.all.forEach(function (z) { allById.set(z.id, z); });

    var modelAt = function (id) { return Object.assign({}, ownMap.get(id), pos[id]); };
    var setP = function (id, p) { pos[id] = p; var z = curMap.get(id); if (z) { z.x = p.x; z.y = p.y; } };
    var okM = function (id) {
      var a = modelAt(id);
      return E.some(function (o) { return G.inER(a, o); }) ||
        u.models.some(function (f) {
          return f.id !== id && G.ed(modelAt(f.id), a) <= 1.5 + 1e-9 && E.some(function (o) { return G.inER(modelAt(f.id), o); });
        });
    };
    var adv = function (m) {
      var s = start[m.id], o = s.tid && allById.get(s.tid), d = s.d0;
      setP(m.id, { x: s.x, y: s.y });
      if (!o || d <= 1e-6) return;
      var cDist = G.dist(s, o);
      if (cDist <= 1e-6) return;
      var others = cur.filter(function (z) { return z.id !== m.id; });
      for (var t = Math.min(3, Math.max(0, d - 0.05)); t > 0.04; t -= 0.2) {
        var n = { x: s.x + (o.x - s.x) / cDist * t, y: s.y + (o.y - s.y) / cDist * t };
        if (!R.pileErr(u, m, s, n, others, C)) { setP(m.id, n); break; }
      }
    };

    u.models.forEach(function (m) { setP(m.id, { x: start[m.id].x, y: start[m.id].y }); });
    u.models.slice().sort(function (a, b) { return start[a.id].d0 - start[b.id].d0; }).forEach(adv);

    u.models.forEach(function (m) {
      if (okM(m.id)) return;
      var fr = u.models
        .filter(function (f) { return f.id !== m.id && E.some(function (o) { return G.inER(modelAt(f.id), o); }); })
        .sort(function (a, b) { return G.dist(modelAt(a.id), modelAt(m.id)) - G.dist(modelAt(b.id), modelAt(m.id)); });
      for (var fi = 0; fi < fr.length; fi++) {
        var f = fr[fi], s = start[f.id], o = s.tid && allById.get(s.tid);
        if (!o) continue;
        var p0 = modelAt(f.id), dd = G.dist(p0, o) || 1;
        var vx = (p0.x - o.x) / dd, vy = (p0.y - o.y) / dd, ok = false;
        var fOthers = cur.filter(function (z) { return z.id !== f.id; });
        var steps = [1, 0.75, 0.5], signs = [1, -1];
        for (var li = 0; li < steps.length && !ok; li++) {
          for (var si = 0; si < signs.length; si++) {
            var L = steps[li], sg = signs[si];
            var ax = p0.x - o.x - vy * sg * L, ay = p0.y - o.y + vx * sg * L;
            var an = Math.hypot(ax, ay) || 1;
            var n = { x: o.x + ax / an * dd, y: o.y + ay / an * dd };
            if (R.pileErr(u, f, s, n, fOthers, C)) continue;
            setP(f.id, n);
            adv(m);
            if (okM(m.id)) { ok = true; slid++; break; }
            setP(f.id, p0);
            adv(m);
          }
        }
        if (ok) break;
      }
    });

    pos._s = slid;
    return pos;
  }

  function fightEligible(p, C) {
    var ff = C.ff != null
      ? C.ff
      : C.units.some(function (x) {
          return fst(x, C) && !x.fought && x.status === 'placed' && R.hasM(x, C) && R.engU(x, C).length;
        });
    return C.units.filter(function (x) {
      return x.p === p && x.status === 'placed' && !x.fought &&
        R.hasM(x, C) && R.engU(x, C).length && (!ff || fst(x, C) || x.cof);
    });
  }

  function aiFight(ctx, actions, sk) {
    var C = normCtx(ctx);
    var A = actions || {};
    var skip = sk || new Set();
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);

    if (typeof hooks.beforeFight === 'function' && hooks.beforeFight(C, A, profile)) return true;

    var feList = fightEligible(C.p, C);
    var fbq = fightEligible(1 - C.ap, C).filter(function (x) { return C.fbk.indexOf(x.id) >= 0; });
    var pool = (fbq.length && fbq[0].p === C.p ? fbq : feList).filter(function (x) { return !skip.has(x.id); });
    var u = pool.find(function (x) { return x.cof && !x.fought; }) ||
      pool.find(function (x) { return x.pi; }) ||
      (!(fbq.length && fbq[0].p === C.p)
        ? pool.slice().sort(function (a, b) { return ordO(a, C, profile) - ordO(b, C, profile); })[0]
        : pool[0]);
    if (!u) {
      if (typeof hooks.afterFight === 'function' && hooks.afterFight(C, A, profile)) return true;
      return 'done';
    }

    if (!u.pi) {
      var pos = aiPile(u, C);
      var nm = u.models.map(function (m) { return Object.assign({}, m, pos[m.id]); });
      var ok = G.coh(nm).ok;
      var mv = ok && u.models.some(function (m) { return G.dist(m, pos[m.id]) > 0; });
      if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { pi: true, models: ok ? nm : x.models }); });
      if (mv) {
        var txt = u.label + ' piles in: each model moves up to 3 Units toward its closest enemy model' +
          (pos._s ? '; ' + pos._s + ' front-rank model' + (pos._s > 1 ? 's' : '') +
            ' slid sideways (up to 1 Unit, staying in Engagement Range) so back-rank models, such as attached Characters, could reach combat' : '') +
          '. Coherency check passed.';
        if (A.say) A.say(pl(C.p) + ': ' + txt);
        if (A.aiR) return A.aiR('Pile In: ' + u.label, txt + ' Next action: it attacks.');
        return true;
      }
    }

    var ws = R.WPof(u, C).filter(function (w) { return w.t === 'm' && R.usable(w); });
    var gs = ['bg'].concat(u.ldr ? ['ld'] : []);
    var best = null;

    R.engU(u, C).forEach(function (t) {
      var pk = [];
      gs.forEach(function (own) {
        ws.filter(function (w) { return (w.own || 'bg') === own; }).forEach(function (w) {
          var c = { kind: 'melee', uid: u.id, w: w, tid: t.id, by: C.p };
          var atk = R.calcAtk(c, C);
          if (atk && atk.models && atk.models.length) pk.push({ c: c, e: scoreTarget(c, false, C).score });
        });
      });
      var tot = pk.reduce(function (s, x) { return s + x.e; }, 0);
      if (pk.length && (!best || tot > best.tot)) best = { tot: tot, cs: pk.map(function (x) { return x.c; }), t: t };
    });

    if (!best) {
      skip.add(u.id);
      if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { fought: true }); });
      return false;
    }

    // Automatically allocate built-in melee [PRECISION] weapons onto attached enemy Leaders
    allocatePrecisionMelee(u, best.t, best);

    if (typeof hooks.onBeforeUnitFight === 'function') hooks.onBeforeUnitFight(u, best.t, best, C, A, profile);
    if (A.say) A.say(pl(C.p) + ': ' + u.label + ' fights ' + best.t.label + '.');
    var ch = R.chain(best.cs);
    if (A.setQa) A.setQa(ch[1] || null);
    if (A.setCb) A.setCb(ch[0]);
    return true;
  }

  function runConsolidate(unit, ctx, actions) {
    if (!unit || !(unit.models && unit.models.length)) return false;
    var C = normCtx(ctx);
    var A = actions || {};
    var hooks = getHooks(C, unit.p);

    if (typeof hooks.onConsolidate === 'function') return !!hooks.onConsolidate(unit, C, A);
    if (typeof hooks.beforeConsolidate === 'function' && hooks.beforeConsolidate(unit, C, A)) return true;

    var role = unitRole11e(unit, C);
    if (role === 'artillery' || role === 'aircraft' || !R.pileErr) return false;

    var maxStep = typeof hooks.consolidateDistance === 'function'
      ? (hooks.consolidateDistance(unit, C) || 3)
      : 3;
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== unit.p; });
    var objs = C.terrain.obj || [];
    var nearEnemy = unit.models.some(function (m) {
      return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= maxStep + 1e-9; });
    });

    var heldIdx = heldObjIdx(unit, C);
    var heldObj = heldIdx >= 0 ? objs[heldIdx] : null;
    var isSticky = heldIdx >= 0 && C.stk && C.stk[heldIdx] === unit.p;
    var mustKeepObj = !!(heldObj && !isSticky && !hasBackupOnObj(unit, heldObj, C));

    var targetObjIdx = -1;
    if (!nearEnemy) {
      if (!objs.length) return false;
      var cen = G.cen(unit), bestObjD = Infinity;
      objs.forEach(function (o, idx) {
        var d = G.dist(cen, o);
        if (d < bestObjD) { bestObjD = d; targetObjIdx = idx; }
      });
      if (targetObjIdx < 0 || bestObjD > 7.5) return false;
      if (typeof hooks.wantsConsolidateObj === 'function' && !hooks.wantsConsolidateObj(unit, targetObjIdx, bestObjD, C)) {
        return false;
      }
    }

    var start = {};
    unit.models.forEach(function (m) {
      if (nearEnemy) {
        var b = null;
        ens.forEach(function (o) { var d = G.ed(m, o); if (!b || d < b.d) b = { o: o, d: d }; });
        start[m.id] = b
          ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
          : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
      } else {
        var q = null;
        objs.forEach(function (o, i) { var d = G.dist(m, o); if (!q || d < q.d) q = { o: o, d: d, i: i }; });
        start[m.id] = q
          ? { x: m.x, y: m.y, tid: null, tx: q.o.x, ty: q.o.y, tn: 'Objective ' + (q.i + 1), d0: q.d }
          : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
      }
    });

    var modelFilter = typeof hooks.consolidateModelFilter === 'function' ? hooks.consolidateModelFilter : null;

    var build = function (frac) {
      var cur = C.all.filter(function (o) { return o.placed !== false; }).map(function (o) {
        return start[o.id] ? Object.assign({}, o, { x: start[o.id].x, y: start[o.id].y }) : o;
      });
      var pos = {};
      unit.models.forEach(function (m) {
        var s = start[m.id];
        var T = s.tid ? C.all.find(function (z) { return z.id === s.tid; }) : { x: s.tx, y: s.ty };
        var d = s.d0, stop = s.tid ? 0.05 : 0;
        pos[m.id] = { x: s.x, y: s.y };
        var cDist = T ? G.dist(s, T) : 0;
        if (T && d > stop + 1e-4 && cDist > 1e-6) {
          for (var t = Math.min(maxStep, d - stop) * frac; t > 0.04; t -= 0.1) {
            var n = { x: s.x + (T.x - s.x) / cDist * t, y: s.y + (T.y - s.y) / cDist * t };
            if (R.pileErr(unit, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), C)) continue;
            if (modelFilter && !modelFilter(unit, m, n, C)) continue;
            pos[m.id] = n;
            break;
          }
        }
        cur = cur.map(function (z) { return z.id === m.id ? Object.assign({}, z, pos[m.id]) : z; });
      });
      return pos;
    };

    var fracs = [1, 0.75, 0.5, 0.25];
    for (var fi = 0; fi < fracs.length; fi++) {
      var candPos = build(fracs[fi]);
      var nm = unit.models.map(function (m) { return Object.assign({}, m, candPos[m.id]); });
      var movedAny = unit.models.some(function (m) { return G.dist(m, candPos[m.id]) > 0.08; });
      var keepsHeldObj = !mustKeepObj || nm.some(function (m) { return M.objIn && M.objIn(m, heldObj, C.terrain); });
      if (movedAny && keepsHeldObj && (!G.coh || G.coh(nm).ok)) {
        if (A.patchU) {
          A.patchU(unit.id, function (x) {
            return Object.assign({}, x, {
              models: x.models.map(function (m) { return Object.assign({}, m, candPos[m.id]); })
            });
          });
        }
        if (A.say) {
          A.say(
            pl(unit.p) + ': ' + unit.label + ' consolidates up to ' + maxStep + ' Units toward ' +
            (nearEnemy ? 'the nearest enemy' : ('Objective ' + (targetObjIdx + 1))) +
            (mustKeepObj ? ', maintaining Objective control.' : '.')
          );
        }
        return true;
      }
    }
    return false;
  }

  /* ---- End of Turn & Master Step Dispatcher ---- */

  function aiEnd(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var secCtx = Object.assign({}, C, { secPlayer: C.p, turnOwner: C.p });
    var rows = R.secRows(secCtx);
    var pDeck = (C.dk && C.dk[C.p]) || { mode: 'tactical', hand: [], disc: [] };
    var hand = pDeck.hand || [];

    var k = hand.find(function (cardKey) {
      var row = rows.find(function (z) { return z.k === cardKey; });
      return row && row.vp > 0;
    });
    if (k) {
      var r = rows.find(function (z) { return z.k === k; });
      if (A.scoreCard) A.scoreCard(k, r.vp, C.p);
      if (A.aiR) return A.aiR('Secondary Mission: ' + r.n, pl(C.p) + ' (AI) scores ' + r.n + ' for +' + r.vp + ' VP. ' + r.d);
      return true;
    }

    if (pDeck.mode !== 'fixed' && typeof A.discardCard === 'function' && hand.length > 0) {
      var canFarmCp = pDeck.discardCpRound !== C.tNo;
      var deadCard = hand.find(function (cardKey) {
        if (cardKey === 'beacon') {
          var bu = (C.units || []).find(function (z) { return z.id === pDeck.beaconUid; });
          return !bu || bu.status === 'destroyed' || !(bu.models && bu.models.length);
        }
        if (cardKey === 'd' || cardKey === 'plunder' || cardKey === 'assassination' || cardKey === 'no_prisoners' || cardKey === 'overwhelming_force') {
          return canFarmCp;
        }
        return hand.length >= 3 && canFarmCp;
      });
      if (deadCard && (canFarmCp || hand.length >= 4)) {
        var dRow = rows.find(function (z) { return z.k === deadCard; });
        A.discardCard(deadCard, C.p);
        if (A.aiR) {
          return A.aiR(
            'Secondary Discard: ' + (dRow ? dRow.n : deadCard),
            pl(C.p) + ' (AI) discards ' + (dRow ? dRow.n : deadCard) + (canFarmCp ? ' at End of Turn (+1 CP).' : '.')
          );
        }
        return true;
      }
    }
    return 'done';
  }

  function aiStep(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    if (ctx && (ctx.fx || (ctx.step === 'battle' && ctx.over))) return false;
    if (ctx && ctx.step !== 'battle') return aiDeployStep(C, A);

    var sk = new Set();
    var drivers = {
      Command: aiCmd, Movement: aiMove, Shooting: aiShoot,
      Charge: aiCharge, Fight: aiFight, 'End of Turn': aiEnd
    };
    var fn = drivers[C.phase];
    if (!fn) {
      if (A.nextPhase) A.nextPhase();
      return false;
    }
    for (var i = 0; i < 80; i++) {
      var res = fn(C, A, sk);
      if (res === 'done') {
        if (A.nextPhase) A.nextPhase();
        return false;
      }
      if (res) return true;
    }
    return false;
  }

  WH.ai = Object.assign(WH.ai || {}, {
    AIDESC: AIDESC,
    normCtx: normCtx,
    mkFactionHookCtx: mkFactionHookCtx,
    listProfiles: listProfiles,
    getActiveProfile: getActiveProfile,
    getFactionAI: getFactionAI,
    getHooks: getHooks,

    // Shared tabletop, spatial, objective & deployment helpers
    pl: pl,
    hasDet: hasDet,
    hasU: hasU,
    fst: fst,
    asl: asl,
    ctrlOf: ctrlOf,
    clampZ: clampZ,
    isLongEdgeMap: isLongEdgeMap,
    backlineSlotAnchor: backlineSlotAnchor,
    forwardRuinOrEdgeAnchor: forwardRuinOrEdgeAnchor,
    pickAnchorByPriority: pickAnchorByPriority,
    dmgOf: dmgOf,
    bgStartOf: bgStartOf,
    bgAliveOf: bgAliveOf,
    nearOf: nearOf,
    needT: needT,
    visT: visT,
    ordO: ordO,
    liveModelsOf: liveModelsOf,
    unitDist: unitDist,
    minEnemyDist: minEnemyDist,
    estPostMoveChargeNeed: estPostMoveChargeNeed,
    heldObjIdx: heldObjIdx,
    isOnAnyObj: isOnAnyObj,
    hasBackupOnObj: hasBackupOnObj,
    mustHoldObj: mustHoldObj,
    onStickySafeObj: onStickySafeObj,
    nearestOpenObj: nearestOpenObj,
    isObjContested: isObjContested,
    targetOnObj: targetOnObj,
    findAuraModels: findAuraModels,
    keepWithinAura: keepWithinAura,
    keepSeparatedFrom: keepSeparatedFrom,
    pickWeightedPrey: pickWeightedPrey,
    executeOrderedFallBack: executeOrderedFallBack,
    tryCleanseAction: tryCleanseAction,
    allocatePrecisionMelee: allocatePrecisionMelee,
    tryCounterOffensive: tryCounterOffensive,
    tryEpicChallenge: tryEpicChallenge,

    // Role, scoring & charge gating
    unitRole11e: unitRole11e,
    shouldUnitCharge11e: shouldUnitCharge11e,
    remW: remW,
    targetPriorityMult: targetPriorityMult,
    scoreTarget: scoreTarget,
    chCands: chCands,
    aiChargePick: aiChargePick,

    // Positioning & phase drivers
    isHomeScreenRole: isHomeScreenRole,
    isUnitOnHomeRow: isUnitOnHomeRow,
    zoneFrameOf: zoneFrameOf,
    nmlObjectives: nmlObjectives,
    deployThreatPointsOf: deployThreatPointsOf,
    makeDeployExposureFn: makeDeployExposureFn,
    layoutUnitInCover11e: layoutUnitInCover11e,
    pickDeployPointInZone: pickDeployPointInZone,
    homeObj: homeObj,
    mids: mids,
    ancU: ancU,
    aiLoad: aiLoad,
    aiAssign: aiAssign,
    aiDeclareReserves: aiDeclareReserves,
    aiDeployStep: aiDeployStep,
    aiCmd: aiCmd,
    aiStage: aiStage,
    aiArr: aiArr,
    aiMove: aiMove,
    aiShoot: aiShoot,
    aiCharge: aiCharge,
    aiPile: aiPile,
    aiFight: aiFight,
    runConsolidate: runConsolidate,
    conVenom: runConsolidate,
    conCus: runConsolidate,
    aiEnd: aiEnd,
    aiStep: aiStep
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);