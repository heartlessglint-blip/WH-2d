// js/roster/auto-builder.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.roster = WH.roster || {};
  WH.rosterPresets = WH.rosterPresets || {};
  WH.rosterFactionRules = WH.rosterFactionRules || {};

  var _uidSeq = 0;

  /* ---- Live Namespace Accessors (Load-Order Safe) ---- */

  function factions() { return WH.factions || {}; }
  function data() { return WH.data || {}; }
  function aiProfiles() { return WH.aiProfiles || {}; }
  function aiFactions() { return WH.aiFactions || {}; }
  function rules() { return WH.rules || {}; }

  function nextSquadUid() {
    _uidSeq += 1;
    return 'ab' + _uidSeq + '_';
  }

  /* ---- Preset & Faction Roster Rule Registries ---- */

  function registerPreset(factionId, profileId, def) {
    if (typeof profileId === 'object' && def === undefined) {
      def = profileId;
      profileId = 'default';
    }
    if (!factionId || !profileId || !def) {
      throw new Error('WH.roster.registerPreset requires (factionId, profileId, def)');
    }
    WH.rosterPresets[factionId] = WH.rosterPresets[factionId] || {};
    WH.rosterPresets[factionId][profileId] = Object.assign(
      { factionId: factionId, profileId: profileId },
      def
    );
    return WH.rosterPresets[factionId][profileId];
  }

  function getPreset(factionId, profileId) {
    var bucket = (WH.rosterPresets && WH.rosterPresets[factionId]) || {};
    if (profileId && bucket[profileId]) return bucket[profileId];
    return bucket.default || null;
  }

  function registerFactionRules(factionId, def) {
    if (!factionId || !def) {
      throw new Error('WH.roster.registerFactionRules requires (factionId, def)');
    }
    WH.rosterFactionRules[factionId] = Object.assign(
      {},
      WH.rosterFactionRules[factionId] || {},
      def,
      { factionId: factionId }
    );
    return WH.rosterFactionRules[factionId];
  }

  function getFactionRules(factionId) {
    return (factionId && WH.rosterFactionRules && WH.rosterFactionRules[factionId]) || {};
  }

  /* ---- Shared Datasheet, Squad Size & Points Math ---- */

  function maxMult(u) {
    var MAXM = data().MAXM || {};
    return (u && MAXM[u.name]) || 1;
  }

  function sqN(u, mult) {
    var m = Math.max(1, mult || 1);
    var SZ = data().SZ || {};
    if (u && SZ[u.name] && SZ[u.name][m - 1]) return SZ[u.name][m - 1][0];
    return u ? u.n * m : 0;
  }

  function sqC(u, mult) {
    var m = Math.max(1, mult || 1);
    var SZ = data().SZ || {};
    if (u && SZ[u.name] && SZ[u.name][m - 1]) return SZ[u.name][m - 1][1];
    return u ? u.cost * m : 0;
  }

  function dpCostOf(detName) {
    var DPC = data().DPC || {};
    return DPC[detName] != null ? DPC[detName] : 1;
  }

  function dpOfDets(dets) {
    return (dets || []).reduce(function (s, d) { return s + dpCostOf(d); }, 0);
  }

  function ptsOfSquads(fac, squads) {
    if (!fac || !Array.isArray(fac.units)) return 0;
    var base = (squads || []).reduce(function (s, q) {
      var u = fac.units[q.uIdx];
      return u ? s + sqC(u, q.mult) : s;
    }, 0);
    var enhPts = (WH.enhancements && WH.enhancements.enhancementPtsOfSquads)
      ? WH.enhancements.enhancementPtsOfSquads(squads)
      : 0;
    return base + enhPts;
  }

  function clampSquadSpec(u, mult, rawSpec) {
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var m = Math.min(Math.max(mult || 1, 1), maxMult(u));
    var modelSlotsLeft = sqN(u, m);
    var spec = {};
    (A.md || []).forEach(function (g) {
      var groupLeft = g.cap * m;
      (g.o || []).forEach(function (o) {
        var req = (rawSpec && rawSpec[o.n]) || 0;
        var capHere = o.slot === 'x' ? groupLeft : Math.min(groupLeft, modelSlotsLeft);
        var c = Math.max(0, Math.min(req, capHere));
        if (c > 0) spec[o.n] = c;
        groupLeft -= c;
        if (o.slot !== 'x') modelSlotsLeft -= c;
      });
    });
    return spec;
  }

  /* ---- Unit Role, Leader & Transport Introspection ---- */

  function isEpicHero(u) { return !!(u && /Epic Hero/i.test(u.kw || '')); }
  function isCharacter(u) { return !!(u && /Character/i.test(u.kw || '')); }
  function isFortification(u) { return !!(u && /Fortification/i.test(u.kw || '')); }
  function isAircraft(u) { return !!(u && /Aircraft/i.test(u.kw || '')); }
  function isTitanic(u) { return !!(u && /Titanic/i.test(u.kw || '')); }
  function isTransport(u) { return !!(u && /Transport/i.test(u.kw || '') && !isAircraft(u)); }

  function matchesRulePattern(str, pat) {
    if (!pat) return false;
    if (pat instanceof RegExp) return pat.test(str || '');
    return str === pat;
  }

  function isBattleline(u, dets, facRules) {
    if (!u) return false;
    if (/Battleline/i.test(u.kw || '')) return true;
    var grants = (facRules && facRules.battlelineGrants) || [];
    if (Array.isArray(dets) && grants.length) {
      return grants.some(function (g) {
        return g && dets.indexOf(g.det) >= 0 && matchesRulePattern(u.name || '', g.match);
      });
    }
    return false;
  }

  function inferRole(fac, u) {
    if (!u) return 'hybrid';
    if (isAircraft(u)) return 'aircraft';
    if (fac && fac.aiRole && fac.aiRole[u.name]) return fac.aiRole[u.name];
    if (/Artillery/i.test(u.kw || '')) return 'artillery';
    if (isTransport(u)) return 'transport';
    var roles = (fac && fac.roles) || {};
    if (Array.isArray(roles.screen) && roles.screen.indexOf(u.name) >= 0) return 'screen';
    if (Array.isArray(roles.artillery) && roles.artillery.indexOf(u.name) >= 0) return 'artillery';
    if (Array.isArray(roles.gunline) && roles.gunline.indexOf(u.name) >= 0) return 'gunline';
    return 'hybrid';
  }

  function parseAvgExpr(expr) {
    if (expr == null) return 1;
    var R = rules();
    if (typeof R.avg === 'function') return R.avg(expr);
    var m = /^(\d*)D(\d+)(?:\+(\d+))?$/i.exec(String(expr).trim());
    if (m) return (+(m[3] || 0)) + (+(m[1] || 1)) * ((+m[2] + 1) / 2);
    var n = +expr;
    return isNaN(n) ? 1 : n;
  }

  function isAntiArmorWeapon(w) {
    if (!w) return false;
    return (w.S >= 10 && Math.abs(w.AP || 0) >= 2) ||
      /\b(AV4|Melta|Anti-(?:Vehicle|Monster))\b/i.test(w.kw || '') ||
      (w.S >= 9 && /\b(LH|DW|TL)\b/.test(w.kw || ''));
  }

  function hasAntiArmorPunch(u) {
    var ws = (WH.weapons && u && WH.weapons[u.name]) || [];
    if (ws.some(isAntiArmorWeapon)) return true;
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var checkRawList = function (arr) {
      return (arr || []).some(function (raw) { return isAntiArmorWeapon(WH.PW ? WH.PW(raw) : null); });
    };
    return (A.sq || []).some(function (o) { return checkRawList(o.w); }) ||
      (A.md || []).some(function (g) { return (g.o || []).some(function (o) { return checkRawList(o.w); }); });
  }

  function getAllowedBodyguardNames(fac, ldrU, ldrSquad) {
    if (!fac || !ldrU) return [];
    var EPIC = fac.EPIC || data().EPIC || {};
    var base = [];
    if (Object.prototype.hasOwnProperty.call(EPIC, ldrU.name)) {
      base = Array.isArray(EPIC[ldrU.name]) ? EPIC[ldrU.name].slice() : [];
    } else if (/Infantry/i.test(ldrU.kw || '') && !isEpicHero(ldrU)) {
      base = (fac.units || [])
        .filter(function (u) { return /Infantry/i.test(u.kw || '') && !isCharacter(u); })
        .map(function (u) { return u.name; });
    }
    if (ldrSquad && WH.enhancements && WH.enhancements.extraBodyguardsForSquad) {
      WH.enhancements.extraBodyguardsForSquad(ldrSquad).forEach(function (nm) {
        if (base.indexOf(nm) < 0) base.push(nm);
      });
    }
    return base;
  }

  function isStandaloneOperative(fac, charUnit, facRules) {
    if (!charUnit || !isCharacter(charUnit)) return false;
    if (!getAllowedBodyguardNames(fac, charUnit).length) return true;
    if (/Monster|Vehicle|Walker|Mounted/i.test(charUnit.kw || '')) return true;
    var list = (facRules && facRules.standaloneUnits) || [];
    return list.some(function (pat) { return matchesRulePattern(charUnit.name, pat); });
  }

  function canCargoEmbarkIn(factionId, cargoUnit, transportUnit, profile) {
    if (!cargoUnit || !transportUnit || !isTransport(transportUnit)) return false;
    if (!/Infantry/i.test(cargoUnit.kw || '') || /Mounted/i.test(cargoUnit.kw || '')) return false;

    var ctx = { arm: [{ f: factionId }, { f: factionId }] };
    var fac = factions()[factionId];
    if (fac && fac.hooks && typeof fac.hooks.canEmbark === 'function' && !fac.hooks.canEmbark(cargoUnit, transportUnit, ctx)) {
      return false;
    }
    var aiFac = aiFactions()[factionId];
    if (aiFac && aiFac.hooks && typeof aiFac.hooks.canEmbark === 'function') {
      var aiRes = aiFac.hooks.canEmbark(cargoUnit, transportUnit, ctx, profile);
      if (typeof aiRes === 'boolean') return aiRes;
    }
    var pairs = profile && profile.deploy && profile.deploy.transportPairs;
    if (pairs && Array.isArray(pairs[transportUnit.name])) {
      return pairs[transportUnit.name].indexOf(cargoUnit.name) >= 0;
    }
    return true;
  }

  /* ---- Profile & Detachment Resolution ---- */

  function resolveProfileEntry(factionId, profileId) {
    var bucket = aiProfiles()[factionId] || {};
    var nonDefault = Object.keys(bucket).filter(function (k) { return k !== 'default'; });
    var chosenId = (profileId && bucket[profileId])
      ? profileId
      : (nonDefault[0] || (bucket.default ? 'default' : ''));
    var raw = (chosenId && bucket[chosenId]) || bucket.default || {};
    var rw = Object.assign({
      melee: 1.0, hybrid: 1.0, gunline: 1.0, artillery: 1.0,
      transport: 1.0, screen: 1.0, aircraft: 1.0
    }, raw.roleWeights || {});
    return { id: chosenId || 'default', raw: Object.assign({}, raw, { roleWeights: rw }) };
  }

  function selectDetachments(fac, profile, preset, facRules, dpLimit, rng, variety) {
    var maxDp = Math.max(1, dpLimit || 1);
    var allDets = Array.isArray(fac.dets) ? fac.dets.slice() : [];
    if (!allDets.length) return [];

    var pref = [];
    var addUnique = function (list) {
      (list || []).forEach(function (d) {
        if (allDets.indexOf(d) >= 0 && pref.indexOf(d) < 0) pref.push(d);
      });
    };
    if (preset && Array.isArray(preset.dets)) addUnique(preset.dets);
    if (profile && Array.isArray(profile.preferredDetachments)) addUnique(profile.preferredDetachments);

    var rest = allDets.filter(function (d) { return pref.indexOf(d) < 0; });
    if (variety && rest.length > 1) {
      for (var i = rest.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp;
      }
    }

    var conflictPairs = (facRules && facRules.detachmentConflicts) || [];
    var optInList = (facRules && facRules.optInDetachments) || [];

    var conflicts = function (picked, cand) {
      if (optInList.indexOf(cand) >= 0 && pref.indexOf(cand) < 0) return true;
      return conflictPairs.some(function (pair) {
        return Array.isArray(pair) && pair.length >= 2 && (
          (pair[0] === cand && picked.indexOf(pair[1]) >= 0) ||
          (pair[1] === cand && picked.indexOf(pair[0]) >= 0)
        );
      });
    };

    var chosen = [], usedDp = 0;
    var tryList = function (list) {
      list.forEach(function (d) {
        var c = dpCostOf(d);
        if (usedDp + c <= maxDp && !conflicts(chosen, d)) {
          chosen.push(d);
          usedDp += c;
        }
      });
    };

    tryList(pref);
    tryList(rest);

    if (!chosen.length) {
      var affordable = allDets.filter(function (d) { return dpCostOf(d) <= maxDp; });
      chosen.push(affordable[0] || allDets[0]);
    }
    return chosen;
  }

  /* ---- Generic + Declarative Wargear & Loadout Configurator ---- */

  function scoreWeaponObj(w, preferAntiTank, preferMelee) {
    if (!w) return 0;
    var a = parseAvgExpr(w.A);
    var d = parseAvgExpr(w.D);
    var apFactor = 1 + Math.abs(w.AP || 0) * 0.35;
    var kw = w.kw || '';
    var kwBonus = 1.0;
    if (/\bTorrent\b/i.test(kw)) kwBonus += 0.35;
    if (/\b(DW|LH|SH1|SH2|SH\s*D3)\b/i.test(kw)) kwBonus += 0.25;
    if (/\b(Melta|AV4|Anti-(?:Vehicle|Monster))\b/i.test(kw)) kwBonus += preferAntiTank ? 0.55 : 0.25;
    if (/\bTL\b/.test(kw)) kwBonus += 0.2;
    if (/\b(AT2|AT|AS)\b/i.test(kw)) kwBonus += 0.25;
    var val = a * Math.max(2, w.S || 3) * apFactor * d * kwBonus;
    if (preferAntiTank && w.S >= 9) val *= 1.45;
    if (preferMelee && w.t === 'm') val *= 1.25;
    return val;
  }

  function scoreWeaponRaw(raw, preferAntiTank, preferMelee) {
    return scoreWeaponObj(WH.PW ? WH.PW(raw) : null, preferAntiTank, preferMelee);
  }

  function scaleSpecForSquad(u, mult, baseSpec) {
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var slotByOpt = {};
    (A.md || []).forEach(function (g) {
      (g.o || []).forEach(function (o) { slotByOpt[o.n] = o.slot || 'r'; });
    });
    var scale = Math.max(1, Math.floor(sqN(u, mult) / Math.max(1, u.n || 1)));
    var scaled = {};
    Object.keys(baseSpec || {}).forEach(function (k) {
      var v = baseSpec[k];
      if (!(v > 0)) return;
      scaled[k] = slotByOpt[k] === 'x' ? v : v * scale;
    });
    return scaled;
  }

  function configureSquadWargear(factionId, u, mult, dets, profile, preset, facRules, contextInfo) {
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var loadout = '';
    var rawSpec = {};
    var rw = (profile && profile.roleWeights) || {};
    var preferAT = !!(contextInfo && contextInfo.needsAntiTank);
    var preferMelee = (rw.melee || 1) >= (rw.gunline || 1);
    var presetLockedLoadout = false;

    // 1. Explicit preset wargear overrides (scales per-model weapons cleanly for upsized squads)
    var presetWg = preset && preset.wargear && preset.wargear[u.name];
    if (presetWg) {
      if (presetWg.loadout !== undefined) {
        if (presetWg.loadout === '' || (A.sq || []).some(function (o) { return o.n === presetWg.loadout; })) {
          loadout = presetWg.loadout;
          presetLockedLoadout = true;
        }
      }
      if (presetWg.spec) {
        Object.assign(rawSpec, presetWg.scaleSpec === false ? presetWg.spec : scaleSpecForSquad(u, mult, presetWg.spec));
      }
    }

    // 2. Declarative faction wargear resolver (registered by presets.js)
    if (facRules && typeof facRules.configureWargear === 'function') {
      var facWg = facRules.configureWargear(u, mult, dets, profile, {
        alt: A,
        preferAT: preferAT,
        preferMelee: preferMelee,
        hasFiringDeckCargo: !!(contextInfo && contextInfo.hasFiringDeckCargo)
      });
      if (facWg) {
        if (!presetLockedLoadout && !loadout && facWg.loadout && (A.sq || []).some(function (o) { return o.n === facWg.loadout; })) {
          loadout = facWg.loadout;
        }
        if (!Object.keys(rawSpec).length && facWg.spec) {
          Object.assign(rawSpec, facWg.spec);
        }
      }
    }

    // 3. Generic whole-squad swap heuristic (only swaps if an ALT.sq option strictly outscores replaced weapons)
    if (!presetLockedLoadout && !loadout && Array.isArray(A.sq) && A.sq.length) {
      var baseWps = (WH.weapons && WH.weapons[u.name]) || [];
      var bestSq = null;
      A.sq.forEach(function (opt) {
        if (opt.ninv) return; // Never auto-drop Invulnerable Saves unless preset asks for it
        var repNames = opt.rep || [];
        var repScore = baseWps
          .filter(function (w) { return repNames.indexOf(w.n) >= 0; })
          .reduce(function (s, w) { return s + scoreWeaponObj(w, preferAT, preferMelee); }, 0);
        var newScore = (opt.w || []).reduce(function (s, raw) { return s + scoreWeaponRaw(raw, preferAT, preferMelee); }, 0) +
          (opt.dW ? opt.dW * 12 : 0);
        var gain = newScore - repScore;
        if (gain > Math.max(8, repScore * 0.25) && (!bestSq || gain > bestSq.gain)) {
          bestSq = { name: opt.n, gain: gain };
        }
      });
      if (bestSq) loadout = bestSq.name;
    }

    // 4. Generic per-model special weapon & wargear upgrade heuristic (A.md)
    if (!Object.keys(rawSpec).length && Array.isArray(A.md) && A.md.length) {
      var slotsLeft = sqN(u, mult);
      A.md.forEach(function (g) {
        var groupCap = g.cap * mult;
        var opts = g.o || [];
        if (!opts.length || groupCap <= 0) return;

        // Non-model wargear flags (slot === 'x')
        if (opts.every(function (o) { return o.slot === 'x'; })) {
          opts.forEach(function (o) {
            if (/removes Firing Deck/i.test(g.g || '') && (!preferMelee || (contextInfo && contextInfo.hasFiringDeckCargo))) return;
            if (groupCap > 0) {
              rawSpec[o.n] = 1;
              groupCap -= 1;
            }
          });
          return;
        }

        // Skip optional full-squad swaps that have no weapon advantage when the group header marks a default weapon
        var ranked = opts.slice().sort(function (a, b) {
          var sa = (a.w || []).reduce(function (s, rw0) { return s + scoreWeaponRaw(rw0, preferAT, preferMelee); }, 0);
          var sb = (b.w || []).reduce(function (s, rw0) { return s + scoreWeaponRaw(rw0, preferAT, preferMelee); }, 0);
          return sb - sa;
        });

        var remGroup = groupCap;
        if (ranked.length >= 2 && remGroup >= 2 && opts.length >= 2 && remGroup <= Math.floor(sqN(u, mult) / 2)) {
          var half = Math.ceil(remGroup / 2);
          var c1 = Math.min(half, slotsLeft);
          if (c1 > 0) { rawSpec[ranked[0].n] = c1; remGroup -= c1; slotsLeft -= c1; }
          var c2 = Math.min(remGroup, slotsLeft);
          if (c2 > 0) { rawSpec[ranked[1].n] = (rawSpec[ranked[1].n] || 0) + c2; slotsLeft -= c2; }
        } else if (ranked[0]) {
          var take = Math.min(remGroup, slotsLeft);
          if (take > 0) { rawSpec[ranked[0].n] = take; slotsLeft -= take; }
        }
      });
    }

    return { loadout: loadout, spec: clampSquadSpec(u, mult, rawSpec) };
  }

  /* ---- Main Roster Builder Engine ---- */

  function buildArmy(factionId, profileId, cfg, opts) {
    var F = factions(), D = data();
    var facIds = Object.keys(F);
    var fid = (factionId && F[factionId]) ? factionId : (facIds[0] || '');
    var fac = F[fid];
    if (!fac || !Array.isArray(fac.units) || !fac.units.length) {
      return { f: fid, dets: [], squads: [], att: {}, aiProfile: profileId || 'default' };
    }

    var config = cfg || {};
    var maxPoints = Math.max(150, +config.points || 1000);
    var maxDp = Math.max(1, +config.dp || (maxPoints <= 500 ? 1 : maxPoints >= 2000 ? 3 : 2));
    var options = opts || {};
    var rng = typeof options.rng === 'function' ? options.rng : Math.random;
    var variety = options.variety !== false;

    var profResolved = resolveProfileEntry(fid, profileId);
    var pid = profResolved.id, profile = profResolved.raw;
    var preset = getPreset(fid, pid);
    var facRules = getFactionRules(fid);
    var dets = selectDetachments(fac, profile, preset, facRules, maxDp, rng, variety, maxPoints);

    var units = fac.units, uByName = {}, idxByName = {};
    units.forEach(function (u, idx) { uByName[u.name] = u; idxByName[u.name] = idx; });

    // Budget & Structural Guardrails
    var singleUnitCap = maxPoints <= 500 ? 255 : (maxPoints <= 1000 ? 440 : 850);
    var maxChars = maxPoints <= 500 ? 2 : (maxPoints <= 1000 ? 3 : 5);
    var maxBattlelineCopies = maxPoints <= 500 ? 2 : (maxPoints <= 1000 ? 4 : 6);
    var maxOtherCopies = maxPoints <= 500 ? 2 : 3;
    var maxAircraftCopies = maxPoints <= 750 ? 0 : (maxPoints <= 1250 ? 1 : 2);
    var maxAirPts = Math.floor(maxPoints * 0.35);
    var maxReservesPts = Math.floor(maxPoints * 0.50);
    var avoidSet = new Set((preset && Array.isArray(preset.avoid)) ? preset.avoid : []);

    // Apply declarative faction-level conditional avoid rules (e.g. allied sub-factions outside their detachment)
    ((facRules && facRules.avoidUnlessDet) || []).forEach(function (rule) {
      if (!rule || dets.indexOf(rule.det) >= 0) return;
      var exceptList = Array.isArray(rule.except) ? rule.except : [];
      units.forEach(function (u) {
        if (exceptList.indexOf(u.name) >= 0) return;
        if (rule.kwMatch && matchesRulePattern(u.kw || '', rule.kwMatch)) avoidSet.add(u.name);
        else if (rule.nameMatch && matchesRulePattern(u.name || '', rule.nameMatch)) avoidSet.add(u.name);
      });
    });

    var squads = [], att = {}, transportMap = {};
    var lockedLoadoutUids = new Set(), lockedSpecUids = new Set(), soloLeaderUids = new Set();
    var copyCounts = {}, charCount = 0, aircraftCount = 0, aircraftPoints = 0, reservesPoints = 0, spentPoints = 0;

    function isDesignatedReserveOrAir(u) {
      if (!u) return false;
      if (isAircraft(u)) return true;
      var depRes = profile && profile.deploy && profile.deploy.reservesUnits;
      return Array.isArray(depRes) && depRes.indexOf(u.name) >= 0;
    }

    function maxCopiesFor(u) {
      if (isEpicHero(u)) return 1;
      if (isAircraft(u)) return maxAircraftCopies;
      if (isBattleline(u, dets, facRules) || isTransport(u)) return maxBattlelineCopies;
      return maxOtherCopies;
    }

    function transportUsedModels(trUid, excludeBodyguardUid) {
      return squads
        .filter(function (z) { return z.uid !== excludeBodyguardUid && transportMap[z.uid] === trUid; })
        .reduce(function (s, z) {
          var ldrEntry = Object.entries(att).find(function (pair) { return pair[1] === z.uid; });
          var ldrSq = ldrEntry && squads.find(function (ls) { return ls.uid === ldrEntry[0]; });
          var ldrN = ldrSq ? units[ldrSq.uIdx].n : 0;
          return s + sqN(units[z.uIdx], z.mult) + ldrN;
        }, 0);
    }

    function canAddUnit(u, mult, allowPresetOverride) {
      if (!u) return false;
      if (!allowPresetOverride && (avoidSet.has(u.name) || isFortification(u) || (isTitanic(u) && maxPoints < 1000))) {
        return false;
      }
      var m = Math.min(Math.max(1, mult || 1), maxMult(u));
      var cost = sqC(u, m);
      if (spentPoints + cost > maxPoints) return false;
      if (!allowPresetOverride && cost > singleUnitCap) return false;
      if ((copyCounts[u.name] || 0) >= maxCopiesFor(u)) return false;
      if (isCharacter(u) && charCount >= (allowPresetOverride ? maxChars + 1 : maxChars)) return false;
      if (isAircraft(u) && (aircraftCount >= maxAircraftCopies || aircraftPoints + cost > maxAirPts)) return false;
      if (!allowPresetOverride && isDesignatedReserveOrAir(u) && reservesPoints + cost > maxReservesPts) return false;
      return true;
    }

    function addUnitRecord(u, mult, customOpts) {
      var m = Math.min(Math.max(1, mult || 1), maxMult(u));
      var uid = nextSquadUid(), uIdx = idxByName[u.name], cost = sqC(u, m);
      var hasCustomLoadout = !!(customOpts && customOpts.loadout !== undefined);
      var hasCustomSpec = !!(customOpts && customOpts.spec !== undefined);
      var rec = {
        uid: uid, uIdx: uIdx, mult: m,
        loadout: hasCustomLoadout ? customOpts.loadout : '',
        spec: hasCustomSpec ? clampSquadSpec(u, m, customOpts.spec) : {}
      };
      if (hasCustomLoadout) lockedLoadoutUids.add(uid);
      if (hasCustomSpec) lockedSpecUids.add(uid);
      if (customOpts && customOpts.solo) soloLeaderUids.add(uid);

      squads.push(rec);
      copyCounts[u.name] = (copyCounts[u.name] || 0) + 1;
      if (isCharacter(u)) charCount += 1;
      if (isAircraft(u)) { aircraftCount += 1; aircraftPoints += cost; }
      if (isDesignatedReserveOrAir(u)) reservesPoints += cost;
      spentPoints += cost;
      return rec;
    }

    function findUnattachedBodyguardSquad(leaderUnit) {
      var allowedNames = getAllowedBodyguardNames(fac, leaderUnit);
      if (!allowedNames.length) return null;
      var attachedTargets = new Set(Object.values(att));
      var capMap = D.CAP || {};

      var matching = squads.filter(function (q) {
        if (attachedTargets.has(q.uid)) return false;
        var bu = units[q.uIdx];
        if (!bu || allowedNames.indexOf(bu.name) < 0) return false;
        var trUid = transportMap[q.uid];
        if (trUid) {
          var trSq = squads.find(function (z) { return z.uid === trUid; });
          var trU = trSq && units[trSq.uIdx];
          if (trU && transportUsedModels(trUid) + leaderUnit.n > (capMap[trU.name] || 0)) return false;
        }
        return true;
      });
      if (!matching.length) return null;
      return matching.sort(function (a, b) { return sqC(units[b.uIdx], b.mult) - sqC(units[a.uIdx], a.mult); })[0];
    }

    function findOpenTransportSquad(cargoUnit, totalModelsNeeded, preferredTransportName) {
      var capMap = D.CAP || {};
      var trSquads = squads.filter(function (q) {
        var tu = units[q.uIdx];
        if (!tu || !isTransport(tu)) return false;
        if (preferredTransportName && tu.name !== preferredTransportName) return false;
        return canCargoEmbarkIn(fid, cargoUnit, tu, profile) &&
          transportUsedModels(q.uid) + totalModelsNeeded <= (capMap[tu.name] || 0);
      });
      return trSquads[0] || null;
    }

    function pickBestTransportFor(cargoUnit, totalModelsNeeded) {
      var capMap = D.CAP || {};
      var pairs = (profile && profile.deploy && profile.deploy.transportPairs) || {};
      var cands = units.filter(function (tu) {
        return isTransport(tu) && !isTitanic(tu) && (capMap[tu.name] || 0) >= totalModelsNeeded &&
          canCargoEmbarkIn(fid, cargoUnit, tu, profile) && canAddUnit(tu, 1, false);
      });
      if (!cands.length) return null;
      cands.sort(function (a, b) {
        var prefA = Array.isArray(pairs[a.name]) && pairs[a.name].indexOf(cargoUnit.name) >= 0 ? 1 : 0;
        var prefB = Array.isArray(pairs[b.name]) && pairs[b.name].indexOf(cargoUnit.name) >= 0 ? 1 : 0;
        return (prefB - prefA) || (a.cost - b.cost);
      });
      return cands[0];
    }

    function tryAddLeaderWithBodyguard(leaderUnit, allowPresetOverride, customOpts) {
      if (!canAddUnit(leaderUnit, 1, allowPresetOverride)) return null;
      if (customOpts && customOpts.solo && isStandaloneOperative(fac, leaderUnit, facRules)) {
        return addUnitRecord(leaderUnit, 1, customOpts);
      }

      var existingBg = findUnattachedBodyguardSquad(leaderUnit);
      if (existingBg) {
        var lRec = addUnitRecord(leaderUnit, 1, customOpts);
        att[lRec.uid] = existingBg.uid;
        return lRec;
      }

      var depFwd = (profile.deploy && profile.deploy.forwardUnits) || [];
      var allowed = getAllowedBodyguardNames(fac, leaderUnit).sort(function (a, b) {
        var ia = depFwd.indexOf(a) >= 0 ? 0 : 1, ib = depFwd.indexOf(b) >= 0 ? 0 : 1;
        if (ia !== ib) return ia - ib;
        return ((uByName[a] && uByName[a].cost) || 999) - ((uByName[b] && uByName[b].cost) || 999);
      });

      for (var i = 0; i < allowed.length; i++) {
        var bgUnit = uByName[allowed[i]];
        if (!bgUnit || avoidSet.has(bgUnit.name) || spentPoints + bgUnit.cost + leaderUnit.cost > maxPoints) continue;
        if (!canAddUnit(bgUnit, 1, allowPresetOverride)) continue;
        var bgRec = addUnitRecord(bgUnit, 1);
        if (canAddUnit(leaderUnit, 1, allowPresetOverride)) {
          var ldRec = addUnitRecord(leaderUnit, 1, customOpts);
          att[ldRec.uid] = bgRec.uid;
          return ldRec;
        }
        return bgRec;
      }

      return isStandaloneOperative(fac, leaderUnit, facRules) ? addUnitRecord(leaderUnit, 1, customOpts) : null;
    }

    function applyPresetEntry(entry) {
      var specObj = typeof entry === 'string' ? { name: entry } : entry;
      if (!specObj || !specObj.name) return;
      var u = uByName[specObj.name];
      if (!u) return;

      if (isCharacter(u)) {
        tryAddLeaderWithBodyguard(u, true, specObj);
        return;
      }

      var mult = specObj.mult || 1;
      if (!canAddUnit(u, mult, true) && mult > 1 && canAddUnit(u, 1, true)) mult = 1;
      if (!canAddUnit(u, mult, true)) return;

      var bgRec = addUnitRecord(u, mult, specObj);
      var totalModels = sqN(u, mult);

      if (specObj.lead && uByName[specObj.lead]) {
        var ldrU = uByName[specObj.lead];
        if (getAllowedBodyguardNames(fac, ldrU).indexOf(u.name) >= 0 && canAddUnit(ldrU, 1, true)) {
          var lRec = addUnitRecord(ldrU, 1, { loadout: specObj.leadLoadout, spec: specObj.leadSpec });
          att[lRec.uid] = bgRec.uid;
          totalModels += ldrU.n;
        }
      }

      if (specObj.transport && uByName[specObj.transport]) {
        var trU = uByName[specObj.transport];
        var openTr = findOpenTransportSquad(u, totalModels, trU.name);
        if (openTr) {
          transportMap[bgRec.uid] = openTr.uid;
        } else if (canCargoEmbarkIn(fid, u, trU, profile) &&
                   totalModels <= ((D.CAP && D.CAP[trU.name]) || 0) &&
                   canAddUnit(trU, 1, true)) {
          transportMap[bgRec.uid] = addUnitRecord(trU, 1).uid;
        }
      }
    }

    /* ---- Stage 1: Seed Preset Tier (if registered) ---- */
    if (preset && preset.tiers && typeof preset.tiers === 'object') {
      var bestTier = Object.keys(preset.tiers)
        .map(Number)
        .filter(function (n) { return !isNaN(n) && n <= maxPoints; })
        .sort(function (a, b) { return b - a; })[0];
      if (bestTier != null && Array.isArray(preset.tiers[bestTier])) {
        preset.tiers[bestTier].forEach(applyPresetEntry);
      }
    }

    /* ---- Stage 2: Ensure Home Objective / Screen Holder ---- */
    var hasCheapHolder = squads.some(function (q) {
      var u = units[q.uIdx];
      return !isCharacter(u) && (inferRole(fac, u) === 'screen' || isBattleline(u, dets, facRules)) && u.cost <= 130;
    });
    if (!hasCheapHolder) {
      var scrPool = ((profile.deploy && profile.deploy.screenUnits) || [])
        .map(function (n) { return uByName[n]; })
        .filter(function (u) { return u && !isCharacter(u) && !isTransport(u) && canAddUnit(u, 1, false); });
      if (!scrPool.length) {
        scrPool = units
          .filter(function (u) { return !isCharacter(u) && !isTransport(u) && (inferRole(fac, u) === 'screen' || isBattleline(u, dets, facRules)) && canAddUnit(u, 1, false); })
          .sort(function (a, b) { return a.cost - b.cost; });
      }
      if (scrPool.length) {
        addUnitRecord(scrPool[variety && scrPool.length > 1 ? Math.floor(rng() * Math.min(2, scrPool.length)) : 0], 1);
      }
    }

    /* ---- Stage 3: Build Scored Archetype Candidate Pool & Populate Core Army ---- */
    var dep = profile.deploy || {}, rw = profile.roleWeights || {};
    var prioSet = new Set([].concat(
      (preset && preset.priority) || [],
      dep.forwardUnits || [],
      dep.backlineUnits || [],
      dep.reservesUnits || [],
      (profile.charge && profile.charge.priorityOrder) || []
    ));

    function scoreCandidate(u) {
      var role = inferRole(fac, u);
      var s = (rw[role] != null ? rw[role] : 1.0) * 100;
      if (preset && Array.isArray(preset.priority) && preset.priority.indexOf(u.name) >= 0) s += 55;
      if (Array.isArray(dep.forwardUnits) && dep.forwardUnits.indexOf(u.name) >= 0) s += 38;
      if (Array.isArray(dep.backlineUnits) && dep.backlineUnits.indexOf(u.name) >= 0) s += 34;
      if (Array.isArray(dep.reservesUnits) && dep.reservesUnits.indexOf(u.name) >= 0) s += 26;
      if (profile.charge && Array.isArray(profile.charge.priorityOrder) && profile.charge.priorityOrder.indexOf(u.name) >= 0) s += 22;
      if (isBattleline(u, dets, facRules)) s += 14;
      if (variety) s += (rng() - 0.5) * 26;
      return s;
    }

    var wantsMechanized = (rw.transport || 1.0) >= 1.2;
    var coreCandidates = units
      .filter(function (u) { return !isTransport(u) && !isFortification(u) && !avoidSet.has(u.name); })
      .sort(function (a, b) { return scoreCandidate(b) - scoreCandidate(a); });

    for (var pass = 0; pass < 3; pass++) {
      for (var ci = 0; ci < coreCandidates.length; ci++) {
        var cand = coreCandidates[ci];
        if (pass === 0 && prioSet.size > 0 && !prioSet.has(cand.name)) continue;
        if ((copyCounts[cand.name] || 0) > pass) continue;

        if (isCharacter(cand)) { tryAddLeaderWithBodyguard(cand, false); continue; }
        if (!canAddUnit(cand, 1, false)) continue;

        var addedSq = addUnitRecord(cand, 1);
        if (wantsMechanized && /Infantry/i.test(cand.kw || '') && !isDesignatedReserveOrAir(cand) && inferRole(fac, cand) !== 'screen') {
          var openTr = findOpenTransportSquad(cand, cand.n);
          if (openTr) {
            transportMap[addedSq.uid] = openTr.uid;
          } else {
            var bestTr = pickBestTransportFor(cand, cand.n);
            if (bestTr && spentPoints + bestTr.cost <= maxPoints) {
              transportMap[addedSq.uid] = addUnitRecord(bestTr, 1).uid;
            }
          }
        }
      }
    }

    /* ---- Stage 4: Ensure Anti-Armor Punch at >= 900 pts ---- */
    var hasAT = squads.some(function (q) { return hasAntiArmorPunch(units[q.uIdx]); });
    if (!hasAT && maxPoints >= 900) {
      var atPick = coreCandidates.find(function (u) { return !isCharacter(u) && hasAntiArmorPunch(u) && canAddUnit(u, 1, false); });
      if (atPick) { addUnitRecord(atPick, 1); hasAT = true; }
    }

    /* ---- Stage 5: Attach Remaining Leaders, Upsize Key Bricks & Micro-Polish ---- */
    squads.forEach(function (q) {
      var u = units[q.uIdx];
      if (isCharacter(u) && !att[q.uid] && !soloLeaderUids.has(q.uid)) {
        var bg = findUnattachedBodyguardSquad(u);
        if (bg) att[q.uid] = bg.uid;
      }
    });

    var capMap = D.CAP || {};
    var upsizeOrder = squads.slice().sort(function (a, b) {
      var aLed = Object.values(att).indexOf(a.uid) >= 0 ? 1 : 0;
      var bLed = Object.values(att).indexOf(b.uid) >= 0 ? 1 : 0;
      return (bLed - aLed) || (scoreCandidate(units[b.uIdx]) - scoreCandidate(units[a.uIdx]));
    });

    var improved = true;
    while (improved && spentPoints < maxPoints) {
      improved = false;
      for (var ui = 0; ui < upsizeOrder.length; ui++) {
        var sq = upsizeOrder[ui], su = units[sq.uIdx], nextM = sq.mult + 1;
        if (nextM > maxMult(su)) continue;
        if (inferRole(fac, su) === 'screen' && maxPoints - spentPoints >= 65) continue;

        var deltaCost = sqC(su, nextM) - sqC(su, sq.mult);
        if (deltaCost <= 0 || spentPoints + deltaCost > maxPoints) continue;
        if (isDesignatedReserveOrAir(su) && reservesPoints + deltaCost > maxReservesPts) continue;

        var trUid = transportMap[sq.uid];
        if (trUid) {
          var trSq = squads.find(function (z) { return z.uid === trUid; });
          var trU = trSq && units[trSq.uIdx];
          if (trU) {
            var ldrEntry = Object.entries(att).find(function (pair) { return pair[1] === sq.uid; });
            var ldrSq = ldrEntry && squads.find(function (ls) { return ls.uid === ldrEntry[0]; });
            var ldrN = ldrSq ? units[ldrSq.uIdx].n : 0;
            if (transportUsedModels(trUid, sq.uid) + sqN(su, nextM) + ldrN > (capMap[trU.name] || 0)) continue;
          }
        }

        sq.mult = nextM;
        spentPoints += deltaCost;
        if (isDesignatedReserveOrAir(su)) reservesPoints += deltaCost;
        improved = true;
        break;
      }

      if (!improved) {
        var filler = units
          .filter(function (u) { return !isCharacter(u) && !isTransport(u) && !isFortification(u) && canAddUnit(u, 1, false); })
          .sort(function (a, b) { return scoreCandidate(b) - scoreCandidate(a) || b.cost - a.cost; })[0];
        if (filler) { addUnitRecord(filler, 1); improved = true; }
      }
    }

    squads.forEach(function (sq) {
      var su = units[sq.uIdx];
      while (sq.mult < maxMult(su)) {
        var nextM = sq.mult + 1, delta = sqC(su, nextM) - sqC(su, sq.mult);
        if (delta <= 0 || spentPoints + delta > maxPoints || transportMap[sq.uid]) break;
        if (isDesignatedReserveOrAir(su) && reservesPoints + delta > maxReservesPts) break;
        sq.mult = nextM;
        spentPoints += delta;
        if (isDesignatedReserveOrAir(su)) reservesPoints += delta;
      }
    });

    /* ---- Stage 6: Configure Wargear & Loadouts ---- */
    squads.forEach(function (sq) {
      var su = units[sq.uIdx];
      var hasFiringCargo = isTransport(su) && squads.some(function (z) {
        if (transportMap[z.uid] !== sq.uid) return false;
        var cr = inferRole(fac, units[z.uIdx]);
        return cr === 'gunline' || cr === 'artillery';
      });
      var wg = configureSquadWargear(fid, su, sq.mult, dets, profile, preset, facRules, {
        needsAntiTank: !hasAT || (rw.gunline >= rw.melee),
        hasFiringDeckCargo: hasFiringCargo
      });
      if (!lockedLoadoutUids.has(sq.uid) && !sq.loadout && wg.loadout) sq.loadout = wg.loadout;
      if (!lockedSpecUids.has(sq.uid) && !Object.keys(sq.spec || {}).length && wg.spec) sq.spec = wg.spec;
      else sq.spec = clampSquadSpec(su, sq.mult, sq.spec);
    });

    /* ---- Stage 6.5: Spend Remaining Points on Legal 11e Enhancements (25.04) ---- */
    if (WH.enhancements && WH.enhancements.listEligibleEnhancementsForUnit) {
      var enhCap = WH.enhancements.maxEnhancementsForPoints(maxPoints);
      var usedEnhIds = new Set();
      var capUsed = 0;
      var candSquads = squads.slice().sort(function (sa, sb) {
        var ua = units[sa.uIdx] || {}, ub = units[sb.uIdx] || {};
        var ca = isCharacter(ua) && !isEpicHero(ua) ? (att[sa.uid] ? 3 : 2) : 1;
        var cb = isCharacter(ub) && !isEpicHero(ub) ? (att[sb.uid] ? 3 : 2) : 1;
        return cb - ca || (ub.cost || 0) - (ua.cost || 0);
      });
      candSquads.forEach(function (sq) {
        if (sq.enh) return;
        var su = units[sq.uIdx];
        if (!su || isEpicHero(su)) return;
        var budgetLeft = maxPoints - spentPoints;
        if (budgetLeft < 5) return;
        var elig = WH.enhancements.listEligibleEnhancementsForUnit(fac, su, dets).filter(function (e) {
          if (usedEnhIds.has(e.id)) return false;
          if ((e.cost || 0) > budgetLeft) return false;
          if (!e.exemptFromCap && capUsed >= enhCap) return false;
          return true;
        });
        if (!elig.length) return;
        elig.sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); });
        var pick = variety && elig.length > 1 && rng() < 0.35 ? elig[1] : elig[0];
        sq.enh = pick.id;
        usedEnhIds.add(pick.id);
        if (!pick.exemptFromCap) capUsed += 1;
        spentPoints += (pick.cost || 0);
      });
    }

    /* ---- Assemble Army Output + Declarative Faction Extra Fields ---- */
    var out = { f: fid, squads: squads, dets: dets, att: att, aiProfile: pid };
    if (facRules && typeof facRules.extraFields === 'function') {
      var extra = facRules.extraFields(profile, preset, dets);
      if (extra && typeof extra === 'object') Object.assign(out, extra);
    }
    if (preset) {
      if (preset.plague && !out.plague) out.plague = preset.plague;
      if (preset.adaptation && !out.adaptation) out.adaptation = preset.adaptation;
      if (preset.armyFields && typeof preset.armyFields === 'object') {
        Object.keys(preset.armyFields).forEach(function (k) {
          if (out[k] === undefined) out[k] = preset.armyFields[k];
        });
      }
    }
    return out;
  }

  /* ---- Validation & Summary Helpers ---- */

  function validateArmy(armObj, cfg) {
    var errors = [];
    if (!armObj || !armObj.f) {
      return { ok: false, points: 0, maxPoints: 0, dp: 0, maxDp: 0, squadCount: 0, errors: ['Missing faction'] };
    }
    var fac = factions()[armObj.f];
    if (!fac) {
      return { ok: false, points: 0, maxPoints: 0, dp: 0, maxDp: 0, squadCount: 0, errors: ['Unknown faction: ' + armObj.f] };
    }

    var facRules = getFactionRules(armObj.f);
    var maxPoints = (cfg && +cfg.points) || 1000;
    var maxDp = (cfg && +cfg.dp) || (maxPoints <= 500 ? 1 : maxPoints >= 2000 ? 3 : 2);
    var dets = armObj.dets || [], squads = armObj.squads || [];
    var pts = ptsOfSquads(fac, squads), dp = dpOfDets(dets);
    var ALT = data().ALT || {};

    if (pts <= 0) errors.push('Army has 0 points');
    if (pts > maxPoints) errors.push('Points ' + pts + ' exceed limit ' + maxPoints);
    if (!dets.length) errors.push('Army has 0 detachments');
    var solo3Ok = WH.enhancements && WH.enhancements.isSolo3DpIncursionAllowed &&
      WH.enhancements.isSolo3DpIncursionAllowed(dets, maxPoints, maxDp);
    if (dp > maxDp && !solo3Ok) errors.push('DP ' + dp + ' exceeds limit ' + maxDp);
    if (WH.enhancements && WH.enhancements.getDetachmentTagConflict) {
      var tagErr = WH.enhancements.getDetachmentTagConflict(dets);
      if (tagErr) errors.push(tagErr);
    }

    var epicSeen = new Set(), copyCounts = {}, uidMap = {};
    var maxBL = maxPoints <= 500 ? 2 : (maxPoints <= 1000 ? 4 : 6);
    var maxOther = maxPoints <= 500 ? 2 : 3;

    squads.forEach(function (q) {
      var u = fac.units[q.uIdx];
      if (!u) { errors.push('Invalid unit index ' + q.uIdx); return; }
      uidMap[q.uid] = { q: q, u: u };
      if (q.mult < 1 || q.mult > maxMult(u)) errors.push(u.name + ' invalid mult ' + q.mult);

      copyCounts[u.name] = (copyCounts[u.name] || 0) + 1;
      var copyLim = isEpicHero(u) ? 1 : ((isBattleline(u, dets, facRules) || isTransport(u)) ? maxBL : maxOther);
      if (copyCounts[u.name] > copyLim) {
        errors.push(isEpicHero(u) ? ('Duplicate Epic Hero: ' + u.name) : (u.name + ' exceeds copy limit (' + copyCounts[u.name] + '/' + copyLim + ')'));
      }
      if (isEpicHero(u)) epicSeen.add(u.name);

      var uAlt = ALT[u.name] || {};
      if (q.loadout && !(uAlt.sq || []).some(function (o) { return o.n === q.loadout; })) {
        errors.push(u.name + ' invalid loadout: ' + q.loadout);
      }
      if (q.spec && typeof q.spec === 'object') {
        var validSpecs = {};
        (uAlt.md || []).forEach(function (g) {
          (g.o || []).forEach(function (o) { validSpecs[o.n] = g.cap * q.mult; });
        });
        Object.keys(q.spec).forEach(function (k) {
          var v = q.spec[k];
          if (!(v > 0)) return;
          if (!Object.prototype.hasOwnProperty.call(validSpecs, k)) errors.push(u.name + ' unknown wargear option: ' + k);
          else if (v > validSpecs[k]) errors.push(u.name + ' wargear ' + k + ' (' + v + ') exceeds cap ' + validSpecs[k]);
        });
      }
    });

    var bgUsed = new Set();
    Object.entries(armObj.att || {}).forEach(function (pair) {
      var lUid = pair[0], bUid = pair[1];
      if (!bUid) return;
      var L = uidMap[lUid], B = uidMap[bUid];
      if (!L || !B || lUid === bUid) { errors.push('Invalid attachment pair ' + lUid + ' -> ' + bUid); return; }
      if (bgUsed.has(bUid)) errors.push('Multiple leaders attached to ' + B.u.name);
      bgUsed.add(bUid);
      if (getAllowedBodyguardNames(fac, L.u, L.q).indexOf(B.u.name) < 0) {
        errors.push(L.u.name + ' cannot lead ' + B.u.name);
      }
    });

    if (WH.enhancements) {
      var enhSeen = new Set(), capEnh = 0, maxEnh = WH.enhancements.maxEnhancementsForPoints(maxPoints);
      squads.forEach(function (q) {
        if (!q.enh) return;
        var u = fac.units[q.uIdx];
        var enh = WH.enhancements.getEnhancement(q.enh);
        if (!enh) { errors.push('Unknown Enhancement: ' + q.enh); return; }
        if (enhSeen.has(enh.id)) errors.push('Duplicate Enhancement: ' + enh.name);
        enhSeen.add(enh.id);
        if (!WH.enhancements.canUnitTakeEnhancement(fac, u, enh, dets)) {
          errors.push((u ? u.name : 'Unit') + ' cannot take Enhancement ' + enh.name);
        }
        if (!enh.exemptFromCap) capEnh += 1;
      });
      if (capEnh > maxEnh) errors.push('Enhancements ' + capEnh + ' exceed limit ' + maxEnh);
    }

    return { ok: errors.length === 0, points: pts, maxPoints: maxPoints, dp: dp, maxDp: maxDp, squadCount: squads.length, errors: errors };
  }

  function summarizeArmy(armObj, cfg) {
    var v = validateArmy(armObj, cfg);
    var detStr = ((armObj && armObj.dets) || []).join(', ');
    return v.points + '/' + v.maxPoints + ' pts \u00b7 ' + v.dp + '/' + v.maxDp + ' DP [' + detStr + '] \u00b7 ' + v.squadCount + ' squads';
  }

  /* ---- Export Public API ---- */

  WH.registerRosterPreset = registerPreset;
  Object.assign(WH.roster, {
    registerPreset: registerPreset,
    getPreset: getPreset,
    registerFactionRules: registerFactionRules,
    getFactionRules: getFactionRules,
    maxMult: maxMult,
    sqN: sqN,
    sqC: sqC,
    dpCostOf: dpCostOf,
    dpOfDets: dpOfDets,
    ptsOfSquads: ptsOfSquads,
    clampSquadSpec: clampSquadSpec,
    getAllowedBodyguardNames: getAllowedBodyguardNames,
    buildArmy: buildArmy,
    validateArmy: validateArmy,
    summarizeArmy: summarizeArmy
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
