// js/rules-worldeaters.js
// 11th Edition weapon keywords ([LANCE], [TWIN-LINKED], [CLEAVE X]) and 6" Pile-in /
// Consolidate support for World Eaters' Rage-fuelled Invigoration Blessing.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var R = (WH.rules = WH.rules || {});

  function regKw(code, def) {
    if (WH.keywords && WH.keywords[code]) return WH.keywords[code];
    return typeof WH.registerKeyword === 'function'
      ? WH.registerKeyword(code, def)
      : ((WH.keywords = WH.keywords || {})[code] = Object.assign({ code: code }, def));
  }

  /* ---- 1. 11th Edition Weapon Keywords: Lance, Twin-linked (TL), Cleave X ---- */

  regKw('Lance', {
    label: 'Lance',
    pattern: /\bLance\b/gi,
    priority: 72,
    onWoundMods: function (state, ctx) {
      if (ctx && ctx.c && ctx.c.kind === 'melee' && ctx.u && ctx.u.chg) {
        state.wm = (state.wm || 0) + 1;
        state.cw = (state.cw || []).concat([['ok', 'Lance: +1 to Wound (unit charged this turn).']]);
      }
    }
  });

  regKw('TL', {
    label: 'Twin-linked',
    pattern: /\b(?:TL|[Tt]win-[Ll]inked)\b/g,
    shortPattern: /\bTL\b/g,
    priority: 72,
    onWoundMods: function (state) {
      state.wra = true;
    }
  });

  regKw('Cleave', {
    label: 'Cleave',
    pattern: /\bCleave(?:\s+(\d+))?\b/gi,
    format: function (match, n) { return n ? 'Cleave ' + n : 'Cleave'; },
    priority: 72,
    parseValue: function (kwStr) {
      var m = /\bCleave(?:\s+(\d+))?\b/i.exec(kwStr || '');
      return m ? (m[1] ? +m[1] : 1) : 0;
    },
    onAttackMods: function (state, ctx) {
      if (!ctx || !ctx.c || ctx.c.kind !== 'melee' || !state.models) return;
      var cVal = this.parseValue((ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw)) || '');
      var bonus = cVal * Math.floor((ctx.tm != null ? ctx.tm : (state.tm || 0)) / 5);
      if (bonus > 0) {
        state.models = state.models.map(function (e) {
          return Object.assign({}, e, { b: (e.b || 0) + bonus });
        });
      }
    }
  });

  if (typeof R.addGlossaryEntry === 'function') {
    R.addGlossaryEntry('Weapon Keywords (11th Edition)', 'Cleave X', 'Melee counterpart to Blast: add +X Attack dice per 5 models in the target unit (rounded down) when focusing all of that weapon\u2019s attacks into one unit.');
    R.addGlossaryEntry('Weapon Keywords (11th Edition)', 'Lance', 'Adds +1 to the Wound roll if the bearer\u2019s unit made a Charge move this turn.');
    R.addGlossaryEntry('Weapon Keywords (11th Edition)', 'Twin-linked (TL)', 'Re-roll the Wound roll for attacks made with this weapon.');
    R.addGlossaryEntry('Combat, Terrain & Morale (11th Edition)', 'Blessings of Khorne', 'At the start of each battle round, World Eaters roll 8D6 and spend matching doubles/triples to activate up to 2 Blessings for the battle round.');
  }

  /* ---- 2. 6" Pile-in & Consolidation Hook for Rage-fuelled Invigoration ---- */

  function wePileLimit(u, ctx) {
    if (!u || !R.getFactionHooks) return 3;
    var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
    var fid = C.arm && u.p != null && C.arm[u.p] && C.arm[u.p].f;
    if (fid !== 'worldeaters') return 3;
    var h = R.getFactionHooks('worldeaters');
    return (h && typeof h.pileConsolidateMax === 'function') ? h.pileConsolidateMax(u, C) : 3;
  }

  var basePileErr = R.pileErr;
  if (typeof basePileErr === 'function' && !basePileErr._weWrapped) {
    var wrappedPileErr = function (u, m, s, n, oth, ctx) {
      if (wePileLimit(u, ctx) < 6) return basePileErr(u, m, s, n, oth, ctx);
      var G = WH.geometry || {};
      var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
      var B = C.board, T = C.terrain;
      var foundO = s.tid ? C.all.find(function (z) { return z.id === s.tid; }) : null;
      var o = foundO || { x: s.tx != null ? s.tx : s.x, y: s.ty != null ? s.ty : s.y, n: s.tn || 'target', r: 1e-6 };
      var d = G.dist(n, s), rad = G.rOf ? G.rOf(m) : (m.r || 0.7);

      if (d > 1e-9 && C.all.some(function (z) {
        return z.placed !== false && z.p !== u.p && G.ed(Object.assign({}, m, { x: s.x, y: s.y }), z) <= 1e-6;
      })) return m.n + ' is in base-to-base contact with an enemy model and cannot move (12.03).';
      if (d > 6 + 1e-9) return m.n + ' would move ' + d.toFixed(1) + ' Units; limit is 6 (Rage-fuelled Invigoration).';

      var movedM = Object.assign({}, m, n), shapeArg = G.isR(m) ? m : rad;
      if (G.inBoard && !G.inBoard(movedM, B, rad)) return m.n + ' would leave the board.';
      if (G.hitW(s, n, shapeArg, T) && !/Infantry|Beast|Swarm|Mobile|Fly/i.test(u.kw || '')) return m.n + ' cannot move through or end inside a wall.';
      if (G.hitW(n, n, shapeArg, T)) return m.n + ' cannot end inside a wall.';

      var en = s.tid && foundO ? G.ed(movedM, foundO) : G.dist(n, o);
      if (d > 1e-9 && en > s.d0 - 1e-9) {
        var sl = s.tid && s.d0 <= G.ENGAGEMENT_RANGE + 1e-9 && d <= 1 + 1e-9 && en <= G.ENGAGEMENT_RANGE + 1e-9;
        if (!sl) return m.n + ' must end closer to its closest enemy model (' + ((o && o.n) || 'target') + '), or slide up to 1 Unit staying within 2" Engagement Range.';
      }
      if (/Vehicle/.test(u.kw || '') && G.inRuin(movedM, T)) return m.n + ' (a Vehicle) cannot end Inside a Ruin.';
      if ((oth || []).some(function (z) { return z.placed !== false && G.ovl(z, movedM); })) return m.n + ' would overlap another model.';
      if (R.blockers && R.blockers(u, C).some(function (z) { return G.blkSeg(s, n, m, z); })) return m.n + ' cannot move through an enemy model.';
      return '';
    };
    wrappedPileErr._weWrapped = true;
    R.pileErr = wrappedPileErr;
  }

  R.wePileLimit = wePileLimit;
})(typeof globalThis !== 'undefined' ? globalThis : window);