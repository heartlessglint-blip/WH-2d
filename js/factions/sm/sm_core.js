// js/factions/sm/sm_core.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes (Codex: Space Marines) Core Engine
// Load AFTER js/registry.js & js/combat-rules.js, and BEFORE the 7 shared SM pool files & Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.P !== 'function' || typeof WH.parseWeaponsBlock !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/sm_core.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  /* ---- 1. Chapter Registry & 11e Codex Detachments (October 2026) ---- */

  var _prevSm = WH.smCombined || null;
  var CHAPTER_REGISTRY = (_prevSm && _prevSm.CHAPTER_REGISTRY) || {};
  var APPLIED_SPECS = (_prevSm && _prevSm._APPLIED_SPECS) || {};

  var DOCTRINES = {
    devastator: {
      id: 'devastator',
      name: 'Devastator Doctrine',
      short: 'Devastator',
      desc: 'Ranged weapons equipped by models in this unit have [ASSAULT] (eligible to Shoot after Advancing).'
    },
    tactical: {
      id: 'tactical',
      name: 'Tactical Doctrine',
      short: 'Tactical',
      desc: 'This unit is eligible to Shoot and declare a Charge in a turn in which it Fell Back.'
    },
    assault: {
      id: 'assault',
      name: 'Assault Doctrine',
      short: 'Assault',
      desc: 'This unit is eligible to declare a Charge in a turn in which it Advanced.'
    }
  };

  var LIBRARIUS_POWERS = {
    veil: {
      id: 'veil',
      name: 'Veil of Time',
      desc: 'Psyker unit gains a 4+ Invulnerable Save and re-rolls Advance & Charge rolls until your next Command Phase.'
    },
    might: {
      id: 'might',
      name: 'Might of Heroes',
      desc: 'Psyker unit gains +1 Strength and +1 AP on melee weapons until your next Command Phase.'
    },
    fortress: {
      id: 'fortress',
      name: 'Psychic Fortress',
      desc: 'Psyker unit gains Feel No Pain 4+ against Psychic Attacks and Mortal Wounds until your next Command Phase.'
    }
  };

  var CODEX_DETS = [
    'Gladius Task Force',
    'Assault Brethren',
    'Tactical Brethren',
    'Devastator Brethren',
    'Terminator Storm Force',
    'Tacticus Attack Force',
    'Tacticus Firestorm Force',
    'Phobos Shadow Force',
    'Phobos Shock Force',
    'Gravis Linebreaker Force',
    'Gravis Siege Force',
    'Stormlance Task Force',
    'Ironclad Champions',
    'Gauntlet Task Force',
    'Ironstorm Spearhead',
    'Deathwatch Support'
  ];

  var CODEX_DET_NAMES = {
    'Gladius Task Force': 'Codex Discipline',
    'Assault Brethren': 'Assault Mastery',
    'Tactical Brethren': 'Tactical Mastery',
    'Devastator Brethren': 'Devastator Mastery',
    'Terminator Storm Force': 'Death Blow',
    'Tacticus Attack Force': 'Wrath of the Chapter',
    'Tacticus Firestorm Force': 'Codex Fire-patterns',
    'Phobos Shadow Force': 'Shadow Masters',
    'Phobos Shock Force': 'Vanguard Ambushers',
    'Gravis Linebreaker Force': 'Walking Fortress',
    'Gravis Siege Force': 'Indomitable Defence',
    'Stormlance Task Force': 'Lightning-fast Strike',
    'Ironclad Champions': 'Enduring Vengeance',
    'Gauntlet Task Force': 'Combined Deployment',
    'Ironstorm Spearhead': 'Ironstorm Auto-targeters',
    'Deathwatch Support': 'Mission Tactics'
  };

  var CODEX_DET_COSTS = {
    'Gladius Task Force': 3,
    'Assault Brethren': 1,
    'Tactical Brethren': 1,
    'Devastator Brethren': 1,
    'Terminator Storm Force': 1,
    'Tacticus Attack Force': 1,
    'Tacticus Firestorm Force': 1,
    'Phobos Shadow Force': 1,
    'Phobos Shock Force': 1,
    'Gravis Linebreaker Force': 1,
    'Gravis Siege Force': 1,
    'Stormlance Task Force': 1,
    'Ironclad Champions': 1,
    'Gauntlet Task Force': 1,
    'Ironstorm Spearhead': 1,
    'Deathwatch Support': 1
  };

  var CODEX_DET_DESC = {
    'Gladius Task Force': '3 DP (runs solo): You can select any one Combat Doctrine one additional time per battle (4 Doctrine turns total), and friendly units on controlled objectives re-roll Hit rolls of 1.',
    'Assault Brethren': '1 DP: You can select Assault Doctrine one additional time per battle. While Assault Doctrine is active for a unit that charged this turn, its melee weapons gain +1 Strength.',
    'Tactical Brethren': '1 DP: You can select Tactical Doctrine one additional time per battle. Infantry and Mounted units re-roll Hit rolls of 1 after Falling Back or while contesting an Objective.',
    'Devastator Brethren': '1 DP: You can select Devastator Doctrine one additional time per battle. Ranged attacks made by Stationary units or units in Devastator Doctrine ignore Benefit of Cover.',
    'Terminator Storm Force': '1 DP: Terminator units add +1 to Charge rolls and re-roll melee Hit rolls of 1.',
    'Tacticus Attack Force': '1 DP (Tacticus): Tacticus units can re-roll Advance rolls and gain +1 to melee Hit rolls when charging enemies on Objectives. Cannot combine with Tacticus Firestorm Force.',
    'Tacticus Firestorm Force': '1 DP (Tacticus): Tacticus units trigger [Rapid Fire] bonus attacks at full weapon range instead of half range. Cannot combine with Tacticus Attack Force.',
    'Phobos Shadow Force': '1 DP (Phobos): Phobos and Scout units can shoot without losing 15" Hidden in Ruins and cannot be targeted by ranged attacks beyond 18" while in Ruins. Cannot combine with Phobos Shock Force.',
    'Phobos Shock Force': '1 DP (Phobos): Phobos and Scout units suffer -1 to be Hit by ranged attacks beyond 12" and gain +1 to ranged Hit rolls against targets within 12". Cannot combine with Phobos Shadow Force.',
    'Gravis Linebreaker Force': '1 DP (Gravis): Gravis units count as Stationary for [Heavy] weapons after making a Normal Move, and gain +1 to Hit with non-Heavy ranged weapons after a Normal Move. Cannot combine with Gravis Siege Force.',
    'Gravis Siege Force': '1 DP (Gravis): Gravis units within range of an Objective suffer -1 to Wound when incoming attack Strength exceeds their Toughness. Cannot combine with Gravis Linebreaker Force.',
    'Stormlance Task Force': '1 DP: Mounted and Fly Vehicle (Storm Speeder) units can re-roll Advance rolls and are eligible to Shoot and Charge after Advancing or Falling Back.',
    'Ironclad Champions': '1 DP: Dreadnought / Walker units re-roll Hit rolls of 1, and friendly Infantry & Mounted units within 6" of a Dreadnought re-roll melee Hit rolls of 1.',
    'Gauntlet Task Force': '1 DP: Enemy units shot by a friendly Transport become Assailed this turn; friendly units that disembarked this turn gain [Sustained Hits 1] against Assailed targets.',
    'Ironstorm Spearhead': '1 DP: Non-Walker Adeptus Astartes Vehicle units re-roll Hit rolls of 1 and Wound rolls of 1 when shooting.',
    'Deathwatch Support': '1 DP: Active Mission Tactic grants Adeptus Astartes Infantry [Sustained Hits 1] (Furor Tactics) or [Lethal Hits] vs Monster/Vehicle targets (Malleus Tactics).'
  };

  /* ---- 2. Shared Codex Pool Storage ---- */

  var POOL = (_prevSm && _prevSm.POOL) || {
    UNITS: [],
    UNIT_MAP: {},
    WEAPONS: {},
    INVL: {},
    AB: {},
    ALT: {},
    MAXM: {},
    SZ: {},
    CAP: {},
    FDECK: {},
    V_DIM: {},
    DEEP_STRIKE: [],
    INFILTRATORS: [],
    SCOUTS: {},
    FNP: {},
    FNP_MW: {},
    ROLES: { screen: [], artillery: [], gunline: [] },
    AI_ROLE: {},
    EPIC: {}
  };

  function cloneRawSpec(spec) {
    if (!spec || typeof spec !== 'object') return {};
    var copy = Object.assign({}, spec);
    if (Array.isArray(spec.dets)) copy.dets = spec.dets.slice();
    if (Array.isArray(spec.units)) {
      copy.units = spec.units.map(function (u) { return (u && typeof u === 'object') ? Object.assign({}, u) : u; });
    }
    if (Array.isArray(spec.deepStrike)) copy.deepStrike = spec.deepStrike.slice();
    if (Array.isArray(spec.infiltrators)) copy.infiltrators = spec.infiltrators.slice();
    if (spec.weapons && typeof spec.weapons === 'object' && !Array.isArray(spec.weapons)) {
      copy.weapons = {};
      Object.keys(spec.weapons).forEach(function (k) {
        var v = spec.weapons[k];
        copy.weapons[k] = Array.isArray(v) ? cloneWeaponList(v) : v;
      });
    }
    ['DET', 'detachmentRuleNames', 'DPC', 'detachmentCosts', 'DB', 'detachmentDesc',
     'INVL', 'invulns', 'ALT', 'wargear', 'MAXM', 'maxMult', 'SZ', 'squadSizes',
     'CAP', 'transportCap', 'FDECK', 'firingDeck', 'V_DIM', 'vehicleDims',
     'SCOUTS_11E', 'scouts', 'fnp', 'fnpMW', 'aiRole', 'hooks'].forEach(function (k) {
      if (spec[k] && typeof spec[k] === 'object') copy[k] = Object.assign({}, spec[k]);
    });
    if (spec.AB || spec.abilities) {
      var abSrc = spec.AB || spec.abilities;
      copy.AB = {};
      Object.keys(abSrc).forEach(function (k) {
        copy.AB[k] = Array.isArray(abSrc[k]) ? abSrc[k].slice() : abSrc[k];
      });
    }
    if (spec.EPIC || spec.leaders) {
      var epSrc = spec.EPIC || spec.leaders;
      copy.EPIC = {};
      Object.keys(epSrc).forEach(function (k) {
        copy.EPIC[k] = Array.isArray(epSrc[k]) ? epSrc[k].slice() : epSrc[k];
      });
    }
    if (spec.roles && typeof spec.roles === 'object') {
      copy.roles = {
        screen: Array.isArray(spec.roles.screen) ? spec.roles.screen.slice() : [],
        artillery: Array.isArray(spec.roles.artillery) ? spec.roles.artillery.slice() : [],
        gunline: Array.isArray(spec.roles.gunline) ? spec.roles.gunline.slice() : []
      };
    }
    return copy;
  }

  function refreshAppliedChapters() {
    if (!WH.factions || typeof WH.registerFaction !== 'function') return;
    Object.keys(APPLIED_SPECS).forEach(function (cid) {
      if (WH.factions[cid]) {
        var rec = APPLIED_SPECS[cid];
        var rebuilt = applyTo(rec.rawSpec, rec.opts, true);
        WH.registerFaction(cid, rebuilt);
      }
    });
  }

  function cloneWeaponList(list) {
    return (list || []).map(function (w) { return Object.assign({}, w); });
  }

  function unionPush(arr, items) {
    (items || []).forEach(function (v) {
      if (v && arr.indexOf(v) < 0) arr.push(v);
    });
  }

  function unionEpicMap(dst, src) {
    if (!src || typeof src !== 'object') return dst;
    Object.keys(src).forEach(function (ldr) {
      var list = Array.isArray(src[ldr]) ? src[ldr] : [];
      if (!Array.isArray(dst[ldr])) dst[ldr] = [];
      unionPush(dst[ldr], list);
    });
    return dst;
  }

  function addPack(def) {
    if (!def || typeof def !== 'object') return;
    var parsedUnits = WH.P(def.UNITS || def.units || []);
    parsedUnits.forEach(function (u) {
      if (!POOL.UNIT_MAP[u.name]) POOL.UNITS.push(u);
      else {
        var idx = POOL.UNITS.findIndex(function (x) { return x.name === u.name; });
        if (idx >= 0) POOL.UNITS[idx] = u;
      }
      POOL.UNIT_MAP[u.name] = u;
    });

    if (def.WEAPONS || def.weapons) {
      var tempW = {};
      WH.parseWeaponsBlock(def.WEAPONS || def.weapons, tempW);
      Object.keys(tempW).forEach(function (uName) {
        POOL.WEAPONS[uName] = cloneWeaponList(tempW[uName]);
      });
      WH.parseWeaponsBlock(tempW, WH.weapons);
    }

    var D = WH.ensureDataTables ? WH.ensureDataTables() : (WH.data = WH.data || {});
    [['INVL', 'INVL'], ['ALT', 'ALT'], ['MAXM', 'MAXM'], ['SZ', 'SZ'], ['CAP', 'CAP'], ['FDECK', 'FDECK'], ['V_DIM', 'V_DIM'], ['SCOUTS', 'SCOUTS_11E']].forEach(function (pair) {
      var src = def[pair[0]];
      if (src && typeof src === 'object') {
        Object.assign(POOL[pair[0]], src);
        if (D[pair[1]]) Object.assign(D[pair[1]], src);
      }
    });

    if (def.AB) {
      Object.keys(def.AB).forEach(function (k) {
        POOL.AB[k] = (POOL.AB[k] || []).slice();
        (def.AB[k] || []).forEach(function (entry) {
          var sig = JSON.stringify(entry);
          if (!POOL.AB[k].some(function (e) { return JSON.stringify(e) === sig; })) POOL.AB[k].push(entry);
        });
      });
      if (D.AB) {
        Object.keys(def.AB).forEach(function (k) {
          D.AB[k] = POOL.AB[k].slice();
        });
      }
    }

    if (def.FNP) Object.assign(POOL.FNP, def.FNP);
    if (def.FNP_MW) Object.assign(POOL.FNP_MW, def.FNP_MW);
    if (def.AI_ROLE) Object.assign(POOL.AI_ROLE, def.AI_ROLE);
    if (def.DEEP_STRIKE) {
      unionPush(POOL.DEEP_STRIKE, def.DEEP_STRIKE);
      if (D.DEEP_STRIKE_11E) def.DEEP_STRIKE.forEach(function (n) { D.DEEP_STRIKE_11E.add(n); });
    }
    if (def.INFILTRATORS) {
      unionPush(POOL.INFILTRATORS, def.INFILTRATORS);
      if (D.INFILTRATORS_11E) def.INFILTRATORS.forEach(function (n) { D.INFILTRATORS_11E.add(n); });
    }
    if (def.ROLES) {
      ['screen', 'artillery', 'gunline'].forEach(function (rk) {
        if (Array.isArray(def.ROLES[rk])) unionPush(POOL.ROLES[rk], def.ROLES[rk]);
      });
    }
    if (def.EPIC) {
      unionEpicMap(POOL.EPIC, def.EPIC);
      if (D.EPIC) unionEpicMap(D.EPIC, def.EPIC);
    }
    refreshAppliedChapters();
  }

  /* ---- 3. Base Radii & Multi-Slot Transport Rules ---- */

  function radiusOf(kw, nm) {
    var n = nm || '', k = kw || '';
    if (/^(Stormraven Gunship|Stormhawk Interceptor|Stormtalon Gunship|Corvus Blackstar)$/.test(n) || /Aircraft/i.test(k)) return 1.97;
    if (/^(Redemptor Dreadnought|Brutalis Dreadnought|Ballistus Dreadnought|Death Company Dreadnought|Invictor Tactical Warsuit|Storm Speeder |Land Speeder Vengeance|Ravenwing Darkshroud|Hammerfall Bunker)/.test(n)) return 1.77;
    if (/^(Invader ATV|Firestrike Servo-turrets)$/.test(n)) return 1.57;
    if (/^(Outrider Squad|Chaplain on Bike|Captain on Bike|Suboden Khan|Sammael|Ravenwing Command Squad|Ravenwing Black Knights|Thunderwolf Cavalry|Wolf Lord on Thunderwolf)/.test(n) || /\bMounted\b/i.test(k)) return 1.35;
    if (/^(Dreadnought|Venerable Dreadnought|Space Wolves Venerable Dreadnought|Bjorn the Fell-Handed|Murderfang|Land Speeder)$/.test(n)) return 1.18;
    if (/\bCenturion\b/i.test(k) || /^Centurion /.test(n) || /Guilliman|Lion El'Jonson|Logan Grimnar|High Marshal Helbrecht/.test(n)) return 0.98;
    if (/^(Scout Squad)$/.test(n)) return 0.56;
    if (/\b(Terminator|Gravis|Character|Wulfen)\b/i.test(k) ||
        /^(Bladeguard Veteran Squad|Sternguard Veteran Squad|Company Heroes|Inceptor Squad|Suppressor Squad|Eliminator Squad|Sanguinary Guard|Inner Circle Companions|Deathwing Knights|Deathwing Terminator Squad|Wolf Guard Terminators|Wolf Guard Headtakers|Fenrisian Wolves|Primaris Sword Brethren|Deathwatch Terminator Squad|Indomitor Kill Team)/.test(n)) {
      return 0.79;
    }
    return 0.63; // 32mm standard Adeptus Astartes Tacticus / Phobos / Firstborn base
  }

  function modelSlotCostInTransport(unitKw, unitName, isLeaderModel, ldrKw, transportName) {
    var kw = isLeaderModel && ldrKw ? ldrKw : (unitKw || '');
    var tr = transportName || '';
    if (tr === 'Corvus Blackstar' && /\b(Deathwatch|Kill Team)\b/i.test(kw)) return 1;
    if (/\b(Centurion|Wulfen)\b/i.test(kw) || /^Centurion /i.test(unitName || '')) return 3;
    if (/\b(Terminator|Gravis)\b/i.test(kw)) return 2;
    if (/\bJump Pack\b/i.test(kw) && /Land Raider|Repulsor|Stormraven/i.test(tr)) return 2;
    return 1;
  }

  function transportSlotsFor(u, transport) {
    if (!u) return 0;
    var trName = (transport && transport.name) || '';
    var ms = Array.isArray(u.models) && u.models.length ? u.models : null;
    if (ms) {
      return ms.reduce(function (sum, m) {
        return sum + modelSlotCostInTransport(u.bgk || u.kw, u.name, !!m.ld, u.ldk, trName);
      }, 0);
    }
    var count = u.n || 1;
    return count * modelSlotCostInTransport(u.kw, u.name, false, '', trName);
  }

  function canEmbarkAstartes(u, transport) {
    if (!u || !transport) return false;
    var kw = u.kw || '';
    if (!/\bInfantry\b/i.test(kw) || /\bMounted\b/i.test(kw)) return false;
    var tr = transport.name || '';
    var hasTerm = /\bTerminator\b/i.test(kw);
    var hasGrav = /\bGravis\b/i.test(kw);
    var hasCent = /\bCenturion\b/i.test(kw) || /^Centurion /i.test(u.name || '');
    var hasJump = /\bJump Pack\b/i.test(kw);
    var hasWulf = /\bWulfen\b/i.test(kw);
    var hasTacPhob = /\b(Tacticus|Phobos)\b/i.test(kw);

    if (/Impulsor/i.test(tr)) {
      return hasTacPhob && !hasJump && !hasTerm && !hasGrav && !hasCent && !hasWulf;
    }
    if (/^(Rhino|Razorback)$/i.test(tr)) {
      return !hasTacPhob && !hasTerm && !hasGrav && !hasCent && !hasJump && !hasWulf;
    }
    if (/^Drop Pod$/i.test(tr)) {
      return !hasTerm && !hasGrav && !hasCent && !hasJump && !hasWulf;
    }
    if (tr === 'Corvus Blackstar') {
      return /\bDeathwatch\b/i.test(kw) && !hasCent && !hasWulf && transportSlotsFor(u, transport) <= 12;
    }
    if (/Repulsor|Land Raider|Stormraven/i.test(tr)) {
      var cap = (WH.data && WH.data.CAP && WH.data.CAP[tr]) || POOL.CAP[tr] || 12;
      return transportSlotsFor(u, transport) <= cap;
    }
    return true;
  }

  /* ---- 4. Combat Doctrines, Oath of Moment & Shared 11e Hooks ---- */

  function isChapter(fid) {
    return !!(fid && CHAPTER_REGISTRY[fid]);
  }

  function chapterMeta(fid) {
    return (fid && CHAPTER_REGISTRY[fid]) || null;
  }

  function isOathActiveForSide(side, fid) {
    if (!side) return false;
    var meta = chapterMeta(fid || side.f);
    if (side.smRuleMode === 'oath') return true;
    if (side.smRuleMode === 'doctrines') return false;
    if (side.smRuleMode === 'both') return true;
    return !!(meta && meta.hasOath);
  }

  function isDoctrinesActiveForSide(side, fid) {
    if (!side) return true;
    var meta = chapterMeta(fid || side.f);
    if (side.smRuleMode === 'doctrines' || side.smRuleMode === 'both') return true;
    if (side.smRuleMode === 'oath') return !!(meta && meta.hasDoctrines && side.dets && side.dets.indexOf('Gladius Task Force') >= 0);
    return meta ? meta.hasDoctrines !== false : true;
  }

  function getMaxDoctrineUses(side, docId) {
    if (!side) return 1;
    var dets = Array.isArray(side.dets) ? side.dets : [];
    if (dets.indexOf('Blade of Ultramar') >= 0) return 2;
    if (dets.indexOf('Assault Brethren') >= 0 && docId === 'assault') return 2;
    if (dets.indexOf('Tactical Brethren') >= 0 && docId === 'tactical') return 2;
    if ((dets.indexOf('Devastator Brethren') >= 0 || dets.indexOf("Forgefather's Seekers") >= 0) && docId === 'devastator') return 2;
    if (dets.indexOf('Gladius Task Force') >= 0) {
      var used = side.smDoctrineCounts || {};
      var anyRepeated = Object.keys(DOCTRINES).some(function (k) { return k !== docId && (used[k] || 0) >= 2; });
      return anyRepeated ? 1 : 2;
    }
    return 1;
  }

  function canSelectDoctrine(side, docId, round) {
    if (!side || !DOCTRINES[docId]) return false;
    if (side.smDoctrineRound === round && side.smDoctrine === docId) return true;
    var used = (side.smDoctrineCounts && side.smDoctrineCounts[docId]) || 0;
    return used < getMaxDoctrineUses(side, docId);
  }

  function getActiveDoctrineForUnit(u, ctx) {
    if (!u || !ctx) return null;
    var arm = ctx.arm || [];
    var side = arm[u.p];
    if (!side || !isDoctrinesActiveForSide(side, side.f)) return null;
    var round = U.roundOf(ctx);
    // Captain Strategic Acumen / Calgar Master Tactician per-unit override replaces army-wide Doctrine
    if (u.unitDoctrine && u.unitDoctrineRound === round) return u.unitDoctrine;
    if (side.smDoctrine && side.smDoctrineRound === round) return side.smDoctrine;
    return null;
  }

  function unitHasDoctrine(u, docId, ctx) {
    if (!u || !docId || !ctx) return false;
    var round = U.roundOf(ctx);
    var side = ctx.arm && ctx.arm[u.p];
    // Wrath of the Doomed (Blood Angels): Death Company units always have Assault Doctrine active and cannot use Devastator/Tactical
    if (side && U.hasDet(side, 'Wrath of the Doomed') && /\bDeath Company\b/i.test(u.kw || '')) {
      return docId === 'assault';
    }
    // Roboute Guilliman & Marneus Calgar always benefit from all three Combat Doctrines simultaneously
    if (U.hasUnitOrLeader(u, /^(Roboute Guilliman|Marneus Calgar)$/)) return true;
    // Tome of Ectoclades (11e Deathwatch): target unit benefits from all three Combat Doctrines simultaneously this round
    if (u.ectocladesRound === round) return true;
    // Commander Dante (11e): Warden of the Imperium Nihilus keeps Assault & Tactical Doctrines active simultaneously
    if (U.hasUnitOrLeader(u, 'Commander Dante') && (docId === 'assault' || docId === 'tactical')) return true;
    // Encarmine Speartip (Blood Angels): Sanguinary Guard units always keep Tactical Doctrine active alongside army Doctrine
    if (side && U.hasDet(side, 'Encarmine Speartip') && u.name === 'Sanguinary Guard' && docId === 'tactical') return true;
    // Mephiston Quickening (11e): manifests stacking Assault Doctrine
    if (u.mephistonQuickRound === round && docId === 'assault') return true;
    // Lion El'Jonson Master Strategist / Guilliman Author of the Codex stacking extra Combat Doctrine
    if ((u.guillimanDoc === docId && u.guillimanDocRound === round) ||
        (u.lionDoc === docId && u.lionDocRound === round)) return true;
    return getActiveDoctrineForUnit(u, ctx) === docId;
  }

  function hasTranshumanStrategistOnBoard(pIdx, units, arm) {
    var side = arm && arm[pIdx];
    if (!side || !isChapter(side.f)) return false;
    return (units || []).some(function (u) {
      if (!u || u.p !== pIdx || u.status !== 'placed' || !(u.models && u.models.length)) return false;
      var nm = u.name || '', ld = u.ldr || '', kw = u.kw || '';
      return /\b(Captain|Chapter Master|Primarch)\b/i.test(kw) ||
        /^Captain\b/i.test(nm) || /^Captain\b/i.test(ld) ||
        /\bEpic Hero\b/i.test(kw);
    });
  }

  function buildSharedHooks(opts) {
    var o = opts || {};
    var chapterFid = o.chapterId || 'spacemarines';
    var enhancedOath = o.enhancedOath !== false;

    return {
      DOCTRINES: DOCTRINES,
      LIBRARIUS_POWERS: LIBRARIUS_POWERS,
      getActiveDoctrineForUnit: getActiveDoctrineForUnit,
    unitHasDoctrine: unitHasDoctrine,
      canSelectDoctrine: canSelectDoctrine,
      getMaxDoctrineUses: getMaxDoctrineUses,
      isOathActiveForSide: function (side) { return isOathActiveForSide(side, chapterFid); },
      isDoctrinesActiveForSide: function (side) { return isDoctrinesActiveForSide(side, chapterFid); },
      transportSlots: transportSlotsFor,
      canEmbark: canEmbarkAstartes,

      hasTranshumanStrategistCp: function (pIdx, units, arm) {
        var R0 = WH.rules || {};
        if (R0.resolveWarlord11e) {
          var wl = R0.resolveWarlord11e(pIdx, units, arm);
          return !!(wl && wl.alive && wl.strategicCommander);
        }
        return hasTranshumanStrategistOnBoard(pIdx, units, arm);
      },

      countsStationaryForHeavy: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (!side) return false;
        return U.hasDet(side, 'Gravis Linebreaker Force') && /\bGravis\b/i.test(u.kw || '') &&
          (!u.mv || u.mv.type === 'Normal') && !u.arrivedThisTurn;
      },

      keepsHiddenOnShoot: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (!side) return false;
        return U.hasDet(side, 'Phobos Shadow Force') && /\b(Phobos|Scout)\b/i.test(u.kw || '');
      },

      canPerformActionWhileEngagedOrShocked: function (u) {
        return !!(u && u.name === 'Intercessor Squad');
      },

      canPerformActionAfterAdvanceOrFallBack: function (u) {
        return !!(u && u.name === 'Scout Squad');
      },

      onMoveMod: function (u, ctx) {
        return 0;
      },

      onChargeMod: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        var bonus = 0;
        if (side && U.hasDet(side, 'Terminator Storm Force') && /\bTerminator\b/i.test(u.kw || '')) {
          bonus += 1;
        }
        return bonus;
      },

      canAdvanceReroll: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (!side) return false;
        var round = U.roundOf(ctx);
        if (u.librariusPower === 'veil' && u.librariusRound === round) return true;
        if (U.hasDet(side, 'Tacticus Attack Force') && /\bTacticus\b/i.test(u.kw || '')) return true;
        if (U.hasDet(side, 'Stormlance Task Force') && (/\bMounted\b/i.test(u.kw || '') || (/Vehicle/i.test(u.kw || '') && /Fly/i.test(u.kw || '')))) return true;
        return false;
      },

      canChargeReroll: function (u, ctx) {
        var round = U.roundOf(ctx);
        if (U.hasUnitOrLeader(u, 'Captain in Terminator Armour')) return true;
        if (u.librariusPower === 'veil' && u.librariusRound === round) return true;
        return false;
      },

      canShootAfterAdvance: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (unitHasDoctrine(u, 'devastator', ctx)) return true;
        if (side && U.hasDet(side, 'Stormlance Task Force') && (/\bMounted\b/i.test(u.kw || '') || (/Vehicle/i.test(u.kw || '') && /Fly/i.test(u.kw || '')))) return true;
        return false;
      },

      canShootAfterFallBack: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (unitHasDoctrine(u, 'tactical', ctx)) return true;
        if (U.hasUnitOrLeader(u, /^Lieutenant$/)) return true;
        if (side && U.hasDet(side, 'Stormlance Task Force') && (/\bMounted\b/i.test(u.kw || '') || (/Vehicle/i.test(u.kw || '') && /Fly/i.test(u.kw || '')))) return true;
        return false;
      },

      canChargeAfterAdvance: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (unitHasDoctrine(u, 'assault', ctx)) return true;
        if (side && U.hasDet(side, 'Stormlance Task Force') && (/\bMounted\b/i.test(u.kw || '') || (/Vehicle/i.test(u.kw || '') && /Fly/i.test(u.kw || '')))) return true;
        return false;
      },

      canChargeAfterFallBack: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (unitHasDoctrine(u, 'tactical', ctx)) return true;
        if (U.hasUnitOrLeader(u, /^Lieutenant$/)) return true;
        if (side && U.hasDet(side, 'Stormlance Task Force') && (/\bMounted\b/i.test(u.kw || '') || (/Vehicle/i.test(u.kw || '') && /Fly/i.test(u.kw || '')))) return true;
        return false;
      },

      canAssaultDisembark: function (transport) {
        return !!(transport && /^(Land Raider|Land Raider Crusader|Land Raider Redeemer|Stormraven Gunship)$/i.test(transport.name || ''));
      },

      canShockDisembark: function (transport) {
        return !!(transport && /Impulsor/i.test(transport.name || ''));
      },

      hasFightsFirst: function (u) {
        return U.hasUnitOrLeader(u, 'Judiciar');
      },

      deepStrikeMinDist: function (x, y, Q, r, u) {
        if (u && u.name === 'Inceptor Squad') return 6;
        return 8;
      },

      onEnemyDeepStrikeDeny: function (enemyU, pt, ctx) {
        if (!enemyU || !pt || !ctx || !Array.isArray(ctx.units)) return 0;
        var G = WH.geometry || {};
        var opp = 1 - enemyU.p;
        var hasScrambler = ctx.units.some(function (z) {
          if (!z || z.p !== opp || z.status !== 'placed' || z.name !== 'Infiltrator Squad') return false;
          return (z.models || []).some(function (m) {
            if (m.placed === false) return false;
            var mr = (G.rOf ? G.rOf(m) : m.r) || 0.63;
            return Math.hypot(m.x - pt.x, m.y - pt.y) - mr <= 12 + 1e-6;
          });
        });
        return hasScrambler ? 12 : 0;
      },

      onTargetLdMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var opp = 1 - u.p;
        var oppSide = ctx.arm && ctx.arm[opp];
        if (oppSide && isChapter(oppSide.f) && U.hasEnemyWithin(u, 3, 'Reiver Squad', ctx)) {
          return 1; // +1 worsens Leadership target (e.g. 6+ -> 7+)
        }
        return 0;
      },

      onTargetOcMod: function (u, oc, ctx) {
        if (oc <= 0 || !u) return oc;
        var val = oc;
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (side && isChapter(side.f) && U.hasUnitOrLeader(u, /^(Ancient|Ancient in Terminator Armour|Bladeguard Ancient)$/)) {
          val += 1;
        }
        var oppSide = ctx && ctx.arm && ctx.arm[1 - u.p];
        if (oppSide && isChapter(oppSide.f) && U.hasEnemyWithin(u, 3, 'Reiver Squad', ctx)) {
          val = Math.max(0, val - 1);
        }
        return val;
      },

      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u || !ctx) return null;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || !isChapter(side.f)) return null;
        var best = null;
        var round = U.roundOf(ctx);
        var isPsy = !!(opts && opts.isPsychic);
        var m = opts && opts.model;
        var forLeader = m ? !!m.ld : !!(opts && opts.forLeader);

        if (u.name === 'Infiltrator Squad' && u.spec && u.spec['Helix Gauntlet'] > 0 && !forLeader) {
          best = U.minVal(best, 6);
        }
        if ((u.name === 'Captain in Gravis Armour' && !u.ldr) || (u.ldr === 'Captain in Gravis Armour' && forLeader)) {
          best = U.minVal(best, 5);
        }
        if (U.hasUnitOrLeader(u, 'Chaplain in Terminator Armour') && isMW) {
          best = U.minVal(best, 4);
        }
        if (u.librariusPower === 'fortress' && u.librariusRound === round && (isMW || isPsy)) {
          best = U.minVal(best, 4);
        }
        if ((isPsy || isMW) && U.hasUnitOrLeader(u, /^Librarian/)) {
          best = U.minVal(best, 4);
        }
        return best;
      },

      onTargetRangeCap: function (att, defU, w, ctx) {
        if (!defU || !ctx) return null;
        var side = ctx.arm && ctx.arm[defU.p];
        if (!side || !isChapter(side.f)) return null;
        var G = WH.geometry || {};
        if (defU.name === 'Lieutenant with Combi-weapon' && !defU.ldr) return 12;
        if (defU.name === 'Techmarine' && !defU.ldr && U.hasFriendlyWithin(defU, 3, function (z) { return /Vehicle/i.test(z.kw || ''); }, ctx)) {
          return 12;
        }
        if (U.hasUnitOrLeader(defU, 'Librarian in Phobos Armour')) return 18;
        if (U.hasDet(side, 'Phobos Shadow Force') && /\b(Phobos|Scout)\b/i.test(defU.kw || '') && G.inRuin) {
          var inR = U.placedModels(defU).every(function (m) { return G.inRuin(m, ctx.terrain); });
          if (inR) return 18;
        }
        return null;
      },

      onStickyObjective: function (u) {
        if (!u) return '';
        if (u.name === 'Intercessor Squad') return 'Objective Secured (Intercessor Squad)';
        if (U.hasUnitOrLeader(u, /^(Ancient|Ancient in Terminator Armour|Bladeguard Ancient)$/)) {
          return 'Astartes Banner (Objective Secured)';
        }
        return '';
      },

      onStratCost: function (u, stratId, baseCost, ctx) {
        if (!u || baseCost <= 0 || !ctx) return baseCost;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || !isChapter(side.f)) return baseCost;
        if (!u.freeStratUsed && (U.hasUnitOrLeader(u, /^Captain\b/) || /\bChapter Master\b/i.test(u.kw || ''))) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      },

      onAttackMod: function (R0, u, t, c, w, ctx) {
        var S = U.cloneAttackState(R0, w);
        var attSide = ctx.arm && ctx.arm[u.p];
        var defSide = ctx.arm && ctx.arm[t.p];
        var isShoot = c.kind === 'shoot';
        var isMelee = c.kind === 'melee';
        var curT = U.tNo(ctx);
        var round = U.roundOf(ctx);

        /* ---- A. ATTACKER IS ADEPTUS ASTARTES ---- */
        if (attSide && isChapter(attSide.f)) {
          var doc = getActiveDoctrineForUnit(u, ctx);

          // 1. Optional / Supplement Oath of Moment
          var isOathTgt = isOathActiveForSide(attSide, attSide.f) && attSide.oathTargetId && attSide.oathTargetId === t.id;
          if (isOathTgt) {
            S.rha = true;
            S.ch.push(['ok', 'Oath of Moment: re-roll Hit rolls.']);
            if (enhancedOath && !attSide.noOathWoundBonus) {
              S.wm += 1;
              S.cw.push(['ok', 'Oath of Moment (Codex Astartes): +1 to Wound rolls.']);
            }
          }

          // 2. Detachment Attack Rules
          if (U.hasDet(attSide, 'Gladius Task Force') && U.unitOnObj(u, ctx)) {
            S.r1 = true;
            S.ch.push(['ok', 'Gladius Task Force: re-roll Hit rolls of 1 on Objectives.']);
          }
          if (isMelee && U.hasDet(attSide, 'Assault Brethren') && unitHasDoctrine(u, 'assault', ctx) && u.chg) {
            S.S += 1;
            S.cw.push(['ok', 'Assault Mastery (Assault Brethren): +1 Strength on the charge in Assault Doctrine.']);
          }
          if (U.hasDet(attSide, 'Tactical Brethren') && /\b(Infantry|Mounted)\b/i.test(u.kw || '') &&
              ((u.mv && u.mv.type === 'Fall Back') || U.unitOnObj(t, ctx))) {
            S.r1 = true;
            S.ch.push(['ok', 'Tactical Mastery: re-roll Hit rolls of 1.']);
          }
          if (isShoot && U.hasDet(attSide, 'Devastator Brethren') && (unitHasDoctrine(u, 'devastator', ctx) || !(u.mv && u.mv.moved))) {
            U.stripCover(S, 'Devastator Mastery: ranged attacks ignore Benefit of Cover.');
          }
          if (isMelee && U.hasDet(attSide, 'Terminator Storm Force') && /\bTerminator\b/i.test(u.kw || '')) {
            S.r1 = true;
            S.ch.push(['ok', 'Death Blow (Terminator Storm Force): re-roll melee Hit rolls of 1.']);
          }
          if (isMelee && U.hasDet(attSide, 'Tacticus Attack Force') && /\bTacticus\b/i.test(u.kw || '') && u.chg && U.unitOnObj(t, ctx)) {
            S.hm += 1;
            S.ch.push(['ok', 'Wrath of the Chapter: +1 to Hit charging enemies on Objectives.']);
          }
          if (isShoot && U.hasDet(attSide, 'Tacticus Firestorm Force') && /\bTacticus\b/i.test(u.kw || '')) {
            var rfMatch = /\bRF\s*(\d+)?\b/i.exec(w.kw || '');
            if (rfMatch && Array.isArray(S.models)) {
              var rfVal = +(rfMatch[1] || 1);
              var halfR = (w.R || 0) / 2;
              var addedFullRf = false;
              S.models = S.models.map(function (e) {
                if (e.d > halfR + 1e-9 && e.d <= (w.R || 0) + 1e-9) {
                  addedFullRf = true;
                  return Object.assign({}, e, { b: (e.b || 0) + rfVal });
                }
                return e;
              });
              if (addedFullRf) S.ch.push(['ok', 'Codex Fire-patterns (Tacticus Firestorm): [Rapid Fire ' + rfVal + '] active at full range!']);
            }
          }
          if (isShoot && U.hasDet(attSide, 'Phobos Shock Force') && /\b(Phobos|Scout)\b/i.test(u.kw || '') && U.unitDist(u, t, ctx) <= 12 + 1e-9) {
            S.hm += 1;
            S.ch.push(['ok', 'Vanguard Ambushers (Phobos Shock Force): +1 to Hit within 12".']);
          }
          if (isShoot && U.hasDet(attSide, 'Gravis Linebreaker Force') && /\bGravis\b/i.test(u.kw || '') &&
              u.mv && u.mv.type === 'Normal' && u.mv.moved && !/\bHV\b/.test(w.kw || '')) {
            S.hm += 1;
            S.ch.push(['ok', 'Walking Fortress (Gravis Linebreaker): +1 to Hit after a Normal Move.']);
          }
          if (U.hasDet(attSide, 'Ironclad Champions')) {
            if (/\bWalker\b/i.test(u.kw || '')) {
              S.r1 = true;
              S.ch.push(['ok', 'Enduring Vengeance (Ironclad Champions): Dreadnoughts re-roll Hit rolls of 1.']);
            } else if (isMelee && /\b(Infantry|Mounted)\b/i.test(u.kw || '') &&
                       U.hasFriendlyWithin(u, 6, function (z) { return /\bWalker\b/i.test(z.kw || ''); }, ctx)) {
              S.r1 = true;
              S.ch.push(['ok', 'Ironclad Champions: re-roll melee Hit rolls of 1 within 6" of a Dreadnought.']);
            }
          }
          if (isShoot && U.hasDet(attSide, 'Gauntlet Task Force') && u.dis && t.smAssailedTurn === curT) {
            S.sh = Math.max(S.sh || 0, 1);
            S.ch.push(['ok', 'Combined Deployment (Gauntlet Task Force): [Sustained Hits 1] against Assailed target!']);
          }
          if (isShoot && U.hasDet(attSide, 'Ironstorm Spearhead') && /\bVehicle\b/i.test(u.kw || '') && !/\bWalker\b/i.test(u.kw || '')) {
            S.r1 = true;
            S.wr1 = true;
            S.ch.push(['ok', 'Ironstorm Auto-targeters: Vehicle re-rolls Hit rolls of 1.']);
            S.cw.push(['ok', 'Ironstorm Auto-targeters: Vehicle re-rolls Wound rolls of 1.']);
          }
          if (U.hasDet(attSide, 'Deathwatch Support') && /\bInfantry\b/i.test(u.kw || '')) {
            var dwTactic = attSide.dwMissionTactic || 'furor';
            if (dwTactic === 'malleus' && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
              S.lh = true;
              S.ch.push(['ok', 'Mission Tactics (Malleus): [Lethal Hits] vs Monster/Vehicle.']);
            } else if (dwTactic === 'furor' && !/\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
              S.sh = Math.max(S.sh || 0, 1);
              S.ch.push(['ok', 'Mission Tactics (Furor): [Sustained Hits 1] vs Infantry/Mounted/Beasts.']);
            }
          }

          // 3. Army-Wide Target Markers (Incursor Multi-spectrum, Thunderstrike, Hammerstrike, Hailstrike, Techmarine)
          if (isShoot && t.smIncursorMarkTurn === curT) {
            S.hm += 1;
            S.ch.push(['ok', 'Multi-spectrum Array (Incursor Squad): +1 to Hit marked target.']);
          }
          if (isShoot && t.smHammerstrikeStripTurn === curT) {
            U.stripCover(S, 'Melta Destroyer (Storm Speeder Hammerstrike): target loses Benefit of Cover.');
          }
          if (isShoot && t.smHailstrikeApTurn === curT && !/\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.ap += 1;
            S.cs.push(['bad', 'Storm Speeder Hailstrike: +1 AP against marked non-Monster/Vehicle target.']);
          }
          if (isShoot && t.smThunderstrikeApTurn === curT && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.ap += 1;
            S.cs.push(['bad', 'Thunderstrike Assisted Targeting: +1 AP against marked Monster/Vehicle.']);
          }
          if (u.smTechBuffTurn != null && curT <= u.smTechBuffTurn + 1) {
            S.hm += 1;
            S.ch.push(['ok', 'Blessing of the Omnissiah (Techmarine): +1 to Hit.']);
          }

          // 4. Attached Character & Librarius Buffs
          if (U.hasUnitOrLeader(u, /^(Lieutenant|Lieutenant in Phobos Armour|Apothecary Biologis)$/)) {
            S.lh = true;
            S.ch.push(['ok', 'Tactical/Surgical Precision: weapons gain [Lethal Hits].']);
          }
          if (isMelee && U.hasUnitOrLeader(u, /^Chaplain/)) {
            S.wm += 1;
            S.cw.push(['ok', 'Litany of Hate (Chaplain): +1 to Wound in melee.']);
          }
          if (U.hasUnitOrLeader(u, 'Librarian in Terminator Armour')) {
            S.sh = Math.max(S.sh || 0, 1);
            S.ch.push(['ok', 'Veil of Time (Terminator Librarian): [Sustained Hits 1].']);
          }
          if (isMelee && u.librariusPower === 'might' && u.librariusRound === round) {
            S.S += 1;
            S.ap += 1;
            S.cw.push(['ok', 'Librarius (Might of Heroes): +1 Strength and +1 AP in melee.']);
          }
          if (isMelee && u.chg && U.hasUnitOrLeader(u, 'Captain with Jump Pack')) {
            S.S += 1;
            S.cw.push(['ok', "Angel's Wrath (Jump Captain): +1 melee Strength on the charge."]);
          }
          if (isMelee && U.hasUnitOrLeader(u, 'Captain on Bike') && (S.tm || 0) >= 5) {
            S.models = U.addBonusAttacks(S.models, 1);
            S.ch.push(['ok', 'Swift Strike (Captain on Bike): +1 melee Attack against 5+ model units.']);
          }
          if (isMelee && u.finestHourTurn === curT && (!u.ldr || w.own === 'ld')) {
            S.models = U.addBonusAttacks(S.models, 3);
            S.dw = true;
            S.ch.push(['ok', 'Finest Hour (Captain): +3 Attacks and [Devastating Wounds]!']);
          }
          if (isMelee && u.ancientExhortTurn === curT) {
            S.models = U.addBonusAttacks(S.models, 1);
            S.ch.push(['ok', 'Ancient Exhortation: +1 melee Attack this phase!']);
          }

          // 5. Unit Datasheet Abilities
          if (isShoot && u.name === 'Intercessor Squad' && (U.unitOnObj(u, ctx) || U.unitOnObj(t, ctx))) {
            S.hm += 1;
            S.ch.push(['ok', 'Bolter Discipline (Intercessor Squad): +1 to Hit on/against Objectives.']);
          }
          if (isMelee && u.name === 'Assault Intercessor Squad') {
            if (U.unitOnObj(t, ctx)) {
              S.wra = true;
              S.cw.push(['ok', 'Shock Assault: re-roll all Wound rolls against target on an Objective.']);
            } else {
              S.wr1 = true;
              S.cw.push(['ok', 'Shock Assault: re-roll Wound rolls of 1.']);
            }
          }
          if (u.name === 'Eradicator Squad' && isShoot && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.rha = true;
            S.wra = true;
            S.ch.push(['ok', 'Total Obliteration (Eradicators): re-roll Hits & Wounds vs Monster/Vehicle!']);
          }
          if (u.name === 'Sternguard Veteran Squad' && isShoot) {
            if (isOathTgt || U.unitOnObj(t, ctx)) {
              S.wra = true;
              S.cw.push(['ok', 'Sternguard Focus: re-roll Wound rolls against priority target.']);
            } else {
              S.wr1 = true;
              S.cw.push(['ok', 'Sternguard Focus: re-roll Wound rolls of 1.']);
            }
          }
          if (isMelee && u.name === 'Bladeguard Veteran Squad' && u.bladeguardStance !== 'shields') {
            S.r1 = true;
            S.ch.push(['ok', 'Swords of the Imperium (Bladeguard): re-roll melee Hit rolls of 1.']);
          }
          if (isShoot && u.name === 'Terminator Squad' && /Storm bolter/i.test(w.n || '') && U.unitDist(u, t, ctx) <= 9 + 1e-9) {
            S.ap += 1;
            S.cs.push(['bad', 'Fury of the First (11e Terminators): +1 AP with Storm bolters within 9".']);
          }
          if (isMelee && u.name === 'Vanguard Veteran Squad with Jump Packs' && u.chg) {
            S.models = U.addBonusAttacks(S.models, 1);
            S.lh = true;
            S.ch.push(['ok', 'Lethal Surge (Vanguard Veterans): +1 Attack & [Lethal Hits] on the charge!']);
          }
          if (isShoot && u.name === 'Aggressor Squad' && U.isClosestEligible(u, t, U.unitDist(u, t, ctx), ctx)) {
            S.ap += 1;
            S.cs.push(['bad', 'Close-quarters Firepower (Aggressors): +1 AP against closest eligible target.']);
          }
          if (isShoot && u.name === 'Centurion Devastator Squad') {
            if (U.unitOnObj(t, ctx)) {
              S.rha = true;
              S.ch.push(['ok', 'Decimator Protocols: re-roll Hit rolls against targets on Objectives.']);
            } else {
              S.r1 = true;
              S.ch.push(['ok', 'Decimator Protocols: re-roll Hit rolls of 1.']);
            }
          }
          if (isMelee && u.name === 'Centurion Assault Squad' && /\b(Monster|Vehicle|Fortification)\b/i.test(t.kw || '')) {
            S.sh = Math.max(S.sh || 0, 2);
            S.ch.push(['ok', 'Annihilator Protocols: [Sustained Hits 2] vs Monster/Vehicle/Fortification.']);
          }
          if (isMelee && u.name === 'Outrider Squad' && u.chg) {
            S.sh = Math.max(S.sh || 0, 1);
            if (!/Thunder hammer/i.test(w.n || '')) {
              S.dmgMod = (S.dmgMod || 0) + 1;
              S.cw.push(['ok', 'Thunderous Impact (11e Outriders): [Sustained Hits 1] & +1 Damage on the charge!']);
            } else {
              S.hm += 1;
              S.ch.push(['ok', 'Thunderous Impact (11e Outriders): [Sustained Hits 1] & +1 to Hit with Thunder hammer on the charge!']);
            }
          }
          if (isShoot && u.name === 'Storm Speeder Thunderstrike' && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.wm += 1;
            S.cw.push(['ok', 'Thunderstrike: +1 to Wound against Monster/Vehicle targets.']);
          }
          if (isShoot && u.name === 'Ballistus Dreadnought' && !U.isBelowHalf(t, ctx)) {
            S.rha = true;
            S.ch.push(['ok', 'Ballistus Strike: re-roll ranged Hit rolls vs targets not Below Half-strength.']);
          }
          if (U.hasFriendlyWithin(u, 6, 'Dreadnought', ctx) && /\bInfantry\b/i.test(u.kw || '')) {
            S.r1 = true;
            S.ch.push(['ok', 'Wisdom of the Ancients (Dreadnought Aura): re-roll Hit rolls of 1.']);
          }
          if (isShoot && u.name === 'Gladiator Lancer') {
            S.r1 = true;
            S.wr1 = true;
            S.ch.push(['ok', 'Aquilon Optics (Gladiator Lancer): re-roll Hit & Wound rolls of 1.']);
          }
          if (isShoot && u.name === 'Gladiator Reaper' && /Heavy onslaught gatling/i.test(w.n || '') && /\bInfantry\b/i.test(t.kw || '')) {
            S.sh = Math.max(S.sh || 0, 2);
            S.ch.push(['ok', 'Rotating Death (Gladiator Reaper): [Sustained Hits 2] vs Infantry.']);
          }
          if (isShoot && u.name === 'Gladiator Valiant' && /\b(Monster|Vehicle)\b/i.test(t.kw || '') && U.isClosestEligible(u, t, U.unitDist(u, t, ctx), ctx)) {
            S.hm += 1;
            S.ch.push(['ok', 'Ferocious Assault (Gladiator Valiant): +1 to Hit vs closest Monster/Vehicle.']);
          }
          if (isShoot && u.name === 'Predator Destructor' && /\bInfantry\b/i.test(t.kw || '')) {
            S.ap += 1;
            S.cs.push(['bad', 'Destructor (Predator Destructor): +1 AP against Infantry.']);
          }
          if (isShoot && u.name === 'Predator Annihilator' && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.wr1 = true;
            S.cw.push(['ok', 'Annihilator: re-roll Wound rolls of 1 against Monster/Vehicle.']);
          }
          if (isShoot && u.name === 'Vindicator' && /Demolisher cannon/i.test(w.n || '') && S.bg) {
            S.hm += 1;
            S.bg = false;
            S.ch.push(['ok', 'Siege Shield (Vindicator): fires Demolisher cannon in Engagement Range without penalty.']);
          }
          if (isShoot && u.name === 'Stormhawk Interceptor' && /\bFly\b/i.test(t.kw || '')) {
            S.hm += 1;
            S.ch.push(['ok', 'Interceptor (Stormhawk): +1 to Hit against FLY targets.']);
          }
          if (isShoot && u.name === 'Stormtalon Gunship' && !/\bFly\b/i.test(t.kw || '')) {
            S.hm += 1;
            S.ch.push(['ok', 'Strafing Run (Stormtalon): +1 to Hit against ground targets.']);
          }
        }

        /* ---- B. DEFENDER IS ADEPTUS ASTARTES ---- */
        if (defSide && isChapter(defSide.f)) {
          if (isShoot && U.hasDet(defSide, 'Phobos Shock Force') && /\b(Phobos|Scout)\b/i.test(t.kw || '') && U.unitDist(u, t, ctx) > 12 + 1e-9) {
            S.hm -= 1;
            S.cv = 1;
            S.ch.push(['bad', 'Vanguard Ambushers (Phobos Shock Force): -1 to Hit & Cover beyond 12".']);
          }
          if (U.hasDet(defSide, 'Gravis Siege Force') && /\bGravis\b/i.test(t.kw || '') && S.S > S.T && U.unitOnObj(t, ctx)) {
            S.wm -= 1;
            S.cw.push(['bad', 'Indomitable Defence (Gravis Siege Force): -1 to Wound on Objective when S > T.']);
          }
          if (t.name === 'Company Heroes' && t.ldr) {
            S.wm -= 1;
            S.cw.push(['bad', 'Command Squad (Company Heroes): -1 to Wound while led by a Character.']);
          }
          if (t.name === 'Heavy Intercessor Squad' && (w.D === '1' || +w.D === 1) && U.unitOnObj(t, ctx) && !S.lo) {
            S.sv = Math.max(2, (S.sv || 3) - 1);
            S.cs.push(['ok', 'Unyielding in the Face of the Foe: +1 to Save vs Damage 1 attacks on Objectives.']);
          }
          if ((U.hasUnitOrLeader(t, 'Librarian') || (t.librariusPower === 'veil' && t.librariusRound === round)) && !S.lo) {
            S.inv = Math.min(S.inv, 4);
            S.cs.push(['ok', 'Psychic Fortress / Veil of Time: 4+ Invulnerable Save.']);
          }
          if (t.name === 'Bladeguard Veteran Squad' && t.bladeguardStance === 'shields') {
            S.sr1 = true;
            S.cs.push(['ok', 'Shields of the Imperium (Bladeguard): re-roll saving throws of 1.']);
          }
          if (/^(Redemptor Dreadnought|Stormraven Gunship)$/i.test(t.name || '')) {
            S.dmgMod = (S.dmgMod || 0) - 1;
            S.cs.push(['ok', (t.name === 'Redemptor Dreadnought' ? 'Duty Eternal' : 'Armoured Resilience') + ': -1 incoming Damage (min 1).']);
          }
        }

        if (typeof o.onChapterAttackMod === 'function') {
          S = o.onChapterAttackMod(S, R0, u, t, c, w, ctx) || S;
        }
        return U.finalizeAttackState(S, R0, ctx);
      }
    };
  }

  /* ---- 5. Chapter Merger (`WH.smCombined.applyTo`) ---- */

  function isExcludedUnit(name, tpl, excludeRule) {
    if (!excludeRule) return false;
    if (typeof excludeRule === 'function') return !!excludeRule(name, tpl);
    if (excludeRule instanceof RegExp) return excludeRule.test(name) || excludeRule.test((tpl && tpl.kw) || '');
    if (Array.isArray(excludeRule)) {
      return excludeRule.some(function (rule) { return isExcludedUnit(name, tpl, rule); });
    }
    return name === excludeRule;
  }

  function applyTo(spec, opts, _isRefresh) {
    if (!_isRefresh) {
      var snapCid = (opts && opts.chapterId) || (spec && spec.id) || 'spacemarines';
      APPLIED_SPECS[snapCid] = { rawSpec: cloneRawSpec(spec), opts: Object.assign({}, opts || {}) };
    }
    var out = cloneRawSpec(spec);
    var o = opts || {};
    var cid = o.chapterId || out.id || 'spacemarines';
    var aliases = o.aliases || {};
    var overrides = o.overrides || {};
    var exclude = o.exclude || null;
    var addKw = o.addKeywords
      ? String(o.addKeywords).split(',').map(function (s) { return s.trim(); }).filter(Boolean)
      : ['Imperium', 'Adeptus Astartes'];

    CHAPTER_REGISTRY[cid] = {
      id: cid,
      name: out.name || cid,
      hasDoctrines: o.hasDoctrines !== false,
      hasOath: !!o.hasOath,
      enhancedOath: o.enhancedOath !== false,
      allowOathToggle: o.allowOathToggle !== false,
      chapterKeyword: o.chapterKeyword || ''
    };

    if (o.sharedDetachments !== false) {
      var detList = Array.isArray(out.dets) ? out.dets.slice() : [];
      CODEX_DETS.forEach(function (d) {
        if (o.excludeDetachments && o.excludeDetachments.indexOf(d) >= 0) return;
        if (detList.indexOf(d) < 0) detList.push(d);
      });
      out.dets = detList;
      out.DET = Object.assign({}, CODEX_DET_NAMES, out.DET || out.detachmentRuleNames || {});
      out.DPC = Object.assign({}, CODEX_DET_COSTS, out.DPC || out.detachmentCosts || {});
      out.DB = Object.assign({}, CODEX_DET_DESC, out.DB || out.detachmentDesc || {});
    }

    var requested = Array.isArray(o.units)
      ? o.units.slice()
      : Object.keys(POOL.UNIT_MAP).concat(Object.keys(aliases));

    var baseParsed = WH.P(out.units || []);
    var existingNames = new Set(baseParsed.map(function (u) { return u.name; }));
    var addedUnits = [];

    out.weapons = Object.assign({}, out.weapons || {});
    out.INVL = Object.assign({}, out.INVL || out.invulns || {});
    out.AB = Object.assign({}, out.AB || out.abilities || {});
    out.ALT = Object.assign({}, out.ALT || out.wargear || {});
    out.MAXM = Object.assign({}, out.MAXM || out.maxMult || {});
    out.SZ = Object.assign({}, out.SZ || out.squadSizes || {});
    out.CAP = Object.assign({}, out.CAP || out.transportCap || {});
    out.FDECK = Object.assign({}, out.FDECK || out.firingDeck || {});
    out.V_DIM = Object.assign({}, out.V_DIM || out.vehicleDims || {});
    out.SCOUTS_11E = Object.assign({}, out.SCOUTS_11E || out.scouts || {});
    out.fnp = Object.assign({}, out.fnp || {});
    out.fnpMW = Object.assign({}, out.fnpMW || {});
    out.aiRole = Object.assign({}, out.aiRole || {});
    out.deepStrike = Array.isArray(out.deepStrike) ? out.deepStrike.slice() : [];
    out.infiltrators = Array.isArray(out.infiltrators) ? out.infiltrators.slice() : [];
    out.roles = Object.assign({ screen: [], artillery: [], gunline: [] }, out.roles || {});

    var allowedSet = new Set(Array.from(existingNames));

    requested.forEach(function (targetName) {
      var canonName = aliases[targetName] || targetName;
      var tpl = POOL.UNIT_MAP[canonName];
      if (!tpl) return;
      if (isExcludedUnit(targetName, tpl, exclude) || isExcludedUnit(canonName, tpl, exclude)) return;

      allowedSet.add(targetName);
      var ov = overrides[targetName] || overrides[canonName] || {};
      var kwList = (ov.kw != null ? ov.kw : tpl.kw).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      addKw.forEach(function (k) { if (kwList.indexOf(k) < 0) kwList.push(k); });
      if (typeof o.keywordMutator === 'function') {
        var extraKws = o.keywordMutator(targetName, kwList, tpl) || [];
        extraKws.forEach(function (ek) { if (ek && kwList.indexOf(ek) < 0) kwList.push(ek); });
      }

      if (!existingNames.has(targetName)) {
        existingNames.add(targetName);
        addedUnits.push({
          name: targetName,
          cost: ov.cost != null ? ov.cost : tpl.cost,
          n: ov.n != null ? ov.n : tpl.n,
          kw: kwList.join(', '),
          stats: ov.stats != null ? ov.stats : tpl.stats
        });
      }

      if (!out.weapons[targetName] && POOL.WEAPONS[canonName]) {
        out.weapons[targetName] = cloneWeaponList(POOL.WEAPONS[canonName]);
        var wb = {}; wb[targetName] = out.weapons[targetName];
        WH.parseWeaponsBlock(wb, WH.weapons);
      }
      if (out.INVL[targetName] == null && POOL.INVL[canonName] != null) out.INVL[targetName] = POOL.INVL[canonName];
      if (!out.AB[targetName] && POOL.AB[canonName]) out.AB[targetName] = POOL.AB[canonName].slice();
      if (!out.ALT[targetName] && POOL.ALT[canonName]) out.ALT[targetName] = JSON.parse(JSON.stringify(POOL.ALT[canonName]));
      if (out.MAXM[targetName] == null && POOL.MAXM[canonName] != null) out.MAXM[targetName] = POOL.MAXM[canonName];
      if (!out.SZ[targetName] && POOL.SZ[canonName]) out.SZ[targetName] = POOL.SZ[canonName].map(function (r) { return r.slice(); });
      if (out.CAP[targetName] == null && POOL.CAP[canonName] != null) out.CAP[targetName] = POOL.CAP[canonName];
      if (out.FDECK[targetName] == null && POOL.FDECK[canonName] != null) out.FDECK[targetName] = POOL.FDECK[canonName];
      if (!out.V_DIM[targetName] && POOL.V_DIM[canonName]) out.V_DIM[targetName] = Object.assign({}, POOL.V_DIM[canonName]);
      if (out.SCOUTS_11E[targetName] == null && POOL.SCOUTS[canonName] != null) out.SCOUTS_11E[targetName] = POOL.SCOUTS[canonName];
      if (out.fnp[targetName] == null && POOL.FNP[canonName] != null) out.fnp[targetName] = POOL.FNP[canonName];
      if (out.fnpMW[targetName] == null && POOL.FNP_MW[canonName] != null) out.fnpMW[targetName] = POOL.FNP_MW[canonName];
      if (!out.aiRole[targetName] && POOL.AI_ROLE[canonName]) out.aiRole[targetName] = POOL.AI_ROLE[canonName];
      if (POOL.DEEP_STRIKE.indexOf(canonName) >= 0 && out.deepStrike.indexOf(targetName) < 0) out.deepStrike.push(targetName);
      if (POOL.INFILTRATORS.indexOf(canonName) >= 0 && out.infiltrators.indexOf(targetName) < 0) out.infiltrators.push(targetName);
      ['screen', 'artillery', 'gunline'].forEach(function (rk) {
        if (POOL.ROLES[rk].indexOf(canonName) >= 0 && out.roles[rk].indexOf(targetName) < 0) out.roles[rk].push(targetName);
      });
    });

    out.units = baseParsed.concat(addedUnits);

    // Safe Union-Merge of EPIC Leader Attachments across shared & Chapter-unique Characters
    var D = WH.ensureDataTables ? WH.ensureDataTables() : (WH.data = WH.data || {});
    var mergedEpic = {};
    unionEpicMap(mergedEpic, D.EPIC || {});
    Object.keys(POOL.EPIC).forEach(function (ldr) {
      if (allowedSet.has(ldr) || (D.EPIC && D.EPIC[ldr])) {
        if (!Array.isArray(mergedEpic[ldr])) mergedEpic[ldr] = [];
        unionPush(mergedEpic[ldr], POOL.EPIC[ldr]);
      }
    });
    unionEpicMap(mergedEpic, out.EPIC || out.leaders || {});
    // Ensure every Character in out.units has an EPIC array entry
    out.units.forEach(function (u) {
      if (/\bCharacter\b/i.test(u.kw || '') && !Array.isArray(mergedEpic[u.name])) {
        mergedEpic[u.name] = [];
      }
    });
    out.EPIC = mergedEpic;

    if (!out.radiusFn && !out.rad) {
      out.radiusFn = radiusOf;
    }

    var sharedHooks = buildSharedHooks({
      chapterId: cid,
      enhancedOath: o.enhancedOath !== false,
      onChapterAttackMod: o.onChapterAttackMod || null
    });
    var chHooks = out.hooks || {};
    var composed = Object.assign({}, sharedHooks, chHooks, {
      unitHasDoctrine: unitHasDoctrine
    });
    ['canAdvanceReroll', 'canChargeReroll', 'canShootAfterAdvance', 'canShootAfterFallBack',
     'canChargeAfterAdvance', 'canChargeAfterFallBack', 'canMoveThroughEnemies',
     'canAssaultDisembark', 'canShockDisembark', 'hasFightsFirst', 'hasDeepStrike',
     'countsStationaryForHeavy', 'keepsHiddenOnShoot',
     'canPerformActionWhileEngagedOrShocked', 'canPerformActionAfterAdvanceOrFallBack',
     'hasTranshumanStrategistCp', 'cannotFallBack', 'forcesDesperateEscape'].forEach(function (hk) {
      if (typeof sharedHooks[hk] === 'function' && typeof chHooks[hk] === 'function') {
        composed[hk] = function () {
          return !!(sharedHooks[hk].apply(null, arguments) || chHooks[hk].apply(null, arguments));
        };
      }
    });
    ['onMoveMod', 'onAdvanceMod', 'onChargeMod', 'onTargetToughnessMod', 'onTargetSaveMod', 'onTargetLdMod'].forEach(function (hk) {
      if (typeof sharedHooks[hk] === 'function' && typeof chHooks[hk] === 'function') {
        composed[hk] = function () {
          var a = sharedHooks[hk].apply(null, arguments);
          var b = chHooks[hk].apply(null, arguments);
          return (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0);
        };
      }
    });
    ['deepStrikeMinDist', 'onFnpMod', 'onTargetRangeCap', 'onStratCost'].forEach(function (hk) {
      if (typeof sharedHooks[hk] === 'function' && typeof chHooks[hk] === 'function') {
        composed[hk] = function () {
          return U.minVal(sharedHooks[hk].apply(null, arguments), chHooks[hk].apply(null, arguments));
        };
      }
    });
    ['onEnemyDeepStrikeDeny', 'onPileLimit'].forEach(function (hk) {
      if (typeof sharedHooks[hk] === 'function' && typeof chHooks[hk] === 'function') {
        composed[hk] = function () {
          return Math.max(sharedHooks[hk].apply(null, arguments) || 0, chHooks[hk].apply(null, arguments) || 0);
        };
      }
    });
    if (typeof sharedHooks.onStickyObjective === 'function' && typeof chHooks.onStickyObjective === 'function') {
      composed.onStickyObjective = function () {
        return chHooks.onStickyObjective.apply(null, arguments) || sharedHooks.onStickyObjective.apply(null, arguments) || '';
      };
    }
    if (typeof sharedHooks.onTargetOcMod === 'function' && typeof chHooks.onTargetOcMod === 'function') {
      composed.onTargetOcMod = function (u0, oc0, ctx0) {
        var midOc = sharedHooks.onTargetOcMod(u0, oc0, ctx0);
        return chHooks.onTargetOcMod(u0, midOc, ctx0);
      };
    }
    out.hooks = composed;

    if (!out.armyRule && !out.ARMYRULE) {
      out.armyRule = {
        t: 'Combat Doctrines & Transhuman Strategist',
        name: 'Combat Doctrines & Transhuman Strategist',
        d: 'Once per battle per Doctrine in your Command Phase, activate Devastator, Tactical, or Assault Doctrine across your Adeptus Astartes army.',
        l: [
          ['Devastator Doctrine', 'Once per battle (Command Phase): ranged weapons gain [ASSAULT] (shoot after Advancing).'],
          ['Tactical Doctrine', 'Once per battle (Command Phase): units may Shoot and declare a Charge after Falling Back.'],
          ['Assault Doctrine', 'Once per battle (Command Phase): units may declare a Charge after Advancing.'],
          ['Transhuman Strategist', 'While a friendly Captain, Chapter Master, or Epic Hero Leader is on the battlefield, gain +1 CP in your Command Phase.']
        ]
      };
    }

    return out;
  }

  var api = {
    POOL: POOL,
    CHAPTER_REGISTRY: CHAPTER_REGISTRY,
    _APPLIED_SPECS: APPLIED_SPECS,
    refreshAppliedChapters: refreshAppliedChapters,
    DOCTRINES: DOCTRINES,
    LIBRARIUS_POWERS: LIBRARIUS_POWERS,
    CODEX_DETS: CODEX_DETS,
    CODEX_DET_NAMES: CODEX_DET_NAMES,
    CODEX_DET_COSTS: CODEX_DET_COSTS,
    CODEX_DET_DESC: CODEX_DET_DESC,
    addPack: addPack,
    applyTo: applyTo,
    radiusOf: radiusOf,
    isChapter: isChapter,
    chapterMeta: chapterMeta,
    isOathActiveForSide: isOathActiveForSide,
    isDoctrinesActiveForSide: isDoctrinesActiveForSide,
    getActiveDoctrineForUnit: getActiveDoctrineForUnit,
    unitHasDoctrine: unitHasDoctrine,
    canSelectDoctrine: canSelectDoctrine,
    getMaxDoctrineUses: getMaxDoctrineUses,
    transportSlotsFor: transportSlotsFor,
    canEmbarkAstartes: canEmbarkAstartes,
    hasTranshumanStrategistOnBoard: hasTranshumanStrategistOnBoard,
    buildSharedHooks: buildSharedHooks
  };

  WH.smCombined = api;
  WH.sharedPacks = WH.sharedPacks || {};
  WH.sharedPacks.smCombined = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
