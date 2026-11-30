(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  // Core registries & module namespaces (load-order safe)
  WH.factions = WH.factions || {};
  WH.weapons = WH.weapons || {};
  WH.aiProfiles = WH.aiProfiles || {};
  WH.aiFactions = WH.aiFactions || {};
  WH.maps = WH.maps || {};
  WH.mapsAPI = WH.mapsAPI || {};
  WH.objectiveTypes = WH.objectiveTypes || {};
  WH.terrainTypes = WH.terrainTypes || {};
  WH.keywords = WH.keywords || {};
  WH.geometry = WH.geometry || {};
  WH.rules = WH.rules || {};
  WH.rulesExtensions = WH.rulesExtensions || WH.rules;
  WH.ai = WH.ai || {};
  WH.tests = WH.tests || {};

  // Ensure every shared flat data table exists individually even if another script created WH.data = {} earlier
  function ensureSet(val) {
    if (val instanceof Set) return val;
    return new Set(Array.isArray(val) ? val : []);
  }

  function ensureDataTables() {
    var D = (WH.data = WH.data || {});
    D.INVL = D.INVL || {};
    D.AB = D.AB || {};
    D.DB = D.DB || {};
    D.DET = D.DET || {};
    D.DPC = D.DPC || {};
    D.EPIC = D.EPIC || {};
    D.ALT = D.ALT || {};
    D.MAXM = D.MAXM || {};
    D.SZ = D.SZ || {};
    D.CAP = D.CAP || {};
    D.FDECK = D.FDECK || {};
    D.V_DIM = D.V_DIM || {};
    D.ARMYRULE = D.ARMYRULE || {};
    D.DEEP_STRIKE_11E = ensureSet(D.DEEP_STRIKE_11E);
    D.INFILTRATORS_11E = ensureSet(D.INFILTRATORS_11E);
    D.SCOUTS_11E = D.SCOUTS_11E || {};
    D.ROLE_SCREEN_11E = ensureSet(D.ROLE_SCREEN_11E);
    D.ROLE_ARTILLERY_11E = ensureSet(D.ROLE_ARTILLERY_11E);
    D.ROLE_GUNLINE_11E = ensureSet(D.ROLE_GUNLINE_11E);
    D.radiusFns = D.radiusFns || {};
    D.hooks = D.hooks || {};
    if (!D.GL && WH.rules && Array.isArray(WH.rules.GL)) {
      D.GL = WH.rules.GL;
    }
    return D;
  }

  ensureDataTables();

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
    if (v == null) return null;
    var s = String(v).trim();
    if (!s || s === '?' || s === '-' || /^n\/?a$/i.test(s)) return null;
    var m = /^(\d+)\+?$/.exec(s);
    if (!m) return null;
    var n = +m[1];
    return isNaN(n) || n <= 0 ? null : n;
  }

  function weaponKey(w) {
    if (!w) return '';
    return [
      w.n || '',
      w.t || '',
      w.R != null ? w.R : '',
      w.A != null ? w.A : '',
      w.k != null ? w.k : '',
      w.S != null ? w.S : '',
      w.AP != null ? w.AP : '',
      w.D != null ? w.D : '',
      w.kw || '',
      w.tag || '',
      w.own || ''
    ].join('|');
  }

  function pushUniqueWeapon(list, w) {
    if (!w) return;
    var key = weaponKey(w);
    for (var i = 0; i < list.length; i++) {
      if (weaponKey(list[i]) === key) return;
    }
    list.push(w);
  }

  // Unit datasheet block: Name|Cost|Models|Keywords|Stats
  function P(s) {
    if (Array.isArray(s)) return s.slice();
    return String(s || '')
      .trim()
      .split('\n')
      .map(function (l) { return l.trim(); })
      .filter(Boolean)
      .map(function (l) {
        var parts = l.split('|');
        return {
          name: (parts[0] || '').trim(),
          cost: parseNum(parts[1], 0),
          n: parseNum(parts[2], 1),
          kw: (parts[3] || '').trim(),
          stats: (parts[4] || '').trim()
        };
      });
  }

  // Single weapon profile: Name|t|R|A|k|S|AP|D|kw
  function PW(s) {
    if (s && typeof s === 'object') {
      return Object.assign({}, s, {
        k: typeof s.k === 'number' && !isNaN(s.k) && s.k > 0 ? s.k : parseSkill(s.k)
      });
    }
    var parts = String(s || '').split('|');
    return {
      n: (parts[0] || '').trim(),
      t: (parts[1] || '').trim(),
      R: parseNum(parts[2], 0),
      A: (parts[3] || '').trim(),
      k: parseSkill(parts[4]),
      S: parseNum(parts[5], 0),
      AP: parseNum(parts[6], 0),
      D: (parts[7] || '').trim(),
      kw: (parts[8] || '').trim()
    };
  }

  // Multi-line weapon table: Unit|Name|t|R|A|k|S|AP|D|kw
  function parseWeaponsBlock(s, target) {
    var out = target || WH.weapons;
    if (!s) return out;
    if (typeof s === 'string') {
      s.trim()
        .split('\n')
        .map(function (l) { return l.trim(); })
        .filter(Boolean)
        .forEach(function (l) {
          var parts = l.split('|');
          var u = (parts[0] || '').trim();
          if (!u) return;
          var list = (out[u] = out[u] || []);
          pushUniqueWeapon(list, {
            n: (parts[1] || '').trim(),
            t: (parts[2] || '').trim(),
            R: parseNum(parts[3], 0),
            A: (parts[4] || '').trim(),
            k: parseSkill(parts[5]),
            S: parseNum(parts[6], 0),
            AP: parseNum(parts[7], 0),
            D: (parts[8] || '').trim(),
            kw: (parts[9] || '').trim()
          });
        });
    } else if (typeof s === 'object') {
      Object.keys(s).forEach(function (u) {
        var srcList = s[u] || [];
        var dstList = (out[u] = out[u] || []);
        srcList.forEach(function (item) {
          pushUniqueWeapon(dstList, PW(item));
        });
      });
    }
    return out;
  }

  function usableWeapon(w) {
    if (!w) return false;
    var hasSkill = typeof w.k === 'number' && !isNaN(w.k) && w.k > 0;
    var isTorrent = /Torrent/i.test(w.kw || '');
    var atk = w.A != null ? String(w.A).trim() : '';
    return (hasSkill || isTorrent) && atk !== '' && atk !== '?';
  }

  // Universal Close Combat Weapon fallback for units without a usable melee profile
  // (Orks: A2 WS4+ S4; T'au: A1 WS5+ S3; everyone else: A1 WS4+ S3)
  function defaultCCW(factionId, override) {
    var fid = String(factionId || '').toLowerCase();
    var isOrk = fid === 'orcs' || fid === 'orks';
    var isTau = fid === 'tau';
    var base = {
      n: 'Close Combat Weapon',
      t: 'm',
      R: 0,
      A: isOrk ? '2' : '1',
      k: isTau ? 5 : 4,
      S: isOrk ? 4 : 3,
      AP: 0,
      D: '1',
      kw: ''
    };
    return override ? Object.assign(base, override) : base;
  }

  function ensureCloseCombatWeapons(factionId) {
    var ids = factionId ? [factionId] : Object.keys(WH.factions);
    ids.forEach(function (fid) {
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
    if (!setObj || !items) return;
    (Array.isArray(items) ? items : Array.from(items)).forEach(function (v) {
      setObj.add(v);
    });
  }

  function abilityKey(entry) {
    if (Array.isArray(entry)) return entry.join('||');
    if (entry && typeof entry === 'object') return JSON.stringify(entry);
    return String(entry);
  }

  function mergeAbilities(target, src) {
    if (!src) return;
    Object.keys(src).forEach(function (unitName) {
      var entries = Array.isArray(src[unitName]) ? src[unitName] : [src[unitName]];
      var list = (target[unitName] = target[unitName] || []);
      var seen = new Set(list.map(abilityKey));
      entries.forEach(function (entry) {
        var key = abilityKey(entry);
        if (!seen.has(key)) {
          seen.add(key);
          list.push(entry);
        }
      });
    });
  }

  /* ---- Registration Helpers ---- */

  function registerFaction(id, def) {
    if (!id || !def) throw new Error('WH.registerFaction requires (id, def)');
    var D = ensureDataTables();
    var units = P(def.units || []);
    var entry = Object.assign({}, def, {
      id: id,
      name: def.name || id,
      dets: Array.isArray(def.dets) ? def.dets.slice() : [],
      units: units
    });

    WH.factions[id] = entry;
    if (def.weapons) parseWeaponsBlock(def.weapons, WH.weapons);

    if (def.invulns || def.INVL) Object.assign(D.INVL, def.invulns || def.INVL);
    if (def.abilities || def.AB) mergeAbilities(D.AB, def.abilities || def.AB);
    if (def.detachmentDesc || def.DB) Object.assign(D.DB, def.detachmentDesc || def.DB);
    if (def.detachmentRuleNames || def.DET) Object.assign(D.DET, def.detachmentRuleNames || def.DET);
    if (def.detachmentCosts || def.DPC) Object.assign(D.DPC, def.detachmentCosts || def.DPC);
    if (def.leaders || def.EPIC) Object.assign(D.EPIC, def.leaders || def.EPIC);
    if (def.wargear || def.ALT) Object.assign(D.ALT, def.wargear || def.ALT);
    if (def.maxMult || def.MAXM) Object.assign(D.MAXM, def.maxMult || def.MAXM);
    if (def.squadSizes || def.SZ) Object.assign(D.SZ, def.squadSizes || def.SZ);
    if (def.transportCap || def.CAP) Object.assign(D.CAP, def.transportCap || def.CAP);
    if (def.firingDeck || def.FDECK) Object.assign(D.FDECK, def.firingDeck || def.FDECK);
    if (def.vehicleDims || def.V_DIM) Object.assign(D.V_DIM, def.vehicleDims || def.V_DIM);
    if (def.armyRule || def.ARMYRULE) D.ARMYRULE[id] = def.armyRule || def.ARMYRULE;
    if (def.scouts || def.SCOUTS_11E) Object.assign(D.SCOUTS_11E, def.scouts || def.SCOUTS_11E);
    if (def.deepStrike) addSetItems(D.DEEP_STRIKE_11E, def.deepStrike);
    if (def.infiltrators) addSetItems(D.INFILTRATORS_11E, def.infiltrators);
    if (def.roles) {
      addSetItems(D.ROLE_SCREEN_11E, def.roles.screen);
      addSetItems(D.ROLE_ARTILLERY_11E, def.roles.artillery);
      addSetItems(D.ROLE_GUNLINE_11E, def.roles.gunline);
    }
    if (typeof def.radiusFn === 'function') D.radiusFns[id] = def.radiusFn;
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
    if (typeof profileId === 'object' && def === undefined) {
      def = profileId;
      profileId = 'default';
    }
    if (!factionId || !profileId || !def) {
      throw new Error('WH.registerAI requires (factionId, profileId, def)');
    }
    WH.aiProfiles[factionId] = WH.aiProfiles[factionId] || {};
    WH.aiProfiles[factionId][profileId] = Object.assign({ factionId: factionId, id: profileId }, def);
    return WH.aiProfiles[factionId][profileId];
  }

  // Pre-register WH.registerFactionAI so faction AI modules (e.g. orks.js) work even if loaded before general.js
  function registerFactionAI(factionId, def) {
    if (!factionId || !def) {
      throw new Error('WH.registerFactionAI requires (factionId, def)');
    }
    var D = ensureDataTables();
    var prev = WH.aiFactions[factionId] || {};

    if (def.profiles && typeof def.profiles === 'object') {
      Object.keys(def.profiles).forEach(function (pid) {
        var pDef = def.profiles[pid];
        if (pDef) registerAI(factionId, pid, pDef);
      });
    }

    if (def.roles && typeof def.roles === 'object') {
      addSetItems(D.ROLE_SCREEN_11E, def.roles.screen);
      addSetItems(D.ROLE_ARTILLERY_11E, def.roles.artillery);
      addSetItems(D.ROLE_GUNLINE_11E, def.roles.gunline);
    }

    var entry = Object.assign({}, prev, def, {
      id: factionId,
      hooks: Object.assign({}, prev.hooks || {}, def.hooks || {})
    });
    WH.aiFactions[factionId] = entry;
    return entry;
  }

  function registerMap(id, def) {
    if (!id || !def) throw new Error('WH.registerMap requires (id, def)');
    WH.maps[id] = Object.assign({ id: id }, def);
    return WH.maps[id];
  }

  function registerObjectiveType(id, def) {
    if (!id || !def) throw new Error('WH.registerObjectiveType requires (id, def)');
    WH.objectiveTypes[id] = Object.assign({ id: id }, def);
    return WH.objectiveTypes[id];
  }

  function registerTerrainType(id, def) {
    if (!id || !def) throw new Error('WH.registerTerrainType requires (id, def)');
    WH.terrainTypes[id] = Object.assign({ id: id }, def);
    return WH.terrainTypes[id];
  }

  function registerKeyword(code, def) {
    if (!code || !def) throw new Error('WH.registerKeyword requires (code, def)');
    WH.keywords[code] = Object.assign({ code: code }, def);
    return WH.keywords[code];
  }

  WH.P = P;
  WH.PW = PW;
  WH.parseWeaponsBlock = parseWeaponsBlock;
  WH.usableWeapon = usableWeapon;
  WH.defaultCCW = defaultCCW;
  WH.ensureCloseCombatWeapons = ensureCloseCombatWeapons;
  WH.ensureDataTables = ensureDataTables;
  WH.registerFaction = registerFaction;
  WH.registerAI = registerAI;
  WH.registerFactionAI = WH.registerFactionAI || registerFactionAI;
  WH.registerMap = registerMap;
  WH.registerObjectiveType = registerObjectiveType;
  WH.registerTerrainType = registerTerrainType;
  WH.registerKeyword = registerKeyword;
})(typeof globalThis !== 'undefined' ? globalThis : window);
