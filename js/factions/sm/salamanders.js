// js/factions/sm/salamanders.js
// Warhammer 40,000 (11th Edition) — Salamanders (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Forgefather's Seekers, Vulkan He'stan & Adrax Agatone.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/salamanders.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/salamanders.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    "Vulkan He'stan|105|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Adeptus Astartes, Salamanders|M6 T5 Sv2+ W5 Ld6+ OC1",
    'Adrax Agatone|85|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Salamanders|M6 T5 Sv2+ W5 Ld6+ OC1'
  ];

  var WEAPONS = {
    "Vulkan He'stan": [
      { n: 'Gauntlet of the Forge', t: 'r', R: 12, A: 'D6+3', k: null, S: 6, AP: -1, D: '1', kw: 'Ignores Cover, PIS, Torrent' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Spear of Vulkan', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: 'DW' }
    ],
    'Adrax Agatone': [
      { n: 'Drakkis', t: 'r', R: 12, A: 'D6+1', k: null, S: 4, AP: -1, D: '1', kw: 'Ignores Cover, PIS, Torrent' },
      { n: 'Malleus Noctum', t: 'm', R: 0, A: '5', k: 2, S: 10, AP: -2, D: '3', kw: '' }
    ]
  };

  var INVL = {
    "Vulkan He'stan": 4,
    'Adrax Agatone': 4
  };

  var FNP = {
    "Vulkan He'stan": 6
  };

  var AB = {
    "Vulkan He'stan": [
      'Feel No Pain 6+ & Transhuman Strategist (+1 CP).',
      'Forgefather (11e): In your Shooting phase, select 1 visible enemy unit within 24"; friendly Adeptus Astartes [Melta] and [Torrent] ranged attacks targeting that unit gain +2 Strength until end of phase.',
      'Seeker of the Unfound (11e): Select 1 Objective Marker on the battlefield; while Vulkan He\'stan is within range of that Objective, he has OC 10, Leadership 5+, and Feel No Pain 4+.'
    ],
    'Adrax Agatone': [
      'Transhuman Strategist (+1 CP) & Strategic Acumen.',
      'Unto the Anvil: While leading a unit, models in that unit re-roll melee Wound rolls.',
      'Lord of the Pyroclasts: Halve the Objective Control characteristic (rounding up) of enemy units within Engagement Range of this model\'s unit.'
    ]
  };

  var EPIC = {
    "Vulkan He'stan": [
      'Infernus Squad', 'Eradicator Squad', 'Company Heroes',
      'Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Vanguard Veteran Squad with Jump Packs'
    ],
    'Adrax Agatone': [
      'Bladeguard Veteran Squad', 'Infernus Squad', 'Assault Intercessor Squad',
      'Intercessor Squad', 'Sternguard Veteran Squad', 'Company Heroes', 'Tactical Squad'
    ]
  };

  var AI_ROLE = {
    "Vulkan He'stan": 'hybrid',
    'Adrax Agatone': 'melee'
  };

  var FALLBACK_PROFILES = {
    'forgefathers-seekers': {
      label: "Forgefather's Seekers Pyroclast Host (Vulkan He'stan, Adrax, Infernus & Eradicators)",
      preferredDetachments: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, melee: 1.45, hybrid: 1.45, transport: 1.35, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.25,
      objectiveBias: 1.5
    },
    'redeemer-anvil-assault': {
      label: 'Nocturne Land Raider Redeemer Anvil (Adrax Bladeguard, Aggressors &Redeemer)',
      preferredDetachments: ["Forgefather's Seekers", 'Assault Brethren'],
      roleWeights: { melee: 1.6, transport: 1.4, gunline: 1.4, hybrid: 1.35, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.45
    },
    'eradicator-melta-wall': {
      label: 'Promethium Melta Linebreakers (Vulkan, Double Eradicators, ATVs & Valiant)',
      preferredDetachments: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.65, hybrid: 1.35, melee: 1.3, transport: 1.25, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'pyroclast-drop-assault': {
      label: 'Drop Pod & Impulsor Pyroclast Blitz (Infernus Squads, Warsuits & Hammerstrikes)',
      preferredDetachments: ["Forgefather's Seekers", 'Gauntlet Task Force'],
      roleWeights: { gunline: 1.55, transport: 1.45, hybrid: 1.4, melee: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.2,
      objectiveBias: 1.5
    },
    'drakescale-terminators': {
      label: 'Firedrake Terminator & Brutalis Hammer (Assault Terminators, Brutalis & Vulkan)',
      preferredDetachments: ["Forgefather's Seekers", 'Terminator Storm Force'],
      roleWeights: { melee: 1.6, gunline: 1.4, hybrid: 1.35, transport: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.25,
      objectiveBias: 1.45
    }
  };

  function armyHasVulkan(pIdx, ctx) {
    if (!ctx || !Array.isArray(ctx.units)) return false;
    return ctx.units.some(function (z) {
      return z && z.p === pIdx && z.status !== 'destroyed' && U.hasUnitOrLeader(z, "Vulkan He'stan");
    });
  }

  function isVulkanOnChosenObj(u, ctx) {
    if (!u || !ctx || !U.hasUnitOrLeader(u, "Vulkan He'stan")) return false;
    var side = ctx.arm && ctx.arm[u.p];
    var objIdx = u.vulkanObjIdx != null ? u.vulkanObjIdx : (side && side.vulkanObjIdx != null ? side.vulkanObjIdx : null);
    var objs = ctx.OBJ || (ctx.terrain && ctx.terrain.obj) || [];
    if (objIdx == null || !objs[objIdx]) return false;
    var o = objs[objIdx];
    var M = WH.mapsAPI || {};
    var vModels = U.placedModels(u).filter(function (m) { return !u.ldr || m.ld; });
    if (!vModels.length) vModels = U.placedModels(u);
    return vModels.some(function (m) {
      return typeof ctx.objIn === 'function' ? ctx.objIn(m, o) : !!(M.objIn && M.objIn(m, o, ctx.terrain));
    });
  }

  function isMeltaOrTorrent(w) {
    var kw = (w && w.kw) || '';
    return /\b(Melta|Torrent)\b/i.test(kw);
  }

  function onSalamandersAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var curT = U.tNo(ctx);

    if (attSide && attSide.f === 'salamanders') {
      // 1. Forgefather's Seekers (2 DP) — Vulkan's Quest: ranged attacks within 12" gain +1 Strength
      if (isShoot && U.hasDet(attSide, "Forgefather's Seekers") && U.unitDist(u, t, ctx) <= 12 + 1e-9) {
        S.S += 1;
        S.cw.push(['ok', "Vulkan's Quest (Forgefather's Seekers): +1 Strength on ranged attacks within 12\"."]);
      }

      // 2. Vulkan He'stan — Forgefather (11e): [Melta] & [Torrent] attacks against marked target gain +2 Strength
      if (isShoot && t.vulkanForgefatherTurn === curT && isMeltaOrTorrent(w)) {
        S.S += 2;
        S.cw.push(['ok', "Forgefather (Vulkan He'stan): +2 Strength on [Melta]/[Torrent] weapons against marked quarry!"]);
      }

      // 3. Adrax Agatone — Unto the Anvil: led unit re-rolls melee Wound rolls
      if (isMelee && u.ldr === 'Adrax Agatone') {
        S.wra = true;
        S.cw.push(['ok', 'Unto the Anvil (Adrax Agatone): re-roll melee Wound rolls!']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'salamanders',
    name: 'Salamanders',
    dets: ["Forgefather's Seekers"],
    DET: {
      "Forgefather's Seekers": "Vulkan's Quest"
    },
    DPC: {
      "Forgefather's Seekers": 2
    },
    DB: {
      "Forgefather's Seekers": '2 DP (Salamanders): Select Devastator Doctrine 1 additional time per battle. Friendly ranged attacks gain [ASSAULT], and ranged attacks targeting enemies within 12" gain +1 Strength. While Vulkan He\'stan is in your army, Infernus Squads can perform Actions after Advancing/Falling Back and shoot while performing Actions.'
    },
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    fnp: FNP,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['forgefathers-seekers'],
    hooks: {
      isVulkanOnChosenObj: isVulkanOnChosenObj,
      canShootAfterAdvance: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        return !!(side && U.hasDet(side, "Forgefather's Seekers"));
      },
      canPerformActionAfterAdvanceOrFallBack: function (u, ctx) {
        if (!u || u.name !== 'Infernus Squad' || !ctx) return false;
        var side = ctx.arm && ctx.arm[u.p];
        return !!(side && U.hasDet(side, "Forgefather's Seekers") && armyHasVulkan(u.p, ctx));
      },
      canPerformActionWhileEngagedOrShocked: function (u, ctx) {
        if (!u || u.name !== 'Infernus Squad' || !ctx || u.bs) return false;
        var side = ctx.arm && ctx.arm[u.p];
        var R = WH.rules || {};
        if (R.eng && R.eng(u, ctx)) return false;
        return !!(side && U.hasDet(side, "Forgefather's Seekers") && armyHasVulkan(u.p, ctx));
      },
      onTargetLdMod: function (u, ctx) {
        if (isVulkanOnChosenObj(u, ctx) && !u.ldr) return -1; // 6+ -> 5+ Ld
        return 0;
      },
      onTargetOcMod: function (u, oc, ctx) {
        if (oc <= 0 || !u || !ctx) return oc;
        var val = oc;
        var side = ctx.arm && ctx.arm[u.p];
        // Seeker of the Unfound: Vulkan He'stan model has OC 10 on chosen Objective (+9 over base OC 1)
        if (side && side.f === 'salamanders' && isVulkanOnChosenObj(u, ctx)) {
          val = Math.max(val, 10);
        }
        // Lord of the Pyroclasts: enemy units within Engagement Range of Adrax Agatone halve OC (round up)
        var oppSide = ctx.arm && ctx.arm[1 - u.p];
        if (oppSide && oppSide.f === 'salamanders' &&
            U.hasEnemyWithin(u, 2.0, function (z) { return U.hasUnitOrLeader(z, 'Adrax Agatone'); }, ctx)) {
          val = Math.ceil(val / 2);
        }
        return val;
      },
      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u || !ctx) return null;
        var m = opts && opts.model;
        var forLeader = m ? !!m.ld : !!(opts && opts.forLeader);
        if (U.hasUnitOrLeader(u, "Vulkan He'stan") && (!u.ldr || forLeader)) {
          return isVulkanOnChosenObj(u, ctx) ? 4 : 6;
        }
        return null;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, 'Adrax Agatone')) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'salamanders',
    chapterKeyword: 'Salamanders',
    addKeywords: 'Imperium, Adeptus Astartes, Salamanders',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onSalamandersAttackMod
  });

  WH.registerFaction('salamanders', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
