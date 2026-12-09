// js/ai/sm/sm_ai_core.js
// Warhammer 40,000 (11th Edition) — Shared Tactical AI Brain for All Space Marine Chapters
// Load AFTER js/ai/general.js and BEFORE js/ai/sm/<chapter>.js files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.ai) {
    throw new Error('js/ai/sm/sm_ai_core.js requires js/ai/general.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }
  function sm() { return WH.smCombined || {}; }

  var PURE_GUNLINE_RE = /^(Hellblaster Squad|Eradicator Squad|Eliminator Squad|Desolation Squad|Devastator Squad|Heavy Intercessor Squad|Infernus Squad|Sternguard Veteran Squad|Centurion Devastator Squad|Inceptor Squad|Suppressor Squad|Ballistus Dreadnought|Gladiator Lancer|Gladiator Reaper|Gladiator Valiant|Repulsor Executioner|Predator Annihilator|Predator Destructor|Vindicator|Whirlwind|Storm Speeder |Firestrike Servo-turrets|Hammerfall Bunker)/i;

  function pickOathTarget(C, side) {
    var enemies = (C.units || []).filter(function (u) {
      return u && u.p !== C.p && u.status === 'placed' && (u.models || []).length;
    });
    if (!enemies.length) return null;
    var mine = (C.units || []).filter(function (u) {
      return u && u.p === C.p && u.status === 'placed' && (u.models || []).length;
    });
    var best = null;
    enemies.forEach(function (eu) {
      var minD = mine.length
        ? Math.min.apply(null, mine.map(function (mu) { return AI.unitDist(mu, eu); }))
        : 24;
      var visCount = mine.filter(function (mu) { return AI.visT(mu, 36, C).some(function (v) { return v.id === eu.id; }); }).length;
      var onObj = AI.isOnAnyObj(eu, C);
      var wRem = AI.remW ? AI.remW(eu) : (eu.n || 1);
      var sc = (eu.cost || 80) * (onObj ? 1.55 : 1.0) * (visCount > 0 ? (1.15 + Math.min(3, visCount) * 0.12) : 0.65) / Math.max(6, minD * 0.45);
      if (/\b(Titanic|Primarch)\b/i.test(eu.kw || '')) sc *= 1.35;
      else if (/\b(Vehicle|Monster)\b/i.test(eu.kw || '') && wRem >= 8) sc *= 1.25;
      if (!best || sc > best.sc) best = { unit: eu, sc: sc };
    });
    return best ? best.unit : null;
  }

  function pickDoctrineForRound(C, side) {
    var SM = sm();
    var round = (C.bt && C.bt.round) || 1;
    if (!SM.isDoctrinesActiveForSide || !SM.isDoctrinesActiveForSide(side, side.f)) return null;
    if (side.smDoctrineRound === round && side.smDoctrine) return null;

    var mine = (C.units || []).filter(function (u) {
      return u && u.p === C.p && u.status === 'placed' && (u.models || []).length;
    });
    var R = rules();
    var engagedCount = mine.filter(function (u) { return R.eng && R.eng(u, C); }).length;
    var meleeChargers = mine.filter(function (u) {
      var role = AI.unitRole11e(u, C);
      var dE = AI.minEnemyDist(u, C);
      return (role === 'melee' || role === 'hybrid') && dE > 7 && dE <= 20;
    }).length;

    var order = engagedCount >= 2
      ? ['tactical', 'assault', 'devastator']
      : (meleeChargers >= 2 || round === 2)
        ? ['assault', 'devastator', 'tactical']
        : (round === 1 ? ['devastator', 'assault', 'tactical'] : ['assault', 'tactical', 'devastator']);

    for (var i = 0; i < order.length; i++) {
      var cand = order[i];
      if (!SM.canSelectDoctrine || SM.canSelectDoctrine(side, cand, round)) return cand;
    }
    return null;
  }

  function buildHooks(chapterOpts) {
    var co = chapterOpts || {};

    return {
      pickAnchor: function (L, C, profile) {
        if (typeof co.pickAnchor === 'function') {
          var chA = co.pickAnchor(L, C, profile);
          if (chA) return chA;
        }
        return AI.pickAnchorByPriority(L, [
          'Infiltrator Squad',
          'Intercessor Squad',
          'Heavy Intercessor Squad',
          'Scout Squad',
          'Whirlwind',
          'Firestrike Servo-turrets'
        ]);
      },

      canEmbark: function (u, t, C, profile) {
        var SM = sm();
        if (SM.canEmbarkAstartes && !SM.canEmbarkAstartes(u, t)) return false;
        if (typeof co.canEmbark === 'function') {
          var chE = co.canEmbark(u, t, C, profile);
          if (typeof chE === 'boolean') return chE;
        }
        // Keep long-range backline units & Infiltrators on the table rather than inside Assault Transports
        if (/^(Infiltrator Squad|Scout Squad|Eliminator Squad|Desolation Squad|Heavy Intercessor Squad)$/.test(u.name || '')) {
          return false;
        }
        if (/Land Raider/i.test(t.name || '')) {
          return /\b(Terminator|Gravis|Centurion)\b/i.test(u.kw || '') ||
            /^(Bladeguard Veteran Squad|Assault Intercessor Squad|Company Heroes)/.test(u.name || '');
        }
        return true;
      },

      shouldDisembark: function (c, tr, state, C, profile) {
        if (typeof co.shouldDisembark === 'function') {
          var chD = co.shouldDisembark(c, tr, state, C, profile);
          if (typeof chD === 'boolean') return chD;
        }
        if (state.assaultDisembark) return state.enemyDist <= 13 || state.objWithin(10);
        if (state.shockDisembark) return state.isRanged && (state.enemyDist <= 20 || state.objWithin(4));
        if (!state.moved) return state.enemyDist <= 14 || state.objWithin(10);
        return state.isRanged && (state.enemyDist <= 18 || state.objWithin(4));
      },

      onCommand: function (C, A, state) {
        var R = rules(), SM = sm();
        var side = (C.arm && C.arm[C.p]) || {};
        var round = (C.bt && C.bt.round) || 1;
        var curT = C.tNo;
        var lines = [], dice = [];

        // 1. Combat Doctrine Activation
        var chosenDoc = pickDoctrineForRound(C, side);
        if (chosenDoc) {
          var prevCounts = Object.assign({}, side.smDoctrineCounts || {});
          prevCounts[chosenDoc] = (prevCounts[chosenDoc] || 0) + 1;
          side.smDoctrine = chosenDoc;
          side.smDoctrineRound = round;
          side.smDoctrineCounts = prevCounts;
          if (A.upd) {
            A.upd(C.p, function (x) {
              return Object.assign({}, x, { smDoctrine: chosenDoc, smDoctrineRound: round, smDoctrineCounts: prevCounts });
            });
          }
          var docMeta = SM.DOCTRINES && SM.DOCTRINES[chosenDoc];
          lines.push('Combat Doctrines: activates ' + (docMeta ? docMeta.name : chosenDoc) + ' (' + (docMeta ? docMeta.desc : '') + ').');
        }

        // 2. Strategic Acumen (Captains flex into Tactical if Engaged, or Assault if poised to Advance+Charge)
        if (SM.isDoctrinesActiveForSide && SM.isDoctrinesActiveForSide(side, side.f)) {
          (state.mine || []).forEach(function (u) {
            if (!AI.hasU(u, /^Captain\b/) && !/\bCaptain\b/i.test(u.kw || '')) return;
            var isEng = R.eng && R.eng(u, C);
            var dE = AI.minEnemyDist(u, C);
            var wantDoc = isEng ? 'tactical' : (dE > 8 && dE <= 18 && side.smDoctrine !== 'assault' ? 'assault' : null);
            if (wantDoc && wantDoc !== side.smDoctrine) {
              u.unitDoctrine = wantDoc;
              u.unitDoctrineRound = round;
              if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { unitDoctrine: wantDoc, unitDoctrineRound: round }); });
              lines.push('Strategic Acumen (' + u.label + '): adopts ' + ((SM.DOCTRINES && SM.DOCTRINES[wantDoc] && SM.DOCTRINES[wantDoc].name) || wantDoc) + '!');
            }
          });
        }

        // 3. Oath of Moment Target Selection (if active for Chapter / mode)
        if (SM.isOathActiveForSide && SM.isOathActiveForSide(side, side.f)) {
          var oathTgt = pickOathTarget(C, side);
          if (oathTgt) {
            side.oathTargetId = oathTgt.id;
            if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { oathTargetId: oathTgt.id }); });
            lines.push('Oath of Moment: swears destruction upon ' + oathTgt.label + '!');
          }
        }

        // 4. Deathwatch Support Mission Tactic
        if (AI.hasDet(side, 'Deathwatch Support')) {
          var hasHeavyTargets = (C.units || []).some(function (e) {
            return e.p !== C.p && e.status === 'placed' && /\b(Monster|Vehicle)\b/i.test(e.kw || '');
          });
          var tactic = hasHeavyTargets ? 'malleus' : 'furor';
          side.dwMissionTactic = tactic;
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { dwMissionTactic: tactic }); });
          lines.push('Deathwatch Support: selects ' + (tactic === 'malleus' ? 'Malleus Tactics ([Lethal Hits] vs Monster/Vehicle)' : 'Furor Tactics ([Sustained Hits 1])') + '.');
        }

        // 5. Librarius Psychic Discipline Casting (2+ on 1D6; 1 = Battle-shocked)
        (state.mine || []).forEach(function (u) {
          if (!AI.hasU(u, /^Librarian/) || u.librariusCastRound === round || u.bs) return;
          var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
          var power = AI.unitRole11e(u, C) === 'melee' ? 'might' : 'veil';
          dice.push({ l: 'Librarius (' + u.label + ')', v: [roll], ok: roll >= 2 });
          if (roll >= 2) {
            u.librariusPower = power;
            u.librariusRound = round;
            u.librariusCastRound = round;
            if (A.patchU) {
              A.patchU(u.id, function (q) {
                return Object.assign({}, q, { librariusPower: power, librariusRound: round, librariusCastRound: round });
              });
            }
            var pMeta = SM.LIBRARIUS_POWERS && SM.LIBRARIUS_POWERS[power];
            lines.push('Librarius (' + u.label + '): rolled ' + roll + ' -> manifests ' + (pMeta ? pMeta.name : power) + '!');
          } else {
            u.bs = true;
            u.librariusCastRound = round;
            if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { bs: true, librariusCastRound: round }); });
            lines.push('Librarius (' + u.label + '): rolled 1 -> Psychic backlash! Unit is Battle-shocked.');
          }
        });

        // 6. Chaplain Spiritual Leader (Once/battle clear Battle-shock within 12")
        (state.mine || []).forEach(function (ch) {
          if (!AI.hasU(ch, /^Chaplain/) || ch.chaplainLitanyUsed) return;
          var shocked = (state.mine || []).find(function (t) { return t.bs && AI.unitDist(ch, t) <= 12 + 1e-9; });
          if (shocked) {
            ch.chaplainLitanyUsed = true;
            shocked.bs = false;
            if (A.patchU) {
              A.patchU(ch.id, function (q) { return Object.assign({}, q, { chaplainLitanyUsed: true }); });
              A.patchU(shocked.id, function (q) { return Object.assign({}, q, { bs: false }); });
            }
            lines.push('Spiritual Leader (' + ch.label + '): clears Battle-shock from ' + shocked.label + '!');
          }
        });

        // 7. Apothecary Narthecium (Return 1 destroyed Bodyguard model)
        (state.mine || []).forEach(function (apU) {
          if (apU.ldr !== 'Apothecary' || apU.smApothTurn === curT) return;
          if (AI.bgAliveOf(apU) >= AI.bgStartOf(apU)) return;
          var refM = (apU.models || []).find(function (m) { return !m.ld; }) || apU.models[0];
          if (!refM) return;
          var r0 = refM.r || 0.63;
          var wMax = R.Wof ? R.Wof(apU, 0) : 2;
          var revived = Object.assign({}, refM, {
            id: apU.id + '-ap' + curT,
            n: apU.name + ' (Returned)',
            ld: false,
            placed: true,
            x: Math.min(C.board.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
            y: Math.min(C.board.H - r0, Math.max(r0, refM.y)),
            w: wMax,
            mx: wMax
          });
          apU.smApothTurn = curT;
          if (A.patchU) {
            A.patchU(apU.id, function (q) {
              return Object.assign({}, q, { smApothTurn: curT, models: (q.models || []).concat([revived]) });
            });
          }
          lines.push('Narthecium (' + apU.label + '): Apothecary returns 1 fallen ' + apU.name + ' model!');
        });

        // 8. Rhino Self-Repair (1 W in Command Phase)
        (state.mine || []).forEach(function (rh) {
          if (rh.name !== 'Rhino' || AI.dmgOf(rh) <= 0 || rh.smRhinoRepTurn === curT) return;
          if (A.gkRhinoHeal) {
            A.gkRhinoHeal(rh);
            rh.smRhinoRepTurn = curT;
            lines.push('Self-Repair (' + rh.label + '): regains 1 lost wound.');
          }
        });

        if (typeof co.onCommand === 'function') {
          var extra = co.onCommand(C, A, state);
          if (extra && Array.isArray(extra.lines)) lines.push.apply(lines, extra.lines);
          if (extra && Array.isArray(extra.dice)) dice.push.apply(dice, extra.dice);
        }
        return { lines: lines, dice: dice };
      },

      onEndOfMovement: function (cur, C, A, state) {
        var R = rules();
        var curT = C.tNo;
        var lines = [];
        var mine = (C.units || []).filter(function (u) {
          return u && u.p === C.p && u.status === 'placed' && (u.models || []).length;
        });

        // Techmarine Blessing of the Omnissiah (Repair D3 W & +1 to Hit on friendly Vehicle within 3")
        mine.filter(function (u) { return AI.hasU(u, 'Techmarine') && u.smTechActTurn !== curT; }).forEach(function (tm) {
          var vehs = AI.nearOf(tm, function (v) { return /\bVehicle\b/i.test(v.kw || ''); }, C, cur)
            .sort(function (a, b) { return AI.dmgOf(b) - AI.dmgOf(a) || b.cost - a.cost; });
          if (!vehs.length) return;
          var v = vehs[0];
          var healRoll = R.rx ? R.rx('D3').t : 2;
          var healed = 0;
          if (v.models && v.models[0]) {
            var m0 = v.models[0];
            var mxW = m0.mx != null ? m0.mx : (R.Wof ? R.Wof(v, 0) : 12);
            var curW = m0.w != null ? m0.w : mxW;
            healed = Math.min(healRoll, Math.max(0, mxW - curW));
            if (A.patchU) {
              A.patchU(v.id, function (q) {
                var qm0 = q.models && q.models[0];
                return qm0
                  ? Object.assign({}, q, {
                      smTechBuffTurn: curT,
                      models: [Object.assign({}, qm0, { w: Math.min(mxW, (qm0.w != null ? qm0.w : mxW) + healed) })].concat(q.models.slice(1))
                    })
                  : Object.assign({}, q, { smTechBuffTurn: curT });
              });
            }
          }
          tm.smTechActTurn = curT;
          if (A.patchU) A.patchU(tm.id, function (q) { return Object.assign({}, q, { smTechActTurn: curT }); });
          lines.push('Blessing of the Omnissiah (' + tm.label + ' -> ' + v.label + '): repairs ' + healed + 'W and grants +1 to Hit!');
        });

        if (typeof co.onEndOfMovement === 'function') {
          var extra = co.onEndOfMovement(cur, C, A, state);
          if (extra && Array.isArray(extra.lines)) lines.push.apply(lines, extra.lines);
        }
        return { lines: lines };
      },

      wantsFallBack: function (u, engEnemies, C, profile) {
        if (typeof co.wantsFallBack === 'function') {
          var chFb = co.wantsFallBack(u, engEnemies, C, profile);
          if (chFb != null) return chFb;
        }
        var R = rules();
        var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
        if (mvMod.canShootAfterFallBack || mvMod.canChargeAfterFallBack) {
          var role = AI.unitRole11e(u, C);
          if (role === 'gunline' || role === 'hybrid' || u.name === 'Outrider Squad') {
            return { note: u.label + ' executes Tactical Fall Back to re-engage with full firepower!' };
          }
        }
        return false;
      },

      modifyAdvance: function (u, advState, C, A, profile) {
        if (typeof co.modifyAdvance === 'function') {
          var chAdv = co.modifyAdvance(u, advState, C, A, profile);
          if (chAdv != null) return chAdv;
        }
        var R = rules();
        var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
        if (mvMod.canChargeAfterAdvance && (advState.role === 'melee' || u.name === 'Outrider Squad') && advState.ne0 > 8 && advState.ne0 <= 22) {
          return { adv: true };
        }
        if (mvMod.canShootAfterAdvance && advState.role === 'gunline' && advState.ne0 > 18) {
          return { adv: true };
        }
        return null;
      },

      shouldRerollAdvance: function (u, rawRoll, C) {
        if (rawRoll > 3) return false;
        var R = rules();
        var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
        return mvMod.canRerollAdvance ? { label: 'Astartes Advance Re-roll' } : false;
      },

      scoreShoot: function (c, baseScore, C, profile) {
        var score = baseScore;
        var u = C.units.find(function (x) { return x.id === c.uid; });
        var t = C.units.find(function (x) { return x.id === c.tid; });
        if (!u || !t) return score;

        var side = (C.arm && C.arm[u.p]) || {};
        var SM = sm();
        if (SM.isOathActiveForSide && SM.isOathActiveForSide(side, side.f) && side.oathTargetId === t.id) {
          score *= 1.45;
        }

        // Fire marker units first so rest of army benefits from +1 Hit / +1 AP / Cover strip / Assailed!
        var curT = C.tNo;
        if (u.name === 'Incursor Squad' && t.smIncursorMarkTurn !== curT) score *= 1.55;
        if (u.name === 'Storm Speeder Hammerstrike' && t.smHammerstrikeStripTurn !== curT) score *= 1.5;
        if (u.name === 'Storm Speeder Hailstrike' && !/\b(Monster|Vehicle)\b/i.test(t.kw || '') && t.smHailstrikeApTurn !== curT) score *= 1.5;
        if (u.name === 'Storm Speeder Thunderstrike' && /\b(Monster|Vehicle)\b/i.test(t.kw || '') && t.smThunderstrikeApTurn !== curT) score *= 1.6;
        if (AI.hasDet(side, 'Gauntlet Task Force') && /\bTransport\b/i.test(u.kw || '') && t.smAssailedTurn !== curT) score *= 1.45;

        if (typeof co.scoreShoot === 'function') {
          var chS = co.scoreShoot(c, score, C, profile);
          if (typeof chS === 'number' && !isNaN(chS)) score = chS;
        }
        return score;
      },

      onBeforeUnitShoot: function (u, t, w, C, A, profile) {
        if (!u || !t) return;
        var curT = C.tNo;
        var side = (C.arm && C.arm[u.p]) || {};

        if (u.name === 'Incursor Squad' && u.smIncursorShotTurn !== curT) {
          u.smIncursorShotTurn = curT;
          t.smIncursorMarkTurn = curT;
          if (A.patchU) {
            A.patchU(u.id, function (q) { return Object.assign({}, q, { smIncursorShotTurn: curT }); });
            A.patchU(t.id, function (q) { return Object.assign({}, q, { smIncursorMarkTurn: curT }); });
          }
          if (A.say) A.say(AI.pl(C.p) + ': Multi-spectrum Array (' + u.label + ') marks ' + t.label + ' (+1 to Hit this phase)!');
        }
        if (u.name === 'Storm Speeder Hammerstrike' && u.smSpeederMarkTurn !== curT) {
          u.smSpeederMarkTurn = curT;
          t.smHammerstrikeStripTurn = curT;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { smHammerstrikeStripTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': Hammerstrike strips Benefit of Cover from ' + t.label + '!');
        }
        if (u.name === 'Storm Speeder Hailstrike' && !/\b(Monster|Vehicle)\b/i.test(t.kw || '') && u.smSpeederMarkTurn !== curT) {
          u.smSpeederMarkTurn = curT;
          t.smHailstrikeApTurn = curT;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { smHailstrikeApTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': Hailstrike marks ' + t.label + ' (+1 AP against it this phase)!');
        }
        if (u.name === 'Storm Speeder Thunderstrike' && /\b(Monster|Vehicle)\b/i.test(t.kw || '') && u.smSpeederMarkTurn !== curT) {
          u.smSpeederMarkTurn = curT;
          t.smThunderstrikeApTurn = curT;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { smThunderstrikeApTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': Thunderstrike marks ' + t.label + ' (+1 AP against Monster/Vehicle this phase)!');
        }
        if (AI.hasDet(side, 'Gauntlet Task Force') && /\bTransport\b/i.test(u.kw || '') && t.smAssailedTurn !== curT) {
          t.smAssailedTurn = curT;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { smAssailedTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': Gauntlet Task Force — ' + t.label + ' is Assailed ([Sustained Hits 1] for disembarked squads)!');
        }

        if (typeof co.onBeforeUnitShoot === 'function') {
          co.onBeforeUnitShoot(u, t, w, C, A, profile);
        }
      },

      chargeLimit: function (u, defaultLim, C, profile) {
        if (!u) return 0;
        if (PURE_GUNLINE_RE.test(u.name || '')) return 0;
        if (u.name === 'Inceptor Squad') return 0;
        if (typeof co.chargeLimit === 'function') {
          var chL = co.chargeLimit(u, defaultLim, C, profile);
          if (typeof chL === 'number' && !isNaN(chL)) return chL;
        }
        return defaultLim;
      },

      onBeforeUnitFight: function (u, t, best, C, A, profile) {
        if (!u || !t) return;
        var curT = C.tNo;

        // Captain Finest Hour (once/battle: +3 Attacks & [Devastating Wounds])
        if (!u.finestHourUsed && AI.hasU(u, /^Captain\b/) && (t.cost >= 110 || /\b(Character|Monster|Vehicle|Terminator)\b/i.test(t.kw || ''))) {
          u.finestHourUsed = true;
          u.finestHourTurn = curT;
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { finestHourUsed: true, finestHourTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' activates FINEST HOUR (+3 Attacks & [Devastating Wounds])!');
        }

        // Ancient Exhortation (once/battle: +1 melee Attack for squad)
        if (!u.ancientExhortUsed && AI.hasU(u, /^(Ancient|Ancient in Terminator Armour|Bladeguard Ancient)$/)) {
          u.ancientExhortUsed = true;
          u.ancientExhortTurn = curT;
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { ancientExhortUsed: true, ancientExhortTurn: curT }); });
          if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' raises the Astartes Banner (+1 melee Attack this phase)!');
        }

        // Bladeguard Stance auto-toggle
        if (u.name === 'Bladeguard Veteran Squad') {
          var wantShields = (u.models || []).length <= 2 && t.cost >= 150;
          u.bladeguardStance = wantShields ? 'shields' : 'swords';
        }

        AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });

        if (typeof co.onBeforeUnitFight === 'function') {
          co.onBeforeUnitFight(u, t, best, C, A, profile);
        }
      },

      beforeFight: function (C, A, profile) {
        if (typeof co.beforeFight === 'function' && co.beforeFight(C, A, profile)) return true;
        return AI.tryCounterOffensive(C, A, { announce: true });
      }
    };
  }

  WH.smAICore = {
    PURE_GUNLINE_RE: PURE_GUNLINE_RE,
    pickOathTarget: pickOathTarget,
    pickDoctrineForRound: pickDoctrineForRound,
    buildHooks: buildHooks
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
