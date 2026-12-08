// js/ai/chaosdaemons.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var GREATER_LOCUS_RE = /^(Be'lakor|Skarbrand|Bloodthirster|Rotigus|Great Unclean One|Kairos Fateweaver|Lord of Change|Shalaxi Helbane|Keeper of Secrets)$/;
  var DAEMON_HAMMER_RE = /^(Skarbrand|Bloodthirster|Shalaxi Helbane|Keeper of Secrets|Be'lakor|Rotigus|Great Unclean One|Daemon Prince of Chaos with Wings|Daemon Prince of Chaos|Bloodcrushers|Fiends|Bloodletters|Daemonettes)$/;
  var NON_CHARGER_CD_RE = /^(Kairos Fateweaver|Skull Cannon|Flamers|Exalted Flamer|Changecaster|Fluxmaster|Infernal Enrapturess|Burning Chariot)$/;

  /* ---- 1. Competitive AI Profiles ---- */

  var daemonicIncursionProfile = {
    label: 'Daemonic Incursion & Shadow Legion (Greater Daemons & 6" Warp Rifts)',
    preferredDetachments: ['Daemonic Incursion', 'Shadow Legion', 'Warptide', 'Lords of the Warp'],
    roleWeights: { melee: 1.52, hybrid: 1.46, screen: 1.32, gunline: 1.2, artillery: 1.05, transport: 0.5, aircraft: 0.5 },
    advanceBias: 1.25,
    stageInCover: 1.22,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: ["Be'lakor", 'Great Unclean One', 'Rotigus', 'Plaguebearers', 'Pink Horrors', 'Flesh Hounds', 'Fiends', 'Seekers'],
      backlineUnits: ['Lord of Change', 'Kairos Fateweaver', 'Soul Grinder', 'Skull Cannon', 'Flamers'],
      screenUnits: ['Nurglings', 'Blue Horrors', 'Plaguebearers', 'Flesh Hounds'],
      reservesUnits: ['Bloodthirster', 'Skarbrand', 'Shalaxi Helbane', 'Bloodletters', 'Skulltaker', 'Bloodcrushers', 'Flamers'],
      preferRuinsFor: ['Plaguebearers', 'Bloodletters', 'Daemonettes', 'Pink Horrors']
    },
    movement: { stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, kiteArtilleryBelowDist: 13, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.35, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Shalaxi Helbane', 'Skarbrand', 'Bloodthirster', "Be'lakor", 'Bloodcrushers', 'Bloodletters', 'Fiends', 'Great Unclean One', 'Rotigus']
    }
  };

  var bloodLegionProfile = {
    label: 'Blood Legion (Khorne Murdercall & Brass Stampede)',
    preferredDetachments: ['Blood Legion', 'Warptide', 'Cavalcade of Chaos'],
    roleWeights: { melee: 1.68, screen: 1.28, artillery: 1.12, hybrid: 1.15, gunline: 0.85 },
    advanceBias: 1.42,
    stageInCover: 1.18,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Skarbrand', 'Bloodthirster', 'Bloodcrushers', 'Skullmaster', 'Flesh Hounds', 'Karanak', 'Rendmaster on Blood Throne', 'Bloodletters'],
      backlineUnits: ['Skull Cannon', 'Soul Grinder'],
      screenUnits: ['Flesh Hounds', 'Bloodletters'],
      reservesUnits: ['Bloodthirster', 'Bloodletters', 'Skulltaker', 'Bloodmaster', 'Bloodcrushers'],
      preferRuinsFor: ['Bloodletters', 'Flesh Hounds']
    },
    movement: { stageInRuinsAboveDist: 10, kiteArtilleryBelowDist: 12, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Skarbrand', 'Bloodthirster', 'Bloodcrushers', 'Skulltaker', 'Bloodletters', 'Karanak', 'Flesh Hounds', 'Rendmaster on Blood Throne']
    }
  };

  var plagueLegionProfile = {
    label: 'Plague Legion (Nurgle Tally Wall & Melancholic Miasma)',
    preferredDetachments: ['Plague Legion', 'Lords of the Warp', 'Warptide'],
    roleWeights: { melee: 1.46, hybrid: 1.48, screen: 1.38, gunline: 1.12, artillery: 0.95 },
    advanceBias: 1.15,
    stageInCover: 1.15,
    objectiveBias: 1.52,
    deploy: {
      forwardUnits: ['Great Unclean One', 'Rotigus', 'Plaguebearers', 'Epidemius', 'Spoilpox Scrivener', 'Poxbringer', 'Beasts of Nurgle', 'Horticulous Slimux', 'Plague Drones'],
      backlineUnits: ['Soul Grinder'],
      screenUnits: ['Nurglings', 'Plaguebearers'],
      reservesUnits: ['Rotigus', 'Beasts of Nurgle', 'Plaguebearers'],
      preferRuinsFor: ['Plaguebearers']
    },
    movement: { stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Infantry', 'Elite', 'Monster', 'Vehicle'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Rotigus', 'Great Unclean One', 'Horticulous Slimux', 'Beasts of Nurgle', 'Plague Drones', 'Plaguebearers']
    }
  };

  var scintillatingLegionProfile = {
    label: 'Scintillating Legion (Tzeentch Fates in Flux & Warpfire)',
    preferredDetachments: ['Scintillating Legion', 'Warptide', 'Lords of the Warp'],
    roleWeights: { gunline: 1.58, screen: 1.42, artillery: 1.36, melee: 1.15, hybrid: 1.22 },
    advanceBias: 1.12,
    stageInCover: 1.35,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Pink Horrors', 'Fluxmaster', 'Changecaster', 'Screamers', 'Fateskimmer', 'Lord of Change'],
      backlineUnits: ['Kairos Fateweaver', 'Burning Chariot', 'Exalted Flamer', 'Soul Grinder'],
      screenUnits: ['Blue Horrors', 'The Changeling', 'Pink Horrors'],
      reservesUnits: ['Flamers', 'Exalted Flamer', 'Burning Chariot'],
      preferRuinsFor: ['Pink Horrors', 'Blue Horrors', 'Flamers']
    },
    movement: { kiteArtilleryBelowDist: 14, kiteGunlineBelowDist: 11, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.45, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Screamers', 'Fateskimmer', 'Lord of Change', 'Soul Grinder']
    }
  };

  var legionOfExcessProfile = {
    label: 'Legion of Excess & Cavalcade (Slaanesh Seductive Gambit Blitz)',
    preferredDetachments: ['Legion of Excess', 'Cavalcade of Chaos', 'Lords of the Warp'],
    roleWeights: { melee: 1.62, screen: 1.35, hybrid: 1.3, gunline: 1.05, artillery: 0.85 },
    advanceBias: 1.45,
    stageInCover: 1.22,
    objectiveBias: 1.36,
    deploy: {
      forwardUnits: ['Shalaxi Helbane', 'Keeper of Secrets', 'Fiends', 'Seekers', 'Tormentbringer', 'Daemonettes', "Syll'Esske", 'Hellflayer', 'Seeker Chariot'],
      backlineUnits: ['Infernal Enrapturess', 'Soul Grinder'],
      screenUnits: ['Seeker Chariot', 'Seekers', 'The Masque of Slaanesh'],
      reservesUnits: ['Shalaxi Helbane', 'Daemonettes', 'Fiends', 'The Masque of Slaanesh'],
      preferRuinsFor: ['Daemonettes', 'Fiends']
    },
    movement: { stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Vehicle', 'Monster', 'Character', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'Fiends', 'Tormentbringer', 'Seekers', 'Daemonettes', 'Hellflayer', 'The Masque of Slaanesh']
    }
  };

  var PROFILES = {
    'default': daemonicIncursionProfile,
    'daemonic-incursion': daemonicIncursionProfile,
    'blood-legion': bloodLegionProfile,
    'plague-legion': plagueLegionProfile,
    'scintillating-legion': scintillatingLegionProfile,
    'legion-of-excess': legionOfExcessProfile
  };

  /* ---- 2. Tactical Helpers ---- */

  function cdHooks() {
    var R = rules();
    return R.getFactionHooks ? R.getFactionHooks('chaosdaemons') : null;
  }

  function pickDaemonPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var huntsBig = /^(Shalaxi Helbane|Skarbrand|Bloodthirster|Screamers|Soul Grinder)$/.test(uName) || AI.hasU(u, 'Karanak') || AI.hasU(u, 'Skulltaker');
    var huntsInf = /^(Daemonettes|Hellflayer|Flamers|Plaguebearers)$/.test(uName);

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (huntsBig && /Character|Monster|Vehicle|Titanic/i.test(kw)) mult *= 0.7;
      if (huntsInf && /Infantry/i.test(kw) && !/Vehicle|Monster/i.test(kw)) mult *= 0.76;
      if (t.bs) mult *= 0.82;
      if (onObj) mult *= 0.82;
      return mult;
    });
  }

  /* ---- 3. Faction AI Hooks ---- */

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return /^(Blue Horrors|Plaguebearers|Pink Horrors)$/.test(x.name || '') && !x.ldr; },
        function (x) { return x.name === 'Skull Cannon'; }
      ]);
    },

    deployAnchor: function (u, rect, C) {
      var uName = u.name || '';
      if (/^(Kairos Fateweaver|Skull Cannon|Soul Grinder|Infernal Enrapturess)$/.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Kairos Fateweaver|Skull Cannon|Soul Grinder|Infernal Enrapturess)$/, { midDepth: true });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    onCommand: function (C, A, info) {
      var R = rules();
      var h = cdHooks();
      var status = h && h.computeShadowZoneStatus ? h.computeShadowZoneStatus(C.p, C) : null;
      if (status && (status.nml || status.oppDz)) {
        info.lines.push(
          'The Shadow of Chaos engulfs ' +
          [status.nml ? "No Man's Land" : '', status.oppDz ? "Opponent's Deployment Zone" : ''].filter(Boolean).join(' & ') +
          ' (Daemonic Manifestation +1 BS / Daemonic Terror -1 BS active)!'
        );
      }

      // Kairos Fateweaver: One Head Looks Forward (4+ = +1 CP)
      info.mine
        .filter(function (u) { return u.name === 'Kairos Fateweaver' && (u.models || []).length && u.kairosCpTurn !== C.tNo; })
        .forEach(function (u) {
          var v = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { kairosCpTurn: C.tNo }); });
          if (v >= 4 && A.spendCp) A.spendCp(C.p, -1);
          info.dice.push({ l: 'One Head Looks Forward (Kairos 4+)', v: [v], ok: v >= 4 });
          info.lines.push('Kairos Fateweaver rolls ' + v + (v >= 4 ? ' (4+): +1 CP gained!' : ' (needs 4+): no extra CP.'));
        });

      // Daemonic Manifestation: units in Shadow of Chaos that passed a Battle-shock test this turn heal D3 W
      info.mine
        .filter(function (u) {
          return u.tested && u.tr && u.tr.pass && u.manifestTurn !== C.tNo &&
            h && h.isInShadowOfChaos && h.isInShadowOfChaos(u, C.p, C) && AI.dmgOf(u) > 0;
        })
        .forEach(function (u) {
          var heal = R.rx ? R.rx('D3').t : 2;
          if (A.patchU) {
            A.patchU(u.id, function (x) {
              var patched = false;
              var ms = (x.models || []).map(function (m) {
                var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(x, m.j) : 1);
                var w = m.w != null ? m.w : mx;
                if (!patched && w < mx) {
                  patched = true;
                  return Object.assign({}, m, { w: Math.min(mx, w + heal) });
                }
                return m;
              });
              return Object.assign({}, x, { manifestTurn: C.tNo, models: ms });
            });
          }
          info.lines.push('Daemonic Manifestation (' + u.label + '): regains up to ' + heal + ' lost wound(s) in the Shadow of Chaos!');
        });
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (u.name === "Be'lakor") return 1;
        if (GREATER_LOCUS_RE.test(u.name || '')) return 2;
        if (/^(Rendmaster on Blood Throne|Tormentbringer|The Masque of Slaanesh)$/.test(u.name || '')) return 3;
        if (/Battleline/i.test(u.kw || '')) return 4;
        return 5;
      };
      return rank(a) - rank(b);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = (R.Mof && R.Mof(u, curCtx)) || 8;
      var mvMod = (R.getMoveMod && R.getMoveMod(u, curCtx)) || {};

      if (DAEMON_HAMMER_RE.test(u.name || '') && !state.isAnchor && !state.hold) {
        var prey = pickDaemonPrey(u, curCtx, state.c0, liveCur);
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var canAdvChg = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance);
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        var wantAdv = canAdvChg
          ? (goO ? dO > Mv : chNeed > 4.0)
          : (!inChWin && (goO ? dO > Mv : dE > Mv + chLim + 1));

        return {
          target: Q,
          toObj: goO,
          adv: wantAdv,
          stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          label: goO ? ('Objective ' + (objs.indexOf(openO) + 1) + ' (expand Shadow of Chaos)') : (prey.unit.label + ' (daemonic assault)')
        };
      }
      return null;
    },

    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = (R.Mof && R.Mof(u, C)) || 8;
      var mvMod = (R.getMoveMod && R.getMoveMod(u, C)) || {};
      if (mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance) {
        return AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) > 4.0 ? { adv: true } : null;
      }
      if (!NON_CHARGER_CD_RE.test(u.name || '')) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) return { adv: false };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      if (u.name === "Be'lakor") return cand;
      var belakorModels = AI.findAuraModels(C, u.p, "Be'lakor", state.cur || C.all, u.id);
      if (belakorModels.length && state.ne0 > 14) {
        return AI.keepWithinAura(u, cand, state, belakorModels, 6, 2.2);
      }
      return cand;
    },

    wantsFallBack: function (u, engEns, curCtx) {
      var R = rules();
      var mvMod = (R.getMoveMod && R.getMoveMod(u, curCtx)) || {};
      if (!mvMod.canChargeAfterFallBack && !mvMod.fallBackCharge) return false;
      return {
        dists: [4.5, 5.5, 3.5],
        note: u.label + ' slips out of combat to re-charge with fresh momentum!'
      };
    },

    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var terrain = C.terrain || {};
      var areas = [].concat(terrain.ruin || [], terrain.crater || []);

      // Horticulous Slimux: Seed the Garden of Nurgle
      (C.units || [])
        .filter(function (u) { return u.p === C.p && u.status === 'placed' && AI.hasU(u, 'Horticulous Slimux'); })
        .forEach(function (u) {
          var ms = AI.liveModelsOf(u, cur);
          var hitArea = areas.find(function (rect) {
            return ms.some(function (m) { return G.inRect && G.inRect(m, rect); });
          });
          if (hitArea && A.upd) {
            var side = (C.arm && C.arm[C.p]) || {};
            var prev = side.seededGardens || [];
            var exists = prev.some(function (r) { return r.x0 === hitArea.x0 && r.y0 === hitArea.y0; });
            if (!exists) {
              A.upd(C.p, function (s) { return Object.assign({}, s, { seededGardens: (s.seededGardens || []).concat([hitArea]) }); });
              info.lines.push('Seed the Garden of Nurgle (' + u.label + '): terrain feature corrupted into the Shadow of Chaos!');
            }
          }
        });
    },

    reservesOrder: function (resUnits) {
      return resUnits.slice().sort(function (a, b) {
        return (GREATER_LOCUS_RE.test(a.name || '') ? -1 : 0) - (GREATER_LOCUS_RE.test(b.name || '') ? -1 : 0);
      });
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (_, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });
      if (/^(Nurglings|Blue Horrors|Pink Horrors|Plaguebearers)$/.test(u.name || '') && openObjs.length) {
        return openObjs[0];
      }
      var prey = pickDaemonPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return (prey ? prey.cen : null) || openObjs[0] || defaultAnchor;
    },

    reservesArriveNote: function (u, viaTunnel, usedFilter, arrCtx) {
      var h = cdHooks();
      var inShadow = h && h.isInShadowOfChaos && h.isInShadowOfChaos(u, u.p, arrCtx);
      return 'Warp Rift Manifestation: ' + u.label + ' tears into realspace' + (inShadow ? ' within the Shadow of Chaos!' : ' (>8" from enemies).');
    },

    canCleanse: function (u) {
      return /^(Plaguebearers|Blue Horrors|Pink Horrors)$/.test(u.name || '');
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var tKw = t.kw || '';
      if (u.name === 'Skull Cannon' && !t.bs) mult *= 1.45;
      if (u.name === 'Burning Chariot' && t.burningStripTurn !== C.tNo) mult *= 1.35;
      if ((w.n === 'Fire of Tzeentch (Blue)' || w.n === 'Warp gaze') && /Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.6;
      if (/Torrent/i.test(w.kw || '') && /Infantry|Swarm/i.test(tKw) && w.S <= 6) mult *= 1.35;
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_CD_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      if (u.name === 'Seekers' || AI.hasU(u, 'Karanak') || AI.hasU(u, 'Horticulous Slimux')) lim = Math.min(11, lim + 1.5);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Shalaxi Helbane', 'Skarbrand', 'Bloodthirster', "Be'lakor", 'Keeper of Secrets', 'Bloodcrushers', 'Fiends', 'Bloodletters', 'Daemonettes'];
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        announce: true,
        unitFilter: function (x) { return DAEMON_HAMMER_RE.test(x.name || '') || x.cost >= 150; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (u.name === 'Daemon Prince of Chaos with Wings' && !u.cdMaleficUsed && t && t.cost >= 120 && A.patchU) {
        A.patchU(u.id, function (x) { return Object.assign({}, x, { cdMaleficUsed: true, cdMaleficTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' unleashes Malefic Destruction (+3 Attacks this phase)!');
      }
      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    }
  };

  WH.registerFactionAI('chaosdaemons', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);