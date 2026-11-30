// js/tests.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.tests = WH.tests || {};

  var prevRunner = (WH.tests._baseRunner)
    ? WH.tests._baseRunner
    : (typeof WH.tests.run11eSelfTests === 'function' ? WH.tests.run11eSelfTests : null);
  if (prevRunner && !WH.tests._baseRunner) {
    WH.tests._baseRunner = prevRunner;
  }

  // Deterministic PRNG so AI self-tests never flake or alter live game randomness
  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Materialize a roster object into locked, attached runtime units (mirrors app.js lock())
  function materializeRoster(armObj, p, facId) {
    var F = WH.factions || {};
    var WP = WH.weapons || {};
    var D = WH.data || {};
    var G = WH.geometry || {};
    var R = WH.rules || {};
    var fac = F[facId];
    if (!fac || !Array.isArray(fac.units)) return [];

    var sqN = function (u, m) { return D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][0] : u.n * m; };
    var sqC = function (u, m) { return D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][1] : u.cost * m; };
    var radFor = function (kw, nm) {
      if (D.radiusFns && typeof D.radiusFns[facId] === 'function') return D.radiusFns[facId](kw, nm);
      return G.baseR ? G.baseR(kw) : 0.7;
    };
    var vdimFor = function (nm) {
      var v = D.V_DIM && D.V_DIM[nm];
      return v ? { l: v.l, bw: v.w, a: 0, r: Math.hypot(v.l, v.w) / 2 } : {};
    };

    var us = [];
    var seen = {};
    (armObj.squads || []).forEach(function (q) {
      var d = fac.units[q.uIdx];
      if (!d) return;
      var k = (seen[q.uIdx] = (seen[q.uIdx] || 0) + 1);
      var id = p + '-' + q.uid;
      var n = sqN(d, q.mult || 1);
      var A = (D.ALT && D.ALT[d.name]) || {};
      var so = (A.sq || []).find(function (o) { return o.n === q.loadout; });
      var tg = function (w) { return Object.assign({}, w, { tag: w.n + '|' + w.t }); };
      var base = (WP[d.name] || []).map(tg);
      var add = so && WH.PW ? so.w.map(WH.PW).map(tg) : [];
      var cur = base.filter(function (w) { return !(so && so.rep.indexOf(w.n) >= 0); }).concat(add);
      var exW = [];
      var nm = d.n === 2 && d.name.indexOf('Ghaz') === 0
        ? ['Ghazghkull', 'Makari']
        : Array.from({ length: n }, function (_, j) { return n > 1 ? d.name + ' ' + (j + 1) : d.name; });
      var models = nm.map(function (nn, j) {
        return Object.assign(
          { id: id + '-m' + j, n: nn, j: j, placed: false, x: 0, y: 0, r: radFor(d.kw, d.name) },
          vdimFor(d.name),
          { wpn: cur.map(function (w) { return w.tag; }) }
        );
      });
      var c0 = 0;
      (A.md || []).forEach(function (g) {
        var left = g.cap * (q.mult || 1);
        (g.o || []).forEach(function (o) {
          var ws = WH.PW ? o.w.map(WH.PW).map(tg) : [];
          var cnt = Math.min((q.spec || {})[o.n] || 0, left);
          left -= cnt;
          ws.forEach(function (w) {
            if (!exW.some(function (z) { return z.tag === w.tag; })) exW.push(w);
          });
          for (var i = 0; i < cnt && c0 < n; i++, c0++) {
            models[c0].wpn = models[c0].wpn
              .filter(function (t) { return !(o.slot === 'rm' ? /\|[rm]$/.test(t) : t.endsWith('|' + o.slot)); })
              .concat(ws.map(function (w) { return w.tag; }));
          }
        });
      });
      var isAir = /Aircraft/i.test(d.kw || '');
      us.push(Object.assign({}, d, {
        id: id,
        p: p,
        cost: sqC(d, q.mult || 1),
        n: n,
        mult: q.mult || 1,
        spec: Object.assign({}, q.spec || {}),
        wps: base.concat(add, exW),
        repositioned: isAir,
        status: isAir ? 'reserves' : 'pending',
        label: d.name + (k > 1 ? ' #' + k : ''),
        models: models
      }));
    });

    // Attach Leaders
    var gone = new Set();
    Object.entries(armObj.att || {}).forEach(function (pair) {
      var L = us.find(function (u) { return u.id === p + '-' + pair[0]; });
      var B = us.find(function (u) { return u.id === p + '-' + pair[1]; });
      if (!L || !B || L.id === B.id || gone.has(L.id) || gone.has(B.id) || B.ldr) return;
      B.ldr = L.name;
      B.ldk = L.kw;
      B.bgk = B.kw;
      B.lst = L.stats;
      B.llab = L.label;
      B.ln = L.n;
      B.kw = Array.from(new Set((B.kw + ', ' + L.kw).split(', '))).join(', ');
      B.n += L.n;
      B.cost += L.cost;
      B.label = B.label + ' + ' + L.label;
      var bw = (B.wps || []).map(function (w) { return Object.assign({}, w, { own: 'bg' }); });
      var lw = (L.wps || []).map(function (w) { return Object.assign({}, w, { own: 'ld' }); });
      B.wps = bw.concat(lw);
      B.models = B.models.concat(L.models.map(function (m, j) {
        return Object.assign({}, m, { id: B.id + '-L' + j, ld: true, mx: R.Wof ? R.Wof(L, m.j) : 5 });
      }));
      gone.add(L.id);
    });

    return us.filter(function (u) { return !gone.has(u.id); });
  }

  // Fallback roster builder if WH.roster.buildArmy is absent
  function buildFallbackRoster(facId, maxPts) {
    var fac = WH.factions[facId];
    var squads = [];
    var pts = 0;
    (fac.units || []).forEach(function (u, idx) {
      if (/Character|Titanic|Aircraft|Fortification/i.test(u.kw || '')) return;
      if (pts + u.cost <= maxPts && squads.length < 7) {
        squads.push({ uid: 'fb' + idx + '_', uIdx: idx, mult: 1, loadout: '', spec: {} });
        pts += u.cost;
      }
    });
    return { f: facId, dets: [fac.dets[0] || ''], squads: squads, att: {}, aiProfile: 'default' };
  }

  // Run full AI Deploy + Round 1 AI Movement for every profile of `fid` and assert no non-screen/non-artillery stays on home row
  function runFactionHomeRowTest(fid) {
    var G = WH.geometry || {};
    var M = WH.mapsAPI || {};
    var R = WH.rules || {};
    var AI = WH.ai || {};
    var fac = WH.factions[fid];
    var profiles = AI.listProfiles ? AI.listProfiles(fid) : [{ id: 'default', label: 'Default' }];
    if (!profiles.length) profiles = [{ id: 'default', label: 'Default' }];

    var cfg = { points: 1000, dp: 2, map: 'dow' };
    var board = M.boardForPoints ? M.boardForPoints(1000) : { W: 44, H: 44, dp: 2 };
    var terrain = {
      obj: [
        { x: 22, y: 38.5 },
        { x: 22, y: 5.5 },
        { x: 9, y: 22 },
        { x: 22, y: 22 },
        { x: 35, y: 22 }
      ],
      ruin: [
        { x0: 10, y0: 14, x1: 14, y1: 18, g: 1 },
        { x0: 30, y0: 26, x1: 34, y1: 30, g: 2 }
      ],
      crater: [],
      wall: []
    };

    // Place live Player A targets on Player A's forward line so Turn 1 LoS & range checks are active!
    var dummyEnemies = [
      {
        id: '0-e1', p: 0, name: 'Enemy Infantry', label: 'Enemy Infantry', cost: 120, n: 5,
        kw: 'Infantry, Battleline', stats: 'M6 T4 Sv3+ W2 Ld6+ OC2', status: 'placed', wps: [],
        models: [0, 1, 2, 3, 4].map(function (i) {
          return { id: '0-e1-m' + i, n: 'Enemy ' + (i + 1), j: i, placed: true, x: 10 + i * 1.6, y: 33.5, r: 0.65 };
        })
      },
      {
        id: '0-e2', p: 0, name: 'Enemy Tank', label: 'Enemy Tank', cost: 180, n: 1,
        kw: 'Vehicle', stats: 'M10 T10 Sv3+ W12 Ld6+ OC3', status: 'placed', wps: [],
        models: [{ id: '0-e2-m0', n: 'Enemy Tank', j: 0, placed: true, x: 31, y: 33.5, r: 1.5 }]
      }
    ];

    var NOT_TRUE_SCREEN_RE = /^(Rhino|Chaos Rhino|Anathema Psykana Rhino|Razorback|Scout Sentinel|Death Riders|Piranhas)$/;
    var offenders = [];
    var checkedUnits = 0;
    var origRandom = Math.random;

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

        var allOf = function (us) {
          var out = [];
          us.forEach(function (u) {
            (u.models || []).forEach(function (m) { out.push(Object.assign({}, m, { p: u.p })); });
          });
          return out;
        };
        var mkCtx = function (stepName, phName) {
          return {
            units: units,
            all: allOf(units),
            arm: armPair,
            cfg: cfg,
            bt: { round: 1, idx: 0, ph: phName === 'Movement' ? 1 : 0 },
            board: board,
            terrain: terrain,
            stk: [null, null, null, null, null],
            su: {},
            cp: [1, 1],
            pain: [0, fid === 'drukhari' ? 1 : 0],
            ev: [],
            phase: phName,
            tNo: 0,
            ap: 1,
            first: 1,
            dk: [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }],
            fbk: [],
            lf: null,
            aiProfile: profEntry.id,
            aiPlayer: 1,
            step: stepName,
            over: false,
            fx: null
          };
        };

        // Pre-battle Transport assignment (mirrors confirmMap / confirmLoad)
        if (AI.aiAssign) {
          var lq = AI.aiAssign(mkCtx('load', 'Command')) || {};
          units = units.map(function (x) {
            return lq[x.id]
              ? Object.assign({}, x, {
                  status: 'embarked',
                  inT: lq[x.id],
                  models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
                })
              : x;
          });
        }

        // Synchronous AI action mutators
        var syncActions = {
          setUnits: function (nextUs) {
            units = typeof nextUs === 'function' ? nextUs(units) : nextUs;
          },
          patchU: function (uid, fn) {
            units = units.map(function (u) { return u.id === uid ? fn(u) : u; });
          },
          advance: function () {},
          say: function () {},
          setMsg: function () {},
          setAiTrails: function () {},
          setOv: function () {},
          aiR: function () { return true; },
          disembark: function (c, tr, AL, pre, mode) {
            var disCtx = Object.assign(mkCtx('battle', 'Movement'), { all: AL || allOf(units) });
            var md = mode || (R.disMode11e ? R.disMode11e(tr, false, disCtx, c) : 'Tactical Disembark');
            var lim = md === 'Combat Disembark' ? 6 : 3;
            var tm = tr.models[0];
            var t = pre || (G.autoLayout && G.autoLayout(
              null, c.p, c.models.length, disCtx.all,
              {
                rect: [tm.x - lim - 5, tm.y - lim - 5, tm.x + lim + 5, tm.y + lim + 5],
                pm: function (q) { return !(R.disembarkWhy && R.disembarkWhy(q.x, q.y, c, tr, disCtx, md)); }
              },
              c.models[0].r, '', undefined, undefined, board, terrain
            ));
            if (!t) return null;
            var movedDis = md !== 'Tactical Disembark';
            var mvRec = movedDis ? { type: md, adv: 0, start: {}, locked: true, moved: true } : null;
            syncActions.patchU(c.id, function (u) {
              return Object.assign({}, u, {
                status: 'placed',
                inT: null,
                ed: true,
                dis: true,
                arrivedThisTurn: true,
                mv: mvRec,
                models: u.models.map(function (m, idx) {
                  return Object.assign({}, m, { placed: true, x: t[idx].x, y: t[idx].y, distMoved: movedDis ? 99 : 0 });
                })
              });
            });
            return t;
          },
          arrive: function (u, nm) {
            syncActions.patchU(u.id, function (q) {
              return Object.assign({}, q, {
                status: 'placed',
                arrivedThisTurn: true,
                models: nm,
                mv: { type: 'Deep Strike', adv: 0, start: {}, locked: true, moved: true }
              });
            });
          }
        };

        // Step 1: Deploy all AI units
        for (var stepGuard = 0; stepGuard < 40; stepGuard++) {
          if (!units.some(function (u) { return u.p === 1 && u.status === 'pending'; })) break;
          if (!AI.aiDeployStep(mkCtx('deploy', 'Command'), syncActions)) break;
        }

        // Snapshot AI units starting Round 1 Movement inside the Home Deployment Zone
        var zr = M.zoneRect ? M.zoneRect('dow', 1, board) : [0, 0, board.W, 11];
        var startPosById = {};
        units.forEach(function (u) {
          if (u.p !== 1 || u.status !== 'placed' || !(u.models && u.models.length)) return;
          var onHome = u.models.some(function (m) {
            return m.placed !== false && m.x >= zr[0] - 1e-6 && m.x <= zr[2] + 1e-6 &&
              m.y >= zr[1] - 1e-6 && m.y <= zr[3] + 1e-6;
          });
          if (onHome) {
            startPosById[u.id] = u.models.map(function (m) { return { id: m.id, x: m.x, y: m.y }; });
          }
        });

        // Step 2: Run Round 1 AI Movement Phase
        AI.aiMove(mkCtx('battle', 'Movement'), syncActions);

        // Step 3: Assert ONLY screening, artillery, or M0 fortifications stayed stationary on the home row!
        var postCtx = mkCtx('battle', 'Movement');
        Object.keys(startPosById).forEach(function (uid) {
          var u = units.find(function (x) { return x.id === uid; });
          if (!u || u.status !== 'placed') return;
          var role = AI.unitRole11e ? AI.unitRole11e(u, postCtx) : 'hybrid';
          if (role === 'screen' && NOT_TRUE_SCREEN_RE.test(u.name || '')) role = 'hybrid';
          var Mv = R.Mof ? R.Mof(u, postCtx) : 6;

          if (!(Mv > 0) || role === 'screen' || role === 'artillery') return;

          checkedUnits += 1;
          var starts = startPosById[uid];
          var maxDisp = 0;
          (u.models || []).forEach(function (m) {
            var s0 = starts.find(function (z) { return z.id === m.id; });
            if (s0) {
              var d = Math.hypot(m.x - s0.x, m.y - s0.y);
              if (d > maxDisp) maxDisp = d;
            }
          });
          var didMove = !!(u.mv && u.mv.moved && maxDisp >= 0.49);
          if (!didMove) {
            offenders.push('[' + profEntry.id + '] ' + u.label + ' (' + role + ')');
          }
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

  function buildStandaloneCoreChecks() {
    var G = WH.geometry || {};
    var R = WH.rules || {};
    var out = [];

    if (G.inER) {
      // 11th Edition Engagement Range is G.ENGAGEMENT_RANGE (2.0" edge-to-edge / hull-to-hull)
      var erLim = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;
      var a = { x: 10, y: 10, r: 0.7 };
      var b = { x: 10 + 1.4 + erLim - 0.05, y: 10, r: 0.7 }; // 1.95" hull gap -> inside 2" ER
      var c = { x: 10 + 1.4 + erLim + 0.15, y: 10, r: 0.7 }; // 2.15" hull gap -> outside 2" ER
      var inB = !!G.inER(a, b);
      var inC = !!G.inER(a, c);
      var okEr = inB && !inC;
      out.push({
        name: '11e Engagement Range (' + erLim.toFixed(1) + '" edge-to-edge)',
        pass: okEr,
        detail: okEr
          ? ((erLim - 0.05).toFixed(2) + '" gap = In ER, ' + (erLim + 0.15).toFixed(2) + '" gap = Out of ER')
          : ('inER(' + (erLim - 0.05).toFixed(2) + '")=' + inB + ', inER(' + (erLim + 0.15).toFixed(2) + '")=' + inC)
      });
    }

    if (R.maxMv) {
      var testTank = {
        name: 'Rhino',
        kw: 'Vehicle, Transport',
        stats: 'M12 T9 Sv3+ W10 Ld6+ OC2',
        mv: { type: 'Normal', adv: 0, rotd: true, rot: 90 }
      };
      var mvVal = R.maxMv(testTank, { units: [testTank], arm: [{ f: 'ig', dets: [] }, { f: 'ig', dets: [] }] });
      out.push({
        name: '11e Free Vehicle Rotation (0" pivot cost, 03.01)',
        pass: mvVal === 12,
        detail: 'M12 rotated 90\u00b0 -> maxMv ' + mvVal + '"'
      });
    }

    if (WH.roster && typeof WH.roster.buildArmy === 'function' && typeof WH.roster.validateArmy === 'function') {
      var fids = Object.keys(WH.factions || {});
      var badRosters = [];
      fids.forEach(function (fid) {
        var arm = WH.roster.buildArmy(fid, 'default', { points: 1000, dp: 2 }, { rng: mulberry32(42), variety: false });
        var v = WH.roster.validateArmy(arm, { points: 1000, dp: 2 });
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
      var gkOk = Array.isArray(gk.dets) && gk.dets.length === 9 && Array.isArray(gk.units) && gk.units.length === 26;
      out.push({
        name: 'Grey Knights 11e Faction Pack Registration',
        pass: gkOk,
        detail: (gk.dets || []).length + ' detachments, ' + (gk.units || []).length + ' datasheets'
      });
    }

    if (R.SEC_CARDS_11E && typeof R.initSecondaryDeck === 'function' && typeof R.secRows === 'function') {
      var all18 = R.SEC_CARDS_11E.length === 18;
      var fixed4 = R.SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }).length === 4;
      var d0 = R.initSecondaryDeck({ secMode: 'tactical' });
      var capRound = R.capSecondaryVp({ mode: 'tactical', scoredByRound: { 2: 12 } }, 12, 2, 'assassination', 5) === 3;
      var capFixed = R.capSecondaryVp({ mode: 'fixed', scoredByRound: {}, scoredByCard: { assassination: 18 } }, 18, 3, 'assassination', 4) === 2;
      var centreCtx = {
        ap: 0,
        secPlayer: 0,
        turnOwner: 0,
        bt: { round: 2, idx: 0, ph: 5 },
        board: { W: 44, H: 44 },
        cfg: { map: 'dow' },
        terrain: { obj: [{ x: 22, y: 22 }], ruin: [], crater: [], wall: [] },
        stk: [],
        ev: [],
        dk: [d0, d0],
        vp: [[0, 0], [0, 0]],
        units: [{
          id: '0-u1', p: 0, name: 'Strike Squad', status: 'placed', kw: 'Infantry',
          models: [{ id: '0-u1-m0', placed: true, x: 22, y: 22, r: 0.65 }]
        }]
      };
      var cgRow = R.secRows(centreCtx).find(function (z) { return z.k === 'centre_ground'; });
      var cgOk = !!(cgRow && cgRow.vp === 5);
      var secOk = all18 && fixed4 && capRound && capFixed && cgOk;
      out.push({
        name: '11e Secondary Deck (18 Cards, Caps & Scoring)',
        pass: secOk,
        detail: secOk
          ? '18 cards (4 Fixed), 15/round & 20/Fixed caps, live scoring verified'
          : ('18=' + all18 + ', fixed4=' + fixed4 + ', capR=' + capRound + ', capF=' + capFixed + ', cg=' + cgOk)
      });
    }

    return out;
  }

  function run11eSelfTests() {
    var baseReport = prevRunner ? prevRunner() : null;
    var results = baseReport && Array.isArray(baseReport.results)
      ? baseReport.results.slice()
      : buildStandaloneCoreChecks();

    Object.keys(WH.factions || {}).forEach(function (fid) {
      results.push(runFactionHomeRowTest(fid));
    });

    var passed = results.filter(function (r) { return r.pass; }).length;
    return {
      ok: passed === results.length,
      passed: passed,
      total: results.length,
      results: results
    };
  }

  WH.tests.run11eSelfTests = run11eSelfTests;
  global.run11eSelfTests = run11eSelfTests;
})(typeof globalThis !== 'undefined' ? globalThis : window);
