// js/ai/emperorschildren.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }

  var THRILL_SPEAR_RE = /^(Fulgrim|Lucius the Eternal|Flawless Blades|Infractors|Lord Exultant|Daemon Prince of Slaanesh|Daemon Prince of Slaanesh with Wings|Maulerfiend|Chaos Spawn)$/;
  var SONIC_FIRE_RE = /^(Noise Marines|Lord Kakophonist|Chaos Land Raider|Defiler)$/;
  var DAEMON_ALLY_RE = /^(Shalaxi Helbane|Keeper of Secrets|Daemonettes|Fiends|Seekers)$/;

  var peerlessBladesProfile = {
    label: 'Quicksilver Duellists (Peerless Bladesmen / Mercurial / Spectacle)',
    preferredDetachments: ['Peerless Bladesmen', 'Mercurial Host', 'Spectacle of Slaughter', 'Court of the Phoenician', 'Frenzied Host'],
    roleWeights: { melee: 1.55, hybrid: 1.38, transport: 1.3, screen: 1.25, gunline: 1.12, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.45,
    stageInCover: 1.2,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Fulgrim', 'Lucius the Eternal', 'Flawless Blades', 'Infractors', 'Lord Exultant', 'Chaos Rhino', 'Maulerfiend', 'Daemon Prince of Slaanesh with Wings', 'Chaos Spawn'],
      backlineUnits: ['Noise Marines', 'Chaos Land Raider', 'Defiler'],
      screenUnits: ['Tormentors', 'Chaos Spawn'],
      reservesUnits: ['Chaos Terminators'],
      preferRuinsFor: ['Flawless Blades', 'Infractors', 'Noise Marines', 'Lucius the Eternal'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Infractors', 'Flawless Blades', 'Lord Exultant', 'Lord Kakophonist', 'Lucius the Eternal'],
        'Chaos Land Raider': ['Flawless Blades', 'Chaos Terminators', 'Lucius the Eternal']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.8, clearScreensMultiplier: 1.45, targetPriority: ['Infantry', 'Character', 'Elite', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Fulgrim', 'Lucius the Eternal', 'Flawless Blades', 'Daemon Prince of Slaanesh with Wings', 'Maulerfiend', 'Infractors', 'Chaos Terminators', 'Chaos Spawn']
    }
  };

  var coterieMechanisedProfile = {
    label: 'Coterie Sonic Spearhead (Coterie / Rapid Evisceration / Elegant Brutes)',
    preferredDetachments: ['Coterie of the Conceited', 'Rapid Evisceration', 'Elegant Brutes', "Slaanesh's Chosen"],
    roleWeights: { hybrid: 1.48, gunline: 1.42, transport: 1.4, melee: 1.32, screen: 1.2, artillery: 1.0 },
    advanceBias: 1.3,
    stageInCover: 1.25,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Chaos Rhino', 'Chaos Land Raider', 'Infractors', 'Maulerfiend', 'Fulgrim'],
      backlineUnits: ['Noise Marines', 'Defiler', 'Sorcerer'],
      screenUnits: ['Tormentors'],
      reservesUnits: ['Chaos Terminators', 'Daemon Prince of Slaanesh with Wings'],
      preferRuinsFor: ['Noise Marines', 'Infractors', 'Tormentors'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Lord Kakophonist', 'Infractors', 'Lord Exultant'],
        'Chaos Land Raider': ['Chaos Terminators', 'Flawless Blades']
      }
    },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Battleline', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Chaos Terminators', 'Fulgrim', 'Flawless Blades', 'Maulerfiend', 'Infractors']
    }
  };

  var carnivalExcessProfile = {
    label: 'Carnival of Excess (Daemonic Synergy Pact)',
    preferredDetachments: ['Carnival of Excess'],
    roleWeights: { melee: 1.5, hybrid: 1.4, screen: 1.35, gunline: 1.25, transport: 1.15 },
    advanceBias: 1.4,
    stageInCover: 1.18,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: ['Shalaxi Helbane', 'Keeper of Secrets', 'Seekers', 'Fiends', 'Daemonettes', 'Flawless Blades', 'Infractors', 'Daemon Prince of Slaanesh with Wings'],
      backlineUnits: ['Noise Marines', 'Defiler'],
      screenUnits: ['Tormentors', 'Daemonettes', 'Seekers'],
      reservesUnits: ['Daemonettes', 'Fiends'],
      preferRuinsFor: ['Noise Marines', 'Flawless Blades', 'Daemonettes'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Infractors', 'Lord Kakophonist']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, clearScreensMultiplier: 1.4, targetPriority: ['Infantry', 'Monster', 'Vehicle', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Shalaxi Helbane', 'Keeper of Secrets', 'Flawless Blades', 'Fiends', 'Daemonettes', 'Seekers', 'Infractors']
    }
  };

  WH.registerFactionAI('emperorschildren', {
    defaultProfile: 'peerless_blades',
    profiles: {
      peerless_blades: peerlessBladesProfile,
      coterie_spearhead: coterieMechanisedProfile,
      carnival_excess: carnivalExcessProfile
    },
    pickProfile: function (ctx, p) {
      var arm = (ctx && ctx.arm && ctx.arm[p]) || {};
      var dets = arm.dets || [];
      if (dets.indexOf('Carnival of Excess') >= 0) return 'carnival_excess';
      if (dets.indexOf('Coterie of the Conceited') >= 0 || dets.indexOf('Rapid Evisceration') >= 0 || dets.indexOf('Elegant Brutes') >= 0) {
        return 'coterie_spearhead';
      }
      return 'peerless_blades';
    },
    hooks: {
      deployAnchor: function (u, zoneRect, ctx) {
        if (!u) return null;
        if (u.name === 'Tormentors') return null; // Handled by 11e Infiltrators flank objective placer in general.js
        if (SONIC_FIRE_RE.test(u.name)) {
          return AI.forwardRuinOrEdgeAnchor ? AI.forwardRuinOrEdgeAnchor(u, zoneRect, ctx, { edgeInset: 3.2 }) : null;
        }
        if (THRILL_SPEAR_RE.test(u.name) || DAEMON_ALLY_RE.test(u.name)) {
          return AI.forwardRuinOrEdgeAnchor ? AI.forwardRuinOrEdgeAnchor(u, zoneRect, ctx, { edgeInset: 1.8 }) : null;
        }
        return null;
      },
      shootTargetBonus: function (att, def, ctx) {
        var bonus = 0;
        if (!att || !def) return 0;
        // Thrill Seekers: prefer un-targeted enemies when shooting after Advancing or Falling Back
        if ((att.advanced || att.fellBack) && ctx && ctx.shotTargetsThisPhase && ctx.shotTargetsThisPhase[def.id]) {
          return -999;
        }
        // Noise Marines: prioritize targets holding cover or Battle-shockable infantry
        if (att.name === 'Noise Marines' && /Infantry/i.test(def.kw || '')) bonus += 18;
        return bonus;
      },
      chargeTargetBonus: function (att, def, ctx) {
        var bonus = 0;
        if (!att || !def) return 0;
        // Thrill Seekers: Advanced/Fell Back units cannot declare a charge against a unit already charged this phase
        if ((att.advanced || att.fellBack) && ctx && ctx.chargedTargetsThisPhase && ctx.chargedTargetsThisPhase[def.id]) {
          return -999;
        }
        // Lucius the Eternal: full Hit/Wound rerolls vs Characters, Monsters & Walkers
        if (att.name === 'Lucius the Eternal' && /(Character|Monster|Walker)/i.test(def.kw || '')) bonus += 35;
        // Flawless Blades: 3+ Critical Wounds melt high-Toughness targets
        if (att.name === 'Flawless Blades' && (def.T >= 7 || /Elite|Terminator|Monster|Vehicle/i.test(def.kw || ''))) bonus += 28;
        // Carnival of Excess: bonus for charging within 6" of a Daemonic/Legion partner
        var G = geo();
        if (ctx && ctx.arm && ctx.arm[att.p] && (ctx.arm[att.p].dets || []).indexOf('Carnival of Excess') >= 0 && G.unitDist) {
          var isD = DAEMON_ALLY_RE.test(att.name);
          var hasAura = (ctx.units || []).some(function (f) {
            return f.p === att.p && f.id !== att.id && (f.models || []).length && (DAEMON_ALLY_RE.test(f.name) !== isD) && G.unitDist(f, def) <= 7.5;
          });
          if (hasAura) bonus += 20;
        }
        return bonus;
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);