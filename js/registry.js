// js/registry.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  [
    'factions', 'weapons', 'aiProfiles', 'aiFactions', 'maps', 'mapsAPI',
    'objectiveTypes', 'terrainTypes', 'keywords', 'geometry', 'rules', 'ai', 'tests'
  ].forEach(function (k) { WH[k] = WH[k] || {}; });
  WH.rulesExtensions = WH.rulesExtensions || WH.rules;

  var OBJ_TABLES = [
    'INVL', 'AB', 'DB', 'DET', 'DPC', 'EPIC', 'ALT', 'MAXM',
    'SZ', 'CAP', 'FDECK', 'V_DIM', 'ARMYRULE', 'SCOUTS_11E', 'KT', 'radiusFns', 'hooks'
  ];
  var SET_TABLES = [
    'DEEP_STRIKE_11E', 'INFILTRATORS_11E',
    'ROLE_SCREEN_11E', 'ROLE_ARTILLERY_11E', 'ROLE_GUNLINE_11E',
    'STRATEGIC_COMMANDER_11E', 'TACTICAL_LEADER_11E', 'STEALTH_11E', 'SUPER_HEAVY_WALKER_11E'
  ];
  var FACTION_OBJ_MAP = [
    ['INVL', 'invulns'], ['DB', 'detachmentDesc'], ['DET', 'detachmentRuleNames'],
    ['DPC', 'detachmentCosts'], ['EPIC', 'leaders'], ['ALT', 'wargear'],
    ['MAXM', 'maxMult'], ['SZ', 'squadSizes'], ['CAP', 'transportCap'],
    ['FDECK', 'firingDeck'], ['V_DIM', 'vehicleDims'], ['SCOUTS_11E', 'scouts'],
    ['KT', 'katah']
  ];

  function ensureDataTables() {
    var D = (WH.data = WH.data || {});
    OBJ_TABLES.forEach(function (k) { D[k] = D[k] || {}; });
    SET_TABLES.forEach(function (k) {
      if (!(D[k] instanceof Set)) D[k] = new Set(Array.isArray(D[k]) ? D[k] : []);
    });
    if (!D.GL && WH.rules && Array.isArray(WH.rules.GL)) D.GL = WH.rules.GL;
    return D;
  }

  ensureDataTables();

  /* Shared canonical terrain normalizer used across geometry, maps, and combat-rules */
  function normTerrain(raw) {
    if (!raw) return { obj: [], ruin: [], crater: [], wall: [], tunnel: [] };
    var out = {
      obj: Array.isArray(raw.obj) ? raw.obj : [],
      ruin: Array.isArray(raw.ruin) ? raw.ruin : [],
      crater: Array.isArray(raw.crater) ? raw.crater : (Array.isArray(raw.cra) ? raw.cra : []),
      wall: Array.isArray(raw.wall) ? raw.wall : [].concat(raw.wallx || [], raw.wally || [], raw.lwall || []),
      tunnel: Array.isArray(raw.tunnel) ? raw.tunnel : []
    };
    if (WH.terrainTypes) {
      Object.keys(WH.terrainTypes).forEach(function (tid) {
        if (!out[tid] && Array.isArray(raw[tid])) out[tid] = raw[tid];
      });
    }
    return out;
  }

  /* ---- Parsers & Weapon Helpers ---- */

  function parseNum(v, fallback) {
    var defVal = fallback != null ? fallback : 0;
    if (v == null) return defVal;
    var s = String(v).trim();
    if (!s || s === '-' || s === '?') return defVal;
    var n = +s;
    return isNaN(n) ? defVal : n;
  }

  function parseSkill(v) {
    var m = v == null ? null : /^(\d+)\+?$/.exec(String(v).trim());
    return m && +m[1] > 0 ? +m[1] : null;
  }

  function weaponKey(w) {
    return w ? [
      w.n || '', w.t || '', w.R != null ? w.R : '', w.A != null ? w.A : '',
      w.k != null ? w.k : '', w.S != null ? w.S : '', w.AP != null ? w.AP : '',
      w.D != null ? w.D : '', w.kw || '', w.tag || '', w.own || ''
    ].join('|') : '';
  }

  function pushUniqueWeapon(list, w) {
    if (!w) return;
    var key = weaponKey(w);
    if (!list.some(function (x) { return weaponKey(x) === key; })) list.push(w);
  }

  function parseUnitLine(l) {
    if (l && typeof l === 'object') return Object.assign({}, l);
    var p = String(l || '').split('|');
    return {
      name: (p[0] || '').trim(),
      cost: parseNum(p[1], 0),
      n: parseNum(p[2], 1),
      kw: (p[3] || '').trim(),
      stats: (p[4] || '').trim()
    };
  }

  function P(s) {
    if (Array.isArray(s)) {
      return s
        .map(function (item) { return typeof item === 'string' ? item.trim() : item; })
        .filter(Boolean)
        .map(parseUnitLine);
    }
    return String(s || '').trim().split('\n')
      .map(function (l) { return l.trim(); })
      .filter(Boolean)
      .map(parseUnitLine);
  }

  function PW(s) {
    if (s && typeof s === 'object') {
      return Object.assign({}, s, {
        k: typeof s.k === 'number' && !isNaN(s.k) && s.k > 0 ? s.k : parseSkill(s.k)
      });
    }
    var p = String(s || '').split('|');
    return {
      n: (p[0] || '').trim(),
      t: (p[1] || '').trim(),
      R: parseNum(p[2], 0),
      A: (p[3] || '').trim(),
      k: parseSkill(p[4]),
      S: parseNum(p[5], 0),
      AP: parseNum(p[6], 0),
      D: (p[7] || '').trim(),
      kw: (p[8] || '').trim()
    };
  }

  function parseWeaponLine(l, out) {
    var line = String(l || '').trim();
    if (!line) return;
    var idx = line.indexOf('|');
    var u = (idx < 0 ? line : line.slice(0, idx)).trim();
    if (u) pushUniqueWeapon((out[u] = out[u] || []), PW(idx < 0 ? '' : line.slice(idx + 1)));
  }

  function parseWeaponsBlock(s, target) {
    var out = target || WH.weapons;
    if (!s) return out;
    if (typeof s === 'string') {
      s.trim().split('\n').forEach(function (l) { parseWeaponLine(l, out); });
    } else if (Array.isArray(s)) {
      s.forEach(function (item) {
        if (typeof item === 'string') parseWeaponLine(item, out);
        else if (item && typeof item === 'object' && item.u) pushUniqueWeapon((out[item.u] = out[item.u] || []), PW(item));
      });
    } else if (typeof s === 'object') {
      Object.keys(s).forEach(function (u) {
        var dst = (out[u] = out[u] || []);
        (Array.isArray(s[u]) ? s[u] : [s[u]]).forEach(function (item) { pushUniqueWeapon(dst, PW(item)); });
      });
    }
    return out;
  }

  function usableWeapon(w) {
    if (!w) return false;
    var hasSkill = typeof w.k === 'number' && !isNaN(w.k) && w.k > 0;
    var atk = w.A != null ? String(w.A).trim() : '';
    return (hasSkill || /Torrent/i.test(w.kw || '')) && atk !== '' && atk !== '?';
  }

  function defaultCCW(factionId, override) {
    var fid = String(factionId || '').toLowerCase();
    var isOrk = fid === 'orcs' || fid === 'orks';
    var base = {
      n: 'Close Combat Weapon', t: 'm', R: 0,
      A: isOrk ? '2' : '1', k: fid === 'tau' ? 5 : 4, S: isOrk ? 4 : 3, AP: 0, D: '1', kw: ''
    };
    return override ? Object.assign(base, override) : base;
  }

  function ensureCloseCombatWeapons(factionId) {
    (factionId ? [factionId] : Object.keys(WH.factions)).forEach(function (fid) {
      var fac = WH.factions[fid];
      if (!fac || !Array.isArray(fac.units)) return;
      fac.units.forEach(function (u) {
        var list = (WH.weapons[u.name] = WH.weapons[u.name] || []);
        if (!list.some(function (w) { return w.t === 'm' && usableWeapon(w); })) {
          list.push(defaultCCW(fid, fac.ccwFallback));
        }
      });
    });
  }

  function addSetItems(setObj, items) {
    if (setObj && items) (Array.isArray(items) ? items : Array.from(items)).forEach(function (v) { setObj.add(v); });
  }

  function mergeAbilities(target, src) {
    if (!src) return;
    var keyOf = function (e) { return Array.isArray(e) ? e.join('||') : (e && typeof e === 'object' ? JSON.stringify(e) : String(e)); };
    Object.keys(src).forEach(function (uName) {
      var entries = Array.isArray(src[uName]) ? src[uName] : [src[uName]];
      var list = (target[uName] = target[uName] || []);
      var seen = new Set(list.map(keyOf));
      entries.forEach(function (e) {
        var k = keyOf(e);
        if (!seen.has(k)) { seen.add(k); list.push(e); }
      });
    });
  }

  /* ---- Shared Faction Utilities (WH.factionUtils) ---- */

  function isFaction(army, fid) {
    if (!army || !fid) return false;
    if (army.f === fid) return true;
    return (fid === 'orcs' || fid === 'orks') && (army.f === 'orcs' || army.f === 'orks');
  }

  function hasDet(army, detName) {
    return !!(army && Array.isArray(army.dets) && army.dets.indexOf(detName) !== -1);
  }

  function hasUnitOrLeader(u, match) {
    if (!u || !match) return false;
    if (match instanceof RegExp) return match.test(u.name || '') || !!(u.ldr && match.test(u.ldr));
    return u.name === match || u.ldr === match;
  }

  function tNoOf(ctx) {
    if (!ctx) return 0;
    return typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx.tNo != null ? ctx.tNo : 0);
  }

  function roundOf(ctx) {
    return (ctx && (ctx.round != null ? ctx.round : (ctx.bt && ctx.bt.round))) || 1;
  }

  function wnfOf(S, T, ctx) {
    if (ctx && typeof ctx.wnf === 'function') return ctx.wnf(S, T);
    if (WH.rules && typeof WH.rules.wnf === 'function') return WH.rules.wnf(S, T);
    if (S >= 2 * T) return [2, 'S \u2265 2 \u00d7 T'];
    if (S > T) return [3, 'S > T'];
    if (S === T) return [4, 'S = T'];
    if (S <= T / 2) return [6, 'S \u2264 T \u00f7 2'];
    return [5, 'S < T'];
  }

  function placedModels(u) {
    return ((u && u.models) || []).filter(function (m) { return m.placed !== false; });
  }

  function maxWounds(u, m, ctx) {
    if (m && m.mx != null) return m.mx;
    var j = m && m.j != null ? m.j : 0;
    if (ctx && typeof ctx.Wof === 'function') return ctx.Wof(u, j);
    if (WH.rules && typeof WH.rules.Wof === 'function') return WH.rules.Wof(u, j);
    var match = /W(\d+)/.exec((u && u.stats) || '');
    return match ? +match[1] : 1;
  }

  function isAtStarting(u, ctx) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length >= u.n;
    var m0 = u.models[0], w0 = maxWounds(u, m0, ctx);
    return m0.w == null || m0.w >= w0;
  }

  function isUndamaged(u, ctx) {
    return isAtStarting(u, ctx) && u.models.every(function (m) {
      return m.w == null || m.w >= maxWounds(u, m, ctx);
    });
  }

  function isBelowStarting(u, ctx) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length < u.n;
    var m0 = u.models[0];
    return m0.w != null && m0.w < maxWounds(u, m0, ctx);
  }

  function isBelowHalf(u, ctx) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length * 2 < u.n;
    var m0 = u.models[0], w0 = maxWounds(u, m0, ctx);
    return (m0.w == null ? w0 : m0.w) * 2 < w0;
  }

  function isHalfOrBelow(u, ctx) {
    if (WH.rules && typeof WH.rules.half === 'function') return WH.rules.half(u);
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length * 2 <= u.n;
    var m0 = u.models[0];
    return !!(m0 && m0.w != null && m0.w * 2 <= maxWounds(u, m0, ctx));
  }

  function unitDist(a, b, ctx) {
    if (!a || !b) return Infinity;
    var edFn = (ctx && typeof ctx.ed === 'function') ? ctx.ed : (WH.geometry && WH.geometry.ed);
    if (typeof edFn === 'function') {
      var ma = placedModels(a), mb = placedModels(b);
      if (ma.length && mb.length) {
        var best = Infinity;
        for (var i = 0; i < ma.length; i++) {
          for (var j = 0; j < mb.length; j++) {
            var d = edFn(ma[i], mb[j]);
            if (d < best) best = d;
          }
        }
        return best;
      }
    }
    if (ctx && typeof ctx.edU === 'function') return ctx.edU(a, b);
    return (ctx && ctx.dist != null) ? ctx.dist : Infinity;
  }

  function matchesPred(z, pred) {
    if (!pred) return true;
    if (typeof pred === 'function') return !!pred(z);
    if (pred instanceof RegExp) return pred.test(z.name || '');
    return z.name === pred;
  }

  function hasFriendlyWithin(u, range, pred, ctx, includeSelf) {
    if (!u || !ctx || !Array.isArray(ctx.units)) return false;
    return ctx.units.some(function (z) {
      if (!z || z.p !== u.p || z.status !== 'placed' || (!includeSelf && z.id === u.id)) return false;
      return matchesPred(z, pred) && unitDist(u, z, ctx) <= range + 1e-9;
    });
  }

  function hasFriendlyModelWithin(u, range, modelName, ctx) {
    if (!u || !ctx || !Array.isArray(ctx.units)) return false;
    var edFn = (ctx && typeof ctx.ed === 'function') ? ctx.ed : (WH.geometry && WH.geometry.ed);
    if (typeof edFn !== 'function') return false;
    var um = placedModels(u);
    return um.length > 0 && ctx.units.some(function (z) {
      return z && z.p === u.p && z.status === 'placed' && placedModels(z).some(function (zm) {
        return zm.n === modelName && um.some(function (m) { return edFn(m, zm) <= range + 1e-9; });
      });
    });
  }

  function hasEnemyWithin(u, range, pred, ctx) {
    if (!u || !ctx || !Array.isArray(ctx.units)) return false;
    return ctx.units.some(function (z) {
      if (!z || z.p === u.p || z.status !== 'placed') return false;
      return matchesPred(z, pred) && unitDist(u, z, ctx) <= range + 1e-9;
    });
  }

  function isClosestEligible(u, t, dmin, ctx) {
    if (ctx && ctx.isClosestTarget) return true;
    if (!u || !t || !ctx || !Array.isArray(ctx.units) || !(dmin < Infinity)) return false;
    return !ctx.units.some(function (other) {
      return other && other.p !== u.p && other.id !== t.id && other.status === 'placed' &&
        placedModels(other).length > 0 && unitDist(u, other, ctx) < dmin - 0.05;
    });
  }

  function unitOnObj(u, ctx) {
    if (!u || !ctx) return false;
    if (typeof ctx.targetOnObjective === 'function' && u === ctx.t) return !!ctx.targetOnObjective(u);
    var objs = ctx.OBJ || (ctx.terrain && ctx.terrain.obj) || [];
    if (!objs.length) return !!(u === ctx.t && ctx.onObj);
    var M = WH.mapsAPI || {};
    return placedModels(u).some(function (m) {
      return objs.some(function (o) {
        return typeof ctx.objIn === 'function' ? ctx.objIn(m, o) : !!(M.objIn && M.objIn(m, o, ctx.terrain));
      });
    });
  }

  function minVal(cur, val) {
    return val == null ? cur : (cur == null ? val : Math.min(cur, val));
  }

  function addBonusAttacks(models, bonus) {
    return Array.isArray(models) && bonus
      ? models.map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + bonus }); })
      : models;
  }

  function cloneAttackState(R, w) {
    return Object.assign({}, R, {
      S: R.S != null ? R.S : (w && w.S),
      hm: R.hm || 0,
      wm: R.wm || 0,
      ap: R.ap || 0,
      inv: R.inv != null ? R.inv : 9,
      cv: R.cv || 0,
      sh: R.sh || 0,
      anti: R.anti || 0,
      dmgMod: R.dmgMod || 0,
      r1: !!R.r1,
      rha: !!R.rha,
      wr1: !!R.wr1,
      wra: !!R.wra,
      lh: !!R.lh,
      dw: !!R.dw,
      dm: !!R.dm,
      ignoresCover: !!R.ignoresCover,
      hasStealth: !!R.hasStealth,
      cannotHaveCover: !!R.cannotHaveCover,
      ch: (R.ch || []).slice(),
      cw: (R.cw || []).slice(),
      cs: (R.cs || []).slice()
    });
  }

  function stripCover(S, note, opts) {
    var hardStrip = !!(opts && opts.cannotHaveCover) ||
      /cannot have the Benefit of Cover|loses? (?:the )?Benefit of Cover|has lost the Benefit of Cover/i.test(note || '');
    if (hardStrip) {
      S.cannotHaveCover = true;
      S.ignoresCover = true;
      if (S.cv) S.cv = 0;
      if (note) S.ch.push(['ok', note]);
      return;
    }
    S.ignoresCover = true;
    if (S.cv && !S.hasStealth) {
      S.cv = 0;
      if (note) S.ch.push(['ok', note]);
    }
  }

  function finalizeAttackState(S, R0, ctx) {
    if (S.S != null && R0 && S.S !== R0.S && S.T != null) {
      S.wn = wnfOf(S.S, S.T, ctx);
    }
    S.sn = S.sv != null ? Math.min(S.sv + S.ap, S.inv) : (R0 ? R0.sn : S.sn);
    S.snG = S.mk ? (R0 ? R0.snG : S.snG) : S.sn;
    return S;
  }

  /* ---- Registration Helpers ---- */

  function registerFaction(id, def) {
    if (!id || !def) throw new Error('WH.registerFaction requires (id, def)');
    var D = ensureDataTables();
    var radFn = typeof def.radiusFn === 'function' ? def.radiusFn : (typeof def.rad === 'function' ? def.rad : null);
    var entry = (WH.factions[id] = Object.assign({
      fnp: {}, fnpMW: {}, infiltrators: [], scouts: {}, deepStrike: []
    }, def, {
      id: id,
      name: def.name || id,
      dets: Array.isArray(def.dets) ? def.dets.slice() : [],
      units: P(def.units || []),
      rad: radFn || def.rad,
      radiusFn: radFn || def.radiusFn
    }));
    if (def.weapons) parseWeaponsBlock(def.weapons, WH.weapons);

    FACTION_OBJ_MAP.forEach(function (pair) {
      var src = def[pair[1]] || def[pair[0]];
      if (src) Object.assign(D[pair[0]], src);
    });
    if (def.abilities || def.AB) mergeAbilities(D.AB, def.abilities || def.AB);
    if (def.armyRule || def.ARMYRULE) D.ARMYRULE[id] = def.armyRule || def.ARMYRULE;
    if (def.deepStrike) addSetItems(D.DEEP_STRIKE_11E, def.deepStrike);
    if (def.infiltrators) addSetItems(D.INFILTRATORS_11E, def.infiltrators);
    if (def.strategicCommanders) addSetItems(D.STRATEGIC_COMMANDER_11E, def.strategicCommanders);
    if (def.tacticalLeaders) addSetItems(D.TACTICAL_LEADER_11E, def.tacticalLeaders);
    if (def.stealth) addSetItems(D.STEALTH_11E, def.stealth);
    if (def.superHeavyWalkers) addSetItems(D.SUPER_HEAVY_WALKER_11E, def.superHeavyWalkers);
    if (def.roles) {
      addSetItems(D.ROLE_SCREEN_11E, def.roles.screen);
      addSetItems(D.ROLE_ARTILLERY_11E, def.roles.artillery);
      addSetItems(D.ROLE_GUNLINE_11E, def.roles.gunline);
    }
    if (radFn) D.radiusFns[id] = radFn;
    if (def.hooks) D.hooks[id] = Object.assign({}, D.hooks[id], def.hooks);
    if (def.ai) registerAI(id, 'default', def.ai);
    if (def.aiProfiles && typeof def.aiProfiles === 'object') {
      Object.keys(def.aiProfiles).forEach(function (pid) {
        if (def.aiProfiles[pid]) registerAI(id, pid, def.aiProfiles[pid]);
      });
    }
    ensureCloseCombatWeapons(id);
    return entry;
  }

  function registerAI(factionId, profileId, def) {
    if (typeof profileId === 'object' && def === undefined) { def = profileId; profileId = 'default'; }
    if (!factionId || !profileId || !def) throw new Error('WH.registerAI requires (factionId, profileId, def)');
    WH.aiProfiles[factionId] = WH.aiProfiles[factionId] || {};
    return (WH.aiProfiles[factionId][profileId] = Object.assign({ factionId: factionId, id: profileId }, def));
  }

  function registerFallbackAI(factionId, profileId, def) {
    if (WH.aiProfiles && WH.aiProfiles[factionId] && WH.aiProfiles[factionId][profileId]) {
      return WH.aiProfiles[factionId][profileId];
    }
    return registerAI(factionId, profileId, def);
  }

  function registerProfiles(factionId, defaultKey, profilesMap, fallbackOnly) {
    var reg = fallbackOnly ? registerFallbackAI : registerAI;
    Object.keys(profilesMap || {}).forEach(function (pid) {
      if (profilesMap[pid]) reg(factionId, pid, profilesMap[pid]);
    });
    if (defaultKey && profilesMap && profilesMap[defaultKey]) {
      reg(factionId, 'default', profilesMap[defaultKey]);
    }
  }

  function registerFactionAI(factionId, def) {
    if (!factionId || !def) throw new Error('WH.registerFactionAI requires (factionId, def)');
    var D = ensureDataTables();
    var prev = WH.aiFactions[factionId] || {};
    if (def.profiles && typeof def.profiles === 'object') {
      Object.keys(def.profiles).forEach(function (pid) {
        if (def.profiles[pid]) registerAI(factionId, pid, def.profiles[pid]);
      });
    }
    if (def.roles && typeof def.roles === 'object') {
      addSetItems(D.ROLE_SCREEN_11E, def.roles.screen);
      addSetItems(D.ROLE_ARTILLERY_11E, def.roles.artillery);
      addSetItems(D.ROLE_GUNLINE_11E, def.roles.gunline);
    }
    return (WH.aiFactions[factionId] = Object.assign({}, prev, def, {
      id: factionId,
      hooks: Object.assign({}, prev.hooks || {}, def.hooks || {})
    }));
  }

  function makeRegistrar(store, keyProp, fnName) {
    return function (id, def) {
      if (!id || !def) throw new Error('WH.' + fnName + ' requires (' + keyProp + ', def)');
      var base = {};
      base[keyProp] = id;
      return (store[id] = Object.assign(base, def));
    };
  }

  WH.factionUtils = Object.assign(WH.factionUtils || {}, {
    isFaction: isFaction,
    hasDet: hasDet,
    hasUnitOrLeader: hasUnitOrLeader,
    tNo: tNoOf,
    roundOf: roundOf,
    wnf: wnfOf,
    placedModels: placedModels,
    maxWounds: maxWounds,
    isAtStarting: isAtStarting,
    isUndamaged: isUndamaged,
    isBelowStarting: isBelowStarting,
    isBelowHalf: isBelowHalf,
    isHalfOrBelow: isHalfOrBelow,
    unitDist: unitDist,
    hasFriendlyWithin: hasFriendlyWithin,
    hasFriendlyModelWithin: hasFriendlyModelWithin,
    hasEnemyWithin: hasEnemyWithin,
    isClosestEligible: isClosestEligible,
    unitOnObj: unitOnObj,
    minVal: minVal,
    addBonusAttacks: addBonusAttacks,
    cloneAttackState: cloneAttackState,
    stripCover: stripCover,
    finalizeAttackState: finalizeAttackState,
    registerProfiles: registerProfiles
  });

  Object.assign(WH, {
    P: P,
    PW: PW,
    parseWeaponsBlock: parseWeaponsBlock,
    usableWeapon: usableWeapon,
    defaultCCW: defaultCCW,
    ensureCloseCombatWeapons: ensureCloseCombatWeapons,
    ensureDataTables: ensureDataTables,
    normTerrain: normTerrain,
    registerFaction: registerFaction,
    registerAI: registerAI,
    registerFallbackAI: registerFallbackAI,
    registerFactionAI: WH.registerFactionAI || registerFactionAI,
    registerMap: makeRegistrar(WH.maps, 'id', 'registerMap'),
    registerObjectiveType: makeRegistrar(WH.objectiveTypes, 'id', 'registerObjectiveType'),
    registerTerrainType: makeRegistrar(WH.terrainTypes, 'id', 'registerTerrainType'),
    registerKeyword: makeRegistrar(WH.keywords, 'code', 'registerKeyword')
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
