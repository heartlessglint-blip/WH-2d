(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  var PHASES = ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of Turn'];

  /* ---- Live Namespace Accessors (Load-Order Safe, Zero Stale Captures) ---- */

  function geo() {
    return WH.geometry || {};
  }

  function maps() {
    return WH.mapsAPI || {};
  }

  function data() {
    return WH.data || {};
  }

  function getKeywordExt() {
    return WH.rulesExtensions || WH.rules || {};
  }

  function hasKw(kwStr, code) {
    var ext = getKeywordExt();
    if (typeof ext.hasKeyword === 'function') return ext.hasKeyword(kwStr, code);
    return String(kwStr || '').indexOf(code) >= 0;
  }

  function getFactionHooks(fid) {
    if (!fid) return null;
    var fac = WH.factions && WH.factions[fid];
    if (fac && fac.hooks) return fac.hooks;
    var D = data();
    if (D.hooks && D.hooks[fid]) return D.hooks[fid];
    return null;
  }

  function normTerrain(rawT) {
    if (!rawT) return { obj: [], ruin: [], crater: [], wall: [] };
    var walls = Array.isArray(rawT.wall)
      ? rawT.wall
      : []
          .concat(rawT.wallx || [])
          .concat(rawT.wally || [])
          .concat(rawT.lwall || []);
    return {
      obj: Array.isArray(rawT.obj) ? rawT.obj : [],
      ruin: Array.isArray(rawT.ruin) ? rawT.ruin : [],
      crater: Array.isArray(rawT.crater)
        ? rawT.crater
        : (Array.isArray(rawT.cra) ? rawT.cra : []),
      wall: walls
    };
  }

  function normCtx(ctx) {
    var c = ctx || {};
    var M = maps();
    var units = Array.isArray(c.units) ? c.units : [];
    var all = Array.isArray(c.all)
      ? c.all
      : units.reduce(function (acc, u) {
          var ms = (u && u.models) || [];
          for (var i = 0; i < ms.length; i++) {
            acc.push(Object.assign({}, ms[i], { p: u.p }));
          }
          return acc;
        }, []);
    var arm = Array.isArray(c.arm) ? c.arm : [{ f: '', dets: [] }, { f: '', dets: [] }];
    var cfg = c.cfg || { points: 1000, dp: 2, map: 'dow' };
    var bt = c.bt || { round: 1, idx: 0, ph: 0 };
    var board = c.board || (M.boardForPoints ? M.boardForPoints(cfg.points) : { W: 44, H: 44 });
    var terrain = normTerrain(c.terrain);
    var tNoVal = c.tNo != null ? c.tNo : (bt.round - 1) * 2 + bt.idx;
    var apVal = c.ap != null ? c.ap : (c.first != null ? (bt.idx === 0 ? c.first : 1 - c.first) : bt.idx);
    var phase = c.phase || PHASES[bt.ph] || 'Command';

    return {
      units: units,
      all: all,
      arm: arm,
      cfg: cfg,
      bt: bt,
      board: { W: board.W != null ? board.W : 44, H: board.H != null ? board.H : 44 },
      terrain: terrain,
      stk: Array.isArray(c.stk) ? c.stk : [],
      su: c.su || {},
      cp: Array.isArray(c.cp) ? c.cp : [0, 0],
      pain: Array.isArray(c.pain) ? c.pain : [0, 0],
      ev: Array.isArray(c.ev) ? c.ev : [],
      phase: phase,
      tNo: tNoVal,
      ap: apVal
    };
  }

  function tNo(ctx) {
    return normCtx(ctx).tNo;
  }

  function activeFactionIds(C, u) {
    var ids = [];
    if (u && C.arm[u.p] && C.arm[u.p].f) ids.push(C.arm[u.p].f);
    if (u && C.arm[1 - u.p] && C.arm[1 - u.p].f && ids.indexOf(C.arm[1 - u.p].f) < 0) {
      ids.push(C.arm[1 - u.p].f);
    }
    return ids;
  }

  function buildCompatCtx(C, fnTNo, extra) {
    var G = geo();
    var M = maps();
    var terrain = C.terrain || { obj: [], ruin: [], crater: [], wall: [] };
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
    if (fnTNo) {
      base.tNo = function () { return C.tNo; };
    }
    return extra ? Object.assign(base, extra) : base;
  }

  function getMoveMod(u, ctx) {
    var C = normCtx(ctx);
    var merged = {
      moveBonus: 0,
      movePenalty: 0,
      advanceBonus: 0,
      chargeBonus: 0,
      canRerollAdvance: false,
      canShootAfterAdvance: false,
      canShootAfterFallBack: false,
      canChargeAfterAdvance: false,
      canChargeAfterFallBack: false,
      assaultDisembark: false,
      shockDisembark: false,
      ignoreEngagedVehicleHitPenalty: false,
      moveThroughEnemies: false
    };
    if (!u) return merged;

    var ownFid = C.arm[u.p] && C.arm[u.p].f;
    var oppFid = C.arm[1 - u.p] && C.arm[1 - u.p].f;
    var ownHooks = getFactionHooks(ownFid);
    var oppHooks = oppFid && oppFid !== ownFid ? getFactionHooks(oppFid) : null;

    var applyPart = function (part) {
      if (!part || typeof part !== 'object') return;
      if (part.moveBonus) merged.moveBonus += part.moveBonus;
      if (part.movePenalty) merged.movePenalty += part.movePenalty;
      if (part.advanceBonus) merged.advanceBonus += part.advanceBonus;
      if (part.chargeBonus) merged.chargeBonus += part.chargeBonus;
      if (part.canRerollAdvance || part.rerollAdvance) merged.canRerollAdvance = true;
      if (part.canShootAfterAdvance || part.shootAfterAdvance) merged.canShootAfterAdvance = true;
      if (part.canShootAfterFallBack || part.fallBackShoot) merged.canShootAfterFallBack = true;
      if (part.canChargeAfterAdvance || part.chargeAfterAdvance) merged.canChargeAfterAdvance = true;
      if (part.canChargeAfterFallBack || part.fallBackCharge) merged.canChargeAfterFallBack = true;
      if (part.assaultDisembark) merged.assaultDisembark = true;
      if (part.shockDisembark) merged.shockDisembark = true;
      if (part.ignoreEngagedVehicleHitPenalty) merged.ignoreEngagedVehicleHitPenalty = true;
      if (part.moveThroughEnemies) merged.moveThroughEnemies = true;
    };

    var compatFnCtx = buildCompatCtx(C, true);
    var applyMoveResult = function (res, penaltyOnly) {
      if (typeof res === 'number' && !isNaN(res)) {
        if (res < 0) merged.movePenalty += -res;
        else if (!penaltyOnly && res > 0) merged.moveBonus += res;
      } else if (!penaltyOnly && res && typeof res === 'object') {
        applyPart(res);
      }
    };

    if (ownHooks) {
      if (typeof ownHooks.onMoveMod === 'function') {
        applyMoveResult(ownHooks.onMoveMod(u, compatFnCtx), false);
      }
      if (typeof ownHooks.canAdvanceReroll === 'function' && ownHooks.canAdvanceReroll(u, compatFnCtx)) {
        merged.canRerollAdvance = true;
      }
      if (typeof ownHooks.canShootAfterAdvance === 'function' && ownHooks.canShootAfterAdvance(u, compatFnCtx)) {
        merged.canShootAfterAdvance = true;
      }
      if (typeof ownHooks.canShootAfterFallBack === 'function' && ownHooks.canShootAfterFallBack(u, compatFnCtx)) {
        merged.canShootAfterFallBack = true;
      }
      if (typeof ownHooks.canChargeAfterAdvance === 'function' && ownHooks.canChargeAfterAdvance(u, compatFnCtx)) {
        merged.canChargeAfterAdvance = true;
      }
      if (typeof ownHooks.canChargeAfterFallBack === 'function' && ownHooks.canChargeAfterFallBack(u, compatFnCtx)) {
        merged.canChargeAfterFallBack = true;
      }
      if (typeof ownHooks.canMoveThroughEnemies === 'function' && ownHooks.canMoveThroughEnemies(u, compatFnCtx)) {
        merged.moveThroughEnemies = true;
      }
      if (typeof ownHooks.canAssaultDisembark === 'function' && ownHooks.canAssaultDisembark(u, compatFnCtx)) {
        merged.assaultDisembark = true;
      }
      if (typeof ownHooks.canShockDisembark === 'function' && ownHooks.canShockDisembark(u, compatFnCtx)) {
        merged.shockDisembark = true;
      }
      if (typeof ownHooks.onAdvanceMod === 'function') {
        var advDelta = ownHooks.onAdvanceMod(u, compatFnCtx);
        if (typeof advDelta === 'number' && !isNaN(advDelta)) merged.advanceBonus += advDelta;
      }
      if (typeof ownHooks.onChargeMod === 'function') {
        var chDelta = ownHooks.onChargeMod(u, compatFnCtx);
        if (typeof chDelta === 'number' && !isNaN(chDelta)) merged.chargeBonus += chDelta;
      }
    }

    if (oppHooks && typeof oppHooks.onEnemyMoveMod === 'function') {
      applyPart(oppHooks.onEnemyMoveMod(u, C));
    } else if (oppHooks && typeof oppHooks.onMoveMod === 'function') {
      applyMoveResult(oppHooks.onMoveMod(u, compatFnCtx), true);
    } else if (ownHooks && oppFid === ownFid && typeof ownHooks.onEnemyMoveMod === 'function') {
      applyPart(ownHooks.onEnemyMoveMod(u, C));
    }
    return merged;
  }

  /* 12.04 Fights First check (used by general.js AI and Fight Phase sequencing) */
  function fst(u, ctx) {
    if (!u) return false;
    if (u.chg || u.fightsFirst || u.ff) return true;
    if (/\bFights First\b/i.test(u.kw || '')) return true;
    var D = data();
    if (D.AB) {
      var abList = [].concat(D.AB[u.name] || [], u.ldr ? (D.AB[u.ldr] || []) : []);
      for (var i = 0; i < abList.length; i++) {
        var entry = abList[i];
        var txt = Array.isArray(entry) ? entry[0] : String(entry || '');
        if (/^Fights First$/i.test(String(txt).trim())) return true;
      }
    }
    if (ctx) {
      var C = normCtx(ctx);
      var fid = C.arm[u.p] && C.arm[u.p].f;
      var hooks = getFactionHooks(fid);
      if (hooks) {
        var compatCtx = buildCompatCtx(C, true);
        if (typeof hooks.hasFightsFirst === 'function' && hooks.hasFightsFirst(u, compatCtx)) return true;
        if (typeof hooks.onFightsFirst === 'function' && hooks.onFightsFirst(u, compatCtx)) return true;
      }
    }
    return false;
  }

  function hasDeepStrike11e(u) {
    var set = data().DEEP_STRIKE_11E;
    if (!u || !set) return false;
    if (typeof u === 'string') return set.has(u);
    return set.has(u.name) && (!u.ldr || set.has(u.ldr));
  }

  function hasInfiltrators11e(u) {
    var set = data().INFILTRATORS_11E;
    if (!u || !set) return false;
    if (typeof u === 'string') return set.has(u);
    return set.has(u.name) && (!u.ldr || set.has(u.ldr));
  }

  function isShaken(u, ctx) {
    if (!u) return false;
    var cur = tNo(ctx);
    return (u.shakenUntil != null && cur <= u.shakenUntil) ||
      (u.shaken != null && cur <= u.shaken + 1);
  }

  function edU(a, b, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var A = C.all.filter(function (m) {
      return m.placed !== false && (a.models || []).some(function (z) { return z.id === m.id; });
    });
    var B = C.all.filter(function (m) {
      return m.placed !== false && (b.models || []).some(function (z) { return z.id === m.id; });
    });
    if (!A.length) A = (a.models || []).filter(function (m) { return m.placed !== false; });
    if (!B.length) B = (b.models || []).filter(function (m) { return m.placed !== false; });
    var d = 1e9;
    for (var i = 0; i < A.length; i++) {
      for (var j = 0; j < B.length; j++) {
        var cur = G.ed(A[i], B[j]);
        if (cur < d) d = cur;
      }
    }
    return d;
  }

  /* ---- Stat Parsers & Dice Helpers ---- */

  function r6(rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    return 1 + Math.floor(fn() * 6);
  }

  function rx(s, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/.exec(String(s));
    if (!m) return { t: +s };
    var t = +(m[3] || 0);
    var count = +(m[1] || 1);
    var sides = +m[2];
    for (var i = 0; i < count; i++) {
      t += 1 + Math.floor(fn() * sides);
    }
    return { t: t };
  }

  function avg(s) {
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/.exec(String(s));
    return m ? +(m[3] || 0) + (+(m[1] || 1)) * (+m[2] + 1) / 2 : +s;
  }

  function p6(f) {
    var c = 0;
    for (var v = 1; v <= 6; v++) {
      if (f(v)) c++;
    }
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
    var w = [];
    var re = /W(\d+)/g;
    var m;
    var st = (u && u.stats) || '';
    while ((m = re.exec(st)) !== null) w.push(+m[1]);
    if (!w.length) return 1;
    return w.length > 1 ? (w[j] != null ? w[j] : w[0]) : w[0];
  }

  function applyStatHooks(u, statName, baseVal, ctx, extra) {
    var val = baseVal;
    if (!ctx || !u) return val;
    var C = normCtx(ctx);
    var fids = activeFactionIds(C, u);
    var specificName = {
      T: 'onToughnessMod',
      Sv: 'onSaveMod',
      Ld: 'onLdMod',
      oc: 'onOcMod'
    }[statName];
    var targetDeltaName = {
      T: 'onTargetToughnessMod',
      Sv: 'onTargetSaveMod',
      Ld: 'onTargetLdMod'
    }[statName];
    var compatFnCtx = buildCompatCtx(C, true);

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

  function Tn(u, ctx) {
    var m = /T(\d+)/.exec((u && u.stats) || '');
    if (!m) return NaN;
    return applyStatHooks(u, 'T', +m[1], ctx);
  }

  function Svn(u, ctx) {
    var m = /Sv(\d)\+/.exec((u && u.stats) || '');
    if (!m) return NaN;
    return applyStatHooks(u, 'Sv', +m[1], ctx);
  }

  function Ldn(u, ctx) {
    var m = /Ld(\d)\+/.exec((u && u.stats) || '');
    if (!m) return NaN;
    return applyStatHooks(u, 'Ld', +m[1], ctx);
  }

  function ocKw(k) {
    var s = k || '';
    return Math.max(
      /Vehicle|Titanic/.test(s) ? 5 : 0,
      /Character|Elite|Walker/.test(s) ? 3 : 0,
      /Infantry|Mounted|Beast/.test(s) ? 2 : 0
    );
  }

  function ocU0(u, m) {
    var st = (m && m.ld ? u.lst : u.stats) || '';
    var x = /OC(\d+)/.exec(st);
    var base = x ? +x[1] : ocKw(m && m.ld ? u.ldk : (u.bgk || u.kw));
    if (u && u.vex && !(m && m.ld)) base += 1;
    return base;
  }

  function ocU(u, m, ctx) {
    if (!u || u.bs) return 0;
    var base = ocU0(u, m);
    return Math.max(0, applyStatHooks(u, 'oc', base, ctx, m));
  }

  function hasO(u, k) {
    return !!(u && !u.bs && (u.ords || []).some(function (o) { return o.k === k; }));
  }

  function half(u) {
    if (!u) return false;
    var ms = u.models || [];
    if (u.n > 1) return ms.length * 2 <= u.n;
    var m0 = ms[0];
    return !!(m0 && m0.w != null && m0.w * 2 <= Wof(u, 0));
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
    if (!(mx >= 10)) return false;
    var m = u.models[0];
    return (m.w == null ? mx : m.w) <= Math.ceil(mx / 3);
  }

  function mulA(A, n) {
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/.exec(String(A));
    if (!m) return String(+A * n);
    var p = +(m[3] || 0) * n;
    return +(m[1] || 1) * n + 'D' + m[2] + (p ? '+' + p : '');
  }

  function armed(u, m) {
    return !m || m.n !== 'Makari';
  }

  function usable(w) {
    if (!w) return false;
    return (w.k != null && !isNaN(w.k) || /Torrent/i.test(w.kw || '')) && w.A !== '?';
  }

  function modelHasWeapon(u, m, w) {
    if (!m || m.placed === false || !armed(u, m)) return false;
    if (w.own && !!m.ld !== (w.own === 'ld')) return false;
    if (w.tag && m.wpn && m.wpn.indexOf(w.tag) < 0) return false;
    return true;
  }

  function WPb(u) {
    if (!u) return [];
    var raw = u.wps || (WH.weapons && WH.weapons[u.name]) || [];
    var ms = u.models || [];
    return raw.filter(function (w) {
      if (!w.tag && !w.own) return true;
      if (!ms.length) return true;
      return ms.some(function (m) {
        return (!w.own || !!m.ld === (w.own === 'ld')) && (!w.tag || !m.wpn || m.wpn.indexOf(w.tag) >= 0);
      });
    });
  }

  /* 18.08 Firing Deck X: select up to X embarked models, 1 equipped ranged weapon per selected model */
  function fdWeapons(tr, ctx) {
    if (!tr || tr.ard || tr.status !== 'placed') return [];
    var D = data();
    var cap = D.FDECK && D.FDECK[tr.name];
    if (!cap) return [];
    var C = normCtx(ctx);

    var candidates = [];
    C.units
      .filter(function (c) { return c.inT === tr.id && c.status === 'embarked'; })
      .forEach(function (c) {
        var rws = WPb(c).filter(function (w) { return w.t === 'r' && usable(w); });
        if (!rws.length) return;
        (c.models || []).forEach(function (m) {
          if (!armed(c, m)) return;
          var equipped = rws.filter(function (w) {
            return (!w.own || !!m.ld === (w.own === 'ld')) &&
              (!w.tag || !m.wpn || m.wpn.indexOf(w.tag) >= 0);
          });
          if (!equipped.length) return;
          var nonPis = equipped.filter(function (w) { return !hasKw(w.kw, 'PIS'); });
          var pool = nonPis.length ? nonPis : equipped;
          var bestW = pool.reduce(function (best, w) {
            var val = avg(w.A) * Math.max(1, w.S || 3) * (1 + Math.abs(w.AP || 0) * 0.25) * avg(w.D);
            return !best || val > best.val ? { w: w, val: val } : best;
          }, null);
          if (bestW) {
            candidates.push({ unit: c, weapon: bestW.w, val: bestW.val });
          }
        });
      });

    if (!candidates.length) return [];
    candidates.sort(function (a, b) { return b.val - a.val; });
    var chosen = candidates.slice(0, cap);

    var groups = [];
    var groupMap = {};
    chosen.forEach(function (item) {
      var key = item.unit.id + '||' + item.weapon.n;
      if (!groupMap[key]) {
        groupMap[key] = { unit: item.unit, weapon: item.weapon, count: 0 };
        groups.push(groupMap[key]);
      }
      groupMap[key].count++;
    });

    return groups.map(function (g) {
      var w = g.weapon;
      var n = g.count;
      return Object.assign({}, w, {
        tag: undefined,
        own: undefined,
        n: w.n + ' (' + g.unit.label + ')',
        A: mulA(w.A, n),
        fdCount: n
      });
    });
  }

  function WPof(u, ctx) {
    var base = WPb(u);
    if (!ctx) return base;
    return base.concat(fdWeapons(u, ctx));
  }

  function chain(a) {
    var nx = null;
    return (a || [])
      .slice()
      .reverse()
      .map(function (c) {
        nx = Object.assign({}, c, { nx: nx });
        return nx;
      })
      .reverse();
  }

  function shuf(a, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var out = (a || []).slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(fn() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function drawUp(d, rng) {
    var deck = (d.deck || []).slice();
    var hand = (d.hand || []).slice();
    var disc = (d.disc || []).slice();
    while (hand.length < 2 && (deck.length || disc.length)) {
      if (!deck.length) {
        deck = shuf(disc, rng);
        disc = [];
      }
      hand.push(deck.pop());
    }
    return { deck: deck, hand: hand, disc: disc };
  }

  function fnpOf(u, isMW, ctx) {
    if (!u) return null;
    var C = normCtx(ctx);
    var best = null;
    if (u.rwActive && u.rwActive.n === C.tNo && u.rwActive.ph === C.bt.ph) {
      best = 4;
    }
    var fid = C.arm[u.p] && C.arm[u.p].f;
    var h = getFactionHooks(fid);
    var compatFnCtx = buildCompatCtx(C, true);
    var handledByHook = false;
    if (h && typeof h.onFnpMod === 'function') {
      handledByHook = true;
      var fv = h.onFnpMod(u, !!isMW, compatFnCtx);
      if (fv != null) best = best != null ? Math.min(best, fv) : fv;
    }
    if (h && typeof h.onFnp === 'function') {
      handledByHook = true;
      var fv0 = h.onFnp(u, compatFnCtx);
      if (fv0 != null) best = best != null ? Math.min(best, fv0) : fv0;
    }
    if (!handledByHook) {
      var fac = fid && WH.factions && WH.factions[fid];
      if (fac && fac.fnp) {
        var f1 = fac.fnp[u.name] || (u.ldr && fac.fnp[u.ldr]);
        if (f1 != null) best = best != null ? Math.min(best, f1) : f1;
      }
      if (isMW && fac && fac.fnpMW) {
        var f2 = fac.fnpMW[u.name] || (u.ldr && fac.fnpMW[u.ldr]);
        if (f2 != null) best = best != null ? Math.min(best, f2) : f2;
      }
    }
    return best;
  }

  /* ---- Attack & Damage Pipeline ---- */

  function hitOk(v, a, w) {
    if (v === 1) return false;
    if (a && a.ow) return v === 6;
    if (a && a.indMode === 'blind' && v <= 5) return false;
    if (a && a.indMode === 'spotted' && v <= 3) return false;
    if (a && !a.indMode && a.indBlind && v <= 3) return false;
    if (v === 6) return true;
    var effBS = a && a.effBS != null ? a.effBS : (w.k + ((a && a.trueCv) || 0));
    var hm = Math.max(-1, Math.min(1, (a && a.hm) || 0));
    return v + hm >= effBS;
  }

  function wndOk(v, a) {
    if (v === 1) return false;
    return v === 6 || (a.anti && v >= a.anti) || v + (a.wm || 0) >= a.wn[0];
  }

  function clampA(R, c, w, lb, indMode) {
    var kw = (w && w.kw) || '';
    var kx = (R && R.kx) || '';
    var isInd = !!(c && c.kind === 'shoot' && (/\bIND\b/.test(kw) || /\bIND\b/.test(kx)));
    var mode = indMode || R.indMode || null;
    if (isInd && !mode) {
      mode = !lb ? 'direct' : ((R.indSpotted || (c && c.indSpotted)) ? 'spotted' : 'blind');
    }
    var indirectActive = mode === 'spotted' || mode === 'blind';
    var ignoresCv = /Ignores Cover/i.test(kw) || /Ignores Cover/i.test(kx) || !!R.ignoresCover || !!R.sg || !!R.mk2;
    var trueCv = ignoresCv ? 0 : ((R.cv || indirectActive) ? 1 : 0);
    var rawHm = (R.hm || 0) + (R.cvInHm && R.cv ? R.cv : 0);
    var effBS = (c && c.kind === 'shoot' && w && w.k != null) ? (w.k + trueCv) : (w ? w.k : null);
    var effAp = R.ap != null ? R.ap : Math.abs((w && w.AP) || 0);
    var sn = R.sv != null ? Math.min(R.sv + effAp, R.inv != null ? R.inv : 9) : R.sn;
    var snG = R.mk
      ? (R.sv != null ? Math.min(R.sv + effAp, Math.min(4, R.tGg ? 6 : 9)) : R.snG)
      : sn;

    return Object.assign({}, R, {
      hm: Math.max(-1, Math.min(1, rawHm)),
      wm: Math.max(-1, Math.min(1, R.wm || 0)),
      cv: trueCv,
      trueCv: trueCv,
      effBS: effBS,
      sn: sn,
      snG: snG,
      indMode: mode,
      indBlind: indirectActive,
      indFailMax: mode === 'blind' ? 5 : (mode === 'spotted' ? 3 : 1),
      r1: indirectActive ? false : !!R.r1,
      rha: indirectActive ? false : !!R.rha
    });
  }

  function normalizeUnitForHeavy(u, C) {
    var G = geo();
    var ct = C.tNo;
    var tn = C.bt.round * 2 + C.bt.idx;
    var arrived = !!(
      u.arrivedThisTurn ||
      u.ra === ct ||
      u.js ||
      (u.dt != null && u.dt === tn) ||
      (u.mv && /Deep Strike|Ingress|Disembark|Reserves/i.test(u.mv.type || ''))
    );

    var models = (u.models || []).map(function (m) {
      var dm;
      if (u.mv) {
        if (u.mv.moved === false) {
          dm = 0;
        } else if (m.distMoved != null) {
          dm = m.distMoved;
        } else if (u.mv.start && u.mv.start[m.id] && G.dist) {
          dm = G.dist(u.mv.start[m.id], m);
        } else {
          dm = u.mv.moved ? 99 : 0;
        }
      } else {
        dm = m.distMoved || 0;
      }
      return dm === m.distMoved ? m : Object.assign({}, m, { distMoved: dm });
    });

    return Object.assign({}, u, {
      arrivedThisTurn: arrived,
      models: models
    });
  }

  function calcAtk(c, ctx) {
    var G = geo();
    var M = maps();
    var D = data();
    var C = normCtx(ctx);
    var u = C.units.find(function (x) { return x.id === c.uid; });
    var t = C.units.find(function (x) { return x.id === c.tid; });
    var w = c.w;
    if (!u || !t || !w) return null;

    var tPlaced = (t.models || []).filter(function (o) { return o.placed !== false; });
    var tm = tPlaced.length;
    if (!tm) return null;

    var ct = C.tNo;
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var kw = w.kw || '';
    var hasInd = hasKw(kw, 'IND');
    var terrain = C.terrain;

    var models = (u.models || [])
      .filter(function (m) { return modelHasWeapon(u, m, w); })
      .map(function (m) {
        var d = Math.min.apply(null, tPlaced.map(function (o) { return G.ed(m, o); }));
        return { m: m, d: d, b: 0, mt: 0 };
      })
      .filter(function (x) {
        return isMelee
          ? G.eligM(u, x.m, tPlaced)
          : (x.d <= w.R && (hasInd || G.mSeeU(x.m, t, ct, terrain)));
      });

    var lb = isShoot && !G.los(u, t, ct, terrain);
    var indSpotted = !!(
      isShoot &&
      hasInd &&
      lb &&
      !(u.mv && u.mv.moved) &&
      C.units.some(function (z) {
        return z.p === u.p && z.status === 'placed' && (z.models || []).length && G.los(z, t, ct, terrain);
      })
    );
    var indMode = isShoot && hasInd ? (!lb ? 'direct' : (indSpotted ? 'spotted' : 'blind')) : null;

    var pc = isShoot && !t.mkd && !hasInd && G.partialCover(models, t, terrain);
    var cv = isShoot && !t.mkd && (t.gg || pc || (lb && hasInd)) ? 1 : 0;

    var lp = hasKw(kw, 'PREC') && !!t.ldr && tPlaced.some(function (m) { return m.ld; });
    var lo = lp && !!c.ld;
    var SvL = lo ? +(/Sv(\d)\+/.exec(t.lst || '') || [])[1] : Svn(t, C);
    var Tval = Tn(t, C);

    var gz = !lo && tm > 0 && tPlaced.every(function (m) { return m.n === 'Ghazghkull' || m.n === 'Makari'; });
    var mk = gz && tPlaced.some(function (m) { return m.n === 'Makari'; });
    var invTbl = D.INVL || {};
    var exInv = Math.min(t.ru ? 5 : 9, t.gg ? 6 : 9);
    var baseInv = lo
      ? (invTbl[t.ldr] || 9)
      : (gz ? (mk ? 2 : 4) : (t.ninv ? 9 : (invTbl[t.name] || 9)));
    var inv = Math.min(baseInv, exInv);
    var ap = Math.abs(w.AP || 0);
    var sn = Math.min(SvL + ap, inv);
    var snG = mk ? Math.min(SvL + ap, Math.min(4, exInv)) : sn;

    var uMoveMod = getMoveMod(u, C);
    var isEngagedU = eng(u, C);
    var isEngagedT = eng(t, C);
    var bg = isShoot && !hasKw(kw, 'PIS') &&
      ((isEngagedU && /Vehicle|Monster/i.test(u.kw || '') && !uMoveMod.ignoreEngagedVehicleHitPenalty) || isEngagedT);
    var bk = brk(u);

    var R = {
      tor: false,
      mtX: 0,
      mtn: 0,
      models: models,
      tm: tm,
      tModels: tPlaced,
      tKw: t.kw,
      tLdk: t.ldk,
      tBgk: t.bgk,
      tGg: !!t.gg,
      indSpotted: indSpotted,
      indMode: indMode,
      T: Tval,
      sv: SvL,
      lp: lp,
      lo: lo,
      ap: ap,
      wn: wnf(w.S, Tval),
      S: w.S,
      hm: (bg ? -1 : 0) + (bk ? -1 : 0),
      wm: 0,
      cv: cv,
      pc: pc,
      ignoresCover: false,
      inv: inv,
      sn: sn,
      mk: mk,
      snG: snG,
      bk: bk,
      bg: bg,
      r1: false,
      rha: false,
      wr1: false,
      wra: false,
      ow: !!c.ow,
      kx: kw,
      sh: 0,
      shd: false,
      lh: false,
      dw: false,
      dm: false,
      hz: 0,
      hzt: 1,
      anti: 0,
      sg: false,
      mk2: false,
      ch: [],
      cw: [],
      cs: []
    };

    var attFid = C.arm[u.p] && C.arm[u.p].f;
    var defFid = C.arm[t.p] && C.arm[t.p].f;
    var attHooks = getFactionHooks(attFid);
    var defHooks = defFid && defFid !== attFid ? getFactionHooks(defFid) : null;

    var uNorm = normalizeUnitForHeavy(u, C);
    // Avoid double-counting First Rank Fire if the attacker faction hook handles orders
    var uForKw = attHooks && attHooks.orders && Array.isArray(uNorm.ords)
      ? Object.assign({}, uNorm, { ords: uNorm.ords.filter(function (o) { return o.k !== 'fr'; }) })
      : uNorm;

    var ext = getKeywordExt();
    var kwCtx = {
      u: uForKw,
      t: t,
      c: c,
      w: w,
      tm: tm,
      lb: lb,
      indSpotted: indSpotted,
      indMode: indMode,
      kwStr: kw,
      engaged: isEngagedU,
      isEngaged: function (unit) { return eng(unit, C); }
    };

    if (typeof ext.applyKeywordAttackMods === 'function') ext.applyKeywordAttackMods(R, kwCtx);
    if (typeof ext.applyKeywordHitMods === 'function') ext.applyKeywordHitMods(R, kwCtx);
    if (typeof ext.applyKeywordWoundMods === 'function') ext.applyKeywordWoundMods(R, kwCtx);
    if (typeof ext.applyKeywordDamageMods === 'function') ext.applyKeywordDamageMods(R, kwCtx);

    // Scale per-weapon Rapid Fire / Blast bonus attacks for multi-model Firing Deck profiles
    if (w.fdCount && w.fdCount > 1 && Array.isArray(R.models)) {
      R.models = R.models.map(function (entry) {
        return entry.b ? Object.assign({}, entry, { b: entry.b * w.fdCount }) : entry;
      });
    }

    var preHookCv = R.cv;

    var targetOnObjective = function (target) {
      var objs = terrain.obj || [];
      return (target.models || []).some(function (m) {
        return m.placed !== false && objs.some(function (o) {
          return M.objIn ? M.objIn(m, o, terrain) : false;
        });
      });
    };
    var targetInRuinOrCrater = function (target) {
      return (target.models || []).some(function (o) {
        return o.placed !== false && (G.inRuin(o, terrain) || G.inCr(o, terrain));
      });
    };

    var extraHookProps = {
      u: u,
      t: t,
      c: c,
      w: w,
      lb: lb,
      indSpotted: indSpotted,
      indMode: indMode,
      targetOnObjective: targetOnObjective,
      targetInRuinOrCrater: targetInRuinOrCrater
    };
    var hookCtx2 = buildCompatCtx(C, false, extraHookProps);
    var hookCtx6 = buildCompatCtx(C, true, extraHookProps);

    var runAttackHook = function (hooksObj, stateR) {
      if (!hooksObj || typeof hooksObj.onAttackMod !== 'function') return stateR;
      var fn = hooksObj.onAttackMod;
      if (fn.length >= 4) {
        return fn(stateR, u, t, c, w, hookCtx6) || stateR;
      }
      return fn(stateR, hookCtx2) || stateR;
    };

    // Dispatch to attacker & defender faction hooks (deduplicated for mirror matches)
    R = runAttackHook(attHooks, R);
    R = runAttackHook(defHooks, R);

    // If a faction hook explicitly stripped cover (e.g. R.cv = 0), preserve that across clampA
    if (preHookCv && !R.cv) {
      R.ignoresCover = true;
    }

    // Apply any new weapon keywords dynamically appended to R.kx by faction/detachment hooks
    if (R.kx && R.kx !== kw && typeof ext.parseWeaponKeywords === 'function') {
      var origCodes = new Set(ext.parseWeaponKeywords(kw).map(function (d) { return d.code; }));
      var addedDefs = ext.parseWeaponKeywords(R.kx).filter(function (d) { return !origCodes.has(d.code); });
      if (addedDefs.length) {
        var dynCtx = Object.assign({}, kwCtx, { kwStr: R.kx });
        addedDefs.forEach(function (def) {
          if (typeof def.onAttackMods === 'function') def.onAttackMods(R, dynCtx);
          if (typeof def.onHitMods === 'function') def.onHitMods(R, dynCtx);
          if (typeof def.onWoundMods === 'function') def.onWoundMods(R, dynCtx);
          if (typeof def.onDamageMods === 'function') def.onDamageMods(R, dynCtx);
        });
      }
    }

    if (pc && R.cv && isShoot && !R.ignoresCover && !R.sg && !R.mk2) {
      R.ch = (R.ch || []).concat([
        ['bad', 'Benefit of Cover (13.08): directional sightlines/terrain grant Cover (-1 BS).']
      ]);
    }

    return clampA(R, c, w, lb, indMode);
  }

  function expA(a, w) {
    if (!a || !w || !a.models || !a.models.length) return 0;

    var hitsToWound;
    var lethalWounds = 0;

    if (a.tor) {
      hitsToWound = 1;
    } else {
      var pH0 = p6(function (v) { return hitOk(v, a, w); });
      var critHMin = a.critHit || 6;
      var pCritH0 = p6(function (v) { return v >= critHMin && hitOk(v, a, w); });
      var pRerollH = a.rha ? (1 - pH0) : (a.r1 ? (1 / 6) : 0);

      var effHit = pH0 + pRerollH * pH0;
      var effCritH = pCritH0 + pRerollH * pCritH0;
      var susExtra = effCritH * (a.shd ? 2 : (a.sh || 0));

      lethalWounds = a.lh ? effCritH : 0;
      hitsToWound = Math.max(0, effHit - lethalWounds) + susExtra;
    }

    var pW0 = p6(function (v) { return wndOk(v, a); });
    var critWMin = a.anti ? Math.min(6, a.anti) : 6;
    var pCritW0 = p6(function (v) { return v >= critWMin && wndOk(v, a); });
    var pRerollW = a.wra ? (1 - pW0) : (a.wr1 ? (1 / 6) : 0);

    var effW = pW0 + pRerollW * pW0;
    var effCritW = pCritW0 + pRerollW * pCritW0;

    var devWounds = a.dw ? (hitsToWound * effCritW) : 0;
    var normalWounds = lethalWounds + hitsToWound * Math.max(0, effW - (a.dw ? effCritW : 0));

    var pFail = p6(function (v) { return v < a.sn; });
    var attacks = a.models.reduce(function (s, x) { return s + avg(w.A) + (x.b || 0); }, 0);
    var dmg = Math.max(1, avg(w.D) + (a.dm ? 1 : 0) + (a.dmgMod || 0) + (a.mtX && a.models.length ? (a.mtX * a.mtn) / a.models.length : 0));

    return attacks * (normalWounds * pFail + devWounds) * dmg;
  }

  function expDmg(c, ctx) {
    return expA(calcAtk(c, ctx), c.w);
  }

  function seq(arr, a) {
    var m = !!(a && a.mk);
    var hasMakari = m;
    return (arr || []).map(function (x) {
      var need = hasMakari ? (m ? a.sn : a.snG) : a.sn;
      var ok = x.v >= need;
      var mk = false;
      if (!ok && m) {
        m = false;
        mk = true;
      }
      return Object.assign({}, x, { ok: ok, mk: mk, need: need });
    });
  }

  /* 06.03 Hazard Rolls: 1-2 fails; 3 MW if every model in unit is Monster/Vehicle, else 1 MW. */
  function resolveHazardRolls11e(u, count, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var kw = (u && u.kw) || '';
    var allMV = false;
    if (u && Array.isArray(u.models) && u.models.length) {
      allMV = u.models.every(function (m) {
        return /Monster|Vehicle/i.test(m.ld ? (u.ldk || kw) : (u.bgk || kw));
      });
    } else {
      allMV = /Monster|Vehicle/i.test(kw) && !/Infantry|Beast|Swarm|Mounted/i.test(kw);
    }
    var perFail = allMV ? 3 : 1;
    var n = Math.max(0, count || 0);
    var rolls = [];
    for (var i = 0; i < n; i++) rolls.push(1 + Math.floor(fn() * 6));
    var fails = rolls.filter(function (v) { return v <= 2; }).length;
    return { rolls: rolls, fails: fails, perFail: perFail, mw: fails * perFail, allMV: allMV };
  }

  /* 24.10 & 05.04 Damage Packets: max 1 model damaged per packet (Devastating Wounds / normal damage never spill). */
  function applyDamagePackets11e(models, packets, fnpVal, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var alive = (models || []).map(function (m) {
      var wVal = m.w != null ? m.w : (m.mx != null ? m.mx : 1);
      var mxVal = m.mx != null ? m.mx : wVal;
      return Object.assign({}, m, { w: wVal, mx: mxVal });
    });
    var destroyed = [];
    var lostWounds = 0;
    var overflowLost = 0;
    var fnpSaved = 0;

    var pickModel = function (prec) {
      var nonLd = alive.filter(function (m) { return !m.ld; });
      var lds = alive.filter(function (m) { return m.ld; });
      var pickFrom = function (arr) {
        return arr.find(function (m) { return m.w < m.mx; }) || arr[0];
      };
      if (prec && lds.length) return pickFrom(lds);
      return nonLd.length ? pickFrom(nonLd) : pickFrom(lds);
    };

    var list = packets || [];
    for (var i = 0; i < list.length; i++) {
      if (!alive.length) break;
      var pkt = list[i];
      var raw = typeof pkt === 'number' ? pkt : ((pkt && pkt.dmg) || 0);
      var prec = !!(pkt && pkt.precision);
      if (raw <= 0) continue;
      var dmg = raw;
      if (fnpVal && fnpVal >= 2 && fnpVal <= 6) {
        var saved = 0;
        for (var j = 0; j < raw; j++) {
          if (1 + Math.floor(fn() * 6) >= fnpVal) saved++;
        }
        fnpSaved += saved;
        dmg = raw - saved;
      }
      if (dmg <= 0) continue;
      var tgt = pickModel(prec);
      if (!tgt) break;
      var dealt = Math.min(tgt.w, dmg);
      tgt.w -= dealt;
      lostWounds += dealt;
      overflowLost += dmg - dealt;
      if (tgt.w <= 0) {
        var idx = alive.indexOf(tgt);
        if (idx >= 0) destroyed.push(alive.splice(idx, 1)[0]);
      }
    }

    return {
      models: alive,
      destroyed: destroyed,
      lostWounds: lostWounds,
      overflowLost: overflowLost,
      fnpSaved: fnpSaved
    };
  }

  function cant(u, w, ctx) {
    if (!u) return '';
    var C = normCtx(ctx);
    var uMoveMod = getMoveMod(u, C);
    if (u.mv) {
      if (u.mv.type === 'Fall Back' && !uMoveMod.canShootAfterFallBack) {
        return 'Advanced or fell back: cannot shoot';
      }
      if (u.mv.type === 'Advance' && !uMoveMod.canShootAfterAdvance && !(w && hasKw(w.kw, 'Assault'))) {
        return 'Advanced or fell back: cannot shoot';
      }
    }
    var isMV = /Vehicle|Monster/i.test(u.kw || '');
    if (eng(u, C) && !isMV && !(w && hasKw(w.kw, 'PIS'))) {
      return 'In Combat: only Close-Quarters/Pistols (or Vehicles and Monsters) may shoot (10.06)';
    }
    /* 24.07 [CLOSE-QUARTERS] / [PISTOL] exclusivity for non-Monster/non-Vehicle models */
    if (w && !isMV && (u.shot || []).length) {
      var rws = WPof(u, C).filter(function (z) { return z.t === 'r'; });
      var firedPis = (u.shot || []).some(function (nm) {
        var fw = rws.find(function (z) { return z.n === nm; });
        return fw && hasKw(fw.kw, 'PIS');
      });
      var firedOther = (u.shot || []).some(function (nm) {
        var fw = rws.find(function (z) { return z.n === nm; });
        return fw && !hasKw(fw.kw, 'PIS');
      });
      var thisPis = hasKw(w.kw, 'PIS');
      if (thisPis && firedOther) return 'Already fired a non-Close-Quarters weapon this phase (24.07)';
      if (!thisPis && firedPis) return 'Already fired a Close-Quarters/Pistol weapon this phase (24.07)';
    }
    return '';
  }

  function tgtsB(u, w, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var ct = C.tNo;
    var kw = (w && w.kw) || '';
    var isBlast = hasKw(kw, 'BL');
    var hasNB = hasKw(kw, 'NB');
    var hasInd = hasKw(kw, 'IND');
    var uEng = eng(u, C);
    var isMV = /Vehicle|Monster/i.test(u.kw || '');
    var engagedEnemies = uEng && !isMV ? engU(u, C) : null;
    var firingModels = (u.models || []).filter(function (m) {
      return modelHasWeapon(u, m, w);
    });
    if (!firingModels.length) return [];

    return C.units
      .filter(function (t) {
        return t.p !== u.p &&
          t.status === 'placed' &&
          (t.models || []).some(function (o) { return o.placed !== false; }) &&
          !isNaN(Tn(t, C)) &&
          !isNaN(Svn(t, C)) &&
          (!isBlast || hasNB || !eng(t, C));
      })
      .map(function (t) {
        var tPlaced = (t.models || []).filter(function (o) { return o.placed !== false; });
        var bestValidD = 1e9;
        var hasValidShooter = false;
        for (var i = 0; i < firingModels.length; i++) {
          var fm = firingModels[i];
          var md = 1e9;
          for (var j = 0; j < tPlaced.length; j++) {
            var cur = G.ed(fm, tPlaced[j]);
            if (cur < md) md = cur;
          }
          if (md <= w.R && (hasInd || G.mSeeU(fm, t, ct, C.terrain))) {
            hasValidShooter = true;
            if (md < bestValidD) bestValidD = md;
          }
        }
        return hasValidShooter ? { t: t, d: bestValidD } : null;
      })
      .filter(function (x) {
        if (!x) return false;
        if (engagedEnemies && !engagedEnemies.some(function (e) { return e.id === x.t.id; })) return false;
        return true;
      });
  }

  function tgts(u, w, ctx) {
    var C = normCtx(ctx);
    return tgtsB(u, w, C).filter(function (x) {
      var t = x.t;
      if (t.loneOpRange != null && x.d > t.loneOpRange) return false;
      /* Universal Rules Updates v1.1: Stratagem-granted 12" untargetable effects become 18" */
      if (t.stratUntargetableRange != null && x.d > Math.max(18, t.stratUntargetableRange)) return false;
      var defFid = C.arm[t.p] && C.arm[t.p].f;
      var defHooks = getFactionHooks(defFid);
      if (defHooks && typeof defHooks.onTargetRangeCap === 'function') {
        var cap = defHooks.onTargetRangeCap(u, t, w, C);
        if (typeof cap === 'number' && x.d > cap) return false;
      }
      if (defHooks && typeof defHooks.canTarget === 'function') {
        if (!defHooks.canTarget(u, t, w, x.d, C)) return false;
      }
      if (defHooks && typeof defHooks.onTargetFilter === 'function') {
        if (!defHooks.onTargetFilter(u, t, w, x.d, C)) return false;
      }
      return true;
    });
  }

  /* ---- Movement, Charge, Disembark, Reserves & Stratagems ---- */

  function Mof(u, ctx) {
    var m = /M(\d+)/.exec((u && u.stats) || '');
    if (!m) return null;
    var C = normCtx(ctx);
    var mvMod = getMoveMod(u, C);
    var val = +m[1] +
      (mvMod.moveBonus || 0) -
      (mvMod.movePenalty || 0) -
      (brk(u) ? 2 : 0) -
      (isShaken(u, C) ? 2 : 0);
    return Math.max(1, val);
  }

  function maxMv(u, ctx) {
    if (!u || !u.mv) return 0;
    var C = normCtx(ctx);
    var base = Mof(u, C);
    if (base == null) return 0;
    var mvMod = getMoveMod(u, C);
    var advAdd = u.mv.type === 'Advance' ? (u.mv.adv || 0) + (mvMod.advanceBonus || 0) : 0;
    var skyPen = u.mv.sky && !/Hover/i.test(u.kw || '') ? 2 : 0;
    return Math.max(0, base + advAdd - skyPen);
  }

  function eng(u, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    return ((u && u.models) || []).some(function (m) {
      if (m.placed === false) return false;
      return C.all.some(function (o) {
        return o.p !== u.p && o.placed !== false && G.inER(m, o);
      });
    });
  }

  function engU(u, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    return C.units.filter(function (t) {
      return t.p !== u.p &&
        t.status === 'placed' &&
        (u.models || []).some(function (m) {
          return m.placed !== false && (t.models || []).some(function (o) {
            return o.placed !== false && G.inER(m, o);
          });
        });
    });
  }

  function hasM(x, ctx) {
    return WPof(x, ctx).some(function (w) { return w.t === 'm' && usable(w); });
  }

  function blockers(u, ctx) {
    var C = normCtx(ctx);
    var mvMod = getMoveMod(u, C);
    if (mvMod.moveThroughEnemies && C.phase === 'Movement') return [];
    if (/Fly/i.test((u && u.kw) || '')) return [];
    return C.units
      .filter(function (t) {
        if (t.p === u.p || t.status !== 'placed') return false;
        if (/Aircraft/i.test(t.kw || '')) return false;
        if (/Vehicle|Walker/.test(u.kw || '') && /Infantry/.test(t.kw || '')) return false;
        return true;
      })
      .reduce(function (acc, t) {
        (t.models || []).forEach(function (m) {
          if (m.placed !== false) acc.push(m);
        });
        return acc;
      }, []);
  }

  function moveCheck(ids, dx, dy, uu, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var u = uu || C.units.find(function (x) {
      return (x.models || []).some(function (m) { return m.id === ids[0]; });
    });
    if (!u || !u.mv) return 'Choose Normal Move or Advance for this unit first.';
    if (u.mv.locked) return 'This unit has already finished moving.';

    var mx = maxMv(u, C);
    var sky = !!u.mv.sky;
    var desp = !!u.mv.desperate;
    var bl = (sky || desp) ? [] : blockers(u, C);
    var kwEff = sky ? (u.kw + ' Fly') : (u.kw || '');
    var B = C.board;
    var T = C.terrain;

    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var m = (u.models || []).find(function (q) { return q.id === id; });
      if (!m) continue;
      var s = (u.mv.start && u.mv.start[id]) || { x: m.x, y: m.y, a: m.a };
      var n = { x: m.x + dx, y: m.y + dy };
      var movedM = Object.assign({}, m, n);
      var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);

      if (G.isR(m)) {
        if (!G.corners(movedM).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
          return m.n + ' would leave the board.';
        }
      } else if (n.x < rad || n.x > B.W - rad || n.y < rad || n.y > B.H - rad) {
        return m.n + ' would leave the board.';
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

      if (/Vehicle/.test(u.kw || '') && !sky && G.inRuin(movedM, T)) {
        return m.n + ' (a Vehicle) cannot end its move Inside a Ruin.';
      }

      if (C.all.some(function (o) { return o.placed !== false && ids.indexOf(o.id) < 0 && G.ovl(o, movedM); })) {
        return m.n + ' would overlap another model.';
      }

      if (u.mv.type === 'Fall Back' && C.all.some(function (o) { return o.p !== u.p && o.placed !== false && G.inER(o, movedM); })) {
        return m.n + ' must end outside 2" Engagement Range of every enemy to Fall Back.';
      }
      if ((u.mv.type === 'Normal' || u.mv.type === 'Advance') &&
          C.all.some(function (o) { return o.p !== u.p && o.placed !== false && G.inER(o, movedM); })) {
        return m.n + ' cannot end a Normal or Advance move within 2" Engagement Range of an enemy model.';
      }
    }
    return '';
  }

  function rotSweep(u, m, a0, nd, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var n = Math.max(1, Math.ceil(Math.abs(nd) / 5));
    var ownIds = new Set((u.models || []).map(function (z) { return z.id; }));

    for (var i = 1; i <= n; i++) {
      var ang = a0 + Math.sign(nd) * Math.min(Math.abs(nd), i * 5);
      var Q = Object.assign({}, m, { a: ((ang % 360) + 360) % 360 });
      var at = ' at ' + Math.round(Q.a) + '\u00b0 while rotating.';
      if (!G.corners(Q).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
        return m.n + ' would leave the board' + at;
      }
      if (G.hitW(Q, Q, Q, T)) return m.n + ' would clip a wall' + at;
      if (/Vehicle/.test(u.kw || '') && G.inRuin(Q, T)) {
        return m.n + ' (a Vehicle) would pass through a Ruin' + at;
      }
      if (C.all.some(function (o) { return o.placed !== false && !ownIds.has(o.id) && G.ovl(o, Q); })) {
        return m.n + ' would hit another model' + at;
      }
    }
    return '';
  }

  function pileErr(u, m, s, n, oth, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var foundO = s.tid ? C.all.find(function (z) { return z.id === s.tid; }) : null;
    var o = foundO || {
      x: s.tx != null ? s.tx : s.x,
      y: s.ty != null ? s.ty : s.y,
      n: s.tn || 'target',
      r: 1e-6
    };
    var d = G.dist(n, s);
    var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);

    if (d > 1e-9 && C.all.some(function (z) {
      return z.placed !== false && z.p !== u.p && G.ed(Object.assign({}, m, { x: s.x, y: s.y }), z) <= 1e-6;
    })) {
      return m.n + ' is in base-to-base contact with an enemy model and cannot move (12.03).';
    }
    if (d > 3 + 1e-9) return m.n + ' would move ' + d.toFixed(1) + ' Units; Pile In allows up to 3.';

    var movedM = Object.assign({}, m, n);
    if (G.isR(m)) {
      if (!G.corners(movedM).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
        return m.n + ' would leave the board.';
      }
    } else if (n.x < rad || n.x > B.W - rad || n.y < rad || n.y > B.H - rad) {
      return m.n + ' would leave the board.';
    }

    var shapeArg = G.isR(m) ? m : rad;
    if (G.hitW(s, n, shapeArg, T) && !/Infantry|Beast|Swarm|Mobile|Fly/i.test(u.kw || '')) {
      return m.n + ' cannot move through or end inside a wall.';
    }
    if (G.hitW(n, n, shapeArg, T)) return m.n + ' cannot end inside a wall.';

    var en = s.tid && foundO ? G.ed(movedM, foundO) : G.dist(n, o);
    if (d > 1e-9 && en > s.d0 - 1e-9) {
      var sl = s.tid && s.d0 <= G.ENGAGEMENT_RANGE + 1e-9 && d <= 1 + 1e-9 && en <= G.ENGAGEMENT_RANGE + 1e-9;
      if (!sl) {
        return m.n + ' must end closer to its closest enemy model (' + ((o && o.n) || 'target') +
          '), or slide up to 1 Unit staying within 2" Engagement Range.';
      }
    }

    if (/Vehicle/.test(u.kw || '') && G.inRuin(movedM, T)) {
      return m.n + ' (a Vehicle) cannot end Inside a Ruin.';
    }
    if ((oth || []).some(function (z) { return z.placed !== false && G.ovl(z, movedM); })) {
      return m.n + ' would overlap another model.';
    }
    if (blockers(u, C).some(function (z) { return G.blkSeg(s, n, m, z); })) {
      return m.n + ' cannot move through an enemy model.';
    }
    return '';
  }

  /* 11e Disembark Modes (18.04–18.07 & Universal Rules Updates v1.1) */
  function disMode11e(tr, combat, ctx, cargoUnit) {
    if (combat) return 'Combat Disembark';
    var mvd = !!(tr && tr.mv && (tr.mv.moved || tr.mv.type === 'Deep Strike' || tr.mv.type === 'Ingress'));
    var mvMod = getMoveMod(tr, ctx);
    var cargoMod = cargoUnit ? getMoveMod(cargoUnit, ctx) : null;
    var hasShock = !!(mvMod.shockDisembark || (cargoMod && cargoMod.shockDisembark));
    var hasAssault = !!(mvMod.assaultDisembark || (cargoMod && cargoMod.assaultDisembark));

    if (mvd && tr.mv && tr.mv.type === 'Advance' && hasShock) return 'Shock Disembark';
    if (mvd && tr.mv && tr.mv.type === 'Normal' && hasAssault) return 'Assault Disembark';
    if (mvd) return 'Rapid Disembark';
    return 'Tactical Disembark';
  }

  function disembarkWhy(x, y, c, tr, ctx, mode) {
    var G = geo();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var r = G.rOf ? G.rOf(c.models[0]) : (c.models[0].r || 0.7);
    var tm = tr.models[0];
    var md = mode || disMode11e(tr, false, C, c);
    var isCombat = md === 'Combat Disembark';
    var lim = isCombat ? 6 : 3;

    if (!(x >= r && x <= B.W - r && y >= r && y <= B.H - r)) return 'Off the board';
    if (G.hitW({ x: x, y: y }, { x: x, y: y }, r, T)) return 'Models cannot end inside a wall';
    if (G.hitW(G.hullPt(tm, x, y), { x: x, y: y }, 0, T)) {
      return 'A solid wall is between the Transport hull and this spot';
    }
    if (G.ed(tm, { x: x, y: y, r: r }) > lim + 1e-9) {
      return 'Models must be wholly within ' + lim + ' Units of the Transport hull (' + md + ')';
    }

    if (!isCombat) {
      if (C.all.some(function (o) { return o.placed !== false && o.p !== c.p && G.inER(o, { x: x, y: y, r: r }); })) {
        return 'Within Engagement Range of an enemy model (use Combat Disembark if boxed in)';
      }
    } else {
      var allowedIds = new Set(
        engU(tr, C).reduce(function (acc, eu) {
          (eu.models || []).forEach(function (em) { acc.push(em.id); });
          return acc;
        }, [])
      );
      if (C.all.some(function (o) {
        return o.placed !== false && o.p !== c.p && !allowedIds.has(o.id) && G.inER(o, { x: x, y: y, r: r });
      })) {
        return 'Combat Disembark may only engage enemy units the Transport is engaged with';
      }
    }

    if (C.all.some(function (o) { return o.placed !== false && G.ovl(o, { x: x, y: y, r: r }); })) {
      return 'Overlaps another model';
    }
    return '';
  }

  /* 11e Reserves & Deep Strike Ingress (20.04 & 24.09) */
  function resOk(x, y, u, ctx) {
    var G = geo();
    var M = maps();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var m0 = u.models[0];
    var r = G.rOf ? G.rOf(m0) : (m0.r || 0.7);
    var Q = G.isR(m0) ? Object.assign({}, m0, { x: x, y: y }) : null;
    var P = Q || { x: x, y: y };

    if (Q) {
      if (!G.corners(Q).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
        return 'Off the board';
      }
    } else if (x < r || x > B.W - r || y < r || y > B.H - r) {
      return 'Off the board';
    }

    if (G.hitW(P, P, Q || r, T)) return 'Cannot arrive inside a wall (Ruins)';
    if (Q && /Vehicle/.test(u.kw || '') && G.inRuin(Q, T)) return 'Vehicles cannot arrive Inside a Ruin';
    if (C.all.some(function (o) { return o.placed !== false && G.ovl(o, Q || { x: x, y: y, r: r }); })) {
      return 'Overlaps another model';
    }

    if (!hasDeepStrike11e(u) && !u.js) {
      var edgeOk = Q
        ? G.corners(Q).every(function (c) {
            return c.x <= 6 + 1e-9 || c.x >= B.W - 6 - 1e-9 || c.y <= 6 + 1e-9 || c.y >= B.H - 6 - 1e-9;
          })
        : (x + r <= 6 + 1e-9 || x - r >= B.W - 6 - 1e-9 || y + r <= 6 + 1e-9 || y - r >= B.H - 6 - 1e-9);
      if (!edgeOk) {
        return 'Strategic Reserves Ingress (20.04): must be wholly within 6" of a battlefield edge';
      }
      if (C.bt.round < 3 && M.inZone) {
        var inOpp = Q
          ? G.corners(Q).some(function (c) { return M.inZone(C.cfg.map, 1 - u.p, c.x, c.y, B); })
          : M.inZone(C.cfg.map, 1 - u.p, x, y, B);
        if (inOpp) {
          return 'Strategic Reserves (20.04): cannot arrive in opponent\u2019s deployment zone before Battle Round 3';
        }
      }
    }

    var ens = C.all.filter(function (o) { return o.placed !== false && o.p !== u.p; });
    var d = ens.length
      ? Math.min.apply(null, ens.map(function (o) { return G.ed(o, Q || { x: x, y: y, r: r }); }))
      : 999;
    if (d > 8 + 1e-9) return '';
    return (u.js ? 'Da Jump' : hasDeepStrike11e(u) ? 'Deep Strike (24.09)' : 'Ingress Move (20.04)') +
      ': must be more than 8" horizontally from all enemies (this spot is ' + d.toFixed(1) + '")';
  }

  /* 11e Deployment legality with Infiltrators (24.20) */
  function okPos11e(map, p, x, y, ctx, ignore, r, kw, S, u) {
    var G = geo();
    var M = maps();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var rad = r != null ? r : G.baseR('');
    if (!hasInfiltrators11e(u)) {
      return G.okPos(map, p, x, y, C.all, ignore, rad, kw, S, B, T);
    }
    var Q = G.isR(S) ? Object.assign({}, S, { x: x, y: y }) : null;
    var P = Q || { x: x, y: y };
    if (Q) {
      if (!G.corners(Q).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
        return 'Off the board';
      }
    } else if (x < rad || x > B.W - rad || y < rad || y > B.H - rad) {
      return 'Off the board';
    }
    if (G.hitW(P, P, Q || rad, T)) return 'Cannot deploy inside a wall (Ruins)';
    if (/Vehicle/.test(kw || '') && G.inRuin(P, T)) return 'Vehicles cannot deploy Inside a Ruin';
    if (M.inZone && M.inZone(map, 1 - p, x, y, B)) return 'Infiltrators cannot deploy inside opponent\u2019s deployment zone';
    var zr = M.zoneRect ? M.zoneRect(map, 1 - p, B) : [0, 0, 0, 0];
    var oppBox = { x0: zr[0], y0: zr[1], x1: zr[2], y1: zr[3] };
    var dZone = Q ? G.polyD(G.corners(Q), G.box(oppBox)) : Math.max(0, G.rD(oppBox, { x: x, y: y }) - rad);
    if (dZone <= 8 + 1e-9) return 'Infiltrators must deploy more than 8" from opponent\u2019s deployment zone (24.20)';
    if (C.all.some(function (m) { return m.placed !== false && m.p !== p && G.ed(m, Q || { x: x, y: y, r: rad }) <= 8 + 1e-9; })) {
      return 'Infiltrators must deploy more than 8" from all enemy models (24.20)';
    }
    if (C.all.some(function (m) { return m.placed !== false && m.id !== ignore && G.ovl(m, Q || { x: x, y: y, r: rad }); })) {
      return 'Overlaps another model';
    }
    return '';
  }

  function cantCh(u, ctx) {
    if (!u) return 'No unit';
    var C = normCtx(ctx);
    if (/Aircraft/i.test(u.kw || '')) return 'Aircraft cannot declare charges (23.04)';
    if (u.cd) return 'already declared a charge';
    if (eng(u, C)) return 'already In Combat';
    var mvMod = getMoveMod(u, C);
    if (u.mv) {
      if (u.mv.type === 'Fall Back' && !mvMod.canChargeAfterFallBack) return 'advanced or fell back';
      if (u.mv.type === 'Advance' && !mvMod.canChargeAfterAdvance) return 'advanced or fell back';
      if (u.mv.type === 'Shock Disembark' && !mvMod.canChargeAfterAdvance) {
        return 'cannot charge after Shock Disembark (18.07)';
      }
      if (['Disembarked', 'Rapid Disembark', 'Combat Disembark', 'Emergency Disembark'].indexOf(u.mv.type) >= 0) {
        return 'cannot charge after ' + u.mv.type;
      }
    }
    return '';
  }

  function chTargets(u, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var bl = blockers(u, C);
    var ownIds = new Set((u.models || []).map(function (q) { return q.id; }));
    var AL0 = C.all.filter(function (z) { return !ownIds.has(z.id); });

    return C.units
      .filter(function (t) {
        return t.p !== u.p &&
          t.status === 'placed' &&
          (t.models || []).length &&
          (!/Aircraft/i.test(t.kw || '') || /Fly/i.test(u.kw || ''));
      })
      .map(function (t) {
        var b = null;
        (u.models || []).forEach(function (m) {
          if (m.placed === false) return;
          (t.models || []).forEach(function (o) {
            if (o.placed === false) return;
            var e0 = G.er(m, o) - 0.05;
            if (G.dist(m, o) - e0 > 12.05) return;
            var pts = G.hullPts(m, o, u, AL0, B, T);
            for (var i = 0; i < pts.length; i++) {
              var f = G.findPath(m, pts[i], 12.05, m, bl, u.kw, B, T);
              if (f && (!b || f.len < b.len)) {
                b = { len: f.len, e: G.er(m, o), wp: f.pen || 0 };
              }
            }
          });
        });
        return b ? { t: t, d: Math.max(b.len - 0.05, 0) + b.e, e: b.e, wp: b.wp } : null;
      })
      .filter(function (x) { return x && x.d - x.e <= 12; });
  }

  function chargeMove(u, ts, mx, ctx) {
    var G = geo();
    var C = normCtx(ctx);
    var B = C.board;
    var T = C.terrain;
    var ownIds = new Set((u.models || []).map(function (m) { return m.id; }));
    var bl = blockers(u, C);
    var cur = {};
    var done = new Set();
    var TOL = 0.05;

    (u.models || []).forEach(function (m) {
      cur[m.id] = { x: m.x, y: m.y };
    });

    var baseOth = C.all.filter(function (o) { return o.placed !== false && !ownIds.has(o.id); });
    var oth = function (id) {
      return baseOth.concat(
        u.models
          .filter(function (q) { return q.id !== id; })
          .map(function (q) { return Object.assign({}, q, cur[q.id]); })
      );
    };

    var mvTo = function (m, p, ob) {
      var movedM = Object.assign({}, m, p);
      var rad = G.rOf ? G.rOf(m) : (m.r || 0.7);
      if (G.isR(m)) {
        if (!G.corners(movedM).every(function (c) { return c.x >= 0 && c.x <= B.W && c.y >= 0 && c.y <= B.H; })) {
          return null;
        }
      } else if (p.x < rad || p.x > B.W - rad || p.y < rad || p.y > B.H - rad) {
        return null;
      }
      if (ob.some(function (o) { return G.ovl(o, movedM); })) return null;
      if (/Vehicle/.test(u.kw || '') && G.inRuin(movedM, T)) return null;
      var s = cur[m.id];
      var f = G.findPath(s, p, mx + TOL + 2, m, bl, u.kw, B, T);
      if (!f) return null;
      return f.len <= mx + TOL + 1e-9 ? f : null;
    };

    var dT = function (m) {
      var best = 1e9;
      for (var i = 0; i < ts.length; i++) {
        var ms = ts[i].models || [];
        for (var j = 0; j < ms.length; j++) {
          var d = G.dist(m, ms[j]);
          if (d < best) best = d;
        }
      }
      return best;
    };
    var srt = u.models.slice().sort(function (a, b) { return dT(a) - dT(b); });

    for (var ti = 0; ti < ts.length; ti++) {
      var x = ts[ti];
      var alreadyEng = u.models.some(function (m) {
        return done.has(m.id) && (x.models || []).some(function (o) {
          return G.inER(Object.assign({}, m, cur[m.id]), o);
        });
      });
      if (alreadyEng) continue;
      var bs = null;
      srt
        .filter(function (m) { return !done.has(m.id); })
        .forEach(function (m) {
          var ob = oth(m.id);
          (x.models || []).forEach(function (o) {
            if (G.dist(cur[m.id], o) - (G.er(m, o) - 0.05) > mx + TOL + 1e-9) return;
            G.hullPts(m, o, u, ob, B, T).forEach(function (p) {
              var f = mvTo(m, p, ob);
              if (f && (!bs || f.len < bs.f.len)) bs = { m: m, p: p, f: f };
            });
          });
        });
      if (!bs) return null;
      cur[bs.m.id] = bs.p;
      done.add(bs.m.id);
    }

    var snap = JSON.stringify(cur);
    var d0 = new Set(done);
    var ok = false;
    var modes = [0, 1];

    for (var mi = 0; mi < modes.length; mi++) {
      var md = modes[mi];
      Object.assign(cur, JSON.parse(snap));
      var dn = new Set(d0);
      srt
        .filter(function (m) { return !d0.has(m.id); })
        .forEach(function (m) {
          var s = cur[m.id];
          var ob = oth(m.id);
          var tm = ts.reduce(function (acc, tx) { return acc.concat(tx.models || []); }, []);
          var sc = function (p) {
            return Math.min.apply(null, tm.map(function (o) { return G.dist(p, o); }));
          };
          var cands = [];
          if (!md) {
            tm.forEach(function (o) {
              if (G.dist(s, o) - (G.er(m, o) - 0.05) <= mx + TOL + 1e-9) {
                cands.push.apply(cands, G.hullPts(m, o, u, ob, B, T));
              }
            });
            var tg = tm.reduce(function (best, o) {
              return !best || G.dist(s, o) < G.dist(s, best) ? o : best;
            }, null);
            var d = (tg ? G.dist(s, tg) : 1) || 1;
            if (tg) {
              for (var step = Math.min(mx, d); step >= 0.25; step -= 0.25) {
                cands.push({
                  x: s.x + (tg.x - s.x) / d * step,
                  y: s.y + (tg.y - s.y) / d * step
                });
              }
            }
          } else {
            var mr = G.rOf ? G.rOf(m) : (m.r || 0.7);
            Array.from(dn).forEach(function (id) {
              var ld = cur[id];
              var refM = u.models.find(function (q) { return q.id === id; });
              var lr = G.rOf ? G.rOf(refM) : ((refM && refM.r) || 0.7);
              var d1 = mr + lr + 0.1;
              [d1, Math.max(d1, 1.9)].forEach(function (dd) {
                for (var a = 0; a < 360; a += 30) {
                  cands.push({
                    x: ld.x + Math.cos(a * Math.PI / 180) * dd,
                    y: ld.y + Math.sin(a * Math.PI / 180) * dd
                  });
                }
              });
            });
          }

          var bst = null;
          cands.forEach(function (p) {
            var f = mvTo(m, p, ob);
            if (f) {
              var v = sc(p);
              if (!bst || v < bst.v - 1e-9 || (Math.abs(v - bst.v) < 1e-9 && f.len < bst.f.len)) {
                bst = { p: p, v: v, f: f };
              }
            }
          });
          if (bst) {
            cur[m.id] = bst.p;
            dn.add(m.id);
          }
        });

      if (G.coh(u.models.map(function (m) { return Object.assign({}, m, cur[m.id]); })).ok) {
        ok = true;
        break;
      }
    }

    return ok
      ? u.models.map(function (m) { return { id: m.id, x: cur[m.id].x, y: cur[m.id].y, r: m.r }; })
      : null;
  }

  function stratKey(p, n, ctx) {
    var C = normCtx(ctx);
    return p + '|' + C.bt.round + '|' + C.bt.idx + '|' + C.bt.ph + '|' + n;
  }

  function stratUnitKey(p, id, ctx) {
    var C = normCtx(ctx);
    return p + '|' + C.bt.round + '|' + C.bt.idx + '|' + C.bt.ph + '|U|' + id;
  }

  function isPlayerFirstStratSig(fn) {
    var m = /^[^(]*\(\s*([^,\s)]+)/.exec(String(fn));
    if (!m) return false;
    return /^(p|pl|player|playerIdx|side)$/i.test(m[1]);
  }

  function stratCost11e(p, uid, base, ctx, stratName) {
    var C = normCtx(ctx);
    var cost = base != null ? base : 1;
    var u = typeof uid === 'string'
      ? C.units.find(function (x) { return x.id === uid; })
      : uid;
    if (!u || u.status !== 'placed') return cost;

    var fids = [];
    if (C.arm[p] && C.arm[p].f) fids.push(C.arm[p].f);
    if (C.arm[1 - p] && C.arm[1 - p].f && fids.indexOf(C.arm[1 - p].f) < 0) {
      fids.push(C.arm[1 - p].f);
    }

    var compatFnCtx = buildCompatCtx(C, true);
    for (var i = 0; i < fids.length; i++) {
      var h = getFactionHooks(fids[i]);
      if (h && typeof h.onStratCost === 'function') {
        if (isPlayerFirstStratSig(h.onStratCost)) {
          var delta = h.onStratCost(p, u, cost, compatFnCtx, stratName || null);
          if (typeof delta === 'number' && !isNaN(delta)) cost += delta;
        } else {
          var nextCost = h.onStratCost(u, stratName || null, cost, compatFnCtx);
          if (typeof nextCost === 'number' && !isNaN(nextCost)) cost = nextCost;
        }
      }
    }
    return Math.max(0, cost);
  }

  function canS(p, n, uid, ctx, allowBs) {
    var C = normCtx(ctx);
    if (C.su[stratKey(p, n, C)]) return false;
    if (uid) {
      var u = typeof uid === 'string'
        ? C.units.find(function (x) { return x.id === uid; })
        : uid;
      var id = u ? u.id : uid;
      if (C.su[stratUnitKey(p, id, C)]) return false;
      if (!allowBs && u && u.bs) return false;
    }
    return true;
  }

  function quarters(ctx) {
    var C = normCtx(ctx);
    var halfW = C.board.W / 2;
    var halfH = C.board.H / 2;
    var q = new Set();
    C.units
      .filter(function (u) {
        return u.p === C.ap && u.status === 'placed' && !u.bs && (u.models || []).length;
      })
      .forEach(function (u) {
        var k = new Set(
          u.models.map(function (m) { return (m.x < halfW ? 0 : 1) + (m.y < halfH ? 0 : 2); })
        );
        if (k.size === 1) q.add(Array.from(k)[0]);
      });
    return q.size;
  }

  function secRows(ctx) {
    var C = normCtx(ctx);
    var E = C.ev.filter(function (e) { return e.o === 1 - C.ap; });
    var ass = E.some(function (e) { return /Character|Epic Hero/.test(e.kw || '') && e.j === 0; });
    var bd = E.filter(function (e) { return /Vehicle|Walker/.test(e.kw || '') && e.dead; });
    var bdp = bd.reduce(function (s, e) { return s + (e.w >= 10 ? 4 : 2); }, 0);
    var q = quarters(C);
    var cl = C.units.some(function (u) { return u.p === C.ap && u.cl && u.status === 'placed'; });

    return [
      {
        k: 'a',
        n: 'Assassinate',
        v: '4 VP',
        vp: ass ? 4 : 0,
        d: ass ? 'An enemy Character or Epic Hero was destroyed this turn.' : 'No enemy Character or Epic Hero destroyed this turn.'
      },
      {
        k: 'b',
        n: 'Bring It Down',
        v: '2 VP each, 4 if 10+ Wounds',
        vp: bdp,
        d: bd.length ? bd.length + ' enemy Vehicle/Walker destroyed this turn.' : 'No enemy Vehicle or Walker destroyed this turn.'
      },
      {
        k: 'c',
        n: 'Engage on All Fronts',
        v: '3 VP',
        vp: q >= 3 ? 3 : 0,
        d: q + ' table quarter' + (q === 1 ? '' : 's') + ' held by a non-Battleshocked unit (needs 3).'
      },
      {
        k: 'd',
        n: 'Cleanse',
        v: '3 VP',
        vp: cl ? 3 : 0,
        d: cl ? 'A unit gave up shooting to Cleanse an Objective.' : 'No unit cleansed in the Shooting Phase.'
      }
    ];
  }

  function rv(x, ml) {
    if (!x || !x.ldr || !ml.length) return Object.assign({}, x, { models: ml });
    var L = ml.filter(function (m) { return m.ld; }).length;
    var B = ml.length - L;
    if (!L) {
      return Object.assign({}, x, {
        models: ml,
        kw: x.bgk,
        ldr: null,
        ldk: null,
        bgk: null,
        wps: (x.wps || []).filter(function (w) { return w.own !== 'ld'; }).map(function (w) {
          var copy = Object.assign({}, w);
          delete copy.own;
          return copy;
        }),
        n: x.n - x.ln
      });
    }
    if (!B) {
      return Object.assign({}, x, {
        models: ml.map(function (m) { return Object.assign({}, m, { ld: false }); }),
        name: x.ldr,
        label: x.llab,
        kw: x.ldk,
        stats: x.lst,
        ldr: null,
        ldk: null,
        bgk: null,
        wps: (x.wps || []).filter(function (w) { return w.own === 'ld'; }).map(function (w) {
          var copy = Object.assign({}, w);
          delete copy.own;
          return copy;
        }),
        n: x.ln
      });
    }
    return Object.assign({}, x, { models: ml });
  }

  /* ---- Attach to global.WH.rules ---- */

  WH.rules = Object.assign(WH.rules || {}, {
    PHASES: PHASES,
    normCtx: normCtx,
    tNo: tNo,
    getFactionHooks: getFactionHooks,
    getMoveMod: getMoveMod,
    fst: fst,
    hasDeepStrike11e: hasDeepStrike11e,
    hasInfiltrators11e: hasInfiltrators11e,
    isShaken: isShaken,
    edU: edU,
    fnpOf: fnpOf,
    rv: rv,

    // Stat parsers & dice helpers
    rx: rx,
    avg: avg,
    p6: p6,
    r6: r6,
    wnf: wnf,
    Wof: Wof,
    Tn: Tn,
    Tof: Tn,
    Svn: Svn,
    Ldn: Ldn,
    ocKw: ocKw,
    ocU0: ocU0,
    ocU: ocU,
    hasO: hasO,
    half: half,
    strength: strength,
    brk: brk,
    mulA: mulA,
    WPb: WPb,
    fdWeapons: fdWeapons,
    WPof: WPof,
    armed: armed,
    usable: usable,
    chain: chain,
    shuf: shuf,
    drawUp: drawUp,

    // Attack & damage pipeline
    hitOk: hitOk,
    wndOk: wndOk,
    clampA: clampA,
    calcAtk: calcAtk,
    expA: expA,
    expDmg: expDmg,
    seq: seq,
    resolveHazardRolls11e: resolveHazardRolls11e,
    applyDamagePackets11e: applyDamagePackets11e,
    cant: cant,
    tgtsB: tgtsB,
    tgts: tgts,

    // Movement, Charge, Disembark, Reserves & Stratagems
    Mof: Mof,
    maxMv: maxMv,
    eng: eng,
    engU: engU,
    hasM: hasM,
    blockers: blockers,
    moveCheck: moveCheck,
    rotSweep: rotSweep,
    pileErr: pileErr,
    disMode11e: disMode11e,
    disembarkWhy: disembarkWhy,
    resOk: resOk,
    okPos11e: okPos11e,
    cantCh: cantCh,
    chTargets: chTargets,
    chargeMove: chargeMove,
    stratKey: stratKey,
    stratUnitKey: stratUnitKey,
    stratCost11e: stratCost11e,
    canS: canS,
    secRows: secRows,
    quarters: quarters
  });

  if (!WH.rulesExtensions) {
    WH.rulesExtensions = WH.rules;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
