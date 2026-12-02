// js/ai/custodes.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }
  function data() { return WH.data || {}; }

  /* ============================================================================
   * 1. ADEPTUS CUSTODES UNIT BUCKETS & DEFAULT KA'TAH TABLE
   * Role tables are registered centrally by js/factions/custodes.js.
   * ============================================================================ */

  var DEFAULT_KATAH = {
    con: ['Conservai', 'May perform actions while Engaged or Battle-shocked, and shoot while performing actions.'],
    cal: ['Calistus', 'May move through all models during Normal, Advance or Fall Back moves (+2" Move in Solar Watch).'],
    sal: ['Salvus', 'Ranged attacks ignore negative modifiers to BS, Hit rolls and Wound rolls (+6" Range in Aquilon Shield).'],
    dac: ['Dacatarai', 'Re-roll Hit rolls of 1 in melee against targets that are not Monster, Vehicle or Titanic.'],
    kap: ['Kaptaris', 'Incoming melee attacks suffer -1 to Hit rolls.'],
    ren: ['Rendax', 'Melee attacks gain Lethal Hits against Monster, Vehicle and Titanic targets.']
  };

  var CORE_PHALANX_RE = /^(Custodian Wardens|Custodian Guard|Sentinel Guard)$/;
  var TERMINATOR_SCALPEL_RE = /^(Allarus Custodians|Shield-Captain in Allarus Armour|Aquilon Terminators with Solarite Power Gauntlets|Aquilon Terminators with Solarite Power Talons)$/;
  var FAST_STRIKER_RE = /^(Vertus Praetors|Gyrfalcon Jetbike Sodality|Shield-Captain on Dawneagle Jetbike|Venatari with Verutum Lances|Venatari with Kinetic Destroyers)$/;
  var DREADNOUGHT_RE = /^(Telemon Heavy Dreadnought|Contemptor-Achillus Dreadnought|Contemptor-Galatus Dreadnought)$/;
  var SISTERS_RE = /^(Prosecutors|Witchseekers|Vigilators|Knight-Centura)$/;
  var HEAVY_SLAYER_MELEE_RE = /^(Trajann Valoris|Allarus Custodians|Shield-Captain in Allarus Armour|Aquilon Terminators with Solarite Power Gauntlets|Telemon Heavy Dreadnought|Contemptor-Achillus Dreadnought|Blade Champion|Custodian Wardens)$/;
  var VIGIL_ELIGIBLE_RE = /^(Allarus Custodians|Custodian Wardens|Sentinel Guard|Custodian Guard)$/;
  var CHARGE_BONUS_UNIT_RE = /^(Vertus Praetors|Venatari with Verutum Lances|Contemptor-Achillus Dreadnought)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 13 DETACHMENTS COVERED)
   * ============================================================================ */

  var goldenPhalanxProfile = {
    label: 'Golden Phalanx (Guardians / Aquilon / Emissaries / Companions)',
    preferredDetachments: [
      'Guardians of the Throne',
      'Aquilon Shield',
      'Emissaries Imperatus',
      'Honoured Companions',
      'Shadowkeepers'
    ],
    roleWeights: { melee: 1.4, hybrid: 1.48, transport: 1.25, screen: 1.15, gunline: 1.18, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 0.95,
    stageInCover: 1.28,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: [
        'Custodian Wardens', 'Sentinel Guard', 'Custodian Guard', 'Trajann Valoris',
        'Blade Champion', 'Shield-Captain', 'Contemptor-Galatus Dreadnought',
        'Contemptor-Achillus Dreadnought', 'Telemon Heavy Dreadnought', 'Coronus Grav-Carrier'
      ],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Pallas Grav-Attack'],
      screenUnits: ['Prosecutors', 'Witchseekers', 'Anathema Psykana Rhino'],
      reservesUnits: ['Allarus Custodians', 'Shield-Captain in Allarus Armour', 'Venatari with Verutum Lances', 'Venatari with Kinetic Destroyers'],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Vigilators', 'Trajann Valoris', 'Blade Champion'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion', 'Shield-Captain', 'Trajann Valoris'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Prosecutors', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Custodian Guard', 'Allarus Custodians']
      }
    },
    command: { useVigilUnending: true, keepCounterOffensiveCp: true },
    movement: { disembarkEnemyDist: 18, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 11, trajannAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Blade Champion', 'Trajann Valoris', 'Contemptor-Achillus Dreadnought', 'Allarus Custodians',
        'Custodian Guard', 'Sentinel Guard', 'Custodian Wardens', 'Shield-Captain',
        'Contemptor-Galatus Dreadnought', 'Telemon Heavy Dreadnought', 'Vigilators'
      ]
    }
  };

  var lionsDeepStrikeProfile = {
    label: 'Lions of the Emperor (Isolated Elites & Terminator Hunters)',
    preferredDetachments: ['Lions of the Emperor', 'Dread Host', 'Auric Champions', "Emperor's Chosen"],
    roleWeights: { melee: 1.48, hybrid: 1.48, gunline: 1.25, screen: 1.1, transport: 1.1, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.05,
    stageInCover: 1.3,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Custodian Wardens', 'Sentinel Guard', 'Custodian Guard', 'Vertus Praetors', 'Blade Champion', 'Trajann Valoris', 'Vigilators'],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Pallas Grav-Attack'],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: [
        'Allarus Custodians', 'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets', 'Aquilon Terminators with Solarite Power Talons',
        'Venatari with Verutum Lances', 'Venatari with Kinetic Destroyers'
      ],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Vigilators'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Allarus Custodians', 'Custodian Wardens']
      }
    },
    command: { useVigilUnending: true, keepCounterOffensiveCp: true },
    movement: { disembarkEnemyDist: 18, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 11, lionsIsolationRange: 6.2, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.15, clearScreensMultiplier: 1.45, targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Allarus Custodians', 'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets', 'Aquilon Terminators with Solarite Power Talons',
        'Venatari with Verutum Lances', 'Blade Champion', 'Trajann Valoris',
        'Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Vigilators'
      ]
    }
  };

  var solarSpearheadProfile = {
    label: 'Solar & Grav Spearhead (Solar Watch / Grav-assault Blitz)',
    preferredDetachments: ['Solar Watch', 'Grav-assault Force'],
    roleWeights: { hybrid: 1.52, melee: 1.38, transport: 1.35, gunline: 1.35, screen: 1.05, artillery: 0.9, aircraft: 1.05 },
    advanceBias: 1.32,
    stageInCover: 1.0,
    objectiveBias: 1.2,
    deploy: {
      forwardUnits: [
        'Vertus Praetors', 'Gyrfalcon Jetbike Sodality', 'Shield-Captain on Dawneagle Jetbike',
        'Coronus Grav-Carrier', 'Venatari with Verutum Lances', 'Custodian Guard', 'Custodian Wardens', 'Blade Champion'
      ],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Pallas Grav-Attack'],
      screenUnits: ['Prosecutors', 'Witchseekers', 'Anathema Psykana Rhino'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Kinetic Destroyers'],
      preferRuinsFor: ['Custodian Guard', 'Custodian Wardens', 'Sentinel Guard'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Guard', 'Sentinel Guard', 'Custodian Wardens', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Witchseekers', 'Vigilators', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Guard', 'Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: { useVigilUnending: true, keepCounterOffensiveCp: true },
    movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 19, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, trajannAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, clearScreensMultiplier: 1.4, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Shield-Captain on Dawneagle Jetbike', 'Vertus Praetors', 'Venatari with Verutum Lances',
        'Blade Champion', 'Trajann Valoris', 'Gyrfalcon Jetbike Sodality', 'Custodian Guard', 'Custodian Wardens'
      ]
    }
  };

  var moritoiAncientsProfile = {
    label: 'Might of the Moritoi (Venerable Dreadnought Juggernauts)',
    preferredDetachments: ['Might of the Moritoi'],
    roleWeights: { melee: 1.48, hybrid: 1.5, gunline: 1.25, transport: 1.15, screen: 1.1, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.15,
    stageInCover: 1.05,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Telemon Heavy Dreadnought', 'Contemptor-Achillus Dreadnought', 'Contemptor-Galatus Dreadnought',
        'Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Trajann Valoris', 'Blade Champion'
      ],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Pallas Grav-Attack'],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Verutum Lances'],
      preferRuinsFor: ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard'],
      transportPairs: {
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Anathema Psykana Rhino': ['Vigilators', 'Witchseekers', 'Knight-Centura'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: { useVigilUnending: true, keepCounterOffensiveCp: true },
    movement: { disembarkEnemyDist: 18, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, trajannAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Contemptor-Achillus Dreadnought', 'Telemon Heavy Dreadnought', 'Contemptor-Galatus Dreadnought',
        'Trajann Valoris', 'Blade Champion', 'Custodian Wardens', 'Custodian Guard'
      ]
    }
  };

  var nullMaidenProfile = {
    label: 'Null Maiden Vigil (Talons & Anathema Psykana Disruption)',
    preferredDetachments: ['Null Maiden Vigil'],
    roleWeights: { melee: 1.4, hybrid: 1.42, screen: 1.35, transport: 1.3, gunline: 1.2, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.15,
    stageInCover: 1.2,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: [
        'Anathema Psykana Rhino', 'Vigilators', 'Knight-Centura', 'Witchseekers',
        'Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion', 'Trajann Valoris'
      ],
      backlineUnits: ['Caladius Annihilator Grav-Tank', 'Caladius Grav-Tank', 'Prosecutors'],
      screenUnits: ['Prosecutors', 'Witchseekers'],
      reservesUnits: ['Allarus Custodians', 'Venatari with Verutum Lances'],
      preferRuinsFor: ['Vigilators', 'Custodian Wardens', 'Custodian Guard', 'Witchseekers'],
      transportPairs: {
        'Anathema Psykana Rhino': ['Vigilators', 'Knight-Centura', 'Witchseekers', 'Prosecutors'],
        'Coronus Grav-Carrier': ['Custodian Wardens', 'Custodian Guard', 'Sentinel Guard', 'Blade Champion'],
        'Orion Assault Dropship': ['Custodian Wardens', 'Allarus Custodians']
      }
    },
    command: { useVigilUnending: true, keepCounterOffensiveCp: true },
    movement: { disembarkEnemyDist: 18, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, trajannAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.45, targetPriority: ['Psyker', 'Infantry', 'Character', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Knight-Centura', 'Vigilators', 'Blade Champion', 'Trajann Valoris',
        'Custodian Wardens', 'Custodian Guard', 'Allarus Custodians'
      ]
    }
  };

  var PROFILES = {
    'default': goldenPhalanxProfile,
    'golden-phalanx': goldenPhalanxProfile,
    'lions-deep-strike': lionsDeepStrikeProfile,
    'solar-spearhead': solarSpearheadProfile,
    'moritoi-ancients': moritoiAncientsProfile,
    'null-maiden-vigil': nullMaidenProfile
  };

  /* ============================================================================
   * 3. CUSTODES-SPECIFIC TACTICAL HELPERS
   * ============================================================================ */

  function isWithinTrajannAura(u, C, cur) {
    if (!u || /Monster|Vehicle/i.test(u.kw || '')) return false;
    if (AI.hasU(u, 'Trajann Valoris')) return true;
    var trj = (C.units || []).find(function (z) {
      return z.p === u.p && z.status === 'placed' && (z.models || []).length && AI.hasU(z, 'Trajann Valoris');
    });
    return !!(trj && AI.unitDist(u, trj, cur) <= 6 + 1e-9);
  }

  // Assigns Custodes bricks across the two No-Man's-Land midboard objectives ("2-NML Triangle")
  function assignedMidObjective(u, C) {
    var mids = AI.mids(C);
    if (!mids.length) return AI.homeObj(C);
    if (mids.length === 1) return mids[0];

    var cc = AI.ctrlOf(C);
    var objs = (C.terrain && C.terrain.obj) || [];
    var idx0 = objs.indexOf(mids[0]);
    var idx1 = objs.indexOf(mids[1]);
    var open0 = idx0 < 0 || !cc[idx0] || cc[idx0].h !== u.p;
    var open1 = idx1 < 0 || !cc[idx1] || cc[idx1].h !== u.p;

    if (open0 && !open1) return mids[0];
    if (open1 && !open0) return mids[1];

    var pushers = (C.units || [])
      .filter(function (z) {
        return z.p === u.p && (z.models || []).length &&
          !/Transport|Aircraft/i.test(z.kw || '') &&
          !/^(Caladius|Pallas|Ares|Prosecutors)/.test(z.name || '');
      })
      .map(function (z) { return z.id; })
      .sort();
    return mids[Math.max(0, pushers.indexOf(u.id)) % 2] || mids[0];
  }

  function pickPreferredCustodesPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var armSide = C.arm && C.arm[u.p];
    var wantsTyrants = uName === 'Allarus Custodians' || u.ldr === 'Shield-Captain in Allarus Armour' || AI.hasDet(armSide, 'Auric Champions');
    var wantsArmor = HEAVY_SLAYER_MELEE_RE.test(uName) || /^Vertus Praetors|^Gyrfalcon/.test(uName);
    var wantsCharacters = AI.hasU(u, 'Blade Champion') || wantsTyrants;
    var wantsPsykers = SISTERS_RE.test(uName);

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsPsykers && /Psyker/i.test(kw)) mult *= 0.6;
      else if (wantsCharacters && (/Character/i.test(kw) || t.ldr)) mult *= 0.72;
      else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.76;
      else if (SISTERS_RE.test(uName) && /Titanic|Vehicle|Monster/i.test(kw) && !/Psyker/i.test(kw)) mult *= 1.55;
      if (onObj) mult *= /^(Sentinel Guard|Custodian Guard)$/.test(uName) ? 0.72 : 0.82;
      return mult;
    });
  }

  // Optimal 11e Martial Ka'tah selection (avoids redundant Hit/Lethal buffs)
  function chooseOptimalKatah(x, C) {
    var R = rules();
    var armSide = C.arm && C.arm[x.p];
    var isGuardians = AI.hasDet(armSide, 'Guardians of the Throne');
    var isEmpChosen = AI.hasDet(armSide, "Emperor's Chosen");
    var isSolar = AI.hasDet(armSide, 'Solar Watch');
    var isLions = AI.hasDet(armSide, 'Lions of the Emperor');
    var hasRerollHit1 = isEmpChosen || (!isLions && isWithinTrajannAura(x, C));

    var ws = R.WPof ? R.WPof(x, C) : (x.wps || []);
    var meleeScore = ws
      .filter(function (w) { return w.t === 'm' && R.usable(w); })
      .reduce(function (s, w) { return s + R.avg(w.A) * (w.S || 4); }, 0);
    var rangedScore = ws
      .filter(function (w) { return w.t === 'r' && R.usable(w) && !/\bTorrent\b/i.test(w.kw || ''); })
      .reduce(function (s, w) { return s + R.avg(w.A) * (w.S || 4); }, 0);

    var Mv = R.Mof ? (R.Mof(x, C) || 8) : 8;
    var engagedNow = R.eng && R.eng(x, C);
    var onObj = AI.isOnAnyObj(x, C);
    var edgeEn = AI.minEnemyDist(x, C);

    var enemies = (C.units || []).filter(function (t) {
      return t.p !== x.p && t.status === 'placed' && (t.models || []).length;
    });
    var armorInReach = enemies.some(function (t) {
      return /Vehicle|Monster|Titanic/i.test(t.kw || '') && AI.unitDist(x, t) <= (Mv + 10.5);
    });
    var infInReach = enemies.some(function (t) {
      return !/Vehicle|Monster|Titanic/i.test(t.kw || '') && AI.unitDist(x, t) <= (Mv + 10.5);
    });
    var meleeThreatNear = enemies.some(function (t) {
      return R.hasM && R.hasM(t, C) && AI.unitDist(x, t) <= 14;
    });
    var screenBlocking = !engagedNow && !/Fly/i.test(x.kw || '') && enemies.some(function (t) {
      return (t.cost <= 95 || /Battleline|Swarm|Beast/i.test(t.kw || '')) && AI.unitDist(x, t) <= 7;
    });

    // 1. Cleanse Secondary Utility (Conservai lets Sisters shoot while performing Cleanse)
    var hand = (C.dk && C.dk[x.p] && C.dk[x.p].hand) || [];
    if (hand.indexOf('d') >= 0 && onObj && /^(Prosecutors|Witchseekers)$/.test(x.name || '') && edgeEn > 12) {
      return { k: 'con', why: 'it holds an Objective while Cleanse is in hand, allowing action + shooting' };
    }

    // 2. Solar Watch Favoured Ka'tah (Calistus = +2" Move & move through models)
    if (isSolar && ((!engagedNow && edgeEn > (Mv + 7)) || (engagedNow && CHARGE_BONUS_UNIT_RE.test(x.name || '')))) {
      return { k: 'cal', why: 'Solar Watch grants +2" Move in Calistus and lets it pass through models for positioning/Fall Back + Charge' };
    }

    // 3. Screen Bypass or Long Board Traversal
    if (screenBlocking && CORE_PHALANX_RE.test(x.name || '')) {
      return { k: 'cal', why: 'enemy screens are within 7 Units and Calistus lets it walk straight through them' };
    }
    if (!engagedNow && !onObj && edgeEn > (Mv + 12) && rangedScore < 18) {
      return { k: 'cal', why: 'enemies and contested objectives are far away, maximizing board traversal' };
    }

    // 4. Rendax (Lethal Hits vs Monster/Vehicle/Titanic) — skip if Guardians or Sentinel Guard on Obj already grants it
    var alreadyHasLethalVsArmor = isGuardians || (x.name === 'Sentinel Guard' && onObj);
    if (meleeScore > 0 && armorInReach && !alreadyHasLethalVsArmor) {
      return { k: 'ren', why: 'enemy Monster/Vehicle armor is within melee threat range and Rendax grants Lethal Hits' };
    }

    // 5. Kaptaris (-1 incoming melee Hit) on contested Objectives or when offensive stances are redundant
    if (onObj && (engagedNow || meleeThreatNear) && (/^(Custodian Wardens|Sentinel Guard)$/.test(x.name || '') || (alreadyHasLethalVsArmor && hasRerollHit1))) {
      return { k: 'kap', why: 'it anchors an Objective under melee threat and Kaptaris imposes -1 to incoming melee Hit rolls' };
    }

    // 6. Dacatarai (re-roll Hit 1s vs non-Monster/Vehicle) — skip if Emperor's Chosen or Trajann already re-rolls 1s
    if (meleeScore > 0 && infInReach && !hasRerollHit1) {
      return { k: 'dac', why: 'non-Vehicle enemies are within charge range and Dacatarai re-rolls melee Hit rolls of 1' };
    }

    // 7. Salvus (ignore Cover & negative BS/Hit/Wound modifiers) for ranged firefights outside charge range
    if (rangedScore > 0 && !engagedNow && (edgeEn > (Mv + 8) || /^(Venatari with Kinetic Destroyers|Gyrfalcon Jetbike Sodality|Prosecutors)$/.test(x.name || ''))) {
      return { k: 'sal', why: 'it is operating at ranged engagement distance and Salvus ignores Benefit of Cover and negative modifiers' };
    }

    // 8. Smart default
    if (engagedNow || meleeThreatNear || meleeScore >= rangedScore) {
      return {
        k: 'kap',
        why: hasRerollHit1
          ? 'Hit re-rolls are already active, making Kaptaris (-1 incoming melee Hit) strictly superior'
          : 'Kaptaris protects elite Custodian models in close combat'
      };
    }
    return { k: 'sal', why: 'Salvus strips Benefit of Cover and negative Hit/Wound penalties on ranged fire' };
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Objective Anchor (Sisters of Silence First) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Prosecutors' && !x.ldr; },
        function (x) { return x.name === 'Witchseekers' && !x.ldr; },
        function (x) { return SISTERS_RE.test(x.name || '') && !x.ldr; }
      ]);
    },

    /* ---- Deployment: Transport Embarkation Pairing ---- */
    canEmbark: function (u, t, C) {
      if (!u || !t) return false;
      var uName = u.name || '', tName = t.name || '', uKw = u.kw || '';
      if (/^(Allarus|Aquilon|Venatari)/.test(uName) && tName !== 'Orion Assault Dropship') return false;

      if (tName === 'Anathema Psykana Rhino') {
        if (!(/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw))) return false;
        if (uName === 'Prosecutors') {
          return (C.units || []).some(function (z) {
            return z.p === u.p && z.id !== u.id && z.name === 'Prosecutors' && z.status !== 'embarked';
          });
        }
        return true;
      }
      if (tName === 'Coronus Grav-Carrier') {
        return !/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw) &&
          /^(Custodian Wardens|Custodian Guard|Sentinel Guard|Blade Champion|Shield-Captain|Trajann Valoris)$/.test(uName);
      }
      if (tName === 'Orion Assault Dropship') {
        return !/Anathema Psykana/i.test(uKw) && /Infantry/i.test(uKw);
      }
      return false;
    },

    /* ---- Deployment: Backline Tank Lanes, Forward Ruins & Lions >6.5" Isolation ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var armSide = C.arm && C.arm[u.p];
      var isLions = AI.hasDet(armSide, 'Lions of the Emperor');

      if (/^(Caladius|Ares)/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Caladius|Ares)/, { baseSpread: 8, stepSpread: 4, inset: 3 });
      }

      var placedCustodes = (C.units || []).filter(function (z) {
        return z.p === u.p && z.status === 'placed' && !/Vehicle/i.test(z.kw || '');
      });

      var customRef = null;
      if (isLions && !/Vehicle/i.test(u.kw || '') && placedCustodes.length) {
        var dw = AI.isLongEdgeMap(rect);
        var fwdX = C.p === 1 ? (rect.x1 - 2) : (rect.x0 + 2);
        var fwdY = C.p === 1 ? (rect.y1 - 2) : (rect.y0 + 2);
        var candidates = [-12, 12, -6.5, 6.5, -18, 18, 0].map(function (delta) {
          var pt = dw
            ? { x: (rect.x0 + rect.x1) / 2 + delta, y: fwdY }
            : { x: fwdX, y: (rect.y0 + rect.y1) / 2 + delta };
          return AI.clampZ(pt, rect.x0, rect.y0, rect.x1, rect.y1);
        });
        customRef = candidates.find(function (pt) {
          return placedCustodes.every(function (ally) {
            return (ally.models || []).every(function (am) { return G.dist(pt, am) > 7.2; });
          });
        }) || null;
      }

      return AI.forwardRuinOrEdgeAnchor(u, rect, C, {
        edgeInset: 1.8,
        midTarget: assignedMidObjective(u, C),
        ref: customRef,
        ruinFilter: isLions ? function (p) {
          return placedCustodes.every(function (ally) {
            return (ally.models || []).every(function (am) { return G.dist(p, am) > 6.8; });
          });
        } : null
      });
    },

    /* ---- Command Phase: Situational Martial Ka'tah & Vigil Unending (1 CP Resurrection) ---- */
    onCommand: function (C, A, info) {
      var KT = (data() && data().KT) || DEFAULT_KATAH;
      var cmdCfg = (info.profile && info.profile.command) || {};

      info.mine
        .filter(function (x) { return !/Vehicle/i.test(x.kw || '') && (x.models || []).length; })
        .forEach(function (x) {
          var pick = chooseOptimalKatah(x, C);
          var ktEntry = KT[pick.k] || [pick.k, ''];
          if (A.patchU) A.patchU(x.id, function (q) { return Object.assign({}, q, { kt: pick.k }); });
          if (A.say) A.say(AI.pl(C.p) + ': ' + x.label + ' adopts the ' + ktEntry[0] + ' Ka\u2019tah stance.');
          info.lines.push('Martial Ka\u2019tah: ' + x.label + ' adopts ' + ktEntry[0] + ' (' + ktEntry[1] + ' Chosen because ' + pick.why + '.)');
        });

      if (cmdCfg.useVigilUnending !== false && typeof A.vigilAct === 'function') {
        var curCp = (C.cp && C.cp[C.p]) || 0;
        var hasTrajann = info.mine.some(function (z) { return AI.hasU(z, 'Trajann Valoris'); });
        var minCpThreshold = hasTrajann ? 1 : 2;

        var vigilCands = info.mine
          .filter(function (x) { return VIGIL_ELIGIBLE_RE.test(x.name || '') && !x.vu && AI.bgAliveOf(x) < AI.bgStartOf(x); })
          .sort(function (a, b) {
            var val = function (u) {
              var base = u.name === 'Custodian Wardens' ? 100 : u.name === 'Allarus Custodians' ? 95 : u.name === 'Sentinel Guard' ? 85 : 80;
              return base + (AI.isOnAnyObj(u, C) ? 35 : 0) + (u.ldr ? 20 : 0);
            };
            return val(b) - val(a);
          });

        if (vigilCands.length && (curCp >= minCpThreshold || (curCp >= 1 && AI.isOnAnyObj(vigilCands[0], C)))) {
          var targetUnit = vigilCands[0];
          if (A.vigilAct(targetUnit)) {
            info.lines.push(
              'Vigil Unending (1 CP): 1 fallen Custodian returns to ' + targetUnit.label +
              ' (' + (AI.bgAliveOf(targetUnit) + 1) + '/' + AI.bgStartOf(targetUnit) + ' models).'
            );
          }
        }
      }
    },

    /* ---- Movement Ordering: Transports -> Trajann -> Fast Flankers -> Dreadnoughts -> Phalanx -> Gunships ---- */
    moveOrder: function (a, b, C) {
      var isLions = AI.hasDet(C.arm && C.arm[C.p], 'Lions of the Emperor');
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (!isLions && AI.hasU(u, 'Trajann Valoris')) return 2;
        if (FAST_STRIKER_RE.test(u.name || '') || u.name === 'Pallas Grav-Attack') return 3;
        if (DREADNOUGHT_RE.test(u.name || '')) return 4;
        if (CORE_PHALANX_RE.test(u.name || '') || TERMINATOR_SCALPEL_RE.test(u.name || '')) return 5;
        if (SISTERS_RE.test(u.name || '')) return 6;
        if (/^Caladius|^Ares/.test(u.name || '')) return 7;
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Tactical Pre-Move Disembark & 11e Shock Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var cMove = R.Mof ? (R.Mof(c, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(c, 9, C, profile);

      if (!state.moved) {
        var tacticalReach = Math.max(mvCfg.disembarkEnemyDist || 18, 3 + cMove + chLim - 1);
        if (c.name === 'Witchseekers') return state.enemyDist <= 15 || state.objWithin(9);
        if (c.name === 'Prosecutors') return state.objWithin(9);
        return state.enemyDist <= tacticalReach || state.objWithin(3 + cMove + 2);
      }

      if (state.shockDisembark || state.moved) {
        if (c.name === 'Witchseekers') return state.enemyDist <= 12 || state.objWithin(3.2);
        if (c.name === 'Custodian Guard') return state.objWithin(3.2) || (state.enemyDist <= 12 && AI.dmgOf(tr) >= 8);
        if (state.objWithin(3.2)) return true;
        if (AI.dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 18) return true;
      }
      return false;
    },

    /* ---- Movement: 2-NML Triangle, Moritoi Push, Jetbike Blitz & Grav Skirmish ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 8) : 8;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      // 1. Pallas Grav-Attack: skirmish at 15" for Outrider Escort (re-roll Hit 1s within 18")
      if (uName === 'Pallas Grav-Attack' && state.ne0 > 10) {
        var pallasPrey = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        if (pallasPrey && pallasPrey.edgeD > 18) {
          return { target: pallasPrey.cen, toObj: false, adv: false, stopDist: 15, skipStage: true, noEngagement: true, label: pallasPrey.unit.label + ' (18" Outrider Escort skirmish)' };
        }
      }

      // 2. Caladius Grav-Tanks: stay on backline lanes (>11" from melee) when shooting
      if (/^Caladius/.test(uName)) {
        return (state.ne0 > 11 && canSeeEnemy) ? { stay: true } : null;
      }

      // 3. Witchseekers: sit on an Objective within 12" for Overwatch screening
      if (uName === 'Witchseekers' && !state.isAnchor) {
        if (state.hold) return { stay: true };
        var openSeekObj = AI.nearestOpenObj(state.c0, state.openObjs) || assignedMidObjective(u, curCtx);
        if (openSeekObj) {
          return {
            target: openSeekObj, toObj: true,
            adv: G.dist(state.c0, openSeekObj) > Mv && AI.minEnemyDist(u, curCtx, liveCur) > 12,
            stopDist: 0, label: 'Objective ' + (objs.indexOf(openSeekObj) + 1) + ' (Overwatch screen)'
          };
        }
      }

      // 4. Loaded Transports (Coronus / Anathema Rhino): Shock Delivery onto assigned NML Objective
      if (state.hasCargo && /^(Coronus Grav-Carrier|Anathema Psykana Rhino)$/.test(uName)) {
        var trObj = assignedMidObjective(u, curCtx) || (state.openObjs && state.openObjs[0]);
        var trEnemy = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        var dest = trObj || (trEnemy ? trEnemy.cen : null);
        if (dest) {
          return {
            target: dest, toObj: !!trObj, adv: G.dist(state.c0, dest) > (Mv + 2.5),
            stopDist: trObj ? 0 : 8, skipStage: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (Shock Delivery)') : 'midboard staging'
          };
        }
      }

      // 5. Empty Coronus / Rhino: hull OC contest
      if (/^(Coronus Grav-Carrier|Anathema Psykana Rhino)$/.test(uName) && !state.hasCargo && !state.hold) {
        var grabObj = AI.nearestOpenObj(state.c0, state.openObjs);
        if (grabObj) {
          return {
            target: grabObj, toObj: true, adv: !canSeeEnemy || G.dist(state.c0, grabObj) > (Mv + 18),
            stopDist: 0, skipStage: true, label: 'Objective ' + (objs.indexOf(grabObj) + 1) + ' (hull OC contest)'
          };
        }
      }

      // 6. Custodes Phalanx, Terminators, Jetbikes, Dreadnoughts & Vigilators
      if (!state.isAnchor && !state.hold && uName !== 'Prosecutors' && !/Aircraft/i.test(u.kw || '')) {
        var prefPrey = pickPreferredCustodesPrey(u, curCtx, state.c0, liveCur);
        var myMidObj = assignedMidObjective(u, curCtx);
        var nearOpenObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var targetObj = (myMidObj && state.openObjs && state.openObjs.indexOf(myMidObj) >= 0) ? myMidObj : nearOpenObj;

        var dPrey = prefPrey ? prefPrey.edgeD : Infinity;
        var dObj = targetObj ? G.dist(state.c0, targetObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chargeNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prefPrey ? prefPrey.unit : null);
        var inChargeWindow = chargeNeed <= (chLim - 0.5);

        var lovesObjectives = CORE_PHALANX_RE.test(uName) ||
          (DREADNOUGHT_RE.test(uName) && AI.hasDet(armSide, 'Might of the Moritoi')) ||
          AI.hasDet(armSide, 'Aquilon Shield') || AI.hasDet(armSide, 'Honoured Companions');

        var goObj = false;
        if (targetObj) {
          if (inChargeWindow && TERMINATOR_SCALPEL_RE.test(uName)) goObj = false;
          else if (lovesObjectives && dObj <= (Mv + 6) && (!inChargeWindow || dObj <= dPrey)) goObj = true;
          else if (!canSeeEnemy) goObj = dObj <= dPrey * 1.15;
          else goObj = dObj <= dPrey * ((profile.objectiveBias || 1.25) * (lovesObjectives ? 1.15 : 0.9));
        }

        var Q = goObj ? targetObj : (prefPrey ? prefPrey.cen : null);
        if (!Q) return null;

        var wantsAdv = false;
        if (!inChargeWindow) {
          if (uName === 'Vertus Praetors' && dPrey > (Mv + chLim)) wantsAdv = true;
          else if (goObj && dObj > Mv && dObj <= (Mv + 4.5) && (!canSeeEnemy || AI.minEnemyDist(u, curCtx, liveCur) > 18)) wantsAdv = true;
          else if (!canSeeEnemy && AI.minEnemyDist(u, curCtx, liveCur) > (Mv + 14)) wantsAdv = true;
        }

        return {
          target: Q, toObj: goObj, adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          label: goObj
            ? ('Objective ' + (objs.indexOf(Q) + 1) + (lovesObjectives ? ' (Auramite Anvil)' : ''))
            : (prefPrey.unit.label + (inChargeWindow ? ' (staging Charge)' : ''))
        };
      }
      return null;
    },

    /* ---- Movement: Charge-Window & BS2+ Shooting Preservation ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(u, 9, C, profile);
      if (AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= (chLim - 0.5) && !/^(Prosecutors|Caladius|Pallas|Ares)/.test(u.name || '')) {
        return { adv: false };
      }
      if (advState.adv && u.name !== 'Vertus Praetors' && !/Transport/i.test(u.kw || '')) {
        if (AI.visT(u, 24 + Mv, C).length > 0 && AI.minEnemyDist(u, C, C.all) <= (24 + Mv)) {
          return { adv: false };
        }
      }
      return null;
    },

    /* ---- Movement Candidate Filtering: Lions >6" Isolation OR Trajann 6" Aura ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var armSide = C.arm && C.arm[u.p];
      var liveCur = state.cur || C.all;

      if (AI.hasDet(armSide, 'Lions of the Emperor') && !/Vehicle/i.test(u.kw || '')) {
        var minSep = (profile && profile.movement && profile.movement.lionsIsolationRange) || 6.05;
        var otherModels = AI.findAuraModels(C, u.p, function () { return true; }, liveCur, u.id);
        return AI.keepSeparatedFrom(u, cand, state, otherModels, minSep, 2.5);
      }

      if (!AI.hasDet(armSide, "Emperor's Chosen") && !/Monster|Vehicle/i.test(u.kw || '') && !AI.hasU(u, 'Trajann Valoris')) {
        var trjModels = AI.findAuraModels(C, u.p, function (z) { return AI.hasU(z, 'Trajann Valoris'); }, liveCur, u.id);
        var auraR = (profile && profile.movement && profile.movement.trajannAuraRange) || 6;
        return AI.keepWithinAura(u, cand, state, trjModels, auraR, 2.0);
      }
      return cand;
    },

    /* ---- Shared Ordered Fall Back Hook: Solar Watch ("Talon Sortie") Cycle-Charging ---- */
    wantsFallBack: function (u, engEnemies, curCtx) {
      var R = rules();
      if (!AI.hasDet(curCtx.arm && curCtx.arm[u.p], 'Solar Watch')) return false;
      if (!(/Fly/i.test(u.kw || '') || u.kt === 'cal')) return false;
      if (!CHARGE_BONUS_UNIT_RE.test(u.name || '') && !engEnemies.some(function (e) { return R.fst && R.fst(e, curCtx); })) {
        return false;
      }
      return {
        dists: [3.0, 3.5, 4.0, 4.5, 2.5],
        note: u.label + ' executes Talon Sortie Ordered Fall Back to cycle-charge this turn.'
      };
    },

    /* ---- Shared 11e Reinforcements Hooks: Golden Light & Swooping Dive ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      if (/Aircraft/i.test(u.kw || '')) return { x: arrCtx.board.W / 2, y: arrCtx.p === 1 ? arrCtx.board.H - 4 : 4 };
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });
      var prey = pickPreferredCustodesPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);

      if (TERMINATOR_SCALPEL_RE.test(u.name || '') && prey && (/Vehicle|Monster|Character/i.test(prey.unit.kw || '') || !openObjs.length)) {
        return prey.cen;
      }
      return openObjs[0] || (prey ? prey.cen : defaultAnchor);
    },

    reservesPointOk: function (q, u, arrCtx, curList) {
      if (!AI.hasDet(arrCtx.arm && arrCtx.arm[u.p], 'Lions of the Emperor') || /Vehicle/i.test(u.kw || '')) return true;
      var G = geo();
      var r0 = (u.models[0] && u.models[0].r) || 0.8;
      return (curList || []).every(function (fm) {
        if (fm.placed === false || fm.p !== u.p) return true;
        return (G.ed ? G.ed({ x: q.x, y: q.y, r: r0 }, fm) : G.dist(q, fm)) > 6.1;
      });
    },

    reservesArriveNote: function (u, viaTunnel, usedPointFilter, arrCtx) {
      var lionsNote = usedPointFilter && AI.hasDet(arrCtx.arm && arrCtx.arm[u.p], 'Lions of the Emperor') && !/Vehicle/i.test(u.kw || '');
      return 'From Golden Light / Swooping Dive: ' + u.label + ' arrives (>8" from enemies' +
        (lionsNote ? ', isolated >6" for On Gilded Wings' : '') + ').';
    },

    /* ---- Shooting Phase: Shared Cleanse Action (+3 VP) & Precision Target Matching ---- */
    canCleanse: function (u, C) {
      var R = rules();
      var hasValidRanged = (R.WPof ? R.WPof(u, C) : []).some(function (w) {
        return w.t === 'r' && R.usable(w) && R.tgts && R.tgts(u, w, C).length > 0;
      });
      return !hasValidRanged || /^(Prosecutors|Vigilators|Sentinel Guard)$/.test(u.name || '') || u.kt === 'con';
    },

    cleanseOpts: {
      canShootAfter: function (u) { return u.kt === 'con'; },
      keepShootNote: ' (Conservai: may still shoot!)'
    },

    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '';
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      if ((uName === 'Caladius Annihilator Grav-Tank' && w.n === 'Arachnus Blaze Carronade') ||
          (uName === 'Ares Gunship' && /Arachnus/.test(w.n || ''))) {
        if (/Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.75;
        else if ((t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) mult *= 0.35;
      }
      if (uName === 'Caladius Grav-Tank' && w.n === 'Iliastus Accelerator Cannon' &&
          !/Vehicle|Monster/i.test(tKw) && ((R.Wof && R.Wof(t, 0)) || 1) >= 2) {
        mult *= 1.5;
      }
      if (uName === 'Allarus Custodians' && (/Vehicle|Monster|Character/i.test(tKw) || (R.Tn && R.Tn(t, C) > 7))) mult *= 1.4;
      if (uName === 'Gyrfalcon Jetbike Sodality' && /Monster|Vehicle/i.test(tKw)) mult *= 1.35;
      if (uName === 'Pallas Grav-Attack' && AI.unitDist(u, t) <= 18 + 1e-9) mult *= 1.3;
      if ((uName === 'Prosecutors' || uName === 'Witchseekers') && /Psyker/i.test(tKw)) mult *= 1.55;
      if (uName === 'Witchseekers' && /Infantry/i.test(tKw) && AI.hasDet(armSide, 'Null Maiden Vigil')) mult *= 1.35;

      var blocksCharge = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' &&
          (CORE_PHALANX_RE.test(ally.name || '') || TERMINATOR_SCALPEL_RE.test(ally.name || '') || DREADNOUGHT_RE.test(ally.name || '')) &&
          AI.unitDist(ally, t) <= 11;
      });
      if (blocksCharge && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 7) {
        mult *= (shCfg.clearScreensMultiplier || 1.35);
      }
      return baseScore * mult;
    },

    /* ---- Charge Phase: Impact Mortals, Dynamic Thresholds & Priority ---- */
    hasImpactMortals: function (u) {
      return !!(u && u.name === 'Contemptor-Achillus Dreadnought');
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var hasFreeReroll = u.ldr === 'Blade Champion' || AI.hasDet(C.arm && C.arm[u.p], 'Dread Host');
      var arrivedDS = !!(u.arrivedThisTurn || (u.mv && /Deep Strike/i.test(u.mv.type || '')));
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;
      if (arrivedDS) lim = Math.max(lim, hasFreeReroll ? 10.5 : 9.2);
      if (hasFreeReroll) lim = Math.min(12, Math.max(lim, 10.5));
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return [
        'Contemptor-Achillus Dreadnought', 'Blade Champion', 'Trajann Valoris', 'Shield-Captain on Dawneagle Jetbike',
        'Vertus Praetors', 'Venatari with Verutum Lances', 'Allarus Custodians', 'Shield-Captain in Allarus Armour',
        'Aquilon Terminators with Solarite Power Gauntlets', 'Aquilon Terminators with Solarite Power Talons',
        'Telemon Heavy Dreadnought', 'Custodian Guard', 'Sentinel Guard', 'Custodian Wardens',
        'Contemptor-Galatus Dreadnought', 'Shield-Captain', 'Knight-Centura', 'Vigilators'
      ];
    },

    /* ---- Fight Phase: Shared Counter-Offensive, Epic Challenge & Lions Consolidation Filter ---- */
    beforeFight: function (C, A, profile) {
      if (profile && profile.command && profile.command.keepCounterOffensiveCp === false) return false;
      return AI.tryCounterOffensive(C, A, { requireThreat: true });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    },

    consolidateModelFilter: function (u, m, n, C) {
      if (!AI.hasDet(C.arm && C.arm[u.p], 'Lions of the Emperor') || /Vehicle/i.test(u.kw || '')) return true;
      var G = geo();
      var others = AI.findAuraModels(C, u.p, function () { return true; }, null, u.id);
      var shifted = Object.assign({}, m, n);
      return !others.some(function (fm) {
        return (G.ed ? G.ed(shifted, fm) : G.dist(shifted, fm)) <= 6.0;
      });
    }
  };

  WH.registerFactionAI('custodes', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
