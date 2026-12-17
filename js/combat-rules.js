(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var PHASES = ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of Turn'];
  var TUNNEL_MARKER_RADIUS = 0.7874;

  /* ---- Live Accessors & Shared Primitives ---- */

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }
  function data() { return WH.data || {}; }
  function kwExt() { return WH.rulesExtensions || WH.rules || {}; }

  function hasKw(kwStr, code) {
    var ext = kwExt();
    return typeof ext.hasKeyword === 'function' ? ext.hasKeyword(kwStr, code) : String(kwStr || '').indexOf(code) >= 0;
  }

  function getFactionHooks(fid) {
    if (!fid) return null;
    var fac = WH.factions && WH.factions[fid];
    if (fac && fac.hooks) return fac.hooks;
    var D = data();
    return (D.hooks && D.hooks[fid]) || null;
  }

  function normTerrain(rawT) {
    if (WH.normTerrain) return WH.normTerrain(rawT);
    return rawT || { obj: [], ruin: [], crater: [], wall: [], tunnel: [] };
  }

  function placedOf(u) {
    return ((u && u.models) || []).filter(function (m) { return m.placed !== false; });
  }

  function inBoardCheck(m, B, rOverride) {
    var G = geo();
    if (G.inBoard) return G.inBoard(m, B, rOverride);
    if (G.isR && G.isR(m)) {
      return G.corners(m).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; });
    }
    var r = rOverride != null ? rOverride : (G.rOf ? G.rOf(m) : (m.r || 0.7));
    return !(m.x < r || m.x > B.W - r || m.y < r || m.y > B.H - r);
  }

  function withinBoardEdge6(x, y, Q, r, B, G) {
    return Q
      ? G.corners(Q).every(function (c) {
          return c.x <= 6 + 1e-9 || c.x >= B.W - 6 - 1e-9 || c.y <= 6 + 1e-9 || c.y >= B.H - 6 - 1e-9;
        })
      : (x + r <= 6 + 1e-9 || x - r >= B.W - 6 - 1e-9 || y + r <= 6 + 1e-9 || y - r >= B.H - 6 - 1e-9);
  }

  function minDistToModels(shape, models, G) {
    var best = 999;
    for (var i = 0; i < models.length; i++) {
      var d = G.ed(models[i], shape);
      if (d < best) best = d;
    }
    return best;
  }

  function normCtx(ctx) {
    var c = ctx || {}, M = maps();
    var units = Array.isArray(c.units) ? c.units : [];
    var all = Array.isArray(c.all)
      ? c.all
      : units.reduce(function (acc, u) {
          ((u && u.models) || []).forEach(function (m) { acc.push(Object.assign({}, m, { p: u.p })); });
          return acc;
        }, []);
    var cfg = c.cfg || { points: 1000, dp: 2, map: 'dow' };
    var bt = c.bt || { round: 1, idx: 0, ph: 0 };
    var board = c.board || (M.boardForPoints ? M.boardForPoints(cfg.points) : { W: 44, H: 44 });
    return {
      units: units,
      all: all,
      arm: Array.isArray(c.arm) ? c.arm : [{ f: '', dets: [] }, { f: '', dets: [] }],
      cfg: cfg,
      bt: bt,
      board: { W: board.W != null ? board.W : 44, H: board.H != null ? board.H : 44 },
      terrain: normTerrain(c.terrain),
      stk: Array.isArray(c.stk) ? c.stk : [],
      su: c.su || {},
      cp: Array.isArray(c.cp) ? c.cp : [0, 0],
      pain: Array.isArray(c.pain) ? c.pain : [0, 0],
      shadowUsed: Array.isArray(c.shadowUsed) ? c.shadowUsed : [false, false],
      ev: Array.isArray(c.ev) ? c.ev : [],
      phase: c.phase || PHASES[bt.ph] || 'Command',
      tNo: c.tNo != null ? c.tNo : (bt.round - 1) * 2 + bt.idx,
      ap: c.ap != null ? c.ap : (c.first != null ? (bt.idx === 0 ? c.first : 1 - c.first) : bt.idx)
    };
  }

  function tNo(ctx) { return normCtx(ctx).tNo; }

  function activeFactionIds(C, u) {
    var ids = [];
    if (u && C.arm[u.p] && C.arm[u.p].f) ids.push(C.arm[u.p].f);
    if (u && C.arm[1 - u.p] && C.arm[1 - u.p].f && ids.indexOf(C.arm[1 - u.p].f) < 0) ids.push(C.arm[1 - u.p].f);
    return ids;
  }

  function buildCompatCtx(C, fnTNo, extra) {
    var G = geo(), M = maps(), terrain = C.terrain || normTerrain(null);
    var base = Object.assign({}, C, {
      round: C.bt ? C.bt.round : 1,
      idx: C.bt ? C.bt.idx : 0,
      ph: C.bt ? C.bt.ph : 0,
      OBJ: terrain.obj || [],
      ed: G.ed,
      inER: G.inER,
      Wof: Wof,
      wnf: wnf,
      objIn: function (m, o) { return M.objIn ? M.objIn(m, o, terrain) : false; },
      los: function (a, b) { return G.los ? G.los(a, b, C.tNo, terrain) : true; },
      edU: function (a, b) { return edU(a, b, C); }
    });
    if (fnTNo) base.tNo = function () { return C.tNo; };
    return extra ? Object.assign(base, extra) : base;
  }

  var MOVE_NUM_KEYS = ['moveBonus', 'movePenalty', 'advanceBonus', 'chargeBonus'];
  var MOVE_BOOL_PAIRS = [
    ['canRerollAdvance', 'rerollAdvance'],
    ['canShootAfterAdvance', 'shootAfterAdvance'],
    ['canShootAfterFallBack', 'fallBackShoot'],
    ['canChargeAfterAdvance', 'chargeAfterAdvance'],
    ['canChargeAfterFallBack', 'fallBackCharge'],
    ['assaultDisembark', 'assaultDisembark'],
    ['shockDisembark', 'shockDisembark'],
    ['ignoreEngagedVehicleHitPenalty', 'ignoreEngagedVehicleHitPenalty'],
    ['moveThroughEnemies', 'moveThroughEnemies']
  ];
  var MOVE_BOOL_HOOKS = [
    ['canAdvanceReroll', 'canRerollAdvance'],
    ['canShootAfterAdvance', 'canShootAfterAdvance'],
    ['canShootAfterFallBack', 'canShootAfterFallBack'],
    ['canChargeAfterAdvance', 'canChargeAfterAdvance'],
    ['canChargeAfterFallBack', 'canChargeAfterFallBack'],
    ['canMoveThroughEnemies', 'moveThroughEnemies'],
    ['canAssaultDisembark', 'assaultDisembark'],
    ['canShockDisembark', 'shockDisembark']
  ];

  function getMoveMod(u, ctx) {
    var C = normCtx(ctx);
    var merged = {
      moveBonus: 0, movePenalty: 0, advanceBonus: 0, chargeBonus: 0,
      canRerollAdvance: false, canShootAfterAdvance: false, canShootAfterFallBack: false,
      canChargeAfterAdvance: false, canChargeAfterFallBack: false,
      assaultDisembark: false, shockDisembark: false,
      ignoreEngagedVehicleHitPenalty: false, moveThroughEnemies: false
    };
    if (!u) return merged;

    var ownFid = C.arm[u.p] && C.arm[u.p].f;
    var oppFid = C.arm[1 - u.p] && C.arm[1 - u.p].f;
    var ownHooks = getFactionHooks(ownFid);
    var oppHooks = oppFid && oppFid !== ownFid ? getFactionHooks(oppFid) : null;
    var compatFnCtx = buildCompatCtx(C, true);

    var applyPart = function (part) {
      if (!part || typeof part !== 'object') return;
      MOVE_NUM_KEYS.forEach(function (k) { if (part[k]) merged[k] += part[k]; });
      MOVE_BOOL_PAIRS.forEach(function (p) { if (part[p[0]] || part[p[1]]) merged[p[0]] = true; });
    };
    var applyMoveResult = function (res, penaltyOnly) {
      if (typeof res === 'number' && !isNaN(res)) {
        if (res < 0) merged.movePenalty += -res;
        else if (!penaltyOnly && res > 0) merged.moveBonus += res;
      } else if (!penaltyOnly && res && typeof res === 'object') {
        applyPart(res);
      }
    };

    if (ownHooks) {
      if (typeof ownHooks.onMoveMod === 'function') applyMoveResult(ownHooks.onMoveMod(u, compatFnCtx), false);
      MOVE_BOOL_HOOKS.forEach(function (pair) {
        if (typeof ownHooks[pair[0]] === 'function' && ownHooks[pair[0]](u, compatFnCtx)) merged[pair[1]] = true;
      });
      [['onAdvanceMod', 'advanceBonus'], ['onChargeMod', 'chargeBonus']].forEach(function (pair) {
        if (typeof ownHooks[pair[0]] === 'function') {
          var d = ownHooks[pair[0]](u, compatFnCtx);
          if (typeof d === 'number' && !isNaN(d)) merged[pair[1]] += d;
        }
      });
    }

    if (oppHooks && typeof oppHooks.onEnemyMoveMod === 'function') applyPart(oppHooks.onEnemyMoveMod(u, C));
    else if (oppHooks && typeof oppHooks.onMoveMod === 'function') applyMoveResult(oppHooks.onMoveMod(u, compatFnCtx), true);
    else if (ownHooks && oppFid === ownFid && typeof ownHooks.onEnemyMoveMod === 'function') applyPart(ownHooks.onEnemyMoveMod(u, C));
    return merged;
  }

  function fst(u, ctx) {
    if (!u) return false;
    if ((u.chg && !u.heroicChg) || u.fightsFirst || u.ff || /\bFights First\b/i.test(u.kw || '')) return true;
    var D = data();
    if (D.AB) {
      var abList = [].concat(D.AB[u.name] || [], u.ldr ? (D.AB[u.ldr] || []) : []);
      if (abList.some(function (e) { return /^Fights First$/i.test(String(Array.isArray(e) ? e[0] : (e || '')).trim()); })) {
        return true;
      }
    }
    if (ctx) {
      var C = normCtx(ctx), hooks = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
      if (hooks) {
        var compat = buildCompatCtx(C, true);
        var uFst = u.heroicChg ? Object.assign({}, u, { chg: false }) : u;
        if ((typeof hooks.hasFightsFirst === 'function' && hooks.hasFightsFirst(uFst, compat)) ||
            (typeof hooks.onFightsFirst === 'function' && hooks.onFightsFirst(uFst, compat))) return true;
      }
    }
    return false;
  }

  function hasDeepStrike11e(u, ctx) {
    var set = data().DEEP_STRIKE_11E;
    if (!u) return false;
    if (typeof u === 'string') return !!(set && set.has(u));
    if (set && set.has(u.name) && (!u.ldr || set.has(u.ldr))) return true;
    if (ctx && u.p != null) {
      var C = normCtx(ctx), hooks = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
      if (hooks && typeof hooks.hasDeepStrike === 'function' && hooks.hasDeepStrike(u, buildCompatCtx(C, true))) return true;
    }
    return false;
  }

  function hasInfiltrators11e(u) {
    var set = data().INFILTRATORS_11E;
    if (!u || !set) return false;
    return typeof u === 'string' ? set.has(u) : (set.has(u.name) && (!u.ldr || set.has(u.ldr)));
  }

  function isShaken(u, ctx) {
    if (!u) return false;
    var cur = tNo(ctx);
    return (u.shakenUntil != null && cur <= u.shakenUntil) || (u.shaken != null && cur <= u.shaken + 1);
  }

  function edU(a, b, ctx) {
    var G = geo(), C = normCtx(ctx);
    var A = C.all.filter(function (m) { return m.placed !== false && (a.models || []).some(function (z) { return z.id === m.id; }); });
    var B = C.all.filter(function (m) { return m.placed !== false && (b.models || []).some(function (z) { return z.id === m.id; }); });
    if (!A.length) A = placedOf(a);
    if (!B.length) B = placedOf(b);
    var d = 1e9;
    for (var i = 0; i < A.length; i++) {
      for (var j = 0; j < B.length; j++) {
        var cur = G.ed(A[i], B[j]);
        if (cur < d) d = cur;
      }
    }
    return d;
  }

  /* ---- Synapse & Battle-shock Helpers ---- */

  function isInSynapse11e(u, ctx) {
    if (!u || !ctx || u.p == null) return false;
    var C = normCtx(ctx), side = C.arm[u.p];
    if (!side || side.f !== 'tyranids') return false;
    var hooks = getFactionHooks('tyranids');
    if (hooks && typeof hooks.isWithinSynapse === 'function') return !!hooks.isWithinSynapse(u, buildCompatCtx(C, true));
    return /\bSynapse\b/i.test(u.kw || '');
  }

  function battleshockDiceCount11e(u, ctx) { return isInSynapse11e(u, ctx) ? 3 : 2; }

  function battleshockMod11e(u, ctx, opts) {
    if (!u || !ctx) return 0;
    var C = normCtx(ctx), o = opts || {}, mod = +(o.mod || 0);
    if (o.shadowBy != null) {
      var tyrP = o.shadowBy, hooks = getFactionHooks('tyranids');
      if (hooks && typeof hooks.isEnemyNearSynapse === 'function' && hooks.isEnemyNearSynapse(u, tyrP, buildCompatCtx(C, true))) {
        mod -= 1;
      }
      if (C.units.some(function (z) {
        return z.p === tyrP && z.status === 'placed' && (z.models || []).length &&
          (z.name === 'Neurotyrant' || z.ldr === 'Neurotyrant');
      })) mod -= 1;
    }
    return mod;
  }

  /* ---- Stat Parsers, Web Crypto CSPRNG & Dice Fairness Tracker ---- */

  var _cryptoBuf = typeof Uint8Array === 'function' ? new Uint8Array(256) : null;
  var _cryptoIdx = 256;
  var _seededRng = null;
  var _activeSeed = null;
  var _diceTape = null;
  var _tapePos = 0;
  var _activeRoller = null;

  function hasWebCrypto() {
    return !!(_cryptoBuf && global.crypto && typeof global.crypto.getRandomValues === 'function');
  }

  function nextCryptoByte() {
    if (hasWebCrypto()) {
      if (_cryptoIdx >= _cryptoBuf.length) {
        global.crypto.getRandomValues(_cryptoBuf);
        _cryptoIdx = 0;
      }
      return _cryptoBuf[_cryptoIdx++];
    }
    return Math.floor(Math.random() * 256) & 255;
  }

  // Zero-bias rejection sampling: for m=6, limit=252 (42*6), discarding 252..255 so 0..5 each have exact 1/6 probability
  function cryptoUniformInt(maxExclusive) {
    var m = Math.floor(+maxExclusive || 0);
    if (m <= 1) return 0;
    if (m <= 256) {
      var limit = Math.floor(256 / m) * m;
      for (var tries = 0; tries < 64; tries++) {
        var b = nextCryptoByte();
        if (b < limit) return b % m;
      }
      return nextCryptoByte() % m;
    }
    var limit32 = Math.floor(4294967296 / m) * m;
    for (var t32 = 0; t32 < 64; t32++) {
      var u32 = (((nextCryptoByte() << 24) >>> 0) + (nextCryptoByte() << 16) + (nextCryptoByte() << 8) + nextCryptoByte()) >>> 0;
      if (u32 < limit32) return u32 % m;
    }
    return ((((nextCryptoByte() << 24) >>> 0) + (nextCryptoByte() << 16) + (nextCryptoByte() << 8) + nextCryptoByte()) >>> 0) % m;
  }

  function createSeededRng(seed) {
    var s = String(seed == null ? 1 : seed);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    var a = (h || 1) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function setDiceSeed(seed) {
    if (seed == null || seed === '') {
      _seededRng = null;
      _activeSeed = null;
    } else {
      _seededRng = createSeededRng(seed);
      _activeSeed = seed;
    }
  }

  function getDiceSeed() { return _activeSeed; }

  function getRngSource() {
    if (_activeSeed != null) return 'Seeded PRNG (' + _activeSeed + ')';
    return hasWebCrypto() ? 'Web Crypto CSPRNG (Zero-Bias Rejection Sampling)' : 'Browser PRNG Fallback';
  }

  function makeRollBucket() {
    return { total: 0, sum: 0, counts: [0, 0, 0, 0, 0, 0] };
  }

  var _rollStats = {
    all: makeRollBucket(),
    p0: makeRollBucket(),
    p1: makeRollBucket(),
    recent: []
  };

  function recordD6Roll(val, playerIdx) {
    var f = val | 0;
    if (f < 1 || f > 6) return;
    _rollStats.all.total += 1;
    _rollStats.all.sum += f;
    _rollStats.all.counts[f - 1] += 1;
    var p = (playerIdx === 0 || playerIdx === 1) ? playerIdx : _activeRoller;
    if (p === 0 || p === 1) {
      var bk = p === 0 ? _rollStats.p0 : _rollStats.p1;
      bk.total += 1;
      bk.sum += f;
      bk.counts[f - 1] += 1;
    }
    _rollStats.recent.push({ v: f, p: p });
    if (_rollStats.recent.length > 24) _rollStats.recent.shift();
  }

  function summarizeBucket(bk) {
    var tot = bk.total || 0;
    var mean = tot > 0 ? (bk.sum / tot) : 0;
    var chi2 = 0;
    if (tot >= 6) {
      var exp = tot / 6;
      for (var i = 0; i < 6; i++) {
        var diff = bk.counts[i] - exp;
        chi2 += (diff * diff) / exp;
      }
    }
    return {
      total: tot,
      sum: bk.sum,
      counts: bk.counts.slice(),
      mean: mean,
      chi2: chi2
    };
  }

  function getRollStats() {
    return {
      source: getRngSource(),
      webCrypto: hasWebCrypto() && _activeSeed == null,
      seed: _activeSeed,
      all: summarizeBucket(_rollStats.all),
      p0: summarizeBucket(_rollStats.p0),
      p1: summarizeBucket(_rollStats.p1),
      recent: _rollStats.recent.slice()
    };
  }

  function resetRollStats() {
    _rollStats.all = makeRollBucket();
    _rollStats.p0 = makeRollBucket();
    _rollStats.p1 = makeRollBucket();
    _rollStats.recent = [];
  }

  function rawD6() {
    return _seededRng ? (1 + Math.floor(_seededRng() * 6)) : (1 + cryptoUniformInt(6));
  }

  function generateCryptoD6s(count) {
    var n = Math.max(0, count | 0), out = [];
    for (var i = 0; i < n; i++) out.push(rawD6());
    return out;
  }

  // Sandboxed verification benchmark (does not touch live match stats)
  function sampleCryptoBench(count) {
    var n = Math.max(6, Math.min(10000, count || 600));
    var bk = makeRollBucket();
    for (var i = 0; i < n; i++) {
      var v = 1 + cryptoUniformInt(6);
      bk.total += 1;
      bk.sum += v;
      bk.counts[v - 1] += 1;
    }
    return summarizeBucket(bk);
  }

  function withRoller(playerIdx, fn) {
    var prev = _activeRoller;
    if (playerIdx === 0 || playerIdx === 1) _activeRoller = playerIdx;
    try { return fn(); }
    finally { _activeRoller = prev; }
  }

  function withDiceTape(tape, playerIdx, fn) {
    var prevTape = _diceTape, prevPos = _tapePos, prevRoller = _activeRoller;
    _diceTape = Array.isArray(tape) ? tape : null;
    _tapePos = 0;
    if (playerIdx === 0 || playerIdx === 1) _activeRoller = playerIdx;
    try { return fn(); }
    finally {
      _diceTape = prevTape;
      _tapePos = prevPos;
      _activeRoller = prevRoller;
    }
  }

  function r6(rng) {
    if (typeof rng === 'function') return 1 + Math.floor(rng() * 6);
    var v = (_diceTape && _tapePos < _diceTape.length) ? _diceTape[_tapePos++] : rawD6();
    recordD6Roll(v, _activeRoller);
    return v;
  }

  function r6For(playerIdx, rng) {
    return withRoller(playerIdx, function () { return r6(rng); });
  }

  function rx(s, rng) {
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/i.exec(String(s));
    if (!m) return { t: +s };
    var t = +(m[3] || 0), count = +(m[1] || 1), sides = +m[2];
    if (typeof rng === 'function') {
      for (var i = 0; i < count; i++) t += 1 + Math.floor(rng() * sides);
      return { t: t };
    }
    for (var k = 0; k < count; k++) {
      if (sides === 6) t += r6();
      else if (sides === 3) t += Math.ceil(r6() / 2); // 40k D3 = D6 halved rounding up
      else t += _seededRng ? (1 + Math.floor(_seededRng() * sides)) : (1 + cryptoUniformInt(sides));
    }
    return { t: t };
  }

  function avg(s) {
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/.exec(String(s));
    return m ? +(m[3] || 0) + (+(m[1] || 1)) * (+m[2] + 1) / 2 : +s;
  }

  function p6(f) {
    var c = 0;
    for (var v = 1; v <= 6; v++) if (f(v)) c++;
    return c / 6;
  }

  function wnf(S, T) {
    if (S >= 2 * T) return [2, 'S \u2265 2 \u00d7 T'];
    if (S > T) return [3, 'S > T'];
    if (S === T) return [4, 'S = T'];
    if (S <= T / 2) return [6, 'S \u2264 T \u00f7 2'];
    return [5, 'S < T'];
  }

  function Wof(u, j) {
    var w = [], re = /W(\d+)/g, m, st = (u && u.stats) || '';
    while ((m = re.exec(st)) !== null) w.push(+m[1]);
    return !w.length ? 1 : (w.length > 1 ? (w[j] != null ? w[j] : w[0]) : w[0]);
  }

  function applyStatHooks(u, statName, baseVal, ctx, extra) {
    var val = baseVal;
    if (!ctx || !u) return val;
    var C = normCtx(ctx), fids = activeFactionIds(C, u), compatFnCtx = buildCompatCtx(C, true);
    var specificName = { T: 'onToughnessMod', Sv: 'onSaveMod', Ld: 'onLdMod', oc: 'onOcMod' }[statName];
    var targetDeltaName = { T: 'onTargetToughnessMod', Sv: 'onTargetSaveMod', Ld: 'onTargetLdMod' }[statName];

    for (var i = 0; i < fids.length; i++) {
      var h = getFactionHooks(fids[i]);
      if (!h) continue;
      if (specificName && typeof h[specificName] === 'function') {
        var res = h[specificName](u, val, C, extra);
        if (typeof res === 'number' && !isNaN(res)) val = res;
      }
      if (targetDeltaName && typeof h[targetDeltaName] === 'function') {
        var delta = h[targetDeltaName](u, compatFnCtx);
        if (typeof delta === 'number' && !isNaN(delta)) val += delta;
      }
      if (statName === 'oc' && typeof h.onTargetOcMod === 'function') {
        var ocRes = h.onTargetOcMod(u, val, compatFnCtx);
        if (typeof ocRes === 'number' && !isNaN(ocRes)) val = ocRes;
      }
      if (typeof h.onStatMod === 'function') {
        var mod = h.onStatMod(u, statName, val, C, extra);
        if (typeof mod === 'number' && !isNaN(mod)) val = mod;
      }
    }
    return val;
  }

  function Tn(u, ctx) { var m = /T(\d+)/.exec((u && u.stats) || ''); return m ? applyStatHooks(u, 'T', +m[1], ctx) : NaN; }
  function Svn(u, ctx) { var m = /Sv(\d)\+/.exec((u && u.stats) || ''); return m ? Math.max(2, applyStatHooks(u, 'Sv', +m[1], ctx)) : NaN; }
  function Ldn(u, ctx) { var m = /Ld(\d)\+/.exec((u && u.stats) || ''); return m ? applyStatHooks(u, 'Ld', +m[1], ctx) : NaN; }

  function ocKw(k) {
    var s = k || '';
    return Math.max(/Vehicle|Titanic/.test(s) ? 5 : 0, /Character|Elite|Walker/.test(s) ? 3 : 0, /Infantry|Mounted|Beast/.test(s) ? 2 : 0);
  }

  function ocU0(u, m) {
    var x = /OC(\d+)/.exec(((m && m.ld ? u.lst : u.stats) || ''));
    return (x ? +x[1] : ocKw(m && m.ld ? u.ldk : (u.bgk || u.kw))) + (u && u.vex && !(m && m.ld) ? 1 : 0);
  }

  function ocU(u, m, ctx) { return (!u || u.bs) ? 0 : Math.max(0, applyStatHooks(u, 'oc', ocU0(u, m), ctx, m)); }
  function hasO(u, k) { return !!(u && (u.ords || []).some(function (o) { return o.k === k; })); }

  function half(u) {
    if (!u) return false;
    var ms = u.models || [];
    if (u.n > 1) return ms.length * 2 <= u.n;
    return !!(ms[0] && ms[0].w != null && ms[0].w * 2 <= Wof(u, 0));
  }

  function belowStarting11e(u) {
    if (!u) return false;
    var ms = u.models || [];
    if (u.n > 1) return ms.length < u.n;
    return !!(ms[0] && ms[0].w != null && ms[0].w < Wof(u, 0));
  }

  function needsBattleshock11e(u, ctx) {
    var C = normCtx(ctx);
    if (!u || u.p !== C.ap || u.status !== 'placed' || u.tested || isNaN(Ldn(u, C))) return false;
    if (half(u) || u.bs) return true;
    var opp = 1 - u.p;
    return !!(C.arm[opp] && C.arm[opp].f === 'tyranids' && belowStarting11e(u) && C.units.some(function (z) {
      return z.p === opp && z.status === 'placed' && z.name === 'Deathleaper' && edU(u, z, C) <= 6 + 1e-9;
    }));
  }

  function strength(u) {
    if (!u) return '';
    var ms = u.models || [];
    if (u.n > 1) return ms.length + ' of ' + u.n + ' models';
    var w0 = Wof(u, 0);
    return (ms[0] && ms[0].w != null ? ms[0].w : w0) + ' of ' + w0 + ' wounds';
  }

  function brk(u) {
    if (!u || !/Vehicle|Titanic/.test(u.kw || '') || !(u.models && u.models.length)) return false;
    var mx = Wof(u, 0);
    return mx >= 10 && (u.models[0].w == null ? mx : u.models[0].w) <= Math.ceil(mx / 3);
  }

  function mulA(A, n) {
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/.exec(String(A));
    if (!m) return String(+A * n);
    var p = +(m[3] || 0) * n;
    return +(m[1] || 1) * n + 'D' + m[2] + (p ? '+' + p : '');
  }

  function armed(u, m) { return !m || m.n !== 'Makari'; }
  function usable(w) { return !!(w && ((w.k != null && !isNaN(w.k)) || /Torrent/i.test(w.kw || '')) && w.A !== '?'); }

  function modelHasWeapon(u, m, w) {
    if (!m || m.placed === false || !armed(u, m)) return false;
    if (w.own && !!m.ld !== (w.own === 'ld')) return false;
    return !w.tag || !m.wpn || m.wpn.indexOf(w.tag) >= 0;
  }

  function WPb(u) {
    if (!u) return [];
    var raw = u.wps || (WH.weapons && WH.weapons[u.name]) || [], ms = u.models || [];
    return raw.filter(function (w) {
      return (!w.tag && !w.own) || !ms.length || ms.some(function (m) {
        return (!w.own || !!m.ld === (w.own === 'ld')) && (!w.tag || !m.wpn || m.wpn.indexOf(w.tag) >= 0);
      });
    });
  }

  /* 18.08 Firing Deck X */
  function fdWeapons(tr, ctx) {
    if (!tr || tr.ard || tr.status !== 'placed') return [];
    var cap = data().FDECK && data().FDECK[tr.name];
    if (!cap) return [];
    var C = normCtx(ctx), candidates = [];

    C.units.filter(function (c) { return c.inT === tr.id && c.status === 'embarked'; }).forEach(function (c) {
      var rws = WPb(c).filter(function (w) { return w.t === 'r' && usable(w) && !isOneShotWeapon(w); });
      if (!rws.length) return;
      (c.models || []).forEach(function (m) {
        if (!armed(c, m)) return;
        var eq = rws.filter(function (w) { return (!w.own || !!m.ld === (w.own === 'ld')) && (!w.tag || !m.wpn || m.wpn.indexOf(w.tag) >= 0); });
        if (!eq.length) return;
        var nonPis = eq.filter(function (w) { return !hasKw(w.kw, 'PIS'); });
        var bestW = (nonPis.length ? nonPis : eq).reduce(function (best, w) {
          var val = avg(w.A) * Math.max(1, w.S || 3) * (1 + Math.abs(w.AP || 0) * 0.25) * avg(w.D);
          return !best || val > best.val ? { w: w, val: val } : best;
        }, null);
        if (bestW) candidates.push({ unit: c, weapon: bestW.w, val: bestW.val });
      });
    });

    if (!candidates.length) return [];
    candidates.sort(function (a, b) { return b.val - a.val; });
    var groups = [], groupMap = {};
    candidates.slice(0, cap).forEach(function (item) {
      var key = item.unit.id + '||' + item.weapon.n;
      if (!groupMap[key]) groups.push((groupMap[key] = { unit: item.unit, weapon: item.weapon, count: 0 }));
      groupMap[key].count++;
    });

    return groups.map(function (g) {
      return Object.assign({}, g.weapon, {
        tag: undefined, own: undefined,
        n: g.weapon.n + ' (' + g.unit.label + ')',
        A: mulA(g.weapon.A, g.count),
        fdCount: g.count
      });
    });
  }

  function WPof(u, ctx) { return ctx ? WPb(u).concat(fdWeapons(u, ctx)) : WPb(u); }

  function chain(a) {
    var nx = null;
    return (a || []).slice().reverse().map(function (c) { return (nx = Object.assign({}, c, { nx: nx })); }).reverse();
  }

  function shuf(a, rng) {
    var out = (a || []).slice();
    var hasCustom = typeof rng === 'function';
    for (var i = out.length - 1; i > 0; i--) {
      var j = hasCustom
        ? Math.floor(rng() * (i + 1))
        : (_seededRng ? Math.floor(_seededRng() * (i + 1)) : cryptoUniformInt(i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function fnpOf(u, isMW, ctx, opts) {
    if (!u) return null;
    var o = opts || {};
    var m = o.model || null;
    var isPsy = !!o.isPsychic;
    var forLeader = m ? !!m.ld : !!o.forLeader;
    var C = normCtx(ctx), best = (u.rwActive && u.rwActive.n === C.tNo && u.rwActive.ph === C.bt.ph) ? 4 : null;
    var fid = C.arm[u.p] && C.arm[u.p].f, h = getFactionHooks(fid), compat = buildCompatCtx(C, true);
    var take = function (v) {
      if (v != null && v >= 2 && v <= 6) best = best != null ? Math.min(best, v) : v;
    };

    // Static per-model lookup (11e 24.12: FNP is per-model; never leak Leader FNP onto Bodyguards or vice versa)
    var fac = fid && WH.factions && WH.factions[fid];
    if (fac) {
      var modelKey = (u.ldr && forLeader) ? u.ldr : u.name;
      if (fac.fnp) take(fac.fnp[modelKey]);
      if (isMW && fac.fnpMW) take(fac.fnpMW[modelKey]);
      if (isPsy && fac.fnpPsychic) take(fac.fnpPsychic[modelKey]);
      // When no specific model is requested on an attached unit, check leader only if bodyguard has none
      if (!m && !o.forLeader && u.ldr && o.includeLeader) {
        if (fac.fnp) take(fac.fnp[u.ldr]);
        if (isMW && fac.fnpMW) take(fac.fnpMW[u.ldr]);
        if (isPsy && fac.fnpPsychic) take(fac.fnpPsychic[u.ldr]);
      }
    }

    // Dynamic faction hooks (auras, detachments, temporary buffs, conditional MW/Psychic FNPs)
    if (h && typeof h.onFnpMod === 'function') take(h.onFnpMod(u, !!isMW, compat, o));
    if (h && typeof h.onFnp === 'function') take(h.onFnp(u, compat, o));
    return best;
  }

  /* ---- Attack & Damage Pipeline ---- */

  function hitOk(v, a, w) {
    if (v === 1) return false;
    if (a && a.ow) return v >= (a.owMin || 6);
    if (a && a.indMode === 'blind' && v <= 5) return false;
    if (a && a.indMode === 'spotted' && v <= 3) return false;
    if (a && !a.indMode && a.indBlind && v <= 3) return false;
    if (v === 6) return true;
    var effBS = a && a.effBS != null ? a.effBS : (w.k + ((a && a.trueCv) || 0));
    return v + Math.max(-1, Math.min(1, (a && a.hm) || 0)) >= effBS;
  }

  function wndOk(v, a) {
    return v !== 1 && (v === 6 || (a.anti && v >= a.anti) || v + (a.wm || 0) >= a.wn[0]);
  }

  function clampA(R, c, w, lb, indMode) {
    var kw = (w && w.kw) || '', kx = (R && R.kx) || '';
    var isOw = !!(R.ow || (c && c.ow));
    var isInd = !!(c && c.kind === 'shoot' && (/\bIND\b/.test(kw) || /\bIND\b/.test(kx)));
    var mode = indMode || R.indMode || (isInd ? (!lb ? 'direct' : ((R.indSpotted || (c && c.indSpotted)) ? 'spotted' : 'blind')) : null);
    var indAct = mode === 'spotted' || mode === 'blind';
    var hardNoCover = !!R.cannotHaveCover || !!R.sg || !!R.mk2;
    var ignoresCv = !R.hasStealth && (/Ignores Cover/i.test(kw) || /Ignores Cover/i.test(kx) || !!R.ignoresCover);
    var trueCv = (hardNoCover || ignoresCv) ? 0 : ((R.cv || R.hasStealth || indAct) ? 1 : 0);
    var baseSkill = (w && w.k != null) ? (R.setBS != null ? R.setBS : w.k) : null;
    var bsMod = R.bsMod || 0;
    var effSkillVal = baseSkill != null
      ? Math.max(2, Math.min(6, baseSkill + ((c && c.kind === 'shoot') ? trueCv : 0) + bsMod))
      : null;
    var effAp = R.ap != null ? R.ap : Math.abs((w && w.AP) || 0);
    var sn = R.sv != null ? Math.min(R.sv + effAp, R.inv != null ? R.inv : 9) : R.sn;
    var snG = R.mk ? (R.sv != null ? Math.min(R.sv + effAp, Math.min(4, R.tGg ? 6 : 9)) : R.snG) : sn;
    var chList = Array.isArray(R.ch) ? R.ch.slice() : [];
    if (isOw && !R.tor) {
      var hadCritFx = !!(R.lh || R.sh || R.shd);
      var hadHitRR = !!(R.r1 || R.rha);
      if (hadCritFx || hadHitRR) {
        chList.push(['bad', 'Snap Shooting (15.09): Fire Overwatch hits cannot be Critical Hits' +
          (hadCritFx ? ' (Lethal/Sustained Hits disabled)' : '') +
          (hadHitRR ? ' and Hit rolls cannot be re-rolled' : '') + '.']);
      }
    }

    return Object.assign({}, R, {
      hm: Math.max(-1, Math.min(1, (R.hm || 0) + (R.cvInHm && R.cv ? R.cv : 0))),
      wm: Math.max(-1, Math.min(1, R.wm || 0)),
      cv: trueCv,
      trueCv: trueCv,
      effBS: effSkillVal != null ? effSkillVal : (w ? w.k : null),
      bsMod: bsMod,
      setBS: R.setBS != null ? R.setBS : null,
      sn: sn,
      snG: snG,
      indMode: mode,
      indBlind: indAct,
      indFailMax: mode === 'blind' ? 5 : (mode === 'spotted' ? 3 : 1),
      r1: (indAct || isOw) ? false : !!R.r1,
      rha: (indAct || isOw) ? false : !!R.rha,
      lh: isOw ? false : !!R.lh,
      sh: isOw ? 0 : (R.sh || 0),
      shd: isOw ? false : !!R.shd,
      noCritHit: isOw ? true : !!R.noCritHit,
      ch: chList
    });
  }

  function transportSlots11e(u, transport, ctx) {
    if (!u) return 0;
    if (ctx) {
      var C0 = normCtx(ctx);
      var fid = (C0.arm[u.p] && C0.arm[u.p].f) || (transport && C0.arm[transport.p] && C0.arm[transport.p].f);
      var fh = getFactionHooks(fid);
      if (fh && typeof fh.transportSlots === 'function') return fh.transportSlots(u, transport, C0);
    }
    if (WH.smCombined && typeof WH.smCombined.transportSlotsFor === 'function' &&
        (/\bAdeptus Astartes\b/i.test(u.kw || '') || (transport && /\bAdeptus Astartes\b/i.test(transport.kw || '')))) {
      return WH.smCombined.transportSlotsFor(u, transport);
    }
    return (u.models && u.models.length) ? u.models.length : (u.n || 1);
  }

  var CORE_STRAT_CODES_11E = new Set(['rr', 'ec', 'ib', 'exp', 'ci', 'ts', 'ri', 'ow', 'smk', 'gg', 'hi', 'co']);
  function isCoreStratagem11e(code) { return !!(code && CORE_STRAT_CODES_11E.has(String(code))); }

  var DEFAULT_STRATEGIC_COMMANDERS_11E = /^(Lord Solar Leontus|Ursula Creed|Trajann Valoris|Shield-Captain.*|Belisarius Cawl|Thulia Ghuld|Tech-Priest Dominus|Tech-Priest Manipulus|Castellan Crowe|Grand Master.*|Morvenn Vahl|Junith Eruita|Canoness.*|Canis Rex|Knight (?:Preceptor|Paladin|Errant|Gallant|Warden|Crusader|Defender|Destrier|Castellan|Valiant)|Watch Master|Watch Captain Artemis|Roboute Guilliman|Marneus Calgar|Lion El'Jonson|Azrael|Commander Dante|High Marshal Helbrecht|Logan Grimnar|Vulkan He'stan|Aethon Shaan|Kayvaan Shrike|Tor Garadon|Darnath Lysander|Pedro Kantor|Iron Father Feirros|Caanok Var|Suboden Khan|Kor'sarro Khan|Captain.*|Abaddon the Despoiler|Huron Blackheart|Chaos Lord.*|Be'lakor|Skarbrand|Bloodthirster|Great Unclean One|Rotigus|Lord of Change|Kairos Fateweaver|Keeper of Secrets|Shalaxi Helbane|Knight (?:Abominant|Desecrator|Rampager|Ruinator|Despoiler|Tyrant)|Mortarion|Typhus|Lord of Contagion|Lord of Virulence|Daemon Prince.*|Fulgrim|Lucius the Eternal|Lord Exultant|Magnus the Red|Ahriman|Exalted Sorcerer.*|Angron|Lord Invocatus|Lord on Juggernaut|World Eaters Lord on Juggernaut|Eldrad Ulthran|Autarch.*|Prince Yriel|Archon|Lady Malys|Patriarch|Primus|Imotekh the Stormlord|The Silent King|Trazyn the Infinite|Catacomb Command Barge|Overlord.*|Ghazghkull Thraka|Nazdreg|Warboss.*|Bigboss|Beastboss|Beastboss on Squigosaur|Mozrog Skragbad|Deffkilla Wartrike|Commander Shadowsun|Commander Farsight|Commander in (?:Coldstar|Enforcer|Crisis) Battlesuit|Hive Tyrant|Winged Hive Tyrant|The Swarmlord|Tervigon|\u00dbthar the Destined|Buri Aegnirssen|Berehk Stornbr\u00f6w|K\u00e2hl)$/;

  var DEFAULT_TACTICAL_LEADERS_11E = /^(Captain.*|Shield-Captain.*|Marneus Calgar|Uriel Ventris|Captain Titus|Cato Sicarius|Azrael|Sammael|Belial|Lazarus|Commander Dante|Blood Angels Captain|Death Company Captain.*|High Marshal Helbrecht|Marshal|Logan Grimnar|Ragnar Blackmane|Wolf Lord on Thunderwolf|Adrax Agatone|Kayvaan Shrike|Darnath Lysander|Tor Garadon|Pedro Kantor|Caanok Var|Suboden Khan|Kor'sarro Khan|Watch Master|Watch Captain Artemis|Grand Master|Grand Master in Nemesis Dreadknight|Canoness|Canoness with Jump Pack|Junith Eruita|Canis Rex|Abaddon the Despoiler|Chaos Lord|Chaos Lord in Terminator Armour|Chaos Lord with Jump Pack|Kairos Fateweaver|Lord of Contagion|Daemon Prince of Khorne|Autarch|Autarch Wayleaper|Autarch Skyrunner|Archon|Nexos|Imotekh the Stormlord|Overlord|Overlord with Translocation Shroud|Commander Farsight|Kroot War Shaper|Hive Tyrant|Winged Hive Tyrant|The Swarmlord|\u00dbthar the Destined|K\u00e2hl)$/;

  function unitHasInnateStealth11e(t) {
    if (!t) return false;
    var D0 = data(), stSet = D0.STEALTH_11E, ab = D0.AB || {};
    var hasAbStealth = function (nm) {
      return !!(nm && ((stSet && stSet.has(nm)) ||
        (Array.isArray(ab[nm]) && ab[nm].some(function (e) {
          var txt = Array.isArray(e) ? (e[0] + ' ' + e[1]) : String(e || '');
          return /\bStealth\b/i.test(txt) && !/within \d+"|more than 12"|Aura/i.test(txt);
        }))));
    };
    if (/\bStealth\b/i.test(t.kw || '')) return !t.ldr || /\bStealth\b/i.test(t.ldk || '') || hasAbStealth(t.ldr);
    var bgHas = hasAbStealth(t.name);
    return bgHas && (!t.ldr || hasAbStealth(t.ldr));
  }

  function unitOrLeaderMatches11e(u, setObj, regex, abTerm) {
    if (!u) return false;
    var D0 = data(), ab = D0.AB || {};
    var checkName = function (nm) {
      if (!nm) return false;
      if (setObj && setObj.has(nm)) return true;
      if (regex && regex.test(nm)) return true;
      return !!(abTerm && Array.isArray(ab[nm]) && ab[nm].some(function (e) {
        return String(Array.isArray(e) ? (e[0] + ' ' + e[1]) : e).indexOf(abTerm) >= 0;
      }));
    };
    return checkName(u.name) || checkName(u.ldr);
  }

  function hasStrategicCommander11e(u, ctx) {
    if (!u) return false;
    var D0 = data(), C = ctx ? normCtx(ctx) : null;
    var side = C && C.arm && C.arm[u.p];
    if (side && side.f === 'necrons' && (u.name === 'Nekrosor Ammentar' || u.ldr === 'Nekrosor Ammentar')) {
      var dets = Array.isArray(side.dets) ? side.dets : [];
      return dets.indexOf('Annihilation Legion') >= 0 || dets.indexOf('Cursed Legion') >= 0;
    }
    var fh = side && getFactionHooks(side.f);
    if (fh && typeof fh.hasStrategicCommander === 'function' && fh.hasStrategicCommander(u, buildCompatCtx(C, true))) return true;
    return unitOrLeaderMatches11e(u, D0.STRATEGIC_COMMANDER_11E, DEFAULT_STRATEGIC_COMMANDERS_11E, 'Strategic Commander');
  }

  function hasTacticalLeader11e(u, ctx) {
    if (!u) return false;
    var D0 = data(), C = ctx ? normCtx(ctx) : null;
    var side = C && C.arm && C.arm[u.p];
    var fh = side && getFactionHooks(side.f);
    if (fh && typeof fh.hasTacticalLeader === 'function' && fh.hasTacticalLeader(u, buildCompatCtx(C, true))) return true;
    return unitOrLeaderMatches11e(u, D0.TACTICAL_LEADER_11E, DEFAULT_TACTICAL_LEADERS_11E, 'Tactical Leader');
  }

  function resolveWarlord11e(pIdx, unitsList, armPair) {
    var us = (unitsList || []).filter(function (z) { return z && z.p === pIdx; });
    if (!us.length) return null;
    var side = (armPair && armPair[pIdx]) || {};
    var ctxLite = { units: unitsList || [], arm: armPair || [{}, {}] };
    var explicit = us.find(function (z) {
      return z.isWarlord || (side.warlordUid && (z.id === side.warlordUid || z.ldrUid === side.warlordUid));
    });
    var wl = explicit || us.slice().sort(function (a, b) {
      var aChar = /Character/i.test((a.initKw || a.kw || '') + ' ' + (a.ldk || '')) ? 1 : 0;
      var bChar = /Character/i.test((b.initKw || b.kw || '') + ' ' + (b.ldk || '')) ? 1 : 0;
      if (aChar !== bChar) return bChar - aChar;
      var aSc = hasStrategicCommander11e(a, ctxLite) ? 1 : 0;
      var bSc = hasStrategicCommander11e(b, ctxLite) ? 1 : 0;
      if (aSc !== bSc) return bSc - aSc;
      var aEp = /Epic Hero/i.test((a.initKw || a.kw || '') + ' ' + (a.ldk || '')) ? 1 : 0;
      var bEp = /Epic Hero/i.test((b.initKw || b.kw || '') + ' ' + (b.ldk || '')) ? 1 : 0;
      if (aEp !== bEp) return bEp - aEp;
      return (b.cost || 0) - (a.cost || 0);
    })[0];
    if (!wl) return null;
    var wasAttachedLdr = !!(wl.initLdr && !wl.ldr && wl.name !== wl.initLdr);
    var destroyed = wl.status === 'destroyed' || !(wl.models && wl.models.length) || wasAttachedLdr;
    return { unit: wl, alive: !destroyed, strategicCommander: hasStrategicCommander11e(wl, ctxLite) };
  }

  function hasBonusCommandCp11e(pIdx, unitsList, armPair) {
    var wl = resolveWarlord11e(pIdx, unitsList, armPair);
    if (wl) return !!(wl.alive && wl.strategicCommander);
    var side = armPair && armPair[pIdx];
    var fh = side && getFactionHooks(side.f);
    if (fh) {
      if (typeof fh.hasBonusCommandCp === 'function' && fh.hasBonusCommandCp(pIdx, unitsList || [], armPair)) return true;
      if (typeof fh.onCommandPhaseCp === 'function' && fh.onCommandPhaseCp(pIdx, { units: unitsList || [], arm: armPair }) > 0) return true;
    }
    return false;
  }

  function keepsHiddenOnShoot11e(u, ctx) {
    if (!u || !ctx) return false;
    var C = normCtx(ctx), fh = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
    return !!(fh && typeof fh.keepsHiddenOnShoot === 'function' && fh.keepsHiddenOnShoot(u, buildCompatCtx(C, true)));
  }

  function canShootWhileDoingAction11e(u, ctx) {
    if (!u) return false;
    if (u.kt === 'con') return true;
    if (ctx) {
      var C = normCtx(ctx), fh = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
      if (fh) {
        var compatAct = buildCompatCtx(C, true);
        if (typeof fh.canShootWhileDoingAction === 'function' && fh.canShootWhileDoingAction(u, compatAct)) return true;
        if (typeof fh.canPerformActionWhileEngagedOrShocked === 'function' && fh.canPerformActionWhileEngagedOrShocked(u, compatAct)) return true;
      }
    }
    return u.name === 'Intercessor Squad';
  }

  function canActAfterAdvanceOrFallBack11e(u, ctx) {
    if (!u) return false;
    if (ctx) {
      var C = normCtx(ctx), side = C.arm[u.p];
      if (u.kt === 'con' && side && side.f === 'custodes' && Array.isArray(side.dets) && side.dets.indexOf('Emissaries Imperatus') >= 0) {
        return true;
      }
      var fh = side && getFactionHooks(side.f);
      if (fh && typeof fh.canPerformActionAfterAdvanceOrFallBack === 'function' && fh.canPerformActionAfterAdvanceOrFallBack(u, buildCompatCtx(C, true))) {
        return true;
      }
    }
    return u.name === 'Scout Squad';
  }

  function normalizeUnitForHeavy(u, C) {
    var G = geo(), ct = C.tNo, tn = C.bt.round * 2 + C.bt.idx;
    var arrived = !!(u.arrivedThisTurn || u.ra === ct || u.js || (u.dt != null && u.dt === tn) ||
      (u.mv && /Deep Strike|Ingress|Disembark|Reserves/i.test(u.mv.type || '')));
    var fh = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
    var countsStat = !arrived && fh && typeof fh.countsStationaryForHeavy === 'function' &&
      fh.countsStationaryForHeavy(u, buildCompatCtx(C, true));
    var models = (u.models || []).map(function (m) {
      var dm = countsStat
        ? 0
        : (u.mv
            ? (u.mv.moved === false ? 0 : (m.distMoved != null ? m.distMoved : (u.mv.start && u.mv.start[m.id] && G.dist ? G.dist(u.mv.start[m.id], m) : (u.mv.moved ? 99 : 0))))
            : (m.distMoved || 0));
      return dm === m.distMoved ? m : Object.assign({}, m, { distMoved: dm });
    });
    return Object.assign({}, u, { arrivedThisTurn: arrived, models: models });
  }

  function calcAtk(c, ctx) {
    var G = geo(), M = maps(), D = data(), C = normCtx(ctx);
    var u = C.units.find(function (x) { return x.id === c.uid; });
    var t = C.units.find(function (x) { return x.id === c.tid; });
    var w = c.w;
    if (!u || !t || !w) return null;

    var tPlaced = placedOf(t), tm = tPlaced.length;
    if (!tm) return null;

    var ct = C.tNo, isShoot = c.kind === 'shoot', isMelee = c.kind === 'melee';
    var kw = w.kw || '', hasInd = hasKw(kw, 'IND'), terrain = C.terrain;

    var models = (u.models || [])
      .filter(function (m) { return modelHasWeapon(u, m, w); })
      .map(function (m) {
        var rawD = minDistToModels(m, tPlaced, G);
        var halfSnap = Math.round(rawD * 2) / 2;
        var dClean = Math.abs(rawD - halfSnap) <= 1e-6 ? halfSnap : rawD;
        return { m: m, d: dClean, b: 0, mt: 0 };
      })
      .filter(function (x) { return isMelee ? G.eligM(u, x.m, tPlaced) : (x.d <= w.R + 1e-6 && ((!c.ow && hasInd) || G.mSeeU(x.m, t, ct, terrain))); });

    var lb = isShoot && !G.los(u, t, ct, terrain);
    var indSpotted = !!(isShoot && hasInd && lb && !(u.mv && u.mv.moved) && C.units.some(function (z) {
      return z.p === u.p && z.status === 'placed' && (z.models || []).length && G.los(z, t, ct, terrain);
    }));
    var indMode = isShoot && hasInd ? (!lb ? 'direct' : (indSpotted ? 'spotted' : 'blind')) : null;
    var pc = isShoot && !t.mkd && !hasInd && G.partialCover(models, t, terrain);
    var innateStealth = isShoot && unitHasInnateStealth11e(t);
    var cv = isShoot && !t.mkd && (t.gg || pc || innateStealth || (lb && hasInd)) ? 1 : 0;

    var hasPrecKw = function (s) {
      return hasKw(s, 'PREC') || /\b(?:PREC|Precision)\b/i.test(s || '');
    };
    var isEpicChall = !!(isMelee && u.ec && (u.ldr ? (w.own === 'ld' && /Character/i.test(u.ldk || '')) : /Character/i.test(u.kw || '')));
    var isDeathJesterPrec = !!(isShoot && u.name === 'Death Jester' && u.jesterMode === 'precision');
    var hasPrec0 = hasPrecKw(kw) || isEpicChall || isDeathJesterPrec || !!c.dynPrec;
    var ldrModels = t.ldr ? tPlaced.filter(function (m) { return !!m.ld; }) : [];
    var bgModels = t.ldr ? tPlaced.filter(function (m) { return !m.ld; }) : tPlaced;
    var hasAttachedLdr = !!(t.ldr && ldrModels.length && bgModels.length);
    var ldrOnlyUnit = hasAttachedLdr ? Object.assign({}, t, { models: ldrModels }) : null;
    var ldrVisible = !!(hasAttachedLdr && models.some(function (x) {
      return !G.mSeeU || G.mSeeU(x.m, ldrOnlyUnit, ct, terrain);
    }));
    var lp = hasPrec0 && hasAttachedLdr && ldrVisible;
    var wantLdr = c.ld == null ? true : !!c.ld;
    var lo = lp && wantLdr;

    var svBgBase = Svn(t, C);
    var svLdrRaw = +((/Sv(\d)\+/.exec(t.lst || '') || [])[1] || svBgBase || 4);
    var SvL = lo ? svLdrRaw : svBgBase;
    var Tval = Tn(t, C);

    var gz = !lo && tPlaced.every(function (m) { return m.n === 'Ghazghkull' || m.n === 'Makari'; });
    var mk = gz && tPlaced.some(function (m) { return m.n === 'Makari'; });
    var invTbl = D.INVL || {}, exInv = Math.min(t.ru ? 5 : 9, t.gg ? 6 : 9);
    var invLdrBase = Math.min(invTbl[t.ldr] || 9, exInv);
    var invBgBase = Math.min(gz ? (mk ? 2 : 4) : (t.ninv ? 9 : (invTbl[t.name] || 9)), exInv);
    var inv = lo ? invLdrBase : invBgBase;
    var ap = Math.abs(w.AP || 0);
    var sn = Math.min(SvL + ap, inv);
    var snG = mk ? Math.min(SvL + ap, Math.min(4, exInv)) : sn;
    var ldrWLeft = ldrModels.reduce(function (sum, lm) {
      var mx = lm.mx != null ? lm.mx : +((/W(\d+)/.exec(t.lst || '') || [])[1] || Wof(t, lm.j) || 1);
      return sum + (lm.w != null ? lm.w : mx);
    }, 0);

    var uMoveMod = getMoveMod(u, C), isEngagedU = eng(u, C), isEngagedT = eng(t, C);
    var bg = isShoot && !hasKw(kw, 'PIS') &&
      ((isEngagedU && /Vehicle|Monster/i.test(u.kw || '') && !uMoveMod.ignoreEngagedVehicleHitPenalty) || isEngagedT);
    var bk = brk(u);

    var owMin = 6;
    if (c.ow && u.name === 'Kataphron Destroyers') {
      owMin = 5;
    } else if (c.ow && u.name === 'Firestrike Servo-turrets') {
      owMin = 4;
    } else if (c.ow && u.name === 'Hive Guard') {
      var objsOw = terrain.obj || [];
      var ctrlOw = M.computeObjectiveControl
        ? M.computeObjectiveControl({ units: C.units, objectives: objsOw, terrain: terrain, sticky: C.stk, ocOfModel: function (u0, m0) { return ocU(u0, m0, C); } })
        : [];
      var onCtrl = objsOw.some(function (o, idx) {
        return ctrlOw[idx] && ctrlOw[idx].h === u.p && placedOf(u).some(function (m) { return M.objIn && M.objIn(m, o, terrain); });
      });
      owMin = onCtrl ? 4 : 5;
    }

    var R = {
      tor: hasKw(kw, 'Torrent') || /\b(?:Torrent|TOR)\b/i.test(kw), mtX: 0, mtn: 0, models: models, tm: tm, tModels: tPlaced,
      tKw: t.kw, tLdk: t.ldk, tBgk: t.bgk, tGg: !!t.gg,
      indSpotted: indSpotted, indMode: indMode, T: Tval, sv: SvL, lp: lp, lo: lo,
      ap: ap, wn: wnf(w.S, Tval), S: w.S, hm: (bg ? -1 : 0) + (bk ? -1 : 0), wm: 0,
      cv: cv, pc: pc, hasStealth: innateStealth, cannotHaveCover: false, ignoresCover: false, inv: inv, sn: sn, mk: mk, snG: snG, bk: bk, bg: bg,
      r1: false, rha: false, wr1: false, wra: false, sr1: false,
      ow: !!c.ow, owMin: owMin, kx: kw, sh: 0, shd: false, lh: false, dw: false, dm: false,
      hz: 0, hzt: 1, anti: 0, sg: false, mk2: false,
      bsMod: 0, setBS: null,
      ch: owMin < 6 ? [['ok', (u.name === 'Kataphron Destroyers' ? 'Sentinel Directives (Kataphron Destroyers)' : u.name === 'Firestrike Servo-turrets' ? 'Sentinel Protocols (Firestrike)' : 'Defensive Stance (Hive Guard)') + ': Fire Overwatch hits on unmodified ' + owMin + '+.']] : [],
      cw: [], cs: []
    };

    var attFid = C.arm[u.p] && C.arm[u.p].f, defFid = C.arm[t.p] && C.arm[t.p].f;
    var attHooks = getFactionHooks(attFid);
    var defHooks = defFid && defFid !== attFid ? getFactionHooks(defFid) : null;

    var uNorm = normalizeUnitForHeavy(u, C);
    var uForKw = attHooks && attHooks.orders && Array.isArray(uNorm.ords)
      ? Object.assign({}, uNorm, { ords: uNorm.ords.filter(function (o) { return o.k !== 'fr'; }) })
      : uNorm;

    var ext = kwExt();
    var kwCtx = {
      u: uForKw, t: t, c: c, w: w, tm: tm, lb: lb, indSpotted: indSpotted, indMode: indMode,
      kwStr: kw, engaged: isEngagedU, isEngaged: function (unit) { return eng(unit, C); }
    };
    ['applyKeywordAttackMods', 'applyKeywordHitMods', 'applyKeywordWoundMods', 'applyKeywordDamageMods'].forEach(function (fn) {
      if (typeof ext[fn] === 'function') ext[fn](R, kwCtx);
    });

    if (w.fdCount && w.fdCount > 1 && Array.isArray(R.models)) {
      R.models = R.models.map(function (e) { return e.b ? Object.assign({}, e, { b: e.b * w.fdCount }) : e; });
    }
    if (isMelee && u.paroxysmTurn === ct && C.phase === 'Fight' && Array.isArray(R.models)) {
      R.models = R.models.map(function (e) { return Object.assign({}, e, { b: (e.b || 0) - 1 }); });
      R.ch = (R.ch || []).concat([['bad', 'Paroxysm (Winged Hive Tyrant): -1 to Attacks characteristic (min 1).']]);
    }
    if (isMelee && t.name === 'Tyranid Warriors with Melee Bio-weapons' && t.warriorStance === 'preservation') {
      R.sr1 = true;
      R.cs = (R.cs || []).concat([['ok', 'Adaptive Instincts (Preservation Imperative): re-roll saving throws of 1.']]);
    }

    var preHookCv = R.cv;
    var extraHookProps = {
      u: u, t: t, c: c, w: w, lb: lb, indSpotted: indSpotted, indMode: indMode,
      targetOnObjective: function (tgt) {
        return placedOf(tgt).some(function (m) {
          return (terrain.obj || []).some(function (o) { return M.objIn && M.objIn(m, o, terrain); });
        });
      },
      targetInRuinOrCrater: function (tgt) {
        return placedOf(tgt).some(function (o) { return G.inRuin(o, terrain) || G.inCr(o, terrain); });
      }
    };
    var hookCtx2 = buildCompatCtx(C, false, extraHookProps), hookCtx6 = buildCompatCtx(C, true, extraHookProps);
    var runAttackHook = function (h, st) {
      if (!h || typeof h.onAttackMod !== 'function') return st;
      return (h.onAttackMod.length >= 4 ? h.onAttackMod(st, u, t, c, w, hookCtx6) : h.onAttackMod(st, hookCtx2)) || st;
    };

    R = runAttackHook(attHooks, R);
    var preDefIg = !!R.ignoresCover, preDefCannotCv = !!R.cannotHaveCover;
    R.ignoresCover = false;
    R = runAttackHook(defHooks, R);
    R.ignoresCover = preDefIg || !!R.ignoresCover;
    R.cannotHaveCover = preDefCannotCv || !!R.cannotHaveCover;
    if (isShoot && (R.hasStealth || (R.ch || []).some(function (x) { return /\bStealth\b/i.test((x && x[1]) || ''); }))) {
      R.hasStealth = true;
      if (!t.mkd && !R.cannotHaveCover) R.cv = 1;
    }
    if (preHookCv && !R.cv && !R.hasStealth) R.ignoresCover = true;

    if (R.kx && R.kx !== kw && typeof ext.parseWeaponKeywords === 'function') {
      var origCodes = new Set(ext.parseWeaponKeywords(kw).map(function (d) { return d.code; }));
      var added = ext.parseWeaponKeywords(R.kx).filter(function (d) { return !origCodes.has(d.code); });
      if (added.length) {
        var dynCtx = Object.assign({}, kwCtx, { kwStr: R.kx });
        added.forEach(function (def) {
          ['onAttackMods', 'onHitMods', 'onWoundMods', 'onDamageMods'].forEach(function (hk) {
            if (typeof def[hk] === 'function') def[hk](R, dynCtx);
          });
        });
      }
    }

    // Post-hook [PRECISION] re-evaluation (24.28): captures dynamic faction/detachment Precision & Epic Challenge
    if (isEpicChall && !hasPrecKw(R.kx)) R.kx = ((R.kx || '') + ' PREC').trim();
    if (isDeathJesterPrec && !hasPrecKw(R.kx)) R.kx = ((R.kx || '') + ' PREC').trim();
    if (!c.ow && (u.name === 'Belial' || u.ldr === 'Belial')) R.critPrec = true;

    var hasPrecFinal = hasPrecKw(R.kx) || hasPrec0;
    var lpFinal = hasPrecFinal && hasAttachedLdr && ldrVisible;
    var loFinal = lpFinal && wantLdr;
    var lpBlockedByLos = hasPrecFinal && hasAttachedLdr && !ldrVisible;

    if (lpFinal && !lp) {
      R.lp = true;
      R.lo = loFinal;
      if (loFinal) {
        R.sv = svLdrRaw;
        R.inv = invLdrBase;
        R.mk = false;
      }
    } else {
      R.lp = lpFinal;
      R.lo = loFinal;
    }

    var effApFin = R.ap != null ? R.ap : ap;
    var svLdrFin = R.lo ? R.sv : svLdrRaw;
    var invLdrFin = R.lo ? R.inv : invLdrBase;
    var svBgFin = R.lo ? svBgBase : R.sv;
    var invBgFin = R.lo ? invBgBase : R.inv;
    var snLdrFin = Math.min(svLdrFin + effApFin, invLdrFin);
    var snBgFin = Math.min(svBgFin + effApFin, invBgFin);

    var isFixedDmg = !/D/i.test(String(w.D || '1'));
    var fixedDmgVal = isFixedDmg ? Math.max(1, (+w.D || 1) + (R.dm ? 1 : 0) + (R.dmgMod || 0)) : 0;
    var isPsyW = /\b(?:PSY|Psychic)\b/i.test(R.kx || kw);
    var ldrFnpVal = hasAttachedLdr ? fnpOf(t, false, C, { forLeader: true, isPsychic: isPsyW }) : null;
    var failsToKillLdr = (R.lo && isFixedDmg && fixedDmgVal > 0 && !ldrFnpVal && !R.mtX && ldrWLeft > 0)
      ? Math.ceil(ldrWLeft / fixedDmgVal)
      : 0;

    R.hasPrec = hasPrecFinal;
    R.hasAttachedLdr = hasAttachedLdr;
    R.ldrVisible = ldrVisible;
    R.lpBlockedByLos = lpBlockedByLos;
    R.ldrName = t.ldr || null;
    R.ldrWLeft = ldrWLeft;
    R.svLdr = svLdrFin;
    R.invLdr = invLdrFin;
    R.snLdr = snLdrFin;
    R.svBg = svBgFin;
    R.invBg = invBgFin;
    R.snBg = snBgFin;
    R.failsToKillLdr = failsToKillLdr;
    R.ldrHasFnp = !!ldrFnpVal;

    if (pc && R.cv && isShoot && !R.ignoresCover && !R.sg && !R.mk2) {
      R.ch = (R.ch || []).concat([['bad', 'Benefit of Cover (13.08): directional sightlines/terrain grant Cover (-1 BS).']]);
    }
    return clampA(R, c, w, lb, indMode);
  }

  function aiShouldSnipeLeader11e(u, t, w, a, ctx) {
    if (!a || !a.lp) return false;
    if (u && u.ec) return true;
    var dAvg = w ? avg(w.D) : 1;
    if (dAvg <= 1 && a.snLdr <= 2 && a.snBg >= 5 && (a.ldrWLeft || 4) >= 5) return false;
    return true;
  }

  function expA(a, w) {
    if (!a || !w || !a.models || !a.models.length) return 0;
    var hitsToWound = 1, lethalWounds = 0;
    if (!a.tor) {
      var pH0 = p6(function (v) { return hitOk(v, a, w); });
      var noCrit = !!(a.ow || a.noCritHit);
      var pCritH0 = noCrit ? 0 : p6(function (v) { return v >= (a.critHit || 6) && hitOk(v, a, w); });
      var pRRH = a.ow ? 0 : (a.rha ? (1 - pH0) : (a.r1 ? (1 / 6) : 0));
      var effHit = pH0 + pRRH * pH0, effCritH = noCrit ? 0 : (pCritH0 + pRRH * pCritH0);
      lethalWounds = (!noCrit && a.lh) ? effCritH : 0;
      hitsToWound = Math.max(0, effHit - lethalWounds) + (noCrit ? 0 : effCritH * (a.shd ? 2 : (a.sh || 0)));
    }
    var pW0 = p6(function (v) { return wndOk(v, a); });
    var pCritW0 = p6(function (v) { return v >= (a.anti ? Math.min(6, a.anti) : 6) && wndOk(v, a); });
    var pRRW = a.wra ? (1 - pW0) : (a.wr1 ? (1 / 6) : 0);
    var effW = pW0 + pRRW * pW0, effCritW = pCritW0 + pRRW * pCritW0;
    var devWounds = a.dw ? (hitsToWound * effCritW) : 0;
    var normalWounds = lethalWounds + hitsToWound * Math.max(0, effW - (a.dw ? effCritW : 0));
    var pFail0 = p6(function (v) { return v < a.sn; });
    var pFail = (a.sr1 && a.sn <= 6) ? (pFail0 - (1 / 6) * (1 - pFail0)) : pFail0;
    var attacks = a.models.reduce(function (s, x) { return s + Math.max(1, avg(w.A) + (x.b || 0)); }, 0);
    var dmg = Math.max(1, avg(w.D) + (a.dm ? 1 : 0) + (a.dmgMod || 0) + (a.mtX && a.models.length ? (a.mtX * a.mtn) / a.models.length : 0));
    return attacks * (normalWounds * pFail + devWounds) * dmg;
  }

  function expDmg(c, ctx) { return expA(calcAtk(c, ctx), c.w); }

  function seq(arr, a) {
    var list = arr || [];
    var hasMakari = !!(a && a.mk);
    if (hasMakari) {
      var m = true;
      return list.map(function (x) {
        var need = m ? a.sn : a.snG, ok = x.v !== 1 && x.v >= need, mk = false;
        if (!ok && m) { m = false; mk = true; }
        return Object.assign({}, x, { ok: ok, mk: mk, need: need });
      });
    }
    // 11e 05.04 & 24.28: When [PRECISION] targets an attached Leader with a different Save from the Bodyguard
    // and fixed Damage (no Leader FNP), resolve lowest die results first against the Leader until slain,
    // then immediately spill remaining saves onto the Bodyguard group's Save!
    if (a && a.lo && a.failsToKillLdr > 0 && a.snBg != null && a.snBg !== a.sn) {
      var order = list.map(function (x, idx) { return { idx: idx, v: x.v }; })
        .sort(function (p, q) { return p.v - q.v || p.idx - q.idx; });
      var out = new Array(list.length);
      var ldrFails = 0;
      for (var oi = 0; oi < order.length; oi++) {
        var idx = order[oi].idx;
        var die = list[idx];
        var spilled = ldrFails >= a.failsToKillLdr;
        var need0 = spilled ? a.snBg : a.sn;
        var ok0 = die.v !== 1 && die.v >= need0;
        if (!spilled && !ok0) ldrFails++;
        out[idx] = Object.assign({}, die, { ok: ok0, mk: false, need: need0, spilledToBg: spilled });
      }
      return out;
    }
    var snBase = a ? a.sn : 7;
    return list.map(function (x) {
      return Object.assign({}, x, { ok: x.v !== 1 && x.v >= snBase, mk: false, need: snBase, spilledToBg: false });
    });
  }

  /* 06.03 Hazard Rolls */
  function resolveHazardRolls11e(u, count, rng, opts) {
    var fn = typeof rng === 'function' ? rng : null;
    var o = (typeof rng === 'object' && rng) ? rng : (opts || {});
    var ext = kwExt();
    var allMV = typeof ext.isAllMonsterVehicle === 'function'
      ? ext.isAllMonsterVehicle(u)
      : (/Monster|Vehicle/i.test((u && u.kw) || '') && !/Infantry|Beast|Swarm|Mounted/i.test((u && u.kw) || ''));
    var isDrukhariDisembark = !!(o.disembark && u && (/\bDrukhari\b/i.test(u.kw || '') || (o.fid === 'drukhari')));
    var failMax = isDrukhariDisembark ? 1 : 2;
    var perFail = allMV ? 3 : 1, n = Math.max(0, count || 0), rolls = [];
    for (var i = 0; i < n; i++) rolls.push(r6(fn));
    var fails = rolls.filter(function (v) { return v <= failMax; }).length;
    return { rolls: rolls, fails: fails, failMax: failMax, perFail: perFail, mw: fails * perFail, allMV: allMV };
  }

  /* 24.10, 24.12 & 05.04 Damage Packets (1-model cap for normal/DW; spillover for regular MW) */
  function applyDamagePackets11e(models, packets, fnpVal, rng) {
    var fn = typeof rng === 'function' ? rng : null;
    var alive = (models || []).map(function (m) {
      var wVal = m.w != null ? m.w : (m.mx != null ? m.mx : 1);
      return Object.assign({}, m, { w: wVal, mx: m.mx != null ? m.mx : wVal });
    });
    var destroyed = [], lostWounds = 0, overflowLost = 0, fnpSaved = 0;
    var pickModel = function (prec) {
      var nonLd = alive.filter(function (m) { return !m.ld; }), lds = alive.filter(function (m) { return m.ld; });
      var pool = (prec && lds.length) ? lds : (nonLd.length ? nonLd : lds);
      return pool.find(function (m) { return m.w < m.mx; }) || pool[0];
    };
    var fnpFor = function (tgt, pkt) {
      var v = typeof fnpVal === 'function' ? fnpVal(tgt, pkt) : fnpVal;
      return (v && v >= 2 && v <= 6) ? v : null;
    };

    for (var i = 0; i < (packets || []).length && alive.length; i++) {
      var pkt = packets[i], raw = typeof pkt === 'number' ? pkt : ((pkt && pkt.dmg) || 0);
      if (raw <= 0) continue;
      var isSpillMW = !!(pkt && typeof pkt === 'object' && (pkt.spill === true || (pkt.isMW && pkt.cap1 === false)));
      var prec = !!(pkt && typeof pkt === 'object' && pkt.precision);

      if (isSpillMW) {
        // Regular Mortal Wounds: allocate 1 point at a time and carry excess across models in the unit
        for (var k = 0; k < raw && alive.length; k++) {
          var tgtS = pickModel(prec);
          if (!tgtS) break;
          var fnS = fnpFor(tgtS, pkt);
          if (fnS && r6(fn) >= fnS) { fnpSaved++; continue; }
          tgtS.w -= 1;
          lostWounds += 1;
          if (tgtS.w <= 0) destroyed.push(alive.splice(alive.indexOf(tgtS), 1)[0]);
        }
      } else {
        // Normal attack damage (05.04) & Devastating Wounds (24.10): 1-model cap, FNP rolled per wound while model survives
        var tgt = pickModel(prec);
        if (!tgt) break;
        var fnM = fnpFor(tgt, pkt);
        for (var j = 0; j < raw; j++) {
          if (tgt.w <= 0) { overflowLost += (raw - j); break; }
          if (fnM && r6(fn) >= fnM) { fnpSaved++; continue; }
          tgt.w -= 1;
          lostWounds += 1;
        }
        if (tgt.w <= 0) destroyed.push(alive.splice(alive.indexOf(tgt), 1)[0]);
      }
    }
    return { models: alive, destroyed: destroyed, lostWounds: lostWounds, overflowLost: overflowLost, fnpSaved: fnpSaved };
  }

  function isOneShotWeapon(w) {
    return !!(w && (hasKw(w.kw, 'One Shot') || /\bOne[- ]?Shot\b/i.test(w.kw || '')));
  }

  function isOneShotExpended(u, w) {
    if (!u || !w || !isOneShotWeapon(w)) return false;
    var map = u.oneShotUsed;
    return !!(map && (map[w.n] || (w.tag && map[w.tag])));
  }

  function deadlyDemiseOf11e(u) {
    if (!u) return null;
    var kw = u.kw || '';
    var D = data();
    var abList = [].concat((D.AB && D.AB[u.name]) || [], u.ldr ? ((D.AB && D.AB[u.ldr]) || []) : []);
    for (var i = 0; i < abList.length; i++) {
      var txt = Array.isArray(abList[i]) ? abList[i].join(' ') : String(abList[i] || '');
      var m = /Deadly Demise\s+([0-9]*D[0-9]+(?:\+[0-9]+)?|[0-9]+)/i.exec(txt);
      if (m) return m[1].toUpperCase();
    }
    var mKw = /Deadly Demise\s+([0-9]*D[0-9]+(?:\+[0-9]+)?|[0-9]+)/i.exec(kw);
    if (mKw) return mKw[1].toUpperCase();
    if (/\bFortification\b/i.test(kw) || /\bSwarm\b/i.test(kw)) return null;
    if (/\b(Vehicle|Monster|Titanic)\b/i.test(kw)) {
      var w0 = Wof(u, 0);
      if (/\bTitanic\b/i.test(kw) || w0 >= 20) return 'D6+2';
      if (w0 >= 14) return 'D6';
      if (w0 >= 9) return 'D3';
      if (w0 >= 6 || /\b(Transport|Walker|Dreadnought)\b/i.test(kw)) return '1';
    }
    return null;
  }

  function isAssaultWeapon(w) {
    return !!(w && (hasKw(w.kw, 'Assault') || /\b(?:Assault|ASS)\b/i.test(w.kw || '')));
  }

  function isPistolWeapon(w) {
    return !!(w && (hasKw(w.kw, 'PIS') || /\b(?:PIS|Pistol)\b/i.test(w.kw || '')));
  }

  function cant(u, w, ctx) {
    if (!u) return '';
    if (u.seededSpores) return 'Seeded Spore Mines this phase';
    if (w && isOneShotExpended(u, w)) return '[One Shot] already expended this battle (24.26)';
    var C = normCtx(ctx), mvMod = getMoveMod(u, C);
    if (!w) {
      var allRanged = WPof(u, C).filter(function (rw) { return rw.t === 'r' && usable(rw); });
      if (allRanged.length && allRanged.every(function (rw) { return isOneShotExpended(u, rw); })) {
        return 'All [One Shot] weapons expended';
      }
    }
    if (u.mv) {
      if (u.mv.type === 'Fall Back' && !mvMod.canShootAfterFallBack) {
        return 'Fell back: cannot shoot';
      }
      if (u.mv.type === 'Advance' && !mvMod.canShootAfterAdvance) {
        if (w) {
          if (!isAssaultWeapon(w)) return 'Advanced: only [Assault] weapons may shoot';
        } else {
          var hasAssaultWpn = WPof(u, C).some(function (rw) {
            return rw.t === 'r' && usable(rw) && !isOneShotExpended(u, rw) && isAssaultWeapon(rw);
          });
          if (!hasAssaultWpn) return 'Advanced or fell back: cannot shoot';
        }
      }
    }
    var isMV = /Vehicle|Monster/i.test(u.kw || '');
    if (eng(u, C) && !isMV) {
      if (w) {
        if (!isPistolWeapon(w)) return 'In Combat: only Close-Quarters/Pistols (or Vehicles and Monsters) may shoot (10.06)';
      } else {
        var hasEligiblePis = WPof(u, C).some(function (rw) {
          if (rw.t !== 'r' || !usable(rw) || isOneShotExpended(u, rw) || !isPistolWeapon(rw)) return false;
          if (u.mv && u.mv.type === 'Advance' && !mvMod.canShootAfterAdvance && !isAssaultWeapon(rw)) return false;
          return true;
        });
        if (!hasEligiblePis) return 'In Combat: only Close-Quarters/Pistols (or Vehicles and Monsters) may shoot (10.06)';
      }
    }
    if (w && !isMV && (u.shot || []).length) {
      var rws = WPof(u, C).filter(function (z) { return z.t === 'r'; });
      var firedPis = (u.shot || []).some(function (nm) { var fw = rws.find(function (z) { return z.n === nm; }); return fw && hasKw(fw.kw, 'PIS'); });
      var firedOth = (u.shot || []).some(function (nm) { var fw = rws.find(function (z) { return z.n === nm; }); return fw && !hasKw(fw.kw, 'PIS'); });
      if (hasKw(w.kw, 'PIS') && firedOth) return 'Already fired a non-Close-Quarters weapon this phase (24.07)';
      if (!hasKw(w.kw, 'PIS') && firedPis) return 'Already fired a Close-Quarters/Pistol weapon this phase (24.07)';
    }
    return '';
  }

  function tgtsB(u, w, ctx) {
    var G = geo(), C = normCtx(ctx), ct = C.tNo, kw = (w && w.kw) || '';
    var isBlast = hasKw(kw, 'BL'), hasNB = hasKw(kw, 'NB'), hasInd = hasKw(kw, 'IND');
    var engagedEnemies = eng(u, C) && !/Vehicle|Monster/i.test(u.kw || '') ? engU(u, C) : null;
    var firing = (u.models || []).filter(function (m) { return modelHasWeapon(u, m, w); });
    if (!firing.length) return [];

    var uIsEng = eng(u, C);
    var uEngList = uIsEng ? engU(u, C) : [];
    return C.units
      .filter(function (t) {
        if (t.p === u.p || t.status !== 'placed' || !placedOf(t).length) return false;
        if (isNaN(Tn(t, C)) || isNaN(Svn(t, C))) return false;
        var tEng = eng(t, C);
        if (tEng) {
          if (isBlast && !hasNB) return false;
          var uEngWithT = uIsEng && uEngList.some(function (e) { return e.id === t.id; });
          if (!uEngWithT && !/Vehicle|Monster/i.test(t.kw || '')) return false;
        }
        return true;
      })
      .map(function (t) {
        var tPlaced = placedOf(t), bestD = 1e9, ok = false;
        for (var i = 0; i < firing.length; i++) {
          var md = minDistToModels(firing[i], tPlaced, G);
          if (md <= w.R + 1e-6 && (hasInd || G.mSeeU(firing[i], t, ct, C.terrain))) {
            ok = true; if (md < bestD) bestD = md;
          }
        }
        return ok ? { t: t, d: bestD } : null;
      })
      .filter(function (x) {
        return x && (!engagedEnemies || engagedEnemies.some(function (e) { return e.id === x.t.id; }));
      });
  }

  function tgts(u, w, ctx) {
    var C = normCtx(ctx);
    return tgtsB(u, w, C).filter(function (x) {
      var t = x.t;
      if (t.loneOpRange != null && x.d > t.loneOpRange + 1e-6) return false;
      if (t.stratUntargetableRange != null && x.d > Math.max(18, t.stratUntargetableRange) + 1e-6) return false;
      var defHooks = getFactionHooks(C.arm[t.p] && C.arm[t.p].f);
      if (defHooks) {
        if (typeof defHooks.onTargetRangeCap === 'function') {
          var cap = defHooks.onTargetRangeCap(u, t, w, C);
          if (typeof cap === 'number' && x.d > cap + 1e-6) return false;
        }
        if (typeof defHooks.canTarget === 'function' && !defHooks.canTarget(u, t, w, x.d, C)) return false;
        if (typeof defHooks.onTargetFilter === 'function' && !defHooks.onTargetFilter(u, t, w, x.d, C)) return false;
      }
      return true;
    });
  }

  // Live Movement / Command firing-angle evaluator for provisional model positions
  function previewUnitSightlines11e(u, modelsOverride, ctx) {
    if (!u || u.status !== 'placed') return [];
    var G = geo(), C0 = normCtx(ctx);
    var provModels = Array.isArray(modelsOverride) ? modelsOverride : (u.models || []);
    var provMv = u.mv || null;
    if (provMv && !provMv.locked) {
      var sMap = provMv.start || {};
      var movedProv = !!provMv.rotd || provModels.some(function (pm) {
        var s = sMap[pm.id];
        return s ? (Math.hypot(pm.x - s.x, pm.y - s.y) > 1e-5 || ((pm.a || 0) !== (s.a || 0))) : false;
      });
      provMv = Object.assign({}, provMv, { moved: movedProv });
    }
    var uProv = Object.assign({}, u, { models: provModels, mv: provMv });
    var uPlaced = placedOf(uProv);
    if (!uPlaced.length) return [];

    var provMap = new Map();
    provModels.forEach(function (m) { provMap.set(m.id, Object.assign({}, m, { p: u.p })); });
    var provUnits = (C0.units || []).map(function (z) { return z.id === u.id ? uProv : z; });
    var provAll = (C0.all || []).map(function (m) { return provMap.get(m.id) || m; });
    var C = Object.assign({}, C0, { units: provUnits, all: provAll });

    var allRanged = WPof(uProv, C).filter(function (w) { return w.t === 'r' && usable(w); });
    if (!allRanged.length) return [];
    var maxWpnR = allRanged.reduce(function (mx, w) { return Math.max(mx, w.R || 0); }, 0);
    var eligRanged = allRanged.filter(function (w) { return !cant(uProv, w, C); });
    var noShootWhy = !eligRanged.length ? (cant(uProv, allRanged[0], C) || 'Cannot shoot') : '';

    var out = [];
    provUnits.forEach(function (t) {
      if (t.p === u.p || t.status !== 'placed') return;
      var tPlaced = placedOf(t);
      if (!tPlaced.length || isNaN(Tn(t, C)) || isNaN(Svn(t, C))) return;

      var bestPairD = 1e9, fromPt = null, toPt = null;
      uPlaced.forEach(function (um) {
        tPlaced.forEach(function (tm) {
          var d = G.ed ? G.ed(um, tm) : G.dist(um, tm);
          if (d < bestPairD) { bestPairD = d; fromPt = um; toPt = tm; }
        });
      });

      var visModels = uPlaced.filter(function (m) { return !G.mSeeU || G.mSeeU(m, t, C.tNo, C.terrain); });
      var visCount = visModels.length;
      if (visCount > 0) {
        var bestVisD = 1e9;
        visModels.forEach(function (vm) {
          tPlaced.forEach(function (tm) {
            var d = G.ed ? G.ed(vm, tm) : G.dist(vm, tm);
            if (d < bestVisD) { bestVisD = d; fromPt = vm; toPt = tm; }
          });
        });
      }

      var canHit = false, hasDirect = false, allHaveCover = true, bestFiringCnt = 0;
      eligRanged.forEach(function (w) {
        var hit = tgts(uProv, w, C).some(function (z) { return z.t.id === t.id; });
        if (!hit) return;
        canHit = true;
        var hasInd = hasKw(w.kw || '', 'IND');
        var atk = calcAtk({ kind: 'shoot', uid: uProv.id, w: w, tid: t.id, by: uProv.p }, C);
        if (atk && atk.models && atk.models.length) {
          if (atk.models.length > bestFiringCnt) bestFiringCnt = atk.models.length;
          if (!hasInd || !atk.lb) {
            hasDirect = true;
            if (!atk.trueCv) allHaveCover = false;
          }
        }
      });

      var state = '';
      if (canHit && hasDirect) {
        state = allHaveCover ? 'cover' : 'clear';
      } else if (canHit) {
        state = 'indirect';
      } else if (visCount > 0) {
        state = 'los_blocked_rule';
      } else if (bestPairD <= Math.min(maxWpnR, 24) + 1e-6) {
        var hidden15 = /Infantry|Beast|Swarm/i.test(t.kw || '') &&
          ((C.tNo - (t.lastShotTurn != null ? t.lastShotTurn : -99)) > 1) &&
          bestPairD > ((t.detectRange || 15) + 1e-6) &&
          tPlaced.every(function (tm) { return G.inRuin && G.inRuin(tm, C.terrain); });
        state = hidden15 ? 'hidden15' : 'blocked';
      }

      if (state && fromPt && toPt) {
        var anchorA = G.isR && G.isR(fromPt) && G.hullPt ? G.hullPt(fromPt, toPt.x, toPt.y) : fromPt;
        var anchorB = G.isR && G.isR(toPt) && G.hullPt ? G.hullPt(toPt, fromPt.x, fromPt.y) : toPt;
        out.push({
          tid: t.id,
          targetName: t.label || t.name,
          state: state,
          dist: bestPairD,
          visCount: visCount,
          totalModels: uPlaced.length,
          firingCount: bestFiringCnt || visCount,
          maxWpnR: maxWpnR,
          noShootWhy: noShootWhy,
          loneOp: t.loneOpRange,
          from: { x: anchorA.x, y: anchorA.y },
          to: { x: anchorB.x, y: anchorB.y }
        });
      }
    });

    var rank = { clear: 0, cover: 1, indirect: 2, los_blocked_rule: 3, hidden15: 4, blocked: 5 };
    return out
      .sort(function (a, b) { return (rank[a.state] - rank[b.state]) || (a.dist - b.dist); })
      .slice(0, 7);
  }

  /* ---- 11e Unified Fire Overwatch Salvo Builder (15.08, 15.09, 18.08, 24.07) ---- */

  function overwatchWeapons11e(u, t, ctx) {
    if (!u || !t || u.status !== 'placed' || t.status !== 'placed') return [];
    var G = geo(), C = normCtx(ctx);
    var uPlaced = placedOf(u), tPlaced = placedOf(t);
    if (!uPlaced.length || !tPlaced.length) return [];
    if (/Titanic/i.test(u.kw || '') || u.bs) return [];
    if (eng(u, C) || eng(t, C)) return [];
    if (edU(u, t, C) > 24 + 1e-9) return [];
    if (G.los && !G.los(u, t, C.tNo, C.terrain)) return [];

    // 18.08 Firing Deck only works in your own Shooting Phase: use WPb(u) (unit's own ranged weapons only)
    var ownRanged = WPb(u).filter(function (w) {
      if (w.t !== 'r' || !usable(w) || isOneShotExpended(u, w)) return false;
      var firing = uPlaced.filter(function (m) {
        return modelHasWeapon(u, m, w) &&
          minDistToModels(m, tPlaced, G) <= w.R + 1e-9 &&
          (!G.mSeeU || G.mSeeU(m, t, C.tNo, C.terrain));
      });
      if (!firing.length) return false;
      return tgts(u, w, C).some(function (z) { return z.t.id === t.id && z.d <= 24 + 1e-9; });
    });
    if (!ownRanged.length) return [];

    // 24.07 Close-Quarters/Pistol exclusion for non-Vehicle/Monster models
    if (/Vehicle|Monster/i.test(u.kw || '')) return ownRanged;
    var nonPis = ownRanged.filter(function (w) { return !hasKw(w.kw, 'PIS'); });
    var pis = ownRanged.filter(function (w) { return hasKw(w.kw, 'PIS'); });
    if (!nonPis.length) return pis;
    if (!pis.length) return nonPis;

    var nonPisModelIds = new Set();
    nonPis.forEach(function (w) {
      uPlaced.forEach(function (m) { if (modelHasWeapon(u, m, w)) nonPisModelIds.add(m.id); });
    });
    var disjointPis = pis.filter(function (w) {
      return uPlaced.every(function (m) { return !modelHasWeapon(u, m, w) || !nonPisModelIds.has(m.id); });
    });
    if (disjointPis.length === pis.length) return nonPis.concat(pis);

    var scoreSet = function (ws) {
      return ws.reduce(function (sum, w) {
        return sum + expDmg({ kind: 'shoot', uid: u.id, w: w, tid: t.id, by: u.p, ow: true }, C);
      }, 0);
    };
    var optPrimary = nonPis.concat(disjointPis);
    return scoreSet(pis) > scoreSet(optPrimary) + 1e-6 ? pis : optPrimary;
  }

  function buildOverwatchChain11e(u, t, ctx) {
    var ws = overwatchWeapons11e(u, t, ctx);
    return ws.map(function (w, idx) {
      return {
        kind: 'shoot',
        uid: u.id,
        w: w,
        tid: t.id,
        by: u.p,
        ow: true,
        owSub: idx > 0,
        salvoIdx: idx,
        salvoTotal: ws.length
      };
    });
  }

  /* ---- Movement, Disembark, Tunnels, Spore Mines & Reserves ---- */

  function Mof(u, ctx) {
    var m = /M(\d+)/.exec((u && u.stats) || '');
    if (!m) return null;
    var C = normCtx(ctx), mv = getMoveMod(u, C);
    return Math.max(1, +m[1] + (mv.moveBonus || 0) - (mv.movePenalty || 0) - (brk(u) ? 2 : 0) - (isShaken(u, C) ? 2 : 0));
  }

  function maxMv(u, ctx) {
    if (!u || !u.mv) return 0;
    var C = normCtx(ctx), base = Mof(u, C);
    if (base == null) return 0;
    var mv = getMoveMod(u, C);
    var advAdd = u.mv.type === 'Advance' ? (u.mv.adv || 0) + (mv.advanceBonus || 0) : 0;
    return Math.max(0, base + advAdd - (u.mv.sky && !/Hover/i.test(u.kw || '') ? 2 : 0));
  }

  function eng(u, ctx) {
    var G = geo(), C = normCtx(ctx);
    return placedOf(u).some(function (m) {
      return C.all.some(function (o) { return o.p !== u.p && o.placed !== false && G.inER(m, o); });
    });
  }

  function engU(u, ctx) {
    var G = geo(), C = normCtx(ctx), uMs = placedOf(u);
    return C.units.filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && uMs.some(function (m) {
        return placedOf(t).some(function (o) { return G.inER(m, o); });
      });
    });
  }

  function hasM(x, ctx) { return WPof(x, ctx).some(function (w) { return w.t === 'm' && usable(w); }); }

  function enemySporeMineModels11e(u, C) {
    if (!u || /Aircraft/i.test(u.kw || '')) return [];
    return C.units.reduce(function (acc, t) {
      if (t && t.p !== u.p && t.status === 'placed' && /^(Spore Mines|Mucolid Spores)$/.test(t.name || '')) {
        placedOf(t).forEach(function (m) { acc.push(m); });
      }
      return acc;
    }, []);
  }

  function canUnitAdvance11e(u, ctx) {
    if (!u) return { ok: false, why: 'No unit selected.' };
    var G = geo(), C = normCtx(ctx), mines = enemySporeMineModels11e(u, C);
    if (mines.length && placedOf(u).some(function (m) { return mines.some(function (sm) { return G.ed(m, sm) <= 6 + 1e-9; }); })) {
      return { ok: false, why: 'Bio-minefield: cannot start an Advance move within 6" of enemy Spore Mines.' };
    }
    return { ok: true, why: '' };
  }

  function canUnitFallBack11e(u, ctx) {
    if (!u) return { ok: false, why: 'No unit selected.' };
    var C = normCtx(ctx), fh = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
    if (fh && typeof fh.cannotFallBack === 'function' && fh.cannotFallBack(u, buildCompatCtx(C, true))) {
      return { ok: false, why: 'Black Rage: Death Company cannot Fall Back unless within 6" of a Blood Angels Character (or 12" of a Chaplain).' };
    }
    return { ok: true, why: '' };
  }

  function forcesDesperateEscape11e(u, ctx) {
    if (!u) return false;
    var C = normCtx(ctx), oppH = getFactionHooks(C.arm[1 - u.p] && C.arm[1 - u.p].f);
    if (oppH && typeof oppH.forcesDesperateEscape === 'function' && oppH.forcesDesperateEscape(u, buildCompatCtx(C, true))) {
      return true;
    }
    return false;
  }

  function hasSuperHeavyWalker11e(u, ctx) {
    if (!u) return false;
    var D0 = data(), C = ctx ? normCtx(ctx) : null;
    if (D0.SUPER_HEAVY_WALKER_11E && D0.SUPER_HEAVY_WALKER_11E.has(u.name)) return true;
    if (/\bSuper-heavy Walker\b/i.test(u.kw || '')) return true;
    var side = C && C.arm && C.arm[u.p];
    return !!(side && (side.f === 'imperialknights' || side.f === 'chaosknights') && /\b(Walker|Titanic|Armiger|War Dog)\b/i.test(u.kw || ''));
  }

  function blockers(u, ctx) {
    var C = normCtx(ctx);
    if (!u) return [];
    if ((getMoveMod(u, C).moveThroughEnemies && C.phase === 'Movement') || /Fly/i.test(u.kw || '')) return [];
    var isSuperWalker = hasSuperHeavyWalker11e(u, C) && C.phase === 'Movement';
    var isNormOrAdvMV = /Vehicle|Monster/i.test(u.kw || '') && C.phase === 'Movement' &&
      (!u.mv || u.mv.type === 'Normal' || u.mv.type === 'Advance');
    return C.units.reduce(function (acc, t) {
      if (t.p === u.p || t.status !== 'placed' || /Aircraft/i.test(t.kw || '')) return acc;
      if (isSuperWalker && !/Titanic/i.test(t.kw || '')) return acc;
      if (isNormOrAdvMV && !/Vehicle|Monster/i.test(t.kw || '')) return acc;
      placedOf(t).forEach(function (m) { acc.push(m); });
      return acc;
    }, []);
  }

  function moveCheck(ids, dx, dy, uu, ctx) {
    var G = geo(), C = normCtx(ctx);
    var u = uu || C.units.find(function (x) { return (x.models || []).some(function (m) { return m.id === ids[0]; }); });
    if (!u || !u.mv) return 'Choose Normal Move or Advance for this unit first.';
    if (u.mv.locked) return 'This unit has already finished moving.';

    var mx = maxMv(u, C), sky = !!u.mv.sky, bl = (sky || u.mv.desperate) ? [] : blockers(u, C);
    var kwEff = sky ? (u.kw + ' Fly') : (u.kw || ''), B = C.board, T = C.terrain;
    var advMines = u.mv.type === 'Advance' ? enemySporeMineModels11e(u, C) : [];

    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], m = (u.models || []).find(function (q) { return q.id === id; });
      if (!m) continue;
      var s = (u.mv.start && u.mv.start[id]) || { x: m.x, y: m.y, a: m.a };
      var n = { x: m.x + dx, y: m.y + dy }, movedM = Object.assign({}, m, n);
      var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);

      if (!inBoardCheck(movedM, B, rad)) return m.n + ' would leave the board.';
      if (advMines.length) {
        var startM = Object.assign({}, m, { x: s.x, y: s.y });
        if (advMines.some(function (sm) { return G.ed(startM, sm) <= 6 + 1e-9 || G.ed(movedM, sm) <= 6 + 1e-9; })) {
          return 'Bio-minefield: ' + m.n + ' cannot start or end an Advance move within 6" of enemy Spore Mines.';
        }
      }

      var f = G.findPath(s, n, 1e9, m, bl, kwEff, B, T);
      if (!f) {
        if (G.hitW(n, n, G.isR(m) ? m : rad, T)) return m.n + ' cannot end inside a wall.';
        if (bl.some(function (o) { return G.blkSeg(s, n, m, o); })) {
          return m.n + ' cannot move through an enemy model' +
            (/Vehicle|Walker/.test(u.kw || '') ? ': Vehicles and Walkers may only pass over enemy Infantry.' : '.');
        }
        return m.n + ' cannot reach that spot: no route within its Movement.';
      }
      if (f.len > mx + 1e-9) {
        var mvMod = getMoveMod(u, C);
        return m.n + ' would be ' + f.len.toFixed(1) +
          (f.climbed ? ' (includes +' + f.pen + ' wall climb)' : f.pts.length > 1 ? ' (routed around a wall)' : '') +
          ' Units from its start; the limit is ' + mx + ' Units (' +
          (sky && !/Hover/i.test(u.kw || '') ? 'Taking to the Skies -2"; ' : '') +
          (u.mv.type === 'Advance'
            ? 'M ' + Mof(u, C) + ' + Advance roll ' + u.mv.adv + (mvMod.advanceBonus ? ' + ' + mvMod.advanceBonus : '')
            : 'M ' + Mof(u, C)) + ').';
      }
      if (C.all.some(function (o) { return o.placed !== false && ids.indexOf(o.id) < 0 && G.ovl(o, movedM); })) return m.n + ' would overlap another model.';
      if (C.all.some(function (o) { return o.p !== u.p && o.placed !== false && G.inER(o, movedM); })) {
        if (u.mv.type === 'Fall Back') return m.n + ' must end outside 2" Engagement Range of every enemy to Fall Back.';
        if (u.mv.type === 'Normal' || u.mv.type === 'Advance') return m.n + ' cannot end a Normal or Advance move within 2" Engagement Range of an enemy model.';
      }
    }
    return '';
  }

  function rotSweep(u, m, a0, nd, ctx) {
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var n = Math.max(1, Math.ceil(Math.abs(nd) / 5));
    var ownIds = new Set((u.models || []).map(function (z) { return z.id; }));
    for (var i = 1; i <= n; i++) {
      var ang = a0 + Math.sign(nd) * Math.min(Math.abs(nd), i * 5);
      var Q = Object.assign({}, m, { a: ((ang % 360) + 360) % 360 });
      var at = ' at ' + Math.round(Q.a) + '\u00b0 while rotating.';
      if (!inBoardCheck(Q, B)) return m.n + ' would leave the board' + at;
      if (G.hitW(Q, Q, Q, T)) return m.n + ' would clip a wall' + at;
      if (C.all.some(function (o) { return o.placed !== false && !ownIds.has(o.id) && G.ovl(o, Q); })) return m.n + ' would hit another model' + at;
    }
    return '';
  }

  function checkUnitPose11e(u, modelsOverride, ctx) {
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var ms = modelsOverride || (u && u.models) || [];
    if (!u || !ms.length) return { ok: true, badIds: [], msg: '' };
    var ownIds = new Set(ms.map(function (z) { return z.id; }));
    var others = C.all.filter(function (o) { return o.placed !== false && !ownIds.has(o.id); });
    var badSet = new Set();
    var reasons = [];
    var mv = u.mv || null;
    var mx = mv ? maxMv(u, C) : 0;
    var sky = !!(mv && mv.sky);
    var bl = mv ? ((sky || mv.desperate) ? [] : blockers(u, C)) : [];
    var kwEff = sky ? ((u.kw || '') + ' Fly') : (u.kw || '');

    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (!m || m.placed === false) continue;
      var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);
      var shapeArg = G.isR && G.isR(m) ? m : rad;
      if (!inBoardCheck(m, B, rad)) {
        badSet.add(m.id);
        reasons.push(m.n + ' overhangs the board edge');
        continue;
      }
      if (G.hitW && G.hitW(m, m, shapeArg, T)) {
        badSet.add(m.id);
        reasons.push(m.n + ' overlaps a wall');
        continue;
      }
      if (others.some(function (o) { return G.ovl && G.ovl(o, m); })) {
        badSet.add(m.id);
        reasons.push(m.n + ' overlaps another model');
        continue;
      }
      for (var j = i + 1; j < ms.length; j++) {
        if (ms[j] && ms[j].placed !== false && G.ovl && G.ovl(m, ms[j])) {
          badSet.add(m.id);
          badSet.add(ms[j].id);
          reasons.push(m.n + ' overlaps a unit mate');
        }
      }
      if (mv && others.some(function (o) { return o.p !== u.p && G.inER && G.inER(o, m); })) {
        badSet.add(m.id);
        reasons.push(m.n + ' is within 2" Engagement Range of an enemy');
        continue;
      }
      if (mv && mv.start && mv.start[m.id] && G.findPath) {
        var s0 = mv.start[m.id];
        if (Math.hypot(m.x - s0.x, m.y - s0.y) > 1e-6) {
          var f0 = G.findPath(s0, { x: m.x, y: m.y }, 1e9, m, bl, kwEff, B, T);
          if (!f0 || f0.len > mx + 1e-9) {
            badSet.add(m.id);
            reasons.push(m.n + (f0 ? (' moved ' + f0.len.toFixed(1) + '" (limit ' + mx + '")') : ' has no legal path'));
          }
        }
      }
    }
    return {
      ok: badSet.size === 0,
      badIds: Array.from(badSet),
      msg: reasons.slice(0, 2).join('; ')
    };
  }

  function wePileLimit(u, ctx) {
    if (!u || u.p == null) return 3;
    var C = normCtx(ctx), side = C.arm[u.p];
    var lim = (side && side.f === 'tyranids' && Array.isArray(side.dets) &&
      side.dets.indexOf('Unending Swarm') >= 0 && /Endless Multitudes/i.test(u.kw || '') &&
      C.phase === 'Fight' && u.pi) ? 5 : 3;
    if (side && side.f === 'worldeaters' && side.weRound === C.bt.round &&
        side.weBlessings && side.weBlessings.rage_fuelled_invigoration) {
      lim = Math.max(lim, 6);
    }
    var pHooks = side ? getFactionHooks(side.f) : null;
    if (pHooks && typeof pHooks.onPileLimit === 'function') {
      lim = Math.max(lim, pHooks.onPileLimit(u, buildCompatCtx(C, true)) || 3);
    }
    return lim;
  }

  function pileErr(u, m, s, n, oth, ctx) {
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var foundO = s.tid ? C.all.find(function (z) { return z.id === s.tid; }) : null;
    var o = foundO || { x: s.tx != null ? s.tx : s.x, y: s.ty != null ? s.ty : s.y, n: s.tn || 'target', r: 1e-6 };
    var d = G.dist(n, s), rad = G.rOf ? G.rOf(m) : (m.r || 0.7);
    var maxStep = wePileLimit(u, C);

    if (d > 1e-9 && C.all.some(function (z) {
      return z.placed !== false && z.p !== u.p && G.ed(Object.assign({}, m, { x: s.x, y: s.y }), z) <= 1e-6;
    })) return m.n + ' is in base-to-base contact with an enemy model and cannot move (12.03).';
    if (d > maxStep + 1e-9) return m.n + ' would move ' + d.toFixed(1) + ' Units; limit is ' + maxStep + '.';

    var movedM = Object.assign({}, m, n), shapeArg = G.isR(m) ? m : rad;
    if (!inBoardCheck(movedM, B, rad)) return m.n + ' would leave the board.';
    if (G.hitW(s, n, shapeArg, T) && !/Infantry|Beast|Swarm|Mobile|Fly/i.test(u.kw || '')) return m.n + ' cannot move through or end inside a wall.';
    if (G.hitW(n, n, shapeArg, T)) return m.n + ' cannot end inside a wall.';

    var en = s.tid && foundO ? G.ed(movedM, foundO) : G.dist(n, o);
    if (d > 1e-9 && en > s.d0 - 1e-9) {
      var sl = s.tid && s.d0 <= G.ENGAGEMENT_RANGE + 1e-9 && d <= 1 + 1e-9 && en <= G.ENGAGEMENT_RANGE + 1e-9;
      if (!sl) return m.n + ' must end closer to its closest enemy model (' + ((o && o.n) || 'target') + '), or slide up to 1 Unit staying within 2" Engagement Range.';
    }
    if ((oth || []).some(function (z) { return z.placed !== false && G.ovl(z, movedM); })) return m.n + ' would overlap another model.';
    if (blockers(u, C).some(function (z) { return G.blkSeg(s, n, m, z); })) return m.n + ' cannot move through an enemy model.';
    return '';
  }

  function disMode11e(tr, combat, ctx, cargoUnit) {
    if (combat) return 'Combat Disembark';
    var mvd = !!(tr && tr.mv && (tr.mv.moved || tr.mv.type === 'Deep Strike' || tr.mv.type === 'Ingress'));
    var mvMod = getMoveMod(tr, ctx), cargoMod = cargoUnit ? getMoveMod(cargoUnit, ctx) : null;
    if (mvd && tr.mv && tr.mv.type === 'Advance' && (mvMod.shockDisembark || (cargoMod && cargoMod.shockDisembark))) return 'Shock Disembark';
    if (mvd && tr.mv && tr.mv.type === 'Normal' && (mvMod.assaultDisembark || (cargoMod && cargoMod.assaultDisembark))) return 'Assault Disembark';
    return mvd ? 'Rapid Disembark' : 'Tactical Disembark';
  }

  function disembarkWhy(x, y, c, tr, ctx, mode) {
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var r = G.rOf ? G.rOf(c.models[0]) : (c.models[0].r || 0.7), tm = tr.models[0];
    var md = mode || disMode11e(tr, false, C, c), isCombat = md === 'Combat Disembark', lim = isCombat ? 6 : 3;
    var spot = { x: x, y: y, r: r };

    if (!inBoardCheck(spot, B, r)) return 'Off the board';
    if (G.hitW(spot, spot, r, T)) return 'Models cannot end inside a wall';
    if (G.hitW(G.hullPt(tm, x, y), spot, 0, T)) return 'A solid wall is between the Transport hull and this spot';
    if (G.ed(tm, spot) > lim + 1e-9) return 'Models must be wholly within ' + lim + ' Units of the Transport hull (' + md + ')';
    if (!isCombat) {
      if (C.all.some(function (o) { return o.placed !== false && o.p !== c.p && G.inER(o, spot); })) {
        return 'Within Engagement Range of an enemy model (use Combat Disembark if boxed in)';
      }
    } else {
      var allowed = new Set(engU(tr, C).reduce(function (acc, eu) {
        (eu.models || []).forEach(function (em) { acc.push(em.id); });
        return acc;
      }, []));
      if (C.all.some(function (o) { return o.placed !== false && o.p !== c.p && !allowed.has(o.id) && G.inER(o, spot); })) {
        return 'Combat Disembark may only engage enemy units the Transport is engaged with';
      }
    }
    return C.all.some(function (o) { return o.placed !== false && G.ovl(o, spot); }) ? 'Overlaps another model' : '';
  }

  /* ---- Subterranean Assault Tunnels & Spore Mines ---- */

  function modelWhollyWithinTunnel9(mx, my, mShape, mRad, tm, G) {
    var lim = 9 + (tm.r != null ? tm.r : TUNNEL_MARKER_RADIUS) + 1e-9;
    return mShape && G.isR(mShape)
      ? G.corners(mShape).every(function (c) { return Math.hypot(c.x - tm.x, c.y - tm.y) <= lim; })
      : Math.hypot(mx - tm.x, my - tm.y) + mRad <= lim;
  }

  function hasFriendlyTunnelAt11e(x, y, u, ctx) {
    var G = geo(), C = normCtx(ctx), m0 = u && u.models && u.models[0];
    if (!m0 || u.js) return false;
    var r = G.rOf ? G.rOf(m0) : (m0.r || 0.7), Q = G.isR(m0) ? Object.assign({}, m0, { x: x, y: y }) : null;
    return ((C.terrain && C.terrain.tunnel) || []).some(function (tm) {
      return tm && tm.p === u.p && modelWhollyWithinTunnel9(x, y, Q, r, tm, G);
    });
  }

  function formationResOk11e(pts, u, ctx) {
    if (!Array.isArray(pts) || !pts.length || !u) return false;
    var G = geo(), M = maps(), C = normCtx(ctx), B = C.board;
    var m0 = u.models[0], r = G.rOf ? G.rOf(m0) : (m0.r || 0.7), rectS = G.isR(m0);
    var isDS = hasDeepStrike11e(u, C);
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });

    var uHooksForm = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
    var standardOk = pts.every(function (pt) {
      var Q = rectS ? Object.assign({}, m0, { x: pt.x, y: pt.y }) : null;
      var minDs = (isDS && !u.js && uHooksForm && typeof uHooksForm.deepStrikeMinDist === 'function')
        ? uHooksForm.deepStrikeMinDist(pt.x, pt.y, Q, r, u, C)
        : 8;
      var oppHooksForm = getFactionHooks(C.arm[1 - u.p] && C.arm[1 - u.p].f);
      if (!u.js && oppHooksForm && typeof oppHooksForm.onEnemyDeepStrikeDeny === 'function') {
        var denyForm = oppHooksForm.onEnemyDeepStrikeDeny(u, pt, buildCompatCtx(C, true)) || 0;
        if (denyForm > 0) minDs = Math.max(minDs, denyForm);
      }
      if (minDistToModels(Q || { x: pt.x, y: pt.y, r: r }, ens, G) <= minDs + 1e-9) return false;
      if (!isDS && !u.js) {
        if (!withinBoardEdge6(pt.x, pt.y, Q, r, B, G)) return false;
        if (C.bt.round < 3 && M.inZone) {
          var inOpp = Q
            ? G.corners(Q).some(function (c) { return M.inZone(C.cfg.map, 1 - u.p, c.x, c.y, B); })
            : M.inZone(C.cfg.map, 1 - u.p, pt.x, pt.y, B);
          if (inOpp) return false;
        }
      }
      return true;
    });
    if (standardOk) return true;
    if (u.js) return false;

    return ((C.terrain && C.terrain.tunnel) || []).filter(function (tm) { return tm && tm.p === u.p; }).some(function (tm) {
      return pts.every(function (pt) {
        var Q = rectS ? Object.assign({}, m0, { x: pt.x, y: pt.y }) : null;
        return modelWhollyWithinTunnel9(pt.x, pt.y, Q, r, tm, G) && minDistToModels(Q || { x: pt.x, y: pt.y, r: r }, ens, G) > 6 + 1e-9;
      });
    });
  }

  function placeTunnelMarker11e(u, placedModels, ctx) {
    if (!u || !Array.isArray(placedModels) || !placedModels.length) return null;
    var G = geo(), C = normCtx(ctx), side = C.arm[u.p];
    if (!side || side.f !== 'tyranids' || !Array.isArray(side.dets) || side.dets.indexOf('Subterranean Assault') < 0) return null;
    var hooks = getFactionHooks('tyranids');
    var burrower = hooks && typeof hooks.isBurrower === 'function'
      ? hooks.isBurrower(u, buildCompatCtx(C, true))
      : /\bBurrower\b/i.test(u.kw || '');
    if (!burrower) return null;

    var B = C.board, T = C.terrain, rad = TUNNEL_MARKER_RADIUS;
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });
    var existing = T.tunnel || [], refPt = ens[0] || (T.obj && T.obj[0]) || { x: B.W / 2, y: B.H / 2 }, best = null;

    placedModels.forEach(function (m) {
      var mR = G.rOf ? G.rOf(m) : (m.r || 0.7);
      [Math.max(0.2, mR + 1.0 - rad), mR + 0.15, 0].forEach(function (dd) {
        for (var ang = 0; ang < 360; ang += 30) {
          var radA = ang * Math.PI / 180, cx = m.x + Math.cos(radA) * dd, cy = m.y + Math.sin(radA) * dd;
          var tmShape = { x: cx, y: cy, r: rad };
          if (!inBoardCheck(tmShape, B, rad) || G.hitW(tmShape, tmShape, rad, T)) { if (dd === 0) break; continue; }
          if (existing.some(function (et) { return Math.hypot(et.x - cx, et.y - cy) < rad * 2 + 0.1; }) ||
              ens.some(function (e) { return G.ed(e, tmShape) <= 3 + 1e-9; })) { if (dd === 0) break; continue; }
          var score = ens.length ? Math.min.apply(null, ens.map(function (e) { return G.dist(tmShape, e); })) : G.dist(tmShape, refPt);
          if (!best || score < best.score) best = { x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10, score: score };
          if (dd === 0) break;
        }
      });
    });

    return best ? { id: 'tun_' + C.tNo + '_' + u.id, p: u.p, x: best.x, y: best.y, r: rad, by: u.label } : null;
  }

  function collapseTunnels11e(movingUnit, modelsAfter, terrain) {
    var list = normTerrain(terrain).tunnel || [];
    if (!movingUnit || !list.length || /Aircraft/i.test(movingUnit.kw || '')) return { tunnel: list, collapsed: [] };
    var G = geo(), ms = (modelsAfter || movingUnit.models || []).filter(function (m) { return m.placed !== false; });
    var kept = [], collapsed = [];
    list.forEach(function (tm) {
      if (tm.p !== movingUnit.p && ms.some(function (m) { return G.ed(m, { x: tm.x, y: tm.y, r: tm.r || TUNNEL_MARKER_RADIUS }) <= 3 + 1e-9; })) {
        collapsed.push(tm);
      } else kept.push(tm);
    });
    return { tunnel: kept, collapsed: collapsed };
  }

  function eligibleSporeSeeders11e(p, ctx) {
    var C = normCtx(ctx);
    if (C.phase !== 'Shooting' || C.units.some(function (z) { return z.p === p && z.seededSpores; })) return [];
    return C.units.filter(function (u) {
      return u.p === p && u.status === 'placed' && (u.models || []).length &&
        /^(Biovores|Sporocyst)$/.test(u.name || '') &&
        !u.bs && !u.selectedToShoot && !(u.shot && u.shot.length) && !u.cl && !u.plundered &&
        !(u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back')) &&
        (!eng(u, C) || /Monster|Vehicle/i.test(u.kw || ''));
    });
  }

  function sporeSeedCount11e(spawner) {
    if (!spawner) return 1;
    return spawner.name === 'Sporocyst' ? 3 : Math.max(1, placedOf(spawner).length);
  }

  function sporeSeedWhy11e(x, y, spawner, ctx, ignoreId) {
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain, r = 0.55;
    if (!spawner || !(spawner.models && spawner.models.length)) return 'No Spore Mine spawner';
    var cand = { x: x, y: y, r: r };
    if (!inBoardCheck(cand, B, r)) return 'Off the board';
    if (G.hitW(cand, cand, r, T)) return 'Cannot place Spore Mines inside a wall';
    if (C.all.some(function (o) { return o.placed !== false && o.id !== ignoreId && G.ovl(o, cand); })) return 'Overlaps another model';
    if (!placedOf(spawner).some(function (sm) { return Math.hypot(x - sm.x, y - sm.y) + r <= 48 + (G.rOf ? G.rOf(sm) : (sm.r || 1.5)) + 1e-9; })) {
      return 'Seed Spore Mines: must be wholly within 48" of ' + spawner.label;
    }
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== spawner.p; });
    var dE = minDistToModels(cand, ens, G);
    return dE <= 8 + 1e-9 ? 'Seed Spore Mines: must be more than 8" horizontally from all enemies (this spot is ' + dE.toFixed(1) + '")' : '';
  }

  function resolveSporeDetonations11e(ctx, rng) {
    var C = normCtx(ctx), fn = typeof rng === 'function' ? rng : null, events = [];
    C.units.forEach(function (mineU) {
      var isSpore = mineU.name === 'Spore Mines', isMuc = mineU.name === 'Mucolid Spores';
      if (mineU.status !== 'placed' || !(mineU.models && mineU.models.length) || (!isSpore && !isMuc)) return;
      var best = null;
      C.units.forEach(function (eu) {
        if (eu.p === mineU.p || eu.status !== 'placed' || !(eu.models && eu.models.length) || /Aircraft/i.test(eu.kw || '')) return;
        var d = edU(mineU, eu, C);
        if (d <= 3 + 1e-9 && (!best || d < best.d)) best = { unit: eu, d: d };
      });
      if (!best) return;
      var rolls = [], totalMW = 0;
      for (var i = 0; i < placedOf(mineU).length; i++) {
        var v = r6(fn); rolls.push(v);
        if (isMuc) totalMW += v === 6 ? rx('D6', fn).t : (v >= 2 ? rx('D3', fn).t : 0);
        else totalMW += v === 6 ? rx('D3', fn).t : (v >= 2 ? 1 : 0);
      }
      events.push({ mineUnit: mineU, targetUnit: best.unit, rolls: rolls, totalMW: totalMW });
    });
    return events;
  }

  /* 11e Reserves & Deep Strike Ingress */
  function resOk(x, y, u, ctx) {
    var G = geo(), M = maps(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var m0 = u.models[0], r = G.rOf ? G.rOf(m0) : (m0.r || 0.7);
    var Q = G.isR(m0) ? Object.assign({}, m0, { x: x, y: y }) : null;
    var P = Q || { x: x, y: y, r: r };

    if (!inBoardCheck(P, B, r)) return 'Off the board';
    if (G.hitW(P, P, Q || r, T)) return 'Cannot arrive inside a wall (Ruins)';
    if (C.all.some(function (o) { return o.placed !== false && G.ovl(o, P); })) return 'Overlaps another model';

    var isDS = hasDeepStrike11e(u, C);
    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });
    var d = minDistToModels(P, ens, G);
    var placedSoFar = (u.models || []).filter(function (m) { return m.placed; });
    var myTunnels = (!u.js && Array.isArray(T.tunnel)) ? T.tunnel.filter(function (tm) { return tm && tm.p === u.p; }) : [];
    var sharedTunnels = myTunnels.filter(function (tm) {
      return placedSoFar.every(function (pm) {
        return modelWhollyWithinTunnel9(pm.x, pm.y, G.isR(pm) ? pm : null, G.rOf ? G.rOf(pm) : (pm.r || 0.7), tm, G);
      });
    });
    var hereInTunnel = sharedTunnels.some(function (tm) { return modelWhollyWithinTunnel9(x, y, Q, r, tm, G); });
    var committedToTunnel = !u.js && placedSoFar.some(function (pm) {
      var pmR = G.rOf ? G.rOf(pm) : (pm.r || 0.7), pmQ = G.isR(pm) ? pm : null;
      return minDistToModels(pmQ || { x: pm.x, y: pm.y, r: pmR }, ens, G) <= 8 + 1e-9 ||
        (!isDS && !withinBoardEdge6(pm.x, pm.y, pmQ, pmR, B, G));
    });

    if (committedToTunnel && !hereInTunnel) {
      return 'Subterranean Tunnel: every model in a tunnel-emerging unit must be set up wholly within 9" of the same Tunnel Marker';
    }
    if (hereInTunnel) {
      return d > 6 + 1e-9 ? '' : 'Subterranean Tunnel (9"): must be more than 6" horizontally from all enemies (this spot is ' + d.toFixed(1) + '")';
    }
    if (!isDS && !u.js) {
      if (!withinBoardEdge6(x, y, Q, r, B, G)) {
        return 'Strategic Reserves Ingress (20.04): must be wholly within 6" of a battlefield edge' +
          (myTunnels.length ? ' (or wholly within 9" of a friendly Tunnel Marker)' : '');
      }
      if (C.bt.round < 3 && M.inZone) {
        var inOpp = Q
          ? G.corners(Q).some(function (c) { return M.inZone(C.cfg.map, 1 - u.p, c.x, c.y, B); })
          : M.inZone(C.cfg.map, 1 - u.p, x, y, B);
        if (inOpp) return 'Strategic Reserves (20.04): cannot arrive in opponent\u2019s deployment zone before Battle Round 3';
      }
    }
    var uHooksRes = getFactionHooks(C.arm[u.p] && C.arm[u.p].f);
    var minDsRes = (isDS && !u.js && uHooksRes && typeof uHooksRes.deepStrikeMinDist === 'function')
      ? uHooksRes.deepStrikeMinDist(x, y, Q, r, u, C)
      : 8;
    var oppHooksRes = getFactionHooks(C.arm[1 - u.p] && C.arm[1 - u.p].f);
    if (!u.js && oppHooksRes && typeof oppHooksRes.onEnemyDeepStrikeDeny === 'function') {
      var denyRes = oppHooksRes.onEnemyDeepStrikeDeny(u, { x: x, y: y }, buildCompatCtx(C, true)) || 0;
      if (denyRes > 0) minDsRes = Math.max(minDsRes, denyRes);
    }
    return d > minDsRes + 1e-9 ? '' : (u.js ? 'Da Jump' : isDS ? 'Deep Strike (24.09)' : 'Ingress Move (20.04)') +
      ': must be more than ' + minDsRes + '" horizontally from all enemies (this spot is ' + d.toFixed(1) + '")';
  }

  function okPos11e(map, p, x, y, ctx, ignore, r, kw, S, u) {
    var G = geo(), M = maps(), C = normCtx(ctx), B = C.board, T = C.terrain;
    var rad = r != null ? r : G.baseR('');
    if (!hasInfiltrators11e(u)) return G.okPos(map, p, x, y, C.all, ignore, rad, kw, S, B, T);
    var Q = G.isR(S) ? Object.assign({}, S, { x: x, y: y }) : null, P = Q || { x: x, y: y, r: rad };
    if (!inBoardCheck(P, B, rad)) return 'Off the board';
    if (G.hitW(P, P, Q || rad, T)) return 'Cannot deploy inside a wall (Ruins)';
    if (M.inZone && M.inZone(map, 1 - p, x, y, B)) return 'Infiltrators cannot deploy inside opponent\u2019s deployment zone';
    var dZone;
    if (M.distToZone) {
      if (Q) {
        dZone = Math.min.apply(null, G.corners(Q).map(function (c) { return M.distToZone(map, 1 - p, c.x, c.y, B); }));
      } else {
        dZone = Math.max(0, M.distToZone(map, 1 - p, x, y, B) - rad);
      }
    } else {
      var zr = M.zoneRect ? M.zoneRect(map, 1 - p, B) : [0, 0, 0, 0];
      var oppBox = { x0: zr[0], y0: zr[1], x1: zr[2], y1: zr[3] };
      dZone = Q ? G.polyD(G.corners(Q), G.box(oppBox)) : Math.max(0, G.rD(oppBox, { x: x, y: y }) - rad);
    }
    if (dZone <= 8 + 1e-9) return 'Infiltrators must deploy more than 8" from opponent\u2019s deployment zone (24.20)';
    if (C.all.some(function (m) { return m.placed !== false && m.p !== p && G.ed(m, P) <= 8 + 1e-9; })) {
      return 'Infiltrators must deploy more than 8" from all enemy models (24.20)';
    }
    return C.all.some(function (m) { return m.placed !== false && m.id !== ignore && G.ovl(m, P); }) ? 'Overlaps another model' : '';
  }

  /* ---- 11th Edition Streamlined Charge Engine (11.02, 11.04, 15.11, 21.03) ---- */

  function engNonAircraft(u, C) {
    var G = geo(), uMs = placedOf(u);
    return C.units.some(function (t) {
      return t.p !== u.p && t.status === 'placed' && !/Aircraft/i.test(t.kw || '') &&
        uMs.some(function (m) { return placedOf(t).some(function (o) { return G.inER(m, o); }); });
    });
  }

  function isImmobileUnit11e(u) {
    if (!u) return true;
    if (/Fortification/i.test(u.kw || '') || /^(Spore Mines|Mucolid Spores)$/.test(u.name || '')) return true;
    var m = /M(\d+|-)/.exec(u.stats || '');
    return !!(m && (m[1] === '-' || +m[1] <= 0));
  }

  function cantCh(u, ctx) {
    if (!u) return 'No unit';
    var C = normCtx(ctx);
    if (/Aircraft/i.test(u.kw || '')) return 'Aircraft cannot declare charges (23.04)';
    if (isImmobileUnit11e(u)) return 'Immobile / Fortification units cannot declare charges';
    if (u.wingedSwarmMoved) return 'used Winged Swarm move this turn';
    if (u.seededSpores) return 'seeded Spore Mines this turn';
    if (u.cd) return 'already declared a charge';
    if (u.arrivedThisTurn && u.name === 'Inceptor Squad' && C.units.some(function (e) {
      return e.p !== u.p && e.status === 'placed' && (e.models || []).length && edU(u, e, C) <= 8 + 1e-6;
    })) return 'Meteoric Descent (6" Deep Strike): cannot declare a Charge this turn';
    if ((u.cl || u.plundered) && !canShootWhileDoingAction11e(u, C)) return 'performed an action this turn (16.01)';
    if (engNonAircraft(u, C)) return 'already In Combat';
    var mv = getMoveMod(u, C);
    if (u.mv) {
      if ((u.mv.type === 'Fall Back' && !mv.canChargeAfterFallBack) || (u.mv.type === 'Advance' && !mv.canChargeAfterAdvance)) return 'advanced or fell back';
      if (u.mv.type === 'Shock Disembark' && !mv.canChargeAfterAdvance) return 'cannot charge after Shock Disembark (18.07)';
      if (['Disembarked', 'Rapid Disembark', 'Combat Disembark', 'Emergency Disembark'].indexOf(u.mv.type) >= 0) return 'cannot charge after ' + u.mv.type;
    }
    return '';
  }

  function canDeclareCharge11e(u, ctx, opts) {
    var C = normCtx(ctx), o = opts || {}, heroicMode = o.heroicMode || null;
    if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return { ok: false, why: 'Unit not on battlefield', minDist: 999, enemyIds: [] };
    if (heroicMode && /Vehicle/i.test(u.kw || '') && !/Character|Walker/i.test(u.kw || '')) {
      return { ok: false, why: 'Heroic Intervention (15.11): Vehicles must be Character or Walker', minDist: 999, enemyIds: [] };
    }
    if (!o.ignoreDeclared && !heroicMode) {
      var blk = cantCh(u, C);
      if (blk) return { ok: false, why: blk, minDist: 999, enemyIds: [] };
    } else if (heroicMode) {
      if (/Aircraft/i.test(u.kw || '')) return { ok: false, why: 'Aircraft cannot charge (23.04)', minDist: 999, enemyIds: [] };
      if (isImmobileUnit11e(u)) return { ok: false, why: 'Immobile / Fortification units cannot declare charges', minDist: 999, enemyIds: [] };
      if (u.bs) return { ok: false, why: 'Battle-shocked units cannot use Heroic Intervention (15.01)', minDist: 999, enemyIds: [] };
      if (!o.ignoreDeclared && u.cd) return { ok: false, why: 'already declared a charge this phase', minDist: 999, enemyIds: [] };
      if (u.mv && ['Disembarked', 'Rapid Disembark', 'Combat Disembark', 'Emergency Disembark', 'Shock Disembark'].indexOf(u.mv.type) >= 0) {
        return { ok: false, why: 'cannot charge after ' + u.mv.type, minDist: 999, enemyIds: [] };
      }
      if (engNonAircraft(u, C)) return { ok: false, why: 'already In Combat', minDist: 999, enemyIds: [] };
    }

    var canFly = /Fly/i.test(u.kw || ''), rangeCap = heroicMode === 'fray' ? 6 : 12, bestD = 999, enemyIds = [];
    C.units.forEach(function (t) {
      if (!t || t.p === u.p || t.status !== 'placed' || !(t.models && t.models.length)) return;
      if ((/Aircraft/i.test(t.kw || '') && !canFly) || (heroicMode === 'leap' && !(t.chg && !t.heroicChg))) return;
      var d = edU(u, t, C);
      if (d < bestD) bestD = d;
      if (d <= 12 + 1e-6 && (!heroicMode || d <= rangeCap + 1e-6)) enemyIds.push(t.id);
    });
    return enemyIds.length
      ? { ok: true, why: '', minDist: bestD, enemyIds: enemyIds }
      : { ok: false, why: heroicMode === 'leap' ? 'no enemy unit that charged this phase within 12"' : ('no enemy unit within ' + rangeCap + '"'), minDist: bestD, enemyIds: [] };
  }

  function computeChargeMaxDist11e(u, dieA, dieB, opts, ctx) {
    var C = normCtx(ctx), o = opts || {}, a = +dieA || 0, b = +dieB || 0, raw = a + b;
    var shakenPen = isShaken(u, C) ? 2 : 0;
    var bonus = (getMoveMod(u, C).chargeBonus || 0) + (+o.extraBonus || 0);
    var sky = !!(o.sky && u && /Fly/i.test(u.kw || ''));
    var skyPen = (sky && !/Hover/i.test(u.kw || '')) ? 2 : 0;
    var maxDist = Math.max(0, raw + bonus - shakenPen - skyPen);
    if (o.heroicMode === 'fray' && maxDist > 6) maxDist = 6;
    return { a: a, b: b, raw: raw, bonus: bonus, shakenPen: shakenPen, sky: sky, skyPen: skyPen, maxDist: maxDist };
  }

  function eligibleChargeTargets11e(u, maxDist, ctx, opts) {
    if (!u || !(maxDist > 0)) return [];
    var C = normCtx(ctx), heroicMode = (opts && opts.heroicMode) || null;
    var canFly = /Fly/i.test(u.kw || ''), cap = Math.min(heroicMode === 'fray' ? 6 : 12, maxDist), out = [];
    C.units.forEach(function (t) {
      if (!t || t.p === u.p || t.status !== 'placed' || !(t.models && t.models.length)) return;
      if ((/Aircraft/i.test(t.kw || '') && !canFly) || (heroicMode === 'leap' && !(t.chg && !t.heroicChg))) return;
      var d = edU(u, t, C);
      if (d <= cap + 1e-6) out.push({ t: t, d: d });
    });
    return out.sort(function (x, y) { return x.d - y.d; });
  }

  function chargeBlockers11e(u, sky, ctx) {
    if (sky) return [];
    var C = normCtx(ctx), out = [];
    C.units.forEach(function (t) {
      if (t && t.p !== u.p && t.status === 'placed' && !/Aircraft/i.test(t.kw || '')) placedOf(t).forEach(function (m) { out.push(m); });
    });
    return out;
  }

  function chargeKwEff11e(u, sky) {
    var kw = (u && u.kw) || '';
    return sky ? (kw + ' Fly') : kw.replace(/\bFly\b/gi, '');
  }

  function minDistToUnitModels11e(mShape, targetUnit, G) {
    return minDistToModels(mShape, placedOf(targetUnit), G);
  }

  function buildChargeContextData11e(u, cgState, C) {
    var tids = (cgState && (cgState.tids || (cgState.tid ? [cgState.tid] : []))) || [], tidSet = new Set(tids);
    var targetUnits = [], nonTargetEnemyModels = [], sky = !!(cgState && cgState.sky);
    var maxDist = cgState && cgState.maxDist != null ? cgState.maxDist : ((cgState && cgState.roll) || 0);
    C.units.forEach(function (t) {
      if (!t || t.p === u.p || t.status !== 'placed') return;
      if (tidSet.has(t.id)) targetUnits.push(t);
      else if (!/Aircraft/i.test(t.kw || '') || /Fly/i.test(u.kw || '')) placedOf(t).forEach(function (m) { nonTargetEnemyModels.push(m); });
    });
    var ownIds = new Set((u.models || []).map(function (m) { return m.id; }));
    return {
      tidSet: tidSet, targetUnits: targetUnits, nonTargetEnemyModels: nonTargetEnemyModels,
      staticOtherModels: C.all.filter(function (z) { return z.placed !== false && !ownIds.has(z.id); }),
      sky: sky, maxDist: maxDist, bl: chargeBlockers11e(u, sky, C), kwEff: chargeKwEff11e(u, sky)
    };
  }

  function canModelReachBand11e(u, m, startPt, bandDist, otherModels, coherencyMates, unmovedMates, startMap, cd, C) {
    var G = geo(), B = C.board, T = C.terrain, maxDist = cd.maxDist;
    if (!(maxDist > 0) || !cd.targetUnits.length) return false;
    var startM = Object.assign({}, m, { x: startPt.x, y: startPt.y }), sMap = startMap || {};

    for (var ti = 0; ti < cd.targetUnits.length; ti++) {
      var tms = placedOf(cd.targetUnits[ti]);
      for (var oi = 0; oi < tms.length; oi++) {
        var o = tms[oi];
        if (G.ed(startM, o) - bandDist > maxDist + 0.1) continue;
        var cands = G.hullPts(startM, o, u, otherModels, B, T, bandDist, cd.sky);
        for (var ci = 0; ci < cands.length; ci++) {
          var q = cands[ci];
          if (Math.hypot(q.x - startPt.x, q.y - startPt.y) > maxDist + 1e-5) break;
          var candM = Object.assign({}, m, q);
          if (coherencyMates && coherencyMates.length) {
            var hasLink = false, within9 = true;
            for (var mi = 0; mi < coherencyMates.length; mi++) {
              var edM = G.ed(candM, coherencyMates[mi]);
              if (edM <= 2.0 - 1e-4) hasLink = true;
              if (edM > 9.0 - 1e-4) { within9 = false; break; }
            }
            if (!hasLink || !within9) continue;
          }
          if (unmovedMates && unmovedMates.some(function (um) {
            var us = sMap[um.id] || um;
            return Math.max(0, G.ed(candM, Object.assign({}, um, { x: us.x, y: us.y })) - maxDist) > 9.0 - 1e-4;
          })) continue;
          if (cd.nonTargetEnemyModels.some(function (ne) { return G.inER(candM, ne); })) continue;
          if (G.findPath(startPt, q, maxDist + 1e-5, m, cd.bl, cd.kwEff, B, T)) return true;
        }
      }
    }
    return false;
  }

  function chargeModelErr11e(u, m, startPt, destPt, cgState, ctx, opts) {
    if (!u || !m || !cgState) return 'No active charge move.';
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain, cd = buildChargeContextData11e(u, cgState, C);
    if (!cd.targetUnits.length) return 'Select at least one Charge Target first.';

    var s = startPt || (cgState.start && cgState.start[m.id]) || { x: m.x, y: m.y };
    var n = destPt || { x: m.x, y: m.y }, movedM = Object.assign({}, m, { x: n.x, y: n.y }), startM = Object.assign({}, m, { x: s.x, y: s.y });
    var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);

    if (!inBoardCheck(movedM, B, rad)) return m.n + ' would leave the board.';
    if (G.hitW(movedM, movedM, G.isR(m) ? movedM : rad, T)) return m.n + ' cannot end inside a wall.';

    var otherUnitModels = (u.models || []).filter(function (q) { return q.id !== m.id && q.placed !== false; });
    var otherModels = cd.staticOtherModels.concat(otherUnitModels);
    if (otherModels.some(function (o) { return G.ovl(o, movedM); })) return m.n + ' would overlap another model.';
    if (cd.nonTargetEnemyModels.some(function (ne) { return G.inER(movedM, ne); })) {
      return m.n + ' cannot end within 2" Engagement Range of an enemy unit that is not a Charge Target (11.04).';
    }
    if (G.dist(s, n) <= 1e-6) return '';

    if (!G.findPath(s, n, cd.maxDist + 1e-5, m, cd.bl, cd.kwEff, B, T)) {
      var unc = G.findPath(s, n, 1e9, m, cd.bl, cd.kwEff, B, T);
      return unc ? (m.n + ' would move ' + unc.len.toFixed(1) + '" (Maximum Distance is ' + cd.maxDist + '").') : (m.n + ' cannot move through enemy models or impassable walls.');
    }

    var endedCloser = false, minEndTargetD = 1e9;
    cd.targetUnits.forEach(function (tu) {
      var dStart = minDistToUnitModels11e(startM, tu, G), dEnd = minDistToUnitModels11e(movedM, tu, G);
      if (dEnd < minEndTargetD) minEndTargetD = dEnd;
      if (dEnd < dStart - 1e-4 || dEnd <= 1e-4) endedCloser = true;
    });
    if (!endedCloser) return m.n + ' must end its Charge Move closer to at least one Charge Target (11.04).';

    var isFinal = !!(opts && opts.finalValidation), movedIdList = Array.isArray(cgState.movedIds) ? cgState.movedIds : [];
    var coherencyMates = isFinal ? otherUnitModels : otherUnitModels.filter(function (q) { return movedIdList.indexOf(q.id) >= 0; });
    var unmovedMates = isFinal ? [] : otherUnitModels.filter(function (q) { return movedIdList.indexOf(q.id) < 0; });

    if (minEndTargetD > 1.0 + 1e-4 && canModelReachBand11e(u, m, s, 1.0, otherModels, coherencyMates, unmovedMates, cgState.start, cd, C)) {
      return m.n + ' can reach within 1" of a Charge Target while keeping Coherency and must do so (11.04).';
    }
    var erLim = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;
    if (minEndTargetD > erLim + 1e-4 && canModelReachBand11e(u, m, s, erLim, otherModels, coherencyMates, unmovedMates, cgState.start, cd, C)) {
      return m.n + ' can reach 2" Engagement Range of a Charge Target while keeping Coherency and must do so (11.04).';
    }
    return '';
  }

  function validateChargeEnd11e(u, cgState, ctx) {
    if (!u || !cgState) return { ok: false, reason: 'No active Charge Move.', badIds: [] };
    var G = geo(), C = normCtx(ctx), cd = buildChargeContextData11e(u, cgState, C);
    if (!cd.targetUnits.length) return { ok: false, reason: 'No Charge Targets selected.', badIds: [] };

    var placedModels = placedOf(u), cohRes = G.coh(placedModels);
    if (!cohRes.ok) {
      return { ok: false, reason: cohRes.msg.join('; '), badIds: Array.from(cohRes.bad).map(function (i) { return placedModels[i] && placedModels[i].id; }).filter(Boolean) };
    }
    var badNonTgt = placedModels.filter(function (pm) { return cd.nonTargetEnemyModels.some(function (ne) { return G.inER(pm, ne); }); }).map(function (pm) { return pm.id; });
    if (badNonTgt.length) {
      return { ok: false, reason: 'Unit cannot end its Charge Move within 2" Engagement Range of an unselected enemy unit (11.04).', badIds: badNonTgt };
    }
    for (var ti = 0; ti < cd.targetUnits.length; ti++) {
      var tu = cd.targetUnits[ti];
      if (!placedModels.some(function (pm) { return placedOf(tu).some(function (tm) { return G.inER(pm, tm); }); })) {
        return { ok: false, reason: u.label + ' must end within 2" Engagement Range of ' + tu.label + ' (11.04).', badIds: [] };
      }
    }
    for (var k = 0; k < placedModels.length; k++) {
      var mod = placedModels[k], sPt = (cgState.start && cgState.start[mod.id]) || { x: mod.x, y: mod.y };
      var mErr = chargeModelErr11e(u, mod, sPt, { x: mod.x, y: mod.y }, cgState, C, { finalValidation: true });
      if (mErr) return { ok: false, reason: mErr, badIds: [mod.id] };
    }
    return { ok: true, reason: '', badIds: [] };
  }

  function placeOneChargeModel11e(u, m, cgState, ctx) {
    if (!u || !m || !cgState) return null;
    var G = geo(), C = normCtx(ctx), B = C.board, T = C.terrain, cd = buildChargeContextData11e(u, cgState, C);
    if (!cd.targetUnits.length || !(cd.maxDist > 0)) return null;

    var sMap = cgState.start || {}, s = sMap[m.id] || { x: m.x, y: m.y }, startM = Object.assign({}, m, { x: s.x, y: s.y });
    var rad = G.rOf ? G.rOf(m) : (m.r || 0.7), erLim = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;
    var otherUnitModels = (u.models || []).filter(function (q) { return q.id !== m.id && q.placed !== false; });
    var movedIdList = Array.isArray(cgState.movedIds) ? cgState.movedIds : [];
    var placedMates = cgState.movedIds ? otherUnitModels.filter(function (q) { return movedIdList.indexOf(q.id) >= 0; }) : otherUnitModels;
    var unmovedMates = cgState.movedIds ? otherUnitModels.filter(function (q) { return movedIdList.indexOf(q.id) < 0; }) : [];
    var allOtherModels = cd.staticOtherModels.concat(otherUnitModels);

    var clusterX = placedMates.length ? placedMates.reduce(function (a, q) { return a + q.x; }, 0) / placedMates.length : s.x;
    var clusterY = placedMates.length ? placedMates.reduce(function (a, q) { return a + q.y; }, 0) / placedMates.length : s.y;

    var validSpot = function (pt) {
      var M = Object.assign({}, m, { x: pt.x, y: pt.y });
      if (!inBoardCheck(M, B, rad) || G.hitW(M, M, G.isR(m) ? M : rad, T)) return null;
      if (allOtherModels.some(function (o) { return G.ovl(o, M); })) return null;
      if (cd.nonTargetEnemyModels.some(function (ne) { return G.inER(M, ne); })) return null;
      if (!cd.targetUnits.some(function (tu0) {
        var d1 = minDistToUnitModels11e(M, tu0, G);
        return d1 < minDistToUnitModels11e(startM, tu0, G) - 1e-4 || d1 <= 1e-4;
      })) return null;
      if (placedMates.length) {
        var hasLink = false;
        for (var ci = 0; ci < placedMates.length; ci++) {
          var edM = G.ed(M, placedMates[ci]);
          if (edM <= 2.0 - 1e-4) hasLink = true;
          if (edM > 9.0 - 1e-4) return null;
        }
        if (!hasLink) return null;
      }
      if (unmovedMates.some(function (um) {
        var us = sMap[um.id] || um;
        return Math.max(0, G.ed(M, Object.assign({}, um, { x: us.x, y: us.y })) - cd.maxDist) > 8.85;
      })) return null;
      var path = G.findPath(s, pt, cd.maxDist + 1e-5, m, cd.bl, cd.kwEff, B, T);
      return path ? { x: pt.x, y: pt.y, len: path.len } : null;
    };

    var orderedTargets = cd.targetUnits.slice().sort(function (ta, tb) {
      var engA = placedMates.some(function (pm) { return (ta.models || []).some(function (tm) { return G.inER(pm, tm); }); }) ? 1 : 0;
      var engB = placedMates.some(function (pm) { return (tb.models || []).some(function (tm) { return G.inER(pm, tm); }); }) ? 1 : 0;
      return engA !== engB ? engA - engB : minDistToUnitModels11e(startM, ta, G) - minDistToUnitModels11e(startM, tb, G);
    });

    var bands = [1.0, erLim];
    for (var bi = 0; bi < bands.length; bi++) {
      var band = bands[bi];
      for (var ti = 0; ti < orderedTargets.length; ti++) {
        var tModels = placedOf(orderedTargets[ti]).sort(function (a, b) { return G.ed(startM, a) - G.ed(startM, b); });
        for (var oi = 0; oi < tModels.length; oi++) {
          var tm = tModels[oi];
          if (G.ed(startM, tm) - band > cd.maxDist + 0.1) continue;
          var spots = G.hullPts(startM, tm, u, allOtherModels, B, T, band, cd.sky)
            .filter(function (sp) { return Math.hypot(sp.x - s.x, sp.y - s.y) <= cd.maxDist + 1e-5; });
          if (placedMates.length && spots.length > 1) {
            spots.sort(function (a, b) { return Math.hypot(a.x - clusterX, a.y - clusterY) - Math.hypot(b.x - clusterX, b.y - clusterY); });
          }
          for (var si = 0; si < spots.length; si++) {
            var hit = validSpot(spots[si]);
            if (hit) return { x: hit.x, y: hit.y, band: band, len: hit.len };
          }
        }
      }
    }

    var primaryTu = orderedTargets[0];
    var nearestEnemyModel = ((primaryTu && primaryTu.models) || []).reduce(function (best, o) {
      return !best || G.dist(s, o) < G.dist(s, best) ? o : best;
    }, null);
    if (!nearestEnemyModel) return { x: s.x, y: s.y, band: 99, len: 0 };

    var candidates = [];
    placedMates.forEach(function (pm) {
      var ringD = rad + (G.rOf ? G.rOf(pm) : (pm.r || 0.7)) + 0.12;
      for (var deg = 0; deg < 360; deg += 24) {
        var rpt = { x: pm.x + Math.cos(deg * Math.PI / 180) * ringD, y: pm.y + Math.sin(deg * Math.PI / 180) * ringD };
        if (Math.hypot(rpt.x - s.x, rpt.y - s.y) <= cd.maxDist + 1e-5) candidates.push(rpt);
      }
    });
    var baseAng = Math.atan2(nearestEnemyModel.y - s.y, nearestEnemyModel.x - s.x);
    for (var distStep = cd.maxDist; distStep >= 0.5; distStep -= 0.5) {
      [0, 0.3, -0.3, 0.65, -0.65, 1.0, -1.0].forEach(function (off) {
        candidates.push({ x: s.x + Math.cos(baseAng + off) * distStep, y: s.y + Math.sin(baseAng + off) * distStep });
      });
    }
    candidates.sort(function (a, b) {
      return (minDistToUnitModels11e(Object.assign({}, m, a), primaryTu, G) + 0.12 * Math.hypot(a.x - clusterX, a.y - clusterY)) -
        (minDistToUnitModels11e(Object.assign({}, m, b), primaryTu, G) + 0.12 * Math.hypot(b.x - clusterX, b.y - clusterY));
    });
    for (var ki = 0; ki < candidates.length; ki++) {
      var resStep = validSpot(candidates[ki]);
      if (resStep) return { x: resStep.x, y: resStep.y, band: 99, len: resStep.len };
    }
    return { x: s.x, y: s.y, band: 99, len: 0 };
  }

  /* ---- Backward-Compatible WeakMap-Cached Charge Wrappers ---- */

  var _chTargetsCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function chTargets(u, ctx) {
    if (!u || !(u.models && u.models.length)) return [];
    var G = geo(), C = normCtx(ctx), bucket = null, cacheKey = '';
    if (_chTargetsCache && Array.isArray(C.units)) {
      bucket = _chTargetsCache.get(C.units) || (_chTargetsCache.set(C.units, {}), _chTargetsCache.get(C.units));
      cacheKey = C.tNo + '|' + u.id + '|' + (u.mv ? u.mv.type : '') + '|' + (u.cd ? 1 : 0);
      if (bucket[cacheKey]) return bucket[cacheKey];
    }

    var B = C.board, T = C.terrain, erLim = G.ENGAGEMENT_RANGE != null ? G.ENGAGEMENT_RANGE : 2.0;
    var bl = blockers(u, C), ownIds = new Set((u.models || []).map(function (q) { return q.id; }));
    var AL0 = C.all.filter(function (z) { return z.placed !== false && !ownIds.has(z.id); });
    var placedOwn = placedOf(u), canFly = /Fly/i.test(u.kw || ''), out = [];

    C.units.forEach(function (t) {
      if (!t || t.p === u.p || t.status !== 'placed' || !(t.models && t.models.length) || (/Aircraft/i.test(t.kw || '') && !canFly)) return;
      var pairs = [];
      placedOwn.forEach(function (m) {
        placedOf(t).forEach(function (o) {
          var gap = G.ed(m, o);
          if (gap <= 12 + 1e-6) pairs.push({ m: m, o: o, gap: gap, g0: Math.max(0, gap - erLim + 0.05) });
        });
      });
      if (!pairs.length) return;
      pairs.sort(function (a, b) { return a.gap - b.gap; });

      var b = null, maxSearch = 12.05;
      for (var pi = 0; pi < pairs.length; pi++) {
        var pr = pairs[pi];
        if (b && pr.g0 >= b.len - 1e-5) break;
        var eVal = G.er(pr.m, pr.o), pts = G.hullPts(pr.m, pr.o, u, AL0, B, T, erLim, false);
        for (var qi = 0; qi < pts.length; qi++) {
          var q = pts[qi];
          if (Math.hypot(q.x - pr.m.x, q.y - pr.m.y) > maxSearch + 1e-5) break;
          var f = G.findPath(pr.m, q, maxSearch, pr.m, bl, u.kw, B, T);
          if (f && (!b || f.len < b.len)) {
            b = { len: f.len, e: eVal, wp: f.pen || 0 }; maxSearch = f.len;
            if (!f.climbed && f.pts.length === 1) break;
          }
        }
      }
      if (b) {
        var dLegacy = Math.max(b.len - 0.05, 0) + b.e;
        if (dLegacy - b.e <= 12 + 1e-6) out.push({ t: t, d: dLegacy, baseDist: pairs[0].gap, e: b.e, wp: b.wp });
      }
    });

    if (bucket) bucket[cacheKey] = out;
    return out;
  }

  function chargeMove(u, ts, mx, ctx) {
    if (!u || !(u.models && u.models.length) || !Array.isArray(ts) || !ts.length) return null;
    var G = geo(), C = normCtx(ctx), tids = ts.map(function (t) { return t.id; }), start = {};
    u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y }; });
    var allTargetModels = ts.reduce(function (acc, x) { return acc.concat(placedOf(x)); }, []);
    if (!allTargetModels.length) return null;

    var ordered = u.models.slice().sort(function (a, b) {
      return minDistToModels(a, allTargetModels, G) - minDistToModels(b, allTargetModels, G);
    });
    var workingModels = u.models.map(function (m) { return Object.assign({}, m); }), movedIds = [];

    ordered.forEach(function (origM) {
      var wmIdx = workingModels.findIndex(function (z) { return z.id === origM.id; });
      var tempUnit = Object.assign({}, u, { models: workingModels });
      var stepCtx = Object.assign({}, C, {
        units: C.units.map(function (z) { return z.id === u.id ? tempUnit : z; }),
        all: C.all.map(function (z) {
          var wm = workingModels.find(function (q) { return q.id === z.id; });
          return wm ? Object.assign({}, z, { x: wm.x, y: wm.y }) : z;
        })
      });
      var placed = placeOneChargeModel11e(tempUnit, workingModels[wmIdx], { uid: u.id, tids: tids, maxDist: mx + 0.05, start: start, movedIds: movedIds, sky: false }, stepCtx);
      if (placed) workingModels[wmIdx] = Object.assign({}, workingModels[wmIdx], { x: placed.x, y: placed.y });
      movedIds.push(origM.id);
    });

    if (!ts.every(function (tu) { return workingModels.some(function (wm) { return placedOf(tu).some(function (tm) { return G.inER(wm, tm); }); }); })) {
      return null;
    }

    if (!G.coh(workingModels).ok) {
      var anchorM = workingModels.find(function (wm) { return allTargetModels.some(function (tm) { return G.inER(wm, tm); }); }) || workingModels[0];
      var B = C.board, T = C.terrain, bl = blockers(u, C), ownIds = new Set(workingModels.map(function (z) { return z.id; }));
      var staticOth = C.all.filter(function (z) { return z.placed !== false && !ownIds.has(z.id); });

      for (var ri = 0; ri < workingModels.length; ri++) {
        var cohNow = G.coh(workingModels);
        if (cohNow.ok) break;
        if (!cohNow.bad.has(ri) || workingModels[ri].id === anchorM.id) continue;
        var badM = workingModels[ri], s0 = start[badM.id], mr = G.rOf ? G.rOf(badM) : (badM.r || 0.7);
        var placedGood = workingModels.filter(function (z, zIdx) { return zIdx !== ri && !cohNow.bad.has(zIdx); });
        var anchors = placedGood.length ? placedGood : [anchorM], fixedM = null;
        for (var ai0 = 0; ai0 < anchors.length && !fixedM; ai0++) {
          var anM = anchors[ai0], ringD = mr + (G.rOf ? G.rOf(anM) : (anM.r || 0.7)) + 0.15;
          for (var ang = 0; ang < 360; ang += 30) {
            var pt = { x: anM.x + Math.cos(ang * Math.PI / 180) * ringD, y: anM.y + Math.sin(ang * Math.PI / 180) * ringD };
            var candM = Object.assign({}, badM, pt);
            if (!inBoardCheck(candM, B, mr) || G.hitW(candM, candM, G.isR(badM) ? candM : mr, T)) continue;
            var othNow = staticOth.concat(workingModels.filter(function (z) { return z.id !== badM.id; }));
            if (othNow.some(function (z) { return G.ovl(z, candM); }) || placedGood.some(function (pg) { return G.ed(candM, pg) > 9.0 - 1e-4; })) continue;
            if (G.findPath(s0, pt, mx + 0.05, badM, bl, u.kw, B, T)) { fixedM = candM; break; }
          }
        }
        if (fixedM) workingModels[ri] = fixedM;
      }
      if (!G.coh(workingModels).ok) return null;
    }

    return workingModels.map(function (m) { return { id: m.id, x: m.x, y: m.y, r: m.r }; });
  }

  /* ---- Stratagems, Quarters & Attached-Unit Splitting ---- */

  function stratKey(p, n, ctx) { var C = normCtx(ctx); return p + '|' + C.bt.round + '|' + C.bt.idx + '|' + C.bt.ph + '|' + n; }
  function stratUnitKey(p, id, ctx) { var C = normCtx(ctx); return p + '|' + C.bt.round + '|' + C.bt.idx + '|' + C.bt.ph + '|U|' + id; }

  function isPlayerFirstStratSig(fn) {
    var m = /^[^(]*\(\s*([^,\s)]+)/.exec(String(fn));
    return !!(m && /^(p|pl|player|playerIdx|side)$/i.test(m[1]));
  }

  function overrunReachDist11e(u, ctx) {
    var G = geo(), C = normCtx(ctx);
    return wePileLimit(u, C) + (G.ENGAGEMENT_RANGE || 2);
  }

  function overrunTargets11e(u, ctx) {
    var C = normCtx(ctx);
    if (!u || u.status !== 'placed') return [];
    var canHitAir = /Fly/i.test(u.kw || ''), lim = overrunReachDist11e(u, C);
    return C.units.filter(function (t) {
      if (!t || t.p === u.p || t.status !== 'placed' || !placedOf(t).length) return false;
      if (/Aircraft/i.test(t.kw || '') && !canHitAir) return false;
      return edU(u, t, C) <= lim + 1e-9;
    });
  }

  function isEligibleToFight11e(u, ctx) {
    var C = normCtx(ctx);
    if (!u || u.status !== 'placed' || u.fought || !hasM(u, C)) return false;
    return !!(engU(u, C).length || u.chg || u.wasEngagedAtFightStart || u.becameEngagedInFight);
  }

  function fightType11e(u, ctx) {
    var C = normCtx(ctx);
    if (!isEligibleToFight11e(u, C)) return null;
    if (!engU(u, C).length) return 'overrun';
    if (u.becameEngagedInFight && !u.wasEngagedAtFightStart && !u.chg) return 'overrun';
    return 'normal';
  }

  function canUnitFightNow11e(u, ctx) {
    var ft = fightType11e(u, ctx);
    if (ft === 'normal') return true;
    if (ft === 'overrun') return overrunTargets11e(u, ctx).length > 0;
    return false;
  }

  function consumeTacticalLeader11e(p, u, stratName, ctx, updArmFn, patchUnitFn) {
    var C = normCtx(ctx);
    if (!u || u.p !== p || !isCoreStratagem11e(stratName)) return false;
    var side = C.arm && C.arm[p];
    if (!side || side.tacticalLeaderRound === C.bt.round) return false;
    if (!hasTacticalLeader11e(u, C)) return false;
    side.tacticalLeaderRound = C.bt.round;
    if (typeof updArmFn === 'function') {
      updArmFn(p, function (x) { return Object.assign({}, x, { tacticalLeaderRound: C.bt.round }); });
    }
    if (typeof patchUnitFn === 'function') {
      patchUnitFn(u.id, function (q) { return Object.assign({}, q, { freeStratUsed: true }); });
    }
    return true;
  }

  function hasFreeHeroicRepeat11e(u) {
    return !!(u && !u.freeStratUsed && (
      u.name === "Von Ryan's Leapers" ||
      u.name === 'Hyperadapted Raveners' ||
      u.ldr === 'Hyperadapted Raveners'
    ));
  }

  function stratCost11e(p, uid, base, ctx, stratName) {
    var C = normCtx(ctx), cost = base != null ? base : 1;
    var u = typeof uid === 'string' ? C.units.find(function (x) { return x.id === uid; }) : uid;
    if (!u || u.status !== 'placed') return cost;
    var sideP = C.arm && C.arm[p];
    var isCore = isCoreStratagem11e(stratName);
    var tlAlreadyUsed = !!(sideP && sideP.tacticalLeaderRound === C.bt.round);
    var maskFreeStrat = ((!isCore && stratName != null) || (tlAlreadyUsed && hasTacticalLeader11e(u, C))) && !u.freeStratUsed;
    var uForHook = maskFreeStrat ? Object.assign({}, u, { freeStratUsed: true }) : u;
    var beforeOwn = cost;
    var fids = [];
    if (sideP && sideP.f) fids.push(sideP.f);
    if (C.arm[1 - p] && C.arm[1 - p].f && fids.indexOf(C.arm[1 - p].f) < 0) fids.push(C.arm[1 - p].f);
    var compat = buildCompatCtx(C, true);
    fids.forEach(function (fid) {
      var h = getFactionHooks(fid);
      if (!h) return;
      if (sideP && sideP.f === fid && typeof h.onStratCost === 'function') {
        if (isPlayerFirstStratSig(h.onStratCost)) {
          var delta = h.onStratCost(p, uForHook, cost, compat, stratName || null);
          if (typeof delta === 'number' && !isNaN(delta)) cost += delta;
        } else {
          var nextCost = h.onStratCost(uForHook, stratName || null, cost, compat);
          if (typeof nextCost === 'number' && !isNaN(nextCost)) cost = nextCost;
        }
      }
      if (C.arm[1 - p] && C.arm[1 - p].f === fid && typeof h.onEnemyStratCost === 'function') {
        var tax = h.onEnemyStratCost(u, stratName || null, cost, compat);
        if (typeof tax === 'number' && !isNaN(tax)) cost += tax;
      }
    });
    if (cost === beforeOwn && cost > 0 && isCore && !tlAlreadyUsed && hasTacticalLeader11e(u, C)) {
      cost -= 1;
    }
    return Math.max(0, cost);
  }

  function canS(p, n, uid, ctx, allowBs) {
    var C = normCtx(ctx);
    var u = uid ? (typeof uid === 'string' ? C.units.find(function (x) { return x.id === uid; }) : uid) : null;
    var bypassPhaseDup = n === 'hi' && hasFreeHeroicRepeat11e(u);
    if (!bypassPhaseDup && C.su[stratKey(p, n, C)]) return false;
    if (uid) {
      if (C.su[stratUnitKey(p, u ? u.id : uid, C)] || (!allowBs && u && u.bs)) return false;
    }
    return true;
  }

  function eligibleHeroicUnits11e(p, ctx) {
    var C = normCtx(ctx), cpAvail = (C.cp && C.cp[p]) || 0, out = [];
    C.units.forEach(function (u) {
      if (!u || u.p !== p || u.status !== 'placed' || !(u.models && u.models.length)) return;
      if (!canS(p, 'hi', u.id, C)) return;
      var leapCost = stratCost11e(p, u.id, 1, C, 'hi');
      var frayCost = stratCost11e(p, u.id, 2, C, 'hi');
      var leapChk = cpAvail >= leapCost ? canDeclareCharge11e(u, C, { heroicMode: 'leap' }) : { ok: false, minDist: 999 };
      var frayChk = cpAvail >= frayCost ? canDeclareCharge11e(u, C, { heroicMode: 'fray' }) : { ok: false, minDist: 999 };
      if (leapChk.ok || frayChk.ok) {
        out.push({
          unit: u,
          canLeap: !!leapChk.ok,
          leapCost: leapCost,
          leapDist: leapChk.minDist,
          canFray: !!frayChk.ok,
          frayCost: frayCost,
          frayDist: frayChk.minDist
        });
      }
    });
    return out;
  }

  function quarters(ctx) {
    var C = normCtx(ctx), hw = C.board.W / 2, hh = C.board.H / 2, q = new Set();
    C.units.forEach(function (u) {
      if (u.p !== C.ap || u.status !== 'placed' || u.bs || !(u.models && u.models.length)) return;
      var k = new Set(u.models.map(function (m) { return (m.x < hw ? 0 : 1) + (m.y < hh ? 0 : 2); }));
      if (k.size === 1) q.add(Array.from(k)[0]);
    });
    return q.size;
  }

  function rv(x, ml) {
    if (!x || !x.ldr || !ml.length) return Object.assign({}, x, { models: ml });
    var L = ml.filter(function (m) { return m.ld; }).length, B = ml.length - L;
    var stripOwn = function (arr, keep) {
      return (arr || []).filter(keep).map(function (w) { var c = Object.assign({}, w); delete c.own; return c; });
    };
    if (!L) {
      return Object.assign({}, x, {
        models: ml, kw: x.bgk, ldr: null, ldk: null, bgk: null,
        wps: stripOwn(x.wps, function (w) { return w.own !== 'ld'; }), n: x.n - x.ln
      });
    }
    if (!B) {
      return Object.assign({}, x, {
        models: ml.map(function (m) { return Object.assign({}, m, { ld: false }); }),
        name: x.ldr, label: x.llab, kw: x.ldk, stats: x.lst, ldr: null, ldk: null, bgk: null,
        wps: stripOwn(x.wps, function (w) { return w.own === 'ld'; }), n: x.ln
      });
    }
    return Object.assign({}, x, { models: ml });
  }

  if (WH.factions && WH.factions.worldeaters && WH.factions.worldeaters.hooks) {
    WH.factions.worldeaters.hooks.rollBlessingsDice = function (count, rng) {
      var n = Math.max(2, count || 8), out = [];
      for (var i = 0; i < n; i++) out.push(r6(typeof rng === 'function' ? rng : null));
      return out;
    };
  }

  WH.rules = Object.assign(WH.rules || {}, {
    PHASES: PHASES, TUNNEL_MARKER_RADIUS: TUNNEL_MARKER_RADIUS,
    normCtx: normCtx, isInSynapse11e: isInSynapse11e, battleshockDiceCount11e: battleshockDiceCount11e,
    battleshockMod11e: battleshockMod11e, belowStarting11e: belowStarting11e, needsBattleshock11e: needsBattleshock11e,
    tNo: tNo, getFactionHooks: getFactionHooks, getMoveMod: getMoveMod, fst: fst,
    hasDeepStrike11e: hasDeepStrike11e, hasInfiltrators11e: hasInfiltrators11e, isShaken: isShaken,
    edU: edU, fnpOf: fnpOf, rv: rv,
    rx: rx, avg: avg, p6: p6, r6: r6, r6For: r6For,
    createSeededRng: createSeededRng, setDiceSeed: setDiceSeed, getDiceSeed: getDiceSeed,
    getRngSource: getRngSource, getRollStats: getRollStats, resetRollStats: resetRollStats,
    sampleCryptoBench: sampleCryptoBench, generateCryptoD6s: generateCryptoD6s,
    withRoller: withRoller, withDiceTape: withDiceTape,
    wnf: wnf, Wof: Wof, Tn: Tn, Tof: Tn, Svn: Svn, Ldn: Ldn,
    ocKw: ocKw, ocU0: ocU0, ocU: ocU, hasO: hasO, half: half, strength: strength, brk: brk, mulA: mulA,
    WPb: WPb, fdWeapons: fdWeapons, WPof: WPof, armed: armed, usable: usable, chain: chain, shuf: shuf,
    hitOk: hitOk, wndOk: wndOk, clampA: clampA, calcAtk: calcAtk, aiShouldSnipeLeader11e: aiShouldSnipeLeader11e, expA: expA, expDmg: expDmg, seq: seq,
    resolveHazardRolls11e: resolveHazardRolls11e, applyDamagePackets11e: applyDamagePackets11e,
    cant: cant, isOneShotWeapon: isOneShotWeapon, isOneShotExpended: isOneShotExpended, deadlyDemiseOf11e: deadlyDemiseOf11e, checkUnitPose11e: checkUnitPose11e, tgtsB: tgtsB, tgts: tgts, previewUnitSightlines11e: previewUnitSightlines11e,
    overwatchWeapons11e: overwatchWeapons11e, buildOverwatchChain11e: buildOverwatchChain11e,
    Mof: Mof, maxMv: maxMv, eng: eng, engU: engU, hasM: hasM, blockers: blockers,
    moveCheck: moveCheck, rotSweep: rotSweep, wePileLimit: wePileLimit, pileErr: pileErr, canUnitAdvance11e: canUnitAdvance11e, canUnitFallBack11e: canUnitFallBack11e, forcesDesperateEscape11e: forcesDesperateEscape11e,
    disMode11e: disMode11e, disembarkWhy: disembarkWhy,
    hasFriendlyTunnelAt11e: hasFriendlyTunnelAt11e, formationResOk11e: formationResOk11e,
    placeTunnelMarker11e: placeTunnelMarker11e, collapseTunnels11e: collapseTunnels11e,
    eligibleSporeSeeders11e: eligibleSporeSeeders11e, sporeSeedCount11e: sporeSeedCount11e,
    sporeSeedWhy11e: sporeSeedWhy11e, resolveSporeDetonations11e: resolveSporeDetonations11e,
    resOk: resOk, okPos11e: okPos11e, cantCh: cantCh,
    canDeclareCharge11e: canDeclareCharge11e, computeChargeMaxDist11e: computeChargeMaxDist11e,
    eligibleChargeTargets11e: eligibleChargeTargets11e, chargeBlockers11e: chargeBlockers11e,
    chargeModelErr11e: chargeModelErr11e, validateChargeEnd11e: validateChargeEnd11e,
    placeOneChargeModel11e: placeOneChargeModel11e, chTargets: chTargets, chargeMove: chargeMove,
    transportSlots11e: transportSlots11e, hasBonusCommandCp11e: hasBonusCommandCp11e,
    keepsHiddenOnShoot11e: keepsHiddenOnShoot11e, canShootWhileDoingAction11e: canShootWhileDoingAction11e,
    canActAfterAdvanceOrFallBack11e: canActAfterAdvanceOrFallBack11e,
    isCoreStratagem11e: isCoreStratagem11e, hasStrategicCommander11e: hasStrategicCommander11e,
    hasTacticalLeader11e: hasTacticalLeader11e, resolveWarlord11e: resolveWarlord11e,
    consumeTacticalLeader11e: consumeTacticalLeader11e, unitHasInnateStealth11e: unitHasInnateStealth11e,
    hasSuperHeavyWalker11e: hasSuperHeavyWalker11e, overrunReachDist11e: overrunReachDist11e,
    overrunTargets11e: overrunTargets11e, isEligibleToFight11e: isEligibleToFight11e,
    fightType11e: fightType11e, canUnitFightNow11e: canUnitFightNow11e,
    stratKey: stratKey, stratUnitKey: stratUnitKey, stratCost11e: stratCost11e, canS: canS, eligibleHeroicUnits11e: eligibleHeroicUnits11e, quarters: quarters
  });

  if (!WH.rulesExtensions) WH.rulesExtensions = WH.rules;
})(typeof globalThis !== 'undefined' ? globalThis : window);
