// js/tests.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.tests = WH.tests || {};

  var prevRunner = WH.tests._baseRunner || (typeof WH.tests.run11eSelfTests === 'function' ? WH.tests.run11eSelfTests : null);
  if (prevRunner && !WH.tests._baseRunner) WH.tests._baseRunner = prevRunner;

  /* ---- Shared Deterministic Helpers & Fixtures ---- */

  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function allModelsOf(units) {
    var out = [];
    (units || []).forEach(function (u) {
      (u.models || []).forEach(function (m) {
        if (m.placed !== false) out.push(Object.assign({}, m, { p: u.p }));
      });
    });
    return out;
  }

  function mkTestUnit(id, p, name, kw, stats, coords, extra) {
    return Object.assign({
      id: id, p: p, name: name, label: name, cost: 100, n: coords.length,
      kw: kw, stats: stats, status: 'placed',
      wps: (WH.weapons && WH.weapons[name]) ? WH.weapons[name].slice() : [],
      models: coords.map(function (c, idx) {
        return { id: id + '-m' + idx, n: name + ' ' + (idx + 1), j: idx, placed: true, x: c[0], y: c[1], r: c[2] || 0.65 };
      })
    }, extra || {});
  }

  function mkTestCtx(units, extra) {
    return Object.assign({
      units: units,
      all: allModelsOf(units),
      arm: [{ f: 'orcs', dets: [] }, { f: 'orcs', dets: [] }],
      cfg: { points: 1000, dp: 2, map: 'dow' },
      bt: { round: 2, idx: 0, ph: 3 },
      board: { W: 44, H: 60 },
      terrain: { obj: [], ruin: [], crater: [], wall: [], tunnel: [] },
      stk: [],
      su: {},
      cp: [2, 2],
      ev: [],
      phase: 'Charge',
      tNo: 2,
      ap: 0
    }, extra || {});
  }

  function materializeRoster(armObj, p, facId) {
    var F = WH.factions || {}, WP = WH.weapons || {}, D = WH.data || {}, G = WH.geometry || {}, R = WH.rules || {};
    var PB = (WH.ui && WH.ui.prebattle) || {};
    var fac = F[facId];
    if (!fac || !Array.isArray(fac.units)) return [];

    var sqN = PB.sqN || function (u, m) { return D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][0] : u.n * m; };
    var sqC = PB.sqC || function (u, m) { return D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][1] : u.cost * m; };
    var radFor = function (kw, nm) {
      return (D.radiusFns && typeof D.radiusFns[facId] === 'function') ? D.radiusFns[facId](kw, nm) : (G.baseR ? G.baseR(kw) : 0.7);
    };
    var vdimFor = function (nm) {
      var v = D.V_DIM && D.V_DIM[nm];
      return v ? { l: v.l, bw: v.w, a: 0, r: Math.hypot(v.l, v.w) / 2 } : {};
    };

    var us = [], seen = {};
    (armObj.squads || []).forEach(function (q) {
      var d = fac.units[q.uIdx];
      if (!d) return;
      var k = (seen[q.uIdx] = (seen[q.uIdx] || 0) + 1), id = p + '-' + q.uid, n = sqN(d, q.mult || 1);
      var A = (D.ALT && D.ALT[d.name]) || {}, so = (A.sq || []).find(function (o) { return o.n === q.loadout; });
      var tg = function (w) { return Object.assign({}, w, { tag: w.n + '|' + w.t }); };
      var base = (WP[d.name] || []).map(tg), add = so && WH.PW ? so.w.map(WH.PW).map(tg) : [];
      var cur = base.filter(function (w) { return !(so && so.rep.indexOf(w.n) >= 0); }).concat(add), exW = [];
      var nm = d.n === 2 && d.name.indexOf('Ghaz') === 0
        ? ['Ghazghkull', 'Makari']
        : Array.from({ length: n }, function (_, j) { return n > 1 ? d.name + ' ' + (j + 1) : d.name; });
      var models = nm.map(function (nn, j) {
        return Object.assign({ id: id + '-m' + j, n: nn, j: j, placed: false, x: 0, y: 0, r: radFor(d.kw, d.name) }, vdimFor(d.name), { wpn: cur.map(function (w) { return w.tag; }) });
      });
      var c0 = 0;
      (A.md || []).forEach(function (g) {
        var left = g.cap * (q.mult || 1);
        (g.o || []).forEach(function (o) {
          var ws = WH.PW ? o.w.map(WH.PW).map(tg) : [], cnt = Math.min((q.spec || {})[o.n] || 0, left);
          left -= cnt;
          ws.forEach(function (w) { if (!exW.some(function (z) { return z.tag === w.tag; })) exW.push(w); });
          for (var i = 0; i < cnt && c0 < n; i++, c0++) {
            models[c0].wpn = models[c0].wpn
              .filter(function (t) { return !(o.slot === 'rm' ? /\|[rm]$/.test(t) : t.endsWith('|' + o.slot)); })
              .concat(ws.map(function (w) { return w.tag; }));
          }
        });
      });
      var isAir = /Aircraft/i.test(d.kw || '');
      us.push(Object.assign({}, d, {
        id: id, p: p, cost: sqC(d, q.mult || 1), n: n, mult: q.mult || 1,
        spec: Object.assign({}, q.spec || {}), wps: base.concat(add, exW),
        repositioned: isAir, status: isAir ? 'reserves' : 'pending',
        label: d.name + (k > 1 ? ' #' + k : ''), models: models
      }));
    });

    var gone = new Set();
    Object.entries(armObj.att || {}).forEach(function (pair) {
      var L = us.find(function (u) { return u.id === p + '-' + pair[0]; });
      var B = us.find(function (u) { return u.id === p + '-' + pair[1]; });
      if (!L || !B || L.id === B.id || gone.has(L.id) || gone.has(B.id) || B.ldr) return;
      Object.assign(B, {
        ldr: L.name, ldk: L.kw, bgk: B.kw, lst: L.stats, llab: L.label, ln: L.n,
        kw: Array.from(new Set((B.kw + ', ' + L.kw).split(', '))).join(', '),
        n: B.n + L.n, cost: B.cost + L.cost, label: B.label + ' + ' + L.label,
        wps: (B.wps || []).map(function (w) { return Object.assign({}, w, { own: 'bg' }); })
          .concat((L.wps || []).map(function (w) { return Object.assign({}, w, { own: 'ld' }); })),
        models: B.models.concat(L.models.map(function (m, j) {
          return Object.assign({}, m, { id: B.id + '-L' + j, ld: true, mx: R.Wof ? R.Wof(L, m.j) : 5 });
        }))
      });
      gone.add(L.id);
    });
    return us.filter(function (u) { return !gone.has(u.id); });
  }

  function buildFallbackRoster(facId, maxPts) {
    var fac = WH.factions[facId], squads = [], pts = 0;
    (fac.units || []).forEach(function (u, idx) {
      if (!/Character|Titanic|Aircraft|Fortification/i.test(u.kw || '') && pts + u.cost <= maxPts && squads.length < 7) {
        squads.push({ uid: 'fb' + idx + '_', uIdx: idx, mult: 1, loadout: '', spec: {} });
        pts += u.cost;
      }
    });
    return { f: facId, dets: [fac.dets[0] || ''], squads: squads, att: {}, aiProfile: 'default' };
  }

  /* ---- 1. AI Home-Row Movement Doctrine Tests ---- */

  function runFactionHomeRowTest(fid) {
    var G = WH.geometry || {}, M = WH.mapsAPI || {}, R = WH.rules || {}, AI = WH.ai || {};
    var fac = WH.factions[fid];
    var profiles = AI.listProfiles ? AI.listProfiles(fid) : [];
    if (!profiles.length) profiles = [{ id: 'default', label: 'Default' }];

    var cfg = { points: 1000, dp: 2, map: 'han' };
    var board = M.boardForPoints ? M.boardForPoints(1000) : { W: 44, H: 60, dp: 2 };
    var terrain = M.toTerrain(M.generateDefaultTerrain(cfg.map, board));
    var zrA = M.zoneRect(cfg.map, 0, board);
    var enemyY = Math.max(zrA[1] + 1.5, Math.min(zrA[3] - 2, zrA[1] + 2));

    var dummyEnemies = [
      mkTestUnit('0-e1', 0, 'Enemy Infantry', 'Infantry, Battleline', 'M6 T4 Sv3+ W2 Ld6+ OC2',
        [0, 1, 2, 3, 4].map(function (i) { return [10 + i * 1.6, enemyY, 0.65]; }), { cost: 120, wps: [] }),
      mkTestUnit('0-e2', 0, 'Enemy Tank', 'Vehicle', 'M10 T10 Sv3+ W12 Ld6+ OC3', [[31, enemyY, 1.5]], { cost: 180, wps: [] })
    ];

    var NOT_TRUE_SCREEN_RE = /^(Rhino|Chaos Rhino|Anathema Psykana Rhino|Razorback|Scout Sentinel|Death Riders|Piranhas)$/;
    var offenders = [], checkedUnits = 0, origRandom = Math.random;

    try {
      profiles.forEach(function (profEntry, pIdx) {
        var rng = mulberry32(0x11E000 + fid.length * 97 + pIdx * 31);
        Math.random = rng;

        var armB = WH.roster && typeof WH.roster.buildArmy === 'function'
          ? WH.roster.buildArmy(fid, profEntry.id, cfg, { rng: rng, variety: false })
          : buildFallbackRoster(fid, 1000);
        armB.aiProfile = profEntry.id;
        var armPair = [{ f: fid, squads: [], dets: armB.dets || [] }, armB];

        var units = dummyEnemies.map(function (e) {
          return Object.assign({}, e, { models: e.models.map(function (m) { return Object.assign({}, m); }) });
        }).concat(materializeRoster(armB, 1, fid));

        var mkCtx = function (stepName, phName) {
          return mkTestCtx(units, {
            arm: armPair, cfg: cfg, board: board, terrain: terrain,
            bt: { round: 1, idx: 0, ph: phName === 'Movement' ? 1 : 0 },
            stk: [null, null, null, null, null], cp: [1, 1], pain: [0, fid === 'drukhari' ? 1 : 0],
            phase: phName, tNo: 0, ap: 1, first: 1,
            dk: [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }],
            fbk: [], lf: null, aiProfile: profEntry.id, aiPlayer: 1, step: stepName, over: false, fx: null
          });
        };

        if (AI.aiAssign) {
          var lq = AI.aiAssign(mkCtx('load', 'Command')) || {};
          units = units.map(function (x) {
            return lq[x.id] ? Object.assign({}, x, {
              status: 'embarked', inT: lq[x.id],
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            }) : x;
          });
        }

        var syncActions = {
          setUnits: function (nx) { units = typeof nx === 'function' ? nx(units) : nx; },
          patchU: function (uid, fn) { units = units.map(function (u) { return u.id === uid ? fn(u) : u; }); },
          advance: function () {}, say: function () {}, setMsg: function () {}, setAiTrails: function () {}, setOv: function () {},
          aiR: function () { return true; },
          disembark: function (c, tr, AL, pre, mode) {
            var disCtx = Object.assign(mkCtx('battle', 'Movement'), { all: AL || allModelsOf(units) });
            var md = mode || (R.disMode11e ? R.disMode11e(tr, false, disCtx, c) : 'Tactical Disembark');
            var lim = md === 'Combat Disembark' ? 6 : 3, tm = tr.models[0];
            var t = pre || (G.autoLayout && G.autoLayout(
              null, c.p, c.models.length, disCtx.all,
              { rect: [tm.x - lim - 5, tm.y - lim - 5, tm.x + lim + 5, tm.y + lim + 5], pm: function (q) { return !(R.disembarkWhy && R.disembarkWhy(q.x, q.y, c, tr, disCtx, md)); } },
              c.models[0].r, '', undefined, undefined, board, terrain
            ));
            if (!t) return null;
            var movedDis = md !== 'Tactical Disembark';
            syncActions.patchU(c.id, function (u) {
              return Object.assign({}, u, {
                status: 'placed', inT: null, ed: true, dis: true, arrivedThisTurn: true,
                mv: movedDis ? { type: md, adv: 0, start: {}, locked: true, moved: true } : null,
                models: u.models.map(function (m, idx) {
                  return Object.assign({}, m, { placed: true, x: t[idx].x, y: t[idx].y, distMoved: movedDis ? 99 : 0 });
                })
              });
            });
            return t;
          },
          arrive: function (u, nm) {
            syncActions.patchU(u.id, function (q) {
              return Object.assign({}, q, { status: 'placed', arrivedThisTurn: true, models: nm, mv: { type: 'Deep Strike', adv: 0, start: {}, locked: true, moved: true } });
            });
          }
        };

        for (var guard = 0; guard < 40; guard++) {
          if (!units.some(function (u) { return u.p === 1 && u.status === 'pending'; })) break;
          if (!AI.aiDeployStep(mkCtx('deploy', 'Command'), syncActions)) break;
        }

        var zr = M.zoneRect(cfg.map, 1, board), startPosById = {};
        units.forEach(function (u) {
          if (u.p !== 1 || u.status !== 'placed' || !(u.models && u.models.length)) return;
          if (u.models.some(function (m) { return m.placed !== false && m.x >= zr[0] - 1e-6 && m.x <= zr[2] + 1e-6 && m.y >= zr[1] - 1e-6 && m.y <= zr[3] + 1e-6; })) {
            startPosById[u.id] = u.models.map(function (m) { return { id: m.id, x: m.x, y: m.y }; });
          }
        });

        AI.aiMove(mkCtx('battle', 'Movement'), syncActions);

        var postCtx = mkCtx('battle', 'Movement');
        Object.keys(startPosById).forEach(function (uid) {
          var u = units.find(function (x) { return x.id === uid; });
          if (!u || u.status !== 'placed') return;
          var role = AI.unitRole11e ? AI.unitRole11e(u, postCtx) : 'hybrid';
          if (role === 'screen' && NOT_TRUE_SCREEN_RE.test(u.name || '')) role = 'hybrid';
          if (!((R.Mof ? R.Mof(u, postCtx) : 6) > 0) || role === 'screen' || role === 'artillery') return;

          checkedUnits += 1;
          var maxDisp = 0;
          (u.models || []).forEach(function (m) {
            var s0 = startPosById[uid].find(function (z) { return z.id === m.id; });
            if (s0) maxDisp = Math.max(maxDisp, Math.hypot(m.x - s0.x, m.y - s0.y));
          });
          if (!(u.mv && u.mv.moved && maxDisp >= 0.49)) offenders.push('[' + profEntry.id + '] ' + u.label + ' (' + role + ')');
        });
      });
    } finally {
      Math.random = origRandom;
    }

    return {
      name: 'AI Home-Row Doctrine: ' + (fac ? fac.name : fid),
      pass: offenders.length === 0,
      detail: offenders.length === 0
        ? (profiles.length + ' profile' + (profiles.length > 1 ? 's' : '') + ', ' + checkedUnits + ' non-screen/non-artillery units all moved off home row')
        : ('Left on home row: ' + offenders.slice(0, 3).join('; '))
    };
  }

  /* ---- 2. 11th Edition Streamlined Charge Engine & AI Charge Self-Tests ---- */

  function run11eChargeSelfTests() {
    var G = WH.geometry || {}, M = WH.mapsAPI || {}, R = WH.rules || {}, AI = WH.ai || {}, out = [];
    if (typeof R.canDeclareCharge11e !== 'function' || typeof R.eligibleChargeTargets11e !== 'function') return out;

    var board = { W: 44, H: 60 };
    var heavyTerrain = M.toTerrain(M.generateDefaultTerrain('dow', board));
    var sword = [{ n: 'Power Sword', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: '' }];
    var mkU = function (id, p, name, kw, stats, coords, extra) {
      return mkTestUnit(id, p, name, kw, stats, coords, Object.assign({ cost: 150, wps: sword }, extra || {}));
    };

    // 1. Binary <= 12" Declaration, Action/Aircraft Gating & Performance
    var u10 = mkU('0-c1', 0, 'Boyz Mob', 'Infantry, Battleline', 'M6 T5 Sv5+ W1 Ld7+ OC2',
      Array.from({ length: 10 }, function (_, i) { return [14 + (i % 5) * 1.5, 20 + Math.floor(i / 5) * 1.5, 0.65]; }));
    var e10In = mkU('1-e1', 1, 'Enemy Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2',
      Array.from({ length: 10 }, function (_, i) { return [14 + (i % 5) * 1.5, 32.8 + Math.floor(i / 5) * 1.5, 0.65]; }));
    var eFar = mkU('1-efar', 1, 'Far Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 35.2, 0.65]]);
    var eAir = mkU('1-air', 1, 'Stormtalon Gunship', 'Vehicle, Aircraft, Fly', 'M20 T8 Sv3+ W10 Ld6+ OC0', [[20, 26, 1.5]]);
    var uAction = mkU('0-act', 0, 'Strike Squad', 'Infantry', 'M6 T4 Sv2+ W2 Ld6+ OC2', [[20, 22, 0.65]], { cl: true });
    var uFly = mkU('0-fly', 0, 'Interceptor Squad', 'Infantry, Fly', 'M12 T4 Sv2+ W2 Ld6+ OC1', [[20, 22, 0.65]]);

    var now = function () { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); };
    var t0 = now(), cIn = R.canDeclareCharge11e(u10, mkTestCtx([u10, e10In], { terrain: heavyTerrain })), tElapsed = now() - t0;
    var cFar = R.canDeclareCharge11e(u10, mkTestCtx([u10, eFar], { terrain: heavyTerrain }));
    var cGroundVsAir = R.canDeclareCharge11e(u10, mkTestCtx([u10, eAir], { terrain: heavyTerrain }));
    var cFlyVsAir = R.canDeclareCharge11e(uFly, mkTestCtx([uFly, eAir], { terrain: heavyTerrain }));
    var cActionBlk = R.canDeclareCharge11e(uAction, mkTestCtx([uAction, e10In], { terrain: heavyTerrain }));
    var declOk = cIn.ok && !cFar.ok && !cGroundVsAir.ok && cFlyVsAir.ok && !cActionBlk.ok && tElapsed < 15;
    out.push({
      name: '11e Charge Declaration (11.02, 16.01, 23.04 & Speed)',
      pass: declOk,
      detail: declOk ? ('<=12" binary check in ' + tElapsed.toFixed(2) + 'ms; Action & Aircraft gates verified')
        : ('in=' + cIn.ok + ', far=' + cFar.ok + ', vsAir=' + cGroundVsAir.ok + '/' + cFlyVsAir.ok + ', act=' + cActionBlk.ok + ', ms=' + tElapsed.toFixed(1))
    });

    // 2. Post-Roll Target Selection: >8" Deep Strike Needs 9+
    var dsCharger = mkU('0-ds', 0, 'Terminators', 'Infantry, Terminator', 'M5 T5 Sv2+ W3 Ld6+ OC2', [[20, 20, 0.8]]);
    var dsEnemy = mkU('1-dse', 1, 'Guardsmen', 'Infantry', 'M6 T3 Sv5+ W1 Ld7+ OC2', [[20, 29.7, 0.8]]);
    var closeEnemy = mkU('1-ce', 1, 'Close Foe', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 23.7, 0.8]]);
    var eligOn8 = R.eligibleChargeTargets11e(dsCharger, 8, mkTestCtx([dsCharger, dsEnemy]));
    var eligOn9 = R.eligibleChargeTargets11e(dsCharger, 9, mkTestCtx([dsCharger, dsEnemy]));
    var eligOn2 = R.eligibleChargeTargets11e(dsCharger, 2, mkTestCtx([dsCharger, closeEnemy]));
    var postRollOk = eligOn8.length === 0 && eligOn9.length === 1 && eligOn2.length === 0;
    out.push({
      name: '11e Post-Roll Target Selection & Deep Strike 9+ (11.04)',
      pass: postRollOk,
      detail: postRollOk ? '8.1" Deep Strike fails on 8, succeeds on 9+; unmodified 2 reaches 0 unengaged foes'
        : ('on8=' + eligOn8.length + ', on9=' + eligOn9.length + ', on2=' + eligOn2.length)
    });

    // 3. Per-Model WHILE MOVING: 1" Priority, 2" ER Fallback & Non-Target Keep-Out
    var mCharger = mkU('0-mc', 0, 'Assault Intercessors', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 20, 0.65]]);
    var mTarget = mkU('1-mt', 1, 'Target Unit', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 27.3, 0.65]]);
    var mBystander = mkU('1-mb', 1, 'Unselected Enemy', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[23.8, 25.5, 0.65]]);
    var mvCtx = mkTestCtx([mCharger, mTarget, mBystander]), startMap = { '0-mc-m0': { x: 20, y: 20 } };
    var cg7 = { uid: '0-mc', tids: ['1-mt'], maxDist: 7, start: startMap, sky: false };
    var errStop16 = R.chargeModelErr11e(mCharger, mCharger.models[0], { x: 20, y: 20 }, { x: 20, y: 24.4 }, cg7, mvCtx);
    var okStop08 = R.chargeModelErr11e(mCharger, mCharger.models[0], { x: 20, y: 20 }, { x: 20, y: 25.2 }, cg7, mvCtx);
    var errBy = R.chargeModelErr11e(mCharger, mCharger.models[0], { x: 20, y: 20 }, { x: 21.2, y: 25.8 }, cg7, mvCtx);
    var okReach2 = R.chargeModelErr11e(mCharger, mCharger.models[0], { x: 20, y: 20 }, { x: 20, y: 24.5 }, { uid: '0-mc', tids: ['1-mt'], maxDist: 4.5, start: startMap, sky: false }, mvCtx);
    var whileOk = !!errStop16 && !okStop08 && !!errBy && !okReach2;
    out.push({
      name: '11e Charge Move: 1" Priority, 2" ER & Keep-Out (11.04)',
      pass: whileOk,
      detail: whileOk ? '1" priority enforced when reachable; 2" ER allowed at max stretch; non-target 2" keep-out enforced'
        : ('err16=' + !!errStop16 + ', ok08=' + !okStop08 + ', errBy=' + !!errBy + ', ok2=' + !okReach2)
    });

    // 4. Taking to the Skies Charge & Heroic Intervention Into the Fray 6" Cap
    var flyUnit = mkU('0-sk', 0, 'Jump Pack Squad', 'Infantry, Fly', 'M12 T4 Sv3+ W2 Ld6+ OC1', [[20, 20, 0.65]]);
    var hovUnit = mkU('0-hv', 0, 'Hover Gunship', 'Vehicle, Fly, Hover', 'M14 T9 Sv3+ W12 Ld6+ OC2', [[10, 20, 1.5]]);
    var screenEnemy = mkU('1-scr', 1, 'Screen Wall', 'Infantry', 'M6 T4 Sv4+ W1 Ld7+ OC2', [[18.0, 23.0, 0.65], [19.3, 23.0, 0.65], [20.6, 23.0, 0.65], [21.9, 23.0, 0.65]]);
    var backTarget = mkU('1-bk', 1, 'Backline Character', 'Infantry, Character', 'M6 T4 Sv3+ W5 Ld6+ OC1', [[20, 27.5, 0.65]]);
    var skyCtx = mkTestCtx([flyUnit, hovUnit, screenEnemy, backTarget]);
    var flyCalc = R.computeChargeMaxDist11e(flyUnit, 5, 5, { sky: true }, skyCtx);
    var hovCalc = R.computeChargeMaxDist11e(hovUnit, 5, 5, { sky: true }, skyCtx);
    var frayCalc = R.computeChargeMaxDist11e(flyUnit, 6, 5, { heroicMode: 'fray' }, skyCtx);
    var skySpot = R.placeOneChargeModel11e(flyUnit, flyUnit.models[0], { uid: '0-sk', tids: ['1-bk'], maxDist: flyCalc.maxDist, start: { '0-sk-m0': { x: 20, y: 20 } }, movedIds: [], sky: true }, skyCtx);
    var skyPlacedOk = !!(skySpot && G.inER(Object.assign({}, flyUnit.models[0], skySpot), backTarget.models[0]));
    var advOk = flyCalc.maxDist === 8 && hovCalc.maxDist === 10 && frayCalc.maxDist === 6 && skyPlacedOk;
    out.push({
      name: '11e Taking to the Skies & Heroic Intervention Cap (21.03, 15.11)',
      pass: advOk,
      detail: advOk ? 'Fly Skies -2" (8"), Hover Skies 0" (10"), Into the Fray capped at 6", screen jump verified'
        : ('fly=' + flyCalc.maxDist + ', hov=' + hovCalc.maxDist + ', fray=' + frayCalc.maxDist + ', jump=' + skyPlacedOk)
    });

    // 5. AI 11e Roll-First Charge Sequencing & Gunline Refusal
    if (AI && typeof AI.aiCharge === 'function') {
      var origRng = Math.random;
      try {
        Math.random = function () { return 0.85; };
        var aiMelee = mkU('1-aim', 1, 'Boyz Mob', 'Infantry, Battleline', 'M6 T5 Sv5+ W1 Ld7+ OC2', [[20, 15, 0.65], [21.5, 15, 0.65], [23, 15, 0.65]]);
        var aiGun = mkU('1-aig', 1, 'Shoota Gunline', 'Infantry', 'M6 T4 Sv4+ W1 Ld7+ OC2', [[10, 15, 0.65]], {
          wps: [{ n: 'Heavy Bolter', t: 'r', R: 36, A: '3', k: 4, S: 5, AP: -1, D: '2', kw: '' }, { n: 'Close Combat Weapon', t: 'm', R: 0, A: '1', k: 4, S: 3, AP: 0, D: '1', kw: '' }]
        });
        var pTarget = mkU('0-pt', 0, 'Player Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 24.2, 0.65], [21.5, 24.2, 0.65]]);
        var simUnits = [pTarget, aiMelee, aiGun];
        var aiActions = {
          patchU: function (uid, fn) { simUnits = simUnits.map(function (u) { return u.id === uid ? fn(u) : u; }); },
          say: function () {}, setOv: function () {}, setAiTrails: function () {}, aiR: function () { return true; }
        };
        for (var step = 0; step < 5; step++) {
          if (AI.aiCharge(mkTestCtx(simUnits, { ap: 1, aiPlayer: 1 }), aiActions) === 'done') break;
        }
        var postMelee = simUnits.find(function (u) { return u.id === '1-aim'; });
        var postGun = simUnits.find(function (u) { return u.id === '1-aig'; });
        var meleeEngaged = postMelee.chg && G.coh(postMelee.models).ok && postMelee.models.some(function (m) {
          return pTarget.models.some(function (o) { return G.inER(m, o); });
        });
        var gunRefused = !postGun.cd && !postGun.chg;
        out.push({
          name: 'AI 11e Charge Sequencing & Role Refusal',
          pass: meleeEngaged && gunRefused,
          detail: (meleeEngaged && gunRefused) ? 'AI melee unit rolled 2D6, moved model-by-model into ER & Coherency; gunline refused charge'
            : ('meleeEng=' + meleeEngaged + ', gunRefused=' + gunRefused)
        });
      } finally {
        Math.random = origRng;
      }
    }

    // 6. 20-Model Swarm Charge Coherency
    if (typeof R.placeOneChargeModel11e === 'function' && typeof R.validateChargeEnd11e === 'function') {
      var swarmFails = [];
      [{ id: '0-b20', name: 'Boyz Mob', r: 0.7, step: 1.5 }, { id: '0-h20', name: 'Hormagaunts', r: 0.55, step: 1.25 }].forEach(function (sp) {
        var enemy5 = mkU('1-e5', 1, 'Enemy Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[17, 28, 0.7], [18.5, 28, 0.7], [20, 28, 0.7], [21.5, 28, 0.7], [23, 28, 0.7]]);
        var frontY = 28 - 0.7 - sp.r - 5.0;
        var swUnit = mkU(sp.id, 0, sp.name, 'Infantry, Battleline', 'M6 T4 Sv5+ W1 Ld7+ OC2',
          Array.from({ length: 20 }, function (_, idx) { return [17 + (idx % 5) * sp.step, frontY - Math.floor(idx / 5) * sp.step, sp.r]; }));
        var startSw = {};
        swUnit.models.forEach(function (m) { startSw[m.id] = { x: m.x, y: m.y }; });
        var workM = swUnit.models.map(function (m) { return Object.assign({}, m); });
        var orderM = workM.slice().sort(function (a, b) {
          return Math.min.apply(null, enemy5.models.map(function (em) { return G.ed(a, em); })) -
            Math.min.apply(null, enemy5.models.map(function (em) { return G.ed(b, em); }));
        });
        var movedSw = [];
        orderM.forEach(function (om) {
          var idxW = workM.findIndex(function (z) { return z.id === om.id; });
          var uNow = Object.assign({}, swUnit, { models: workM });
          var hitSw = R.placeOneChargeModel11e(uNow, workM[idxW], { uid: swUnit.id, tids: ['1-e5'], maxDist: 6, start: startSw, movedIds: movedSw, sky: false }, mkTestCtx([uNow, enemy5]));
          if (hitSw) workM[idxW] = Object.assign({}, workM[idxW], { x: hitSw.x, y: hitSw.y });
          movedSw.push(om.id);
        });
        var uFin = Object.assign({}, swUnit, { models: workM });
        var vSw = R.validateChargeEnd11e(uFin, { uid: swUnit.id, tids: ['1-e5'], maxDist: 6, start: startSw, movedIds: movedSw, sky: false }, mkTestCtx([uFin, enemy5]));
        if (!vSw.ok) swarmFails.push(sp.name + ': ' + vSw.reason);
      });
      out.push({
        name: '11e 20-Model Swarm Charge Coherency (Boyz & Hormagaunts)',
        pass: swarmFails.length === 0,
        detail: swarmFails.length === 0 ? '20 Boyz & 20 Hormagaunts packed into 1"/2" ER within 9" Coherency spread on a 6" roll' : swarmFails.join('; ')
      });
    }

    return out;
  }

  /* ---- 3. Tyranids 11th Edition Faction Pack Self-Tests ---- */

  function runTyranids11eSelfTests() {
    var R = WH.rules || {}, out = [];
    if (!WH.factions || !WH.factions.tyranids) return out;

    var tyr = WH.factions.tyranids;
    var mkTyrCtx = function (units, armSide1, terrainObj, extra) {
      return mkTestCtx(units, Object.assign({
        arm: [{ f: 'ig', dets: ['Combined Regiment'] }, Object.assign({ f: 'tyranids', dets: ['Invasion Fleet'] }, armSide1 || {})],
        bt: { round: 2, idx: 1, ph: 2 },
        terrain: terrainObj || { obj: [{ x: 22, y: 30 }], ruin: [], crater: [], wall: [], tunnel: [] },
        stk: [null], phase: 'Shooting', tNo: 3, ap: 1
      }, extra || {}));
    };

    // 1. Registration, Custom Keywords/Terrain & 5x3 Preset Legality
    var regOk = Array.isArray(tyr.dets) && tyr.dets.length === 10 && Array.isArray(tyr.units) && tyr.units.length === 50 &&
      !!(WH.keywords && WH.keywords.TL) && !!(WH.terrainTypes && WH.terrainTypes.tunnel);
    var presetBad = [];
    if (WH.roster && typeof WH.roster.buildArmy === 'function' && typeof WH.roster.validateArmy === 'function') {
      ['invasion-fleet', 'subterranean-assault', 'crusher-stampede', 'vanguard-onslaught', 'endless-swarm'].forEach(function (pid) {
        [[500, 1], [1000, 2], [2000, 3]].forEach(function (tier) {
          var cfgT = { points: tier[0], dp: tier[1] };
          var val = WH.roster.validateArmy(WH.roster.buildArmy('tyranids', pid, cfgT, { rng: mulberry32(99), variety: false }), cfgT);
          if (!val.ok) presetBad.push(pid + '@' + tier[0] + ': ' + val.errors.join(','));
        });
      });
    }
    out.push({
      name: 'Tyranids 11e Faction Pack & 15 Preset Rosters',
      pass: regOk && presetBad.length === 0,
      detail: regOk && presetBad.length === 0 ? '10 detachments, 50 datasheets, TL + Tunnel registered, 5\u00d73 presets legal' : (presetBad.join('; ') || 'Registration mismatch')
    });

    // 2. Synapse Web (+1 Melee S, 3D6 Battleshock, Neurogaunts Relay & Shadow -2)
    var hTyrant = mkTestUnit('1-ht', 1, 'Hive Tyrant', 'Monster, Character, Psyker, Great Devourer, Synapse', 'M8 T10 Sv2+ W10 Ld7+ OC3', [[10, 10, 1.15]]);
    var nTyran = mkTestUnit('1-nt', 1, 'Neurotyrant', 'Monster, Character, Fly, Psyker, Great Devourer, Synapse', 'M6 T8 Sv4+ W9 Ld7+ OC3', [[10, 22, 0.95]]);
    var nGaunts = mkTestUnit('1-ng', 1, 'Neurogaunts', 'Infantry, Great Devourer, Endless Multitudes', 'M6 T3 Sv6+ W1 Ld8+ OC1', [[16.5, 10, 0.55]]);
    var horma = mkTestUnit('1-hg', 1, 'Hormagaunts', 'Infantry, Battleline, Great Devourer, Endless Multitudes', 'M10 T3 Sv5+ W1 Ld8+ OC2', [[22.0, 10, 0.55]]);
    var outSynGaunt = mkTestUnit('1-og', 1, 'Termagants', 'Infantry, Battleline, Great Devourer, Endless Multitudes', 'M6 T3 Sv5+ W1 Ld8+ OC2', [[38.0, 45, 0.55]]);
    var foeMelee = mkTestUnit('0-fm', 0, 'Enemy Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[23.5, 10, 0.65]]);
    var foeNearSyn = mkTestUnit('0-fs', 0, 'Enemy Near Synapse', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[14.5, 10, 0.65]]);

    var synCtx = mkTyrCtx([hTyrant, nTyran, nGaunts, horma, outSynGaunt, foeMelee, foeNearSyn], { dets: ['Invasion Fleet'] }, null, { phase: 'Fight' });
    var relayedSyn = R.isInSynapse11e && R.isInSynapse11e(horma, synCtx);
    var diceIn = R.battleshockDiceCount11e ? R.battleshockDiceCount11e(horma, synCtx) : 0;
    var diceOut = R.battleshockDiceCount11e ? R.battleshockDiceCount11e(outSynGaunt, synCtx) : 0;
    var atkSyn = R.calcAtk ? R.calcAtk({ kind: 'melee', uid: '1-hg', w: horma.wps[0], tid: '0-fm', by: 1 }, synCtx) : null;
    var sitwMod = R.battleshockMod11e ? R.battleshockMod11e(foeNearSyn, synCtx, { shadowBy: 1 }) : 0;
    var synPass = !!(relayedSyn && diceIn === 3 && diceOut === 2 && atkSyn && atkSyn.S === 4 && atkSyn.wn[0] === 4 && sitwMod === -2);
    out.push({
      name: 'Tyranids 11e Synapse Web (+1 Melee S, 3D6 & Shadow -2)',
      pass: synPass,
      detail: synPass ? 'Neurocyte relay active, 3D6 vs 2D6 BS, Hormagaunt S3\u2192S4 (4+ vs T4), SitW -2 verified'
        : ('relay=' + relayedSyn + ', d=' + diceIn + '/' + diceOut + ', S=' + (atkSyn && atkSyn.S) + ', mod=' + sitwMod)
    });

    // 3. Subterranean Assault Tunnel Markers
    var trygon = mkTestUnit('1-tr', 1, 'Trygon', 'Monster, Great Devourer, Burrower', 'M10 T10 Sv3+ W14 Ld8+ OC4', [[14, 20, 1.9]]);
    var foeTun = mkTestUnit('0-ft', 0, 'Enemy Guard', 'Infantry', 'M6 T3 Sv5+ W1 Ld7+ OC2', [[26, 20, 0.65]]);
    var resGaunt = mkTestUnit('1-rg', 1, 'Termagants', 'Infantry, Battleline, Great Devourer, Endless Multitudes', 'M6 T3 Sv5+ W1 Ld8+ OC2', [[0, 0, 0.55]], {
      status: 'reserves', models: [{ id: '1-rg-m0', n: 'Termagant 1', j: 0, placed: false, x: 0, y: 0, r: 0.55 }]
    });
    var tunBaseCtx = mkTyrCtx([trygon, foeTun, resGaunt], { dets: ['Subterranean Assault'] }, null, { phase: 'Movement' });
    var newTun = R.placeTunnelMarker11e ? R.placeTunnelMarker11e(trygon, trygon.models, tunBaseCtx) : null;
    var withTunTerrain = { obj: [{ x: 22, y: 30 }], ruin: [], crater: [], wall: [], tunnel: newTun ? [newTun] : [] };
    var tunCtxOn = mkTyrCtx([trygon, foeTun, resGaunt], { dets: ['Subterranean Assault'] }, withTunTerrain, { phase: 'Movement' });
    var okInTun = R.resOk ? R.resOk(18.5, 20, resGaunt, tunCtxOn) === '' : false;
    var blkNoTun = R.resOk ? R.resOk(18.5, 20, resGaunt, tunBaseCtx) !== '' : false;
    var blkInside6 = R.resOk ? R.resOk(19.3, 20, resGaunt, tunCtxOn) !== '' : false;
    var enemyAir = mkTestUnit('0-ea', 0, 'Gunship', 'Vehicle, Aircraft, Fly', 'M20 T8 Sv3+ W10 Ld6+ OC0', [[newTun ? newTun.x : 15, 22.0, 1.5]]);
    var enemyInf = mkTestUnit('0-ei', 0, 'Scout', 'Infantry', 'M6 T4 Sv4+ W1 Ld7+ OC2', [[newTun ? newTun.x : 15, 22.0, 0.65]]);
    var airCol = !!(newTun && R.collapseTunnels11e && R.collapseTunnels11e(enemyAir, enemyAir.models, withTunTerrain).collapsed.length === 0);
    var infCol = !!(newTun && R.collapseTunnels11e && R.collapseTunnels11e(enemyInf, enemyInf.models, withTunTerrain).collapsed.length === 1);
    var tunPass = !!newTun && okInTun && blkNoTun && blkInside6 && airCol && infCol;
    out.push({
      name: 'Tyranids 11e Subterranean Assault Tunnels (>6" & Collapse)',
      pass: tunPass,
      detail: tunPass ? '40mm marker placed, 6.3" tunnel emergence legal (blocked <=6" & without tunnel), 3" collapse verified'
        : ('tun=' + !!newTun + ', in=' + okInTun + ', noT=' + blkNoTun + ', in6=' + blkInside6 + ', col=' + airCol + '/' + infCol)
    });

    // 4. Spore Mines
    var biovore = mkTestUnit('1-bv', 1, 'Biovores', 'Infantry, Artillery, Great Devourer', 'M5 T6 Sv4+ W5 Ld8+ OC1', [[10, 10, 1.5]]);
    var sMine = mkTestUnit('1-sm', 1, 'Spore Mines', 'Beast, Fly, Great Devourer', 'M4 T1 Sv7+ W1 Ld8+ OC0', [[20, 10, 0.55]]);
    var foeNearMine = mkTestUnit('0-nm', 0, 'Advancing Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[25.5, 10, 0.65]], {
      mv: { type: 'Advance', adv: 4, start: { '0-nm-m0': { x: 25.5, y: 10, a: 0 } }, locked: false }
    });
    var foeStepIn = mkTestUnit('0-si', 0, 'Step-In Squad', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[28.5, 10, 0.65]], {
      mv: { type: 'Advance', adv: 4, start: { '0-si-m0': { x: 28.5, y: 10, a: 0 } }, locked: false }
    });
    var spCtx = mkTyrCtx([biovore, sMine, foeNearMine, foeStepIn], {}, null, { phase: 'Movement', ap: 0 });
    var seedFarOk = R.sporeSeedWhy11e ? R.sporeSeedWhy11e(15, 10, biovore, mkTyrCtx([biovore, foeNearMine])) === '' : false;
    var seedCloseBlk = R.sporeSeedWhy11e ? R.sporeSeedWhy11e(19, 10, biovore, mkTyrCtx([biovore, foeNearMine])) !== '' : false;
    var startAdvBlk = R.canUnitAdvance11e ? !R.canUnitAdvance11e(foeNearMine, spCtx).ok : false;
    var endAdvBlk = R.moveCheck ? R.moveCheck(['0-si-m0'], -3, 0, foeStepIn, spCtx) !== '' : false;
    var sMineClose = mkTestUnit('1-smc', 1, 'Spore Mines', 'Beast, Fly, Great Devourer', 'M4 T1 Sv7+ W1 Ld8+ OC0', [[23.2, 10, 0.55]]);
    var detEvents = R.resolveSporeDetonations11e ? R.resolveSporeDetonations11e(mkTyrCtx([sMineClose, foeNearMine]), function () { return 0.9; }) : [];
    var sporePass = seedFarOk && seedCloseBlk && startAdvBlk && endAdvBlk && detEvents.length === 1 && detEvents[0].totalMW > 0;
    out.push({
      name: 'Tyranids 11e Spore Mines (Seed, 6" Bio-Minefield & 3" MW)',
      pass: sporePass,
      detail: sporePass ? '>8" seeding, 6" start/end Advance block & 3" Floating Death MW verified'
        : ('seed=' + seedFarOk + '/' + seedCloseBlk + ', adv=' + startAdvBlk + '/' + endAdvBlk + ', det=' + detEvents.length)
    });

    // 5. Detachments & Datasheets
    var norn = mkTestUnit('1-ne', 1, 'Norn Emissary', 'Monster, Psyker, Great Devourer, Synapse', 'M10 T11 Sv2+ W16 Ld7+ OC5', [[22, 30, 1.9]], { singularObj: 0 });
    var hiveGuard = mkTestUnit('1-hgd', 1, 'Hive Guard', 'Infantry, Great Devourer', 'M6 T7 Sv3+ W4 Ld8+ OC1', [[22, 30, 0.95]]);
    var enemyTank = mkTestUnit('0-et', 0, 'Enemy Tank', 'Vehicle', 'M10 T10 Sv3+ W12 Ld6+ OC3', [[22, 42, 1.5]]);
    var detCtx = mkTyrCtx([norn, hiveGuard, enemyTank], { dets: ['Invasion Fleet'], adaptation: 'Hyper-Aggression' });
    var hgAtk = R.calcAtk ? R.calcAtk({ kind: 'shoot', uid: '1-hgd', w: hiveGuard.wps[0], tid: '0-et', by: 1, ow: true }, detCtx) : null;
    var nornOc = R.ocU ? R.ocU(norn, norn.models[0], detCtx) : 0;
    var nornFnp = R.fnpOf ? R.fnpOf(norn, false, detCtx) : null;
    var swarmGaunt = mkTestUnit('1-ug', 1, 'Termagants', 'Infantry, Battleline, Great Devourer, Endless Multitudes', 'M6 T3 Sv5+ W1 Ld8+ OC2', [[20, 20, 0.55]], { pi: true });
    var foeCon = mkTestUnit('0-fc', 0, 'Foe', 'Infantry', 'M6 T4 Sv3+ W2 Ld6+ OC2', [[20, 28, 0.65]]);
    var unendCtx = mkTyrCtx([swarmGaunt, foeCon], { dets: ['Unending Swarm'] }, null, { phase: 'Fight' });
    var con45Ok = R.pileErr ? R.pileErr(swarmGaunt, swarmGaunt.models[0], { x: 20, y: 20, tid: '0-fc-m0', d0: 6.8 }, { x: 20, y: 24.5 }, foeCon.models, unendCtx) === '' : false;
    var rulesPass = !!(hgAtk && hgAtk.lh && hgAtk.owMin === 4 && nornOc >= 15 && nornFnp === 5 && con45Ok);
    out.push({
      name: 'Tyranids 11e Detachments (Hyper-Aggression, Norn & 4+ OW)',
      pass: rulesPass,
      detail: rulesPass ? 'Hyper-Aggression LH, Norn OC 15 & 5+ FNP, Hive Guard 4+ OW, Unending Swarm 5" Consolidate verified'
        : ('lh=' + (hgAtk && hgAtk.lh) + ', ow=' + (hgAtk && hgAtk.owMin) + ', oc=' + nornOc + ', fnp=' + nornFnp + ', c5=' + con45Ok)
    });

    return out;
  }

  /* ---- 4. Core Rules, Rosters, Secondaries & Arena Self-Tests ---- */

  function buildStandaloneCoreChecks() {
    var G = WH.geometry || {}, M = WH.mapsAPI || {}, R = WH.rules || {}, out = [];

    if (G.inER) {
      var erLim = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;
      var a = { x: 10, y: 10, r: 0.7 };
      var inB = !!G.inER(a, { x: 10 + 1.4 + erLim - 0.05, y: 10, r: 0.7 });
      var inC = !!G.inER(a, { x: 10 + 1.4 + erLim + 0.15, y: 10, r: 0.7 });
      out.push({
        name: '11e Engagement Range (' + erLim.toFixed(1) + '" edge-to-edge)',
        pass: inB && !inC,
        detail: (inB && !inC) ? ((erLim - 0.05).toFixed(2) + '" gap = In ER, ' + (erLim + 0.15).toFixed(2) + '" gap = Out of ER')
          : ('inER=' + inB + '/' + inC)
      });
    }

    if (R.maxMv) {
      var testTank = { name: 'Rhino', kw: 'Vehicle, Transport', stats: 'M12 T9 Sv3+ W10 Ld6+ OC2', mv: { type: 'Normal', adv: 0, rotd: true, rot: 90 } };
      var mvVal = R.maxMv(testTank, { units: [testTank], arm: [{ f: 'ig', dets: [] }, { f: 'ig', dets: [] }] });
      out.push({ name: '11e Free Vehicle Rotation (0" pivot cost, 03.01)', pass: mvVal === 12, detail: 'M12 rotated 90\u00b0 -> maxMv ' + mvVal + '"' });
    }

    if (WH.roster && typeof WH.roster.buildArmy === 'function' && typeof WH.roster.validateArmy === 'function') {
      var fids = Object.keys(WH.factions || {}), badRosters = [];
      fids.forEach(function (fid) {
        var v = WH.roster.validateArmy(WH.roster.buildArmy(fid, 'default', { points: 1000, dp: 2 }, { rng: mulberry32(42), variety: false }), { points: 1000, dp: 2 });
        if (!v.ok) badRosters.push(fid + ': ' + v.errors.join(', '));
      });
      out.push({
        name: 'Auto-Builder Roster Legality (' + fids.length + ' factions @ 1000 pts)',
        pass: badRosters.length === 0,
        detail: badRosters.length === 0 ? 'All ' + fids.length + ' factions valid' : badRosters.join('; ')
      });
    }

    if (WH.factions && WH.factions.greyknights) {
      var gk = WH.factions.greyknights;
      out.push({
        name: 'Grey Knights 11e Faction Pack Registration',
        pass: Array.isArray(gk.dets) && gk.dets.length === 9 && Array.isArray(gk.units) && gk.units.length === 26,
        detail: (gk.dets || []).length + ' detachments, ' + (gk.units || []).length + ' datasheets'
      });
    }

    if (R.SEC_CARDS_11E && typeof R.initSecondaryDeck === 'function' && typeof R.secRows === 'function') {
      var all18 = R.SEC_CARDS_11E.length === 18;
      var fixed4 = R.SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }).length === 4;
      var d0 = R.initSecondaryDeck({ secMode: 'tactical' });
      var capRound = R.capSecondaryVp({ mode: 'tactical', scoredByRound: { 2: 12 } }, 12, 2, 'assassination', 5) === 3;
      var capFixed = R.capSecondaryVp({ mode: 'fixed', scoredByRound: {}, scoredByCard: { assassination: 18 } }, 18, 3, 'assassination', 4) === 2;
      var cgRow = R.secRows(mkTestCtx([mkTestUnit('0-u1', 0, 'Strike Squad', 'Infantry', 'M6 T4 Sv2+ W2 Ld6+ OC2', [[22, 22, 0.65]])], {
        ap: 0, secPlayer: 0, turnOwner: 0, bt: { round: 2, idx: 0, ph: 5 }, board: { W: 44, H: 44 },
        terrain: { obj: [{ x: 22, y: 22 }], ruin: [], crater: [], wall: [] }, dk: [d0, d0], vp: [[0, 0], [0, 0]]
      })).find(function (z) { return z.k === 'centre_ground'; });
      var cgOk = !!(cgRow && cgRow.vp === 5);
      out.push({
        name: '11e Secondary Deck (18 Cards, Caps & Scoring)',
        pass: all18 && fixed4 && capRound && capFixed && cgOk,
        detail: (all18 && fixed4 && capRound && capFixed && cgOk)
          ? '18 cards (4 Fixed), 15/round & 20/Fixed caps, live scoring verified'
          : ('18=' + all18 + ', fixed4=' + fixed4 + ', capR=' + capRound + ', capF=' + capFixed + ', cg=' + cgOk)
      });
    }

    if (M && typeof M.boardForPoints === 'function' && typeof M.generateDefaultTerrain === 'function') {
      var b500 = M.boardForPoints(500), b1000 = M.boardForPoints(1000), b2000 = M.boardForPoints(2000);
      var dimsOk = b500.W === 44 && b500.H === 30 && b1000.W === 44 && b1000.H === 60 && b2000.W === 44 && b2000.H === 60;
      var geomBad = [];
      [500, 1000, 2000].forEach(function (pts) {
        var bObj = M.boardForPoints(pts);
        ['han', 'dow', 'fwd'].forEach(function (mid) {
          var tObj = M.toTerrain(M.generateDefaultTerrain(mid, bObj));
          if ((tObj.obj || []).length !== 5) geomBad.push(pts + '/' + mid + ': obj!=' + (tObj.obj || []).length);
          if ((tObj.ruin || []).length < 4) geomBad.push(pts + '/' + mid + ': ruins<' + (tObj.ruin || []).length);
          var allFeats = [].concat(tObj.ruin || [], tObj.crater || [], tObj.wall || []);
          (tObj.obj || []).forEach(function (o, oi) {
            if (allFeats.some(function (r) { return Math.hypot(Math.max(r.x0 - o.x, 0, o.x - r.x1), Math.max(r.y0 - o.y, 0, o.y - r.y1)) < 3.0; })) {
              geomBad.push(pts + '/' + mid + ': obj ' + (oi + 1) + ' blocked');
            }
          });
        });
      });
      out.push({
        name: '11e Arena Dimensions & Chapter Approved Terrain',
        pass: dimsOk && geomBad.length === 0,
        detail: (dimsOk && geomBad.length === 0) ? '500pt 44"\u00d730", 1k/2k 44"\u00d760", 3 maps \u00d7 5 clear objectives & symmetric Ruins' : geomBad.slice(0, 3).join('; ')
      });
    }

    return out;
  }

  function run11eSelfTests() {
    var baseReport = prevRunner ? prevRunner() : null;
    var results = baseReport && Array.isArray(baseReport.results) ? baseReport.results.slice() : [];
    var seenNames = new Set(results.map(function (r) { return r.name; }));
    var add = function (r) { if (r && !seenNames.has(r.name)) { seenNames.add(r.name); results.push(r); } };

    buildStandaloneCoreChecks().concat(run11eChargeSelfTests(), runTyranids11eSelfTests()).forEach(add);
    Object.keys(WH.factions || {}).forEach(function (fid) { add(runFactionHomeRowTest(fid)); });

    var passed = results.filter(function (r) { return r.pass; }).length;
    return { ok: passed === results.length, passed: passed, total: results.length, results: results };
  }

  WH.tests.run11eSelfTests = run11eSelfTests;
  global.run11eSelfTests = run11eSelfTests;
})(typeof globalThis !== 'undefined' ? globalThis : window);
