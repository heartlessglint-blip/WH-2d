// js/ui/battle-panels.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);
  var PHASES = ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of Turn'];

  /* ---- Shared Accessors (Delegates to WH.ui.shared, WH.rules & WH.ai) ---- */

  function S() { return WH.ui.shared || {}; }
  function AI() { return WH.ai || {}; }

  function unpack(params) {
    return S().unpack ? S().unpack(params) : { state: (params && params.state) || {}, ctx: (params && params.ctx) || {}, actions: (params && params.actions) || {} };
  }

  function tag(p) { return S().tag ? S().tag(p) : html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`; }
  function pn(p, ai) { return S().pn ? S().pn(p, ai) : ('PLAYER ' + (p ? 'B' : 'A') + (ai ? (p ? ' (AI)' : ' (YOU)') : '')); }
  function badge(p, t, ai) { return S().badge ? S().badge(p, t, ai) : html`<div className=${'badge b' + p}>${pn(p, ai)} ROLLING${t ? ': ' + t : ''}</div>`; }
  function pl(p) { return S().pl ? S().pl(p) : ('Player ' + (p ? 'B' : 'A')); }
  function hvProps(actions, d, k) { return S().hvProps ? S().hvProps(actions, d, k) : (actions && typeof actions.hv === 'function' ? (actions.hv(d, k) || {}) : {}); }
  function noteEl(state) { return state.msg ? html`<p className="sans" style=${{ fontSize: 13 }}>${state.msg}</p>` : null; }
  function getOrdTable() { return S().getOrdTable ? S().getOrdTable() : ((WH.data && WH.data.ORD) || {}); }
  function getKtTable() { return S().getKtTable ? S().getKtTable() : ((WH.data && WH.data.KT) || {}); }
  function hasDet(armSide, detName) {
    if (!armSide || !detName) return false;
    if (S().hasDet && S().hasDet(armSide, detName)) return true;
    var want = String(detName).trim().toLowerCase();
    if (Array.isArray(armSide.dets)) {
      return armSide.dets.some(function (d) { return String(d || '').trim().toLowerCase() === want; });
    }
    if (typeof armSide.det === 'string') {
      return armSide.det.trim().toLowerCase() === want;
    }
    return false;
  }
  function normTerrain(ctx) { return S().normTerrain ? S().normTerrain(ctx) : ((ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [], tunnel: [] }); }
  function getAllModels(ctx, units) { return S().getAllModels ? S().getAllModels(ctx, units) : ((ctx && ctx.all) || []); }
  function canUnitEmbark(u, tr, ctx) { return S().canUnitEmbark ? S().canUnitEmbark(u, tr, ctx) : !!(u && tr && /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '')); }
  function isSmChapter(fid) {
    if (!fid) return false;
    return fid === 'spacemarines' || !!(WH.smCombined && typeof WH.smCombined.isChapter === 'function' && WH.smCombined.isChapter(fid));
  }
  function isSororitasFid(fid) { return /^(sororitas|adeptasororitas|adepta_sororitas|sisters)$/i.test(String(fid || '')); }
  function isAdmechFid(fid) { return /^(admech|adeptusmechanicus|adeptus_mechanicus)$/i.test(String(fid || '')); }
  function isNecronsFid(fid) { return /^necrons$/i.test(String(fid || '')); }
  function isThousandSonsFid(fid) { return /^(thousandsons|thousand_sons)$/i.test(String(fid || '')); }
  function isEmperorsChildrenFid(fid) { return /^(emperorschildren|emperors_children)$/i.test(String(fid || '')); }
  function isIgFid(fid) { return /^(ig|astramilitarum|astra_militarum)$/i.test(String(fid || '')); }
  function transportSlotsForUnit(cargoU, trU, ctx) {
    if (!cargoU) return 0;
    var R = WH.rules || {};
    if (typeof R.transportSlots11e === 'function') return R.transportSlots11e(cargoU, trU, ctx);
    if (WH.smCombined && typeof WH.smCombined.transportSlotsFor === 'function' &&
        (/\bAdeptus Astartes\b/i.test(cargoU.kw || '') || (trU && /\bAdeptus Astartes\b/i.test(trU.kw || '')))) {
      return WH.smCombined.transportSlotsFor(cargoU, trU);
    }
    return (cargoU.models || []).length || cargoU.n || 1;
  }

  function getBT(state, ctx) { return (ctx && ctx.bt) || (state && state.bt) || { round: 1, idx: 0, ph: 0 }; }
  function getPhase(state, ctx) { return (ctx && ctx.phase) || PHASES[getBT(state, ctx).ph] || 'Command'; }
  function getAP(state, ctx) {
    if (ctx && ctx.ap != null) return ctx.ap;
    if (state && state.ap != null) return state.ap;
    var bt = getBT(state, ctx), roll = (state && state.roll) || {}, firstRoll = (state && state.firstRoll) || {};
    var first = firstRoll.win != null ? firstRoll.win : (roll.win || 0);
    return bt.idx === 0 ? first : 1 - first;
  }
  function getTNo(state, ctx) {
    var R = WH.rules || {};
    if (R.tNo) return R.tNo(ctx);
    var bt = getBT(state, ctx);
    return (bt.round - 1) * 2 + bt.idx;
  }
  function eKey(state, ctx) { var bt = getBT(state, ctx); return bt.round + '-' + bt.idx + '-' + bt.ph; }
  function empOn(u, state, ctx) { return !!(u && u.emp === eKey(state, ctx)); }
  function cRange(state, ctx) { var r = getBT(state, ctx).round; return r < 2 ? 3 : r < 3 ? 6 : 9; }

  function isAfflicted(t, state, ctx, actions) {
    if (actions && typeof actions.isAfflicted === 'function') return actions.isAfflicted(t);
    var R = WH.rules || {};
    var h = R.getFactionHooks ? R.getFactionHooks('deathguard') : null;
    if (h && typeof h.isAfflicted === 'function' && AI().mkFactionHookCtx) {
      return !!h.isAfflicted(t, AI().mkFactionHookCtx(ctx));
    }
    return false;
  }

  function ctrlOf(state, ctx, actions) {
    if (actions && typeof actions.ctrl === 'function') return actions.ctrl();
    if (AI().ctrlOf) return AI().ctrlOf(ctx);
    return normTerrain(ctx).obj.map(function () { return { oc: [0, 0], det: [[], []], h: null, sticky: false }; });
  }

  function lordOnBoard(p, units, arm) {
    var R = WH.rules || {};
    if (R.hasBonusCommandCp11e) return R.hasBonusCommandCp11e(p, units, arm);
    return (units || []).some(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).some(function (m) {
        return m.n === 'Lord Solar Leontus' || m.n === 'Trajann Valoris' || m.n === 'The Swarmlord';
      });
    });
  }

  function hasU(u, n) { return AI().hasU ? AI().hasU(u, n) : !!(u && (u.name === n || u.ldr === n)); }
  function bgStartOf(u) { return AI().bgStartOf ? AI().bgStartOf(u) : (u.n - (u.ln || 0)); }
  function bgAliveOf(u) { return AI().bgAliveOf ? AI().bgAliveOf(u) : (u.models || []).filter(function (m) { return !m.ld; }).length; }
  function dmgOf(v) { return AI().dmgOf ? AI().dmgOf(v) : 0; }
  function nearOf(x, pred, ctx) { return AI().nearOf ? AI().nearOf(x, pred, ctx) : []; }
  function visT(u, r, ctx) { return AI().visT ? AI().visT(u, r, ctx) : []; }
  function fst(x, state, ctx) { return AI().fst ? AI().fst(x, ctx) : !!(WH.rules && WH.rules.fst ? WH.rules.fst(x, ctx) : (x && x.chg)); }

  var _unitsWeakCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function getUnitsBucket(units) {
    if (!_unitsWeakCache || !Array.isArray(units)) return null;
    var b = _unitsWeakCache.get(units);
    if (!b) {
      b = { fs: {}, ch: {}, sh: {}, st: {} };
      _unitsWeakCache.set(units, b);
    }
    return b;
  }

  var _refreshFlip = false;
  function forcePanelRefresh(state, ctx, actions, note) {
    var units = (ctx && ctx.units) || (state && state.units) || null;
    if (_unitsWeakCache && units && _unitsWeakCache.has(units)) {
      _unitsWeakCache.delete(units);
    }
    if (actions && typeof actions.say === 'function' && note) {
      actions.say(note);
    }
    if (actions && typeof actions.setMsg === 'function') {
      _refreshFlip = !_refreshFlip;
      var base = note != null ? String(note) : ((state && state.msg) || 'Updated.');
      base = base.replace(/\u200b+$/, '');
      var out = (state && state.msg === base) ? (base + '\u200b') : (_refreshFlip ? base : (base + '\u200b'));
      actions.setMsg(out);
    }
  }

  function syncArmPatch(state, ctx, pIdx, patchObj) {
    var sArm = state && state.arm && state.arm[pIdx];
    var cArm = ctx && ctx.arm && ctx.arm[pIdx];
    if (sArm) Object.assign(sArm, patchObj);
    if (cArm && cArm !== sArm) Object.assign(cArm, patchObj);
    return cArm || sArm || {};
  }

  function gainCpFallback(plIdx, amount, state, ctx, actions) {
    var amt = Math.max(0, amount | 0);
    if (!amt) return;
    if (actions && typeof actions.gainCp === 'function') {
      actions.gainCp(plIdx, amt);
      return;
    }
    if (actions && typeof actions.setCp === 'function') {
      actions.setCp(function (prev) {
        var next = Array.isArray(prev) ? prev.slice() : [0, 0];
        next[plIdx] = (next[plIdx] || 0) + amt;
        return next;
      });
    }
    if (state && Array.isArray(state.cp)) state.cp[plIdx] = (state.cp[plIdx] || 0) + amt;
    if (ctx && Array.isArray(ctx.cp) && ctx.cp !== (state && state.cp)) {
      ctx.cp[plIdx] = (ctx.cp[plIdx] || 0) + amt;
    }
  }

  function markWeDpDiscountIfUsed(u, state, ctx) {
    if (!u) return;
    var R = WH.rules || {};
    var arm = (ctx && ctx.arm) || (state && state.arm) || [];
    var side = arm[u.p];
    var bt = getBT(state, ctx);
    if (!side) return;
    if (side.f === 'imperialknights' && u.name === 'Canis Rex') {
      var curT0 = getTNo(state, ctx);
      if (u.freebladeTurn !== curT0) u.freebladeTurn = curT0;
      return;
    }
    if (side.f === 'votann') {
      var unitsLov = (ctx && ctx.units) || (state && state.units) || [];
      if (side.utharGrimRound !== bt.round) {
        var nearUthar = unitsLov.some(function (z) {
          return z && z.p === u.p && z.status === 'placed' && z.name === '\u00dbthar the Destined' &&
            (z.id === u.id || (R.edU && R.edU(u, z, ctx) <= 12 + 1e-9));
        });
        if (nearUthar) syncArmPatch(state, ctx, u.p, { utharGrimRound: bt.round });
      }
      return;
    }
    if (side.f !== 'worldeaters' || /\bBlood Legions\b/i.test(u.kw || '') || side.dpSlaughterRound === bt.round) return;
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var nearDp = units.some(function (z) {
      return z && z.p === u.p && z.status === 'placed' && z.name === 'Daemon Prince of Khorne' &&
        (z.id === u.id || (R.edU && R.edU(u, z, ctx) <= 12 + 1e-9));
    });
    if (nearDp) syncArmPatch(state, ctx, u.p, { dpSlaughterRound: bt.round });
  }

  function spendStratFallback(plIdx, code, uid, cost, state, ctx, actions) {
    var R = WH.rules || {};
    var cNum = Math.max(0, cost | 0);
    if (cNum > 0) {
      if (actions && typeof actions.spendCp === 'function') {
        actions.spendCp(plIdx, cNum);
      } else {
        if (state && Array.isArray(state.cp)) state.cp[plIdx] = Math.max(0, (state.cp[plIdx] || 0) - cNum);
        if (ctx && Array.isArray(ctx.cp) && ctx.cp !== (state && state.cp)) {
          ctx.cp[plIdx] = Math.max(0, (ctx.cp[plIdx] || 0) - cNum);
        }
      }
    }
    if (actions && typeof actions.useS === 'function') {
      actions.useS(plIdx, code, uid);
    } else {
      var sk = R.stratKey ? R.stratKey(plIdx, code, ctx) : (plIdx + '|' + code);
      var uk = uid && R.stratUnitKey ? R.stratUnitKey(plIdx, uid, ctx) : null;
      if (state && state.su) { state.su[sk] = true; if (uk) state.su[uk] = true; }
      if (ctx && ctx.su && ctx.su !== (state && state.su)) { ctx.su[sk] = true; if (uk) ctx.su[uk] = true; }
    }
  }

  function execGoToGround(t, cost, state, ctx, actions) {
    if (!t) return;
    markWeDpDiscountIfUsed(t, state, ctx);
    if (actions && typeof actions.goToGround === 'function') {
      actions.goToGround(t);
      return;
    }
    t.gg = true;
    spendStratFallback(t.p, 'gg', t.id, cost, state, ctx, actions);
    if (state && state.cb && actions && typeof actions.setCb === 'function') {
      actions.setCb(Object.assign({}, state.cb));
    }
    forcePanelRefresh(state, ctx, actions, pl(t.p) + ' spends ' + cost + ' CP: Go to Ground on ' + t.label + ' (+Benefit of Cover & 6+ Invulnerable Save)!');
  }

  function execRerollCharge11e(chgU, cgFlow, isFree, cost, state, ctx, actions) {
    if (!chgU || !cgFlow) return;
    if (!isFree) markWeDpDiscountIfUsed(chgU, state, ctx);
    if (!isFree && actions && typeof actions.rerollCharge11e === 'function') {
      actions.rerollCharge11e();
      return;
    }
    var R = WH.rules || {};
    var newA = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
    var newB = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
    var calc = R.computeChargeMaxDist11e
      ? R.computeChargeMaxDist11e(chgU, newA, newB, { sky: !!cgFlow.sky, heroicMode: cgFlow.heroicMode }, ctx)
      : { maxDist: newA + newB, bonus: 0 };
    var elig = (newA === 1 && newB === 1 && (calc.bonus || 0) <= 0)
      ? []
      : (R.eligibleChargeTargets11e ? R.eligibleChargeTargets11e(chgU, calc.maxDist, ctx, { heroicMode: cgFlow.heroicMode }) : []);
    var eligIds = elig.map(function (e) { return e.t.id; });
    var prevRes = cgFlow.res || {};
    cgFlow.res = Object.assign({}, prevRes, {
      a: newA,
      b: newB,
      rr: isFree ? !!prevRes.rr : true,
      freeRr: isFree ? true : !!prevRes.freeRr
    });
    cgFlow.maxDist = calc.maxDist;
    cgFlow.eligibleTids = eligIds;
    cgFlow.tids = eligIds.length === 1
      ? [eligIds[0]]
      : (cgFlow.tids || []).filter(function (id) { return eligIds.indexOf(id) >= 0; });
    if (!isFree) spendStratFallback(chgU.p, 'rr', chgU.id, cost, state, ctx, actions);
    forcePanelRefresh(
      state,
      ctx,
      actions,
      pl(chgU.p) + (isFree ? ' uses Free Charge Re-Roll' : (' spends ' + cost + ' CP on Command Re-Roll')) +
      ' for ' + chgU.label + ': rolled ' + newA + ' + ' + newB + ' \u2192 Max Distance ' + calc.maxDist + '".'
    );
  }

  /* ---- Self-Contained 11e World Eaters Blessings & Blood Tithe Helpers ---- */

  var WE_BLESSINGS_DEF = {
    unbridled_bloodlust: {
      id: 'unbridled_bloodlust',
      name: 'Unbridled Bloodlust',
      costLabel: 'Double 1+',
      minDouble: 1,
      minTriple: 1,
      desc: '+1 to Charge rolls.'
    },
    rage_fuelled_invigoration: {
      id: 'rage_fuelled_invigoration',
      name: 'Rage-fuelled Invigoration',
      costLabel: 'Double 2+',
      minDouble: 2,
      minTriple: 1,
      desc: '6" Pile-in & Consolidation moves.'
    },
    total_carnage: {
      id: 'total_carnage',
      name: 'Total Carnage',
      costLabel: 'Double 3+',
      minDouble: 3,
      minTriple: 1,
      desc: '4+ fight on death in melee.'
    },
    martial_excellence: {
      id: 'martial_excellence',
      name: 'Martial Excellence',
      costLabel: 'Double 4+ / Triple 1+',
      minDouble: 4,
      minTriple: 1,
      desc: 'Melee [SUSTAINED HITS 1].'
    },
    warp_blades: {
      id: 'warp_blades',
      name: 'Warp Blades',
      costLabel: 'Double 5+ / Triple 2+',
      minDouble: 5,
      minTriple: 2,
      desc: 'Melee [LETHAL HITS].'
    },
    decapitating_strikes: {
      id: 'decapitating_strikes',
      name: 'Decapitating Strikes',
      costLabel: 'Double 6+ / Triple 3+',
      minDouble: 6,
      minTriple: 3,
      desc: 'Melee [DEVASTATING WOUNDS] vs Infantry.'
    }
  };

  var WE_BTP_TABLE = [
    ['enraged_abjuration', 2, 'Enraged Abjuration', '5+ Feel No Pain vs Psychic Attacks & Mortal Wounds'],
    ['daemonic_rage', 3, 'Daemonic Rage', 'Blood Legions melee weapons gain [LANCE]'],
    ['boon_of_blood', 4, 'Boon of Blood', 'Blood Legions gain 4+ Invulnerable Save'],
    ['might_of_khorne', 5, 'Might of Khorne', 'Blood Legions benefit from Blessings of Khorne']
  ];

  function weGetTable(weHooks) {
    return (weHooks && weHooks.BLESSINGS_TABLE && Object.keys(weHooks.BLESSINGS_TABLE).length)
      ? weHooks.BLESSINGS_TABLE
      : WE_BLESSINGS_DEF;
  }

  function weGetDiceCount(pIdx, units, weHooks, ctx) {
    if (weHooks && typeof weHooks.getBlessingDiceCount === 'function') {
      return weHooks.getBlessingDiceCount(pIdx, ctx);
    }
    var extra = (units || []).filter(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && u.name === 'Khorne Lord of Skulls';
    }).length;
    return 8 + extra;
  }

  function weRollDice(cnt, weHooks) {
    if (weHooks && typeof weHooks.rollBlessingsDice === 'function') {
      return weHooks.rollBlessingsDice(cnt);
    }
    var out = [];
    for (var i = 0; i < (cnt || 8); i++) out.push(1 + Math.floor(Math.random() * 6));
    return out;
  }

  function weCanAllocate(dice, keys, weHooks) {
    if (weHooks && typeof weHooks.canAllocateBlessings === 'function') {
      return weHooks.canAllocateBlessings(dice, keys);
    }
    var list = (keys || []).filter(Boolean);
    if (!list.length) return true;
    if (list.length > 2 || new Set(list).size !== list.length) return false;
    var counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    (dice || []).forEach(function (d) { if (counts[d] != null) counts[d]++; });
    var tbl = WE_BLESSINGS_DEF;

    function waysFor(k) {
      var spec = tbl[k];
      if (!spec) return [];
      var w = [];
      for (var f = 6; f >= 1; f--) {
        if (spec.minDouble != null && f >= spec.minDouble && counts[f] >= 2) w.push({ face: f, n: 2 });
        if (spec.minTriple != null && f >= spec.minTriple && counts[f] >= 3) w.push({ face: f, n: 3 });
      }
      return w;
    }

    function bt(idx) {
      if (idx >= list.length) return true;
      var ways = waysFor(list[idx]);
      for (var i = 0; i < ways.length; i++) {
        counts[ways[i].face] -= ways[i].n;
        if (bt(idx + 1)) { counts[ways[i].face] += ways[i].n; return true; }
        counts[ways[i].face] += ways[i].n;
      }
      return false;
    }
    return bt(0);
  }

  function wePickBest(dice, round, weHooks) {
    if (weHooks && typeof weHooks.pickBestBlessingsFromDice === 'function') {
      return weHooks.pickBestBlessingsFromDice(dice, round);
    }
    var prio = (round || 1) <= 2
      ? ['unbridled_bloodlust', 'warp_blades', 'martial_excellence', 'rage_fuelled_invigoration', 'decapitating_strikes', 'total_carnage']
      : ['warp_blades', 'martial_excellence', 'decapitating_strikes', 'rage_fuelled_invigoration', 'total_carnage', 'unbridled_bloodlust'];
    for (var i = 0; i < prio.length; i++) {
      for (var j = i + 1; j < prio.length; j++) {
        if (weCanAllocate(dice, [prio[i], prio[j]], null)) {
          var o2 = {}; o2[prio[i]] = true; o2[prio[j]] = true; return o2;
        }
      }
    }
    for (var m = 0; m < prio.length; m++) {
      if (weCanAllocate(dice, [prio[m]], null)) {
        var o1 = {}; o1[prio[m]] = true; return o1;
      }
    }
    return {};
  }

  function wePendingKillsFor(pIdx, sideWe, units) {
    if (!sideWe || sideWe.f !== 'worldeaters' || !hasDet(sideWe, 'Khorne Daemonkin')) return [];
    var rolled = sideWe.btpRolledKills || {};
    return (units || []).filter(function (eu) {
      return eu && eu.p !== pIdx && (eu.status === 'destroyed' || !(eu.models && eu.models.length)) && !rolled[eu.id];
    });
  }

  /* ---- Self-Contained 11e Imperial Knights & Chaos Knights Helpers ---- */

  var IK_DEEDS_DEF = {
    lay_low_tyrant: {
      id: 'lay_low_tyrant',
      name: 'Lay Low the Tyrant',
      desc: 'Select 1 enemy Character; fulfilled when that Character is destroyed (+2 CP & Honoured).'
    },
    reclaim_realm: {
      id: 'reclaim_realm',
      name: 'Reclaim the Realm',
      desc: 'Fulfilled at the end of opponent\u2019s turn if you control more Objectives than opponent (+2 CP & Honoured).'
    },
    reap_tally: {
      id: 'reap_tally',
      name: 'Reap a Great Tally',
      desc: 'Fulfilled at end of battle round if enemy units destroyed exceed the battle round number (+2 CP & Honoured).'
    }
  };

  var IK_QUALITIES_DEF = {
    martial_valour: {
      id: 'martial_valour',
      name: 'Martial Valour',
      desc: 'Re-roll Hit rolls of 1 and Wound rolls of 1 in shooting and melee.'
    },
    eager_challenge: {
      id: 'eager_challenge',
      name: 'Eager for the Challenge',
      desc: '+2" Move and +1 to Advance and Charge rolls.'
    },
    unsullied_legacy: {
      id: 'unsullied_legacy',
      name: 'Unsullied Legacy',
      desc: '+2 Objective Control and improve Leadership by 1.'
    }
  };

  var IK_BONDSMAN_DEF = {
    'Knight Paladin': { id: 'paladin', label: "Paladin's Duty ([Lethal Hits] & melee [Lance])" },
    'Knight Errant': { id: 'errant', label: "Errant's Duty ([Assault] & Charge after Advance)" },
    'Knight Crusader': { id: 'crusader', label: "Crusader's Duty (+1 to ranged Hit rolls)" },
    'Knight Gallant': { id: 'gallant', label: "Gallant's Duty (re-roll Charge & melee Hit rolls)" },
    'Knight Warden': { id: 'warden', label: "Warden's Duty (-1 incoming Damage, min 1)" },
    'Knight Preceptor': { id: 'preceptor', label: "Preceptor's Duty (re-roll melee Wound 1s / all vs Character)" },
    'Knight Defender': { id: 'defender', label: "Defender's Duty (-1 incoming Damage, min 1)" }
  };

  var CK_DREAD_DEF = {
    darkness: { id: 'darkness', name: 'Darkness', desc: 'Chaos Knights models have Stealth (Benefit of Cover vs ranged).' },
    doom: { id: 'doom', name: 'Doom', desc: '+1 to Wound rolls against Battle-shocked targets.' },
    despair: { id: 'despair', name: 'Despair (Aura)', desc: 'Additional -1 Ld within Dread Aura (-2 Ld total with Deathly Terror).' },
    dismay: { id: 'dismay', name: 'Dismay (Aura)', desc: 'Enemies Below Starting Strength within Dread Aura test Battle-shock.' },
    delirium: { id: 'delirium', name: 'Delirium (Aura)', desc: 'Enemies Below Half-strength within Dread Aura take D3 MW on failed BS.' },
    dominion: { id: 'dominion', name: 'Dominion', desc: '+3" range to Chaos Knights Aura abilities (9" \u2192 12").' }
  };

  var CK_MALEFIC_MODES = [
    ['diabolic_lh', 'Diabolic Power: [Lethal Hits]'],
    ['diabolic_sh', 'Diabolic Power: [Sustained Hits 1]'],
    ['hunger', 'Unholy Hunger: +3" Move'],
    ['fortitude', 'Unnatural Fortitude: 5++ Invuln & 6+ FNP']
  ];

  function ikCheckDeedReady(pIdx, sideIk, units, bt, state, ctx, actions) {
    if (!sideIk || sideIk.f !== 'imperialknights' || sideIk.ikHonoured) return { ready: false, reason: '' };
    var deed = sideIk.ikDeed || 'lay_low_tyrant';
    var enemies = (units || []).filter(function (u) { return u && u.p !== pIdx; });
    if (deed === 'lay_low_tyrant') {
      var chars = enemies.filter(function (u) { return /Character/i.test(u.kw || '') || !!u.ldr; });
      var chosen = sideIk.ikTyrantId
        ? enemies.find(function (u) { return u.id === sideIk.ikTyrantId; })
        : chars[0];
      if (chosen && (chosen.status === 'destroyed' || !(chosen.models && chosen.models.length))) {
        return { ready: true, reason: chosen.label + ' has been slain!' };
      }
      if (!chars.length && enemies.some(function (u) { return u.status === 'destroyed' || !(u.models && u.models.length); })) {
        return { ready: true, reason: 'Enemy leader slain!' };
      }
      return { ready: false, reason: chosen ? ('Target: ' + chosen.label) : 'Destroy enemy Character' };
    }
    if (deed === 'reclaim_realm') {
      var cc = ctrlOf(state, ctx, actions);
      var myCnt = cc.filter(function (o) { return o && o.h === pIdx; }).length;
      var opCnt = cc.filter(function (o) { return o && o.h === (1 - pIdx); }).length;
      if (myCnt > opCnt) return { ready: true, reason: 'Controlling ' + myCnt + ' vs ' + opCnt + ' Objectives!' };
      return { ready: false, reason: 'Objectives: ' + myCnt + ' vs ' + opCnt };
    }
    if (deed === 'reap_tally') {
      var deadCnt = enemies.filter(function (u) { return u.status === 'destroyed' || !(u.models && u.models.length); }).length;
      if (deadCnt > (bt.round || 1)) return { ready: true, reason: deadCnt + ' enemy units destroyed (> Round ' + (bt.round || 1) + ')!' };
      return { ready: false, reason: deadCnt + '/' + ((bt.round || 1) + 1) + ' destroyed' };
    }
    return { ready: false, reason: '' };
  }

  function ckDefaultDreadsFor(sideCk, round) {
    var r = round || 1;
    if (sideCk && sideCk.ckDreads && Object.keys(sideCk.ckDreads).length) return sideCk.ckDreads;
    var out = { darkness: true };
    if (hasDet(sideCk, 'Traitoris Lance')) out.doom = true;
    if (r >= 3) { out.doom = true; out.despair = true; }
    if (r >= 5) out.dominion = true;
    return out;
  }

  function ckMaxDreadsFor(sideCk, round) {
    var r = round || 1;
    var slots = 1 + (hasDet(sideCk, 'Traitoris Lance') ? 1 : 0);
    if (r >= 3) slots += 1;
    if (r >= 5) slots += 1;
    return slots;
  }

  /* ---- Self-Contained 11e Leagues of Votann Helpers (Prioritised Efficiency & Yield Points) ---- */

  function lovStanceOf(sideLov) {
    if (!sideLov || sideLov.f !== 'votann') return 'hostile';
    if (sideLov.votannStance === 'fortify' || sideLov.votannStance === 'hostile') return sideLov.votannStance;
    return (sideLov.yp || 0) >= 7 ? 'fortify' : 'hostile';
  }

  function lovComputeObjYp(pIdx, sideLov, units, bt, state, ctx, actions) {
    var cc = ctrlOf(state, ctx, actions);
    var objs = normTerrain(ctx).obj || [];
    var hObj = AI().homeObj ? AI().homeObj(Object.assign({}, ctx, { aiPlayer: pIdx })) : null;
    var myTotal = 0, oppTotal = 0, myOutside = 0, heldHome = false;
    objs.forEach(function (o, i) {
      var h = cc[i] ? cc[i].h : null;
      if (h === pIdx) {
        myTotal++;
        if (hObj && o === hObj) heldHome = true;
        else myOutside++;
      } else if (h === 1 - pIdx) {
        oppTotal++;
      }
    });
    var r = (bt && bt.round) || 1;
    var objYp = (heldHome ? 1 : 0) +
      (r >= 2 ? ((myOutside >= 1 ? 1 : 0) + (myOutside >= 2 ? 1 : 0) + (myTotal > oppTotal ? 1 : 0)) : 0);
    var memnyrBonus = (units || []).some(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && hasU(u, 'Memnyr Strategist') &&
        objs.some(function (o, i) { return cc[i] && cc[i].h === pIdx && (u.models || []).some(function (m) { return WH.mapsAPI && WH.mapsAPI.objIn && WH.mapsAPI.objIn(m, o, normTerrain(ctx)); }); });
    }) ? 1 : 0;
    return { objYp: objYp, memnyrBonus: memnyrBonus, total: objYp + memnyrBonus };
  }

  function lovPendingNeedgaardKills(pIdx, sideLov, units) {
    if (!sideLov || sideLov.f !== 'votann' || !hasDet(sideLov, 'Needga\u00e2rd Oathband')) return [];
    var tallied = sideLov.ypTalliedKills || {};
    return (units || []).filter(function (eu) {
      return eu && eu.p !== pIdx && (eu.status === 'destroyed' || !(eu.models && eu.models.length)) && !tallied[eu.id];
    });
  }

  function cachedChTargets(x, state, ctx) {
    var R = WH.rules || {};
    if (!R.chTargets) return [];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var bucket = getUnitsBucket(units);
    var key = getTNo(state, ctx) + '|' + x.id;
    if (bucket && bucket.ch[key]) return bucket.ch[key];
    var res = R.chTargets(x, ctx);
    if (bucket) bucket.ch[key] = res;
    return res;
  }

  function cachedShootTargets(u, w, state, ctx) {
    var R = WH.rules || {};
    if (!R.tgts) return [];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var bucket = getUnitsBucket(units);
    var key = getTNo(state, ctx) + '|' + u.id + '|' + w.n + '|' + (w.own || '');
    if (bucket && bucket.sh[key]) return bucket.sh[key];
    var res = R.tgts(u, w, ctx);
    if (bucket) bucket.sh[key] = res;
    return res;
  }

  function getFightState(state, ctx) {
    var R = WH.rules || {};
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var ap = getAP(state, ctx);
    var fbk = state.fbk || [];
    var bucket = getUnitsBucket(units);
    var fsKey = ap + '|' + getTNo(state, ctx) + '|' + fbk.join(',');
    if (bucket && bucket.fs[fsKey]) return bucket.fs[fsKey];

    var hasM = function (x) { return R.hasM ? R.hasM(x, ctx) : false; };
    var engMap = {};
    var engU = function (x) {
      if (!engMap[x.id]) engMap[x.id] = R.engU ? R.engU(x, ctx) : [];
      return engMap[x.id];
    };

    var ff = units.some(function (x) {
      return fst(x, state, ctx) && !x.fought && x.status === 'placed' && hasM(x) && engU(x).length;
    });
    var feLists = [null, null];
    var fe = function (p) {
      if (!feLists[p]) {
        feLists[p] = units.filter(function (x) {
          return x.p === p && x.status === 'placed' && !x.fought &&
            hasM(x) && engU(x).length && (!ff || fst(x, state, ctx) || x.cof);
        });
      }
      return feLists[p];
    };
    var cofU = units.find(function (z) { return z.cof && !z.fought; });
    var fbq = fe(1 - ap).filter(function (x) { return fbk.indexOf(x.id) >= 0; });
    var fp = cofU ? cofU.p : (fbq.length ? 1 - ap : (fe(ap).length ? ap : (fe(1 - ap).length ? 1 - ap : ap)));

    var out = { ff: ff, fe: fe, fbq: fbq, fp: fp, cofU: cofU };
    if (bucket) bucket.fs[fsKey] = out;
    return out;
  }

  function asl(tr, state, ctx) {
    if (AI().asl) return AI().asl(tr, ctx);
    if (!tr || !tr.mv || !tr.mv.moved || tr.mv.type !== 'Normal') return false;
    var mvMod = WH.rules && WH.rules.getMoveMod ? WH.rules.getMoveMod(tr, ctx) : {};
    return !!mvMod.assaultDisembark;
  }

  function kos2(u, state, ctx) {
    var mvMod = WH.rules && WH.rules.getMoveMod ? WH.rules.getMoveMod(u, ctx) : {};
    return !!(u && u.mv && (
      (u.mv.type === 'Advance' && mvMod.canShootAfterAdvance) ||
      (u.mv.type === 'Fall Back' && mvMod.canShootAfterFallBack)
    ));
  }

  function ucol(x, state, ctx) {
    if (state.ai && x.p === 1) return '';
    var R = WH.rules || {};
    var ph = getPhase(state, ctx);
    var s = '';
    if (ph === 'Movement') {
      s = !x.mv ? 'g' : x.mv.locked ? 'r' : 'o';
    } else if (ph === 'Shooting') {
      var n = (R.WPof ? R.WPof(x, ctx) : []).filter(function (w) { return w.t === 'r' && R.usable(w); }).length;
      var k = (x.shot || []).length;
      var blocked = R.cant ? R.cant(x, null, ctx) : '';
      var keepShootAct = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(x, ctx) : (x.kt === 'con');
      var actDone = ((x.cl || x.plundered) && !keepShootAct) || !!x.seededSpores;
      s = x.selectedToShoot || actDone || ((!n || blocked) && !k) ? 'r' : !k ? 'g' : k >= n ? 'r' : 'o';
    } else if (ph === 'Charge') {
      if (state.cgFlow && state.cgFlow.uid === x.id) {
        s = 'o';
      } else if (R.canDeclareCharge11e) {
        s = R.canDeclareCharge11e(x, ctx).ok ? 'g' : 'r';
      } else {
        var cBlock = R.cantCh ? R.cantCh(x, ctx) : '';
        var cTgts = cBlock ? [] : cachedChTargets(x, state, ctx);
        s = x.cd || cBlock || !cTgts.length ? 'r' : 'g';
      }
    } else if (ph === 'Fight') {
      var fs = getFightState(state, ctx);
      s = !fs.fe(x.p).some(function (z) { return z.id === x.id; })
        ? 'r'
        : (x.pi || (state.pin && state.pin.uid === x.id)) ? 'o' : 'g';
    }
    return s ? ' s' + s : '';
  }

  function evb(k, title, desc, x, body) {
    return html`<div key=${k + x.id} className="step">
      <b>${title}</b> (${x.label})<br/>
      <small className="mute">${desc}</small><br/>
      ${body}
    </div>`;
  }

  function aerList(p, ctx) {
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = (ctx && ctx.units) || [];
    var out = [];
    units
      .filter(function (v) { return v.p === p && v.name === 'Venom' && v.status === 'placed' && (v.models || []).length; })
      .forEach(function (v) {
        var used = units
          .filter(function (c) { return c.inT === v.id && c.status === 'embarked'; })
          .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
        var u = units.find(function (x) {
          return x.p === p && x.status === 'placed' && (x.models || []).length &&
            /Infantry/.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.ed &&
            used + x.models.length <= 6 &&
            x.models.every(function (m) { return G.ed(m, v.models[0]) <= 3; });
        });
        if (u) out.push({ u: u, v: v });
      });
    return out;
  }

  /* ---- 1. Tracker & Stratagems Panels ---- */

  function stratHeal(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var out = [];

    units
      .filter(function (x) {
        return x.status === 'placed' && (x.models || []).length &&
          x.name === 'Custodian Wardens' && !x.rw && !(ai && x.p === 1);
      })
      .forEach(function (x) {
        out.push(html`<div key=${'rw' + x.id}>
          <button className="u" onClick=${function () { if (actions.rwAct) actions.rwAct(x); }}>
            Resolute Will: ${x.label} (Feel No Pain 4+ this phase, once per battle)
          </button>
        </div>`);
      });

    if (phase === 'Command' && cp[ap] >= 1 && !(ai && ap === 1)) {
      var A = arm[ap] || {};
      if (A.f === 'tau' && hasDet(A, 'Experimental Prototype Cadre')) {
        units
          .filter(function (x) { return x.p === ap && x.status === 'placed' && /Vehicle|Battlesuit/.test(x.kw || '') && dmgOf(x) > 0; })
          .forEach(function (x) {
            out.push(html`<div key=${'ad' + x.id}>
              <button className="u" onClick=${function () { if (actions.dronesAct) actions.dronesAct(x); }}>
                Automated Repair Drones (1 CP): heal D3+1 on ${x.label} (${dmgOf(x)} wounds lost)
              </button>
            </div>`);
          });
      }
      if (A.f === 'custodes') {
        units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' &&
              /^(Custodian Guard|Sentinel Guard|Custodian Wardens|Allarus Custodians)$/.test(x.name) &&
              !x.vu && bgAliveOf(x) < bgStartOf(x);
          })
          .forEach(function (x) {
            out.push(html`<div key=${'vu' + x.id}>
              <button className="u" onClick=${function () { if (actions.vigilAct) actions.vigilAct(x); }}>
                Vigil Unending (1 CP): return 1 model to ${x.label}
              </button>
            </div>`);
          });
      }
    }
    return out.length ? html`<h3>Healing stratagems</h3>${out}` : null;
  }

  function aerO(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var ph = getPhase(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari') return null;

    var out = [];
    if (ph === 'Shooting') {
      units
        .filter(function (x) {
          return x.p === ap && /^Scourges/.test(x.name) && x.status === 'placed' &&
            (x.models || []).length && (x.shot || []).length && !x.ws && !(R.eng && R.eng(x, ctx));
        })
        .forEach(function (x) {
          out.push(html`<button key=${'w' + x.id} className="u" onClick=${function () { if (actions.winged) actions.winged(x); }}>
            Winged Strike: ${x.label} moves 6 Units away
          </button>`);
        });
    }
    if (ph === 'Fight') {
      aerList(ap, ctx).forEach(function (o) {
        out.push(html`<button key=${'a' + o.u.id} className="u" onClick=${function () { if (actions.embark) actions.embark(o.u, o.v); }}>
          Athletic Aerialists: ${o.u.label} embarks in ${o.v.label}
        </button>`);
      });
    }
    return out.length ? html`<h3>Hit and run</h3>${out}` : null;
  }

  function drPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var pain = ctx.pain || state.pain || [0, 0];
    var ap = getAP(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari') return null;

    var ph = getPhase(state, ctx);
    var ok = ['Movement', 'Charge', 'Shooting', 'Fight'].indexOf(ph) >= 0;
    var L = ok ? units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; }) : [];

    return html`<div>
      <h3>Power From Pain</h3>
      <p className="mute">
        Pain Tokens: ${pain[ap]}. ${ok
          ? 'Spend 1 to Empower a unit until the end of this phase: re-roll Advance and Charge rolls, or all Hit rolls in Shooting and Fight, plus its Pain bonus.'
          : 'Tokens can be spent in the Movement, Charge, Shooting and Fight phases.'}
      </p>
      ${L.map(function (x) {
        var isEmp = empOn(x, state, ctx);
        return html`<button key=${x.id} className="u" disabled=${isEmp || pain[ap] < 1}
          onClick=${function () { if (actions.empower) actions.empower(x); }}>
          ${isEmp ? '\u2714 Empowered: ' : 'Empower '}${x.label}
        </button>`;
      })}
      ${aerO(params)}
    </div>`;
  }

  function wePanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btWe = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'worldeaters' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'worldeaters' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'worldeaters') return null;

    var sideWe = arm[pIdx];
    var weHooks = R.getFactionHooks ? R.getFactionHooks('worldeaters') : null;
    var blTable = weGetTable(weHooks);
    var rolledThisRound = sideWe.weRound === btWe.round && Array.isArray(sideWe.weDice);
    var curBl = rolledThisRound ? (sideWe.weBlessings || {}) : {};
    var activeKeys = Object.keys(curBl).filter(function (k) { return curBl[k]; });
    var diceCnt = weGetDiceCount(pIdx, units, weHooks, ctx);
    var compact = !!o.compact;

    var angronLive = units.find(function (x) {
      return x.p === pIdx && x.status === 'placed' && (x.models || []).length && x.name === 'Angron';
    });
    var angronDead = units.find(function (x) {
      return x.p === pIdx && x.name === 'Angron' && (x.status === 'destroyed' || !(x.models && x.models.length));
    });
    var sixesCount = rolledThisRound
      ? sideWe.weDice.filter(function (d) { return d === 6; }).length
      : 0;

    var activeNames = function (map) {
      var ns = Object.keys(map || {}).filter(function (k) { return map[k]; }).map(function (k) {
        return (blTable[k] && blTable[k].name) || k;
      });
      return ns.length ? ns.join(' & ') : 'none';
    };

    var isDaemonkin = hasDet(sideWe, 'Khorne Daemonkin');
    var isCult = hasDet(sideWe, 'Cult of Blood');
    var isButchers = hasDet(sideWe, 'Butchers of Khorne');
    var btp = sideWe.btp || 0;
    var btpSpent = sideWe.btpSpent || {};
    var pendingKills = wePendingKillsFor(pIdx, sideWe, units);

    var engagedTermies = isButchers && phase === 'Fight' && sideWe.avalancheRound !== btWe.round
      ? units.some(function (u) {
          return u.p === pIdx && u.status === 'placed' && /Terminator/i.test(u.kw || '') && R.engU && R.engU(u, ctx).length > 0;
        })
      : false;

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Blessings of Khorne (R${btWe.round})</h3>
        ${isDaemonkin ? html`<span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>BTP: ${btp}</span>` : null}
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Roll ${diceCnt}D6 at the start of each battle round and spend matching doubles or triples to activate up to 2 Blessings for the battle round.
      </p>` : null}

      ${angronLive ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Wrathful Presence (Angron)</b>
        <select style=${{ marginTop: '3px' }} value=${angronLive.wrathful || sideWe.angronWrath || 'rage'} onChange=${function (e) {
          var v = e.target.value;
          angronLive.wrathful = v;
          syncArmPatch(state, ctx, pIdx, { angronWrath: v });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Angron Wrathful Presence \u2192 ' + (v === 'rage' ? 'Driven by Ultimate Rage' : v === 'favour' ? 'The Blood God\u2019s Favour' : 'Overwhelming Wrath') + '.');
        }}>
          <option value="rage">Driven by Ultimate Rage (6" Aura: re-roll melee Hit &amp; Wound 1s)</option>
          <option value="favour">The Blood God\u2019s Favour (re-roll up to 6 Blessings dice)</option>
          <option value="wrath">Overwhelming Wrath (enemies within 6" test Ld to Fall Back)</option>
        </select>
      </div>` : null}

      <div className="step" style=${{ borderLeftColor: !rolledThisRound ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        ${!rolledThisRound
          ? html`<button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var dice = weRollDice(diceCnt, weHooks);
              var autoPicked = wePickBest(dice, btWe.round, weHooks);
              syncArmPatch(state, ctx, pIdx, {
                weRound: btWe.round,
                weDice: dice,
                weBlessings: autoPicked,
                blessings: autoPicked,
                angronFavourUsed: false
              });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Blessings of Khorne (' + diceCnt + 'D6): [' + dice.join(', ') + '] \u2192 ' + activeNames(autoPicked) + '.');
            }}>\u26a1 Roll ${diceCnt}D6 Blessings of Khorne (Round ${btWe.round})</button>`
          : html`<div>
              <div style=${{ marginBottom: '5px' }}>
                <b>Dice:</b> ${sideWe.weDice.map(function (d, idx) {
                  return html`<span key=${idx} className="chip" style=${{ marginRight: '2px', fontWeight: 700 }}>${d}</span>`;
                })}
                <small className="mute"> (${activeKeys.length}/2 active \u2014 click to toggle/swap)</small>
              </div>

              ${angronLive && (angronLive.wrathful || sideWe.angronWrath) === 'favour' && !sideWe.angronFavourUsed ? html`<button className="u sg"
                onClick=${function () {
                  var freq = {};
                  sideWe.weDice.forEach(function (d) { freq[d] = (freq[d] || 0) + 1; });
                  var rr = 0;
                  var nextDice = sideWe.weDice.map(function (d) {
                    if (rr < 6 && freq[d] === 1) { rr++; return 1 + Math.floor(Math.random() * 6); }
                    return d;
                  });
                  if (!rr) {
                    nextDice = sideWe.weDice.map(function (d, idx) { return idx < 6 && d <= 3 ? (1 + Math.floor(Math.random() * 6)) : d; });
                  }
                  var autoPicked = wePickBest(nextDice, btWe.round, weHooks);
                  syncArmPatch(state, ctx, pIdx, {
                    weDice: nextDice,
                    weBlessings: autoPicked,
                    blessings: autoPicked,
                    angronFavourUsed: true
                  });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' uses The Blood God\u2019s Favour \u2192 [' + nextDice.join(', ') + '] (' + activeNames(autoPicked) + ').');
                }}>The Blood God\u2019s Favour: Re-roll unmatched dice</button>` : null}

              ${angronDead && sixesCount >= 3 ? html`<button className="u sg" style=${{ fontWeight: 700 }}
                onClick=${function () {
                  var baseM = angronDead.origModels && angronDead.origModels[0]
                    ? Object.assign({}, angronDead.origModels[0], { placed: false, w: 8, mx: 16 })
                    : { id: angronDead.id + '-m0', n: 'Angron', j: 0, placed: false, x: 0, y: 0, r: 1.97, w: 8, mx: 16 };
                  angronDead.status = 'reserves';
                  angronDead.models = [baseM];
                  syncArmPatch(state, ctx, pIdx, {
                    weBlessings: {},
                    blessings: {},
                    rebornUsedRound: btWe.round
                  });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends Triple 6 on Reborn in Blood: Angron returns to Strategic Reserves with 8 Wounds!');
                }}>Reborn in Blood (Spend Triple 6): Return Angron to Reserves (8 W)!</button>` : null}

              ${Object.keys(blTable).map(function (k) {
                var b = blTable[k];
                var isOn = !!curBl[k];
                var canSingle = weCanAllocate(sideWe.weDice, [k], weHooks);
                return html`<button key=${k}
                  className=${'u' + (isOn ? ' act sg' : '')}
                  disabled=${!isOn && !canSingle}
                  onClick=${function () {
                    var next = {};
                    if (isOn) {
                      activeKeys.forEach(function (ak) { if (ak !== k) next[ak] = true; });
                    } else if (activeKeys.length < 2 && weCanAllocate(sideWe.weDice, activeKeys.concat([k]), weHooks)) {
                      activeKeys.forEach(function (ak) { next[ak] = true; });
                      next[k] = true;
                    } else if (activeKeys[0] && weCanAllocate(sideWe.weDice, [activeKeys[0], k], weHooks)) {
                      next[activeKeys[0]] = true;
                      next[k] = true;
                    } else if (activeKeys[1] && weCanAllocate(sideWe.weDice, [activeKeys[1], k], weHooks)) {
                      next[activeKeys[1]] = true;
                      next[k] = true;
                    } else {
                      next[k] = true;
                    }
                    syncArmPatch(state, ctx, pIdx, { weBlessings: next, blessings: next });
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' active Blessings of Khorne: ' + activeNames(next) + '.');
                  }}>
                  ${isOn ? '\u2714 ' : ''}${b.name} <small className="mute">(${b.costLabel}) \u2014 ${b.desc}</small>
                </button>`;
              })}
            </div>`}
      </div>

      ${engagedTermies ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          var tDice = weRollDice(8, weHooks);
          var pick = wePickBest(tDice, 3, weHooks);
          var extraKey = Object.keys(pick).find(function (k) { return !curBl[k]; }) || Object.keys(pick)[0] || 'martial_excellence';
          syncArmPatch(state, ctx, pIdx, { avalancheRound: btWe.round, avalancheBlessing: extraKey });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' triggers Adamantine Avalanche [' + tDice.join(', ') + '] \u2192 Terminators gain ' + ((blTable[extraKey] && blTable[extraKey].name) || extraKey) + '!');
        }}>\u26a1 Adamantine Avalanche: Roll Extra Terminator Blessing!</button>
      </div>` : null}

      ${isCult ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Idols of Khorne (Cult of Blood)</b>
        <select style=${{ marginTop: '3px' }} value=${sideWe.idol || 'infinite_rage'} onChange=${function (e) {
          var v = e.target.value;
          syncArmPatch(state, ctx, pIdx, { idol: v });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Idols of Khorne \u2192 ' + v.replace(/_/g, ' ') + '.');
        }}>
          <option value="infinite_rage">Idol of Infinite Rage (+1 Hit &amp; +1 Wound)</option>
          <option value="burning_wrath">Idol of Burning Wrath (+1" Move &amp; +1 Charge)</option>
          <option value="blessed_blood">Idol of Blessed Blood (4+ Invulnerable Save)</option>
        </select>
      </div>` : null}

      ${isDaemonkin ? html`<div className="step" style=${{ borderLeftColor: (pendingKills.length || btp >= 2) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <div className="row" style=${{ alignItems: 'center' }}>
          <b>Blood Tithe (Khorne Daemonkin)</b>
          <span className="chip y" style=${{ padding: '1px 8px', fontWeight: 700 }}>${btp} BTP</span>
        </div>
        <small className="mute" style=${{ display: 'block', margin: '2px 0 4px' }}>
          Each destroyed enemy unit rolls 1D6 (3+ = +1 BTP). Spend BTP at start of Command Phase for permanent buffs:
        </small>

        ${pendingKills.map(function (eu) {
          return html`<button key=${'btpk_' + eu.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
              var gained = roll >= 3 ? 1 : 0;
              var nextKills = Object.assign({}, sideWe.btpRolledKills || {});
              nextKills[eu.id] = roll;
              var nextBtp = (sideWe.btp || 0) + gained;
              syncArmPatch(state, ctx, pIdx, { btp: nextBtp, btpRolledKills: nextKills });
              forcePanelRefresh(
                state,
                ctx,
                actions,
                pl(pIdx) + ' rolls Blood Tithe for destroying ' + eu.label + ': 1D6 = ' + roll +
                (gained ? (' (3+ \u2192 +1 BTP! Total: ' + nextBtp + ' BTP)') : ' (needed 3+, no BTP).')
              );
            }}>
            \u26a1 Roll Blood Tithe 1D6 (3+ = +1 BTP): ${eu.label} slain!
          </button>`;
        })}

        <div className="btns" style=${{ margin: '4px 0' }}>
          <button onClick=${function () {
            var nextBtp = (sideWe.btp || 0) + 1;
            syncArmPatch(state, ctx, pIdx, { btp: nextBtp });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' gains +1 Blood Tithe Point (' + nextBtp + ' BTP).');
          }}>+1 BTP (Enhancement / Stratagem)</button>
        </div>

        ${WE_BTP_TABLE.map(function (row) {
          var bk = row[0], cost = row[1], bName = row[2], bDesc = row[3];
          var unlocked = !!btpSpent[bk];
          var canBuy = !unlocked && btp >= cost;
          return html`<button key=${bk}
            className=${'u' + (unlocked ? ' act' : canBuy ? ' sg' : '')}
            disabled=${unlocked || !canBuy}
            onClick=${function () {
              var nextSpent = Object.assign({}, sideWe.btpSpent || {});
              nextSpent[bk] = true;
              var nextBtp = Math.max(0, (sideWe.btp || 0) - cost);
              syncArmPatch(state, ctx, pIdx, { btp: nextBtp, btpSpent: nextSpent });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends ' + cost + ' BTP to activate ' + bName + ' (' + nextBtp + ' BTP remaining)!');
            }}>
            ${unlocked ? '\u2714 Active: ' : (canBuy ? '\u26a1 Spend ' + cost + ' BTP: ' : 'Cost ' + cost + ' BTP: ')}${bName}
            <small className="mute"> \u2014 ${bDesc}</small>
          </button>`;
        })}
      </div>` : html`<div className="step" style=${{ margin: '5px 0', opacity: 0.85 }}>
        <small className="mute">
          <b>Blood Tithe Points (BTP):</b> Detachment rule for <b>Khorne Daemonkin</b> only${(Array.isArray(sideWe.dets) && sideWe.dets.length) ? (' (current: ' + sideWe.dets.join(', ') + ')') : ''}. Select <b>Khorne Daemonkin</b> in Army Setup to track &amp; spend BTP.
        </small>
      </div>`}
    </div>`;
  }

  function ikPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btIk = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'imperialknights' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'imperialknights' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'imperialknights') return null;

    var sideIk = arm[pIdx];
    var ikHooks = R.getFactionHooks ? R.getFactionHooks('imperialknights') : null;
    var deedsTbl = (ikHooks && ikHooks.OATH_DEEDS) || IK_DEEDS_DEF;
    var qualsTbl = (ikHooks && ikHooks.OATH_QUALITIES) || IK_QUALITIES_DEF;
    var bmTbl = (ikHooks && ikHooks.BONDSMAN_EFFECTS) || IK_BONDSMAN_DEF;

    var curDeed = sideIk.ikDeed || 'lay_low_tyrant';
    var curQual = sideIk.ikQuality || 'martial_valour';
    var honoured = !!sideIk.ikHonoured;
    var isCompanions = hasDet(sideIk, 'Questoris Companions');
    var isSpearhead = hasDet(sideIk, 'Spearhead-At-Arms');
    var bmRange = isSpearhead ? 15 : 12;
    var bmCap = isSpearhead ? 2 : 1;

    var enemyChars = units.filter(function (u) {
      return u && u.p !== pIdx && (/Character/i.test(u.kw || '') || !!u.ldr);
    });
    var deedCheck = ikCheckDeedReady(pIdx, sideIk, units, btIk, state, ctx, actions);

    var questorisPlaced = units.filter(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && bmTbl[u.name];
    });
    var armigersPlaced = units.filter(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && /Armiger/i.test(u.kw || '');
    });
    var bondedArmigers = armigersPlaced.filter(function (a) { return a.bondsmanRound === btIk.round && a.bondsmanType; });

    var canis = units.find(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && u.name === 'Canis Rex' && !u.chainbreakerUsed;
    });
    var shockedNearCanis = canis
      ? units.filter(function (u) {
          return u && u.p === pIdx && u.status === 'placed' && u.bs && (!R.edU || R.edU(canis, u, ctx) <= 12 + 1e-9);
        })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Code Chivalric (R${btIk.round})</h3>
        <span className=${'chip' + (honoured ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${honoured ? '\u2605 Honoured' : 'Oath Sworn'}
        </span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Choose your Chivalric Quality and Deed. Fulfilling your Deed makes your army <b>Honoured</b> and immediately awards <b>+2 CP</b>.
      </p>` : null}

      <div className="step" style=${{ borderLeftColor: (!honoured && deedCheck.ready) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <label style=${{ marginBottom: '4px' }}>
          <b>Chivalric Quality (Army-Wide):</b>
          <select style=${{ marginTop: '2px' }} value=${curQual} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { ikQuality: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' adopts Code Chivalric Quality: ' + ((qualsTbl[v] && qualsTbl[v].name) || v) + '.');
          }}>
            ${Object.keys(qualsTbl).map(function (qk) {
              var q = qualsTbl[qk];
              return html`<option key=${qk} value=${qk}>${q.name} \u2014 ${q.desc}</option>`;
            })}
          </select>
        </label>

        ${honoured && isCompanions ? html`<label style=${{ marginTop: '4px', marginBottom: '4px' }}>
          <b>Heroes of Legend (2nd Honoured Quality):</b>
          <select style=${{ marginTop: '2px' }} value=${sideIk.ikExtraQuality || ''} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { ikExtraQuality: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' unlocks 2nd Chivalric Quality: ' + ((qualsTbl[v] && qualsTbl[v].name) || 'none') + '.');
          }}>
            <option value="">(select 2nd Quality)</option>
            ${Object.keys(qualsTbl).filter(function (qk) { return qk !== curQual; }).map(function (qk) {
              var q = qualsTbl[qk];
              return html`<option key=${qk} value=${qk}>${q.name} \u2014 ${q.desc}</option>`;
            })}
          </select>
        </label>` : null}

        ${!honoured ? html`<div>
          <label style=${{ marginTop: '4px' }}>
            <b>Oath Deed (+2 CP when fulfilled):</b>
            <select style=${{ marginTop: '2px' }} value=${curDeed} onChange=${function (e) {
              var v = e.target.value;
              syncArmPatch(state, ctx, pIdx, { ikDeed: v });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' swears Deed: ' + ((deedsTbl[v] && deedsTbl[v].name) || v) + '.');
            }}>
              ${Object.keys(deedsTbl).map(function (dk) {
                var d = deedsTbl[dk];
                return html`<option key=${dk} value=${dk}>${d.name} \u2014 ${d.desc}</option>`;
              })}
            </select>
          </label>

          ${curDeed === 'lay_low_tyrant' && enemyChars.length > 1 ? html`<label style=${{ marginTop: '4px' }}>
            <b>Nominated Enemy Tyrant:</b>
            <select style=${{ marginTop: '2px' }} value=${sideIk.ikTyrantId || enemyChars[0].id} onChange=${function (e) {
              syncArmPatch(state, ctx, pIdx, { ikTyrantId: e.target.value });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' nominates enemy Tyrant for Lay Low the Tyrant.');
            }}>
              ${enemyChars.map(function (ec) {
                return html`<option key=${ec.id} value=${ec.id}>${ec.label}${ec.status === 'destroyed' ? ' (slain!)' : ''}</option>`;
              })}
            </select>
          </label>` : null}

          <button className=${'u' + (deedCheck.ready ? ' sg' : '')}
            style=${{ marginTop: '6px', fontWeight: deedCheck.ready ? 700 : 600 }}
            onClick=${function () {
              syncArmPatch(state, ctx, pIdx, { ikHonoured: true, ikHonouredRound: btIk.round });
              gainCpFallback(pIdx, 2, state, ctx, actions);
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' fulfills ' + ((deedsTbl[curDeed] && deedsTbl[curDeed].name) || 'Oath') + ' \u2192 Army is HONOURED (+2 CP)!');
            }}>
            ${deedCheck.ready ? '\u26a1 Claim Honoured Oath (+2 CP): ' + deedCheck.reason : 'Mark Deed Fulfilled \u2192 Become Honoured (+2 CP)'}
            ${!deedCheck.ready && deedCheck.reason ? html` <small className="mute">(${deedCheck.reason})</small>` : null}
          </button>
        </div>` : html`<small className="ok" style=${{ display: 'block', marginTop: '4px' }}>
          \u2714 Army is Honoured (+2 CP claimed in Round ${sideIk.ikHonouredRound || btIk.round}).
        </small>`}
      </div>

      ${(phase === 'Command' && ap === pIdx && questorisPlaced.length && armigersPlaced.length) ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Bondsman Duties (${bmRange}"${isSpearhead ? ', up to 2 Armigers each' : ''})</b>
        ${questorisPlaced.map(function (q) {
          var bmSpec = bmTbl[q.name];
          var usedCnt = q.bondsmanUsedRound === btIk.round ? (q.bondsmanCount || 0) : 0;
          var inRangeArmigers = armigersPlaced.filter(function (a) {
            return (!R.edU || R.edU(q, a, ctx) <= bmRange + 1e-9);
          });
          return html`<div key=${'bm_' + q.id} style=${{ marginTop: '4px', paddingTop: '4px', borderTop: '1px dotted rgba(128,128,128,0.25)' }}>
            <div style=${{ fontSize: '12px' }}>
              <b>${q.label}</b> <small className="mute">(${usedCnt}/${bmCap}) \u2014 ${bmSpec.label}</small>
            </div>
            ${usedCnt >= bmCap
              ? html`<small className="ok">\u2714 Bondsman duty assigned this round.</small>`
              : inRangeArmigers.length
                ? inRangeArmigers.map(function (a) {
                    var already = a.bondsmanRound === btIk.round && a.bondsmanType === bmSpec.id;
                    return html`<button key=${'bma_' + q.id + '_' + a.id}
                      className=${'u' + (already ? ' act' : ' sg')}
                      disabled=${already}
                      onClick=${function () {
                        a.bondsmanRound = btIk.round;
                        a.bondsmanType = bmSpec.id;
                        q.bondsmanUsedRound = btIk.round;
                        q.bondsmanCount = usedCnt + 1;
                        forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + q.label + ' binds ' + a.label + ' with ' + bmSpec.label + '!');
                      }}>
                      ${already ? '\u2714 Bound: ' : '\u26a1 Bind '}${a.label}
                    </button>`;
                  })
                : html`<small className="mute">No friendly Armiger within ${bmRange}".</small>`}
          </div>`;
        })}
      </div>` : (bondedArmigers.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Active Bondsman Duties:</b>
        ${bondedArmigers.map(function (a) {
          return html`<div key=${'bms_' + a.id} style=${{ fontSize: '11.5px' }}>
            \u2714 <b>${a.label}:</b> ${a.bondsmanType} duty
          </div>`;
        })}
      </div>` : null)}

      ${shockedNearCanis.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Chainbreaker (${canis.label}, once/battle)</b>
        ${shockedNearCanis.map(function (su) {
          return html`<button key=${'cbk_' + su.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              canis.chainbreakerUsed = true;
              su.bs = false;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Canis Rex (Chainbreaker) clears Battle-shock on ' + su.label + '!');
            }}>\u26a1 Clear Battle-shock: ${su.label}</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function ckPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btCk = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'chaosknights' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'chaosknights' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'chaosknights') return null;

    var sideCk = arm[pIdx];
    var ckHooks = R.getFactionHooks ? R.getFactionHooks('chaosknights') : null;
    var dreadTbl = (ckHooks && ckHooks.DREAD_ABILITIES) || CK_DREAD_DEF;
    var curDreads = ckDefaultDreadsFor(sideCk, btCk.round);
    var activeKeys = Object.keys(curDreads).filter(function (k) { return curDreads[k]; });
    var maxSlots = ckMaxDreadsFor(sideCk, btCk.round);
    var auraRange = 9 + (curDreads.dominion ? 3 : 0);

    var isInfernal = hasDet(sideCk, 'Infernal Lance');
    var isHoundpack = hasDet(sideCk, 'Houndpack Lance');
    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var enemiesPlaced = units.filter(function (u) { return u && u.p !== pIdx && u.status === 'placed' && (u.models || []).length; });
    var ruinators = myPlaced.filter(function (u) { return u.name === 'Knight Ruinator'; });

    var enemiesInDread = enemiesPlaced.filter(function (eu) {
      return myPlaced.some(function (mu) { return R.edU && R.edU(mu, eu, ctx) <= auraRange + 1e-9; });
    });

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Harbingers of Dread (R${btCk.round})</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>
          Aura ${auraRange}" \u00b7 ${activeKeys.length}/${maxSlots}
        </span>
      </div>

      <small className="mute" style=${{ display: 'block', margin: '3px 0' }}>
        Deathly Terror: \u2212${curDreads.despair ? 2 : 1} Ld within ${auraRange}".
        ${enemiesInDread.length
          ? (' In Dread range: ' + enemiesInDread.map(function (e) { return e.label; }).join(', ') + '.')
          : ' (No enemy currently within ' + auraRange + '".)'}
      </small>

      <div className="step" style=${{ margin: '5px 0' }}>
        <small className="mute" style=${{ display: 'block', marginBottom: '3px' }}>
          Active Dread Abilities (up to ${maxSlots} in Round ${btCk.round}${hasDet(sideCk, 'Traitoris Lance') ? ' incl. Traitoris Lance' : ''}):
        </small>
        ${Object.keys(dreadTbl).map(function (dk) {
          var d = dreadTbl[dk];
          var isOn = !!curDreads[dk];
          return html`<button key=${dk}
            className=${'u' + (isOn ? ' act sg' : '')}
            onClick=${function () {
              var next = Object.assign({}, curDreads);
              if (isOn) {
                delete next[dk];
              } else {
                var keysNow = Object.keys(next).filter(function (k) { return next[k]; });
                if (keysNow.length >= maxSlots && keysNow.length > 0) {
                  delete next[keysNow[0]];
                }
                next[dk] = true;
              }
              syncArmPatch(state, ctx, pIdx, { ckDreads: next });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Harbingers of Dread: ' + (Object.keys(next).filter(function (k) { return next[k]; }).map(function (k) { return dreadTbl[k].name; }).join(', ') || 'none') + '.');
            }}>
            ${isOn ? '\u2714 ' : ''}${d.name} <small className="mute">\u2014 ${d.desc}</small>
          </button>`;
        })}
      </div>

      ${isInfernal && myPlaced.length ? html`<div className="step" style=${{ borderLeftColor: (phase === 'Command' && ap === pIdx) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <b>Malefic Surge (Infernal Lance)</b>
        <small className="mute" style=${{ display: 'block', marginBottom: '4px' }}>
          Command Phase: pass a 2D6 Leadership test (fail = D3 Mortal Wounds) to Empower each Knight for Round ${btCk.round}:
        </small>
        ${myPlaced.map(function (ku) {
          var surged = ku.maleficRound === btCk.round;
          var curMode = ku.maleficPendingMode || ku.maleficChoice || 'diabolic_lh';
          return html`<div key=${'ms_' + ku.id} style=${{ marginTop: '4px', paddingTop: '4px', borderTop: '1px dotted rgba(128,128,128,0.25)' }}>
            <div style=${{ fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
              <b>${ku.label}</b>
              ${surged ? html`<small className="ok">\u2714 ${ku.maleficChoice}</small>` : null}
            </div>
            ${!surged && phase === 'Command' && ap === pIdx ? html`<div style=${{ marginTop: '3px' }}>
              <select value=${curMode} onChange=${function (e) {
                ku.maleficPendingMode = e.target.value;
                forcePanelRefresh(state, ctx, actions, ku.label + ' Malefic Surge mode selected.');
              }}>
                ${CK_MALEFIC_MODES.map(function (m) {
                  return html`<option key=${m[0]} value=${m[0]}>${m[1]}</option>`;
                })}
              </select>
              <button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }}
                onClick=${function () {
                  var d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  var d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  var ldNeed = R.Ldn ? R.Ldn(ku, ctx) : 6;
                  var pass = (d1 + d2) >= ldNeed;
                  ku.maleficRound = btCk.round;
                  ku.maleficChoice = curMode;
                  var mwTaken = 0;
                  if (!pass && ku.models && ku.models.length) {
                    var rawMw = R.rx ? R.rx('D3').t : (1 + Math.floor(Math.random() * 3));
                    var fnpVal = R.fnpOf ? R.fnpOf(ku, true, ctx) : null;
                    if (R.applyDamagePackets11e) {
                      var dmgRes = R.applyDamagePackets11e(ku.models, [{ dmg: rawMw, isMW: true, cap1: false }], fnpVal);
                      mwTaken = dmgRes.lostWounds;
                      if (dmgRes.models.length) ku.models = dmgRes.models;
                      else { ku.models = []; ku.status = 'destroyed'; }
                    } else {
                      var m0 = ku.models[0];
                      var mxW = R.Wof ? R.Wof(ku, 0) : 14;
                      var nextW = Math.max(0, (m0.w != null ? m0.w : mxW) - rawMw);
                      mwTaken = rawMw;
                      if (nextW > 0) ku.models = [Object.assign({}, m0, { w: nextW })];
                      else { ku.models = []; ku.status = 'destroyed'; }
                    }
                  }
                  forcePanelRefresh(
                    state,
                    ctx,
                    actions,
                    pl(pIdx) + ' Malefic Surge (' + ku.label + '): rolled ' + d1 + '+' + d2 + '=' + (d1 + d2) +
                    (pass ? ' (passed!)' : (' (failed Ld ' + ldNeed + '+: suffered ' + mwTaken + ' MW)')) +
                    ' \u2192 Empowered (' + curMode + ')!'
                  );
                }}>\u26a1 Surge ${ku.label} (Roll 2D6 Ld)</button>
            </div>` : null}
          </div>`;
        })}
      </div>` : null}

      ${isHoundpack && enemiesPlaced.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Marked Prey (Houndpack Lance)</b>
        <select style=${{ marginTop: '3px' }} value=${sideCk.markedPreyId || ''} onChange=${function (e) {
          var v = e.target.value;
          var tUnit = enemiesPlaced.find(function (z) { return z.id === v; });
          syncArmPatch(state, ctx, pIdx, { markedPreyId: v });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' marks ' + (tUnit ? tUnit.label : 'prey') + ' for Houndpack War Dogs ([Sustained Hits 1])!');
        }}>
          <option value="">(select Marked Prey for War Dogs)</option>
          ${enemiesPlaced.map(function (eu) {
            return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
          })}
        </select>
      </div>` : null}

      ${ruinators.length && enemiesPlaced.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Methodical Destruction (Knight Ruinator)</b>
        ${ruinators.map(function (ru) {
          return html`<label key=${'ruin_' + ru.id} style=${{ marginTop: '3px' }}>
            ${ru.label} victim:
            <select value=${ru.victimId || ''} onChange=${function (e) {
              ru.victimId = e.target.value;
              forcePanelRefresh(state, ctx, actions, ru.label + ' locks onto chosen victim for Methodical Destruction (re-roll Hit 1s & Wound 1s)!');
            }}>
              <option value="">(auto: Monster/Vehicle/Character)</option>
              ${enemiesPlaced.map(function (eu) {
                return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
              })}
            </select>
          </label>`;
        })}
      </div>` : null}
    </div>`;
  }

  function lovPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btLov = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'votann' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'votann' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'votann') return null;

    var sideLov = arm[pIdx];
    var ypNow = sideLov.yp || 0;
    var stanceNow = lovStanceOf(sideLov);
    var isMerc = hasDet(sideLov, 'Mercenary Oathband');
    var isNeedgaard = hasDet(sideLov, 'Needga\u00e2rd Oathband');
    var cmdObjInfo = lovComputeObjYp(pIdx, sideLov, units, btLov, state, ctx, actions);
    var claimedThisTurn = sideLov.ypClaimedTurn === getTNo(state, ctx);
    var canClaimCmdYp = phase === 'Command' && ap === pIdx && !claimedThisTurn && cmdObjInfo.total > 0;
    var pendKills = lovPendingNeedgaardKills(pIdx, sideLov, units);

    var grim = units.find(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && hasU(u, 'Grimnyr') && !u.grimRegardUsed;
    });
    var bsNearGrim = grim
      ? units.filter(function (u) {
          return u && u.p === pIdx && u.status === 'placed' && u.bs && (!R.edU || R.edU(grim, u, ctx) <= 12 + 1e-9);
        })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Prioritised Efficiency</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>YP: ${ypNow}</span>
      </div>

      <div className="step" style=${{ borderLeftColor: (canClaimCmdYp || pendKills.length) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <b>${stanceNow === 'fortify' ? '\u26e8 Fortify Takeover (7+ YP)' : '\u2694 Hostile Acquisition (<7 YP)'}</b><br/>
        <small className="mute">
          ${stanceNow === 'fortify'
            ? '+1 Hit while holding a controlled Objective; incoming S > T attacks suffer -1 to Wound on non-Vehicles.'
            : '+1 Hit vs enemies on Objectives; re-roll Advance & Charge rolls.'}
        </small>

        ${canClaimCmdYp ? html`<button className="u sg" style=${{ marginTop: '5px', fontWeight: 700 }}
          onClick=${function () {
            var nextYp = (sideLov.yp || 0) + cmdObjInfo.total;
            var nextSt = nextYp >= 7 ? 'fortify' : 'hostile';
            syncArmPatch(state, ctx, pIdx, { yp: nextYp, votannStance: nextSt, ypClaimedTurn: getTNo(state, ctx) });
            forcePanelRefresh(
              state,
              ctx,
              actions,
              pl(pIdx) + ' earns +' + cmdObjInfo.total + ' Yield Point(s) from Objectives' +
              (cmdObjInfo.memnyrBonus ? ' (incl. Memnyr Strategist)' : '') +
              ' \u2192 Total ' + nextYp + ' YP (' + (nextSt === 'fortify' ? 'Fortify Takeover' : 'Hostile Acquisition') + ')!'
            );
          }}>
          \u26a1 Claim Command Phase YP (+${cmdObjInfo.total} YP)
        </button>` : null}

        ${isNeedgaard && pendKills.length ? pendKills.map(function (eu) {
          return html`<button key=${'ngk_' + eu.id} className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }}
            onClick=${function () {
              var nextT = Object.assign({}, sideLov.ypTalliedKills || {});
              nextT[eu.id] = true;
              var nextYp = (sideLov.yp || 0) + 1;
              var nextSt = sideLov.votannStance || (nextYp >= 7 ? 'fortify' : 'hostile');
              syncArmPatch(state, ctx, pIdx, { yp: nextYp, ypTalliedKills: nextT, votannStance: nextYp >= 7 ? 'fortify' : nextSt });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' (Needga\u00e2rd Oathband) gains +1 YP for destroying ' + eu.label + ' (' + nextYp + ' YP)!');
            }}>
            \u26a1 Martial Leverage (+1 YP): ${eu.label} slain!
          </button>`;
        }) : null}

        <div className="btns" style=${{ marginTop: '5px' }}>
          <button onClick=${function () {
            var nextYp = (sideLov.yp || 0) + 1;
            var nextSt = nextYp >= 7 ? 'fortify' : 'hostile';
            syncArmPatch(state, ctx, pIdx, { yp: nextYp, votannStance: nextSt });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' gains +1 YP (' + nextYp + ' YP \u2014 ' + (nextSt === 'fortify' ? 'Fortify Takeover' : 'Hostile Acquisition') + ').');
          }}>+1 YP</button>
          <button disabled=${ypNow < 1} onClick=${function () {
            var nextYp = Math.max(0, (sideLov.yp || 0) - 1);
            var nextSt = nextYp >= 7 ? 'fortify' : 'hostile';
            syncArmPatch(state, ctx, pIdx, { yp: nextYp, votannStance: nextSt });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 YP (' + nextYp + ' YP remaining).');
          }}>Spend 1 YP</button>
          ${isMerc ? html`<button className="u sg" disabled=${ypNow < 3} onClick=${function () {
            var nextSt = stanceNow === 'fortify' ? 'hostile' : 'fortify';
            var nextYp = Math.max(0, ypNow - 3);
            syncArmPatch(state, ctx, pIdx, { yp: nextYp, votannStance: nextSt });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 3 YP (Ruthless Reinvestment) \u2192 ' + (nextSt === 'fortify' ? 'Fortify Takeover' : 'Hostile Acquisition') + '!');
          }}>\u26a1 Flip Stance (3 YP)</button>` : null}
        </div>
      </div>

      ${bsNearGrim.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Grimnyr\u2019s Regard (${grim.label}, once/battle)</b>
        ${bsNearGrim.map(function (su) {
          return html`<button key=${'grg_' + su.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              grim.grimRegardUsed = true;
              su.bs = false;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ": Grimnyr's Regard clears Battle-shock on " + su.label + '!');
            }}>\u26a1 Clear Battle-shock: ${su.label}</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function pounceO(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var ph = getPhase(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari' || (ph !== 'Movement' && ph !== 'Charge') || cp[ap] < 1) return null;

    var L = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && x.mv && x.mv.type === 'Disembarked';
    });
    return L.length ? html`<div>
      <h3>Pounce on the Prey (1 CP)</h3>
      ${L.map(function (x) {
        return html`<button key=${'pz' + x.id} className="u" onClick=${function () { if (actions.pounce) actions.pounce(x); }}>
          ${x.label}: Assault Disembark, may declare a Charge
        </button>`;
      })}
    </div>` : null;
  }

  function computeStratOptions(state, ctx) {
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var ct = getTNo(state, ctx);
    var terrain = normTerrain(ctx);
    var combatBusy = !!(state.cb || state.al || state.qa || state.cn);
    var busy = !!(combatBusy || state.cgFlow);

    var canS = function (plIdx, code, uid, allowBs) {
      return R.canS ? R.canS(plIdx, code, uid, ctx, !!allowBs) : true;
    };
    var costOf = function (plIdx, uid, base, code) {
      return R.stratCost11e ? R.stratCost11e(plIdx, uid, base, ctx, code) : base;
    };

    var suObj = (ctx && ctx.su) || (state && state.su) || {};
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var stBucket = getUnitsBucket(units);
    var coY = state.lf != null ? 1 - state.lf : null;
    var cgSig = state.cgFlow
      ? (state.cgFlow.uid + ':' + (state.cgFlow.stage || 'r') + ':' + ((state.cgFlow.res && state.cgFlow.res.rr) ? 1 : 0) + ':' + state.cgFlow.maxDist)
      : 'n';
    var cbSig = state.cb
      ? (state.cb.uid + '>' + state.cb.tid + ':' + (state.cb.res ? state.cb.res.st : 0))
      : 'n';
    var dkSig = [0, 1].map(function (i) {
      var d = dk[i] || {};
      return ((d.hand || []).join(',')) + ':' + (d.newOrdersUsed ? 1 : 0) + ':' + ((d.deck || []).length);
    }).join('/');
    var stKey = [phase, ct, ap, ai ? 1 : 0, busy ? 1 : 0, combatBusy ? 1 : 0, cp[0], cp[1], Object.keys(suObj).sort().join(','), state.lf != null ? state.lf : 'n', cgSig, cbSig, dkSig].join('|');
    var stCached = stBucket && stBucket.st[stKey];
    if (stCached) {
      return Object.assign({}, stCached, { canS: canS, costOf: costOf, coY: coY, ap: ap, dp: dp, phase: phase });
    }

    var ovL = phase === 'Movement'
      ? units.filter(function (x) {
          return x.p === ap && x.status === 'placed' && (x.models || []).length && !(R.eng && R.eng(x, ctx));
        })
      : [];
    var owOpts = phase === 'Movement' && !state.cb && !state.al && !(ai && dp === 1)
      ? units
          .filter(function (x) {
            return x.p === dp && x.status === 'placed' && (x.models || []).length &&
              !/Titanic/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.bs &&
              canS(dp, 'ow', x.id) && cp[dp] >= costOf(dp, x.id, 1, 'ow');
          })
          .reduce(function (acc, x) {
            ovL
              .filter(function (o2) { return R.edU(x, o2, ctx) <= 24 + 1e-9 && G.los(x, o2, ct, terrain); })
              .forEach(function (o2) {
                var chainList = typeof R.buildOverwatchChain11e === 'function'
                  ? R.buildOverwatchChain11e(x, o2, ctx)
                  : (R.WPb ? R.WPb(x) : (R.WPof ? R.WPof(x, ctx) : []))
                      .filter(function (w) {
                        return w.t === 'r' && R.usable(w) &&
                          cachedShootTargets(x, w, state, ctx).some(function (z) { return z.t.id === o2.id && z.d <= 24 + 1e-9; });
                      })
                      .map(function (w, idx, arr) {
                        return { kind: 'shoot', uid: x.id, w: w, tid: o2.id, by: x.p, ow: true, owSub: idx > 0, salvoIdx: idx, salvoTotal: arr.length };
                      });
                if (!chainList.length) return;
                var wNames = chainList.map(function (c0) { return c0.w.n; });
                acc.push({
                  x: x,
                  o2: o2,
                  chain: chainList,
                  w: chainList[0].w,
                  wNames: wNames,
                  wSummary: wNames.length === 1 ? wNames[0] : (wNames.length + ' weapons'),
                  cost: costOf(dp, x.id, 1, 'ow')
                });
              });
            return acc;
          }, [])
      : [];

    var expOpts = phase === 'Shooting' && !busy && !(ai && ap === 1)
      ? units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' && (x.models || []).length &&
              /Infantry/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.bs &&
              !x.selectedToShoot && !(x.shot || []).length && !x.cl &&
              !(x.mv && (x.mv.type === 'Advance' || x.mv.type === 'Fall Back')) &&
              canS(ap, 'exp', x.id) && cp[ap] >= costOf(ap, x.id, 1, 'exp');
          })
          .reduce(function (acc, x) {
            units
              .filter(function (t) {
                return t.p !== ap && t.status === 'placed' && (t.models || []).length &&
                  !(R.eng && R.eng(t, ctx)) && R.edU(x, t, ctx) <= 8 + 1e-9 && G.los(x, t, ct, terrain);
              })
              .forEach(function (t) { acc.push({ x: x, t: t, cost: costOf(ap, x.id, 1, 'exp') }); });
            return acc;
          }, [])
      : [];

    var ciOpts = phase === 'Charge' && !busy && !(ai && ap === 1)
      ? units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' && (x.models || []).length &&
              /Monster|Vehicle/i.test(x.kw || '') && x.chg && !x.bs &&
              canS(ap, 'ci', x.id) && cp[ap] >= costOf(ap, x.id, 1, 'ci');
          })
          .reduce(function (acc, x) {
            (R.engU ? R.engU(x, ctx) : []).forEach(function (t) {
              acc.push({ x: x, t: t, cost: costOf(ap, x.id, 1, 'ci') });
            });
            return acc;
          }, [])
      : [];

    // Note: Pile In (state.pin) does NOT block Counter-Offensive or Epic Challenge (15.03 / 15.12)!
    var fs = getFightState(state, ctx);
    var coOpts = phase === 'Fight' && state.lf != null && !combatBusy && !(ai && coY === 1) &&
      !units.some(function (z) { return z.cof && !z.fought; })
      ? units.filter(function (x) {
          return x.p === coY && x.status === 'placed' && !x.fought &&
            R.hasM(x, ctx) && R.engU(x, ctx).length && (!fs.ff || !fst(x, state, ctx)) &&
            canS(coY, 'co', x.id) && cp[coY] >= costOf(coY, x.id, 2, 'co');
        })
      : [];

    var ecOpts = phase === 'Fight' && !combatBusy
      ? units.filter(function (x) {
          return x.status === 'placed' && !(ai && x.p === 1) && !x.fought && !x.ec &&
            R.hasM(x, ctx) && R.engU(x, ctx).length &&
            (x.ldr ? /Character/.test(x.ldk || '') : /Character/.test(x.kw || '')) &&
            canS(x.p, 'ec', x.id) && cp[x.p] >= costOf(x.p, x.id, 1, 'ec');
        })
      : [];

    var hiOpts = phase === 'Charge' && !busy && !(ai && dp === 1) && typeof R.canDeclareCharge11e === 'function'
      ? units
          .filter(function (x) {
            return x.p === dp && x.status === 'placed' && (x.models || []).length && !x.bs &&
              canS(dp, 'hi', x.id) && cp[dp] >= costOf(dp, x.id, 1, 'hi');
          })
          .reduce(function (acc, x) {
            var cCost = costOf(dp, x.id, 1, 'hi');
            var leapChk = R.canDeclareCharge11e(x, ctx, { heroicMode: 'leap' });
            if (leapChk.ok) {
              acc.push({ x: x, mode: 'leap', cost: cCost, minDist: leapChk.minDist });
            }
            var frayChk = R.canDeclareCharge11e(x, ctx, { heroicMode: 'fray' });
            if (frayChk.ok && !leapChk.ok) {
              acc.push({ x: x, mode: 'fray', cost: cCost, minDist: frayChk.minDist });
            }
            return acc;
          }, [])
      : [];

    // Go to Ground (1 CP): Defender Infantry targeted by Shooting in Combat Modal before rolling hits
    var ggOpts = [];
    if (phase === 'Shooting' && state.cb && state.cb.kind === 'shoot' && !state.cb.ow && (!state.cb.res || state.cb.res.st === 0)) {
      var ggTgt = units.find(function (z) { return z.id === state.cb.tid; });
      if (ggTgt && !(ai && ggTgt.p === 1) && /Infantry/i.test(ggTgt.kw || '') && !ggTgt.gg && !ggTgt.bs) {
        var ggCost = costOf(ggTgt.p, ggTgt.id, 1, 'gg');
        if (canS(ggTgt.p, 'gg', ggTgt.id) && cp[ggTgt.p] >= ggCost) {
          ggOpts.push({ t: ggTgt, cost: ggCost, p: ggTgt.p });
        }
      }
    }

    // Command Re-Roll (1 CP): Failed Battleshock tests, 11e Charge Roll (cgFlow stage 'targets'), or active Combat Modal dice
    var rrOpts = [];
    if (phase === 'Command') {
      units.forEach(function (u) {
        if (u.p === ap && !(ai && u.p === 1) && u.tested && u.tr && !u.tr.pass && !u.tr.rr) {
          var bsCost = costOf(u.p, u.id, 1, 'rr');
          if (canS(u.p, 'rr', u.id, true) && cp[u.p] >= bsCost) {
            var dArr = u.tr.dice || (u.tr.c != null ? [u.tr.a, u.tr.b, u.tr.c] : [u.tr.a, u.tr.b]);
            var minIdx = 0;
            dArr.forEach(function (v, idx) { if (v < dArr[minIdx]) minIdx = idx; });
            rrOpts.push({ kind: 'bs', u: u, dieIdx: minIdx + 1, dieVal: dArr[minIdx], cost: bsCost, p: u.p });
          }
        }
      });
    }
    if (state.cgFlow && state.cgFlow.stage === 'targets') {
      var chgU = units.find(function (z) { return z.id === state.cgFlow.uid; });
      var cRes = state.cgFlow.res || {};
      if (chgU && !(ai && chgU.p === 1) && !cRes.rr) {
        var cgCost = costOf(chgU.p, chgU.id, 1, 'rr');
        if (canS(chgU.p, 'rr', chgU.id) && cp[chgU.p] >= cgCost) {
          rrOpts.push({ kind: 'cg11e', u: chgU, cgFlow: state.cgFlow, cost: cgCost, p: chgU.p });
        }
      }
    }
    if (state.cb && state.cb.res && state.cb.res.st >= 1 && state.cb.res.st <= 3) {
      var rollP = state.cb.res.st === 3 ? (1 - state.cb.by) : state.cb.by;
      var cbUnitId = state.cb.res.st === 3 ? state.cb.tid : state.cb.uid;
      var cbCost = costOf(rollP, cbUnitId, 1, 'rr');
      if (!(ai && rollP === 1) && canS(rollP, 'rr', cbUnitId) && cp[rollP] >= cbCost) {
        rrOpts.push({ kind: 'cb', p: rollP, cost: cbCost });
      }
    }

    // New Orders (1 CP, once/battle): Redraw 1 Tactical Secondary card in Command Phase
    var noOpts = [];
    if (phase === 'Command' && !(ai && ap === 1)) {
      var pDeckNo = dk[ap] || { mode: 'tactical', deck: [], hand: [] };
      if (pDeckNo.mode !== 'fixed' && !pDeckNo.newOrdersUsed && cp[ap] >= 1 &&
          (pDeckNo.hand || []).length > 0 && (pDeckNo.deck || []).length > 0) {
        var rowsNo = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: ap, turnOwner: ap, onlyHand: true })) : [];
        (pDeckNo.hand || []).forEach(function (k) {
          var r0 = rowsNo.find(function (z) { return z.k === k; });
          noOpts.push({ k: k, name: r0 ? r0.n : k, cost: 1, p: ap });
        });
      }
    }

    var entry = {
      owOpts: owOpts,
      expOpts: expOpts,
      ciOpts: ciOpts,
      hiOpts: hiOpts,
      coOpts: coOpts,
      ecOpts: ecOpts,
      ggOpts: ggOpts,
      rrOpts: rrOpts,
      noOpts: noOpts
    };
    if (stBucket) stBucket.st[stKey] = entry;
    return Object.assign({}, entry, { canS: canS, costOf: costOf, coY: coY, ap: ap, dp: dp, phase: phase });
  }

  function renderInteractiveStratList(params, filterPlayer) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var cp = ctx.cp || state.cp || [0, 0];
    var ai = !!state.ai;
    var st = computeStratOptions(state, ctx);
    var ap = st.ap, dp = st.dp, phase = st.phase;
    var matchP = function (plIdx) { return filterPlayer == null || plIdx === filterPlayer; };

    var rrList = (st.rrOpts || []).filter(function (o) { return matchP(o.p); });
    var noList = (st.noOpts || []).filter(function (o) { return matchP(o.p); });
    var ggList = (st.ggOpts || []).filter(function (o) { return matchP(o.p); });
    var owList = (st.owOpts || []).filter(function (o) { return matchP(o.x.p); });
    var expList = (st.expOpts || []).filter(function (o) { return matchP(o.x.p); });
    var ciList = (st.ciOpts || []).filter(function (o) { return matchP(o.x.p); });
    var hiList = (st.hiOpts || []).filter(function (o) { return matchP(o.x.p); });
    var coList = (st.coOpts || []).filter(function () { return st.coY != null && matchP(st.coY); });
    var ecList = (st.ecOpts || []).filter(function (x) { return matchP(x.p); });

    var checkP = filterPlayer != null ? filterPlayer : (ai ? 0 : ap);
    var whyUnavailable = function (code, baseCost, reqPhase, ownerP, customHint) {
      var targetP = ownerP != null ? ownerP : checkP;
      if (!st.canS(targetP, code)) return '\u2714 Used this phase';
      if (reqPhase && phase !== reqPhase) return reqPhase + ' phase';
      if ((cp[targetP] || 0) < baseCost) return 'Need ' + baseCost + ' CP';
      return customHint;
    };

    var rows = [
      {
        key: 'rr',
        title: 'Command Re-Roll (1 CP)',
        ready: rrList.length > 0,
        why: whyUnavailable('rr', 1, null, checkP, 'Active during Battleshock, Charge or Combat dice rolls'),
        buttons: rrList.map(function (o, i) {
          if (o.kind === 'bs') {
            return html`<button key=${'irr_bs_' + o.u.id + '_' + i} className="u sg" style=${{ fontWeight: 700 }}
              onClick=${function () {
                markWeDpDiscountIfUsed(o.u, state, ctx);
                if (actions.reBs) actions.reBs(o.u, o.dieIdx);
              }}>\u26a1 Command Re-Roll (${o.cost} CP): ${o.u.label} Battleshock die ${o.dieIdx} (rolled ${o.dieVal})</button>`;
          }
          if (o.kind === 'cg11e') {
            return html`<button key=${'irr_cg_' + o.u.id} className="u sg" style=${{ fontWeight: 700 }}
              onClick=${function () { execRerollCharge11e(o.u, o.cgFlow, false, o.cost, state, ctx, actions); }}>
              \u26a1 Command Re-Roll (${o.cost} CP): Re-roll ${o.u.label} 2D6 Charge (${o.cgFlow.maxDist}")
            </button>`;
          }
          return html`<button key=${'irr_cb_' + i} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              forcePanelRefresh(state, ctx, actions, 'Click any failed die chip directly inside the open Combat Modal to re-roll it for ' + o.cost + ' CP!');
            }}>\u26a1 Command Re-Roll (${o.cost} CP): Ready \u2014 click any die chip in Combat Modal</button>`;
        })
      },
      {
        key: 'no',
        title: 'New Orders (1 CP)',
        ready: noList.length > 0,
        why: phase !== 'Command' ? 'Command phase (once/battle)' : ((cp[checkP] || 0) < 1 ? 'Need 1 CP' : 'Used or no Tactical card to redraw'),
        buttons: noList.map(function (o) {
          return html`<button key=${'ino_' + o.k} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () { if (actions.redrawCard) actions.redrawCard(o.k); }}>
            \u26a1 New Orders (1 CP): Redraw "${o.name}"
          </button>`;
        })
      },
      {
        key: 'gg',
        title: 'Go to Ground (1 CP)',
        ready: ggList.length > 0,
        why: whyUnavailable('gg', 1, 'Shooting', ai ? 0 : dp, 'When your Infantry is targeted in Shooting'),
        buttons: ggList.map(function (o) {
          return html`<button key=${'igg_' + o.t.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () { execGoToGround(o.t, o.cost, state, ctx, actions); }}>
            \u26a1 Go to Ground (${o.cost} CP): ${o.t.label} (+Cover &amp; 6++ Invuln)
          </button>`;
        })
      },
      {
        key: 'ow',
        title: 'Fire Overwatch (1 CP)',
        ready: owList.length > 0,
        why: whyUnavailable('ow', 1, 'Movement', ai ? 0 : dp, ap === checkP ? 'Opponent\u2019s Movement phase' : 'No unengaged unit with LoS & range \u226424"'),
        buttons: owList.map(function (o) {
          return html`<button key=${'iow_' + o.x.id + '_' + o.o2.id} className="u sg" style=${{ fontWeight: 700 }}
            title=${'Fires all eligible ranged weapons: ' + o.wNames.join(', ')}
            onClick=${function () {
              markWeDpDiscountIfUsed(o.x, state, ctx);
              var ch = R.chain ? R.chain(o.chain) : o.chain;
              if (actions.setOpenPop) actions.setOpenPop(null);
              if (actions.say) actions.say('Player ' + (o.x.p ? 'B' : 'A') + ' declares Fire Overwatch (' + o.cost + ' CP): ' + o.x.label + ' (' + o.wSummary + ') \u2192 ' + o.o2.label + '!');
              if (actions.setQa) actions.setQa(ch[1] || null);
              if (actions.setCb) actions.setCb(ch[0]);
            }}>\u26a1 Fire Overwatch (${o.cost} CP): ${o.x.label} (${o.wSummary}) \u2192 ${o.o2.label}</button>`;
        })
      },
      {
        key: 'exp',
        title: 'Explosives (1 CP)',
        ready: expList.length > 0,
        why: whyUnavailable('exp', 1, 'Shooting', checkP, 'Need unengaged Infantry \u22648" of visible unengaged enemy'),
        buttons: expList.map(function (o) {
          return html`<button key=${'iex_' + o.x.id + o.t.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(o.x, state, ctx);
              if (actions.runExplosives) actions.runExplosives(o.x, o.t);
            }}>\u26a1 Explosives (${o.cost} CP): ${o.x.label} \u2192 ${o.t.label} (6D6, 4+ = 1 MW)</button>`;
        })
      },
      {
        key: 'ci',
        title: 'Crushing Impact (1 CP)',
        ready: ciList.length > 0,
        why: whyUnavailable('ci', 1, 'Charge', checkP, 'After a Monster/Vehicle finishes a Charge move'),
        buttons: ciList.map(function (o) {
          return html`<button key=${'ici_' + o.x.id + o.t.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(o.x, state, ctx);
              if (actions.runCrush) actions.runCrush(o.x, o.t);
            }}>\u26a1 Crushing Impact (${o.cost} CP): ${o.x.label} rams ${o.t.label}</button>`;
        })
      },
      {
        key: 'hi',
        title: 'Heroic Intervention (1 CP)',
        ready: hiList.length > 0,
        why: whyUnavailable('hi', 1, 'Charge', ai ? 0 : dp, ap === checkP ? 'Opponent\u2019s Charge phase' : 'No unengaged unit within counter-charge range'),
        buttons: hiList.map(function (o) {
          return html`<button key=${'ihi_' + o.x.id + o.mode} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(o.x, state, ctx);
              if (actions.declareCharge11e) actions.declareCharge11e(o.x, { heroicMode: o.mode });
            }}>\u26a1 Heroic Intervention (${o.cost} CP, ${o.mode === 'fray' ? '\u22646"' : '\u226412"'}): ${o.x.label} (${o.minDist.toFixed(1)}")</button>`;
        })
      },
      {
        key: 'co',
        title: 'Counter-Offensive (2 CP)',
        ready: coList.length > 0,
        why: whyUnavailable('co', 2, 'Fight', st.coY != null ? st.coY : checkP, 'Available right after an enemy unit fights'),
        buttons: coList.map(function (x) {
          var cost = st.costOf(st.coY, x.id, 2, 'co');
          return html`<button key=${'ico_' + x.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(x, state, ctx);
              if (actions.useCounterOffensive) actions.useCounterOffensive(st.coY, x, cost);
            }}>\u26a1 Counter-Offensive (${cost} CP): ${x.label} interrupts to fight next</button>`;
        })
      },
      {
        key: 'ec',
        title: 'Epic Challenge (1 CP)',
        ready: ecList.length > 0,
        why: whyUnavailable('ec', 1, 'Fight', checkP, 'Need engaged Character unit that has not fought'),
        buttons: ecList.map(function (x) {
          var cost = st.costOf(x.p, x.id, 1, 'ec');
          return html`<button key=${'iec_' + x.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(x, state, ctx);
              if (actions.useEpicChallenge) actions.useEpicChallenge(x, cost);
            }}>\u26a1 Epic Challenge (${cost} CP): ${x.label} gains [PRECISION]</button>`;
        })
      }
    ];

    // Sort ready items to top so playable Stratagems jump right to the eye while keeping every Stratagem visible in-place
    var readyRows = rows.filter(function (r) { return r.ready; });
    var idleRows = rows.filter(function (r) { return !r.ready; });

    return html`<div>
      ${readyRows.map(function (r) { return html`<div key=${'sr_' + r.key} style=${{ marginBottom: '3px' }}>${r.buttons}</div>`; })}
      ${idleRows.map(function (r) {
        return html`<button key=${'si_' + r.key} className="u" disabled=${true}
          style=${{ opacity: 0.58, fontSize: '11.5px', padding: '4px 7px', margin: '2px 0' }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '6px' }}>
            <b>${r.title}</b>
            <small className="mute" style=${{ textAlign: 'right' }}>${r.why}</small>
          </div>
        </button>`;
      })}
    </div>`;
  }

  /* ---- Top Scoreboard, CP & Open Secondary Objectives Bar ---- */

  function topScoreBar(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var cp = ctx.cp || state.cp || [0, 0];
    var pain = ctx.pain || state.pain || [0, 0];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var vp = state.vp || [[0, 0], [0, 0]];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var over = !!state.over;
    var ai = !!state.ai;
    var aiTurn = !!state.aiTurn;
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };

    var renderSideBar = function (idx) {
      var rowsP = R.secRows
        ? R.secRows(Object.assign({}, ctx, { secPlayer: idx, turnOwner: ap, vp: vp, onlyHand: true }))
        : [];
      var pDeck = dk[idx] || { deck: [], hand: [], disc: [] };
      var hand = pDeck.hand || [];
      var isDrukhari = arm[idx] && arm[idx].f === 'drukhari';

      return html`<div style=${{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
        <span className=${'tag' + idx} style=${{ fontWeight: 700 }}>
          Player ${idx ? 'B' : 'A'}${ai ? (idx ? ' (AI)' : ' (YOU)') : ''}
        </span>
        <span className="chip" style=${{ padding: '2px 8px', fontWeight: 700 }}>
          VP: ${tot(idx)} <small className="mute" style=${{ fontWeight: 400 }}>(P ${vp[idx][0]} \u00b7 S ${vp[idx][1]})</small>
        </span>
        <span className="chip y" style=${{ padding: '2px 8px', fontWeight: 700 }}>
          CP: ${cp[idx]}
        </span>
        ${isDrukhari ? html`<span className="chip" style=${{ padding: '2px 7px' }}>Pain: ${pain[idx]}</span>` : null}
        ${arm[idx] && arm[idx].f === 'worldeaters' && hasDet(arm[idx], 'Khorne Daemonkin') ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>BTP: ${arm[idx].btp || 0}</span>` : null}
        ${arm[idx] && arm[idx].f === 'imperialknights' ? html`<span className=${'chip' + (arm[idx].ikHonoured ? ' y' : '')} style=${{ padding: '2px 7px', fontWeight: 700 }}>${arm[idx].ikHonoured ? '★ Honoured' : 'Chivalric'}</span>` : null}
        ${arm[idx] && arm[idx].f === 'chaosknights' ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>Dread ${9 + ((ckDefaultDreadsFor(arm[idx], bt.round).dominion) ? 3 : 0)}"</span>` : null}
        ${arm[idx] && arm[idx].f === 'votann' ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>YP ${arm[idx].yp || 0} (${lovStanceOf(arm[idx]) === 'fortify' ? 'Fortify' : 'Hostile'})</span>` : null}
        ${arm[idx] && isSmChapter(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>${arm[idx].smDoctrineRound === bt.round && arm[idx].smDoctrine ? arm[idx].smDoctrine.toUpperCase() : 'Doctrines'}</span>` : null}
        ${arm[idx] && isThousandSonsFid(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>Cabal</span>` : null}
        ${arm[idx] && isEmperorsChildrenFid(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>${hasDet(arm[idx], 'Coterie of the Conceited') ? ('Pact ' + (arm[idx].ecPactPts != null ? arm[idx].ecPactPts : Math.max(0, (bt.round - 1) * 2))) : 'Thrill Seekers'}</span>` : null}
        ${arm[idx] && isSororitasFid(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>MD ${(arm[idx].miracleDice || []).length}</span>` : null}
        ${arm[idx] && isNecronsFid(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>Reanimation</span>` : null}
        ${arm[idx] && isAdmechFid(arm[idx].f) ? html`<span className="chip y" style=${{ padding: '2px 7px', fontWeight: 700 }}>${arm[idx].doctrinaImperative === 'protector' ? 'Protector' : arm[idx].doctrinaImperative === 'conqueror' ? 'Conqueror' : 'Doctrinas'}</span>` : null}
        <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <small className="mute">Secondaries:</small>
          ${hand.length
            ? hand.map(function (k) {
                var r = rowsP.find(function (z) { return z.k === k; });
                return html`<span key=${'sec_' + idx + '_' + k}
                  className=${'chip' + (r && r.vp ? ' y' : '')}
                  style=${{ padding: '2px 7px', fontSize: '12px', cursor: 'help' }}
                  ...${hvProps(actions, { t: 'sec', p: idx, k: k }, 1)}>
                  ${r ? r.n : k}${r && r.vp ? ' (+' + r.vp + ' VP \u2714)' : (r ? ' (' + r.v + ')' : '')}
                </span>`;
              })
            : html`<span className="mute" style=${{ fontSize: '12px', cursor: 'help' }}
                ...${hvProps(actions, { t: 'sec', p: idx, k: '' }, 1)}>
                (0 active \u00b7 Deck ${pDeck.deck.length})
              </span>`}
        </span>
      </div>`;
    };

    return html`<div className="panel sans" style=${{
      margin: '6px 10px 0',
      padding: '7px 12px',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '10px'
    }}>
      ${renderSideBar(0)}
      <div style=${{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
        <span>
          Round ${Math.min(bt.round, 5)}/5 \u00b7 ${over ? 'Game Over' : html`${tag(ap)} \u2014 <b>${phase}</b>`}
        </span>
        <button className="go" style=${{ padding: '3px 10px' }} disabled=${over || aiTurn}
          onClick=${function () { if (actions.nextPhase) actions.nextPhase(); }}>
          Next Phase \u203a
        </button>
      </div>
      ${renderSideBar(1)}
    </div>`;
  }

  /* ---- Right-Panel Contextual Command Points & Stratagems Box ---- */

  function cpQuickPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var stPre = computeStratOptions(state, ctx);
    var hasDefReactive = !!(stPre.owOpts.length || (stPre.hiOpts && stPre.hiOpts.length) || stPre.coOpts.length || (stPre.ggOpts && stPre.ggOpts.length));
    if (ai && state.aiTurn && !hasDefReactive) return null;

    var st = computeStratOptions(state, ctx);
    var activeHuman = ai ? 0 : ap;
    var discountUnits = units.filter(function (z) {
      return z.p === activeHuman && z.status === 'placed' && !z.freeStratUsed &&
        (hasU(z, 'Grand Master') || z.name === 'Grand Master in Nemesis Dreadknight' ||
         hasU(z, 'Commander Farsight') || hasU(z, 'Kroot War Shaper') ||
         z.name === 'Hyperadapted Raveners' || z.name === "Von Ryan's Leapers" ||
         (/^(Hive Tyrant|Winged Hive Tyrant)$/.test(z.name || '') && z.willRound !== getBT(state, ctx).round) ||
         (hasU(z, 'Ursula Creed') && z.creedRound !== getBT(state, ctx).round) ||
         (z.name === 'Canis Rex' && z.freebladeTurn !== getTNo(state, ctx)) ||
         (z.name === '\u00dbthar the Destined' && !((ctx.arm || state.arm || [])[activeHuman] && (ctx.arm || state.arm || [])[activeHuman].utharGrimRound === getBT(state, ctx).round)) ||
         (hasU(z, 'Memnyr Strategist') && z.memnyrPredRound !== getBT(state, ctx).round) ||
         (isSmChapter(((ctx.arm || state.arm || [])[activeHuman] || {}).f) && (hasU(z, /^Captain\b/) || /\bChapter Master\b/i.test(z.kw || ''))) ||
         (z.name === 'Daemon Prince of Khorne' && !((ctx.arm || state.arm || [])[activeHuman] && (ctx.arm || state.arm || [])[activeHuman].dpSlaughterRound === getBT(state, ctx).round)));
    });

    var hints = [];
    if (phase === 'Command') {
      hints.push('Command Re-Roll (1 CP): re-roll 1 die on any failed Battleshock test below.');
      hints.push('New Orders (1 CP, once per battle): discard 1 active Tactical Secondary and draw 1 replacement below.');
    } else if (phase === 'Movement') {
      hints.push('Fire Overwatch (1 CP, Defender): shoot an enemy unit within 24" on unmodified 6s.');
    } else if (phase === 'Shooting') {
      hints.push('Explosives (1 CP): unengaged Infantry within 8" rolls 6D6 (4+ = 1 MW)' + (st.expOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Command Re-Roll (1 CP): click any Hit, Wound, Save or Damage die in the Combat Modal.');
      hints.push('Go to Ground (1 CP, Defender): Infantry gains Benefit of Cover & 6+ Invuln in the Combat Modal.');
    } else if (phase === 'Charge') {
      hints.push('Command Re-Roll (1 CP): re-roll both 2D6 inside the Charge Modal.');
      hints.push('Crushing Impact (1 CP): Monster/Vehicle that charged rolls T D6 (5+ = 1 MW)' + (st.ciOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Heroic Intervention (1 CP, Defender): counter-charge an enemy unit (no Charge bonus)' + ((st.hiOpts && st.hiOpts.length) ? ' \u2014 READY:' : '.'));
    } else if (phase === 'Fight') {
      hints.push('Epic Challenge (1 CP): Character melee weapons gain [PRECISION]' + (st.ecOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Counter-Offensive (2 CP): interrupt and fight next after an enemy fights' + (st.coOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Command Re-Roll (1 CP): click any Hit, Wound, Save or Damage die in the Combat Modal.');
    } else if (phase === 'End of Turn') {
      hints.push('End-of-Turn Discard (+1 CP): discard 1+ unscored Tactical Secondary cards below to gain +1 CP.');
    }

    return html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)', marginBottom: '10px' }}>
      <div className="row" style=${{ alignItems: 'center' }}>
        <b>Command Points &amp; Stratagems (${phase})</b>
        <span className="chip y" style=${{ padding: '1px 8px', fontWeight: 700 }}>
          ${ai ? 'Your CP: ' + cp[0] : 'A: ' + cp[0] + ' CP \u00b7 B: ' + cp[1] + ' CP'}
        </span>
      </div>
      ${discountUnits.length ? html`<small className="ok" style=${{ display: 'block', marginTop: '2px' }}>
        -1 CP Stratagem discount ready on: ${discountUnits.map(function (z) { return z.label; }).join(', ')}
      </small>` : null}
      <div className="mute" style=${{ fontSize: '12px', marginTop: '3px' }}>
        ${hints.map(function (h, idx) { return html`<div key=${idx}>\u2022 ${h}</div>`; })}
      </div>
      ${stratHeal(params)}
      ${pounceO(params)}
      ${st.owOpts.map(function (o) {
        return html`<button key=${'qow' + o.x.id + '_' + o.o2.id} className="u"
          title=${'Fires all eligible ranged weapons: ' + o.wNames.join(', ')}
          onClick=${function () {
            markWeDpDiscountIfUsed(o.x, state, ctx);
            var ch = R.chain ? R.chain(o.chain) : o.chain;
            if (actions.say) actions.say('Player ' + (o.x.p ? 'B' : 'A') + ' declares Fire Overwatch (' + o.cost + ' CP): ' + o.x.label + ' (' + o.wSummary + ') \u2192 ' + o.o2.label + '!');
            if (actions.setQa) actions.setQa(ch[1] || null);
            if (actions.setCb) actions.setCb(ch[0]);
          }}>Overwatch (${o.cost} CP): ${o.x.label} (${o.wSummary}) \u2192 ${o.o2.label}</button>`;
      })}
      ${st.expOpts.map(function (o) {
        return html`<button key=${'qex' + o.x.id + o.t.id} className="u"
          onClick=${function () { if (actions.runExplosives) actions.runExplosives(o.x, o.t); }}>
          Explosives (${o.cost} CP): ${o.x.label} \u2192 ${o.t.label}
        </button>`;
      })}
      ${st.ciOpts.map(function (o) {
        return html`<button key=${'qci' + o.x.id + o.t.id} className="u"
          onClick=${function () { if (actions.runCrush) actions.runCrush(o.x, o.t); }}>
          Crushing Impact (${o.cost} CP): ${o.x.label} rams ${o.t.label}
        </button>`;
      })}
      ${(st.hiOpts || []).map(function (o) {
        return html`<button key=${'qhi' + o.x.id + o.mode} className="u"
          onClick=${function () { if (actions.declareCharge11e) actions.declareCharge11e(o.x, { heroicMode: o.mode }); }}>
          Heroic Intervention (${o.cost} CP, ${o.mode === 'fray' ? 'Into the Fray \u22646"' : 'Leap to Defend'}): ${o.x.label} (${o.minDist.toFixed(1)}")
        </button>`;
      })}
      ${st.coOpts.map(function (x) {
        var cost = st.costOf(st.coY, x.id, 2);
        return html`<button key=${'qco' + x.id} className="u"
          onClick=${function () { if (actions.useCounterOffensive) actions.useCounterOffensive(st.coY, x, cost); }}>
          Counter-Offensive (${cost} CP): ${x.label} fights next
        </button>`;
      })}
      ${st.ecOpts.map(function (x) {
        var cost = st.costOf(x.p, x.id, 1);
        return html`<button key=${'qec' + x.id} className="u"
          onClick=${function () { if (actions.useEpicChallenge) actions.useEpicChallenge(x, cost); }}>
          Epic Challenge (${cost} CP): ${x.label} gains [PRECISION]
        </button>`;
      })}
    </div>`;
  }

  function stratPanel0(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var st = computeStratOptions(state, ctx);
    var canS = st.canS;
    var costOf = st.costOf;
    var dp = st.dp;
    var coY = st.coY;
    var phase = st.phase;
    var owOpts = st.owOpts, expOpts = st.expOpts, ciOpts = st.ciOpts, hiOpts = st.hiOpts || [], coOpts = st.coOpts, ecOpts = st.ecOpts;

    var stratNames = {
      ow: 'Overwatch',
      rr: 'Re-Roll',
      gg: 'Go to Ground',
      co: 'Counter-Offensive',
      ec: 'Epic Challenge',
      exp: 'Explosives',
      ci: 'Crushing Impact',
      hi: 'Heroic Intervention'
    };
    var usedSummary = [0, 1].map(function (plIdx) {
      var used = ['ow', 'rr', 'gg', 'co', 'ec', 'exp', 'ci', 'hi']
        .filter(function (n) { return !canS(plIdx, n); })
        .map(function (n) { return stratNames[n]; });
      return 'Player ' + (plIdx ? 'B' : 'A') + ': ' + (used.join(', ') || 'none');
    }).join('; ');

    var riledUnits = units.filter(function (x) { return x.ru; });

    return html`<div>
      <h3>Stratagems (15.01)</h3>
      ${stratHeal(params)}
      <p className="mute">Max 1 use per stratagem AND max 1 stratagem per unit per phase. Battle-shocked units ineligible. Used: ${usedSummary}.</p>
      <p className="mute">CP: A ${cp[0]}, B ${cp[1]}${riledUnits.length ? '. Riled Up: ' + riledUnits.map(function (x) { return x.label; }).join(', ') : ''}</p>
      <p className="mute">
        <b>Command Re-Roll</b> (15.02): click a die in the Math Modal (Charge re-rolls both 2D6).<br/>
        <b>Go to Ground</b> (1 CP): defender Infantry in Math Modal.
      </p>
      <p>
        <b>Fire Overwatch</b> (15.08\u201315.09, ${tag(dp)}): ${phase === 'Movement'
          ? 'End of opponent\u2019s Movement Phase \u2014 unengaged non-Titanic units fire all eligible ranged weapons within 24" (Snap Shooting: unmodified 6s only, no Crit Hits, no Hit re-rolls, no Firing Deck).'
          : 'available only at the end of your opponent\u2019s Movement Phase.'}
      </p>
      ${owOpts.map(function (o) {
        return html`<button key=${o.x.id + '_' + o.o2.id} className="u"
          title=${'Fires all eligible ranged weapons: ' + o.wNames.join(', ')}
          onClick=${function () {
            markWeDpDiscountIfUsed(o.x, state, ctx);
            var ch = R.chain ? R.chain(o.chain) : o.chain;
            if (actions.say) actions.say('Player ' + (o.x.p ? 'B' : 'A') + ' declares Fire Overwatch (' + o.cost + ' CP): ' + o.x.label + ' (' + o.wSummary + ') \u2192 ' + o.o2.label + '!');
            if (actions.setQa) actions.setQa(ch[1] || null);
            if (actions.setCb) actions.setCb(ch[0]);
          }}>${o.x.label} (${o.wSummary}) \u2192 ${o.o2.label} (${o.cost} CP)</button>`;
      })}

      ${expOpts.length ? html`<div>
        <p><b>Explosives</b> (15.05, Shooting, 8"): roll 6D6; each 4+ inflicts 1 Mortal Wound.</p>
        ${expOpts.map(function (o) {
          return html`<button key=${'ex' + o.x.id + o.t.id} className="u"
            onClick=${function () { if (actions.runExplosives) actions.runExplosives(o.x, o.t); }}>
            ${o.x.label} \u2192 ${o.t.label} (${o.cost} CP)
          </button>`;
        })}
      </div>` : null}

      ${ciOpts.length ? html`<div>
        <p><b>Crushing Impact</b> (15.06, post-Charge Monster/Vehicle): roll T D6; 5+ = 1 MW to target, 1 = 1 MW to self (max 6).</p>
        ${ciOpts.map(function (o) {
          return html`<button key=${'ci' + o.x.id + o.t.id} className="u"
            onClick=${function () { if (actions.runCrush) actions.runCrush(o.x, o.t); }}>
            ${o.x.label} rams ${o.t.label} (${o.cost} CP)
          </button>`;
        })}
      </div>` : null}

      ${hiOpts.length ? html`<div>
        <p><b>Heroic Intervention</b> (15.11, ${tag(dp)}): counter-charge an enemy unit in opponent\u2019s Charge Phase (does not grant Fights First).</p>
        ${hiOpts.map(function (o) {
          return html`<button key=${'hi' + o.x.id + o.mode} className="u"
            onClick=${function () { if (actions.declareCharge11e) actions.declareCharge11e(o.x, { heroicMode: o.mode }); }}>
            ${o.x.label} \u2014 ${o.mode === 'fray' ? 'Into the Fray (max 6")' : 'Leap to Defend (\u226412")'} (${o.cost} CP)
          </button>`;
        })}
      </div>` : null}

      ${coOpts.length ? html`<div>
        <p><b>Counter-Offensive</b> (15.12, ${tag(coY)}): one eligible unit gains Fights First and fights next.</p>
        ${coOpts.map(function (x) {
          var cost = costOf(coY, x.id, 2);
          return html`<button key=${x.id} className="u"
            onClick=${function () {
              if (actions.useCounterOffensive) actions.useCounterOffensive(coY, x, cost);
            }}>${x.label} (${cost} CP)</button>`;
        })}
      </div>` : null}

      ${ecOpts.length ? html`<div>
        <p><b>Epic Challenge</b> (15.03): Character's melee weapons gain [PRECISION].</p>
        ${ecOpts.map(function (x) {
          var cost = costOf(x.p, x.id, 1);
          return html`<button key=${x.id} className="u"
            onClick=${function () {
              if (actions.useEpicChallenge) actions.useEpicChallenge(x, cost);
            }}>${pl(x.p)}: ${x.label} (${cost} CP)</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function gkGatePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var cfg = ctx.cfg || state.cfg || { points: 1000 };
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;

    if (!arm[dp] || arm[dp].f !== 'greyknights' || (ai && dp === 1)) return null;
    if (phase !== 'Fight' && phase !== 'End of Turn') return null;

    var lim = cfg.points >= 2000 ? 3 : cfg.points >= 1000 ? 2 : 1;
    var gateState = state.gkGate || { tNo: -1, count: 0 };
    var used = gateState.tNo === curT ? gateState.count : 0;
    var left = Math.max(0, lim - used);

    var eligible = units.filter(function (x) {
      return x.p === dp && x.status === 'placed' && (x.models || []).length &&
        /Psyker/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx));
    });

    return html`<div className="step">
      <b>Gate of Infinity (${tag(dp)})</b> <small className="mute">${used}/${lim} picked up this turn</small><br/>
      <small className="mute">End of opponent\u2019s Fight / Turn: remove up to ${lim} unengaged Grey Knights Psyker unit${lim > 1 ? 's' : ''} into Strategic Reserves to Deep Strike next turn.</small>
      ${left > 0
        ? (eligible.length
            ? eligible.map(function (x) {
                return html`<button key=${'gi' + x.id} className="u"
                  onClick=${function () { if (actions.gatePickup) actions.gatePickup(x, false); }}>
                  Gate Pickup: ${x.label} \u2192 Reserves
                </button>`;
              })
            : html`<div><small className="mute">No unengaged Grey Knights Psyker unit available.</small></div>`)
        : html`<div><small className="ok">Gate of Infinity limit reached (${used}/${lim}) for this turn.</small></div>`}
    </div>`;
  }

  function tyrOpponentPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var shadowUsed = ctx.shadowUsed || state.shadowUsed || [false, false];
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;

    if (!arm[dp] || arm[dp].f !== 'tyranids' || (ai && dp === 1)) return null;

    var blocks = [];

    // Reactive Shadow in the Warp & Old One Eye Regeneration during opponent's Command Phase
    if (phase === 'Command') {
      var hasSynOnBoard = units.some(function (x) {
        return x.p === dp && x.status === 'placed' && (x.models || []).length && /\bSynapse\b/i.test(x.kw || '');
      });
      if (!shadowUsed[dp] && hasSynOnBoard) {
        blocks.push(html`<div key="tyr_sitw_opp" className="step">
          <b>Shadow in the Warp (${tag(dp)})</b> <small className="mute">(once per battle)</small><br/>
          <small className="mute">Unleash in your opponent\u2019s Command Phase: every enemy unit on the board takes a Battle-shock test (-1 within 6" of Synapse, -1 if a Neurotyrant is on the board).</small><br/>
          <button className="go" onClick=${function () { if (actions.shadowAct) actions.shadowAct(dp); }}>
            Unleash Shadow in the Warp!
          </button>
        </div>`);
      }

      units
        .filter(function (x) {
          return x.p === dp && x.status === 'placed' && hasU(x, 'Old One Eye') && dmgOf(x) > 0 && x.ooeHeal !== curT;
        })
        .forEach(function (x) {
          blocks.push(html`<div key=${'ooe_opp_' + x.id} className="step">
            <b>Regenerating Monstrosity (${tag(dp)})</b><br/>
            <button className="u" onClick=${function () { if (actions.oldOneEyeHeal) actions.oldOneEyeHeal(x); }}>
              ${x.label}: Heal D3 Wounds (${dmgOf(x)} lost)
            </button>
          </div>`);
        });
    }

    // End of Fight / End of Opponent's Turn Burrow (The Red Terror & Raveners)
    if (phase === 'Fight' || phase === 'End of Turn') {
      var burrowElig = units.filter(function (x) {
        if (x.p !== dp || x.status !== 'placed' || !(x.models || []).length) return false;
        if (R.eng && R.eng(x, ctx)) return false;
        if (phase === 'Fight' && x.name === 'The Red Terror') return true;
        if (phase === 'End of Turn' && (/^(Raveners|Hyperadapted Raveners)$/.test(x.name || '') || x.ldr === 'Hyperadapted Raveners')) return true;
        return false;
      });
      if (burrowElig.length) {
        blocks.push(html`<div key="tyr_burrow_opp" className="step">
          <b>Subterranean Burrow (${tag(dp)})</b><br/>
          <small className="mute">Remove unengaged burrower unit(s) into Strategic Reserves to re-emerge via Deep Strike.</small>
          ${burrowElig.map(function (x) {
            return html`<button key=${'brw_' + x.id} className="u"
              onClick=${function () { if (actions.burrowPickup) actions.burrowPickup(x); }}>
              Burrow to Reserves: ${x.label}
            </button>`;
          })}
        </div>`);
      }
    }

    return blocks.length ? html`<div>${blocks}</div>` : null;
  }

  function cdPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'chaosdaemons' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'chaosdaemons' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'chaosdaemons') return null;

    var sideCd = arm[pIdx];
    var cdHooks = R.getFactionHooks ? R.getFactionHooks('chaosdaemons') : null;
    var status = (cdHooks && typeof cdHooks.computeShadowZoneStatus === 'function')
      ? cdHooks.computeShadowZoneStatus(pIdx, ctx)
      : { ownDz: true, nml: false, oppDz: false, nmlHeld: 0, nmlTot: 0, oppHeld: 0, oppTot: 0 };
    var gardens = Array.isArray(sideCd.seededGardens) ? sideCd.seededGardens : [];
    var isIncursion = hasDet(sideCd, 'Daemonic Incursion');
    var isExcess = hasDet(sideCd, 'Legion of Excess');

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var inShadowCount = (cdHooks && typeof cdHooks.isInShadowOfChaos === 'function')
      ? myPlaced.filter(function (u) { return cdHooks.isInShadowOfChaos(u, pIdx, ctx); }).length
      : 0;

    var dps = myPlaced.filter(function (u) { return u.name === 'Daemon Prince of Chaos' && u.unholyVigourTurn !== curT && !u.unholyVigourUsed; });
    var chargingSlaanesh = (isExcess && phase === 'Fight')
      ? myPlaced.filter(function (u) { return u.chg && /\bSlaanesh\b/i.test(u.kw || ''); })
      : [];

    var activeZones = ['Own DZ']
      .concat(status.nml ? ["No Man's Land"] : [])
      .concat(status.oppDz ? ["Opponent DZ"] : [])
      .concat(gardens.length ? [gardens.length + ' Garden' + (gardens.length > 1 ? 's' : '')] : []);

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>The Shadow of Chaos</h3>
        <span className=${'chip' + ((status.nml || status.oppDz) ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${inShadowCount}/${myPlaced.length} in Shadow
        </span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        <b>Daemonic Manifestation:</b> Friendly Daemons in your Shadow of Chaos get <b>+1</b> to Battle-shock tests (passing heals D3 W).<br/>
        <b>Daemonic Terror:</b> Enemies in your Shadow of Chaos (or within 6" of a Greater Daemon) suffer <b>−1</b> to Battle-shock tests and take <b>D3 Mortal Wounds</b> on failure.
      </p>` : null}

      <div className="step" style=${{ borderLeftColor: (status.nml || status.oppDz) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <b>Corrupted Zones:</b> ${activeZones.join(' · ')}<br/>
        <small className="mute">
          No Man’s Land Objectives: <b>${status.nmlHeld}/${status.nmlTot}</b> controlled${status.nml ? ' (✔ Corrupted!)' : ' (need ≥ half)'} ·
          Opponent DZ Objectives: <b>${status.oppHeld}/${status.oppTot}</b>${status.oppDz ? ' (✔ Corrupted!)' : ''}
        </small>
        ${isIncursion ? html`<div style=${{ marginTop: '3px' }}>
          <small className="ok"><b>Warp Rifts (Daemonic Incursion):</b> Deep Strike wholly inside Shadow of Chaos or within 6" of a Greater Daemon / Be’lakor can set up <b>&gt;6"</b> from enemies (+1 Charge).</small>
        </div>` : null}
      </div>

      ${dps.map(function (dpU) {
        return html`<div key=${'uv_' + dpU.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Unholy Vigour (${dpU.label})</b> <small className="mute">(once per battle: 3+ Invulnerable Save this phase)</small>
          <button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
            dpU.unholyVigourUsed = true;
            dpU.unholyVigourTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + dpU.label + ' activates Unholy Vigour (3+ Invulnerable Save this phase)!');
          }}>⚡ Activate Unholy Vigour (3++ Invuln)</button>
        </div>`;
      })}

      ${chargingSlaanesh.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Seductive Gambit (Legion of Excess)</b><br/>
        <small className="mute">Trade Fights First on a charging Slaanesh unit to re-roll melee Hit 1s &amp; Wound 1s (or ALL Hit rolls inside Shadow of Chaos):</small>
        ${chargingSlaanesh.map(function (su) {
          var inSh = cdHooks && cdHooks.isInShadowOfChaos && cdHooks.isInShadowOfChaos(su, pIdx, ctx);
          var defaultOn = !/^(Daemonettes|The Masque of Slaanesh)$/.test(su.name || '') && !!inSh;
          var activeOn = su.seductiveGambit === true || (su.seductiveGambit !== false && defaultOn);
          return html`<button key=${'sg_' + su.id} className=${'u' + (activeOn ? ' act sg' : '')}
            onClick=${function () {
              su.seductiveGambit = !activeOn;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + su.label + (su.seductiveGambit ? ' activates Seductive Gambit!' : ' keeps Fights First.'));
            }}>
            ${activeOn ? '✔ Seductive Gambit ON: ' : 'Enable Seductive Gambit: '}${su.label}${inSh ? ' [In Shadow]' : ''}
          </button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function csmPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'chaosspacemarines' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'chaosspacemarines' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'chaosspacemarines') return null;

    var sideCsm = arm[pIdx];
    var defPact = sideCsm.csmDefaultPact || 'auto';
    var isVets = hasDet(sideCsm, 'Veterans of the Long War');
    var isZealots = hasDet(sideCsm, 'Pactbound Zealots');
    var isBile = hasDet(sideCsm, 'Creations of Bile');
    var enemiesPlaced = units.filter(function (u) { return u && u.p !== pIdx && u.status === 'placed' && (u.models || []).length; });
    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });

    var abaddon = myPlaced.find(function (u) { return u.name === 'Abaddon the Despoiler' || u.ldr === 'Abaddon the Despoiler'; });
    var apostle = myPlaced.find(function (u) { return hasU(u, 'Dark Apostle') && !u.demagogueUsed; });
    var shockedNearApostle = apostle
      ? myPlaced.filter(function (u) { return u.bs && (!R.edU || R.edU(apostle, u, ctx) <= 12 + 1e-9); })
      : [];
    var spawns = myPlaced.filter(function (u) { return u.name === 'Chaos Spawn' && dmgOf(u) > 0 && u.spawnHealTurn !== curT; });

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Dark Pacts</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${defPact === 'auto' ? 'Auto Pact' : defPact === 'lethal' ? 'Lethal Hits' : defPact === 'sustained' ? 'Sustained 1' : 'Pacts Off'}
        </span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Heretic Astartes units making a Dark Pact gain <b>[Sustained Hits 1]</b> or <b>[Lethal Hits]</b> (or <b>both</b> within 6" of a Helbrute) and take a 2D6 Leadership test (fail = D3 Mortal Wounds; Chaos Icons re-roll).
      </p>` : null}

      <div className="step" style=${{ margin: '5px 0' }}>
        <label>
          <b>Default Dark Pact Doctrine:</b>
          <select style=${{ marginTop: '2px' }} value=${defPact} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { csmDefaultPact: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Dark Pact doctrine \u2192 ' + v + '.');
          }}>
            <option value="auto">Smart Auto ([Lethal Hits] vs High-T / [Sustained Hits 1] vs Equal/Low-T)</option>
            <option value="sustained">Always [Sustained Hits 1]</option>
            <option value="lethal">Always [Lethal Hits]</option>
            <option value="off">Decline Dark Pacts (No Risk)</option>
          </select>
        </label>

        ${isVets && enemiesPlaced.length ? html`<label style=${{ marginTop: '5px' }}>
          <b>Focus of Hatred (Veterans of the Long War \u2014 full Hit re-rolls):</b>
          <select style=${{ marginTop: '2px' }} value=${sideCsm.focusOfHatredId || ''} onChange=${function (e) {
            var v = e.target.value;
            var tgt = enemiesPlaced.find(function (z) { return z.id === v; });
            syncArmPatch(state, ctx, pIdx, { focusOfHatredId: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Focus of Hatred \u2192 ' + (tgt ? tgt.label : 'none') + '!');
          }}>
            <option value="">(select Focus of Hatred enemy target)</option>
            ${enemiesPlaced.map(function (eu) {
              return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
            })}
          </select>
        </label>` : null}

        ${isZealots ? html`<label style=${{ marginTop: '5px' }}>
          <b>Marks of Chaos (Pactbound Zealots \u2014 5+ Critical Hits):</b>
          <select style=${{ marginTop: '2px' }} value=${sideCsm.csmMark || 'undivided'} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { csmMark: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Pactbound Mark of Chaos \u2192 ' + v + '.');
          }}>
            <option value="undivided">Chaos Undivided (Re-roll Hit rolls of 1)</option>
            <option value="khorne">Mark of Khorne (5+ Crit Melee [Lethal Hits])</option>
            <option value="slaanesh">Mark of Slaanesh (5+ Crit Melee [Sustained Hits 1])</option>
            <option value="nurgle">Mark of Nurgle (5+ Crit Ranged [Sustained Hits 1])</option>
            <option value="tzeentch">Mark of Tzeentch (5+ Crit Ranged [Lethal Hits])</option>
          </select>
        </label>` : null}

        ${isBile ? html`<label style=${{ marginTop: '5px' }}>
          <b>Experimental Augmentations (Creations of Bile):</b>
          <select style=${{ marginTop: '2px' }} value=${sideCsm.bileAug || 'adrenal'} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { bileAug: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Creations of Bile augmentation \u2192 ' + v + '.');
          }}>
            <option value="adrenal">Hyper-adrenalised (+2" Move, +1 Charge &amp; +1 melee S)</option>
            <option value="sinews">Macro-tensile Sinews (+2" Move, +1 melee S &amp; +1 Attack)</option>
            <option value="carapace">Chitinous Carapace (+1 Toughness &amp; +1 melee S)</option>
          </select>
        </label>` : null}
      </div>

      ${abaddon ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>The Warmaster (${abaddon.label}, 6" Aura)</b>
        <select style=${{ marginTop: '3px' }} value=${abaddon.warmasterAura || sideCsm.abaddonAura || 'hatred'} onChange=${function (e) {
          var v = e.target.value;
          abaddon.warmasterAura = v;
          syncArmPatch(state, ctx, pIdx, { abaddonAura: v });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Abaddon Warmaster Aura \u2192 ' + v + '.');
        }}>
          <option value="hatred">Paragon of Hatred (6" Aura: re-roll Hit rolls)</option>
          <option value="invuln">Mark of Chaos Ascendant (6" Aura: 4+ Invulnerable Save)</option>
          <option value="lords">Lord of the Traitor Legions (6" Aura: re-roll Leadership &amp; Dark Pact tests)</option>
        </select>
      </div>` : null}

      ${shockedNearApostle.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Demagogue (${apostle.label}, once/battle)</b>
        ${shockedNearApostle.map(function (su) {
          return html`<button key=${'dap_' + su.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            apostle.demagogueUsed = true;
            su.bs = false;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Demagogue (' + apostle.label + ') clears Battle-shock on ' + su.label + '!');
          }}>\u26a1 Clear Battle-shock: ${su.label}</button>`;
        })}
      </div>` : null}

      ${spawns.map(function (sp) {
        return html`<div key=${'csh_' + sp.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Mutated Beyond Reason (${sp.label})</b>
          <button className="u sg" onClick=${function () {
            var h = R.rx ? R.rx('D3').t : 2;
            var done = false;
            sp.models = (sp.models || []).map(function (m) {
              var mx = m.mx != null ? m.mx : 4;
              var w = m.w != null ? m.w : mx;
              if (!done && w < mx) { done = true; return Object.assign({}, m, { w: Math.min(mx, w + h) }); }
              return m;
            });
            sp.spawnHealTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + sp.label + ' regains up to ' + h + ' wound(s)!');
          }}>\u26a1 Regain D3 Wounds (${dmgOf(sp)} lost)</button>
        </div>`;
      })}
    </div>`;
  }

  function aePanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btAe = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'aeldari' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'aeldari' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'aeldari') return null;

    var sideAe = arm[pIdx];
    var aeHooks = R.getFactionHooks ? R.getFactionHooks('aeldari') : null;
    var maxTok = (aeHooks && aeHooks.getMaxBattleFocusTokens) ? aeHooks.getMaxBattleFocusTokens(pIdx, ctx) : 2;
    if (sideAe.bfRound !== btAe.round) {
      syncArmPatch(state, ctx, pIdx, { bfRound: btAe.round, bfTokens: maxTok, bfMax: maxTok });
    }
    var tokNow = sideAe.bfTokens != null ? sideAe.bfTokens : maxTok;
    var selU = units.find(function (u) { return u.id === state.mu && u.p === pIdx && u.status === 'placed'; });
    var canBfSel = selU && aeHooks && aeHooks.canUnitUseBattleFocus && aeHooks.canUnitUseBattleFocus(selU, ctx);

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var eldrad = myPlaced.find(function (u) { return hasU(u, 'Eldrad Ulthran'); });
    var farseers = myPlaced.filter(function (u) { return hasU(u, 'Farseer') || hasU(u, 'Farseer Skyrunner'); });
    var spiritseers = myPlaced.filter(function (u) { return hasU(u, 'Spiritseer') && u.ishaTurn !== curT; });
    var yvraine = myPlaced.find(function (u) { return u.ldr === 'Yvraine' && bgAliveOf(u) < bgStartOf(u) && u.yvraineHealTurn !== curT; });

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Battle Focus (R${btAe.round})</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>Tokens: ${tokNow}/${maxTok}</span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Spend 1 <b>Battle Focus</b> token on a selected Asuryani / Corsair unit (or Wraith within 12" of a Psyker in Spirit Conclave) to trigger an <b>Agile Manoeuvre</b>.
      </p>` : null}

      ${selU && canBfSel && tokNow > 0 ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Agile Manoeuvres (${selU.label})</b>
        ${phase === 'Movement' && selU.bfSwiftTurn !== curT ? html`<button className="u sg" onClick=${function () {
          selU.bfSwiftTurn = curT;
          syncArmPatch(state, ctx, pIdx, { bfTokens: Math.max(0, tokNow - 1) });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 Battle Focus token: Swift as the Wind on ' + selU.label + ' (+' + (hasDet(sideAe, 'Warhost') ? 3 : 2) + '" Move)!');
        }}>\u26a1 Swift as the Wind (1 Token: +${hasDet(sideAe, 'Warhost') ? 3 : 2}" Move)</button>` : null}
        ${(phase === 'Movement' || phase === 'Charge') && selU.bfFlittingTurn !== curT ? html`<button className="u sg" onClick=${function () {
          selU.bfFlittingTurn = curT;
          syncArmPatch(state, ctx, pIdx, { bfTokens: Math.max(0, tokNow - 1) });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 Battle Focus token: Flitting Shadows on ' + selU.label + ' (Fire Overwatch blocked)!');
        }}>\u26a1 Flitting Shadows (1 Token: No Fire Overwatch)</button>` : null}
        ${phase === 'Movement' && /Vehicle/i.test(selU.kw || '') && selU.bfStarTurn !== curT ? html`<button className="u sg" onClick=${function () {
          selU.bfStarTurn = curT;
          syncArmPatch(state, ctx, pIdx, { bfTokens: Math.max(0, tokNow - 1) });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 Battle Focus token: Star Engines on ' + selU.label + ' ([Assault] on Advance)!');
        }}>\u26a1 Star Engines (1 Token: Shoot after Advance)</button>` : null}
        ${phase === 'Fight' && selU.chg && selU.bfSuddenTurn !== curT ? html`<button className="u sg" onClick=${function () {
          selU.bfSuddenTurn = curT;
          syncArmPatch(state, ctx, pIdx, { bfTokens: Math.max(0, tokNow - 1) });
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 Battle Focus token: Sudden Strike on ' + selU.label + ' (6" Pile-in & Consolidate)!');
        }}>\u26a1 Sudden Strike (1 Token: 6" Pile-in &amp; Consolidate)</button>` : null}
      </div>` : null}

      ${phase === 'Command' && ap === pIdx && eldrad ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Doom &amp; Diviner of Futures (${eldrad.label})</b>
        ${eldrad.cpTurn !== curT ? html`<button className="u sg" onClick=${function () {
          eldrad.cpTurn = curT;
          gainCpFallback(pIdx, 1, state, ctx, actions);
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Diviner of Futures (' + eldrad.label + ') generates +1 CP!');
        }}>\u26a1 Diviner of Futures (+1 CP)</button>` : null}
        ${eldrad.doomCastTurn !== curT ? visT(eldrad, 18, ctx).map(function (t) {
          return html`<button key=${'dm_' + t.id} className="u sg" onClick=${function () {
            eldrad.doomCastTurn = curT;
            t.eldradDoomTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Doom curses ' + t.label + ' (+1 to Wound against it this turn)!');
          }}>\u26a1 Cast Doom \u2192 ${t.label}</button>`;
        }) : html`<small className="ok">\u2714 Doom cast this turn.</small>`}
      </div>` : null}

      ${phase === 'Command' && ap === pIdx ? farseers.map(function (fs) {
        if (fs.guideCastTurn === curT) return null;
        var allies12 = myPlaced.filter(function (a) { return a.id !== fs.id && (!R.edU || R.edU(fs, a, ctx) <= 12 + 1e-9); });
        return allies12.length ? html`<div key=${'fsg_' + fs.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Guide (${fs.label}, 12")</b>
          ${allies12.map(function (a) {
            return html`<button key=${'gd_' + a.id} className="u sg" onClick=${function () {
              fs.guideCastTurn = curT;
              a.farseerGuideTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Guide grants +1 to Hit rolls to ' + a.label + '!');
            }}>\u26a1 Guide (+1 Hit) \u2192 ${a.label}</button>`;
          })}
        </div>` : null;
      }) : null}

      ${phase === 'Command' && ap === pIdx ? spiritseers.map(function (ss) {
        var wraiths12 = myPlaced.filter(function (w) { return /Wraith Construct/i.test(w.kw || '') && (!R.edU || R.edU(ss, w, ctx) <= 12 + 1e-9); });
        return wraiths12.length ? html`<div key=${'ssi_' + ss.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Spirit Mark &amp; Tears of Isha (${ss.label})</b>
          ${wraiths12.map(function (w) {
            return html`<button key=${'sm_' + w.id} className="u sg" onClick=${function () {
              var h = R.rx ? R.rx('D3').t : 2;
              if (w.models && w.models[0]) {
                var m0 = w.models[0];
                var mx = m0.mx != null ? m0.mx : (R.Wof ? R.Wof(w, 0) : 10);
                var curW = m0.w != null ? m0.w : mx;
                w.models = [Object.assign({}, m0, { w: Math.min(mx, curW + h) })].concat(w.models.slice(1));
              }
              w.spiritMarkTurn = curT;
              ss.ishaTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Spiritseer marks & heals ' + w.label + ' (+1 Hit / [Sustained Hits 1] & up to ' + h + 'W)!');
            }}>\u26a1 Bless &amp; Heal D3W \u2192 ${w.label}</button>`;
          })}
        </div>` : null;
      }) : null}

      ${phase === 'Command' && ap === pIdx && yvraine ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Word of the Phoenix (${yvraine.label})</b>
        <button className="u sg" onClick=${function () {
          var cnt = Math.min(R.rx ? R.rx('D3').t : 2, bgStartOf(yvraine) - bgAliveOf(yvraine));
          var refM = (yvraine.models || []).find(function (m) { return !m.ld; }) || yvraine.models[0];
          if (refM && cnt > 0) {
            var added = [];
            for (var k = 0; k < cnt; k++) {
              var ang = (k * 80 + 25) * Math.PI / 180;
              var r0 = refM.r || 0.56;
              added.push(Object.assign({}, refM, {
                id: yvraine.id + '-yvr' + curT + '_' + k,
                n: yvraine.name + ' (Reborn)',
                ld: false,
                placed: true,
                x: refM.x + Math.cos(ang) * (r0 * 2.3),
                y: refM.y + Math.sin(ang) * (r0 * 2.3),
                w: 1,
                mx: 1
              }));
            }
            yvraine.models = (yvraine.models || []).concat(added);
            yvraine.yvraineHealTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Word of the Phoenix returns ' + added.length + ' bodyguard model(s) to ' + yvraine.label + '!');
          }
        }}>\u26a1 Return D3 Bodyguard Models (${bgAliveOf(yvraine)}/${bgStartOf(yvraine)})</button>
      </div>` : null}
    </div>`;
  }

  function gscPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'gsc' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'gsc' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'gsc') return null;

    var sideGsc = arm[pIdx];
    var gscHooks = R.getFactionHooks ? R.getFactionHooks('gsc') : null;
    var startRp = (gscHooks && gscHooks.getStartingResurgencePoints) ? gscHooks.getStartingResurgencePoints(ctx) : 6;
    if (!sideGsc.gscRpInit) {
      syncArmPatch(state, ctx, pIdx, { gscRpInit: true, gscRp: startRp, gscRpMax: startRp });
    }
    var rpNow = sideGsc.gscRp != null ? sideGsc.gscRp : startRp;

    var deadCult = units.filter(function (u) {
      return u && u.p === pIdx && (u.status === 'destroyed' || !(u.models && u.models.length)) &&
        gscHooks && gscHooks.getResurgenceCost && gscHooks.getResurgenceCost(u) != null;
    });

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var iconSquads = myPlaced.filter(function (u) {
      return u.spec && u.spec['Cult Icon'] > 0 && bgAliveOf(u) < bgStartOf(u) && u.iconRegenTurn !== curT;
    });
    var acolytesCp = phase === 'Command' && ap === pIdx && sideGsc.vileCpTurn !== curT
      ? myPlaced.find(function (u) { return u.name === 'Acolyte Hybrids with Autopistols'; })
      : null;
    var magi = phase === 'Command' && ap === pIdx
      ? myPlaced.filter(function (u) { return hasU(u, 'Magus') && u.magusCastTurn !== curT; })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Cult Ambush</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>RP: ${rpNow}/${sideGsc.gscRpMax || startRp}</span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Spend <b>Resurgence Points (RP)</b> when a Cult Ambush unit is destroyed to return an identical full-strength squad into Strategic Reserves (Deep Strike).
      </p>` : null}

      <div className="step" style=${{ borderLeftColor: deadCult.length ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        ${deadCult.length
          ? deadCult.map(function (du) {
              var cRp = gscHooks.getResurgenceCost(du);
              var canBuy = rpNow >= cRp;
              return html`<button key=${'ca_' + du.id} className=${'u' + (canBuy ? ' sg' : '')}
                disabled=${!canBuy}
                style=${{ fontWeight: canBuy ? 700 : 400 }}
                onClick=${function () {
                  var rebuilt = gscHooks.buildRespawnedCultUnit(du);
                  Object.assign(du, rebuilt);
                  var nextRp = Math.max(0, rpNow - cRp);
                  syncArmPatch(state, ctx, pIdx, { gscRpInit: true, gscRp: nextRp });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends ' + cRp + ' RP on Cult Ambush (' + nextRp + ' RP left): ' + du.label + ' returns to Strategic Reserves!');
                }}>
                ${canBuy ? '\u26a1 ' : ''}Spend ${cRp} RP \u2192 Return ${String(du.label).split(' + ')[0]} to Cult Ambush Reserves
              </button>`;
            })
          : html`<small className="mute">No destroyed Cult Ambush units awaiting resurgence.</small>`}
      </div>

      ${acolytesCp ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Vile Insurrectionists (${acolytesCp.label})</b>
        <button className="u sg" onClick=${function () {
          var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
          syncArmPatch(state, ctx, pIdx, { vileCpTurn: curT });
          if (roll >= 4) gainCpFallback(pIdx, 1, state, ctx, actions);
          forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Vile Insurrectionists (' + acolytesCp.label + '): rolled ' + roll + (roll >= 4 ? ' \u2192 +1 CP!' : ' (needed 4+).'));
        }}>\u26a1 Roll 1D6 on Objective (4+ = +1 CP)</button>
      </div>` : null}

      ${magi.map(function (mg) {
        var vis18 = visT(mg, 18, ctx);
        return vis18.length ? html`<div key=${'mg_' + mg.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Mind Control (${mg.label}, 18")</b>
          ${vis18.map(function (t) {
            return html`<button key=${'mc_' + t.id} className="u sg" onClick=${function () {
              mg.magusCastTurn = curT;
              t.magusMindTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Mind Control clouds ' + t.label + ' (-1 to Hit rolls)!');
            }}>\u26a1 Mind Control (-1 Hit) \u2192 ${t.label}</button>`;
          })}
        </div>` : null;
      })}

      ${iconSquads.map(function (iu) {
        return html`<div key=${'ico_' + iu.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Cult Icon (${iu.label})</b>
          <button className="u sg" onClick=${function () {
            var maxBack = iu.name === 'Neophyte Hybrids' ? 3 : (R.rx ? R.rx('D3').t : 2);
            var cnt = Math.min(maxBack, bgStartOf(iu) - bgAliveOf(iu));
            var refM = (iu.models || []).find(function (m) { return !m.ld; }) || iu.models[0];
            if (refM && cnt > 0) {
              var added = [];
              for (var k = 0; k < cnt; k++) {
                var ang = (k * 75 + 20) * Math.PI / 180;
                var r0 = refM.r || 0.55;
                added.push(Object.assign({}, refM, {
                  id: iu.id + '-ico' + curT + '_' + k,
                  n: iu.name + ' (Returned)',
                  ld: false,
                  placed: true,
                  x: refM.x + Math.cos(ang) * (r0 * 2.3),
                  y: refM.y + Math.sin(ang) * (r0 * 2.3),
                  w: 1,
                  mx: 1
                }));
              }
              iu.models = (iu.models || []).concat(added);
              iu.iconRegenTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Cult Icon returns ' + added.length + ' destroyed model(s) to ' + iu.label + '!');
            }
          }}>\u26a1 Cult Icon: Return ${iu.name === 'Neophyte Hybrids' ? 'up to 3' : 'D3'} Models (${bgAliveOf(iu)}/${bgStartOf(iu)})</button>
        </div>`;
      })}
    </div>`;
  }

  function smPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {}, SM = WH.smCombined || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btSm = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;
    var compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isSmChapter(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isSmChapter(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isSmChapter(arm[pIdx].f)) return null;

    var sideSm = arm[pIdx];
    var fid = sideSm.f;
    var smHooks = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    var docTbl = (SM && SM.DOCTRINES) || {
      devastator: { id: 'devastator', name: 'Devastator Doctrine', short: 'Devastator', desc: 'Ranged weapons gain [ASSAULT] (shoot after Advancing).' },
      tactical: { id: 'tactical', name: 'Tactical Doctrine', short: 'Tactical', desc: 'Eligible to Shoot & Charge after Falling Back.' },
      assault: { id: 'assault', name: 'Assault Doctrine', short: 'Assault', desc: 'Eligible to Charge after Advancing.' }
    };
    var libTbl = (SM && SM.LIBRARIUS_POWERS) || {
      veil: { id: 'veil', name: 'Veil of Time', desc: '4+ Invuln & re-roll Advance/Charge rolls.' },
      might: { id: 'might', name: 'Might of Heroes', desc: '+1 melee Strength & +1 AP.' },
      fortress: { id: 'fortress', name: 'Psychic Fortress', desc: '4+ FNP vs Psychic & Mortal Wounds.' }
    };

    var docsEnabled = SM.isDoctrinesActiveForSide ? SM.isDoctrinesActiveForSide(sideSm, fid) : true;
    var oathEnabled = SM.isOathActiveForSide ? SM.isOathActiveForSide(sideSm, fid) : false;
    var curRuleMode = sideSm.smRuleMode || (oathEnabled && docsEnabled ? 'both' : (oathEnabled ? 'oath' : 'doctrines'));
    var curDoc = sideSm.smDoctrineRound === btSm.round ? (sideSm.smDoctrine || '') : '';
    var docCounts = sideSm.smDoctrineCounts || {};

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var enemiesPlaced = units.filter(function (u) { return u && u.p !== pIdx && u.status === 'placed' && (u.models || []).length; });

    var captains = myPlaced.filter(function (u) {
      if (hasU(u, 'Marneus Calgar')) return false;
      return hasU(u, /^Captain\b/) || /\b(Captain|Chapter Master)\b/i.test(u.kw || '');
    });
    var librarians = myPlaced.filter(function (u) { return hasU(u, /^Librarian/) && !u.bs; });
    var chaplains = myPlaced.filter(function (u) { return hasU(u, /^Chaplain/) && !u.chaplainLitanyUsed; });
    var apothecaries = myPlaced.filter(function (u) { return u.ldr === 'Apothecary' && bgAliveOf(u) < bgStartOf(u) && u.smApothTurn !== curT; });
    var rhinosDamaged = myPlaced.filter(function (u) { return u.name === 'Rhino' && dmgOf(u) > 0 && u.smRhinoRepTurn !== curT; });
    var hasStrategist = SM.hasTranshumanStrategistOnBoard ? SM.hasTranshumanStrategistOnBoard(pIdx, units, arm) : captains.length > 0;
    var isDwSupport = hasDet(sideSm, 'Deathwatch Support');

    var chipText = curDoc && docTbl[curDoc]
      ? docTbl[curDoc].short
      : (oathEnabled && sideSm.oathTargetId ? 'Oath Set' : 'Doctrines');

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>${(WH.factions && WH.factions[fid] && WH.factions[fid].name) || 'Adeptus Astartes'} (R${btSm.round})</h3>
        <span className=${'chip' + ((curDoc || (oathEnabled && sideSm.oathTargetId)) ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${chipText}${hasStrategist ? ' · +1 CP' : ''}
        </span>
      </div>

      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        <b>Combat Doctrines (11e Codex):</b> Activate Devastator, Tactical, or Assault Doctrine in your Command Phase (each once per battle, +1 extra use in Gladius / Brethren).
        <b> Transhuman Strategist:</b> +1 CP in Command Phase while a Captain or Epic Hero Leader is on the board.
      </p>` : null}

      <div className="step" style=${{ margin: '5px 0' }}>
        <label style=${{ marginBottom: '5px' }}>
          <b>Army Rule Mode:</b>
          <select style=${{ marginTop: '2px' }} value=${curRuleMode} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { smRuleMode: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Space Marine Army Rule mode \u2192 ' + v + '.');
          }}>
            <option value="doctrines">11e Codex: Combat Doctrines &amp; Transhuman Strategist</option>
            <option value="oath">Index / Supplement: Oath of Moment (Re-roll Hits &amp; +1 Wound)</option>
            <option value="both">Combined: Combat Doctrines + Oath of Moment</option>
          </select>
        </label>

        ${docsEnabled ? html`<div style=${{ marginTop: '4px' }}>
          <b>Combat Doctrine (Round ${btSm.round}):</b>
          ${Object.keys(docTbl).map(function (dk) {
            var d = docTbl[dk];
            var isOn = curDoc === dk;
            var maxU = SM.getMaxDoctrineUses ? SM.getMaxDoctrineUses(sideSm, dk) : (hasDet(sideSm, 'Gladius Task Force') ? 2 : 1);
            var usedU = docCounts[dk] || 0;
            var canPick = !isOn && (SM.canSelectDoctrine ? SM.canSelectDoctrine(sideSm, dk, btSm.round) : (usedU < maxU));
            return html`<button key=${'smdoc_' + dk}
              className=${'u' + (isOn ? ' act sg' : (canPick && phase === 'Command' && ap === pIdx ? ' sg' : ''))}
              disabled=${!isOn && !canPick}
              onClick=${function () {
                var nextCounts = Object.assign({}, sideSm.smDoctrineCounts || {});
                if (curDoc && curDoc !== dk && nextCounts[curDoc] > 0) {
                  nextCounts[curDoc] = Math.max(0, nextCounts[curDoc] - 1);
                }
                if (isOn) {
                  nextCounts[dk] = Math.max(0, (nextCounts[dk] || 1) - 1);
                  syncArmPatch(state, ctx, pIdx, { smDoctrine: '', smDoctrineRound: -1, smDoctrineCounts: nextCounts });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' clears active Combat Doctrine for Round ' + btSm.round + '.');
                } else {
                  nextCounts[dk] = (nextCounts[dk] || 0) + 1;
                  syncArmPatch(state, ctx, pIdx, { smDoctrine: dk, smDoctrineRound: btSm.round, smDoctrineCounts: nextCounts });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' activates ' + d.name + ' (' + d.desc + ')!');
                }
              }}>
              ${isOn ? '\u2714 Active: ' : ''}${d.name} <small className="mute">(${usedU}/${maxU} used) \u2014 ${d.desc}</small>
            </button>`;
          })}
        </div>` : null}

        ${oathEnabled && enemiesPlaced.length ? html`<div style=${{ marginTop: '6px' }}>
          <label>
            <b>Oath of Moment Target (Re-roll Hits${!(SM.chapterMeta && SM.chapterMeta(fid) && SM.chapterMeta(fid).enhancedOath === false) ? ' & +1 to Wound' : ''}):</b>
            <select style=${{ marginTop: '2px' }} value=${sideSm.oathTargetId || ''} onChange=${function (e) {
              var v = e.target.value;
              var tgt = enemiesPlaced.find(function (z) { return z.id === v; });
              syncArmPatch(state, ctx, pIdx, { oathTargetId: v });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' swears Oath of Moment against ' + (tgt ? tgt.label : 'none') + '!');
            }}>
              <option value="">(select Oath of Moment enemy unit)</option>
              ${enemiesPlaced.map(function (eu) {
                return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
              })}
            </select>
          </label>
        </div>` : null}

        ${isDwSupport ? html`<label style=${{ marginTop: '6px' }}>
          <b>Mission Tactics (Deathwatch Support):</b>
          <select style=${{ marginTop: '2px' }} value=${sideSm.dwMissionTactic || 'furor'} onChange=${function (e) {
            var v = e.target.value;
            syncArmPatch(state, ctx, pIdx, { dwMissionTactic: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Mission Tactic \u2192 ' + (v === 'malleus' ? 'Malleus Tactics' : 'Furor Tactics') + '.');
          }}>
            <option value="furor">Furor Tactics (Infantry gain [Sustained Hits 1] vs non-Vehicles/Monsters)</option>
            <option value="malleus">Malleus Tactics (Infantry gain [Lethal Hits] vs Monster/Vehicle)</option>
          </select>
        </label>` : null}
      </div>

      ${docsEnabled && captains.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Strategic Acumen (Captain Unit Doctrine Override)</b>
        ${captains.map(function (capU) {
          var uDoc = capU.unitDoctrineRound === btSm.round ? (capU.unitDoctrine || '') : '';
          return html`<label key=${'sac_' + capU.id} style=${{ marginTop: '3px' }}>
            ${capU.label}:
            <select value=${uDoc} onChange=${function (e) {
              var v = e.target.value;
              capU.unitDoctrine = v || null;
              capU.unitDoctrineRound = v ? btSm.round : -1;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Strategic Acumen (' + capU.label + ') \u2192 ' + (v ? docTbl[v].name : 'Army Doctrine') + '.');
            }}>
              <option value="">(follow army Combat Doctrine)</option>
              ${Object.keys(docTbl).map(function (dk) {
                return html`<option key=${dk} value=${dk}>${docTbl[dk].name} (${docTbl[dk].desc})</option>`;
              })}
            </select>
          </label>`;
        })}
      </div>` : null}

      ${phase === 'Command' && ap === pIdx && librarians.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Librarius Psychic Discipline (1D6: 2+ manifests, 1 = Battle-shocked)</b>
        ${librarians.map(function (libU) {
          var castThisRound = libU.librariusCastRound === btSm.round;
          var activePwr = libU.librariusRound === btSm.round ? libU.librariusPower : null;
          return html`<div key=${'lib_' + libU.id} style=${{ marginTop: '4px', paddingTop: '4px', borderTop: '1px dotted rgba(128,128,128,0.25)' }}>
            <div style=${{ fontSize: '12px' }}>
              <b>${libU.label}</b>
              ${activePwr && libTbl[activePwr] ? html` <small className="ok">(\u2714 ${libTbl[activePwr].name})</small>` : null}
            </div>
            ${!castThisRound ? Object.keys(libTbl).map(function (pk) {
              var pw = libTbl[pk];
              return html`<button key=${'cast_' + libU.id + '_' + pk} className="u sg"
                onClick=${function () {
                  var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  libU.librariusCastRound = btSm.round;
                  if (roll >= 2) {
                    libU.librariusPower = pk;
                    libU.librariusRound = btSm.round;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Librarius (' + libU.label + ') rolled ' + roll + ' \u2192 manifests ' + pw.name + ' (' + pw.desc + ')!');
                  } else {
                    libU.bs = true;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Librarius (' + libU.label + ') rolled 1 \u2192 Perils of the Warp! Unit is Battle-shocked.');
                  }
                }}>
                \u26a1 Cast ${pw.name} <small className="mute">\u2014 ${pw.desc}</small>
              </button>`;
            }) : null}
          </div>`;
        })}
      </div>` : null}

      ${phase === 'Command' && ap === pIdx && apothecaries.map(function (apU) {
        return html`<div key=${'smap_' + apU.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Narthecium (${apU.label})</b>
          <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            var refM = (apU.models || []).find(function (m) { return !m.ld; }) || apU.models[0];
            if (!refM) return;
            var B0 = ctx.board || state.board || { W: 44, H: 44 };
            var r0 = refM.r || 0.63;
            var wMax = R.Wof ? R.Wof(apU, 0) : 2;
            var revived = Object.assign({}, refM, {
              id: apU.id + '-ap' + curT,
              n: apU.name + ' (Returned)',
              ld: false,
              placed: true,
              x: Math.min(B0.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
              y: Math.min(B0.H - r0, Math.max(r0, refM.y)),
              w: wMax,
              mx: wMax
            });
            apU.models = (apU.models || []).concat([revived]);
            apU.smApothTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Narthecium (' + apU.label + ') returns 1 destroyed ' + apU.name + ' model!');
          }}>\u26a1 Return 1 Bodyguard Model (${bgAliveOf(apU)}/${bgStartOf(apU)})</button>
        </div>`;
      })}

      ${phase === 'Command' && ap === pIdx && rhinosDamaged.map(function (rh) {
        return html`<div key=${'smrh_' + rh.id} className="step" style=${{ margin: '5px 0' }}>
          <b>Self-Repair (${rh.label})</b>
          <button className="u sg" onClick=${function () {
            if (actions.gkRhinoHeal) actions.gkRhinoHeal(rh);
            else if (rh.models && rh.models[0]) {
              var m0 = rh.models[0];
              var mxW = m0.mx != null ? m0.mx : 10;
              rh.models = [Object.assign({}, m0, { w: Math.min(mxW, (m0.w != null ? m0.w : mxW) + 1) })];
            }
            rh.smRhinoRepTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + rh.label + ' repairs 1 lost wound.');
          }}>\u26a1 Repair 1 Wound (${dmgOf(rh)} lost)</button>
        </div>`;
      })}

      ${chaplains.map(function (ch) {
        var shocked12 = myPlaced.filter(function (su) { return su.bs && (!R.edU || R.edU(ch, su, ctx) <= 12 + 1e-9); });
        if (!shocked12.length) return null;
        return html`<div key=${'smch_' + ch.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Spiritual Leader (${ch.label}, once/battle)</b>
          ${shocked12.map(function (su) {
            return html`<button key=${'smchl_' + su.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              ch.chaplainLitanyUsed = true;
              su.bs = false;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Spiritual Leader (' + ch.label + ') clears Battle-shock on ' + su.label + '!');
            }}>\u26a1 Clear Battle-shock: ${su.label}</button>`;
          })}
        </div>`;
      })}

      ${fid === 'ultramarines' ? (function () {
        var gmanLive = myPlaced.find(function (u) { return u.name === 'Roboute Guilliman'; });
        var gmanDead = units.find(function (u) {
          return u && u.p === pIdx && u.name === 'Roboute Guilliman' &&
            (u.status === 'destroyed' || !(u.models && u.models.length)) && !u.armourOfFateUsed;
        });
        var calgarLive = myPlaced.find(function (u) { return hasU(u, 'Marneus Calgar'); });
        var fleetMasters = units.filter(function (u) {
          return u && u.p === pIdx && u.status !== 'destroyed' && (hasU(u, 'Uriel Ventris') || hasU(u, 'Marneus Calgar'));
        }).length;
        var currentFleetGrants = units.filter(function (u) { return u && u.p === pIdx && u.umDeepStrike; });
        var eligibleFleetInf = fleetMasters > currentFleetGrants.length
          ? units.filter(function (u) {
              return u && u.p === pIdx && (u.status === 'reserves' || u.status === 'placed') &&
                /\bInfantry\b/i.test(u.kw || '') && !u.umDeepStrike &&
                !(R.hasDeepStrike11e && R.hasDeepStrike11e(u, ctx));
            })
          : [];
        var gTarget = myPlaced.find(function (u) { return u.guillimanDocRound === btSm.round && u.guillimanDoc; });
        var gSelectVal = gTarget ? (gTarget.id + '|' + gTarget.guillimanDoc) : '';
        var nearCalgar9 = calgarLive
          ? myPlaced.filter(function (u) { return u.id !== calgarLive.id && (!R.edU || R.edU(calgarLive, u, ctx) <= 9 + 1e-9); })
          : [];

        return html`<div>
          ${gmanDead ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
            <b>Armour of Fate (Roboute Guilliman, once/battle)</b><br/>
            <small className="mute">Roll 1D6: on 3+, Guilliman rises back onto the battlefield with 6 Wounds remaining!</small>
            <button className="u sg" style=${{ marginTop: '4px', fontWeight: 700 }} onClick=${function () {
              var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
              gmanDead.armourOfFateUsed = true;
              if (roll >= 3) {
                var B0 = ctx.board || state.board || { W: 44, H: 44 };
                var anchorU = myPlaced[0];
                var rx = anchorU && anchorU.models && anchorU.models[0] ? anchorU.models[0].x : (B0.W / 2);
                var ry = anchorU && anchorU.models && anchorU.models[0] ? anchorU.models[0].y : (pIdx ? 6 : B0.H - 6);
                gmanDead.status = 'placed';
                gmanDead.models = [{
                  id: gmanDead.id + '-aof', n: 'Roboute Guilliman', j: 0, placed: true,
                  x: Math.min(B0.W - 1.2, Math.max(1.2, rx + 2.2)),
                  y: Math.min(B0.H - 1.2, Math.max(1.2, ry)),
                  r: 0.98, w: 6, mx: 12
                }];
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Armour of Fate: ' + roll + ' (3+) \u2192 Roboute Guilliman rises with 6 Wounds!');
              } else {
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Armour of Fate: ' + roll + ' (needed 3+) \u2192 Guilliman remains fallen.');
              }
            }}>\u26a1 Roll Armour of Fate 1D6 (3+ = Revive Guilliman with 6 W)</button>
          </div>` : null}

          ${(gmanLive || calgarLive) ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Ultramarines Command Mastery</b>
            <small className="ok" style=${{ display: 'block', margin: '2px 0 4px' }}>
              \u2714 ${[gmanLive ? 'Roboute Guilliman' : '', calgarLive ? calgarLive.label : ''].filter(Boolean).join(' & ')} always benefit from all 3 Combat Doctrines simultaneously!
            </small>

            ${gmanLive && myPlaced.length > 1 ? html`<label style=${{ marginTop: '4px' }}>
              <b>Author of the Codex (Guilliman \u2014 grant stacking Doctrine to 1 unit):</b>
              <select style=${{ marginTop: '2px' }} value=${gSelectVal} onChange=${function (e) {
                var val = e.target.value;
                myPlaced.forEach(function (u0) {
                  if (u0.guillimanDocRound === btSm.round) { u0.guillimanDoc = null; u0.guillimanDocRound = -1; }
                });
                if (!val) {
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' clears Author of the Codex stacking Doctrine.');
                  return;
                }
                var parts = val.split('|');
                var tu = myPlaced.find(function (u0) { return u0.id === parts[0]; });
                var dk = parts[1];
                if (tu && docTbl[dk]) {
                  tu.guillimanDoc = dk;
                  tu.guillimanDocRound = btSm.round;
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Author of the Codex grants stacking ' + docTbl[dk].name + ' to ' + tu.label + '!');
                }
              }}>
                <option value="">(select unit &amp; stacking Combat Doctrine)</option>
                ${myPlaced.filter(function (u0) { return u0.id !== gmanLive.id && !hasU(u0, 'Marneus Calgar'); }).map(function (u0) {
                  return Object.keys(docTbl).map(function (dk) {
                    return html`<option key=${u0.id + '_' + dk} value=${u0.id + '|' + dk}>${u0.label} \u2192 +${docTbl[dk].short}</option>`;
                  });
                })}
              </select>
            </label>` : null}

            ${calgarLive && nearCalgar9.length ? html`<div style=${{ marginTop: '5px' }}>
              <b>Master Tactician (${calgarLive.label} \u2014 9" Unit Doctrine):</b>
              ${nearCalgar9.map(function (u9) {
                var cur9 = u9.unitDoctrineRound === btSm.round ? (u9.unitDoctrine || '') : '';
                return html`<label key=${'cal9_' + u9.id} style=${{ marginTop: '2px' }}>
                  ${u9.label}:
                  <select value=${cur9} onChange=${function (e) {
                    var v = e.target.value;
                    u9.unitDoctrine = v || null;
                    u9.unitDoctrineRound = v ? btSm.round : -1;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Master Tactician (' + u9.label + ') \u2192 ' + (v ? docTbl[v].name : 'Army Doctrine') + '.');
                  }}>
                    <option value="">(follow army Combat Doctrine)</option>
                    ${Object.keys(docTbl).map(function (dk) {
                      return html`<option key=${dk} value=${dk}>${docTbl[dk].name}</option>`;
                    })}
                  </select>
                </label>`;
              })}
            </div>` : null}
          </div>` : null}

          ${(currentFleetGrants.length > 0 || eligibleFleetInf.length > 0) ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Master of the Fleet (Deep Strike Grant: ${currentFleetGrants.length}/${fleetMasters})</b>
            ${currentFleetGrants.map(function (gu) {
              return html`<div key=${'mofg_' + gu.id} style=${{ fontSize: '12px', marginTop: '2px' }}>
                \u2714 <b>${gu.label}</b> has Deep Strike
              </div>`;
            })}
            ${eligibleFleetInf.map(function (eu) {
              return html`<button key=${'mof_' + eu.id} className="u sg" style=${{ marginTop: '3px' }} onClick=${function () {
                eu.umDeepStrike = true;
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Master of the Fleet grants Deep Strike to ' + eu.label + '!');
              }}>\u26a1 Grant Deep Strike \u2192 ${eu.label} (${eu.status})</button>`;
            })}
          </div>` : null}
        </div>`;
      })() : null}

      ${fid === 'imperialfists' ? (function () {
        var lysU = myPlaced.find(function (u) { return hasU(u, 'Darnath Lysander'); });
        var kanU = myPlaced.find(function (u) { return hasU(u, 'Pedro Kantor'); });
        var hasCeramite = hasDet(sideSm, 'Ceramite Sentinels');
        var entrenchedCnt = hasCeramite && smHooks && typeof smHooks.isUnitEntrenched === 'function'
          ? myPlaced.filter(function (u) { return smHooks.isUnitEntrenched(u, ctx); }).length
          : 0;

        return html`<div>
          ${hasCeramite ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <div className="row" style=${{ alignItems: 'center' }}>
              <b>Adaptive Defence (Ceramite Sentinels)</b>
              <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>${entrenchedCnt}/${myPlaced.length} Entrenched</span>
            </div>
            <small className="mute" style=${{ display: 'block', marginTop: '2px' }}>
              Units in terrain/Objectives re-roll Wound 1s; Entrenched non-Monster/Vehicle units (\u22643" move, or Lysander/Tor Garadon always) suffer -1 to incoming Wound rolls.
            </small>
          </div>` : null}

          ${lysU && !lysU.lysanderRampartUsed ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
            <b>Rampart (${lysU.label}, once/battle)</b>
            <button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
              lysU.lysanderRampartUsed = true;
              lysU.lysanderRampartTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + lysU.label + ' activates RAMPART (2+ Invulnerable Save this phase)!');
            }}>\u26a1 Activate Rampart (2+ Invulnerable Save)</button>
          </div>` : (lysU && lysU.lysanderRampartTurn === curT ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <small className="ok">\u2714 <b>Rampart active:</b> ${lysU.label} has a 2+ Invulnerable Save!</small>
          </div>` : null)}

          ${kanU && !kanU.kantorOathUsed ? html`<div className="step" style=${{ borderLeftColor: phase === 'Command' ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <b>Oath of Rynn (${kanU.label}, once/battle)</b><br/>
            <small className="mute">Start of either Command phase: add +1 to the Attacks characteristic of all weapons in this unit until end of turn.</small>
            <button className="u sg" style=${{ marginTop: '4px', fontWeight: 700 }} onClick=${function () {
              kanU.kantorOathUsed = true;
              kanU.kantorOathRound = btSm.round;
              kanU.kantorOathTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Oath of Rynn (' + kanU.label + ') \u2192 +1 Attack on all ranged & melee weapons this turn!');
            }}>\u26a1 Swear Oath of Rynn (+1 Attack on All Weapons)</button>
          </div>` : (kanU && (kanU.kantorOathRound === btSm.round || kanU.kantorOathTurn === curT) ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <small className="ok">\u2714 <b>Oath of Rynn active:</b> ${kanU.label} has +1 Attack on all weapons!</small>
          </div>` : null)}
        </div>`;
      })() : null}

      ${fid === 'ironhands' ? (function () {
        var varAlive = units.some(function (u) { return u && u.p === pIdx && u.status !== 'destroyed' && hasU(u, 'Caanok Var'); });
        var varLive = myPlaced.find(function (u) { return hasU(u, 'Caanok Var'); });
        var currentScoutUnit = units.find(function (u) { return u && u.p === pIdx && u.varScoutGrant; });
        var eligScoutInf = (varAlive && !currentScoutUnit)
          ? units.filter(function (u) {
              return u && u.p === pIdx && (u.status === 'placed' || u.status === 'pending') &&
                /\bInfantry\b/i.test(u.kw || '') && !((WH.data && WH.data.SCOUTS_11E && WH.data.SCOUTS_11E[u.name]));
            })
          : [];
        var varInTactical = varLive && SM.unitHasDoctrine && SM.unitHasDoctrine(varLive, 'tactical', ctx);

        return html`<div>
          ${varLive ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Cold and Calculating (${varLive.label})</b><br/>
            <small className=${varInTactical ? 'ok' : 'mute'}>
              ${varInTactical
                ? '\u2714 Tactical Doctrine active: BOTH [Lethal Hits vs Monster/Vehicle] & [Sustained Hits 1 vs Infantry] are active!'
                : 'Tip: Put ' + varLive.label + ' in Tactical Doctrine (via Strategic Acumen above) to unlock BOTH [Lethal Hits] & [Sustained Hits 1] simultaneously.'}
            </small>
          </div>` : null}

          ${(currentScoutUnit || eligScoutInf.length > 0) ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Cerebrex Logic Engine (Caanok Var \u2014 Scouts 6" Grant)</b>
            ${currentScoutUnit
              ? html`<div style=${{ fontSize: '12px', marginTop: '2px' }}>\u2714 <b>${currentScoutUnit.label}</b> gained Scouts 6".</div>`
              : eligScoutInf.map(function (eu) {
                  return html`<button key=${'varsc_' + eu.id} className="u sg" style=${{ marginTop: '3px' }} onClick=${function () {
                    eu.varScoutGrant = true;
                    eu.scouts = 6;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Cerebrex Logic Engine grants Scouts 6" to ' + eu.label + '!');
                  }}>\u26a1 Grant Scouts 6" \u2192 ${eu.label}</button>`;
                })}
          </div>` : null}
        </div>`;
      })() : null}

      ${fid === 'salamanders' ? (function () {
        var vulkU = myPlaced.find(function (u) { return hasU(u, "Vulkan He'stan"); }) ||
          units.find(function (u) { return u && u.p === pIdx && u.status !== 'destroyed' && hasU(u, "Vulkan He'stan"); });
        var objsSal = normTerrain(ctx).obj || [];
        var curVulkObj = vulkU && vulkU.vulkanObjIdx != null
          ? String(vulkU.vulkanObjIdx)
          : (sideSm.vulkanObjIdx != null ? String(sideSm.vulkanObjIdx) : '');
        var onChosenObj = vulkU && vulkU.status === 'placed' && smHooks && typeof smHooks.isVulkanOnChosenObj === 'function'
          ? smHooks.isVulkanOnChosenObj(vulkU, ctx)
          : false;
        var hasSeekers = hasDet(sideSm, "Forgefather's Seekers");

        return html`<div>
          ${hasSeekers ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Vulkan\u2019s Quest (Forgefather\u2019s Seekers)</b><br/>
            <small className="mute">
              +1 Devastator Doctrine use, ranged weapons gain [ASSAULT], and ranged attacks within 12" gain +1 Strength.${vulkU ? ' Infernus Squads may Perform Actions after Advancing/Falling Back and still Shoot!' : ''}
            </small>
          </div>` : null}

          ${vulkU && objsSal.length ? html`<div className="step" style=${{ borderLeftColor: curVulkObj === '' ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <label>
              <b>Seeker of the Unfound (${vulkU.label} \u2014 OC 10, Ld 5+, 4+ FNP on Objective):</b>
              <select style=${{ marginTop: '2px' }} value=${curVulkObj} onChange=${function (e) {
                var val = e.target.value;
                var idxNum = val === '' ? null : +val;
                vulkU.vulkanObjIdx = idxNum;
                syncArmPatch(state, ctx, pIdx, { vulkanObjIdx: idxNum });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ": Seeker of the Unfound (Vulkan He'stan) claims " + (idxNum != null ? ('Objective ' + (idxNum + 1)) : 'none') + '!');
              }}>
                <option value="">(select Vulkan\u2019s Relic Objective)</option>
                ${objsSal.map(function (_, idx) {
                  return html`<option key=${'vo_' + idx} value=${String(idx)}>Objective ${idx + 1}</option>`;
                })}
              </select>
            </label>
            ${onChosenObj ? html`<small className="ok" style=${{ display: 'block', marginTop: '3px' }}>
              \u2714 Vulkan He\u2019stan holds Objective ${+curVulkObj + 1}: OC 10, Ld 5+ &amp; Feel No Pain 4+ active!
            </small>` : null}
          </div>` : null}
        </div>`;
      })() : null}

      ${fid === 'ravenguard' ? (function () {
        var shaanLive = myPlaced.find(function (u) { return u.name === 'Aethon Shaan'; });
        var shaanInArmy = units.some(function (u) { return u && u.p === pIdx && u.status !== 'destroyed' && u.name === 'Aethon Shaan'; });
        var infPlaced = myPlaced.filter(function (u) { return /\bInfantry\b/i.test(u.kw || ''); });
        var curChgUnit = infPlaced.find(function (u) { return u.shaanChargeRound === btSm.round; });
        var hasShadowmark = hasDet(sideSm, 'Shadowmark Talon');
        var cpAvail = ((ctx.cp || state.cp || [0, 0])[pIdx]) || 0;
        var intoDarkCost = shaanInArmy ? 0 : 1;
        var intoDarkUsed = sideSm.intoDarknessRound === btSm.round;
        var unengInf = (hasShadowmark && (phase === 'Fight' || phase === 'End of Turn') && !intoDarkUsed && cpAvail >= intoDarkCost)
          ? infPlaced.filter(function (u) { return !(R.eng && R.eng(u, ctx)); })
          : [];

        return html`<div>
          ${hasShadowmark ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Shadow Tactics (Shadowmark Talon)</b><br/>
            <small className="mute">
              Army-wide Stealth (-1 ranged Hit), Phobos/Scouts in Ruins untargetable beyond 12" (9" with Shrike) &amp; keep Hidden when shooting.
            </small>
          </div>` : null}

          ${shaanLive && infPlaced.length ? html`<div className="step" style=${{ borderLeftColor: (!curChgUnit && phase === 'Command' && ap === pIdx) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <label>
              <b>Master of Shadows (Aethon Shaan \u2014 Infantry Charge Re-rolls):</b>
              <select style=${{ marginTop: '2px' }} value=${curChgUnit ? curChgUnit.id : ''} onChange=${function (e) {
                var v = e.target.value;
                infPlaced.forEach(function (u0) { if (u0.shaanChargeRound === btSm.round) u0.shaanChargeRound = -1; });
                var picked = infPlaced.find(function (u0) { return u0.id === v; });
                if (picked) picked.shaanChargeRound = btSm.round;
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Master of Shadows (Aethon Shaan) grants Charge re-rolls to ' + (picked ? picked.label : 'none') + '!');
              }}>
                <option value="">(select friendly Infantry unit for Charge re-rolls)</option>
                ${infPlaced.map(function (iu) {
                  return html`<option key=${iu.id} value=${iu.id}>${iu.label}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${unengInf.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
            <b>Into Darkness (${intoDarkCost} CP${shaanInArmy ? ' \u2014 Aethon Shaan discount' : ''})</b><br/>
            <small className="mute">Extract 1 unengaged Raven Guard Infantry unit into Strategic Reserves:</small>
            ${unengInf.map(function (iu) {
              return html`<button key=${'idrk_' + iu.id} className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
                if (intoDarkCost > 0) spendStratFallback(pIdx, 'idrk', iu.id, intoDarkCost, state, ctx, actions);
                iu.status = 'reserves';
                iu.repositioned = true;
                iu.models = (iu.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
                syncArmPatch(state, ctx, pIdx, { intoDarknessRound: btSm.round });
                if (actions.setMu && state.mu === iu.id) actions.setMu(null);
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Into Darkness (' + intoDarkCost + ' CP) \u2014 ' + iu.label + ' vanishes into Strategic Reserves!');
              }}>\u26a1 Into Darkness (${intoDarkCost} CP) \u2192 ${iu.label}</button>`;
            })}
          </div>` : null}
        </div>`;
      })() : null}

      ${fid === 'bloodangels' ? (function () {
        var mephU = myPlaced.find(function (u) { return u.name === 'Chief Librarian Mephiston'; });
        var spUnits = myPlaced.filter(function (u) { return hasU(u, 'Sanguinary Priest') && dmgOf(u) > 0 && u.spHealTurn !== curT; });
        var dcUnits = myPlaced.filter(function (u) { return /\bDeath Company\b/i.test(u.kw || ''); });
        var untetheredDc = smHooks && typeof smHooks.isDeathCompanyTethered === 'function'
          ? dcUnits.filter(function (u) { return !smHooks.isDeathCompanyTethered(u, ctx); })
          : [];

        return html`<div>
          ${dcUnits.length ? html`<div className="step" style=${{ borderLeftColor: untetheredDc.length ? 'var(--bad)' : 'var(--ink)', margin: '5px 0' }}>
            <b>Black Rage (${dcUnits.length - untetheredDc.length}/${dcUnits.length} Tethered)</b><br/>
            <small className=${untetheredDc.length ? 'bad' : 'mute'}>
              ${untetheredDc.length
                ? ('\u26a0 Untethered (0 OC, cannot Fall Back): ' + untetheredDc.map(function (u) { return u.label; }).join(', ') + '. Keep within 6" of a BA Character or 12" of a Chaplain!')
                : 'All Death Company units are tethered (retain OC & may Fall Back). Re-roll melee Hit rolls of 1.'}
            </small>
          </div>` : null}

          ${mephU && !mephU.bs ? html`<div className="step" style=${{ borderLeftColor: (phase === 'Command' && ap === pIdx && mephU.mephistonQuickCast !== btSm.round) ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <b>The Quickening (${mephU.label} \u2014 1D6: 2+ Stacking Assault Doctrine)</b>
            ${mephU.mephistonQuickCast === btSm.round
              ? html`<small className=${mephU.mephistonQuickRound === btSm.round ? 'ok' : 'bad'} style=${{ display: 'block', marginTop: '2px' }}>
                  ${mephU.mephistonQuickRound === btSm.round ? '\u2714 Quickening active: Advance & Charge unlocked this round!' : 'Perils rolled this round (Battle-shocked).'}
                </small>`
              : html`<button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
                  var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  mephU.mephistonQuickCast = btSm.round;
                  if (roll >= 2) {
                    mephU.mephistonQuickRound = btSm.round;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': The Quickening (Mephiston) rolled ' + roll + ' \u2192 gains stacking Assault Doctrine (Advance & Charge)!');
                  } else {
                    mephU.bs = true;
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': The Quickening (Mephiston) rolled 1 \u2192 Psychic backlash! Mephiston is Battle-shocked.');
                  }
                }}>\u26a1 Cast The Quickening (2+ = Advance &amp; Charge)</button>`}
          </div>` : null}

          ${phase === 'Command' && ap === pIdx && spUnits.map(function (spU) {
            return html`<div key=${'basp_' + spU.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
              <b>Narthecium (${spU.label} \u2014 Sanguinary Priest)</b>
              <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                var h = (R.rx ? R.rx('D3').t : 2) + 1;
                var done = false;
                spU.models = (spU.models || []).map(function (m) {
                  var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(spU, m.j || 0) : 2);
                  var cw = m.w != null ? m.w : mx;
                  if (!done && cw < mx) { done = true; return Object.assign({}, m, { w: Math.min(mx, cw + h) }); }
                  return m;
                });
                spU.spHealTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Sanguinary Priest Narthecium heals up to ' + h + ' lost wound(s) on ' + spU.label + '!');
              }}>\u26a1 Heal D3+1 Wounds (${dmgOf(spU)} lost)</button>
            </div>`;
          })}
        </div>`;
      })() : null}

      ${fid === 'darkangels' ? (function () {
        var lionLive = myPlaced.find(function (u) { return u.name === "Lion El'Jonson"; });
        var azLive = myPlaced.find(function (u) { return hasU(u, 'Azrael'); });
        var rwCmdUnits = myPlaced.filter(function (u) {
          return u.ldr === 'Ravenwing Command Squad' && bgAliveOf(u) < bgStartOf(u) && u.rwNarthTurn !== curT;
        });
        var hasInnerCircle = hasDet(sideSm, 'Inner Circle Task Force');
        var objsDa = normTerrain(ctx).obj || [];
        var curVowed = sideSm.vowedObjIdx != null ? String(sideSm.vowedObjIdx) : '';
        var lionAuras = (lionLive && lionLive.lionAuras) || sideSm.lionAuras || { martial: true, watchers: true };
        var lTarget = myPlaced.find(function (u) { return u.lionDocRound === btSm.round && u.lionDoc; });
        var lSelectVal = lTarget ? (lTarget.id + '|' + lTarget.lionDoc) : '';
        var nearAz9 = azLive
          ? myPlaced.filter(function (u) { return u.id !== azLive.id && (!R.edU || R.edU(azLive, u, ctx) <= 9 + 1e-9); })
          : [];

        return html`<div>
          ${hasInnerCircle && objsDa.length ? html`<div className="step" style=${{ borderLeftColor: curVowed === '' ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <label>
              <b>Vowed Objective (Inner Circle Task Force \u2014 Deathwing Infantry +1 to Wound):</b>
              <select style=${{ marginTop: '2px' }} value=${curVowed} onChange=${function (e) {
                var val = e.target.value;
                var idxNum = val === '' ? null : +val;
                syncArmPatch(state, ctx, pIdx, { vowedObjIdx: idxNum });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Inner Circle Task Force nominates ' + (idxNum != null ? ('Objective ' + (idxNum + 1)) : 'none') + ' as Vowed Objective!');
              }}>
                <option value="">(select Vowed Objective)</option>
                ${objsDa.map(function (_, idx) {
                  return html`<option key=${'vow_' + idx} value=${String(idx)}>Objective ${idx + 1}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${lionLive ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Primarch of the First Legion (Lion El\u2019Jonson \u2014 select up to 2):</b>
            <div className="btns" style=${{ marginTop: '4px' }}>
              ${[['martial', 'Martial Exemplar (6" Melee Re-roll 1s)'], ['watchers', 'Watchers Aura (6" 5+ FNP vs MW/Psy)']].map(function (pair) {
                var kA = pair[0], lblA = pair[1], isOn = !!lionAuras[kA];
                return html`<button key=${'la_' + kA} className=${isOn ? 'go' : ''} style=${{ fontSize: '11px' }}
                  onClick=${function () {
                    var nextA = Object.assign({}, lionAuras);
                    nextA[kA] = !isOn;
                    lionLive.lionAuras = nextA;
                    syncArmPatch(state, ctx, pIdx, { lionAuras: nextA });
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ": Lion El'Jonson Primarch ability " + lblA + (nextA[kA] ? ' ON.' : ' OFF.'));
                  }}>${isOn ? '\u2714 ' : ''}${lblA}</button>`;
              })}
              ${!(R.eng && R.eng(lionLive, ctx)) ? html`<button className="u sg" style=${{ fontSize: '11px' }} onClick=${function () {
                lionLive.status = 'reserves';
                lionLive.repositioned = true;
                lionLive.models = (lionLive.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
                if (actions.setMu && state.mu === lionLive.id) actions.setMu(null);
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ": Mist-wreathed Shadow Realms \u2014 Lion El'Jonson vanishes into Strategic Reserves!");
              }}>\u26a1 Mist-wreathed Shadow Realms (\u2192 Reserves)</button>` : null}
            </div>

            ${myPlaced.length > 1 ? html`<label style=${{ marginTop: '5px' }}>
              <b>Master Strategist (Lion \u2014 grant stacking Doctrine to 1 unit):</b>
              <select style=${{ marginTop: '2px' }} value=${lSelectVal} onChange=${function (e) {
                var val = e.target.value;
                myPlaced.forEach(function (u0) { if (u0.lionDocRound === btSm.round) { u0.lionDoc = null; u0.lionDocRound = -1; } });
                if (!val) { forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' clears Master Strategist stacking Doctrine.'); return; }
                var parts = val.split('|');
                var tu = myPlaced.find(function (u0) { return u0.id === parts[0]; });
                var dk = parts[1];
                if (tu && docTbl[dk]) {
                  tu.lionDoc = dk;
                  tu.lionDocRound = btSm.round;
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ": Master Strategist (Lion El'Jonson) grants stacking " + docTbl[dk].name + ' to ' + tu.label + '!');
                }
              }}>
                <option value="">(select unit &amp; stacking Combat Doctrine)</option>
                ${myPlaced.filter(function (u0) { return u0.id !== lionLive.id; }).map(function (u0) {
                  return Object.keys(docTbl).map(function (dk) {
                    return html`<option key=${u0.id + '_' + dk} value=${u0.id + '|' + dk}>${u0.label} \u2192 +${docTbl[dk].short}</option>`;
                  });
                })}
              </select>
            </label>` : null}
          </div>` : null}

          ${azLive && nearAz9.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Masterful Tactician (${azLive.label} \u2014 9" Unit Doctrine):</b>
            ${nearAz9.map(function (u9) {
              var cur9 = u9.unitDoctrineRound === btSm.round ? (u9.unitDoctrine || '') : '';
              return html`<label key=${'az9_' + u9.id} style=${{ marginTop: '2px' }}>
                ${u9.label}:
                <select value=${cur9} onChange=${function (e) {
                  var v = e.target.value;
                  u9.unitDoctrine = v || null;
                  u9.unitDoctrineRound = v ? btSm.round : -1;
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Masterful Tactician (' + u9.label + ') \u2192 ' + (v ? docTbl[v].name : 'Army Doctrine') + '.');
                }}>
                  <option value="">(follow army Combat Doctrine)</option>
                  ${Object.keys(docTbl).map(function (dk) {
                    return html`<option key=${dk} value=${dk}>${docTbl[dk].name}</option>`;
                  })}
                </select>
              </label>`;
            })}
          </div>` : null}

          ${phase === 'Command' && ap === pIdx && rwCmdUnits.map(function (rwU) {
            return html`<div key=${'darwn_' + rwU.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
              <b>Narthecium (${rwU.label} \u2014 Ravenwing Apothecary)</b>
              <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                var refM = (rwU.models || []).find(function (m) { return !m.ld; }) || rwU.models[0];
                if (!refM) return;
                var B0 = ctx.board || state.board || { W: 44, H: 44 };
                var r0 = refM.r || 1.35;
                var wMax = R.Wof ? R.Wof(rwU, 0) : 3;
                var revived = Object.assign({}, refM, {
                  id: rwU.id + '-rwn' + curT, n: rwU.name + ' (Returned)', ld: false, placed: true,
                  x: Math.min(B0.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
                  y: Math.min(B0.H - r0, Math.max(r0, refM.y)),
                  w: wMax, mx: wMax
                });
                rwU.models = (rwU.models || []).concat([revived]);
                rwU.rwNarthTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Ravenwing Narthecium returns 1 fallen ' + rwU.name + ' model!');
              }}>\u26a1 Return 1 Mounted Model (${bgAliveOf(rwU)}/${bgStartOf(rwU)})</button>
            </div>`;
          })}
        </div>`;
      })() : null}

      ${fid === 'spacewolves' ? (function () {
        var hasCoR = hasDet(sideSm, 'Champions of Russ');
        var sagaTbl = (smHooks && smHooks.SAGAS) || {
          warrior_born: { name: 'Saga of the Warrior Born', desc: 'Melee [Sustained Hits 1]' },
          majesty: { name: 'Saga of Majesty', desc: '+1 Objective Control' },
          bear: { name: 'Saga of the Bear', desc: 'Army-wide 6+ Feel No Pain' },
          beastslayer: { name: 'Saga of the Beastslayer', desc: 'Melee [Lethal Hits]' }
        };
        var curSagas = sideSm.swSagas || { warrior_born: true };
        var loganLive = myPlaced.find(function (u) { return hasU(u, 'Logan Grimnar'); });
        var hasHeadtakers = myPlaced.some(function (u) { return u.name === 'Wolf Guard Headtakers'; });
        var wpUnits = myPlaced.filter(function (u) { return u.ldr === 'Wolf Priest' && bgAliveOf(u) < bgStartOf(u) && u.wpBalmTurn !== curT; });

        return html`<div>
          ${hasCoR ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Sagas of the Russ (Champions of Russ \u2014 click to toggle active Sagas):</b>
            ${Object.keys(sagaTbl).map(function (sk) {
              var sg = sagaTbl[sk];
              var isOn = !!curSagas[sk];
              return html`<button key=${'swsg_' + sk} className=${'u' + (isOn ? ' act sg' : '')}
                onClick=${function () {
                  var nextS = Object.assign({}, curSagas);
                  nextS[sk] = !isOn;
                  syncArmPatch(state, ctx, pIdx, { swSagas: nextS });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + sg.name + (nextS[sk] ? ' UNLOCKED!' : ' cleared.'));
                }}>
                ${isOn ? '\u2714 Active: ' : 'Unlock Deed: '}${sg.name} <small className="mute">\u2014 ${sg.desc}</small>
              </button>`;
            })}
          </div>` : null}

          ${loganLive && !sideSm.loganHighKingUsed ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
            <b>High King of Fenris (${loganLive.label}, once/battle)</b>
            <button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
              syncArmPatch(state, ctx, pIdx, { loganHighKingUsed: true, loganHighKingRound: btSm.round });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': High King of Fenris (Logan Grimnar) \u2192 army-wide Charge & melee Hit re-rolls active this round!');
            }}>\u26a1 Unleash High King of Fenris (Army Charge &amp; Melee Hit Re-rolls)</button>
          </div>` : (sideSm.loganHighKingRound === btSm.round ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <small className="ok">\u2714 <b>High King of Fenris active:</b> Army-wide Charge &amp; melee Hit re-rolls this round!</small>
          </div>` : null)}

          ${hasHeadtakers && enemiesPlaced.length ? html`<div className="step" style=${{ borderLeftColor: !sideSm.swQuarryId ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <label>
              <b>Headhunters\u2019 Quarry (Wolf Guard Headtakers \u2014 [Devastating Wounds] &amp; [Precision]):</b>
              <select style=${{ marginTop: '2px' }} value=${sideSm.swQuarryId || ''} onChange=${function (e) {
                var v = e.target.value;
                var tgt = enemiesPlaced.find(function (z) { return z.id === v; });
                syncArmPatch(state, ctx, pIdx, { swQuarryId: v });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + " Headhunters' Quarry \u2192 " + (tgt ? tgt.label : 'none') + '!');
              }}>
                <option value="">(select Headhunters\u2019 Quarry enemy unit)</option>
                ${enemiesPlaced.map(function (eu) {
                  return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${phase === 'Command' && ap === pIdx && wpUnits.map(function (wpU) {
            return html`<div key=${'swwp_' + wpU.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
              <b>Healing Balms (${wpU.label} \u2014 Wolf Priest)</b>
              <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                var refM = (wpU.models || []).find(function (m) { return !m.ld; }) || wpU.models[0];
                if (!refM) return;
                var B0 = ctx.board || state.board || { W: 44, H: 44 };
                var r0 = refM.r || 0.63;
                var wMax = R.Wof ? R.Wof(wpU, 0) : 2;
                var revived = Object.assign({}, refM, {
                  id: wpU.id + '-wpb' + curT, n: wpU.name + ' (Returned)', ld: false, placed: true,
                  x: Math.min(B0.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
                  y: Math.min(B0.H - r0, Math.max(r0, refM.y)),
                  w: wMax, mx: wMax
                });
                wpU.models = (wpU.models || []).concat([revived]);
                wpU.wpBalmTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Wolf Priest Healing Balms returns 1 fallen ' + wpU.name + ' model!');
              }}>\u26a1 Return 1 Bodyguard Model (${bgAliveOf(wpU)}/${bgStartOf(wpU)})</button>
            </div>`;
          })}
        </div>`;
      })() : null}

      ${fid === 'blacktemplars' ? (function () {
        var hasRc = hasDet(sideSm, 'Righteous Crusaders');
        var hasWp = hasDet(sideSm, 'Wrathful Procession');
        var vowTbl = (smHooks && smHooks.TEMPLAR_VOWS) || {
          suffer_not: { name: 'Suffer Not The Unclean to Live', desc: 'Melee [Lethal Hits]' },
          uphold_honour: { name: 'Uphold the Honour of the Emperor', desc: '6+ FNP & 5+ Leadership' },
          accept_challenge: { name: 'Accept Any Challenge, No Matter the Odds', desc: 'Melee [Sustained Hits 1]' },
          abhor_witch: { name: 'Abhor the Witch, Destroy the Witch', desc: '4++ vs Psychic & [Anti-Psyker 4+, DW]' }
        };
        var litTbl = (smHooks && smHooks.ZEALOUS_LITANIES) || {
          relentless_hate: { name: 'Chorus of Relentless Hate', desc: '+2" Move & +1 Advance' },
          perfervid_wrath: { name: 'Rite of Perfervid Wrath', desc: '+1 melee Strength on charge' },
          deathless_devotion: { name: 'Chant of Deathless Devotion', desc: '5+ Invuln vs ranged' }
        };
        var curVow = sideSm.btVow || 'suffer_not';
        var curLit = sideSm.btLitany || 'relentless_hate';
        var grimUnits = myPlaced.filter(function (u) { return hasU(u, 'Chaplain Grimaldus'); });

        return html`<div>
          ${hasRc ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <label>
              <b>Templar Vow (Righteous Crusaders \u2014 Army-Wide):</b>
              <select style=${{ marginTop: '2px' }} value=${curVow} onChange=${function (e) {
                var v = e.target.value;
                syncArmPatch(state, ctx, pIdx, { btVow: v });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' swears Templar Vow: ' + ((vowTbl[v] && vowTbl[v].name) || v) + '!');
              }}>
                ${Object.keys(vowTbl).map(function (vk) {
                  return html`<option key=${vk} value=${vk}>${vowTbl[vk].name} \u2014 ${vowTbl[vk].desc}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${hasWp ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <label>
              <b>Zealous Litany (Wrathful Procession \u2014 Infantry &amp; Mounted):</b>
              <select style=${{ marginTop: '2px' }} value=${curLit} onChange=${function (e) {
                var v = e.target.value;
                syncArmPatch(state, ctx, pIdx, { btLitany: v });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' chants Zealous Litany: ' + ((litTbl[v] && litTbl[v].name) || v) + '!');
              }}>
                ${Object.keys(litTbl).map(function (lk) {
                  return html`<option key=${lk} value=${lk}>${litTbl[lk].name} \u2014 ${litTbl[lk].desc}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${grimUnits.map(function (gU) {
            var curRelic = (gU.grimaldusRelicRound === btSm.round && gU.grimaldusRelic) || 'fnp';
            return html`<div key=${'btgrim_' + gU.id} className="step" style=${{ margin: '5px 0' }}>
              <label>
                <b>Temple Relics (${gU.label}):</b>
                <select style=${{ marginTop: '2px' }} value=${curRelic} onChange=${function (e) {
                  var v = e.target.value;
                  gU.grimaldusRelic = v;
                  gU.grimaldusRelicRound = btSm.round;
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Temple Relics (' + gU.label + ') \u2192 ' + v + '!');
                }}>
                  <option value="fnp">Remnant of the Fallen Temple (Feel No Pain 5+)</option>
                  <option value="advance">Sceptre of Anointing (Advance &amp; Fall-Back + Charge)</option>
                  <option value="ap">Banner of Fallen Crusaders (+1 AP on melee weapons)</option>
                </select>
              </label>
            </div>`;
          })}
        </div>`;
      })() : null}

      ${fid === 'deathwatch' ? (function () {
        var hasBlackSpear = hasDet(sideSm, 'Black Spear Task Force');
        var wmLive = myPlaced.some(function (u) { return hasU(u, 'Watch Master'); });
        var artemisDead = units.find(function (u) {
          return u && u.p === pIdx && (u.name === 'Watch Captain Artemis' || u.ldr === 'Watch Captain Artemis') &&
            (u.status === 'destroyed' || !(u.models && u.models.length)) && !u.artemisReviveUsed;
        });
        var killTeamsPlaced = myPlaced.filter(function (u) { return /\bKill Team\b/i.test(u.kw || ''); });
        var ectoUnit = killTeamsPlaced.find(function (u) { return u.ectocladesRound === btSm.round; });
        var cpAvailDw = ((ctx.cp || state.cp || [0, 0])[pIdx]) || 0;
        var adaptUsed = sideSm.dwAdaptiveRound === btSm.round;

        return html`<div>
          ${hasBlackSpear ? html`<div className="step" style=${{ margin: '5px 0' }}>
            <b>Black Spear Task Force (Doctrine-Linked Mission Tactics)</b><br/>
            <small className="mute">
              KILL TEAM units automatically gain: <b>Devastator</b> \u2192 Furor ([Sustained Hits 1]) \u00b7 <b>Tactical</b> \u2192 Malleus ([Lethal Hits]) \u00b7 <b>Assault</b> \u2192 Purgatus ([Precision \u22649"]).
            </small>

            ${ectoUnit ? html`<small className="ok" style=${{ display: 'block', marginTop: '4px' }}>
              \u2714 <b>Tome of Ectoclades Active:</b> ${ectoUnit.label} has ALL 3 Combat Doctrines &amp; Mission Tactics active simultaneously!
            </small>` : (!sideSm.ectocladesUsed && killTeamsPlaced.length ? html`<div style=${{ marginTop: '5px' }}>
              <b>Tome of Ectoclades (once/battle \u2014 grant ALL 3 Doctrines &amp; Mission Tactics):</b>
              ${killTeamsPlaced.map(function (kt) {
                return html`<button key=${'ecto_' + kt.id} className="u sg" style=${{ marginTop: '2px', fontWeight: 700 }} onClick=${function () {
                  kt.ectocladesRound = btSm.round;
                  syncArmPatch(state, ctx, pIdx, { ectocladesUsed: true });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Tome of Ectoclades \u2192 ' + kt.label + ' unlocks ALL THREE Combat Doctrines & Mission Tactics this round!');
                }}>\u26a1 Tome of Ectoclades \u2192 ${kt.label}</button>`;
              })}
            </div>` : null)}

            ${phase === 'Command' && ap === pIdx && !adaptUsed && cpAvailDw >= 1 && killTeamsPlaced.length ? html`<div style=${{ marginTop: '5px' }}>
              <b>Adaptive Tactics (1 CP \u2014 grant Doctrine + Mission Tactic to 1 Kill Team):</b>
              <select style=${{ marginTop: '2px' }} value="" onChange=${function (e) {
                var val = e.target.value;
                if (!val) return;
                var parts = val.split('|');
                var tu = killTeamsPlaced.find(function (z) { return z.id === parts[0]; });
                var dk = parts[1];
                if (tu && docTbl[dk]) {
                  spendStratFallback(pIdx, 'dwat', tu.id, 1, state, ctx, actions);
                  tu.unitDoctrine = dk;
                  tu.unitDoctrineRound = btSm.round;
                  syncArmPatch(state, ctx, pIdx, { dwAdaptiveRound: btSm.round });
                  forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' spends 1 CP (Adaptive Tactics): ' + tu.label + ' adopts ' + docTbl[dk].name + '!');
                }
              }}>
                <option value="">(spend 1 CP: select Kill Team &amp; Doctrine)</option>
                ${killTeamsPlaced.map(function (kt) {
                  return Object.keys(docTbl).map(function (dk) {
                    return html`<option key=${kt.id + '_' + dk} value=${kt.id + '|' + dk}>${kt.label} \u2192 ${docTbl[dk].name}</option>`;
                  });
                })}
              </select>
            </div>` : null}
          </div>` : null}

          ${wmLive && enemiesPlaced.length ? html`<div className="step" style=${{ borderLeftColor: !sideSm.dwHuntedId ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
            <label>
              <b>Purgatus Quarry (Watch Master \u2014 re-roll Wound 1s; re-pick when destroyed):</b>
              <select style=${{ marginTop: '2px' }} value=${sideSm.dwHuntedId || ''} onChange=${function (e) {
                var v = e.target.value;
                var tgt = enemiesPlaced.find(function (z) { return z.id === v; });
                syncArmPatch(state, ctx, pIdx, { dwHuntedId: v });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' Purgatus Quarry (Watch Master) \u2192 ' + (tgt ? tgt.label : 'none') + '!');
              }}>
                <option value="">(select Hunted enemy unit)</option>
                ${enemiesPlaced.map(function (eu) {
                  return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
                })}
              </select>
            </label>
          </div>` : null}

          ${artemisDead ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
            <b>Unstoppable Champion (Watch Captain Artemis, once/battle)</b>
            <button className="u sg" style=${{ marginTop: '3px', fontWeight: 700 }} onClick=${function () {
              var roll = R.r6 ? R.r6() : 4;
              artemisDead.artemisReviveUsed = true;
              if (roll >= 2) {
                var B0 = ctx.board || state.board || { W: 44, H: 44 };
                var anchorU = myPlaced[0];
                var rx = anchorU && anchorU.models && anchorU.models[0] ? anchorU.models[0].x : (B0.W / 2);
                var ry = anchorU && anchorU.models && anchorU.models[0] ? anchorU.models[0].y : (pIdx ? 6 : B0.H - 6);
                artemisDead.status = 'placed';
                artemisDead.name = 'Watch Captain Artemis';
                artemisDead.label = 'Watch Captain Artemis';
                artemisDead.ldr = null;
                artemisDead.n = 1;
                artemisDead.models = [{
                  id: artemisDead.id + '-art', n: 'Watch Captain Artemis', j: 0, placed: true, ld: false,
                  x: Math.min(B0.W - 0.8, Math.max(0.8, rx + 2.0)),
                  y: Math.min(B0.H - 0.8, Math.max(0.8, ry)),
                  r: 0.63, w: 3, mx: 4
                }];
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Unstoppable Champion: ' + roll + ' (2+) \u2192 Watch Captain Artemis rises with 3 Wounds!');
              } else {
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Unstoppable Champion: 1 \u2192 Artemis stays down.');
              }
            }}>\u26a1 Roll Unstoppable Champion 1D6 (2+ = Revive Artemis with 3 W)</button>
          </div>` : null}
        </div>`;
      })() : null}

      ${fid === 'whitescars' && hasDet(sideSm, 'Spearpoint Task Force') && enemiesPlaced.length ? html`<div className="step" style=${{ borderLeftColor: !sideSm.wsQuarryId ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <label>
          <b>Quarry of the Khan (Spearpoint Task Force \u2014 Fast units re-roll Wound 1s):</b>
          <select style=${{ marginTop: '2px' }} value=${sideSm.wsQuarryId || ''} onChange=${function (e) {
            var v = e.target.value;
            var tgt = enemiesPlaced.find(function (z) { return z.id === v; });
            syncArmPatch(state, ctx, pIdx, { wsQuarryId: v });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' marks ' + (tgt ? tgt.label : 'none') + ' as Quarry of the Khan!');
          }}>
            <option value="">(select Quarry of the Khan enemy unit)</option>
            ${enemiesPlaced.map(function (eu) {
              return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`;
            })}
          </select>
        </label>
      </div>` : null}

      ${smHooks && typeof smHooks.renderChapterPanel === 'function'
        ? smHooks.renderChapterPanel(pIdx, sideSm, params, { compact: compact, forcePanelRefresh: forcePanelRefresh, syncArmPatch: syncArmPatch })
        : null}
    </div>`;
  }

  function smCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || !isSmChapter(arm[u.p].f)) return null;

    var sideSm = arm[u.p];
    var curT = getTNo(state, ctx);
    var out = [];

    if (sh && u.name === 'Incursor Squad' && u.smIncursorShotTurn !== curT) {
      var vis24 = visT(u, 24, ctx);
      if (vis24.length) {
        out.push(html`<div key="sm_inc" className="step">
          <b>Multi-spectrum Array (${u.label})</b> <small className="mute">(mark 1 visible enemy: friendly Adeptus Astartes ranged attacks gain +1 to Hit this phase)</small>
          ${vis24.map(function (t) {
            return html`<button key=${'inc_' + t.id} className="u sg" onClick=${function () {
              u.smIncursorShotTurn = curT;
              t.smIncursorMarkTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Multi-spectrum Array marks ' + t.label + ' (+1 to Hit this phase)!');
            }}>\u26a1 Mark +1 Hit \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (sh && /^Storm Speeder (Hailstrike|Hammerstrike|Thunderstrike)$/.test(u.name || '') && u.smSpeederMarkTurn !== curT) {
      var isThunder = u.name === 'Storm Speeder Thunderstrike';
      var isHammer = u.name === 'Storm Speeder Hammerstrike';
      var visSp = visT(u, 36, ctx).filter(function (t) {
        if (isThunder) return /\b(Monster|Vehicle)\b/i.test(t.kw || '');
        if (!isHammer) return !/\b(Monster|Vehicle)\b/i.test(t.kw || '');
        return true;
      });
      if (visSp.length) {
        var spDesc = isThunder ? '+1 AP vs Monster/Vehicle' : (isHammer ? 'strip Benefit of Cover' : '+1 AP vs non-Monster/Vehicle');
        out.push(html`<div key="sm_spd" className="step">
          <b>${u.name} Target Marker</b> <small className="mute">(${spDesc} this phase)</small>
          ${visSp.map(function (t) {
            return html`<button key=${'spd_' + t.id} className="u sg" onClick=${function () {
              u.smSpeederMarkTurn = curT;
              if (isThunder) t.smThunderstrikeApTurn = curT;
              else if (isHammer) t.smHammerstrikeStripTurn = curT;
              else t.smHailstrikeApTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' marks ' + t.label + ' (' + spDesc + ')!');
            }}>\u26a1 Mark (${spDesc}) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (sh && hasDet(sideSm, 'Gauntlet Task Force') && /\bTransport\b/i.test(u.kw || '') && u.smAssailShotTurn !== curT) {
      var visTr = visT(u, 36, ctx);
      if (visTr.length) {
        out.push(html`<div key="sm_gtf" className="step">
          <b>Combined Deployment (${u.label})</b> <small className="mute">(mark target as Assailed: disembarked units gain [Sustained Hits 1])</small>
          ${visTr.map(function (t) {
            return html`<button key=${'gtf_' + t.id} className="u sg" onClick=${function () {
              u.smAssailShotTurn = curT;
              t.smAssailedTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + t.label + ' is Assailed ([Sustained Hits 1] for disembarked squads)!');
            }}>\u26a1 Mark Assailed \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && (hasU(u, /^Captain\b/) || /\bCaptain\b/i.test(u.kw || '')) && !u.finestHourUsed) {
      out.push(html`<div key="sm_fh" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.finestHourUsed = true;
          u.finestHourTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' activates FINEST HOUR (+3 Attacks & [Devastating Wounds] this phase)!');
        }}>\u26a1 Finest Hour (once/battle: +3 Attacks &amp; [Devastating Wounds])</button>
      </div>`);
    }

    if (!sh && hasU(u, /^(Ancient|Ancient in Terminator Armour|Bladeguard Ancient)$/) && !u.ancientExhortUsed) {
      out.push(html`<div key="sm_anc" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.ancientExhortUsed = true;
          u.ancientExhortTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' raises the Astartes Banner (+1 melee Attack this phase)!');
        }}>\u26a1 Astartes Banner Exhortation (once/battle: +1 melee Attack)</button>
      </div>`);
    }

    if (sh && hasU(u, 'Chief Librarian Tigurius') && !u.bs && u.tiguriusTelepathicTurn !== curT) {
      var visTig = visT(u, 24, ctx);
      if (visTig.length) {
        out.push(html`<div key="um_tig_ta" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Telepathic Assault (${u.label}, 24")</b> <small className="mute">(1D6: 2+ inflicts 2D3 Mortal Wounds; 1 = Battle-shocked)</small>
          ${visTig.map(function (t) {
            return html`<button key=${'tigta_' + t.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var R0 = WH.rules || {};
              var roll = R0.r6 ? R0.r6() : (1 + Math.floor(Math.random() * 6));
              u.tiguriusTelepathicTurn = curT;
              if (roll === 1) {
                u.bs = true;
                forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Telepathic Assault (' + u.label + ') rolled 1 \u2192 Psychic backlash! Unit is Battle-shocked.');
                return;
              }
              var mw = (R0.rx ? R0.rx('D3').t : 2) + (R0.rx ? R0.rx('D3').t : 2);
              var lostW = mw;
              if (R0.applyDamagePackets11e && t.models && t.models.length) {
                var res = R0.applyDamagePackets11e(t.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) {
                  return R0.fnpOf ? R0.fnpOf(t, true, ctx, { model: tm, isPsychic: true }) : null;
                });
                lostW = res.lostWounds;
                if (res.models.length) {
                  var upd = R0.rv ? R0.rv(t, res.models) : Object.assign({}, t, { models: res.models });
                  Object.assign(t, upd);
                } else {
                  t.models = [];
                  t.status = 'destroyed';
                }
              }
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Telepathic Assault (' + u.label + ' \u2192 ' + t.label + ') rolled ' + roll + ' \u2192 ' + lostW + ' Mortal Wound(s)!');
            }}>\u26a1 Telepathic Assault (2D3 MW) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && u.name === 'Victrix Honour Guard' && !u.victrixBannerUsed) {
      out.push(html`<div key="um_vic" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.victrixBannerUsed = true;
          u.victrixBannerTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' raises the BANNER OF MACRAGGE (+1 Attack & +1 Strength this phase)!');
        }}>\u26a1 Banner of Macragge (once/battle: +1 Attack &amp; +1 Strength)</button>
      </div>`);
    }

    if (!sh && hasU(u, 'Captain Titus') && !u.titusHealUsed && dmgOf(u) > 0) {
      out.push(html`<div key="um_titus" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          var R0 = WH.rules || {};
          var h = R0.rx ? R0.rx('D3').t : 2;
          u.titusHealUsed = true;
          u.models = (u.models || []).map(function (m) {
            if (u.ldr && !m.ld) return m;
            var mx = m.mx != null ? m.mx : 5;
            return Object.assign({}, m, { w: Math.min(mx, (m.w != null ? m.w : mx) + h) });
          });
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Honour of Ultramar (' + u.label + ') regains up to ' + h + ' lost wound(s)!');
        }}>\u26a1 Honour of Ultramar (once/battle: Regain D3 Wounds)</button>
      </div>`);
    }

    if (!sh && hasU(u, 'Suboden Khan') && u.fought && !(WH.rules && WH.rules.eng && WH.rules.eng(u, ctx))) {
      out.push(html`<div key="ws_sub_wd" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.status = 'reserves';
          u.repositioned = true;
          u.models = (u.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
          if (actions.setMu) actions.setMu(null);
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Wind-swift Withdrawal \u2014 ' + u.label + ' rides off into Strategic Reserves!');
        }}>\u26a1 Wind-swift Withdrawal: Relocate ${u.label} to Strategic Reserves</button>
      </div>`);
    }

    if (sh && hasU(u, 'Tor Garadon') && u.garadonSignumShotTurn !== curT) {
      var visGar = visT(u, 18, ctx);
      if (visGar.length) {
        out.push(html`<div key="if_gar_sig" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Signum Array (${u.label}, 18")</b> <small className="mute">(select 1 visible enemy within 18": cannot have Benefit of Cover this phase)</small>
          ${visGar.map(function (t) {
            return html`<button key=${'gsig_' + t.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              u.garadonSignumShotTurn = curT;
              t.garadonSignumTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Signum Array (' + u.label + ') strips Benefit of Cover from ' + t.label + ' this phase!');
            }}>\u26a1 Signum Array (Strip Cover) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (hasU(u, 'Darnath Lysander') && !u.lysanderRampartUsed) {
      out.push(html`<div key="if_lys_ram" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.lysanderRampartUsed = true;
          u.lysanderRampartTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' activates RAMPART (2+ Invulnerable Save this phase)!');
        }}>\u26a1 Rampart (once/battle: 2+ Invulnerable Save)</button>
      </div>`);
    }

    if (hasU(u, 'Caanok Var')) {
      var SMc = WH.smCombined || {};
      var inTac = SMc.unitHasDoctrine && SMc.unitHasDoctrine(u, 'tactical', ctx);
      var cMode = u.caanokMode || 'auto';
      out.push(html`<div key="ih_var_cc" className="step">
        <b>Cold and Calculating (${u.label})</b>
        ${inTac
          ? html`<small className="ok" style=${{ display: 'block', marginTop: '2px' }}>\u2714 Tactical Doctrine active: BOTH [Lethal Hits vs Monster/Vehicle] &amp; [Sustained Hits 1 vs non-Monster/Vehicle] active!</small>`
          : html`<div className="btns" style=${{ marginTop: '4px' }}>
              ${[['auto', 'Auto Protocol'], ['lethal', 'Lethal Hits (vs Monster/Vehicle)'], ['sustained', 'Sustained Hits 1 (vs Infantry)']].map(function (pair) {
                return html`<button key=${pair[0]} className=${cMode === pair[0] ? 'go' : ''}
                  onClick=${function () {
                    u.caanokMode = pair[0];
                    forcePanelRefresh(state, ctx, actions, u.label + ' Cold and Calculating \u2192 ' + pair[1] + '.');
                  }}>${pair[1]}</button>`;
              })}
            </div>`}
      </div>`);
    }

    if (sh && sideSm.f === 'salamanders') {
      var unitsSal = ctx.units || state.units || [];
      var vulkBoard = unitsSal.find(function (z) {
        return z && z.p === u.p && z.status === 'placed' && (z.models || []).length && hasU(z, "Vulkan He'stan");
      });
      if (vulkBoard && vulkBoard.vulkanForgeShotTurn !== curT) {
        var visVulk = visT(vulkBoard, 24, ctx);
        if (visVulk.length) {
          out.push(html`<div key="sal_vulk_ff" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
            <b>Forgefather (${vulkBoard.label}, 24")</b> <small className="mute">(select 1 visible enemy within 24": friendly [Melta] &amp; [Torrent] attacks gain +2 Strength this phase!)</small>
            ${visVulk.map(function (t) {
              return html`<button key=${'vff_' + t.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                vulkBoard.vulkanForgeShotTurn = curT;
                t.vulkanForgefatherTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(u.p) + ": Forgefather (Vulkan He'stan) marks " + t.label + ' (+2 Strength on friendly [Melta] & [Torrent] attacks this phase)!');
              }}>\u26a1 Forgefather (+2 S Melta/Torrent) \u2192 ${t.label}</button>`;
            })}
          </div>`);
        }
      } else if (vulkBoard && vulkBoard.vulkanForgeShotTurn === curT) {
        var markedEnemy = unitsSal.find(function (z) { return z && z.p !== u.p && z.vulkanForgefatherTurn === curT; });
        if (markedEnemy) {
          out.push(html`<div key="sal_vulk_ff_on" className="step">
            <small className="ok">\u2714 <b>Forgefather Active:</b> +2 Strength on [Melta] &amp; [Torrent] attacks against <b>${markedEnemy.label}</b>!</small>
          </div>`);
        }
      }
    }

    if (!sh && hasU(u, 'Kayvaan Shrike') && !(WH.rules && WH.rules.eng && WH.rules.eng(u, ctx))) {
      out.push(html`<div key="rg_shrike_echo" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.status = 'reserves';
          u.repositioned = true;
          u.models = (u.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
          if (actions.setMu) actions.setMu(null);
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Echo of the Ravenspire (0 CP) \u2014 ' + u.label + ' slips into Strategic Reserves!');
        }}>\u26a1 Echo of the Ravenspire (0 CP): Relocate ${u.label} to Strategic Reserves</button>
      </div>`);
    }

    if (!sh && hasU(u, 'Commander Dante') && u.danteMaskTurn !== curT) {
      var near6D = (ctx.units || state.units || []).filter(function (e) {
        return e && e.p !== u.p && e.status === 'placed' && (e.models || []).length && WH.rules && WH.rules.edU && WH.rules.edU(u, e, ctx) <= 6 + 1e-9;
      });
      if (near6D.length) {
        out.push(html`<div key="ba_dante_mask" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Death Mask of Sanguinius (${u.label}, 6")</b> <small className="mute">(Force Battle-shock test at -1)</small>
          ${near6D.map(function (et) {
            return html`<button key=${'dm_' + et.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var R0 = WH.rules || {};
              var d1 = R0.r6 ? R0.r6() : 3, d2 = R0.r6 ? R0.r6() : 3;
              var ldNeed = (R0.Ldn ? R0.Ldn(et, ctx) : 6) + 1;
              u.danteMaskTurn = curT;
              var pass = (d1 + d2) >= ldNeed;
              if (!pass) et.bs = true;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Death Mask of Sanguinius \u2192 ' + et.label + ' rolled ' + d1 + '+' + d2 + '=' + (d1 + d2) + ' vs Ld ' + ldNeed + '+ (' + (pass ? 'passed' : 'FAILED \u2014 Battle-shocked!') + ')');
            }}>\u26a1 Death Mask (-1 BS) \u2192 ${et.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && hasU(u, 'Asmodai') && u.asmodaiFearTurn !== curT) {
      var near6A = (ctx.units || state.units || []).filter(function (e) {
        return e && e.p !== u.p && e.status === 'placed' && (e.models || []).length && WH.rules && WH.rules.edU && WH.rules.edU(u, e, ctx) <= 6 + 1e-9;
      });
      if (near6A.length) {
        out.push(html`<div key="da_asmo_fear" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Feared Interrogator (${u.label}, 6")</b> <small className="mute">(Force Battle-shock test at -1)</small>
          ${near6A.map(function (et) {
            return html`<button key=${'af_' + et.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var R0 = WH.rules || {};
              var d1 = R0.r6 ? R0.r6() : 3, d2 = R0.r6 ? R0.r6() : 3;
              var ldNeed = (R0.Ldn ? R0.Ldn(et, ctx) : 6) + 1;
              u.asmodaiFearTurn = curT;
              var pass = (d1 + d2) >= ldNeed;
              if (!pass) et.bs = true;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Feared Interrogator (' + u.label + ') \u2192 ' + et.label + ' rolled ' + (d1 + d2) + ' vs Ld ' + ldNeed + '+ (' + (pass ? 'passed' : 'FAILED \u2014 Battle-shocked!') + ')');
            }}>\u26a1 Feared Interrogator (-1 BS) \u2192 ${et.label}</button>`;
          })}
        </div>`);
      }
    }

    if (sh && hasU(u, 'Njal Stormcaller') && u.njalTempestShot !== curT) {
      var visNjal = visT(u, 24, ctx);
      if (visNjal.length) {
        out.push(html`<div key="sw_njal_tw" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Tempest\u2019s Wrath (${u.label}, 24")</b> <small className="mute">(select 1 visible enemy: -1 to ranged Hit rolls until your next turn)</small>
          ${visNjal.map(function (t) {
            return html`<button key=${'njtw_' + t.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              u.njalTempestShot = curT;
              t.njalTempestTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ": Tempest's Wrath (Njal Stormcaller) batters " + t.label + ' (-1 to ranged Hit rolls)!');
            }}>\u26a1 Tempest\u2019s Wrath (-1 Hit) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && hasU(u, 'High Marshal Helbrecht') && u.helbrechtMwTurn !== curT) {
      var engHel = WH.rules && WH.rules.engU ? WH.rules.engU(u, ctx) : [];
      if (engHel.length) {
        out.push(html`<div key="bt_hel_mw" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>High Marshal (${u.label})</b> <small className="mute">(1D6 vs engaged enemy: 2-3 = D3 MW, 4-5 = 3 MW, 6 = D3+3 MW)</small>
          ${engHel.map(function (et) {
            return html`<button key=${'hmw_' + et.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var R0 = WH.rules || {};
              var roll = R0.r6 ? R0.r6() : 4;
              var mw = roll === 6 ? ((R0.rx ? R0.rx('D3').t : 2) + 3) : (roll >= 4 ? 3 : (roll >= 2 ? (R0.rx ? R0.rx('D3').t : 2) : 0));
              u.helbrechtMwTurn = curT;
              var lostW = 0;
              if (mw > 0 && R0.applyDamagePackets11e && et.models && et.models.length) {
                var res = R0.applyDamagePackets11e(et.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) {
                  return R0.fnpOf ? R0.fnpOf(et, true, ctx, { model: tm }) : null;
                });
                lostW = res.lostWounds;
                if (res.models.length) {
                  var upd = R0.rv ? R0.rv(et, res.models) : Object.assign({}, et, { models: res.models });
                  Object.assign(et, upd);
                } else {
                  et.models = [];
                  et.status = 'destroyed';
                }
              }
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': High Marshal (' + u.label + ' \u2192 ' + et.label + ') rolled ' + roll + ' \u2192 ' + lostW + ' Mortal Wound(s)!');
            }}>\u26a1 High Marshal (MW Strike) \u2192 ${et.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && u.name === 'Primaris Sword Brethren') {
      var sbSt = u.swordBrethrenMode || 'damage';
      out.push(html`<div key="bt_psb" className="step">
        <b>Vow-sworn Bladesmen (${u.label})</b>
        <div className="btns" style=${{ marginTop: '4px' }}>
          <button className=${sbSt !== 'attacks' ? 'go' : ''} onClick=${function () {
            u.swordBrethrenMode = 'damage';
            forcePanelRefresh(state, ctx, actions, u.label + ' chooses +1 Damage on melee weapons (including attached Character)!');
          }}>+1 Melee Damage (Unit + Leader)</button>
          <button className=${sbSt === 'attacks' ? 'go' : ''} onClick=${function () {
            u.swordBrethrenMode = 'attacks';
            forcePanelRefresh(state, ctx, actions, u.label + ' chooses +1 Melee Attack (including attached Character)!');
          }}>+1 Melee Attack (Unit + Leader)</button>
        </div>
      </div>`);
    }

    if (sh && sideSm.f === 'deathwatch' && hasDet(sideSm, 'Black Spear Task Force') && /\bKill Team\b/i.test(u.kw || '')) {
      var cpDwSia = ((ctx.cp || state.cp || [0, 0])[u.p]) || 0;
      var siaCost = WH.rules && WH.rules.stratCost11e ? WH.rules.stratCost11e(u.p, u.id, 1, ctx, 'sia') : 1;
      var activeSia = u.dwSiaTurn === curT ? u.dwSiaMode : null;
      if (activeSia) {
        out.push(html`<div key="dw_sia_on" className="step">
          <small className="ok">\u2714 <b>Special-Issue Ammunition Active:</b> ${activeSia.toUpperCase()} ROUNDS loaded for this phase!</small>
        </div>`);
      } else if (cpDwSia >= siaCost && sideSm.dwSiaPhaseTurn !== curT) {
        out.push(html`<div key="dw_sia" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Special-Issue Ammunition (${siaCost} CP \u2014 ${u.label})</b>
          <div className="btns" style=${{ marginTop: '4px' }}>
            ${[
              ['hellfire', 'Hellfire Rounds (4+ Wound vs Non-Vehicle)'],
              ['kraken', 'Kraken Rounds (+1 AP)'],
              ['dragonfire', 'Dragonfire Rounds (Assault & Ignores Cover)']
            ].map(function (pair) {
              return html`<button key=${'sia_' + pair[0]} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                if (siaCost > 0) spendStratFallback(u.p, 'sia_' + pair[0], u.id, siaCost, state, ctx, actions);
                u.dwSiaTurn = curT;
                u.dwSiaMode = pair[0];
                syncArmPatch(state, ctx, u.p, { dwSiaPhaseTurn: curT });
                forcePanelRefresh(state, ctx, actions, pl(u.p) + ' loads ' + pair[1] + ' on ' + u.label + '!');
              }}>\u26a1 ${pair[1]}</button>`;
            })}
          </div>
        </div>`);
      }
    }

    if (!sh && u.name === 'Bladeguard Veteran Squad') {
      var bgSt = u.bladeguardStance || 'swords';
      out.push(html`<div key="sm_bgv" className="step">
        <b>Bladeguard Stance (${u.label})</b>
        <div className="btns" style=${{ marginTop: '4px' }}>
          <button className=${bgSt !== 'shields' ? 'go' : ''} onClick=${function () {
            u.bladeguardStance = 'swords';
            forcePanelRefresh(state, ctx, actions, u.label + ' adopts Swords of the Imperium (re-roll melee Hit rolls of 1).');
          }}>Swords of the Imperium (Re-roll Hit 1s)</button>
          <button className=${bgSt === 'shields' ? 'go' : ''} onClick=${function () {
            u.bladeguardStance = 'shields';
            forcePanelRefresh(state, ctx, actions, u.label + ' adopts Shields of the Imperium (re-roll Invuln Save 1s).');
          }}>Shields of the Imperium (Re-roll Save 1s)</button>
        </div>
      </div>`);
    }

    return out.length ? html`<div>${out}</div>` : null;
  }

  function rgOpponentPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btRg = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;

    if (!arm[dp] || arm[dp].f !== 'ravenguard' || (ai && dp === 1)) return null;
    if (phase !== 'Fight' && phase !== 'End of Turn') return null;

    var sideRg = arm[dp];
    var blocks = [];

    if (phase === 'Fight') {
      units.filter(function (x) {
        return x.p === dp && x.status === 'placed' && (x.models || []).length &&
          hasU(x, 'Kayvaan Shrike') && !(R.eng && R.eng(x, ctx));
      }).forEach(function (shrikeU) {
        blocks.push(html`<div key=${'rg_echo_' + shrikeU.id} className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Echo of the Ravenspire (${tag(dp)}, 0 CP)</b><br/>
          <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            shrikeU.status = 'reserves';
            shrikeU.repositioned = true;
            shrikeU.models = (shrikeU.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
            forcePanelRefresh(state, ctx, actions, pl(dp) + ': Echo of the Ravenspire \u2014 ' + shrikeU.label + ' slips into Strategic Reserves!');
          }}>\u26a1 Relocate ${shrikeU.label} \u2192 Strategic Reserves (0 CP)</button>
        </div>`);
      });
    }

    if (hasDet(sideRg, 'Shadowmark Talon') && sideRg.intoDarknessRound !== btRg.round) {
      var shaanInArmy = units.some(function (u) { return u && u.p === dp && u.status !== 'destroyed' && u.name === 'Aethon Shaan'; });
      var cost = shaanInArmy ? 0 : 1;
      var cpDp = ((ctx.cp || state.cp || [0, 0])[dp]) || 0;
      var eligInf = cpDp >= cost
        ? units.filter(function (x) {
            return x.p === dp && x.status === 'placed' && (x.models || []).length &&
              /\bInfantry\b/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx));
          })
        : [];
      if (eligInf.length) {
        blocks.push(html`<div key="rg_idrk_opp" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Into Darkness (${tag(dp)}, ${cost} CP${shaanInArmy ? ' \u2014 Aethon Shaan' : ''})</b><br/>
          <small className="mute">End of opponent\u2019s Fight / Turn: extract 1 unengaged Raven Guard Infantry unit into Strategic Reserves.</small>
          ${eligInf.map(function (iu) {
            return html`<button key=${'idrk_o_' + iu.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              if (cost > 0) spendStratFallback(dp, 'idrk', iu.id, cost, state, ctx, actions);
              iu.status = 'reserves';
              iu.repositioned = true;
              iu.models = (iu.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
              syncArmPatch(state, ctx, dp, { intoDarknessRound: btRg.round });
              forcePanelRefresh(state, ctx, actions, pl(dp) + ': Into Darkness (' + cost + ' CP) \u2014 ' + iu.label + ' vanishes into Strategic Reserves!');
            }}>\u26a1 Into Darkness (${cost} CP) \u2192 ${iu.label}</button>`;
          })}
        </div>`);
      }
    }

    return blocks.length ? html`<div>${blocks}</div>` : null;
  }

  function dwOpponentPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btDw = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;

    if (!arm[dp] || arm[dp].f !== 'deathwatch' || (ai && dp === 1)) return null;
    if (phase !== 'Fight' && phase !== 'End of Turn') return null;

    var sideDw = arm[dp];
    var blocks = [];

    var spectrusElig = units.filter(function (x) {
      return x.p === dp && x.status === 'placed' && (x.models || []).length &&
        x.name === 'Spectrus Kill Team' && !(R.eng && R.eng(x, ctx));
    });
    if (spectrusElig.length) {
      blocks.push(html`<div key="dw_spec_opp" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
        <b>Spectrus Doctrines (${tag(dp)}, 0 CP)</b><br/>
        ${spectrusElig.map(function (su) {
          return html`<button key=${'spd_' + su.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            su.status = 'reserves';
            su.repositioned = true;
            su.models = (su.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
            forcePanelRefresh(state, ctx, actions, pl(dp) + ': Spectrus Doctrines \u2014 ' + su.label + ' redeploys into Strategic Reserves!');
          }}>\u26a1 Redeploy ${su.label} \u2192 Reserves (0 CP)</button>`;
        })}
      </div>`);
    }

    var cpDp = ((ctx.cp || state.cp || [0, 0])[dp]) || 0;
    if (hasDet(sideDw, 'Black Spear Task Force') && sideDw.siteTeleportRound !== btDw.round && cpDp >= 1) {
      var ktElig = units.filter(function (x) {
        return x.p === dp && x.status === 'placed' && (x.models || []).length &&
          /\bKill Team\b/i.test(x.kw || '') && x.name !== 'Spectrus Kill Team' && !(R.eng && R.eng(x, ctx));
      });
      if (ktElig.length) {
        blocks.push(html`<div key="dw_stst_opp" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Site-to-Site Teleportation (${tag(dp)}, 1 CP)</b><br/>
          <small className="mute">Teleport 1 unengaged Kill Team into Strategic Reserves (gains Deep Strike):</small>
          ${ktElig.map(function (ku) {
            return html`<button key=${'stst_' + ku.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              spendStratFallback(dp, 'stst', ku.id, 1, state, ctx, actions);
              ku.status = 'reserves';
              ku.repositioned = true;
              ku.dwTeleportDs = true;
              ku.models = (ku.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
              syncArmPatch(state, ctx, dp, { siteTeleportRound: btDw.round });
              forcePanelRefresh(state, ctx, actions, pl(dp) + ': Site-to-Site Teleportation (1 CP) \u2014 ' + ku.label + ' teleports into Strategic Reserves (Deep Strike unlocked)!');
            }}>\u26a1 Site-to-Site Teleport (1 CP) \u2192 ${ku.label}</button>`;
          })}
        </div>`);
      }
    }

    return blocks.length ? html`<div>${blocks}</div>` : null;
  }

  function orkPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btOrk = getBT(state, ctx), ap = getAP(state, ctx), phase = getPhase(state, ctx);
    var ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && arm[ap].f === 'orcs' && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && arm[idx].f === 'orcs' && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'orcs') return null;

    var sideOrk = arm[pIdx];
    var myUnits = units.filter(function (u) { return u && u.p === pIdx && u.status !== 'destroyed'; });
    var myPlaced = myUnits.filter(function (u) { return u.status === 'placed' && (u.models || []).length; });
    var riledCnt = myPlaced.filter(function (u) { return u.ru || u.name === 'Stompa'; }).length;

    var ghaz = myPlaced.find(function (u) { return hasU(u, 'Ghazghkull Thraka'); });
    var bannerPicks = Array.isArray(sideOrk.makariPicks) ? sideOrk.makariPicks : [];
    var bossIntim = myPlaced.filter(function (u) { return hasU(u, /^(Warboss|Warboss in Mega Armour|Nazdreg|Bigboss)$/); });
    var bossHunt = myPlaced.filter(function (u) { return hasU(u, /^(Beastboss|Beastboss on Squigosaur)$/); });
    var bossRace = myPlaced.filter(function (u) { return hasU(u, 'Deffkilla Wartrike'); });

    var motivateUnit = function (bossU, targetU, roundKey, abilityName, clearEmbarked) {
      targetU.bs = false;
      targetU.ru = true;
      if (clearEmbarked) {
        myUnits.forEach(function (cu) {
          if (cu.status === 'embarked' && cu.inT === targetU.id) { cu.bs = false; cu.ru = true; }
        });
      }
      var patch = {};
      patch[roundKey] = btOrk.round;
      syncArmPatch(state, ctx, pIdx, patch);
      forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + abilityName + ' (' + bossU.label + ' \u2192 ' + targetU.label + ') clears Battle-shock and makes it Riled Up!');
    };

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Waaagh! &amp; War Cry</h3>
        <span className=${'chip' + (riledCnt ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${sideOrk.warCryUsed ? ('War Cry R' + (sideOrk.warCryRound || '?')) : 'War Cry Ready'} \u00b7 ${riledCnt}/${myPlaced.length} Riled Up
        </span>
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        <b>Waaagh!:</b> Orks always re-roll Advance rolls. <b>Riled Up</b> units gain a <b>5+ Invulnerable Save</b>, <b>[ASSAULT]</b> on ranged weapons, and can <b>Charge after Advancing</b>.
      </p>` : null}

      ${phase === 'Command' && ap === pIdx ? html`<div className="step" style=${{ borderLeftColor: !sideOrk.warCryUsed ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <b>War Cry (Once per Battle \u2014 Command Phase)</b><br/>
        ${sideOrk.warCryUsed
          ? html`<small className="ok">\u2714 War Cry called in Battle Round ${sideOrk.warCryRound || btOrk.round}.</small>`
          : html`<button className="u sg" style=${{ marginTop: '4px', fontWeight: 700 }} onClick=${function () {
              myUnits.forEach(function (u0) { if (!/Fortification/i.test(u0.kw || '')) u0.ru = true; });
              syncArmPatch(state, ctx, pIdx, { warCryUsed: true, warCryRound: btOrk.round });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' bellows a WAR CRY \u2014 all friendly Orks units are Riled Up until your next Command Phase!');
            }}>\u26a1 Call War Cry! (Rile Up Whole Ork Army)</button>`}
      </div>` : null}

      ${phase === 'Movement' && ap === pIdx && ghaz && !sideOrk.makariBannerUsed ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Makari, Hoist Dat Banner! (${ghaz.label} \u2014 Once/Battle, up to ${btOrk.round} unit${btOrk.round > 1 ? 's' : ''})</b>
        ${myPlaced.filter(function (u0) { return !u0.ru && u0.name !== 'Stompa' && !/Fortification/i.test(u0.kw || ''); }).map(function (u0) {
          var picked = bannerPicks.indexOf(u0.id) >= 0;
          return html`<label key=${'mkb_' + u0.id} style=${{ marginTop: '3px' }}>
            <input type="checkbox" checked=${picked} disabled=${!picked && bannerPicks.length >= btOrk.round}
              onChange=${function () {
                var next = picked ? bannerPicks.filter(function (id) { return id !== u0.id; }) : bannerPicks.concat([u0.id]).slice(0, btOrk.round);
                syncArmPatch(state, ctx, pIdx, { makariPicks: next });
                forcePanelRefresh(state, ctx, actions);
              }}/> ${u0.label}
          </label>`;
        })}
        <button className="u sg" disabled=${!bannerPicks.length} style=${{ marginTop: '4px', fontWeight: 700 }}
          onClick=${function () {
            var chosen = myPlaced.filter(function (u0) { return bannerPicks.indexOf(u0.id) >= 0; });
            chosen.forEach(function (u0) { u0.ru = true; });
            syncArmPatch(state, ctx, pIdx, { makariBannerUsed: true, makariPicks: [] });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Makari, Hoist Dat Banner! riles up ' + chosen.map(function (z) { return z.label; }).join(', ') + '!');
          }}>\u26a1 Hoist Dat Banner! (${bannerPicks.length}/${btOrk.round} selected)</button>
      </div>` : null}

      ${phase === 'Movement' && ap === pIdx && bossIntim.length && sideOrk.orkIntimRound !== btOrk.round ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Intimidating Motivation (1/round, 6" Orks \u2014 unshocks &amp; Riles Up)</b>
        ${bossIntim.map(function (bU) {
          var cands = myPlaced.filter(function (tU) {
            return (!tU.ru || tU.bs) && !/Fortification/i.test(tU.kw || '') && (tU.id === bU.id || (!R.edU || R.edU(bU, tU, ctx) <= 6 + 1e-9));
          });
          return cands.map(function (tU) {
            return html`<button key=${'im_' + bU.id + '_' + tU.id} className="u sg"
              onClick=${function () { motivateUnit(bU, tU, 'orkIntimRound', 'Intimidating Motivation', false); }}>
              \u26a1 ${bU.ldr || bU.name} \u2192 ${tU.label}${tU.bs ? ' [Clears BS]' : ''}
            </button>`;
          });
        })}
      </div>` : null}

      ${phase === 'Movement' && ap === pIdx && bossHunt.length && sideOrk.orkKeepHuntinRound !== btOrk.round ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Keep Huntin\u2019! (1/round, 6" Beast Snagga \u2014 unshocks &amp; Riles Up)</b>
        ${bossHunt.map(function (bU) {
          var cands = myPlaced.filter(function (tU) {
            return /Beast Snagga/i.test(tU.kw || '') && (!tU.ru || tU.bs) && (tU.id === bU.id || (!R.edU || R.edU(bU, tU, ctx) <= 6 + 1e-9));
          });
          return cands.map(function (tU) {
            return html`<button key=${'kh_' + bU.id + '_' + tU.id} className="u sg"
              onClick=${function () { motivateUnit(bU, tU, 'orkKeepHuntinRound', "Keep Huntin'!", false); }}>
              \u26a1 ${bU.ldr || bU.name} \u2192 ${tU.label}${tU.bs ? ' [Clears BS]' : ''}
            </button>`;
          });
        })}
      </div>` : null}

      ${phase === 'Movement' && ap === pIdx && bossRace.length && sideOrk.orkGetBackRound !== btOrk.round ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Get Back in da Race! (1/round, 6" Speed Freeks \u2014 unshocks &amp; Riles Up)</b>
        ${bossRace.map(function (bU) {
          var cands = myPlaced.filter(function (tU) {
            return /Speed Freeks/i.test(tU.kw || '') && (!tU.ru || tU.bs) && (tU.id === bU.id || (!R.edU || R.edU(bU, tU, ctx) <= 6 + 1e-9));
          });
          return cands.map(function (tU) {
            return html`<button key=${'gb_' + bU.id + '_' + tU.id} className="u sg"
              onClick=${function () { motivateUnit(bU, tU, 'orkGetBackRound', 'Get Back in da Race!', true); }}>
              \u26a1 ${bU.ldr || bU.name} \u2192 ${tU.label}${tU.bs ? ' [Clears BS]' : ''}
            </button>`;
          });
        })}
      </div>` : null}
    </div>`;
  }

  function stratPanel(params) {
    var p = unpack(params);
    var phase = getPhase(p.state, p.ctx);
    var apNow = getAP(p.state, p.ctx);
    var armNow = (p.ctx && p.ctx.arm) || (p.state && p.state.arm) || [];
    var humanCmdFac = (phase === 'Command' && !(p.state && p.state.ai && apNow === 1) && armNow[apNow]) ? armNow[apNow].f : '';
    return html`<div>
      ${stratPanel0(params)}
      ${gkGatePanel(params)}
      ${tyrOpponentPanel(params)}
      ${rgOpponentPanel(params)}
      ${dwOpponentPanel(params)}
      ${phase !== 'Command' ? drPanel(params) : null}
      ${humanCmdFac !== 'orcs' ? orkPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'worldeaters' ? wePanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'imperialknights' ? ikPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'chaosknights' ? ckPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'votann' ? lovPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'chaosdaemons' ? cdPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'chaosspacemarines' ? csmPanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'aeldari' ? aePanel(params, { compact: true }) : null}
      ${humanCmdFac !== 'gsc' ? gscPanel(params, { compact: true }) : null}
      ${!isSmChapter(humanCmdFac) ? smPanel(params, { compact: true }) : null}
      ${!isThousandSonsFid(humanCmdFac) ? tsPanel(params, { compact: true }) : null}
      ${!isEmperorsChildrenFid(humanCmdFac) ? ecPanel(params, { compact: true }) : null}
      ${!isSororitasFid(humanCmdFac) ? sorPanel(params, { compact: true }) : null}
      ${!isNecronsFid(humanCmdFac) ? necPanel(params, { compact: true }) : null}
      ${!isAdmechFid(humanCmdFac) ? admPanel(params, { compact: true }) : null}
      ${pounceO(params)}
    </div>`;
  }

  function trackerPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var cp = ctx.cp || state.cp || [0, 0];
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var over = !!state.over;
    var ai = !!state.ai;
    var aiTurn = !!state.aiTurn;

    return html`<div>
      <p className="sans">
        <b>Battle Round ${Math.min(bt.round, 5)} of 5</b><br/>
        ${over ? 'Game over' : html`${tag(ap)}\u2019s turn`}
      </p>
      ${PHASES.map(function (n, i) {
        return html`<div key=${n} className=${i === bt.ph && !over ? 'ok' : 'mute'}
          style=${{ fontWeight: i === bt.ph ? 700 : 400 }}>
          ${i === bt.ph && !over ? '\u25b6 ' : ''}${n}
        </div>`;
      })}
      <p className="mute">Command Points: A ${cp[0]}, B ${cp[1]}</p>
      <p className="sans">
        VP: A ${tot(0)} (primary ${vp[0][0]}, secondary ${vp[0][1]})<br/>
        VP: B ${tot(1)} (primary ${vp[1][0]}, secondary ${vp[1][1]})
      </p>
      <label>
        <input type="checkbox" checked=${ai}
          onChange=${function (e) { if (actions.setAi) actions.setAi(e.target.checked); }}/>
        <b> AI Controls Player B</b>
      </label>
      <button className="go" disabled=${over || aiTurn}
        onClick=${function () { if (actions.nextPhase) actions.nextPhase(); }}>Next Phase</button>
      ${stratPanel(params)}
    </div>`;
  }

  /* ---- 2. Command Phase Panel ---- */

  function dgTally(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);

    return units
      .filter(function (x) {
        return x.p === ap && x.status === 'placed' && (x.name === 'Tallyman' || x.ldr === 'Tallyman');
      })
      .map(function (x) {
        return html`<div key=${'tl' + x.id} className="step">
          <b>The Seven-fold Chant</b> (${x.label})<br/>
          ${x.sfc === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.tally) actions.tally(x); }}>Roll 2D6 (7+ gives +1 CP)</button>`}
        </div>`;
      });
  }

  function dgPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var A = arm[ap] || {};
    var af = units.filter(function (x) {
      return x.p !== ap && x.status === 'placed' && isAfflicted(x, state, ctx, actions);
    });

    return html`<div>
      <h3>Nurgle\u2019s Gift</h3>
      <p className="mute">
        Chosen plague: <b>${A.plague || 'Skullsquirm Blight'}</b>. Contagion Range this battle round: ${cRange(state, ctx)} Units (before detachment bonuses, max 12). An enemy unit within range of a friendly Death Guard model is Afflicted: Toughness \u22121 on its models, plus the plague\u2019s effect.
      </p>
      ${af.length
        ? af.map(function (x) { return html`<div key=${x.id}>Afflicted: ${x.label}</div>`; })
        : html`<p>No enemy unit is Afflicted right now.</p>`}
      ${dgTally(params)}
    </div>`;
  }

  function clampDropdownEl(el) {
    if (!el || !el.getBoundingClientRect) return;
    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    var r = el.getBoundingClientRect();
    var isAbs = el.classList && el.classList.contains('hud-popover');
    if (isAbs) {
      if (r.right > vw - 8) {
        el.style.left = 'auto';
        el.style.right = '0px';
      }
      if (r.left < 8) {
        el.style.right = 'auto';
        el.style.left = '0px';
      }
      el.style.maxWidth = Math.max(240, vw - 20) + 'px';
    } else if (r.right > vw - 8 || r.left < 8) {
      el.style.left = '0px';
      el.style.right = '0px';
      el.style.width = '100%';
      el.style.maxWidth = Math.max(220, vw - 24) + 'px';
    }
    var r2 = el.getBoundingClientRect();
    var spaceBelow = vh - r2.top - 12;
    el.style.maxHeight = (spaceBelow < 180 ? Math.max(150, spaceBelow) : Math.min(360, spaceBelow)) + 'px';
    el.style.overflowY = 'auto';
  }

  function SmartStancePicker(props) {
    var useState = global.React.useState;
    var _op = useState(false), isOpen = _op[0], setIsOpen = _op[1];
    var unit = props.unit;
    var KT = props.KT || {};
    var onPick = props.onPick;
    var curKey = unit.kt || '';
    var curEntry = curKey && KT[curKey] ? KT[curKey] : null;

    return html`<div className="step" style=${{ margin: '5px 0', padding: '5px 8px', position: 'relative' }}>
      <div className="row" style=${{ borderBottom: 'none', padding: 0, alignItems: 'center' }}>
        <b style=${{ fontSize: '12.5px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>${unit.label}</b>
        <button
          type="button"
          aria-expanded=${isOpen}
          className=${curEntry ? 'go' : ''}
          style=${{ fontSize: '12px', padding: '3px 8px', maxWidth: '175px', flexShrink: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          onClick=${function () { setIsOpen(function (v) { return !v; }); }}>
          ${curEntry ? (curEntry[0] + ' \u25be') : 'Choose Ka\u2019tah \u25be'}
        </button>
      </div>
      ${curEntry && !isOpen ? html`<small className="ok" style=${{ display: 'block', marginTop: '3px', lineHeight: 1.3, whiteSpace: 'normal' }}>
        <b>${curEntry[0]}:</b> ${curEntry[1]}
      </small>` : null}
      ${isOpen ? html`<div
        ref=${clampDropdownEl}
        style=${{
          marginTop: '6px',
          border: '1px solid var(--ink)',
          borderRadius: '5px',
          background: 'var(--panel)',
          padding: '4px',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
          width: '100%',
          boxSizing: 'border-box'
        }}>
        <button
          type="button"
          className=${'u' + (!curKey ? ' go' : '')}
          style=${{ margin: 0, whiteSpace: 'normal', fontSize: '12px', padding: '4px 7px' }}
          onClick=${function () { setIsOpen(false); onPick(''); }}>
          (No stance)
        </button>
        ${Object.entries(KT).map(function (entry) {
          var k = entry[0], pair = entry[1];
          var active = curKey === k;
          return html`<button
            key=${k}
            type="button"
            className=${'u' + (active ? ' go' : '')}
            style=${{
              margin: 0,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              lineHeight: 1.3,
              padding: '5px 7px',
              textAlign: 'left'
            }}
            onClick=${function () { setIsOpen(false); onPick(k); }}>
            <b>${active ? '\u2714 ' : ''}${pair[0]}</b><br/>
            <small className=${active ? '' : 'mute'} style=${{ display: 'block', whiteSpace: 'normal' }}>${pair[1]}</small>
          </button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function ktPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var KT = getKtTable();
    var L = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && !/Vehicle/.test(x.kw || '') && (x.models || []).length;
    });

    var applyAll = function (k) {
      if (actions.setKt) {
        L.forEach(function (x) { actions.setKt(x, k); });
      } else {
        L.forEach(function (x) { x.kt = k; });
        forcePanelRefresh(state, ctx, actions, pl(ap) + ' adopts ' + ((KT[k] && KT[k][0]) || 'stance') + ' across all Custodes units.');
      }
    };

    return html`<div>
      <h3>Martial Ka\u2019tah</h3>
      <p className="mute">Each non-Vehicle Adeptus Custodes unit may adopt one stance until your next Command Phase.</p>
      ${L.length > 1 ? html`<div style=${{ marginBottom: '6px' }}>
        <small className="mute sans" style=${{ display: 'block', marginBottom: '3px', fontWeight: 700 }}>Apply stance to all (${L.length}):</small>
        <div className="btns" style=${{ margin: 0, gap: '4px', flexWrap: 'wrap' }}>
          ${Object.entries(KT).map(function (entry) {
            return html`<button key=${'all_' + entry[0]} type="button"
              style=${{ fontSize: '11px', padding: '2px 6px' }}
              title=${entry[1][0] + ': ' + entry[1][1]}
              onClick=${function () { applyAll(entry[0]); }}>
              All ${entry[1][0]}
            </button>`;
          })}
        </div>
      </div>` : null}
      ${L.length
        ? L.map(function (x) {
            return html`<${SmartStancePicker}
              key=${x.id}
              unit=${x}
              KT=${KT}
              onPick=${function (val) {
                if (actions.setKt) actions.setKt(x, val);
                else { x.kt = val; forcePanelRefresh(state, ctx, actions, x.label + ' adopts ' + ((KT[val] && KT[val][0]) || 'no stance') + '.'); }
              }} />`;
          })
        : html`<p className="mute">No Custodes unit on the table.</p>`}
    </div>`;
  }

  function returnBodyguardModelsLocal(u, maxCount, curT, state, ctx) {
    if (!u || !(maxCount > 0)) return 0;
    var R0 = WH.rules || {}, G0 = WH.geometry || {};
    var missing = Math.max(0, bgStartOf(u) - bgAliveOf(u));
    var want = Math.min(maxCount, missing);
    if (!want) return 0;
    var refM = (u.models || []).find(function (m) { return !m.ld; }) || (u.models && u.models[0]);
    if (!refM) return 0;
    var r0 = (G0.rOf ? G0.rOf(refM) : refM.r) || 0.63;
    var B0 = (ctx && ctx.board) || (state && state.board) || { W: 44, H: 44 };
    var T0 = normTerrain(ctx);
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var all0 = getAllModels(ctx, units).slice();
    var wMax = R0.Wof ? R0.Wof(u, 0) : 1;
    var added = [];

    for (var k = 0; k < want; k++) {
      var spot = null;
      for (var dIdx = 0; dIdx < 4 && !spot; dIdx++) {
        var distTry = r0 * 2 + 0.16 + dIdx * 0.42;
        for (var ang = 0; ang < 360 && !spot; ang += 24) {
          var rad = (ang + k * 36) * Math.PI / 180;
          var cand = { x: refM.x + Math.cos(rad) * distTry, y: refM.y + Math.sin(rad) * distTry, r: r0 };
          if (cand.x <= r0 || cand.x >= B0.W - r0 || cand.y <= r0 || cand.y >= B0.H - r0) continue;
          if (G0.hitW && G0.hitW(cand, cand, r0, T0)) continue;
          if (all0.some(function (o) { return o.placed !== false && G0.ovl && G0.ovl(o, cand); })) continue;
          if (all0.some(function (o) { return o.placed !== false && o.p !== u.p && G0.inER && G0.inER(o, cand); })) continue;
          spot = cand;
        }
      }
      if (!spot) {
        spot = {
          x: Math.min(B0.W - r0, Math.max(r0, refM.x + (k + 1) * r0 * 2.05)),
          y: Math.min(B0.H - r0, Math.max(r0, refM.y)),
          r: r0
        };
      }
      var rev = Object.assign({}, refM, {
        id: u.id + '-rev' + curT + '_' + k + '_' + Math.floor(Math.random() * 999),
        n: u.name + ' (Returned)',
        ld: false,
        placed: true,
        x: Math.round(spot.x * 100) / 100,
        y: Math.round(spot.y * 100) / 100,
        w: wMax,
        mx: wMax
      });
      added.push(rev);
      all0.push(Object.assign({}, rev, { p: u.p }));
    }
    if (added.length) u.models = (u.models || []).concat(added);
    return added.length;
  }

  function applyDirectMortalWoundsLocal(targetUnit, rawMw, isPsychic, ctx) {
    if (!targetUnit || !(rawMw > 0) || !(targetUnit.models && targetUnit.models.length)) return 0;
    var R0 = WH.rules || {};
    if (R0.applyDamagePackets11e) {
      var res = R0.applyDamagePackets11e(targetUnit.models, [{ dmg: rawMw, isMW: true, cap1: false }], function (tm) {
        return R0.fnpOf ? R0.fnpOf(targetUnit, true, ctx, { model: tm, isPsychic: !!isPsychic }) : null;
      });
      if (res.models.length) {
        var upd = R0.rv ? R0.rv(targetUnit, res.models) : Object.assign({}, targetUnit, { models: res.models });
        Object.assign(targetUnit, upd);
      } else {
        targetUnit.models = [];
        targetUnit.status = 'destroyed';
      }
      return res.lostWounds;
    }
    return 0;
  }

  /* ---- Interactive Phase Panels: Thousand Sons, Emperor's Children, Sororitas, Necrons & AdMech ---- */

  function tsPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {}, M = WH.mapsAPI || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btTs = getBT(state, ctx), ap = getAP(state, ctx), phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx), ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isThousandSonsFid(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isThousandSonsFid(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isThousandSonsFid(arm[pIdx].f)) return null;

    var sideTs = arm[pIdx];
    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var psykers = myPlaced.filter(function (u) { return !u.bs && /Psyker/i.test(u.kw || ''); });
    var hasMutalith = myPlaced.some(function (u) { return u.name === 'Mutalith Vortex Beast'; });
    var ritualRange = hasMutalith ? 36 : 18;
    var enemies = units.filter(function (u) { return u && u.p !== pIdx && u.status === 'placed' && (u.models || []).length; });

    var exaltedRubrics = myPlaced.filter(function (u) {
      return u.name === 'Rubric Marines' && u.ldr === 'Exalted Sorcerer' &&
        u.rebindTurn !== curT && bgAliveOf(u) < bgStartOf(u);
    });
    var objs = normTerrain(ctx).obj || [];
    var tzaangorsOnObj = myPlaced.filter(function (u) {
      if (u.name !== 'Tzaangors' || u.relicTurn === curT || u.bs) return false;
      return objs.some(function (ob) {
        return (u.models || []).some(function (m) {
          return m.placed !== false && (M.objIn ? M.objIn(m, ob, normTerrain(ctx)) : Math.hypot(m.x - ob.x, m.y - ob.y) <= 3.2);
        });
      });
    });

    var canDoombolt = (phase === 'Command' || phase === 'Shooting') && ap === pIdx && sideTs.doomboltRound !== btTs.round && psykers.length > 0;
    var doomTargets = canDoombolt ? enemies.filter(function (eu) {
      return psykers.some(function (pu) { return !R.edU || R.edU(pu, eu, ctx) <= ritualRange + 1e-9; });
    }) : [];

    var canSurge = phase === 'Shooting' && ap === pIdx && sideTs.surgeRound !== btTs.round && psykers.length > 0;
    var unengUnits = canSurge ? myPlaced.filter(function (mu) { return !(R.eng && R.eng(mu, ctx)); }) : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Cabal of Sorcerers (${psykers.length} Psyker${psykers.length === 1 ? '' : 's'})</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>Range ${ritualRange}"</span>
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        <b>Destiny\u2019s Ruin:</b> Thousand Sons Psyker units re-roll Hit rolls of 1. Channel Warpcharge Rituals below (${hasMutalith ? '36" Immaterial Flare active!' : '18" range'}).
      </p>` : null}

      ${phase === 'Command' && ap === pIdx && exaltedRubrics.map(function (ru) {
        return html`<div key=${'tsrb_' + ru.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Rebind Rubricae (${ru.label})</b>
          <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            var cnt = returnBodyguardModelsLocal(ru, 1, curT, state, ctx);
            ru.rebindTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Rebind Rubricae returns ' + cnt + ' destroyed Rubric Marine to ' + ru.label + '!');
          }}>\u26a1 Return 1 Rubric Marine (${bgAliveOf(ru)}/${bgStartOf(ru)})</button>
        </div>`;
      })}

      ${phase === 'Command' && ap === pIdx && tzaangorsOnObj.map(function (tz) {
        return html`<div key=${'tsrl_' + tz.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Relic Hunters (${tz.label})</b>
          <button className="u sg" onClick=${function () {
            var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            tz.relicTurn = curT;
            if (roll >= 4) gainCpFallback(pIdx, 1, state, ctx, actions);
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Relic Hunters (' + tz.label + ') rolled ' + roll + (roll >= 4 ? ' \u2192 +1 CP!' : ' (needed 4+).'));
          }}>\u26a1 Roll 1D6 on Objective (4+ = +1 CP)</button>
        </div>`;
      })}

      ${canDoombolt && doomTargets.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b>Doombolt Ritual (once/round, ${ritualRange}")</b><br/>
        <small className="mute">Roll 1D6: 2\u20135 inflicts D3 Mortal Wounds; 6 inflicts D3+3 Mortal Wounds.</small>
        ${doomTargets.map(function (eu) {
          return html`<button key=${'tsdb_' + eu.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            var rawMw = roll === 1 ? 0 : ((R.rx ? R.rx('D3').t : 2) + (roll === 6 ? 3 : 0));
            syncArmPatch(state, ctx, pIdx, { doomboltRound: btTs.round });
            var lost = rawMw > 0 ? applyDirectMortalWoundsLocal(eu, rawMw, true, ctx) : 0;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' channels Doombolt on ' + eu.label + ': rolled ' + roll + (rawMw > 0 ? (' \u2192 ' + lost + ' Mortal Wound(s)!') : ' (miscast, 0 MW).'));
          }}>\u26a1 Doombolt \u2192 ${eu.label}</button>`;
        })}
      </div>` : null}

      ${canSurge && unengUnits.length ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Twist of Fate Ritual (once/round, ${ritualRange}")</b><br/>
        <small className="mute">Shred armour on 1 enemy within ${ritualRange}" (strips Benefit of Cover this phase):</small>
        ${enemies.filter(function (eu) {
          return psykers.some(function (pu) { return !R.edU || R.edU(pu, eu, ctx) <= ritualRange + 1e-9; });
        }).map(function (eu) {
          return html`<button key=${'tstf_' + eu.id} className="u sg" onClick=${function () {
            eu.mkd = true;
            syncArmPatch(state, ctx, pIdx, { surgeRound: btTs.round });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' channels Twist of Fate on ' + eu.label + ' (Benefit of Cover stripped this phase)!');
          }}>\u26a1 Twist of Fate \u2192 ${eu.label}</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function tsCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || !isThousandSonsFid(arm[u.p].f)) return null;
    var curT = getTNo(state, ctx);
    var out = [];

    if (sh && hasU(u, 'Exalted Sorcerer on Disc of Tzeentch') && u.discBindTurn !== curT) {
      var vis18 = visT(u, 18, ctx);
      if (vis18.length) {
        out.push(html`<div key="ts_disc" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Binding Tendrils (${u.label}, 18")</b> <small className="mute">(-2" Move &amp; -2" Charge on target until next turn)</small>
          ${vis18.map(function (t) {
            return html`<button key=${'bt_' + t.id} className="u sg" onClick=${function () {
              u.discBindTurn = curT;
              t.shakenUntil = curT + 1;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Binding Tendrils ensnares ' + t.label + ' (-2" Move & -2" Charge)!');
            }}>\u26a1 Binding Tendrils \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }
    return out.length ? html`<div>${out}</div>` : null;
  }

  function ecPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btEc = getBT(state, ctx), ap = getAP(state, ctx), phase = getPhase(state, ctx), curT = getTNo(state, ctx);
    var ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isEmperorsChildrenFid(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isEmperorsChildrenFid(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isEmperorsChildrenFid(arm[pIdx].f)) return null;

    var sideEc = arm[pIdx];
    var isCoterie = hasDet(sideEc, 'Coterie of the Conceited');
    var pactPts = sideEc.ecPactPts != null ? sideEc.ecPactPts : Math.max(0, (btEc.round - 1) * 2);
    var exultants = phase === 'Fight'
      ? units.filter(function (u) {
          return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && hasU(u, 'Lord Exultant') && !u.euphoricUsed;
        })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Thrill Seekers</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${isCoterie ? ('Pact: ' + pactPts) : 'Quicksilver'}
        </span>
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        <b>Quicksilver Assault:</b> Emperor\u2019s Children units are eligible to Shoot and declare a Charge in a turn in which they Advanced or Fell Back.
      </p>` : null}

      ${isCoterie ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Pledges to the Dark Prince (${pactPts} Pact Pts)</b><br/>
        <small className="mute">
          1+: Re-roll Hit 1s \u00b7 3+: Re-roll Wound 1s \u00b7 5+: [Sustained Hits 1] \u00b7 7+: 5+ Crit Hits.
        </small>
        <div className="btns" style=${{ marginTop: '4px' }}>
          ${[1, 2, 3].map(function (pledge) {
            var active = sideEc.ecPledgeRound === btEc.round && sideEc.ecPledge === pledge;
            return html`<button key=${pledge} className=${active ? 'go' : ''} style=${{ fontSize: '11.5px', padding: '2px 7px' }}
              onClick=${function () {
                syncArmPatch(state, ctx, pIdx, { ecPledgeRound: btEc.round, ecPledge: pledge });
                forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' pledges ' + pledge + ' kill(s) to Slaanesh for Round ' + btEc.round + '!');
              }}>Pledge ${pledge}</button>`;
          })}
          <button className="u sg" style=${{ fontSize: '11.5px', padding: '2px 7px', width: 'auto' }} onClick=${function () {
            var nextP = pactPts + (sideEc.ecPledge || 1);
            syncArmPatch(state, ctx, pIdx, { ecPactPts: nextP });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' fulfils Pledge to the Dark Prince (' + nextP + ' Pact Points)!');
          }}>\u26a1 Claim Pledge</button>
        </div>
      </div>` : null}

      ${exultants.map(function (ex) {
        return html`<div key=${'ecex_' + ex.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Euphoric Strikes (${ex.label}, once/battle)</b>
          <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
            ex.euphoricUsed = true;
            ex.euphoricTurn = curT;
            ex.wps = (ex.wps || []).map(function (w) {
              var isLdrMelee = w.t === 'm' && (!ex.ldr || w.own === 'ld');
              if (!isLdrMelee) return w;
              var curA = isNaN(+w.A) ? w.A : String(+w.A + 3);
              return Object.assign({}, w, { A: curA, AP: (w.AP || 0) - 1 });
            });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + ex.label + ' unleashes Euphoric Strikes (+3 Attacks & +1 AP)!');
          }}>\u26a1 Activate Euphoric Strikes (+3 A &amp; +1 AP)</button>
        </div>`;
      })}
    </div>`;
  }

  function ecCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || !isEmperorsChildrenFid(arm[u.p].f)) return null;
    var curT = getTNo(state, ctx);
    var out = [];

    if (sh && hasU(u, 'Lord Kakophonist') && u.doomSirenTurn !== curT) {
      var vis12 = visT(u, 12, ctx);
      if (vis12.length) {
        out.push(html`<div key="ec_ds" className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Doom Siren (${u.label}, 12")</b> <small className="mute">(Force Battle-shock test on 1 enemy within 12")</small>
          ${vis12.map(function (et) {
            return html`<button key=${'ds_' + et.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
              var ldNeed = R.Ldn ? R.Ldn(et, ctx) : 6;
              u.doomSirenTurn = curT;
              var pass = (d1 + d2) >= ldNeed;
              if (!pass) et.bs = true;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Doom Siren (' + u.label + ' \u2192 ' + et.label + ') rolled ' + (d1 + d2) + ' vs Ld ' + ldNeed + '+ (' + (pass ? 'passed' : 'FAILED \u2014 Battle-shocked!') + ')');
            }}>\u26a1 Doom Siren \u2192 ${et.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && hasU(u, 'Lord Exultant') && !u.euphoricUsed) {
      out.push(html`<div key="ec_es" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.euphoricUsed = true;
          u.euphoricTurn = curT;
          u.wps = (u.wps || []).map(function (w) {
            var isLdrMelee = w.t === 'm' && (!u.ldr || w.own === 'ld');
            if (!isLdrMelee) return w;
            var curA = isNaN(+w.A) ? w.A : String(+w.A + 3);
            return Object.assign({}, w, { A: curA, AP: (w.AP || 0) - 1 });
          });
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' activates Euphoric Strikes (+3 Attacks & +1 AP)!');
        }}>\u26a1 Euphoric Strikes (once/battle: +3 Attacks &amp; +1 AP)</button>
      </div>`);
    }
    return out.length ? html`<div>${out}</div>` : null;
  }

  function sorPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btSor = getBT(state, ctx), ap = getAP(state, ctx), phase = getPhase(state, ctx), curT = getTNo(state, ctx);
    var ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isSororitasFid(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isSororitasFid(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isSororitasFid(arm[pIdx].f)) return null;

    var sideSor = arm[pIdx];
    var mdPool = Array.isArray(sideSor.miracleDice) ? sideSor.miracleDice.slice() : [];
    var canRollRoundDie = sideSor.miracleRollRound !== btSor.round;
    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var unblessed = myPlaced.filter(function (u) { return u.faithTurn !== curT; });
    var selIdx = sideSor.selMiracleIdx != null ? sideSor.selMiracleIdx : -1;
    var hospitallers = phase === 'Command' && ap === pIdx
      ? myPlaced.filter(function (u) { return hasU(u, 'Hospitaller') && u.hospTurn !== curT && (dmgOf(u) > 0 || bgAliveOf(u) < bgStartOf(u)); })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Acts of Faith</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>Miracle Dice: ${mdPool.length}</span>
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        Gain 1 Miracle Die each battle round and whenever an Adepta Sororitas unit is destroyed. Click a die in your pool to bless a unit with an Act of Faith!
      </p>` : null}

      <div className="step" style=${{ borderLeftColor: canRollRoundDie ? 'var(--ok)' : 'var(--ink)', margin: '5px 0' }}>
        <div className="btns" style=${{ margin: '0 0 5px' }}>
          ${canRollRoundDie ? html`<button className="go" onClick=${function () {
            var v = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            syncArmPatch(state, ctx, pIdx, { miracleRollRound: btSor.round, miracleDice: mdPool.concat([v]) });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' rolls Round ' + btSor.round + ' Miracle Die: [' + v + ']!');
          }}>\u26a1 Roll Round ${btSor.round} Miracle Die</button>` : null}
          <button onClick=${function () {
            var v = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            syncArmPatch(state, ctx, pIdx, { miracleDice: mdPool.concat([v]) });
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' gains Martyrdom Miracle Die: [' + v + ']!');
          }}>+ Martyr Die (Unit Destroyed)</button>
        </div>

        ${mdPool.length ? html`<div>
          <small className="mute" style=${{ display: 'block', marginBottom: '3px' }}>Pool (click a die to spend on an Act of Faith):</small>
          <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '4px' }}>
            ${mdPool.map(function (val, idx) {
              var active = selIdx === idx;
              return html`<button key=${idx} type="button"
                className=${'chip' + (active ? ' y' : '')}
                style=${{ fontWeight: 700, fontSize: '13px', padding: '2px 9px', cursor: 'pointer', border: active ? '1.5px solid var(--ok)' : undefined }}
                onClick=${function () {
                  syncArmPatch(state, ctx, pIdx, { selMiracleIdx: active ? -1 : idx });
                  forcePanelRefresh(state, ctx, actions);
                }}>${val}</button>`;
            })}
          </div>
          ${selIdx >= 0 && mdPool[selIdx] != null ? unblessed.map(function (u) {
            var dieVal = mdPool[selIdx];
            return html`<button key=${'aof_' + u.id} className="u sg" onClick=${function () {
              var nextPool = mdPool.slice();
              nextPool.splice(selIdx, 1);
              u.faithDie = dieVal;
              u.faithTurn = curT;
              syncArmPatch(state, ctx, pIdx, { miracleDice: nextPool, selMiracleIdx: -1 });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + u.label + ' performs an Act of Faith using Miracle Die [' + dieVal + ']!');
            }}>\u26a1 Bless ${u.label} with [${dieVal}]</button>`;
          }) : null}
        </div>` : html`<small className="mute">No Miracle Dice currently in pool.</small>`}
      </div>

      ${hospitallers.map(function (hu) {
        return html`<div key=${'sorh_' + hu.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Medicus Ministorum (${hu.label})</b>
          <button className="u sg" onClick=${function () {
            var cnt = returnBodyguardModelsLocal(hu, R.rx ? R.rx('D3').t : 2, curT, state, ctx);
            hu.hospTurn = curT;
            forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': Hospitaller returns ' + cnt + ' model(s) to ' + hu.label + '!');
          }}>\u26a1 Return up to D3 Bodyguard Models</button>
        </div>`;
      })}
    </div>`;
  }

  function necPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx), phase = getPhase(state, ctx), curT = getTNo(state, ctx);
    var ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isNecronsFid(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isNecronsFid(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isNecronsFid(arm[pIdx].f)) return null;

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var reanimators = myPlaced.filter(function (u) { return /Reanimator/i.test(u.name || ''); });
    var damaged = myPlaced.filter(function (u) {
      return u.reanimTurn !== curT && (dmgOf(u) > 0 || bgAliveOf(u) < bgStartOf(u));
    });

    var triggerReanim = function (u, silent) {
      var nearReanim = reanimators.some(function (ra) { return !R.edU || R.edU(ra, u, ctx) <= 3 + 1e-9; });
      var roll = (R.rx ? R.rx('D3').t : (1 + Math.floor(Math.random() * 3))) +
        (nearReanim ? (R.rx ? R.rx('D3').t : (1 + Math.floor(Math.random() * 3))) : 0);
      var pool = roll;
      u.reanimTurn = curT;
      u.models = (u.models || []).map(function (m) {
        if (pool <= 0) return m;
        var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j || 0) : 1);
        var curW = m.w != null ? m.w : mx;
        if (curW < mx) {
          var add = Math.min(pool, mx - curW);
          pool -= add;
          return Object.assign({}, m, { w: curW + add });
        }
        return m;
      });
      var wPer = Math.max(1, R.Wof ? R.Wof(u, 0) : 1);
      var canRevive = Math.floor(pool / wPer);
      var revived = canRevive > 0 ? returnBodyguardModelsLocal(u, canRevive, curT, state, ctx) : 0;
      if (!silent) {
        forcePanelRefresh(
          state,
          ctx,
          actions,
          pl(pIdx) + ': Reanimation Protocols (' + u.label + ') rolled ' + roll +
          (nearReanim ? ' (incl. Nanoscarab Reanimation Beam)' : '') +
          (revived ? (' \u2192 returned ' + revived + ' model(s)!') : ' \u2192 wounds repaired!')
        );
      }
      return roll;
    };

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Reanimation Protocols</h3>
        <span className=${'chip' + (damaged.length ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${damaged.length ? (damaged.length + ' damaged') : 'Full Strength'}
        </span>
      </div>
      ${!compact ? html`<p className="mute" style=${{ margin: '4px 0' }}>
        In your Command Phase, each damaged Necrons unit activates Reanimation Protocols for <b>D3</b> wounds (+<b>D3</b> within 3" of a Canoptek Reanimator), healing wounded models and reassembling fallen warriors.
      </p>` : null}

      ${phase === 'Command' && ap === pIdx
        ? (damaged.length
            ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
                ${damaged.length > 1 ? html`<button className="go" style=${{ width: '100%', marginBottom: '5px' }}
                  onClick=${function () {
                    damaged.forEach(function (du) { triggerReanim(du, true); });
                    forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' activates Reanimation Protocols across ' + damaged.length + ' Necrons units!');
                  }}>\u26a1 Activate All Reanimation Protocols (${damaged.length} units)</button>` : null}
                ${damaged.map(function (du) {
                  return html`<button key=${'nec_' + du.id} className="u sg" style=${{ fontWeight: 700 }}
                    onClick=${function () { triggerReanim(du, false); }}>
                    \u26a1 Reanimate ${du.label} (${(du.models || []).length}/${du.n} models${dmgOf(du) ? ', ' + dmgOf(du) + 'W lost' : ''})
                  </button>`;
                })}
              </div>`
            : html`<small className="ok" style=${{ display: 'block', margin: '4px 0' }}>\u2714 All Necrons units on the battlefield are at full strength.</small>`)
        : html`<small className="mute" style=${{ display: 'block', margin: '4px 0' }}>${damaged.length} unit(s) awaiting Command Phase Reanimation.</small>`}
    </div>`;
  }

  function admPanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var btAdm = getBT(state, ctx), ap = getAP(state, ctx), phase = getPhase(state, ctx), curT = getTNo(state, ctx);
    var ai = !!state.ai, compact = !!o.compact;

    var pIdx = o.playerIdx != null
      ? o.playerIdx
      : ((arm[ap] && isAdmechFid(arm[ap].f) && !(ai && ap === 1))
          ? ap
          : ([0, 1].find(function (idx) { return arm[idx] && isAdmechFid(arm[idx].f) && !(ai && idx === 1); })));
    if (pIdx == null || !arm[pIdx] || !isAdmechFid(arm[pIdx].f)) return null;

    var sideAdm = arm[pIdx];
    var curImp = sideAdm.doctrinaImperative || '';
    var canPick = phase === 'Command' && ap === pIdx && !(ai && pIdx === 1);
    var IMPS = [
      ['protector', 'Protector Imperative', 'Ranged weapons gain [HEAVY] & improve BS by 1; incoming melee attacks suffer -1 to Hit while wholly within your Deployment Zone.'],
      ['conqueror', 'Conqueror Imperative', 'Ranged weapons gain [ASSAULT] & improve WS by 1; improve AP by 1 when targeting enemies within their Deployment Zone.']
    ];

    var myPlaced = units.filter(function (u) { return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var enginseers = phase === 'Command' && ap === pIdx
      ? myPlaced.filter(function (u) { return /Enginseer/i.test(u.ldr || u.name || '') && u.admRepTurn !== curT; })
      : [];

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginTop: compact ? '6px' : '0' }}>
        <h3 style=${{ margin: 0 }}>Doctrina Imperatives (R${btAdm.round})</h3>
        <span className="chip y" style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${curImp === 'protector' ? 'Protector' : curImp === 'conqueror' ? 'Conqueror' : 'Select'}
        </span>
      </div>

      <div style=${{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '5px' }}>
        ${IMPS.map(function (row) {
          var k = row[0], title = row[1], desc = row[2];
          var active = curImp === k;
          return html`<button key=${k} type="button"
            disabled=${!canPick && !active}
            className=${'u' + (active ? ' act sg' : (canPick ? ' sg' : ''))}
            style=${{ margin: 0, whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.3 }}
            onClick=${function () {
              if (!canPick) return;
              syncArmPatch(state, ctx, pIdx, { doctrinaImperative: k, doctrinaRound: btAdm.round });
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ' broadcasts ' + title + ' across the Skitarii battle-sphere!');
            }}>
            <b>${active ? '\u2714 ' : ''}${title}</b><br/>
            <small className=${active ? '' : 'mute'} style=${{ display: 'block', whiteSpace: 'normal' }}>${desc}</small>
          </button>`;
        })}
      </div>

      ${enginseers.map(function (eng) {
        var nearVeh = myPlaced.filter(function (v) { return /Vehicle/i.test(v.kw || '') && (!R.edU || R.edU(eng, v, ctx) <= 3 + 1e-9); });
        if (!nearVeh.length) return null;
        return html`<div key=${'admeng_' + eng.id} className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Omnissiah\u2019s Blessing (${eng.label}, 3")</b>
          ${nearVeh.map(function (v) {
            return html`<button key=${v.id} className="u sg" onClick=${function () {
              var h = R.rx ? R.rx('D3').t : 2;
              if (v.models && v.models[0]) {
                var m0 = v.models[0];
                var mxW = m0.mx != null ? m0.mx : (R.Wof ? R.Wof(v, 0) : 11);
                var curW = m0.w != null ? m0.w : mxW;
                v.models = [Object.assign({}, m0, { w: Math.min(mxW, curW + h) })].concat(v.models.slice(1));
              }
              eng.admRepTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(pIdx) + ': ' + eng.label + ' repairs up to ' + h + 'W on ' + v.label + '!');
            }}>\u26a1 Repair D3W \u2192 ${v.label}${dmgOf(v) ? ' (' + dmgOf(v) + 'W lost)' : ''}</button>`;
          })}
        </div>`;
      })}
    </div>`;
  }

  function igVoicePanel(params, opts) {
    var o = opts || {};
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var mode = o.mode || 'command'; // 'command' | 'movement' | 'kasrkin'
    if (!arm[ap] || !isIgFid(arm[ap].f)) return null;

    var ORD = getOrdTable();
    var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
    var olim = (igHooks && igHooks.orderLimitOf) || function (x) {
      var isOff0 = /Officer/i.test(((x && x.kw) || '') + ' ' + ((x && x.ldk) || ''));
      if (!isOff0) return 0;
      var n = (x && (x.ldr || x.name)) || '';
      return /^(Lord Solar Leontus|Ursula Creed|Lord Marshal Dreir)$/.test(n) ? 3
        : /^(Cadian Castellan|Commissar Yarrick|Gaunt's Ghosts|'Iron Hand' Straken|Tank Commander|Rogal Dorn Commander)$/.test(n) ? 2 : 1;
    };
    var orng = (igHooks && igHooks.orderRangeOf) || function (x) {
      var n = (x && (x.ldr || x.name)) || '';
      if (/Command Squad$/i.test(n)) return 24;
      if (n === 'Tank Commander' || n === 'Rogal Dorn Commander') return 12;
      return 6;
    };
    var allowedFor = (igHooks && igHooks.allowedOrdersFor) || function () { return Object.keys(ORD); };
    var maxOn = (igHooks && igHooks.maxOfficerOrdersOn) || function () { return 1; };
    var isOfficer = function (x) { return !!(x && /Officer/i.test((x.kw || '') + ' ' + (x.ldk || ''))); };

    var vo = state.vo || {};
    var offs = units.filter(function (x) {
      if (x.p !== ap) return false;
      var offFlag = isOfficer(x);
      var kasrkinFlag = x.name === 'Kasrkin';
      if (!offFlag && !kasrkinFlag) return false;
      if (mode === 'kasrkin') {
        return kasrkinFlag && !x.so && x.status === 'placed' && (x.models || []).length > 0;
      }
      if (mode === 'movement') {
        if (kasrkinFlag && !x.so && x.status === 'placed' && (x.models || []).length > 0) return true;
        if (!offFlag || x.bs) return false;
        var justArrived = !!(x.arrivedThisTurn || x.dis || (x.mv && /Deep Strike|Ingress|Disembark/i.test(x.mv.type || '')));
        return justArrived && x.status === 'placed' && (x.models || []).length > 0 && (x.oi || 0) < olim(x, arm[ap]);
      }
      // Command Phase: Officers (not Battle-shocked) + Kasrkin (even if Battle-shocked for Warrior Elite)
      if (kasrkinFlag && !offFlag) return x.status === 'placed' && (x.models || []).length > 0;
      if (x.bs) return false;
      if (x.status === 'placed' && (x.models || []).length) return true;
      return x.status === 'embarked' && units.some(function (tr) {
        return tr.id === x.inT && tr.status === 'placed' && tr.name === 'Chimera';
      });
    });

    if (mode !== 'command' && !offs.length) return null;

    var tgOf = function (offU) {
      if (!igHooks || !igHooks.validOrderTargets) return [];
      var origin = offU.status === 'embarked' ? units.find(function (tr) { return tr.id === offU.inT; }) : offU;
      if (!origin || !(origin.models || []).length) return [];
      var distFn = function (a, b) { return R.edU(a.id === offU.id ? origin : a, b, ctx); };
      return igHooks.validOrderTargets(Object.assign({}, offU, { status: 'placed' }), units, distFn);
    };

    var selectedOff = offs.find(function (x) { return x.id === vo.of; });
    var isSelfMode = !!(selectedOff && selectedOff.name === 'Kasrkin' && (!isOfficer(selectedOff) || vo.self));
    var selectedRange = selectedOff ? orng(selectedOff) : 6;
    var selectedTgt = vo.tg ? units.find(function (x) { return x.id === vo.tg; }) : null;
    var existingTgtCodes = selectedTgt ? (selectedTgt.ords || []).map(function (q) { return q.k; }) : [];
    var orderKeys = selectedOff ? allowedFor(selectedOff, isSelfMode) : Object.keys(ORD);
    var titleTxt = mode === 'movement'
      ? 'Voice of Command (Disembark / Deep Strike & Warrior Elite)'
      : mode === 'kasrkin'
        ? 'Warrior Elite (Kasrkin Free Self-Order)'
        : 'Voice of Command';

    return html`<div className=${mode !== 'command' ? 'step' : undefined} style=${mode !== 'command' ? { borderLeftColor: 'var(--ok)', marginTop: '6px' } : undefined}>
      <h3>${titleTxt}</h3>
      ${offs.length
        ? offs.map(function (x) {
            var offFlag = isOfficer(x);
            var selfOnly = x.name === 'Kasrkin' && !offFlag;
            var lim = olim(x, arm[ap]);
            var rng = orng(x);
            var inChimera = x.status === 'embarked';
            var disabledBtn = selfOnly ? !!x.so : ((x.oi || 0) >= lim || !!x.bs);
            if (mode === 'kasrkin') {
              return html`<button key=${'wk_' + x.id} className=${'u sg' + (vo.of === x.id && vo.self ? ' act' : '')}
                disabled=${!!x.so}
                onClick=${function () { if (actions.setVo) actions.setVo({ of: x.id, tg: x.id, self: true }); }}>
                ⚡ ${x.label}: Warrior Elite free self-order${x.bs ? ' (usable while Battle-shocked)' : ''}
              </button>`;
            }
            if (mode === 'movement' && selfOnly) {
              return html`<button key=${'wkm_' + x.id} className=${'u sg' + (vo.of === x.id && vo.self ? ' act' : '')}
                disabled=${!!x.so}
                onClick=${function () { if (actions.setVo) actions.setVo({ of: x.id, tg: x.id, self: true }); }}>
                ⚡ ${x.label}: Warrior Elite free self-order${x.bs ? ' (usable while Battle-shocked)' : ''}
              </button>`;
            }
            return html`<button key=${x.id} className=${'u' + (vo.of === x.id && !vo.self ? ' act' : '')}
              disabled=${disabledBtn}
              onClick=${function () {
                if (!actions.setVo) return;
                if (selfOnly) actions.setVo({ of: x.id, tg: x.id, self: true });
                else actions.setVo({ of: x.id });
              }}>
              ${x.label}${inChimera ? ' (in Chimera)' : ''} <small>${selfOnly
                ? ((x.so ? '1/1' : '0/1') + ' self-order')
                : ((x.oi || 0) + '/' + lim + ' orders · ' + rng + '"')}</small>
            </button>`;
          })
        : html`<p className="mute">No Officer on the table.</p>`}
      ${mode !== 'kasrkin' ? offs.filter(function (x) { return x.name === 'Kasrkin' && isOfficer(x) && x.status === 'placed'; }).map(function (x) {
        return html`<button key=${'se' + x.id} className=${'u' + (vo.of === x.id && vo.self ? ' act' : '')} disabled=${!!x.so}
          onClick=${function () { if (actions.setVo) actions.setVo({ of: x.id, tg: x.id, self: true }); }}>
          ${x.label}: Warrior Elite free self-order${x.so ? ' (used)' : ''}
        </button>`;
      }) : null}
      ${selectedOff && !isSelfMode ? (function () {
        var cands = tgOf(selectedOff);
        return cands.length
          ? cands.map(function (x) {
              var mCap = maxOn(x);
              return html`<button key=${x.id} className=${'u' + (vo.tg === x.id ? ' act' : '')}
                onClick=${function () { if (actions.setVo) actions.setVo(Object.assign({}, vo, { tg: x.id, self: false })); }}>
                Order ${x.label} (${selectedRange}"${mCap > 1 ? ', holds 2' : ''})${(x.ords || []).length ? ' — now: ' + x.ords.map(function (q) { return (ORD[q.k] || q.k).split(' (')[0]; }).join(' + ') : ''}
              </button>`;
            })
          : html`<small className="mute">No eligible friendly unit within ${selectedRange}".</small>`;
      })() : null}
      ${selectedOff && vo.tg ? orderKeys.map(function (k) {
        var alreadyHas = existingTgtCodes.indexOf(k) >= 0;
        return html`<button key=${k} className="u sg" disabled=${alreadyHas}
          onClick=${function () { if (actions.issue) actions.issue(k); }}>
          ${ORD[k] || k}${alreadyHas ? ' (active)' : ''}
        </button>`;
      }) : null}
    </div>`;
  }

  function armyPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var facId = (arm[ap] && arm[ap].f) || '';

    if (facId === 'drukhari') return drPanel(params);
    if (facId === 'orcs') return orkPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'deathguard') return dgPanel(params);
    if (facId === 'custodes') return ktPanel(params);
    if (facId === 'tau') {
      return html`<div>
        <h3>For the Greater Good</h3>
        <p className="mute">Cast in the Shooting Phase: before a unit shoots, pick it as Guided, then choose an Observer (another friendly unit that has not shot) and a Spotted enemy unit.</p>
      </div>`;
    }
    if (facId === 'greyknights') {
      var cfgGk = ctx.cfg || state.cfg || { points: 1000 };
      var gateLim = cfgGk.points >= 2000 ? 3 : cfgGk.points >= 1000 ? 2 : 1;
      var chaplains = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && (x.models || []).length &&
          hasU(x, 'Brotherhood Chaplain') && !x.litanyUsed;
      });
      var shockedAllies = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && x.bs;
      });
      return html`<div>
        <h3>Gate of Infinity &amp; 11e [Psychic] Mastery</h3>
        <p className="mute">
          <b>Gate of Infinity:</b> At the end of your opponent\u2019s Fight / Turn, pick up to <b>${gateLim}</b> unengaged Grey Knights Psyker unit${gateLim > 1 ? 's' : ''} into Strategic Reserves (appears in the left Stratagems panel during your opponent\u2019s Fight / End of Turn).<br/>
          <b>11e [Psychic] Weapons:</b> Ignore negative modifiers to BS, WS and Hit rolls.
        </p>
        ${chaplains.map(function (ch) {
          var in12 = shockedAllies.filter(function (t) { return R.edU && R.edU(ch, t, ctx) <= 12 + 1e-9; });
          return html`<div key=${'lit' + ch.id} className="step">
            <b>Litanies of Sanctity</b> (${ch.label}, once per battle)<br/>
            ${in12.length
              ? in12.map(function (t) {
                  return html`<button key=${t.id} className="u"
                    onClick=${function () { if (actions.gkLitanyAct) actions.gkLitanyAct(ch, t); }}>
                    Clear Battle-shock: ${t.label}
                  </button>`;
                })
              : html`<small className="mute">No Battle-shocked friendly unit within 12 Units.</small>`}
          </div>`;
        })}
      </div>`;
    }

    if (facId === 'tyranids') {
      var sideTyr = arm[ap] || {};
      var btTyr = getBT(state, ctx);
      var curTTyr = getTNo(state, ctx);
      var shadowUsedArr = ctx.shadowUsed || state.shadowUsed || [false, false];
      var hasSynPlaced = units.some(function (x) {
        return x.p === ap && x.status === 'placed' && (x.models || []).length && /\bSynapse\b/i.test(x.kw || '');
      });
      var norns = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && /^Norn (Emissary|Assimilator)$/.test(x.name || '');
      });
      var neurotyrants = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && hasU(x, 'Neurotyrant');
      });
      var neurolictors = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && x.name === 'Neurolictor';
      });
      var enemiesPlaced = units.filter(function (x) {
        return x.p !== ap && x.status === 'placed' && (x.models || []).length;
      });
      var terrainTyr = normTerrain(ctx);
      var usedImp = Array.isArray(sideTyr.usedImperatives) ? sideTyr.usedImperatives : [];
      var impTable = {
        vitality: ['Surging Vitality', '+1" Advance & Charge within Synapse'],
        augmentation: ['Synaptic Augmentation', '5+ Invulnerable Save within Synapse'],
        slaughter: ['Goaded to Slaughter', '+1 to Hit in melee within Synapse']
      };

      return html`<div>
        <h3>Synapse &amp; Shadow in the Warp</h3>
        <p className="mute">
          <b>Synapse (6" Aura):</b> Friendly Tyranids within 6" of a Synapse model roll <b>3D6</b> for Battle-shock and gain <b>+1 Strength</b> in melee.
          ${hasDet(sideTyr, 'Invasion Fleet') ? html`<br/><b>Hyper-adaptation:</b> ${sideTyr.adaptation || 'Hyper-Aggression'}.` : null}
        </p>

        <div className="step">
          <b>Shadow in the Warp</b> <small className="mute">(once per battle, either Command Phase)</small><br/>
          ${shadowUsedArr[ap]
            ? html`<small className="ok">\u2714 Shadow in the Warp has been unleashed this battle.</small>`
            : !hasSynPlaced
              ? html`<small className="mute">Requires a friendly Synapse unit on the battlefield.</small>`
              : html`<button className="go" onClick=${function () { if (actions.shadowAct) actions.shadowAct(ap); }}>
                  Unleash Shadow in the Warp (${enemiesPlaced.length} enemy unit${enemiesPlaced.length === 1 ? '' : 's'} test)
                </button>`}
        </div>

        ${hasDet(sideTyr, 'Synaptic Nexus') ? html`<div className="step">
          <b>Synaptic Imperatives (Synaptic Nexus)</b> <small className="mute">(each once per battle, active this round)</small>
          ${Object.entries(impTable).map(function (entry) {
            var kImp = entry[0], vImp = entry[1];
            var activeNow = sideTyr.imperative === kImp && sideTyr.imperativeRound === btTyr.round;
            var alreadyUsed = usedImp.indexOf(kImp) >= 0;
            var roundPicked = sideTyr.imperativeRound === btTyr.round;
            return html`<button key=${'imp_' + kImp} className=${'u' + (activeNow ? ' act' : '')}
              disabled=${alreadyUsed || roundPicked}
              onClick=${function () { if (actions.setSynapticImperative) actions.setSynapticImperative(ap, kImp); }}>
              ${activeNow ? '\u2714 Active: ' : alreadyUsed ? '(Used) ' : ''}${vImp[0]} <small>${vImp[1]}</small>
            </button>`;
          })}
        </div>` : null}

        ${norns.map(function (nu) {
          var hasPicked = nu.singularObj != null || !!nu.singularTargetId;
          var canRepick = hasDet(sideTyr, 'Talons of the Norn Queen') && !nu.proteanUsed;
          var curVal = nu.singularObj != null ? ('obj:' + nu.singularObj) : (nu.singularTargetId ? ('prey:' + nu.singularTargetId) : '');
          return html`<div key=${'norn_' + nu.id} className="step">
            <b>Singular Purpose (${nu.label})</b>
            ${hasPicked && !canRepick
              ? html`<div><small className="ok">
                  Locked: ${nu.singularObj != null
                    ? ('Objective ' + (nu.singularObj + 1) + ' (OC 15 & 5+ FNP)')
                    : (((units.find(function (z) { return z.id === nu.singularTargetId; }) || {}).label || 'prey') + ' (full Hit & Wound re-rolls)')}
                </small></div>`
              : html`<label style=${{ marginTop: '4px' }}>
                  ${hasPicked ? 'Protean Purpose (once/battle re-pick):' : 'Select Objective or Prey:'}
                  <select value=${curVal} onChange=${function (e) {
                    var v = e.target.value;
                    if (!v || !actions.setNornPurpose) return;
                    var parts = v.split(':');
                    actions.setNornPurpose(nu, parts[0], parts[1]);
                  }}>
                    <option value="">(choose Singular Purpose)</option>
                    ${(terrainTyr.obj || []).map(function (_, idx) {
                      return html`<option key=${'no_' + idx} value=${'obj:' + idx}>Objective ${idx + 1} (OC 15 &amp; 5+ FNP)</option>`;
                    })}
                    ${enemiesPlaced.map(function (eu) {
                      return html`<option key=${'np_' + eu.id} value=${'prey:' + eu.id}>Prey: ${eu.label} (re-roll Hits &amp; Wounds)</option>`;
                    })}
                  </select>
                </label>`}
          </div>`;
        })}

        ${neurotyrants.map(function (nt) {
          var usedRel = nt.synRelayTurn === curTTyr ? (nt.synRelayCount || 0) : 0;
          var eligRel = units.filter(function (x) {
            return x.p === ap && x.status === 'placed' && x.id !== nt.id &&
              !/\bSynapse\b/i.test(x.kw || '') && x.synRelayTurn !== curTTyr &&
              R.edU && R.edU(nt, x, ctx) <= 18 + 1e-9;
          });
          return html`<div key=${'ntr_' + nt.id} className="step">
            <b>Synaptic Relays (${nt.label})</b> <small className="mute">${usedRel}/2 linked within 18"</small>
            ${usedRel >= 2
              ? html`<div><small className="ok">Both Synaptic Relay tokens assigned.</small></div>`
              : eligRel.length
                ? eligRel.map(function (tu) {
                    return html`<button key=${'rel_' + tu.id} className="u"
                      onClick=${function () { if (actions.setSynapticRelay) actions.setSynapticRelay(nt, tu.id); }}>
                      Relay Synapse \u2192 ${tu.label}
                    </button>`;
                  })
                : html`<div><small className="mute">No non-Synapse friendly unit within 18".</small></div>`}
          </div>`;
        })}

        ${neurolictors.map(function (nl) {
          var in12E = enemiesPlaced.filter(function (eu) { return R.edU && R.edU(nl, eu, ctx) <= 12 + 1e-9; });
          return html`<div key=${'nld_' + nl.id} className="step">
            <b>Neural Disruption (${nl.label})</b> <small className="mute">(enemy within 12" takes Battle-shock)</small>
            ${nl.nlUsed === curTTyr
              ? html`<div><small className="mute">Already used this turn.</small></div>`
              : in12E.length
                ? in12E.map(function (eu) {
                    return html`<button key=${'nd_' + eu.id} className="u"
                      onClick=${function () { if (actions.neuroDisrupt) actions.neuroDisrupt(nl, eu); }}>
                      Disrupt ${eu.label}
                    </button>`;
                  })
                : html`<div><small className="mute">No enemy unit within 12".</small></div>`}
          </div>`;
        })}
      </div>`;
    }

    if (facId === 'worldeaters') return wePanel(params, { playerIdx: ap, compact: false });
    if (facId === 'imperialknights') return ikPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'chaosknights') return ckPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'votann') return lovPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'chaosdaemons') return cdPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'chaosspacemarines') return csmPanel(params, { playerIdx: ap, compact: false });
    if (facId === 'aeldari') return aePanel(params, { playerIdx: ap, compact: false });
    if (facId === 'gsc') return gscPanel(params, { playerIdx: ap, compact: false });
    if (isSmChapter(facId)) return smPanel(params, { playerIdx: ap, compact: false });
    if (isThousandSonsFid(facId)) return tsPanel(params, { playerIdx: ap, compact: false });
    if (isEmperorsChildrenFid(facId)) return ecPanel(params, { playerIdx: ap, compact: false });
    if (isSororitasFid(facId)) return sorPanel(params, { playerIdx: ap, compact: false });
    if (isNecronsFid(facId)) return necPanel(params, { playerIdx: ap, compact: false });
    if (isAdmechFid(facId)) return admPanel(params, { playerIdx: ap, compact: false });

    // Astra Militarum (Imperial Guard) ONLY — prevents other factions from falling through into Voice of Command
    if (isIgFid(facId)) {
      return igVoicePanel(params, { mode: 'command' });
    }

    var arDef = (WH.data && WH.data.ARMYRULE && WH.data.ARMYRULE[facId]) ||
      (WH.factions && WH.factions[facId] && (WH.factions[facId].armyRule || WH.factions[facId].ARMYRULE));
    return arDef ? html`<div className="step">
      <b>${arDef.t || arDef.name || 'Army Rule'}</b>
      ${arDef.d ? html`<br/><small className="mute">${arDef.d}</small>` : null}
    </div>` : null;
  }

  function healCmd(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var mine = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var isIGv = function (t) { return arm[t.p] && arm[t.p].f === 'ig' && /Vehicle/.test(t.kw || ''); };
    var out = [];

    mine.filter(function (x) { return hasU(x, 'Regimental Enginseer'); }).forEach(function (x) {
      var ts = nearOf(x, isIGv, ctx);
      out.push(evb(
        'en',
        'Omnissiah\u2019s Blessing',
        'Heal D3 wounds on a friendly Imperial Guard Vehicle within 3 Units and give it a 4+ Invulnerable Save until your next Command Phase.',
        x,
        x.eb === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.engAct) actions.engAct(x, t); }}>
                  Bless ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return x.ldr === 'Plague Surgeon'; }).forEach(function (x) {
      out.push(evb(
        'sr',
        'Tainted Narthecium',
        'Return 1 destroyed Plague Marine while the unit is below its Starting Strength.',
        x,
        x.sr === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : bgAliveOf(x) < bgStartOf(x)
            ? html`<button className="go" onClick=${function () { if (actions.surgRes) actions.surgRes(x); }}>Return 1 Plague Marine (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
            : html`<small className="mute">At Starting Strength.</small>`
      ));
    });

    mine.filter(function (x) { return x.name === 'Death Korps of Krieg' && x.medi; }).forEach(function (x) {
      out.push(evb(
        'mp',
        'Death Korps Medi-pack',
        'Return D3 destroyed models (D3+1 at 20 models) while below Starting Strength.',
        x,
        x.mp === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : bgAliveOf(x) < bgStartOf(x)
            ? html`<button className="go" onClick=${function () { if (actions.mediAct) actions.mediAct(x); }}>Use Medi-pack (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
            : html`<small className="mute">At Starting Strength.</small>`
      ));
    });

    mine
      .filter(function (x) {
        return /^(Brotherhood Terminator Squad|Paladin Squad)$/.test(x.name || '') &&
          (x.narth || (x.spec && x.spec['Apothecary Narthecium'] > 0));
      })
      .forEach(function (x) {
        out.push(evb(
          'gn',
          'Apothecary Narthecium',
          'Return 1 destroyed Terminator/Paladin model while the unit is below its Starting Strength.',
          x,
          x.gkNarth === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : bgAliveOf(x) < bgStartOf(x)
              ? html`<button className="go" onClick=${function () { if (actions.gkNarthAct) actions.gkNarthAct(x); }}>Return 1 Model (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
              : html`<small className="mute">At Starting Strength.</small>`
        ));
      });

    var isGKv = function (t) { return arm[t.p] && arm[t.p].f === 'greyknights' && /Vehicle/.test(t.kw || ''); };
    mine.filter(function (x) { return hasU(x, 'Brotherhood Techmarine'); }).forEach(function (x) {
      var ts = nearOf(x, isGKv, ctx);
      out.push(evb(
        'gt',
        'Blessing of the Omnissiah',
        'Heal D3 wounds on a friendly Grey Knights Vehicle within 3 Units and grant it +1 to Hit until your next Command Phase.',
        x,
        x.gkTech === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.gkTechAct) actions.gkTechAct(x, t); }}>
                  Bless ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Grey Knights Vehicle within 3 Units.</small>`
      ));
    });

    mine
      .filter(function (x) { return arm[x.p] && arm[x.p].f === 'greyknights' && x.name === 'Rhino' && dmgOf(x) > 0; })
      .forEach(function (x) {
        out.push(evb(
          'gr',
          'Self-Repair (Rhino)',
          'Regain 1 lost wound at the start of your Command Phase.',
          x,
          x.gkSelfRep === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.gkRhinoHeal) actions.gkRhinoHeal(x); }}>Repair 1 Wound (${dmgOf(x)} lost)</button>`
        ));
      });

    mine
      .filter(function (x) { return arm[x.p] && arm[x.p].f === 'tyranids' && hasU(x, 'Old One Eye') && dmgOf(x) > 0; })
      .forEach(function (x) {
        out.push(evb(
          'ooe',
          'Regenerating Monstrosity (Old One Eye)',
          'Regain up to D3 lost wounds at the start of the Command Phase.',
          x,
          x.ooeHeal === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.oldOneEyeHeal) actions.oldOneEyeHeal(x); }}>Heal D3 Wounds (${dmgOf(x)} lost)</button>`
        ));
      });

    mine
      .filter(function (x) { return arm[x.p] && arm[x.p].f === 'tyranids' && x.name === 'Tervigon'; })
      .forEach(function (x) {
        var R0 = WH.rules || {};
        var gauntTargets = mine.filter(function (g) {
          return g.name === 'Termagants' && bgAliveOf(g) < bgStartOf(g) && R0.edU && R0.edU(x, g, ctx) <= 6 + 1e-9;
        });
        out.push(evb(
          'tvg',
          'Spawn Termagants (Tervigon)',
          'Return up to D3+3 destroyed Termagant models to a friendly Termagants unit within 6".',
          x,
          x.tervSpawn === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : gauntTargets.length
              ? gauntTargets.map(function (g) {
                  return html`<button key=${g.id} className="go" onClick=${function () { if (actions.tervigonSpawn) actions.tervigonSpawn(x, g); }}>
                    Spawn into ${g.label} (${bgAliveOf(g)}/${bgStartOf(g)})
                  </button>`;
                })
              : html`<small className="mute">No depleted Termagants unit within 6".</small>`
        ));
      });

    if (arm[ap] && arm[ap].f === 'tyranids' && hasDet(arm[ap], 'Assimilation Swarm')) {
      var R1 = WH.rules || {};
      var G1 = WH.geometry || {};
      var terrainH = normTerrain(ctx);
      var ccH = ctrlOf(state, ctx, actions);
      var myControlledObjs = (terrainH.obj || []).filter(function (_, idx) { return ccH[idx] && ccH[idx].h === ap; });

      mine
        .filter(function (x) {
          if (!/\bHarvester\b/i.test(x.kw || '')) return false;
          return myControlledObjs.some(function (o) {
            return (x.models || []).some(function (m) {
              return m.placed !== false && G1.ed(m, { x: o.x, y: o.y, r: 0.7874 }) <= 6 + 1e-9;
            });
          });
        })
        .forEach(function (harv) {
          var nearAllies = mine.filter(function (t) { return R1.edU && R1.edU(harv, t, ctx) <= 6 + 1e-9; });
          var btns = [];
          nearAllies.forEach(function (t) {
            if (dmgOf(t) > 0) {
              btns.push(html`<button key=${'hf_h_' + t.id} className="u"
                onClick=${function () { if (actions.harvesterRegen) actions.harvesterRegen(harv, t, 'heal'); }}>
                Heal up to 3 W on ${t.label} (${dmgOf(t)} lost)
              </button>`);
            }
            if (/Endless Multitudes/i.test(t.kw || '') && bgAliveOf(t) < bgStartOf(t)) {
              btns.push(html`<button key=${'hf_e_' + t.id} className="u"
                onClick=${function () { if (actions.harvesterRegen) actions.harvesterRegen(harv, t, 'endless'); }}>
                Return D3+1 models to ${t.label} (${bgAliveOf(t)}/${bgStartOf(t)})
              </button>`);
            } else if (/Infantry/i.test(t.kw || '') && (R1.Wof ? R1.Wof(t, 0) <= 4 : true) && bgAliveOf(t) < bgStartOf(t)) {
              btns.push(html`<button key=${'hf_r_' + t.id} className="u"
                onClick=${function () { if (actions.harvesterRegen) actions.harvesterRegen(harv, t, 'revive1'); }}>
                Return 1 Infantry model to ${t.label} (${bgAliveOf(t)}/${bgStartOf(t)})
              </button>`);
            }
          });
          out.push(evb(
            'fts',
            'Feed the Swarm (Assimilation Swarm)',
            'Harvester within 6" of a controlled Objective regenerates 1 friendly Tyranids unit within 6".',
            harv,
            harv.harvUsed === curT
              ? html`<small className="mute">Already used this turn.</small>`
              : btns.length
                ? btns
                : html`<small className="mute">No damaged or depleted friendly unit within 6".</small>`
          ));
        });
    }

    mine.filter(function (x) { return x.ldr === 'Slaughterbound'; }).forEach(function (x) {
      out.push(evb(
        'sbre',
        'Rage Eternal (Slaughterbound)',
        'Return 1 destroyed Possessed bodyguard model while leading a unit below Starting Strength.',
        x,
        x.reTurn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : bgAliveOf(x) < bgStartOf(x)
            ? html`<button className="go" onClick=${function () {
                var G0 = WH.geometry || {};
                var bgRef = (x.models || []).find(function (m) { return !m.ld; }) || x.models[0];
                if (!bgRef) return;
                var r0 = (G0.rOf ? G0.rOf(bgRef) : bgRef.r) || 0.79;
                var B0 = ctx.board || state.board || { W: 44, H: 44 };
                var T0 = normTerrain(ctx);
                var all0 = getAllModels(ctx, units);
                var spot = null;
                for (var ang = 0; ang < 360 && !spot; ang += 30) {
                  for (var dIdx = 0; dIdx < 3 && !spot; dIdx++) {
                    var distTry = r0 * 2 + 0.15 + dIdx * 0.35;
                    var cand = { x: bgRef.x + Math.cos(ang * Math.PI / 180) * distTry, y: bgRef.y + Math.sin(ang * Math.PI / 180) * distTry, r: r0 };
                    if (cand.x <= r0 || cand.x >= B0.W - r0 || cand.y <= r0 || cand.y >= B0.H - r0) continue;
                    if (G0.hitW && G0.hitW(cand, cand, r0, T0)) continue;
                    if (all0.some(function (o) { return o.placed !== false && G0.ovl && G0.ovl(o, cand); })) continue;
                    if (all0.some(function (o) { return o.placed !== false && o.p !== x.p && G0.inER && G0.inER(o, cand); })) continue;
                    spot = cand;
                  }
                }
                if (!spot) {
                  forcePanelRefresh(state, ctx, actions, 'Rage Eternal: no legal coherency space around ' + x.label + ' to place a model.');
                  return;
                }
                var maxW = /W(\d+)/.exec(x.stats || '') ? +(/W(\d+)/.exec(x.stats)[1]) : 3;
                var revived = Object.assign({}, bgRef, {
                  id: x.id + '-re' + curT,
                  n: x.name + ' (Returned)',
                  ld: false,
                  placed: true,
                  x: spot.x,
                  y: spot.y,
                  w: maxW,
                  mx: maxW
                });
                x.models = (x.models || []).concat([revived]);
                x.reTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(x.p) + ': Rage Eternal (' + x.label + ') returns 1 destroyed ' + x.name + ' model!');
              }}>Return 1 ${x.name} (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
            : html`<small className="mute">At Starting Strength.</small>`
      ));
    });

    if (arm[ap] && arm[ap].f === 'imperialknights' && hasDet(arm[ap], 'Questor Forgepact')) {
      mine.filter(function (x) { return dmgOf(x) > 0; }).forEach(function (x) {
        out.push(evb(
          'ikcf',
          'Cogbound Alliance (Questor Forgepact)',
          'Regain 1 lost wound on this Imperial Knights model in your Command Phase.',
          x,
          x.cogboundTurn === curT
            ? html`<small className="mute">Already repaired this turn.</small>`
            : html`<button className="go" onClick=${function () {
                var R0 = WH.rules || {};
                if (x.models && x.models[0]) {
                  var m0 = x.models[0];
                  var mxW = m0.mx != null ? m0.mx : (R0.Wof ? R0.Wof(x, 0) : 26);
                  var nextW = Math.min(mxW, (m0.w != null ? m0.w : mxW) + 1);
                  x.models = [Object.assign({}, m0, { w: nextW })];
                  x.cogboundTurn = curT;
                  forcePanelRefresh(state, ctx, actions, pl(ap) + ': Cogbound Alliance repairs 1 wound on ' + x.label + ' (' + nextW + '/' + mxW + ' W).');
                }
              }}>Repair 1 Wound (${dmgOf(x)} lost)</button>`
        ));
      });
    }

    return out.length ? html`<h3>Healing &amp; Spawning</h3>${out}` : null;
  }

  function cmdSecondaryPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var opp = 1 - ap;
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var pDeck = dk[ap] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var oppDeck = dk[opp] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var hand = pDeck.hand || [];
    var isFixed = pDeck.mode === 'fixed';
    var rows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: ap, turnOwner: ap, onlyHand: true })) : [];

    var canRedraw = !isFixed && !pDeck.newOrdersUsed && cp[ap] >= 1 && hand.length > 0 && (pDeck.deck || []).length > 0;
    var hasBeacon = hand.indexOf('beacon') >= 0;
    var hasTempting = hand.indexOf('tempting_target') >= 0;
    var hasBurden = hand.indexOf('burden_of_trust') >= 0;
    var oppHasTempting = (oppDeck.hand || []).indexOf('tempting_target') >= 0;

    if (!hand.length && !oppHasTempting) return null;

    var myPlaced = R.eligibleBeaconUnits11e
      ? R.eligibleBeaconUnits11e(ap, ctx)
      : units.filter(function (u) {
          return u.p === ap && u.status === 'placed' && (u.models || []).length && !/Aircraft|Fortification/i.test(u.kw || '');
        });
    var terrain = normTerrain(ctx);
    var nmlList = R.eligibleTemptingObjectives11e
      ? R.eligibleTemptingObjectives11e(ap, ctx)
      : (terrain.obj || []).map(function (_, idx) { return idx; });
    var oppNmlList = R.eligibleTemptingObjectives11e
      ? R.eligibleTemptingObjectives11e(opp, ctx)
      : (terrain.obj || []).map(function (_, idx) { return idx; });
    var beaconUnitObj = pDeck.beaconUid ? units.find(function (z) { return z.id === pDeck.beaconUid; }) : null;
    var beaconStatus = (beaconUnitObj && R.beaconUnitStatus11e) ? R.beaconUnitStatus11e(beaconUnitObj, ap, ctx) : null;

    return html`<div className="step">
      <b>Active Secondary Missions (${isFixed ? 'Fixed' : 'Tactical'})</b><br/>
      <small className="mute">
        ${isFixed
          ? 'Fixed Missions remain active all battle (max 20 VP per card, 15 VP/round).'
          : 'You draw up to 2 Tactical cards each Command Phase. Once per battle you may spend 1 CP (New Orders) to replace 1 active card.'}
      </small>
      ${hand.map(function (k) {
        var r = rows.find(function (z) { return z.k === k; });
        return html`<div key=${'cmdsec_' + k} style=${{ marginTop: '5px', paddingTop: '4px', borderTop: '1px solid rgba(128,128,128,0.2)' }}>
          <b>${r ? r.n : k}</b> <small className="mute">(${r ? r.v : ''})</small><br/>
          <small className="mute">${r ? r.d : ''}</small>
          ${canRedraw ? html`<div className="btns" style=${{ marginTop: '3px' }}>
            <button onClick=${function () { if (actions.redrawCard) actions.redrawCard(k); }}>
              New Orders: Redraw ${r ? r.n : k} (1 CP, once/battle)
            </button>
          </div>` : null}
        </div>`;
      })}

      ${hasBeacon ? html`<div style=${{ marginTop: '6px' }}>
        ${!pDeck.beaconLocked && myPlaced.length
          ? html`<div>
              <label><b>Beacon Unit</b> <small className="mute">(scores 3 VP outside DZ / 5 VP outside territory at end of opponent\u2019s turn)</small>
                <select value=${pDeck.beaconUid || ''} onChange=${function (e) {
                  if (actions.setBeaconUnit) actions.setBeaconUnit(ap, e.target.value);
                }}>
                  ${myPlaced.map(function (u) {
                    var st = R.beaconUnitStatus11e ? R.beaconUnitStatus11e(u, ap, ctx) : null;
                    return html`<option key=${u.id} value=${u.id}>${u.label}${st ? ' (' + st.label + ')' : ''}</option>`;
                  })}
                </select>
              </label>
              ${actions.openSecPrompt ? html`<div className="btns" style=${{ marginTop: '3px' }}>
                <button onClick=${function () {
                  actions.openSecPrompt({ kind: 'beacon_pick', cardOwner: ap, chooser: ap, selectedUid: pDeck.beaconUid || '' });
                }}>Choose Beacon Unit\u2026</button>
              </div>` : null}
            </div>`
          : html`<small className=${beaconStatus && beaconStatus.vp >= 3 ? 'ok' : 'mute'}>
              <b>Beacon Unit (locked):</b> ${beaconUnitObj ? beaconUnitObj.label : 'Destroyed / None'}${beaconStatus ? ' \u2014 ' + beaconStatus.label : ''}
            </small>`}
      </div>` : null}

      ${hasBurden && actions.openSecPrompt ? html`<div className="btns" style=${{ marginTop: '6px' }}>
        <button onClick=${function () {
          actions.openSecPrompt({ kind: 'burden_pick', cardOwner: ap, chooser: ap });
        }}>Burden of Trust: Assign Objective Guards\u2026</button>
      </div>` : null}

      ${hasTempting ? html`<div style=${{ marginTop: '6px' }}>
        <small className="ok"><b>A Tempting Target:</b> Objective ${(pDeck.temptingObj != null ? pDeck.temptingObj : 0) + 1} was nominated by your opponent (control it at End of Turn for 5 VP).</small>
        ${!state.ai && !pDeck.temptingLocked && nmlList.length > 1 ? html`<div style=${{ marginTop: '3px' }}>
          <label>Opponent choice (${tag(opp)}):
            <select value=${pDeck.temptingObj != null ? pDeck.temptingObj : nmlList[0]} onChange=${function (e) {
              if (actions.setTemptingObj) actions.setTemptingObj(ap, +e.target.value);
            }}>
              ${nmlList.map(function (oIdx) {
                return html`<option key=${oIdx} value=${oIdx}>Objective ${oIdx + 1}</option>`;
              })}
            </select>
          </label>
        </div>` : null}
      </div>` : null}

      ${oppHasTempting ? html`<div style=${{ marginTop: '6px' }}>
        <small className="mute"><b>Opponent\u2019s Tempting Target:</b> Objective ${(oppDeck.temptingObj != null ? oppDeck.temptingObj : 0) + 1} is active for ${tag(opp)}.</small>
        ${!(state.ai && ap === 1) && !oppDeck.temptingLocked && oppNmlList.length > 1 ? html`<div style=${{ marginTop: '3px' }}>
          <label>Your nomination for ${tag(opp)}\u2019s Tempting Target:
            <select value=${oppDeck.temptingObj != null ? oppDeck.temptingObj : oppNmlList[0]} onChange=${function (e) {
              if (actions.setTemptingObj) actions.setTemptingObj(opp, +e.target.value);
            }}>
              ${oppNmlList.map(function (oIdx) {
                return html`<option key=${oIdx} value=${oIdx}>Objective ${oIdx + 1}</option>`;
              })}
            </select>
          </label>
        </div>` : null}
      </div>` : null}
    </div>`;
  }

  function cmdPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var ai = !!state.ai;

    var needT = function (u) {
      return R.needsBattleshock11e
        ? R.needsBattleshock11e(u, ctx)
        : (u.p === ap && u.status === 'placed' && !u.tested && !isNaN(R.Ldn(u, ctx)) && (R.half(u) || u.bs));
    };
    var L = units.filter(function (u) { return needT(u) || (u.p === ap && u.tested && u.tr); });
    var c = ctrlOf(state, ctx, actions);

    return html`<div>
      <h2>Command Phase ${tag(ap)}</h2>
      ${badge(ap, 'Battleshock 2D6', ai)}
      <p className="mute">
        Both players generated 1 CP${lordOnBoard(ap, units, ctx.arm || state.arm) ? ' (Warlord / Transhuman Strategist grants +1 bonus CP!)' : ''}.
        A unit at or below Half-Strength, or still Battleshocked, rolls 2D6 (or <b>3D6</b> for Tyranids within 6" Synapse Range). If the roll is less than its Leadership (Ld), it is Battleshocked (0 OC).
      </p>
      ${L.length
        ? L.map(function (u) {
            var ld = R.Ldn(u, ctx);
            var diceCnt = R.battleshockDiceCount11e ? R.battleshockDiceCount11e(u, ctx) : 2;
            var rrCost = R.stratCost11e ? R.stratCost11e(u.p, u.id, 1, ctx) : 1;
            var canRr = R.canS ? R.canS(u.p, 'rr', u.id, ctx, true) : true;
            var rolledDice = u.tr && (u.tr.dice || (u.tr.c != null ? [u.tr.a, u.tr.b, u.tr.c] : [u.tr.a, u.tr.b]));
            var rolledTot = u.tr && (u.tr.tot != null ? u.tr.tot : (u.tr.a + u.tr.b + (u.tr.c || 0)));
            return html`<div key=${u.id} className="step">
              <b>${u.label}</b>${u.bs ? ' (Battleshocked)' : ''}${diceCnt >= 3 ? html` <span className="ok">[Synapse 3D6]</span>` : null}<br/>
              Strength: ${R.strength(u)}. Ld ${ld}: needs a ${diceCnt}D6 total of ${ld} or more to pass.
              ${u.tested && u.tr
                ? html`<span>
                    <br/>Rolled ${rolledDice.join(' + ')} = ${rolledTot}: ${u.tr.pass ? 'passed.' : 'failed, Battleshocked.'}
                    ${!u.tr.pass && !u.tr.rr && cp[u.p] >= rrCost && canRr
                      ? html`<span>
                          ${' '}<button onClick=${function () { if (actions.reBs) actions.reBs(u, 1); }}>Re-roll die 1 (${rrCost} CP)</button>
                          ${' '}<button onClick=${function () { if (actions.reBs) actions.reBs(u, 2); }}>Re-roll die 2 (${rrCost} CP)</button>
                          ${u.tr.c != null ? html` <button onClick=${function () { if (actions.reBs) actions.reBs(u, 3); }}>Re-roll die 3 (${rrCost} CP)</button>` : null}
                        </span>`
                      : null}
                  </span>`
                : html`<span><br/><button className="go" onClick=${function () {
                    if (actions.spin && actions.bsRoll) actions.spin(function () { actions.bsRoll(u); }, ap);
                    else if (actions.bsRoll) actions.bsRoll(u);
                  }}>Roll ${diceCnt}D6${diceCnt >= 3 ? ' (Synapse)' : ''}</button></span>`}
            </div>`;
          })
        : html`<p>No unit needs a Battleshock test.</p>`}
      ${cmdSecondaryPanel(params)}
      ${armyPanel(params)}
      ${healCmd(params)}
      <h3>Objective control right now</h3>
      ${c.map(function (o, i) {
        return html`<div key=${i}>
          Objective ${i + 1}: A ${o.oc[0]} OC vs B ${o.oc[1]} OC
          <small className="mute"> ${o.h == null ? '(nobody)' : '(Player ' + (o.h ? 'B' : 'A') + ')'}</small>
        </div>`;
      })}
      <p className="mute">Pressing Next Phase locks in control${bt.round >= 2 ? ' and awards Primary VP' : '. No Primary VP is scored in Round 1'}.</p>
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 3. Movement Phase Panel ---- */

  function disPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var dis = state.dis;
    if (!dis) return null;
    var units = ctx.units || state.units || [];
    var c = units.find(function (x) { return x.id === dis.cid; });
    var tr = units.find(function (x) { return x.id === dis.tid; });
    if (!c || !tr) return null;
    var n = (c.models || []).filter(function (m) { return m.placed; }).length;
    var isC = dis.mode === 'Combat Disembark';

    return html`<div className="step">
      <b>${dis.mode}: ${c.label}</b><br/>
      ${n < c.models.length ? 'Placing model ' + (n + 1) + ' of ' + c.models.length + '.' : 'All models placed.'}
      Click inside the dashed ${isC ? '6"' : '3"'} ring.${isC
        ? ' Combat Disembark (18.04): Hazard roll per model, Battle-shocked, cannot charge, may engage Transport\u2019s engaged enemies.'
        : ' Models cannot overlap, cross walls, or start in Engagement Range.'}
      <div className="btns">
        <button onClick=${function () { if (actions.autoDis) actions.autoDis(); }}>Auto-place</button>
        ${!isC && !(tr.mv && tr.mv.moved) ? html`<button onClick=${function () {
          if (actions.clearDis) actions.clearDis(c);
          if (actions.startDis) actions.startDis(c, tr, true);
        }}>Switch to Combat Disembark (6")</button>` : null}
        <button onClick=${function () { if (actions.cancelDis) actions.cancelDis(); }}>Cancel</button>
      </div>
    </div>`;
  }

  function jumpPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var rsU = units.find(function (x) { return x.id === state.rs && (x.status === 'reserves' || x.js); });
    if (!arm[ap] || arm[ap].f !== 'orcs' || rsU) return null;

    var ws = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && (x.name === 'Weirdboy' || x.ldr === 'Weirdboy') && !x.dj;
    });
    if (!ws.length) return null;

    return html`<div>
      <h3>Da Jump (Weirdboy)</h3>
      ${ws.map(function (w) {
        return units
          .filter(function (b) {
            if (b.p !== ap || b.status !== 'placed' || b.name !== 'Boyz Mob' || b.mv) return false;
            var wbModels = (w.models || []).filter(function (m) { return m.n === 'Weirdboy'; });
            if (!wbModels.length) return false;
            var minD = 999;
            wbModels.forEach(function (m) {
              (b.models || []).forEach(function (o) {
                var d = G.ed(m, o);
                if (d < minD) minD = d;
              });
            });
            return minD <= 6;
          })
          .map(function (b) {
            return html`<button key=${w.id + b.id} className="u"
              onClick=${function () { if (actions.startJump) actions.startJump(w, b); }}>
              ${w.label} jumps ${b.label}
            </button>`;
          });
      })}
      <p className="mute">Once per turn: relocate a friendly Boyz Mob within 6 Units of the Weirdboy (one that has not moved) to anywhere more than 8" from all enemies.</p>
    </div>`;
  }

  function resPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var rl = units.filter(function (x) { return x.p === ap && x.status === 'reserves'; });
    var rsU = units.find(function (x) { return x.id === state.rs && (x.status === 'reserves' || x.js); });
    var jp = !!(rsU && rsU.js);
    if (!rl.length && !jp) return null;

    return html`<div>
      ${rl.length && !jp ? html`<div>
        <h3>Strategic Reserves (20.04)</h3>
        ${bt.round < 2
          ? html`<p className="mute">Strategic Reserves arrive from Battle Round 2 onwards (Round ${bt.round}).</p>`
          : html`<div>
              <p className="mute">
                Ingress Move (>8" from enemies, or >6" when wholly within 9" of a friendly Tunnel Marker). Deep Strike arrives anywhere; standard Strategic Reserves arrive wholly within 6" of a board edge${bt.round < 3 ? ' (outside opponent\u2019s deployment zone)' : ''}.
              </p>
              ${rl.map(function (x) {
                var isDS = R.hasDeepStrike11e && R.hasDeepStrike11e(x, ctx);
                var placedCnt = (x.models || []).filter(function (m) { return m.placed; }).length;
                return html`<button key=${x.id} className=${'u' + (state.rs === x.id ? ' act' : '')}
                  onClick=${function () { if (actions.selRes) actions.selRes(x.id); }}>
                  ${x.label} <small>${isDS ? 'Deep Strike \u00b7 ' : ''}${placedCnt}/${x.models.length} placed</small>
                </button>`;
              })}
            </div>`}
      </div>` : null}
      ${rsU && (jp || bt.round >= 2) ? html`<div>
        <p>Click the board to place model ${(rsU.models || []).filter(function (m) { return m.placed; }).length + 1} of ${rsU.models.length}.</p>
        <div className="btns">
          <button onClick=${function () { if (actions.autoRes) actions.autoRes(); }}>Auto-place</button>
          <button onClick=${function () { if (actions.cancelRes) actions.cancelRes(); }}>Cancel</button>
        </div>
      </div>` : null}
    </div>`;
  }

  function transPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var CAP = (WH.data && WH.data.CAP) || {};
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var mvUnit = units.find(function (x) { return x.id === state.mu; });

    var trs = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && (x.kw || '').indexOf('Transport') >= 0 && (x.models || []).length;
    });
    if (!trs.length) return null;

    var R = WH.rules || {};
    var cargoOf = function (t) {
      return units.filter(function (c) { return c.inT === t.id && c.status === 'embarked'; });
    };
    var isShock = function (t, c) {
      return !!(t.mv && t.mv.type === 'Advance' && R.disMode11e && R.disMode11e(t, false, ctx, c) === 'Shock Disembark');
    };
    var bad = function (t, c) {
      if (!t.mv) return false;
      if (t.mv.type === 'Fall Back') return true;
      if (t.mv.type === 'Advance') return !isShock(t, c);
      return false;
    };
    var cnt = function (t) {
      return cargoOf(t).reduce(function (s, c) { return s + transportSlotsForUnit(c, t, ctx); }, 0);
    };

    var em = mvUnit && mvUnit.status === 'placed' && (mvUnit.kw || '').indexOf('Infantry') >= 0 &&
      (mvUnit.kw || '').indexOf('Mounted') < 0 && !mvUnit.ed && mvUnit.mv && mvUnit.mv.locked &&
      ['Normal', 'Advance', 'Fall Back'].indexOf(mvUnit.mv.type) >= 0
      ? trs.filter(function (t) {
          return (mvUnit.models || []).every(function (m) { return G.ed(m, t.models[0]) <= 3; }) &&
            canUnitEmbark(mvUnit, t, ctx);
        })
      : [];

    return html`<div>
      <h3>Transports</h3>
      ${disPanel(params)}
      ${em.map(function (t) {
        var reqSlots = transportSlotsForUnit(mvUnit, t, ctx);
        var full = cnt(t) + reqSlots > (CAP[t.name] || 0);
        return html`<button key=${'e' + t.id} className="u" disabled=${full}
          onClick=${function () { if (actions.embark) actions.embark(mvUnit, t); }}>
          Embark ${mvUnit.label} in ${t.label}${reqSlots !== mvUnit.models.length ? ' (' + reqSlots + ' slots)' : ''}${full ? ' (full)' : ''}
        </button>`;
      })}
      ${trs.map(function (t) {
        return html`<div key=${t.id}>
          <b>${t.label}</b> <small className="mute">${cnt(t)}/${CAP[t.name] || 0} capacity used</small>
          ${cargoOf(t).map(function (c) {
            var blocked = bad(t, c);
            var reason = c.ed
              ? ' (embarked this phase)'
              : blocked
                ? ' (cannot disembark after Advancing or Falling Back)'
                : isShock(t, c)
                  ? ' (Shock Disembark: can Shoot, cannot Charge)'
                  : !(t.mv && t.mv.moved)
                    ? ' (can Move, Shoot & Charge)'
                    : asl(t, state, ctx)
                      ? ' (Assault Disembark: can Shoot & Charge)'
                      : ' (Shoot only: the Transport already moved)';
            return html`<button key=${c.id} className="u" disabled=${c.ed || blocked}
              onClick=${function () { if (actions.startDis) actions.startDis(c, t); }}>
              Disembark ${c.label}${reason}
            </button>`;
          })}
        </div>`;
      })}
      <p className="mute">To embark: finish a Normal Move, Advance or Fall Back with an Infantry unit (Finished Moving Unit), reselect it from the list, and place every model of the unit within 3 Units (edge to edge) of the Transport.</p>
    </div>`;
  }

  function dgMove(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var out = [];

    units
      .filter(function (x) { return x.p === ap && x.status === 'placed' && x.name === 'Mortarion' && (x.models || []).length; })
      .forEach(function (x) {
        out.push(html`<div key=${'hp' + x.id} className="step">
          <b>Host of Plagues</b> (end of Movement Phase)<br/>
          ${x.hop === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.hostPlagues) actions.hostPlagues(x); }}>
                Roll 1D6 for each enemy within 6 Units (3+ = D3 Mortal Wounds)
              </button>`}
        </div>`);
      });

    units
      .filter(function (x) { return x.p === ap && x.status === 'placed' && x.name === 'Toxicrene' && (x.models || []).length; })
      .forEach(function (x) {
        out.push(html`<div key=${'txm' + x.id} className="step">
          <b>Hypertoxic Miasma (${x.label})</b> (end of Movement Phase)<br/>
          ${x.toxUsed === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.toxicreneMiasma) actions.toxicreneMiasma(x); }}>
                Roll 1D6 for each enemy within 6" (2\u20133: 1 MW, 4\u20135: D3 MW, 6: D6 MW)
              </button>`}
        </div>`);
      });

    units
      .filter(function (x) { return x.p === ap && x.status === 'placed' && x.name === 'Knight Abominant' && (x.models || []).length; })
      .forEach(function (x) {
        out.push(html`<div key=${'ws_' + x.id} className="step">
          <b>Warp Storms (${x.label})</b> (end of Movement Phase)<br/>
          ${x.warpStormTurn === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                var R0 = WH.rules || {};
                x.warpStormTurn = curT;
                var notes = [];
                units.forEach(function (eu) {
                  if (eu.p === ap || eu.status !== 'placed' || !(eu.models && eu.models.length)) return;
                  if (R0.edU && R0.edU(x, eu, ctx) > 9 + 1e-9) return;
                  var roll = R0.r6 ? R0.r6() : (1 + Math.floor(Math.random() * 6));
                  if (roll >= 3) {
                    var mw = R0.rx ? R0.rx('D3').t : (1 + Math.floor(Math.random() * 3));
                    var fnp = R0.fnpOf ? R0.fnpOf(eu, true, ctx) : null;
                    if (R0.applyDamagePackets11e) {
                      var res = R0.applyDamagePackets11e(eu.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) { return R0.fnpOf ? R0.fnpOf(eu, true, ctx, { model: tm }) : fnp; });
                      if (res.models.length) {
                        var upd = R0.rv ? R0.rv(eu, res.models) : Object.assign({}, eu, { models: res.models });
                        Object.assign(eu, upd);
                      } else {
                        eu.models = [];
                        eu.status = 'destroyed';
                      }
                      notes.push(eu.label + ' rolled ' + roll + ' \u2192 ' + res.lostWounds + ' MW');
                    }
                  } else {
                    notes.push(eu.label + ' rolled ' + roll + ' (safe)');
                  }
                });
                forcePanelRefresh(
                  state,
                  ctx,
                  actions,
                  pl(ap) + ' Warp Storms (' + x.label + '): ' + (notes.length ? notes.join('; ') : 'no enemy units within 9"') + '.'
                );
              }}>
                \u26a1 Unleash Warp Storms: Roll 1D6 per enemy within 9" (3+ = D3 MW)
              </button>`}
        </div>`);
      });

    units
      .filter(function (x) { return x.p === ap && x.status === 'placed' && x.name === 'Mutalith Vortex Beast' && (x.models || []).length; })
      .forEach(function (x) {
        out.push(html`<div key=${'mvb_' + x.id} className="step">
          <b>Immaterial Flare (${x.label})</b> (end of Movement Phase)<br/>
          ${x.mvbFlareTurn === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                var R0 = WH.rules || {};
                x.mvbFlareTurn = curT;
                var notes = [];
                units.forEach(function (eu) {
                  if (eu.p === ap || eu.status !== 'placed' || !(eu.models && eu.models.length)) return;
                  if (R0.edU && R0.edU(x, eu, ctx) > 6 + 1e-9) return;
                  var roll = R0.r6 ? R0.r6() : (1 + Math.floor(Math.random() * 6));
                  if (roll >= 3) {
                    var mw = R0.rx ? R0.rx('D3').t : 2;
                    var lost = applyDirectMortalWoundsLocal(eu, mw, true, ctx);
                    notes.push(eu.label + ' rolled ' + roll + ' \u2192 ' + lost + ' MW');
                  } else {
                    notes.push(eu.label + ' rolled ' + roll + ' (safe)');
                  }
                });
                forcePanelRefresh(state, ctx, actions, pl(ap) + ' Immaterial Flare (' + x.label + '): ' + (notes.length ? notes.join('; ') : 'no enemy units within 6"') + '.');
              }}>\u26a1 Immaterial Flare: Roll 1D6 per enemy within 6" (3+ = D3 MW)</button>`}
        </div>`);
      });

    return out.length ? out : null;
  }

  function healMove(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var mine = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var isOkV = function (t) { return arm[t.p] && arm[t.p].f === 'orcs' && /Vehicle/.test(t.kw || ''); };
    var isDGc = function (t) {
      return arm[t.p] && arm[t.p].f === 'deathguard' &&
        /Infantry/.test(t.kw || '') && /Character/.test(t.kw || '') && dmgOf(t) > 0;
    };
    var out = [];

    mine.filter(function (x) { return hasU(x, 'Mek'); }).forEach(function (x) {
      var ts = nearOf(x, isOkV, ctx);
      out.push(evb(
        'mk',
        'Mekaniak',
        'At the end of your Movement Phase: heal D3 wounds on a friendly Orks Vehicle within 3 Units and give it +1 to Hit until your next Movement Phase.',
        x,
        x.mkn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.mekAct) actions.mekAct(x, t); }}>
                  Repair ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return hasU(x, 'Plague Surgeon'); }).forEach(function (x) {
      var ts = nearOf(x, isDGc, ctx);
      out.push(evb(
        'sh',
        'Diseased Healing',
        'At the end of your Movement Phase: heal a friendly Death Guard Infantry Character within 3 Units by up to 3 wounds.',
        x,
        x.sh2 === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.surgHeal) actions.surgHeal(x, t); }}>
                  Heal ${t.label} (${dmgOf(t)} wounds lost)
                </button>`;
              })
            : html`<small className="mute">No wounded Character within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return hasU(x, 'Br\u00f4khyr Iron-master'); }).forEach(function (x) {
      var isVotRepTgt = function (t) {
        return arm[t.p] && arm[t.p].f === 'votann' &&
          /Vehicle|Exoframe|Ironkin Steeljacks/i.test(t.kw || '') && dmgOf(t) > 0 && t.repairedTurn !== curT;
      };
      var ts = nearOf(x, isVotRepTgt, ctx);
      out.push(evb(
        'bim',
        'Forgewrought Expertise (Br\u00f4khyr Iron-master)',
        'At the end of your Movement Phase: repair up to 3 lost wounds on a friendly Vehicle, Exoframe or Ironkin Steeljacks unit within 3 Units.',
        x,
        x.ironRepairTurn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u sg" onClick=${function () {
                  var R0 = WH.rules || {};
                  if (t.models && t.models.length) {
                    var m0 = t.models[0];
                    var mxW = m0.mx != null ? m0.mx : (R0.Wof ? R0.Wof(t, 0) : 9);
                    var curW = m0.w != null ? m0.w : mxW;
                    var heal = Math.min(3, Math.max(0, mxW - curW));
                    t.models = [Object.assign({}, m0, { w: curW + heal })].concat(t.models.slice(1));
                    t.repairedTurn = curT;
                    x.ironRepairTurn = curT;
                    forcePanelRefresh(state, ctx, actions, pl(ap) + ': Forgewrought Expertise (' + x.label + ') repairs ' + heal + ' wound(s) on ' + t.label + '!');
                  }
                }}>
                  \u26a1 Repair up to 3W: ${t.label} (${dmgOf(t)} lost)
                </button>`;
              })
            : html`<small className="mute">No damaged Vehicle, Exoframe or Steeljacks within 3 Units.</small>`
      ));
    });


    mine.filter(function (x) { return (arm[x.p] || {}).f === 'ultramarines' && hasU(x, 'Chief Librarian Tigurius') && !x.bs; }).forEach(function (x) {
      out.push(evb(
        'umtigp',
        'Prescience (Chief Librarian Tigurius)',
        'Movement Phase (1D6): on 2+, models in this unit add +1 to Saving Throws until your next Movement Phase (1 = Battle-shocked).',
        x,
        x.tiguriusPrescienceCast === curT
          ? html`<small className="ok">\u2714 Cast this turn.</small>`
          : html`<button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var R0 = WH.rules || {};
              var roll = R0.r6 ? R0.r6() : (1 + Math.floor(Math.random() * 6));
              x.tiguriusPrescienceCast = curT;
              if (roll >= 2) {
                x.tiguriusPrescienceTurn = curT;
                forcePanelRefresh(state, ctx, actions, pl(ap) + ': Prescience (' + x.label + ') rolled ' + roll + ' \u2192 +1 to Saving Throws until next turn!');
              } else {
                x.bs = true;
                forcePanelRefresh(state, ctx, actions, pl(ap) + ': Prescience (' + x.label + ') rolled 1 \u2192 Psychic backlash! Unit is Battle-shocked.');
              }
            }}>\u26a1 Cast Prescience (2+ = +1 Save)</button>`
      ));
    });

    mine.filter(function (x) { return (arm[x.p] || {}).f === 'ironhands' && hasU(x, 'Iron Father Feirros'); }).forEach(function (x) {
      var isIhVeh = function (t) { return (arm[t.p] || {}).f === 'ironhands' && /Vehicle/i.test(t.kw || ''); };
      var ts = nearOf(x, isIhVeh, ctx);
      out.push(evb(
        'ihiff',
        'Master of the Forge (Iron Father Feirros)',
        'Repair flat 3 lost wounds on a friendly Adeptus Astartes Vehicle within 3 Units and grant it +1 to Hit & ignore BS, Hit, and Wound penalties until your next Movement phase.',
        x,
        x.feirrosActTurn === curT
          ? html`<small className="ok">\u2714 Blessed a Vehicle this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                  var R0 = WH.rules || {};
                  var heal = 0;
                  if (t.models && t.models.length) {
                    var m0 = t.models[0];
                    var mxW = m0.mx != null ? m0.mx : (R0.Wof ? R0.Wof(t, 0) : 12);
                    var curW = m0.w != null ? m0.w : mxW;
                    heal = Math.min(3, Math.max(0, mxW - curW));
                    t.models = [Object.assign({}, m0, { w: curW + heal })].concat(t.models.slice(1));
                  }
                  t.feirrosBuffTurn = curT;
                  x.feirrosActTurn = curT;
                  forcePanelRefresh(state, ctx, actions, pl(ap) + ': Master of the Forge (' + x.label + ') repairs ' + heal + 'W and grants +1 Hit & ignore BS/Hit/Wound penalties to ' + t.label + '!');
                }}>
                  \u26a1 Master of the Forge (Heal 3W &amp; Ignore Penalties): ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Iron Hands Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return isSmChapter((arm[x.p] || {}).f) && hasU(x, 'Techmarine'); }).forEach(function (x) {
      var isSmVeh = function (t) { return isSmChapter((arm[t.p] || {}).f) && /Vehicle/i.test(t.kw || ''); };
      var ts = nearOf(x, isSmVeh, ctx);
      out.push(evb(
        'smtm',
        'Blessing of the Omnissiah (Techmarine)',
        'Repair D3 lost wounds on a friendly Adeptus Astartes Vehicle within 3 Units and grant it +1 to Hit.',
        x,
        x.smTechActTurn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u sg" onClick=${function () {
                  var R0 = WH.rules || {};
                  var h = R0.rx ? R0.rx('D3').t : 2;
                  var heal = 0;
                  if (t.models && t.models.length) {
                    var m0 = t.models[0];
                    var mxW = m0.mx != null ? m0.mx : (R0.Wof ? R0.Wof(t, 0) : 12);
                    var curW = m0.w != null ? m0.w : mxW;
                    heal = Math.min(h, Math.max(0, mxW - curW));
                    t.models = [Object.assign({}, m0, { w: curW + heal })].concat(t.models.slice(1));
                  }
                  t.smTechBuffTurn = curT;
                  x.smTechActTurn = curT;
                  forcePanelRefresh(state, ctx, actions, pl(ap) + ': Blessing of the Omnissiah (' + x.label + ') repairs ' + heal + 'W and grants +1 to Hit on ' + t.label + '!');
                }}>
                  \u26a1 Bless &amp; Repair D3W: ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Adeptus Astartes Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return hasU(x, 'Warpsmith'); }).forEach(function (x) {
      var isCsmVeh = function (t) { return arm[t.p] && arm[t.p].f === 'chaosspacemarines' && /Vehicle/i.test(t.kw || ''); };
      var ts = nearOf(x, isCsmVeh, ctx);
      out.push(evb(
        'wsm',
        'Master of Mechanisms (Warpsmith)',
        'At the end of your Movement Phase: repair D3 lost wounds on a friendly Heretic Astartes Vehicle within 3 Units and grant it +1 to Hit.',
        x,
        x.wsUsedTurn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u sg" onClick=${function () {
                  var R0 = WH.rules || {};
                  var h = R0.rx ? R0.rx('D3').t : 2;
                  if (t.models && t.models.length) {
                    var m0 = t.models[0];
                    var mxW = m0.mx != null ? m0.mx : (R0.Wof ? R0.Wof(t, 0) : 12);
                    var curW = m0.w != null ? m0.w : mxW;
                    var heal = Math.min(h, Math.max(0, mxW - curW));
                    t.models = [Object.assign({}, m0, { w: curW + heal })].concat(t.models.slice(1));
                    t.warpsmithBuff = curT;
                    x.wsUsedTurn = curT;
                    forcePanelRefresh(state, ctx, actions, pl(ap) + ': Master of Mechanisms (' + x.label + ') repairs ' + heal + 'W and grants +1 to Hit on ' + t.label + '!');
                  }
                }}>
                  \u26a1 Bless &amp; Repair D3W: ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Heretic Astartes Vehicle within 3 Units.</small>`
      ));
    });

    return out.length ? html`<h3>Repairs and healing</h3>${out}` : null;
  }

  function movePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var ai = !!state.ai;
    var u = units.find(function (x) { return x.id === state.mu; });
    var mv = u && u.mv;
    var M = u ? R.Mof(u, ctx) : null;
    var ms = Array.isArray(state.ms) ? state.ms : [];
    var isRect = G.isR || function () { return false; };
    var mvMod = u && R.getMoveMod ? R.getMoveMod(u, ctx) : {};

    var canRerollAdv = !!(mv && mv.type === 'Advance' && !mv.locked && !mv.rr &&
      (mvMod.canRerollAdvance ||
       (arm[ap] && arm[ap].f === 'orcs') ||
       (arm[ap] && arm[ap].f === 'deathguard' && hasDet(arm[ap], 'Shamblerot Vectorium') && u.name === 'Poxwalkers')));
    var rerollAdvLabel = arm[ap] && arm[ap].f === 'orcs' ? 'Waaagh!: re-roll Advance' : 'Re-roll Advance';

    return html`<div>
      ${!u ? html`<p className="mute" style=${{ marginTop: 0 }}>
        Select a unit from the <b>Units</b> list (left) or click a model on the map to move it. Shift-click or drag a box to select multiple models; drag any selected model to move.
      </p>` : null}

      ${u && u.p === ap && u.status === 'placed' ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', marginTop: 0 }}>
        <h3>${u.label} (${ms.length} selected)</h3>
        <p className="mute">M ${M == null ? '?' : M}. ${u.kw}${R.brk(u) ? '. DAMAGED (1/3 Wounds or fewer): -2 Move and -1 to all Hit rolls.' : ''}</p>
        ${M == null
          ? html`<p className="bad">No M stat in the project files, so this unit cannot move.</p>`
          : !mv
            ? html`<div>
                ${badge(ap, 'Advance roll 1D6', ai)}
                <div className="btns">
                  ${R.eng(u, ctx)
                    ? (function () {
                        var fbChk = R.canUnitFallBack11e ? R.canUnitFallBack11e(u, ctx) : { ok: true, why: '' };
                        var mustDesp = !!u.bs || !!(R.forcesDesperateEscape11e && R.forcesDesperateEscape11e(u, ctx));
                        if (!fbChk.ok) {
                          return html`<p className="bad" style=${{ margin: '4px 0' }}><b>Cannot Fall Back:</b> ${fbChk.why}</p>`;
                        }
                        return html`<span>
                          ${!mustDesp ? html`<button onClick=${function () { if (actions.beginMove) actions.beginMove('Fall Back'); }}>
                            Ordered Retreat Fall Back (M ${M})
                          </button>` : null}
                          <button onClick=${function () { if (actions.beginMove) actions.beginMove('Fall Back', { desperate: true }); }}>
                            Desperate Escape Fall Back (M ${M}, through enemies, Hazard rolls)${mustDesp && !u.bs ? ' — Forced!' : ''}
                          </button>
                        </span>`;
                      })()
                    : html`<span>
                        <button onClick=${function () { if (actions.beginMove) actions.beginMove('Normal'); }}>Normal Move (M ${M})</button>
                        <button onClick=${function () {
                          if (actions.spin && actions.beginMove) actions.spin(function () { actions.beginMove('Advance'); }, ap);
                          else if (actions.beginMove) actions.beginMove('Advance');
                        }}>Advance (M + 1D6)</button>
                      </span>`}
                </div>
              </div>`
            : html`<div>
                <p>
                  ${mv.type} move${mv.sky ? ' (Taking to the Skies)' : ''}: each model may end up to ${R.maxMv(u, ctx)} Units from where it started${mv.type === 'Advance'
                    ? ' (M ' + M + ' + roll ' + mv.adv + (mvMod.advanceBonus ? ' + ' + mvMod.advanceBonus + ' bonus' : '') + ')'
                    : ''}.${mv.type !== 'Normal' && !kos2(u, state, ctx) ? ' This unit cannot shoot or charge this turn.' : ''}
                </p>
                ${!mv.locked && Array.isArray(state.badB) && state.badB.length ? html`<p className="bad" style=${{ margin: '4px 0', fontSize: '12px' }}>
                  <b>Illegal hull position (outlined in red):</b> drag or rotate into clear space before locking in.
                </p>` : null}
                <div className="btns">
                  <button className="go" disabled=${mv.locked || (Array.isArray(state.badB) && state.badB.length > 0)} onClick=${function () { if (actions.lockUnit) actions.lockUnit(); }}>Finished Moving Unit</button>
                  <button disabled=${mv.locked} onClick=${function () { if (actions.resetPos) actions.resetPos(); }}>Reset positions</button>
                  ${/Fly/i.test(u.kw || '') && !mv.locked ? html`<button className=${mv.sky ? 'go' : ''}
                    onClick=${function () { if (actions.toggleSky) actions.toggleSky(); }}>
                    Take to the Skies: ${mv.sky ? 'ON' : 'OFF'}${/Hover/i.test(u.kw || '') ? ' (Hover 0")' : ' (-2")'}
                  </button>` : null}
                  ${(u.models || []).some(isRect) && !mv.locked ? html`<span>
                    <span className="sans" style=${{ fontSize: 12 }}>Free Rotation (0" cost, 03.01): ${mv.rot || 0}\u00b0 </span>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(-90); }}>\u27f2 90\u00b0</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(-15); }}>\u27f2 15\u00b0</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(15); }}>15\u00b0 \u27f3</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(90); }}>90\u00b0 \u27f3</button>
                  </span>` : null}
                  ${canRerollAdv ? html`<button onClick=${function () { if (actions.rerollAdv) actions.rerollAdv(); }}>
                    ${rerollAdvLabel} (${mv.adv})
                  </button>` : null}
                </div>
              </div>`}
      </div>` : null}

      ${arm[ap] && arm[ap].f === 'greyknights' && hasDet(arm[ap], 'Augurium Task Force') && getBT(state, ctx).round >= 2
        ? (function () {
            var curT0 = getTNo(state, ctx);
            var usedP = state.gkGate && state.gkGate.prescientTNo === curT0;
            var eligP = units.filter(function (x) {
              return x.p === ap && x.status === 'placed' && (x.models || []).length &&
                !x.mv && /Psyker/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx));
            });
            return html`<div className="step">
              <b>Prescient Redeployment (Augurium Task Force)</b><br/>
              <small className="mute">Once per turn (Round 2+): pick up 1 unengaged Grey Knights unit that has not moved into Strategic Reserves.</small>
              ${usedP
                ? html`<div><small className="mute">Already used this turn.</small></div>`
                : eligP.map(function (x) {
                    return html`<button key=${'pr' + x.id} className="u"
                      onClick=${function () { if (actions.gatePickup) actions.gatePickup(x, true); }}>
                      Redeploy ${x.label} \u2192 Reserves
                    </button>`;
                  })}
            </div>`;
          })()
        : null}
      ${arm[ap] && arm[ap].f === 'aeldari' && u && u.p === ap && u.status === 'placed' && !u.mv && u.name === 'Warp Spiders' && u.flickerTurn !== getTNo(state, ctx)
        ? html`<div className="step">
            <b>Flickerjump (${u.label})</b><br/>
            <button className="u sg" onClick=${function () {
              u.flickerTurn = getTNo(state, ctx);
              forcePanelRefresh(state, ctx, actions, pl(ap) + ': ' + u.label + ' engages Flickerjump (24" Move, cannot Charge this turn)!');
            }}>\u26a1 Activate 24" Flickerjump Move</button>
          </div>`
        : null}
      ${arm[ap] && arm[ap].f === 'aeldari' && u && u.p === ap && u.status === 'placed' && !u.mv && u.name === 'Solitaire' && !u.blitzUsed
        ? html`<div className="step">
            <b>Blitz (${u.label}, once/battle)</b><br/>
            <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var bMove = (R.r6 ? R.r6() : 4) + (R.r6 ? R.r6() : 4);
              u.blitzUsed = true;
              u.blitzTurn = getTNo(state, ctx);
              u.blitzMove = bMove;
              forcePanelRefresh(state, ctx, actions, pl(ap) + ': Solitaire activates BLITZ (+' + bMove + '" Move & +3 Attacks this turn)!');
            }}>\u26a1 Activate Blitz (+2D6" Move &amp; +3 Attacks)</button>
          </div>`
        : null}
      ${arm[ap] && arm[ap].f === 'deathwatch' && u && u.p === ap && u.status === 'placed' && u.name === 'Corvus Blackstar' && u.mv && u.mv.type === 'Normal' && u.corvusBombTurn !== getTNo(state, ctx)
        ? (function () {
            var nearCorv = units.filter(function (e) { return e.p !== ap && e.status === 'placed' && (e.models || []).length && R.edU && R.edU(u, e, ctx) <= 12 + 1e-9; });
            return nearCorv.length ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
              <b>Blackstar Cluster Launcher (${u.label})</b> <small className="mute">(roll 6D6 against 1 enemy moved over / within 12": each 4+ = 1 MW)</small>
              ${nearCorv.map(function (et) {
                return html`<button key=${'bcl_' + et.id} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
                  var mws = 0;
                  for (var k = 0; k < 6; k++) { if ((R.r6 ? R.r6() : 4) >= 4) mws++; }
                  u.corvusBombTurn = getTNo(state, ctx);
                  var lostW = 0;
                  if (mws > 0 && R.applyDamagePackets11e && et.models && et.models.length) {
                    var res = R.applyDamagePackets11e(et.models, [{ dmg: mws, isMW: true, cap1: false }], function (tm) {
                      return R.fnpOf ? R.fnpOf(et, true, ctx, { model: tm }) : null;
                    });
                    lostW = res.lostWounds;
                    if (res.models.length) {
                      var upd = R.rv ? R.rv(et, res.models) : Object.assign({}, et, { models: res.models });
                      Object.assign(et, upd);
                    } else {
                      et.models = [];
                      et.status = 'destroyed';
                    }
                  }
                  forcePanelRefresh(state, ctx, actions, pl(ap) + ': Blackstar Cluster Launcher (' + u.label + ' \u2192 ' + et.label + ') inflicts ' + lostW + ' Mortal Wound(s)!');
                }}>\u26a1 Cluster Bomb (6D6, 4+ = MW) \u2192 ${et.label}</button>`;
              })}
            </div>` : null;
          })()
        : null}
      ${arm[ap] && arm[ap].f === 'gsc' && u && u.p === ap && u.status === 'placed' && u.name === 'Atalan Jackals' && u.demoRunTurn !== getTNo(state, ctx) && !(R.eng && R.eng(u, ctx))
        ? (function () {
            var nearEns = units.filter(function (e) { return e.p !== ap && e.status === 'placed' && (e.models || []).length && R.edU && R.edU(u, e, ctx) <= 6 + 1e-9; });
            return nearEns.length ? html`<div className="step">
              <b>Demolition Run (${u.label})</b> <small className="mute">(roll 1D6 per model against an enemy within 6": 4+ = 1 MW)</small>
              ${nearEns.map(function (et) {
                return html`<button key=${'dr_' + et.id} className="u sg" onClick=${function () {
                  var cnt = (u.models || []).length;
                  var mws = 0;
                  for (var k = 0; k < cnt; k++) { if ((R.r6 ? R.r6() : 4) >= 4) mws++; }
                  u.demoRunTurn = getTNo(state, ctx);
                  if (mws > 0 && R.applyDamagePackets11e) {
                    var res = R.applyDamagePackets11e(et.models, [{ dmg: mws, isMW: true, cap1: false }], function (tm) {
                      return R.fnpOf ? R.fnpOf(et, true, ctx, { model: tm }) : null;
                    });
                    if (res.models.length) {
                      var upd = R.rv ? R.rv(et, res.models) : Object.assign({}, et, { models: res.models });
                      Object.assign(et, upd);
                    } else {
                      et.models = [];
                      et.status = 'destroyed';
                    }
                  }
                  forcePanelRefresh(state, ctx, actions, pl(ap) + ': Demolition Run (' + u.label + ' \u2192 ' + et.label + ') inflicts ' + mws + ' Mortal Wound(s)!');
                }}>\u26a1 Demolition Run \u2192 ${et.label}</button>`;
              })}
            </div>` : null;
          })()
        : null}
      ${arm[ap] && arm[ap].f === 'orcs' ? orkPanel(params, { playerIdx: ap, compact: true }) : null}
      ${jumpPanel(params)}
      ${resPanel(params)}
      ${transPanel(params)}
      ${igVoicePanel(params, { mode: 'movement' })}
      ${dgMove(params)}
      ${healMove(params)}
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 4. Combat Panels (Shooting & Fight) ---- */

  function secondaryActionsBox(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var units = ctx.units || state.units || [];
    var dk = state.dk || [{ hand: [] }, { hand: [] }];
    var pDeck = dk[ap] || { hand: [] };
    var hand = pDeck.hand || [];
    var hasCleanse = hand.indexOf('d') >= 0;
    var hasPlunder = hand.indexOf('plunder') >= 0;
    if (!hasCleanse && !hasPlunder) return null;

    var myPlaced = units.filter(function (u0) {
      return u0.p === ap && u0.status === 'placed' && (u0.models || []).length > 0;
    });
    var cleanseRows = [];
    if (hasCleanse && typeof R.eligibleCleanseObjectives11e === 'function') {
      myPlaced.forEach(function (u0) {
        R.eligibleCleanseObjectives11e(u0, ctx).forEach(function (oIdx) {
          cleanseRows.push({ u: u0, oIdx: oIdx });
        });
      });
    }
    var cleansedNow = myPlaced.filter(function (u0) { return u0.cl; });

    var plunderRows = [];
    var plunderDone = pDeck.plunderedTurn === curT && myPlaced.some(function (u0) { return u0.plundered; });
    if (hasPlunder && !plunderDone && typeof R.eligiblePlunderFeatures11e === 'function') {
      myPlaced.forEach(function (u0) {
        R.eligiblePlunderFeatures11e(u0, ctx).forEach(function (feat) {
          plunderRows.push({ u: u0, feat: feat });
        });
      });
    }

    return html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', marginBottom: '8px' }}>
      <b>Secondary Mission Actions (Shooting Phase)</b>
      ${hasCleanse ? html`<div style=${{ marginTop: '4px' }}>
        <small className=${cleansedNow.length ? 'ok' : 'mute'}>
          <b>Cleanse:</b> ${cleansedNow.length} non-home controlled objective(s) cleansed this turn (1 = 2 VP, 2+ = 5 VP).
        </small>
        ${cleanseRows.length
          ? cleanseRows.map(function (row) {
              var keepS = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(row.u, ctx) : (row.u.kt === 'con');
              var sfx = keepS ? ' (keeps shooting!)' : ' (gives up shooting & charging)';
              return html`<button key=${'sacl_' + row.u.id + '_' + row.oIdx} className="u sg"
                onClick=${function () { if (actions.cleanse) actions.cleanse(row.u, row.oIdx); }}>
                \u26a1 Cleanse Objective ${row.oIdx + 1} with ${row.u.label}${sfx}
              </button>`;
            })
          : (!cleansedNow.length ? html`<div><small className="mute">No eligible unit currently on an uncleansed controlled non-home objective.</small></div>` : null)}
      </div>` : null}
      ${hasPlunder ? html`<div style=${{ marginTop: '4px' }}>
        ${plunderDone
          ? html`<small className="ok"><b>\u2714 Plunder complete:</b> Terrain feature outside your territory plundered (+5 VP at End of Turn)!</small>`
          : plunderRows.length
            ? plunderRows.map(function (row) {
                var keepSP = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(row.u, ctx) : (row.u.kt === 'con');
                var sfxP = keepSP ? ' (keeps shooting!)' : ' (gives up shooting & charging)';
                return html`<button key=${'sapl_' + row.u.id + '_' + row.feat.id} className="u sg"
                  onClick=${function () { if (actions.plunder) actions.plunder(row.u, row.feat.id, row.feat.label); }}>
                  \u26a1 Plunder ${row.feat.label} with ${row.u.label} (+5 VP)${sfxP}
                </button>`;
              })
            : html`<small className="mute"><b>Plunder:</b> Move an eligible unit inside Ruins/Crater outside your territory to Plunder (+5 VP).</small>`}
      </div>` : null}
    </div>`;
  }

  function cleanseBtn(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var dk = state.dk || [{ hand: [] }, { hand: [] }];
    var hand = (dk[u.p] && dk[u.p].hand) || [];
    if (hand.indexOf('d') < 0) return null;

    if (typeof R.eligibleCleanseObjectives11e === 'function') {
      var idxs = R.eligibleCleanseObjectives11e(u, ctx);
      if (!idxs.length) return null;
      var suffix = (R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : (u.kt === 'con')) ? ' (may still shoot!)' : ' (gives up shooting & charging)';
      return html`<div className="btns">
        ${idxs.map(function (idx) {
          return html`<button key=${'cl_' + idx} onClick=${function () { if (actions.cleanse) actions.cleanse(u, idx); }}>
            Action: Cleanse Objective ${idx + 1}${suffix}
          </button>`;
        })}
      </div>`;
    }
    return null;
  }

  function plunderBtn(u, params) {
    var p = unpack(params);
    var ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    if (typeof R.eligiblePlunderFeatures11e !== 'function') return null;
    var feats = R.eligiblePlunderFeatures11e(u, ctx);
    if (!feats.length) return null;
    var suffix = (R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : (u.kt === 'con')) ? ' (may still shoot!)' : ' (gives up shooting & charging)';
    return html`<div className="btns">
      ${feats.map(function (f) {
        return html`<button key=${'pl_' + f.id} onClick=${function () { if (actions.plunder) actions.plunder(u, f.id, f.label); }}>
          Action: Plunder ${f.label} (+5 VP at End of Turn)${suffix}
        </button>`;
      })}
    </div>`;
  }

  function reconPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var terrain = normTerrain(ctx);
    var ct = getTNo(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'ig') return null;

    var sn = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && x.name === 'Scout Sentinel' && !x.bs && !x.rc;
    });
    var mk = units.filter(function (x) { return x.mkd; });
    var kasrkinBox = igVoicePanel(params, { mode: 'kasrkin' });
    if (!sn.length && !mk.length && !kasrkinBox) return null;

    return html`<div>
      ${kasrkinBox}
      ${(sn.length || mk.length) ? html`<h3>Daring Recon (Scout Sentinel)</h3>` : null}
      ${mk.map(function (x) {
        return html`<p key=${x.id} className="ok">${x.label} is marked: no Benefit of Cover, and Hit rolls of 1 against it are re-rolled this phase.</p>`;
      })}
      ${sn.map(function (s) {
        return html`<div key=${s.id}>
          <small className="mute">${s.label}: mark 1 visible enemy unit (once per turn)</small>
          ${units
            .filter(function (t) {
              return t.p !== ap && t.status === 'placed' && (t.models || []).length && G.los(s, t, ct, terrain);
            })
            .map(function (t) {
              return html`<button key=${t.id} className="u" disabled=${t.mkd}
                onClick=${function () { if (actions.markRecon) actions.markRecon(s, t); }}>
                Mark ${t.label}
              </button>`;
            })}
        </div>`;
      })}
    </div>`;
  }

  function dgShoot(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'deathguard' || u.p !== ap) return null;

    var out = [];
    if (u.name === 'Typhus' || u.ldr === 'Typhus') {
      out.push(html`<div key="ep" className="step">
        <b>Eater Plague</b> <small className="mute">(once per turn: visible enemy within 18 Units, roll 1D6 for D3 Mortal Wounds, or D6 on a 6)</small>
        ${u.ep2 === curT
          ? html`<span><br/><small className="mute">Already used this turn.</small></span>`
          : visT(u, 18, ctx).map(function (t) {
              return html`<button key=${t.id} className="u" onClick=${function () { if (actions.eater) actions.eater(u, t); }}>
                Eater Plague: ${t.label}
              </button>`;
            })}
      </div>`);
    }
    if (u.name === 'Lord of Virulence' || u.ldr === 'Lord of Virulence') {
      out.push(html`<div key="bb" className="step">
        <b>Blight Bombardment</b> <small className="mute">(once per turn: mark 1 visible enemy unit. Death Guard re-roll Hit rolls of 1 against it, Blast weapons re-roll failed Hit rolls)</small>
        ${u.bbu === curT
          ? html`<span><br/><small className="ok">Marked this turn.</small></span>`
          : visT(u, 0, ctx).map(function (t) {
              return html`<button key=${t.id} className="u" onClick=${function () { if (actions.bombard) actions.bombard(u, t); }}>
                Mark ${t.label}
              </button>`;
            })}
      </div>`);
    }
    return out.length ? html`<div>${out}</div>` : null;
  }

  function ckShoot(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'chaosknights' || u.p !== ap || u.name !== 'Knight Abominant') return null;

    var targets24 = visT(u, 24, ctx);
    return html`<div className="step">
      <b>Vortex Terrors (${u.label})</b> <small className="mute">(start of Shooting: 1 visible enemy within 24" takes a Battle-shock test)</small>
      ${u.vortexTurn === curT
        ? html`<div><small className="mute">Already used this turn.</small></div>`
        : targets24.length
          ? targets24.map(function (t) {
              return html`<button key=${'vt_' + t.id} className="u sg" style=${{ fontWeight: 700 }}
                onClick=${function () {
                  var d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  var d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
                  var ldNeed = R.Ldn ? R.Ldn(t, ctx) : 7;
                  var pass = (d1 + d2) >= ldNeed;
                  u.vortexTurn = curT;
                  if (!pass) t.bs = true;
                  forcePanelRefresh(
                    state,
                    ctx,
                    actions,
                    pl(ap) + ' Vortex Terrors (' + u.label + ' \u2192 ' + t.label + ', Ld ' + ldNeed + '+): rolled ' +
                    d1 + '+' + d2 + '=' + (d1 + d2) + (pass ? ' (passed).' : ' \u2192 FAILED! ' + t.label + ' is Battle-shocked (0 OC & Doom +1 to Wound)!')
                  );
                }}>
                \u26a1 Vortex Terrors \u2192 ${t.label}${t.bs ? ' (already BS)' : ''}
              </button>`;
            })
          : html`<div><small className="mute">No visible enemy unit within 24".</small></div>`}
    </div>`;
  }

  function lovShoot(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'votann' || u.p !== ap) return null;

    var sideLov = arm[u.p];
    var ypNow = sideLov.yp || 0;
    var out = [];

    if (hasDet(sideLov, 'Hearthfyre Arsenal') && /Br\u00f4khyr|Ironkin Steeljacks|Arkanyst Evaluator/i.test(u.kw || '')) {
      out.push(html`<div key="lov_opt" className="step">
        <b>Optimal Application (Hearthfyre Arsenal)</b> <small className="mute">(spend 1 YP: re-roll ranged Hit rolls of 1 this phase)</small>
        ${u.optimalTurn === curT
          ? html`<div><small className="ok">\u2714 Active this phase (re-roll Hit 1s).</small></div>`
          : html`<button className="u sg" disabled=${ypNow < 1} onClick=${function () {
              var nextYp = Math.max(0, (sideLov.yp || 0) - 1);
              u.optimalTurn = curT;
              syncArmPatch(state, ctx, u.p, { yp: nextYp, votannStance: nextYp >= 7 ? 'fortify' : 'hostile' });
              forcePanelRefresh(state, ctx, actions, pl(ap) + ' spends 1 YP (Optimal Application): ' + u.label + ' re-rolls ranged Hit rolls of 1!');
            }}>\u26a1 Spend 1 YP (${ypNow} YP): Activate Optimal Application</button>`}
      </div>`);
    }

    if (u.name === 'Arkanyst Evaluator') {
      out.push(html`<div key="lov_rt" className="step">
        <b>Resource Transmutation (${u.label})</b> <small className="mute">(spend 1 YP: ranged weapons gain [Sustained Hits 1] this phase)</small>
        ${u.transmuteTurn === curT
          ? html`<div><small className="ok">\u2714 Active this phase ([Sustained Hits 1]).</small></div>`
          : html`<button className="u sg" disabled=${ypNow < 1} onClick=${function () {
              var nextYp = Math.max(0, (sideLov.yp || 0) - 1);
              u.transmuteTurn = curT;
              syncArmPatch(state, ctx, u.p, { yp: nextYp, votannStance: nextYp >= 7 ? 'fortify' : 'hostile' });
              forcePanelRefresh(state, ctx, actions, pl(ap) + ' spends 1 YP (Resource Transmutation): ' + u.label + ' gains [Sustained Hits 1]!');
            }}>\u26a1 Spend 1 YP (${ypNow} YP): Gain [Sustained Hits 1]</button>`}
      </div>`);
    }

    if (u.name === 'Br\u00f4khyr Thunderkyn') {
      var vis24 = visT(u, 36, ctx);
      if (vis24.length) {
        out.push(html`<div key="lov_bf" className="step">
          <b>Breaching Fire (${u.label})</b> <small className="mute">(strip Benefit of Cover from 1 enemy hit until next Shooting phase)</small>
          ${vis24.map(function (t) {
            var breached = t.breachedUntil != null && curT <= t.breachedUntil;
            return html`<button key=${'bf_' + t.id} className=${'u' + (breached ? ' act' : '')} disabled=${breached}
              onClick=${function () {
                t.breachedUntil = curT + 1;
                forcePanelRefresh(state, ctx, actions, pl(ap) + ' Breaching Fire: ' + t.label + ' loses Benefit of Cover!');
              }}>
              ${breached ? '\u2714 Cover Stripped: ' : 'Strip Cover \u2192 '}${t.label}
            </button>`;
          })}
        </div>`);
      }
    }

    return out.length ? html`<div>${out}</div>` : null;
  }

  function csmCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {}, G = WH.geometry || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || arm[u.p].f !== 'chaosspacemarines') return null;

    var sideCsm = arm[u.p];
    var curT = getTNo(state, ctx);
    var pKey = eKey(state, ctx);
    var units = ctx.units || state.units || [];
    var out = [];

    if (!/Noctilith Crown/i.test(u.name || '')) {
      var curMode = u.pactMode || sideCsm.csmDefaultPact || 'auto';
      var rolledHere = u.pactRolledKey === pKey;
      out.push(html`<div key="csm_dp" className="step" style=${{ borderLeftColor: rolledHere ? 'var(--ink)' : 'var(--ok)' }}>
        <div className="row" style=${{ alignItems: 'center' }}>
          <b>Dark Pact (${u.label})</b>
          ${rolledHere ? html`<small className="ok">\u2714 Tested this phase</small>` : null}
        </div>
        <div className="btns" style=${{ marginTop: '4px' }}>
          ${[['auto', 'Auto'], ['sustained', 'Sustained 1'], ['lethal', 'Lethal Hits'], ['off', 'No Pact']].map(function (pair) {
            return html`<button key=${pair[0]} className=${curMode === pair[0] ? 'go' : ''}
              style=${{ fontSize: '11px', padding: '2px 7px' }}
              onClick=${function () {
                u.pactMode = pair[0];
                forcePanelRefresh(state, ctx, actions, u.label + ' Dark Pact mode \u2192 ' + pair[1] + '.');
              }}>${pair[1]}</button>`;
          })}
        </div>
        ${!rolledHere && curMode !== 'off' ? html`<button className="u sg" style=${{ marginTop: '5px', fontWeight: 700 }}
          onClick=${function () {
            var d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            var d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
            var ldNeed = R.Ldn ? R.Ldn(u, ctx) : 6;
            var tot = d1 + d2;
            var hasIcon = !!((u.spec && u.spec['Chaos Icon'] > 0) || u.name === 'Chosen' ||
              units.some(function (z) {
                return z.p === u.p && z.status === 'placed' &&
                  ((z.name === 'Abaddon the Despoiler' && (z.warmasterAura || sideCsm.abaddonAura) === 'lords') || z.name === 'Noctilith Crown') &&
                  (!R.edU || R.edU(u, z, ctx) <= (z.name === 'Noctilith Crown' ? 9 : 6) + 1e-9);
              }));
            var rerolled = false;
            if (tot < ldNeed && hasIcon) {
              d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
              d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
              tot = d1 + d2;
              rerolled = true;
            }
            var pass = tot >= ldNeed;
            u.pactRolledKey = pKey;
            if (pass) u.pactConfirmedTurn = curT;
            if (pass && tot >= 7 && (u.name === 'Abaddon the Despoiler' || u.ldr === 'Abaddon the Despoiler')) {
              gainCpFallback(u.p, 1, state, ctx, actions);
            }
            var mwLost = 0;
            if (!pass && u.models && u.models.length) {
              var rawMw = R.rx ? R.rx('D3').t : 2;
              if (R.applyDamagePackets11e) {
                var dmgRes = R.applyDamagePackets11e(u.models, [{ dmg: rawMw, isMW: true, cap1: false }], function (tm) {
                  return R.fnpOf ? R.fnpOf(u, true, ctx, { model: tm }) : null;
                });
                mwLost = dmgRes.lostWounds;
                if (dmgRes.models.length) {
                  var nextU = R.rv ? R.rv(u, dmgRes.models) : Object.assign({}, u, { models: dmgRes.models });
                  Object.assign(u, nextU);
                } else {
                  u.models = [];
                  u.status = 'destroyed';
                }
              }
            }
            forcePanelRefresh(
              state,
              ctx,
              actions,
              pl(u.p) + ' Dark Pact (' + u.label + ', Ld ' + ldNeed + '+): rolled ' + d1 + '+' + d2 + '=' + tot +
              (rerolled ? ' (re-rolled!)' : '') +
              (pass ? (' \u2192 PASSED!' + (tot >= 7 && (u.name === 'Abaddon the Despoiler' || u.ldr === 'Abaddon the Despoiler') ? ' (+1 CP Dark Destiny!)' : '')) : (' \u2192 FAILED (' + mwLost + ' MW suffered)!'))
            );
          }}>\u26a1 Roll Dark Pact 2D6 Leadership Test</button>` : null}
      </div>`);
    }

    if (sh && hasU(u, 'Sorcerer in Terminator Armour')) {
      var hexTgts = visT(u, 18, ctx);
      out.push(html`<div key="csm_dh" className="step">
        <b>Death Hex (${u.label})</b> <small className="mute">(pick 1 visible enemy within 18": +1 AP against it this phase)</small>
        ${u.deathHexCast === curT
          ? html`<div><small className="ok">\u2714 Cast this phase.</small></div>`
          : hexTgts.length
            ? hexTgts.map(function (t) {
                return html`<button key=${'dh_' + t.id} className="u sg" onClick=${function () {
                  u.deathHexCast = curT;
                  t.deathHexTurn = curT;
                  forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Death Hex curses ' + t.label + ' (+1 AP against it this phase)!');
                }}>\u26a1 Cast Death Hex \u2192 ${t.label}</button>`;
              })
            : html`<div><small className="mute">No visible enemy within 18".</small></div>`}
      </div>`);
    }

    if (sh && u.name === 'Obliterators' && !u.warpRiftUsed) {
      out.push(html`<div key="csm_ob" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.warpRiftUsed = true;
          u.wps = (u.wps || []).map(function (w) {
            return w.t === 'r' ? Object.assign({}, w, { kw: ((w.kw || '') + ' IND').trim() }) : w;
          });
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' activates Warp Rift Firepower ([Indirect Fire] unlocked)!');
        }}>\u26a1 Warp Rift Firepower (once/battle: gain [Indirect Fire])</button>
      </div>`);
    }

    if (!sh && (u.name === 'Chaos Lord' || u.ldr === 'Chaos Lord') && !u.gloryUsed) {
      out.push(html`<div key="csm_cfg" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.gloryUsed = true;
          u.gloryTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' activates Chance for Glory (+1 A, +1 S, +1 AP & +1 D this phase)!');
        }}>\u26a1 Chance for Glory (once/battle: +1 A, +1 S, +1 AP &amp; +1 D)</button>
      </div>`);
    }

    if (!sh && u.name === 'Possessed' && !u.bloodshedUsed) {
      out.push(html`<div key="csm_ub" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.bloodshedUsed = true;
          u.bloodshedTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' unleashes Unholy Bloodshed ([Devastating Wounds] this phase)!');
        }}>\u26a1 Unholy Bloodshed (once/battle: melee [Devastating Wounds])</button>
      </div>`);
    }

    if (!sh && hasU(u, 'Dark Commune') && !u.darkRitualUsed) {
      out.push(html`<div key="csm_dr" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.darkRitualUsed = true;
          u.darkRitualTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' invokes Dark Ritual (+1 Hit & +1 Wound in melee)!');
        }}>\u26a1 Dark Ritual (once/battle: +1 Hit &amp; +1 Wound in melee)</button>
      </div>`);
    }

    if (!sh && u.name === 'Warp Talons' && u.fought && !(R.eng && R.eng(u, ctx))) {
      out.push(html`<div key="csm_wt" className="btns">
        <button className="u sg" onClick=${function () {
          u.status = 'reserves';
          u.repositioned = true;
          u.models = (u.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); });
          if (actions.setMu) actions.setMu(null);
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Warp Strike \u2014 ' + u.label + ' vanishes back into Strategic Reserves!');
        }}>\u26a1 Warp Strike: Return ${u.label} to Strategic Reserves</button>
      </div>`);
    }

    return out.length ? html`<div>${out}</div>` : null;
  }

  function aeCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || arm[u.p].f !== 'aeldari') return null;

    var curT = getTNo(state, ctx);
    var out = [];

    if (sh && u.name === 'Shroud Runners' && u.shroudMarkTurn !== curT) {
      var vis36 = visT(u, 36, ctx);
      if (vis36.length) {
        out.push(html`<div key="ae_sr" className="step">
          <b>Target Acquisition (${u.label})</b> <small className="mute">(strip Benefit of Cover from 1 visible enemy this phase)</small>
          ${vis36.map(function (t) {
            return html`<button key=${'sr_' + t.id} className="u sg" onClick=${function () {
              u.shroudMarkTurn = curT;
              t.shroudStripTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Target Acquisition strips Benefit of Cover from ' + t.label + '!');
            }}>\u26a1 Strip Cover \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (sh && u.name === 'Death Jester') {
      var djMode = u.jesterMode || 'sustained';
      out.push(html`<div key="ae_dj" className="step">
        <b>Cruel Amusement (${u.label})</b>
        <div className="btns" style=${{ marginTop: '4px' }}>
          ${[['sustained', 'Sustained Hits 3'], ['precision', 'Precision'], ['cover', 'Ignores Cover']].map(function (pair) {
            return html`<button key=${pair[0]} className=${djMode === pair[0] ? 'go' : ''}
              onClick=${function () {
                u.jesterMode = pair[0];
                forcePanelRefresh(state, ctx, actions, u.label + ' Cruel Amusement \u2192 ' + pair[1] + '.');
              }}>${pair[1]}</button>`;
          })}
        </div>
      </div>`);
    }

    if (sh && u.name === 'War Walkers' && u.walkerMarkTurn !== curT) {
      var visWw = visT(u, 36, ctx);
      if (visWw.length) {
        out.push(html`<div key="ae_ww" className="step">
          <b>Scout Vehicle (${u.label})</b> <small className="mute">(mark target hit for +1 AP from friendly Aeldari attacks this phase)</small>
          ${visWw.map(function (t) {
            return html`<button key=${'ww_' + t.id} className="u sg" onClick=${function () {
              u.walkerMarkTurn = curT;
              t.walkerApTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Scout Vehicle (' + u.label + ') marks ' + t.label + ' (+1 AP this phase)!');
            }}>\u26a1 Mark +1 AP \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (hasU(u, 'Lhykhis') && u.lhykhisMarkTurn !== curT) {
      var visLh = visT(u, 12, ctx);
      if (visLh.length) {
        out.push(html`<div key="ae_lh" className="step">
          <b>Whispering Web (${u.label})</b> <small className="mute">(mark enemy hit: friendly Aeldari Critical Hits on 5+ this phase!)</small>
          ${visLh.map(function (t) {
            return html`<button key=${'lh_' + t.id} className="u sg" onClick=${function () {
              u.lhykhisMarkTurn = curT;
              t.lhykhisWebTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Whispering Web (' + u.label + ') snares ' + t.label + ' (5+ Critical Hits this phase)!');
            }}>\u26a1 Whispering Web (5+ Crits) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    return out.length ? html`<div>${out}</div>` : null;
  }

  function gscCombat(u, sh, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    if (!u || !arm[u.p] || arm[u.p].f !== 'gsc') return null;

    var curT = getTNo(state, ctx);
    var out = [];

    if (sh && u.name === 'Achilles Ridgerunners' && u.cfMarkTurn !== curT) {
      var visCf = visT(u, 48, ctx);
      if (visCf.length) {
        out.push(html`<div key="gsc_cf" className="step">
          <b>Crossfire (${u.label})</b> <small className="mute">(mark enemy hit: friendly Genestealer Cults attacks gain +1 AP &amp; Ignore Cover this phase!)</small>
          ${visCf.map(function (t) {
            return html`<button key=${'cf_' + t.id} className="u sg" onClick=${function () {
              u.cfMarkTurn = curT;
              t.crossfireTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Crossfire (' + u.label + ') marks ' + t.label + ' (+1 AP & Ignores Cover this phase)!');
            }}>\u26a1 Apply Crossfire (+1 AP) \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (sh && hasU(u, 'Jackal Alphus') && u.alphusShotTurn !== curT) {
      var visJa = visT(u, 36, ctx);
      if (visJa.length) {
        out.push(html`<div key="gsc_ja" className="step">
          <b>Priority Target (${u.label})</b> <small className="mute">(mark enemy hit: friendly Cult ranged attacks re-roll Hit rolls of 1)</small>
          ${visJa.map(function (t) {
            return html`<button key=${'ja_' + t.id} className="u sg" onClick=${function () {
              u.alphusShotTurn = curT;
              t.alphusMarkTurn = curT;
              forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Priority Target marks ' + t.label + ' (re-roll ranged Hit 1s)!');
            }}>\u26a1 Priority Target \u2192 ${t.label}</button>`;
          })}
        </div>`);
      }
    }

    if (!sh && hasU(u, 'Biophagus') && !u.bioSurgeUsed) {
      out.push(html`<div key="gsc_bio" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.bioSurgeUsed = true;
          u.bioSurgeTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Biological Warfare (' + u.label + ') \u2192 +1 to melee Wound rolls vs Infantry this phase!');
        }}>\u26a1 Biological Warfare (once/battle: +1 melee Wound vs Infantry)</button>
      </div>`);
    }

    if (!sh && hasU(u, 'Acolyte Iconward') && !u.iconwardSurgeUsed) {
      out.push(html`<div key="gsc_ico" className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          u.iconwardSurgeUsed = true;
          u.iconwardSurgeTurn = curT;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': Nexus of Devotion (' + u.label + ') \u2192 4+ Feel No Pain this phase!');
        }}>\u26a1 Nexus of Devotion (once/battle: 4+ Feel No Pain this phase)</button>
      </div>`);
    }

    return out.length ? html`<div>${out}</div>` : null;
  }

  function ggPanel(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {}, R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'tau' || u.p !== ap) return null;
    if (/Kroot/.test(u.kw || '') || u.name === 'Vespid Stingwings') return null;

    var shot = !!u.selectedToShoot || (u.shot || []).length > 0;
    var terrain = normTerrain(ctx), curT = getTNo(state, ctx);
    var obs = units.filter(function (x) {
      var cap = x.name === 'Pathfinder Team' ? 2 : 1;
      if (x.p !== u.p || x.id === u.id || x.status !== 'placed' || !(x.models || []).length) return false;
      if (x.bs || x.selectedToShoot || (x.shot || []).length || x.gd || (x.obsCount || 0) >= cap) return false;
      if (/Kroot/.test(x.kw || '') || x.name === 'Vespid Stingwings') return false;
      if (R.eng && R.eng(x, ctx) && !/Vehicle|Monster/i.test(x.kw || '')) return false;
      return true;
    });

    var gsel = state.gsel || {};
    var selectedObs = obs.find(function (x) { return x.id === gsel.o; }) || null;
    var en = units.filter(function (x) {
      if (x.p === u.p || x.status !== 'placed' || !(x.models || []).length) return false;
      return !selectedObs || !G.los || G.los(selectedObs, x, curT, terrain);
    });
    var chosenTgtValid = !!(gsel.t && en.some(function (x) { return x.id === gsel.t; }));

    if (u.gd) {
      var o = units.find(function (z) { return z.id === u.gd.obs; });
      var tg = units.find(function (z) { return z.id === u.gd.tgt; });
      return html`<div className="step">
        <b>For the Greater Good</b><br/>
        ${u.label} is Guided. Observer: ${o ? o.label : '?'}. Spotted: ${tg && (tg.models || []).length ? tg.label : '(destroyed)'}.<br/>
        <small className="mute">
          +1 to Hit against the Spotted unit, -1 against any other.${o && /Markerlight/.test(o.kw || '') ? ' Cover is ignored (Markerlight Observer).' : ''}${o && o.name === 'Stealth Battlesuits' ? ' Wound rolls of 1 are re-rolled (Forward Observers).' : ''}
        </small>
      </div>`;
    }
    if (shot) return html`<small className="mute">For the Greater Good must be chosen before the unit shoots.</small>`;

    return html`<div className="step">
      <b>For the Greater Good</b> <small className="mute">(optional, before ${u.label} shoots)</small>
      <label>Observer
        <select value=${gsel.o || ''} onChange=${function (e) {
          if (actions.setGsel) actions.setGsel({ o: e.target.value, t: '' });
        }}>
          <option value="">(choose a friendly unshocked unit that has not shot)</option>
          ${obs.map(function (x) {
            return html`<option key=${x.id} value=${x.id}>${x.label}${/Markerlight/.test(x.kw || '') ? ' (Markerlight)' : ''}${x.name === 'Pathfinder Team' ? ' (' + (2 - (x.obsCount || 0)) + ' left)' : ''}</option>`;
          })}
        </select>
      </label>
      <label>Spotted target${selectedObs ? ' (visible to ' + selectedObs.label + ')' : ''}
        <select value=${chosenTgtValid ? gsel.t : ''} disabled=${!selectedObs} onChange=${function (e) {
          if (actions.setGsel) actions.setGsel(Object.assign({}, gsel, { t: e.target.value }));
        }}>
          <option value="">${selectedObs ? (en.length ? '(choose a visible enemy unit)' : '(Observer has no Line of Sight to any enemy)') : '(pick an Observer first)'}</option>
          ${en.map(function (x) { return html`<option key=${x.id} value=${x.id}>${x.label}</option>`; })}
        </select>
      </label>
      <div className="btns">
        <button className="go" disabled=${!selectedObs || !chosenTgtValid}
          onClick=${function () { if (actions.guideUnit) actions.guideUnit(u, gsel.o, gsel.t); }}>
          Guide ${u.label}
        </button>
      </div>
    </div>`;
  }

  function epBtn(u, w, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    if (!arm[u.p] || arm[u.p].f !== 'tau' || !hasDet(arm[u.p], 'Experimental Prototype Cadre') ||
        !/Vehicle|Battlesuit/.test(u.kw || '') || u.selectedToShoot || (u.shot || []).indexOf(w.n) >= 0) {
      return null;
    }
    var used = units.find(function (x) { return x.p === u.p && x.ep; });
    if (used) {
      return used.id === u.id && used.ep === w.n
        ? html` <small className="ok">[Devastating Wounds] active this phase</small>`
        : null;
    }
    return html` <button onClick=${function () { if (actions.grantPrototypeDW) actions.grantPrototypeDW(u, w); }}>
      Prototype: give [Devastating Wounds] (once per phase)
    </button>`;
  }

  function meleeSteps(u, whyFStr, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var ws = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'm'; });
    var wfmtFn = R.wfmt || function (w) { return w.n; };

    if (whyFStr) {
      return html`<p><small>${whyFStr}${u.fw ? ' (used ' + u.fw.replace(/^(bg|ld)/, '') + ')' : ''}</small></p>`;
    }
    var stFight = computeStratOptions(state, ctx);
    var canEcHere = (stFight.ecOpts || []).some(function (z) { return z.id === u.id; });
    var ecInlineCost = canEcHere ? stFight.costOf(u.p, u.id, 1, 'ec') : 1;
    if (!u.pi) {
      if (state.pin && state.pin.uid === u.id) {
        var pLim = (R.wePileLimit && R.wePileLimit(u, ctx)) || 3;
        return html`<div className="step">
          <b>Step 1: Pile In</b><br/>
          Each model may move up to ${pLim} Units${pLim === 6 ? ' (Rage-fuelled Invigoration)' : ''} toward its closest enemy model; a model already in Engagement Range may instead slide up to 1 Unit sideways and stay in Engagement Range. Drag models on the board (dashed circles show the ${pLim} Unit limit) or use Auto.
          <div className="btns">
            <button onClick=${function () { if (actions.autoPile) actions.autoPile(); }}>Auto Pile In</button>
            <button onClick=${function () {
              if (actions.putPile) actions.putPile(state.pin.start);
              if (actions.setBadB) actions.setBadB([]);
              if (actions.setMsg) actions.setMsg('');
            }}>Reset</button>
            <button className="go" onClick=${function () { if (actions.finishPile) actions.finishPile(); }}>Finish Pile In</button>
          </div>
          ${canEcHere ? html`<button className="u sg" style=${{ marginTop: '6px', fontWeight: 700 }}
            onClick=${function () {
              markWeDpDiscountIfUsed(u, state, ctx);
              if (actions.useEpicChallenge) actions.useEpicChallenge(u, ecInlineCost);
            }}>⚡ Epic Challenge (${ecInlineCost} CP): Character melee gains [PRECISION]</button>` : null}
        </div>`;
      }
      var isOverrun = R.fightType11e && R.fightType11e(u, ctx) === 'overrun';
      var canReachOverrun = !isOverrun || (R.canUnitFightNow11e ? R.canUnitFightNow11e(u, ctx) : true);
      return html`<div className="btns">
        ${canReachOverrun ? html`<button className="u" onClick=${function () { if (actions.selFight) actions.selFight(u, ''); }}>${isOverrun ? 'Start Overrun Pile In (12.06)' : 'Start Pile In'}</button>` : null}
        ${isOverrun ? html`<button onClick=${function () { if (actions.passOverrunFight) actions.passOverrunFight(u); }}>Pass Overrun Fight</button>` : null}
      </div>`;
    }

    var grp = function (o) {
      return ws.filter(function (z) { return R.usable(z) && (z.own || 'bg') === o; });
    };
    var gs = ['bg'].concat(u.ldr ? ['ld'] : []).filter(function (o) { return grp(o).length > 0; });
    var cnt = function (z) {
      return (u.models || []).filter(function (m) {
        return R.armed(u, m) && (!z.own || !!m.ld === (z.own === 'ld')) &&
          (!z.tag || !m.wpn || m.wpn.indexOf(z.tag) >= 0);
      }).length;
    };

    return html`<div>
      ${canEcHere ? html`<button className="u sg" style=${{ marginBottom: '6px', fontWeight: 700 }}
        onClick=${function () {
          markWeDpDiscountIfUsed(u, state, ctx);
          if (actions.useEpicChallenge) actions.useEpicChallenge(u, ecInlineCost);
        }}>⚡ Epic Challenge (${ecInlineCost} CP): Character melee gains [PRECISION]</button>` : null}
      <div className="step">
        <b>Step 2: Melee weapons</b> <small className="mute">(each weapon profile rolls for the surviving models that carry it, one after the other)</small>
        ${gs.map(function (o) {
          return html`<div key=${o}>
            <small className="mute">${o === 'ld' ? 'Leader: ' + u.ldr : u.ldr ? 'Bodyguard' : 'Unit'}</small>
            ${grp(o).map(function (z) {
              return html`<div key=${o + z.n}><b>${z.n}</b> <small className="mute">\u00d7${cnt(z)} models, ${wfmtFn(z)}</small></div>`;
            })}
          </div>`;
        })}
      </div>
      ${gs.length ? html`<div className="step">
        <b>Step 3: Pick a target</b> <small className="mute">(or click an engaged enemy directly on the board)</small>
        ${(R.engU ? R.engU(u, ctx) : []).map(function (x) {
          return html`<button key=${x.id} className="u" onClick=${function () {
            if (actions.startMeleeCombat) {
              actions.startMeleeCombat(u, x);
              return;
            }
            if (actions.setMsg) actions.setMsg('');
            var rawW = gs.reduce(function (acc, o) { return acc.concat(grp(o)); }, []);
            var cl = rawW.map(function (w, idx) {
              var addPrec = u.ec && (u.ldr ? w.own === 'ld' && /Character/.test(u.ldk || '') : /Character/.test(u.kw || ''));
              return {
                kind: 'melee',
                uid: u.id,
                w: addPrec ? Object.assign({}, w, { kw: (w.kw || '') + ' PREC' }) : w,
                tid: x.id,
                by: u.p,
                salvoIdx: idx,
                salvoTotal: rawW.length
              };
            });
            var ok = cl.filter(function (c) {
              var atk = R.calcAtk ? R.calcAtk(c, ctx) : null;
              return atk && atk.models && atk.models.length;
            });
            var ch = R.chain(ok.length ? ok : cl);
            if (actions.setQa) actions.setQa(ch[1] || null);
            if (actions.setCb) actions.setCb(ch[0]);
          }}>Fight ${x.label}</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function combatPanel(kind, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var fs = getFightState(state, ctx);
    var sh = kind === 'shoot';
    var plIdx = sh ? ap : fs.fp;
    var mvUnit = units.find(function (x) { return x.id === state.mu; });
    var u = mvUnit && mvUnit.p === plIdx ? mvUnit : null;
    var t = sh ? 'r' : 'm';
    var wfmtFn = R.wfmt || function (w) { return w.n; };

    var list = units.filter(function (x) {
      return x.p === plIdx && x.status === 'placed' &&
        (R.WPof ? R.WPof(x, ctx) : []).some(function (w) { return w.t === t && R.usable(w); });
    });

    var whyF = function (x) {
      if (x.fought) return 'already fought';
      if (units.some(function (z) { return z.cof && !z.fought && z.id !== x.id; })) return 'Counter-Offensive: another unit fights next';
      if (!R.engU(x, ctx).length) return 'not In Combat';
      if (fs.fbq.length && !fs.fbq.some(function (z) { return z.id === x.id; }) && !x.cof) {
        return x.p === ap ? 'The opponent fights back first' : 'Only the units engaged with the last attacker fight back now';
      }
      if (fs.ff && !fst(x, state, ctx) && !x.cof) return 'Fights First: only units with Fights First may fight now';
      return '';
    };
    var why = function (x) {
      if (!sh) return whyF(x);
      if (x.seededSpores) return 'seeded Spore Mines';
      var keepShWhy = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(x, ctx) : (x.kt === 'con');
      if (x.cl && !keepShWhy) return 'cleansed objective';
      if (x.plundered && !keepShWhy) return 'plundered terrain';
      if (x.selectedToShoot) return '\u2714 shot this phase';
      return R.cant ? R.cant(x, null, ctx) : '';
    };

    var shootPlan = state.shootPlan || {};
    var activeWpn = state.activeWpn || null;

    var renderShootingDeclaration = function () {
      if (!sh || !u || state.sporeSeed) return null;
      if ((u.cl || u.plundered) && !(R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : u.kt === 'con')) {
        return html`<p className="mute">${u.label} performed an Objective Action this phase and cannot shoot.</p>`;
      }
      if (u.selectedToShoot) {
        return html`<div className="step"><b className="ok">\u2714 ${u.label} has resolved all declared shooting this phase.</b></div>`;
      }
      var uBlk = R.cant ? R.cant(u, null, ctx) : '';
      if (uBlk) return html`<p className="mute">${u.label}: ${uBlk}.</p>`;

      var rWs = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'r'; });
      var wRows = rWs.map(function (w) {
        var blk = (R.cant ? R.cant(u, w, ctx) : '') || ((u.shot || []).indexOf(w.n) >= 0 ? '\u2714 Fired this phase' : '');
        var ts = R.usable(w) && !blk ? cachedShootTargets(u, w, state, ctx) : [];
        return { w: w, blk: blk, ts: ts, fireable: R.usable(w) && !blk && ts.length > 0 };
      });
      var fireableRows = wRows.filter(function (r) { return r.fireable; });

      var targetMap = {};
      var allTargets = [];
      fireableRows.forEach(function (row) {
        row.ts.forEach(function (x) {
          if (!targetMap[x.t.id]) {
            targetMap[x.t.id] = { t: x.t, d: x.d, wpns: [] };
            allTargets.push(targetMap[x.t.id]);
          } else if (x.d < targetMap[x.t.id].d) {
            targetMap[x.t.id].d = x.d;
          }
          targetMap[x.t.id].wpns.push(row.w.n);
        });
      });

      var declaredCount = fireableRows.filter(function (row) {
        var tid = shootPlan[row.w.n];
        return tid && row.ts.some(function (x) { return x.t.id === tid; });
      }).length;
      var unassignedCount = fireableRows.length - declaredCount;

      return html`<div className="step" style=${{ marginTop: '8px' }}>
        <b>Declare Shooting Targets (${u.label})</b><br/>
        <small className="mute">
          11e Simultaneous Declaration (04.01\u201304.02): assign targets for all ranged weapons you wish to fire before rolling any dice. You can also click an enemy unit directly on the board (amber rings).
        </small>

        ${allTargets.length ? html`<div style=${{ marginTop: '6px' }}>
          <small className="sans" style=${{ fontWeight: 700 }}>Quick-Aim All In-Range Weapons:</small>
          ${allTargets.map(function (entry) {
            var allAimedHere = entry.wpns.every(function (wn) { return shootPlan[wn] === entry.t.id; });
            return html`<button key=${'all_' + entry.t.id} className=${'u' + (allAimedHere ? ' act' : '')}
              onClick=${function () {
                if (actions.setShootPlan) {
                  actions.setShootPlan(function (prev) {
                    var next = Object.assign({}, prev || {});
                    if (allAimedHere) {
                      entry.wpns.forEach(function (wn) { delete next[wn]; });
                    } else {
                      entry.wpns.forEach(function (wn) { next[wn] = entry.t.id; });
                    }
                    return next;
                  });
                }
                if (actions.setActiveWpn) actions.setActiveWpn(null);
                if (actions.setMsg) actions.setMsg('');
              }}>
              ${allAimedHere ? '\u2714 ' : ''}All Weapons (${entry.wpns.length}/${fireableRows.length}) \u2192 ${entry.t.label} (${entry.d.toFixed(1)}")
            </button>`;
          })}
        </div>` : null}

        ${wRows.map(function (row) {
          var w = row.w;
          var chosenTid = shootPlan[w.n] || '';
          var isFocused = activeWpn === w.n;
          return html`<div key=${w.n} style=${{ margin: '8px 0', paddingTop: '6px', borderTop: '1px solid rgba(128,128,128,0.25)' }}>
            <div className="row" style=${{ alignItems: 'center' }}>
              <span><b>${w.n}</b> <small className="mute">${wfmtFn(w)}</small>${epBtn(u, w, params)}</span>
              ${fireableRows.length > 1 && row.fireable ? html`<button className=${isFocused ? 'go' : ''}
                style=${{ fontSize: '11px', padding: '1px 6px' }}
                onClick=${function () {
                  if (actions.setActiveWpn) actions.setActiveWpn(isFocused ? null : w.n);
                }}>
                ${isFocused ? 'Click enemy on board\u2026' : 'Aim on board'}
              </button>` : null}
            </div>
            ${!R.usable(w)
              ? html`<small className="bad">Profile incomplete in the project files: cannot be used.</small>`
              : row.blk
                ? html`<small>${row.blk}</small>`
                : row.ts.length
                  ? row.ts.map(function (x) {
                      var picked = chosenTid === x.t.id;
                      return html`<button key=${x.t.id} className=${'u' + (picked ? ' act' : '')}
                        onClick=${function () {
                          if (actions.setShootPlan) {
                            actions.setShootPlan(function (prev) {
                              var next = Object.assign({}, prev || {});
                              if (next[w.n] === x.t.id) delete next[w.n];
                              else next[w.n] = x.t.id;
                              return next;
                            });
                          }
                          if (actions.setActiveWpn) actions.setActiveWpn(null);
                          if (actions.setMsg) actions.setMsg('');
                        }}>
                        ${picked ? '\u2714 Target: ' : 'Target: '}${x.t.label} (${x.d.toFixed(1)} Units)
                      </button>`;
                    })
                  : html`<small className="mute">No valid target in range / Line of Sight.</small>`}
          </div>`;
        })}

        ${fireableRows.length ? html`<div style=${{ marginTop: '8px' }}>
          <div className="btns">
            <button className="go" disabled=${declaredCount === 0}
              onClick=${function () { if (actions.fireDeclaredSalvo) actions.fireDeclaredSalvo(u); }}>
              Roll Declared Attacks (${declaredCount}/${fireableRows.length} weapon${fireableRows.length > 1 ? 's' : ''})
            </button>
            ${declaredCount > 0 ? html`<button onClick=${function () {
              if (actions.setShootPlan) actions.setShootPlan({});
              if (actions.setActiveWpn) actions.setActiveWpn(null);
            }}>Clear Targets</button>` : null}
          </div>
          ${declaredCount > 0 && unassignedCount > 0 ? html`<small className="bad" style=${{ display: 'block', marginTop: '4px' }}>
            Note: ${unassignedCount} eligible weapon${unassignedCount > 1 ? 's have' : ' has'} no target assigned and will not fire if you roll now.
          </small>` : null}
        </div>` : html`<p className="mute" style=${{ marginTop: '6px' }}>No ranged weapon on ${u.label} has a valid target.</p>`}
      </div>`;
    };

    return html`<div>
      ${!sh ? html`<div className="sans" style=${{ fontWeight: 700, fontSize: '12px', marginBottom: '4px' }}>
        ${fs.ff ? 'Fights First Step' : 'Normal Combat Step'} · ${tag(plIdx)}
      </div>` : null}
      ${!sh && !fs.fe(0).length && !fs.fe(1).length
        ? html`<p className="mute" style=${{ marginTop: 0 }}>No unit can fight. Press <b>Next Phase</b> above.</p>`
        : !u && !state.sporeSeed
          ? html`<p className="mute" style=${{ marginTop: 0 }}>
              ${sh
                ? 'Select a green (ready) unit in the Units list (left) or click it on the map to declare ranged targets.'
                : 'Select an engaged unit in the Units list (left) or click it on the map to Pile In & Fight.'}
            </p>`
          : null}
      ${u ? html`<div className="sans" style=${{ fontWeight: 700, marginBottom: '4px' }}>
        ${u.label} <small className="mute" style=${{ fontWeight: 400 }}>(${why(u) || 'ready'})</small>
      </div>` : null}

      ${sh ? secondaryActionsBox(params) : null}
      ${sh && u ? cleanseBtn(u, params) : null}
      ${sh && u ? plunderBtn(u, params) : null}
      ${sh && state.sporeSeed ? html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)' }}>
        <b>Seed Spore Mines</b><br/>
        Placed ${(state.sporeSeed.pts || []).length} of ${state.sporeSeed.count} Spore Mine(s). Click anywhere within 48" and &gt;8" from enemies, or press Auto-place.
        <div className="btns">
          <button className="go" onClick=${function () { if (actions.autoSporeSeed) actions.autoSporeSeed(); }}>Auto-place</button>
          <button onClick=${function () { if (actions.cancelSporeSeed) actions.cancelSporeSeed(); }}>Cancel</button>
        </div>
      </div>` : null}
      ${sh && !state.sporeSeed && u && /^(Biovores|Sporocyst)$/.test(u.name || '') && R.eligibleSporeSeeders11e && R.eligibleSporeSeeders11e(ap, ctx).some(function (z) { return z.id === u.id; }) ? html`<div className="step">
        <b>Seed Spore Mines (${u.label})</b> <small className="mute">(once per phase instead of shooting: deploy ${R.sporeSeedCount11e ? R.sporeSeedCount11e(u) : 1} Spore Mine(s) within 48" &amp; &gt;8" from enemies)</small>
        <div className="btns">
          <button className="go" onClick=${function () { if (actions.startSporeSeed) actions.startSporeSeed(u); }}>
            Place Spore Mines on Board
          </button>
          <button onClick=${function () { if (actions.autoSporeSeed) actions.autoSporeSeed(u); }}>
            Auto-Seed Spore Mines
          </button>
        </div>
      </div>` : null}
      ${sh && u && u.name === 'Gargoyles' && (u.shot || []).length > 0 && !u.wingedSwarmMoved && !(R.eng && R.eng(u, ctx)) ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.gargoyleSwarmMove) actions.gargoyleSwarmMove(u); }}>
          Winged Swarm (6" shoot-and-move, cannot Charge)
        </button>
      </div>` : null}
      ${!sh && u && u.name === 'Winged Hive Tyrant' && u.whtParox !== getTNo(state, ctx) ? (function () {
        var in12Parox = units.filter(function (et) {
          return et.p !== u.p && et.status === 'placed' && (et.models || []).length && R.edU && R.edU(u, et, ctx) <= 12 + 1e-9;
        });
        return in12Parox.length ? html`<div className="step">
          <b>Paroxysm (${u.label})</b> <small className="mute">(pick 1 enemy within 12": -1 melee Attack, min 1, this Fight Phase)</small>
          ${in12Parox.map(function (et) {
            return html`<button key=${'px_' + et.id} className="u"
              onClick=${function () { if (actions.paroxysmAct) actions.paroxysmAct(u, et); }}>
              Paroxysm \u2192 ${et.label}
            </button>`;
          })}
        </div>` : null;
      })() : null}
      ${!sh && u && u.name === 'Tyranid Warriors with Melee Bio-weapons' ? html`<div className="step">
        <b>Adaptive Instincts (${u.label})</b>
        <div className="btns" style=${{ marginTop: '4px' }}>
          <button className=${u.warriorStance !== 'preservation' ? 'go' : ''}
            onClick=${function () { if (actions.setWarriorStance) actions.setWarriorStance(u, 'aggression'); }}>
            Aggression (re-roll melee Hit 1s)
          </button>
          <button className=${u.warriorStance === 'preservation' ? 'go' : ''}
            onClick=${function () { if (actions.setWarriorStance) actions.setWarriorStance(u, 'preservation'); }}>
            Preservation (re-roll melee Save 1s)
          </button>
        </div>
      </div>` : null}
      ${!sh && u && u.name === 'The Red Terror' && u.fought && !(R.eng && R.eng(u, ctx)) ? html`<div className="btns">
        <button onClick=${function () { if (actions.burrowPickup) actions.burrowPickup(u); }}>
          Subterranean Hunter: Burrow into Strategic Reserves
        </button>
      </div>` : null}
      ${sh && u && u.name === 'Riptide Battlesuit' && !u.novaUsed && !u.selectedToShoot ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.novaAct) actions.novaAct(u); }}>
          Nova Charge (once per battle: Devastating Wounds this turn)
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Lelith Hesperax' || u.ldr === 'Lelith Hesperax') && !u.thrillUsed ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.thrillAct) actions.thrillAct(u); }}>
          Thrilling Spectacle (once per battle: 3++ Invuln, A12 & AP -4)
        </button>
      </div>` : null}
      ${sh && u && u.name === 'Interceptor Squad' && (u.shot || []).length > 0 && !u.gkIntMoved && !(R.eng && R.eng(u, ctx)) ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.gkInterceptMove) actions.gkInterceptMove(u); }}>
          ${hasDet((ctx.arm || state.arm || [])[u.p], 'Immaterial Interdiction')
            ? 'Echojump (D6+1" move, keeps Charge!)'
            : 'Personal Teleporters (6" shoot-and-move, no Charge)'}
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Grand Master' || u.ldr === 'Grand Master') && !u.gkMightUsed ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.gkMightAct) actions.gkMightAct(u); }}>
          Might of Titan (once per battle: +3 Attacks &amp; +3 Strength this phase)
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Slaughterbound' || u.ldr === 'Slaughterbound') && !u.possessedLordUsed ? html`<div className="btns">
        <button className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
          var ctNow = getTNo(state, ctx);
          u.possessedLordUsed = true;
          u.possessedLordTurn = ctNow;
          forcePanelRefresh(state, ctx, actions, pl(u.p) + ': ' + u.label + ' unleashes Possessed Lord (+3 Attacks & [Devastating Wounds] this phase)!');
        }}>
          ⚡ Possessed Lord (once per battle: +3 Attacks &amp; [Devastating Wounds] this phase)
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Grand Master Voldus' || u.ldr === 'Grand Master Voldus') && u.gkHammerTurn !== getTNo(state, ctx) && (R.engU ? R.engU(u, ctx).length > 0 : false) ? html`<div className="step">
        <b>Hammer Aflame (Grand Master Voldus)</b> <small className="mute">(once per Fight phase: 1D6 \u2192 2\u20133: 1 MW, 4\u20135: D3 MW, 6: D3+3 MW)</small>
        ${(R.engU ? R.engU(u, ctx) : []).map(function (et) {
          return html`<button key=${'hf' + et.id} className="u"
            onClick=${function () { if (actions.gkHammerAct) actions.gkHammerAct(u, et); }}>
            Hammer Aflame \u2192 ${et.label}
          </button>`;
        })}
      </div>` : null}
      ${!sh ? aerO(params) : null}
      ${sh ? reconPanel(params) : null}
      ${sh && u && !u.selectedToShoot ? dgShoot(u, params) : null}
      ${sh && u && !u.selectedToShoot ? ckShoot(u, params) : null}
      ${sh && u && !u.selectedToShoot ? lovShoot(u, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? csmCombat(u, sh, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? aeCombat(u, sh, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? gscCombat(u, sh, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? smCombat(u, sh, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? tsCombat(u, sh, params) : null}
      ${u && (sh ? !u.selectedToShoot : true) ? ecCombat(u, sh, params) : null}
      ${sh && u && !u.selectedToShoot ? ggPanel(u, params) : null}
      ${!sh && u ? meleeSteps(u, whyF(u), params) : null}
      ${renderShootingDeclaration()}
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 5. Charge, Consolidate, Allocation, End of Turn, AI & Deployment Sidebars ---- */

  function chargePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var cgFlow = state.cgFlow || null;
    var activeP = cgFlow && cgFlow.p != null ? cgFlow.p : ap;
    var ms = Array.isArray(state.ms) ? state.ms : [];

    /* ---- Stage 2: Post-Roll Charge Target Selection (11.04 BEFORE MOVING) ---- */
    if (cgFlow && cgFlow.stage === 'targets') {
      var chgU = units.find(function (x) { return x.id === cgFlow.uid; });
      if (chgU) {
        var eligSet = new Set(cgFlow.eligibleTids || []);
        var pickedTids = Array.isArray(cgFlow.tids) ? cgFlow.tids : [];
        var near12 = (cgFlow.enemyIds12 || [])
          .map(function (tid) {
            var tu = units.find(function (z) { return z.id === tid && z.status === 'placed'; });
            if (!tu) return null;
            return { t: tu, d: R.edU ? R.edU(chgU, tu, ctx) : 0, ok: eligSet.has(tid) };
          })
          .filter(Boolean)
          .sort(function (a, b) { return a.d - b.d; });

        var rInfo = cgFlow.res || {};
        var cpChg = (ctx.cp || state.cp || [0, 0])[activeP] || 0;
        var rrCostChg = R.stratCost11e ? R.stratCost11e(activeP, chgU.id, 1, ctx, 'rr') : 1;
        var canCpRrChg = !rInfo.rr && !(state.ai && activeP === 1) && cpChg >= rrCostChg && (R.canS ? R.canS(activeP, 'rr', chgU.id, ctx) : true);
        var uHooksChg = R.getFactionHooks && ctx.arm && ctx.arm[activeP] ? R.getFactionHooks(ctx.arm[activeP].f) : null;
        var canFreeRrChg = !rInfo.freeRr && !(state.ai && activeP === 1) && (
          chgU.ldr === 'Blade Champion' ||
          chgU.name === 'Chaos Terminators' ||
          chgU.name === 'War Dog Karnivore' ||
          (chgU.bondsmanRound === getBT(state, ctx).round && chgU.bondsmanType === 'gallant') ||
          (ctx.arm && ctx.arm[activeP] && ctx.arm[activeP].f === 'votann' && lovStanceOf(ctx.arm[activeP]) === 'hostile') ||
          (uHooksChg && typeof uHooksChg.canChargeReroll === 'function' && uHooksChg.canChargeReroll(chgU, ctx))
        );
        return html`<div>
          <h2>${cgFlow.heroicMode ? 'Heroic Intervention' : 'Charge Phase'} ${tag(activeP)}</h2>
          <div className="step" style=${{ borderLeft: '3px solid var(--ok)' }}>
            <b>Step 2 of 3 \u2014 Select Charge Targets (${chgU.label})</b><br/>
            <div style=${{ margin: '4px 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px' }}>
              ${rInfo.a != null ? html`<span className="chip"
                title=${canCpRrChg ? 'Click to Command Re-Roll 2D6 (' + rrCostChg + ' CP)' : ''}
                style=${{ cursor: canCpRrChg ? 'pointer' : 'default', fontWeight: 700 }}
                onClick=${function () { if (canCpRrChg) execRerollCharge11e(chgU, cgFlow, false, rrCostChg, state, ctx, actions); }}>${rInfo.a}</span><span className="chip"
                title=${canCpRrChg ? 'Click to Command Re-Roll 2D6 (' + rrCostChg + ' CP)' : ''}
                style=${{ cursor: canCpRrChg ? 'pointer' : 'default', fontWeight: 700 }}
                onClick=${function () { if (canCpRrChg) execRerollCharge11e(chgU, cgFlow, false, rrCostChg, state, ctx, actions); }}>${rInfo.b}</span> ` : null}
              <b>Maximum Distance: ${cgFlow.maxDist}"</b>
              ${cgFlow.sky ? html` <small className="ok">(Taking to the Skies)</small>` : null}
            </div>
            ${(canFreeRrChg || canCpRrChg) ? html`<div className="btns" style=${{ margin: '4px 0 6px' }}>
              ${canFreeRrChg ? html`<button className="u sg" style=${{ fontWeight: 700 }}
                onClick=${function () { execRerollCharge11e(chgU, cgFlow, true, 0, state, ctx, actions); }}>
                ⚡ Free Charge Re-Roll (2D6, 0 CP)
              </button>` : null}
              ${canCpRrChg ? html`<button className="u sg" style=${{ fontWeight: 700 }}
                onClick=${function () { execRerollCharge11e(chgU, cgFlow, false, rrCostChg, state, ctx, actions); }}>
                ⚡ Command Re-Roll 2D6 (${rrCostChg} CP)
              </button>` : null}
            </div>` : null}
            <small className="mute">
              11e Rule (11.04): select 1 or more enemy units within ${cgFlow.maxDist}" base-to-base (click on the board or check below). Your unit must end engaged (within 2") with every selected target.
            </small>

            <div style=${{ marginTop: '8px' }}>
              ${near12.map(function (item) {
                var checked = pickedTids.indexOf(item.t.id) >= 0;
                return html`<label key=${item.t.id} style=${{ opacity: item.ok ? 1 : 0.55, marginTop: '4px' }}>
                  <input type="checkbox" checked=${checked} disabled=${!item.ok}
                    onChange=${function () { if (actions.toggleChargeTarget11e) actions.toggleChargeTarget11e(item.t.id); }}/>
                  ${' '}<b>${item.t.label}</b>
                  <small className=${item.ok ? 'ok' : 'mute'}>
                    ${' '}(${item.d.toFixed(1)}"${item.ok ? ' \u2014 in range' : ' \u2014 needed ' + Math.ceil(item.d) + '+'})
                  </small>
                </label>`;
              })}
            </div>

            <div className="btns" style=${{ marginTop: '8px' }}>
              <button className="go" disabled=${!pickedTids.length}
                onClick=${function () { if (actions.confirmChargeTargets11e) actions.confirmChargeTargets11e(); }}>
                Lock Targets &amp; Move Models (${pickedTids.length})
              </button>
              <button onClick=${function () { if (actions.declineCharge11e) actions.declineCharge11e(); }}>
                Do Not Charge (Stay Put)
              </button>
            </div>
          </div>
          ${noteEl(state)}
        </div>`;
      }
    }

    /* ---- Stage 3: Model-by-Model Charge Move (03.01 & 11.04 WHILE/AFTER MOVING) ---- */
    if (cgFlow && cgFlow.stage === 'move') {
      var mvCharger = units.find(function (x) { return x.id === cgFlow.uid; });
      if (mvCharger) {
        var placedModels = (mvCharger.models || []).filter(function (m) { return m.placed !== false; });
        var movedSet = new Set(cgFlow.movedIds || []);
        var targetUnits = (cgFlow.tids || [])
          .map(function (id) { return units.find(function (z) { return z.id === id; }); })
          .filter(Boolean);
        var cohOk = G.coh ? G.coh(placedModels).ok : true;
        var allTargetsEng = targetUnits.every(function (tu) {
          return placedModels.some(function (pm) {
            return (tu.models || []).some(function (tm) { return tm.placed !== false && G.inER && G.inER(pm, tm); });
          });
        });

        return html`<div>
          <h2>${cgFlow.heroicMode ? 'Heroic Intervention' : 'Charge Move'} ${tag(activeP)}</h2>
          <div className="step" style=${{ borderLeft: '3px solid var(--ok)' }}>
            <b>Step 3 of 3 \u2014 Move Models One at a Time (${mvCharger.label})</b><br/>
            <span className="sans" style=${{ fontSize: '12px' }}>
              Max Distance: <b>${cgFlow.maxDist}"</b>${cgFlow.sky ? ' (Taking to the Skies)' : ''} \u00b7
              Moved: <b>${movedSet.size}/${placedModels.length}</b> \u00b7
              <span className=${cohOk ? 'ok' : 'bad'}>${cohOk ? '\u2714 Coherent' : '\u26a0 Check Coherency'}</span>
            </span>
            <p className="mute" style=${{ margin: '5px 0' }}>
              Drag one model at a time on the board up to ${cgFlow.maxDist}". Each model must end closer to a Charge Target, within <b>1"</b> if possible (inner green ring), or within <b>2"</b> Engagement Range (outer amber ring) if 1" is unreachable, and outside 2" of unselected enemies.
            </p>

            <div style=${{ marginBottom: '6px' }}>
              <small className="sans" style=${{ fontWeight: 700 }}>Selected Charge Targets:</small>
              ${targetUnits.map(function (tu) {
                var isEng = placedModels.some(function (pm) {
                  return (tu.models || []).some(function (tm) { return tm.placed !== false && G.inER && G.inER(pm, tm); });
                });
                return html`<div key=${tu.id} className=${isEng ? 'ok' : 'mute'} style=${{ fontSize: '12px' }}>
                  ${isEng ? '\u2714 Engaged: ' : '\u25cb Needs model within 2": '}<b>${tu.label}</b>
                </div>`;
              })}
            </div>

            <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '4px', margin: '6px 0' }}>
              ${placedModels.map(function (m) {
                var isAct = ms.indexOf(m.id) >= 0;
                var isMvd = movedSet.has(m.id);
                var sPt = (cgFlow.start && cgFlow.start[m.id]) || m;
                var distM = Math.hypot(m.x - sPt.x, m.y - sPt.y);
                return html`<button key=${m.id}
                  className=${isAct ? 'go' : ''}
                  style=${{ fontSize: '11px', padding: '2px 6px', opacity: isMvd && !isAct ? 0.85 : 1 }}
                  disabled=${!!cgFlow.autoStepping}
                  onClick=${function () { if (actions.pickIds) actions.pickIds([m.id], mvCharger.id); }}>
                  ${isMvd ? '\u2714 ' : ''}${m.n}${distM > 0.05 ? ' (' + distM.toFixed(1) + '")' : ''}
                </button>`;
              })}
            </div>

            <div className="btns" style=${{ marginTop: '8px' }}>
              <button className="go" disabled=${!!cgFlow.autoStepping || !allTargetsEng || !cohOk}
                onClick=${function () { if (actions.finishChargeMove11e) actions.finishChargeMove11e(); }}>
                Finish Charge Move
              </button>
              <button disabled=${!!cgFlow.autoStepping || movedSet.size >= placedModels.length}
                onClick=${function () { if (actions.stepOneChargeModel11e) actions.stepOneChargeModel11e(false); }}>
                Auto-Move Next Model
              </button>
              ${cgFlow.autoStepping
                ? html`<button onClick=${function () { if (actions.stopAutoMoveCharge11e) actions.stopAutoMoveCharge11e(true); }}>
                    Pause
                  </button>`
                : html`<button disabled=${movedSet.size >= placedModels.length}
                    onClick=${function () { if (actions.autoMoveCharge11e) actions.autoMoveCharge11e(); }}>
                    Auto-Move All (${placedModels.length - movedSet.size})
                  </button>`}
              <button disabled=${!!cgFlow.autoStepping}
                onClick=${function () { if (actions.resetChargeMove11e) actions.resetChargeMove11e(); }}>
                Reset Positions
              </button>
              <button onClick=${function () { if (actions.declineCharge11e) actions.declineCharge11e(); }}>
                Charge Failed / Cancel (Snap Back)
              </button>
            </div>
          </div>
          ${noteEl(state)}
        </div>`;
      }
    }

    /* ---- Stage 1 / Idle: Instant Binary 12" Eligibility & Declare Charge ---- */
    var list = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var mvUnit = units.find(function (x) { return x.id === state.mu; });
    var u = mvUnit && mvUnit.p === ap ? mvUnit : null;
    var uChk = u
      ? (R.canDeclareCharge11e
          ? R.canDeclareCharge11e(u, ctx)
          : { ok: !(R.cantCh && R.cantCh(u, ctx)), why: (R.cantCh && R.cantCh(u, ctx)) || '', minDist: 0, enemyIds: [] })
      : null;

    var anyChargeElig = list.some(function (x) {
      return R.canDeclareCharge11e ? R.canDeclareCharge11e(x, ctx).ok : !(R.cantCh && R.cantCh(x, ctx));
    });

    return html`<div>
      ${!u ? html`<p className="mute" style=${{ marginTop: 0 }}>
        ${anyChargeElig
          ? 'Select a green (eligible) unit in the Units list (left) or click it on the map to Declare Charge (roll 2D6 first, then pick targets & move models).'
          : 'No friendly unit has an eligible Charge within 12". Press Next Phase above.'}
      </p>` : null}

      ${u && uChk && uChk.ok ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', marginTop: 0 }}>
        <b>Step 1 of 3 — Declare Charge (${u.label})</b><br/>
        <small className="mute">
          ${(uChk.enemyIds || []).length} enemy unit${(uChk.enemyIds || []).length === 1 ? '' : 's'} within 12" (nearest at <b>${uChk.minDist.toFixed(1)}"</b> — needs a Charge Roll of <b>${Math.max(2, Math.ceil(uChk.minDist))}+</b>).
        </small>
        <div className="btns" style=${{ marginTop: '6px' }}>
          <button className="go" onClick=${function () {
            if (actions.declareCharge11e) actions.declareCharge11e(u);
          }}>
            Declare Charge &amp; Roll 2D6
          </button>
          ${/Fly/i.test(u.kw || '') ? html`<button onClick=${function () {
            if (actions.declareCharge11e) actions.declareCharge11e(u, { sky: true });
          }}>
            Declare Charge Taking to the Skies (${/Hover/i.test(u.kw || '') ? 'Hover 0"' : '−2"'}, 21.03)
          </button>` : null}
        </div>
      </div>` : null}

      ${u && (!uChk || !uChk.ok) ? html`<div className="step" style=${{ marginTop: 0 }}>
        <b>${u.label}</b><br/>
        <small className="mute">
          ${u.chg ? '✔ Already charged this phase.' : u.cd ? 'Charge already attempted this phase.' : ('Cannot charge: ' + ((uChk && uChk.why) || 'ineligible') + '.')}
        </small>
      </div>` : null}
      ${noteEl(state)}
    </div>`;
  }

  function conPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var u = units.find(function (x) { return x.id === state.cn; });
    if (!u || !(u.models || []).length) {
      return html`<div>
        <p>No models left to consolidate.</p>
        <button className="go" onClick=${function () { if (actions.setCn) actions.setCn(null); }}>Continue</button>
      </div>`;
    }
    var on = !!(state.pin && state.pin.uid === u.id && state.pin.con);
    var cLim = (WH.rules && WH.rules.wePileLimit && WH.rules.wePileLimit(u, ctx) === 6)
      ? 6
      : (S().conLimitOf ? S().conLimitOf(u, ctx) : 3);

    return html`<div>
      <h2>Fight: Step 4: Consolidate ${tag(u.p)}</h2>
      <p className="mute">${u.label}: each model may move up to ${cLim} Units${cLim === 6 ? ' (Rage-fuelled Invigoration)' : cLim === 5 ? ' (Unending Swarm +2")' : ''} and must end closer to its closest enemy model (or, if no enemy is within ${cLim} Units, closer to the closest Objective Marker). Coherency is checked. Dashed circles show the ${cLim} Unit limit.</p>
      <div className="btns">
        ${on
          ? html`<span>
              <button onClick=${function () {
                if (actions.putPile) actions.putPile(state.pin.start);
                if (actions.setBadB) actions.setBadB([]);
                if (actions.setMsg) actions.setMsg('');
              }}>Reset</button>
              <button className="go" onClick=${function () { if (actions.finishCon) actions.finishCon(); }}>Finish Consolidate</button>
            </span>`
          : html`<button className="go" onClick=${function () { if (actions.beginCon) actions.beginCon(u); }}>Start Consolidate</button>`}
        <button onClick=${function () { if (actions.autoCon) actions.autoCon(); }}>Auto Consolidate</button>
        <button onClick=${function () { if (actions.skipCon) actions.skipCon(); }}>Skip</button>
      </div>
      ${noteEl(state)}
    </div>`;
  }

  function allocPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var al = state.al;
    if (!al) return null;
    var t = units.find(function (x) { return x.id === al.uid; });
    if (!t) return null;

    if (state.ai && t.p === 1) {
      return html`<div>
        <h2>${tag(1)}: allocating casualties</h2>
        <div className="badge b1">PLAYER B (AI) ALLOCATING</div>
        <p>The AI assigns damage to its lowest-wound Bodyguard models first and Characters last, under the same allocation rules you follow.</p>
        <p className="mute">${t.models.length} model${t.models.length > 1 ? 's' : ''} remaining.</p>
      </div>`;
    }

    var R = WH.rules || {};
    var it0 = al.q[0];
    var d0 = typeof it0 === 'object' && it0 ? it0.dmg : +it0;
    var isMW = !!(typeof it0 === 'object' && it0 && it0.isMW);
    var cap1 = !!(typeof it0 === 'object' && it0 && it0.cap1);
    var isPsy = !!(al.isPsy || (typeof it0 === 'object' && it0 && it0.isPsy));
    var fnpBg = R.fnpOf ? R.fnpOf(t, isMW, ctx, { forLeader: false, isPsychic: isPsy }) : null;
    var fnpLd = (t.ldr && R.fnpOf) ? R.fnpOf(t, isMW, ctx, { forLeader: true, isPsychic: isPsy }) : null;
    var lf = al.lastFnp || null;

    return html`<div>
      <h2>${tag(t.p)}: remove casualties</h2>
      <p>
        ${al.mk ? 'The first failed save destroys Makari: click Makari. ' : ''}
        ${!al.pr && t.models.some(function (x) { return x.ld; }) && t.models.some(function (x) { return !x.ld; })
          ? 'Bodyguard models must be removed before the attached leader. ' : ''}
        Click a model of ${t.label} to take <b>${d0} ${isMW ? (cap1 ? 'Devastating Mortal' : 'Mortal') : ''} damage</b>${cap1 ? ' (1-model cap, 24.10)' : ''} (${al.q.length} left to allocate). A model is destroyed when its wounds reach 0.
      </p>
      ${(fnpBg || fnpLd) ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
        <b className="ok">Feel No Pain active (24.12):</b>${' '}
        ${t.ldr
          ? ('Bodyguard ' + (fnpBg ? fnpBg + '+' : 'none') + ' · Leader ' + (fnpLd ? fnpLd + '+' : 'none'))
          : ((fnpBg || fnpLd) + '+')}
        <br/><small className="mute">Rolled automatically per point of damage when you click a model.</small>
      </div>` : null}
      ${lf ? html`<div className="step" style=${{ margin: '5px 0' }}>
        <b>Last Feel No Pain (${lf.need}+ on ${lf.model}):</b>${' '}
        ${(lf.dice || []).map(function (v, idx) {
          return html`<span key=${idx} className=${'chip ' + (v >= lf.need ? 'y' : 'n')} style=${{ marginRight: '2px' }}>${v}</span>`;
        })}
        <small className="mute"> → ignored ${lf.ignored}, took ${lf.taken}</small>
      </div>` : null}
      <p className="mute">${t.models.length} model${t.models.length > 1 ? 's' : ''} remaining.</p>
      ${(hasU(t, 'Azrael') || t.name === 'Deathwing Knights' || t.name === 'Deathwing Terminator Squad') && !t.watcherUsed && al.q.length && isMW
        ? html`<button className="go" style=${{ marginBottom: '4px' }} onClick=${function () {
            var curTa = getTNo(state, ctx);
            t.watcherUsed = true;
            t.watcherTurn = curTa;
            forcePanelRefresh(state, ctx, actions, pl(t.p) + ': ' + t.label + ' invokes WATCHER IN THE DARK (Feel No Pain 4+ vs Mortal Wounds active this phase)!');
          }}>
            Watcher in the Dark (once/battle): Activate 4+ FNP vs Mortal Wounds
          </button>`
        : null}
      ${hasU(t, 'Darnath Lysander') && !t.lysanderRampartUsed && al.q.length
        ? html`<button className="go" style=${{ marginBottom: '4px' }} onClick=${function () {
            var curTa = getTNo(state, ctx);
            t.lysanderRampartUsed = true;
            t.lysanderRampartTurn = curTa;
            forcePanelRefresh(state, ctx, actions, pl(t.p) + ': ' + t.label + ' activates RAMPART (2+ Invulnerable Save active for remaining attacks this phase)!');
          }}>
            Rampart (once/battle): Activate 2+ Invulnerable Save on Darnath Lysander
          </button>`
        : null}
      ${t.name === 'Rogal Dorn Battle Tank' && !t.abl && al.q.length && !isMW
        ? html`<button className="go" onClick=${function () { if (actions.ablate) actions.ablate(); }}>
            Ablative Plating (once per game): reduce this attack\u2019s ${d0} damage to 0
          </button>`
        : null}
      ${t.name === 'Tyrannofex' && !t.resilUsed && al.q.length && !isMW
        ? html`<button className="go" onClick=${function () { if (actions.resilientAct) actions.resilientAct(); }}>
            Resilient Organism (once per battle): reduce this attack\u2019s ${d0} damage to 0
          </button>`
        : null}
      ${noteEl(state)}
    </div>`;
  }

  function endPanel2(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var M = WH.mapsAPI || {};
    var ap = getAP(state, ctx);
    var opp = 1 - ap;
    var ai = !!state.ai;
    var curT = getTNo(state, ctx);
    var bt = getBT(state, ctx);
    var units = ctx.units || state.units || [];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var pDeck = dk[ap] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var oppDeck = dk[opp] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var h = pDeck.hand || [];
    var oppH = oppDeck.hand || [];
    var isFixed = pDeck.mode === 'fixed';
    var cp = ctx.cp || state.cp || [0, 0];
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var rows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: ap, turnOwner: ap, vp: vp, onlyHand: true })) : [];
    var oppRows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: opp, turnOwner: ap, vp: vp, onlyHand: true })) : [];
    var canGainDiscardCp = !isFixed && pDeck.discardCpRound !== curT;
    var roundScored = (pDeck.scoredByRound && pDeck.scoredByRound[bt.round]) || 0;

    // Burden of Trust guard reassignment UI if active
    var hasBurden = h.indexOf('burden_of_trust') >= 0;
    var terrain = normTerrain(ctx);
    var cc = ctrlOf(state, ctx, actions);

    return html`<div>
      <h2>End of Turn ${tag(ap)}: Secondary Missions</h2>
      <p className="mute">
        ${isFixed
          ? 'Fixed Missions remain active all battle (max 20 VP per card, 15 VP/round, 45 VP total).'
          : 'Score any active Secondary whose condition is met, or discard 1+ unscored Tactical cards at the end of your turn to gain +1 CP (once per turn). Round Secondary VP: ' + roundScored + '/15 \u00b7 Total: ' + vp[ap][1] + '/45 \u00b7 Deck: ' + (pDeck.deck || []).length + ', Discard: ' + (pDeck.disc || []).length + '.'}
      </p>
      ${h.length
        ? h.map(function (k) {
            var r = rows.find(function (z) { return z.k === k; });
            if (!r) return null;
            return html`<div key=${k} className="step">
              <b>${r.n}</b> <small className="mute">(${r.v}${r.whenLabel ? ' \u00b7 ' + r.whenLabel : ''})</small><br/>
              <small className=${r.vp ? 'ok' : 'mute'}>${r.d}${r.vp ? ' Worth +' + r.vp + ' VP.' : ''}</small>
              <div className="btns">
                <button className="go" disabled=${!r.vp} onClick=${function () { if (actions.scoreCard) actions.scoreCard(k, r.vp, ap); }}>
                  Score${r.vp ? ' (+' + r.vp + ' VP)' : ''}
                </button>
                ${!isFixed ? html`<button onClick=${function () { if (actions.discardCard) actions.discardCard(k, ap); }}>
                  ${canGainDiscardCp ? 'Discard (+1 CP)' : 'Discard'}
                </button>` : null}
              </div>
            </div>`;
          })
        : html`<p>No active cards.</p>`}

      ${hasBurden ? (function () {
        var controlledIdxs = (terrain.obj || []).map(function (_, i) { return i; }).filter(function (i) {
          return cc[i] && cc[i].h === ap;
        });
        if (!controlledIdxs.length) return null;
        var guards = pDeck.burdenGuards || {};
        return html`<div className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b>Burden of Trust: Guarded Objectives</b><br/>
          <small className="mute">Nominate 1 unit in range of each controlled objective to guard it until the end of your opponent\u2019s turn (2 VP each, max 5 VP).</small>
          ${controlledIdxs.map(function (oIdx) {
            var o = terrain.obj[oIdx];
            var eligGuards = units.filter(function (u) {
              return u.p === ap && u.status === 'placed' && !u.bs && !/Aircraft|Fortification/i.test(u.kw || '') &&
                (u.models || []).some(function (m) {
                  return m.placed !== false && M.objIn && M.objIn(m, o, terrain);
                });
            });
            var curVal = Object.prototype.hasOwnProperty.call(guards, oIdx) ? (guards[oIdx] || '') : (eligGuards[0] ? eligGuards[0].id : '');
            return html`<label key=${'bg_' + oIdx} style=${{ marginTop: '4px' }}>
              Objective ${oIdx + 1} guard:
              <select value=${curVal} onChange=${function (e) {
                if (actions.setBurdenGuard) actions.setBurdenGuard(ap, oIdx, e.target.value);
              }}>
                <option value="">(none)</option>
                ${eligGuards.map(function (gu) {
                  return html`<option key=${gu.id} value=${gu.id}>${gu.label}</option>`;
                })}
              </select>
            </label>`;
          })}
          ${actions.openSecPrompt ? html`<div className="btns" style=${{ marginTop: '6px' }}>
            <button onClick=${function () {
              actions.openSecPrompt({ kind: 'burden_pick', cardOwner: ap, chooser: ap });
            }}>Open Guard Assignment Modal\u2026</button>
          </div>` : null}
        </div>`;
      })() : null}

      ${ai && opp === 1 && oppH.length ? html`<div style=${{ marginTop: '10px' }}>
        <h3>${tag(1)} Active AI Secondaries (Auto-Scored on Pass)</h3>
        ${oppH.map(function (k) {
          var rOppAi = oppRows.find(function (z) { return z.k === k; });
          if (!rOppAi) return null;
          return html`<div key=${'oppai_' + k} className="step" style=${{ opacity: 0.9 }}>
            <b>${rOppAi.n}</b> <small className="mute">(${rOppAi.whenLabel || rOppAi.v})</small><br/>
            <small className=${rOppAi.vp ? 'bad' : 'mute'}>${rOppAi.d}${rOppAi.vp ? ' (AI will score +' + rOppAi.vp + ' VP when you end turn)' : ''}</small>
          </div>`;
        })}
      </div>` : null}

      ${!(ai && opp === 1) && oppH.length ? html`<div style=${{ marginTop: '10px' }}>
        <h3>${tag(opp)} Opponent-Turn Secondaries</h3>
        <small className="mute">Cards that score at the end of either turn or at the end of ${tag(ap)}\u2019s turn:</small>
        ${oppH.map(function (k) {
          var rOpp = oppRows.find(function (z) { return z.k === k; });
          if (!rOpp) return null;
          return html`<div key=${'opp_' + k} className="step">
            <b>${rOpp.n}</b> <small className="mute">(${rOpp.whenLabel || rOpp.v})</small><br/>
            <small className=${rOpp.vp ? 'ok' : 'mute'}>${rOpp.d}${rOpp.vp ? ' Worth +' + rOpp.vp + ' VP.' : ''}</small>
            ${rOpp.vp > 0 ? html`<div className="btns">
              <button className="go" onClick=${function () { if (actions.scoreCard) actions.scoreCard(k, rOpp.vp, opp); }}>
                Score ${pl(opp)} (+${rOpp.vp} VP)
              </button>
            </div>` : null}
          </div>`;
        })}
      </div>` : null}

      <p className="sans">Total VP: A ${tot(0)}, B ${tot(1)}. CP: A ${cp[0]}, B ${cp[1]}</p>
      ${noteEl(state)}
    </div>`;
  }

  function aiPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx;
    var dep = state.step !== 'battle';
    var ph = dep ? 'Deployment' : getPhase(state, ctx);
    var AIDESC = (WH.ai && WH.ai.AIDESC) || {};
    var profile = WH.ai && WH.ai.getActiveProfile ? WH.ai.getActiveProfile(ctx, 1) : null;

    return html`<div>
      <div className="badge b1">${ph.toUpperCase()}: AI TURN</div>
      ${profile && profile.label ? html`<p className="mute sans" style=${{ fontSize: 12, margin: '4px 0' }}>Playstyle: <b>${profile.label}</b></p>` : null}
      <p className="mute" style=${{ margin: '4px 0' }}>${AIDESC[ph] || ''}</p>
      <p style=${{ margin: '6px 0', fontSize: '13px' }}>
        ${state.aiRep
          ? 'Review the AI Summary box above, then press Confirm & Continue at the top-right.'
          : 'The AI runs each step automatically. Use the top-right button as a fallback if needed.'}
      </p>
      ${!dep && (ph === 'Movement' || ph === 'Charge')
        ? html`<p className="mute" style=${{ fontSize: '12px' }}>Reactive Stratagems (Fire Overwatch / Heroic Intervention) appear in <b>Command Point Options</b> on the bottom-left.</p>`
        : null}
      ${noteEl(state)}
    </div>`;
  }

  function battlePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx;
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var wl = state.wl || [];
    var phase = getPhase(state, ctx);

    if (state.over) {
      var p0Vp = Math.min(45, vp[0][0]) + Math.min(45, vp[0][1]);
      var p1Vp = Math.min(45, vp[1][0]) + Math.min(45, vp[1][1]);
      return html`<div>
        <h2>Game over (5 Rounds)</h2>
        <p>
          ${p0Vp > p1Vp ? 'Player A wins' : p1Vp > p0Vp ? 'Player B wins' : 'The game is a draw'}:
          <b>${p0Vp} VP</b> (Primary ${Math.min(45, vp[0][0])}, Secondary ${Math.min(45, vp[0][1])}) to
          <b>${p1Vp} VP</b> (Primary ${Math.min(45, vp[1][0])}, Secondary ${Math.min(45, vp[1][1])}).
        </p>
        <small className="mute">All 5 battle rounds completed (45 Primary VP + 45 Secondary VP cap).</small>
      </div>`;
    }
    if (state.al) return allocPanel(params);
    if (state.cgFlow && !(state.ai && state.cgFlow.p === 1)) return chargePanel(params);
    if (state.aiTurn) return aiPanel(params);
    if (state.cn) return conPanel(params);
    if (phase === 'Shooting') return combatPanel('shoot', params);
    if (phase === 'Fight') return combatPanel('melee', params);
    if (phase === 'Command') return cmdPanel(params);
    if (phase === 'End of Turn') return endPanel2(params);
    if (phase === 'Charge') return chargePanel(params);
    if (phase === 'Movement') return movePanel(params);
    return html`<div><h2>${phase} Phase</h2><p className="mute">Press Next Phase to continue.</p>${noteEl(state)}</div>`;
  }

  /* ---- Deployment Left/Right Sidebar Helpers ---- */

  function resPts(p, units) {
    return (units || [])
      .filter(function (u) {
        return u.p === p && (u.status === 'reserves' ||
          (u.status === 'embarked' && units.some(function (t) { return t.id === u.inT && t.status === 'reserves'; })));
      })
      .reduce(function (s, u) { return s + u.cost; }, 0);
  }

  function unitList(p, params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '' }, { f: '' }];
    var fid = (arm[p] && arm[p].f) || '';
    var SP = WH.sprites || null;
    var cfg = ctx.cfg || state.cfg || { points: 1000 };
    var turn = state.turn;
    var active = state.active;
    var ai = !!state.ai;

    return html`<div key=${p}>
      <h3>${tag(p)} units ${turn === p ? html`<span className="ok">– placing</span>` : ''}</h3>
      ${units.filter(function (x) { return x.p === p; }).map(function (x) {
        var pc = (x.models || []).filter(function (m) { return m.placed; }).length;
        return html`<div key=${x.id} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
          <button className=${'u' + (active === x.id ? ' act' : '')}
            disabled=${turn !== p || x.status !== 'pending' || (ai && p === 1)}
            onClick=${function () { if (actions.pick) actions.pick(x); }}>
            <div style=${{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              ${SP && SP.renderRosterThumb ? SP.renderRosterThumb(x, fid) : null}
              <div style=${{ minWidth: 0, flex: 1 }}>
                <div>${x.status === 'placed' ? '✔ ' : x.status === 'reserves' ? '◌ ' : ''}${x.label}</div>
                <small className="mute">${x.status === 'pending' ? pc + '/' + x.n + ' models' : x.status}</small>
              </div>
            </div>
          </button>
        </div>`;
      })}
      <small className="mute">Strategic Reserves: ${resPts(p, units)} / ${cfg.points * 0.50} pts (50% max, 20.01)</small>
    </div>`;
  }

  function embarkOpts(au, params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var CAP = (WH.data && WH.data.CAP) || {};
    var units = ctx.units || state.units || [];
    if (!au || !/Infantry/.test(au.kw || '') || /Mounted/.test(au.kw || '')) return null;

    var ts = units.filter(function (t) {
      return t.p === au.p && /Transport/.test(t.kw || '') && (t.status === 'placed' || t.status === 'pending') &&
        canUnitEmbark(au, t, ctx);
    });
    if (!ts.length) return null;

    return html`<div>
      <h3>Embark</h3>
      ${ts.map(function (t) {
        var used = units
          .filter(function (c) { return c.inT === t.id && c.status === 'embarked'; })
          .reduce(function (s, c) { return s + transportSlotsForUnit(c, t, ctx); }, 0);
        var cap = CAP[t.name] || 0;
        var reqSlots = transportSlotsForUnit(au, t, ctx);
        var full = used + reqSlots > cap;
        return html`<button key=${t.id} className="u" disabled=${full}
          ...${hvProps(actions, { t: 'unit', id: au.id, trId: t.id }, 1)}
          onClick=${function () { if (actions.embarkDeploy) actions.embarkDeploy(au, t); }}>
          Deploy Embarked in ${t.label}${reqSlots !== au.models.length ? ' (' + reqSlots + ' slots)' : ''}${full ? ' (full)' : ''} <small>${used}/${cap} cap</small>
        </button>`;
      })}
    </div>`;
  }

  function deploySidebar(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var G = WH.geometry || {};
    var isRect = G.isR || function () { return false; };
    var units = ctx.units || state.units || [];
    var all = getAllModels(ctx, units);
    var turn = state.turn;
    var ai = !!state.ai;

    if (turn === 1 && ai) return aiPanel(params);
    if (turn === null) {
      var fr = state.firstRoll || { r: null, win: null, note: '' };
      return html`<div>
        <h2>Roll Off for First Turn</h2>
        <p className="mute">
          Both armies are on the table! Roll 1D6 each (ties re-rolled) — <b>the winner always goes first</b>.
        </p>
        <div className="btns">
          <button className=${fr.win === null ? 'go' : ''} disabled=${fr.win !== null}
            onClick=${function () {
              if (actions.spin && actions.doFirstTurnRoll) actions.spin(actions.doFirstTurnRoll);
              else if (actions.doFirstTurnRoll) actions.doFirstTurnRoll();
            }}>
            Roll 1D6 Each for Turn 1
          </button>
        </div>
        ${fr.r ? html`<div className="dice"><span className="tag0">A: ${fr.r[0]}</span> vs <span className="tag1">B: ${fr.r[1]}</span></div>` : null}
        ${fr.note ? html`<p>${fr.note}</p>` : null}
        ${fr.win !== null && fr.win !== undefined ? html`<div className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
          <b className="ok">Player ${fr.win ? 'B' : 'A'} wins the roll-off and takes Turn 1!</b>
          <div className="btns" style=${{ marginTop: '6px' }}>
            <button className="go" onClick=${function () { if (actions.beginBattle) actions.beginBattle(); }}>
              Begin the battle
            </button>
            <button onClick=${function () { global.location.reload(); }}>Start over</button>
          </div>
        </div>` : null}
      </div>`;
    }

    var au = units.find(function (x) { return x.id === state.active; }) || null;
    var placed = au ? (au.models || []).filter(function (m) { return m.placed; }) : [];
    var full = !!(au && placed.length === au.n);
    var cr = full && G.coh ? G.coh(placed) : null;

    var selM = all.find(function (m) { return m.id === state.sel; }) || null;
    var selU = selM ? units.find(function (x) { return (x.models || []).some(function (m) { return m.id === state.sel; }); }) : null;
    var canEdit = !!(selU && au && selU.id === au.id);

    return html`<div>
      <h2>${au ? au.label : 'Pick a unit'}</h2>
      ${au
        ? html`<div>
            <p className="mute">${au.kw}<br/>${au.stats}</p>
            <p>${placed.length}/${au.n} models placed.</p>
            ${cr
              ? (cr.ok
                  ? html`<p className="ok">Coherent. Ready to confirm.</p>`
                  : html`<p className="bad">${cr.msg.map(function (m, i) { return html`<span key=${i}>${m}<br/></span>`; })}Select a red model and click the map to move it.</p>`)
              : null}
            <div className="btns">
              <button className="go" disabled=${!(full && cr && cr.ok) || (Array.isArray(state.badB) && state.badB.length > 0)}
                onClick=${function () { if (actions.finish) actions.finish(au, 'placed', 'deployed'); }}>
                Confirm unit
              </button>
              ${(au.models || []).some(isRect) ? html`<span>
                <span className="sans" style=${{ fontSize: 12 }}>Rotation (facing ${(au.models.find(isRect) || au.models[0]).a || 0}\u00b0): </span>
                <button onClick=${function () { if (actions.rotDep) actions.rotDep(-90); }}>\u27f2 90\u00b0</button>
                <button onClick=${function () { if (actions.rotDep) actions.rotDep(-15); }}>\u27f2 15\u00b0</button>
                <button onClick=${function () { if (actions.rotDep) actions.rotDep(15); }}>15\u00b0 \u27f3</button>
                <button onClick=${function () { if (actions.rotDep) actions.rotDep(90); }}>90\u00b0 \u27f3</button>
              </span>` : null}
              <button disabled=${!placed.length} onClick=${function () {
                if (actions.resetDeployUnit) actions.resetDeployUnit(au);
              }}>Reset unit</button>
              <button onClick=${function () { if (actions.auto) actions.auto({ previewOnly: true }); }}>Deploy Full Unit</button>
            </div>
            ${embarkOpts(au, params)}
          </div>`
        : html`<p>Choose one of your units in the left list, then click inside your zone to place models one at a time, or use Deploy Full Unit.</p>`}

      ${noteEl(state)}

      <h3>Selected model</h3>
      ${selM && selU
        ? html`<div>
            <p>
              <b>${selM.n}</b><br/>
              ${selU.label}, Player ${selU.p ? 'B' : 'A'}<br/>
              Center: X ${selM.x}, Y ${selM.y}<br/>
              <span className="mute">${selU.stats}</span>
            </p>
            ${canEdit ? html`<div>
              <p className="mute">Click the map to move it.</p>
              <button onClick=${function () { if (actions.pickupModel) actions.pickupModel(au.id, state.sel); }}>Pick up model</button>
            </div>` : null}
          </div>`
        : html`<p className="mute">Click any token to inspect it.</p>`}
    </div>`;
  }


  /* ============================================================================
   * 6. COCKPIT PANELS (Layout Job 3: Top HUD, Left Roster & CP, Right Action Flow)
   * ============================================================================ */

  function topHudBar(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {}, M = WH.mapsAPI || {};
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var step = state.step || 'battle';
    var cp = ctx.cp || state.cp || [0, 0];
    var pain = ctx.pain || state.pain || [0, 0];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var vp = state.vp || [[0, 0], [0, 0]];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var cfg = ctx.cfg || state.cfg || { map: 'dow', points: 1000 };
    var board = ctx.board || state.board || { W: 44, H: 44 };
    var roll = state.roll || { win: 0, defender: 0 };
    var firstRoll = state.firstRoll || { win: null };
    var first = firstRoll.win != null ? firstRoll.win : (roll.win || 0);
    var over = !!state.over;
    var ai = !!state.ai;
    var curT = getTNo(state, ctx);
    var openPop = state.openPop || null;
    var mapTitle = M.mapLabel ? M.mapLabel(cfg.map, board) : cfg.map;
    var totVp = function (idx) { return ((vp[idx] && vp[idx][0]) || 0) + ((vp[idx] && vp[idx][1]) || 0); };

    var activeP = step === 'battle' ? ap : (state.turn != null ? state.turn : first);
    var turnLabel = step === 'battle'
      ? (over ? 'Game Over' : ('Player ' + (ap ? 'B' : 'A') + (ai ? (ap ? ' (AI)' : ' (YOU)') : '') + '’s Turn'))
      : (state.turn === null ? 'Ready for Battle' : ('Player ' + (state.turn ? 'B' : 'A') + ' Deploying'));

    var togglePop = function (id) {
      if (actions.togglePop) actions.togglePop(id);
      else if (actions.setOpenPop) actions.setOpenPop(openPop === id ? null : id);
    };

    var renderObjDrop = function (pIdx) {
      var popId = 'obj' + pIdx;
      var isOpen = openPop === popId;
      var pDeck = dk[pIdx] || { mode: 'tactical', deck: [], hand: [], disc: [] };
      var hand = pDeck.hand || [];
      var rowsP = step === 'battle' && R.secRows
        ? R.secRows(Object.assign({}, ctx, { secPlayer: pIdx, turnOwner: ap, vp: vp, onlyHand: true }))
        : [];
      var names = hand.map(function (k) {
        var r0 = rowsP.find(function (z) { return z.k === k; });
        return r0 ? (r0.n + (r0.vp > 0 ? ' (+' + r0.vp + ')' : '')) : k;
      });
      var anyReady = rowsP.some(function (r0) { return r0.vp > 0; });
      var labelTxt = names.length ? names.join(', ') : (step === 'battle' ? 'No active cards' : 'Drawn in Round 1');
      var roundScored = (pDeck.scoredByRound && pDeck.scoredByRound[bt.round]) || 0;
      var totalSec = (vp[pIdx] && vp[pIdx][1]) || 0;
      var canRedrawP = step === 'battle' && phase === 'Command' && ap === pIdx && !(ai && pIdx === 1) &&
        pDeck.mode !== 'fixed' && !pDeck.newOrdersUsed && cp[pIdx] >= 1 && (pDeck.deck || []).length > 0;
      var canActEndP = step === 'battle' && phase === 'End of Turn' && !(ai && pIdx === 1);
      var canDiscardP = canActEndP && ap === pIdx && pDeck.mode !== 'fixed';

      return html`<div key=${popId} className="hud-pop-wrap">
        <button className=${'hud-drop-btn' + (isOpen ? ' open' : '')}
          aria-expanded=${isOpen} onClick=${function (e) { e.stopPropagation(); togglePop(popId); }}>
          <span className="hud-drop-label">
            <b className=${isOpen ? '' : ('tag' + pIdx)}>P${pIdx ? 'B' : 'A'}:</b> ${labelTxt}
          </span>
          <span style=${{ flexShrink: 0 }}>${anyReady ? html`<span className="chip y" style=${{ padding: '0 4px', marginRight: '3px' }}>+VP</span>` : null}▾</span>
        </button>
        ${isOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
          <h4>${tag(pIdx)} Objectives (${pDeck.mode === 'fixed' ? 'Fixed' : 'Tactical · Deck ' + (pDeck.deck || []).length})</h4>
          <div className="mute sans" style=${{ fontSize: '11px', marginBottom: '6px' }}>
            Round ${Math.min(bt.round, 5)}: ${roundScored}/15 VP · Total Secondary: ${totalSec}/45 VP
          </div>
          ${hand.length
            ? hand.map(function (k) {
                var r0 = rowsP.find(function (z) { return z.k === k; });
                var canPickBeaconP = step === 'battle' && k === 'beacon' && !pDeck.beaconLocked && !(ai && pIdx === 1) && !!actions.openSecPrompt;
                var canPickTemptingP = step === 'battle' && k === 'tempting_target' && !pDeck.temptingLocked && !(ai && (1 - pIdx) === 1) && !!actions.openSecPrompt;
                var canPickBurdenP = step === 'battle' && k === 'burden_of_trust' && ap === pIdx && !(ai && pIdx === 1) && !!actions.openSecPrompt;
                return html`<div key=${k} className="step" style=${{ margin: '5px 0' }}>
                  <b>${r0 ? r0.n : k}</b> <small className="mute">(${r0 ? r0.v : ''})</small><br/>
                  <small className=${r0 && r0.vp > 0 ? 'ok' : 'mute'}>${r0 ? r0.d : ''}</small>
                  ${(canRedrawP || (canActEndP && r0 && r0.vp > 0) || canDiscardP || canPickBeaconP || canPickTemptingP || canPickBurdenP) ? html`<div className="btns" style=${{ margin: '4px 0 0' }}>
                    ${canActEndP && r0 && r0.vp > 0 ? html`<button className="go" onClick=${function () { if (actions.scoreCard) actions.scoreCard(k, r0.vp, pIdx); }}>Score (+${r0.vp} VP)</button>` : null}
                    ${canDiscardP ? html`<button onClick=${function () { if (actions.discardCard) actions.discardCard(k, pIdx); }}>Discard${pDeck.discardCpRound !== curT ? ' (+1 CP)' : ''}</button>` : null}
                    ${canRedrawP ? html`<button onClick=${function () { if (actions.redrawCard) actions.redrawCard(k); }}>Redraw (1 CP)</button>` : null}
                    ${canPickBeaconP ? html`<button onClick=${function () {
                      if (actions.setOpenPop) actions.setOpenPop(null);
                      actions.openSecPrompt({ kind: 'beacon_pick', cardOwner: pIdx, chooser: pIdx, selectedUid: pDeck.beaconUid || '' });
                    }}>Select Beacon Unit\u2026</button>` : null}
                    ${canPickTemptingP ? html`<button onClick=${function () {
                      if (actions.setOpenPop) actions.setOpenPop(null);
                      actions.openSecPrompt({ kind: 'tempting_pick', cardOwner: pIdx, chooser: 1 - pIdx, selectedObj: pDeck.temptingObj != null ? pDeck.temptingObj : 0 });
                    }}>Choose Tempting Objective\u2026</button>` : null}
                    ${canPickBurdenP ? html`<button onClick=${function () {
                      if (actions.setOpenPop) actions.setOpenPop(null);
                      actions.openSecPrompt({ kind: 'burden_pick', cardOwner: pIdx, chooser: pIdx });
                    }}>Assign Guards\u2026</button>` : null}
                  </div>` : null}
                </div>`;
              })
            : html`<p className="mute" style=${{ margin: '4px 0' }}>${step === 'battle' ? 'No active Secondary cards.' : 'Secondary cards are drawn at the start of Battle Round 1.'}</p>`}
        </div>` : null}
      </div>`;
    };

    var stHud = step === 'battle' ? computeStratOptions(state, ctx) : null;
    var countReadyCpFor = function (pIdx) {
      if (!stHud || (ai && pIdx === 1)) return 0;
      var n = 0;
      (stHud.rrOpts || []).forEach(function (o) { if (o.p === pIdx) n++; });
      (stHud.noOpts || []).forEach(function (o) { if (o.p === pIdx) n++; });
      (stHud.ggOpts || []).forEach(function (o) { if (o.p === pIdx) n++; });
      (stHud.owOpts || []).forEach(function (o) { if (o.x.p === pIdx) n++; });
      (stHud.expOpts || []).forEach(function (o) { if (o.x.p === pIdx) n++; });
      (stHud.ciOpts || []).forEach(function (o) { if (o.x.p === pIdx) n++; });
      (stHud.hiOpts || []).forEach(function (o) { if (o.x.p === pIdx) n++; });
      if (stHud.coY === pIdx) n += (stHud.coOpts || []).length;
      (stHud.ecOpts || []).forEach(function (x) { if (x.p === pIdx) n++; });
      return n;
    };

    var renderScoreLine = function (idx) {
      var side = arm[idx] || {};
      var isDrukhari = side.f === 'drukhari';
      var isWe = side.f === 'worldeaters';
      var isWeHuman = isWe && !(ai && idx === 1);
      var cpPopId = 'cp' + idx;
      var wePopId = 'we' + idx;
      var cpOpen = openPop === cpPopId;
      var weOpen = openPop === wePopId;
      var readyCp = countReadyCpFor(idx);
      var unitsHud = ctx.units || state.units || [];

      var weRolled = isWe && side.weRound === bt.round && Array.isArray(side.weDice);
      var weActCnt = weRolled ? Object.keys(side.weBlessings || {}).filter(function (k) { return side.weBlessings[k]; }).length : 0;
      var isDaemonkin = isWe && hasDet(side, 'Khorne Daemonkin');
      var wePendKills = isDaemonkin ? wePendingKillsFor(idx, side, unitsHud).length : 0;
      var weCanBuyBoon = isDaemonkin && WE_BTP_TABLE.some(function (r) {
        return !(side.btpSpent && side.btpSpent[r[0]]) && (side.btp || 0) >= r[1];
      });
      var weAlert = step === 'battle' && isWeHuman && (!weRolled || wePendKills > 0 || weCanBuyBoon);

      return html`<div className="hud-score-line" style=${{ position: 'relative' }}>
        <b className=${'tag' + idx}>P${idx ? 'B' : 'A'}${ai ? (idx ? ' AI' : ' YOU') : ''}</b>
        <span>VP <b>${totVp(idx)}</b> <small className="mute">(${vp[idx][0]}/${vp[idx][1]})</small></span>
        <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
          <span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
            <button
              className=${'chip' + (readyCp > 0 ? ' y' : '')}
              aria-expanded=${cpOpen}
              title=${step === 'battle' ? 'Click to view & use Command Point Stratagems' : 'Command Points'}
              style=${{
                padding: '1px 6px',
                fontWeight: 700,
                cursor: step === 'battle' && !(ai && idx === 1) ? 'pointer' : 'default',
                border: readyCp > 0 ? '1.5px solid var(--ok)' : undefined,
                boxShadow: readyCp > 0 ? '0 0 8px var(--ok)' : undefined
              }}
              onClick=${function (e) {
                e.stopPropagation();
                if (step === 'battle' && !(ai && idx === 1)) togglePop(cpPopId);
              }}>
              CP ${cp[idx]}${readyCp > 0 ? ' ⚡' : ''}${step === 'battle' && !(ai && idx === 1) ? ' ▾' : ''}
            </button>
            ${cpOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
              <h4>${tag(idx)} Command Points (${cp[idx]} CP · ${phase})</h4>
              ${renderInteractiveStratList(params, idx)}
              ${stratHeal(params)}
              ${pounceO(params)}
            </div>` : null}
          </span>
          ${isDrukhari ? html`<span className="chip" style=${{ padding: '0 4px' }}>P${pain[idx]}</span>` : null}
          ${isWe && step === 'battle' ? html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
            <button
              className=${'chip' + (weAlert ? ' y' : '')}
              aria-expanded=${weOpen}
              title="Click to roll or toggle Blessings of Khorne & Blood Tithe"
              style=${{
                padding: '1px 6px',
                fontWeight: 700,
                cursor: isWeHuman ? 'pointer' : 'default',
                border: weAlert ? '1.5px solid var(--ok)' : undefined,
                boxShadow: weAlert ? '0 0 8px var(--ok)' : undefined
              }}
              onClick=${function (e) {
                e.stopPropagation();
                if (isWeHuman) togglePop(wePopId);
              }}>
              ${!weRolled ? 'Roll 8D6!' : ('Bless ' + weActCnt + '/2')}${isDaemonkin ? (' · BTP ' + (side.btp || 0) + (wePendKills ? ' ⚡' : '')) : ''}${isWeHuman ? ' ▾' : ''}
            </button>
            ${weOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
              ${wePanel(params, { playerIdx: idx, compact: true })}
            </div>` : null}
          </span>` : null}
          ${side.f === 'imperialknights' && step === 'battle' ? (function () {
            var isIkHuman = !(ai && idx === 1);
            var ikPopId = 'ik' + idx;
            var ikOpen = openPop === ikPopId;
            var ikDeedChk = ikCheckDeedReady(idx, side, unitsHud, bt, state, ctx, actions);
            var bmCnt = unitsHud.filter(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.bondsmanRound === bt.round && u0.bondsmanType; }).length;
            var hasUnboundQ = phase === 'Command' && ap === idx && unitsHud.some(function (u0) {
              return u0.p === idx && u0.status === 'placed' && IK_BONDSMAN_DEF[u0.name] && u0.bondsmanUsedRound !== bt.round;
            }) && unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && /Armiger/i.test(u0.kw || ''); });
            var ikAlert = isIkHuman && ((!side.ikHonoured && ikDeedChk.ready) || hasUnboundQ);
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + ((side.ikHonoured || ikAlert) ? ' y' : '')}
                aria-expanded=${ikOpen}
                title="Click to manage Code Chivalric Oath & Bondsman Duties"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isIkHuman ? 'pointer' : 'default',
                  border: ikAlert ? '1.5px solid var(--ok)' : undefined,
                  boxShadow: ikAlert ? '0 0 8px var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isIkHuman) togglePop(ikPopId);
                }}>
                ${side.ikHonoured ? '\u2605 Honoured' : (ikDeedChk.ready ? 'Claim +2 CP \u26a1' : 'Oath')}${bmCnt ? (' \u00b7 BM ' + bmCnt) : ''}${isIkHuman ? ' \u25be' : ''}
              </button>
              ${ikOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${ikPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'chaosknights' && step === 'battle' ? (function () {
            var isCkHuman = !(ai && idx === 1);
            var ckPopId = 'ck' + idx;
            var ckOpen = openPop === ckPopId;
            var dMap = ckDefaultDreadsFor(side, bt.round);
            var dCnt = Object.keys(dMap).filter(function (k) { return dMap[k]; }).length;
            var auraR = 9 + (dMap.dominion ? 3 : 0);
            var needSurge = phase === 'Command' && ap === idx && hasDet(side, 'Infernal Lance') &&
              unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.maleficRound !== bt.round; });
            var needPrey = phase === 'Command' && ap === idx && hasDet(side, 'Houndpack Lance') && !side.markedPreyId;
            var ckAlert = isCkHuman && (needSurge || needPrey);
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + (ckAlert ? ' y' : '')}
                aria-expanded=${ckOpen}
                title="Click to manage Harbingers of Dread, Malefic Surge & Marked Prey"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isCkHuman ? 'pointer' : 'default',
                  border: ckAlert ? '1.5px solid var(--ok)' : undefined,
                  boxShadow: ckAlert ? '0 0 8px var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isCkHuman) togglePop(ckPopId);
                }}>
                Dread ${dCnt} (${auraR}")${ckAlert ? ' \u26a1' : ''}${isCkHuman ? ' \u25be' : ''}
              </button>
              ${ckOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${ckPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'votann' && step === 'battle' ? (function () {
            var isLovHuman = !(ai && idx === 1);
            var lovPopId = 'lov' + idx;
            var lovOpen = openPop === lovPopId;
            var ypVal = side.yp || 0;
            var stVal = lovStanceOf(side);
            var cmdObj = lovComputeObjYp(idx, side, unitsHud, bt, state, ctx, actions);
            var canClaim = phase === 'Command' && ap === idx && side.ypClaimedTurn !== curT && cmdObj.total > 0;
            var pendK = lovPendingNeedgaardKills(idx, side, unitsHud).length;
            var lovAlert = isLovHuman && (canClaim || pendK > 0);
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + ((lovAlert || stVal === 'fortify') ? ' y' : '')}
                aria-expanded=${lovOpen}
                title="Click to manage Yield Points & Prioritised Efficiency stance"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isLovHuman ? 'pointer' : 'default',
                  border: lovAlert ? '1.5px solid var(--ok)' : undefined,
                  boxShadow: lovAlert ? '0 0 8px var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isLovHuman) togglePop(lovPopId);
                }}>
                YP ${ypVal} \u00b7 ${stVal === 'fortify' ? 'Fortify' : 'Hostile'}${lovAlert ? ' \u26a1' : ''}${isLovHuman ? ' \u25be' : ''}
              </button>
              ${lovOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${lovPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'chaosdaemons' && step === 'battle' ? (function () {
            var isCdHuman = !(ai && idx === 1);
            var cdPopId = 'cd' + idx;
            var cdOpen = openPop === cdPopId;
            var cdH = R.getFactionHooks ? R.getFactionHooks('chaosdaemons') : null;
            var zSt = (cdH && typeof cdH.computeShadowZoneStatus === 'function')
              ? cdH.computeShadowZoneStatus(idx, ctx)
              : { nml: false, oppDz: false };
            var hasCorrupted = !!(zSt.nml || zSt.oppDz);
            var labelZone = zSt.oppDz ? 'All Zones' : (zSt.nml ? 'NML' : 'Home DZ');
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + (hasCorrupted ? ' y' : '')}
                aria-expanded=${cdOpen}
                title="Click to inspect The Shadow of Chaos & Seductive Gambit"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isCdHuman ? 'pointer' : 'default',
                  border: hasCorrupted ? '1.5px solid var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isCdHuman) togglePop(cdPopId);
                }}>
                Shadow: ${labelZone}${isCdHuman ? ' ▾' : ''}
              </button>
              ${cdOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${cdPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'chaosspacemarines' && step === 'battle' ? (function () {
            var isCsmHuman = !(ai && idx === 1);
            var csmPopId = 'csm' + idx;
            var csmOpen = openPop === csmPopId;
            var dpLabel = (side.csmDefaultPact || 'auto') === 'off' ? 'Pacts Off' : 'Dark Pacts';
            var needFocus = phase === 'Command' && ap === idx && hasDet(side, 'Veterans of the Long War') && !side.focusOfHatredId;
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + (needFocus ? ' y' : '')}
                aria-expanded=${csmOpen}
                title="Click to configure Dark Pacts, Focus of Hatred & Marks of Chaos"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isCsmHuman ? 'pointer' : 'default',
                  border: needFocus ? '1.5px solid var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isCsmHuman) togglePop(csmPopId);
                }}>
                ${dpLabel}${needFocus ? ' \u26a1' : ''}${isCsmHuman ? ' \u25be' : ''}
              </button>
              ${csmOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${csmPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'aeldari' && step === 'battle' ? (function () {
            var isAeHuman = !(ai && idx === 1);
            var aePopId = 'ae' + idx;
            var aeOpen = openPop === aePopId;
            var aeH = R.getFactionHooks ? R.getFactionHooks('aeldari') : null;
            var mxT = (aeH && aeH.getMaxBattleFocusTokens) ? aeH.getMaxBattleFocusTokens(idx, ctx) : 2;
            var curTok = side.bfRound === bt.round && side.bfTokens != null ? side.bfTokens : mxT;
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + (curTok > 0 ? ' y' : '')}
                aria-expanded=${aeOpen}
                title="Click to spend Battle Focus tokens & cast Farseer / Spiritseer powers"
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isAeHuman ? 'pointer' : 'default' }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isAeHuman) togglePop(aePopId);
                }}>
                BF ${curTok}/${mxT}${isAeHuman ? ' \u25be' : ''}
              </button>
              ${aeOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${aePanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${side.f === 'gsc' && step === 'battle' ? (function () {
            var isGscHuman = !(ai && idx === 1);
            var gscPopId = 'gsc' + idx;
            var gscOpen = openPop === gscPopId;
            var gscH = R.getFactionHooks ? R.getFactionHooks('gsc') : null;
            var mxRp = (gscH && gscH.getStartingResurgencePoints) ? gscH.getStartingResurgencePoints(ctx) : 6;
            var curRp = side.gscRpInit && side.gscRp != null ? side.gscRp : mxRp;
            var hasDeadCult = unitsHud.some(function (u0) {
              return u0.p === idx && (u0.status === 'destroyed' || !(u0.models && u0.models.length)) &&
                gscH && gscH.getResurgenceCost && gscH.getResurgenceCost(u0) != null && gscH.getResurgenceCost(u0) <= curRp;
            });
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + (hasDeadCult ? ' y' : '')}
                aria-expanded=${gscOpen}
                title="Click to spend Cult Ambush Resurgence Points & Cult Icons"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isGscHuman ? 'pointer' : 'default',
                  border: hasDeadCult ? '1.5px solid var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isGscHuman) togglePop(gscPopId);
                }}>
                RP ${curRp}${hasDeadCult ? ' \u26a1' : ''}${isGscHuman ? ' \u25be' : ''}
              </button>
              ${gscOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${gscPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isSmChapter(side.f) && step === 'battle' ? (function () {
            var isSmHuman = !(ai && idx === 1);
            var smPopId = 'sm' + idx;
            var smOpen = openPop === smPopId;
            var SM0 = WH.smCombined || {};
            var docsOn = SM0.isDoctrinesActiveForSide ? SM0.isDoctrinesActiveForSide(side, side.f) : true;
            var oathOn = SM0.isOathActiveForSide ? SM0.isOathActiveForSide(side, side.f) : false;
            var activeDoc = side.smDoctrineRound === bt.round && side.smDoctrine && SM0.DOCTRINES && SM0.DOCTRINES[side.smDoctrine]
              ? SM0.DOCTRINES[side.smDoctrine].short
              : '';
            var needDocPick = phase === 'Command' && ap === idx && docsOn && !activeDoc &&
              ['devastator', 'tactical', 'assault'].some(function (dk) { return !SM0.canSelectDoctrine || SM0.canSelectDoctrine(side, dk, bt.round); });
            var needOathPick = phase === 'Command' && ap === idx && oathOn && !side.oathTargetId;
            var needQuarryPick = phase === 'Command' && ap === idx && side.f === 'whitescars' && hasDet(side, 'Spearpoint Task Force') && !side.wsQuarryId;
            var needGuillimanRevive = side.f === 'ultramarines' && unitsHud.some(function (u0) {
              return u0.p === idx && u0.name === 'Roboute Guilliman' && (u0.status === 'destroyed' || !(u0.models && u0.models.length)) && !u0.armourOfFateUsed;
            });
            var needVulkanObj = side.f === 'salamanders' && side.vulkanObjIdx == null &&
              unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && hasU(u0, "Vulkan He'stan"); });
            var needShaanPick = phase === 'Command' && ap === idx && side.f === 'ravenguard' &&
              unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.name === 'Aethon Shaan'; }) &&
              !unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.shaanChargeRound === bt.round; });
            var needMephQuick = phase === 'Command' && ap === idx && side.f === 'bloodangels' &&
              unitsHud.some(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.name === 'Chief Librarian Mephiston' && u0.mephistonQuickCast !== bt.round && !u0.bs; });
            var needVowedObj = side.f === 'darkangels' && hasDet(side, 'Inner Circle Task Force') && side.vowedObjIdx == null;
            var smAlert = isSmHuman && (needDocPick || needOathPick || needQuarryPick || needGuillimanRevive || needVulkanObj || needShaanPick || needMephQuick || needVowedObj);
            var smBtnTxt = activeDoc
              ? ('Doc: ' + activeDoc)
              : (oathOn && side.oathTargetId ? 'Oath \u2714' : (docsOn ? 'Doctrines' : 'Oath'));
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button
                className=${'chip' + ((activeDoc || smAlert) ? ' y' : '')}
                aria-expanded=${smOpen}
                title="Click to select Combat Doctrine, Strategic Acumen, Librarius Powers & Oath of Moment"
                style=${{
                  padding: '1px 6px',
                  fontWeight: 700,
                  cursor: isSmHuman ? 'pointer' : 'default',
                  border: smAlert ? '1.5px solid var(--ok)' : undefined,
                  boxShadow: smAlert ? '0 0 8px var(--ok)' : undefined
                }}
                onClick=${function (e) {
                  e.stopPropagation();
                  if (isSmHuman) togglePop(smPopId);
                }}>
                ${smBtnTxt}${smAlert ? ' \u26a1' : ''}${isSmHuman ? ' \u25be' : ''}
              </button>
              ${smOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${smPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isThousandSonsFid(side.f) && step === 'battle' ? (function () {
            var isTsHuman = !(ai && idx === 1);
            var tsPopId = 'ts' + idx, tsOpen = openPop === tsPopId;
            var tsAlert = isTsHuman && (phase === 'Command' || phase === 'Shooting') && ap === idx && side.doomboltRound !== bt.round;
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button className=${'chip' + (tsAlert ? ' y' : '')} aria-expanded=${tsOpen}
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isTsHuman ? 'pointer' : 'default' }}
                onClick=${function (e) { e.stopPropagation(); if (isTsHuman) togglePop(tsPopId); }}>
                Cabal${tsAlert ? ' \u26a1' : ''}${isTsHuman ? ' \u25be' : ''}
              </button>
              ${tsOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${tsPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isEmperorsChildrenFid(side.f) && step === 'battle' ? (function () {
            var isEcHuman = !(ai && idx === 1);
            var ecPopId = 'ec' + idx, ecOpen = openPop === ecPopId;
            var isCot = hasDet(side, 'Coterie of the Conceited');
            var pPts = side.ecPactPts != null ? side.ecPactPts : Math.max(0, (bt.round - 1) * 2);
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button className=${'chip' + (isCot && pPts > 0 ? ' y' : '')} aria-expanded=${ecOpen}
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isEcHuman ? 'pointer' : 'default' }}
                onClick=${function (e) { e.stopPropagation(); if (isEcHuman) togglePop(ecPopId); }}>
                ${isCot ? ('Pact ' + pPts) : 'Thrill'}${isEcHuman ? ' \u25be' : ''}
              </button>
              ${ecOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${ecPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isSororitasFid(side.f) && step === 'battle' ? (function () {
            var isSorHuman = !(ai && idx === 1);
            var sorPopId = 'sor' + idx, sorOpen = openPop === sorPopId;
            var mdCnt = (side.miracleDice || []).length;
            var sorAlert = isSorHuman && (side.miracleRollRound !== bt.round || mdCnt > 0);
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button className=${'chip' + (sorAlert ? ' y' : '')} aria-expanded=${sorOpen}
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isSorHuman ? 'pointer' : 'default' }}
                onClick=${function (e) { e.stopPropagation(); if (isSorHuman) togglePop(sorPopId); }}>
                MD ${mdCnt}${side.miracleRollRound !== bt.round ? ' \u26a1' : ''}${isSorHuman ? ' \u25be' : ''}
              </button>
              ${sorOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${sorPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isNecronsFid(side.f) && step === 'battle' ? (function () {
            var isNecHuman = !(ai && idx === 1);
            var necPopId = 'nec' + idx, necOpen = openPop === necPopId;
            var dmgCnt = unitsHud.filter(function (u0) { return u0.p === idx && u0.status === 'placed' && u0.reanimTurn !== curT && (dmgOf(u0) > 0 || bgAliveOf(u0) < bgStartOf(u0)); }).length;
            var necAlert = isNecHuman && phase === 'Command' && ap === idx && dmgCnt > 0;
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button className=${'chip' + (necAlert ? ' y' : '')} aria-expanded=${necOpen}
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isNecHuman ? 'pointer' : 'default' }}
                onClick=${function (e) { e.stopPropagation(); if (isNecHuman) togglePop(necPopId); }}>
                Reanim${dmgCnt ? (' ' + dmgCnt) : ''}${necAlert ? ' \u26a1' : ''}${isNecHuman ? ' \u25be' : ''}
              </button>
              ${necOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${necPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
          ${isAdmechFid(side.f) && step === 'battle' ? (function () {
            var isAdmHuman = !(ai && idx === 1);
            var admPopId = 'adm' + idx, admOpen = openPop === admPopId;
            var impNow = side.doctrinaImperative || '';
            var admAlert = isAdmHuman && phase === 'Command' && ap === idx && side.doctrinaRound !== bt.round;
            return html`<span className="hud-pop-wrap" style=${{ display: 'inline-block' }}>
              <button className=${'chip' + ((impNow || admAlert) ? ' y' : '')} aria-expanded=${admOpen}
                style=${{ padding: '1px 6px', fontWeight: 700, cursor: isAdmHuman ? 'pointer' : 'default' }}
                onClick=${function (e) { e.stopPropagation(); if (isAdmHuman) togglePop(admPopId); }}>
                ${impNow === 'protector' ? 'Protector' : impNow === 'conqueror' ? 'Conqueror' : 'Doctrinas'}${admAlert ? ' \u26a1' : ''}${isAdmHuman ? ' \u25be' : ''}
              </button>
              ${admOpen ? html`<div className="hud-popover wide" ref=${clampDropdownEl} onClick=${function (e) { e.stopPropagation(); }}>
                ${admPanel(params, { playerIdx: idx, compact: true })}
              </div>` : null}
            </span>`;
          })() : null}
        </span>
      </div>`;
    };

    return html`<div className="hud-bar">
      <div className="hud-zone">
        <div className="hud-round">${step === 'battle' ? ('Battle Round ' + Math.min(bt.round, 5) + ' of 5') : 'Deployment'}</div>
        <span className=${'hud-turn-pill p' + activeP}>${turnLabel}</span>
      </div>

      <div className="hud-zone">
        <div className="hud-phases">
          ${step === 'battle'
            ? PHASES.map(function (pName, i) {
                return html`<span key=${pName} style=${{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                  <span className=${'hud-phase' + (i === bt.ph && !over ? ' active' : '')}>${pName}</span>
                  ${i < PHASES.length - 1 ? html`<span className="hud-phase-sep">▸</span>` : null}
                </span>`;
              })
            : html`<span className="hud-sub">Map: <b>${mapTitle}</b> · Defender: Player ${(roll.defender != null ? roll.defender : (roll.win || 0)) ? 'B' : 'A'} (deploys 1st)</span>`}
        </div>
        ${step === 'battle' ? html`<div className="hud-sub">1st: Player ${first ? 'B' : 'A'} · 2nd: Player ${first ? 'A' : 'B'} · ${mapTitle}</div>` : null}
      </div>

      <div className="hud-zone">
        <div className="hud-score-stack">
          ${renderScoreLine(0)}
          ${renderScoreLine(1)}
        </div>
      </div>

      <div className="hud-zone">
        <div className="hud-obj-stack">
          ${renderObjDrop(0)}
          ${renderObjDrop(1)}
        </div>
      </div>

      <div className="hud-zone" style=${{ alignItems: 'flex-end' }}>
        ${S().renderOptionsMenu ? S().renderOptionsMenu(state, actions) : null}
      </div>
    </div>`;
  }

  function unitPhaseNote(x, state, ctx, fs) {
    var R = WH.rules || {};
    var ph = getPhase(state, ctx);
    var ap = getAP(state, ctx);
    var units = ctx.units || state.units || [];

    if (ph === 'Command') {
      var needsBs = R.needsBattleshock11e
        ? R.needsBattleshock11e(x, ctx)
        : (x.p === ap && !x.tested && (R.half(x) || x.bs));
      if (needsBs) return 'BS test!';
      if (x.bs) return 'Battleshocked';
      return x.tested ? 'tested' : 'ready';
    }
    if (ph === 'Movement') {
      if (!x.mv) return 'not moved';
      return x.mv.locked ? (x.mv.moved ? x.mv.type : 'stationary') : (x.mv.type + '...');
    }
    if (ph === 'Shooting') {
      if (x.seededSpores) return 'seeded';
      var keepShNote = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(x, ctx) : (x.kt === 'con');
      if (x.cl && !keepShNote) return 'cleansed';
      if (x.plundered && !keepShNote) return 'plundered';
      if (x.selectedToShoot) return '✔ shot';
      var rCnt = (R.WPof ? R.WPof(x, ctx) : []).filter(function (w) { return w.t === 'r' && R.usable(w); }).length;
      if (!rCnt) return 'no ranged';
      var blk = R.cant ? R.cant(x, null, ctx) : '';
      return blk || 'ready';
    }
    if (ph === 'Charge') {
      if (x.chg) return '✔ charged';
      if (x.cd) return 'attempted';
      if (R.canDeclareCharge11e) {
        var chk = R.canDeclareCharge11e(x, ctx);
        return chk.ok ? ('charge ' + chk.minDist.toFixed(1) + '"') : (chk.why || 'ineligible');
      }
      var cBlk = R.cantCh ? R.cantCh(x, ctx) : '';
      return cBlk || 'ready';
    }
    if (ph === 'Fight') {
      if (x.fought) return '✔ fought';
      if (units.some(function (z) { return z.cof && !z.fought && z.id !== x.id; })) return 'waiting';
      if (!(R.engU && R.engU(x, ctx).length)) return 'not engaged';
      if (fs.fbq.length && !fs.fbq.some(function (z) { return z.id === x.id; }) && !x.cof) return 'waiting';
      if (fs.ff && !fst(x, state, ctx) && !x.cof) return 'after FF';
      return x.pi || (state.pin && state.pin.uid === x.id) ? 'piled in' : 'ready';
    }
    return x.bs ? 'BS' : 'active';
  }

  function leftUnitsPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    if (state.step !== 'battle') {
      return html`<div>${unitList(0, params)}${unitList(1, params)}</div>`;
    }

    var R = WH.rules || {};
    var SP = WH.sprites || null;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '' }, { f: '' }];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var fs = getFightState(state, ctx);
    var ai = !!state.ai;
    var myP = ai ? 0 : (phase === 'Fight' ? fs.fp : ap);
    var myFid = (arm[myP] && arm[myP].f) || '';
    var enFid = (arm[1 - myP] && arm[1 - myP].f) || '';
    var badgeMap = SP && SP.computeUnitBadges ? SP.computeUnitBadges(units, arm) : {};
    var isMyActionTurn = !state.aiTurn && (phase === 'Fight' ? fs.fp === myP : ap === myP);

    var myPlaced = units.filter(function (x) { return x.p === myP && x.status === 'placed'; });
    var myEmbarked = units.filter(function (x) { return x.p === myP && x.status === 'embarked'; });
    var myReserves = units.filter(function (x) { return x.p === myP && x.status === 'reserves'; });
    var enAlive = units.filter(function (x) { return x.p !== myP && x.status !== 'destroyed'; });

    var onSelectUnit = function (x) {
      if (state.aiTurn) return;
      if (phase === 'Movement') {
        if (actions.pickIds) actions.pickIds((x.models || []).map(function (m) { return m.id; }), x.id);
      } else if (phase === 'Fight') {
        var wF = '';
        if (x.fought) wF = 'already fought';
        else if (units.some(function (z) { return z.cof && !z.fought && z.id !== x.id; })) wF = 'Counter-Offensive: another unit fights next';
        else if (!(R.engU && R.engU(x, ctx).length)) wF = 'not In Combat';
        else if (fs.fbq.length && !fs.fbq.some(function (z) { return z.id === x.id; }) && !x.cof) {
          wF = x.p === ap ? 'The opponent fights back first' : 'Only engaged defenders fight back now';
        } else if (fs.ff && !fst(x, state, ctx) && !x.cof) {
          wF = 'Fights First: only units with Fights First may fight now';
        }
        if (actions.selFight) actions.selFight(x, wF);
      } else if (actions.setMu) {
        actions.setMu(x.id);
      }
    };

    var trLabelOf = function (tid) {
      var tr = units.find(function (z) { return z.id === tid; });
      return tr ? tr.label : 'Transport';
    };

    return html`<div>
      <div className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '3px' }}>
        ${tag(myP)} On Board (${myPlaced.length})
      </div>
      ${myPlaced.length
        ? myPlaced.map(function (x) {
            var liveM = (x.models || []).length;
            var note = unitPhaseNote(x, state, ctx, fs);
            var colCls = isMyActionTurn ? ucol(x, state, ctx) : '';
            var isDamaged = R.brk && R.brk(x);
            var bdg = badgeMap[x.id] || '';
            return html`<button key=${x.id}
              className=${'u' + (state.mu === x.id ? ' act' : '') + colCls}
              onClick=${function () { onSelectUnit(x); }}
              ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
              <div style=${{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                ${SP && SP.renderRosterThumb ? SP.renderRosterThumb(x, myFid) : null}
                <div style=${{ minWidth: 0, flex: 1 }}>
                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px' }}>
                    <span style=${{ fontWeight: state.mu === x.id ? 700 : 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      ${bdg ? html`<span className="chip" style=${{ padding: '0 4px', marginRight: '4px', fontWeight: 700, fontSize: '10px' }}>${bdg}</span>` : null}${x.label}
                    </span>
                    <small className="mute" style=${{ whiteSpace: 'nowrap' }}>${liveM}/${x.n}</small>
                  </div>
                  <small className="mute">
                    ${note}${x.bs ? ' · Battleshocked' : ''}${isDamaged ? ' · Damaged' : ''}
                  </small>
                </div>
              </div>
            </button>`;
          })
        : html`<p className="mute" style=${{ margin: '2px 0', fontSize: '12px' }}>No units on board.</p>`}

      ${myEmbarked.length ? html`<div style=${{ marginTop: '6px' }}>
        <div className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
          Embarked (${myEmbarked.length})
        </div>
        ${myEmbarked.map(function (x) {
          return html`<div key=${x.id} className="row" style=${{ fontSize: '12px' }} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
            <span>${x.label}</span>
            <small>in ${trLabelOf(x.inT)}</small>
          </div>`;
        })}
      </div>` : null}

      ${myReserves.length ? html`<div style=${{ marginTop: '6px' }}>
        <div className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
          Reserves (${myReserves.length})
        </div>
        ${myReserves.map(function (x) {
          var canArrive = phase === 'Movement' && isMyActionTurn && bt.round >= 2;
          return canArrive
            ? html`<button key=${x.id} className=${'u' + (state.rs === x.id ? ' act' : ' sg')}
                onClick=${function () { if (actions.selRes) actions.selRes(x.id); }}
                ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
                ${x.label} <small>Click to deploy (${R.hasDeepStrike11e && R.hasDeepStrike11e(x, ctx) ? 'Deep Strike' : 'Ingress'})</small>
              </button>`
            : html`<div key=${x.id} className="row" style=${{ fontSize: '12px' }} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
                <span>${x.label}</span>
                <small>Reserves${bt.round < 2 ? ' (R2+)' : ''}</small>
              </div>`;
        })}
      </div>` : null}

      <details style=${{ marginTop: '8px' }}>
        <summary className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
          ${tag(1 - myP)} Enemy Units (${enAlive.length})
        </summary>
        <div style=${{ marginTop: '4px' }}>
          ${enAlive.length
            ? enAlive.map(function (x) {
                var liveM = (x.models || []).length;
                var eBdg = badgeMap[x.id] || '';
                return html`<div key=${x.id} className="row" style=${{ fontSize: '12px' }} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
                  <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    ${SP && SP.renderRosterThumb ? SP.renderRosterThumb(x, enFid) : null}
                    <span>${eBdg ? html`<span className="chip" style=${{ padding: '0 4px', marginRight: '3px', fontWeight: 700, fontSize: '10px' }}>${eBdg}</span>` : null}${x.label}</span>
                  </span>
                  <small>${x.status === 'placed' ? (liveM + '/' + x.n + 'm') : x.status}${x.bs ? ' · BS' : ''}</small>
                </div>`;
              })
            : html`<small className="mute">All enemy units destroyed.</small>`}
        </div>
      </details>
    </div>`;
  }

  function leftCpPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var cp = ctx.cp || state.cp || [0, 0];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var st = computeStratOptions(state, ctx);
    var activeHuman = ai ? 0 : ap;

    var discountUnits = units.filter(function (z) {
      return z.p === activeHuman && z.status === 'placed' && !z.freeStratUsed &&
        (hasU(z, 'Grand Master') || z.name === 'Grand Master in Nemesis Dreadknight' ||
         hasU(z, 'Commander Farsight') || hasU(z, 'Kroot War Shaper') ||
         z.name === 'Hyperadapted Raveners' || z.name === "Von Ryan's Leapers" ||
         (/^(Hive Tyrant|Winged Hive Tyrant)$/.test(z.name || '') && z.willRound !== bt.round) ||
         (hasU(z, 'Ursula Creed') && z.creedRound !== bt.round) ||
         (z.name === 'Canis Rex' && z.freebladeTurn !== getTNo(state, ctx)) ||
         (z.name === '\u00dbthar the Destined' && !((ctx.arm || state.arm || [])[activeHuman] && (ctx.arm || state.arm || [])[activeHuman].utharGrimRound === getBT(state, ctx).round)) ||
         (hasU(z, 'Memnyr Strategist') && z.memnyrPredRound !== getBT(state, ctx).round) ||
         (isSmChapter((arm[activeHuman] || {}).f) && (hasU(z, /^Captain\b/) || /\bChapter Master\b/i.test(z.kw || ''))) ||
         (z.name === 'Daemon Prince of Khorne' && !(arm[activeHuman] && arm[activeHuman].dpSlaughterRound === bt.round)));
    });

    var stratNames = {
      ow: 'Overwatch', rr: 'Re-Roll', gg: 'Go to Ground', co: 'Counter-Offensive',
      ec: 'Epic Challenge', exp: 'Explosives', ci: 'Crushing Impact', hi: 'Heroic Intervention'
    };
    var usedSummary = [0, 1].map(function (plIdx) {
      var used = ['ow', 'rr', 'gg', 'co', 'ec', 'exp', 'ci', 'hi']
        .filter(function (n) { return !st.canS(plIdx, n); })
        .map(function (n) { return stratNames[n]; });
      return 'P' + (plIdx ? 'B' : 'A') + ': ' + (used.join(', ') || 'none');
    }).join(' \u00b7 ');

    // Show Faction Army Rule trackers in left panel outside active Command (when Command panel already renders them on the right)
    var activeCmdHumanFac = (phase === 'Command' && !(ai && ap === 1) && arm[ap]) ? arm[ap].f : '';
    var showWeLeft = activeCmdHumanFac !== 'worldeaters';
    var showIkLeft = activeCmdHumanFac !== 'imperialknights';
    var showCkLeft = activeCmdHumanFac !== 'chaosknights';
    var showLovLeft = activeCmdHumanFac !== 'votann';
    var showCdLeft = activeCmdHumanFac !== 'chaosdaemons';
    var showCsmLeft = activeCmdHumanFac !== 'chaosspacemarines';
    var showAeLeft = activeCmdHumanFac !== 'aeldari';
    var showGscLeft = activeCmdHumanFac !== 'gsc';
    var showSmLeft = !isSmChapter(activeCmdHumanFac);
    var showTsLeft = !isThousandSonsFid(activeCmdHumanFac);
    var showEcLeft = !isEmperorsChildrenFid(activeCmdHumanFac);
    var showSorLeft = !isSororitasFid(activeCmdHumanFac);
    var showNecLeft = !isNecronsFid(activeCmdHumanFac);
    var showAdmLeft = !isAdmechFid(activeCmdHumanFac);

    return html`<div>
      <div className="row" style=${{ alignItems: 'center', marginBottom: '4px' }}>
        <span className="sans" style=${{ fontSize: '11.5px', fontWeight: 700 }}>
          ${ai ? 'Your CP: ' + cp[0] : 'CP \u2014 P_A: ' + cp[0] + ' \u00b7 P_B: ' + cp[1]}
        </span>
        <small className="mute">${phase}</small>
      </div>

      ${discountUnits.length ? html`<div className="ok sans" style=${{ fontSize: '11px', marginBottom: '4px' }}>
        \u22121 CP aura ready: ${discountUnits.map(function (z) { return z.label; }).join(', ')}
      </div>` : null}

      ${showWeLeft ? html`<div style=${{ marginBottom: '6px' }}>${wePanel(params, { compact: true })}</div>` : null}
      ${showIkLeft ? html`<div style=${{ marginBottom: '6px' }}>${ikPanel(params, { compact: true })}</div>` : null}
      ${showCkLeft ? html`<div style=${{ marginBottom: '6px' }}>${ckPanel(params, { compact: true })}</div>` : null}
      ${showLovLeft ? html`<div style=${{ marginBottom: '6px' }}>${lovPanel(params, { compact: true })}</div>` : null}
      ${showCdLeft ? html`<div style=${{ marginBottom: '6px' }}>${cdPanel(params, { compact: true })}</div>` : null}
      ${showCsmLeft ? html`<div style=${{ marginBottom: '6px' }}>${csmPanel(params, { compact: true })}</div>` : null}
      ${showAeLeft ? html`<div style=${{ marginBottom: '6px' }}>${aePanel(params, { compact: true })}</div>` : null}
      ${showGscLeft ? html`<div style=${{ marginBottom: '6px' }}>${gscPanel(params, { compact: true })}</div>` : null}
      ${showSmLeft ? html`<div style=${{ marginBottom: '6px' }}>${smPanel(params, { compact: true })}</div>` : null}
      ${showTsLeft ? html`<div style=${{ marginBottom: '6px' }}>${tsPanel(params, { compact: true })}</div>` : null}
      ${showEcLeft ? html`<div style=${{ marginBottom: '6px' }}>${ecPanel(params, { compact: true })}</div>` : null}
      ${showSorLeft ? html`<div style=${{ marginBottom: '6px' }}>${sorPanel(params, { compact: true })}</div>` : null}
      ${showNecLeft ? html`<div style=${{ marginBottom: '6px' }}>${necPanel(params, { compact: true })}</div>` : null}
      ${showAdmLeft ? html`<div style=${{ marginBottom: '6px' }}>${admPanel(params, { compact: true })}</div>` : null}

      ${renderInteractiveStratList(params, ai ? 0 : null)}

      ${stratHeal(params)}
      ${pounceO(params)}
      ${gkGatePanel(params)}
      ${tyrOpponentPanel(params)}
      ${phase !== 'Command' ? drPanel(params) : null}

      <div className="mute" style=${{ fontSize: '11px', marginTop: '5px', borderTop: '1px dotted var(--line)', paddingTop: '3px' }}>
        <b>Used (15.01):</b> ${usedSummary}
      </div>
    </div>`;
  }

  function rightAdvanceBar(params) {
    var p = unpack(params);
    var state = p.state, actions = p.actions;
    var meta = state.advanceMeta || { label: 'Next Phase ›', disabled: !!state.over, aiWait: false };
    return html`<button
      className=${'go btn-advance' + (meta.aiWait ? ' ai-wait' : '')}
      disabled=${!!meta.disabled}
      onClick=${function () {
        if (actions.advancePrimary) actions.advancePrimary();
        else if (actions.nextPhase) actions.nextPhase();
      }}>
      ${meta.label}
    </button>`;
  }

  function rightAiSummary(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx;
    var Modals = (WH.ui && WH.ui.modals) || {};
    if (state.aiRep && Modals.repModal) {
      return Modals.repModal(params, { inline: true });
    }
    if (state.lastAiRep && Modals.repModal) {
      return Modals.repModal(params, { inline: true, rep: state.lastAiRep, isPast: true });
    }
    var prof = AI().getActiveProfile ? AI().getActiveProfile(ctx, 1) : null;
    return html`<p className="mute" style=${{ margin: 0, fontSize: '12px' }}>
      ${state.ai
        ? ('Player B (AI) ready' + (prof && prof.label ? ' — ' + prof.label : '') + '. AI action summaries and dice reports appear here.')
        : 'AI control is OFF (2-player hotseat mode).'}
    </p>`;
  }

  function rightActionsPanel(params) {
    return battlePanel(params);
  }

  WH.ui.panels = {
    topHudBar: topHudBar,
    leftUnitsPanel: leftUnitsPanel,
    leftCpPanel: leftCpPanel,
    rightAdvanceBar: rightAdvanceBar,
    rightAiSummary: rightAiSummary,
    rightActionsPanel: rightActionsPanel,
    topScoreBar: topScoreBar,
    cpQuickPanel: cpQuickPanel,
    trackerPanel: trackerPanel,
    stratPanel: stratPanel,
    stratPanel0: stratPanel0,
    gkGatePanel: gkGatePanel,
    stratHeal: stratHeal,
    drPanel: drPanel,
    wePanel: wePanel,
    ikPanel: ikPanel,
    ckPanel: ckPanel,
    lovPanel: lovPanel,
    cdPanel: cdPanel,
    csmPanel: csmPanel,
    csmCombat: csmCombat,
    aePanel: aePanel,
    aeCombat: aeCombat,
    gscPanel: gscPanel,
    gscCombat: gscCombat,
    smPanel: smPanel,
    smCombat: smCombat,
    tsPanel: tsPanel,
    tsCombat: tsCombat,
    ecPanel: ecPanel,
    ecCombat: ecCombat,
    sorPanel: sorPanel,
    necPanel: necPanel,
    admPanel: admPanel,
    pounceO: pounceO,
    cmdPanel: cmdPanel,
    armyPanel: armyPanel,
    ktPanel: ktPanel,
    dgPanel: dgPanel,
    dgTally: dgTally,
    healCmd: healCmd,
    movePanel: movePanel,
    jumpPanel: jumpPanel,
    resPanel: resPanel,
    transPanel: transPanel,
    disPanel: disPanel,
    dgMove: dgMove,
    healMove: healMove,
    combatPanel: combatPanel,
    meleeSteps: meleeSteps,
    secondaryActionsBox: secondaryActionsBox,
    cleanseBtn: cleanseBtn,
    plunderBtn: plunderBtn,
    reconPanel: reconPanel,
    dgShoot: dgShoot,
    ckShoot: ckShoot,
    lovShoot: lovShoot,
    ggPanel: ggPanel,
    epBtn: epBtn,
    aerO: aerO,
    chargePanel: chargePanel,
    conPanel: conPanel,
    allocPanel: allocPanel,
    endPanel2: endPanel2,
    aiPanel: aiPanel,
    battlePanel: battlePanel,
    deploySidebar: deploySidebar,
    unitList: unitList,
    embarkOpts: embarkOpts
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
