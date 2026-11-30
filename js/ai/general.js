(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var G = WH.geometry || {};
  var M = WH.mapsAPI || {};
  var R = WH.rules || {};
  var D = (WH.data = WH.data || {});

  WH.aiFactions = WH.aiFactions || {};
  WH.aiProfiles = WH.aiProfiles || {};

  var GENERIC_MELEE_RE = /^(Close Combat Weapon|Armoured Tracks|Armoured Hull|Battlesuit Fists|Ghostkeel Fists|Riptide Fists|Crushing Bulk)$/i;
  var NOT_HOME_ANCHOR_RE = /^(Rhino|Chaos Rhino|Anathema Psykana Rhino|Razorback|Scout Sentinel|Death Riders|Piranhas)$/;

  var AIDESC = {
    Deployment: 'Deploys Transports first, then Infantry (embarked if a Transport has room), then everything else according to the active AI archetype.',
    Command: 'Rolls Battleshock tests, triggers healing/resurrection abilities, and applies active faction Command rules.',
    Movement: 'Disembarks cargo when enemies or objectives are close, stages Infantry in Ruins for 15" Hidden cover, kites with gunline/artillery, and advances melee/transports per the active AI profile.',
    Shooting: 'Runs faction pre-shooting abilities and markers, then picks the unit, weapon, and target with the highest archetype-weighted expected damage.',
    Charge: 'Refuses charges with gunline/artillery/screen/transport/aircraft units and charges viable targets within the active AI profile\u2019s charge threshold.',
    Fight: 'Piles In (sliding front-rank models to let attached Characters reach), then attacks the target with the highest expected damage.',
    'End of Turn': 'Scores any Tactical Deck cards whose conditions are met.'
  };

  /* ---- Faction AI Registry ---- */

  function addRoleItems(setObj, items) {
    if (!items) return;
    (Array.isArray(items) ? items : Array.from(items)).forEach(function (v) {
      setObj.add(v);
    });
  }

  function registerFactionAI(factionId, def) {
    if (!factionId || !def) {
      throw new Error('WH.registerFactionAI requires (factionId, def)');
    }

    var prev = WH.aiFactions[factionId] || {};

    if (def.profiles && typeof def.profiles === 'object') {
      WH.aiProfiles[factionId] = WH.aiProfiles[factionId] || {};
      Object.keys(def.profiles).forEach(function (pid) {
        var pDef = def.profiles[pid];
        if (!pDef) return;
        if (typeof WH.registerAI === 'function') {
          WH.registerAI(factionId, pid, pDef);
        } else {
          WH.aiProfiles[factionId][pid] = Object.assign({ factionId: factionId, id: pid }, pDef);
        }
      });
    }

    if (def.roles && typeof def.roles === 'object') {
      D.ROLE_SCREEN_11E = D.ROLE_SCREEN_11E || new Set();
      D.ROLE_ARTILLERY_11E = D.ROLE_ARTILLERY_11E || new Set();
      D.ROLE_GUNLINE_11E = D.ROLE_GUNLINE_11E || new Set();
      addRoleItems(D.ROLE_SCREEN_11E, def.roles.screen);
      addRoleItems(D.ROLE_ARTILLERY_11E, def.roles.artillery);
      addRoleItems(D.ROLE_GUNLINE_11E, def.roles.gunline);
    }

    var entry = Object.assign({}, prev, def, {
      id: factionId,
      hooks: Object.assign({}, prev.hooks || {}, def.hooks || {})
    });
    WH.aiFactions[factionId] = entry;
    return entry;
  }

  WH.registerFactionAI = registerFactionAI;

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
      fbk: c.fbk || [],
      lf: c.lf != null ? c.lf : null,
      ff: c.ff,
      aiProfile: c.aiProfile || null,
      p: c.aiPlayer != null ? c.aiPlayer : 1
    };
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
      melee: 1.0,
      hybrid: 1.0,
      gunline: 1.0,
      artillery: 1.0,
      transport: 1.0,
      screen: 1.0,
      aircraft: 1.0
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

  /* ---- Universal Tabletop Helpers ---- */

  function hasDet(armSide, detName) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function fst(x, C) {
    if (!x) return false;
    if (typeof R.fst === 'function') return !!R.fst(x, C);
    return !!x.chg;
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

  function homeObj(ctx) {
    var C = normCtx(ctx);
    var zr = M.zoneRect(C.cfg.map, C.p, C.board);
    var c = { x: (zr[0] + zr[2]) / 2, y: (zr[1] + zr[3]) / 2 };
    var objs = C.terrain.obj || [];
    return objs.reduce(function (b, o) {
      return !b || G.dist(o, c) < G.dist(b, c) ? o : b;
    }, null);
  }

  function mids(ctx) {
    var C = normCtx(ctx);
    var h = homeObj(C);
    var zr = M.zoneRect(C.cfg.map, C.p, C.board);
    var c = { x: (zr[0] + zr[2]) / 2, y: (zr[1] + zr[3]) / 2 };
    return (C.terrain.obj || [])
      .filter(function (o) { return o !== h; })
      .sort(function (a, b) { return G.dist(a, c) - G.dist(b, c); })
      .slice(0, 2);
  }

  function isHomeScreenRole(u, C) {
    if (!u || NOT_HOME_ANCHOR_RE.test(u.name || '')) return false;
    if (/Character|Transport|Mounted|Aircraft/i.test(u.kw || '')) return false;
    return unitRole11e(u, C) === 'screen';
  }

  function isUnitOnHomeRow(u, C, cur) {
    if (!u || !M.zoneRect || !(u.models && u.models.length)) return false;
    var zr = M.zoneRect(C.cfg.map, u.p, C.board);
    if (!zr) return false;
    return u.models.some(function (m) {
      var q = cur ? (cur.find(function (z) { return z.id === m.id; }) || m) : m;
      return q.placed !== false &&
        q.x >= zr[0] - 1e-6 && q.x <= zr[2] + 1e-6 &&
        q.y >= zr[1] - 1e-6 && q.y <= zr[3] + 1e-6;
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

  function clampZ(p, x0, y0, x1, y1) {
    if (!p) return null;
    return {
      x: Math.max(x0 + 1, Math.min(x1 - 1, p.x)),
      y: Math.max(y0 + 1, Math.min(y1 - 1, p.y))
    };
  }

  function dmgOf(v) {
    return (v.models || []).reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : R.Wof(v, m.j);
      return s + (mx > 1 ? mx - (m.w != null ? m.w : mx) : 0);
    }, 0);
  }

  function bgStartOf(u) {
    return u.n - (u.ln || 0);
  }

  function bgAliveOf(u) {
    return (u.models || []).filter(function (m) { return !m.ld; }).length;
  }

  function hasU(u, name) {
    return !!(u && (u.name === name || u.ldr === name));
  }

  function nearOf(x, pred, C, curAll) {
    var altCtx = curAll ? Object.assign({}, C, { all: curAll }) : C;
    return C.units.filter(function (t) {
      return t.p === x.p && t.status === 'placed' && (t.models || []).length && pred(t) && R.edU(x, t, altCtx) <= 3;
    });
  }

  function needT(u, C) {
    return u.p === C.ap && u.status === 'placed' && !u.tested &&
      !isNaN(R.Ldn(u, C)) && (R.half(u) || u.bs);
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

    var screenSet = D.ROLE_SCREEN_11E;
    var artSet = D.ROLE_ARTILLERY_11E;
    var gunSet = D.ROLE_GUNLINE_11E;

    if (/Artillery/i.test(kw) || (artSet && artSet.has(nm))) return 'artillery';
    if (/Transport/i.test(kw)) return 'transport';
    if (screenSet && screenSet.has(nm)) return 'screen';
    if (gunSet && gunSet.has(nm)) return 'gunline';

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
      if (prof.charge && prof.charge.chargeWithMeleeOnly && role !== 'melee' && role !== 'hybrid') {
        return false;
      }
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
      if (new RegExp('\\b' + list[i] + '\\b', 'i').test(kw)) {
        return 1.28 - i * 0.06;
      }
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

    var objs = C.terrain.obj || [];
    var onObj = (t.models || []).some(function (m) {
      return objs.some(function (o) { return M.objIn(m, o, C.terrain); });
    });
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
    var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 8;
    var hooks = getHooks(C, u.p);
    if (typeof hooks.chargeLimit === 'function') {
      var custom = hooks.chargeLimit(u, lim, C, profile);
      if (typeof custom === 'number' && !isNaN(custom)) lim = custom;
    }
    return lim;
  }

  function chCands(u, ctx) {
    var C = normCtx(ctx);
    if (!shouldUnitCharge11e(u, null, C)) return [];
    var profile = getActiveProfile(C, u.p);
    var lim = chargeLimitFor(u, C, profile);
    var objs = C.terrain.obj || [];
    var meleeWeight = (profile.roleWeights && profile.roleWeights.melee) || 1.0;
    var shPen = R.isShaken && R.isShaken(u, C) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
    var chBonus = mvMod.chargeBonus || 0;

    return R.chTargets(u, C)
      .filter(function (x) { return shouldUnitCharge11e(u, x.t, C); })
      .map(function (x) {
        var g = Math.max(0, (x.d - x.e) + shPen - chBonus);
        var on = (x.t.models || []).some(function (m) {
          return objs.some(function (o) { return M.objIn(m, o, C.terrain); });
        });
        var ss = R.WPof(u, C)
          .filter(function (w) { return w.t === 'm' && R.usable(w); })
          .map(function (w) {
            return scoreTarget({ kind: 'melee', uid: u.id, w: w, tid: x.t.id, by: u.p }, true, C);
          })
          .reduce(function (b, s) { return !b || s.score > b.score ? s : b; }, null) || { score: 0, vi: false };
        var objBoost = on ? (0.85 + 0.35 * (profile.objectiveBias || 1.0)) : 1.0;
        return Object.assign({}, x, {
          g: g,
          on: on,
          vi: ss.vi,
          cs: (ss.score * meleeWeight * objBoost) / Math.max(2, g)
        });
      })
      .filter(function (x) { return x.g <= lim; });
  }

  function liveModel(m, allList) {
      if (!Array.isArray(allList)) return m;
      for (var i = 0; i < allList.length; i++) {
        if (allList[i].id === m.id) return allList[i];
      }
      return m;
    }

    function heldObjectiveOf(u, C) {
      var objs = C.terrain.obj || [];
      var E = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });
      for (var i = 0; i < objs.length; i++) {
        var o = objs[i];
        var onIt = (u.models || []).some(function (m) {
          var lm = liveModel(m, C.all);
          return lm.placed !== false && M.objIn(lm, o, C.terrain);
        });
        if (!onIt) continue;
        var stickySafe = C.stk[i] === u.p &&
          !E.some(function (e) { return G.dist(e, o) <= 12; });
        if (!stickySafe) return { idx: i, obj: o };
      }
      return null;
    }
  
    function hasBackupOnObj(u, obj, C) {
      return C.units.some(function (z) {
        return z.p === u.p && z.id !== u.id && z.status === 'placed' &&
          (z.models || []).length && !z.bs &&
          (z.models || []).some(function (m) {
            var lm = liveModel(m, C.all);
            return lm.placed !== false && M.objIn(lm, obj, C.terrain);
          });
      });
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
  
      // If sole holder of an objective, hold it unless an enemy threatens that objective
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
      if (v.length) return v.sort(function (a, b) { return b.cs - a.cs; })[0];
  
      var onObjTgt = m.filter(function (x) { return x.on; }).sort(function (a, b) { return b.cs - a.cs; })[0];
      if (onObjTgt) return onObjTgt;
  
      // If already close enough for a reliable charge, commit instead of standing idle
      var closeCap = Math.min(lim, 6);
      var closeTgt = m.filter(function (x) { return x.g <= closeCap; })
        .sort(function (a, b) { return a.g - b.g || b.cs - a.cs; })[0];
      return closeTgt || null;
    }

  /* ---- Deployment & Transport Loading ---- */

  function aiLoad(u, t, C, profile) {
    var a = ancU(C);
    if (a && a.id === u.id) return false;

    // Hard faction datasheet legality check (e.g., Chaos Rhino vs Terminators, Kill Rig vs non-Snaggas, Devilfish vs Kroot)
    var fid = C.arm && C.arm[u.p] && C.arm[u.p].f;
    var facHooks = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    if (facHooks && typeof facHooks.canEmbark === 'function' && !facHooks.canEmbark(u, t, C)) {
      return false;
    }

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
    var m = {};
    var used = {};
    var capMap = D.CAP || {};

    C.units
      .filter(function (t) { return t.p === C.p && /Transport/.test(t.kw || ''); })
      .forEach(function (t) { used[t.id] = 0; });

    C.units
      .filter(function (u) {
        return u.p === C.p && /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '') &&
          !(R.hasDeepStrike11e && R.hasDeepStrike11e(u)) && u.status === 'pending';
      })
      .forEach(function (u) {
        var t = C.units.find(function (tr) {
          return tr.p === C.p && /Transport/.test(tr.kw || '') &&
            used[tr.id] + (u.models || []).length <= (capMap[tr.name] || 0) &&
            aiLoad(u, tr, C, profile);
        });
        if (t) {
          m[u.id] = t.id;
          used[t.id] += (u.models || []).length;
        }
      });
    return m;
  }

  function aiAncA(u, x0, y0, x1, y1, C) {
    var a = ancU(C);
    return a && a.id === u.id ? clampZ(homeObj(C), x0, y0, x1, y1) : null;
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
    var c = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    var r = ruins
      .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
      .reduce(function (b, p) { return !b || G.dist(p, c) < G.dist(b, c) ? p : b; }, null);
    return r && clampZ(r, x0, y0, x1, y1);
  }

  function deployRoleOf(x, C, profile) {
    var dep = (profile && profile.deploy) || {};
    if (Array.isArray(dep.reservesUnits) && dep.reservesUnits.indexOf(x.name) >= 0) return 'res';
    if (Array.isArray(dep.backlineUnits) && dep.backlineUnits.indexOf(x.name) >= 0) return 'back';
    if (Array.isArray(dep.screenUnits) && dep.screenUnits.indexOf(x.name) >= 0) return 'scr';
    if (Array.isArray(dep.forwardUnits) && dep.forwardUnits.indexOf(x.name) >= 0) return 'fwd';

    if (R.hasDeepStrike11e && R.hasDeepStrike11e(x)) return 'res';
    var uRole = unitRole11e(x, C);
    if (uRole === 'artillery' || uRole === 'gunline' || /Artillery|Heavy/.test(x.kw || '')) return 'back';
    if (uRole === 'screen') return 'scr';
    return 'fwd';
  }

  function aiDeployStep(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var pend = C.units.filter(function (u) { return u.p === C.p && u.status === 'pending'; });
    if (!pend.length) return false;

    var inf = function (x) { return /Infantry/.test(x.kw || '') && !/Mounted/.test(x.kw || ''); };
    var u = pend.find(function (x) { return (x.kw || '').indexOf('Transport') >= 0; }) ||
      pend.find(inf) ||
      pend[0];

    var capMap = D.CAP || {};
    var room = function (t) {
      return (capMap[t.name] || 0) - C.units
        .filter(function (c) { return c.inT === t.id && c.status === 'embarked'; })
        .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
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
    var ds = ((R.hasDeepStrike11e && R.hasDeepStrike11e(u)) || role(u) === 'res') &&
      used + u.cost + uCargoCost <= C.cfg.points * 0.50;
    var tr = !ds && inf(u)
      ? C.units.find(function (t) {
          return t.p === C.p && t.status === 'placed' && (t.kw || '').indexOf('Transport') >= 0 &&
            room(t) >= (u.models || []).length && aiLoad(u, t, C, profile);
        })
      : null;

    var us;
    var txt;
    if (ds) {
      us = C.units.map(function (x) {
        return x.id === u.id
          ? Object.assign({}, x, {
              status: 'reserves',
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            })
          : x;
      });
      txt = u.label + ' has Deep Strike and is held in Strategic Reserves (' + (used + u.cost) + ' of ' + (C.cfg.points * 0.50) + ' pts allowed).';
    } else if (tr) {
      us = C.units.map(function (x) {
        return x.id === u.id
          ? Object.assign({}, x, {
              status: 'embarked',
              inT: tr.id,
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            })
          : x;
      });
      txt = u.label + ' is deployed embarked in ' + tr.label + ' (removed from the grid).';
    } else {
      var rl = rr(u);
      var k = C.units.filter(function (x) { return x.p === C.p && x.status === 'placed' && rr(x) === rl; }).length;
      var zr = M.zoneRect(C.cfg.map, C.p, C.board);
      var zx0 = zr[0], zy0 = zr[1], zx1 = zr[2], zy1 = zr[3];
      var dw = C.cfg.map === 'dow';
      var cxm = (zx0 + zx1) / 2;
      var cym = (zy0 + zy1) / 2;
      var lat = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 6;
      var defaultAnchor = rl === 'fwd'
        ? (dw ? { x: cxm + lat, y: zy1 - 2 } : { x: zx1 - 2, y: cym + lat })
        : rl === 'scr'
          ? (dw ? { x: k % 2 ? zx1 - 3 : zx0 + 3, y: zy1 - 3 } : { x: zx1 - 3, y: k % 2 ? zy1 - 3 : zy0 + 3 })
          : (dw ? { x: cxm + lat, y: zy0 + 2.5 } : { x: zx0 + 2.5, y: cym + lat });

      var rect = { x0: zx0, y0: zy0, x1: zx1, y1: zy1 };
      var hookAnchor = typeof hooks.deployAnchor === 'function'
        ? hooks.deployAnchor(u, rect, C, profile)
        : null;

      var anchor = aiAncA(u, zx0, zy0, zx1, zy1, C) ||
        aiRuinA(u, zx0, zy0, zx1, zy1, C, profile) ||
        hookAnchor ||
        defaultAnchor;

      var oth = C.all.filter(function (m) { return m.id.indexOf(u.id) !== 0; });
      var t = G.autoLayout(
        C.cfg.map, C.p, u.models.length, oth, undefined,
        u.models[0].r, u.kw, anchor, u.models[0], C.board, C.terrain
      );
      us = C.units.map(function (x) {
        if (x.id !== u.id) return x;
        return t
          ? Object.assign({}, x, {
              status: 'placed',
              models: x.models.map(function (m, i) {
                return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y });
              })
            })
          : Object.assign({}, x, {
              status: 'reserves',
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            });
      });
      txt = t
        ? u.label + ' is deployed on the ' + (rl === 'fwd' ? 'forward edge' : rl === 'scr' ? 'flank' : 'backline') +
          ' of its deployment zone (' + profile.label + ').'
        : u.label + ' is held in Reserves.';
    }

    if (A.setUnits) A.setUnits(us);
    if (A.say) A.say('Player B (AI): ' + txt);
    if (A.advance) A.advance(us, C.p);
    if (A.aiR) return A.aiR('Player B (AI) deployment', txt);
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
    var nearE = function (u) {
      if (!E.length || !(u.models && u.models.length)) return 99;
      var best = 99;
      u.models.forEach(function (m) {
        E.forEach(function (e) {
          var d = G.dist(m, e);
          if (d < best) best = d;
        });
      });
      return best;
    };
    var lines = [];
    var dice = [];

    C.units.filter(function (u) { return needT(u, C); }).forEach(function (t) {
      if (!A.bsRoll) return;
      var r = A.bsRoll(t);
      dice.push({ l: 'Battleshock 2D6: ' + t.label, v: [r.a, r.b], ok: r.pass });
      lines.push(
        'Battleshock test: ' + t.label + ' (strength ' + R.strength(t) + ', Ld ' + R.Ldn(t, C) + '+) rolled ' +
        (r.a + r.b) + '. ' + (r.pass ? 'Passed: not Battleshocked.' : 'Failed: Battleshocked (0 Objective Control).')
      );
    });

    if (typeof hooks.onCommand === 'function') {
      var cmdRes = hooks.onCommand(C, A, {
        lines: lines,
        dice: dice,
        mine: mine,
        enemies: E,
        nearE: nearE,
        profile: profile
      });
      if (cmdRes && Array.isArray(cmdRes.lines)) lines.push.apply(lines, cmdRes.lines);
      if (cmdRes && Array.isArray(cmdRes.dice)) dice.push.apply(dice, cmdRes.dice);
    }

    if (!lines.length) return 'done';
    if (A.aiR) return A.aiR('Player B (AI): Command Phase Summary', lines, dice, 'next');
    return true;
  }

  /* ---- Movement Phase, Cover Staging & Reserves Arrival ---- */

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
        var dx = Math.cos(th) * t;
        var dy = Math.sin(th) * t;
        var p = { x: c0.x + dx, y: c0.y + dy };
        var inR = G.inRuin(p, C.terrain);
        var distQ = G.dist(p, Q);

        // Branch-and-bound: skip expensive moveCheck & ptLos if even best-case cover bonus cannot beat current best `b`
        var bestPossibleDelta = inR ? (-6 * coverScale) : 0;
        if (b && (distQ + bestPossibleDelta) >= b.s - 1e-6) continue;

        var hidden15 = inR && E.every(function (e) { return G.dist(p, e) > 15.7; });
        var coverDelta;
        if (hidden15) {
          coverDelta = -6 * coverScale;
        } else if (inR) {
          coverDelta = 0; // Inside Ruin -> (!ex || inR) is always true; skip redundant ptLos raycasts!
        } else {
          var ex = E.some(function (e) { return G.dist(p, e) <= 30 && G.ptLos(p, e, p, e, C.terrain); });
          coverDelta = ex ? (12 * coverScale) : 0;
        }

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
    // 11th Edition 20.04: Strategic Reserves & Deep Strike cannot arrive in Battle Round 1
    if (C.bt.round < 2 || !A.arrive) return;
    var curList = Array.isArray(liveCur) ? liveCur : C.all.map(function (m) { return Object.assign({}, m); });
    var resUnits = C.units.filter(function (x) { return x.p === C.p && x.status === 'reserves' && x.ra !== C.tNo; });
    if (!resUnits.length) return;

    var cc0 = ctrlOf(C);
    var objs = C.terrain.obj || [];
    var tg = C.units.find(function (t) {
      return t.p !== C.p && t.status === 'placed' && (t.models || []).length && /Vehicle|Character/.test(t.kw || '');
    });
    var o = mids(C).find(function (ob) {
      var idx = objs.indexOf(ob);
      return idx >= 0 && cc0[idx] && cc0[idx].h !== C.p;
    });
    var anchor = o || (tg ? G.cen(tg) : objs[0]);

    resUnits.forEach(function (u) {
      if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ra: C.tNo }); });
      var arrCtx = Object.assign({}, C, { all: curList });
      var t = G.autoLayout(
        null, C.p, u.models.length, curList,
        {
          rect: [0, 0, C.board.W, C.board.H],
          pm: function (q) { return !R.resOk(q.x, q.y, u, arrCtx); }
        },
        u.models[0].r, u.kw, anchor, u.models[0], C.board, C.terrain
      );
      if (t) {
        var placedModels = u.models.map(function (m, i) {
          return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y });
        });
        A.arrive(u, placedModels);
        placedModels.forEach(function (pm) {
          var q = curList.find(function (z) { return z.id === pm.id; });
          if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
          else curList.push(Object.assign({}, pm, { p: u.p }));
        });
        if (Array.isArray(outLines)) {
          outLines.push('Reserves arrival: ' + u.label + ' arrives on the battlefield (>8" from all enemies).');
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
    var nd = function (pt, L) {
      return Math.min.apply(null, L.map(function (o) { return G.dist(pt, o); }));
    };
    var cur = C.all.map(function (m) { return Object.assign({}, m); });
    var lines = [];
    var dice = [];
    var trails = [];
    var done = new Set();
    var movedT = new Set();
    var movedType = {};
    var last = null;
    var objs = C.terrain.obj || [];
    var fdeck = D.FDECK || {};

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
              models: tr.models.map(function (m) { return Object.assign({}, m, cur.find(function (z) { return z.id === m.id; })); }),
              mv: { locked: true, moved: true, type: movedType[tr.id] }
            });
          } else if (movedT.has(tr.id)) return;

          var disCtx = Object.assign({}, C, { all: cur });
          var disMode = R.disMode11e ? R.disMode11e(tr, false, disCtx, c) : (tr.mv && tr.mv.moved ? 'Rapid Disembark' : 'Tactical Disembark');
          var shockDis = disMode === 'Shock Disembark';
          if (tr.mv && (tr.mv.type === 'Fall Back' || (tr.mv.type === 'Advance' && !shockDis))) return;

          var mvd = !!(tr.mv && tr.mv.moved);
          var T0 = tr.models[0];
          var cc0 = ccCached;
          var en = E.length ? Math.min.apply(null, E.map(function (e) { return G.ed(T0, e); })) : 99;
          // Drive Transports off the home row first before disembarking unless enemies are right at the border!
          if (!mvd && isUnitOnHomeRow(tr, C, cur) && en > 10) return;

          var oD = function (r) {
            return objs.some(function (o, i) { return cc0[i] && cc0[i].h !== C.p && G.ed(T0, { x: o.x, y: o.y, r: 0 }) <= r; });
          };
          var cRole = unitRole11e(c, C);
          var isRanged = cRole === 'gunline' || cRole === 'artillery';
          var assaultDis = disMode === 'Assault Disembark' || asl(tr, disCtx);
          var baseDisDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 11;

          var ok;
          if (typeof hooks.shouldDisembark === 'function') {
            var hookOk = hooks.shouldDisembark(c, tr, {
              moved: mvd,
              enemyDist: en,
              objWithin: oD,
              assaultDisembark: assaultDis,
              shockDisembark: shockDis,
              mode: disMode,
              role: cRole,
              isRanged: isRanged,
              late: late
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
              status: 'placed',
              inT: null,
              ed: true,
              dis: true,
              mv: null,
              models: c.models.map(function (m, idx) {
                return Object.assign({}, m, { placed: true, x: pos[idx].x, y: pos[idx].y });
              })
            }));
          }
          var disDesc = !mvd
            ? '. Tactical Disembark: the unit may move, shoot and charge.'
            : assaultDis
              ? '. Assault Disembark: the unit may shoot and declare a Charge.'
              : shockDis
                ? '. Shock Disembark: the Transport Advanced, so the unit may shoot but cannot charge.'
                : '. Rapid Disembark: the Transport moved, so the unit may shoot but cannot move or charge.';
          lines.push('Disembark: ' + c.label + ' disembarks from ' + tr.label + disDesc);
          if (A.say) A.say(pl(C.p) + ': ' + c.label + ' disembarks from ' + tr.label + ' (' + disMode + ').');
        });
    };

    dis(false);
    var arrRound = mvCfg.aggressiveDeepStrikeRound != null ? mvCfg.aggressiveDeepStrikeRound : 2;
    if (C.bt.round >= Math.max(2, arrRound)) {
      aiArr(C, A, cur, lines);
    }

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
        // Front-to-back tie-break so front units clear lanes for back-row units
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
      var cc = ccCached;
      var open = objs.filter(function (o, i) { return !cc[i] || cc[i].h !== C.p; });
      var heldObj = heldObjectiveOf(u, curCtx);
      var hold = !!(heldObj && !hasBackupOnObj(u, heldObj.obj, curCtx));

      var ids = u.models.map(function (m) { return m.id; });
      var start = {};
      liveModels.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a }; });
      var stay = function () {
        if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { mv: { type: 'Normal', adv: 0, start: start, locked: true, moved: false } }); });
      };

      var Mv = R.Mof(u, C);
      var uRole = unitRole11e(u, C);
      var anc = ancCached;
      var isA = !!(anc && anc.id === u.id);
      var home = homeCached;
      var onH = home && liveModels.some(function (m) { return M.objIn(m, home, C.terrain); });
      var inHome = isUnitOnHomeRow(u, C, cur);
      var isHomeScreen = isHomeScreenRole(u, C);
      // Only screening (Home Anchor), artillery, or immobile M0 fortifications may camp on the home row!
      var canCampHome = !(Mv > 0) || uRole === 'artillery' || (isHomeScreen && isA);
      var canStayHome = !(Mv > 0) || uRole === 'artillery' || (isHomeScreen && isA && onH);
      var mustLeaveHome = inHome && !canStayHome;

      if (!(Mv > 0)) {
        stay();
        return true;
      }
      if (isA && onH && canStayHome) {
        stay();
        return true;
      }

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
          c0: c0,
          enemies: E,
          visibleEnemies: visEnemies,
          canSeeEnemy: canSeeEnemy,
          cur: cur,
          done: done,
          ctrl: cc,
          openObjs: open,
          isAnchor: isA,
          hasCargo: hasCargo,
          hold: hold && !mustLeaveHome,
          role: uRole,
          ne0: ne0
        }, C, profile);
        if (pick) {
          if (pick.stay) {
            if (!mustLeaveHome) { stay(); return true; }
          } else if (pick.target) {
            hookTarget = pick;
          }
        }
      }

      // Rule 1: If sole holder of an objective (outside mandatory home-row push), hold it and shoot
      if (!mustLeaveHome && hold && !hasCargo && !(hookTarget && hookTarget.overrideHold)) {
        stay();
        return true;
      }

      var kiteMode = false;
      var Q = null;
      var toObj = false;
      var artKiteDist = mvCfg.kiteArtilleryBelowDist != null ? mvCfg.kiteArtilleryBelowDist : 12;
      var gunKiteDist = mvCfg.kiteGunlineBelowDist != null ? mvCfg.kiteGunlineBelowDist : 10;

      if (hookTarget && hookTarget.target) {
        Q = hookTarget.target;
        toObj = !!hookTarget.toObj;
      } else if (isA && !onH && home && canCampHome) {
        Q = home;
        toObj = true;
      } else if (uRole === 'artillery') {
        if (ne0 > artKiteDist && hasShot) { stay(); return true; }
        if (ne0 <= artKiteDist && E.length) {
          var nE = E.reduce(function (b, e) { return !b || G.dist(c0, e) < G.dist(c0, b) ? e : b; }, null);
          var thA = Math.atan2(c0.y - nE.y, c0.x - nE.x);
          Q = {
            x: Math.max(2, Math.min(C.board.W - 2, c0.x + Math.cos(thA) * Mv)),
            y: Math.max(2, Math.min(C.board.H - 2, c0.y + Math.sin(thA) * Mv))
          };
          kiteMode = true;
        }
      } else if (uRole === 'gunline') {
        if (ne0 <= gunKiteDist && E.length && !mustLeaveHome) {
          var nEg = E.reduce(function (b, e) { return !b || G.dist(c0, e) < G.dist(c0, b) ? e : b; }, null);
          var thG = Math.atan2(c0.y - nEg.y, c0.x - nEg.x);
          Q = {
            x: Math.max(2, Math.min(C.board.W - 2, c0.x + Math.cos(thG) * Mv)),
            y: Math.max(2, Math.min(C.board.H - 2, c0.y + Math.sin(thG) * Mv))
          };
          kiteMode = true;
        } else if (!mustLeaveHome && canSeeEnemy && hasShot && !open.length) {
          stay();
          return true;
        }
      }

      var near = function (L) {
        return L.reduce(function (b, o) { return !b || G.dist(c0, o) < G.dist(c0, b) ? o : b; }, null);
      };

      // Rule 2 & Rule 4: Pick the closest open objective or enemy
      if (!Q) {
        var openNml = mustLeaveHome ? open.filter(function (o) { return o !== home; }) : open;
        var nearOpenObj = near(openNml.length ? openNml : open);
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
          var bias = profile.objectiveBias || 1.0;
          toObj = !!(nearOpenObj && dObj <= dEn * bias);
          Q = toObj ? nearOpenObj : nearEnemy;
        }
      }
      if (!Q && mustLeaveHome) {
        Q = nmlFallback;
        toObj = true;
      }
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
      var canChargeAfterAdv = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance || u.ru);
      // Do not Advance if a Normal Move puts a melee/hybrid unit in charge range (11e 09.06 / 11.02)
      var inChargeWindow = canChargeUnit && !canChargeAfterAdv && E.length > 0 && (ne0 - Mv) <= chLim;

      var adv;
      if (kiteMode || hasFiringCargo) {
        adv = false;
      } else if (hookTarget && typeof hookTarget.adv === 'boolean') {
        adv = hookTarget.adv;
      } else if (!canSeeEnemy && !inChargeWindow && !(uRole === 'artillery' && hasShot)) {
        adv = true;
      } else if (uRole === 'gunline' || uRole === 'artillery' || inChargeWindow) {
        adv = false;
      } else if (mvCfg.advanceCavalryAndVehicles && /Mounted|Vehicle/.test(u.kw || '') && !/Walker/.test(u.kw || '') && ne0 > 8) {
        adv = true;
      } else if (mvCfg.advanceVehiclesToMidboard && /Vehicle/.test(u.kw || '') && G.dist(c0, Q) > 10) {
        adv = true;
      } else if (hasCargo && G.dist(c0, Q) > 12) {
        adv = true;
      } else {
        adv = ne0 > (Mv + 12 / (profile.advanceBias || 1)) && mr < ne0 - Mv;
      }

      var baseAdvBonus = mvMod.advanceBonus || 0;
      var advState = {
        adv: adv,
        roll: adv ? R.r6() : 0,
        bonus: baseAdvBonus,
        ne0: ne0,
        target: Q,
        isAnchor: isA,
        hasCargo: hasCargo,
        role: uRole,
        kiteMode: kiteMode
      };
      if (typeof hooks.modifyAdvance === 'function') {
        var modRes = hooks.modifyAdvance(u, advState, C, A, profile);
        if (modRes && typeof modRes === 'object') {
          if (typeof modRes.adv === 'boolean') advState.adv = modRes.adv;
          if (typeof modRes.roll === 'number') advState.roll = modRes.roll;
          if (typeof modRes.bonus === 'number') advState.bonus = modRes.bonus;
        } else if (typeof modRes === 'number') {
          advState.bonus += modRes;
        }
      }
      adv = !!advState.adv;
      if (adv && !advState.roll) advState.roll = R.r6();

      var rawRoll0 = adv ? advState.roll : 0;
      var extraAdvBonus = adv ? ((advState.bonus || 0) - baseAdvBonus) : 0;
      var totalAdv0 = adv ? (rawRoll0 + (advState.bonus || 0)) : 0;
      var rerolled = false;
      var rerollLabel = '';
      var rawRollFinal = rawRoll0;
      if (adv && typeof hooks.shouldRerollAdvance === 'function') {
        var rrRes = hooks.shouldRerollAdvance(u, rawRoll0, C, A, profile);
        if (rrRes) {
          rerolled = true;
          rerollLabel = (typeof rrRes === 'object' && rrRes.label) ? rrRes.label : 'Advance re-roll';
          rawRollFinal = R.r6();
        }
      }
      // Store raw D6 (+ any custom hook delta beyond mvMod.advanceBonus); R.maxMv() applies mvMod.advanceBonus once
      var storedAdv = adv ? Math.max(0, rawRollFinal + extraAdvBonus) : 0;
      var A0 = totalAdv0;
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
          : toObj
            ? d
            : Math.max(0, d - enemyStopDist);

      // Never let a short stopDist freeze a non-screen/non-artillery unit on the home row!
      if (mustLeaveHome && (lim < 0.5 || (!(isA && canCampHome) && lim < 1.0))) {
        Q = nmlFallback;
        toObj = true;
        hookTarget = null;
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
        var mxx = R.maxMv(fk, curCtx);
        var b = null;
        var maxStep = Math.min(mxx, lim);
        var baseTh = Math.atan2(Q.y - c0.y, Q.x - c0.x);
        var stepDec = (!isRetry && maxStep > 3) ? 1.0 : 0.5;
        for (var t = maxStep; t >= 0.5 && !b; t -= stepDec) {
          for (var ai = 0; ai < angles.length; ai++) {
            var th = baseTh + angles[ai];
            var dx = Math.cos(th) * t;
            var dy = Math.sin(th) * t;
            if (!R.moveCheck(ids, dx, dy, fk, curCtx)) {
              b = { dx: dx, dy: dy, t: t, fk: fk, pv: pv, mx: mxx };
              break;
            }
          }
        }
        if (!b && stepDec > 0.5 && maxStep >= 0.5) {
          for (var ai2 = 0; ai2 < angles.length; ai2++) {
            var th2 = baseTh + angles[ai2];
            var dx2 = Math.cos(th2) * 0.5;
            var dy2 = Math.sin(th2) * 0.5;
            if (!R.moveCheck(ids, dx2, dy2, fk, curCtx)) {
              b = { dx: dx2, dy: dy2, t: 0.5, fk: fk, pv: pv, mx: mxx };
              break;
            }
          }
        }
        return b;
      }).filter(Boolean);

      if (typeof hooks.filterMoveCandidates === 'function') {
        var filtered = hooks.filterMoveCandidates(u, cand, {
          c0: c0,
          target: Q,
          enemies: E,
          cur: cur,
          hookTarget: hookTarget
        }, C, profile);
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

      // Stage Infantry in Ruins for 15" Hidden / Cover, but do not pull them off an objective they can reach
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
      var moved = !!(best && G.coh(nm).ok);
      if (!moved) {
        if (mustLeaveHome && !isRetry) return false; // Defer to Pass 2 once front-row units clear out!
        stay();
        return true;
      }

      if (A.patchU) {
        A.patchU(u.id, function (x) {
          return Object.assign({}, x, {
            models: nm,
            mv: {
              type: fake.mv.type,
              adv: storedAdv,
              start: start,
              locked: true,
              moved: true,
              rot: best.fk.mv.rot || 0,
              rotd: !!best.pv
            }
          });
        });
      }
      nm.forEach(function (m) { setCur(m.id, m.x, m.y); });
      if ((u.kw || '').indexOf('Transport') >= 0) movedT.add(u.id);
      movedType[u.id] = fake.mv.type;
      last = u.id;

      var targetDesc = (hookTarget && hookTarget.label)
        ? hookTarget.label
        : (toObj ? 'Objective ' + (objs.indexOf(Q) + 1) : 'the nearest enemy');

      var txt = u.label + ' ' +
        (kiteMode
          ? 'kites back away from nearby enemies'
          : (adv ? 'Advances' : 'moves') + ' toward ' + targetDesc +
            (!canSeeEnemy && adv ? ' (no enemy visible)' : '')) +
        ': ' + best.t.toFixed(1) + ' of up to ' + best.mx + ' Units' +
        (best.pv ? ', after free 90\u00b0 rotation' : '') +
        '. Coherency check passed.' +
        (rerolled ? ' ' + rerollLabel + ': the Advance roll of ' + A0 + ' was re-rolled once to ' + AVal + '.' : '');

      trails.push({
        uid: u.id,
        label: u.label,
        oldModels: liveModels.map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
        fromCen: c0,
        toCen: G.cen({ models: nm }),
        note: txt,
        advRoll: adv ? AVal : null
      });
      lines.push(txt);
      if (A.say) A.say(pl(C.p) + ': ' + txt);
      if (adv) {
        dice.push({ l: u.label + ' Advance roll (1D6)', v: [A0] });
        if (rerolled) dice.push({ l: u.label + ' ' + rerollLabel + ' (final Advance roll)', v: [AVal] });
      }
      return true;
    };

    var retryMovers = [];
    movers.forEach(function (u) {
      if (!runSingleMover(u, false)) retryMovers.push(u);
    });
    retryMovers.forEach(function (u) {
      runSingleMover(u, true);
    });

    dis(true);

    var holdNext = false;
    if (typeof hooks.onEndOfMovement === 'function') {
      var eom = hooks.onEndOfMovement(cur, C, A, {
        lines: lines,
        dice: dice,
        trails: trails,
        profile: profile
      });
      if (eom && Array.isArray(eom.lines)) lines.push.apply(lines, eom.lines);
      if (eom && Array.isArray(eom.dice)) dice.push.apply(dice, eom.dice);
      if (eom && (eom.holdNext || eom.queued)) holdNext = true;
    }

    if (!lines.length) return 'done';
    if (A.setAiTrails) A.setAiTrails(function (t) { return t.concat(trails); });
    if (last && A.setOv) A.setOv(last);
    if (A.aiR) return A.aiR('Player B (AI): Movement Phase Summary', lines, dice, holdNext ? null : 'next');
    return true;
  }

  /* ---- Shooting Phase Driver ---- */

  function aiShoot(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);

    if (typeof hooks.beforeShoot === 'function' && hooks.beforeShoot(C, A, profile)) {
      return true;
    }

    // Generic AI Plunder Secondary Action (when 'plunder' is active in hand)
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
          if (A.aiR) {
            return A.aiR('Plunder: ' + pu.label, 'Player B (AI) unit ' + pu.label + ' plunders ' + feats[0].label + ' (+5 Secondary VP at End of Turn).');
          }
          return true;
        }
      }
    }

    var best = null;
    var hasEnemyPlaced = C.units.some(function (t) { return t.p !== C.p && t.status === 'placed' && (t.models || []).length; });
    if (!hasEnemyPlaced) return 'done';

    C.units
      .filter(function (u) { return u.p === C.p && u.status === 'placed' && (u.models || []).length && !R.cant(u, null, C); })
      .forEach(function (u) {
        R.WPof(u, C)
          .filter(function (w) {
            return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) && !(u.shot || []).includes(w.n);
          })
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

    if (!best) return 'done';
    var u = C.units.find(function (x) { return x.id === best.c.uid; });
    var t = C.units.find(function (x) { return x.id === best.c.tid; });

    if (typeof hooks.onBeforeUnitShoot === 'function') {
      hooks.onBeforeUnitShoot(u, t, best.c.w, C, A, profile);
    }

    if (A.say) A.say(pl(C.p) + ': ' + u.label + ' targets ' + t.label + ' with ' + best.c.w.n + '.');
    if (A.setCb) A.setCb(best.c);
    return true;
  }

  /* ---- Charge Phase Driver ---- */

  function ordO(x, C, profile) {
    var chPrio = profile && profile.charge && profile.charge.priorityOrder;
    var hooks = getHooks(C, x ? x.p : C.p);
    var hookPrio = typeof hooks.priorityOrder === 'function'
      ? hooks.priorityOrder(C, profile)
      : hooks.priorityOrder;
    var L = Array.isArray(chPrio) && chPrio.length
      ? chPrio
      : (Array.isArray(hookPrio) ? hookPrio : []);
    var i = L.findIndex(function (n) { return x.name === n || x.ldr === n; });
    return (fst(x, C) ? -10 : 0) + (i < 0 ? 9 : i);
  }

  function aiCharge(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var profile = getActiveProfile(C);
    var hooks = getHooks(C);
    var eligible = C.units
      .filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length &&
          !R.cantCh(x, C) && R.hasM(x, C) && shouldUnitCharge11e(x, null, C);
      })
      .sort(function (a, b) { return ordO(a, C, profile) - ordO(b, C, profile); });

    for (var i = 0; i < eligible.length; i++) {
      var u = eligible[i];
      var c = aiChargePick(u, C);
      if (c && typeof hooks.beforeCharge === 'function' && hooks.beforeCharge(u, c, C, A, profile)) {
        return true;
      }
      if (c) {
        var extraER = (typeof hooks.chargeExtraER === 'function' ? hooks.chargeExtraER(u, c, C, profile) : 0) || 0;
        if (A.say) A.say(pl(C.p) + ': ' + u.label + ' declares a charge on ' + c.t.label + '.');
        if (A.setCg) {
          A.setCg({
            uid: u.id,
            tids: [c.t.id],
            d: c.d,
            e: c.e + extraER,
            wp: c.wp
          });
        }
        return true;
      }
    }
    return 'done';
  }

  /* ---- Fight Phase, Pile In & Consolidate ---- */

  function aiPile(u, ctx) {
    var C = normCtx(ctx);
    var pos = {};
    var E = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });
    var start = {};
    var slid = 0;

    (u.models || []).forEach(function (m) {
      var b = null;
      E.forEach(function (o) {
        var d = G.ed(m, o);
        if (!b || d < b.d) b = { o: o, d: d };
      });
      start[m.id] = b
        ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
        : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'target', d0: 0 };
    });

    var cur = C.all.filter(function (o) { return o.placed !== false; }).map(function (o) { return Object.assign({}, o); });
    var curMap = new Map();
    cur.forEach(function (z) { curMap.set(z.id, z); });
    var ownMap = new Map();
    u.models.forEach(function (q) { ownMap.set(q.id, q); });
    var allById = new Map();
    C.all.forEach(function (z) { allById.set(z.id, z); });

    var modelAt = function (id) {
      return Object.assign({}, ownMap.get(id), pos[id]);
    };
    var setP = function (id, p) {
      pos[id] = p;
      var z = curMap.get(id);
      if (z) { z.x = p.x; z.y = p.y; }
    };
    var okM = function (id) {
      var a = modelAt(id);
      return E.some(function (o) { return G.inER(a, o); }) ||
        u.models.some(function (f) {
          return f.id !== id && G.ed(modelAt(f.id), a) <= 1.5 + 1e-9 && E.some(function (o) { return G.inER(modelAt(f.id), o); });
        });
    };
    var adv = function (m) {
      var s = start[m.id];
      var o = s.tid && allById.get(s.tid);
      var d = s.d0;
      setP(m.id, { x: s.x, y: s.y });
      if (!o || d <= 1e-6) return;
      var cDist = G.dist(s, o);
      if (cDist <= 1e-6) return;
      var others = cur.filter(function (z) { return z.id !== m.id; });
      for (var t = Math.min(3, Math.max(0, d - 0.05)); t > 0.04; t -= 0.2) {
        var n = { x: s.x + (o.x - s.x) / cDist * t, y: s.y + (o.y - s.y) / cDist * t };
        if (!R.pileErr(u, m, s, n, others, C)) {
          setP(m.id, n);
          break;
        }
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
        var f = fr[fi];
        var s = start[f.id];
        var o = s.tid && allById.get(s.tid);
        if (!o) continue;
        var p0 = modelAt(f.id);
        var dd = G.dist(p0, o) || 1;
        var vx = (p0.x - o.x) / dd;
        var vy = (p0.y - o.y) / dd;
        var ok = false;
        var fOthers = cur.filter(function (z) { return z.id !== f.id; });
        var steps = [1, 0.75, 0.5];
        var signs = [1, -1];
        for (var li = 0; li < steps.length && !ok; li++) {
          for (var si = 0; si < signs.length; si++) {
            var L = steps[li];
            var sg = signs[si];
            var ax = p0.x - o.x - vy * sg * L;
            var ay = p0.y - o.y + vx * sg * L;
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

    if (typeof hooks.beforeFight === 'function' && hooks.beforeFight(C, A, profile)) {
      return true;
    }

    var feList = fightEligible(C.p, C);
    var fbq = fightEligible(1 - C.ap, C).filter(function (x) { return C.fbk.indexOf(x.id) >= 0; });
    var pool = (fbq.length && fbq[0].p === C.p ? fbq : feList).filter(function (x) { return !skip.has(x.id); });
    var u = pool.find(function (x) { return x.cof && !x.fought; }) ||
      pool.find(function (x) { return x.pi; }) ||
      (!(fbq.length && fbq[0].p === C.p)
        ? pool.slice().sort(function (a, b) { return ordO(a, C, profile) - ordO(b, C, profile); })[0]
        : pool[0]);
    if (!u) return 'done';

    if (!u.pi) {
      var pos = aiPile(u, C);
      var nm = u.models.map(function (m) { return Object.assign({}, m, pos[m.id]); });
      var ok = G.coh(nm).ok;
      var mv = ok && u.models.some(function (m) { return G.dist(m, pos[m.id]) > 0; });
      if (A.patchU) {
        A.patchU(u.id, function (x) { return Object.assign({}, x, { pi: true, models: ok ? nm : x.models }); });
      }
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
          if (atk && atk.models && atk.models.length) {
            pk.push({ c: c, e: scoreTarget(c, false, C).score });
          }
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

    if (typeof hooks.onBeforeUnitFight === 'function') {
      hooks.onBeforeUnitFight(u, best.t, best, C, A, profile);
    }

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
    if (typeof hooks.onConsolidate === 'function') {
      return !!hooks.onConsolidate(unit, C, A);
    }

    // Generic consolidation fallback for factions using general.js directly
    var role = unitRole11e(unit, C);
    if (role === 'artillery' || role === 'aircraft') return false;
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== unit.p; });
    var objs = C.terrain.obj || [];
    var nearEnemy = unit.models.some(function (m) {
      return ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
    });
    if (!nearEnemy && !objs.length) return false;

    var start = {};
    unit.models.forEach(function (m) {
      var b = null;
      ens.forEach(function (o) {
        var d = G.ed(m, o);
        if (!b || d < b.d) b = { o: o, d: d };
      });
      if (b && nearEnemy) {
        start[m.id] = { x: m.x, y: m.y, tid: b.o.id, d0: b.d };
      } else {
        var q = null;
        objs.forEach(function (o, i) {
          var d = G.dist(m, o);
          if (!q || d < q.d) q = { o: o, d: d, i: i };
        });
        start[m.id] = q
          ? { x: m.x, y: m.y, tid: null, tx: q.o.x, ty: q.o.y, tn: 'Objective ' + (q.i + 1), d0: q.d }
          : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
      }
    });

    var build = function (frac) {
      var cur = C.all.filter(function (o) { return o.placed !== false; }).map(function (o) {
        return start[o.id] ? Object.assign({}, o, { x: start[o.id].x, y: start[o.id].y }) : o;
      });
      var pos = {};
      unit.models.forEach(function (m) {
        var s = start[m.id];
        var T = s.tid ? C.all.find(function (z) { return z.id === s.tid; }) : { x: s.tx, y: s.ty };
        var d = s.d0;
        var stop = s.tid ? 0.05 : 0;
        pos[m.id] = { x: s.x, y: s.y };
        var cDist = T ? G.dist(s, T) : 0;
        if (T && d > 0 && cDist > 1e-6) {
          for (var t = Math.min(3, d - stop) * frac; t > 0.04; t -= 0.1) {
            var n = { x: s.x + (T.x - s.x) / cDist * t, y: s.y + (T.y - s.y) / cDist * t };
            if (!R.pileErr(unit, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), C)) {
              pos[m.id] = n;
              break;
            }
          }
        }
        cur = cur.map(function (z) { return z.id === m.id ? Object.assign({}, z, pos[m.id]) : z; });
      });
      return pos;
    };

    var fracs = [1, 0.75, 0.5, 0.25];
    var bestPos = null;
    for (var fi = 0; fi < fracs.length; fi++) {
      var candPos = build(fracs[fi]);
      var nm = unit.models.map(function (m) { return Object.assign({}, m, candPos[m.id]); });
      if (G.coh(nm).ok && unit.models.some(function (m) { return G.dist(m, candPos[m.id]) > 0.1; })) {
        bestPos = candPos;
        break;
      }
    }
    if (!bestPos) return false;

    if (A.patchU) {
      A.patchU(unit.id, function (x) {
        return Object.assign({}, x, {
          models: x.models.map(function (m) { return Object.assign({}, m, bestPos[m.id]); })
        });
      });
    }
    if (A.say) A.say(pl(unit.p) + ': ' + unit.label + ' consolidated toward ' + (nearEnemy ? 'the nearest enemy' : 'the closest Objective') + '.');
    return true;
  }

  function conVenom(u, ctx, actions) {
    return runConsolidate(u, ctx, actions);
  }

  function conCus(u, ctx, actions) {
    return runConsolidate(u, ctx, actions);
  }

  /* ---- End of Turn & Master Step Dispatcher ---- */

  function aiEnd(ctx, actions) {
    var C = normCtx(ctx);
    var A = actions || {};
    var secCtx = Object.assign({}, C, { secPlayer: C.p, turnOwner: C.p });
    var rows = R.secRows(secCtx);
    var pDeck = (C.dk && C.dk[C.p]) || { mode: 'tactical', hand: [], disc: [] };
    var hand = pDeck.hand || [];

    // 1. Score any scorable Secondary card
    var k = hand.find(function (cardKey) {
      var row = rows.find(function (z) { return z.k === cardKey; });
      return row && row.vp > 0;
    });
    if (k) {
      var r = rows.find(function (z) { return z.k === k; });
      if (A.scoreCard) A.scoreCard(k, r.vp, C.p);
      if (A.aiR) return A.aiR('Secondary Mission: ' + r.n, 'Player B (AI) scores ' + r.n + ' for +' + r.vp + ' VP. ' + r.d);
      return true;
    }

    // 2. Tactical Mode End-of-Turn Discard (+1 CP): discard dead or overflow cards to farm +1 CP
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
            'Player B (AI) discards ' + (dRow ? dRow.n : deadCard) + (canFarmCp ? ' at End of Turn (+1 CP).' : '.')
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
      Command: aiCmd,
      Movement: aiMove,
      Shooting: aiShoot,
      Charge: aiCharge,
      Fight: aiFight,
      'End of Turn': aiEnd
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
    listProfiles: listProfiles,
    getActiveProfile: getActiveProfile,
    getFactionAI: getFactionAI,
    getHooks: getHooks,

    // Shared tabletop helpers
    pl: pl,
    hasDet: hasDet,
    fst: fst,
    asl: asl,
    ctrlOf: ctrlOf,
    clampZ: clampZ,
    dmgOf: dmgOf,
    bgStartOf: bgStartOf,
    bgAliveOf: bgAliveOf,
    hasU: hasU,
    nearOf: nearOf,
    needT: needT,
    visT: visT,
    ordO: ordO,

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
    homeObj: homeObj,
    mids: mids,
    ancU: ancU,
    aiLoad: aiLoad,
    aiAssign: aiAssign,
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
    conVenom: conVenom,
    conCus: conCus,
    aiEnd: aiEnd,
    aiStep: aiStep
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
