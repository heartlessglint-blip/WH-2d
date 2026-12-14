// js/combat-strats.js
// 11th Edition In-Combat, Reactive & AI Stratagem Engine (Core 15.01-15.12 + All 12 Factions)
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var React = global.React;
  if (!React || !global.htm || !WH.rules) return;

  var html = global.htm.bind(React.createElement);
  var R = WH.rules;

  /* ============================================================================
   * 1. HELPERS & PHASE-SCOPED STRATAGEM STORAGE
   * ============================================================================ */

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }

  function eKeyOf(ctxOrState) {
    var bt = (ctxOrState && ctxOrState.bt) || { round: 1, idx: 0, ph: 0 };
    return bt.round + '-' + bt.idx + '-' + bt.ph;
  }

  function isStratOn(u, code, ctx) {
    if (!u || !u.activeStrats) return false;
    var ek = eKeyOf(ctx);
    return !!(u.activeStrats[ek] && u.activeStrats[ek][code]);
  }

  function factionOf(u, ctx) {
    var arm = (ctx && ctx.arm) || [];
    return (u && arm[u.p] && arm[u.p].f) || '';
  }

  function sideOf(pIdx, ctx) {
    var arm = (ctx && ctx.arm) || [];
    return arm[pIdx] || { f: '', dets: [] };
  }

  function hasDetSide(side, detName) {
    if (!side || !detName) return false;
    var want = String(detName).trim().toLowerCase();
    if (Array.isArray(side.dets)) {
      return side.dets.some(function (d) { return String(d || '').trim().toLowerCase() === want; });
    }
    return typeof side.det === 'string' && side.det.trim().toLowerCase() === want;
  }

  function hasSmokeKw(u) {
    if (!u) return false;
    if (/\bSmoke\b/i.test(u.kw || '')) return true;
    return /^(Rhino|Chaos Rhino|Chimera|Leman Russ|Rogal Dorn|Hellhound|Basilisk|Manticore|Hydra|Wyvern|Land Raider|Sagitaur|Hekaton Land Fortress|Kapricus|Devilfish|Hammerhead|Sky Ray|Impulsor)/i.test(u.name || '');
  }

  function hasExplosivesKw(u) {
    if (!u) return false;
    return /\b(?:Explosives|Grenades|Infantry)\b/i.test(u.kw || '');
  }

  function isScreenedBySmokeUnit(attacker, target, smokeUnit) {
    if (!attacker || !target || !smokeUnit || smokeUnit.status !== 'placed') return false;
    if (smokeUnit.id === target.id) return true;
    var G = geo();
    var aMs = (attacker.models || []).filter(function (m) { return m.placed !== false; });
    var tMs = (target.models || []).filter(function (m) { return m.placed !== false; });
    var sMs = (smokeUnit.models || []).filter(function (m) { return m.placed !== false; });
    if (!aMs.length || !tMs.length || !sMs.length) return false;
    for (var ai = 0; ai < aMs.length; ai++) {
      for (var ti = 0; ti < tMs.length; ti++) {
        for (var si = 0; si < sMs.length; si++) {
          if (G.blkSeg && G.blkSeg(aMs[ai], tMs[ti], { r: 0.05 }, sMs[si])) return true;
        }
      }
    }
    return false;
  }

  function isAfflictedTarget(t, ctx) {
    if (!t || t.status !== 'placed') return false;
    var h = R.getFactionHooks ? R.getFactionHooks('deathguard') : null;
    if (h && typeof h.isAfflicted === 'function' && WH.ai && WH.ai.mkFactionHookCtx) {
      return !!h.isAfflicted(t, WH.ai.mkFactionHookCtx(ctx));
    }
    return false;
  }

  function isUnitOnObj(u, ctx) {
    var M = maps();
    if (!u || !M.objIn) return false;
    var terrain = (ctx && ctx.terrain) || { obj: [] };
    return (u.models || []).some(function (m) {
      return m.placed !== false && (terrain.obj || []).some(function (o) {
        return M.objIn(m, o, terrain);
      });
    });
  }

  function unitRemWounds(u) {
    if (!u || !(u.models && u.models.length)) return 0;
    return u.models.reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(u, m.j) : 1);
      return s + (m.w != null ? m.w : mx);
    }, 0);
  }

  function unitMaxWounds(u) {
    if (!u) return 1;
    var n = u.initN || u.n || 1;
    var w0 = R.Wof ? R.Wof(u, 0) : 1;
    var ldAdd = u.ldr && u.lst && /W(\d+)/.exec(u.lst) ? +(/W(\d+)/.exec(u.lst)[1]) : 0;
    var bgCnt = Math.max(1, n - (u.ln || 0));
    return Math.max(1, bgCnt * w0 + ldAdd);
  }

  function ptsPerWound(u) {
    return Math.max(4, ((u && u.cost) || 60) / unitMaxWounds(u));
  }

  /* ============================================================================
   * 2. VERIFIED 11TH EDITION CORE & FACTION COMBAT STRATAGEMS
   * ============================================================================ */

  var COMBAT_STRATS = [
    // Core Defensive Shooting Stratagems
    {
      code: 'smk',
      name: 'Smokescreen',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: null,
      eligible: function (u, opp, ctx) {
        return hasSmokeKw(u) && !isStratOn(u, 'smk', ctx);
      },
      badge: 'Smokescreen (-1 BS Cover)',
      desc: '15.10: Until end of phase, this SMOKE unit (and friendly units screened behind it) gains Benefit of Cover (-1 BS).'
    },
    {
      code: 'gg',
      name: 'Go to Ground',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: null,
      eligible: function (u) {
        return /Infantry/i.test(u.kw || '') && !u.gg;
      },
      badge: 'Go to Ground (Cover & 6++)',
      desc: 'Until end of phase, this Infantry unit gains Benefit of Cover (-1 BS) and a 6+ Invulnerable Save.'
    },

    // Dec 2026 Balance Dataslate Faction Combat Stratagems
    {
      code: 'subd_cyst',
      name: 'Subdermal Cysts',
      baseCost: 2,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['tyranids'],
      eligible: function (u, opp, ctx) {
        return hasDetSide(sideOf(u.p, ctx), 'Crusher Stampede') && /\bMonster\b/i.test(u.kw || '') && !isStratOn(u, 'subd_cyst', ctx);
      },
      badge: 'Subdermal Cysts (-1 Damage)',
      desc: 'Crusher Stampede (2 CP, v1.4): Until end of phase, subtract 1 from the Damage characteristic of attacks allocated to this Tyranids Monster.'
    },
    {
      code: 'sac_slough',
      name: 'Sacrificial Sloughskin',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['drukhari'],
      eligible: function (u, opp, ctx) {
        return hasDetSide(sideOf(u.p, ctx), 'Tools of Torment') && /\bCoven\b/i.test(u.kw || '') && !isStratOn(u, 'sac_slough', ctx);
      },
      badge: 'Sacrificial Sloughskin (-1 AP)',
      desc: 'Tools of Torment (1 CP, v1.3): Worsen incoming AP by 1 against this Haemonculus Covens unit until end of phase.'
    },
    {
      code: 'clns_flm',
      name: 'Cleansing Flames',
      baseCost: 2,
      role: 'atk',
      kinds: ['shoot'],
      factions: ['sororitas'],
      eligible: function (u, opp, ctx) {
        return hasDetSide(sideOf(u.p, ctx), 'Bringers of Flame') && !isStratOn(u, 'clns_flm', ctx);
      },
      badge: 'Cleansing Flames ([DEVASTATING WOUNDS])',
      desc: 'Bringers of Flame (2 CP, v1.5): Torrent weapons equipped by this unit gain [DEVASTATING WOUNDS] until end of phase.'
    },
    {
      code: 'shamb_wall',
      name: 'Shambling Wall',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: ['deathguard'],
      eligible: function (u, opp, ctx) {
        if (u.name === 'Poxwalkers' || isStratOn(u, 'shamb_wall', ctx)) return false;
        var us = (ctx && ctx.units) || [];
        return us.some(function (px) {
          return px && px.p === u.p && px.status === 'placed' && px.name === 'Poxwalkers' && (px.models || []).length > 0 &&
            (R.edU ? R.edU(u, px, ctx) <= 6 + 1e-9 : false);
        });
      },
      badge: 'Shambling Wall (5+ Poxwalker Screen)',
      desc: 'Death Guard (1 CP, v1.4): Nearby Poxwalkers intercept incoming fire, granting Feel No Pain 5+ against ranged attacks this phase.'
    },
    {
      code: 'exp_mod',
      name: 'Experimental Modifications',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot', 'melee'],
      factions: ['tau'],
      eligible: function (u, opp, ctx) {
        return hasDetSide(sideOf(u.p, ctx), 'Auxiliary Cadre') && /\b(Kroot|Vespid)\b/i.test(u.kw || '') && !isStratOn(u, 'exp_mod', ctx);
      },
      badge: 'Experimental Modifications (+1S, +1AP)',
      desc: 'Auxiliary Cadre (1 CP, v1.3): Friendly Kroot or Vespid unit gains +1 Strength and +1 AP until end of phase.'
    },

    // Core Fight Stratagem
    {
      code: 'ec',
      name: 'Epic Challenge',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: null,
      eligible: function (u) {
        var isChar = u.ldr ? /Character/i.test(u.ldk || '') : /Character/i.test(u.kw || '');
        return isChar && !u.ec;
      },
      onActivate: function (u) { u.ec = true; },
      badge: 'Epic Challenge ([PRECISION])',
      desc: '15.03: Character melee weapons in this unit gain [PRECISION] until end of phase.'
    },

    // 1. Imperial Knights
    {
      code: 'ris',
      name: 'Rotate Ion Shields',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: ['imperialknights'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'ris', ctx); },
      badge: 'Rotate Ion Shields (4++ vs Ranged)',
      desc: 'Until end of phase, this Imperial Knights unit has a 4+ Invulnerable Save against ranged attacks.'
    },
    {
      code: 'sqd',
      name: "Squire's Duty",
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot', 'melee'],
      factions: ['imperialknights'],
      eligible: function (u, opp, ctx) { return /Armiger/i.test(u.kw || '') && !isStratOn(u, 'sqd', ctx); },
      badge: "Squire's Duty (+1S, +1AP)",
      desc: 'Until end of phase, this Armiger unit gains +1 Strength and +1 AP (+1 Damage if Honoured).'
    },
    {
      code: 'tst',
      name: 'Thunderstomp',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: ['imperialknights'],
      eligible: function (u, opp, ctx) { return !/Armiger/i.test(u.kw || '') && !isStratOn(u, 'tst', ctx); },
      badge: 'Thunderstomp ([DEVASTATING WOUNDS])',
      desc: 'Until end of phase, melee attacks gain [DEVASTATING WOUNDS] against non-Monster/Vehicle targets.'
    },

    // 2. Chaos Knights
    {
      code: 'dbul',
      name: 'Diabolic Bulwark',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: ['chaosknights'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'dbul', ctx); },
      badge: 'Diabolic Bulwark (4++ vs Ranged)',
      desc: 'Until end of phase, this Chaos Knights unit has a 4+ Invulnerable Save against ranged attacks.'
    },
    {
      code: 'dftw',
      name: 'Disdain for the Weak',
      baseCost: 1,
      role: 'def',
      kinds: ['melee'],
      factions: ['chaosknights'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'dftw', ctx); },
      badge: 'Disdain for the Weak (6+/5+ FNP)',
      desc: 'Until end of phase, models have Feel No Pain 6+ (or 5+ against Battle-shocked attackers).'
    },
    {
      code: 'bhm',
      name: 'Beasthide Manifestation',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot', 'melee'],
      factions: ['chaosknights'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'bhm', ctx); },
      badge: 'Beasthide (Re-roll Hit 1s & Wound 1s)',
      desc: 'Until end of phase, re-roll Hit rolls of 1 and Wound rolls of 1 for attacks made by this unit.'
    },

    // 3. Leagues of Votann
    {
      code: 'varm',
      name: 'Void Armour',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['votann'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'varm', ctx); },
      badge: 'Void Armour (-1 incoming AP)',
      desc: 'Until end of phase, worsen the Armour Penetration characteristic of incoming attacks by 1.'
    },
    {
      code: 'asen',
      name: 'Ancestral Sentence',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot'],
      factions: ['votann'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'asen', ctx); },
      badge: 'Ancestral Sentence ([SUSTAINED HITS])',
      desc: 'Until end of phase, ranged weapons gain [SUSTAINED HITS 1] (or [SUSTAINED HITS 2] vs enemies on Objectives).'
    },

    // 4. World Eaters
    {
      code: 'fres',
      name: 'Frenzied Resilience',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['worldeaters'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'fres', ctx); },
      badge: 'Frenzied Resilience (-1 Damage)',
      desc: 'Until end of phase, subtract 1 from the Damage characteristic of attacks allocated to this unit (min 1).'
    },
    {
      code: 'has',
      name: 'Hack and Slash',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: ['worldeaters'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'has', ctx); },
      badge: 'Hack and Slash (+1 AP)',
      desc: 'Until end of phase, improve the Armour Penetration characteristic of melee weapons in this unit by 1.'
    },

    // 5. Adeptus Custodes
    {
      code: 'aga',
      name: 'Arcane Genetic Alchemy',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['custodes'],
      eligible: function (u, opp, ctx) { return !/Vehicle/i.test(u.kw || '') && !isStratOn(u, 'aga', ctx); },
      badge: 'Arcane Genetic Alchemy (4+ FNP vs MW)',
      desc: 'Until end of phase, models in this unit have Feel No Pain 4+ against Mortal & Devastating Wounds.'
    },
    {
      code: 'son',
      name: 'Slayers of Nightmares',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: ['custodes'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'son', ctx); },
      badge: 'Slayers of Nightmares (+1 Wound vs M/V)',
      desc: 'Until end of phase, melee attacks targeting a Monster or Vehicle add +1 to the Wound roll.'
    },

    // 6. Grey Knights
    {
      code: 'tsa',
      name: 'Truesilver Armour',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['greyknights'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'tsa', ctx); },
      badge: 'Truesilver Armour (-1 incoming AP)',
      desc: 'Until end of phase, worsen the Armour Penetration characteristic of incoming attacks by 1.'
    },
    {
      code: 'rstr',
      name: 'Radiant Strike',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: ['greyknights'],
      eligible: function (u, opp, ctx) { return /Psyker/i.test(u.kw || '') && !isStratOn(u, 'rstr', ctx); },
      badge: 'Radiant Strike ([DEVASTATING WOUNDS])',
      desc: 'Until end of phase, [PSYCHIC] melee weapons equipped by models in this unit gain [DEVASTATING WOUNDS].'
    },

    // 7. Death Guard
    {
      code: 'cof',
      name: 'Cloud of Flies',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: ['deathguard'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'cof', ctx); },
      badge: 'Cloud of Flies (Stealth & -1 Hit)',
      desc: 'Until end of phase, incoming ranged attacks suffer -1 to Hit and this unit gains Benefit of Cover.'
    },
    {
      code: 'dres',
      name: 'Disgustingly Resilient',
      baseCost: 2,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['deathguard'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'dres', ctx); },
      badge: 'Disgustingly Resilient (-1 Damage)',
      desc: 'Until end of phase, subtract 1 from the Damage characteristic of incoming attacks (min 1).'
    },
    {
      code: 'fbl',
      name: 'Ferric Blight',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot', 'melee'],
      factions: ['deathguard'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'fbl', ctx); },
      badge: 'Ferric Blight (+1 AP)',
      desc: 'Until end of phase, improve AP by 1 (+2 AP against Afflicted targets).'
    },

    // 8. Tyranids
    {
      code: 'rreg',
      name: 'Rapid Regeneration',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['tyranids'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'rreg', ctx); },
      badge: 'Rapid Regeneration (6+/5+ FNP)',
      desc: 'Until end of phase, models gain Feel No Pain 6+ (or Feel No Pain 5+ while within Synapse Range).'
    },
    {
      code: 'asrg',
      name: 'Adrenal Surge',
      baseCost: 2,
      role: 'atk',
      kinds: ['melee'],
      factions: ['tyranids'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'asrg', ctx); },
      badge: 'Adrenal Surge (Crit Hit 5+)',
      desc: 'Until end of phase, unmodified melee Hit rolls of 5+ score a Critical Hit.'
    },

    // 9. Orks
    {
      code: 'aan',
      name: "'Ard as Nails",
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['orcs'],
      eligible: function (u, opp, ctx) { return !/Vehicle|Monster/i.test(u.kw || '') && !isStratOn(u, 'aan', ctx); },
      badge: "'Ard as Nails (-1 to Wound)",
      desc: 'Until end of phase, subtract 1 from the Wound roll for attacks targeting this unit.'
    },
    {
      code: 'ucrn',
      name: 'Unbridled Carnage',
      baseCost: 1,
      role: 'atk',
      kinds: ['melee'],
      factions: ['orcs'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'ucrn', ctx); },
      badge: 'Unbridled Carnage (Crit Hit 5+)',
      desc: 'Until end of phase, unmodified melee Hit rolls of 5+ score a Critical Hit.'
    },

    // 10. Astra Militarum
    {
      code: 'amgt',
      name: 'Armoured Might',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot'],
      factions: ['ig'],
      eligible: function (u, opp, ctx) { return /Vehicle/i.test(u.kw || '') && !isStratOn(u, 'amgt', ctx); },
      badge: 'Armoured Might (-1 Damage)',
      desc: 'Until end of phase, subtract 1 from the Damage characteristic of ranged attacks targeting this Vehicle (min 1).'
    },
    {
      code: 'fof',
      name: 'Fields of Fire',
      baseCost: 2,
      role: 'atk',
      kinds: ['shoot'],
      factions: ['ig'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'fof', ctx); },
      onActivate: function (u, opp, ctx) { if (opp) opp.fofKey = eKeyOf(ctx); },
      badge: 'Fields of Fire (+1 AP focus)',
      desc: 'Until end of phase, friendly Astra Militarum ranged attacks gain +1 AP against the target unit.'
    },
    {
      code: 'supf',
      name: 'Suppression Fire',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot'],
      factions: ['ig'],
      eligible: function (u, opp, ctx) {
        return /Infantry/i.test(u.kw || '') && (!opp || !/Monster|Vehicle/i.test(opp.kw || '')) && !isStratOn(u, 'supf', ctx);
      },
      onActivate: function (u, opp, ctx) {
        if (opp && !/Monster|Vehicle/i.test(opp.kw || '')) opp.suppressedUntil = R.tNo(ctx) + 1;
      },
      badge: 'Suppression Fire (enemy -1 Hit)',
      desc: 'Non-Monster/Vehicle target hit suffers -1 to Hit until the end of your opponent\u2019s next turn.'
    },

    // 11. T'au Empire
    {
      code: 'sinj',
      name: 'Stimulant Injectors',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['tau'],
      eligible: function (u, opp, ctx) { return /Battlesuit/i.test(u.kw || '') && !isStratOn(u, 'sinj', ctx); },
      badge: 'Stimulant Injectors (6+ FNP)',
      desc: 'Until end of phase, Battlesuit models in this unit have Feel No Pain 6+.'
    },
    {
      code: 'pba',
      name: 'Point-Blank Ambush',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot'],
      factions: ['tau'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'pba', ctx); },
      badge: 'Point-Blank Ambush (+1 AP <=9")',
      desc: 'Until end of phase, ranged attacks targeting an enemy within 9" improve AP by 1.'
    },

    // 12. Drukhari
    {
      code: 'qsr',
      name: 'Quicksilver Reactions',
      baseCost: 1,
      role: 'def',
      kinds: ['shoot', 'melee'],
      factions: ['drukhari'],
      eligible: function (u, opp, ctx) {
        return !/Haemonculus|Wracks|Talos|Cronos/i.test((u.name || '') + ' ' + (u.kw || '')) && !isStratOn(u, 'qsr', ctx);
      },
      badge: 'Quicksilver Reactions (-1 to Hit)',
      desc: 'Until end of phase, subtract 1 from the Hit roll for attacks targeting this Drukhari unit.'
    },
    {
      code: 'potw',
      name: 'Prey on the Weak',
      baseCost: 1,
      role: 'atk',
      kinds: ['shoot', 'melee'],
      factions: ['drukhari'],
      eligible: function (u, opp, ctx) { return !isStratOn(u, 'potw', ctx); },
      badge: 'Prey on the Weak ([SH1] & +1 Hit vs Half)',
      desc: 'Until end of phase, weapons gain [SUSTAINED HITS 1] and +1 to Hit against Below Half-strength targets.'
    }
  ];

  function activeStratBadgesFor(u, ctx) {
    if (!u) return [];
    var out = [];
    if (u.gg) out.push('Go to Ground (Cover & 6++)');
    if (u.ec) out.push('Epic Challenge ([PRECISION])');
    if (u.rwActive && u.rwActive.n === R.tNo(ctx) && u.rwActive.ph === ((ctx.bt && ctx.bt.ph) || 0)) {
      out.push('Resolute Will (4+ FNP)');
    }
    COMBAT_STRATS.forEach(function (s) {
      if (s.code !== 'gg' && s.code !== 'ec' && isStratOn(u, s.code, ctx)) out.push(s.badge);
    });
    return out;
  }

  function listCombatStratsForUnit(u, role, kind, opp, state, ctx) {
    if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return [];
    var fid = factionOf(u, ctx);
    var cpArr = (ctx && ctx.cp) || (state && state.cp) || [0, 0];
    var myCp = cpArr[u.p] || 0;

    return COMBAT_STRATS.filter(function (s) {
      if (s.role !== role) return false;
      if (s.kinds.indexOf(kind) < 0) return false;
      if (s.factions && s.factions.indexOf(fid) < 0) return false;
      if (role === 'def' && kind === 'shoot' && ctx.ap === u.p) return false;
      if (!s.eligible(u, opp, ctx)) return false;
      return true;
    }).map(function (s) {
      var cost = R.stratCost11e ? R.stratCost11e(u.p, u.id, s.baseCost, ctx, s.code) : s.baseCost;
      var stratUsed = R.canS ? !R.canS(u.p, s.code, null, ctx, true) : false;
      var unitUsed = R.canS ? (!stratUsed && !R.canS(u.p, s.code, u.id, ctx, true)) : false;
      var bsBlocked = !!u.bs;
      var noCp = myCp < cost;
      var ok = !stratUsed && !unitUsed && !bsBlocked && !noCp;
      var why = bsBlocked ? 'Battle-shocked'
        : stratUsed ? 'Used this phase'
        : unitUsed ? 'Unit already used a Stratagem'
        : noCp ? ('Need ' + cost + ' CP')
        : '';
      return { def: s, unit: u, opp: opp, cost: cost, ok: ok, why: why };
    });
  }

  /* ---- Spend CP, Mark Discounts & Activate Combat Stratagems ---- */

  function consumeDiscountSource(u, code, state, ctx, actions) {
    if (!u) return;
    if (R.consumeTacticalLeader11e && R.consumeTacticalLeader11e(u.p, u, code, ctx, actions && actions.upd, actions && actions.patchU)) {
      return;
    }
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var arm = (ctx && ctx.arm) || (state && state.arm) || [];
    var bt = (ctx && ctx.bt) || (state && state.bt) || { round: 1 };
    var side = arm[u.p] || {};
    var curT = R.tNo ? R.tNo(ctx) : 0;

    if (side.f === 'imperialknights' && u.name === 'Canis Rex' && u.freebladeTurn !== curT) {
      u.freebladeTurn = curT;
      if (actions && actions.patchU) actions.patchU(u.id, function (q) { return Object.assign({}, q, { freebladeTurn: curT }); });
      return;
    }
    if (side.f === 'votann') {
      if ((code === 'ow' || code === 'hi') && (u.name === 'Memnyr Strategist' || u.ldr === 'Memnyr Strategist') && u.memnyrPredRound !== bt.round) {
        u.memnyrPredRound = bt.round;
        if (actions && actions.patchU) actions.patchU(u.id, function (q) { return Object.assign({}, q, { memnyrPredRound: bt.round }); });
        return;
      }
      if (side.utharGrimRound !== bt.round) {
        var nearUthar = units.some(function (z) {
          return z && z.p === u.p && z.status === 'placed' && z.name === '\u00dbthar the Destined' &&
            (z.id === u.id || (R.edU && R.edU(u, z, ctx) <= 12 + 1e-9));
        });
        if (nearUthar) {
          side.utharGrimRound = bt.round;
          if (actions && actions.upd) actions.upd(u.p, function (x) { return Object.assign({}, x, { utharGrimRound: bt.round }); });
          return;
        }
      }
    }
    if (side.f === 'worldeaters' && !/\bBlood Legions\b/i.test(u.kw || '') && side.dpSlaughterRound !== bt.round) {
      var nearDp = units.some(function (z) {
        return z && z.p === u.p && z.status === 'placed' && z.name === 'Daemon Prince of Khorne' &&
          (z.id === u.id || (R.edU && R.edU(u, z, ctx) <= 12 + 1e-9));
      });
      if (nearDp) {
        side.dpSlaughterRound = bt.round;
        if (actions && actions.upd) actions.upd(u.p, function (x) { return Object.assign({}, x, { dpSlaughterRound: bt.round }); });
      }
    }
  }

  function recordStratSpend(pIdx, code, u, cost, state, ctx, actions) {
    consumeDiscountSource(u, code, state, ctx, actions);
    if (cost > 0) {
      if (actions && typeof actions.spendCp === 'function') {
        actions.spendCp(pIdx, cost);
      } else {
        if (state && Array.isArray(state.cp)) state.cp[pIdx] = Math.max(0, (state.cp[pIdx] || 0) - cost);
        if (ctx && Array.isArray(ctx.cp) && ctx.cp !== (state && state.cp)) ctx.cp[pIdx] = Math.max(0, (ctx.cp[pIdx] || 0) - cost);
      }
    }
    if (actions && typeof actions.useS === 'function') {
      actions.useS(pIdx, code, u ? u.id : null);
    } else {
      var sk = R.stratKey(pIdx, code, ctx);
      var uk = u ? R.stratUnitKey(pIdx, u.id, ctx) : null;
      if (state && state.su) { state.su[sk] = true; if (uk) state.su[uk] = true; }
      if (ctx && ctx.su && ctx.su !== (state && state.su)) { ctx.su[sk] = true; if (uk) ctx.su[uk] = true; }
    }
  }

  function notifyAndRefresh(note, state, actions, aiBanner) {
    if (actions && typeof actions.say === 'function' && note) actions.say(note);
    if (state && state.cb && actions && typeof actions.setCb === 'function') {
      var nextNotes = (state.cb.aiNotes || []).slice();
      if (aiBanner) nextNotes.push(aiBanner);
      actions.setCb(Object.assign({}, state.cb, aiBanner ? { aiNotes: nextNotes } : {}));
    }
    if (actions && typeof actions.setMsg === 'function' && !aiBanner) {
      var cur = (state && state.msg) || '';
      actions.setMsg(note ? (cur === note ? note + '\u200b' : note) : (cur.endsWith('\u200b') ? cur.slice(0, -1) : cur + '\u200b'));
    }
  }

  function activateCombatStrat(entry, state, ctx, actions, isAi) {
    if (!entry || !entry.ok || !entry.def || !entry.unit) return false;
    var s = entry.def, u = entry.unit, opp = entry.opp, cost = entry.cost;
    var plName = 'Player ' + (u.p ? 'B' : 'A') + (isAi ? ' (AI)' : '');
    var aiBanner = isAi ? ('\u26a1 AI Stratagem (' + cost + ' CP): ' + s.name + ' on ' + u.label + ' \u2014 ' + s.badge + '!') : null;

    if (s.code === 'gg') {
      u.gg = true;
      if (actions && actions.patchU) actions.patchU(u.id, function (x) { return Object.assign({}, x, { gg: true }); });
      recordStratSpend(u.p, 'gg', u, cost, state, ctx, actions);
      notifyAndRefresh(plName + ' spends ' + cost + ' CP: Go to Ground on ' + u.label + ' (' + s.badge + ')!', state, actions, aiBanner);
      return true;
    }

    if (s.code === 'ec') {
      u.ec = true;
      if (actions && actions.patchU) actions.patchU(u.id, function (x) { return Object.assign({}, x, { ec: true }); });
      recordStratSpend(u.p, 'ec', u, cost, state, ctx, actions);
      if (state && state.cb && state.cb.uid === u.id && state.cb.kind === 'melee' && actions && actions.setCb) {
        var wNow = state.cb.w || {};
        var addP = u.ldr ? (wNow.own === 'ld' && /Character/i.test(u.ldk || '')) : /Character/i.test(u.kw || '');
        var nextNotes = (state.cb.aiNotes || []).concat(aiBanner ? [aiBanner] : []);
        actions.setCb(Object.assign({}, state.cb, {
          aiNotes: nextNotes,
          w: (addP && !/\bPREC\b/.test(wNow.kw || ''))
            ? Object.assign({}, wNow, { kw: ((wNow.kw || '') + ' PREC').trim() })
            : wNow
        }));
        if (actions.say) actions.say(plName + ' spends ' + cost + ' CP: Epic Challenge on ' + u.label + ' ([PRECISION])!');
        return true;
      }
      notifyAndRefresh(plName + ' spends ' + cost + ' CP: Epic Challenge on ' + u.label + ' ([PRECISION])!', state, actions, aiBanner);
      return true;
    }

    var ek = eKeyOf(ctx);
    var nextMap = Object.assign({}, u.activeStrats || {});
    nextMap[ek] = Object.assign({}, nextMap[ek] || {});
    nextMap[ek][s.code] = { oppId: opp ? opp.id : null, tNo: R.tNo(ctx) };
    u.activeStrats = nextMap;

    if (typeof s.onActivate === 'function') s.onActivate(u, opp, ctx);
    if (actions && typeof actions.patchU === 'function') {
      actions.patchU(u.id, function (x) { return Object.assign({}, x, { activeStrats: nextMap }); });
      if (opp && (opp.fofKey || opp.suppressedUntil != null)) {
        actions.patchU(opp.id, function (x) {
          return Object.assign({}, x, { fofKey: opp.fofKey, suppressedUntil: opp.suppressedUntil });
        });
      }
    }

    recordStratSpend(u.p, s.code, u, cost, state, ctx, actions);
    notifyAndRefresh(plName + ' spends ' + cost + ' CP: ' + s.name + ' on ' + u.label + ' (' + s.badge + ')!', state, actions, aiBanner);
    return true;
  }

  /* ============================================================================
   * 3. WRAP WH.rules.calcAtk & WH.rules.fnpOf FOR ALL 27 COMBAT STRATAGEMS
   * ============================================================================ */

  var origCalcAtk = R.calcAtk;
  var origFnpOf = R.fnpOf;

  R.fnpOf = function (u, isMW, ctx, opts) {
    var base = origFnpOf ? origFnpOf(u, isMW, ctx, opts) : null;
    if (!u || !ctx) return base;
    var take = function (v) {
      if (v != null && v >= 2 && v <= 6) base = base != null ? Math.min(base, v) : v;
    };
    if (isMW && isStratOn(u, 'aga', ctx)) take(4);
    if (isStratOn(u, 'shamb_wall', ctx)) take(5);
    if (isStratOn(u, 'sinj', ctx)) take(6);
    if (isStratOn(u, 'rreg', ctx)) take((R.isInSynapse11e && R.isInSynapse11e(u, ctx)) ? 5 : 6);
    if (isStratOn(u, 'dftw', ctx)) {
      var cbAtt = ctx.cb && (ctx.units || []).find(function (z) { return z.id === ctx.cb.uid; });
      take(cbAtt && cbAtt.bs ? 5 : 6);
    }
    return base;
  };

  R.calcAtk = function (c, ctx) {
    if (!c || !origCalcAtk) return origCalcAtk ? origCalcAtk(c, ctx) : null;
    var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
    var units = C.units || [];
    var u = units.find(function (x) { return x.id === c.uid; });
    var t = units.find(function (x) { return x.id === c.tid; });
    var w = c.w;
    if (!u || !t || !w) return origCalcAtk(c, ctx);

    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var ek = eKeyOf(C);
    var wMod = w;
    var preNotesW = [], preNotesH = [], preNotesS = [];

    if (isStratOn(u, 'exp_mod', C)) {
      wMod = Object.assign({}, wMod, { S: (wMod.S || 0) + 1, AP: -Math.abs((wMod.AP || 0)) - 1 });
      preNotesW.push(['ok', 'Experimental Modifications (1 CP, Auxiliary Cadre): +1 Strength & +1 AP.']);
    }
    if (isStratOn(u, 'sqd', C)) {
      var ikSide = sideOf(u.p, C);
      wMod = Object.assign({}, wMod, {
        S: (wMod.S || 0) + 1,
        AP: -Math.abs((wMod.AP || 0)) - 1
      });
      preNotesW.push(['ok', "Squire's Duty (1 CP): +1 Strength & +1 AP" + (ikSide.ikHonoured ? ' & +1 Damage (Honoured)' : '') + '.']);
    }
    if (isMelee && u.ec) {
      var addPrec = u.ldr ? (wMod.own === 'ld' && /Character/i.test(u.ldk || '')) : /Character/i.test(u.kw || '');
      if (addPrec && !/\bPREC\b/.test(wMod.kw || '')) {
        wMod = Object.assign({}, wMod, { kw: ((wMod.kw || '') + ' PREC').trim() });
      }
    }

    var cMod = wMod === w ? c : Object.assign({}, c, { w: wMod });
    var res = origCalcAtk(cMod, ctx);
    if (!res) return res;

    var G = geo();
    var lb = isShoot && G.los ? !G.los(u, t, C.tNo, C.terrain) : false;
    var dmin = R.edU ? R.edU(u, t, C) : 99;
    res = Object.assign({}, res, {
      ch: (res.ch || []).slice().concat(preNotesH),
      cw: (res.cw || []).slice().concat(preNotesW),
      cs: (res.cs || []).slice().concat(preNotesS)
    });

    // Attacker Stratagem Modifiers
    if (isStratOn(u, 'sqd', C) && sideOf(u.p, C).ikHonoured) {
      res.dmgMod = (res.dmgMod || 0) + 1;
    }
    if (isMelee && isStratOn(u, 'tst', C) && !/Monster|Vehicle/i.test(t.kw || '')) {
      res.dw = true;
      res.cw.push(['ok', 'Thunderstomp (1 CP): melee attacks gain [DEVASTATING WOUNDS] vs non-Monster/Vehicle.']);
    }
    if (isStratOn(u, 'bhm', C)) {
      res.r1 = true;
      res.wr1 = true;
      res.ch.push(['ok', 'Beasthide Manifestation (1 CP): re-roll Hit rolls of 1 & Wound rolls of 1.']);
    }
    if (isShoot && isStratOn(u, 'asen', C)) {
      var shVal = isUnitOnObj(t, C) ? 2 : 1;
      res.sh = Math.max(res.sh || 0, shVal);
      res.ch.push(['ok', 'Ancestral Sentence (1 CP): ranged attacks gain [SUSTAINED HITS ' + shVal + '].']);
    }
    if (isMelee && isStratOn(u, 'has', C)) {
      res.ap = (res.ap || 0) + 1;
      res.cs.push(['bad', 'Hack and Slash (1 CP): +1 AP in melee.']);
    }
    if (isMelee && isStratOn(u, 'son', C) && /Monster|Vehicle/i.test(t.kw || '')) {
      res.wm = (res.wm || 0) + 1;
      res.cw.push(['ok', 'Slayers of Nightmares (1 CP): +1 to Wound against Monster/Vehicle.']);
    }
    if (isMelee && isStratOn(u, 'rstr', C) && /\b(?:PSY|Psychic)\b/i.test((res.kx || wMod.kw || ''))) {
      res.dw = true;
      res.cw.push(['ok', 'Radiant Strike (1 CP): [PSYCHIC] melee weapons gain [DEVASTATING WOUNDS].']);
    }
    if (isStratOn(u, 'fbl', C)) {
      var aff = isAfflictedTarget(t, C);
      var apAdd = aff ? 2 : 1;
      res.ap = (res.ap || 0) + apAdd;
      res.cs.push(['bad', 'Ferric Blight (1 CP): +' + apAdd + ' AP' + (aff ? ' (target Afflicted)' : '') + '.']);
    }
    if (isMelee && isStratOn(u, 'asrg', C)) {
      res.critHit = Math.min(res.critHit || 6, 5);
      res.ch.push(['ok', 'Adrenal Surge (2 CP): Critical Hits on unmodified 5+.']);
    }
    if (isMelee && isStratOn(u, 'ucrn', C)) {
      res.critHit = Math.min(res.critHit || 6, 5);
      res.ch.push(['ok', 'Unbridled Carnage (1 CP): Critical Hits on unmodified 5+.']);
    }
    if (isShoot && (isStratOn(u, 'fof', C) || (factionOf(u, C) === 'ig' && t.fofKey === ek))) {
      if (!ctx._simDryRun) t.fofKey = ek;
      res.ap = (res.ap || 0) + 1;
      res.cs.push(['bad', 'Fields of Fire (2 CP): +1 AP for Astra Militarum ranged attacks.']);
    }
    if (isShoot && isStratOn(u, 'supf', C) && !/Monster|Vehicle/i.test(t.kw || '')) {
      if (!ctx._simDryRun) t.suppressedUntil = C.tNo + 1;
      res.ch.push(['ok', 'Suppression Fire (1 CP): target suffers -1 to Hit until end of opponent\u2019s next turn.']);
    }
    if (u.suppressedUntil != null && C.tNo <= u.suppressedUntil) {
      res.hm = (res.hm || 0) - 1;
      res.ch.push(['bad', 'Suppressed (Suppression Fire): -1 to Hit.']);
    }
    if (isShoot && isStratOn(u, 'pba', C) && dmin <= 9 + 1e-9) {
      res.ap = (res.ap || 0) + 1;
      res.cs.push(['bad', 'Point-Blank Ambush (1 CP): +1 AP within 9".']);
    }
    if (isStratOn(u, 'potw', C)) {
      res.sh = Math.max(res.sh || 0, 1);
      if (R.half && R.half(t)) {
        res.hm = (res.hm || 0) + 1;
        res.ch.push(['ok', 'Prey on the Weak (1 CP): [SUSTAINED HITS 1] & +1 to Hit vs Half-strength target.']);
      } else {
        res.ch.push(['ok', 'Prey on the Weak (1 CP): weapons gain [SUSTAINED HITS 1].']);
      }
    }

    // Defender Stratagem Modifiers
    if (isShoot) {
      var smokedDirect = isStratOn(t, 'smk', C);
      var smokeScreener = !smokedDirect && units.find(function (su) {
        return su.p === t.p && su.status === 'placed' && isStratOn(su, 'smk', C) && isScreenedBySmokeUnit(u, t, su);
      });
      if ((smokedDirect || smokeScreener) && !(res.ignoresCover && !res.hasStealth) && !res.cannotHaveCover) {
        res.cv = 1;
        res.ch.push(['bad', smokedDirect
          ? 'Smokescreen (15.10): target veiled in smoke (+Benefit of Cover, -1 BS).'
          : ('Smokescreen (15.10): screened by ' + smokeScreener.label + ' (+Benefit of Cover, -1 BS).')]);
      }
      if (isStratOn(t, 'ris', C)) {
        res.inv = Math.min(res.inv != null ? res.inv : 9, 4);
        res.cs.push(['ok', 'Rotate Ion Shields (1 CP): 4+ Invulnerable Save vs ranged attacks.']);
      }
      if (isStratOn(t, 'dbul', C)) {
        res.inv = Math.min(res.inv != null ? res.inv : 9, 4);
        res.cs.push(['ok', 'Diabolic Bulwark (1 CP): 4+ Invulnerable Save vs ranged attacks.']);
      }
      if (isStratOn(t, 'cof', C)) {
        res.hm = (res.hm || 0) - 1;
        res.hasStealth = true;
        if (!res.cannotHaveCover) res.cv = 1;
        res.ch.push(['bad', 'Cloud of Flies (1 CP): -1 to Hit & Stealth (Benefit of Cover).']);
      }
      if (isStratOn(t, 'amgt', C)) {
        res.dmgMod = (res.dmgMod || 0) - 1;
        res.cs.push(['ok', 'Armoured Might (1 CP): -1 incoming Damage (min 1).']);
      }
    }

    if (isStratOn(t, 'varm', C)) {
      res.ap = Math.max(0, (res.ap || 0) - 1);
      res.cs.push(['ok', 'Void Armour (1 CP): incoming AP worsened by 1.']);
    }
    if (isStratOn(t, 'tsa', C)) {
      res.ap = Math.max(0, (res.ap || 0) - 1);
      res.cs.push(['ok', 'Truesilver Armour (1 CP): incoming AP worsened by 1.']);
    }
    if (isStratOn(t, 'fres', C)) {
      res.dmgMod = (res.dmgMod || 0) - 1;
      res.cs.push(['ok', 'Frenzied Resilience (1 CP): -1 incoming Damage (min 1).']);
    }
    if (isStratOn(t, 'dres', C)) {
      res.dmgMod = (res.dmgMod || 0) - 1;
      res.cs.push(['ok', 'Disgustingly Resilient (2 CP): -1 incoming Damage (min 1).']);
    }
    if (isStratOn(t, 'aan', C)) {
      res.wm = (res.wm || 0) - 1;
      res.cw.push(['bad', "'Ard as Nails (1 CP): -1 to incoming Wound rolls."]);
    }
    if (isStratOn(t, 'qsr', C)) {
      res.hm = (res.hm || 0) - 1;
      res.ch.push(['bad', 'Quicksilver Reactions (1 CP): -1 to incoming Hit rolls.']);
    }

    if (isShoot && isStratOn(u, 'clns_flm', C) && /Torrent/i.test((res.kx || wMod.kw || ''))) {
      res.dw = true;
      res.cw.push(['ok', 'Cleansing Flames (2 CP, Bringers of Flame): Torrent weapons gain [DEVASTATING WOUNDS].']);
    }
    if (isStratOn(t, 'subd_cyst', C)) {
      res.dmgMod = (res.dmgMod || 0) - 1;
      res.cs.push(['ok', 'Subdermal Cysts (2 CP, Crusher Stampede): -1 incoming Damage (min 1).']);
    }
    if (isStratOn(t, 'sac_slough', C)) {
      res.ap = Math.max(0, (res.ap || 0) - 1);
      res.cs.push(['ok', 'Sacrificial Sloughskin (1 CP, Tools of Torment): -1 incoming AP.']);
    }
    return R.clampA ? R.clampA(res, cMod, wMod, lb, res.indMode) : res;
  };

  /* ============================================================================
   * 4. AI COMMAND POINT & STRATAGEM TACTICAL ENGINE (WH.aiStrats)
   * ============================================================================ */

  function expectedSalvoDmgWithFnp(salvoList, target, ctx) {
    var simCtx = Object.assign({}, ctx, { _simDryRun: true, cb: salvoList[0] || null });
    var total = 0;
    for (var i = 0; i < salvoList.length; i++) {
      var item = salvoList[i];
      if (!item || item.tid !== target.id) continue;
      var atk = R.calcAtk(item, simCtx);
      if (!atk || !atk.models || !atk.models.length) continue;
      var raw = R.expA(atk, item.w);
      var isPsy = /\b(?:PSY|Psychic)\b/i.test((atk.kx || item.w.kw || ''));
      var fnpNorm = R.fnpOf ? R.fnpOf(target, false, simCtx, { isPsychic: isPsy }) : null;
      var fnpMw = R.fnpOf ? R.fnpOf(target, true, simCtx, { isPsychic: isPsy }) : null;
      var fnpEff = atk.dw && fnpMw ? (fnpNorm ? Math.min(fnpNorm, fnpMw) : (fnpMw + 1)) : fnpNorm;
      if (fnpEff && fnpEff >= 2 && fnpEff <= 6) raw *= (fnpEff - 1) / 6;
      total += raw;
    }
    return total;
  }

  function collectSalvoChain(cb, qa) {
    var list = [];
    if (cb) list.push(cb);
    var cur = qa;
    var guard = 0;
    while (cur && guard++ < 16) {
      list.push(cur);
      cur = cur.nx || null;
    }
    return list;
  }

  function hasImminentMeleeBrawl(pIdx, ctx) {
    var units = (ctx && ctx.units) || [];
    var phase = (ctx && ctx.phase) || '';
    if (ctx.ap === pIdx) return false; // On AI's own turn, it regenerates 1 CP next Command phase anyway
    if (phase !== 'Charge' && phase !== 'Fight') return false;
    var myHammers = units.filter(function (u) {
      return u.p === pIdx && u.status === 'placed' && !u.fought && !u.bs && (u.cost >= 105) && R.hasM && R.hasM(u, ctx);
    });
    if (!myHammers.length) return false;
    var enemyThreats = units.filter(function (e) {
      return e.p !== pIdx && e.status === 'placed' && !e.fought && (e.cost >= 90) && R.hasM && R.hasM(e, ctx);
    });
    return myHammers.some(function (mu) {
      return enemyThreats.some(function (eu) { return R.edU && R.edU(mu, eu, ctx) <= 10.5; });
    });
  }

  function aiCanAffordCp(cost, priority, ctx) {
    var cpNow = ((ctx && ctx.cp) && ctx.cp[1]) || 0;
    if (cost <= 0) return true;
    if (cpNow < cost) return false;
    if (priority === 'critical') return true;
    var reserve = hasImminentMeleeBrawl(1, ctx) ? 2 : (priority === 'opportunistic' ? 1 : 0);
    return cpNow >= cost + reserve;
  }

  // A) Combat Modal Open (st === 0): AI Defensive & Offensive Combat Stratagems
  function onCombatModalOpen(cb, qa, state, ctx, actions) {
    if (!state || !state.ai || !cb || cb.ow || (cb.res && cb.res.st > 0)) return false;
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var attacker = units.find(function (z) { return z.id === cb.uid; });
    var target = units.find(function (z) { return z.id === cb.tid; });
    if (!attacker || !target) return false;

    var salvo = collectSalvoChain(cb, qa);
    var ctxCb = Object.assign({}, ctx, { cb: cb });
    var didAct = false;

    // 1. AI is Defender (target.p === 1)
    if (target.p === 1) {
      var baseDmg = expectedSalvoDmgWithFnp(salvo, target, ctxCb);
      if (baseDmg >= 0.65) {
        var defCandidates = listCombatStratsForUnit(target, 'def', cb.kind, attacker, state, ctxCb)
          .filter(function (e) { return e.ok; });

        // Also check friendly screening SMOKE unit in front of target (15.10 clause 2)
        if (cb.kind === 'shoot' && !isStratOn(target, 'smk', ctxCb)) {
          units.forEach(function (su) {
            if (su.p === 1 && su.id !== target.id && su.status === 'placed' && hasSmokeKw(su) &&
                !isStratOn(su, 'smk', ctxCb) && isScreenedBySmokeUnit(attacker, target, su)) {
              listCombatStratsForUnit(su, 'def', 'shoot', attacker, state, ctxCb)
                .filter(function (e) { return e.def.code === 'smk' && e.ok; })
                .forEach(function (e) { defCandidates.push(e); });
            }
          });
        }

        var remW = Math.max(1, unitRemWounds(target));
        var ppw = ptsPerWound(target);
        var onObj = isUnitOnObj(target, ctxCb);
        var bestDef = null;

        defCandidates.forEach(function (entry) {
          var ek = eKeyOf(ctxCb);
          var uRef = entry.unit;
          var prevGg = uRef.gg;
          var prevMap = uRef.activeStrats;
          if (entry.def.code === 'gg') {
            uRef.gg = true;
          } else {
            var tmp = Object.assign({}, prevMap || {});
            tmp[ek] = Object.assign({}, (prevMap && prevMap[ek]) || {});
            tmp[ek][entry.def.code] = { sim: true };
            uRef.activeStrats = tmp;
          }
          var afterDmg = expectedSalvoDmgWithFnp(salvo, target, ctxCb);
          uRef.gg = prevGg;
          uRef.activeStrats = prevMap;

          var savedW = Math.max(0, baseDmg - afterDmg);
          if (savedW <= 0.15) return;
          var preventsKill = baseDmg >= remW * 0.85 && afterDmg < remW * 0.78;
          var scorePts = savedW * ppw * (onObj ? 1.25 : 1.0) + (preventsKill ? 25 : 0);
          var prio = (entry.cost === 0 || preventsKill || scorePts >= 42) ? 'critical'
            : (scorePts >= 24 ? 'high' : 'opportunistic');
          if (!aiCanAffordCp(entry.cost, prio, ctxCb)) return;
          var minReq = entry.cost === 0 ? 4 : (17 * entry.cost);
          if (scorePts >= minReq && (!bestDef || (scorePts / Math.max(0.5, entry.cost)) > bestDef.eff)) {
            bestDef = { entry: entry, eff: scorePts / Math.max(0.5, entry.cost), savedW: savedW };
          }
        });

        if (bestDef) {
          didAct = activateCombatStrat(bestDef.entry, state, ctxCb, actions, true) || didAct;
        }
      }
    }

    // 2. AI is Attacker (attacker.p === 1)
    if (attacker.p === 1) {
      var atkCandidates = listCombatStratsForUnit(attacker, 'atk', cb.kind, target, state, ctxCb)
        .filter(function (e) { return e.ok; });
      if (atkCandidates.length) {
        var baseOutDmg = expectedSalvoDmgWithFnp(salvo, target, ctxCb);
        var tRemW = Math.max(1, unitRemWounds(target));
        var tPpw = ptsPerWound(target);
        var tOnObj = isUnitOnObj(target, ctxCb);
        var bestAtk = null;

        atkCandidates.forEach(function (entry) {
          var code = entry.def.code;
          var scorePts = 0;

          if (code === 'ec') {
            // Epic Challenge: high value when target has an attached Character Leader!
            if (target.ldr && (target.models || []).some(function (m) { return m.ld; }) && baseOutDmg >= 2.0) {
              scorePts = 32;
            }
          } else {
            var ek = eKeyOf(ctxCb);
            var prevMap = attacker.activeStrats;
            var tmp = Object.assign({}, prevMap || {});
            tmp[ek] = Object.assign({}, (prevMap && prevMap[ek]) || {});
            tmp[ek][code] = { sim: true };
            attacker.activeStrats = tmp;
            var afterOut = expectedSalvoDmgWithFnp(salvo, target, ctxCb);
            attacker.activeStrats = prevMap;

            var gainW = Math.max(0, afterOut - baseOutDmg);
            var securesKill = baseOutDmg < tRemW && afterOut >= tRemW * 0.95;
            scorePts = gainW * tPpw * (tOnObj ? 1.25 : 1.0) + (securesKill ? 22 : 0);
            if (code === 'supf' && !/Monster|Vehicle/i.test(target.kw || '') && (target.cost || 0) >= 110) {
              scorePts += 16;
            }
            if (code === 'fof') {
              // Fields of Fire buffs other friendly IG shooters too
              var otherIgShooters = units.filter(function (z) {
                return z.p === 1 && z.id !== attacker.id && z.status === 'placed' && !z.selectedToShoot && !(z.shot && z.shot.length);
              }).length;
              scorePts += otherIgShooters * 9;
            }
          }

          if (scorePts <= 0) return;
          var prio = (entry.cost === 0 || scorePts >= 42) ? 'high' : 'opportunistic';
          if (!aiCanAffordCp(entry.cost, prio, ctxCb)) return;
          var minReq = entry.cost === 0 ? 5 : (19 * entry.cost);
          if (scorePts >= minReq && (!bestAtk || (scorePts / Math.max(0.5, entry.cost)) > bestAtk.eff)) {
            bestAtk = { entry: entry, eff: scorePts / Math.max(0.5, entry.cost) };
          }
        });

        if (bestAtk) {
          didAct = activateCombatStrat(bestAtk.entry, state, ctxCb, actions, true) || didAct;
        }
      }
    }

    return didAct;
  }

  // B) Mid-Combat AI Command Re-Roll (15.02) inside rollStep
  function maybeAiRerollStep(stageJustRolled, resObj, c, a, w, logArr, state, ctx, actions) {
    if (!state || !state.ai || !resObj || !c || !a || !w) return resObj;
    var pOwner = stageJustRolled === 3 ? (1 - c.by) : c.by;
    if (pOwner !== 1) return resObj; // Only AI (Player B)

    var uid = stageJustRolled === 3 ? c.tid : c.uid;
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var u = units.find(function (z) { return z.id === uid; });
    var tgt = units.find(function (z) { return z.id === c.tid; });
    if (!u || u.bs) return resObj;

    var cost = R.stratCost11e ? R.stratCost11e(1, uid, 1, ctx, 'rr') : 1;
    if (R.canS && !R.canS(1, 'rr', uid, ctx)) return resObj;
    var avgDmg = Math.max(1, R.avg(w.D) + (a.dm ? 1 : 0) + (a.dmgMod || 0));

    // Stage 1: Hit roll (or random Attacks roll) on single/low-shot high-damage guns/melee
    if (stageJustRolled === 1 && !a.ow && !a.indBlind && !a.tor) {
      if ((resObj.total || 0) <= 4 && avgDmg >= 3.5) {
        var effBS = a.effBS != null ? a.effBS : ((w.k || 4) + (a.trueCv || 0));
        var hitNeed = Math.min(6, Math.max(2, effBS - (a.hm || 0)));
        var failIdx = (resObj.hr || []).findIndex(function (x) { return !x.ok && !x.rr; });
        if (failIdx >= 0 && hitNeed <= 4 && aiCanAffordCp(cost, avgDmg >= 5 ? 'high' : 'opportunistic', ctx)) {
          var oldH = resObj.hr[failIdx].v;
          var newH = R.r6();
          var okH = R.hitOk(newH, a, w);
          resObj.hr = resObj.hr.map(function (x, j) { return j === failIdx ? Object.assign({}, x, { v: newH, ok: okH, rr: true }) : x; });
          recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
          var msgH = '\u26a1 AI Command Re-Roll (' + cost + ' CP): Hit die ' + oldH + ' \u2192 ' + newH + (okH ? ' (Hit!)' : ' (Miss)');
          logArr.push(msgH);
          if (actions && actions.say) actions.say('Player B (AI) ' + msgH);
        }
      }
      return resObj;
    }

    // Stage 2: Wound roll on high-damage attacks
    if (stageJustRolled === 2) {
      var wndNeed = a.anti > 0 ? Math.min(a.anti, Math.max(2, a.wn[0] - (a.wm || 0))) : Math.min(6, Math.max(2, a.wn[0] - (a.wm || 0)));
      var failWIdx = (resObj.wr || []).findIndex(function (x) { return !x.ok && !x.rr; });
      if (failWIdx >= 0 && (resObj.wr || []).length <= 4 && avgDmg >= 3.5 && wndNeed <= 4 &&
          aiCanAffordCp(cost, avgDmg >= 5 ? 'high' : 'opportunistic', ctx)) {
        var oldW = resObj.wr[failWIdx].v;
        var newW = R.r6();
        var okW = R.wndOk(newW, a);
        resObj.wr = resObj.wr.map(function (x, j) { return j === failWIdx ? Object.assign({}, x, { v: newW, ok: okW, rr: true }) : x; });
        recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
        var msgW = '\u26a1 AI Command Re-Roll (' + cost + ' CP): Wound die ' + oldW + ' \u2192 ' + newW + (okW ? ' (Wound!)' : ' (Fail)');
        logArr.push(msgW);
        if (actions && actions.say) actions.say('Player B (AI) ' + msgW);
      }
      return resObj;
    }

    // Stage 3: Save roll (AI Defender saving against high-damage hit!)
    if (stageJustRolled === 3) {
      var saveNeed = a.sn || 7;
      var failSIdx = (resObj.sr || []).findIndex(function (x) { return !x.ok && !x.rr; });
      var ppwDef = ptsPerWound(u);
      var saveValPts = ((7 - Math.min(6, saveNeed)) / 6) * Math.min(unitRemWounds(u), avgDmg) * ppwDef;
      if (failSIdx >= 0 && saveNeed <= 5 && (avgDmg >= 3 || saveValPts >= 18) &&
          aiCanAffordCp(cost, (avgDmg >= 4 || saveValPts >= 28) ? 'critical' : 'high', ctx)) {
        var oldS = resObj.sr[failSIdx].v;
        var newS = R.r6();
        var updSr = resObj.sr.map(function (x, j) { return j === failSIdx ? Object.assign({}, x, { v: newS, rr: true }) : x; });
        resObj.sr = R.seq(updSr, a);
        var nowSaved = resObj.sr[failSIdx].ok;
        recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
        var msgS = '\u26a1 AI Command Re-Roll (' + cost + ' CP): Save die ' + oldS + ' \u2192 ' + newS + (nowSaved ? ' (Saved!)' : ' (Failed)');
        logArr.push(msgS);
        if (actions && actions.say) actions.say('Player B (AI) ' + msgS);
      }
      return resObj;
    }

    // Stage 4: Variable D6 Damage roll OR lethal failed Hazard roll
    if (stageJustRolled === 4) {
      // Check lethal/3-MW failed Hazard roll first
      var hz = resObj.hz;
      if (hz && !hz.rr && hz.fails > 0 && hz.mw >= 3 && aiCanAffordCp(cost, 'high', ctx)) {
        var rolls = (hz.rolls || [hz.v]).slice();
        var fHzIdx = rolls.findIndex(function (v) { return v <= (hz.t || 2); });
        if (fHzIdx >= 0) {
          var oldHz = rolls[fHzIdx];
          var newHz = R.r6();
          rolls[fHzIdx] = newHz;
          var perF = Math.max(1, Math.round(hz.mw / Math.max(1, hz.fails)));
          var nextFails = rolls.filter(function (v) { return v <= (hz.t || 2); }).length;
          resObj.hz = Object.assign({}, hz, { v: rolls[0], rolls: rolls, fails: nextFails, mw: nextFails * perF, rr: true });
          recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
          var msgHz = '\u26a1 AI Command Re-Roll (' + cost + ' CP): Hazard die ' + oldHz + ' \u2192 ' + newHz;
          logArr.push(msgHz);
          if (actions && actions.say) actions.say('Player B (AI) ' + msgHz);
          return resObj;
        }
      }

      // Check low variable Damage roll (e.g. rolled 1 or 2 on D6 / D6+X when target still has more wounds left)
      if (/D6/i.test(String(w.D)) && (resObj.dmg || []).length > 0 && tgt) {
        var tW = unitRemWounds(tgt);
        var curSum = resObj.dmg.reduce(function (s, v) { return s + v; }, 0) + (resObj.mw || 0);
        var minBonus = /\+(\d+)/.exec(String(w.D)) ? +(/\+(\d+)/.exec(String(w.D))[1]) : 0;
        var lowIdx = resObj.dmg.findIndex(function (v) { return v <= minBonus + 2; });
        if (lowIdx >= 0 && curSum < tW && aiCanAffordCp(cost, 'opportunistic', ctx)) {
          var oldD = resObj.dmg[lowIdx];
          var failedSaves = (resObj.sr || []).filter(function (x) { return !x.ok; });
          var newD = Math.max(1, R.rx(w.D).t + (a.dm ? 1 : 0) + (a.dmgMod || 0) + ((failedSaves[lowIdx] && failedSaves[lowIdx].mt) || 0));
          resObj.dmg = resObj.dmg.map(function (v, j) { return j === lowIdx ? newD : v; });
          resObj.dr = (resObj.dr || []).concat([lowIdx]);
          recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
          var msgD = '\u26a1 AI Command Re-Roll (' + cost + ' CP): Damage roll ' + oldD + ' \u2192 ' + newD;
          logArr.push(msgD);
          if (actions && actions.say) actions.say('Player B (AI) ' + msgD);
        }
      }
    }

    return resObj;
  }

  // C) Command Phase: AI Insane Bravery (15.04) & Battle-shock Command Re-Roll (15.02)
  function tryAiInsaneBravery(u, state, ctx, actions) {
    if (!state || !state.ai || !u || u.p !== 1 || u.bs || u.tested) return null;
    var side = sideOf(1, ctx);
    if (side.insaneBraveryUsed) return null;
    var bt = (ctx && ctx.bt) || { round: 1 };
    if (bt.round < 2) return null; // Save once/battle Insane Bravery for scoring rounds!

    var cost = R.stratCost11e ? R.stratCost11e(1, u.id, 1, ctx, 'ib') : 1;
    if (R.canS && !R.canS(1, 'ib', u.id, ctx, true)) return null;
    var onObj = isUnitOnObj(u, ctx);
    if (!onObj && (u.cost || 0) < 180) return null;
    if (!aiCanAffordCp(cost, onObj ? 'critical' : 'high', ctx)) return null;

    side.insaneBraveryUsed = true;
    if (actions && actions.upd) actions.upd(1, function (x) { return Object.assign({}, x, { insaneBraveryUsed: true }); });
    var trRec = { a: 6, b: 6, c: null, dice: [6, 6], mod: 0, tot: 12, pass: true, insaneBravery: true };
    if (actions && actions.patchU) {
      actions.patchU(u.id, function (x) { return Object.assign({}, x, { tested: true, bs: false, tr: trRec }); });
    }
    recordStratSpend(1, 'ib', u, cost, state, ctx, actions);
    if (actions && actions.say) {
      actions.say('Player B (AI) spends ' + cost + ' CP: Insane Bravery (15.04) \u2014 ' + u.label + ' automatically passes Battle-shock!');
    }
    return trRec;
  }

  function tryAiBattleshockReroll(u, trRec, state, ctx, actions) {
    if (!state || !state.ai || !u || u.p !== 1 || !trRec || trRec.pass || trRec.rr) return trRec;
    var cost = R.stratCost11e ? R.stratCost11e(1, u.id, 1, ctx, 'rr') : 1;
    if (R.canS && !R.canS(1, 'rr', u.id, ctx, true)) return trRec;
    var onObj = isUnitOnObj(u, ctx);
    if (!onObj && (u.cost || 0) < 160) return trRec;
    if (!aiCanAffordCp(cost, onObj ? 'high' : 'opportunistic', ctx)) return trRec;

    var ld = R.Ldn ? R.Ldn(u, ctx) : 7;
    var dice = (trRec.dice || [trRec.a, trRec.b]).slice();
    var minIdx = 0;
    dice.forEach(function (v, i) { if (v < dice[minIdx]) minIdx = i; });
    var minVal = dice[minIdx];
    // Re-roll only if a 4+ on the re-rolled die is enough to pass (>= 50% chance)
    if (minVal > 2 || (trRec.tot - minVal + 4) < ld) return trRec;

    var newDie = R.r6();
    dice[minIdx] = newDie;
    var newTot = dice.reduce(function (s, v) { return s + v; }, 0) + (trRec.mod || 0);
    var newPass = newTot >= ld;
    var nextTr = {
      a: dice[0], b: dice[1], c: dice.length >= 3 ? dice[2] : null,
      dice: dice, mod: trRec.mod || 0, tot: newTot, rr: true, pass: newPass
    };
    if (actions && actions.patchU) {
      actions.patchU(u.id, function (x) { return Object.assign({}, x, { tr: nextTr, bs: !newPass }); });
    }
    recordStratSpend(1, 'rr', u, cost, state, ctx, actions);
    if (actions && actions.say) {
      actions.say('Player B (AI) spends ' + cost + ' CP: Command Re-Roll on ' + u.label + ' Battle-shock die (' + minVal + ' \u2192 ' + newDie + ', total ' + newTot + ': ' + (newPass ? 'PASSED!' : 'failed') + ').');
    }
    return nextTr;
  }

  // D) End of Opponent's Movement Phase: AI Rapid Ingress (15.07) & Fire Overwatch (15.08)
  function tryEndOfOpponentMovement(state, ctx, actions) {
    if (!state || !state.ai || (ctx.ap !== 0)) return false;
    var G = geo();
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var bt = (ctx && ctx.bt) || { round: 1 };
    var terrain = (ctx && ctx.terrain) || { obj: [] };
    var board = (ctx && ctx.board) || { W: 44, H: 44 };

    // 1. Rapid Ingress (15.07, 1 CP, Round 2+)
    if (bt.round >= 2 && (!R.canS || R.canS(1, 'ri', null, ctx, true))) {
      var resCands = units.filter(function (u) {
        return u.p === 1 && u.status === 'reserves' && !/Aircraft/i.test(u.kw || '') && (u.models && u.models.length);
      }).sort(function (a, b) {
        var aM = (R.hasM && R.hasM(a, ctx) ? 40 : 0) + (R.hasDeepStrike11e && R.hasDeepStrike11e(a, ctx) ? 30 : 0) + (a.cost || 0);
        var bM = (R.hasM && R.hasM(b, ctx) ? 40 : 0) + (R.hasDeepStrike11e && R.hasDeepStrike11e(b, ctx) ? 30 : 0) + (b.cost || 0);
        return bM - aM;
      });

      var riUnit = resCands[0];
      if (riUnit) {
        var riCost = R.stratCost11e ? R.stratCost11e(1, riUnit.id, 1, ctx, 'ri') : 1;
        if (aiCanAffordCp(riCost, (riUnit.cost >= 130 || bt.round === 3) ? 'high' : 'opportunistic', ctx)) {
          var enemies = units.filter(function (e) { return e.p === 0 && e.status === 'placed' && (e.models || []).length; });
          var anchor = enemies.length
            ? G.cen(enemies.slice().sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0])
            : ((terrain.obj && terrain.obj[0]) || { x: board.W / 2, y: board.H / 2 });
          var layout = G.autoLayout && G.autoLayout(
            null, 1, riUnit.models.length, ctx.all || [],
            {
              rect: [0, 0, board.W, board.H],
              pm: function (q) { return !R.resOk(q.x, q.y, riUnit, ctx); },
              ok: function (pts) { return !R.formationResOk11e || R.formationResOk11e(pts, riUnit, ctx); }
            },
            riUnit.models[0].r, riUnit.kw, anchor, riUnit.models[0], board, terrain
          );
          if (layout && actions && typeof actions.arrive === 'function') {
            recordStratSpend(1, 'ri', riUnit, riCost, state, ctx, actions);
            var placedMs = riUnit.models.map(function (m, i) { return Object.assign({}, m, { placed: true, x: layout[i].x, y: layout[i].y }); });
            actions.arrive(riUnit, placedMs);
            if (actions.say) {
              actions.say('\u26a1 AI Reactive Stratagem (' + riCost + ' CP): Rapid Ingress (15.07) \u2014 ' + riUnit.label + ' deploys from Reserves at the end of your Movement phase!');
            }
          }
        }
      }
    }

    // 2. Fire Overwatch (15.08, 1 CP) — Returns true if Combat Modal opened so nextPhase pauses!
    if (!R.canS || R.canS(1, 'ow', null, ctx)) {
      var p0Targets = units.filter(function (e) {
        return e.p === 0 && e.status === 'placed' && (e.models || []).length && !(R.eng && R.eng(e, ctx));
      });
      var aiShooters = units.filter(function (u) {
        return u.p === 1 && u.status === 'placed' && (u.models || []).length &&
          !/Titanic/i.test(u.kw || '') && !u.bs && !(R.eng && R.eng(u, ctx)) &&
          (!R.canS || R.canS(1, 'ow', u.id, ctx));
      });

      var bestOw = null;
      aiShooters.forEach(function (sh) {
        var owCost = R.stratCost11e ? R.stratCost11e(1, sh.id, 1, ctx, 'ow') : 1;

        p0Targets.forEach(function (tgt) {
          var owChain = typeof R.buildOverwatchChain11e === 'function'
            ? R.buildOverwatchChain11e(sh, tgt, ctx)
            : [];
          if (!owChain.length) return;
          var expW = expectedSalvoDmgWithFnp(owChain, tgt, ctx);
          var tRem = Math.max(1, unitRemWounds(tgt));
          var movedClose = !!(tgt.mv && tgt.mv.moved);
          var onObj = isUnitOnObj(tgt, ctx);
          var scorePts = expW * ptsPerWound(tgt) * (movedClose ? 1.15 : 0.9) * (onObj ? 1.2 : 1.0) + (expW >= tRem * 0.9 ? 18 : 0);

          var prio = (owCost === 0 || expW >= 2.5 || scorePts >= 32) ? 'high' : 'opportunistic';
          if (!aiCanAffordCp(owCost, prio, ctx)) return;
          var minPts = owCost === 0 ? 8 : 20;
          if ((scorePts >= minPts || expW >= 1.8) && (!bestOw || scorePts > bestOw.scorePts)) {
            bestOw = { shooter: sh, target: tgt, chain: owChain, cost: owCost, scorePts: scorePts, expW: expW };
          }
        });
      });

      if (bestOw && actions && actions.setCb) {
        var banner = '\u26a1 AI Reactive Stratagem (' + bestOw.cost + ' CP): Fire Overwatch (15.08) \u2014 ' +
          bestOw.shooter.label + ' fires ' + bestOw.chain.length + ' weapon' + (bestOw.chain.length > 1 ? 's' : '') +
          ' (Snap Shots) at ' + bestOw.target.label + '!';
        var chained = R.chain(bestOw.chain);
        chained[0] = Object.assign({}, chained[0], { aiNotes: [banner] });
        if (actions.say) actions.say(banner);
        if (actions.setQa) actions.setQa(chained[1] || null);
        actions.setCb(chained[0]);
        return true; // Pause nextPhase until Overwatch resolves!
      }
    }

    return false;
  }

  // E) End of Opponent's Charge Phase: AI Heroic Intervention (15.11, 1 CP / 2 CP)
  function tryEndOfOpponentCharge(state, ctx, actions) {
    if (!state || !state.ai || ctx.ap !== 0) return false;
    if (R.canS && !R.canS(1, 'hi', null, ctx)) return false;

    var units = (ctx && ctx.units) || (state && state.units) || [];
    var candidates = units.filter(function (u) {
      if (u.p !== 1 || u.status !== 'placed' || !(u.models || []).length || u.bs) return false;
      if (/Vehicle/i.test(u.kw || '') && !/Character|Walker/i.test(u.kw || '')) return false;
      if (/Aircraft/i.test(u.kw || '') || (R.eng && R.eng(u, ctx))) return false;
      if (!R.hasM || !R.hasM(u, ctx)) return false;
      return !R.canS || R.canS(1, 'hi', u.id, ctx);
    });

    var bestHi = null;
    candidates.forEach(function (u) {
      ['leap', 'fray'].forEach(function (mode) {
        var baseCost = mode === 'fray' ? 2 : 1;
        var hiCost = R.stratCost11e ? R.stratCost11e(1, u.id, baseCost, ctx, 'hi') : baseCost;
        if (!aiCanAffordCp(hiCost, mode === 'leap' ? 'high' : 'opportunistic', ctx)) return;

        var maxRange = mode === 'fray' ? 5.5 : 7.5; // High probability 2D6 range!
        var eligTargets = units.filter(function (e) {
          if (e.p !== 0 || e.status !== 'placed' || !(e.models || []).length) return false;
          if (/Aircraft/i.test(e.kw || '') && !/Fly/i.test(u.kw || '')) return false;
          if (mode === 'leap' && !e.chg) return false;
          var d = R.edU ? R.edU(u, e, ctx) : 99;
          return d <= maxRange + 1e-6;
        });
        if (!eligTargets.length) return;

        var mWs = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'm' && R.usable(w); });
        var roughMeleeOutput = mWs.reduce(function (s, w) {
          return s + (u.models.length * R.avg(w.A) * 0.5 * 0.5 * R.avg(w.D));
        }, 0);
        if (roughMeleeOutput < 2.2 && (u.cost || 0) < 95) return;

        eligTargets.forEach(function (tgt) {
          var d = R.edU ? R.edU(u, tgt, ctx) : 7;
          var score = roughMeleeOutput * ptsPerWound(tgt) - d * 2.5 - hiCost * 10;
          if (score >= 14 && (!bestHi || score > bestHi.score)) {
            bestHi = { unit: u, target: tgt, mode: mode, cost: hiCost, dist: d, score: score };
          }
        });
      });
    });

    if (!bestHi || !actions || !actions.setCg) return false;

    recordStratSpend(1, 'hi', bestHi.unit, bestHi.cost, state, ctx, actions);
    var modeName = bestHi.mode === 'fray' ? 'Into the Fray (max 6")' : 'Leap to Defend';
    if (actions.say) {
      actions.say('\u26a1 AI Reactive Stratagem (' + bestHi.cost + ' CP): Heroic Intervention (' + modeName + ') \u2014 ' +
        bestHi.unit.label + ' counter-charges ' + bestHi.target.label + ' (' + bestHi.dist.toFixed(1) + '")!');
    }
    actions.setCg({
      uid: bestHi.unit.id,
      p: 1,
      tids: [bestHi.target.id],
      tid: bestHi.target.id,
      d: bestHi.dist,
      e: 0,
      heroicMode: bestHi.mode,
      res: null
    });
    return true; // Pause nextPhase so Charge Modal resolves!
  }

  // F) Opponent's Fight Phase: AI Counter-Offensive Interrupt (15.12, 2 CP)
  function tryAiCounterOffensiveInterrupt(state, ctx, actions) {
    if (!state || !state.ai || state.step !== 'battle' || state.over) return false;
    if ((state.phase || ctx.phase) !== 'Fight' || ctx.ap !== 0 || state.lf !== 0) return false;
    if (state.cb || state.al || state.cn || state.ex || state.fx) return false;

    var units = (ctx && ctx.units) || (state && state.units) || [];
    if (units.some(function (z) { return z.cof && !z.fought; })) return false;
    if (R.canS && !R.canS(1, 'co', null, ctx)) return false;

    // Only interrupt when Player A STILL has another unfought Fights First unit about to swing!
    var p0RemainingFF = units.filter(function (e) {
      return e.p === 0 && e.status === 'placed' && !e.fought && (R.fst && R.fst(e, ctx)) &&
        R.hasM && R.hasM(e, ctx) && R.engU && R.engU(e, ctx).length > 0;
    });
    if (!p0RemainingFF.length) return false;

    var aiEligible = units.filter(function (u) {
      if (u.p !== 1 || u.status !== 'placed' || u.fought || u.bs) return false;
      if (R.fst && R.fst(u, ctx)) return false; // Already Fights First; will alternate naturally!
      if (!R.hasM || !R.hasM(u, ctx) || !R.engU || !R.engU(u, ctx).length) return false;
      return !R.canS || R.canS(1, 'co', u.id, ctx);
    });

    var bestCo = null;
    aiEligible.forEach(function (u) {
      var cost = R.stratCost11e ? R.stratCost11e(1, u.id, 2, ctx, 'co') : 2;
      if (!aiCanAffordCp(cost, 'critical', ctx)) return;
      var threatenedByFF = p0RemainingFF.some(function (e) {
        return (R.engU(e, ctx) || []).some(function (t) { return t.id === u.id; });
      });
      var mWs = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'm' && R.usable(w); });
      var roughDmg = mWs.reduce(function (s, w) { return s + u.models.length * R.avg(w.A) * 0.5 * R.avg(w.D); }, 0);
      var val = (u.cost || 0) + roughDmg * 14 + (threatenedByFF ? 45 : 0);
      if ((val >= 135 || (threatenedByFF && (u.cost || 0) >= 90)) && (!bestCo || val > bestCo.val)) {
        bestCo = { unit: u, cost: cost, val: val };
      }
    });

    if (!bestCo || !actions || !actions.useCounterOffensive) return false;
    actions.useCounterOffensive(1, bestCo.unit, bestCo.cost);
    return true;
  }

  // G) AI Charge Command Re-Roll (15.02) & Post-Charge Crushing Impact (15.06)
  function shouldAiRerollCharge(u, needDist, shPen, mbBonus, state, ctx) {
    if (!state || !state.ai || !u || u.p !== 1 || u.bs) return false;
    var cost = R.stratCost11e ? R.stratCost11e(1, u.id, 1, ctx, 'rr') : 1;
    if (R.canS && !R.canS(1, 'rr', u.id, ctx)) return false;
    var req2d6 = Math.max(2, Math.ceil(needDist + (shPen || 0) - (mbBonus || 0)));
    var maxAccept = (cost === 0 || (u.cost || 0) >= 140) ? 9 : 8;
    if (req2d6 > maxAccept) return false;
    return aiCanAffordCp(cost, (u.cost || 0) >= 130 ? 'high' : 'opportunistic', ctx);
  }

  function tryAiCrushingImpact(u, state, ctx, actions) {
    if (!state || !state.ai || !u || u.p !== 1 || u.status !== 'placed' || u.bs || !u.chg) return false;
    if (!/Monster|Vehicle/i.test(u.kw || '')) return false;
    var cost = R.stratCost11e ? R.stratCost11e(1, u.id, 1, ctx, 'ci') : 1;
    if (R.canS && !R.canS(1, 'ci', u.id, ctx)) return false;
    if (unitRemWounds(u) <= 2) return false; // Avoid self-destructing on 1s!
    if (!aiCanAffordCp(cost, cost === 0 ? 'high' : 'opportunistic', ctx)) return false;

    var engaged = R.engU ? R.engU(u, ctx) : [];
    if (!engaged.length) return false;
    var bestTgt = engaged.slice().sort(function (a, b) {
      return ptsPerWound(b) - ptsPerWound(a);
    })[0];
    var tVal = R.Tn ? R.Tn(u, ctx) : 8;
    var expMw = Math.min(6, tVal / 3);
    if (cost > 0 && expMw * ptsPerWound(bestTgt) < 16 && unitRemWounds(bestTgt) > 3) return false;

    if (actions && typeof actions.runCrush === 'function') {
      actions.runCrush(u, bestTgt);
      return true;
    }
    return false;
  }

  // H) Wrap WH.ai.aiStep for Proactive AI Turn Stratagems (Command Heals & Shooting Explosives 15.05)
  function installAiStepWrapper() {
    var AI = WH.ai;
    if (!AI || typeof AI.aiStep !== 'function' || AI._cpStratsWrapped) return;
    AI._cpStratsWrapped = true;
    var origAiStep = AI.aiStep;

    AI.aiStep = function (C, A) {
      if (C && A && C.ap === 1 && !C.over) {
        var side1 = sideOf(1, C);

        // 1. Command Phase: Automated Repair Drones (T'au) & Vigil Unending (Custodes)
        if (C.phase === 'Command') {
          var cp1 = (C.cp && C.cp[1]) || 0;
          if (cp1 >= 2 && side1.f === 'tau' && hasDetSide(side1, 'Experimental Prototype Cadre') && !side1._dronesTurn && A.dronesAct) {
            var hurtSuit = (C.units || []).filter(function (x) {
              return x.p === 1 && x.status === 'placed' && /Vehicle|Battlesuit/i.test(x.kw || '') &&
                (unitMaxWounds(x) - unitRemWounds(x)) >= 3;
            }).sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
            if (hurtSuit) {
              side1._dronesTurn = C.tNo;
              var healed = A.dronesAct(hurtSuit);
              if (A.aiR) {
                A.aiR('Command \u2014 AI Stratagem (1 CP)', [
                  'Automated Repair Drones on ' + hurtSuit.label + ': repaired ' + healed + ' wound(s).'
                ], []);
                return;
              }
            }
          }
          if (cp1 >= 2 && side1.f === 'custodes' && A.vigilAct) {
            var depCust = (C.units || []).find(function (x) {
              var bgStart = (x.n || 1) - (x.ln || 0);
              var bgAlive = (x.models || []).filter(function (m) { return !m.ld; }).length;
              return x.p === 1 && x.status === 'placed' && !x.vu && bgAlive < bgStart &&
                /^(Custodian Guard|Sentinel Guard|Custodian Wardens|Allarus Custodians)$/.test(x.name || '');
            });
            if (depCust) {
              var rev = A.vigilAct(depCust);
              if (rev && A.aiR) {
                A.aiR('Command \u2014 AI Stratagem (1 CP)', [
                  'Vigil Unending on ' + depCust.label + ': 1 destroyed Custodian model returns to battle!'
                ], []);
                return;
              }
            }
          }
        }

        // 2. Shooting Phase: Proactive Explosives (15.05, 1 CP, 8", 6D6 4+ = 1 MW)
        if (C.phase === 'Shooting' && A.runExplosives && (!R.canS || R.canS(1, 'exp', null, C))) {
          var G = geo();
          var throwers = (C.units || []).filter(function (u) {
            return u.p === 1 && u.status === 'placed' && (u.models || []).length &&
              hasExplosivesKw(u) && !u.bs && !u.selectedToShoot && !(u.shot && u.shot.length) && !u.cl && !u.plundered &&
              !(u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back')) &&
              !(R.eng && R.eng(u, C)) && (!R.canS || R.canS(1, 'exp', u.id, C));
          });
          var p0Uneng = (C.units || []).filter(function (e) {
            return e.p === 0 && e.status === 'placed' && (e.models || []).length && !(R.eng && R.eng(e, C));
          });

          var bestExp = null;
          throwers.forEach(function (u) {
            var expCost = R.stratCost11e ? R.stratCost11e(1, u.id, 1, C, 'exp') : 1;
            if (!aiCanAffordCp(expCost, expCost === 0 ? 'high' : 'opportunistic', C)) return;
            p0Uneng.forEach(function (t) {
              if ((R.edU ? R.edU(u, t, C) : 99) > 8 + 1e-9) return;
              if (G.los && !G.los(u, t, R.tNo(C), C.terrain)) return;
              var ppw = ptsPerWound(t);
              var remW = unitRemWounds(t);
              var expMw = Math.min(remW, 3.0);
              var score = expMw * ppw + (remW <= 3 ? 16 : 0);
              if ((expCost === 0 || score >= 24) && (!bestExp || score > bestExp.score)) {
                bestExp = { u: u, t: t, cost: expCost, score: score };
              }
            });
          });

          if (bestExp) {
            A.runExplosives(bestExp.u, bestExp.t);
            return;
          }
        }
      }

      return origAiStep(C, A);
    };
  }

  /* ============================================================================
   * 5. HUMAN & AI UI ENHANCEMENTS (In-Modal Stratagems, Attacks/Hazard Re-Rolls)
   * ============================================================================ */

  function renderStratButtons(entries, state, ctx, actions, showLocked) {
    if (!entries || !entries.length) return null;
    var ready = entries.filter(function (e) { return e.ok; });
    var locked = showLocked ? entries.filter(function (e) { return !e.ok; }) : [];
    if (!ready.length && !locked.length) return null;

    return html`<div>
      ${ready.map(function (e) {
        return html`<button key=${'cs_' + e.def.code + '_' + e.unit.id}
          className="u sg"
          style=${{ fontWeight: 700, margin: '3px 0' }}
          onClick=${function () { activateCombatStrat(e, state, ctx, actions, false); }}>
          \u26a1 ${e.def.name} (${e.cost} CP) \u2014 <small>${e.def.desc}</small>
        </button>`;
      })}
      ${locked.map(function (e) {
        return html`<button key=${'csl_' + e.def.code + '_' + e.unit.id}
          className="u" disabled=${true}
          style=${{ opacity: 0.55, fontSize: '11.5px', padding: '3px 7px', margin: '2px 0' }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
            <span><b>${e.def.name}</b> (${e.cost} CP)</span>
            <small className="mute">${e.why}</small>
          </div>
        </button>`;
      })}
    </div>`;
  }

  function rerollAttacksDie11e(modelIdx, state, ctx, actions) {
    var c = state.cb, r = c && c.res;
    if (!c || !r || r.st !== 1 || r.atkRr) return;
    var w = c.w, a = R.calcAtk(c, ctx);
    if (!a || !/D/i.test(String(w.A))) return;
    var cost = R.stratCost11e ? R.stratCost11e(c.by, c.uid, 1, ctx, 'rr') : 1;
    var cpArr = (ctx && ctx.cp) || (state && state.cp) || [0, 0];
    if ((cpArr[c.by] || 0) < cost || (R.canS && !R.canS(c.by, 'rr', c.uid, ctx))) return;

    var u = (ctx.units || state.units || []).find(function (z) { return z.id === c.uid; });
    var oldCnt = r.ats[modelIdx];
    var mEntry = a.models[modelIdx] || { b: 0, mt: 0 };
    var newCnt = Math.max(1, R.rx(w.A).t + (mEntry.b || 0));
    var nextAts = r.ats.map(function (v, idx) { return idx === modelIdx ? newCnt : v; });
    var offset = r.ats.slice(0, modelIdx).reduce(function (s, v) { return s + v; }, 0);
    var newSlice = Array.from({ length: newCnt }, function () {
      if (a.tor) return { v: 0, ok: true, rr: true, auto: true, mt: mEntry.mt || 0 };
      var v = R.r6(), rrFlag = false;
      if (((a.r1 && v === 1) || (a.rha && !R.hitOk(v, a, w))) && !a.ow && !a.indBlind) {
        v = R.r6(); rrFlag = true;
      }
      return { v: v, ok: R.hitOk(v, a, w), rr: rrFlag, mt: mEntry.mt || 0 };
    });
    var nextHr = r.hr.slice(0, offset).concat(newSlice, r.hr.slice(offset + oldCnt));
    var nextTotal = nextAts.reduce(function (s, v) { return s + v; }, 0);

    recordStratSpend(c.by, 'rr', u, cost, state, ctx, actions);
    if (actions && actions.setCb) {
      actions.setCb(Object.assign({}, c, {
        res: Object.assign({}, r, {
          ats: nextAts,
          total: nextTotal,
          hr: nextHr,
          atkRr: true,
          log: ['Attacks: ' + nextAts.join(' + ') + ' = ' + nextTotal + ' (Command Re-Roll: ' + oldCnt + ' \u2192 ' + newCnt + ')']
        })
      }));
    }
    if (actions && actions.say) {
      actions.say('Player ' + (c.by ? 'B' : 'A') + ' spends ' + cost + ' CP: Command Re-Roll on Attacks roll (' + oldCnt + ' \u2192 ' + newCnt + ').');
    }
  }

  function rerollHazardDie11e(hzIdx, state, ctx, actions) {
    var c = state.cb, r = c && c.res, hz = r && r.hz;
    if (!c || !r || r.st !== 4 || !hz || hz.rr) return;
    var cost = R.stratCost11e ? R.stratCost11e(c.by, c.uid, 1, ctx, 'rr') : 1;
    var cpArr = (ctx && ctx.cp) || (state && state.cp) || [0, 0];
    if ((cpArr[c.by] || 0) < cost || (R.canS && !R.canS(c.by, 'rr', c.uid, ctx))) return;

    var u = (ctx.units || state.units || []).find(function (z) { return z.id === c.uid; });
    var rolls = (hz.rolls || [hz.v]).slice();
    var oldV = rolls[hzIdx];
    var newV = R.r6();
    rolls[hzIdx] = newV;
    var failThresh = hz.t || 2;
    var allMV = u && /Monster|Vehicle/i.test(u.kw || '') && !/Infantry|Beast|Swarm|Mounted/i.test(u.kw || '');
    var perFail = failThresh > 1 ? (allMV ? 3 : 1) : (hz.mw || 1);
    var fails = rolls.filter(function (v) { return v <= failThresh; }).length;
    var nextHz = Object.assign({}, hz, {
      v: rolls[0], rolls: rolls, fails: fails, mw: fails * perFail, rr: true
    });

    recordStratSpend(c.by, 'rr', u, cost, state, ctx, actions);
    if (actions && actions.setCb) {
      actions.setCb(Object.assign({}, c, { res: Object.assign({}, r, { hz: nextHz }) }));
    }
    if (actions && actions.say) {
      actions.say('Player ' + (c.by ? 'B' : 'A') + ' spends ' + cost + ' CP: Command Re-Roll on Hazard roll (' + oldV + ' \u2192 ' + newV + ').');
    }
  }

  function installModalOverrides() {
    var Modals = WH.ui && WH.ui.modals;
    var Shared = WH.ui && WH.ui.shared;
    if (!Modals || !Shared || Modals._combatStratsInstalled) return;
    Modals._combatStratsInstalled = true;

    var origActiveModal = Modals.activeModal;
    var tag = Shared.tag, badge = Shared.badge, ownerBar = Shared.ownerBar;

    function ro(c, st) { return st === 2 ? 1 - c.by : c.by; }

    function hasDice(c, rs, ctx, a) {
      var st = rs ? rs.st : 0, w = c && c.w;
      if (!a || !w) return false;
      if (st === 0) return true;
      if (st === 1) {
        var h = (rs.hr || []).filter(function (x) { return x.ok; });
        var crit = h.filter(function (x) { return !x.auto && x.v >= (a.critHit || 6); }).length;
        return h.length - (a.lh ? crit : 0) + (a.shd ? (crit > 0 ? 1 : 0) : (a.sh || 0) * crit) > 0;
      }
      if (st === 2) {
        var dw = a.dw ? (rs.wr || []).filter(function (x) { return x.ok && (x.v === 6 || (a.anti && x.v >= a.anti)); }).length : 0;
        var nw = (rs.wr || []).filter(function (x) { return x.ok; }).length + (rs.lh || 0);
        return nw - dw > 0 && (a.sn <= 6 || !!a.mk);
      }
      if (st === 3) return /D/.test(String(w.D)) || !!a.hz;
      return true;
    }

    function stLab(c, st, rs, ctx, ai, a) {
      var w = c && c.w;
      var isAiRoll = ai && ro(c, st) === 1;
      var n = ['hit dice', 'wound dice', 'save dice', 'damage dice'][st] || 'dice';
      if (st === 0 && w && /D/i.test(String(w.A)) && !isAiRoll) {
        if (!rs || !rs.atkRolled) {
          var mCnt = (a && a.models && a.models.length) || 1;
          return '\ud83c\udfb2 Roll ' + w.A + ' Attack Dice (' + mCnt + ' model' + (mCnt > 1 ? 's' : '') + ')';
        }
        return a && a.tor
          ? ('Continue: Roll ' + rs.total + ' Wound Dice (Torrent auto-hits)')
          : ('Continue: Roll ' + rs.total + ' Hit Dice');
      }
      if (!hasDice(c, rs, ctx, a)) return st === 2 && a && a.sn > 6 && !a.mk ? 'Continue (impossible save)' : 'Continue (no dice to roll)';
      if (st === 0 && a && a.tor) return (ai && ro(c, 1) === 1 ? 'AI rolls ' : 'Roll ') + 'wound dice (Torrent auto-hits)';
      if (st === 0) return (isAiRoll ? 'AI rolls ' : 'Roll ') + n;
      if (st === 3) return isAiRoll ? 'Confirm & Continue: AI rolls damage dice' : 'Resolve damage';
      return isAiRoll ? 'Confirm & Continue: AI rolls ' + n : 'Continue: roll your ' + n;
    }

    function renderInModalStratBox(c, attacker, t, state, ctx, actions) {
      var ai = !!state.ai;
      var cpArr = (ctx && ctx.cp) || (state && state.cp) || [0, 0];
      var units = (ctx && ctx.units) || (state && state.units) || [];
      var ctxCb = Object.assign({}, ctx, { cb: c });

      var defHuman = !(ai && t.p === 1);
      var atkHuman = !(ai && attacker.p === 1);

      var defList = defHuman && !c.ow ? listCombatStratsForUnit(t, 'def', c.kind, attacker, state, ctxCb) : [];

      if (defHuman && c.kind === 'shoot' && !c.ow && !isStratOn(t, 'smk', ctxCb)) {
        units.forEach(function (su) {
          if (su.p === t.p && su.id !== t.id && su.status === 'placed' && hasSmokeKw(su) && !isStratOn(su, 'smk', ctxCb) &&
              isScreenedBySmokeUnit(attacker, t, su)) {
            var smkEntries = listCombatStratsForUnit(su, 'def', 'shoot', attacker, state, ctxCb)
              .filter(function (e) { return e.def.code === 'smk'; })
              .map(function (e) {
                return Object.assign({}, e, {
                  def: Object.assign({}, e.def, { name: 'Smokescreen (' + su.label + ' screens ' + t.label + ')' })
                });
              });
            defList = defList.concat(smkEntries);
          }
        });
      }

      var atkList = atkHuman && !c.ow ? listCombatStratsForUnit(attacker, 'atk', c.kind, t, state, ctxCb) : [];
      var canWardensRw = defHuman && t.name === 'Custodian Wardens' && !t.rw && actions.rwAct;

      var atkBadges = activeStratBadgesFor(attacker, ctxCb);
      var defBadges = activeStratBadgesFor(t, ctxCb);

      if (!defList.length && !atkList.length && !canWardensRw && !atkBadges.length && !defBadges.length) return null;

      return html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)', margin: '8px 0' }}>
        <div className="row" style=${{ alignItems: 'center', marginBottom: '4px' }}>
          <b>\u26a1 Command Points &amp; Stratagems (Before Rolling)</b>
          <span>
            <span className="chip y" style=${{ marginRight: '4px', fontWeight: 700 }}>P${attacker.p ? 'B' : 'A'} CP: ${cpArr[attacker.p]}</span>
            ${attacker.p !== t.p ? html`<span className="chip y" style=${{ fontWeight: 700 }}>P${t.p ? 'B' : 'A'} CP: ${cpArr[t.p]}</span>` : null}
          </span>
        </div>

        ${atkBadges.length ? html`<div className="ok sans" style=${{ fontSize: '12px', marginBottom: '3px' }}>
          \u2714 <b>${attacker.label}:</b> ${atkBadges.join(' \u00b7 ')}
        </div>` : null}
        ${defBadges.length ? html`<div className="ok sans" style=${{ fontSize: '12px', marginBottom: '3px' }}>
          \u2714 <b>${t.label}:</b> ${defBadges.join(' \u00b7 ')}
        </div>` : null}

        ${defHuman && (defList.length || canWardensRw) ? html`<div style=${{ marginTop: '4px' }}>
          <small className="sans" style=${{ fontWeight: 700 }}>${tag(t.p)} Defensive Reactions on ${t.label}:</small>
          ${canWardensRw ? html`<button className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () {
              actions.rwAct(t);
              if (actions.setCb) actions.setCb(Object.assign({}, c));
            }}>\u26a1 Resolute Will (0 CP, once/battle) \u2014 <small>Feel No Pain 4+ until end of phase.</small></button>` : null}
          ${renderStratButtons(defList, state, ctxCb, actions, true)}
        </div>` : null}

        ${atkHuman && atkList.length ? html`<div style=${{ marginTop: '4px' }}>
          <small className="sans" style=${{ fontWeight: 700 }}>${tag(attacker.p)} Offensive Stratagems on ${attacker.label}:</small>
          ${renderStratButtons(atkList, state, ctxCb, actions, true)}
        </div>` : null}
      </div>`;
    }

    function enhancedCombatModal(params) {
      var u = Shared.unpack(params);
      var state = u.state, ctx = u.ctx, actions = u.actions;
      var c = state.cb;
      if (!c) return null;

      var units = ctx.units || state.units || [];
      var ai = !!state.ai, useLH = state.useLH !== false;
      var cp = ctx.cp || state.cp || [0, 0];
      var ctxCb = Object.assign({}, ctx, { cb: c });
      var w = c.w, a = R.calcAtk ? R.calcAtk(c, ctxCb) : null;
      var attacker = units.find(function (x) { return x.id === c.uid; });
      var t = units.find(function (x) { return x.id === c.tid; });
      if (!a || !attacker || !t) return null;

      var rs = c.res, st = rs ? rs.st : 0;
      var sk = c.kind === 'shoot' ? 'BS' : 'WS';
      var effSkill = c.kind === 'shoot' && w.k != null ? (a.effBS != null ? a.effBS : w.k + (a.trueCv || 0)) : w.k;
      var minFail = a.indMode === 'blind' ? 6 : a.indMode === 'spotted' ? 4 : 2;
      var hn = a.ow ? (a.owMin || 6) : Math.min(6, Math.max((effSkill || 4) - (a.hm || 0), minFail));
      var sn = a.sn;
      var nd = function (n) { return n > 6 ? 'impossible (' + n + '+)' : n + '+'; };
      var chips = function (arr) {
        return (arr || []).map(function (x, i) {
          return html`<span key=${i} className=${'chip ' + (x.ok ? 'y' : 'n')}
            style=${x.rr ? { outline: '2px solid var(--ink)' } : undefined}>${x.auto ? '\u2713' : x.v}</span>`;
        });
      };

      var indDesc = a.indMode === 'direct'
        ? 'Indirect Fire (10.07) \u2014 Mode: DIRECT (visible target: normal BS & re-rolls).'
        : a.indMode === 'spotted'
          ? 'Indirect Fire (10.07) \u2014 Mode: SPOTTED (stationary + friendly spotter: Cover, 1\u20133 fail, NO Hit re-rolls).'
          : a.indMode === 'blind'
            ? 'Indirect Fire (10.07) \u2014 Mode: BLIND (Cover, 1\u20135 fail, NO Hit re-rolls).'
            : '';

      var armedFn = R.armed || function () { return true; };
      var armedCount = (attacker.models || []).filter(function (m) { return armedFn(attacker, m); }).length;
      var woundNeed = a.anti > 0
        ? Math.min(a.anti, Math.max(a.wn[0] - (a.wm || 0), 2))
        : Math.min(6, Math.max(a.wn[0] - (a.wm || 0), 2));
      var critHitNeed = a.critHit || 6;
      var antiLabel = (function () {
        if (!a.anti) return '';
        var kwStr = (a.kx || w.kw || '');
        var mAnti = /\bAnti-([A-Za-z][A-Za-z -]*?)\s+\d\+/i.exec(kwStr);
        if (mAnti) return 'Anti-' + mAnti[1].trim() + ' ' + a.anti + '+';
        if (/\bAV4\b/.test(kwStr) && /Vehicle/i.test(t.kw || '')) return 'Anti-Vehicle ' + a.anti + '+';
        return 'Anti-Infantry ' + a.anti + '+';
      })();

      var rrDmgCost = R.stratCost11e ? R.stratCost11e(c.by, c.uid, 1, ctxCb, 'rr') : 1;
      var canAttRr = !(ai && c.by === 1) && cp[c.by] >= rrDmgCost && (!R.canS || R.canS(c.by, 'rr', c.uid, ctxCb));
      var hzTriggered = function (hz) {
        return !!(hz && ((hz.fails != null && hz.fails > 0) || (hz.fails == null && hz.v <= (hz.t || 1))));
      };

      var closeLabel = rs
        ? (rs.fail && !hzTriggered(rs.hz) && !rs.sporeMW
          ? 'Confirm & Continue'
          : (rs.dmg && rs.dmg.length) || rs.mw || rs.sporeMW || hzTriggered(rs.hz)
            ? (ai && t.p === 1 ? 'Confirm & Continue: AI allocates casualties' : 'Allocate damage')
            : (ai && c.by === 1 ? 'Confirm & Continue' : 'Close'))
        : 'Close';

      var isPsyW = /\b(?:PSY|Psychic)\b/i.test((a.kx || w.kw || ''));
      var fnpNorm = R.fnpOf ? R.fnpOf(t, false, ctxCb, { forLeader: !!c.ld, isPsychic: isPsyW }) : null;
      var fnpMw = R.fnpOf ? R.fnpOf(t, true, ctxCb, { forLeader: !!c.ld, isPsychic: isPsyW }) : null;
      var fnpNote = fnpNorm
        ? ('Defender Feel No Pain ' + fnpNorm + '+ (24.12): rolled per point of damage during casualty allocation' +
          (fnpMw && fnpMw < fnpNorm ? (' (' + fnpMw + '+ vs Mortal/Devastating Wounds)') : '') + '.')
        : (fnpMw ? ('Defender Feel No Pain ' + fnpMw + '+ vs Mortal/Devastating Wounds (24.12).') : '');

      var kStage = ['', 'hr', 'wr', 'sr'][st];
      var rollP = st === 3 ? 1 - c.by : c.by;
      var rollUid = st === 3 ? c.tid : c.uid;
      var rrCost = R.stratCost11e ? R.stratCost11e(rollP, rollUid, 1, ctxCb, 'rr') : 1;
      var canStageRr = R.canS ? R.canS(rollP, 'rr', rollUid, ctxCb) : true;
      var aiNotes = Array.isArray(c.aiNotes) ? c.aiNotes : [];

      var onAdvance = function () {
        if (hasDice(c, rs, ctxCb, a) && actions.spin && actions.rollStep) actions.spin(actions.rollStep, ro(c, st));
        else if (actions.rollStep) actions.rollStep();
      };

      return html`<div className="modal"><div className="mbox">
        <h2>
          ${c.ow ? 'Fire Overwatch' : (c.kind === 'shoot' ? 'Shooting' : 'Melee')}: ${attacker.label} \u2192 ${t.label}
          ${c.salvoTotal > 1 ? html` <small className="mute">(Weapon ${(c.salvoIdx || 0) + 1} of ${c.salvoTotal})</small>` : null}
        </h2>
        ${ownerBar(c, t, ai)}

        ${aiNotes.map(function (nt, idx) {
          return html`<div key=${'ain_' + idx} className="badge b1" style=${{ display: 'block', margin: '4px 0', padding: '5px 8px', fontSize: '12.5px' }}>
            ${nt}
          </div>`;
        })}

        <p className="mute">
          ${w.n}. ${a.models.length} model${a.models.length > 1 ? 's' : ''} attacking${c.kind === 'melee'
            ? ' (within 2" Engagement Range; ' + armedCount + ' armed in unit)'
            : ''}.
        </p>

        <div className="step">
          <b>Attacks</b>: ${a.models.length} \u00d7 A ${w.A}${a.models.some(function (x) { return x.b; })
            ? ' + bonus (' + a.models.map(function (x) { return x.b; }).join(', ') + ')'
            : ''}${(w.kw || '').indexOf('RF') >= 0 ? '. Rapid Fire: +1 inside half range.' : ''}${(w.kw || '').indexOf('BL') >= 0
            ? '. Blast: +1 per 5 target models (' + a.tm + ').' : ''}
        </div>

        <div className="step">
          <b>Step A: Hit</b><br/>
          ${a.bg ? html`<span className="bad">Close-Quarters / Engaged Vehicle (10.06 / 17.03): -1 to Hit.</span><br/>` : null}
          ${a.bk ? html`<span className="bad">Damaged (1/3 Wounds or fewer): -1 to Hit.</span><br/>` : null}
          ${a.trueCv ? html`<span className="bad">Benefit of Cover (13.08): Base BS ${w.k}+ \u2192 Effective BS ${effSkill}+.</span><br/>` : null}
          ${indDesc ? html`<span className=${a.indMode === 'direct' ? 'ok' : 'bad'}>${indDesc}</span><br/>` : null}
          ${(a.ch || []).map(function (x, i) { return html`<span key=${'h' + i} className=${x[0]}>${x[1]}<br/></span>`; })}
          ${a.tor
            ? html`<b>Torrent: every attack hits automatically.</b>`
            : (a.ow || a.noCritHit
                ? html`<b>Needs unmodified ${hn}+ to Hit</b> (Snap Shooting, 15.09: no Crit Hits, no Hit re-rolls).`
                : html`<b>Needs a ${hn}+ to Hit</b> (Crit Hit ${critHitNeed}+).`)}
          ${a.lh ? ' [Lethal Hits].' : ''}${a.shd ? ' [Sustained Hits D3].' : ''}${a.sh ? ' [Sustained Hits ' + a.sh + '].' : ''}
          ${a.lh && a.dw && (!rs || rs.st < 2) ? html`<div style=${{ marginTop: '4px' }}>
            <label>
              <input type="checkbox" disabled=${ai && c.by === 1} checked=${useLH}
                onChange=${function (e) { if (actions.setUseLH) actions.setUseLH(e.target.checked); }}/>
              <b>Use Lethal Hits (24.23)</b> <small className="mute">(uncheck to roll Wounds for Devastating Wounds)</small>
            </label>
          </div>` : null}
        </div>

        <div className="step">
          <b>Step B: Wound</b><br/>
          ${(a.cw || []).map(function (x, i) { return html`<span key=${'w' + i} className=${x[0]}>${x[1]}<br/></span>`; })}
          Attacker S ${a.S} vs Defender T ${a.T} (${a.wn[1]}): <b>Needs a ${woundNeed}+ to Wound</b>${a.anti > 0 ? ' (' + antiLabel + ')' : ''}.${a.dw ? ' [Devastating Wounds] (1-model cap per Crit Wound, 24.10).' : ''}
        </div>

        <div className="step">
          <b>Step C: Armor Save (defender)</b><br/>
          Sv ${a.sv}+ with AP -${a.ap} \u2192 ${a.sv + a.ap}+ (armour).${a.inv < 9 ? ' Invulnerable save ' + a.inv + '+.' : ''}
          ${(a.cs || []).map(function (x, i) { return html`<span key=${'s' + i} className=${x[0]}> ${x[1]}</span>`; })}
          <br/><b>Uses the better: needs a ${nd(sn)} to Save.</b>
        </div>

        <div className="step">
          <b>Step D: Damage</b><br/>
          ${w.D}${a.dm ? ' +1' : ''}${a.dmgMod ? (a.dmgMod > 0 ? ' +' + a.dmgMod : ' ' + a.dmgMod) + ' (min 1)' : ''} Wounds per failed save.${a.mtX ? ' Melta +' + a.mtX + ' (' + a.mtn + '/' + a.models.length + ' in half range).' : ''}${a.hz ? ' [Hazardous] (fails on 1\u20132).' : ''}
          ${fnpNote ? html`<br/><span className="ok"><b>${fnpNote}</b></span>` : null}
        </div>

        ${st === 0 ? renderInModalStratBox(c, attacker, t, state, ctxCb, actions) : null}

        ${!rs || st < 4
          ? html`<div>
              ${rs ? (rs.log || []).map(function (l, i) { return html`<div key=${i} className=${/AI Command Re-Roll/.test(l) ? 'ok sans' : 'mute'} style=${/AI Command Re-Roll/.test(l) ? { fontWeight: 700 } : undefined}>${l}</div>`; }) : null}
              ${st === 0 && /D/i.test(String(w.A)) && !(ai && c.by === 1) ? (
                rs && rs.atkRolled
                  ? html`<div className="step" style=${{ borderLeft: '4px solid #d4a017', background: 'rgba(212, 160, 23, 0.09)', margin: '8px 0' }}>
                      <div className="row" style=${{ alignItems: 'center' }}>
                        <b>\ud83c\udfb2 Random Attacks Rolled (${w.A}): <span className="ok">${rs.total} Total Attacks!</span></b>
                        ${canAttRr && !rs.atkRr ? html`<small className="mute">Click any die to Command Re-Roll (${rrDmgCost} CP)</small>` : null}
                      </div>
                      <div style=${{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                        ${(rs.atkDice || []).map(function (d, dIdx) {
                          var clickable = canAttRr && !rs.atkRr && !d.rr;
                          return html`<span key=${'ad_' + dIdx}
                            className="chip y"
                            title=${clickable ? ('Click to Command Re-Roll this D' + d.sides + ' (' + rrDmgCost + ' CP)') : ('Model #' + (d.mIdx + 1) + ' D' + d.sides)}
                            style=${{
                              fontWeight: 800, fontSize: '15px', padding: '4px 10px',
                              background: '#f6e29c', color: '#1b1916', border: '2px solid #b8860b',
                              cursor: clickable ? 'pointer' : 'default',
                              outline: d.rr ? '2px solid var(--ink)' : 'none'
                            }}
                            onClick=${function () { if (clickable && actions.rerollAttackDie) actions.rerollAttackDie(dIdx); }}>
                            \ud83c\udfb2 ${d.val}${d.sides === 3 ? html`<small style=${{ fontSize: '10px', opacity: 0.7 }}> (D3)</small>` : null}
                          </span>`;
                        })}
                        <b style=${{ marginLeft: '4px' }}>\u2192 ${(rs.ats || []).join(' + ')} = ${rs.total} Attack${rs.total === 1 ? '' : 's'}</b>
                      </div>
                    </div>`
                  : html`<div className="step" style=${{ borderLeft: '4px solid #d4a017', margin: '8px 0' }}>
                      <b>\ud83c\udfb2 Variable Attacks Weapon (${w.A}):</b> Click <b>Roll ${w.A} Attack Dice</b> below to determine how many shots/strikes this unit makes before rolling ${a.tor ? 'Torrent Wounds' : 'to Hit'}!
                    </div>`
              ) : null}
              ${st === 1 && /D/i.test(String(w.A)) && !rs.atkRolled && !rs.atkRr && canAttRr ? html`<div className="step" style=${{ margin: '5px 0' }}>
                <b>Command Re-Roll \u2014 Number of Attacks (15.02, ${rrDmgCost} CP):</b>${' '}
                ${(rs.ats || []).map(function (cnt, mIdx) {
                  return html`<button key=${'arr_' + mIdx} style=${{ marginLeft: '4px' }}
                    onClick=${function () { rerollAttacksDie11e(mIdx, state, ctxCb, actions); }}>
                    Re-roll ${w.A} (rolled ${cnt})
                  </button>`;
                })}
              </div>` : null}
              ${st === 2 && a.lp ? html`<div className="step">
                <b>Precision</b>: allocate this attack to the attached Leader?
                <label>
                  <input type="checkbox" disabled=${ai && t.p === 1} checked=${!!c.ld}
                    onChange=${function () { if (actions.setCb) actions.setCb(Object.assign({}, c, { ld: !c.ld })); }}/>
                  Allocate to Leader (${t.ldr})
                </label>
              </div>` : null}
              ${kStage ? html`<div>
                <h3>
                  ${['', 'Hit', 'Wound', 'Save'][st]} rolls: ${ai && rollP === 1
                    ? 'rolled by Player B (AI)'
                    : (st === 1 && (a.ow || a.indBlind)
                      ? 'Hit re-rolls prohibited'
                      : html`click a die to Command Re-Roll (${rrCost} CP; ${tag(rollP)} has ${cp[rollP]} CP${canStageRr ? '' : ' \u2014 used this phase'})`)}
                </h3>
                <p>
                  ${(rs[kStage] || []).map(function (x, i) {
                    var noClick = x.rr || (st === 1 && (a.ow || a.indBlind));
                    return html`<span key=${i} className=${'chip ' + (x.ok ? 'y' : 'n')}
                      style=${{ cursor: noClick ? 'default' : 'pointer', outline: x.rr ? '2px solid var(--ink)' : 'none' }}
                      onClick=${function () { if (actions.rerollDie) actions.rerollDie(st, i); }}>${x.v}</span>`;
                  })}
                </p>
              </div>` : null}
              ${badge(ro(c, st), ['hit dice', 'wound dice', 'save dice', 'damage dice'][st], ai)}
              <div className="btns">
                <button className="go" onClick=${onAdvance}>${stLab(c, st, rs, ctxCb, ai, a)}</button>
                ${st === 0 && !(ai && c.by === 1) && !(c.salvoIdx > 0) ? html`<button onClick=${function () {
                  if (actions.setCb) actions.setCb(null);
                  if (actions.setQa) actions.setQa(null);
                }}>Cancel</button>` : null}
              </div>
            </div>`
          : html`<div>
              <h3>${attacker.label} ${c.kind === 'shoot' ? 'shot' : 'fought'} ${t.label}</h3>
              ${(rs.log || []).filter(function (l) { return /AI Command Re-Roll/.test(l); }).map(function (l, idx) {
                return html`<div key=${'airr_' + idx} className="ok sans" style=${{ fontWeight: 700, marginBottom: '4px' }}>${l}</div>`;
              })}
              ${rs.fail ? html`<p className="bad" style=${{ fontWeight: 700 }}>${rs.fail}</p>` : null}
              <p>Attacks: ${(rs.ats || []).join(' + ')} = ${rs.total}</p>
              <p>Hit rolls (${hn}+): ${chips(rs.hr)} \u2192 ${rs.hits} hit${rs.hits === 1 ? '' : 's'}${rs.lh ? ' (' + rs.lh + ' Lethal)' : ''}${rs.sus ? ' (+' + rs.sus + ' Sustained)' : ''}</p>
              <p>Wound rolls (${woundNeed}+): ${chips(rs.wr)} \u2192 ${rs.nw} wound${rs.nw === 1 ? '' : 's'}${rs.dw ? ' (' + rs.dw + ' Devastating: [' + (rs.dwPkts || []).map(function (p) { return p.dmg; }).join(', ') + '])' : ''}</p>
              <p>Save rolls (${nd(sn)}): ${chips(rs.sr)} \u2192 ${(rs.dmg || []).length} failed${(rs.dmg || []).length ? '. Damage: ' : ''}${(rs.dmg || []).map(function (v, i) {
                var alreadyRr = (rs.dr || []).indexOf(i) >= 0;
                var canRr = /D/.test(String(w.D)) && !alreadyRr && !(ai && c.by === 1);
                return html`<span key=${i} className="chip"
                  style=${{ cursor: canRr ? 'pointer' : 'default', outline: alreadyRr ? '2px solid var(--ink)' : 'none', padding: '0 4px' }}
                  onClick=${function () { if (canRr && actions.rerollDmg) actions.rerollDmg(i); }}>${v}</span>`;
              })}${(rs.dmg || []).length && /D/.test(String(w.D)) && canAttRr ? ' (click damage die to Command Re-Roll, ' + rrDmgCost + ' CP)' : ''}</p>
              ${rs.sporeNote ? html`<p className="ok">${rs.sporeNote}</p>` : null}
              ${rs.shakenNote ? html`<p className="ok">${rs.shakenNote}</p>` : null}
              ${rs.hz ? html`<p>
                <b>Hazard Roll (06.03):</b>${' '}
                ${(rs.hz.rolls || [rs.hz.v]).map(function (hv, hIdx) {
                  var failed = hv <= (rs.hz.t || 2);
                  var clickable = failed && !rs.hz.rr && canAttRr;
                  return html`<span key=${'hz_' + hIdx} className=${'chip ' + (failed ? 'n' : 'y')}
                    title=${clickable ? ('Click to Command Re-Roll Hazard die (' + rrDmgCost + ' CP)') : ''}
                    style=${{ cursor: clickable ? 'pointer' : 'default', outline: rs.hz.rr ? '2px solid var(--ink)' : undefined }}
                    onClick=${function () { if (clickable) rerollHazardDie11e(hIdx, state, ctxCb, actions); }}>${hv}</span>`;
                })}
                ${' '}${rs.hz.mw > 0 && hzTriggered(rs.hz)
                  ? ('\u2192 ' + rs.hz.mw + ' Mortal Wound(s) to ' + attacker.label + (!rs.hz.rr && canAttRr ? ' (click failed red die to Command Re-Roll, ' + rrDmgCost + ' CP!)' : '.'))
                  : '\u2192 Safe.'}
              </p>` : null}
              <div className="btns">
                <button className="go" onClick=${function () { if (actions.afterRes) actions.afterRes(); }}>${closeLabel}</button>
              </div>
            </div>`}
      </div></div>`;
    }

    Modals.combatModal = enhancedCombatModal;
    Modals.activeModal = function (params) {
      var st = (params && params.state) || {};
      if (!st.ex && !st.sc && !st.stkPop && !st.cg && st.cb) {
        return enhancedCombatModal(params);
      }
      return origActiveModal(params);
    };
  }

  function execInsaneBravery(u, cost, state, ctx, actions) {
    if (!u || u.bs || u.tested) return;
    var side = sideOf(u.p, ctx);
    side.insaneBraveryUsed = true;
    if (actions && actions.upd) actions.upd(u.p, function (x) { return Object.assign({}, x, { insaneBraveryUsed: true }); });
    u.tested = true;
    u.bs = false;
    u.tr = { a: 6, b: 6, c: null, dice: [6, 6], mod: 0, tot: 12, pass: true, insaneBravery: true };
    if (actions && actions.patchU) {
      actions.patchU(u.id, function (x) { return Object.assign({}, x, { tested: true, bs: false, tr: u.tr }); });
    }
    recordStratSpend(u.p, 'ib', u, cost, state, ctx, actions);
    notifyAndRefresh('Player ' + (u.p ? 'B' : 'A') + ' spends ' + cost + ' CP: Insane Bravery (15.04) \u2014 ' + u.label + ' automatically passes Battle-shock!', state, actions);
  }

  function startRapidIngress(u, cost, state, ctx, actions) {
    if (!u || u.status !== 'reserves') return;
    recordStratSpend(u.p, 'ri', u, cost, state, ctx, actions);
    if (actions && actions.selRes) actions.selRes(u.id);
    notifyAndRefresh('Player ' + (u.p ? 'B' : 'A') + ' spends ' + cost + ' CP: Rapid Ingress (15.07) \u2014 place ' + u.label + ' on the board (>8" from enemies) or click Auto-place!', state, actions);
  }

  function renderReactiveWindowBox(params) {
    var Shared = (WH.ui && WH.ui.shared) || {};
    var p = Shared.unpack ? Shared.unpack(params) : params;
    var state = p.state, ctx = p.ctx, actions = p.actions;
    if (!state || state.step !== 'battle' || state.over) return null;

    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var bt = ctx.bt || state.bt || { round: 1, idx: 0, ph: 0 };
    var ap = state.ap != null ? state.ap : ctx.ap;
    var dp = 1 - ap;
    var phase = state.phase || ctx.phase || 'Command';
    var ai = !!state.ai;
    if (ai && dp === 1) return null;

    var blocks = [];

    if (phase === 'Movement' && bt.round >= 2) {
      var activeRsU = state.rs ? units.find(function (z) { return z.id === state.rs && z.status === 'reserves' && z.p === dp; }) : null;
      if (activeRsU) {
        var placedCnt = (activeRsU.models || []).filter(function (m) { return m.placed; }).length;
        blocks.push(html`<div key="ri_place" className="step" style=${{ borderLeftColor: 'var(--ok)', margin: '5px 0' }}>
          <b>Rapid Ingress Placement: ${activeRsU.label}</b> (${placedCnt}/${activeRsU.models.length} placed)<br/>
          <small className="mute">Click the board (&gt;8" from enemies) or press Auto-place before continuing.</small>
          <div className="btns" style=${{ marginTop: '4px' }}>
            <button className="go" onClick=${function () { if (actions.autoRes) actions.autoRes(); }}>Auto-place ${activeRsU.label}</button>
          </div>
        </div>`);
      } else {
        units.filter(function (u) {
          if (u.p !== dp || u.status !== 'reserves' || /Aircraft/i.test(u.kw || '')) return false;
          var c0 = R.stratCost11e ? R.stratCost11e(dp, u.id, 1, ctx, 'ri') : 1;
          return cp[dp] >= c0 && (!R.canS || R.canS(dp, 'ri', u.id, ctx, true));
        }).forEach(function (u) {
          var c0 = R.stratCost11e ? R.stratCost11e(dp, u.id, 1, ctx, 'ri') : 1;
          blocks.push(html`<button key=${'ri_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () { startRapidIngress(u, c0, state, ctx, actions); }}>
            \u26a1 Rapid Ingress (${c0} CP, 15.07): Deploy ${u.label} from Reserves
          </button>`);
        });
      }
    }

    if (phase === 'Shooting') {
      units.filter(function (u) {
        return u.p === dp && u.status === 'placed' && (u.models || []).length && hasSmokeKw(u) && !isStratOn(u, 'smk', ctx);
      }).forEach(function (u) {
        var entries = listCombatStratsForUnit(u, 'def', 'shoot', null, state, ctx).filter(function (e) { return e.def.code === 'smk' && e.ok; });
        if (entries.length) {
          blocks.push(html`<button key=${'smk_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
            onClick=${function () { activateCombatStrat(entries[0], state, ctx, actions, false); }}>
            \u26a1 Smokescreen (${entries[0].cost} CP, 15.10): Pop Smoke on ${u.label} (-1 BS Cover)
          </button>`);
        }
      });
    }

    return blocks.length ? html`<div style=${{ margin: '5px 0' }}>${blocks}</div>` : null;
  }

  function installPanelOverrides() {
    var Panels = WH.ui && WH.ui.panels;
    var Shared = WH.ui && WH.ui.shared;
    if (!Panels || !Shared || Panels._combatStratsInstalled) return;
    Panels._combatStratsInstalled = true;

    var origLeftCp = Panels.leftCpPanel;
    var origRightActions = Panels.rightActionsPanel;
    var origRightAi = Panels.rightAiSummary;

    Panels.leftCpPanel = function (params) {
      var p = Shared.unpack(params);
      var state = p.state, ctx = p.ctx, actions = p.actions;
      var units = ctx.units || state.units || [];
      var ap = state.ap != null ? state.ap : ctx.ap;
      var phase = state.phase || ctx.phase || 'Command';
      var cp = ctx.cp || state.cp || [0, 0];
      var ai = !!state.ai;
      var selU = state.mu ? units.find(function (z) { return z.id === state.mu; }) : null;

      var ibBtns = [];
      if (phase === 'Command' && !(ai && ap === 1) && !sideOf(ap, ctx).insaneBraveryUsed) {
        units.filter(function (u) {
          var needs = R.needsBattleshock11e ? R.needsBattleshock11e(u, ctx) : (u.p === ap && u.status === 'placed' && !u.tested && R.half(u));
          return needs && !u.bs;
        }).forEach(function (u) {
          var cost = R.stratCost11e ? R.stratCost11e(ap, u.id, 1, ctx, 'ib') : 1;
          if (cp[ap] >= cost && (!R.canS || R.canS(ap, 'ib', u.id, ctx, true))) {
            ibBtns.push(html`<button key=${'ib_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
              onClick=${function () { execInsaneBravery(u, cost, state, ctx, actions); }}>
              \u26a1 Insane Bravery (${cost} CP, 1/battle): Auto-pass ${u.label} Battle-shock
            </button>`);
          }
        });
      }

      var selStrats = null;
      if (selU && selU.status === 'placed' && !(ai && selU.p === 1) && (phase === 'Shooting' || phase === 'Fight')) {
        var kind = phase === 'Shooting' ? 'shoot' : 'melee';
        var atkEntries = listCombatStratsForUnit(selU, 'atk', kind, null, state, ctx);
        selStrats = renderStratButtons(atkEntries, state, ctx, actions, false);
      }

      return html`<div>
        ${ibBtns}
        ${renderReactiveWindowBox(params)}
        ${selStrats}
        ${origLeftCp ? origLeftCp(params) : null}
      </div>`;
    };

    Panels.rightActionsPanel = function (params) {
      var p = Shared.unpack(params);
      var state = p.state, ctx = p.ctx, actions = p.actions;
      var units = ctx.units || state.units || [];
      var phase = state.phase || ctx.phase || 'Command';
      var ap = state.ap != null ? state.ap : ctx.ap;
      var cp = ctx.cp || state.cp || [0, 0];
      var ai = !!state.ai;
      var topBox = null;

      if (!state.over && !state.al && !state.aiTurn) {
        if (phase === 'Command' && !sideOf(ap, ctx).insaneBraveryUsed) {
          var ibUnits = units.filter(function (u) {
            var needs = R.needsBattleshock11e ? R.needsBattleshock11e(u, ctx) : (u.p === ap && u.status === 'placed' && !u.tested && R.half(u));
            if (!needs || u.bs) return false;
            var c0 = R.stratCost11e ? R.stratCost11e(ap, u.id, 1, ctx, 'ib') : 1;
            return cp[ap] >= c0 && (!R.canS || R.canS(ap, 'ib', u.id, ctx, true));
          });
          if (ibUnits.length) {
            topBox = html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)', marginBottom: '8px' }}>
              <b>\u26a1 Insane Bravery (15.04, once per battle)</b>
              ${ibUnits.map(function (u) {
                var c0 = R.stratCost11e ? R.stratCost11e(ap, u.id, 1, ctx, 'ib') : 1;
                return html`<button key=${'rib_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
                  onClick=${function () { execInsaneBravery(u, c0, state, ctx, actions); }}>
                  \u26a1 Auto-Pass Battle-shock (${c0} CP): ${u.label}
                </button>`;
              })}
            </div>`;
          }
        } else if ((phase === 'Shooting' || phase === 'Fight') && state.mu && !state.cn) {
          var selU = units.find(function (z) { return z.id === state.mu; });
          if (selU && selU.status === 'placed' && !(ai && selU.p === 1)) {
            var kind = phase === 'Shooting' ? 'shoot' : 'melee';
            var entries = listCombatStratsForUnit(selU, 'atk', kind, null, state, ctx);
            var activeB = activeStratBadgesFor(selU, ctx);
            if (entries.length || activeB.length) {
              topBox = html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)', marginBottom: '8px' }}>
                <b>\u26a1 Combat Stratagems (${selU.label})</b>
                ${activeB.length ? html`<div className="ok sans" style=${{ fontSize: '11.5px', margin: '2px 0' }}>\u2714 Active: ${activeB.join(' \u00b7 ')}</div>` : null}
                ${renderStratButtons(entries, state, ctx, actions, true)}
              </div>`;
            }
          }
        }
      }

      return html`<div>
        ${topBox}
        ${origRightActions ? origRightActions(params) : null}
      </div>`;
    };

    Panels.rightAiSummary = function (params) {
      var p = Shared.unpack(params);
      var state = p.state;
      var phase = state && state.phase;
      var showPauseWindow = !!(state && state.ai && state.aiRep && (phase === 'Movement' || phase === 'Shooting' || phase === 'Charge'));
      return html`<div>
        ${origRightAi ? origRightAi(params) : null}
        ${showPauseWindow ? renderReactiveWindowBox(params) : null}
      </div>`;
    };
  }

  installModalOverrides();
  installPanelOverrides();
  installAiStepWrapper();

  WH.combatStrats = {
    COMBAT_STRATS: COMBAT_STRATS,
    isStratOn: isStratOn,
    listCombatStratsForUnit: listCombatStratsForUnit,
    activateCombatStrat: activateCombatStrat
  };

  WH.aiStrats = {
    onCombatModalOpen: onCombatModalOpen,
    maybeAiRerollStep: maybeAiRerollStep,
    tryAiInsaneBravery: tryAiInsaneBravery,
    tryAiBattleshockReroll: tryAiBattleshockReroll,
    tryEndOfOpponentMovement: tryEndOfOpponentMovement,
    tryEndOfOpponentCharge: tryEndOfOpponentCharge,
    tryAiCounterOffensiveInterrupt: tryAiCounterOffensiveInterrupt,
    shouldAiRerollCharge: shouldAiRerollCharge,
    tryAiCrushingImpact: tryAiCrushingImpact
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
