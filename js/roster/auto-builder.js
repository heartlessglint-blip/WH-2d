// js/roster/auto-builder.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.roster = WH.roster || {};
  WH.rosterPresets = WH.rosterPresets || {};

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

  /* ---- Preset Registry (Used by js/roster/presets.js) ---- */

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

  /* ---- Core Datasheet & Points Math (Mirrors prebattle.js & app.js) ---- */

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
    return (squads || []).reduce(function (s, q) {
      var u = fac.units[q.uIdx];
      return u ? s + sqC(u, q.mult) : s;
    }, 0);
  }

  function clampSquadSpec(u, mult, rawSpec) {
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var m = Math.min(Math.max(mult || 1, 1), maxMult(u));
    var nModels = sqN(u, m);
    var modelSlotsLeft = nModels;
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

  function isEpicHero(u) {
    return !!(u && /Epic Hero/i.test(u.kw || ''));
  }

  function isCharacter(u) {
    return !!(u && /Character/i.test(u.kw || ''));
  }

  function isFortification(u) {
    return !!(u && /Fortification/i.test(u.kw || ''));
  }

  function isAircraft(u) {
    return !!(u && /Aircraft/i.test(u.kw || ''));
  }

  function isTitanic(u) {
    return !!(u && /Titanic/i.test(u.kw || ''));
  }

  function isTransport(u) {
    return !!(u && /Transport/i.test(u.kw || '') && !isAircraft(u));
  }

  function isBattleline(u) {
    return !!(u && /Battleline/i.test(u.kw || ''));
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

  function hasAntiArmorPunch(u) {
    var ws = (WH.weapons && u && WH.weapons[u.name]) || [];
    if (ws.some(function (w) {
      return (w.S >= 10 && Math.abs(w.AP || 0) >= 2) ||
        /\b(AV4|Melta)\b/i.test(w.kw || '') ||
        (w.S >= 9 && /\b(LH|DW)\b/.test(w.kw || ''));
    })) {
      return true;
    }
    var A = (data().ALT && u && data().ALT[u.name]) || {};
    var checkRawList = function (arr) {
      return (arr || []).some(function (raw) {
        var w = WH.PW ? WH.PW(raw) : null;
        return w && ((w.S >= 10 && Math.abs(w.AP || 0) >= 2) || /\b(AV4|Melta)\b/i.test(w.kw || ''));
      });
    };
    if ((A.sq || []).some(function (o) { return checkRawList(o.w); })) return true;
    if ((A.md || []).some(function (g) { return (g.o || []).some(function (o) { return checkRawList(o.w); }); })) return true;
    return false;
  }

  // Mirrors leadUI in prebattle.js for 100% attachment legality
  function getAllowedBodyguardNames(fac, leaderUnit) {
    if (!leaderUnit || !isCharacter(leaderUnit)) return [];
    var EPIC = data().EPIC || {};
    if (Object.prototype.hasOwnProperty.call(EPIC, leaderUnit.name)) {
      return Array.isArray(EPIC[leaderUnit.name]) ? EPIC[leaderUnit.name].slice() : [];
    }
    if (/Infantry/i.test(leaderUnit.kw || '') && !isEpicHero(leaderUnit)) {
      return (fac.units || [])
        .filter(function (u) { return /Infantry/i.test(u.kw || '') && !isCharacter(u); })
        .map(function (u) { return u.name; });
    }
    return [];
  }

  // Characters that can legally & effectively operate without a Bodyguard squad
  function isStandaloneOperative(fac, charUnit) {
    if (!charUnit || !isCharacter(charUnit)) return false;
    var allowed = getAllowedBodyguardNames(fac, charUnit);
    if (!allowed.length) return true;
    if (/Monster|Vehicle|Walker|Mounted/i.test(charUnit.kw || '')) return true;
    if (/^(Boss Snikrot|Ghazghkull Thraka)$/.test(charUnit.name)) return true;
    return false;
  }

  function canCargoEmbarkIn(factionId, cargoUnit, transportUnit, profile) {
    if (!cargoUnit || !transportUnit || !isTransport(transportUnit)) return false;
    if (!/Infantry/i.test(cargoUnit.kw || '') || /Mounted/i.test(cargoUnit.kw || '')) return false;

    var fac = factions()[factionId];
    if (fac && fac.hooks && typeof fac.hooks.canEmbark === 'function') {
      if (!fac.hooks.canEmbark(cargoUnit, transportUnit, { arm: [{ f: factionId }, { f: factionId }] })) {
        return false;
      }
    }

    var aiFac = aiFactions()[factionId];
    if (aiFac && aiFac.hooks && typeof aiFac.hooks.canEmbark === 'function') {
      var aiRes = aiFac.hooks.canEmbark(cargoUnit, transportUnit, { arm: [{ f: factionId }, { f: factionId }] }, profile);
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
    var keys = Object.keys(bucket);
    var nonDefault = keys.filter(function (k) { return k !== 'default'; });
    var chosenId = (profileId && bucket[profileId])
      ? profileId
      : (nonDefault[0] || (bucket.default ? 'default' : ''));
    var raw = (chosenId && bucket[chosenId]) || bucket.default || {};
    var rw = Object.assign({
      melee: 1.0,
      hybrid: 1.0,
      gunline: 1.0,
      artillery: 1.0,
      transport: 1.0,
      screen: 1.0,
      aircraft: 1.0
    }, raw.roleWeights || {});

    return {
      id: chosenId || 'default',
      raw: Object.assign({}, raw, { roleWeights: rw })
    };
  }

  function selectDetachments(fac, profile, preset, dpLimit, rng, variety) {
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

    var conflicts = function (picked, cand) {
      if (picked.indexOf('Lions of the Emperor') >= 0 && cand === 'Honoured Companions') return true;
      if (picked.indexOf('Honoured Companions') >= 0 && cand === 'Lions of the Emperor') return true;
      if (picked.indexOf('Tallyband Summoners') < 0 && cand === 'Tallyband Summoners' && pref.indexOf('Tallyband Summoners') < 0) return true;
      if (picked.indexOf('Null Maiden Vigil') < 0 && cand === 'Null Maiden Vigil' && pref.indexOf('Null Maiden Vigil') < 0) return true;
      if (picked.indexOf('Runt Swarm') < 0 && cand === 'Runt Swarm' && pref.indexOf('Runt Swarm') < 0) return true;
      return false;
    };

    var chosen = [];
    var usedDp = 0;

    // Pass 1: Preferred detachments in priority order
    pref.forEach(function (d) {
      var c = dpCostOf(d);
      if (usedDp + c <= maxDp && !conflicts(chosen, d)) {
        chosen.push(d);
        usedDp += c;
      }
    });

    // Pass 2: Spend any remaining DP on compatible secondary detachments
    rest.forEach(function (d) {
      var c = dpCostOf(d);
      if (usedDp + c <= maxDp && !conflicts(chosen, d)) {
        chosen.push(d);
        usedDp += c;
      }
    });

    // Safety fallback: guarantee at least 1 valid detachment
    if (!chosen.length) {
      var affordable = allDets.filter(function (d) { return dpCostOf(d) <= maxDp; });
      chosen.push(affordable[0] || allDets[0]);
    }

    return chosen;
  }

  function selectDeathGuardPlague(profile, preset, dets) {
    if (preset && preset.plague) return preset.plague;
    var rw = (profile && profile.roleWeights) || {};
    if (dets.indexOf("Mortarion's Hammer") >= 0 || dets.indexOf('Contagion Engines') >= 0 || rw.gunline > rw.melee + 0.15) {
      return 'Rattlejoint Ague';
    }
    if (dets.indexOf('Shamblerot Vectorium') >= 0 && (profile && profile.objectiveBias >= 1.4)) {
      return 'Scabrous Soulrot';
    }
    return 'Skullsquirm Blight';
  }

  /* ---- Smart Wargear & Loadout Configurator ---- */

  function scoreWeaponRaw(raw, preferAntiTank, preferMelee) {
    var w = WH.PW ? WH.PW(raw) : null;
    if (!w) return 0;
    var a = parseAvgExpr(w.A);
    var d = parseAvgExpr(w.D);
    var apFactor = 1 + Math.abs(w.AP || 0) * 0.35;
    var kw = w.kw || '';
    var kwBonus = 1.0;
    if (/\bTorrent\b/i.test(kw)) kwBonus += 0.35;
    if (/\b(DW|LH|SH1|SH2|SH\s*D3)\b/i.test(kw)) kwBonus += 0.25;
    if (/\b(Melta|AV4)\b/i.test(kw)) kwBonus += preferAntiTank ? 0.55 : 0.25;
    if (/\b(AT2|AT|AS)\b/i.test(kw)) kwBonus += 0.25;
    var val = a * Math.max(2, w.S || 3) * apFactor * d * kwBonus;
    if (preferAntiTank && w.S >= 9) val *= 1.45;
    if (preferMelee && w.t === 'm') val *= 1.25;
    return val;
  }

  function configureSquadWargear(factionId, u, mult, dets, profile, preset, contextInfo) {
    var D = data();
    var A = (D.ALT && D.ALT[u.name]) || {};
    var loadout = '';
    var rawSpec = {};
    var uName = u.name;
    var rw = (profile && profile.roleWeights) || {};
    var preferAT = !!(contextInfo && contextInfo.needsAntiTank);
    var preferMelee = (rw.melee || 1) >= (rw.gunline || 1);

    // 1. Apply explicit preset wargear overrides first if provided
    var presetWg = preset && preset.wargear && preset.wargear[uName];
    var presetLockedLoadout = false;
    if (presetWg) {
      if (presetWg.loadout !== undefined) {
        if (presetWg.loadout === '' || (A.sq || []).some(function (o) { return o.n === presetWg.loadout; })) {
          loadout = presetWg.loadout;
          presetLockedLoadout = true;
        }
      }
      if (presetWg.spec) {
        Object.assign(rawSpec, presetWg.spec);
      }
    }

    // 2. Heuristic Whole-Squad Loadout Selection (A.sq) when not overridden
    if (!presetLockedLoadout && !loadout && Array.isArray(A.sq) && A.sq.length) {
      var hasSq = function (nm) {
        var found = A.sq.find(function (o) { return o.n === nm; });
        return found ? found.n : '';
      };

      if (uName === 'Shield-Captain') {
        loadout = hasSq('Pyrithite Spear & Praesidium Shield (+1 W)') || hasSq('Paragon Blade & Praesidium Shield (+1 W)');
      } else if (uName === 'Vertus Praetors' && (preferAT || dets.indexOf('Solar Watch') >= 0)) {
        loadout = hasSq('Salvo Launchers');
      } else if (uName === 'Telemon Heavy Dreadnought' && rw.gunline > rw.melee) {
        loadout = hasSq('Arachnus Storm Cannon & Caestus Fist') || hasSq('Adrathic Desolator & Caestus Fist');
      } else if (uName === 'Boyz Mob' && dets.indexOf('Shoota Boyz') >= 0) {
        loadout = hasSq('Shoota & Close Combat Weapon');
      } else if (uName === 'Deff Dread') {
        loadout = preferAT ? hasSq('Dread Klaws & Rokkits') : hasSq('Dread Klaws & Skorchas');
      } else if (uName === 'Killa Kans') {
        loadout = hasSq('Rokkit Launchas');
      } else if (uName === 'Piranhas') {
        loadout = hasSq('Piranha Fusion Blaster');
      } else if (uName === 'Commander in Coldstar Battlesuit' && preferAT) {
        loadout = hasSq('Fusion Blasters (x4)');
      } else if (uName === 'Commander in Enforcer Battlesuit') {
        loadout = preferAT ? hasSq('Fusion Blasters (x4)') : hasSq('Missile Pods (x4)');
      } else if (uName === 'Rogal Dorn Commander' || uName === 'Rogal Dorn Battle Tank') {
        loadout = hasSq('Oppressor Cannon & Coaxial Autocannon');
      } else if (uName === 'Tank Commander') {
        loadout = preferAT ? hasSq('Demolisher Battle Cannon') : hasSq('Exterminator Autocannon');
      } else if (uName === 'Cadian Castellan') {
        loadout = hasSq('Plasma Pistol & Power Fist');
      } else if (uName === 'Talos' && preferAT) {
        loadout = hasSq('Twin haywire blaster') || hasSq('Twin heat lance');
      } else if (uName === 'Venom') {
        loadout = hasSq('Twin Splinter Cannons');
      }
    }

    // 3. Heuristic Per-Model Special Weapon & Wargear Upgrades (A.md)
    if (Object.keys(rawSpec).length === 0 && Array.isArray(A.md) && A.md.length) {
      var nModels = sqN(u, mult);
      var slotsLeft = nModels;

      A.md.forEach(function (g) {
        var groupCap = g.cap * mult;
        var opts = g.o || [];
        if (!opts.length || groupCap <= 0) return;

        if (uName === 'Heavy Weapons Squad') {
          if (dets.indexOf('Siege Regiment') >= 0) {
            var mortar = opts.find(function (o) { return o.n === 'Mortar'; });
            if (mortar) {
              rawSpec[mortar.n] = Math.min(groupCap, slotsLeft);
              slotsLeft -= rawSpec[mortar.n];
            }
          }
          return;
        }

        if (uName === 'Nobz') {
          var pkOpt = opts.find(function (o) { return o.n === 'Paired Krumpas'; });
          if (pkOpt) {
            var cPk = Math.min(groupCap, slotsLeft);
            rawSpec[pkOpt.n] = cPk;
            slotsLeft -= cPk;
          }
          return;
        }
        if (uName === 'Meganobz') {
          if (preferAT) {
            var ksOpt = opts.find(function (o) { return o.n === 'Twin Killsaws'; });
            if (ksOpt) {
              var cKs = Math.min(groupCap, slotsLeft);
              rawSpec[ksOpt.n] = cKs;
              slotsLeft -= cKs;
            }
          }
          return;
        }

        // Non-model wargear flags (slot === 'x')
        if (opts.length === 1 && opts[0].slot === 'x') {
          var flagName = opts[0].n;
          if (flagName === 'Death Korps Medi-pack') {
            rawSpec[flagName] = 1;
          } else if (flagName === "'Ard Case") {
            if (preferMelee && !(contextInfo && contextInfo.hasFiringDeckCargo)) {
              rawSpec[flagName] = 1;
            }
          }
          return;
        }

        var ranked = opts.slice().sort(function (a, b) {
          var sa = (a.w || []).reduce(function (s, rw0) { return s + scoreWeaponRaw(rw0, preferAT, preferMelee); }, 0);
          var sb = (b.w || []).reduce(function (s, rw0) { return s + scoreWeaponRaw(rw0, preferAT, preferMelee); }, 0);
          return sb - sa;
        });

        var remGroup = groupCap;
        if (ranked.length >= 2 && remGroup >= 2 && /^(Kasrkin|Cadian Shock Troops|Death Korps of Krieg|Tempestus Scions|Wracks|Vespid Stingwings|Plague Marines)$/.test(uName)) {
          var half = Math.ceil(remGroup / 2);
          var c1 = Math.min(half, slotsLeft);
          if (c1 > 0) {
            rawSpec[ranked[0].n] = c1;
            remGroup -= c1;
            slotsLeft -= c1;
          }
          var c2 = Math.min(remGroup, slotsLeft);
          if (c2 > 0) {
            rawSpec[ranked[1].n] = (rawSpec[ranked[1].n] || 0) + c2;
            remGroup -= c2;
            slotsLeft -= c2;
          }
        } else if (ranked[0]) {
          var take = Math.min(remGroup, slotsLeft);
          if (take > 0) {
            rawSpec[ranked[0].n] = take;
            slotsLeft -= take;
          }
        }
      });
    }

    return {
      loadout: loadout,
      spec: clampSquadSpec(u, mult, rawSpec)
    };
  }

  /* ---- Main Roster Builder Engine ---- */

  function buildArmy(factionId, profileId, cfg, opts) {
    var F = factions();
    var D = data();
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
    var pid = profResolved.id;
    var profile = profResolved.raw;
    var preset = getPreset(fid, pid);

    var dets = selectDetachments(fac, profile, preset, maxDp, rng, variety);
    var units = fac.units;
    var uByName = {};
    var idxByName = {};
    units.forEach(function (u, idx) {
      uByName[u.name] = u;
      idxByName[u.name] = idx;
    });

    // Budget & Structural Guardrails
    var singleUnitCap = maxPoints <= 500 ? 255 : (maxPoints <= 1000 ? 440 : 850);
    var maxChars = maxPoints <= 500 ? 2 : (maxPoints <= 1000 ? 3 : 5);
    var maxBattlelineCopies = maxPoints <= 500 ? 2 : (maxPoints <= 1000 ? 4 : 6);
    var maxOtherCopies = maxPoints <= 500 ? 2 : 3;
    var maxAircraftCopies = maxPoints <= 750 ? 0 : (maxPoints <= 1250 ? 1 : 2);
    var maxAirPts = Math.floor(maxPoints * 0.35);
    var maxReservesPts = Math.floor(maxPoints * 0.50);
    var avoidSet = new Set((preset && Array.isArray(preset.avoid)) ? preset.avoid : []);

    // Avoid Plague Legions outside Tallyband Summoners (except 1x Nurglings infiltrator screen)
    if (fid === 'deathguard' && dets.indexOf('Tallyband Summoners') < 0) {
      units.forEach(function (u) {
        if (/Plague Legions/i.test(u.kw || '') && u.name !== 'Nurglings') avoidSet.add(u.name);
      });
    }

    var squads = [];
    var att = {};
    var transportMap = {};       // bodyguardUid -> transportUid
    var lockedLoadoutUids = new Set();
    var lockedSpecUids = new Set();
    var soloLeaderUids = new Set();
    var copyCounts = {};
    var charCount = 0;
    var aircraftCount = 0;
    var aircraftPoints = 0;
    var reservesPoints = 0;
    var spentPoints = 0;

    function isDeepStrikeOrAir(u) {
      if (!u) return false;
      if (isAircraft(u)) return true;
      var depRes = profile && profile.deploy && profile.deploy.reservesUnits;
      if (Array.isArray(depRes) && depRes.indexOf(u.name) >= 0) return true;
      return false;
    }

    function maxCopiesFor(u) {
      if (isEpicHero(u)) return 1;
      if (isAircraft(u)) return maxAircraftCopies;
      if (isBattleline(u) || isTransport(u)) return maxBattlelineCopies;
      return maxOtherCopies;
    }

    function canAddUnit(u, mult, allowPresetOverride) {
      if (!u) return false;
      if (!allowPresetOverride && avoidSet.has(u.name)) return false;
      if (!allowPresetOverride && isFortification(u)) return false;
      if (!allowPresetOverride && isTitanic(u) && maxPoints < 1000) return false;

      var m = Math.min(Math.max(1, mult || 1), maxMult(u));
      var cost = sqC(u, m);
      if (spentPoints + cost > maxPoints) return false;
      if (!allowPresetOverride && cost > singleUnitCap) return false;

      var curCopies = copyCounts[u.name] || 0;
      if (curCopies >= maxCopiesFor(u)) return false;
      if (isCharacter(u) && charCount >= (allowPresetOverride ? maxChars + 1 : maxChars)) return false;
      if (isAircraft(u)) {
        if (aircraftCount >= maxAircraftCopies) return false;
        if (aircraftPoints + cost > maxAirPts) return false;
      }
      if (!allowPresetOverride && isDeepStrikeOrAir(u) && reservesPoints + cost > maxReservesPts) {
        return false;
      }

      return true;
    }

    function addUnitRecord(u, mult, customOpts) {
      var m = Math.min(Math.max(1, mult || 1), maxMult(u));
      var uid = nextSquadUid();
      var uIdx = idxByName[u.name];
      var cost = sqC(u, m);
      var hasCustomLoadout = !!(customOpts && customOpts.loadout !== undefined);
      var hasCustomSpec = !!(customOpts && customOpts.spec !== undefined);
      var rec = {
        uid: uid,
        uIdx: uIdx,
        mult: m,
        loadout: hasCustomLoadout ? customOpts.loadout : '',
        spec: hasCustomSpec ? clampSquadSpec(u, m, customOpts.spec) : {}
      };
      if (hasCustomLoadout) lockedLoadoutUids.add(uid);
      if (hasCustomSpec) lockedSpecUids.add(uid);
      if (customOpts && customOpts.solo) soloLeaderUids.add(uid);

      squads.push(rec);
      copyCounts[u.name] = (copyCounts[u.name] || 0) + 1;
      if (isCharacter(u)) charCount += 1;
      if (isAircraft(u)) {
        aircraftCount += 1;
        aircraftPoints += cost;
      }
      if (isDeepStrikeOrAir(u)) reservesPoints += cost;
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
          if (trU) {
            var usedModels = squads
              .filter(function (z) { return transportMap[z.uid] === trUid; })
              .reduce(function (s, z) { return s + sqN(units[z.uIdx], z.mult); }, 0);
            if (usedModels + leaderUnit.n > (capMap[trU.name] || 0)) return false;
          }
        }
        return true;
      });
      if (!matching.length) return null;
      return matching.sort(function (a, b) {
        return sqC(units[b.uIdx], b.mult) - sqC(units[a.uIdx], a.mult);
      })[0];
    }

    function findOpenTransportSquad(cargoUnit, totalModelsNeeded) {
      var capMap = D.CAP || {};
      var trSquads = squads.filter(function (q) {
        var tu = units[q.uIdx];
        if (!tu || !isTransport(tu)) return false;
        if (!canCargoEmbarkIn(fid, cargoUnit, tu, profile)) return false;
        var alreadyAssigned = squads
          .filter(function (z) { return transportMap[z.uid] === q.uid; })
          .reduce(function (s, z) {
            var ldrEntry = Object.entries(att).find(function (pair) { return pair[1] === z.uid; });
            var ldrSq = ldrEntry && squads.find(function (ls) { return ls.uid === ldrEntry[0]; });
            var ldrModels = ldrSq ? units[ldrSq.uIdx].n : 0;
            return s + sqN(units[z.uIdx], z.mult) + ldrModels;
          }, 0);
        return alreadyAssigned + totalModelsNeeded <= (capMap[tu.name] || 0);
      });
      return trSquads[0] || null;
    }

    function pickBestTransportFor(cargoUnit, totalModelsNeeded) {
      var capMap = D.CAP || {};
      var pairs = (profile && profile.deploy && profile.deploy.transportPairs) || {};
      var cands = units.filter(function (tu) {
        if (!isTransport(tu) || isTitanic(tu)) return false;
        if ((capMap[tu.name] || 0) < totalModelsNeeded) return false;
        return canCargoEmbarkIn(fid, cargoUnit, tu, profile) && canAddUnit(tu, 1, false);
      });
      if (!cands.length) return null;
      cands.sort(function (a, b) {
        var prefA = Array.isArray(pairs[a.name]) && pairs[a.name].indexOf(cargoUnit.name) >= 0 ? 1 : 0;
        var prefB = Array.isArray(pairs[b.name]) && pairs[b.name].indexOf(cargoUnit.name) >= 0 ? 1 : 0;
        return (prefB - prefA) || (a.cost - b.cost);
      });
      return cands[0];
    }

    function tryAddLeaderWithBodyguard(leaderUnit, preferredBgName, allowPresetOverride, customOpts) {
      if (!canAddUnit(leaderUnit, 1, allowPresetOverride)) return null;
      if (customOpts && customOpts.solo && isStandaloneOperative(fac, leaderUnit)) {
        return addUnitRecord(leaderUnit, 1, customOpts);
      }

      var existingBg = findUnattachedBodyguardSquad(leaderUnit);
      if (existingBg) {
        var lRec = addUnitRecord(leaderUnit, 1, customOpts);
        att[lRec.uid] = existingBg.uid;
        return lRec;
      }

      // Try buying a compatible Bodyguard + Leader together as an atomic pair first!
      var allowed = getAllowedBodyguardNames(fac, leaderUnit);
      if (preferredBgName && allowed.indexOf(preferredBgName) >= 0) {
        allowed = [preferredBgName].concat(allowed.filter(function (n) { return n !== preferredBgName; }));
      }
      var depFwd = (profile.deploy && profile.deploy.forwardUnits) || [];
      allowed.sort(function (a, b) {
        var ia = depFwd.indexOf(a) >= 0 ? 0 : 1;
        var ib = depFwd.indexOf(b) >= 0 ? 0 : 1;
        if (ia !== ib) return ia - ib;
        var ua = uByName[a], ub = uByName[b];
        return (ua ? ua.cost : 999) - (ub ? ub.cost : 999);
      });

      for (var i = 0; i < allowed.length; i++) {
        var bgUnit = uByName[allowed[i]];
        if (!bgUnit || avoidSet.has(bgUnit.name)) continue;
        if (spentPoints + bgUnit.cost + leaderUnit.cost > maxPoints) continue;
        if (!canAddUnit(bgUnit, 1, allowPresetOverride)) continue;
        var bgRec = addUnitRecord(bgUnit, 1);
        if (canAddUnit(leaderUnit, 1, allowPresetOverride)) {
          var ldRec = addUnitRecord(leaderUnit, 1, customOpts);
          att[ldRec.uid] = bgRec.uid;
          return ldRec;
        }
        return bgRec;
      }

      // If no bodyguard fits, only add solo if genuinely standalone (Monster/Mounted/Lone Op)
      if (isStandaloneOperative(fac, leaderUnit)) {
        return addUnitRecord(leaderUnit, 1, customOpts);
      }
      return null;
    }

    function applyPresetEntry(entry) {
      var specObj = typeof entry === 'string' ? { name: entry } : entry;
      if (!specObj || !specObj.name) return;
      var u = uByName[specObj.name];
      if (!u) return;

      if (isCharacter(u)) {
        tryAddLeaderWithBodyguard(u, specObj.bodyguard || null, true, specObj);
        return;
      }

      var mult = specObj.mult || 1;
      if (!canAddUnit(u, mult, true) && mult > 1 && canAddUnit(u, 1, true)) {
        mult = 1;
      }
      if (!canAddUnit(u, mult, true)) return;

      var bgRec = addUnitRecord(u, mult, specObj);
      var totalModels = sqN(u, mult);

      if (specObj.lead && uByName[specObj.lead]) {
        var ldrU = uByName[specObj.lead];
        var allowedBg = getAllowedBodyguardNames(fac, ldrU);
        if (allowedBg.indexOf(u.name) >= 0 && canAddUnit(ldrU, 1, true)) {
          var lRec = addUnitRecord(ldrU, 1, { loadout: specObj.leadLoadout, spec: specObj.leadSpec });
          att[lRec.uid] = bgRec.uid;
          totalModels += ldrU.n;
        }
      }

      if (specObj.transport && uByName[specObj.transport]) {
        var trU = uByName[specObj.transport];
        var openTr = findOpenTransportSquad(u, totalModels);
        if (openTr && units[openTr.uIdx].name === trU.name) {
          transportMap[bgRec.uid] = openTr.uid;
        } else if (canCargoEmbarkIn(fid, u, trU, profile) &&
                   totalModels <= ((D.CAP && D.CAP[trU.name]) || 0) &&
                   canAddUnit(trU, 1, true)) {
          var trRec = addUnitRecord(trU, 1);
          transportMap[bgRec.uid] = trRec.uid;
        }
      }
    }

    /* ---- Stage 1: Seed Preset Tier / Core Packages (if registered) ---- */
    if (preset) {
      if (preset.tiers && typeof preset.tiers === 'object') {
        var tierKeys = Object.keys(preset.tiers)
          .map(Number)
          .filter(function (n) { return !isNaN(n) && n <= maxPoints; })
          .sort(function (a, b) { return b - a; });
        var bestTier = tierKeys[0];
        if (bestTier != null && Array.isArray(preset.tiers[bestTier])) {
          preset.tiers[bestTier].forEach(applyPresetEntry);
        }
      }
      if (Array.isArray(preset.core)) {
        preset.core.forEach(applyPresetEntry);
      }
    }

    /* ---- Stage 2: Ensure Home Objective / Screen Holder ---- */
    var hasCheapHolder = squads.some(function (q) {
      var u = units[q.uIdx];
      var r = inferRole(fac, u);
      return !isCharacter(u) && (r === 'screen' || isBattleline(u)) && u.cost <= 130;
    });
    if (!hasCheapHolder) {
      var scrNames = ((profile.deploy && profile.deploy.screenUnits) || []).slice();
      var scrPool = scrNames
        .map(function (n) { return uByName[n]; })
        .filter(function (u) { return u && !isCharacter(u) && !isTransport(u) && canAddUnit(u, 1, false); });
      if (!scrPool.length) {
        scrPool = units
          .filter(function (u) {
            return !isCharacter(u) && !isTransport(u) && (inferRole(fac, u) === 'screen' || isBattleline(u)) && canAddUnit(u, 1, false);
          })
          .sort(function (a, b) { return a.cost - b.cost; });
      }
      if (scrPool.length) {
        var pickIdx = variety && scrPool.length > 1 ? Math.floor(rng() * Math.min(2, scrPool.length)) : 0;
        addUnitRecord(scrPool[pickIdx], 1);
      }
    }

    /* ---- Stage 3: Build Scored Archetype Candidate Pool & Populate Core Army ---- */
    var dep = profile.deploy || {};
    var rw = profile.roleWeights || {};
    var prioSet = new Set([].concat(
      (preset && preset.priority) || [],
      dep.forwardUnits || [],
      dep.backlineUnits || [],
      dep.reservesUnits || [],
      (profile.charge && profile.charge.priorityOrder) || []
    ));

    function scoreCandidate(u) {
      var role = inferRole(fac, u);
      var w = rw[role] != null ? rw[role] : 1.0;
      var s = w * 100;
      if (preset && Array.isArray(preset.priority) && preset.priority.indexOf(u.name) >= 0) s += 55;
      if (Array.isArray(dep.forwardUnits) && dep.forwardUnits.indexOf(u.name) >= 0) s += 38;
      if (Array.isArray(dep.backlineUnits) && dep.backlineUnits.indexOf(u.name) >= 0) s += 34;
      if (Array.isArray(dep.reservesUnits) && dep.reservesUnits.indexOf(u.name) >= 0) s += 26;
      if (profile.charge && Array.isArray(profile.charge.priorityOrder) && profile.charge.priorityOrder.indexOf(u.name) >= 0) {
        s += 22;
      }
      if (isBattleline(u)) s += 14;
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

        if (isCharacter(cand)) {
          tryAddLeaderWithBodyguard(cand, null, false);
          continue;
        }

        if (!canAddUnit(cand, 1, false)) continue;
        var addedSq = addUnitRecord(cand, 1);

        if (wantsMechanized && /Infantry/i.test(cand.kw || '') && !isDeepStrikeOrAir(cand) && inferRole(fac, cand) !== 'screen') {
          var openTr = findOpenTransportSquad(cand, cand.n);
          if (openTr) {
            transportMap[addedSq.uid] = openTr.uid;
          } else {
            var bestTr = pickBestTransportFor(cand, cand.n);
            if (bestTr && (spentPoints + bestTr.cost <= maxPoints)) {
              var newTr = addUnitRecord(bestTr, 1);
              transportMap[addedSq.uid] = newTr.uid;
            }
          }
        }
      }
    }

    /* ---- Stage 4: Ensure Anti-Armor Punch at >= 900 pts ---- */
    var hasAT = squads.some(function (q) { return hasAntiArmorPunch(units[q.uIdx]); });
    if (!hasAT && maxPoints >= 900) {
      var atPool = coreCandidates.filter(function (u) {
        return !isCharacter(u) && hasAntiArmorPunch(u) && canAddUnit(u, 1, false);
      });
      if (atPool.length) {
        addUnitRecord(atPool[0], 1);
        hasAT = true;
      }
    }

    /* ---- Stage 5: Attach Any Remaining Eligible Leaders & Upsize Key Bricks ---- */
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
      if (aLed !== bLed) return bLed - aLed;
      return scoreCandidate(units[b.uIdx]) - scoreCandidate(units[a.uIdx]);
    });

    var improved = true;
    while (improved && spentPoints < maxPoints) {
      improved = false;
      for (var ui = 0; ui < upsizeOrder.length; ui++) {
        var sq = upsizeOrder[ui];
        var su = units[sq.uIdx];
        var nextM = sq.mult + 1;
        if (nextM > maxMult(su)) continue;
        if (inferRole(fac, su) === 'screen' && maxPoints - spentPoints >= 65) continue;

        var deltaCost = sqC(su, nextM) - sqC(su, sq.mult);
        if (deltaCost <= 0 || spentPoints + deltaCost > maxPoints) continue;
        if (isDeepStrikeOrAir(su) && reservesPoints + deltaCost > maxReservesPts) continue;

        var trUid = transportMap[sq.uid];
        if (trUid) {
          var trSq = squads.find(function (z) { return z.uid === trUid; });
          var trU = trSq && units[trSq.uIdx];
          if (trU) {
            var ldrEntry = Object.entries(att).find(function (pair) { return pair[1] === sq.uid; });
            var ldrSq = ldrEntry && squads.find(function (ls) { return ls.uid === ldrEntry[0]; });
            var ldrN = ldrSq ? units[ldrSq.uIdx].n : 0;
            var otherCargoModels = squads
              .filter(function (z) { return z.uid !== sq.uid && transportMap[z.uid] === trUid; })
              .reduce(function (s, z) { return s + sqN(units[z.uIdx], z.mult); }, 0);
            if (otherCargoModels + sqN(su, nextM) + ldrN > (capMap[trU.name] || 0)) continue;
          }
        }

        sq.mult = nextM;
        spentPoints += deltaCost;
        if (isDeepStrikeOrAir(su)) reservesPoints += deltaCost;
        improved = true;
        break;
      }

      if (!improved) {
        var filler = units
          .filter(function (u) {
            return !isCharacter(u) && !isTransport(u) && !isFortification(u) && canAddUnit(u, 1, false);
          })
          .sort(function (a, b) { return scoreCandidate(b) - scoreCandidate(a) || b.cost - a.cost; })[0];
        if (filler) {
          addUnitRecord(filler, 1);
          improved = true;
        }
      }
    }

    // Final micro-polish: spend leftover 5-60 pts upsizing non-embarked screens/infantry
    squads.forEach(function (sq) {
      var su = units[sq.uIdx];
      while (sq.mult < maxMult(su)) {
        var nextM = sq.mult + 1;
        var delta = sqC(su, nextM) - sqC(su, sq.mult);
        if (delta <= 0 || spentPoints + delta > maxPoints) break;
        if (isDeepStrikeOrAir(su) && reservesPoints + delta > maxReservesPts) break;
        if (transportMap[sq.uid]) break;
        sq.mult = nextM;
        spentPoints += delta;
        if (isDeepStrikeOrAir(su)) reservesPoints += delta;
      }
    });

    /* ---- Stage 6: Configure Wargear & Loadouts ---- */
    squads.forEach(function (sq) {
      var su = units[sq.uIdx];
      var hasFiringCargo = isTransport(su) && squads.some(function (z) {
        if (transportMap[z.uid] !== sq.uid) return false;
        var cu = units[z.uIdx];
        var cr = inferRole(fac, cu);
        return cr === 'gunline' || cr === 'artillery';
      });
      var wg = configureSquadWargear(fid, su, sq.mult, dets, profile, preset, {
        needsAntiTank: !hasAT || (rw.gunline >= rw.melee),
        hasFiringDeckCargo: hasFiringCargo
      });
      if (!lockedLoadoutUids.has(sq.uid) && !sq.loadout && wg.loadout) {
        sq.loadout = wg.loadout;
      }
      if (!lockedSpecUids.has(sq.uid) && !Object.keys(sq.spec || {}).length && wg.spec) {
        sq.spec = wg.spec;
      } else {
        sq.spec = clampSquadSpec(su, sq.mult, sq.spec);
      }
    });

    var out = {
      f: fid,
      squads: squads,
      dets: dets,
      att: att,
      aiProfile: pid
    };
    if (fid === 'deathguard') {
      out.plague = selectDeathGuardPlague(profile, preset, dets);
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

    var maxPoints = (cfg && +cfg.points) || 1000;
    var maxDp = (cfg && +cfg.dp) || (maxPoints <= 500 ? 1 : maxPoints >= 2000 ? 3 : 2);
    var dets = armObj.dets || [];
    var squads = armObj.squads || [];
    var pts = ptsOfSquads(fac, squads);
    var dp = dpOfDets(dets);

    if (pts <= 0) errors.push('Army has 0 points');
    if (pts > maxPoints) errors.push('Points ' + pts + ' exceed limit ' + maxPoints);
    if (!dets.length) errors.push('Army has 0 detachments');
    if (dp > maxDp) errors.push('DP ' + dp + ' exceeds limit ' + maxDp);

    var epicSeen = new Set();
    var uidMap = {};
    squads.forEach(function (q) {
      var u = fac.units[q.uIdx];
      if (!u) {
        errors.push('Invalid unit index ' + q.uIdx);
        return;
      }
      uidMap[q.uid] = { q: q, u: u };
      if (q.mult < 1 || q.mult > maxMult(u)) {
        errors.push(u.name + ' invalid mult ' + q.mult);
      }
      if (isEpicHero(u)) {
        if (epicSeen.has(u.name)) errors.push('Duplicate Epic Hero: ' + u.name);
        epicSeen.add(u.name);
      }
    });

    var bgUsed = new Set();
    Object.entries(armObj.att || {}).forEach(function (pair) {
      var lUid = pair[0], bUid = pair[1];
      if (!bUid) return;
      var L = uidMap[lUid], B = uidMap[bUid];
      if (!L || !B || lUid === bUid) {
        errors.push('Invalid attachment pair ' + lUid + ' -> ' + bUid);
        return;
      }
      if (bgUsed.has(bUid)) errors.push('Multiple leaders attached to ' + B.u.name);
      bgUsed.add(bUid);
      var allowed = getAllowedBodyguardNames(fac, L.u);
      if (allowed.indexOf(B.u.name) < 0) {
        errors.push(L.u.name + ' cannot lead ' + B.u.name);
      }
    });

    return {
      ok: errors.length === 0,
      points: pts,
      maxPoints: maxPoints,
      dp: dp,
      maxDp: maxDp,
      squadCount: squads.length,
      errors: errors
    };
  }

  function summarizeArmy(armObj, cfg) {
    var v = validateArmy(armObj, cfg);
    var detStr = ((armObj && armObj.dets) || []).join(', ');
    return v.points + '/' + v.maxPoints + ' pts \u00b7 ' +
      v.dp + '/' + v.maxDp + ' DP [' + detStr + '] \u00b7 ' +
      v.squadCount + ' squads';
  }

  /* ---- Export Public API ---- */

  WH.registerRosterPreset = registerPreset;
  Object.assign(WH.roster, {
    registerPreset: registerPreset,
    getPreset: getPreset,
    buildArmy: buildArmy,
    validateArmy: validateArmy,
    summarizeArmy: summarizeArmy,
    ptsOfSquads: ptsOfSquads,
    dpOfDets: dpOfDets
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
